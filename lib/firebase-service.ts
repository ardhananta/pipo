import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  User,
} from "firebase/auth";
import {
  ref,
  get,
  set,
  update,
  onValue,
  Unsubscribe,
} from "firebase/database";
import { auth, database } from "./firebase";
import { AvatarId, LeaderboardEntry, PlayerProfile } from "./types";
import { DEMO_LEADERBOARD } from "./game-data";

export function translateAuthError(code?: string): string {
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
      return "Password salah, coba lagi ya";
    case "auth/user-not-found":
      return "Akun belum terdaftar. Yuk daftar dulu!";
    case "auth/email-already-in-use":
      return "Email ini sudah dipakai. Coba masuk saja ya";
    case "auth/invalid-email":
      return "Format email belum benar, cek lagi ya";
    case "auth/weak-password":
      return "Password minimal 6 karakter biar aman";
    case "auth/too-many-requests":
      return "Terlalu banyak percobaan. Tunggu sebentar ya";
    case "auth/network-request-failed":
      return "Koneksi internet lagi bermasalah, coba lagi ya";
    case "auth/operation-not-allowed":
      return "Login Email/Password belum aktif di Firebase Console. Kamu bisa pakai Mode Demo dulu!";
    default:
      return "Ada kendala saat masuk. Coba beberapa saat lagi ya";
  }
}

export function subscribeAuth(callback: (user: User | null) => void): Unsubscribe {
  return onAuthStateChanged(auth, callback);
}

export async function fetchPlayerProfile(uid: string): Promise<PlayerProfile | null> {
  const userRef = ref(database, `users/${uid}`);
  const snap = await get(userRef);
  if (!snap.exists()) return null;
  const val = snap.val();
  return {
    uid,
    nama: val.nama ?? "Pemain Pipo",
    avatar: (val.avatar as AvatarId) ?? "pipo-bot",
    totalBintang: Number(val.totalBintang ?? 0),
    scores: val.scores ?? {},
  };
}

export async function registerPlayer(
  email: string,
  password: string,
  nama: string,
  avatar: AvatarId
): Promise<PlayerProfile> {
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  const uid = cred.user.uid;
  const profileData = {
    nama: nama.trim() || "Pemain Pipo",
    avatar,
    totalBintang: 0,
  };
  await set(ref(database, `users/${uid}`), profileData);
  return { uid, ...profileData, scores: {} };
}

export async function loginPlayer(
  email: string,
  password: string
): Promise<PlayerProfile> {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  const uid = cred.user.uid;
  const existing = await fetchPlayerProfile(uid);
  if (existing) return existing;

  // Buat profil awal bila belum ada node users/{uid}
  const fallbackName = email.split("@")[0] || "Pemain Pipo";
  const profileData = {
    nama: fallbackName,
    avatar: "pipo-bot" as AvatarId,
    totalBintang: 0,
  };
  await set(ref(database, `users/${uid}`), profileData);
  return { uid, ...profileData, scores: {} };
}

export async function logoutPlayer(): Promise<void> {
  await signOut(auth);
}

export async function updatePlayerAvatar(
  uid: string,
  avatar: AvatarId,
  nama?: string
): Promise<void> {
  const payload: Record<string, string> = { avatar };
  if (nama && nama.trim()) payload.nama = nama.trim();
  await update(ref(database, `users/${uid}`), payload);
}

export async function saveGameScore(params: {
  profile: PlayerProfile;
  gameId: string;
  score: number;
  starsEarned: number;
}): Promise<{ isNewBest: boolean; newTotalStars: number; newBest: number }> {
  const { profile, gameId, score, starsEarned } = params;
  const currentBest = profile.scores?.[gameId]?.skorTertinggi ?? 0;
  const isNewBest = score > currentBest;
  const newBest = Math.max(currentBest, score);
  const newTotalStars = profile.totalBintang + starsEarned;
  const now = Date.now();

  if (profile.isDemo) {
    return { isNewBest, newTotalStars, newBest };
  }

  const updates: Record<string, unknown> = {
    [`users/${profile.uid}/totalBintang`]: newTotalStars,
    [`users/${profile.uid}/scores/${gameId}`]: {
      skorTertinggi: newBest,
      terakhirMain: now,
    },
  };

  // Update leaderboard jika skor baru lebih tinggi (atau belum ada)
  if (isNewBest || currentBest === 0) {
    updates[`leaderboard/${gameId}/${profile.uid}`] = {
      nama: profile.nama,
      skor: newBest,
    };
  }

  await update(ref(database), updates);
  return { isNewBest, newTotalStars, newBest };
}

export function subscribeLeaderboard(
  gameId: string,
  isDemo: boolean,
  callback: (entries: LeaderboardEntry[]) => void
): () => void {
  if (isDemo) {
    callback(DEMO_LEADERBOARD);
    return () => {};
  }

  const lbRef = ref(database, `leaderboard/${gameId}`);
  const unsub = onValue(
    lbRef,
    (snap) => {
      if (!snap.exists()) {
        callback([]);
        return;
      }
      const data = snap.val() as Record<string, { nama?: string; skor?: number }>;
      const list: LeaderboardEntry[] = Object.entries(data)
        .map(([uid, entry]) => ({
          uid,
          nama: entry?.nama ?? "Pemain",
          skor: Number(entry?.skor ?? 0),
        }))
        .sort((a, b) => b.skor - a.skor)
        .slice(0, 10);
      callback(list);
    },
    () => {
      // Bila rules belum dipasang / offline, tampilkan data kosong agar tidak crash
      callback([]);
    }
  );
  return () => unsub();
}

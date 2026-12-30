import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile,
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
import {
  AvatarId,
  CharacterId,
  LeaderboardEntry,
  OnboardingStep,
  PlayerProfile,
} from "./types";
import { DEMO_LEADERBOARD } from "./game-data";

const VALID_CHARACTERS = new Set<CharacterId>(["dirga", "nita"]);
const VALID_STEPS = new Set<OnboardingStep>([
  "character-select",
  "closeup-profile",
  "calibration",
  "game-menu",
]);

function parseCharacter(val: unknown): CharacterId | undefined {
  if (typeof val === "string" && VALID_CHARACTERS.has(val as CharacterId)) {
    return val as CharacterId;
  }
  return undefined;
}

function parseOnboardingStep(val: unknown): OnboardingStep | undefined {
  if (typeof val === "string" && VALID_STEPS.has(val as OnboardingStep)) {
    return val as OnboardingStep;
  }
  return undefined;
}

export function translateAuthError(code?: string): string {
  switch (code) {
    case "auth/invalid-credential":
      return "Email atau password salah, coba cek lagi ya";
    case "auth/wrong-password":
      return "Password salah, coba lagi ya";
    case "auth/user-not-found":
      return "Akun belum terdaftar. Yuk daftar dulu!";
    case "auth/email-already-in-use":
      return "Email ini sudah dipakai. Coba masuk saja ya";
    case "auth/invalid-email":
      return "Format email belum benar, cek lagi ya";
    case "auth/missing-email":
      return "Isi email dulu ya";
    case "auth/weak-password":
      return "Password minimal 6 karakter biar aman";
    case "auth/too-many-requests":
      return "Terlalu banyak percobaan. Tunggu sebentar ya";
    case "auth/network-request-failed":
      return "Koneksi internet lagi bermasalah, coba lagi ya";
    case "auth/operation-not-allowed":
      return "Login Email/Password belum aktif di Firebase Console. Kamu bisa pakai Mode Demo dulu!";
    case "PERMISSION_DENIED":
    case "permission-denied":
      return "Akses data ditolak. Pastikan aturan Firebase sudah sesuai ya";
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
    email: typeof val.email === "string" ? val.email : undefined,
    nama: val.nama ?? "Pemain Pipo",
    avatar: (val.avatar as AvatarId) ?? "pipo-bot",
    character: parseCharacter(val.character),
    kelas: typeof val.kelas === "string" ? val.kelas : undefined,
    onboardingStep: parseOnboardingStep(val.onboardingStep),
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
  const cleanEmail = email.trim().toLowerCase();
  const cleanNama = nama.trim() || "Pemain Pipo";
  const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
  const uid = cred.user.uid;

  try {
    await updateProfile(cred.user, { displayName: cleanNama });
  } catch {
    // Non-fatal: displayName sync is best-effort
  }

  const profileData = {
    email: cleanEmail,
    nama: cleanNama,
    avatar,
    onboardingStep: "character-select" as OnboardingStep,
    totalBintang: 0,
  };
  await set(ref(database, `users/${uid}`), profileData);
  return { uid, ...profileData, scores: {} };
}

export async function loginPlayer(
  email: string,
  password: string
): Promise<PlayerProfile> {
  const cleanEmail = email.trim().toLowerCase();
  const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
  const uid = cred.user.uid;
  const existing = await fetchPlayerProfile(uid);
  if (existing) {
    if (!existing.email && cleanEmail) {
      update(ref(database, `users/${uid}`), { email: cleanEmail }).catch(() => {});
      return { ...existing, email: cleanEmail };
    }
    return existing;
  }

  // Buat profil awal bila belum ada node users/{uid}
  const fallbackName =
    cred.user.displayName?.trim() || cleanEmail.split("@")[0] || "Pemain Pipo";
  const profileData = {
    email: cleanEmail,
    nama: fallbackName,
    avatar: "pipo-bot" as AvatarId,
    onboardingStep: "character-select" as OnboardingStep,
    totalBintang: 0,
  };
  await set(ref(database, `users/${uid}`), profileData);
  return { uid, ...profileData, scores: {} };
}

export async function logoutPlayer(): Promise<void> {
  await signOut(auth);
}

export async function updatePlayerOnboarding(
  uid: string,
  patch: {
    nama?: string;
    email?: string;
    character?: CharacterId;
    kelas?: string;
    onboardingStep?: OnboardingStep;
  }
): Promise<void> {
  const payload: Record<string, string> = {};
  if (patch.nama !== undefined && patch.nama.trim()) {
    payload.nama = patch.nama.trim();
  }
  if (patch.email !== undefined && patch.email.trim()) {
    payload.email = patch.email.trim().toLowerCase();
  }
  if (patch.character !== undefined) {
    payload.character = patch.character;
  }
  if (patch.kelas !== undefined) {
    payload.kelas = patch.kelas.trim();
  }
  if (patch.onboardingStep !== undefined) {
    payload.onboardingStep = patch.onboardingStep;
  }
  if (Object.keys(payload).length === 0) return;
  await update(ref(database, `users/${uid}`), payload);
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

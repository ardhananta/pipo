import { AvatarId, GameCardInfo, LeaderboardEntry } from "./types";

export const GAMES: GameCardInfo[] = [
  {
    id: "math-swoosh",
    title: "Math Swoosh",
    subtitle: "Tebas angka yang benar dengan ayunan tanganmu!",
    materi: "Berhitung (SD Kelas 1–6)",
    gerakan: "Tebas kiri, tengah, atau kanan",
    ready: true,
    badge: "Siap Dimainkan",
    accent: "#D9D28B",
  },
  {
    id: "word-catch",
    title: "Word Catch",
    subtitle: "Miringkan tanganmu untuk menangkap huruf kosakata Inggris.",
    materi: "Kosakata Bahasa Inggris",
    gerakan: "Miringkan gelang kiri / kanan",
    ready: false,
    badge: "Segera Hadir",
    accent: "#B2BD7E",
  },
  {
    id: "eco-sort",
    title: "Eco Sort",
    subtitle: "Ayunkan sampah ke tempat daur ulang yang sesuai.",
    materi: "Memilah Sampah & Lingkungan",
    gerakan: "Ayun ke tempat sampah",
    ready: false,
    badge: "Segera Hadir",
    accent: "#8E9162",
  },
];

export const AVATARS: { id: AvatarId; label: string; bg: string }[] = [
  { id: "pipo-bot", label: "Pipo Bot", bg: "#D9D28B" },
  { id: "pipo-star", label: "Pipo Bintang", bg: "#E5C97B" },
  { id: "pipo-leaf", label: "Pipo Daun", bg: "#B2BD7E" },
  { id: "pipo-spark", label: "Pipo Kilat", bg: "#C8D597" },
  { id: "pipo-cloud", label: "Pipo Awan", bg: "#A4B89A" },
];

export const DAILY_MISSIONS = [
  {
    id: "m1",
    title: "Pemanasan Pipo",
    desc: "Mainkan 1 ronde Math Swoosh hari ini",
    reward: 2,
    target: 1,
  },
  {
    id: "m2",
    title: "Tebasan Jitu",
    desc: "Raih skor minimal 100 di Math Swoosh",
    reward: 3,
    target: 100,
  },
  {
    id: "m3",
    title: "Combo Hebat",
    desc: "Capai combo 4x berturut-turut",
    reward: 3,
    target: 4,
  },
];

export const DEMO_LEADERBOARD: LeaderboardEntry[] = [
  { uid: "demo-1", nama: "Raka", skor: 420 },
  { uid: "demo-2", nama: "Nadia", skor: 360 },
  { uid: "demo-3", nama: "Bima", skor: 290 },
  { uid: "demo-4", nama: "Sari", skor: 240 },
  { uid: "demo-5", nama: "Dito", skor: 180 },
];

export type ScreenId =
  | "splash"
  | "auth"
  | "home"
  | "connect"
  | "calibrate"
  | "game"
  | "result";

export type GameId = "home" | "math-swoosh" | "word-catch" | "eco-sort";

export type AvatarId = "pipo-bot" | "pipo-star" | "pipo-leaf" | "pipo-spark" | "pipo-cloud";

export type CharacterId = "dirga" | "nita";

export type OnboardingStep =
  | "character-select"
  | "closeup-profile"
  | "calibration"
  | "game-menu";

export type Difficulty = "mudah" | "sedang" | "seru";

export interface UserScore {
  skorTertinggi: number;
  terakhirMain: number;
}

export interface PlayerProfile {
  uid: string;
  email?: string;
  nama: string;
  avatar: AvatarId;
  character?: CharacterId;
  kelas?: string;
  onboardingStep?: OnboardingStep;
  totalBintang: number;
  isDemo?: boolean;
  scores?: Record<string, UserScore>;
}

export interface LeaderboardEntry {
  uid: string;
  nama: string;
  skor: number;
}

export interface GameCardInfo {
  id: Exclude<GameId, "home">;
  title: string;
  subtitle: string;
  materi: string;
  gerakan: string;
  ready: boolean;
  badge: string;
  accent: string;
}

export interface GameResult {
  gameId: Exclude<GameId, "home">;
  score: number;
  correct: number;
  wrong: number;
  maxCombo: number;
  starsEarned: number;
  isNewBest: boolean;
  difficulty: Difficulty;
  mode: "band" | "keyboard";
}

export interface MotionState {
  ax: number;
  ay: number;
  az: number;
  gx: number;
  gy: number;
  gz: number;
  lastGesture: "none" | "left" | "right" | "up" | "swoosh";
  timestamp: number;
}

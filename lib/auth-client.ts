"use client";

import { auth } from "./firebase";
import { CharacterId, OnboardingStep, PlayerProfile } from "./types";

const PROGRESS_STORAGE_PREFIX = "pipo_progress_v1:";

export interface ServerSessionUser {
  uid: string;
  email: string;
  nama: string;
  character?: CharacterId;
  kelas?: string;
  onboardingStep?: OnboardingStep;
}

export interface LocalOnboardingDraft {
  nama?: string;
  email?: string;
  character?: CharacterId;
  kelas?: string;
  onboardingStep?: OnboardingStep;
  updatedAt: number;
}

export interface OnboardingPatch {
  nama?: string;
  character?: CharacterId;
  kelas?: string;
  onboardingStep?: OnboardingStep;
}

export function saveLocalOnboarding(uid: string, patch: OnboardingPatch & { email?: string }): void {
  if (typeof window === "undefined" || !uid) return;
  try {
    const existing = loadLocalOnboarding(uid);
    const merged: LocalOnboardingDraft = {
      ...existing,
      ...(patch.nama !== undefined ? { nama: patch.nama } : {}),
      ...(patch.email !== undefined ? { email: patch.email } : {}),
      ...(patch.character !== undefined ? { character: patch.character } : {}),
      ...(patch.kelas !== undefined ? { kelas: patch.kelas } : {}),
      ...(patch.onboardingStep !== undefined
        ? { onboardingStep: patch.onboardingStep }
        : {}),
      updatedAt: Date.now(),
    };
    window.localStorage.setItem(
      `${PROGRESS_STORAGE_PREFIX}${uid}`,
      JSON.stringify(merged)
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function loadLocalOnboarding(uid: string): LocalOnboardingDraft | null {
  if (typeof window === "undefined" || !uid) return null;
  try {
    const raw = window.localStorage.getItem(`${PROGRESS_STORAGE_PREFIX}${uid}`);
    if (!raw) return null;
    return JSON.parse(raw) as LocalOnboardingDraft;
  } catch {
    return null;
  }
}

export async function fetchServerSession(): Promise<ServerSessionUser | null> {
  try {
    const res = await fetch("/api/auth/session", {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      authenticated?: boolean;
      user?: ServerSessionUser | null;
    };
    return data.authenticated && data.user ? data.user : null;
  } catch {
    return null;
  }
}

export async function syncServerSession(
  profile: Pick<
    PlayerProfile,
    "uid" | "nama" | "character" | "kelas" | "onboardingStep"
  > & { email?: string },
  forceRefreshToken = false
): Promise<ServerSessionUser | null> {
  const user = auth.currentUser;
  if (!user) return null;

  try {
    const idToken = await user.getIdToken(forceRefreshToken);
    const res = await fetch("/api/auth/session", {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        nama: profile.nama,
        character: profile.character,
        kelas: profile.kelas,
        onboardingStep: profile.onboardingStep,
      }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      authenticated?: boolean;
      user?: ServerSessionUser | null;
    };
    return data.authenticated && data.user ? data.user : null;
  } catch {
    return null;
  }
}

export async function updateServerSession(
  patch: OnboardingPatch
): Promise<ServerSessionUser | null> {
  try {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (auth.currentUser) {
      const idToken = await auth.currentUser.getIdToken();
      headers.Authorization = `Bearer ${idToken}`;
    }

    const res = await fetch("/api/auth/session", {
      method: "PATCH",
      credentials: "include",
      headers,
      body: JSON.stringify(patch),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      authenticated?: boolean;
      user?: ServerSessionUser | null;
    };
    return data.authenticated && data.user ? data.user : null;
  } catch {
    return null;
  }
}

export async function clearServerSession(): Promise<void> {
  try {
    await fetch("/api/auth/logout", {
      method: "POST",
      credentials: "include",
    });
  } catch {
    // Best-effort clear
  }
}

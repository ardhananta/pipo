"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { AuthScreen } from "./AuthScreen";
import { LandingPage } from "./LandingPage";
import {
  CharacterSelectScreen,
  SelectedCharacterId,
} from "./CharacterSelectScreen";
import { CloseupProfileScreen } from "./CloseupProfileScreen";
import { CalibrationScreen } from "./CalibrationScreen";
import { GameMenuItem, GameMenuScreen } from "./GameMenuScreen";
import { ObjectionSetupScreen } from "./ObjectionSetupScreen";
import { ObjectionGameScreen } from "./ObjectionGameScreen";
import { OnboardingStep, PlayerProfile } from "@/lib/types";
import { CalibrationResult, loadCalibrationData } from "@/lib/pipo-ble";
import { auth } from "@/lib/firebase";
import {
  fetchPlayerProfile,
  logoutPlayer,
  updatePlayerOnboarding,
} from "@/lib/firebase-service";
import {
  clearServerSession,
  fetchServerSession,
  loadLocalOnboarding,
  OnboardingPatch,
  saveLocalOnboarding,
  syncServerSession,
  updateServerSession,
} from "@/lib/auth-client";

type AppStep =
  | "landing"
  | "auth"
  | OnboardingStep
  | "player-setup"
  | "objection-game"
  | "game-soon";

export function PipoSwooshApp() {
  const [initializing, setInitializing] = useState(true);
  const [step, setStep] = useState<AppStep>("landing");
  const [profile, setProfile] = useState<PlayerProfile | null>(null);
  const [selectedCharacter, setSelectedCharacter] =
    useState<SelectedCharacterId>("dirga");
  const [playerClass, setPlayerClass] = useState<string>("");
  const [calibration, setCalibration] = useState<CalibrationResult | null>(null);
  const [selectedGame, setSelectedGame] = useState<GameMenuItem | null>(null);

  const persistProgress = useCallback(
    (uid: string | undefined, patch: OnboardingPatch) => {
      if (!uid || uid === "local") return;
      saveLocalOnboarding(uid, patch);
      void updateServerSession(patch);
      void updatePlayerOnboarding(uid, patch).catch(() => {
        // Best-effort remote sync; local + JWT session keep progress intact
      });
    },
    []
  );

  // Restore JWT session & Firebase auth state on mount so users who stop midway
  // through character creation resume right where they left off instead of going back to login.
  useEffect(() => {
    let cancelled = false;

    async function restoreSession() {
      try {
        const [serverSession] = await Promise.all([
          fetchServerSession(),
          auth.authStateReady(),
        ]);

        if (cancelled) return;

        const firebaseUser = auth.currentUser;

        if (firebaseUser) {
          const uid = firebaseUser.uid;
          const localDraft = loadLocalOnboarding(uid);

          let remoteProfile: PlayerProfile | null = null;
          try {
            remoteProfile = await fetchPlayerProfile(uid);
          } catch {
            // Fallback to JWT session / local draft if RTDB is unreachable
          }

          if (cancelled) return;

          const resolvedCharacter: SelectedCharacterId =
            remoteProfile?.character ??
            serverSession?.character ??
            localDraft?.character ??
            "dirga";
          const resolvedClass =
            remoteProfile?.kelas ??
            serverSession?.kelas ??
            localDraft?.kelas ??
            "";
          const resolvedStep: OnboardingStep =
            remoteProfile?.onboardingStep ??
            (serverSession?.uid === uid
              ? serverSession.onboardingStep
              : undefined) ??
            localDraft?.onboardingStep ??
            "character-select";
          const resolvedNama =
            remoteProfile?.nama ??
            (serverSession?.uid === uid ? serverSession.nama : undefined) ??
            localDraft?.nama ??
            firebaseUser.displayName ??
            firebaseUser.email?.split("@")[0] ??
            "Pemain Pipo";
          const resolvedEmail =
            remoteProfile?.email ??
            firebaseUser.email ??
            (serverSession?.uid === uid ? serverSession.email : undefined) ??
            localDraft?.email;

          const mergedProfile: PlayerProfile = {
            uid,
            email: resolvedEmail,
            nama: resolvedNama,
            avatar: remoteProfile?.avatar ?? "pipo-bot",
            character:
              remoteProfile?.character ??
              (serverSession?.uid === uid
                ? serverSession.character
                : undefined) ??
              localDraft?.character,
            kelas: resolvedClass || undefined,
            onboardingStep: resolvedStep,
            totalBintang: remoteProfile?.totalBintang ?? 0,
            scores: remoteProfile?.scores ?? {},
          };

          saveLocalOnboarding(uid, {
            nama: mergedProfile.nama,
            email: mergedProfile.email,
            character: mergedProfile.character,
            kelas: mergedProfile.kelas,
            onboardingStep: resolvedStep,
          });

          // Ensure HttpOnly JWT cookie is issued/synced for this active Firebase user
          if (!serverSession || serverSession.uid !== uid) {
            void syncServerSession(mergedProfile);
          }

          setProfile(mergedProfile);
          setSelectedCharacter(resolvedCharacter);
          setPlayerClass(resolvedClass);
          setCalibration(loadCalibrationData());
          setStep(resolvedStep);
          return;
        }

        if (serverSession) {
          const localDraft = loadLocalOnboarding(serverSession.uid);
          const resolvedCharacter: SelectedCharacterId =
            serverSession.character ?? localDraft?.character ?? "dirga";
          const resolvedClass = serverSession.kelas ?? localDraft?.kelas ?? "";
          const resolvedStep: OnboardingStep =
            serverSession.onboardingStep ??
            localDraft?.onboardingStep ??
            "character-select";

          setProfile({
            uid: serverSession.uid,
            email: serverSession.email,
            nama: serverSession.nama,
            avatar: "pipo-bot",
            character: serverSession.character ?? localDraft?.character,
            kelas: resolvedClass || undefined,
            onboardingStep: resolvedStep,
            totalBintang: 0,
          });
          setSelectedCharacter(resolvedCharacter);
          setPlayerClass(resolvedClass);
          setCalibration(loadCalibrationData());
          setStep(resolvedStep);
          return;
        }

        setStep("landing");
      } finally {
        if (!cancelled) {
          setInitializing(false);
        }
      }
    }

    void restoreSession();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleLogout = useCallback(async () => {
    await Promise.allSettled([logoutPlayer(), clearServerSession()]);
    setProfile(null);
    setSelectedCharacter("dirga");
    setPlayerClass("");
    setCalibration(null);
    setStep("auth");
  }, []);

  if (initializing) {
    return (
      <main className="min-h-screen w-full bg-white flex flex-col items-center justify-center gap-5 select-none">
        <img
          src="/assets/logo-pipo.webp"
          alt="Logo PiPo"
          className="w-[180px] sm:w-[220px] h-auto"
        />
        <div className="flex items-center gap-2 font-display text-lg font-bold text-[#FF8C00]">
          <Loader2 className="w-5 h-5 animate-spin" />
          Memuat sesi kamu...
        </div>
      </main>
    );
  }

  if (step === "landing") {
    return <LandingPage onContinue={() => setStep("auth")} />;
  }

  if (step === "auth") {
    return (
      <AuthScreen
        onAuthenticated={(loggedProfile) => {
          const nextStep: OnboardingStep =
            loggedProfile.onboardingStep ?? "character-select";
          setProfile(loggedProfile);
          if (loggedProfile.character) {
            setSelectedCharacter(loggedProfile.character);
          }
          setPlayerClass(loggedProfile.kelas ?? "");
          setCalibration(loadCalibrationData());
          setStep(nextStep);
        }}
      />
    );
  }

  if (step === "character-select") {
    return (
      <CharacterSelectScreen
        onSelectCharacter={(character) => {
          setSelectedCharacter(character);
          setProfile((prev) =>
            prev
              ? {
                  ...prev,
                  character,
                  onboardingStep: "closeup-profile",
                }
              : prev
          );
          persistProgress(profile?.uid, {
            character,
            onboardingStep: "closeup-profile",
          });
          setStep("closeup-profile");
        }}
        onLogout={() => {
          void handleLogout();
        }}
      />
    );
  }

  if (step === "closeup-profile") {
    return (
      <CloseupProfileScreen
        character={selectedCharacter}
        initialName={profile?.nama ?? ""}
        initialClass={playerClass}
        onBack={() => {
          setProfile((prev) =>
            prev ? { ...prev, onboardingStep: "character-select" } : prev
          );
          persistProgress(profile?.uid, {
            onboardingStep: "character-select",
          });
          setStep("character-select");
        }}
        onComplete={({ namaPanggilan, kelas }) => {
          setPlayerClass(kelas);
          const nextProfile: PlayerProfile = profile
            ? {
                ...profile,
                nama: namaPanggilan,
                character: selectedCharacter,
                kelas,
                onboardingStep: "calibration",
              }
            : {
                uid: "local",
                nama: namaPanggilan,
                avatar: "pipo-bot",
                character: selectedCharacter,
                kelas,
                onboardingStep: "calibration",
                totalBintang: 0,
              };
          setProfile(nextProfile);
          persistProgress(nextProfile.uid, {
            nama: namaPanggilan,
            character: selectedCharacter,
            kelas,
            onboardingStep: "calibration",
          });
          setStep("calibration");
        }}
      />
    );
  }

  if (step === "calibration") {
    return (
      <CalibrationScreen
        playerName={profile?.nama ?? "Teman Pipo"}
        onBack={() => {
          setProfile((prev) =>
            prev ? { ...prev, onboardingStep: "closeup-profile" } : prev
          );
          persistProgress(profile?.uid, {
            onboardingStep: "closeup-profile",
          });
          setStep("closeup-profile");
        }}
        onComplete={(result) => {
          setCalibration(result);
          setProfile((prev) =>
            prev ? { ...prev, onboardingStep: "game-menu" } : prev
          );
          persistProgress(profile?.uid, {
            onboardingStep: "game-menu",
          });
          setStep("game-menu");
        }}
      />
    );
  }

  if (step === "player-setup" && selectedGame) {
    return (
      <ObjectionSetupScreen
        gameTitle={selectedGame.title}
        playerName={profile?.nama ?? "Player 1"}
        playerCharacter={selectedCharacter}
        onBack={() => setStep("game-menu")}
        onStartGame={() => {
          if (selectedGame.id === "objection") {
            setStep("objection-game");
          } else {
            setStep("game-soon");
          }
        }}
      />
    );
  }

  if (step === "objection-game") {
    return (
      <ObjectionGameScreen
        p1Name={profile?.nama ?? "Player 1"}
        p2Name={selectedCharacter === "dirga" ? "Nita" : "Dirga"}
        p1Character={selectedCharacter}
        p2Character={selectedCharacter === "dirga" ? "nita" : "dirga"}
        onBack={() => setStep("player-setup")}
      />
    );
  }

  if (step === "game-soon" && selectedGame) {
    return (
      <main
        className="min-h-screen w-full flex flex-col items-center justify-center p-6 text-center gap-4 select-none"
        style={{ backgroundColor: "#FFF2D8" }}
      >
        <img
          src={selectedGame.image}
          alt={selectedGame.title}
          style={{ height: 260, width: "auto" }}
        />
        <p
          className="font-display font-semibold max-w-sm"
          style={{ color: "#8A4600", fontSize: 16 }}
        >
          {selectedGame.desc}
        </p>
        <div className="flex items-center gap-3 mt-2">
          <button
            type="button"
            onClick={() => setStep("player-setup")}
            className="cursor-pointer font-display font-bold px-6 py-3"
            style={{
              borderRadius: 18,
              border: "3px solid #FF8C00",
              backgroundColor: "#FFFFFF",
              color: "#FF8C00",
            }}
          >
            Kembali ke Lobby
          </button>
          <button
            type="button"
            onClick={() => setStep("game-menu")}
            className="cursor-pointer font-display font-bold px-6 py-3"
            style={{
              borderRadius: 18,
              backgroundColor: "#FF8C00",
              color: "#FFFFFF",
            }}
          >
            Pilih Game Lain
          </button>
        </div>
      </main>
    );
  }

  return (
    <GameMenuScreen
      playerName={profile?.nama ?? "Teman Pipo"}
      playerClass={playerClass}
      character={selectedCharacter}
      calibration={calibration}
      onSelectGame={(game) => {
        setSelectedGame(game);
        setStep("player-setup");
      }}
      onRecalibrate={() => {
        setProfile((prev) =>
          prev ? { ...prev, onboardingStep: "calibration" } : prev
        );
        persistProgress(profile?.uid, {
          onboardingStep: "calibration",
        });
        setStep("calibration");
      }}
      onChangeCharacter={() => {
        setProfile((prev) =>
          prev ? { ...prev, onboardingStep: "character-select" } : prev
        );
        persistProgress(profile?.uid, {
          onboardingStep: "character-select",
        });
        setStep("character-select");
      }}
      onLogout={() => {
        void handleLogout();
      }}
    />
  );
}

"use client";

import React, { useState } from "react";
import { AuthScreen } from "./AuthScreen";
import { LandingPage } from "./LandingPage";
import {
  CharacterSelectScreen,
  SelectedCharacterId,
} from "./CharacterSelectScreen";
import { CloseupProfileScreen } from "./CloseupProfileScreen";
import { GameMenuScreen } from "./GameMenuScreen";
import { PlayerProfile } from "@/lib/types";

type AppStep =
  | "landing"
  | "auth"
  | "character-select"
  | "closeup-profile"
  | "game-menu";

export function PipoSwooshApp() {
  const [step, setStep] = useState<AppStep>("landing");
  const [profile, setProfile] = useState<PlayerProfile | null>(null);
  const [selectedCharacter, setSelectedCharacter] =
    useState<SelectedCharacterId>("dirga");
  const [playerClass, setPlayerClass] = useState<string>("");

  if (step === "landing") {
    return <LandingPage onContinue={() => setStep("auth")} />;
  }

  if (step === "auth") {
    return (
      <AuthScreen
        onAuthenticated={(loggedProfile) => {
          setProfile(loggedProfile);
          setStep("character-select");
        }}
      />
    );
  }

  if (step === "character-select") {
    return (
      <CharacterSelectScreen
        onSelectCharacter={(character) => {
          setSelectedCharacter(character);
          setStep("closeup-profile");
        }}
      />
    );
  }

  if (step === "closeup-profile") {
    return (
      <CloseupProfileScreen
        character={selectedCharacter}
        initialName={profile?.nama ?? ""}
        onBack={() => setStep("character-select")}
        onComplete={({ namaPanggilan, kelas }) => {
          setPlayerClass(kelas);
          setProfile((prev) =>
            prev
              ? { ...prev, nama: namaPanggilan }
              : {
                  uid: "local",
                  nama: namaPanggilan,
                  avatar: "pipo-bot",
                  totalBintang: 0,
                }
          );
          setStep("game-menu");
        }}
      />
    );
  }

  return (
    <GameMenuScreen
      playerName={profile?.nama ?? "Teman Pipo"}
      playerClass={playerClass}
      character={selectedCharacter}
      onChangeCharacter={() => setStep("character-select")}
      onLogout={() => {
        setProfile(null);
        setPlayerClass("");
        setStep("auth");
      }}
    />
  );
}

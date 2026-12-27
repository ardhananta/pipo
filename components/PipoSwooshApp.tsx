"use client";

import React, { useState } from "react";
import { AuthScreen } from "./AuthScreen";
import { LandingPage } from "./LandingPage";
import {
  CharacterSelectScreen,
  SelectedCharacterId,
} from "./CharacterSelectScreen";
import { CloseupProfileScreen } from "./CloseupProfileScreen";
import { CalibrationScreen } from "./CalibrationScreen";
import { GameMenuScreen } from "./GameMenuScreen";
import { PlayerProfile } from "@/lib/types";
import { CalibrationResult } from "@/lib/pipo-ble";

type AppStep =
  | "landing"
  | "auth"
  | "character-select"
  | "closeup-profile"
  | "calibration"
  | "game-menu";

export function PipoSwooshApp() {
  const [step, setStep] = useState<AppStep>("landing");
  const [profile, setProfile] = useState<PlayerProfile | null>(null);
  const [selectedCharacter, setSelectedCharacter] =
    useState<SelectedCharacterId>("dirga");
  const [playerClass, setPlayerClass] = useState<string>("");
  const [calibration, setCalibration] = useState<CalibrationResult | null>(null);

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
          setStep("calibration");
        }}
      />
    );
  }

  if (step === "calibration") {
    return (
      <CalibrationScreen
        playerName={profile?.nama ?? "Teman Pipo"}
        onBack={() => setStep("closeup-profile")}
        onComplete={(result) => {
          setCalibration(result);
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
      calibration={calibration}
      onRecalibrate={() => setStep("calibration")}
      onChangeCharacter={() => setStep("character-select")}
      onLogout={() => {
        setProfile(null);
        setPlayerClass("");
        setCalibration(null);
        setStep("auth");
      }}
    />
  );
}

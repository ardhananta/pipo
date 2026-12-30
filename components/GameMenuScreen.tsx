"use client";

import React, { useEffect, useRef, useState } from "react";
import { LogOut, RefreshCw, SlidersHorizontal, X } from "lucide-react";
import { SelectedCharacterId } from "./CharacterSelectScreen";
import { CalibrationResult } from "@/lib/pipo-ble";
import { preloadChibiCharacters } from "@/lib/chibi-loader";

export interface GameMenuItem {
  id: string;
  title: string;
  image: string;
  desc: string;
}

const GAME_ITEMS: GameMenuItem[] = [
  {
    id: "aksara-wizard",
    title: "AksaraWizard",
    image: "/assets/aksara-wizard.webp",
    desc: "Tebak dan susun aksara Nusantara dengan kekuatan sihir gerakan tanganmu!",
  },
  {
    id: "pile-trash",
    title: "PileTrash",
    image: "/assets/pile-trash.webp",
    desc: "Pilah sampah organik, anorganik, dan daur ulang ke tempat yang tepat!",
  },
  {
    id: "objection",
    title: "Objection!",
    image: "/assets/objection.webp",
    desc: "Uji pengetahuan Pancasila dan kewarganegaraan lewat debat seru!",
  },
  {
    id: "dance",
    title: "Dance",
    image: "/assets/dance.webp",
    desc: "Ikuti irama musik dan gerakkan gelang sensor Pipo bersama temanmu!",
  },
];

interface GameMenuScreenProps {
  playerName: string;
  playerClass?: string;
  character: SelectedCharacterId;
  calibration?: CalibrationResult | null;
  onRecalibrate?: () => void;
  onChangeCharacter: () => void;
  onSelectGame?: (game: GameMenuItem) => void;
  onLogout: () => void;
}

export function GameMenuScreen({
  playerName,
  playerClass,
  character,
  calibration,
  onRecalibrate,
  onChangeCharacter,
  onSelectGame,
  onLogout,
}: GameMenuScreenProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const targetScrollRef = useRef(0);
  const [profileOpen, setProfileOpen] = useState(false);
  const [selectedGame, setSelectedGame] = useState<GameMenuItem | null>(null);

  // Preload model 3D karakter di background agar lobby Objection langsung tampil 3D tanpa jeda
  useEffect(() => {
    preloadChibiCharacters();
  }, []);

  // Smooth horizontal scroll mengikuti posisi kursor
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    let rafId = 0;
    const animate = () => {
      const current = el.scrollLeft;
      const target = targetScrollRef.current;
      const diff = target - current;
      if (Math.abs(diff) > 0.5) {
        el.scrollLeft = current + diff * 0.1;
      }
      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);

    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (selectedGame || profileOpen) return;
    const el = scrollRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    if (maxScroll <= 0) return;

    // Area nyaman 12%..88% agar mudah mencapai kartu paling kiri & paling kanan
    const ratio = (e.clientX / window.innerWidth - 0.12) / 0.76;
    const clamped = Math.max(0, Math.min(1, ratio));
    targetScrollRef.current = clamped * maxScroll;
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const el = scrollRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    if (maxScroll <= 0) return;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      targetScrollRef.current = Math.max(
        0,
        Math.min(maxScroll, targetScrollRef.current + e.deltaY)
      );
    }
  };

  return (
    <main
      onMouseMove={handleMouseMove}
      className="relative select-none overflow-hidden flex flex-col"
      style={{
        width: "100vw",
        height: "100vh",
        backgroundColor: "#FFF2D8",
      }}
    >
      {/* Top Bar: Logo PiPo (kiri) + Lingkaran profil oranye (kanan) */}
      <header
        className="w-full flex items-center justify-between shrink-0"
        style={{ padding: "22px 34px 10px 34px" }}
      >
        <img
          src="/assets/logo-pipo.webp"
          alt="Logo PiPo"
          style={{ width: 155, height: "auto" }}
          className="select-none"
        />

        <div className="relative">
          <button
            type="button"
            onClick={() => setProfileOpen((v) => !v)}
            aria-label="Profil pemain"
            className="cursor-pointer transition-transform hover:scale-105 active:scale-95 flex items-center justify-center shadow-sm"
            style={{
              width: 60,
              height: 60,
              borderRadius: "9999px",
              backgroundColor: "#FF8C00",
              border: "3px solid #FF8C00",
              overflow: "hidden",
            }}
          >
            <span className="sr-only">Profil {playerName}</span>
          </button>

          {profileOpen && (
            <div
              className="animate-pop-in"
              style={{
                position: "absolute",
                top: 72,
                right: 0,
                width: 240,
                borderRadius: 22,
                backgroundColor: "#FFFFFF",
                border: "3px solid #FF8C00",
                padding: 16,
                zIndex: 50,
                boxShadow: "0 12px 28px rgba(255, 140, 0, 0.16)",
              }}
            >
              <div className="flex items-center gap-3 mb-3">
                <div
                  style={{
                    width: 46,
                    height: 46,
                    borderRadius: 14,
                    backgroundColor: "#FFEED2",
                    overflow: "hidden",
                    flexShrink: 0,
                  }}
                >
                  <img
                    src={
                      character === "dirga"
                        ? "/assets/boychara-1.webp"
                        : "/assets/girlchara-1.webp"
                    }
                    alt={character}
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      transform: "scale(1.25)",
                    }}
                  />
                </div>
                <div className="min-w-0">
                  <div
                    className="font-display font-extrabold truncate"
                    style={{ color: "#FF8C00", fontSize: 17 }}
                  >
                    {playerName}
                  </div>
                  <div
                    className="font-display font-semibold truncate"
                    style={{ color: "#B57128", fontSize: 12 }}
                  >
                    {character === "dirga" ? "Dirga" : "Nita"}
                    {playerClass ? ` · ${playerClass}` : ""}
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                {onRecalibrate && (
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      onRecalibrate();
                    }}
                    className="w-full inline-flex items-center justify-center gap-2 font-display font-bold cursor-pointer transition-colors hover:bg-[#FFF3DC]"
                    style={{
                      borderRadius: 12,
                      border: "2px solid #FF8C00",
                      padding: "8px 12px",
                      fontSize: 13,
                      color: "#FF8C00",
                      backgroundColor: "#FFFFFF",
                    }}
                  >
                    <SlidersHorizontal className="w-4 h-4" /> Kalibrasi Ulang
                    {calibration ? ` (${calibration.threshold}g)` : ""}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    onChangeCharacter();
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 font-display font-bold cursor-pointer transition-colors hover:bg-[#FFF3DC]"
                  style={{
                    borderRadius: 12,
                    border: "2px solid #FF8C00",
                    padding: "8px 12px",
                    fontSize: 13,
                    color: "#FF8C00",
                    backgroundColor: "#FFFFFF",
                  }}
                >
                  <RefreshCw className="w-4 h-4" /> Ganti Karakter
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    onLogout();
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 font-display font-bold cursor-pointer transition-opacity hover:opacity-90"
                  style={{
                    borderRadius: 12,
                    padding: "8px 12px",
                    fontSize: 13,
                    color: "#FFFFFF",
                    backgroundColor: "#FF8C00",
                  }}
                >
                  <LogOut className="w-4 h-4" /> Keluar
                </button>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Area Carousel Kartu Game Horizontal (scroll mengikuti kursor) */}
      <section className="relative flex-1 flex items-center w-full min-h-0">
        <div
          ref={scrollRef}
          onWheel={handleWheel}
          className="no-scrollbar flex items-end w-full overflow-x-auto"
          style={{
            gap: "clamp(28px, 4vw, 56px)",
            paddingLeft: "clamp(48px, 7vw, 110px)",
            paddingRight: "clamp(48px, 7vw, 110px)",
            paddingTop: 28,
            paddingBottom: 34,
          }}
        >
          {GAME_ITEMS.map((game) => (
            <button
              key={game.id}
              type="button"
              onClick={() => {
                if (onSelectGame) {
                  onSelectGame(game);
                } else {
                  setSelectedGame(game);
                }
              }}
              aria-label={game.title}
              className="relative shrink-0 cursor-pointer transition-transform duration-300 ease-out hover:-translate-y-2 hover:scale-[1.03] active:scale-[0.98] focus:outline-none"
              style={{
                height: "clamp(340px, 58vh, 470px)",
                display: "flex",
                alignItems: "flex-end",
                justifyContent: "center",
                background: "transparent",
                border: "none",
                padding: 0,
              }}
            >
              <img
                src={game.image}
                alt={game.title}
                draggable={false}
                style={{
                  height: "100%",
                  width: "auto",
                  display: "block",
                  filter: "drop-shadow(0 10px 22px rgba(173, 102, 24, 0.16))",
                }}
              />
            </button>
          ))}
        </div>
      </section>

      {/* Modal preview saat kartu game diklik */}
      {selectedGame && (
        <div
          onClick={() => setSelectedGame(null)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 60,
            backgroundColor: "rgba(62, 39, 18, 0.42)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-pop-in flex flex-col items-center text-center"
            style={{
              width: "100%",
              maxWidth: 420,
              borderRadius: 28,
              backgroundColor: "#FFF8EB",
              border: "4px solid #FF8C00",
              padding: 24,
              position: "relative",
              boxShadow: "0 20px 44px rgba(62, 39, 18, 0.25)",
            }}
          >
            <button
              type="button"
              onClick={() => setSelectedGame(null)}
              aria-label="Tutup"
              className="cursor-pointer flex items-center justify-center"
              style={{
                position: "absolute",
                top: 14,
                right: 14,
                width: 36,
                height: 36,
                borderRadius: 12,
                backgroundColor: "#FFEED2",
                color: "#FF8C00",
              }}
            >
              <X className="w-5 h-5" />
            </button>

            <img
              src={selectedGame.image}
              alt={selectedGame.title}
              style={{
                height: 260,
                width: "auto",
                display: "block",
                marginBottom: 14,
              }}
            />

            <p
              className="font-display font-medium"
              style={{ fontSize: 15, color: "#8A4600", lineHeight: 1.4 }}
            >
              {selectedGame.desc}
            </p>

            <button
              type="button"
              onClick={() => setSelectedGame(null)}
              className="mt-5 w-full font-display font-extrabold cursor-pointer transition-opacity hover:opacity-90"
              style={{
                height: 50,
                borderRadius: 16,
                backgroundColor: "#FF8C00",
                color: "#FFFFFF",
                fontSize: 18,
              }}
            >
              Segera Hadir!
            </button>
          </div>
        </div>
      )}
    </main>
  );
}

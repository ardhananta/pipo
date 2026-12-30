"use client";

import React, { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { SelectedCharacterId } from "./CharacterSelectScreen";
import { Live2DCharacter } from "./Live2DCharacter";

interface CloseupProfileScreenProps {
  character: SelectedCharacterId;
  initialName?: string;
  initialClass?: string;
  onBack: () => void;
  onComplete: (data: { namaPanggilan: string; kelas: string }) => void;
}

function CuteStars() {
  return (
    <svg
      viewBox="0 0 110 110"
      className="w-full h-auto pointer-events-none select-none animate-float-mini"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <g transform="translate(60, 34) rotate(-14)">
        <path
          d="M0 -24 L6.5 -7.5 L24 -6.5 L10 5.5 L14.5 22.5 L0 12.5 L-14.5 22.5 L-10 5.5 L-24 -6.5 L-6.5 -7.5 Z"
          fill="#FFCC4D"
          stroke="#6A3E35"
          strokeWidth="4.2"
          strokeLinejoin="round"
        />
        <path
          d="M-3 -14 L1 -5 L10 -4"
          stroke="#FFE699"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      <g transform="translate(30, 78) rotate(10) scale(0.62)">
        <path
          d="M0 -24 L6.5 -7.5 L24 -6.5 L10 5.5 L14.5 22.5 L0 12.5 L-14.5 22.5 L-10 5.5 L-24 -6.5 L-6.5 -7.5 Z"
          fill="#FFCC4D"
          stroke="#6A3E35"
          strokeWidth="4.8"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

function CuteHearts() {
  return (
    <svg
      viewBox="0 0 115 95"
      className="w-full h-auto pointer-events-none select-none animate-float-mini"
      style={{ animationDelay: "0.6s" }}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <g transform="translate(42, 38) rotate(-12)">
        <path
          d="M0 24 C-2 22, -26 6, -26 -10 C-26 -20, -17 -26, -9 -26 C-3 -26, -1 -22, 0 -18 C1 -22, 3 -26, 9 -26 C17 -26, 26 -20, 26 -10 C26 6, 2 22, 0 24 Z"
          fill="#F58250"
          stroke="#6A3E35"
          strokeWidth="4.2"
          strokeLinejoin="round"
        />
        <path
          d="M-15 -14 C-11 -19, -5 -18, -3 -13"
          stroke="#FFC299"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
      </g>
      <g transform="translate(82, 66) rotate(12) scale(0.56)">
        <path
          d="M0 24 C-2 22, -26 6, -26 -10 C-26 -20, -17 -26, -9 -26 C-3 -26, -1 -22, 0 -18 C1 -22, 3 -26, 9 -26 C17 -26, 26 -20, 26 -10 C26 6, 2 22, 0 24 Z"
          fill="#F58250"
          stroke="#6A3E35"
          strokeWidth="5"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

export function CloseupProfileScreen({
  character,
  initialName = "",
  initialClass = "",
  onBack,
  onComplete,
}: CloseupProfileScreenProps) {
  const [namaPanggilan, setNamaPanggilan] = useState(
    initialName || (character === "dirga" ? "Dirga" : "Nita")
  );
  const [kelas, setKelas] = useState(initialClass);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaPanggilan.trim()) {
      setError("Tulis nama panggilanmu dulu ya!");
      return;
    }
    setError(null);
    onComplete({
      namaPanggilan: namaPanggilan.trim(),
      kelas: kelas.trim() || "SD",
    });
  };

  return (
    <main
      className="relative bg-white overflow-hidden flex items-center justify-center select-none"
      style={{ width: "100vw", height: "100vh", position: "relative", overflow: "hidden" }}
    >
      {/* Awan sudut kiri atas */}
      <div
        aria-hidden="true"
        className="pointer-events-none animate-cloud-left"
        style={{
          position: "fixed",
          top: "-5%",
          left: "-3%",
          zIndex: 0,
          width: "22%",
          minWidth: 160,
          maxWidth: 340,
        }}
      >
        <img
          src="/assets/awan-2.webp"
          alt=""
          className="w-full h-auto block -rotate-[6deg]"
        />
      </div>

      {/* Tombol kembali kecil di sudut kiri bawah */}
      <button
        type="button"
        onClick={onBack}
        aria-label="Kembali pilih karakter"
        className="inline-flex items-center gap-1.5 rounded-2xl bg-white px-4 py-2 font-display text-sm font-bold text-[#FF8C00] hover:bg-[#FFF5E6] transition-colors cursor-pointer"
        style={{
          position: "fixed",
          bottom: 20,
          left: 20,
          zIndex: 30,
          border: "2px solid rgba(255,140,0,0.65)",
        }}
      >
        <ArrowLeft className="w-4 h-4" /> Ganti Karakter
      </button>

      {/* Konten utama: Kiri Live2D Character, Kanan Form "Isi data kamu!" */}
      <div className="relative z-10 w-full max-w-[1200px] h-full flex flex-col md:flex-row items-center justify-center gap-4 md:gap-10 px-6">
        {/* KIRI: Karakter Live2D full-body */}
        <div
          className="relative flex items-center justify-center shrink-0 animate-pop-in"
          style={{ width: "min(48vw, 600px)", minWidth: 280 }}
        >
          {/* Dekorasi bintang (Dirga) / hati (Nita) */}
          {character === "dirga" ? (
            <div className="absolute top-[9%] left-[12%] w-[18%] z-20">
              <CuteStars />
            </div>
          ) : (
            <div className="absolute top-[1%] right-[14%] w-[18%] z-20">
              <CuteHearts />
            </div>
          )}

          <Live2DCharacter character={character} className="w-full" />
        </div>

        {/* KANAN: Judul "Isi data kamu!" + Kotak Krem Putus-Putus */}
        <div className="w-full max-w-[440px] flex flex-col items-start animate-slide-up">
          <h1 className="font-display text-[32px] sm:text-[40px] md:text-[46px] font-extrabold text-[#FF8C00] leading-none mb-4 tracking-tight">
            Isi data kamu!
          </h1>

          <form
            onSubmit={handleSubmit}
            className="w-full p-6 sm:p-7 flex flex-col gap-4 shadow-sm"
            style={{
              borderRadius: 28,
              border: "4px dashed #FF8C00",
              backgroundColor: "#FFEED2",
            }}
          >
            <div>
              <label
                htmlFor="closeup-nama"
                className="block font-display text-sm sm:text-base font-bold text-[#FF8C00] mb-1.5"
              >
                Nama Panggilan
              </label>
              <input
                id="closeup-nama"
                type="text"
                value={namaPanggilan}
                onChange={(e) => setNamaPanggilan(e.target.value)}
                maxLength={20}
                placeholder="Contoh: Bima"
                className="w-full h-12 rounded-[16px] border-[2.5px] border-[#FF8C00]/70 bg-white px-4 font-display text-base font-semibold text-[#8A4600] placeholder:text-[#FF8C00]/40 focus:outline-none focus:border-[#FF8C00] focus:ring-4 focus:ring-[#FF8C00]/15"
              />
            </div>

            <div>
              <label
                htmlFor="closeup-kelas"
                className="block font-display text-sm sm:text-base font-bold text-[#FF8C00] mb-1.5"
              >
                Kelas (opsional)
              </label>
              <input
                id="closeup-kelas"
                type="text"
                value={kelas}
                onChange={(e) => setKelas(e.target.value)}
                maxLength={15}
                placeholder="Contoh: Kelas 4 SD"
                className="w-full h-12 rounded-[16px] border-[2.5px] border-[#FF8C00]/70 bg-white px-4 font-display text-base font-semibold text-[#8A4600] placeholder:text-[#FF8C00]/40 focus:outline-none focus:border-[#FF8C00] focus:ring-4 focus:ring-[#FF8C00]/15"
              />
            </div>

            {error && (
              <p className="text-xs font-bold text-[#C75B00]">{error}</p>
            )}

            <button
              type="submit"
              className="mt-1 w-full rounded-[18px] font-display text-xl font-extrabold text-white tracking-wide hover:opacity-95 active:scale-[0.98] transition-all cursor-pointer shadow-sm"
              style={{
                height: 52,
                backgroundColor: "#FF8C00",
                color: "#FFFFFF",
                borderRadius: 18,
              }}
            >
              LANJUT
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}

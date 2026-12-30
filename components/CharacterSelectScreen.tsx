"use client";

import React from "react";
import { LogOut } from "lucide-react";

export type SelectedCharacterId = "dirga" | "nita";

interface CharacterSelectScreenProps {
  onSelectCharacter: (character: SelectedCharacterId) => void;
  onLogout?: () => void;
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
      {/* Bintang besar */}
      <g transform="translate(58, 36) rotate(-14)">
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
      {/* Bintang kecil */}
      <g transform="translate(28, 78) rotate(10) scale(0.62)">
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
      style={{ animationDelay: "0.7s" }}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Hati besar */}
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
      {/* Hati kecil */}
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

function CurvedName({
  text,
  id,
  curve = "arch",
}: {
  text: string;
  id: string;
  curve?: "arch" | "dip";
}) {
  // Path melengkung lembut seperti di UI Figma
  const d =
    curve === "arch"
      ? "M 20,90 Q 190,46 360,90"
      : "M 30,68 Q 190,104 350,62";

  return (
    <svg
      viewBox="0 0 380 120"
      className="w-full h-auto overflow-visible pointer-events-none select-none"
      aria-label={text}
    >
      <defs>
        <path id={id} d={d} fill="none" />
      </defs>
      <text
        fill="#FF8C00"
        stroke="#FFFFFF"
        strokeWidth="22"
        strokeLinejoin="round"
        paintOrder="stroke fill"
        fontFamily="var(--font-fredoka), Fredoka, sans-serif"
        fontWeight="800"
        fontSize="84"
        letterSpacing="2"
      >
        <textPath href={`#${id}`} startOffset="50%" textAnchor="middle">
          {text}
        </textPath>
      </text>
    </svg>
  );
}

export function CharacterSelectScreen({
  onSelectCharacter,
  onLogout,
}: CharacterSelectScreenProps) {
  return (
    <main className="relative h-screen w-screen bg-white overflow-hidden flex items-center justify-center select-none">
      {onLogout && (
        <button
          type="button"
          onClick={onLogout}
          aria-label="Keluar akun"
          className="inline-flex items-center gap-1.5 rounded-2xl bg-white px-4 py-2 font-display text-sm font-bold text-[#FF8C00] hover:bg-[#FFF5E6] transition-colors cursor-pointer"
          style={{
            position: "fixed",
            bottom: 20,
            left: 20,
            zIndex: 40,
            border: "2px solid rgba(255,140,0,0.65)",
          }}
        >
          <LogOut className="w-4 h-4" /> Keluar
        </button>
      )}
      {/* Awan sudut kiri atas (nempel tepi layar) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-[4%] -left-[3%] z-0 w-[23%] min-w-[160px] max-w-[360px] animate-cloud-left"
      >
        <img
          src="/assets/awan-2.webp"
          alt=""
          className="w-full h-auto block -rotate-[4deg]"
        />
      </div>

      {/* Awan sudut kanan atas (nempel tepi layar) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-[2%] -right-[3%] z-0 w-[21%] min-w-[150px] max-w-[330px] animate-cloud-right"
      >
        <img
          src="/assets/awan-2.webp"
          alt=""
          className="w-full h-auto block -scale-x-100 rotate-[12deg]"
        />
      </div>

      {/* Stage 1440x1024 agar posisi 100% sama persis dengan Figma tanpa scroll */}
      <div className="relative w-full h-full max-w-[min(100vw,140vh)] max-h-[min(100vh,72vw)] mx-auto">
        {/* Judul Tengah Atas */}
        <header className="pointer-events-none absolute top-[5.5%] left-1/2 -translate-x-1/2 z-30 text-center whitespace-nowrap">
          <h1 className="font-display font-extrabold text-[#FF8C00] leading-[0.92] tracking-tight">
            <span className="block text-[clamp(26px,4.4vw,62px)]">
              Tentukan!
            </span>
            <span className="block text-[clamp(18px,3vw,42px)] mt-0.5">
              Karakter mu!
            </span>
          </h1>
        </header>

        {/* === KIRI: DIRGA === */}
        <button
          type="button"
          onClick={() => onSelectCharacter("dirga")}
          aria-label="Pilih karakter Dirga"
          className="group absolute inset-0 pointer-events-none focus:outline-none"
        >
          {/* 2 Bintang kuning di kiri atas rambut Dirga */}
          <div className="absolute left-[11.5%] top-[16.5%] w-[10%] z-20">
            <CuteStars />
          </div>

          {/* Gambar karakter Dirga */}
          <img
            src="/assets/boychara-1.webp"
            alt="Dirga"
            className="pointer-events-auto cursor-pointer absolute left-[5.5%] top-[10%] w-[45.5%] h-auto z-10 transition-transform duration-300 group-hover:scale-[1.03]"
          />

          {/* Kartu krem Dirga */}
          <div className="pointer-events-auto cursor-pointer absolute left-[7.5%] top-[65%] w-[35.5%] h-[28%] rotate-[6.5deg] rounded-[clamp(16px,2.1vw,30px)] border-[clamp(2px,0.28vw,4px)] border-dashed border-[#FF8C00] bg-[#FFEED2] px-[2.4%] pt-[5.4%] pb-[2%] text-left z-20 transition-all duration-300 group-hover:scale-[1.03] group-hover:shadow-md">
            {/* Nama DIRGA melengkung menimpa garis atas kartu & bawah seragam */}
            <div className="absolute -top-[34%] left-1/2 -translate-x-1/2 w-[90%] z-30">
              <CurvedName text="DIRGA" id="curve-dirga" curve="arch" />
            </div>

            <p className="font-display text-[clamp(10px,1.55vw,22px)] font-medium text-[#FF8C00] leading-[1.3] tracking-tight">
              Saingan teman belajar
              <br />
              Nita! yang suka banget
              <br />
              sama pesawat terbang!
            </p>
          </div>
        </button>

        {/* === KANAN: NITA === */}
        <button
          type="button"
          onClick={() => onSelectCharacter("nita")}
          aria-label="Pilih karakter Nita"
          className="group absolute inset-0 pointer-events-none focus:outline-none"
        >
          {/* 2 Hati oranye tepat di atas kepala Nita */}
          <div className="absolute left-[75%] top-[8.5%] w-[9.5%] z-20">
            <CuteHearts />
          </div>

          {/* Gambar karakter Nita — menyatu rapi tanpa celah putih di atas kartu */}
          <img
            src="/assets/girlchara-1.webp"
            alt="Nita"
            className="pointer-events-auto cursor-pointer absolute left-[48%] top-[10.5%] w-[50%] h-auto rotate-[2.5deg] z-10 transition-transform duration-300 group-hover:scale-[1.03]"
          />

          {/* Kartu krem Nita */}
          <div className="pointer-events-auto cursor-pointer absolute left-[57%] top-[65%] w-[35.5%] h-[28%] -rotate-[10deg] rounded-[clamp(16px,2.1vw,30px)] border-[clamp(2px,0.28vw,4px)] border-dashed border-[#FF8C00] bg-[#FFEED2] px-[2.4%] pt-[5.4%] pb-[2%] text-left z-20 transition-all duration-300 group-hover:scale-[1.03] group-hover:shadow-md">
            {/* Nama NITA melengkung menimpa garis atas kartu & bawah seragam */}
            <div className="absolute -top-[34%] left-1/2 -translate-x-1/2 w-[88%] z-30">
              <CurvedName text="NITA" id="curve-nita" curve="dip" />
            </div>

            <p className="font-display text-[clamp(10px,1.55vw,22px)] font-medium text-[#FF8C00] leading-[1.3] tracking-tight">
              Saingan teman belajar
              <br />
              Dirga! yang suka
              <br />
              banget sama komputer!
            </p>
          </div>
        </button>
      </div>
    </main>
  );
}

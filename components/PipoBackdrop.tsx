"use client";

import React from "react";
import { GameId } from "@/lib/types";

interface PipoBackdropProps {
  variant: GameId;
}

function MiniBot({
  x,
  y,
  scale = 1,
  delay = "0s",
}: {
  x: number;
  y: number;
  scale?: number;
  delay?: string;
}) {
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <g
        className="animate-float-mini"
        style={{ animationDelay: delay, transformOrigin: "center" }}
      >
        <line
          x1="0"
          y1="-22"
          x2="0"
          y2="-30"
          stroke="#D9D28B"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle cx="0" cy="-32" r="4" fill="#D9D28B" />
        <rect
          x="-22"
          y="-20"
          width="44"
          height="34"
          rx="14"
          fill="#F4F1DE"
          stroke="#2F3A2B"
          strokeWidth="3"
        />
        <rect x="-15" y="-12" width="30" height="17" rx="7" fill="#2F3A2B" />
        <circle cx="-6" cy="-3.5" r="3" fill="#D9D28B" />
        <circle cx="6" cy="-3.5" r="3" fill="#D9D28B" />
        <ellipse cx="0" cy="24" rx="14" ry="5" fill="#2F3A2B" opacity="0.22" />
      </g>
    </g>
  );
}

function HeroRobot({
  pose = "ride",
}: {
  pose: "ride" | "slash" | "catch" | "sort";
}) {
  return (
    <g>
      {/* Tangan kiri */}
      <path
        d={
          pose === "catch"
            ? "M -58 20 Q -95 -25 -78 -72"
            : pose === "slash"
            ? "M -58 25 Q -98 10 -116 -18"
            : "M -58 25 Q -92 55 -76 82"
        }
        stroke="#2F3A2B"
        strokeWidth="22"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d={
          pose === "catch"
            ? "M -58 20 Q -95 -25 -78 -72"
            : pose === "slash"
            ? "M -58 25 Q -98 10 -116 -18"
            : "M -58 25 Q -92 55 -76 82"
        }
        stroke="#F4F1DE"
        strokeWidth="15"
        strokeLinecap="round"
        fill="none"
      />

      {/* Tangan kanan */}
      <path
        d={
          pose === "slash"
            ? "M 58 18 Q 108 -18 128 -68"
            : pose === "catch"
            ? "M 58 20 Q 98 -22 86 -70"
            : pose === "sort"
            ? "M 58 24 Q 112 8 134 -24"
            : "M 58 25 Q 92 52 78 82"
        }
        stroke="#2F3A2B"
        strokeWidth="22"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d={
          pose === "slash"
            ? "M 58 18 Q 108 -18 128 -68"
            : pose === "catch"
            ? "M 58 20 Q 98 -22 86 -70"
            : pose === "sort"
            ? "M 58 24 Q 112 8 134 -24"
            : "M 58 25 Q 92 52 78 82"
        }
        stroke="#F4F1DE"
        strokeWidth="15"
        strokeLinecap="round"
        fill="none"
      />

      {/* Gelang sensor kecil di pergelangan kanan */}
      {pose === "slash" && (
        <g transform="translate(120, -56) rotate(-25)">
          <rect
            x="-18"
            y="-10"
            width="36"
            height="20"
            rx="10"
            fill="#D9D28B"
            stroke="#2F3A2B"
            strokeWidth="3"
          />
          <circle cx="0" cy="0" r="4" fill="#2F3A2B" />
        </g>
      )}
      {pose === "sort" && (
        <g transform="translate(124, -14) rotate(12)">
          <rect
            x="-16"
            y="-9"
            width="32"
            height="18"
            rx="9"
            fill="#D9D28B"
            stroke="#2F3A2B"
            strokeWidth="3"
          />
          <circle cx="0" cy="0" r="3.5" fill="#2F3A2B" />
        </g>
      )}

      {/* Kaki */}
      <rect
        x="-38"
        y="80"
        width="28"
        height="42"
        rx="14"
        fill="#B2BD7E"
        stroke="#2F3A2B"
        strokeWidth="4"
      />
      <rect
        x="10"
        y="80"
        width="28"
        height="42"
        rx="14"
        fill="#B2BD7E"
        stroke="#2F3A2B"
        strokeWidth="4"
      />

      {/* Badan */}
      <rect
        x="-56"
        y="-6"
        width="112"
        height="96"
        rx="38"
        fill="#F4F1DE"
        stroke="#2F3A2B"
        strokeWidth="5"
      />
      {/* Panel dada */}
      <rect
        x="-34"
        y="22"
        width="68"
        height="42"
        rx="16"
        fill="#B2BD7E"
        stroke="#2F3A2B"
        strokeWidth="3"
      />
      <circle cx="-12" cy="43" r="6" fill="#D9D28B" stroke="#2F3A2B" strokeWidth="2.5" />
      <rect x="2" y="37" width="20" height="12" rx="6" fill="#2F3A2B" />

      {/* Kepala */}
      <g transform="translate(0, -68)">
        {/* Antena */}
        <line
          x1="0"
          y1="-48"
          x2="0"
          y2="-72"
          stroke="#2F3A2B"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <circle cx="0" cy="-78" r="11" fill="#D9D28B" stroke="#2F3A2B" strokeWidth="4" />

        {/* Telinga */}
        <rect x="-78" y="-22" width="16" height="40" rx="8" fill="#8E9162" stroke="#2F3A2B" strokeWidth="4" />
        <rect x="62" y="-22" width="16" height="40" rx="8" fill="#8E9162" stroke="#2F3A2B" strokeWidth="4" />

        {/* Helm kepala */}
        <rect
          x="-66"
          y="-52"
          width="132"
          height="98"
          rx="42"
          fill="#F4F1DE"
          stroke="#2F3A2B"
          strokeWidth="5"
        />
        {/* Visor */}
        <rect
          x="-48"
          y="-32"
          width="96"
          height="54"
          rx="22"
          fill="#2F3A2B"
        />
        {/* Mata ekspresif */}
        <ellipse cx="-20" cy="-6" rx="9" ry="11" fill="#D9D28B" />
        <ellipse cx="20" cy="-6" rx="9" ry="11" fill="#D9D28B" />
        <circle cx="-17" cy="-9" r="3.5" fill="#FFFFFF" />
        <circle cx="23" cy="-9" r="3.5" fill="#FFFFFF" />
        {/* Senyum */}
        <path
          d="M -14 10 Q 0 21 14 10"
          stroke="#B2BD7E"
          strokeWidth="4"
          strokeLinecap="round"
          fill="none"
        />
      </g>
    </g>
  );
}

function GiantMotionBand() {
  return (
    <g transform="translate(0, 74) rotate(-8)">
      {/* Cahaya bawah */}
      <ellipse cx="0" cy="48" rx="195" ry="42" fill="#D9D28B" opacity="0.2" className="animate-glow-pulse" />
      {/* Ring belakang gelang */}
      <ellipse
        cx="0"
        cy="0"
        rx="185"
        ry="58"
        fill="none"
        stroke="#2F3A2B"
        strokeWidth="46"
      />
      <ellipse
        cx="0"
        cy="0"
        rx="185"
        ry="58"
        fill="none"
        stroke="#B2BD7E"
        strokeWidth="36"
      />
      <ellipse
        cx="0"
        cy="-6"
        rx="185"
        ry="52"
        fill="none"
        stroke="#D9D28B"
        strokeWidth="10"
        opacity="0.7"
      />
      {/* Modul sensor gelang depan */}
      <g transform="translate(0, 52)">
        <rect
          x="-62"
          y="-24"
          width="124"
          height="48"
          rx="20"
          fill="#2F3A2B"
          stroke="#D9D28B"
          strokeWidth="4"
        />
        <rect x="-42" y="-12" width="44" height="24" rx="8" fill="#6A795D" />
        <circle cx="24" cy="0" r="9" fill="#D9D28B" />
        <circle cx="24" cy="0" r="4" fill="#2F3A2B" />
        {/* Indikator sinyal */}
        <path
          d="M -30 2 L -20 -6 L -12 4 L -5 -4"
          stroke="#D9D28B"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </g>
    </g>
  );
}

export function PipoBackdrop({ variant }: PipoBackdropProps) {
  const layerCls = (id: GameId) =>
    `absolute inset-0 transition-opacity duration-700 ease-in-out ${
      variant === id ? "opacity-100" : "opacity-0 pointer-events-none"
    }`;

  return (
    <div className="fixed inset-0 -z-10 overflow-hidden bg-[#5B6B50]">
      {/* Base atmosphere gradient */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 74% 38%, rgba(217,210,139,0.22) 0%, rgba(106,121,93,0.92) 48%, rgba(47,58,43,0.98) 100%)",
        }}
      />

      {/* Decorative subtle grid */}
      <div
        className="absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            "linear-gradient(to right, #D9D28B 1px, transparent 1px), linear-gradient(to bottom, #D9D28B 1px, transparent 1px)",
          backgroundSize: "56px 56px",
        }}
      />

      {/* VARIASI 1: UTAMA — Robot Pipo menaiki gelang motion raksasa */}
      <div className={layerCls("home")}>
        <svg
          viewBox="0 0 1280 720"
          className="absolute inset-0 w-full h-full object-cover"
          preserveAspectRatio="xMaxYMid slice"
        >
          {/* Glow lingkaran */}
          <circle cx="930" cy="360" r="260" fill="#D9D28B" opacity="0.12" className="animate-glow-pulse" />
          <circle cx="930" cy="360" r="190" fill="none" stroke="#D9D28B" strokeWidth="2" strokeDasharray="10 12" opacity="0.35" />

          {/* Robot kecil sekitar */}
          <MiniBot x={710} y={210} scale={0.95} delay="0.2s" />
          <MiniBot x={1155} y={230} scale={0.8} delay="1.1s" />
          <MiniBot x={1120} y={530} scale={0.7} delay="0.7s" />

          {/* Hero Pipo + Gelang Raksasa */}
          <g transform="translate(930, 350)">
            <g className="animate-float-slow">
              <GiantMotionBand />
              <g transform="translate(0, -18) scale(0.96)">
                <HeroRobot pose="ride" />
              </g>
            </g>
          </g>
        </svg>
      </div>

      {/* VARIASI 2: MATH SWOOSH — Robot menebas angka + jejak cahaya */}
      <div className={layerCls("math-swoosh")}>
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 75% 40%, rgba(217,210,139,0.28) 0%, rgba(106,121,93,0.4) 45%, rgba(47,58,43,0.85) 100%)",
          }}
        />
        <svg
          viewBox="0 0 1280 720"
          className="absolute inset-0 w-full h-full"
          preserveAspectRatio="xMaxYMid slice"
        >
          {/* Jejak swoosh cahaya */}
          <path
            d="M 650 540 C 780 340, 990 190, 1210 175"
            stroke="#D9D28B"
            strokeWidth="16"
            strokeLinecap="round"
            fill="none"
            opacity="0.35"
            className="animate-swoosh-dash"
          />
          <path
            d="M 690 560 C 830 390, 1020 250, 1190 215"
            stroke="#F4F1DE"
            strokeWidth="5"
            strokeLinecap="round"
            fill="none"
            opacity="0.75"
            className="animate-swoosh-dash"
          />

          {/* Angka-angka melayang */}
          {[
            { txt: "7 + 5", x: 740, y: 205, d: "0s" },
            { txt: "12", x: 1125, y: 185, d: "0.8s" },
            { txt: "3 × 4", x: 1110, y: 455, d: "1.4s" },
            { txt: "9", x: 760, y: 485, d: "0.4s" },
          ].map((item) => (
            <g
              key={item.txt}
              transform={`translate(${item.x}, ${item.y})`}
            >
              <g className="animate-float-medium" style={{ animationDelay: item.d }}>
                <rect
                  x="-54"
                  y="-30"
                  width="108"
                  height="60"
                  rx="20"
                  fill="#2F3A2B"
                  stroke="#D9D28B"
                  strokeWidth="4"
                  opacity="0.9"
                />
                <text
                  x="0"
                  y="10"
                  textAnchor="middle"
                  fill="#D9D28B"
                  fontSize="28"
                  fontWeight="700"
                  fontFamily="var(--font-fredoka), sans-serif"
                >
                  {item.txt}
                </text>
              </g>
            </g>
          ))}

          <g transform="translate(940, 360)">
            <g className="animate-float-medium">
              <GiantMotionBand />
              <g transform="translate(0, -14) scale(0.95)">
                <HeroRobot pose="slash" />
              </g>
            </g>
          </g>
        </svg>
      </div>

      {/* VARIASI 3: WORD CATCH — Robot menangkap huruf yang berjatuhan */}
      <div className={layerCls("word-catch")}>
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 75% 38%, rgba(178,189,126,0.3) 0%, rgba(106,121,93,0.45) 48%, rgba(47,58,43,0.88) 100%)",
          }}
        />
        <svg
          viewBox="0 0 1280 720"
          className="absolute inset-0 w-full h-full"
          preserveAspectRatio="xMaxYMid slice"
        >
          {[
            { ch: "A", x: 740, y: 170, d: "0s" },
            { ch: "P", x: 860, y: 120, d: "1.1s" },
            { ch: "P", x: 1020, y: 130, d: "0.5s" },
            { ch: "L", x: 1135, y: 190, d: "1.8s" },
            { ch: "E", x: 1110, y: 390, d: "0.9s" },
          ].map((item, i) => (
            <g key={i} transform={`translate(${item.x}, ${item.y})`}>
              <g className="animate-fall-soft" style={{ animationDelay: item.d }}>
                <rect
                  x="-30"
                  y="-30"
                  width="60"
                  height="60"
                  rx="18"
                  fill="#B2BD7E"
                  stroke="#2F3A2B"
                  strokeWidth="4"
                />
                <text
                  x="0"
                  y="11"
                  textAnchor="middle"
                  fill="#2F3A2B"
                  fontSize="32"
                  fontWeight="800"
                  fontFamily="var(--font-fredoka), sans-serif"
                >
                  {item.ch}
                </text>
              </g>
            </g>
          ))}
          <MiniBot x={715} y={450} scale={0.85} delay="0.3s" />
          <g transform="translate(940, 385)">
            <g className="animate-float-slow">
              <GiantMotionBand />
              <g transform="translate(0, -14) scale(0.92)">
                <HeroRobot pose="catch" />
              </g>
            </g>
          </g>
        </svg>
      </div>

      {/* VARIASI 4: ECO SORT — Robot mengayun sampah ke tempatnya */}
      <div className={layerCls("eco-sort")}>
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 75% 42%, rgba(142,145,98,0.34) 0%, rgba(106,121,93,0.45) 48%, rgba(47,58,43,0.88) 100%)",
          }}
        />
        <svg
          viewBox="0 0 1280 720"
          className="absolute inset-0 w-full h-full"
          preserveAspectRatio="xMaxYMid slice"
        >
          {/* Tempat sampah pilah kiri & kanan */}
          {[
            { label: "Organik", color: "#B2BD7E", x: 745, y: 490 },
            { label: "Daur Ulang", color: "#D9D28B", x: 1140, y: 490 },
          ].map((bin) => (
            <g key={bin.label} transform={`translate(${bin.x}, ${bin.y})`}>
              <rect
                x="-52"
                y="-38"
                width="104"
                height="92"
                rx="18"
                fill={bin.color}
                stroke="#2F3A2B"
                strokeWidth="4"
              />
              <rect x="-58" y="-50" width="116" height="18" rx="9" fill="#2F3A2B" />
              <text
                x="0"
                y="14"
                textAnchor="middle"
                fill="#2F3A2B"
                fontSize="16"
                fontWeight="800"
                fontFamily="var(--font-nunito), sans-serif"
              >
                {bin.label}
              </text>
            </g>
          ))}

          {/* Garis ayunan */}
          <path
            d="M 940 270 Q 1085 210 1135 415"
            stroke="#D9D28B"
            strokeWidth="6"
            strokeDasharray="10 10"
            fill="none"
            opacity="0.65"
          />

          {/* Botol/daun melayang */}
          <g transform="translate(1070, 260)">
            <g className="animate-float-medium">
              <circle cx="0" cy="0" r="30" fill="#2F3A2B" stroke="#D9D28B" strokeWidth="4" />
              <path
                d="M -8 12 C -12 -6, 6 -16, 12 -10 C 12 6, 4 14, -8 12 Z"
                fill="#B2BD7E"
              />
            </g>
          </g>

          <g transform="translate(935, 345)">
            <g className="animate-float-slow">
              <GiantMotionBand />
              <g transform="translate(0, -14) scale(0.9)">
                <HeroRobot pose="sort" />
              </g>
            </g>
          </g>
        </svg>
      </div>

      {/* Vignette gelap di bagian kiri supaya judul dan UI sangat terbaca */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "linear-gradient(90deg, rgba(34,43,31,0.88) 0%, rgba(47,58,43,0.68) 38%, rgba(47,58,43,0.18) 68%, rgba(34,43,31,0.12) 100%)",
        }}
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "linear-gradient(180deg, rgba(34,43,31,0.45) 0%, rgba(34,43,31,0) 22%, rgba(34,43,31,0) 74%, rgba(34,43,31,0.62) 100%)",
        }}
      />
    </div>
  );
}

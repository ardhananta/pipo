import React from "react";

interface PipoLogoProps {
  size?: "sm" | "md" | "lg";
  showSubtitle?: boolean;
}

export function PipoLogo({ size = "md", showSubtitle = false }: PipoLogoProps) {
  const dim = size === "lg" ? 72 : size === "sm" ? 36 : 48;
  const titleCls =
    size === "lg"
      ? "text-4xl md:text-5xl"
      : size === "sm"
      ? "text-xl"
      : "text-2xl md:text-3xl";

  return (
    <div className="inline-flex items-center gap-3 select-none">
      <div
        className="relative flex items-center justify-center rounded-2xl bg-[#D9D28B] shadow-lg shadow-[#222B1F]/40"
        style={{ width: dim, height: dim }}
      >
        <svg
          viewBox="0 0 64 64"
          className="w-[82%] h-[82%]"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Jejak swoosh */}
          <path
            d="M10 42 C 18 14, 46 10, 56 26"
            stroke="#2F3A2B"
            strokeWidth="4.5"
            strokeLinecap="round"
            opacity="0.28"
          />
          {/* Gelang sensor */}
          <rect
            x="14"
            y="21"
            width="36"
            height="24"
            rx="12"
            fill="#2F3A2B"
          />
          {/* Layar wajah Pipo */}
          <rect
            x="20"
            y="26"
            width="24"
            height="14"
            rx="6"
            fill="#B2BD7E"
          />
          {/* Mata ceria */}
          <circle cx="27.5" cy="33" r="2.7" fill="#2F3A2B" />
          <circle cx="36.5" cy="33" r="2.7" fill="#2F3A2B" />
          {/* Antena */}
          <line
            x1="32"
            y1="21"
            x2="32"
            y2="13"
            stroke="#2F3A2B"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <circle cx="32" cy="11" r="4" fill="#6A795D" stroke="#2F3A2B" strokeWidth="2.5" />
          {/* Swoosh kilat */}
          <path
            d="M16 48 Q 32 56 49 44"
            stroke="#6A795D"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        </svg>
      </div>
      <div className="flex flex-col leading-none">
        <span
          className={`font-display font-bold tracking-tight text-[#F8F6E8] ${titleCls}`}
        >
          Pipo<span className="text-[#D9D28B]">Swoosh</span>
        </span>
        {showSubtitle && (
          <span className="mt-1 text-xs md:text-sm font-semibold tracking-wide text-[#D9D28B]/90 uppercase">
            Game Edukasi Motion IoT
          </span>
        )}
      </div>
    </div>
  );
}

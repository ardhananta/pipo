import React from "react";
import { AvatarId } from "@/lib/types";
import { AVATARS } from "@/lib/game-data";

interface PipoAvatarProps {
  avatar: AvatarId;
  size?: number;
  className?: string;
}

export function PipoAvatar({
  avatar,
  size = 44,
  className = "",
}: PipoAvatarProps) {
  const meta = AVATARS.find((a) => a.id === avatar) ?? AVATARS[0];

  return (
    <div
      className={`shrink-0 rounded-2xl flex items-center justify-center shadow-inner border-2 border-[#2F3A2B]/30 ${className}`}
      style={{ width: size, height: size, backgroundColor: meta.bg }}
      aria-label={meta.label}
    >
      <svg
        viewBox="0 0 64 64"
        className="w-[82%] h-[82%]"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Aksesori atas berbeda per avatar */}
        {avatar === "pipo-bot" && (
          <>
            <line x1="32" y1="16" x2="32" y2="9" stroke="#2F3A2B" strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="32" cy="8" r="4" fill="#6A795D" stroke="#2F3A2B" strokeWidth="2.5" />
          </>
        )}
        {avatar === "pipo-star" && (
          <path
            d="M32 4 L35 12 L43 12 L36.5 16.5 L39 24 L32 19.5 L25 24 L27.5 16.5 L21 12 L29 12 Z"
            fill="#F8F6E8"
            stroke="#2F3A2B"
            strokeWidth="2.2"
          />
        )}
        {avatar === "pipo-leaf" && (
          <path
            d="M32 18 C 32 8, 44 6, 48 14 C 42 18, 36 18, 32 18 Z"
            fill="#6A795D"
            stroke="#2F3A2B"
            strokeWidth="2.5"
          />
        )}
        {avatar === "pipo-spark" && (
          <path
            d="M35 4 L26 16 H33 L29 24 L40 12 H33 L35 4 Z"
            fill="#F8F6E8"
            stroke="#2F3A2B"
            strokeWidth="2"
          />
        )}
        {avatar === "pipo-cloud" && (
          <circle cx="32" cy="11" r="6" fill="#F8F6E8" stroke="#2F3A2B" strokeWidth="2.5" />
        )}

        {/* Kepala robot */}
        <rect
          x="12"
          y="18"
          width="40"
          height="32"
          rx="14"
          fill="#2F3A2B"
        />
        {/* Visor */}
        <rect
          x="18"
          y="25"
          width="28"
          height="16"
          rx="7"
          fill="#F8F6E8"
        />
        {/* Mata */}
        <circle cx="26.5" cy="33" r="3" fill="#2F3A2B" />
        <circle cx="37.5" cy="33" r="3" fill="#2F3A2B" />
        <circle cx="27.5" cy="31.8" r="1" fill="#D9D28B" />
        <circle cx="38.5" cy="31.8" r="1" fill="#D9D28B" />
        {/* Senyum kecil */}
        <path
          d="M28 45 Q32 48 36 45"
          stroke="#D9D28B"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        {/* Telinga samping */}
        <rect x="7" y="29" width="5" height="11" rx="2.5" fill="#6A795D" stroke="#2F3A2B" strokeWidth="2" />
        <rect x="52" y="29" width="5" height="11" rx="2.5" fill="#6A795D" stroke="#2F3A2B" strokeWidth="2" />
      </svg>
    </div>
  );
}

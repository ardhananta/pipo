"use client";

import React, { useEffect, useState } from "react";
import { SelectedCharacterId } from "./CharacterSelectScreen";

interface Live2DCharacterProps {
  character: SelectedCharacterId;
  className?: string;
}

export function Live2DCharacter({
  character,
  className = "",
}: Live2DCharacterProps) {
  const [parallax, setParallax] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2; // -1..1
      const ny = (e.clientY / window.innerHeight - 0.5) * 2; // -1..1
      setParallax({ x: nx, y: ny });
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  const headTransform = `translate(${parallax.x * 5}px, ${parallax.y * 3}px) rotate(${parallax.x * 2.4}deg)`;
  const bodyTransform = `translate(${parallax.x * 2.2}px, ${parallax.y * 1.2}px)`;
  const hairBackTransform = `translate(${parallax.x * -3.5}px, ${parallax.y * 2}px)`;

  if (character === "dirga") {
    return (
      <div
        className={`relative select-none pointer-events-none ${className}`}
        style={{ width: "100%", aspectRatio: "2100 / 1920" }}
      >
        {/* Belakang baju (di belakang kaki, tetap ikut napas & parallax torso) */}
        <div
          className="absolute inset-0 transition-transform duration-200 ease-out"
          style={{ transform: bodyTransform }}
        >
          <div
            className="absolute inset-0 l2d-breath"
            style={{ transformOrigin: "53% 62%" }}
          >
            <img
              src="/assets/boypartboy/behind-torso.webp"
              alt=""
              className="absolute inset-0 w-full h-full object-contain"
            />
          </div>
        </div>

        {/* Kaki (menapak stabil di tanah) */}
        <img
          src="/assets/boypartboy/boy-leg.webp"
          alt=""
          className="absolute inset-0 w-full h-full object-contain"
        />

        {/* Upper body wrapper (napas + parallax Live2D) */}
        <div
          className="absolute inset-0 transition-transform duration-200 ease-out"
          style={{ transform: bodyTransform }}
        >
          <div
            className="absolute inset-0 l2d-breath"
            style={{ transformOrigin: "53% 62%" }}
          >
            {/* Lengan kiri */}
            <img
              src="/assets/boypartboy/arm-l.webp"
              alt=""
              className="absolute inset-0 w-full h-full object-contain l2d-arm-l"
              style={{ transformOrigin: "64% 40%" }}
            />

            {/* Torso depan */}
            <img
              src="/assets/boypartboy/boy-torso.webp"
              alt="Dirga"
              className="absolute inset-0 w-full h-full object-contain"
            />

            {/* Dasi mengayun lembut */}
            <img
              src="/assets/boypartboy/tie.webp"
              alt=""
              className="absolute inset-0 w-full h-full object-contain l2d-tie"
              style={{ transformOrigin: "55% 43%" }}
            />

            {/* Lengan kanan (menjangkau ke depan) */}
            <img
              src="/assets/boypartboy/arm-r.webp"
              alt=""
              className="absolute inset-0 w-full h-full object-contain l2d-arm-r"
              style={{ transformOrigin: "44% 38%" }}
            />

            {/* Kepala + Ahoge (parallax lebih responsif seperti Live2D) */}
            <div
              className="absolute inset-0 transition-transform duration-150 ease-out"
              style={{
                transform: headTransform,
                transformOrigin: "50% 36%",
              }}
            >
              <div
                className="absolute inset-0 l2d-head"
                style={{ transformOrigin: "50% 36%" }}
              >
                <img
                  src="/assets/boypartboy/head.webp"
                  alt=""
                  className="absolute inset-0 w-full h-full object-contain"
                />
                <img
                  src="/assets/boypartboy/ahoge.webp"
                  alt=""
                  className="absolute inset-0 w-full h-full object-contain l2d-ahoge"
                  style={{ transformOrigin: "45% 10%" }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // NITA (12 layer bodypartgirl)
  return (
    <div
      className={`relative select-none pointer-events-none ${className}`}
      style={{ width: "100%", aspectRatio: "2100 / 1920" }}
    >
      {/* Rambut belakang (parallax berlawanan + sway lembut) */}
      <div
        className="absolute inset-0 transition-transform duration-200 ease-out"
        style={{ transform: hairBackTransform }}
      >
        <img
          src="/assets/bodypartgirl/rambut-belakang.webp"
          alt=""
          className="absolute inset-0 w-full h-full object-contain l2d-hair-back"
          style={{ transformOrigin: "51% 24%" }}
        />
      </div>

      {/* Rok belakang (di belakang kaki) */}
      <img
        src="/assets/bodypartgirl/behind-rok.webp"
        alt=""
        className="absolute inset-0 w-full h-full object-contain l2d-skirt"
        style={{ transformOrigin: "51% 52%" }}
      />

      {/* Kaki kanan & kiri (menapak stabil) */}
      <img
        src="/assets/bodypartgirl/kaki-kanan.webp"
        alt=""
        className="absolute inset-0 w-full h-full object-contain"
      />
      <img
        src="/assets/bodypartgirl/kaki-kiri.webp"
        alt=""
        className="absolute inset-0 w-full h-full object-contain"
      />

      {/* Upper body wrapper (napas + parallax Live2D) */}
      <div
        className="absolute inset-0 transition-transform duration-200 ease-out"
        style={{ transform: bodyTransform }}
      >
        <div
          className="absolute inset-0 l2d-breath"
          style={{ transformOrigin: "54% 58%" }}
        >
          {/* Rok depan */}
          <img
            src="/assets/bodypartgirl/rok.webp"
            alt=""
            className="absolute inset-0 w-full h-full object-contain l2d-skirt"
            style={{ transformOrigin: "51% 52%" }}
          />

          {/* Torso bawah */}
          <img
            src="/assets/bodypartgirl/torso-bawah.webp"
            alt=""
            className="absolute inset-0 w-full h-full object-contain"
          />

          {/* Tangan kiri */}
          <img
            src="/assets/bodypartgirl/tangan-kiri.webp"
            alt=""
            className="absolute inset-0 w-full h-full object-contain l2d-arm-l"
            style={{ transformOrigin: "65% 40%" }}
          />

          {/* Torso depan */}
          <img
            src="/assets/bodypartgirl/torso.webp"
            alt="Nita"
            className="absolute inset-0 w-full h-full object-contain"
          />

          {/* Pita dasi mengayun lembut */}
          <img
            src="/assets/bodypartgirl/tie.webp"
            alt=""
            className="absolute inset-0 w-full h-full object-contain l2d-tie"
            style={{ transformOrigin: "57% 41%" }}
          />

          {/* Tangan kanan (menjangkau ke depan) */}
          <img
            src="/assets/bodypartgirl/tangan-kanan.webp"
            alt=""
            className="absolute inset-0 w-full h-full object-contain l2d-arm-r"
            style={{ transformOrigin: "45% 36%" }}
          />

          {/* Kepala + Ahoge */}
          <div
            className="absolute inset-0 transition-transform duration-150 ease-out"
            style={{
              transform: headTransform,
              transformOrigin: "52% 38%",
            }}
          >
            <div
              className="absolute inset-0 l2d-head"
              style={{ transformOrigin: "52% 38%" }}
            >
              <img
                src="/assets/bodypartgirl/kepala.webp"
                alt=""
                className="absolute inset-0 w-full h-full object-contain"
              />
              <img
                src="/assets/bodypartgirl/ahoge.webp"
                alt=""
                className="absolute inset-0 w-full h-full object-contain l2d-ahoge"
                style={{ transformOrigin: "48% 7%" }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

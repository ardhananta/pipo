"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";

interface LandingPageProps {
  onContinue: () => void;
}

export function LandingPage({ onContinue }: LandingPageProps) {
  const [transitioning, setTransitioning] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startedRef = useRef(false);
  const onContinueRef = useRef(onContinue);

  useEffect(() => {
    onContinueRef.current = onContinue;
  }, [onContinue]);

  const handleContinue = useCallback(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    setTransitioning(true);
    timerRef.current = setTimeout(() => {
      onContinueRef.current();
    }, 880);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        handleContinue();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleContinue]);

  // Bersihkan timer hanya saat komponen benar-benar di-unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  return (
    <main
      onClick={handleContinue}
      role="button"
      tabIndex={0}
      aria-label="Lanjut ke halaman login"
      className="relative min-h-screen w-full bg-white overflow-hidden flex items-center justify-center cursor-pointer select-none px-6"
    >
      {/* KIRI ATAS: 2 awan saling menimpa + Buku 2 (buku bintang) di depan awan */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed -top-6 -left-8 sm:-left-6 z-0 w-[290px] sm:w-[390px] md:w-[460px] lg:w-[520px] h-[250px] sm:h-[320px] md:h-[360px] transition-opacity duration-500 ${
          transitioning ? "opacity-0" : "opacity-100"
        }`}
      >
        {/* Awan belakang */}
        <div className="absolute top-0 -left-10 w-[80%] animate-cloud-left-alt">
          <img
            src="/assets/awan-2.webp"
            alt=""
            className="w-full h-auto block"
          />
        </div>
        {/* Awan depan */}
        <div className="absolute top-[56px] sm:top-[76px] md:top-[90px] left-0 w-[92%] animate-cloud-left">
          <img
            src="/assets/awan-1.webp"
            alt=""
            className="w-full h-auto block"
          />
        </div>
       
      </div>

      {/* KANAN ATAS: 2 awan saling menimpa */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed -top-6 -right-8 sm:-right-6 z-0 w-[290px] sm:w-[390px] md:w-[460px] lg:w-[520px] h-[240px] sm:h-[300px] md:h-[340px] transition-opacity duration-500 ${
          transitioning ? "opacity-0" : "opacity-100"
        }`}
      >
        {/* Awan belakang */}
        <div className="absolute top-0 -right-10 w-[80%] animate-cloud-right-alt">
          <img
            src="/assets/awan-2.webp"
            alt=""
            className="w-full h-auto -scale-x-100 block"
          />
        </div>
        {/* Awan depan */}
        <div className="absolute top-[54px] sm:top-[72px] md:top-[84px] right-0 w-[90%] animate-cloud-right">
          <img
            src="/assets/awan-2.webp"
            alt=""
            className="w-full h-auto -scale-x-100 block"
          />
        </div>
      </div>

      {/* KIRI BAWAH: 1 awan */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed bottom-[4%] sm:bottom-[5%] left-[5%] sm:left-[7%] z-0 w-[230px] sm:w-[310px] md:w-[380px] lg:w-[430px] transition-opacity duration-500 ${
          transitioning ? "opacity-0" : "opacity-100"
        }`}
      >
        <div className="animate-cloud-left">
          <img
            src="/assets/awan-2.webp"
            alt=""
            className="w-full h-auto block"
          />
        </div>
      </div>

      {/* KANAN BAWAH: 1 awan + 2 Buku 1 bertumpuk miring */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed bottom-[4%] sm:bottom-[5%] right-[5%] sm:right-[7%] z-0 w-[240px] sm:w-[320px] md:w-[390px] lg:w-[440px] transition-opacity duration-500 ${
          transitioning ? "opacity-0" : "opacity-100"
        }`}
      >
        <div className="animate-cloud-right">
          <img
            src="/assets/awan-2.webp"
            alt=""
            className="w-full h-auto block"
          />
        </div>
        {/* Buku 1 belakang (agak ke atas & tegak) */}
        <img
          src="/assets/buku-1.webp"
          alt=""
          className="absolute -top-[18%] right-[14%] w-[36%] h-auto -rotate-12 z-10 animate-float-mini"
        />
        {/* Buku 1 depan (lebih miring ke kanan) */}
        <img
          src="/assets/buku-1.webp"
          alt=""
          className="absolute top-[6%] right-[0%] w-[39%] h-auto rotate-[16deg] z-20 animate-float-mini"
          style={{ animationDelay: "0.8s" }}
        />
      </div>

      {/* TENGAH: Pesawat kertas (diam sampai klik transisi) + Logo PiPo + teks */}
      <div className="relative z-10 flex flex-col items-center justify-center text-center -mt-4">
        <div className="relative flex items-center justify-center">
          {/* Pesawat kertas menyatu dengan ujung kiri huruf P pada logo PiPo */}
          <img
            src="/assets/pesawat-1.webp"
            alt=""
            aria-hidden="true"
            className={`hidden sm:block absolute -left-[195px] md:-left-[260px] lg:-left-[278px] top-[34%] w-[195px] md:w-[260px] lg:w-[285px] h-auto z-0 ${
              transitioning ? "animate-plane-fly" : ""
            }`}
          />

          {/* Logo PiPo (diam, memudar saat transisi) */}
          <img
            src="/assets/logo-pipo.webp"
            alt="Logo PiPo"
            className={`relative z-10 w-[240px] sm:w-[295px] md:w-[350px] lg:w-[380px] h-auto select-none transition-opacity duration-500 ${
              transitioning ? "opacity-0" : "opacity-100"
            }`}
          />
        </div>

        {/* Pesawat untuk layar sangat kecil */}
        <img
          src="/assets/pesawat-1.webp"
          alt=""
          aria-hidden="true"
          className={`sm:hidden w-[150px] h-auto mt-2 ${
            transitioning ? "animate-plane-fly" : ""
          }`}
        />

        {/* Teks ajakan (diam, memudar saat transisi) */}
        <p
          className={`mt-6 font-display text-lg sm:text-xl md:text-[24px] lg:text-[26px] font-normal text-[#FF8C00] leading-[1.32] tracking-tight transition-opacity duration-500 ${
            transitioning ? "opacity-0" : "opacity-100"
          }`}
        >
          Hai teman! Ayo main &amp; Belajar!
          <br />
          Click untuk lanjutkan!
        </p>
      </div>
    </main>
  );
}

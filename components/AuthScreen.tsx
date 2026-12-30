"use client";

import React, { useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { PlayerProfile } from "@/lib/types";
import {
  loginPlayer,
  registerPlayer,
  translateAuthError,
} from "@/lib/firebase-service";
import {
  loadLocalOnboarding,
  saveLocalOnboarding,
  syncServerSession,
} from "@/lib/auth-client";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface AuthScreenProps {
  onAuthenticated?: (profile: PlayerProfile) => void;
}

export function AuthScreen({ onAuthenticated }: AuthScreenProps) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successProfile, setSuccessProfile] = useState<PlayerProfile | null>(
    null
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanNama = nama.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (mode === "register" && !cleanNama) {
      setError("Isi nama kamu dulu ya");
      return;
    }

    if (!cleanEmail || !EMAIL_PATTERN.test(cleanEmail)) {
      setError("Isi email yang valid dulu ya");
      return;
    }

    if (!password) {
      setError("Isi password dulu ya");
      return;
    }

    if (password.length < 6) {
      setError("Password minimal 6 karakter ya");
      return;
    }

    if (mode === "register" && password !== confirmPassword) {
      setError("Konfirmasi password belum sama, cek lagi ya");
      return;
    }

    setLoading(true);
    try {
      const rawProfile =
        mode === "login"
          ? await loginPlayer(cleanEmail, password)
          : await registerPlayer(cleanEmail, password, cleanNama, "pipo-bot");

      const localDraft =
        mode === "login" ? loadLocalOnboarding(rawProfile.uid) : null;
      const mergedProfile: PlayerProfile = {
        ...rawProfile,
        email: rawProfile.email ?? cleanEmail,
        character: rawProfile.character ?? localDraft?.character,
        kelas: rawProfile.kelas ?? localDraft?.kelas,
        onboardingStep:
          rawProfile.onboardingStep ??
          localDraft?.onboardingStep ??
          "character-select",
      };

      saveLocalOnboarding(mergedProfile.uid, {
        nama: mergedProfile.nama,
        email: mergedProfile.email,
        character: mergedProfile.character,
        kelas: mergedProfile.kelas,
        onboardingStep: mergedProfile.onboardingStep,
      });

      // Tukar Firebase ID Token (JWT RS256) dengan HttpOnly JWT session cookie (HS256)
      await syncServerSession(mergedProfile);

      if (onAuthenticated) {
        onAuthenticated(mergedProfile);
      } else {
        setSuccessProfile(mergedProfile);
      }
    } catch (err: unknown) {
      const code =
        typeof err === "object" && err !== null && "code" in err
          ? String((err as { code: string }).code)
          : undefined;
      setError(translateAuthError(code));
    } finally {
      setLoading(false);
    }
  };

  const isRegister = mode === "register";
  const inputHeightClass = isRegister
    ? "h-[62px] sm:h-[68px]"
    : "h-[74px] sm:h-[82px]";
  const inputGapClass = isRegister ? "mt-5 sm:mt-6" : "mt-7 sm:mt-8";

  return (
    <main className="relative min-h-screen w-full bg-white overflow-hidden flex items-center justify-center px-6 py-8">
      {/* Sudut kanan atas: 2 awan menggunakan awan-2.svg saling menimpa & mengambang */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none fixed -top-4 -right-6 z-0 w-[260px] sm:w-[360px] md:w-[440px] lg:w-[500px] h-[220px] sm:h-[290px] md:h-[340px]"
      >
        <div className="absolute top-0 right-0 w-[86%] animate-cloud-right">
          <img
            src="/assets/awan-2.webp"
            alt=""
            className="w-full h-auto -scale-x-100 block"
          />
        </div>
        <div className="absolute top-[68px] sm:top-[92px] md:top-[110px] -right-10 sm:-right-12 w-[78%] animate-cloud-right-alt">
          <img
            src="/assets/awan-2.webp"
            alt=""
            className="w-full h-auto -scale-x-100 block"
          />
        </div>
      </div>

      {/* Sudut kiri bawah: 2 awan menggunakan awan-2.svg saling menimpa & mengambang */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none fixed -bottom-4 -left-6 z-0 w-[260px] sm:w-[360px] md:w-[440px] lg:w-[500px] h-[220px] sm:h-[290px] md:h-[340px]"
      >
        <div className="absolute bottom-[56px] sm:bottom-[76px] md:bottom-[92px] -left-12 sm:-left-14 w-[76%] animate-cloud-left-alt">
          <img
            src="/assets/awan-2.webp"
            alt=""
            className="w-full h-auto block"
          />
        </div>
        <div className="absolute bottom-0 left-0 w-[88%] animate-cloud-left">
          <img
            src="/assets/awan-2.webp"
            alt=""
            className="w-full h-auto block"
          />
        </div>
      </div>

      {/* Konten utama di tengah persis seperti desain */}
      <div className="relative z-10 w-full max-w-[440px] flex flex-col items-center">
        {/* Logo PiPo */}
        <img
          src="/assets/logo-pipo.webp"
          alt="Logo PiPo"
          className={`h-auto select-none transition-all ${
            isRegister
              ? "w-[180px] sm:w-[215px] md:w-[230px] mb-6 sm:mb-7"
              : "w-[210px] sm:w-[250px] md:w-[270px] mb-10 sm:mb-12"
          }`}
        />

        {successProfile ? (
          <div className="w-full rounded-[28px] border-[3.5px] border-[#FF8C00] bg-white px-7 py-9 text-center flex flex-col items-center gap-3 animate-pop-in">
            <div className="w-16 h-16 rounded-2xl bg-[#FFF3E0] text-[#FF8C00] flex items-center justify-center">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <h1 className="font-display text-3xl font-bold text-[#FF8C00]">
              Halo, {successProfile.nama}!
            </h1>
            <p className="text-base font-semibold text-[#FF8C00]/80">
              {mode === "register"
                ? "Akun kamu berhasil dibuat!"
                : "Kamu berhasil masuk!"}
            </p>
            <button
              type="button"
              onClick={() => {
                setSuccessProfile(null);
                setError(null);
                setPassword("");
                setConfirmPassword("");
              }}
              className="mt-3 w-full h-[76px] rounded-[26px] border-[3.5px] border-[#FF8C00] bg-white font-display text-2xl font-bold tracking-wide text-[#FF8C00] hover:bg-[#FFF5E6] active:scale-[0.98] transition-all cursor-pointer"
            >
              KEMBALI
            </button>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            noValidate
            className="w-full flex flex-col items-center"
          >
            {/* Input Nama (khusus Register) */}
            {isRegister && (
              <div className="relative w-full animate-pop-in">
                <label
                  htmlFor="pipo-nama"
                  className="absolute -top-[13px] left-7 bg-white px-2 font-display text-[19px] sm:text-[21px] font-bold text-[#FF8C00] leading-none pointer-events-none"
                >
                  Nama
                </label>
                <input
                  id="pipo-nama"
                  type="text"
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  autoComplete="name"
                  placeholder="Nama lengkap atau panggilan"
                  className={`w-full ${inputHeightClass} rounded-[26px] sm:rounded-[28px] border-[3.5px] border-[#FF8C00] bg-white px-7 text-base sm:text-lg font-bold text-[#8A4600] placeholder:font-semibold placeholder:text-[#FF8C00]/35 focus:outline-none focus:ring-4 focus:ring-[#FF8C00]/15 transition-shadow`}
                />
              </div>
            )}

            {/* Input Email */}
            <div className={`relative w-full ${isRegister ? inputGapClass : ""}`}>
              <label
                htmlFor="pipo-email"
                className="absolute -top-[13px] left-7 bg-white px-2 font-display text-[19px] sm:text-[21px] font-bold text-[#FF8C00] leading-none pointer-events-none"
              >
                Email
              </label>
              <input
                id="pipo-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                inputMode="email"
                placeholder="contoh@email.com"
                className={`w-full ${inputHeightClass} rounded-[26px] sm:rounded-[28px] border-[3.5px] border-[#FF8C00] bg-white px-7 text-base sm:text-lg font-bold text-[#8A4600] placeholder:font-semibold placeholder:text-[#FF8C00]/35 focus:outline-none focus:ring-4 focus:ring-[#FF8C00]/15 transition-shadow`}
              />
            </div>

            {/* Input Password */}
            <div className={`relative w-full ${inputGapClass}`}>
              <label
                htmlFor="pipo-password"
                className="absolute -top-[13px] left-7 bg-white px-2 font-display text-[19px] sm:text-[21px] font-bold text-[#FF8C00] leading-none pointer-events-none"
              >
                Password
              </label>
              <input
                id="pipo-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
                placeholder="Minimal 6 karakter"
                className={`w-full ${inputHeightClass} rounded-[26px] sm:rounded-[28px] border-[3.5px] border-[#FF8C00] bg-white px-7 text-base sm:text-lg font-bold text-[#8A4600] placeholder:font-semibold placeholder:text-[#FF8C00]/35 focus:outline-none focus:ring-4 focus:ring-[#FF8C00]/15 transition-shadow`}
              />
            </div>

            {/* Input Konfirmasi Password (khusus Register) */}
            {isRegister && (
              <div className={`relative w-full ${inputGapClass} animate-pop-in`}>
                <label
                  htmlFor="pipo-password-confirm"
                  className="absolute -top-[13px] left-7 bg-white px-2 font-display text-[19px] sm:text-[21px] font-bold text-[#FF8C00] leading-none pointer-events-none"
                >
                  Konfirmasi Password
                </label>
                <input
                  id="pipo-password-confirm"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  placeholder="Ulangi password kamu"
                  className={`w-full ${inputHeightClass} rounded-[26px] sm:rounded-[28px] border-[3.5px] border-[#FF8C00] bg-white px-7 text-base sm:text-lg font-bold text-[#8A4600] placeholder:font-semibold placeholder:text-[#FF8C00]/35 focus:outline-none focus:ring-4 focus:ring-[#FF8C00]/15 transition-shadow`}
                />
              </div>
            )}

            {/* Garis pemisah tipis sejajar penuh dengan lebar kotak input */}
            <div className="w-full h-[1.5px] bg-[#FF8C00]/65 mt-5 mb-3" />

            {/* Teks tautan Daftar / Login */}
            <p className="text-[14px] sm:text-[15px] text-[#FF8C00] text-center font-normal">
              {mode === "login" ? (
                <>
                  belum punya akun?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setMode("register");
                      setError(null);
                      setConfirmPassword("");
                    }}
                    className="font-extrabold text-[#FF8C00] hover:underline underline-offset-2 cursor-pointer"
                  >
                    Daftar sekarang!
                  </button>
                </>
              ) : (
                <>
                  Udah punya akun?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setMode("login");
                      setError(null);
                      setConfirmPassword("");
                    }}
                    className="font-extrabold text-[#FF8C00] hover:underline underline-offset-2 cursor-pointer"
                  >
                    Login sekarang!
                  </button>
                </>
              )}
            </p>

            {/* Pesan error ramah anak */}
            {error && (
              <div className="mt-3 w-full rounded-2xl bg-[#FFF3E0] border border-[#FF8C00]/50 px-4 py-2 text-center text-xs font-bold text-[#C75B00]">
                {error}
              </div>
            )}

            {/* Tombol besar LOGIN / REGISTER */}
            <button
              type="submit"
              disabled={loading}
              className={`mt-4 sm:mt-5 w-full ${
                isRegister ? "h-[66px] sm:h-[74px]" : "h-[78px] sm:h-[86px]"
              } rounded-[26px] sm:rounded-[28px] border-[3.5px] border-[#FF8C00] bg-white font-display text-[30px] sm:text-[36px] font-bold tracking-wide text-[#FF8C00] hover:bg-[#FFF5E6] active:scale-[0.985] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 leading-none`}
            >
              {loading ? (
                <Loader2 className="w-8 h-8 animate-spin" />
              ) : mode === "login" ? (
                "LOGIN"
              ) : (
                "REGISTER"
              )}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}

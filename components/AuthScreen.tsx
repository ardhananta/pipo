"use client";

import React, { useState } from "react";
import { PlayerProfile } from "@/lib/types";
import {
  loginPlayer,
  registerPlayer,
  translateAuthError,
} from "@/lib/firebase-service";

export function AuthScreen() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [nama, setNama] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successProfile, setSuccessProfile] = useState<PlayerProfile | null>(
    null
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError("Isi email dan password dulu ya");
      return;
    }

    if (mode === "register" && !nama.trim()) {
      setError("Isi nama panggilan dulu ya");
      return;
    }

    setLoading(true);
    try {
      const profile =
        mode === "login"
          ? await loginPlayer(email, password)
          : await registerPlayer(email, password, nama, "pipo-bot");
      setSuccessProfile(profile);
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

  if (successProfile) {
    return (
      <main className="min-h-screen w-full bg-white flex items-center justify-center p-6">
        <div className="w-full max-w-[340px] flex flex-col items-center text-center gap-4">
          <div className="w-full rounded-2xl bg-[#D9D9D9] px-6 py-8 text-[#555555] font-semibold">
            <p className="text-base">Halo, {successProfile.nama}</p>
            <p className="text-xs text-[#777777] mt-1">
              {mode === "register" ? "Akun berhasil dibuat" : "Berhasil masuk"}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setSuccessProfile(null);
              setError(null);
            }}
            className="w-full h-14 rounded-2xl bg-[#D9D9D9] text-[#555555] text-sm font-semibold hover:bg-[#CCCCCC] transition-colors cursor-pointer"
          >
            Kembali
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen w-full bg-white flex items-center justify-center p-6">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-[340px] flex flex-col items-center gap-3.5"
      >
        {mode === "register" && (
          <input
            type="text"
            value={nama}
            onChange={(e) => setNama(e.target.value)}
            placeholder="Nama panggilan"
            maxLength={20}
            className="w-full h-14 rounded-2xl bg-[#D9D9D9] px-5 text-sm text-[#333333] placeholder:text-[#8C8C8C] focus:outline-none focus:ring-2 focus:ring-[#B0B0B0]"
          />
        )}

        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email"
          autoComplete="email"
          className="w-full h-14 rounded-2xl bg-[#D9D9D9] px-5 text-sm text-[#333333] placeholder:text-[#8C8C8C] focus:outline-none focus:ring-2 focus:ring-[#B0B0B0]"
        />

        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          className="w-full h-14 rounded-2xl bg-[#D9D9D9] px-5 text-sm text-[#333333] placeholder:text-[#8C8C8C] focus:outline-none focus:ring-2 focus:ring-[#B0B0B0]"
        />

        <div className="w-full h-px bg-[#CCCCCC] my-1" />

        <p className="text-[11px] text-[#9E9E9E] text-center">
          {mode === "login" ? (
            <>
              belum punya akun?{" "}
              <button
                type="button"
                onClick={() => {
                  setMode("register");
                  setError(null);
                }}
                className="font-bold text-[#7A7A7A] hover:underline cursor-pointer"
              >
                Daftar sekarang!
              </button>
            </>
          ) : (
            <>
              sudah punya akun?{" "}
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError(null);
                }}
                className="font-bold text-[#7A7A7A] hover:underline cursor-pointer"
              >
                Masuk sekarang!
              </button>
            </>
          )}
        </p>

        {error && (
          <p className="text-xs text-[#666666] text-center font-medium">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full h-20 rounded-2xl bg-[#D9D9D9] text-[#555555] text-sm font-semibold hover:bg-[#CCCCCC] active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60 mt-1"
        >
          {loading ? "Memproses..." : mode === "login" ? "Masuk" : "Daftar"}
        </button>
      </form>
    </main>
  );
}

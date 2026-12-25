"use client";

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;
    audioCtx = new AudioCtx();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playTone(
  type: "select" | "confirm" | "swoosh" | "correct" | "wrong" | "finish",
  muted = false
) {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime;

  const beep = (
    freq: number,
    endFreq: number,
    duration: number,
    wave: OscillatorType = "sine",
    gainPeak = 0.08,
    delay = 0
  ) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, now + delay);
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(40, endFreq),
      now + delay + duration
    );
    gain.gain.setValueAtTime(0.0001, now + delay);
    gain.gain.linearRampToValueAtTime(gainPeak, now + delay + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + delay);
    osc.stop(now + delay + duration + 0.02);
  };

  switch (type) {
    case "select":
      beep(520, 620, 0.08, "triangle", 0.06);
      break;
    case "confirm":
      beep(440, 660, 0.12, "triangle", 0.08);
      beep(660, 880, 0.14, "sine", 0.07, 0.07);
      break;
    case "swoosh":
      beep(780, 240, 0.15, "sawtooth", 0.035);
      break;
    case "correct":
      beep(587, 880, 0.11, "triangle", 0.09);
      beep(880, 1174, 0.18, "sine", 0.08, 0.07);
      break;
    case "wrong":
      beep(240, 150, 0.2, "sawtooth", 0.055);
      break;
    case "finish":
      beep(523, 523, 0.12, "triangle", 0.08, 0);
      beep(659, 659, 0.12, "triangle", 0.08, 0.11);
      beep(784, 784, 0.14, "triangle", 0.08, 0.22);
      beep(1046, 1046, 0.35, "sine", 0.09, 0.34);
      break;
  }
}

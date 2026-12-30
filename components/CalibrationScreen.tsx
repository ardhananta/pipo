"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Bluetooth,
  BluetoothConnected,
  CheckCircle2,
  Hand,
  RotateCcw,
  Sparkles,
  Zap,
} from "lucide-react";
import {
  AxisCheckState,
  CalibrationHandsCanvas,
} from "./CalibrationHandsCanvas";
import {
  BandSlot,
  CalibrationResult,
  createZeroSample,
  isWebBluetoothSupported,
  PipoBleManager,
  saveCalibrationData,
  SensorSample,
} from "@/lib/pipo-ble";

interface CalibrationScreenProps {
  playerName: string;
  onBack: () => void;
  onComplete: (result: CalibrationResult) => void;
}

const STEP_LABELS = [
  "Pairing",
  "Posisi Netral",
  "Uji Arah",
  "Kekuatan Ayunan",
  "Siap Main!",
] as const;

export function CalibrationScreen({
  playerName,
  onBack,
  onComplete,
}: CalibrationScreenProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [mode, setMode] = useState<"ble" | "simulation">("ble");

  // Band connection state
  const [leftConnected, setLeftConnected] = useState(false);
  const [rightConnected, setRightConnected] = useState(false);
  const [connectingSlot, setConnectingSlot] = useState<BandSlot | null>(null);
  const [bleError, setBleError] = useState<string | null>(null);
  const [disconnectedSlot, setDisconnectedSlot] = useState<BandSlot | null>(null);

  // Step 2: Zeroing state
  const [countdown, setCountdown] = useState<number | null>(null);
  const [zeroed, setZeroed] = useState(false);
  const [hapticNotice, setHapticNotice] = useState<string | null>(null);

  // Step 3: Axis check state + live telemetry preview (updated at 5Hz only in Step 3)
  const [axisState, setAxisState] = useState<AxisCheckState>({
    right: false,
    left: false,
    rotate: false,
  });
  const [liveTelemetry, setLiveTelemetry] = useState<{
    ax: number;
    ay: number;
    az: number;
    gx: number;
    gy: number;
    gz: number;
    packets: number;
  }>({ ax: 0, ay: 0, az: 1, gx: 0, gy: 0, gz: 0, packets: 0 });
  const packetCountRef = useRef(0);

  // Step 4: Swing power state
  const [swingCountdown, setSwingCountdown] = useState<number | null>(null);
  const [swingMeter, setSwingMeter] = useState(0); // 0..100
  const [peakAccel, setPeakAccel] = useState(0);
  const [swingDone, setSwingDone] = useState(false);

  // Mutable refs for 40Hz sensor stream (avoids React re-render lag)
  const sensorRef = useRef<{ left: SensorSample; right: SensorSample }>({
    left: createZeroSample(),
    right: createZeroSample(),
  });
  const offsetsRef = useRef({
    "PIPO-1": { ax: 0, ay: 0, az: 0, gx: 0, gy: 0, gz: 0 },
    "PIPO-2": { ax: 0, ay: 0, az: 0, gx: 0, gy: 0, gz: 0 },
  });
  const swingPowerRef = useRef(0);
  const peakAccelRef = useRef(0);
  const touchHoldStartRef = useRef<number | null>(null);
  const stepRef = useRef(step);
  stepRef.current = step;
  const axisStateRef = useRef(axisState);
  axisStateRef.current = axisState;

  // BLE manager instance
  const bleRef = useRef<PipoBleManager | null>(null);

  const showHaptic = useCallback((msg: string) => {
    setHapticNotice(msg);
    window.setTimeout(() => {
      setHapticNotice((cur) => (cur === msg ? null : cur));
    }, 2200);
  }, []);

  // Initialize BLE manager once
  useEffect(() => {
    const manager = new PipoBleManager({
      onData: (slot, raw) => {
        packetCountRef.current += 1;
        // ESP32 firmware already subtracts its NVS calibration offsets before sending!
        const calibrated: SensorSample = raw;

        if (slot === "PIPO-1") {
          sensorRef.current.left = calibrated;
        } else {
          sensorRef.current.right = calibrated;
        }

        // Step 3: Detect axis gestures directly at full ~66 Hz (no missed peaks, updates React only on flip)
        if (stepRef.current === 3) {
          const curAxis = axisStateRef.current;
          const hitRight =
            !curAxis.right &&
            (calibrated.ax > 0.35 || calibrated.ay > 0.35 || calibrated.gy > 35);
          const hitLeft =
            !curAxis.left &&
            (calibrated.ax < -0.35 || calibrated.ay < -0.35 || calibrated.gy < -35);
          const hitRotate =
            !curAxis.rotate &&
            (Math.abs(calibrated.gz) > 35 || Math.abs(calibrated.gx) > 40);

          if (hitRight || hitLeft || hitRotate) {
            const nextAxis: AxisCheckState = {
              right: curAxis.right || hitRight,
              left: curAxis.left || hitLeft,
              rotate: curAxis.rotate || hitRotate,
            };
            axisStateRef.current = nextAxis;
            setAxisState(nextAxis);
            manager.sendCommand(slot, "HAPTIC:ms:80");
          }
        }

        // Compute dynamic acceleration magnitude for Step 4
        const mag = Math.sqrt(
          calibrated.ax * calibrated.ax +
            calibrated.ay * calibrated.ay +
            (calibrated.az - 1) * (calibrated.az - 1)
        );
        const norm = Math.min(1, mag / 3.2);
        swingPowerRef.current = Math.max(swingPowerRef.current * 0.85, norm);
        if (mag > peakAccelRef.current) {
          peakAccelRef.current = mag;
        }

        // Hardware touch-hold (2s) re-center trigger
        if (raw.touch) {
          if (touchHoldStartRef.current === null) {
            touchHoldStartRef.current = Date.now();
          } else if (Date.now() - touchHoldStartRef.current >= 2000) {
            touchHoldStartRef.current = null;
            offsetsRef.current[slot] = {
              ax: raw.ax,
              ay: raw.ay,
              az: raw.az - 1,
              gx: raw.gx,
              gy: raw.gy,
              gz: raw.gz,
            };
            manager.sendCommand(slot, "CAL_START");
            manager.sendCommand(slot, "HAPTIC:ms:180");
          }
        } else {
          touchHoldStartRef.current = null;
        }
      },
      onEvent: (slot, evt) => {
        if (evt === "CAL_DONE") {
          setZeroed(true);
          setCountdown(null);
          showHaptic(`${slot}: Kalibrasi selesai (CAL_DONE)`);
        } else if (evt === "CAL_ERR") {
          setBleError(
            `${slot}: Sensor MPU6050 tidak terdeteksi (CAL_ERR). Periksa perangkat lalu coba lagi.`
          );
          setCountdown(null);
        }
      },
      onDisconnect: (slot) => {
        if (slot === "PIPO-1") setLeftConnected(false);
        else setRightConnected(false);
        setDisconnectedSlot(slot);
      },
    });
    bleRef.current = manager;

    return () => {
      manager.disconnectAll();
    };
  }, []);

  // Connect a BLE band
  const handleConnectBand = async (slot: BandSlot) => {
    setBleError(null);
    setConnectingSlot(slot);
    try {
      await bleRef.current?.connect(slot);
      setMode("ble");
      if (slot === "PIPO-1") setLeftConnected(true);
      else setRightConnected(true);
      if (disconnectedSlot === slot) setDisconnectedSlot(null);
      showHaptic(`${slot} terhubung! (Getar 1x pendek)`);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : `Gagal menghubungkan ${slot}.`;
      setBleError(message);
    } finally {
      setConnectingSlot(null);
    }
  };

  // Enable simulation mode (no physical hardware needed)
  const handleEnableSimulation = () => {
    setBleError(null);
    setDisconnectedSlot(null);
    setMode("simulation");
    setLeftConnected(true);
    setRightConnected(true);
    showHaptic("Mode Simulasi aktif — PIPO-1 & PIPO-2 siap diuji!");
  };

  // Step 2: Run 3-second zeroing countdown (freezes if disconnected)
  const startZeroingCountdown = () => {
    setZeroed(false);
    setCountdown(3);
  };

  useEffect(() => {
    if (step !== 2 || countdown === null || disconnectedSlot !== null) return;
    if (countdown <= 0) {
      // Capture current sensor reading as zero offset
      const leftRaw = sensorRef.current.left;
      const rightRaw = sensorRef.current.right;
      offsetsRef.current["PIPO-1"] = {
        ax: leftRaw.ax,
        ay: leftRaw.ay,
        az: leftRaw.az - 1,
        gx: leftRaw.gx,
        gy: leftRaw.gy,
        gz: leftRaw.gz,
      };
      offsetsRef.current["PIPO-2"] = {
        ax: rightRaw.ax,
        ay: rightRaw.ay,
        az: rightRaw.az - 1,
        gx: rightRaw.gx,
        gy: rightRaw.gy,
        gz: rightRaw.gz,
      };
      sensorRef.current.left = createZeroSample();
      sensorRef.current.right = createZeroSample();

      bleRef.current?.sendCommandAll("CAL_START");
      setZeroed(true);
      setCountdown(null);
      showHaptic("Posisi netral terkunci! (Getar 2x pendek)");
      return;
    }

    const timer = window.setTimeout(() => {
      setCountdown((c) => (c !== null ? c - 1 : null));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [step, countdown, disconnectedSlot, showHaptic]);

  // Step 3: Low-frequency (5Hz) telemetry display so user can see live sensor values
  useEffect(() => {
    if (step !== 3) return;
    const id = window.setInterval(() => {
      const s = leftConnected ? sensorRef.current.left : sensorRef.current.right;
      setLiveTelemetry({
        ax: Number(s.ax.toFixed(2)),
        ay: Number(s.ay.toFixed(2)),
        az: Number(s.az.toFixed(2)),
        gx: Math.round(s.gx),
        gy: Math.round(s.gy),
        gz: Math.round(s.gz),
        packets: packetCountRef.current,
      });
    }, 200);
    return () => window.clearInterval(id);
  }, [step, leftConnected]);

  // Simulation helper for Step 3 gestures
  const triggerSimulatedGesture = (gesture: "right" | "left" | "rotate") => {
    if (gesture === "right") {
      sensorRef.current.left.ax = 1.2;
      sensorRef.current.right.ax = 1.2;
    } else if (gesture === "left") {
      sensorRef.current.left.ax = -1.2;
      sensorRef.current.right.ax = -1.2;
    } else {
      sensorRef.current.left.gz = 110;
      sensorRef.current.right.gz = -110;
    }
    setAxisState((prev) => ({ ...prev, [gesture]: true }));
    showHaptic("Arah gerak cocok! (Getar ringan)");
    window.setTimeout(() => {
      sensorRef.current.left = createZeroSample();
      sensorRef.current.right = createZeroSample();
    }, 650);
  };

  // Step 4: 3-second power swing window
  const startSwingWindow = () => {
    peakAccelRef.current = 0;
    swingPowerRef.current = 0;
    setPeakAccel(0);
    setSwingMeter(0);
    setSwingDone(false);
    setSwingCountdown(3);
  };

  useEffect(() => {
    if (step !== 4 || swingCountdown === null || disconnectedSlot !== null) return;

    const meterInterval = window.setInterval(() => {
      const pct = Math.min(100, Math.round((peakAccelRef.current / 3.2) * 100));
      setSwingMeter(pct);
      setPeakAccel(Number(peakAccelRef.current.toFixed(2)));
    }, 60);

    if (swingCountdown <= 0) {
      window.clearInterval(meterInterval);
      const finalPeak = Math.max(peakAccelRef.current, 1.8);
      peakAccelRef.current = finalPeak;
      setPeakAccel(Number(finalPeak.toFixed(2)));
      setSwingMeter(100);
      setSwingDone(true);
      setSwingCountdown(null);
      bleRef.current?.sendCommandAll("HAPTIC:ms:180");
      showHaptic("Sensitivitas Optimal Disesuaikan!");
      return;
    }

    const timer = window.setTimeout(() => {
      setSwingCountdown((c) => (c !== null ? c - 1 : null));
    }, 1000);

    return () => {
      window.clearInterval(meterInterval);
      window.clearTimeout(timer);
    };
  }, [step, swingCountdown, disconnectedSlot, showHaptic]);

  const triggerSimulatedSwing = () => {
    const simPeak = 2.6 + Math.random() * 0.9;
    peakAccelRef.current = Math.max(peakAccelRef.current, simPeak);
    swingPowerRef.current = 1.0;
    sensorRef.current.right.ax = 1.5;
    sensorRef.current.right.ay = 1.1;
    sensorRef.current.left.ax = -1.4;
    sensorRef.current.left.ay = 1.1;
    setSwingMeter(Math.min(100, Math.round((peakAccelRef.current / 3.2) * 100)));
    setPeakAccel(Number(peakAccelRef.current.toFixed(2)));
    window.setTimeout(() => {
      sensorRef.current.left = createZeroSample();
      sensorRef.current.right = createZeroSample();
      swingPowerRef.current = 0.2;
    }, 500);
  };

  const allAxisPassed = axisState.right && axisState.left && axisState.rotate;
  const anyConnected = leftConnected || rightConnected;
  const computedThreshold = Number(((peakAccel || 2.4) * 0.62).toFixed(2));

  const handleFinishCalibration = () => {
    const result: CalibrationResult = {
      threshold: computedThreshold,
      peakAccel: peakAccel || 2.4,
      sensitivityLabel: "Sensitivitas Optimal Disesuaikan",
      mode,
      calibratedAt: Date.now(),
      offsets: {
        "PIPO-1": { ...offsetsRef.current["PIPO-1"] },
        "PIPO-2": { ...offsetsRef.current["PIPO-2"] },
      },
    };
    saveCalibrationData(result);
    onComplete(result);
  };

  const handleRestartCalibration = () => {
    setStep(1);
    setZeroed(false);
    setCountdown(null);
    setAxisState({ right: false, left: false, rotate: false });
    setSwingCountdown(null);
    setSwingMeter(0);
    setPeakAccel(0);
    setSwingDone(false);
  };

  return (
    <main className="relative h-screen w-screen bg-[#FFF2D8] overflow-hidden flex flex-col select-none">
      {/* Decorative floating clouds */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-[4%] -left-[3%] z-0 w-[20%] min-w-[140px] max-w-[300px] animate-cloud-left opacity-80"
      >
        <img src="/assets/awan-2.webp" alt="" className="w-full h-auto block -rotate-[5deg]" />
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-[2%] -right-[3%] z-0 w-[18%] min-w-[130px] max-w-[270px] animate-cloud-right opacity-80"
      >
        <img
          src="/assets/awan-2.webp"
          alt=""
          className="w-full h-auto block -scale-x-100 rotate-[10deg]"
        />
      </div>

      {/* Top Header: Back + Stepper + Player Name */}
      <header className="relative z-20 flex items-center justify-between px-5 sm:px-8 pt-4 pb-2 shrink-0">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-2xl bg-white px-4 py-2 font-display text-sm font-bold text-[#FF8C00] border-2 border-[#FF8C00]/65 hover:bg-[#FFF5E6] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Kembali
        </button>

        {/* 5-Step Progress Pills */}
        <nav aria-label="Langkah Kalibrasi" className="hidden md:flex items-center gap-2">
          {STEP_LABELS.map((label, idx) => {
            const num = (idx + 1) as 1 | 2 | 3 | 4 | 5;
            const active = step === num;
            const done = step > num;
            return (
              <div
                key={label}
                className="flex items-center gap-1.5 rounded-full px-3 py-1 font-display text-xs font-bold transition-all"
                style={{
                  backgroundColor: active
                    ? "#FF8C00"
                    : done
                    ? "#DCFCE7"
                    : "#FFEED2",
                  color: active ? "#FFFFFF" : done ? "#15803D" : "#B57128",
                  border: active
                    ? "2px solid #FF8C00"
                    : done
                    ? "2px solid #22C55E"
                    : "2px dashed #FF8C00",
                }}
              >
                <span>{done ? "✓" : num}</span>
                <span>{label}</span>
              </div>
            );
          })}
        </nav>

        <div className="rounded-2xl bg-[#FFEED2] border-2 border-[#FF8C00]/50 px-3.5 py-1.5 font-display text-sm font-bold text-[#8A4600]">
          Hai, {playerName}!
        </div>
      </header>

      {/* Disconnect Warning Banner */}
      {disconnectedSlot && (
        <div className="relative z-30 mx-auto mt-1 flex items-center gap-3 rounded-2xl bg-red-50 border-2 border-red-400 px-4 py-2 text-red-700 font-display text-sm font-bold shadow-sm">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>Koneksi {disconnectedSlot} terputus! Hitung mundur dijeda.</span>
          <button
            type="button"
            onClick={() => handleConnectBand(disconnectedSlot)}
            className="rounded-xl bg-red-500 text-white px-3 py-1 text-xs font-extrabold hover:bg-red-600 cursor-pointer"
          >
            Hubungkan Ulang
          </button>
        </div>
      )}

      {/* Main Content: Left 3D Hands Canvas + Right Interactive Step Panel */}
      <div className="relative z-10 flex-1 min-h-0 w-full max-w-[1260px] mx-auto px-5 sm:px-8 py-3 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        {/* 3D Visualization Stage */}
        <section className="lg:col-span-7 h-[320px] sm:h-[380px] lg:h-[520px] rounded-[28px] bg-white/85 border-[4px] border-dashed border-[#FF8C00]/75 relative overflow-hidden shadow-sm">
          <CalibrationHandsCanvas
            step={step}
            leftConnected={leftConnected}
            rightConnected={rightConnected}
            zeroed={zeroed}
            axisState={axisState}
            sensorRef={sensorRef}
            swingPowerRef={swingPowerRef}
          />

          {/* Bottom-left live status badges */}
          <div className="pointer-events-none absolute bottom-3 left-3 flex items-center gap-2">
            <span
              className="rounded-full px-3 py-1 font-display text-xs font-bold"
              style={{
                backgroundColor: leftConnected ? "#DCFCE7" : "#F3F4F6",
                color: leftConnected ? "#15803D" : "#6B7280",
              }}
            >
              PIPO-1 (Kiri): {leftConnected ? "Terhubung" : "Belum"}
            </span>
            <span
              className="rounded-full px-3 py-1 font-display text-xs font-bold"
              style={{
                backgroundColor: rightConnected ? "#DCFCE7" : "#F3F4F6",
                color: rightConnected ? "#15803D" : "#6B7280",
              }}
            >
              PIPO-2 (Kanan): {rightConnected ? "Terhubung" : "Belum"}
            </span>
          </div>

          {/* Haptic Toast */}
          {hapticNotice && (
            <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full bg-[#FF8C00] text-white px-4 py-1.5 font-display text-xs font-bold shadow-md animate-pop-in">
              {hapticNotice}
            </div>
          )}
        </section>

        {/* Right Interactive Control Card */}
        <section className="lg:col-span-5 flex flex-col justify-center">
          <div
            className="w-full p-6 sm:p-7 shadow-sm animate-pop-in"
            style={{
              borderRadius: 28,
              border: "4px dashed #FF8C00",
              backgroundColor: "#FFEED2",
            }}
          >
            {/* STEP 1: Pairing & Deteksi Gelang */}
            {step === 1 && (
              <div className="flex flex-col gap-4">
                <div>
                  <span className="font-display text-xs font-extrabold uppercase tracking-wider text-[#B57128]">
                    Langkah 1 dari 5
                  </span>
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#FF8C00] leading-tight">
                    Hubungkan Gelang PIPO
                  </h1>
                  <p className="text-sm font-semibold text-[#8A4600] mt-1">
                    Nyalakan sakelar gelang PIPO-1 & PIPO-2 lalu hubungkan lewat Bluetooth.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(["PIPO-1", "PIPO-2"] as BandSlot[]).map((slot) => {
                    const connected = slot === "PIPO-1" ? leftConnected : rightConnected;
                    const busy = connectingSlot === slot;
                    return (
                      <div
                        key={slot}
                        className="rounded-2xl bg-white p-3.5 border-2 flex flex-col gap-2"
                        style={{
                          borderColor: connected ? "#22C55E" : "rgba(255,140,0,0.45)",
                        }}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-display font-extrabold text-[#8A4600]">
                            {slot}
                          </span>
                          <span
                            className="text-[11px] font-bold px-2 py-0.5 rounded-full"
                            style={{
                              backgroundColor: connected ? "#DCFCE7" : "#FEF3C7",
                              color: connected ? "#15803D" : "#B45309",
                            }}
                          >
                            {connected ? "Terhubung" : "Menunggu"}
                          </span>
                        </div>
                        <span className="text-xs text-[#A36A2E]">
                          {slot === "PIPO-1" ? "Tangan Kiri" : "Tangan Kanan"}
                        </span>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleConnectBand(slot)}
                          className="mt-1 w-full inline-flex items-center justify-center gap-1.5 rounded-xl py-2 font-display text-xs font-extrabold text-white cursor-pointer transition-opacity hover:opacity-90 disabled:opacity-50"
                          style={{
                            backgroundColor: connected ? "#16A34A" : "#FF8C00",
                          }}
                        >
                          {connected ? (
                            <>
                              <BluetoothConnected className="w-3.5 h-3.5" /> Terhubung
                            </>
                          ) : (
                            <>
                              <Bluetooth className="w-3.5 h-3.5" />{" "}
                              {busy ? "Menghubungkan..." : "Hubungkan"}
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>

                {bleError && (
                  <p className="rounded-xl bg-red-50 border border-red-300 px-3 py-2 text-xs font-bold text-red-700">
                    {bleError}
                  </p>
                )}

                {!isWebBluetoothSupported() && (
                  <p className="text-xs font-semibold text-[#A36A2E]">
                    Tip: Web Bluetooth memerlukan Google Chrome / Edge. Kamu tetap bisa mencoba lewat Mode Simulasi di bawah.
                  </p>
                )}

                <div className="flex flex-col gap-2 pt-1">
                  <button
                    type="button"
                    disabled={!anyConnected}
                    onClick={() => setStep(2)}
                    className="w-full h-12 rounded-[16px] font-display text-lg font-extrabold text-white bg-[#FF8C00] hover:opacity-95 disabled:opacity-45 cursor-pointer transition-all"
                  >
                    LANJUT KE POSISI NETRAL
                  </button>
                  <button
                    type="button"
                    onClick={handleEnableSimulation}
                    className="w-full h-10 rounded-[14px] font-display text-sm font-bold text-[#FF8C00] bg-white border-2 border-[#FF8C00]/60 hover:bg-[#FFF5E6] cursor-pointer transition-colors"
                  >
                    Coba Mode Simulasi (Tanpa Gelang)
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: Posisi Netral (Zeroing / Rest Pose) */}
            {step === 2 && (
              <div className="flex flex-col gap-4">
                <div>
                  <span className="font-display text-xs font-extrabold uppercase tracking-wider text-[#B57128]">
                    Langkah 2 dari 5
                  </span>
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#FF8C00] leading-tight">
                    Posisi Netral (Zeroing)
                  </h1>
                  <p className="text-sm font-semibold text-[#8A4600] mt-1">
                    Posisikan tangan lurus ke depan mengikuti bayangan panduan dan tahan diam selama 3 detik.
                  </p>
                </div>

                <div className="rounded-2xl bg-white border-2 border-[#FF8C00]/40 p-5 flex flex-col items-center justify-center text-center min-h-[120px]">
                  {countdown !== null ? (
                    <>
                      <div className="font-display text-5xl font-extrabold text-[#FF8C00]">
                        {countdown}
                      </div>
                      <p className="font-display text-xs font-bold text-[#8A4600] mt-1">
                        Tahan tangan tetap diam...
                      </p>
                    </>
                  ) : zeroed ? (
                    <>
                      <CheckCircle2 className="w-11 h-11 text-green-500 mb-1" />
                      <p className="font-display text-base font-extrabold text-green-700">
                        Posisi Netral Terkunci!
                      </p>
                      <p className="text-xs font-semibold text-[#8A4600]">
                        Model 3D sudah lurus tepat di tengah.
                      </p>
                    </>
                  ) : (
                    <>
                      <Hand className="w-10 h-10 text-[#FF8C00] mb-1" />
                      <p className="font-display text-sm font-bold text-[#8A4600]">
                        Siap memulai kalibrasi posisi diam
                      </p>
                      <p className="text-xs text-[#A36A2E] mt-0.5">
                        Atau sentuh &amp; tahan logo PIPO di gelang selama 2 detik.
                      </p>
                    </>
                  )}
                </div>

                <div className="flex flex-col gap-2">
                  {!zeroed ? (
                    <button
                      type="button"
                      disabled={countdown !== null}
                      onClick={startZeroingCountdown}
                      className="w-full h-12 rounded-[16px] font-display text-lg font-extrabold text-white bg-[#FF8C00] hover:opacity-95 disabled:opacity-50 cursor-pointer"
                    >
                      {countdown !== null ? "MENGKALIBRASI..." : "MULAI HITUNG MUNDUR (3s)"}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setStep(3)}
                      className="w-full h-12 rounded-[16px] font-display text-lg font-extrabold text-white bg-[#16A34A] hover:opacity-95 cursor-pointer"
                    >
                      LANJUT KE UJI ARAH
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* STEP 3: Uji Arah & Orientasi */}
            {step === 3 && (
              <div className="flex flex-col gap-4">
                <div>
                  <span className="font-display text-xs font-extrabold uppercase tracking-wider text-[#B57128]">
                    Langkah 3 dari 5
                  </span>
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#FF8C00] leading-tight">
                    Uji Arah &amp; Orientasi
                  </h1>
                  <p className="text-sm font-semibold text-[#8A4600] mt-1">
                    Gerakkan tanganmu untuk memastikan arah sumbu sensor sudah sesuai.
                  </p>
                </div>

                <div className="flex flex-col gap-2.5">
                  {(
                    [
                      { key: "right", label: "Ayun Kanan" },
                      { key: "left", label: "Ayun Kiri" },
                      { key: "rotate", label: "Putar Pergelangan" },
                    ] as const
                  ).map((item) => {
                    const passed = axisState[item.key];
                    return (
                      <div
                        key={item.key}
                        className="flex items-center justify-between rounded-2xl bg-white px-4 py-3 border-2 transition-colors"
                        style={{
                          borderColor: passed ? "#22C55E" : "rgba(255,140,0,0.45)",
                        }}
                      >
                        <div className="flex items-center gap-2.5">
                          <CheckCircle2
                            className="w-5 h-5"
                            style={{ color: passed ? "#16A34A" : "#D1D5DB" }}
                          />
                          <span className="font-display font-bold text-[#8A4600]">
                            {item.label}
                          </span>
                        </div>
                        {mode === "simulation" && !passed ? (
                          <button
                            type="button"
                            onClick={() => triggerSimulatedGesture(item.key)}
                            className="rounded-xl bg-[#FFEED2] border border-[#FF8C00] px-3 py-1 font-display text-xs font-bold text-[#FF8C00] hover:bg-[#FF8C00] hover:text-white transition-colors cursor-pointer"
                          >
                            Simulasikan
                          </button>
                        ) : (
                          <span
                            className="font-display text-xs font-bold"
                            style={{ color: passed ? "#16A34A" : "#B57128" }}
                          >
                            {passed ? "Cocok!" : "Menunggu gerak"}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Live sensor readout in Step 3 */}
                <div className="rounded-xl bg-white/80 border border-[#FF8C00]/40 px-3 py-2 font-mono text-[11px] text-[#8A4600] flex flex-wrap items-center justify-between gap-1">
                  <span>
                    a: ({liveTelemetry.ax}, {liveTelemetry.ay}, {liveTelemetry.az})g
                  </span>
                  <span>
                    g: ({liveTelemetry.gx}, {liveTelemetry.gy}, {liveTelemetry.gz})°/s
                  </span>
                  <span className="font-bold text-[#FF8C00]">
                    pkt: {liveTelemetry.packets}
                  </span>
                </div>

                <button
                  type="button"
                  disabled={!allAxisPassed}
                  onClick={() => setStep(4)}
                  className="w-full h-12 rounded-[16px] font-display text-lg font-extrabold text-white bg-[#FF8C00] hover:opacity-95 disabled:opacity-45 cursor-pointer"
                >
                  LANJUT KE KEKUATAN AYUNAN
                </button>
              </div>
            )}

            {/* STEP 4: Kalibrasi Kekuatan Ayunan (Dynamic Threshold) */}
            {step === 4 && (
              <div className="flex flex-col gap-4">
                <div>
                  <span className="font-display text-xs font-extrabold uppercase tracking-wider text-[#B57128]">
                    Langkah 4 dari 5
                  </span>
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#FF8C00] leading-tight">
                    Kekuatan Ayunan
                  </h1>
                  <p className="text-sm font-semibold text-[#8A4600] mt-1">
                    Ayunkan tanganmu sekuat mungkin 1 kali dalam 3 detik!
                  </p>
                </div>

                <div className="rounded-2xl bg-white border-2 border-[#FF8C00]/45 p-4 flex flex-col gap-3">
                  <div className="flex items-center justify-between font-display text-xs font-bold text-[#8A4600]">
                    <span className="inline-flex items-center gap-1">
                      <Zap className="w-4 h-4 text-[#FF8C00]" /> Power Meter
                    </span>
                    <span>
                      {swingCountdown !== null
                        ? `Sisa ${swingCountdown} detik`
                        : swingDone
                        ? "Selesai!"
                        : "Siap"}
                    </span>
                  </div>

                  <div className="w-full h-5 rounded-full bg-[#FFEED2] overflow-hidden border border-[#FF8C00]/40">
                    <div
                      className="h-full rounded-full transition-all duration-150"
                      style={{
                        width: `${swingMeter}%`,
                        backgroundColor: swingDone ? "#16A34A" : "#FF8C00",
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs font-bold text-[#A36A2E]">
                    <span>Puncak: {peakAccel.toFixed(2)} g</span>
                    <span>Threshold (62%): {computedThreshold.toFixed(2)} g</span>
                  </div>

                  {swingDone && (
                    <div className="rounded-xl bg-green-50 border border-green-300 px-3 py-2 text-center font-display text-xs font-extrabold text-green-700">
                      Sensitivitas Optimal Disesuaikan
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-2">
                  {swingCountdown === null && !swingDone && (
                    <button
                      type="button"
                      onClick={startSwingWindow}
                      className="w-full h-12 rounded-[16px] font-display text-lg font-extrabold text-white bg-[#FF8C00] hover:opacity-95 cursor-pointer"
                    >
                      MULAI UJI AYUNAN (3s)
                    </button>
                  )}

                  {swingCountdown !== null && mode === "simulation" && (
                    <button
                      type="button"
                      onClick={triggerSimulatedSwing}
                      className="w-full h-12 rounded-[16px] font-display text-lg font-extrabold text-white bg-[#F58250] hover:opacity-95 active:scale-[0.98] cursor-pointer"
                    >
                      AYUNKAN SEKARANG!
                    </button>
                  )}

                  {swingDone && (
                    <button
                      type="button"
                      onClick={() => setStep(5)}
                      className="w-full h-12 rounded-[16px] font-display text-lg font-extrabold text-white bg-[#16A34A] hover:opacity-95 cursor-pointer"
                    >
                      LIHAT RINGKASAN
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* STEP 5: Konfirmasi Akhir & Masuk ke Lobi Game */}
            {step === 5 && (
              <div className="flex flex-col gap-4">
                <div>
                  <span className="font-display text-xs font-extrabold uppercase tracking-wider text-green-700">
                    Langkah 5 dari 5 · Selesai!
                  </span>
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#FF8C00] leading-tight flex items-center gap-2">
                    Siap Bermain! <Sparkles className="w-6 h-6 text-[#FF8C00]" />
                  </h1>
                  <p className="text-sm font-semibold text-[#8A4600] mt-1">
                    Gelang PIPO sudah terkalibrasi khusus untuk gaya ayunan {playerName}.
                  </p>
                </div>

                <div className="rounded-2xl bg-white border-2 border-green-400 p-4 flex flex-col gap-2.5 text-sm font-display font-bold text-[#8A4600]">
                  <div className="flex items-center justify-between">
                    <span>Sensor</span>
                    <span className="text-green-600">Siap ({mode === "ble" ? "BLE" : "Simulasi"})</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Orientasi</span>
                    <span className="text-green-600">Normal</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Sensitivitas</span>
                    <span className="text-green-600">
                      Terkalibrasi ({computedThreshold.toFixed(2)} g)
                    </span>
                  </div>
                </div>

                <div className="flex flex-col gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleFinishCalibration}
                    className="w-full h-12 rounded-[16px] font-display text-xl font-extrabold text-white bg-[#FF8C00] hover:opacity-95 active:scale-[0.98] cursor-pointer shadow-sm"
                  >
                    MULAI MAIN
                  </button>
                  <button
                    type="button"
                    onClick={handleRestartCalibration}
                    className="w-full h-10 rounded-[14px] inline-flex items-center justify-center gap-1.5 font-display text-sm font-bold text-[#FF8C00] bg-white border-2 border-[#FF8C00]/60 hover:bg-[#FFF5E6] cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" /> Ulangi Kalibrasi
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}

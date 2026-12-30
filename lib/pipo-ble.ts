"use client";

export type BandSlot = "PIPO-1" | "PIPO-2";
export type PipoBleEvent = "CAL_DONE" | "CAL_ERR";

export interface SensorSample {
  ax: number;
  ay: number;
  az: number;
  gx: number;
  gy: number;
  gz: number;
  touch: boolean;
  timestamp: number;
}

export interface CalibrationResult {
  threshold: number;
  peakAccel: number;
  sensitivityLabel: string;
  mode: "ble" | "simulation";
  calibratedAt: number;
  offsets: {
    "PIPO-1": { ax: number; ay: number; az: number; gx: number; gy: number; gz: number };
    "PIPO-2": { ax: number; ay: number; az: number; gx: number; gy: number; gz: number };
  };
}

// Nordic UART Service (NUS) UUIDs for ESP32-C3 SuperMini
const NUS_SERVICE_UUID = "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
const NUS_RX_CHAR_UUID = "6e400002-b5a3-f393-e0a9-e50e24dcca9e"; // Write to ESP32
const NUS_TX_CHAR_UUID = "6e400003-b5a3-f393-e0a9-e50e24dcca9e"; // Notify from ESP32

const STORAGE_KEY = "pipo_calibration_v1";

export function createZeroSample(): SensorSample {
  return {
    ax: 0,
    ay: 0,
    az: 1,
    gx: 0,
    gy: 0,
    gz: 0,
    touch: false,
    timestamp: Date.now(),
  };
}

export function isWebBluetoothSupported(): boolean {
  return typeof navigator !== "undefined" && "bluetooth" in navigator;
}

export function saveCalibrationData(data: CalibrationResult): void {
  if (typeof window === "undefined") return;
  try {
    const serialized = JSON.stringify(data);
    window.sessionStorage.setItem(STORAGE_KEY, serialized);
    window.localStorage.setItem(STORAGE_KEY, serialized);
  } catch {
    // Ignore storage quota errors
  }
}

export function loadCalibrationData(): CalibrationResult | null {
  if (typeof window === "undefined") return null;
  try {
    const raw =
      window.sessionStorage.getItem(STORAGE_KEY) ??
      window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as CalibrationResult;
  } catch {
    return null;
  }
}

/**
 * Parses a 13-byte little-endian binary sensor packet from ESP32-C3 MPU6050 + TTP223:
 * - offset 0, 2, 4: int16 ax, ay, az (/ 16384.0 -> g)
 * - offset 6, 8, 10: int16 gx, gy, gz (/ 131.0 -> deg/s)
 * - offset 12: uint8 touch (1 = touched)
 */
function parseBinarySensorPacket(view: DataView): SensorSample {
  return {
    ax: view.getInt16(0, true) / 16384.0,
    ay: view.getInt16(2, true) / 16384.0,
    az: view.getInt16(4, true) / 16384.0,
    gx: view.getInt16(6, true) / 131.0,
    gy: view.getInt16(8, true) / 131.0,
    gz: view.getInt16(10, true) / 131.0,
    touch: view.getUint8(12) === 1,
    timestamp: Date.now(),
  };
}

interface BleCharacteristic {
  value?: DataView;
  startNotifications: () => Promise<BleCharacteristic>;
  writeValue: (value: BufferSource) => Promise<void>;
  writeValueWithoutResponse?: (value: BufferSource) => Promise<void>;
  addEventListener: (type: string, listener: EventListener) => void;
}

interface BleService {
  getCharacteristic: (uuid: string) => Promise<BleCharacteristic>;
}

interface BleGattServer {
  connected: boolean;
  connect: () => Promise<BleGattServer>;
  disconnect: () => void;
  getPrimaryService: (uuid: string) => Promise<BleService>;
}

interface BleDevice {
  name?: string;
  gatt?: BleGattServer;
  addEventListener: (type: string, listener: EventListener) => void;
}

interface BleNavigator extends Navigator {
  bluetooth: {
    requestDevice: (options: {
      filters?: Array<{ namePrefix?: string; services?: string[] }>;
      optionalServices?: string[];
    }) => Promise<BleDevice>;
  };
}

interface ConnectedBand {
  device: BleDevice;
  rxChar: BleCharacteristic | null;
  txChar: BleCharacteristic | null;
  buffer: string;
}

export class PipoBleManager {
  private bands: Partial<Record<BandSlot, ConnectedBand>> = {};
  private onData?: (slot: BandSlot, sample: SensorSample) => void;
  private onEvent?: (slot: BandSlot, event: PipoBleEvent, rawText: string) => void;
  private onDisconnect?: (slot: BandSlot) => void;

  constructor(callbacks?: {
    onData?: (slot: BandSlot, sample: SensorSample) => void;
    onEvent?: (slot: BandSlot, event: PipoBleEvent, rawText: string) => void;
    onDisconnect?: (slot: BandSlot) => void;
  }) {
    this.onData = callbacks?.onData;
    this.onEvent = callbacks?.onEvent;
    this.onDisconnect = callbacks?.onDisconnect;
  }

  async connect(slot: BandSlot): Promise<string> {
    if (!isWebBluetoothSupported()) {
      throw new Error(
        "Browser ini belum mendukung Web Bluetooth. Gunakan Google Chrome atau Microsoft Edge (HTTPS / localhost), atau aktifkan Mode Simulasi."
      );
    }

    const nav = navigator as BleNavigator;
    const device = await nav.bluetooth.requestDevice({
      filters: [{ namePrefix: "PIPO" }],
      optionalServices: [NUS_SERVICE_UUID],
    });

    const server = await device.gatt?.connect();
    if (!server) {
      throw new Error(`Gagal membuka koneksi GATT ke ${slot}.`);
    }

    const service = await server.getPrimaryService(NUS_SERVICE_UUID);
    const txChar = await service.getCharacteristic(NUS_TX_CHAR_UUID);
    let rxChar: BleCharacteristic | null = null;
    try {
      rxChar = await service.getCharacteristic(NUS_RX_CHAR_UUID);
    } catch {
      rxChar = null;
    }

    const entry: ConnectedBand = {
      device,
      rxChar,
      txChar,
      buffer: "",
    };
    this.bands[slot] = entry;

    const decoder = new TextDecoder();
    txChar.addEventListener("characteristicvaluechanged", (event: Event) => {
      const target = event.target as unknown as BleCharacteristic;
      const view = target?.value;
      if (!view) return;

      // 13-byte binary little-endian sensor packet (~66 Hz)
      if (view.byteLength === 13) {
        const sample = parseBinarySensorPacket(view);
        this.onData?.(slot, sample);
        return;
      }

      // Short text event messages (e.g. "CAL_DONE", "CAL_ERR")
      const text = decoder.decode(view).trim();
      if (!text) return;
      if (text.includes("CAL_DONE")) {
        this.onEvent?.(slot, "CAL_DONE", text);
      } else if (text.includes("CAL_ERR")) {
        this.onEvent?.(slot, "CAL_ERR", text);
      }
    });

    await txChar.startNotifications();

    device.addEventListener("gattserverdisconnected", () => {
      delete this.bands[slot];
      this.onDisconnect?.(slot);
    });

    // Short haptic confirmation on connect
    await this.sendCommand(slot, "HAPTIC:ms:120");

    return device.name ?? slot;
  }

  async sendCommand(slot: BandSlot, command: string): Promise<void> {
    const entry = this.bands[slot];
    if (!entry?.rxChar) return;
    try {
      const payload = new TextEncoder().encode(command);
      if (entry.rxChar.writeValueWithoutResponse) {
        await entry.rxChar.writeValueWithoutResponse(payload);
      } else {
        await entry.rxChar.writeValue(payload);
      }
    } catch {
      // Ignore transient write errors
    }
  }

  async sendCommandAll(command: string): Promise<void> {
    await Promise.all([
      this.sendCommand("PIPO-1", command),
      this.sendCommand("PIPO-2", command),
    ]);
  }

  disconnect(slot: BandSlot): void {
    const entry = this.bands[slot];
    if (entry?.device.gatt?.connected) {
      entry.device.gatt.disconnect();
    }
    delete this.bands[slot];
  }

  disconnectAll(): void {
    this.disconnect("PIPO-1");
    this.disconnect("PIPO-2");
  }
}

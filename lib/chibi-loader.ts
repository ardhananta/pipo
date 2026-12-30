"use client";

import { GLTF, GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";

export type ChibiCharacterId = "dirga" | "nita";

const MODEL_URLS: Record<ChibiCharacterId, string> = {
  dirga: "/pipocharandhand/BoyChar.glb",
  nita: "/pipocharandhand/GirlChar.glb",
};

let sharedDraco: DRACOLoader | null = null;
let sharedLoader: GLTFLoader | null = null;

function getLoader(): GLTFLoader {
  if (!sharedLoader) {
    sharedDraco = new DRACOLoader();
    sharedDraco.setDecoderPath("/draco/");
    sharedDraco.preload();
    sharedLoader = new GLTFLoader();
    sharedLoader.setDRACOLoader(sharedDraco);
  }
  return sharedLoader;
}

const promiseCache = new Map<ChibiCharacterId, Promise<GLTF>>();
const resolvedCache = new Map<ChibiCharacterId, GLTF>();
const preparedStyleCache = new WeakMap<
  GLTF,
  { setDimmed: (dimmed: boolean) => void }
>();

export function getCachedChibiGltf(character: ChibiCharacterId): GLTF | null {
  return resolvedCache.get(character) ?? null;
}

export function getOrApplyChibiStyle(
  gltf: GLTF,
  apply: () => { setDimmed: (dimmed: boolean) => void }
): { setDimmed: (dimmed: boolean) => void } {
  const existing = preparedStyleCache.get(gltf);
  if (existing) return existing;
  const created = apply();
  preparedStyleCache.set(gltf, created);
  return created;
}

export function loadChibiGltf(character: ChibiCharacterId): Promise<GLTF> {
  const existing = promiseCache.get(character);
  if (existing) return existing;

  const p = getLoader()
    .loadAsync(MODEL_URLS[character])
    .then((gltf) => {
      resolvedCache.set(character, gltf);
      return gltf;
    })
    .catch((err) => {
      promiseCache.delete(character);
      throw err;
    });

  promiseCache.set(character, p);
  return p;
}

/**
 * Mulai mengunduh & mendekode BoyChar.glb dan GirlChar.glb di background
 * (mis. saat GameMenuScreen tampil) supaya halaman Objection langsung 3D tanpa jeda.
 */
export function preloadChibiCharacters(): void {
  if (typeof window === "undefined") return;
  void loadChibiGltf("dirga").catch(() => {});
  void loadChibiGltf("nita").catch(() => {});
}

"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Loader2 } from "lucide-react";
import { applyChibiStyle } from "@/lib/chibi-shader";
import {
  ChibiCharacterId,
  getCachedChibiGltf,
  getOrApplyChibiStyle,
  loadChibiGltf,
} from "@/lib/chibi-loader";

interface ChibiCharacterCanvasProps {
  character: ChibiCharacterId;
  ready?: boolean;
  className?: string;
}

export function ChibiCharacterCanvas({
  character,
  ready = false,
  className = "",
}: ChibiCharacterCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const readyRef = useRef(ready);
  const [loaded, setLoaded] = useState<boolean>(() =>
    Boolean(getCachedChibiGltf(character))
  );
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    readyRef.current = ready;
  }, [ready]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let rafId = 0;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setFailed(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);
    renderer.setSize(width, height);
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    camera.position.set(0, 1.0, 3.6);
    camera.lookAt(0, 0.9, 0);

    const ambient = new THREE.AmbientLight(0xffffff, 1.1);
    scene.add(ambient);

    let mixer: THREE.AnimationMixer | null = null;
    let root: THREE.Object3D | null = null;
    let baseY = 0;
    const styleRef: { setDimmed: (d: boolean) => void } = {
      setDimmed: () => {},
    };

    const mountGltf = (gltf: {
      scene: THREE.Object3D;
      animations: THREE.AnimationClip[];
    }) => {
      if (disposed) return;

      root = gltf.scene;
      if (root.parent && root.parent !== scene) {
        root.parent.remove(root);
      }

      // Apply toon shader + outline HANYA SEKALI per model supaya texture WebP
      // tidak hilang saat remount / React StrictMode & outline tidak dobel.
      const style = getOrApplyChibiStyle(
        gltf as Parameters<typeof getOrApplyChibiStyle>[0],
        () =>
          applyChibiStyle(gltf.scene, {
            outlineThickness: 0.007,
            outlineColor: 0x5b2b2c,
            dimmed: !readyRef.current,
          })
      );
      style.setDimmed(!readyRef.current);
      styleRef.setDimmed = style.setDimmed;

      // Reset transform sebelum mengukur bounding box
      root.position.set(0, 0, 0);
      root.rotation.set(0, 0, 0);
      root.updateMatrixWorld(true);

      const box = new THREE.Box3().setFromObject(root);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);

      root.position.x -= center.x;
      root.position.z -= center.z;
      root.position.y -= box.min.y;
      baseY = root.position.y;

      scene.add(root);

      const targetY = size.y * 0.6;
      const camDist = Math.max(size.y * 1.45, 2.2);
      camera.position.set(0, targetY + size.y * 0.04, camDist);
      camera.lookAt(0, targetY, 0);

      if (gltf.animations && gltf.animations.length > 0) {
        mixer = new THREE.AnimationMixer(root);
        const action = mixer.clipAction(gltf.animations[0]);
        action.play();
      }

      renderer.render(scene, camera);
      setLoaded(true);
    };

    const cached = getCachedChibiGltf(character);
    if (cached) {
      mountGltf(cached);
    } else {
      loadChibiGltf(character)
        .then((gltf) => mountGltf(gltf))
        .catch(() => {
          if (!disposed) setFailed(true);
        });
    }

    const handleResize = () => {
      if (!container || disposed) return;
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    const clock = new THREE.Clock();
    let elapsed = 0;

    const animate = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      elapsed += dt;

      if (mixer) {
        mixer.update(dt);
      }

      if (root) {
        const isReady = readyRef.current;
        styleRef.setDimmed(!isReady);

        const swaySpeed = isReady ? 3.2 : 2.1;
        const bobAmp = isReady ? 0.065 : 0.032;
        const rotAmp = isReady ? 0.22 : 0.14;

        // Model GLB menghadap +X, jadi putar -90° (-Math.PI / 2) agar menghadap lurus ke kamera (+Z)
        const baseRotY = -Math.PI / 2;
        root.rotation.y =
          baseRotY + Math.sin(elapsed * swaySpeed) * (rotAmp * 0.65);
        root.rotation.z = Math.sin(elapsed * swaySpeed) * (isReady ? 0.05 : 0.03);
        root.position.y =
          baseY + Math.abs(Math.sin(elapsed * swaySpeed)) * bobAmp;
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      if (root && root.parent === scene) {
        scene.remove(root);
      }
      renderer.dispose();
    };
  }, [character]);

  return (
    <div
      className={`relative flex items-center justify-center ${className}`}
      style={{ width: "100%", height: "100%" }}
    >
      {/* Loading indikator ringan hanya saat cold-load pertama */}
      {!loaded && !failed && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <Loader2
            className="w-8 h-8 animate-spin"
            style={{ color: "#FF9F43" }}
          />
        </div>
      )}

      {/* Fallback 2D hanya jika WebGL benar-benar gagal */}
      {failed && (
        <img
          src={
            character === "dirga"
              ? "/assets/boychara-1.webp"
              : "/assets/girlchara-1.webp"
          }
          alt={character === "dirga" ? "Dirga" : "Nita"}
          draggable={false}
          className="absolute inset-0 w-full h-full object-contain pointer-events-none select-none"
        />
      )}

      {/* Kanvas 3D Three.js langsung aktif */}
      {!failed && (
        <div
          ref={containerRef}
          className="w-full h-full"
          style={{ opacity: loaded ? 1 : 0 }}
        />
      )}
    </div>
  );
}

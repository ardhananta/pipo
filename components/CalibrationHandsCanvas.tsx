"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import {
  applyChibiStyle,
  ChibiStyleResult,
  createGhostGuideMaterial,
} from "@/lib/chibi-shader";
import { SensorSample } from "@/lib/pipo-ble";

export interface AxisCheckState {
  right: boolean;
  left: boolean;
  rotate: boolean;
}

interface CalibrationHandsCanvasProps {
  step: 1 | 2 | 3 | 4 | 5;
  leftConnected: boolean;
  rightConnected: boolean;
  zeroed: boolean;
  axisState: AxisCheckState;
  sensorRef: React.MutableRefObject<{ left: SensorSample; right: SensorSample }>;
  swingPowerRef: React.MutableRefObject<number>;
}

interface LoadedHand {
  pivot: THREE.Group;
  root: THREE.Object3D;
  mixer: THREE.AnimationMixer;
  actions: Record<string, THREE.AnimationAction>;
  style: ChibiStyleResult;
  play: (name: string, fade?: number) => void;
}

function createArrowMesh(colorHex: number): THREE.Group {
  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.88,
  });

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.42, 12), mat);
  shaft.rotation.z = -Math.PI / 2;
  shaft.position.x = -0.14;
  group.add(shaft);

  const head = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.28, 12), mat);
  head.rotation.z = -Math.PI / 2;
  head.position.x = 0.2;
  group.add(head);

  return group;
}

function createRotateRingMesh(colorHex: number): THREE.Mesh {
  const geo = new THREE.TorusGeometry(0.42, 0.045, 12, 32, Math.PI * 1.45);
  const mat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.85,
  });
  return new THREE.Mesh(geo, mat);
}

export function CalibrationHandsCanvas({
  step,
  leftConnected,
  rightConnected,
  zeroed,
  axisState,
  sensorRef,
  swingPowerRef,
}: CalibrationHandsCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Keep latest props in refs so Three.js animation loop reads them without re-mounting
  const stateRef = useRef({
    step,
    leftConnected,
    rightConnected,
    zeroed,
    axisState,
  });
  stateRef.current = { step, leftConnected, rightConnected, zeroed, axisState };

  const handsRef = useRef<{ left: LoadedHand | null; right: LoadedHand | null }>({
    left: null,
    right: null,
  });

  // Update dimmed state & hand pose animations when step/connection changes
  useEffect(() => {
    const { left, right } = handsRef.current;
    if (left) {
      left.style.setDimmed(!leftConnected);
      if (step === 3) left.play("left_point");
      else if (step === 4 || step === 5) left.play("left_grab");
      else left.play("left_release");
    }
    if (right) {
      right.style.setDimmed(!rightConnected);
      if (step === 3) right.play("right_point");
      else if (step === 4 || step === 5) right.play("right_grab");
      else right.play("right_release");
    }
  }, [step, leftConnected, rightConnected, loading]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let rafId = 0;

    // Scene & Camera — slightly elevated 3/4 first-person view so forward-stretched hands are clearly visible
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      38,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      50
    );
    camera.position.set(0, 1.85, 4.35);
    camera.lookAt(0, -0.1, -0.25);

    // Renderer configured to match Blender Standard Toon Look (SHADER_GUIDE.md)
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;
    container.appendChild(renderer.domElement);

    // Subtle soft pedestal shadow discs beneath each hand
    const shadowGeo = new THREE.CircleGeometry(0.68, 32);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0xd9a05b,
      transparent: true,
      opacity: 0.22,
    });
    const leftShadow = new THREE.Mesh(shadowGeo, shadowMat);
    leftShadow.rotation.x = -Math.PI / 2;
    leftShadow.position.set(-1.05, -0.95, 0);
    scene.add(leftShadow);

    const rightShadow = new THREE.Mesh(shadowGeo, shadowMat);
    rightShadow.rotation.x = -Math.PI / 2;
    rightShadow.position.set(1.05, -0.95, 0);
    scene.add(rightShadow);

    // Step 2: Ghost Guide Group (neutral reference frame)
    const ghostGroup = new THREE.Group();
    ghostGroup.visible = false;
    const ghostRingGeo = new THREE.RingGeometry(0.62, 0.72, 40);
    const ghostRingMat = new THREE.MeshBasicMaterial({
      color: 0xff8c00,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
    });
    const ghostLeftRing = new THREE.Mesh(ghostRingGeo, ghostRingMat);
    ghostLeftRing.position.set(-1.18, 0.05, -0.35);
    const ghostRightRing = new THREE.Mesh(ghostRingGeo, ghostRingMat);
    ghostRightRing.position.set(1.18, 0.05, -0.35);
    ghostGroup.add(ghostLeftRing, ghostRightRing);
    scene.add(ghostGroup);

    // Step 3: 3D Directional Indicators (Right Arrow, Left Arrow, Rotate Ring)
    const axisGroup = new THREE.Group();
    axisGroup.visible = false;

    const arrowRight = createArrowMesh(0xff8c00);
    arrowRight.position.set(2.25, 0.1, 0);
    axisGroup.add(arrowRight);

    const arrowLeft = createArrowMesh(0xff8c00);
    arrowLeft.rotation.z = Math.PI;
    arrowLeft.position.set(-2.25, 0.1, 0);
    axisGroup.add(arrowLeft);

    const rotateRing = createRotateRingMesh(0xff8c00);
    rotateRing.position.set(0, 1.15, 0);
    axisGroup.add(rotateRing);

    scene.add(axisGroup);

    // Step 4: Motion Trail / Spark Particles
    const PARTICLE_COUNT = 48;
    const particlePositions = new Float32Array(PARTICLE_COUNT * 3);
    const particleVelocities: THREE.Vector3[] = [];
    const particleLife = new Float32Array(PARTICLE_COUNT);
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      particlePositions[i * 3] = 0;
      particlePositions[i * 3 + 1] = -99;
      particlePositions[i * 3 + 2] = 0;
      particleVelocities.push(new THREE.Vector3());
      particleLife[i] = 0;
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute(
      "position",
      new THREE.BufferAttribute(particlePositions, 3)
    );
    const particleMat = new THREE.PointsMaterial({
      color: 0xff8c00,
      size: 0.16,
      transparent: true,
      opacity: 0.9,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    // Load both GLB hands
    const loader = new GLTFLoader();
    const mixers: THREE.AnimationMixer[] = [];
    const ghostMat = createGhostGuideMaterial(0xff8c00);

    async function loadHand(
      url: string,
      side: "left" | "right",
      xPos: number
    ): Promise<LoadedHand> {
      const gltf = await loader.loadAsync(url);
      const root = gltf.scene;

      // 1. Scale uniformly & center root at (0,0,0) BEFORE rotating
      const box = new THREE.Box3().setFromObject(root);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);
      const maxDim = Math.max(size.x, size.y, size.z, 0.001);
      const targetScale = 1.65 / maxDim;
      root.scale.setScalar(targetScale);
      root.position.sub(center.multiplyScalar(targetScale));

      // Apply Blender-accurate Chibi Toon Shader + Inverted-Hull Outline
      const isConnected =
        side === "left"
          ? stateRef.current.leftConnected
          : stateRef.current.rightConnected;
      const style = applyChibiStyle(root, {
        outlineThickness: 0.008,
        outlineColor: 0x5b2b2c,
        dimmed: !isConnected,
      });

      // 2. Wrap centered root in rollGroup (+90deg around forearm axis so both thumbs face inward)
      const rollGroup = new THREE.Group();
      rollGroup.rotation.y = Math.PI / 2;
      rollGroup.add(root);

      const orientGroup = new THREE.Group();
      orientGroup.rotation.order = "XYZ";
      orientGroup.rotation.set(-Math.PI / 2, 0, Math.PI);
      orientGroup.add(rollGroup);

      // 3. Re-center orientGroup around its post-rotation bounding box so both hands sit dead-center
      orientGroup.updateMatrixWorld(true);
      const postBox = new THREE.Box3().setFromObject(orientGroup);
      const postCenter = new THREE.Vector3();
      postBox.getCenter(postCenter);
      orientGroup.position.sub(postCenter);

      const pivot = new THREE.Group();
      pivot.position.set(xPos, 0, 0);
      pivot.add(orientGroup);
      scene.add(pivot);

      // Add a static ghost silhouette for Step 2 reference pose
      const ghostPivot = new THREE.Group();
      ghostPivot.position.set(xPos, 0.05, -0.05);
      const ghostSphere = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.55, 2),
        ghostMat
      );
      ghostSphere.scale.set(0.85, 1.05, 0.6);
      ghostPivot.add(ghostSphere);
      ghostGroup.add(ghostPivot);

      const mixer = new THREE.AnimationMixer(root);
      mixers.push(mixer);

      const actions: Record<string, THREE.AnimationAction> = {};
      for (const clip of gltf.animations) {
        const action = mixer.clipAction(clip);
        action.setLoop(THREE.LoopOnce, 1);
        action.clampWhenFinished = true;
        actions[clip.name] = action;
      }

      function play(name: string, fade = 0.15) {
        const next = actions[name];
        if (!next) return;
        Object.values(actions).forEach((a) => {
          if (a !== next && a.isRunning()) a.fadeOut(fade);
        });
        next.reset().fadeIn(fade).play();
      }

      play(side === "left" ? "left_release" : "right_release", 0.01);

      return { pivot, root, mixer, actions, style, play };
    }

    Promise.all([
      loadHand("/pipocharandhand/hand_left.glb", "left", -1.05),
      loadHand("/pipocharandhand/hand_right.glb", "right", 1.05),
    ])
      .then(([left, right]) => {
        if (disposed) return;
        handsRef.current = { left, right };
        setLoading(false);
      })
      .catch((err) => {
        if (disposed) return;
        console.error("Gagal memuat model tangan 3D:", err);
        setLoadError("Model tangan 3D gagal dimuat.");
        setLoading(false);
      });

    // Resize handling
    const resizeObserver = new ResizeObserver(() => {
      if (!container || disposed) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    // Helper to color indicator groups
    const setGroupColor = (obj: THREE.Object3D, hex: number) => {
      obj.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mat = (child as THREE.Mesh).material as THREE.MeshBasicMaterial;
          if (mat?.color) mat.color.setHex(hex);
        }
      });
    };

    // Animation loop — updates Three.js transforms directly (0 React state updates/sec)
    const clock = new THREE.Clock();
    let elapsed = 0;
    let particleCursor = 0;
    const orientationState = {
      left: { pitch: 0, roll: 0, yaw: 0 },
      right: { pitch: 0, roll: 0, yaw: 0 },
    };

    const animate = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);

      const dt = Math.min(clock.getDelta(), 0.05);
      elapsed += dt;

      for (const m of mixers) {
        m.update(dt);
      }

      const { step: curStep, zeroed: isZeroed, axisState: curAxis } = stateRef.current;
      const { left: leftSample, right: rightSample } = sensorRef.current;
      const { left: leftHand, right: rightHand } = handsRef.current;

      // Toggle step-specific 3D guides
      ghostGroup.visible = curStep === 2 && !isZeroed;
      if (ghostGroup.visible) {
        const pulse = 1 + Math.sin(elapsed * 4.5) * 0.05;
        ghostLeftRing.scale.setScalar(pulse);
        ghostRightRing.scale.setScalar(pulse);
      }

      axisGroup.visible = curStep === 3;
      if (axisGroup.visible) {
        setGroupColor(arrowRight, curAxis.right ? 0x22c55e : 0xff8c00);
        setGroupColor(arrowLeft, curAxis.left ? 0x22c55e : 0xff8c00);
        setGroupColor(rotateRing, curAxis.rotate ? 0x22c55e : 0xff8c00);
        rotateRing.rotation.z = elapsed * 2.2;
        arrowRight.position.x = 2.25 + Math.sin(elapsed * 4) * 0.08;
        arrowLeft.position.x = -2.25 - Math.sin(elapsed * 4) * 0.08;
      }

      // Smoothly interpolate each hand transform
      const updateHandTransform = (
        hand: LoadedHand | null,
        sample: SensorSample,
        baseX: number,
        phaseOffset: number,
        side: "left" | "right"
      ) => {
        if (!hand) return;
        const p = hand.pivot;

        if (curStep === 1) {
          // Gentle idle floating animation
          const targetY = -0.05 + Math.sin(elapsed * 2.2 + phaseOffset) * 0.08;
          p.position.x = THREE.MathUtils.lerp(p.position.x, baseX, 0.1);
          p.position.y = THREE.MathUtils.lerp(p.position.y, targetY, 0.1);
          p.rotation.x = THREE.MathUtils.lerp(p.rotation.x, 0, 0.08);
          p.rotation.y = THREE.MathUtils.lerp(
            p.rotation.y,
            Math.sin(elapsed * 1.4 + phaseOffset) * 0.14,
            0.08
          );
          p.rotation.z = THREE.MathUtils.lerp(p.rotation.z, 0, 0.08);
          orientationState[side] = { pitch: 0, roll: 0, yaw: 0 };
        } else if (curStep === 2 && isZeroed) {
          // Snapped cleanly to neutral straight-forward center
          p.position.x = THREE.MathUtils.lerp(p.position.x, baseX, 0.18);
          p.position.y = THREE.MathUtils.lerp(p.position.y, -0.05, 0.18);
          p.rotation.x = THREE.MathUtils.lerp(p.rotation.x, 0, 0.18);
          p.rotation.y = THREE.MathUtils.lerp(p.rotation.y, 0, 0.18);
          p.rotation.z = THREE.MathUtils.lerp(p.rotation.z, 0, 0.18);
          orientationState[side] = { pitch: 0, roll: 0, yaw: 0 };
        } else if (curStep === 5) {
          // Celebration spin & bob
          const targetY = 0.05 + Math.sin(elapsed * 5 + phaseOffset) * 0.12;
          p.position.x = THREE.MathUtils.lerp(p.position.x, baseX, 0.12);
          p.position.y = THREE.MathUtils.lerp(p.position.y, targetY, 0.12);
          p.rotation.x = THREE.MathUtils.lerp(p.rotation.x, 0.1, 0.12);
          p.rotation.y += dt * 3.4;
          p.rotation.z = THREE.MathUtils.lerp(
            p.rotation.z,
            Math.sin(elapsed * 4 + phaseOffset) * 0.18,
            0.12
          );
        } else {
          // 6-axis Complementary Filter (96% gyro + 4% accel gravity) with deadzone
          const deadzone = (degPerSec: number) =>
            Math.abs(degPerSec) < 2.5 ? 0 : degPerSec;

          const gxRad = THREE.MathUtils.degToRad(deadzone(sample.gx));
          const gyRad = THREE.MathUtils.degToRad(deadzone(sample.gy));
          const gzRad = THREE.MathUtils.degToRad(deadzone(sample.gz));

          const accelPitch = Math.atan2(
            sample.ay,
            Math.sqrt(sample.ax * sample.ax + sample.az * sample.az) + 0.001
          );
          const accelRoll = Math.atan2(
            sample.ax,
            Math.sqrt(sample.ay * sample.ay + sample.az * sample.az) + 0.001
          );

          // Only trust accel gravity strongly when near 1g (not during hard linear swing)
          const accelMag = Math.sqrt(
            sample.ax * sample.ax + sample.ay * sample.ay + sample.az * sample.az
          );
          const accelTrust = Math.abs(accelMag - 1.0) < 0.35 ? 0.06 : 0.01;
          const gyroTrust = 1.0 - accelTrust;

          const st = orientationState[side];
          st.pitch = THREE.MathUtils.clamp(
            gyroTrust * (st.pitch + gxRad * dt) + accelTrust * accelPitch,
            -1.15,
            1.15
          );
          st.roll = THREE.MathUtils.clamp(
            gyroTrust * (st.roll + gyRad * dt) + accelTrust * accelRoll,
            -1.35,
            1.35
          );
          st.yaw = THREE.MathUtils.clamp(
            st.yaw * 0.965 + gzRad * dt,
            -1.2,
            1.2
          );

          const targetX = baseX + THREE.MathUtils.clamp(sample.ax * 0.28, -0.45, 0.45);
          const targetY = Math.sin(elapsed * 2 + phaseOffset) * 0.02 + THREE.MathUtils.clamp(sample.ay * 0.2, -0.3, 0.3);

          p.position.x = THREE.MathUtils.lerp(p.position.x, targetX, 0.18);
          p.position.y = THREE.MathUtils.lerp(p.position.y, targetY, 0.18);
          p.rotation.x = THREE.MathUtils.lerp(p.rotation.x, st.pitch, 0.28);
          p.rotation.y = THREE.MathUtils.lerp(p.rotation.y, st.yaw, 0.28);
          p.rotation.z = THREE.MathUtils.lerp(p.rotation.z, -st.roll, 0.28);
        }
      };

      updateHandTransform(leftHand, leftSample, -1.05, 0, "left");
      updateHandTransform(rightHand, rightSample, 1.05, Math.PI * 0.65, "right");

      // Step 4: Spawn & update spark particles based on swing power
      const power = swingPowerRef.current;
      const posAttr = particleGeo.getAttribute("position") as THREE.BufferAttribute;
      if (curStep === 4 && power > 0.18) {
        const spawnCount = Math.min(4, Math.ceil(power * 4));
        for (let s = 0; s < spawnCount; s++) {
          const idx = particleCursor % PARTICLE_COUNT;
          particleCursor++;
          const originX = Math.random() > 0.5 ? 1.18 : -1.18;
          posAttr.setXYZ(
            idx,
            originX + (Math.random() - 0.5) * 0.7,
            0.05 + (Math.random() - 0.5) * 0.6,
            (Math.random() - 0.5) * 0.5
          );
          particleVelocities[idx].set(
            (Math.random() - 0.5) * (2 + power * 3),
            0.8 + Math.random() * (1.8 + power * 2.5),
            (Math.random() - 0.5) * 1.5
          );
          particleLife[idx] = 0.65 + Math.random() * 0.35;
        }
      }

      for (let i = 0; i < PARTICLE_COUNT; i++) {
        if (particleLife[i] > 0) {
          particleLife[i] -= dt;
          const x = posAttr.getX(i) + particleVelocities[i].x * dt;
          const y = posAttr.getY(i) + particleVelocities[i].y * dt;
          const z = posAttr.getZ(i) + particleVelocities[i].z * dt;
          particleVelocities[i].y -= 2.4 * dt;
          posAttr.setXYZ(i, x, y, z);
        } else {
          posAttr.setXYZ(i, 0, -99, 0);
        }
      }
      posAttr.needsUpdate = true;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [sensorRef, swingPowerRef]);

  return (
    <div ref={containerRef} className="relative w-full h-full min-h-[280px]">
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="rounded-2xl bg-[#FFEED2]/90 border-2 border-dashed border-[#FF8C00] px-5 py-3 font-display text-sm font-bold text-[#FF8C00]">
            Memuat model tangan 3D...
          </div>
        </div>
      )}
      {loadError && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="rounded-2xl bg-red-50 border-2 border-red-400 px-5 py-3 font-display text-sm font-bold text-red-600">
            {loadError}
          </div>
        </div>
      )}
    </div>
  );
}

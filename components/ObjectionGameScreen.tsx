"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import {
  ArrowLeft,
  Dices,
  Loader2,
  RotateCcw,
  Shield,
  Sparkles,
  Trophy,
} from "lucide-react";
import { applyChibiStyle } from "@/lib/chibi-shader";
import { getOrApplyChibiStyle, loadChibiGltf } from "@/lib/chibi-loader";
import { SelectedCharacterId } from "./CharacterSelectScreen";
import {
  dealInitialHands,
  evaluateCardLocally,
  JudgeVerdict,
  OBJECTION_TOPICS,
  ObjectionCard,
  ObjectionTopic,
  pickRandomTopic,
} from "@/lib/objection-ai";

interface ObjectionGameScreenProps {
  p1Name?: string;
  p2Name?: string;
  p1Character?: SelectedCharacterId;
  p2Character?: SelectedCharacterId;
  onBack: () => void;
}

type GamePhase = "rolling" | "playing" | "judging" | "gameover";

const MAX_TRUST = 100;

function createCourtGradient(): THREE.DataTexture {
  const data = new Uint8Array([209, 171, 176, 255, 255, 255, 255, 255]);
  const tex = new THREE.DataTexture(data, 2, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

function createLightConeMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(0xffd19e) },
      uOpacity: { value: 0.14 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        float fade = pow(smoothstep(0.0, 1.0, vUv.y), 2.2);
        gl_FragColor = vec4(uColor, fade * uOpacity);
      }
    `,
  });
}

const NO_OUTLINE_PREFIX = [
  "Floor",
  "Court_Floor",
  "Back_Wall_Plaster",
  "Side_",
  "Ceiling_Main",
  "WinSky",
  "Window_Sky",
  "LightCone",
  "Lamp_Bulb",
];

function styleCourtroom(root: THREE.Object3D) {
  const toonGradient = createCourtGradient();
  const outlineMat = new THREE.MeshBasicMaterial({
    color: 0x5b2b2c,
    side: THREE.BackSide,
  });
  const lightConeMat = createLightConeMaterial();
  const outlinesToAdd: Array<[THREE.Mesh, THREE.Mesh]> = [];

  root.traverse((obj) => {
    if (!(obj as THREE.Mesh).isMesh) return;
    const mesh = obj as THREE.Mesh;
    const origMat = mesh.material as THREE.MeshStandardMaterial | undefined;
    const matName = origMat?.name ?? "";

    if (mesh.name.startsWith("LightCone") || matName.includes("LightCone")) {
      mesh.material = lightConeMat;
      mesh.renderOrder = 10;
      return;
    }

    if (matName.includes("Bulb") || matName.includes("WindowSky")) {
      const map = origMat?.map ?? null;
      if (map) map.colorSpace = THREE.SRGBColorSpace;
      mesh.material = new THREE.MeshBasicMaterial({
        map,
        color: matName.includes("Bulb") ? 0xffdfb0 : 0xffffff,
      });
      return;
    }

    const map = origMat?.map ?? null;
    if (map) {
      map.colorSpace = THREE.SRGBColorSpace;
      map.wrapS = THREE.RepeatWrapping;
      map.wrapT = THREE.RepeatWrapping;
      map.needsUpdate = true;
    }

    mesh.material = new THREE.MeshToonMaterial({
      map,
      color: map ? 0xffffff : origMat?.color ? origMat.color.clone() : 0xffffff,
      gradientMap: toonGradient,
    });

    const skipOutline = NO_OUTLINE_PREFIX.some((p) => mesh.name.startsWith(p));
    if (
      !skipOutline &&
      !matName.includes("Carpet_Trim") &&
      !matName.includes("BookPages") &&
      !matName.includes("BookBand")
    ) {
      const ol = new THREE.Mesh(mesh.geometry, outlineMat);
      ol.scale.setScalar(1.016);
      ol.renderOrder = -1;
      outlinesToAdd.push([mesh, ol]);
    }
  });

  for (const [parent, ol] of outlinesToAdd) {
    parent.add(ol);
  }
}

function applyMagistrateToon(
  root: THREE.Object3D,
  gradientMap: THREE.DataTexture
) {
  const outlineMat = new THREE.MeshBasicMaterial({
    color: 0x5b2b2c,
    side: THREE.BackSide,
  });
  const outlinesToAdd: Array<[THREE.Object3D, THREE.Object3D]> = [];

  root.traverse((obj) => {
    if (!(obj as THREE.Mesh).isMesh) return;
    const mesh = obj as THREE.Mesh;
    const oldMat = mesh.material as THREE.MeshStandardMaterial | undefined;
    const map = oldMat?.map ?? null;
    if (map) {
      map.colorSpace = THREE.SRGBColorSpace;
      map.wrapS = THREE.RepeatWrapping;
      map.wrapT = THREE.RepeatWrapping;
      map.needsUpdate = true;
    }

    mesh.material = new THREE.MeshToonMaterial({
      map,
      gradientMap,
      color: map ? 0xffffff : oldMat?.color ? oldMat.color.clone() : 0xffffff,
    });

    if ((mesh as THREE.SkinnedMesh).isSkinnedMesh) {
      const skinned = mesh as THREE.SkinnedMesh;
      const ol = new THREE.SkinnedMesh(skinned.geometry, outlineMat);
      ol.bind(skinned.skeleton, skinned.bindMatrix);
      ol.frustumCulled = false;
      ol.scale.setScalar(1.012);
      ol.renderOrder = -1;
      if (skinned.parent) outlinesToAdd.push([skinned.parent, ol]);
    } else {
      const ol = new THREE.Mesh(mesh.geometry, outlineMat);
      ol.scale.setScalar(1.012);
      ol.renderOrder = -1;
      outlinesToAdd.push([mesh, ol]);
    }
  });

  for (const [parent, ol] of outlinesToAdd) {
    parent.add(ol);
  }
}

function TrustBar({
  name,
  trust,
  isTurn,
  align = "left",
}: {
  name: string;
  trust: number;
  isTurn: boolean;
  align?: "left" | "right";
}) {
  const pct = Math.max(0, Math.min(100, (trust / MAX_TRUST) * 100));
  const barColor =
    pct > 55 ? "#4CAF50" : pct > 28 ? "#FF9F43" : "#E53935";

  return (
    <div
      className="flex flex-col gap-1"
      style={{
        minWidth: 210,
        maxWidth: 270,
        padding: "7px 12px",
        borderRadius: 16,
        backgroundColor: "rgba(255, 248, 235, 0.94)",
        border: isTurn ? "3px solid #FF8C00" : "2.5px solid #5B2B2C",
        boxShadow: isTurn ? "0 0 0 3px rgba(255,140,0,0.28)" : "none",
        textAlign: align,
      }}
    >
      <div
        className={`flex items-center justify-between gap-2 font-display font-extrabold text-xs ${
          align === "right" ? "flex-row-reverse" : ""
        }`}
        style={{ color: "#5B2B2C" }}
      >
        <span className="inline-flex items-center gap-1 truncate">
          <Shield className="w-3.5 h-3.5 shrink-0" style={{ color: barColor }} />
          {name}
          {isTurn && (
            <span
              className="rounded-md px-1.5 py-0.5 text-[10px]"
              style={{ backgroundColor: "#FF8C00", color: "#FFFFFF" }}
            >
              GILIRAN
            </span>
          )}
        </span>
        <span style={{ color: barColor }}>{trust}</span>
      </div>
      <div
        style={{
          width: "100%",
          height: 10,
          borderRadius: 999,
          backgroundColor: "#E8D7C0",
          overflow: "hidden",
          border: "1.5px solid #5B2B2C",
        }}
      >
        <div
          style={{
            width: `${pct}%`,
            height: "100%",
            backgroundColor: barColor,
            transition: "width 0.45s cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        />
      </div>
    </div>
  );
}

function CardTemplate({
  card,
  index,
  hotkey,
  active,
  disabled,
  onPlay,
}: {
  card: ObjectionCard;
  index: number;
  hotkey: string;
  active: boolean;
  disabled: boolean;
  onPlay: (card: ObjectionCard, index: number) => void;
}) {
  return (
    <button
      type="button"
      disabled={!active || disabled}
      onClick={() => onPlay(card, index)}
      className={`group relative shrink-0 text-left transition-all duration-200 focus:outline-none ${
        active && !disabled
          ? "hover:-translate-y-2 hover:scale-[1.04] active:scale-[0.98]"
          : ""
      }`}
      style={{
        width: "clamp(108px, 9.6vw, 134px)",
        aspectRatio: "380 / 643",
        background: "transparent",
        border: "none",
        padding: 0,
        opacity: active ? 1 : 0.68,
        cursor: active && !disabled ? "pointer" : "not-allowed",
        filter: active
          ? "drop-shadow(0 6px 12px rgba(91, 43, 44, 0.28))"
          : "drop-shadow(0 3px 6px rgba(91, 43, 44, 0.14))",
      }}
    >
      {/* Template artwork kartu Sanggahan! */}
      <img
        src="/assets/card-sanggahan.webp"
        alt=""
        draggable={false}
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          objectFit: "contain",
          pointerEvents: "none",
          userSelect: "none",
        }}
      />

      {/* Isi teks sanggahan berada rapi di area krem (tidak menutupi tulisan "Sanggahan!" di bawah) */}
      <div
        className="flex flex-col justify-between overflow-hidden"
        style={{
          position: "absolute",
          top: "7%",
          left: "10%",
          right: "10%",
          bottom: "23%",
          zIndex: 1,
        }}
      >
        <div className="flex items-center justify-between gap-1">
          <span
            className="font-display font-bold rounded-md px-1.5 py-0.5 truncate"
            style={{
              fontSize: 9,
              backgroundColor: "#FFE1B2",
              color: "#7E4133",
            }}
          >
            {card.tag}·[{hotkey}]
          </span>
          <span
            className="font-display font-extrabold rounded-md px-1.5 py-0.5 shrink-0"
            style={{
              fontSize: 9.5,
              backgroundColor: "#FF8C00",
              color: "#FFFFFF",
            }}
          >
            {card.points}
          </span>
        </div>

        <div className="my-auto py-1">
          <div
            className="font-display font-extrabold leading-tight text-center"
            style={{ fontSize: "clamp(11px, 0.95vw, 13px)", color: "#5B2B2C" }}
          >
            {card.title}
          </div>
          <div
            className="font-display font-medium leading-snug text-center mt-1"
            style={{
              fontSize: "clamp(9px, 0.72vw, 10.5px)",
              color: "#7E4133",
              display: "-webkit-box",
              WebkitLineClamp: 4,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
            }}
          >
            {card.argument}
          </div>
        </div>
      </div>
    </button>
  );
}

export function ObjectionGameScreen({
  p1Name = "Player 1",
  p2Name = "Player 2",
  p1Character = "dirga",
  p2Character = "nita",
  onBack,
}: ObjectionGameScreenProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [loaded, setLoaded] = useState(false);

  // State gameplay Pipo Objection
  const [phase, setPhase] = useState<GamePhase>("rolling");
  const [isRolling, setIsRolling] = useState(false);
  const [aiSource, setAiSource] = useState<"ai" | "local">("local");
  const [topic, setTopic] = useState<ObjectionTopic>(() => OBJECTION_TOPICS[0]);
  const [rollingPreview, setRollingPreview] = useState<string>(
    OBJECTION_TOPICS[0].title
  );
  const [discussionText, setDiscussionText] = useState<string>("");

  const [p1Hand, setP1Hand] = useState<ObjectionCard[]>([]);
  const [p2Hand, setP2Hand] = useState<ObjectionCard[]>([]);
  const [p1Trust, setP1Trust] = useState(MAX_TRUST);
  const [p2Trust, setP2Trust] = useState(MAX_TRUST);
  const [turn, setTurn] = useState<1 | 2>(1);
  const [roundsPlayed, setRoundsPlayed] = useState(0);
  const [p1ValidCount, setP1ValidCount] = useState(0);
  const [p2ValidCount, setP2ValidCount] = useState(0);

  const [activeCard, setActiveCard] = useState<{
    player: 1 | 2;
    card: ObjectionCard;
  } | null>(null);
  const [verdict, setVerdict] = useState<JudgeVerdict | null>(null);
  const [winner, setWinner] = useState<1 | 2 | null>(null);
  const [isJudgingBusy, setIsJudgingBusy] = useState(false);

  const [p1Flash, setP1Flash] = useState(false);
  const [p2Flash, setP2Flash] = useState(false);

  const p1PulseRef = useRef(0);
  const p2PulseRef = useRef(0);
  const triggerJudgeKnockRef = useRef<(() => void) | null>(null);

  const handleRollTopic = useCallback(async () => {
    if (isRolling) return;
    setIsRolling(true);
    setWinner(null);
    setVerdict(null);
    setActiveCard(null);
    setP1Trust(MAX_TRUST);
    setP2Trust(MAX_TRUST);
    setTurn(1);
    setRoundsPlayed(0);
    setP1ValidCount(0);
    setP2ValidCount(0);

    // Animasi slot acak topik
    let tick = 0;
    const interval = setInterval(() => {
      const sample = OBJECTION_TOPICS[tick % OBJECTION_TOPICS.length];
      setRollingPreview(sample.title);
      tick++;
    }, 110);

    try {
      const res = await fetch("/api/objection", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "roll", excludeId: topic.id }),
      });

      const data = res.ok ? await res.json() : null;
      await new Promise((r) => setTimeout(r, 850));
      clearInterval(interval);

      if (data?.topic && data?.p1Hand && data?.p2Hand) {
        setTopic(data.topic);
        setP1Hand(data.p1Hand);
        setP2Hand(data.p2Hand);
        setAiSource(data.source === "ai" ? "ai" : "local");
        setDiscussionText(data.topic.openingStatement);
      } else {
        const picked = pickRandomTopic(topic.id);
        const hands = dealInitialHands(picked);
        setTopic(picked);
        setP1Hand(hands.p1Hand);
        setP2Hand(hands.p2Hand);
        setAiSource("local");
        setDiscussionText(picked.openingStatement);
      }
      setPhase("playing");
    } catch {
      clearInterval(interval);
      const picked = pickRandomTopic(topic.id);
      const hands = dealInitialHands(picked);
      setTopic(picked);
      setP1Hand(hands.p1Hand);
      setP2Hand(hands.p2Hand);
      setAiSource("local");
      setDiscussionText(picked.openingStatement);
      setPhase("playing");
    } finally {
      setIsRolling(false);
    }
  }, [isRolling, topic.id]);

  const handlePlayCard = useCallback(
    async (player: 1 | 2, card: ObjectionCard, cardIndex: number) => {
      if (phase !== "playing" || turn !== player || isJudgingBusy) return;
      setIsJudgingBusy(true);
      setActiveCard({ player, card });

      // Animasi hentakan tangan 3D + ketok palu hakim
      if (player === 1) {
        p1PulseRef.current = 1;
        setP1Flash(true);
        setTimeout(() => setP1Flash(false), 700);
      } else {
        p2PulseRef.current = 1;
        setP2Flash(true);
        setTimeout(() => setP2Flash(false), 700);
      }
      triggerJudgeKnockRef.current?.();

      const currentHand = player === 1 ? p1Hand : p2Hand;
      const existingTitles = currentHand.map((c) => c.title);

      let result: JudgeVerdict;
      try {
        const res = await fetch("/api/objection", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "judge",
            topicId: topic.id,
            topic,
            card,
            existingTitles,
          }),
        });
        const data = res.ok ? await res.json() : null;
        result =
          data?.verdict ?? evaluateCardLocally(topic, card, existingTitles);
      } catch {
        result = evaluateCardLocally(topic, card, existingTitles);
      }

      // Beri jeda sebentar agar animasi OBJECTION! terlihat dramatis
      await new Promise((r) => setTimeout(r, 420));

      let nextP1 = p1Trust;
      let nextP2 = p2Trust;

      if (result.isValid) {
        if (player === 1) {
          nextP2 = Math.max(0, p2Trust - result.pointsDelta);
          setP1ValidCount((v) => v + 1);
        } else {
          nextP1 = Math.max(0, p1Trust - result.pointsDelta);
          setP2ValidCount((v) => v + 1);
        }
      } else {
        if (player === 1) {
          nextP1 = Math.max(0, p1Trust - result.pointsDelta);
        } else {
          nextP2 = Math.max(0, p2Trust - result.pointsDelta);
        }
      }

      setP1Trust(nextP1);
      setP2Trust(nextP2);
      setRoundsPlayed((r) => r + 1);
      setVerdict(result);
      setDiscussionText(result.nextDiscussion);

      // Ganti kartu yang dipakai dengan kartu baru
      if (player === 1) {
        setP1Hand((prev) =>
          prev.map((c, i) => (i === cardIndex ? result.replacementCard : c))
        );
      } else {
        setP2Hand((prev) =>
          prev.map((c, i) => (i === cardIndex ? result.replacementCard : c))
        );
      }

      if (nextP1 <= 0) {
        setWinner(2);
        setPhase("gameover");
      } else if (nextP2 <= 0) {
        setWinner(1);
        setPhase("gameover");
      } else {
        setPhase("judging");
      }

      setIsJudgingBusy(false);
    },
    [isJudgingBusy, p1Hand, p1Trust, p2Hand, p2Trust, phase, topic, turn]
  );

  const handleNextTurn = useCallback(() => {
    setVerdict(null);
    setActiveCard(null);
    setTurn((t) => (t === 1 ? 2 : 1));
    setPhase("playing");
  }, []);

  // Shortcut keyboard untuk kedua pemain
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onBack();
        return;
      }
      if (phase === "judging" && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        handleNextTurn();
        return;
      }
      if (phase !== "playing") return;
      if (turn === 1 && ["1", "2", "3"].includes(e.key)) {
        const idx = Number(e.key) - 1;
        if (p1Hand[idx]) void handlePlayCard(1, p1Hand[idx], idx);
      } else if (turn === 2 && ["8", "9", "0"].includes(e.key)) {
        const idx = e.key === "0" ? 2 : Number(e.key) - 8;
        if (p2Hand[idx]) void handlePlayCard(2, p2Hand[idx], idx);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleNextTurn, handlePlayCard, onBack, p1Hand, p2Hand, phase, turn]);

  // === THREE.JS SPLIT-SCREEN COURTROOM ===
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let rafId = 0;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0xfff2d8, 1);

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);
    renderer.setSize(width, height);
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const sun = new THREE.DirectionalLight(0xffe6cc, 2.2);
    sun.position.set(-3.0, 4.2, 3.5);
    scene.add(sun);

    const hemi = new THREE.HemisphereLight(0xfff1e3, 0xcab0b3, 0.9);
    scene.add(hemi);

    const halfH = Math.max(height / 2, 1);
    const camP1 = new THREE.PerspectiveCamera(62, width / halfH, 0.1, 100);
    camP1.position.set(-2.55, 1.98, 2.85);
    camP1.lookAt(0.65, 1.48, -2.0);
    scene.add(camP1);

    const camP2 = new THREE.PerspectiveCamera(62, width / halfH, 0.1, 100);
    camP2.position.set(2.55, 1.98, 2.85);
    camP2.lookAt(-0.65, 1.48, -2.0);
    scene.add(camP2);

    const p1HandAnchor = new THREE.Group();
    camP1.add(p1HandAnchor);

    const p2HandAnchor = new THREE.Group();
    camP2.add(p2HandAnchor);

    let judgeMixer: THREE.AnimationMixer | null = null;
    let p1CharRoot: THREE.Object3D | null = null;
    let p2CharRoot: THREE.Object3D | null = null;
    let p1CharBaseY = 0;
    let p2CharBaseY = 0;
    let p1BaseRotY = Math.PI / 2;
    let p2BaseRotY = Math.PI / 2;

    const loader = new GLTFLoader();
    Promise.all([
      loader.loadAsync("/courtroom/courtroom.glb"),
      loader.loadAsync("/tiny_magistrate/judge.glb").catch(() => null),
      loader.loadAsync("/tiny_magistrate/gavel.glb").catch(() => null),
      loader.loadAsync("/tiny_magistrate/law_book.glb").catch(() => null),
      loader.loadAsync("/pipocharandhand/hand_right.glb").catch(() => null),
      loader.loadAsync("/pipocharandhand/hand_left.glb").catch(() => null),
      loadChibiGltf(p1Character).catch(() => null),
      loadChibiGltf(p2Character).catch(() => null),
    ])
      .then(
        ([
          courtGltf,
          judgeGltf,
          gavelGltf,
          lawBookGltf,
          handRightGltf,
          handLeftGltf,
          p1Gltf,
          p2Gltf,
        ]) => {
          if (disposed) return;

          const courtroom = courtGltf.scene;
          styleCourtroom(courtroom);
          scene.add(courtroom);

          const magGradient = createCourtGradient();
          if (lawBookGltf) {
            const book = lawBookGltf.scene;
            applyMagistrateToon(book, magGradient);
            book.position.set(0.65, 1.52, -2.55);
            scene.add(book);
          }

          if (judgeGltf) {
            const judge = judgeGltf.scene;
            applyMagistrateToon(judge, magGradient);
            judge.scale.setScalar(1.12);
            judge.position.set(0, 1.62, -3.02);
            scene.add(judge);

            if (gavelGltf) {
              const gavel = gavelGltf.scene;
              applyMagistrateToon(gavel, magGradient);
              const socket = judge.getObjectByName("gavel_socket");
              if (socket) {
                socket.add(gavel);
              } else {
                gavel.position.set(-0.48, 1.44, -2.52);
                gavel.rotation.z = Math.PI / 2;
                scene.add(gavel);
              }
            }

            if (judgeGltf.animations && judgeGltf.animations.length > 0) {
              judgeMixer = new THREE.AnimationMixer(judge);
              const actions: Record<string, THREE.AnimationAction> = {};
              for (const clip of judgeGltf.animations) {
                actions[clip.name] = judgeMixer.clipAction(clip);
              }
              const idleAction =
                actions["idle"] ?? actions[judgeGltf.animations[0].name];
              const knockAction = actions["gavel_knock"];

              idleAction?.play();

              if (knockAction && idleAction) {
                knockAction.setLoop(THREE.LoopOnce, 1);
                knockAction.clampWhenFinished = false;
                judgeMixer.addEventListener("finished", (ev) => {
                  if (ev.action === knockAction) {
                    knockAction.fadeOut(0.2);
                    idleAction.reset().fadeIn(0.2).play();
                  }
                });
                triggerJudgeKnockRef.current = () => {
                  idleAction.fadeOut(0.15);
                  knockAction.reset().fadeIn(0.12).play();
                };
              }
            }
          }

          if (handRightGltf) {
            const hand1 = handRightGltf.scene;
            applyChibiStyle(hand1, {
              outlineThickness: 0.008,
              outlineColor: 0x5b2b2c,
            });
            hand1.scale.setScalar(0.46);
            hand1.rotation.set(-0.22, 0.42, Math.PI + 0.18);
            p1HandAnchor.add(hand1);
          }

          if (handLeftGltf) {
            const hand2 = handLeftGltf.scene;
            applyChibiStyle(hand2, {
              outlineThickness: 0.008,
              outlineColor: 0x5b2b2c,
            });
            hand2.scale.setScalar(0.46);
            hand2.rotation.set(-0.22, -0.42, Math.PI - 0.18);
            p2HandAnchor.add(hand2);
          }

          // 5. Karakter 3D lawan tepat di belakang meja sidang pendakwa, menghadap ke Hakim
          courtroom.updateMatrixWorld(true);
          const judgeTarget = new THREE.Vector3(0, 1.62, -3.02);

          const computeDeskSeat = (
            side: "L" | "R",
            fallbackX: number
          ): { pos: THREE.Vector3; rotY: number } => {
            let deskObj: THREE.Object3D | null = null;
            let chairObj: THREE.Object3D | null = null;
            courtroom.traverse((o) => {
              if (!deskObj && o.name.startsWith(`Counsel_Desk_${side}`)) {
                deskObj = o;
              }
              if (!chairObj && o.name.startsWith(`Counsel_Chair_${side}`)) {
                chairObj = o;
              }
            });

            let seatX = fallbackX;
            let seatZ = 1.85;

            if (deskObj && chairObj) {
              const db = new THREE.Box3().setFromObject(deskObj);
              const cb = new THREE.Box3().setFromObject(chairObj);
              const dc = new THREE.Vector3();
              const cc = new THREE.Vector3();
              db.getCenter(dc);
              cb.getCenter(cc);
              // Tepat di tengah antara meja pendakwa dan kursi!
              seatX = dc.x * 0.45 + cc.x * 0.55;
              seatZ = dc.z * 0.4 + cc.z * 0.6;
            } else if (deskObj) {
              const db = new THREE.Box3().setFromObject(deskObj);
              const dc = new THREE.Vector3();
              db.getCenter(dc);
              seatX = dc.x;
              seatZ = db.max.z + 0.25;
            }

            // Arah hadap tepat ke Hakim (model GLB menghadap +X secara default)
            const dx = judgeTarget.x - seatX;
            const dz = judgeTarget.z - seatZ;
            const rotY = Math.atan2(-dz, dx);

            return { pos: new THREE.Vector3(seatX, 0.72, seatZ), rotY };
          };

          const leftSeat = computeDeskSeat("L", -2.55);
          const rightSeat = computeDeskSeat("R", 2.55);

          if (p1Gltf) {
            p1CharRoot = p1Gltf.scene;
            if (p1CharRoot.parent && p1CharRoot.parent !== scene) {
              p1CharRoot.parent.remove(p1CharRoot);
            }
            const st1 = getOrApplyChibiStyle(p1Gltf, () =>
              applyChibiStyle(p1Gltf.scene, {
                outlineThickness: 0.007,
                outlineColor: 0x5b2b2c,
              })
            );
            st1.setDimmed(false);
            p1CharRoot.scale.setScalar(0.76);
            p1CharRoot.position.set(leftSeat.pos.x, 0.72, leftSeat.pos.z);
            p1BaseRotY = leftSeat.rotY;
            p1CharRoot.rotation.set(0, p1BaseRotY, 0);
            p1CharBaseY = p1CharRoot.position.y;
            scene.add(p1CharRoot);
          }

          if (p2Gltf) {
            p2CharRoot = p2Gltf.scene;
            if (p2CharRoot.parent && p2CharRoot.parent !== scene) {
              p2CharRoot.parent.remove(p2CharRoot);
            }
            const st2 = getOrApplyChibiStyle(p2Gltf, () =>
              applyChibiStyle(p2Gltf.scene, {
                outlineThickness: 0.007,
                outlineColor: 0x5b2b2c,
              })
            );
            st2.setDimmed(false);
            p2CharRoot.scale.setScalar(0.76);
            p2CharRoot.position.set(rightSeat.pos.x, 0.72, rightSeat.pos.z);
            p2BaseRotY = rightSeat.rotY;
            p2CharRoot.rotation.set(0, p2BaseRotY, 0);
            p2CharBaseY = p2CharRoot.position.y;
            scene.add(p2CharRoot);
          }

          setLoaded(true);
        }
      )
      .catch(() => {
        if (!disposed) setLoaded(true);
      });

    const handleResize = () => {
      if (!container || disposed) return;
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      const hh = Math.max(h / 2, 1);
      renderer.setSize(w, h);
      camP1.aspect = w / hh;
      camP1.updateProjectionMatrix();
      camP2.aspect = w / hh;
      camP2.updateProjectionMatrix();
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

      if (judgeMixer) judgeMixer.update(dt);

      p1PulseRef.current = Math.max(0, p1PulseRef.current - dt * 2.4);
      p2PulseRef.current = Math.max(0, p2PulseRef.current - dt * 2.4);

      const p1Punch = Math.sin(p1PulseRef.current * Math.PI);
      const p2Punch = Math.sin(p2PulseRef.current * Math.PI);

      p1HandAnchor.position.set(
        -0.58 + p1Punch * 0.2,
        -0.14 + Math.sin(elapsed * 2.4) * 0.025 + p1Punch * 0.16,
        -0.82 - p1Punch * 0.24
      );
      p1HandAnchor.rotation.z = Math.sin(elapsed * 2.1) * 0.055 - p1Punch * 0.24;

      p2HandAnchor.position.set(
        0.58 - p2Punch * 0.2,
        -0.14 + Math.sin(elapsed * 2.6 + 1.1) * 0.025 + p2Punch * 0.16,
        -0.82 - p2Punch * 0.24
      );
      p2HandAnchor.rotation.z =
        Math.sin(elapsed * 2.2 + 1.1) * 0.055 + p2Punch * 0.24;

      // Animasi karakter 3D lawan di belakang meja pendakwa (menghadap hakim)
      if (p1CharRoot) {
        p1CharRoot.rotation.y = p1BaseRotY + Math.sin(elapsed * 2.1) * 0.08;
        p1CharRoot.position.y =
          p1CharBaseY +
          Math.abs(Math.sin(elapsed * 2.1)) * 0.045 +
          p1Punch * 0.2;
      }
      if (p2CharRoot) {
        p2CharRoot.rotation.y = p2BaseRotY + Math.sin(elapsed * 2.3 + 0.8) * 0.08;
        p2CharRoot.position.y =
          p2CharBaseY +
          Math.abs(Math.sin(elapsed * 2.3 + 0.8)) * 0.045 +
          p2Punch * 0.2;
      }

      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      const hh = Math.floor(h / 2);

      renderer.setScissorTest(true);

      // Layar atas (P1): tampilkan tangan P1 + karakter lawan P2 (sembunyikan tubuh P1 sendiri)
      p1HandAnchor.visible = true;
      p2HandAnchor.visible = false;
      if (p1CharRoot) p1CharRoot.visible = false;
      if (p2CharRoot) p2CharRoot.visible = true;
      renderer.setViewport(0, h - hh, w, hh);
      renderer.setScissor(0, h - hh, w, hh);
      renderer.render(scene, camP1);

      // Layar bawah (P2): tampilkan tangan P2 + karakter lawan P1 (sembunyikan tubuh P2 sendiri)
      p1HandAnchor.visible = false;
      p2HandAnchor.visible = true;
      if (p1CharRoot) p1CharRoot.visible = true;
      if (p2CharRoot) p2CharRoot.visible = false;
      renderer.setViewport(0, 0, w, h - hh);
      renderer.setScissor(0, 0, w, h - hh);
      renderer.render(scene, camP2);

      renderer.setScissorTest(false);
    };

    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      triggerJudgeKnockRef.current = null;
      if (p1CharRoot && p1CharRoot.parent === scene) scene.remove(p1CharRoot);
      if (p2CharRoot && p2CharRoot.parent === scene) scene.remove(p2CharRoot);
      renderer.dispose();
    };
  }, [p1Character, p2Character]);

  return (
    <main
      className="relative select-none overflow-hidden"
      style={{
        width: "100vw",
        height: "100vh",
        backgroundColor: "#FFF2D8",
      }}
    >
      {/* Split-screen 3D WebGL Canvas */}
      <div
        ref={containerRef}
        className="w-full h-full"
        style={{ position: "absolute", inset: 0 }}
      />

      {/* Loading overlay 3D */}
      {!loaded && (
        <div
          className="flex flex-col items-center justify-center gap-3"
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 60,
            backgroundColor: "#FFF2D8",
          }}
        >
          <Loader2
            className="w-10 h-10 animate-spin"
            style={{ color: "#FF8C00" }}
          />
          <span
            className="font-display font-extrabold text-lg"
            style={{ color: "#FF8C00" }}
          >
            Menyiapkan Ruang Sidang &amp; Hakim...
          </span>
        </div>
      )}

      {/* Garis pemisah horizontal */}
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          top: "50%",
          left: 0,
          right: 0,
          height: 4,
          transform: "translateY(-50%)",
          backgroundColor: "#5B2B2C",
          zIndex: 20,
          pointerEvents: "none",
        }}
      />

      {/* Banner topik aktif / lanjutan diskusi hakim di garis tengah */}
      {(phase === "playing" || phase === "judging") && (
        <div
          className="font-display text-center shadow-md"
          style={{
            position: "absolute",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            zIndex: 28,
            maxWidth: "min(88vw, 680px)",
            padding: "6px 18px",
            borderRadius: 16,
            backgroundColor: "#FFF8EB",
            border: "3px solid #5B2B2C",
          }}
        >
          <div
            className="font-extrabold uppercase tracking-wider"
            style={{ fontSize: 10, color: "#FF8C00" }}
          >
            {topic.category} · {topic.title}
          </div>
          {discussionText && (
            <div
              className="font-semibold leading-tight mt-0.5"
              style={{ fontSize: 12, color: "#5B2B2C" }}
            >
              {discussionText}
            </div>
          )}
        </div>
      )}

      {/* === LAYAR ATAS: PLAYER 1 === */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: "50%",
          zIndex: 15,
          pointerEvents: "none",
        }}
      >
        {/* Trust Bar P1 */}
        <div
          style={{
            position: "absolute",
            top: 12,
            left: 68,
            pointerEvents: "auto",
          }}
        >
          <TrustBar
            name={p1Name}
            trust={p1Trust}
            isTurn={phase === "playing" && turn === 1}
          />
        </div>

        {/* 3 Kartu Sanggahan P1 di sisi KIRI (di area tangan 3D, tidak menutupi lawan di kanan) */}
        {(phase === "playing" || phase === "judging") && (
          <div
            className="flex items-end gap-2"
            style={{
              position: "absolute",
              bottom: 20,
              left: 16,
              pointerEvents: "auto",
            }}
          >
            {p1Hand.map((card, idx) => (
              <CardTemplate
                key={card.id}
                card={card}
                index={idx}
                hotkey={String(idx + 1)}
                active={phase === "playing" && turn === 1}
                disabled={isJudgingBusy}
                onPlay={(c, i) => void handlePlayCard(1, c, i)}
              />
            ))}
          </div>
        )}

        {p1Flash && (
          <div
            className="animate-pop-in font-display font-extrabold"
            style={{
              position: "absolute",
              top: 18,
              right: 26,
              padding: "6px 20px",
              borderRadius: 16,
              backgroundColor: "#FF8C00",
              border: "3px solid #FFFFFF",
              color: "#FFFFFF",
              fontSize: 22,
              boxShadow: "0 8px 20px rgba(91, 43, 44, 0.35)",
            }}
          >
            OBJECTION!
          </div>
        )}
      </div>

      {/* === LAYAR BAWAH: PLAYER 2 === */}
      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: "50%",
          zIndex: 15,
          pointerEvents: "none",
        }}
      >
        {/* Trust Bar P2 */}
        <div
          style={{
            position: "absolute",
            top: 22,
            right: 20,
            pointerEvents: "auto",
          }}
        >
          <TrustBar
            name={p2Name}
            trust={p2Trust}
            isTurn={phase === "playing" && turn === 2}
            align="right"
          />
        </div>

        {/* 3 Kartu Sanggahan P2 di sisi KANAN (di area tangan 3D, tidak menutupi lawan di kiri) */}
        {(phase === "playing" || phase === "judging") && (
          <div
            className="flex items-end gap-2"
            style={{
              position: "absolute",
              bottom: 14,
              right: 16,
              pointerEvents: "auto",
            }}
          >
            {p2Hand.map((card, idx) => (
              <CardTemplate
                key={card.id}
                card={card}
                index={idx}
                hotkey={idx === 2 ? "0" : String(idx + 8)}
                active={phase === "playing" && turn === 2}
                disabled={isJudgingBusy}
                onPlay={(c, i) => void handlePlayCard(2, c, i)}
              />
            ))}
          </div>
        )}

        {p2Flash && (
          <div
            className="animate-pop-in font-display font-extrabold"
            style={{
              position: "absolute",
              top: 26,
              left: 26,
              padding: "6px 20px",
              borderRadius: 16,
              backgroundColor: "#FF8C00",
              border: "3px solid #FFFFFF",
              color: "#FFFFFF",
              fontSize: 22,
              boxShadow: "0 8px 20px rgba(91, 43, 44, 0.35)",
            }}
          >
            OBJECTION!
          </div>
        )}
      </div>

      {/* === OVERLAY: ROLLING TOPIK === */}
      {loaded && phase === "rolling" && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 45,
            backgroundColor: "rgba(62, 39, 18, 0.45)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
          }}
        >
          <div
            className="animate-pop-in flex flex-col items-center text-center"
            style={{
              width: "100%",
              maxWidth: 460,
              borderRadius: 28,
              backgroundColor: "#FFF8EB",
              border: "4px solid #5B2B2C",
              padding: "28px 26px",
              boxShadow: "0 20px 44px rgba(62, 39, 18, 0.3)",
            }}
          >
            <div
              className="inline-flex items-center gap-1.5 font-display font-extrabold rounded-full px-3 py-1 mb-3"
              style={{
                backgroundColor: "#FFEED2",
                color: "#FF8C00",
                fontSize: 12,
              }}
            >
              <Sparkles className="w-3.5 h-3.5" /> AI Topik &amp; Kartu
            </div>

            <h2
              className="font-display font-extrabold"
              style={{ fontSize: 30, color: "#FF8C00", lineHeight: 1.1 }}
            >
              Rolling Topik Sidang!
            </h2>

            <div
              className="w-full mt-4 rounded-2xl flex items-center justify-center font-display font-bold"
              style={{
                minHeight: 86,
                padding: "14px 18px",
                backgroundColor: "#FFFFFF",
                border: "3px dashed #FF8C00",
                color: "#5B2B2C",
                fontSize: 17,
              }}
            >
              {isRolling ? rollingPreview : "Klik tombol di bawah untuk mengacak topik dan membagikan 3 kartu sanggahan!"}
            </div>

            <button
              type="button"
              disabled={isRolling}
              onClick={() => void handleRollTopic()}
              className="mt-5 w-full inline-flex items-center justify-center gap-2 font-display font-extrabold cursor-pointer transition-transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-65"
              style={{
                height: 54,
                borderRadius: 18,
                backgroundColor: "#FF8C00",
                border: "3px solid #5B2B2C",
                color: "#FFFFFF",
                fontSize: 20,
                boxShadow: "0 5px 0 rgba(91, 43, 44, 0.25)",
              }}
            >
              {isRolling ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" /> Mengacak Topik...
                </>
              ) : (
                <>
                  <Dices className="w-5 h-5" /> ROLL TOPIK!
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* === OVERLAY: PENILAIAN HAKIM === */}
      {phase === "judging" && verdict && activeCard && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 45,
            backgroundColor: "rgba(62, 39, 18, 0.36)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
          }}
        >
          <div
            className="animate-pop-in flex flex-col items-center text-center"
            style={{
              width: "100%",
              maxWidth: 440,
              borderRadius: 26,
              backgroundColor: "#FFF8EB",
              border: verdict.isValid
                ? "4px solid #4CAF50"
                : "4px solid #E53935",
              padding: "22px 24px",
              boxShadow: "0 18px 40px rgba(62, 39, 18, 0.3)",
            }}
          >
            <div
              className="font-display font-extrabold rounded-full px-4 py-1 text-white mb-2"
              style={{
                backgroundColor: verdict.isValid ? "#4CAF50" : "#E53935",
                fontSize: 15,
              }}
            >
              {verdict.isValid
                ? `SANGGAHAN KUAT! -${verdict.pointsDelta} Lawan`
                : `KURANG TEPAT! -${verdict.pointsDelta} ${
                    activeCard.player === 1 ? p1Name : p2Name
                  }`}
            </div>

            <div
              className="font-display font-extrabold"
              style={{ fontSize: 18, color: "#5B2B2C" }}
            >
              “{activeCard.card.title}”
            </div>
            <p
              className="font-display font-semibold mt-2"
              style={{ fontSize: 14, color: "#7E4133" }}
            >
              <strong>Hakim:</strong> {verdict.comment}
            </p>
            <div
              className="w-full mt-3 rounded-xl px-3.5 py-2 font-display font-medium text-xs"
              style={{
                backgroundColor: "#FFEED2",
                color: "#8A4600",
              }}
            >
              <strong>Pembahasan lanjut:</strong> {verdict.nextDiscussion}
            </div>

            <button
              type="button"
              onClick={handleNextTurn}
              className="mt-4 w-full font-display font-extrabold cursor-pointer transition-transform hover:scale-[1.02] active:scale-[0.98]"
              style={{
                height: 48,
                borderRadius: 16,
                backgroundColor: "#FF8C00",
                border: "3px solid #5B2B2C",
                color: "#FFFFFF",
                fontSize: 17,
              }}
            >
              Giliran {turn === 1 ? p2Name : p1Name} (Sanggah Balik!)
            </button>
          </div>
        </div>
      )}

      {/* === OVERLAY: HASIL MENANG / KALAH === */}
      {phase === "gameover" && winner && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 50,
            backgroundColor: "rgba(62, 39, 18, 0.5)",
            backdropFilter: "blur(5px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
          }}
        >
          <div
            className="animate-pop-in flex flex-col items-center text-center"
            style={{
              width: "100%",
              maxWidth: 430,
              borderRadius: 28,
              backgroundColor: "#FFF8EB",
              border: "4px solid #FF8C00",
              padding: "28px 26px",
              boxShadow: "0 20px 44px rgba(62, 39, 18, 0.35)",
            }}
          >
            <div
              className="flex items-center justify-center rounded-full mb-3"
              style={{
                width: 68,
                height: 68,
                backgroundColor: "#FFCC4D",
                border: "3.5px solid #5B2B2C",
                color: "#5B2B2C",
              }}
            >
              <Trophy className="w-9 h-9" />
            </div>

            <h2
              className="font-display font-extrabold"
              style={{ fontSize: 32, color: "#FF8C00", lineHeight: 1.1 }}
            >
              {winner === 1 ? p1Name : p2Name} MENANG!
            </h2>
            <p
              className="font-display font-semibold mt-1"
              style={{ fontSize: 14, color: "#7E4133" }}
            >
              Tingkat kepercayaan {winner === 1 ? p2Name : p1Name} sudah habis
              sampai 0.
            </p>

            <div className="w-full grid grid-cols-3 gap-2.5 my-5">
              <div
                className="rounded-2xl p-2.5"
                style={{ backgroundColor: "#FFEED2" }}
              >
                <div
                  className="font-display font-extrabold text-xl"
                  style={{ color: "#5B2B2C" }}
                >
                  {roundsPlayed}
                </div>
                <div
                  className="font-display font-bold text-[11px]"
                  style={{ color: "#8A4600" }}
                >
                  Ronde
                </div>
              </div>
              <div
                className="rounded-2xl p-2.5"
                style={{ backgroundColor: "#FFEED2" }}
              >
                <div
                  className="font-display font-extrabold text-xl"
                  style={{ color: "#4CAF50" }}
                >
                  {p1ValidCount}
                </div>
                <div
                  className="font-display font-bold text-[11px]"
                  style={{ color: "#8A4600" }}
                >
                  Benar P1
                </div>
              </div>
              <div
                className="rounded-2xl p-2.5"
                style={{ backgroundColor: "#FFEED2" }}
              >
                <div
                  className="font-display font-extrabold text-xl"
                  style={{ color: "#4CAF50" }}
                >
                  {p2ValidCount}
                </div>
                <div
                  className="font-display font-bold text-[11px]"
                  style={{ color: "#8A4600" }}
                >
                  Benar P2
                </div>
              </div>
            </div>

            <div className="w-full flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => void handleRollTopic()}
                className="w-full inline-flex items-center justify-center gap-2 font-display font-extrabold cursor-pointer"
                style={{
                  height: 50,
                  borderRadius: 16,
                  backgroundColor: "#FF8C00",
                  border: "3px solid #5B2B2C",
                  color: "#FFFFFF",
                  fontSize: 17,
                }}
              >
                <RotateCcw className="w-5 h-5" /> Main Lagi (Topik Baru)
              </button>
              <button
                type="button"
                onClick={onBack}
                className="w-full font-display font-bold cursor-pointer"
                style={{
                  height: 44,
                  borderRadius: 16,
                  backgroundColor: "#FFFFFF",
                  border: "2.5px solid #FF8C00",
                  color: "#FF8C00",
                  fontSize: 15,
                }}
              >
                Kembali ke Lobby
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tombol Kembali (kiri atas) */}
      <button
        type="button"
        onClick={onBack}
        aria-label="Kembali ke lobby Objection"
        className="cursor-pointer transition-transform hover:scale-105 active:scale-95 flex items-center justify-center"
        style={{
          position: "fixed",
          top: 12,
          left: 14,
          zIndex: 55,
          width: 44,
          height: 44,
          borderRadius: "9999px",
          backgroundColor: "#FFAD5C",
          border: "3px solid #7E4133",
          color: "#7E4133",
          boxShadow: "0 4px 0 rgba(126, 65, 51, 0.22)",
        }}
      >
        <ArrowLeft className="w-5 h-5 stroke-[2.8]" />
      </button>

      {/* Badge sumber topik AI / Lokal */}
      <div
        className="font-display font-bold"
        style={{
          position: "fixed",
          top: 14,
          right: 16,
          zIndex: 35,
          padding: "4px 10px",
          borderRadius: 999,
          backgroundColor: "rgba(255, 248, 235, 0.88)",
          border: "2px solid #5B2B2C",
          color: "#8A4600",
          fontSize: 11,
        }}
      >
        {aiSource === "ai" ? "✨ AI Gemini Aktif" : "Mode Bank Topik"}
      </div>
    </main>
  );
}

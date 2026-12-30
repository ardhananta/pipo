# Indonesian Courtroom — Panduan Implementasi Three.js

Folder ini berisi file **`courtroom.glb`** yang siap dipakai bersama karakter **`tiny_magistrate/judge.glb`**, **`gavel.glb`**, dan **`law_book.glb`** di **Three.js / WebGL** (juga kompatibel dengan Unity / Godot).

## 1. Isi Folder

| File | Ukuran | Isi & Spesifikasi |
| --- | ---: | --- |
| `courtroom.glb` | ~`1.05 MB` | `196` meshes, `205` nodes, `15` material, `5` tekstur PNG tertanam (`court_tiles`, `court_wood`, `court_plaster`, `court_window_sky`, `court_banner`) |
| `guide.md` | — | Panduan lengkap implementasi Three.js ini |

> **Konversi Koordinat Blender → Three.js (Y-up):** Blender `(x, y, z)` otomatis dikonversi oleh `export_yup=True` menjadi Three.js **`(x, z, -y)`**.

---

## 2. Ukuran Ruangan & Titik Posisi Penting (Three.js Y-up)

- **Ruangan:** lebar `X ∈ [-5.4, +5.4]`, tinggi `Y ∈ [0.0, 5.2]`, kedalaman `Z ∈ [-4.2, +4.2]` (`dinding belakang hakim di Z ≈ -4.2`, menghadap `+Z` ke kamera).
- **Lantai utama:** `Y = 0.0`
- **Podium hakim (`Dais_Step2` top):** `Y = 0.32`
- **Permukaan meja hakim (`Judge_Bench_Top` top):** `Y = 1.33`, tengah `X = 0.0, Z ≈ -2.66`
- **Meja pengacara kiri (`Counsel_Desk_L`):** `(-2.75, 0.95, 1.55)` — miring mengerucut **`+18°`** menghadap hakim
- **Meja pengacara kanan (`Counsel_Desk_R`):** `(+2.75, 0.95, 1.55)` — miring mengerucut **`-18°`** menghadap hakim

| Aset / Karakter | Posisi Disarankan `(x, y, z)` | Rotasi Y | Catatan |
| --- | --- | --- | --- |
| **`judge.glb`** (berdiri di podium) | `(0, 1.11, -3.28)` | `0` | Kaki menapak di `Y = 0.32` (`0.32 + 0.788 = 1.11`) |
| **`gavel.glb`** (di atas meja hakim) | `(-0.48, 1.44, -2.52)` | `Math.PI / 2` pada sumbu Z | Rebahkan di meja sisi kanan hakim atau tempel ke `gavel_socket` saat `gavel_knock` |
| **`law_book.glb`** (di atas meja hakim) | `(0.65, 1.52, -2.55)` | `0` | Di sisi kiri hakim bersebelahan dengan buku tumpuk |
| **Kamera Utama (Establishing Shot)** | `(0, 2.35, 5.65)` | menghadap `(0, 1.65, -2.20)` | `fov ≈ 54°` (setara lensa `18mm` di Blender) |

> **Tip Kursi & Meja Depan:** Kedua meja & kursi pengacara (`Counsel_Desk_L/R`, `Counsel_Chair_L/R`, `Counsel_Mic_L/R`) sudah diposisikan mengerucut (bentuk **Λ**) mengarah lurus ke podium hakim.

---

## 3. Contoh Implementasi Lengkap di Three.js

### A. Upgrade ke Chibi Toon Shader + Outline `#5B2B2C` + Gradient Light Cone

`courtroom.glb` mengekspor material standar PBR agar aman di semua loader glTF. Snippet berikut mengembalikan tampilan **2-tone warm mauve cel-shading**, **outline `#5B2B2C`**, **langit jendela emissive**, dan **kerucut sorot lampu gradasi lembut** persis seperti di Blender:

```js
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

function createCourtGradient() {
  // Warm mauve shadow (0.82, 0.67, 0.69) -> Pure white lit
  const data = new Uint8Array([
    209, 171, 176, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(data, 2, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

const toonGradient = createCourtGradient();

const outlineMat = new THREE.MeshBasicMaterial({
  color: 0x5b2b2c,
  side: THREE.BackSide,
});

// Shader gradasi vertikal lembut untuk kerucut sorot 3 lampu gantung
function createLightConeMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(0xffd19e) },
      uOpacity: { value: 0.16 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        // Memudar lembut dari atas (lampu) ke bawah
        float fade = pow(smoothstep(0.0, 1.0, vUv.y), 2.2);
        gl_FragColor = vec4(uColor, fade * uOpacity);
      }
    `,
  });
}

const lightConeMat = createLightConeMaterial();

// Nama objek arsitektur besar yang tidak perlu outline tebal
const NO_OUTLINE_PREFIX = ['Floor', 'Court_Floor', 'Back_Wall_Plaster', 'Side_', 'Ceiling_Main', 'WinSky', 'Window_Sky', 'LightCone', 'Lamp_Bulb'];

function styleCourtroom(root) {
  root.traverse((obj) => {
    if (!obj.isMesh) return;

    const matName = obj.material?.name || '';

    // 1. Kerucut sorot lampu gantung
    if (obj.name.startsWith('LightCone') || matName.includes('LightCone')) {
      obj.material = lightConeMat;
      obj.renderOrder = 10;
      return;
    }

    // 2. Bohlam & langit jendela tetap emissive terang (tanpa cel shadow)
    if (matName.includes('Bulb') || matName.includes('WindowSky')) {
      const map = obj.material.map ?? null;
      if (map) map.colorSpace = THREE.SRGBColorSpace;
      obj.material = new THREE.MeshBasicMaterial({
        map,
        color: matName.includes('Bulb') ? 0xffdfb0 : 0xffffff,
      });
      return;
    }

    // 3. Upgrade semua material kayu, plaster, lantai, banner, bendera ke MeshToonMaterial
    const oldMat = obj.material;
    const map = oldMat.map ?? null;
    if (map) {
      map.colorSpace = THREE.SRGBColorSpace;
      map.wrapS = THREE.RepeatWrapping;
      map.wrapT = THREE.RepeatWrapping;
      map.needsUpdate = true;
    }

    obj.material = new THREE.MeshToonMaterial({
      map,
      color: map ? 0xffffff : oldMat.color.clone(),
      gradientMap: toonGradient,
    });

    // 4. Tambah outline tipis opsional pada furnitur, pilaster, bendera, emblem & mic
    const skipOutline = NO_OUTLINE_PREFIX.some((p) => obj.name.startsWith(p));
    if (!skipOutline && !matName.includes('Carpet_Trim') && !matName.includes('BookPages') && !matName.includes('BookBand')) {
      const ol = new THREE.Mesh(obj.geometry, outlineMat);
      ol.scale.setScalar(1.018);
      ol.renderOrder = -1;
      obj.add(ol);
    }
  });
}
```

### B. Load `courtroom.glb` + Gabung dengan `tiny_magistrate/judge.glb`

```js
const loader = new GLTFLoader();

const [courtGltf, judgeGltf] = await Promise.all([
  loader.loadAsync('./courtroom/courtroom.glb'),
  loader.loadAsync('./tiny_magistrate/judge.glb'),
]);

// Courtroom
const courtroom = courtGltf.scene;
styleCourtroom(courtroom);
scene.add(courtroom);

// Judge di atas podium belakang meja hakim
const judge = judgeGltf.scene;
judge.position.set(0, 1.11, -3.28);
scene.add(judge);

// Pencahayaan hangat senada dengan Blender
const sun = new THREE.DirectionalLight(0xffe6cc, 2.2);
sun.position.set(-3.0, 4.2, 3.5);
scene.add(sun);

const hemi = new THREE.HemisphereLight(0xfff1e3, 0xcab0b3, 0.85);
scene.add(hemi);

// Kamera default (establishing shot)
camera.fov = 54;
camera.position.set(0, 2.35, 5.65);
camera.lookAt(0, 1.65, -2.20);
camera.updateProjectionMatrix();

// Color management agar warna pastel sesuai Blender Standard View Transform
renderer.toneMapping = THREE.NoToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;
```

---

## 4. Checklist Troubleshooting

- **Kerucut cahaya terlalu terang/tajam:** Turunkan `uOpacity` di `lightConeMat` (misalnya `0.10–0.16`).
- **Tekstur lantai/dinding tampak terpotong:** Pastikan `map.wrapS = THREE.RepeatWrapping` & `map.wrapT = THREE.RepeatWrapping`.
- **Dinding belakang hakim tidak terlihat dari belakang:** Back wall hanya dibangun satu sisi dari dalam ruang (sisi depan terbuka untuk kamera establishing shot). Jika butuh orbit kamera 360°, tambahkan dinding belakang kamera pada `Z = +4.4`.
- **Ingin outline yang benar-benar merata di box panjang (pilaster/meja):** Ganti `ol.scale.setScalar(1.018)` dengan `ShaderMaterial` `BackSide` yang mendorong vertex sepanjang `normal * uThickness` (`0.008–0.014`).

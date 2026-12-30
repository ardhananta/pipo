# Tiny Magistrate — Panduan Implementasi Three.js

Folder ini berisi 3 file `.glb` yang sudah dipisahkan, di-retopology, dibersihkan teksturnya (`Image_0_clean.png` tertanam langsung), dan dirangkai untuk **Three.js / WebGL** (juga kompatibel dengan Unity / Godot).

## 1. Isi Folder

| File | Ukuran | Isi | Pivot / Asal | Animasi |
| --- | ---: | --- | --- | --- |
| `judge.glb` | ~5.58 MB | Karakter hakim rigged (`22,492` verts, `13` joints, `1` skin) | Tengah bounding box (`feet y ≈ -0.788`) | `idle`, `talk_nod`, `gavel_knock` (`2.0s` / clip, `24 fps`) |
| `gavel.glb` | ~3.65 MB | Palu hakim terpisah (statis, **tidak nyangkut** di tangan) | Tepat di titik pegangan gagang bawah | — |
| `law_book.glb` | ~3.88 MB | Buku hukum terpisah (statis) | Tengah bounding box | — |
| `guide.md` | — | Panduan implementasi ini | — | — |

> Catatan teknis tekstur: Ketiga file memakai ekstensi standar glTF **`KHR_texture_transform`** (`scale ≈ [15.96, 15.93]`, `offset ≈ [0.00024, 0.00415]`, PNG tertanam). `GLTFLoader` di Three.js mendukung ini secara otomatis — pastikan `map.colorSpace = THREE.SRGBColorSpace` dan `wrapS`/`wrapT = THREE.RepeatWrapping` jika mengganti material secara manual.

---

## 2. Hierarki Tulang (`judge.glb` — 13 Joints)

```text
root
├── leg.L
├── leg.R
└── pelvis
    └── spine
        ├── head
        ├── upper_arm.L
        │   └── forearm.L
        │       └── hand.L
        └── upper_arm.R
            └── forearm.R
                └── hand.R
                    └── gavel_socket   <-- titik tempel kosong (tanpa vertex weight)
```

- **`gavel_socket`**: Berada di depan permukaan telapak tangan kanan (`hand.R`) sehingga bila `gavel` ditempel ke bone ini, gagang palu menempel rapi di depan telapak tanpa menusuk mesh tangan.

---

## 3. Daftar Animasi

Semua clip diekspor melalui **NLA Tracks** dengan durasi tepat **`2.0` detik (`48` frames @ `24 fps`)**, looping mulus, `39` channel:

| Nama Clip | Mode Disarankan | Deskripsi |
| --- | --- | --- |
| `idle` | `LoopRepeat` | Berdiri santai, napas lembut (`pelvis`/`spine`), ayunan kepala dan kedua tangan bebas. |
| `talk_nod` | `LoopRepeat` | Mengangguk 3 ketukan berbicara (`head` pitch/yaw/roll) disertai gestur kedua tangan bebas. |
| `gavel_knock` | `LoopOnce` / `LoopRepeat` | Gerakan angkat & ketok palu **2×** (impact 1 di ~`0.63s`, impact 2 lebih mantap di ~`1.29s`). |

---

## 4. Contoh Implementasi Lengkap di Three.js

### A. Helper Chibi Toon Shader + Outline `#5B2B2C`

Karena glTF 2.0 mengekspor material sebagai PBR (`MeshStandardMaterial`), fungsi di bawah ini menggantinya ke **2-tone warm mauve toon shader** + **outline inverted-hull `#5B2B2C`** yang persis sama dengan render Blender (`Mat_Magistrate_Toon` & `Mat_Chibi_Outline`):

```js
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

function createTwoToneGradient() {
  // Warm mauve shadow (#DBC0C2 ≈ 0.86, 0.72, 0.73) -> Pure white lit (1, 1, 1)
  const data = new Uint8Array([
    219, 184, 186, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(data, 2, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

const toonGradient = createTwoToneGradient();

const outlineMaterial = new THREE.MeshBasicMaterial({
  color: 0x5b2b2c, // espresso brown outline (#5B2B2C)
  side: THREE.BackSide,
});

function applyChibiToon(root, outlineScale = 0.0045) {
  root.traverse((obj) => {
    if (!obj.isMesh) return;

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
      gradientMap: toonGradient,
      color: 0xffffff,
    });
    obj.castShadow = false;
    obj.receiveShadow = false;

    // Tambah outline inverted-hull yang ikut tulang jika SkinnedMesh
    const outline = obj.isSkinnedMesh
      ? new THREE.SkinnedMesh(obj.geometry, outlineMaterial)
      : new THREE.Mesh(obj.geometry, outlineMaterial);

    if (obj.isSkinnedMesh) {
      outline.bind(obj.skeleton, obj.bindMatrix);
    }

    // Ekspansi tipis sepanjang normal untuk outline merata
    outline.name = `${obj.name}_outline`;
    outline.renderOrder = -1;
    outline.onBeforeCompile = () => {};
    outline.scale.setScalar(1 + outlineScale * 2.2);

    // Opsional: untuk hasil outline paling presisi di semua ukuran,
    // ganti outlineMaterial ke ShaderMaterial vertex-normal push:
    // gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed + objectNormal * thickness, 1.0);
    obj.add(outline);
  });
}
```

> **Tip Outline Presisi:** Untuk `SkinnedMesh` (`judge.glb`) agar ketebalan outline tidak berubah di bahu/ujung jari, gunakan `ShaderMaterial` `side: THREE.BackSide` yang mendorong vertex sepanjang `normal * uThickness` (bukan `scale`).

### B. Memuat Semua Aset + Kontrol Animasi + Attach/Detach Palu Dinamis

```js
const loader = new GLTFLoader();
const basePath = './tiny_magistrate/';

const [judgeGltf, gavelGltf, bookGltf] = await Promise.all([
  loader.loadAsync(`${basePath}judge.glb`),
  loader.loadAsync(`${basePath}gavel.glb`),
  loader.loadAsync(`${basePath}law_book.glb`),
]);

const judge = judgeGltf.scene;
const gavel = gavelGltf.scene;
const lawBook = bookGltf.scene;

applyChibiToon(judge, 0.0045);
applyChibiToon(gavel, 0.0035);
applyChibiToon(lawBook, 0.0035);

// Posisi awal di scene (facing +Z di Three.js karena Y-up glTF)
judge.position.set(0, 0.788, 0); // kaki menapak tepat di y = 0
scene.add(judge);

// Posisi default palu & buku hukum terpisah di meja / samping hakim
const deskGavelPos = new THREE.Vector3(0.75, 0.42, 0.0);
gavel.position.copy(deskGavelPos);
scene.add(gavel);

lawBook.position.set(1.12, 0.50, 0.0);
scene.add(lawBook);

// Lighting cel-shading tajam dari depan-kiri-atas
const sun = new THREE.DirectionalLight(0xffffff, 2.6);
sun.position.set(-2, 4, 3.5);
scene.add(sun);

const hemi = new THREE.HemisphereLight(0xffffff, 0xdbc0c2, 0.75);
scene.add(hemi);

// Color management agar warna pastel sesuai Blender Standard View Transform
renderer.toneMapping = THREE.NoToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;

// AnimationMixer & Clips
const mixer = new THREE.AnimationMixer(judge);
const actions = {};
for (const clip of judgeGltf.animations) {
  actions[clip.name] = mixer.clipAction(clip);
}

const gavelSocket = judge.getObjectByName('gavel_socket');
let activeAction = actions.idle;
activeAction.play();

function equipGavel(attached) {
  if (!gavelSocket) return;
  if (attached) {
    gavelSocket.add(gavel);
    gavel.position.set(0, 0, 0);
    // Sesuaikan orientasi jika perlu tergantung versi Three.js
    gavel.rotation.set(-Math.PI / 2, 0, 0);
    gavel.scale.setScalar(0.88);
  } else {
    scene.add(gavel);
    gavel.position.copy(deskGavelPos);
    gavel.rotation.set(0, 0, 0);
    gavel.scale.setScalar(1);
  }
}

export function playState(name, { fade = 0.2, loopOnce = false } = {}) {
  const next = actions[name];
  if (!next || next === activeAction) return;

  // Pasang palu hanya saat gavel_knock, lepas kembali saat idle / talk_nod!
  equipGavel(name === 'gavel_knock');

  next.reset();
  next.setLoop(loopOnce ? THREE.LoopOnce : THREE.LoopRepeat, Infinity);
  next.clampWhenFinished = loopOnce;
  next.crossFadeFrom(activeAction, fade, true).play();
  activeAction = next;
}

// Opsional: otomatis kembali ke idle setelah 1x gavel_knock selesai
mixer.addEventListener('finished', (e) => {
  if (e.action === actions.gavel_knock) {
    playState('idle', { fade: 0.25 });
  }
});

// Contoh pemakaian:
// playState('idle');
// playState('talk_nod');
// playState('gavel_knock', { loopOnce: true });

// Di dalam render loop:
const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  mixer.update(clock.getDelta());
  renderer.render(scene, camera);
}
animate();
```

---

## 5. Checklist Troubleshooting

- **Tekstur terlihat menggeser / tidak pas:** Pastikan `KHR_texture_transform` aktif (default `GLTFLoader` Three.js >= r125 sudah mendukung otomatis) dan `wrapS`/`wrapT` di-set `THREE.RepeatWrapping`.
- **Warna tampak kusam/terlalu gelap:** Gunakan `renderer.toneMapping = THREE.NoToneMapping`, `renderer.outputColorSpace = THREE.SRGBColorSpace`, dan `map.colorSpace = THREE.SRGBColorSpace`.
- **Palu masih tidak di posisi pas saat `equipGavel(true)`:** Karena koordinat glTF sudah dikonversi ke Y-up, uji rotasi `gavel.rotation` antara `(-Math.PI / 2, 0, 0)` dan `(0, 0, 0)` di scene-mu; offset `gavel.position` juga bisa digeser tipis (`±0.02`) agar cocok dengan sudut kamera game.
- **Tumpuan kaki di lantai:** Bounding box `judge.glb` memiliki `y_min ≈ -0.788`, jadi geser `judge.position.y = 0.788` (sesuaikan bila karakter di-scale).

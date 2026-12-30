# Three.js Integration Guide — Compressed Chibi Characters (`BoyChar.glb` & `GirlChar.glb`)

Panduan memuat dan merender model karakter 3D **`BoyChar.glb`** (4.8 MB) dan **`GirlChar.glb`** (5.8 MB) yang sudah dikompres dengan **Draco Mesh Compression** + **WebP Texture (1024px)** di Next.js & Three.js.

---

## 1. File Model
- `/pipocharandhand/BoyChar.glb` — Karakter Dirga (Draco + WebP, ~4.8 MB)
- `/pipocharandhand/GirlChar.glb` — Karakter Nita (Draco + WebP, ~5.8 MB)

---

## 2. Pengaturan Renderer Wajib (Match Blender Toon Look)
```ts
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;
```

---

## 3. Memuat Model dengan `GLTFLoader` + `DRACOLoader`
Karena kedua file `.glb` menggunakan kompresi **Draco**, `GLTFLoader` wajib dipasangi `DRACOLoader`.

```ts
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { applyChibiStyle } from "@/lib/chibi-shader";

// Siapkan DRACOLoader (bisa pakai CDN Google atau folder lokal /public/draco/)
const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath(
  "https://www.gstatic.com/draco/versioned/decoders/1.5.7/"
);

const gltfLoader = new GLTFLoader();
gltfLoader.setDRACOLoader(dracoLoader);

export async function loadChibiCharacter(
  url: "/pipocharandhand/BoyChar.glb" | "/pipocharandhand/GirlChar.glb"
) {
  const gltf = await gltfLoader.loadAsync(url);
  const root = gltf.scene;

  // Terapkan Chibi Toon Shader + Inverted-Hull Outline (sesuai SHADER_GUIDE.md)
  // Untuk body/kepala karakter, ketebalan outline 0.007
  const style = applyChibiStyle(root, {
    outlineThickness: 0.007,
    outlineColor: 0x5b2b2c,
  });

  // Siapkan AnimationMixer jika model memiliki animasi
  const mixer = new THREE.AnimationMixer(root);
  const actions: Record<string, THREE.AnimationAction> = {};
  for (const clip of gltf.animations) {
    actions[clip.name] = mixer.clipAction(clip);
  }

  function play(name: string, fade = 0.2) {
    const next = actions[name];
    if (!next) return;
    Object.values(actions).forEach((a) => {
      if (a !== next && a.isRunning()) a.fadeOut(fade);
    });
    next.reset().fadeIn(fade).play();
  }

  return { root, mixer, actions, style, play };
}
```

### Opsi Offline (Tanpa CDN)
Jika aplikasi akan dijalankan **offline** (misalnya saat demo lomba tanpa internet), salin decoder Draco dari `node_modules` ke `public/draco/`:
```bash
cp -r node_modules/three/examples/jsm/libs/draco/gltf public/draco
```
Lalu ubah path decoder menjadi:
```ts
dracoLoader.setDecoderPath("/draco/");
```

---

## 4. Contoh Pemakaian di Animation Loop
```ts
const boy = await loadChibiCharacter("/pipocharandhand/BoyChar.glb");
scene.add(boy.root);

// Cek daftar nama animasi yang tersedia di dalam GLB:
console.log("Animations:", Object.keys(boy.actions));

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  boy.mixer.update(dt);
  renderer.render(scene, camera);
}
animate();

// Saat komponen React unmount:
// dracoLoader.dispose();
// renderer.dispose();
```

---

## 5. Cara Kompres Ulang (Jika Ada Update Model dari Blender)
Jika nanti mengekspor ulang `BoyChar.glb` atau `GirlChar.glb` dari Blender dan ukurannya melebihi 100 MB, jalankan perintah ini agar ukurannya turun menjadi ~5 MB:
```bash
bunx @gltf-transform/cli optimize public/pipocharandhand/BoyChar.glb public/pipocharandhand/BoyChar.opt.glb --texture-compress webp --texture-size 1024 --compress draco
mv public/pipocharandhand/BoyChar.opt.glb public/pipocharandhand/BoyChar.glb
```

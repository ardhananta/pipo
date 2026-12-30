# Chibi Toon Shader & Outline Guide (Blender → Three.js)

Panduan lengkap untuk mereplikasi **toon shader + inverted-hull outline** dari model chibi (`chibi_girl.glb`, `hand_right.glb`, `hand_left.glb`) di **Blender** maupun **Three.js**.

---

## 1. Palet Warna (Verified dari Blender)

| Elemen | sRGB Hex | Linear / Node RGBA |
|---|---|---|
| Base Skin (wajah & tangan) | `#FCB6A3` | `(0.9882, 0.7137, 0.6392)` *(sRGB)* |
| Fingertip Blush (tangan) | `#F58379` | `(0.9600, 0.5150, 0.4750)` *(sRGB)* |
| Palm / Finger Crease AO | `#853D3C` | `(0.5200, 0.2400, 0.2350)` *(sRGB)* |
| Warm Mauve Shadow Stop | `#DFB8BA` *(ramp)* | `(0.860, 0.720, 0.730, 1.0)` |
| Lit Stop | `#FFFFFF` | `(1.000, 1.000, 1.000, 1.0)` |
| Toon Outline Ink | `#5B2B2C` | `(0.107, 0.025, 0.026, 1.0)` *(linear)* |

---

## 2. Setup Asli di Blender (`BLENDER_EEVEE`)

### Color Management
- **Render Engine:** `BLENDER_EEVEE`
- **View Transform:** `Standard` *(bukan AgX/Filmic — penting agar warna tidak pucat)*
- **Look:** `None`
- **Exposure:** `0.0`
- **World Background:** Pure White `(1.0, 1.0, 1.0)`, Strength `1.0`

### Material `Mat_Chibi_Toon` (Node Graph)
```text
[Image Texture] ──────────────────┐
                                  ▼
[Ambient Occlusion] ──► [Mix (MULTIPLY, Factor = 0.16)] ──► A
  (Distance = 0.08,                                          [Mix.001 (MULTIPLY, Factor = 1.0)]
   Samples = 8)                                              │
                                                             ▼
[Diffuse BSDF] ──► [Shader to RGB] ──► [Color Ramp] ──────► B
  (White 1,1,1)                          Interpolation: CONSTANT
                                         Stop 0.00: (0.86, 0.72, 0.73, 1.0)  # warm mauve shadow
                                         Stop 0.28: (1.00, 1.00, 1.00, 1.0)  # clean flat lit

[Mix.001] ──► [Hue/Saturation/Value] ──► [Emission (Strength = 1.0)] ──► [Material Output]
                Hue = 0.50
                Saturation = 1.02
                Value = 1.00
```

### Material `Mat_Chibi_Outline` + Modifier `Solidify`
- **Material:** `Emission` warna `(0.107, 0.025, 0.026, 1.0)` (`#5B2B2C`), Strength `1.0`, **`Backface Culling = ON`**.
- **Modifier `Solidify` (`Toon_Outline`):**
  - `Thickness`: `0.007` (body/kepala) · `0.008` (tangan)
  - `Offset`: `1.0` *(tumbuh keluar)*
  - `Flip Normals`: `True`
  - `Material Offset`: `1` *(index slot `Mat_Chibi_Outline`)*
  - **Penting (untuk mesh rigged):** taruh modifier `Toon_Outline` **di bawah** modifier `Armature` agar outline ikut menekuk bersama bone.

---

## 3. Replikasi di Three.js (Persis Blender!)

### Renderer Setup (Wajib)
```js
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping; // setara View Transform: Standard
```

### Opsi A — Custom GLSL `ShaderMaterial` (Paling Mirip Blender)
Cocok untuk `chibi_girl.glb` (termasuk tukar texture ekspresi wajah) maupun `hand_right.glb` / `hand_left.glb`:

```js
import * as THREE from 'three';

export function createChibiToonMaterial(texture, options = {}) {
  if (texture) {
    texture.flipY = false;
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
  }

  return new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: texture },
      uLightDir: { value: new THREE.Vector3(0.6, 0.7, 0.5).normalize() },
      uShadowColor: { value: new THREE.Color(0.86, 0.72, 0.73) }, // warm mauve shadow
      uLitColor: { value: new THREE.Color(1.0, 1.0, 1.0) },
      uThreshold: { value: options.threshold ?? 0.28 },
      uSaturation: { value: options.saturation ?? 1.02 },
    },
    vertexShader: /* glsl */ `
      #include <common>
      #include <skinning_pars_vertex>

      varying vec2 vUv;
      varying vec3 vWorldNormal;

      void main() {
        vUv = uv;

        vec3 objectNormal = normal;
        #include <skinbase_vertex>
        #include <skinnormal_vertex>

        vec3 transformed = position;
        #include <skinning_vertex>

        vWorldNormal = normalize(mat3(modelMatrix) * objectNormal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform vec3 uLightDir;
      uniform vec3 uShadowColor;
      uniform vec3 uLitColor;
      uniform float uThreshold;
      uniform float uSaturation;

      varying vec2 vUv;
      varying vec3 vWorldNormal;

      void main() {
        vec4 tex = texture2D(uMap, vUv);

        // 2-tone CONSTANT ramp (matching Blender ColorRamp)
        float ndl = max(dot(normalize(vWorldNormal), normalize(uLightDir)), 0.0);
        vec3 toon = step(uThreshold, ndl) > 0.5 ? uLitColor : uShadowColor;

        vec3 col = tex.rgb * toon;

        // Subtle saturation boost (matching HSV S = 1.02)
        float luma = dot(col, vec3(0.299, 0.587, 0.114));
        col = mix(vec3(luma), col, uSaturation);

        gl_FragColor = vec4(col, tex.a);
        #include <colorspace_fragment>
      }
    `,
  });
}
```

### Inverted-Hull Outline (Mendukung `Mesh` & `SkinnedMesh`!)
Shader outline ini mendorong vertex sepanjang normal (setara `Solidify` dengan `offset = 1.0` & `flip_normals = True`), sehingga **jari-jari yang menekuk tetap punya outline konsisten**:

```js
export function createChibiOutlineMaterial(thickness = 0.008, colorHex = 0x5b2b2c) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {
      uThickness: { value: thickness },
      uColor: { value: new THREE.Color(colorHex) },
    },
    vertexShader: /* glsl */ `
      #include <common>
      #include <skinning_pars_vertex>

      uniform float uThickness;

      void main() {
        vec3 objectNormal = normal;
        #include <skinbase_vertex>
        #include <skinnormal_vertex>

        vec3 transformed = position + objectNormal * uThickness;
        #include <skinning_vertex>

        gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      void main() {
        gl_FragColor = vec4(uColor, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
}
```

### Cara Memasang ke GLB (Static maupun Rigged)
```js
export function applyChibiStyle(root, { outlineThickness = 0.008 } = {}) {
  const outlineMat = createChibiOutlineMaterial(outlineThickness, 0x5b2b2c);
  const additions = [];

  root.traverse((obj) => {
    if (!obj.isMesh) return;
    const map = obj.material?.map ?? null;
    obj.material = createChibiToonMaterial(map);

    if (obj.isSkinnedMesh) {
      const outline = new THREE.SkinnedMesh(obj.geometry, outlineMat);
      outline.bind(obj.skeleton, obj.bindMatrix);
      outline.frustumCulled = false;
      additions.push([obj.parent, outline]);
    } else {
      const outline = new THREE.Mesh(obj.geometry, outlineMat);
      outline.position.copy(obj.position);
      outline.rotation.copy(obj.rotation);
      outline.scale.copy(obj.scale);
      additions.push([obj.parent, outline]);
    }
  });

  for (const [parent, outline] of additions) {
    parent.add(outline);
  }
}
```

---

## 4. Opsi B — Versi Simpel (`THREE.MeshToonMaterial`)
Jika tidak ingin custom GLSL, gunakan 2-pixel `DataTexture` sebagai `gradientMap`:

```js
const gradData = new Uint8Array([
  220, 184, 186, 255, // warm mauve shadow (#DCB8BA)
  255, 255, 255, 255, // lit (#FFFFFF)
]);
const gradientMap = new THREE.DataTexture(gradData, 2, 1, THREE.RGBAFormat);
gradientMap.minFilter = THREE.NearestFilter;
gradientMap.magFilter = THREE.NearestFilter;
gradientMap.generateMipmaps = false;
gradientMap.needsUpdate = true;

mesh.material = new THREE.MeshToonMaterial({
  map,
  color: 0xffffff,
  gradientMap,
});
```

---

## 5. Checklist Saat Warna Terlihat Berbeda di Three.js
1. Pastikan `renderer.toneMapping = THREE.NoToneMapping`.
2. Pastikan setiap texture (termasuk ekspresi wajah yang di-swap) memakai `tex.flipY = false` dan `tex.colorSpace = THREE.SRGBColorSpace`.
3. Untuk `SkinnedMesh` tangan, selalu pakai **normal-extrusion outline shader** di atas (bukan sekadar `scale.setScalar(1.015)` agar celah antar jari tetap rapi).
4. Karena glTF tidak meng-export node `Shader to RGB`, material di dalam `.glb` sengaja disimpan sebagai `Principled BSDF` datar — fungsi `applyChibiStyle(gltf.scene)` akan mengubahnya kembali menjadi toon shader & outline persis seperti di Blender.

import * as THREE from "three";

export interface ChibiToonOptions {
  threshold?: number;
  saturation?: number;
  lightDir?: THREE.Vector3;
  dimmed?: number;
  opacity?: number;
}

export interface ChibiStyleResult {
  toonMaterials: THREE.ShaderMaterial[];
  outlineMaterials: THREE.ShaderMaterial[];
  setDimmed: (dimmed: boolean) => void;
}

/**
 * Custom GLSL Toon Shader replicating Blender's Mat_Chibi_Toon node graph
 * (2-tone CONSTANT ColorRamp: warm mauve shadow #DFB8BA -> lit #FFFFFF, HSV S=1.02).
 */
export function createChibiToonMaterial(
  texture: THREE.Texture | null,
  options: ChibiToonOptions = {}
): THREE.ShaderMaterial {
  if (texture) {
    texture.flipY = false;
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
  }

  return new THREE.ShaderMaterial({
    transparent: (options.opacity ?? 1.0) < 1.0,
    uniforms: {
      uMap: { value: texture },
      uHasMap: { value: texture ? 1.0 : 0.0 },
      uFallbackColor: { value: new THREE.Color(0xfcb6a3) }, // Base Skin #FCB6A3
      uLightDir: {
        value: (options.lightDir ?? new THREE.Vector3(0.6, 0.7, 0.5)).clone().normalize(),
      },
      uShadowColor: { value: new THREE.Color(0.86, 0.72, 0.73) }, // warm mauve shadow
      uLitColor: { value: new THREE.Color(1.0, 1.0, 1.0) },
      uThreshold: { value: options.threshold ?? 0.28 },
      uSaturation: { value: options.saturation ?? 1.02 },
      uDimmed: { value: options.dimmed ?? 0.0 },
      uOpacity: { value: options.opacity ?? 1.0 },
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
      uniform float uHasMap;
      uniform vec3 uFallbackColor;
      uniform vec3 uLightDir;
      uniform vec3 uShadowColor;
      uniform vec3 uLitColor;
      uniform float uThreshold;
      uniform float uSaturation;
      uniform float uDimmed;
      uniform float uOpacity;

      varying vec2 vUv;
      varying vec3 vWorldNormal;

      void main() {
        vec4 tex = uHasMap > 0.5 ? texture2D(uMap, vUv) : vec4(uFallbackColor, 1.0);

        // 2-tone CONSTANT ramp (matching Blender ColorRamp)
        float ndl = max(dot(normalize(vWorldNormal), normalize(uLightDir)), 0.0);
        vec3 toon = step(uThreshold, ndl) > 0.5 ? uLitColor : uShadowColor;

        vec3 col = tex.rgb * toon;

        // Subtle saturation boost (matching HSV S = 1.02)
        float luma = dot(col, vec3(0.299, 0.587, 0.114));
        col = mix(vec3(luma), col, uSaturation);

        // Subtle muted tint for Step 1 unpaired state (keeps skin texture clearly visible)
        if (uDimmed > 0.001) {
          float gray = dot(col, vec3(0.299, 0.587, 0.114));
          vec3 dimCol = mix(col, vec3(gray * 0.92 + 0.06), 0.35);
          col = mix(col, dimCol, uDimmed);
        }

        gl_FragColor = vec4(col, tex.a * uOpacity);
        #include <colorspace_fragment>
      }
    `,
  });
}

/**
 * Inverted-Hull Outline Shader (equivalent to Blender Solidify with offset=1.0, flip_normals=True).
 * Supports both static Mesh and rigged SkinnedMesh so bent fingers keep clean outlines.
 */
export function createChibiOutlineMaterial(
  thickness = 0.008,
  colorHex = 0x5b2b2c
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {
      uThickness: { value: thickness },
      uColor: { value: new THREE.Color(colorHex) },
      uDimmed: { value: 0.0 },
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
      uniform float uDimmed;

      void main() {
        vec3 col = mix(uColor, vec3(0.32, 0.30, 0.30), uDimmed);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
}

/**
 * Translucent ghost guide material for Step 2 (Posisi Netral / Rest Pose).
 */
export function createGhostGuideMaterial(colorHex = 0xff8c00): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: 0.24 },
    },
    vertexShader: /* glsl */ `
      #include <common>
      #include <skinning_pars_vertex>

      varying vec3 vNormalView;

      void main() {
        vec3 objectNormal = normal;
        #include <skinbase_vertex>
        #include <skinnormal_vertex>

        vec3 transformed = position;
        #include <skinning_vertex>

        vNormalView = normalize(normalMatrix * objectNormal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec3 vNormalView;

      void main() {
        float fresnel = pow(1.0 - abs(vNormalView.z), 1.6);
        float alpha = clamp(uOpacity + fresnel * 0.28, 0.0, 0.65);
        gl_FragColor = vec4(uColor, alpha);
        #include <colorspace_fragment>
      }
    `,
  });
}

/**
 * Applies Chibi Toon Shader + Inverted-Hull Outline to a loaded GLTF scene.
 */
export function applyChibiStyle(
  root: THREE.Object3D,
  options: { outlineThickness?: number; outlineColor?: number; dimmed?: boolean } = {}
): ChibiStyleResult {
  const outlineThickness = options.outlineThickness ?? 0.008;
  const outlineColor = options.outlineColor ?? 0x5b2b2c;
  const initialDim = options.dimmed ? 1.0 : 0.0;

  const outlineMat = createChibiOutlineMaterial(outlineThickness, outlineColor);
  outlineMat.uniforms.uDimmed.value = initialDim;

  const toonMaterials: THREE.ShaderMaterial[] = [];
  const outlineMaterials: THREE.ShaderMaterial[] = [outlineMat];
  const additions: Array<[THREE.Object3D, THREE.Object3D]> = [];

  root.traverse((obj) => {
    if (!(obj as THREE.Mesh).isMesh) return;
    const mesh = obj as THREE.Mesh;

    const origMat = mesh.material as THREE.MeshStandardMaterial | THREE.MeshBasicMaterial | undefined;
    // Blender Emission node exports the image texture to emissiveMap instead of map
    const map =
      origMat && "map" in origMat && origMat.map
        ? (origMat.map as THREE.Texture)
        : origMat && "emissiveMap" in origMat && origMat.emissiveMap
        ? (origMat.emissiveMap as THREE.Texture)
        : null;

    // Sembunyikan mesh duplikat/sculpt tanpa UV & tanpa material (mencegah Z-fighting pink di BoyChar/GirlChar)
    const hasUv = Boolean(mesh.geometry?.attributes?.uv);
    if (!hasUv && !map) {
      mesh.visible = false;
      return;
    }

    const toonMat = createChibiToonMaterial(map, { dimmed: initialDim });
    toonMaterials.push(toonMat);
    mesh.material = toonMat;

    if ((mesh as THREE.SkinnedMesh).isSkinnedMesh) {
      const skinned = mesh as THREE.SkinnedMesh;
      const outline = new THREE.SkinnedMesh(skinned.geometry, outlineMat);
      outline.bind(skinned.skeleton, skinned.bindMatrix);
      outline.frustumCulled = false;
      outline.name = `${skinned.name}_outline`;
      if (skinned.parent) {
        additions.push([skinned.parent, outline]);
      }
    } else {
      const outline = new THREE.Mesh(mesh.geometry, outlineMat);
      outline.position.copy(mesh.position);
      outline.rotation.copy(mesh.rotation);
      outline.scale.copy(mesh.scale);
      outline.name = `${mesh.name}_outline`;
      if (mesh.parent) {
        additions.push([mesh.parent, outline]);
      }
    }
  });

  for (const [parent, outline] of additions) {
    parent.add(outline);
  }

  return {
    toonMaterials,
    outlineMaterials,
    setDimmed: (dimmed: boolean) => {
      const val = dimmed ? 1.0 : 0.0;
      toonMaterials.forEach((m) => {
        m.uniforms.uDimmed.value = val;
      });
      outlineMaterials.forEach((m) => {
        m.uniforms.uDimmed.value = val;
      });
    },
  };
}

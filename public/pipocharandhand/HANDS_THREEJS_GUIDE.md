# Three.js Integration Guide — Chibi Hands (`hand_right.glb` & `hand_left.glb`)

## Files
- `hand_right.glb` — Right hand (`Armature_hand_right`, 18 bones, embedded `hand_right_basecolor.png`)
  - Animations: `right_grab`, `right_release`, `right_point` (`1–30` frames @ `30 FPS`, 1.0s each)
- `hand_left.glb` — Left hand (`Armature_hand_left`, 18 bones, embedded `hand_left_basecolor.png`)
  - Animations: `left_grab`, `left_release`, `left_point` (`1–30` frames @ `30 FPS`, 1.0s each)

## Important Renderer Settings (Match Blender Toon Look)
```js
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;
```

## Loading & Playing Animations (`grab`, `release`, `point`)
```js
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const loader = new GLTFLoader();
const mixers = [];

async function loadChibiHand(url) {
  const gltf = await loader.loadAsync(url);
  const root = gltf.scene;

  // Match flat anime chibi look (preserve embedded texture color)
  root.traverse((obj) => {
    if (obj.isMesh) {
      const map = obj.material.map;
      if (map) {
        map.flipY = false;
        map.colorSpace = THREE.SRGBColorSpace;
      }
      obj.material = new THREE.MeshToonMaterial({
        map,
        color: 0xffffff,
      });
      // Optional: espresso-brown toon outline matching Blender (#5B2B2C)
      const outlineMat = new THREE.MeshBasicMaterial({
        color: 0x5b2b2c,
        side: THREE.BackSide,
      });
      const outline = new THREE.SkinnedMesh(obj.geometry, outlineMat);
      outline.bind(obj.skeleton, obj.bindMatrix);
      outline.scale.setScalar(1.015);
      obj.parent.add(outline);
    }
  });

  const mixer = new THREE.AnimationMixer(root);
  mixers.push(mixer);

  const actions = {};
  for (const clip of gltf.animations) {
    const action = mixer.clipAction(clip);
    action.setLoop(THREE.LoopOnce);
    action.clampWhenFinished = true;
    actions[clip.name] = action;
  }

  function play(name, fade = 0.15) {
    const next = actions[name];
    if (!next) return;
    Object.values(actions).forEach((a) => {
      if (a !== next && a.isRunning()) a.fadeOut(fade);
    });
    next.reset().fadeIn(fade).play();
  }

  return { root, mixer, actions, play };
}

// Usage:
const rightHand = await loadChibiHand('/export_threejs/hand_right.glb');
const leftHand  = await loadChibiHand('/export_threejs/hand_left.glb');
scene.add(rightHand.root, leftHand.root);

// Trigger poses:
rightHand.play('right_grab');
// rightHand.play('right_release');
// rightHand.play('right_point');

leftHand.play('left_point');
// leftHand.play('left_grab');
// leftHand.play('left_release');

// Inside your animation loop:
const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = clock.getDelta();
  mixers.forEach((m) => m.update(dt));
  renderer.render(scene, camera);
}
animate();
```

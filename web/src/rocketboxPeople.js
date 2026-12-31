// MIT-licensed Microsoft Rocketbox rigged 3D Indian human characters
// Adapted from Yadavbalbir/3d-game-kit (MIT License) for Bhopal City Simulator.

import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { clone as cloneSkinned } from "three/addons/utils/SkeletonUtils.js";

const loader = new GLTFLoader();
const cache = new Map();

export const ROCKETBOX_CAST = ["arjun", "meera", "rohan", "ananya", "kabir", "zoya"];

function loadPersonAsset(key) {
  const safeKey = ROCKETBOX_CAST.includes(key) ? key : "arjun";
  if (cache.has(safeKey)) return cache.get(safeKey);

  const p = loader.loadAsync(`./public/assets/people/${safeKey}.glb`).then((gltf) => {
    const root = gltf.scene;
    root.traverse((obj) => {
      if (!obj.isMesh) return;
      obj.castShadow = true;
      obj.receiveShadow = true;
      obj.frustumCulled = false;
      const mat = obj.material;
      if (mat) {
        mat.metalness = 0;
        mat.roughness = 0.82;
        mat.envMapIntensity = 0.7;
        if (/opacity/i.test(mat.name) || mat.transparent) {
          mat.transparent = false;
          mat.alphaTest = 0.45;
          mat.side = THREE.DoubleSide;
          mat.depthWrite = true;
        }
      }
    });

    const clips = {};
    for (const anim of gltf.animations) {
      if (anim.name === "idle" || anim.name === "sit") {
        anim.duration = Math.min(anim.duration, 2.9);
      }
      for (const track of anim.tracks) {
        if (track.name === `${safeKey}.position`) {
          const v = track.values;
          for (let k = 0; k < v.length; k += 3) {
            v[k] = 0;
            v[k + 2] = 0;
          }
        }
      }
      clips[anim.name] = anim;
    }
    return { root, clips };
  });

  cache.set(safeKey, p);
  return p;
}

/**
 * Replaces the procedural capsule body inside `targetGroup` with a rigged Rocketbox GLB human,
 * preserving the ground shadow circle and floating nameplate Sprite.
 */
export function attachRocketboxHuman(targetGroup, personKey = "arjun", { scale = 1.65, hideShadow = false, initialClip = "idle" } = {}) {
  const state = {
    ready: false,
    mixer: null,
    actions: {},
    current: "",
    model: null,
  };

  loadPersonAsset(personKey)
    .then(({ root, clips }) => {
      const model = cloneSkinned(root);
      model.scale.setScalar(scale);
      // Rocketbox models face +Z; rotate PI so forward matches -Z
      model.rotation.y = Math.PI;
      model.position.y = 0;

      // Hide procedural capsule meshes inside targetGroup (keep ground shadow & resized Sprite nameplate)
      for (const child of targetGroup.children) {
        if (child.isSprite) {
          child.position.y = 3.25;
          child.scale.set(1.25, 0.42, 1);
          continue;
        }
        if (child.geometry?.type === "CircleGeometry" && child.position.y < 0.25) {
          if (hideShadow) child.visible = false;
          continue;
        }
        child.visible = false;
      }

      targetGroup.add(model);
      state.model = model;

      const mixer = new THREE.AnimationMixer(model);
      state.mixer = mixer;
      for (const [name, clip] of Object.entries(clips)) {
        const action = mixer.clipAction(clip);
        if (name === "idle" || name === "sit") {
          action.setLoop(THREE.LoopPingPong, Infinity);
        } else {
          action.setLoop(THREE.LoopRepeat, Infinity);
        }
        state.actions[name] = action;
      }

      const startAction = state.actions[initialClip] || state.actions.idle;
      if (startAction) {
        startAction.play();
        state.current = state.actions[initialClip] ? initialClip : "idle";
      }
      mixer.update(Math.random() * 1.8);
      state.ready = true;
    })
    .catch(() => {
      // Keep procedural fallback if GLB fails to load
    });

  return {
    update(dt, speed = 0, forcedClip = null) {
      if (!state.ready || !state.mixer) return;
      const desired = forcedClip && state.actions[forcedClip]
        ? forcedClip
        : speed > 13.0 && state.actions.run
          ? "run"
          : speed > 0.35 && state.actions.walk
            ? "walk"
            : "idle";
      if (desired !== state.current && state.actions[desired]) {
        const prev = state.actions[state.current];
        const next = state.actions[desired];
        next.reset().setEffectiveWeight(1).play();
        next.timeScale = desired === "walk" ? Math.max(0.8, speed / 7.5) : desired === "run" ? Math.max(0.9, speed / 14.0) : 1;
        if (prev) next.crossFadeFrom(prev, 0.18, false);
        state.current = desired;
      } else if (desired === "walk" && state.actions.walk) {
        state.actions.walk.timeScale = Math.max(0.8, speed / 7.5);
      } else if (desired === "run" && state.actions.run) {
        state.actions.run.timeScale = Math.max(0.9, speed / 14.0);
      }
      state.mixer.update(dt);
    },
  };
}

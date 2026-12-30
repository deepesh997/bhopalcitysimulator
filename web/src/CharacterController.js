// Modular CharacterController for Bhopal City Simulator.
// Supports BOTH:
// 1. A real rigged GLB/glTF humanoid (drop into web/public/assets/characters/hero-character.glb)
//    using GLTFLoader + AnimationMixer smooth crossFadeTo() transitions.
// 2. Seamless fallback to our articulated procedural Deepesh avatar + 2-bone IK gait.
//
// Controls in WALK mode (conflict-free with driving keys):
// - WASD / Arrows: Move / Turn
// - Shift: Sprint
// - Space: Jump (with gravity & ground detection)
// - X (or Control): Crouch / Crouch-walk
// - F / E: Exit / Board vehicle

import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { applyWalkGait } from "./ikSolver.js";

export class CharacterController {
  constructor(fallbackMesh) {
    this.root = new THREE.Group();
    this.activeMesh = fallbackMesh;
    this.root.add(fallbackMesh);

    this.mixer = null;
    this.actions = {};
    this.currentAction = null;
    this.usingGlb = false;

    this.x = 4;
    this.y = 0.3;
    this.z = 14;
    this.heading = -Math.PI / 2;
    this.vy = 0;
    this.grounded = true;
    this.groundY = 0.3;

    this.walkSpeed = 10.5;
    this.runSpeed = 17.5;
    this.crouchSpeed = 5.2;
    this.jumpForce = 10.5;
    this.gravity = -28;
    this.walkPhase = 0;
    this.currentSpeed = 0;
    this.crouchLerp = 0;
  }

  async tryLoadGlb(url = "./public/assets/characters/hero-character.glb") {
    try {
      const check = await fetch(url, { method: "HEAD" });
      if (!check.ok) return false;

      const loader = new GLTFLoader();
      const gltf = await loader.loadAsync(url);
      const model = gltf.scene;

      // Normalize height to 1.75 units-scaled hero height (~3.9 scene units) & align feet to y=0
      const box = new THREE.Box3().setFromObject(model);
      const height = box.max.y - box.min.y;
      if (height > 0) model.scale.multiplyScalar(3.9 / height);
      const bounds = new THREE.Box3().setFromObject(model);
      model.position.y -= bounds.min.y;
      model.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = true;
          o.receiveShadow = true;
        }
      });

      this.root.remove(this.activeMesh);
      this.activeMesh = model;
      this.root.add(model);

      if (gltf.animations && gltf.animations.length > 0) {
        this.mixer = new THREE.AnimationMixer(model);
        gltf.animations.forEach((clip) => {
          this.actions[clip.name.toLowerCase()] = this.mixer.clipAction(clip);
        });
        this.playAction("idle", 0.15);
      }

      this.usingGlb = true;
      console.info("[CharacterController] Loaded rigged GLB character:", Object.keys(this.actions));
      return true;
    } catch {
      // Missing or invalid GLB — keep articulated procedural Deepesh fallback cleanly
      return false;
    }
  }

  playAction(name, fade = 0.2) {
    if (!this.mixer) return;
    const next = this.actions[name];
    if (!next || next === this.currentAction) return;
    const prev = this.currentAction;
    next.reset().setEffectiveWeight(1).setEffectiveTimeScale(1);
    if (name === "jump") {
      next.setLoop(THREE.LoopOnce, 1);
      next.clampWhenFinished = true;
    } else {
      next.setLoop(THREE.LoopRepeat, Infinity);
      next.clampWhenFinished = false;
    }
    next.play();
    if (prev) prev.crossFadeTo(next, fade, false);
    this.currentAction = next;
  }

  update(dt, input, elapsedSec, resolveCollisionFn) {
    const { dir, steerDir, sprinting, crouching, jumpRequested } = input;
    const moving = dir !== 0;

    // Smooth turn
    this.heading += steerDir * 2.8 * dt;

    // Target speed with smooth acceleration & deceleration
    const targetSpeed = moving
      ? (crouching ? this.crouchSpeed : sprinting ? this.runSpeed : this.walkSpeed) * dir
      : 0;
    this.currentSpeed = THREE.MathUtils.lerp(this.currentSpeed, targetSpeed, 1 - Math.exp(-12 * dt));

    if (Math.abs(this.currentSpeed) > 0.05) {
      this.x += -Math.sin(this.heading) * this.currentSpeed * dt;
      this.z += -Math.cos(this.heading) * this.currentSpeed * dt;
      const res = resolveCollisionFn(this.x, this.z);
      this.x = res.x;
      this.z = res.z;
    }

    // Jump & gravity
    if (jumpRequested && this.grounded && !crouching) {
      this.vy = this.jumpForce;
      this.grounded = false;
      this.playAction("jump", 0.12);
    }
    this.vy += this.gravity * dt;
    this.y += this.vy * dt;
    if (this.y <= this.groundY) {
      this.y = this.groundY;
      this.vy = 0;
      this.grounded = true;
    }

    // Smooth crouch height blend
    const targetCrouch = crouching ? 1 : 0;
    this.crouchLerp = THREE.MathUtils.lerp(this.crouchLerp, targetCrouch, 1 - Math.exp(-10 * dt));

    // Animation update
    if (this.usingGlb && this.mixer) {
      if (!this.grounded) this.playAction("jump");
      else if (crouching) this.playAction(moving ? "crouchwalk" : "crouch");
      else if (moving && sprinting) this.playAction("run");
      else if (moving) this.playAction("walk");
      else this.playAction("idle");
      this.mixer.update(dt);
    } else if (this.activeMesh?.userData) {
      const ud = this.activeMesh.userData;
      if (!this.grounded) {
        // Tuck legs subtly while airborne
        ud.legL.rotation.x = 0.45;
        ud.legR.rotation.x = -0.35;
        if (ud.kneeL) ud.kneeL.rotation.x = -0.55;
        if (ud.kneeR) ud.kneeR.rotation.x = -0.45;
        ud.armL.rotation.x = -0.6;
        ud.armR.rotation.x = -0.6;
      } else {
        this.walkPhase += dt * (Math.abs(this.currentSpeed) * 0.78);
        const amp = crouching ? 0.3 : sprinting ? 0.65 : 0.48;
        applyWalkGait(ud, this.walkPhase, amp, moving);
      }
      if (ud.headGroup) {
        ud.headGroup.rotation.y = Math.sin(elapsedSec * 0.9) * 0.08;
        ud.headGroup.rotation.x = Math.sin(elapsedSec * 1.4) * 0.03;
      }
      this.activeMesh.scale.y = 1 - this.crouchLerp * 0.18;
    }

    this.root.position.set(this.x, this.y, this.z);
    this.root.rotation.y = this.heading;
  }
}

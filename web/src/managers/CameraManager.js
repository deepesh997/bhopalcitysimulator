// CameraManager — Smooth spring-damped, collision-safe, speed-adaptive camera system
// for Bhopal City Simulator.
// Modes (V / C key):
//   CHASE (3rd-person vehicle / 3rd-person character)
//   DRIVER (1st-person Tirri/vehicle driver / 1st-person character)
//   PASSENGER, BONNET, REAR, CINEMATIC, FREE, PHOTO
// Includes speed-based FOV (55° -> 64° for Tirri, up to 74° for fast cars),
// mouse free-look + scroll zoom, raycast + AABB camera collision with smooth distance recovery,
// camera shake (potholes, speed breakers, collisions, hard braking, passing buses), and accessibility toggles.

import * as THREE from "three";

export const CAMERA_MODES = [
  "CHASE",
  "DRIVER",
  "PASSENGER",
  "BONNET",
  "REAR",
  "CINEMATIC",
  "FREE",
  "PHOTO",
];

const SETTINGS_KEY = "bhopal_cam_settings_v1";

export class CameraManager {
  constructor(camera, physicsManager = null) {
    this.camera = camera;
    this.physicsManager = physicsManager;
    this.modeIdx = 0;
    this.heading = -Math.PI / 2;
    this.lookTarget = new THREE.Vector3();
    this.currentPos = new THREE.Vector3();
    this._initialized = false;

    // Smooth collision distance recovery & raycaster
    this._raycaster = new THREE.Raycaster();
    this._occluders = [];
    this._smoothDistRatio = 1.0;

    // Mouse free-look & zoom offsets
    this.freeYaw = 0;
    this.freePitch = 0;
    this.freeZoom = 1.0;
    this.isDragging = false;

    // Camera shake, bump & braking inertia
    this.shakeIntensity = 0;
    this.bumpY = 0;
    this._brakeSurge = 0;

    // Accessibility settings (persisted in localStorage)
    this.settings = {
      cameraShake: true,
      headBob: true,
      dynamicFov: true,
      motionBlur: true,
      depthOfField: false,
    };
    this._loadSettings();
  }

  _loadSettings() {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (raw) Object.assign(this.settings, JSON.parse(raw));
    } catch {}
  }

  saveSettings() {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings));
    } catch {}
  }

  setOccluders(meshes = []) {
    this._occluders = meshes;
  }

  get mode() {
    return CAMERA_MODES[this.modeIdx];
  }

  cycleMode() {
    this.modeIdx = (this.modeIdx + 1) % CAMERA_MODES.length;
    this.freeYaw = 0;
    this.freePitch = 0;
    this.freeZoom = 1.0;
    return this.mode;
  }

  addShake(amount) {
    if (!this.settings.cameraShake) return;
    this.shakeIntensity = Math.min(0.45, Math.max(this.shakeIntensity, amount));
  }

  setBump(offsetY) {
    this.bumpY = offsetY;
  }

  onPointerDrag(dx, dy) {
    this.freeYaw -= dx * 0.0045;
    this.freePitch = Math.max(-0.55, Math.min(0.65, this.freePitch - dy * 0.0035));
  }

  onWheelZoom(deltaY) {
    if (this.mode !== "FREE" && this.mode !== "PHOTO") return;
    this.freeZoom = THREE.MathUtils.clamp(this.freeZoom + deltaY * 0.001, 0.55, 2.2);
  }

  _computeSpeedFov(kmh, vehicleId) {
    if (!this.settings.dynamicFov) return 55;
    if (vehicleId === "tirrii" || vehicleId === "tirri") {
      // 0 km/h -> 55 deg, 15 km/h -> 59 deg, 25 km/h -> 64 deg
      if (kmh <= 15) return 55 + (kmh / 15) * 4;
      return 59 + Math.min(1, (kmh - 15) / 10) * 5;
    }
    return 55 + Math.min(19, (kmh / 80) * 19); // up to 74 deg for faster vehicles
  }

  _resolveOcclusion(origin, desired, dt) {
    const dir = desired.clone().sub(origin);
    const maxDist = dir.length();
    if (maxDist < 0.5) return desired;
    dir.normalize();

    let safeDist = maxDist;

    // 1. Fast AABB spatial hash check (buildings, walls, props)
    if (this.physicsManager) {
      const boxes = this.physicsManager.queryNearby(
        (origin.x + desired.x) * 0.5,
        (origin.z + desired.z) * 0.5,
        maxDist + 6
      );
      if (boxes && boxes.length > 0) {
        const steps = 6;
        for (let s = 1; s <= steps; s++) {
          const d = (maxDist * s) / steps;
          const px = origin.x + dir.x * d;
          const py = origin.y + dir.y * d;
          const pz = origin.z + dir.z * d;
          for (let i = 0; i < boxes.length; i++) {
            const b = boxes[i];
            if (py < (b.maxY ?? 12) && px >= b.minX - 0.55 && px <= b.maxX + 0.55 && pz >= b.minZ - 0.55 && pz <= b.maxZ + 0.55) {
              safeDist = Math.min(safeDist, Math.max(1.4, d - 0.85));
              break;
            }
          }
        }
      }
    }

    // 2. Three.js Raycaster check against 3D occluders (bridges, vehicles, trees, poles)
    if (this._occluders && this._occluders.length > 0) {
      this._raycaster.set(origin, dir);
      this._raycaster.near = 0.6;
      this._raycaster.far = safeDist;
      const hits = this._raycaster.intersectObjects(this._occluders, true);
      if (hits.length > 0) {
        safeDist = Math.min(safeDist, Math.max(1.4, hits[0].distance - 0.65));
      }
    }

    const targetRatio = safeDist / maxDist;
    // Pull in fast when obstructed, restore preferred distance smoothly
    const rate = targetRatio < this._smoothDistRatio ? 14.0 : 4.2;
    this._smoothDistRatio += (targetRatio - this._smoothDistRatio) * (1 - Math.exp(-rate * dt));
    return this._smoothDistRatio < 0.995
      ? origin.clone().addScaledVector(dir, maxDist * this._smoothDistRatio)
      : desired;
  }

  update(dt, {
    px, py = 0.3, pz,
    heading,
    speed = 0,
    kmh = 0,
    steerDir = 0,
    braking = false,
    vehicleId = "auto",
    spec = null,
    isWalking = false,
    isSwimming = false,
    elapsedSec = 0,
  }) {
    const mode = this.mode;
    const sinH = Math.sin(heading);
    const cosH = Math.cos(heading);

    // Decay shake & gentle free-look recenter when not dragging
    this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 1.8);
    if (!this.isDragging && mode !== "FREE" && mode !== "PHOTO") {
      this.freeYaw = THREE.MathUtils.lerp(this.freeYaw, 0, 1 - Math.exp(-3.5 * dt));
      this.freePitch = THREE.MathUtils.lerp(this.freePitch, 0, 1 - Math.exp(-3.5 * dt));
    }

    // Braking inertia surge for driver camera
    const targetSurge = braking && Math.abs(speed) > 1.5 ? 0.14 : 0;
    this._brakeSurge += (targetSurge - this._brakeSurge) * (1 - Math.exp(-10 * dt));

    let desiredPos;
    let desiredLook;

    if (isWalking) {
      if (mode === "DRIVER") {
        // First-person character camera
        const bob = this.settings.headBob && Math.abs(speed) > 0.5 ? Math.sin(elapsedSec * 9.5) * 0.08 : 0;
        desiredPos = new THREE.Vector3(px, py + 2.55 + bob, pz);
        const lookYaw = heading + this.freeYaw;
        desiredLook = new THREE.Vector3(
          px - Math.sin(lookYaw) * 18,
          py + 2.45 + this.freePitch * 10,
          pz - Math.cos(lookYaw) * 18
        );
      } else if (mode === "FREE" || mode === "PHOTO") {
        const ang = heading + this.freeYaw + (mode === "PHOTO" ? 0.65 : 0);
        const r = (mode === "PHOTO" ? 7.5 : 10.5) * this.freeZoom;
        desiredPos = new THREE.Vector3(px + Math.sin(ang) * r, py + 4.4 + this.freePitch * 5, pz + Math.cos(ang) * r);
        desiredLook = new THREE.Vector3(px, py + 2.1, pz);
      } else {
        // Third-person character camera
        desiredPos = new THREE.Vector3(px + sinH * 11.5, isSwimming ? 5.2 : 6.0, pz + cosH * 11.5);
        desiredLook = new THREE.Vector3(px - sinH * 4, isSwimming ? 0.8 : 2.5, pz - cosH * 4);
      }
    } else {
      const s = spec || { camBack: 7.5, camHeight: 4.0, driverY: 3.2, driverZ: 0.8 };
      const isTirri = vehicleId === "tirrii" || vehicleId === "tirri";

      if (mode === "DRIVER") {
        // First-person driver eye camera: visible handlebar, hands, speedo, battery, mirrors, windshield
        const eyeY = s.driverY || 3.2;
        const eyeZ = (s.driverZ || 0.8) + this._brakeSurge;
        const vib = this.settings.headBob && Math.abs(speed) > 1 ? Math.sin(elapsedSec * 24) * 0.014 : 0;
        const bob = this.settings.headBob ? this.bumpY * 0.48 + vib : 0;
        desiredPos = new THREE.Vector3(px - sinH * eyeZ, eyeY + bob, pz - cosH * eyeZ);
        const lookYaw = heading + this.freeYaw + steerDir * 0.06;
        desiredLook = new THREE.Vector3(
          px - Math.sin(lookYaw) * 28,
          eyeY - 0.58 + this.freePitch * 12,
          pz - Math.cos(lookYaw) * 28
        );
      } else if (mode === "PASSENGER") {
        const pOffX = s.passengerX ?? 0.45;
        const pOffY = s.passengerY ?? 3.0;
        const pOffZ = s.passengerZ ?? -0.9;
        desiredPos = new THREE.Vector3(px + cosH * pOffX - sinH * pOffZ, pOffY, pz - sinH * pOffX - cosH * pOffZ);
        desiredLook = new THREE.Vector3(px - sinH * 24 + cosH * 4, pOffY - 0.55, pz - cosH * 24 - sinH * 4);
      } else if (mode === "BONNET") {
        const bY = s.bonnetY ?? 2.15;
        const bZ = s.bonnetZ ?? 2.1;
        desiredPos = new THREE.Vector3(px - sinH * bZ, bY + this.bumpY * 0.25, pz - cosH * bZ);
        desiredLook = new THREE.Vector3(px - sinH * 30, bY - 0.3, pz - cosH * 30);
      } else if (mode === "REAR") {
        desiredPos = new THREE.Vector3(px - sinH * (s.camBack * 0.85), s.camHeight * 0.78, pz - cosH * (s.camBack * 0.85));
        desiredLook = new THREE.Vector3(px + sinH * 14, 1.9, pz + cosH * 14);
      } else if (mode === "CINEMATIC") {
        const sweep = Math.sin(elapsedSec * 0.35) * 0.75;
        const ang = heading + sweep;
        desiredPos = new THREE.Vector3(px + Math.sin(ang) * 9.5, 3.2, pz + Math.cos(ang) * 9.5);
        desiredLook = new THREE.Vector3(px - sinH * 6, 1.8, pz - cosH * 6);
      } else if (mode === "FREE" || mode === "PHOTO") {
        const ang = heading + this.freeYaw + (mode === "PHOTO" ? 0.8 : 0);
        const r = (mode === "PHOTO" ? 7.2 : 11.0) * this.freeZoom;
        desiredPos = new THREE.Vector3(px + Math.sin(ang) * r, 4.2 + this.freePitch * 5, pz + Math.cos(ang) * r);
        desiredLook = new THREE.Vector3(px, 1.9, pz);
      } else {
        // Third-person vehicle chase camera (spring-damped, speed look-ahead, steering shift, braking dive, smooth reversing)
        const targetHeading = speed < -1.0 ? heading + Math.PI * 0.15 * steerDir : heading;
        let dh = targetHeading - this.heading;
        while (dh > Math.PI) dh -= Math.PI * 2;
        while (dh < -Math.PI) dh += Math.PI * 2;
        this.heading += dh * (1 - Math.exp(-5.8 * dt));
        const cSin = Math.sin(this.heading);
        const cCos = Math.cos(this.heading);

        // Tirri: 4.5-5.5m behind rear bumper (~7.3 units from center) and ~2.5m ground height (~3.7 units)
        const baseDist = isTirri ? 7.3 : s.camBack;
        const baseHeight = isTirri ? 3.7 : s.camHeight;
        const brakeDive = braking ? -0.28 : 0;
        const dist = baseDist + Math.min(1.6, kmh * 0.028) + brakeDive;

        desiredPos = new THREE.Vector3(
          px + cSin * dist,
          baseHeight + this.bumpY * 0.35,
          pz + cCos * dist
        );
        const leadSide = steerDir * 1.15;
        desiredLook = new THREE.Vector3(
          px - sinH * (10 + Math.min(8, kmh * 0.2)) + cosH * leadSide,
          1.45 + this.bumpY * 0.2,
          pz - cosH * (10 + Math.min(8, kmh * 0.2)) - sinH * leadSide
        );
      }
    }

    // Camera collision prevention (for external cameras)
    if (mode !== "DRIVER" && mode !== "BONNET") {
      desiredPos = this._resolveOcclusion(desiredLook, desiredPos, dt);
    }

    // Add subtle camera shake on impacts/bumps/passing buses
    if (this.shakeIntensity > 0.002) {
      desiredPos.x += (Math.random() - 0.5) * this.shakeIntensity;
      desiredPos.y += (Math.random() - 0.5) * this.shakeIntensity * 0.7;
    }

    if (!this._initialized) {
      this.currentPos.copy(desiredPos);
      this.lookTarget.copy(desiredLook);
      this._initialized = true;
    } else {
      const posDamp = mode === "DRIVER" || mode === "BONNET" ? 1 : 1 - Math.exp(-9.5 * dt);
      const lookDamp = mode === "DRIVER" || mode === "BONNET" ? 1 : 1 - Math.exp(-11.5 * dt);
      this.currentPos.lerp(desiredPos, posDamp);
      this.lookTarget.lerp(desiredLook, lookDamp);
    }

    this.camera.position.copy(this.currentPos);
    this.camera.lookAt(this.lookTarget);

    // Speed-based FOV
    const targetFov = isWalking ? 56 : this._computeSpeedFov(kmh, vehicleId);
    this.camera.fov += (targetFov - this.camera.fov) * (1 - Math.exp(-6.0 * dt));
    this.camera.updateProjectionMatrix();
  }
}

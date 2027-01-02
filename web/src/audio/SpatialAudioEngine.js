// SpatialAudioEngine.js — Procedural Web Audio + Three.js PositionalAudio engine
// Provides pooled 3D positional emitters, Doppler shift, building occlusion,
// interior cabin filtering, surface-aware footsteps, weather, and Bhopal sound zones.
import * as THREE from "three";

export const SOUND_ZONES = [
  { id: "market_new", kind: "market", x: 110, z: 75, radius: 75 },
  { id: "market_chowk", kind: "market", x: -75, z: 45, radius: 70 },
  { id: "station_bhopal", kind: "railway", x: 165, z: -95, radius: 95 },
  { id: "bus_nadra", kind: "bus_stand", x: 85, z: -70, radius: 75 },
  { id: "residential_arera", kind: "residential", x: 135, z: 120, radius: 85 },
  { id: "construction_metro", kind: "construction", x: -35, z: 115, radius: 65 },
  { id: "lake_vip", kind: "lakefront", x: 0, z: -42, radius: 110 },
  { id: "park_vanvihar", kind: "park", x: -125, z: -30, radius: 95 },
  { id: "restaurant_db", kind: "restaurant", x: 60, z: 32, radius: 55 },
  { id: "chai_tapri", kind: "chai", x: 22, z: 14, radius: 42 },
  { id: "junction_board", kind: "intersection", x: 0, z: 18, radius: 60 },
];

const VEHICLE_PROFILES = {
  tirri:   { baseHz: 145, peakHz: 520, wave: "triangle", harmonic: 2.0, rumble: 0.12 },
  auto:    { baseHz: 58,  peakHz: 155, wave: "sawtooth", harmonic: 1.5, rumble: 0.45 },
  bike:    { baseHz: 82,  peakHz: 260, wave: "sawtooth", harmonic: 2.0, rumble: 0.35 },
  scooter: { baseHz: 92,  peakHz: 230, wave: "triangle", harmonic: 1.5, rumble: 0.22 },
  car:     { baseHz: 52,  peakHz: 165, wave: "triangle", harmonic: 2.0, rumble: 0.28 },
  bus:     { baseHz: 38,  peakHz: 96,  wave: "sawtooth", harmonic: 1.25, rumble: 0.65 },
  truck:   { baseHz: 34,  peakHz: 88,  wave: "sawtooth", harmonic: 1.2, rumble: 0.72 },
  ambulance:{ baseHz: 56, peakHz: 160, wave: "triangle", harmonic: 2.0, rumble: 0.30 },
};

const FOOTSTEP_PROFILES = {
  asphalt:  { cutoff: 1400, q: 1.4, dur: 0.075, gain: 0.26, toneHz: 110 },
  concrete: { cutoff: 2100, q: 1.8, dur: 0.065, gain: 0.28, toneHz: 145 },
  tiles:    { cutoff: 3200, q: 2.4, dur: 0.055, gain: 0.27, toneHz: 220 },
  grass:    { cutoff: 900,  q: 0.7, dur: 0.11,  gain: 0.20, toneHz: 0 },
  gravel:   { cutoff: 2800, q: 0.9, dur: 0.12,  gain: 0.25, toneHz: 0 },
  mud:      { cutoff: 650,  q: 2.2, dur: 0.13,  gain: 0.24, toneHz: 95 },
  water:    { cutoff: 1800, q: 1.1, dur: 0.19,  gain: 0.30, toneHz: 0 },
};

export class SpatialAudioEngine {
  constructor() {
    this.listener = null;
    this.ctx = null;
    this.scene = null;
    this.camera = null;
    this.initialized = false;
    this.muted = false;

    // Independent volume channels (0..1)
    this.volumes = {
      master: 0.85,
      vehicle: 0.8,
      environment: 0.7,
      weather: 0.75,
      character: 0.8,
    };

    // Sub-mix buses
    this.masterGain = null;
    this.vehicleBus = null;
    this.exteriorFilter = null;
    this.envBus = null;
    this.weatherBus = null;
    this.charBus = null;

    // Reusable procedural buffers
    this.noiseBuffer = null;
    this.splashBuffer = null;

    // Player continuous vehicle nodes
    this.playerMotor = null;
    this.tyreNode = null;
    this.rainLightNode = null;
    this.rainHeavyNode = null;
    this.rainRoofNode = null;
    this.rainCanopyNode = null;
    this.windNode = null;
    this.lakeWavesPos = null;

    // Pooled PositionalAudio slots
    this.npcPool = [];
    this.zonePool = [];
    this.oneShotPool = [];

    // Timers / edge-trigger state
    this.indicatorTimer = 0;
    this.reverseBeepTimer = 0;
    this.batteryWarnTimer = 0;
    this.thunderTimer = 9;
    this.lastFootstepPhase = 0;
    this.lastBrakeTrigger = 0;
    this.lastBumpTrigger = 0;
    this.lastSplashTrigger = 0;
    this.prevSpeed = 0;
  }

  init(camera, scene) {
    if (this.initialized || !camera || !scene) return;
    this.camera = camera;
    this.scene = scene;
    this.listener = new THREE.AudioListener();
    this.camera.add(this.listener);
    this.ctx = this.listener.context;

    // Master & sub-mix routing
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : this.volumes.master;
    this.masterGain.connect(this.listener.getInput());

    this.exteriorFilter = this.ctx.createBiquadFilter();
    this.exteriorFilter.type = "lowpass";
    this.exteriorFilter.frequency.value = 20000;
    this.exteriorFilter.connect(this.masterGain);

    this.vehicleBus = this.ctx.createGain();
    this.vehicleBus.gain.value = this.volumes.vehicle;
    this.vehicleBus.connect(this.masterGain);

    this.envBus = this.ctx.createGain();
    this.envBus.gain.value = this.volumes.environment;
    this.envBus.connect(this.exteriorFilter);

    this.weatherBus = this.ctx.createGain();
    this.weatherBus.gain.value = this.volumes.weather;
    this.weatherBus.connect(this.exteriorFilter);

    this.charBus = this.ctx.createGain();
    this.charBus.gain.value = this.volumes.character;
    this.charBus.connect(this.masterGain);

    this.noiseBuffer = this._createNoiseBuffer(2.0, false);
    this.splashBuffer = this._createNoiseBuffer(1.2, true);

    this._buildPlayerVehicleAudio();
    this._buildWeatherAudio();
    this._buildPools();

    this.initialized = true;
  }

  unlock() {
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volumes.master, this.ctx.currentTime, 0.06);
    }
  }

  setVolumes(partial = {}) {
    Object.assign(this.volumes, partial);
    if (!this.ctx || !this.initialized) return;
    const t = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volumes.master, t, 0.06);
    this.vehicleBus.gain.setTargetAtTime(this.volumes.vehicle, t, 0.06);
    this.envBus.gain.setTargetAtTime(this.volumes.environment, t, 0.06);
    this.weatherBus.gain.setTargetAtTime(this.volumes.weather, t, 0.06);
    this.charBus.gain.setTargetAtTime(this.volumes.character, t, 0.06);
  }

  _createNoiseBuffer(seconds, pink = false) {
    const sr = this.ctx.sampleRate;
    const len = Math.floor(sr * seconds);
    const buf = this.ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      if (pink) {
        b0 = 0.99765 * b0 + white * 0.099046;
        b1 = 0.96300 * b1 + white * 0.2965164;
        b2 = 0.57000 * b2 + white * 1.0526913;
        data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.18;
      } else {
        data[i] = white;
      }
    }
    return buf;
  }

  _buildPlayerVehicleAudio() {
    const ctx = this.ctx;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc1.type = "triangle";
    osc2.type = "sine";
    osc1.frequency.value = 145;
    osc2.frequency.value = 290;
    filter.type = "lowpass";
    filter.frequency.value = 950;
    gain.gain.value = 0;
    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.vehicleBus);
    osc1.start();
    osc2.start();
    this.playerMotor = { osc1, osc2, filter, gain };

    // Tyre rolling noise
    const tyreSrc = ctx.createBufferSource();
    tyreSrc.buffer = this.splashBuffer;
    tyreSrc.loop = true;
    const tyreFilter = ctx.createBiquadFilter();
    tyreFilter.type = "bandpass";
    tyreFilter.frequency.value = 240;
    tyreFilter.Q.value = 0.8;
    const tyreGain = ctx.createGain();
    tyreGain.gain.value = 0;
    tyreSrc.connect(tyreFilter);
    tyreFilter.connect(tyreGain);
    tyreGain.connect(this.vehicleBus);
    tyreSrc.start();
    this.tyreNode = { filter: tyreFilter, gain: tyreGain };
  }

  _makeLoopNoise(cutoffHz, q, type, destBus) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.splashBuffer;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = cutoffHz;
    filter.Q.value = q;
    const gain = this.ctx.createGain();
    gain.gain.value = 0;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(destBus);
    src.start();
    return { filter, gain };
  }

  _buildWeatherAudio() {
    this.rainLightNode = this._makeLoopNoise(1600, 0.5, "bandpass", this.weatherBus);
    this.rainHeavyNode = this._makeLoopNoise(650, 0.6, "lowpass", this.weatherBus);
    this.rainRoofNode = this._makeLoopNoise(3400, 2.2, "bandpass", this.weatherBus);
    this.rainCanopyNode = this._makeLoopNoise(1150, 1.4, "bandpass", this.weatherBus);
    this.windNode = this._makeLoopNoise(380, 1.2, "bandpass", this.weatherBus);

    // Positional lake waves along Upper Lake shoreline
    const anchor = new THREE.Object3D();
    anchor.position.set(0, 0.5, -52);
    this.scene.add(anchor);
    const lakeAudio = new THREE.PositionalAudio(this.listener);
    const src = this.ctx.createBufferSource();
    src.buffer = this.splashBuffer;
    src.loop = true;
    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 480;
    const g = this.ctx.createGain();
    g.gain.value = 0.08;
    src.connect(lp);
    lp.connect(g);
    lakeAudio.setNodeSource(g);
    lakeAudio.setRefDistance(18);
    lakeAudio.setMaxDistance(160);
    lakeAudio.setRolloffFactor(1.1);
    anchor.add(lakeAudio);
    src.start();
    this.lakeWavesPos = { anchor, audio: lakeAudio, gain: g };
  }

  _buildPools() {
    // 6 pooled PositionalAudio slots for nearest NPC vehicles
    for (let i = 0; i < 6; i++) {
      const anchor = new THREE.Object3D();
      this.scene.add(anchor);
      const posAudio = new THREE.PositionalAudio(this.listener);
      const osc = this.ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.value = 55;
      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 600;
      const gain = this.ctx.createGain();
      gain.gain.value = 0;
      osc.connect(filter);
      filter.connect(gain);
      posAudio.setNodeSource(gain);
      posAudio.setRefDistance(10);
      posAudio.setMaxDistance(85);
      posAudio.setRolloffFactor(1.3);
      posAudio.setDirectionalCone(110, 220, 0.35);
      anchor.add(posAudio);
      osc.start();
      this.npcPool.push({ anchor, posAudio, osc, filter, gain });
    }

    // 4 pooled PositionalAudio slots for nearest environmental sound zones
    for (let i = 0; i < 4; i++) {
      const anchor = new THREE.Object3D();
      this.scene.add(anchor);
      const posAudio = new THREE.PositionalAudio(this.listener);
      const src = this.ctx.createBufferSource();
      src.buffer = this.splashBuffer;
      src.loop = true;
      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 800;
      const gain = this.ctx.createGain();
      gain.gain.value = 0;
      src.connect(filter);
      filter.connect(gain);
      posAudio.setNodeSource(gain);
      posAudio.setRefDistance(16);
      posAudio.setMaxDistance(110);
      posAudio.setRolloffFactor(1.1);
      anchor.add(posAudio);
      src.start();
      this.zonePool.push({ anchor, posAudio, filter, gain });
    }
  }

  _isOccluded(sx, sz, lx, lz, queryNearby) {
    if (typeof queryNearby !== "function") return false;
    const mx = (sx + lx) * 0.5;
    const mz = (sz + lz) * 0.5;
    const halfSpan = Math.hypot(sx - lx, sz - lz) * 0.5;
    if (halfSpan < 6) return false;
    const boxes = queryNearby(mx, mz, Math.min(45, halfSpan));
    for (const b of boxes) {
      if (!b || b.maxY < 2.2) continue;
      // Quick segment-AABB midpoint/intersection check
      const minX = b.minX ?? (b.x - (b.w || 6) * 0.5);
      const maxX = b.maxX ?? (b.x + (b.w || 6) * 0.5);
      const minZ = b.minZ ?? (b.z - (b.d || 6) * 0.5);
      const maxZ = b.maxZ ?? (b.z + (b.d || 6) * 0.5);
      for (let t = 0.25; t <= 0.75; t += 0.25) {
        const px = lx + (sx - lx) * t;
        const pz = lz + (sz - lz) * t;
        if (px >= minX && px <= maxX && pz >= minZ && pz <= maxZ) return true;
      }
    }
    return false;
  }

  _playClick(freq, dur, vol, bus) {
    if (!this.initialized || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(bus || this.vehicleBus);
    osc.start(t);
    osc.stop(t + dur + 0.01);
  }

  _playNoiseBurst(cutoff, q, dur, vol, bus, toneHz = 0) {
    if (!this.initialized || this.muted) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = cutoff;
    f.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f);
    f.connect(g);
    g.connect(bus || this.charBus);
    src.start(t);
    src.stop(t + dur + 0.02);
    if (toneHz > 0) this._playClick(toneHz, dur * 0.7, vol * 0.45, bus);
  }

  playFootstep(surface = "asphalt") {
    const prof = FOOTSTEP_PROFILES[surface] || FOOTSTEP_PROFILES.asphalt;
    const jitter = 0.92 + Math.random() * 0.16;
    this._playNoiseBurst(prof.cutoff * jitter, prof.q, prof.dur, prof.gain * 0.35, this.charBus, prof.toneHz * jitter);
  }

  playThunder() {
    if (!this.initialized || this.muted) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.splashBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(190, t);
    lp.frequency.exponentialRampToValueAtTime(55, t + 2.4);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.28, t + 0.18);
    g.gain.exponentialRampToValueAtTime(0.001, t + 2.8);
    src.connect(lp);
    lp.connect(g);
    g.connect(this.weatherBus);
    src.start(t);
    src.stop(t + 2.9);
  }

  update(dt, state) {
    if (!this.initialized || !this.ctx) return;
    const t = this.ctx.currentTime;
    const {
      px = 0, pz = 0,
      playerMode = "driving",
      vehicleId = "tirri",
      speed = 0,
      isBraking = false,
      isSteer = false,
      isReversing = false,
      batteryPct = 100,
      bumpImpulse = 0,
      cameraMode = "chase",
      rainIntensity = 0,
      wetness = 0,
      windSpeedKmh = 10,
      npcVehicles = [],
      surface = "asphalt",
      walkSpeed = 0,
      grounded = true,
      queryNearby = null,
    } = state;

    // 1. Interior cabin sound filtering
    const isInteriorCam = playerMode === "driving" && (cameraMode === "driver" || cameraMode === "passenger");
    this.exteriorFilter.frequency.setTargetAtTime(isInteriorCam ? 2600 : 20000, t, 0.12);

    // 2. Player vehicle motor, tyre rolling, brake, suspension, indicators, reverse & battery warning
    const prof = VEHICLE_PROFILES[vehicleId] || VEHICLE_PROFILES.car;
    const absSpd = Math.abs(speed);
    const spdNorm = Math.min(1, absSpd / 28);
    const accelLoad = Math.min(1, Math.max(0, (absSpd - this.prevSpeed) / Math.max(0.01, dt) * 0.08));
    this.prevSpeed = absSpd;

    if (playerMode === "driving") {
      const targetHz = prof.baseHz + (prof.peakHz - prof.baseHz) * spdNorm + accelLoad * 42;
      this.playerMotor.osc1.type = prof.wave;
      this.playerMotor.osc1.frequency.setTargetAtTime(targetHz, t, 0.06);
      this.playerMotor.osc2.frequency.setTargetAtTime(targetHz * prof.harmonic, t, 0.06);
      this.playerMotor.gain.gain.setTargetAtTime(0.025 + spdNorm * 0.045 + accelLoad * 0.02, t, 0.08);
      this.tyreNode.filter.frequency.setTargetAtTime(180 + spdNorm * 650, t, 0.1);
      this.tyreNode.gain.gain.setTargetAtTime(absSpd > 0.6 ? 0.012 + spdNorm * 0.04 + wetness * 0.02 : 0, t, 0.1);

      if (isBraking && absSpd > 5 && t - this.lastBrakeTrigger > 0.35) {
        this.lastBrakeTrigger = t;
        this._playNoiseBurst(2600, 3.2, 0.22, 0.06, this.vehicleBus, 780);
      }
      if (bumpImpulse > 0.15 && t - this.lastBumpTrigger > 0.25) {
        this.lastBumpTrigger = t;
        this._playNoiseBurst(160, 1.1, 0.14, Math.min(0.14, bumpImpulse * 0.12), this.vehicleBus, 72);
      }
      if (isSteer && absSpd > 1.5) {
        this.indicatorTimer += dt;
        if (this.indicatorTimer >= 0.48) {
          this.indicatorTimer = 0;
          this._playClick(1150, 0.03, 0.035, this.vehicleBus);
        }
      } else {
        this.indicatorTimer = 0.42;
      }
      if (isReversing && absSpd > 0.4) {
        this.reverseBeepTimer += dt;
        if (this.reverseBeepTimer >= 0.72) {
          this.reverseBeepTimer = 0;
          this._playClick(1680, 0.16, 0.055, this.vehicleBus);
        }
      }
      if ((vehicleId === "tirri") && batteryPct < 20) {
        this.batteryWarnTimer += dt;
        if (this.batteryWarnTimer >= 3.2) {
          this.batteryWarnTimer = 0;
          this._playClick(880, 0.12, 0.05, this.vehicleBus);
        }
      }
      if (wetness > 0.25 && absSpd > 4 && t - this.lastSplashTrigger > 0.28) {
        this.lastSplashTrigger = t;
        this._playNoiseBurst(1350, 0.9, 0.16, 0.035 * wetness, this.weatherBus);
      }
    } else {
      this.playerMotor.gain.gain.setTargetAtTime(0, t, 0.08);
      this.tyreNode.gain.gain.setTargetAtTime(0, t, 0.08);
    }

    // 3. Character surface-aware footsteps
    if (playerMode === "walking" && grounded && walkSpeed > 0.5) {
      this.lastFootstepPhase += dt * walkSpeed * 1.45;
      if (this.lastFootstepPhase >= Math.PI) {
        this.lastFootstepPhase -= Math.PI;
        this.playFootstep(surface);
      }
    } else {
      this.lastFootstepPhase = 0;
    }

    // 4. Weather audio (light rain, heavy monsoon, metal roof vs Tirri canopy patter, wind, thunder, lake waves)
    const lightGain = rainIntensity > 0.05 ? Math.min(1, rainIntensity * 1.4) * 0.08 : 0;
    const heavyGain = rainIntensity > 0.45 ? (rainIntensity - 0.45) * 0.18 : 0;
    const inCanopyVeh = playerMode === "driving" && (vehicleId === "tirri" || vehicleId === "auto");
    const inMetalVeh = playerMode === "driving" && !inCanopyVeh && vehicleId !== "bike" && vehicleId !== "scooter";
    this.rainLightNode.gain.gain.setTargetAtTime(lightGain, t, 0.25);
    this.rainHeavyNode.gain.gain.setTargetAtTime(heavyGain, t, 0.25);
    this.rainCanopyNode.gain.gain.setTargetAtTime(rainIntensity * (inCanopyVeh ? 0.065 : 0.01), t, 0.25);
    this.rainRoofNode.gain.gain.setTargetAtTime(rainIntensity * (inMetalVeh ? 0.055 : 0.018), t, 0.25);
    this.windNode.gain.gain.setTargetAtTime(Math.min(0.09, (windSpeedKmh / 45) * 0.07), t, 0.4);

    if (rainIntensity > 0.6) {
      this.thunderTimer -= dt;
      if (this.thunderTimer <= 0) {
        this.thunderTimer = 11 + Math.random() * 14;
        this.playThunder();
      }
    }

    // Move lake wave positional anchor to nearest point along Upper Lake edge (z = -52)
    if (this.lakeWavesPos) {
      this.lakeWavesPos.anchor.position.set(THREE.MathUtils.clamp(px, -220, 220), 0.5, -52);
      this.lakeWavesPos.gain.gain.setTargetAtTime(0.06 + (windSpeedKmh / 60) * 0.05, t, 0.3);
    }

    // 5. Pooled PositionalAudio for nearest 6 NPC vehicles (with Doppler + occlusion)
    const sortedNpc = npcVehicles
      .map((n) => ({ n, d: Math.hypot(n.mesh.position.x - px, n.mesh.position.z - pz) }))
      .filter((x) => x.d < 85 && x.n.mesh.visible !== false)
      .sort((a, b) => a.d - b.d)
      .slice(0, this.npcPool.length);

    for (let i = 0; i < this.npcPool.length; i++) {
      const slot = this.npcPool[i];
      const item = sortedNpc[i];
      if (!item) {
        slot.gain.gain.setTargetAtTime(0, t, 0.12);
        continue;
      }
      const { n, d } = item;
      slot.anchor.position.copy(n.mesh.position);
      slot.anchor.rotation.copy(n.mesh.rotation);
      const np = VEHICLE_PROFILES[n.kind] || VEHICLE_PROFILES.car;
      const occluded = this._isOccluded(n.mesh.position.x, n.mesh.position.z, px, pz, queryNearby);
      const dopplerCents = THREE.MathUtils.clamp((speed - (n.speed || 10)) * 6, -180, 180);
      const sirenMod = n.kind === "ambulance" ? Math.sin(t * 5.2) * 140 : 0;
      slot.osc.type = np.wave;
      slot.osc.frequency.setTargetAtTime(np.baseHz + (n.speed || 8) * 3.5 + sirenMod, t, 0.08);
      slot.osc.detune.setTargetAtTime(dopplerCents, t, 0.1);
      slot.filter.frequency.setTargetAtTime(occluded ? 420 : 1200, t, 0.1);
      const distGain = Math.max(0, 1 - d / 85) * 0.045 * (occluded ? 0.45 : 1);
      slot.gain.gain.setTargetAtTime(distGain, t, 0.1);
    }

    // 6. Pooled PositionalAudio for nearest 4 environmental sound zones
    const nearZones = SOUND_ZONES
      .map((z) => ({ z, d: Math.hypot(z.x - px, z.z - pz) }))
      .filter((x) => x.d < x.z.radius + 35)
      .sort((a, b) => a.d - b.d)
      .slice(0, this.zonePool.length);

    for (let i = 0; i < this.zonePool.length; i++) {
      const slot = this.zonePool[i];
      const item = nearZones[i];
      if (!item) {
        slot.gain.gain.setTargetAtTime(0, t, 0.2);
        continue;
      }
      const { z, d } = item;
      slot.anchor.position.set(z.x, 1.5, z.z);
      const freqMap = {
        market: 950, railway: 320, bus_stand: 280, residential: 1400,
        construction: 420, lakefront: 520, park: 1850, restaurant: 1100,
        chai: 1600, intersection: 640,
      };
      slot.filter.frequency.setTargetAtTime(freqMap[z.kind] || 800, t, 0.2);
      const zGain = Math.max(0, 1 - d / (z.radius + 35)) * 0.045;
      slot.gain.gain.setTargetAtTime(zGain, t, 0.2);
    }
  }
}

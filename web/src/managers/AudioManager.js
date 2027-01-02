// AudioManager — wraps AudioService (90s Hindi radio + horn) and SpatialAudioEngine
// (Three.js PositionalAudio + Web Audio procedural vehicle, environment, weather, and footstep audio).

import { AudioService } from "../audioService.js?v=kit1";
import { SpatialAudioEngine } from "../audio/SpatialAudioEngine.js?v=sp1";

export class AudioManager {
  constructor() {
    this.service = new AudioService();
    this.spatial = new SpatialAudioEngine();
  }

  init(camera, scene) {
    this.service.unlock?.();
    if (camera && scene) {
      this.spatial.init(camera, scene);
      this.spatial.unlock();
    }
  }

  unlock(camera, scene) {
    this.service.unlock?.();
    if (camera && scene && !this.spatial.initialized) {
      this.spatial.init(camera, scene);
    }
    this.spatial.unlock();
  }

  setMuted(muted) {
    this.service.setMuted?.(muted);
    this.spatial.setMuted(muted);
  }

  setVolumes(volumes) {
    this.spatial.setVolumes(volumes);
  }

  update(dt, state) {
    if (state && typeof state === "object") {
      this.spatial.update(dt, state);
      this.service.update?.(
        Math.abs(state.speed || 0),
        state.playerMode === "driving",
        state.rainIntensity || 0
      );
    }
  }

  playHorn() {
    this.service.playHorn?.();
  }

  playFootstep(surface) {
    this.spatial.playFootstep(surface);
  }

  playThunder() {
    this.spatial.playThunder();
  }

  get raw() {
    return this.service;
  }
}

// PerformanceManager — FPS monitoring, Low/Medium/High/Ultra/Custom presets,
// independent graphics controls, frustum culling, and adaptive pixel-ratio scaling.

import * as THREE from "three";

export const GFX_PRESETS = {
  low: {
    resolutionScale: 0.75,
    shadows: false,
    shadowSize: 1024,
    reflections: false,
    trafficDensity: 0.5,
    pedestrianDensity: 0.45,
    vegetation: true,
    renderDistance: 450,
    textureQuality: "low",
    weatherEffects: false,
    bloom: false,
    motionBlur: false,
    ambientOcclusion: false,
    antiAliasing: false,
    cameraShake: true,
  },
  medium: {
    resolutionScale: 1.0,
    shadows: true,
    shadowSize: 2048,
    reflections: true,
    trafficDensity: 0.75,
    pedestrianDensity: 0.75,
    vegetation: true,
    renderDistance: 760,
    textureQuality: "medium",
    weatherEffects: true,
    bloom: true,
    motionBlur: true,
    ambientOcclusion: false,
    antiAliasing: true,
    cameraShake: true,
  },
  high: {
    resolutionScale: 1.0,
    shadows: true,
    shadowSize: 2048,
    reflections: true,
    trafficDensity: 1.0,
    pedestrianDensity: 1.0,
    vegetation: true,
    renderDistance: 980,
    textureQuality: "high",
    weatherEffects: true,
    bloom: true,
    motionBlur: true,
    ambientOcclusion: true,
    antiAliasing: true,
    cameraShake: true,
  },
  ultra: {
    resolutionScale: 1.25,
    shadows: true,
    shadowSize: 4096,
    reflections: true,
    trafficDensity: 1.0,
    pedestrianDensity: 1.0,
    vegetation: true,
    renderDistance: 1200,
    textureQuality: "high",
    weatherEffects: true,
    bloom: true,
    motionBlur: true,
    ambientOcclusion: true,
    antiAliasing: true,
    cameraShake: true,
  },
};

export class PerformanceManager {
  constructor(renderer, camera) {
    this.renderer = renderer;
    this.camera = camera;
    this.quality = "medium"; // "low" | "medium" | "high" | "ultra" | "custom"
    this.settings = { ...GFX_PRESETS.medium };
    this.autoAdapt = false;
    this.fps = 60;
    this._frames = 0;
    this._accum = 0;
    this._frustum = new THREE.Frustum();
    this._projScreenMatrix = new THREE.Matrix4();
    this._sphere = new THREE.Sphere();
    this.onQualityChange = null;
  }

  setQuality(level, targets = {}) {
    this.quality = level;
    if (level !== "custom" && GFX_PRESETS[level]) {
      this.settings = { ...GFX_PRESETS[level] };
    }
    this.applySettings(this.settings, targets);
    this.onQualityChange?.(level, this.settings);
  }

  updateCustomSetting(key, value, targets = {}) {
    this.quality = "custom";
    this.settings[key] = value;
    this.applySettings(this.settings, targets);
    this.onQualityChange?.("custom", this.settings);
  }

  applySettings(s, {
    scene = null,
    composerPass = null,
    godRaysPass = null,
    cinematicPass = null,
    rainPoints = null,
    sunLight = null,
    worldManager = null,
    vegetationGroup = null,
    effectsManager = null,
  } = {}) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resScale = Math.max(0.5, Math.min(1.5, Number(s.resolutionScale) || 1));
    this.renderer.setPixelRatio(Math.max(0.5, dpr * resScale));

    this.renderer.shadowMap.enabled = Boolean(s.shadows);
    if (sunLight) {
      sunLight.castShadow = Boolean(s.shadows);
      const mapSize = s.shadowSize || 2048;
      if (sunLight.shadow.mapSize.x !== mapSize) {
        sunLight.shadow.mapSize.set(mapSize, mapSize);
        sunLight.shadow.map?.dispose();
        sunLight.shadow.map = null;
      }
    }

    if (scene) {
      scene.environmentIntensity = s.reflections ? 0.55 : 0.08;
    }

    if (this.camera) {
      const dist = Math.max(350, Math.min(1400, Number(s.renderDistance) || 980));
      if (this.camera.far !== dist) {
        this.camera.far = dist;
        this.camera.updateProjectionMatrix();
      }
      if (scene?.fog) {
        scene.fog.density = 0.0016 * (980 / dist);
      }
    }

    if (worldManager) {
      worldManager.setStreamRadius((Number(s.renderDistance) || 980) * 0.45);
    }

    if (vegetationGroup) {
      vegetationGroup.visible = Boolean(s.vegetation);
    }

    if (rainPoints) {
      rainPoints.visible = Boolean(s.weatherEffects);
    }

    if (composerPass) {
      composerPass.enabled = Boolean(s.bloom);
      composerPass.strength = s.bloom ? (this.quality === "ultra" ? 0.28 : 0.2) : 0;
    }
    if (godRaysPass) {
      godRaysPass.enabled = Boolean(s.ambientOcclusion);
    }
    if (cinematicPass) {
      cinematicPass.enabled = Boolean(s.bloom || s.ambientOcclusion || s.antiAliasing);
    }

    if (effectsManager) {
      effectsManager.setQuality(this.quality === "custom" ? (s.weatherEffects ? "medium" : "low") : this.quality);
      effectsManager.setAccessibility?.({
        motionBlur: Boolean(s.motionBlur),
        cameraShake: Boolean(s.cameraShake),
      });
    }
  }

  updateFrustum() {
    this.camera.updateMatrixWorld();
    this._projScreenMatrix.multiplyMatrices(
      this.camera.projectionMatrix,
      this.camera.matrixWorldInverse
    );
    this._frustum.setFromProjectionMatrix(this._projScreenMatrix);
  }

  isSphereVisible(x, y, z, radius) {
    this._sphere.center.set(x, y, z);
    this._sphere.radius = radius;
    return this._frustum.intersectsSphere(this._sphere);
  }

  tick(dt) {
    this._frames += 1;
    this._accum += dt;
    if (this._accum >= 1.0) {
      this.fps = Math.round(this._frames / this._accum);
      this._frames = 0;
      this._accum = 0;
    }
    return this.fps;
  }
}

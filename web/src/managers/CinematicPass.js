// CinematicPass — Post-processing pass for subtle vignette, speed motion blur, optional DoF,
// filmic colour grading, and wet-lens rain droplets.
// Automatically scaled/disabled on low-end devices and respects CameraManager accessibility settings.

import * as THREE from "three";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";

const CinematicShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uVignette: { value: 0.22 },
    uMotionBlur: { value: 0.0 },
    uWetLens: { value: 0.0 },
    uDof: { value: 0.0 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uVignette;
    uniform float uMotionBlur;
    uniform float uWetLens;
    uniform float uDof;
    varying vec2 vUv;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }

    void main() {
      vec2 uv = vUv;

      // Subtle wet-lens droplet refraction during rain
      if (uWetLens > 0.01) {
        vec2 grid = uv * vec2(18.0, 10.0);
        grid.y += uTime * 1.4;
        vec2 cell = floor(grid);
        vec2 f = fract(grid) - 0.5;
        float r = hash(cell);
        if (r > 0.78) {
          float d = length(f);
          float drop = smoothstep(0.28, 0.02, d);
          uv += f * drop * 0.014 * uWetLens;
        }
      }

      vec3 col = texture2D(tDiffuse, clamp(uv, 0.001, 0.999)).rgb;

      // Subtle edge radial motion blur at high speed (keeps center/player sharp)
      if (uMotionBlur > 0.005) {
        vec2 dir = uv - vec2(0.5);
        float edge = smoothstep(0.18, 0.72, length(dir));
        vec3 blurAcc = col;
        for (int i = 1; i <= 3; i++) {
          float t = float(i) * 0.012 * uMotionBlur * edge;
          blurAcc += texture2D(tDiffuse, clamp(uv - dir * t, 0.001, 0.999)).rgb;
        }
        col = blurAcc * 0.25;
      }

      // Optional subtle Depth of Field (softens upper/outer periphery, keeps player sharp)
      if (uDof > 0.05) {
        float focusMask = smoothstep(0.22, 0.75, length(uv - vec2(0.5, 0.54)));
        float rad = 0.0035 * uDof * focusMask;
        vec3 dofAcc = col;
        dofAcc += texture2D(tDiffuse, clamp(uv + vec2(rad, 0.0), 0.001, 0.999)).rgb;
        dofAcc += texture2D(tDiffuse, clamp(uv - vec2(rad, 0.0), 0.001, 0.999)).rgb;
        dofAcc += texture2D(tDiffuse, clamp(uv + vec2(0.0, rad), 0.001, 0.999)).rgb;
        dofAcc += texture2D(tDiffuse, clamp(uv - vec2(0.0, rad), 0.001, 0.999)).rgb;
        col = dofAcc * 0.2;
      }

      // Subtle filmic colour grading (warm highlights, rich shadows)
      col = mix(col, col * col * (3.0 - 2.0 * col), 0.14);

      // Subtle cinematic vignette
      float dist = length(vUv - vec2(0.5));
      float vig = 1.0 - smoothstep(0.45, 0.95, dist) * uVignette;
      col *= vig;

      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

export function createCinematicPass() {
  return new ShaderPass(CinematicShader);
}

export function updateCinematicPass(pass, { elapsedSec = 0, kmh = 0, rainIntensity = 0, settings = null, quality = "high" } = {}) {
  if (!pass || !pass.uniforms) return;
  if (quality === "low") {
    pass.enabled = false;
    return;
  }
  pass.enabled = true;
  pass.uniforms.uTime.value = elapsedSec;
  pass.uniforms.uVignette.value = 0.20;
  const allowBlur = !settings || settings.motionBlur !== false;
  pass.uniforms.uMotionBlur.value = allowBlur ? Math.min(1.0, Math.max(0, (kmh - 15) / 45)) : 0.0;
  pass.uniforms.uWetLens.value = rainIntensity > 0.2 ? Math.min(1.0, rainIntensity) : 0.0;
  pass.uniforms.uDof.value = settings?.depthOfField ? 1.0 : 0.0;
}

// Procedural canvas textures for Bhopal City Simulator (zero external image downloads).

import * as THREE from "three";

function configureRepeat(tex, rx, ry) {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGrassTexture(repeatX = 16, repeatY = 12) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#5f7d4b";
  ctx.fillRect(0, 0, 256, 256);
  // Warm Indian soil & grass patches (like 3d-game-kit)
  for (let i = 0; i < 18; i++) {
    const px = Math.random() * 256;
    const py = Math.random() * 256;
    const rad = 24 + Math.random() * 44;
    const g = ctx.createRadialGradient(px, py, 2, px, py, rad);
    g.addColorStop(0, i % 2 === 0 ? "rgba(128, 114, 78, 0.35)" : "rgba(74, 112, 56, 0.35)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  }
  for (let i = 0; i < 3600; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const g = 98 + Math.floor(Math.random() * 44);
    ctx.fillStyle = `rgb(${64 + Math.floor(Math.random() * 24)},${g},${48 + Math.floor(Math.random() * 20)})`;
    ctx.fillRect(x, y, 2, 4);
  }
  return configureRepeat(new THREE.CanvasTexture(c), repeatX, repeatY);
}

export function createPaverTexture(repeatX = 18, repeatY = 1) {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#b5aca0";
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = "rgba(85, 76, 66, 0.35)";
  ctx.lineWidth = 2;
  for (let y = 0; y < 128; y += 32) {
    const off = (y / 32) % 2 === 0 ? 0 : 16;
    for (let x = -16; x < 128; x += 32) {
      ctx.fillStyle = Math.random() > 0.5 ? "#beb4a8" : "#a89f93";
      ctx.fillRect(x + off + 1, y + 1, 30, 30);
      ctx.strokeRect(x + off, y, 32, 32);
    }
  }
  return configureRepeat(new THREE.CanvasTexture(c), repeatX, repeatY);
}

export function createAsphaltTexture(repeatX = 1, repeatY = 8) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");

  ctx.fillStyle = "#50565f";
  ctx.fillRect(0, 0, 256, 256);

  // Fine stone aggregate grain
  for (let i = 0; i < 4600; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const v = 66 + Math.floor(Math.random() * 44);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Subtle tar crack lines (realistic Indian road surface)
  ctx.strokeStyle = "rgba(32, 35, 40, 0.42)";
  ctx.lineWidth = 1.4;
  for (let k = 0; k < 5; k++) {
    let cx = Math.random() * 256;
    let cy = Math.random() * 256;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    for (let s = 0; s < 6; s++) {
      cx += (Math.random() - 0.5) * 38;
      cy += (Math.random() - 0.5) * 38;
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();
  }

  // Subtle tire wear lanes
  ctx.fillStyle = "rgba(34, 37, 42, 0.22)";
  ctx.fillRect(42, 0, 28, 256);
  ctx.fillRect(186, 0, 28, 256);

  return configureRepeat(new THREE.CanvasTexture(c), repeatX, repeatY);
}

export function createCurbTexture(repeatX = 24) {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 32;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#1f2328";
  ctx.fillRect(0, 0, 64, 32);
  ctx.fillStyle = "#eab308";
  ctx.fillRect(64, 0, 64, 32);
  return configureRepeat(new THREE.CanvasTexture(c), repeatX, 1);
}

export function createSandstoneTexture(repeatX = 12, repeatY = 1) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#d9c7ad";
  ctx.fillRect(0, 0, 256, 128);

  // Stone block seams
  ctx.strokeStyle = "rgba(130, 108, 82, 0.35)";
  ctx.lineWidth = 2;
  for (let y = 0; y <= 128; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
    const offset = (y / 32) % 2 === 0 ? 0 : 32;
    for (let x = offset; x < 256; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 32);
      ctx.stroke();
    }
  }
  return configureRepeat(new THREE.CanvasTexture(c), repeatX, repeatY);
}

export function createBuildingFacade(baseColorHex, rows = 3, cols = 4, litRatio = 0.45) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");

  ctx.fillStyle = baseColorHex;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle vertical plaster variation
  for (let i = 0; i < 600; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.04)";
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 12, 6);
  }

  // Floor cornice bands
  const rowH = 256 / (rows + 0.6);
  ctx.fillStyle = "rgba(90, 66, 48, 0.25)";
  for (let r = 1; r <= rows; r++) {
    ctx.fillRect(0, r * rowH - 6, 256, 6);
  }

  // Windows with warm interior glow + balcony shadow
  const padX = 256 / cols;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const wx = col * padX + padX * 0.2;
      const wy = r * rowH + 18;
      const ww = padX * 0.6;
      const wh = rowH * 0.54;
      const isLit = Math.random() < litRatio;
      ctx.fillStyle = isLit ? "#ffe0a3" : "#2b3b4e";
      ctx.fillRect(wx, wy, ww, wh);
      ctx.strokeStyle = "#5c4a3a";
      ctx.lineWidth = 3;
      ctx.strokeRect(wx, wy, ww, wh);
      // Window mullion
      ctx.beginPath();
      ctx.moveTo(wx + ww / 2, wy);
      ctx.lineTo(wx + ww / 2, wy + wh);
      ctx.stroke();
      // Balcony ledge
      ctx.fillStyle = "rgba(70, 56, 44, 0.55)";
      ctx.fillRect(wx - 4, wy + wh, ww + 8, 5);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createWaterTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");

  ctx.fillStyle = "#165c8f";
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 160; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const len = 18 + Math.random() * 34;
    ctx.strokeStyle = i % 3 === 0 ? "rgba(255, 224, 178, 0.22)" : "rgba(125, 211, 252, 0.18)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + len / 2, y - 3, x + len, y);
    ctx.stroke();
  }

  return configureRepeat(new THREE.CanvasTexture(c), 12, 8);
}

export function createTextTexture(textEn, textHi, bgHex = "#105834", borderHex = "#f5f7fa", width = 512, height = 176) {
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  const ctx = c.getContext("2d");

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, width - 16, height - 16);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffffff";
  ctx.font = `bold ${Math.round(height * 0.24)}px system-ui, sans-serif`;
  ctx.fillText(textEn, width / 2, height * 0.36);
  ctx.fillStyle = "#fef3c7";
  ctx.font = `bold ${Math.round(height * 0.21)}px system-ui, sans-serif`;
  ctx.fillText(textHi, width / 2, height * 0.7);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createSkyDome() {
  const skyGeo = new THREE.SphereGeometry(520, 24, 16);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x284b7a) },
      midColor: { value: new THREE.Color(0xd98a5f) },
      horizonColor: { value: new THREE.Color(0xfbbf6b) },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.22, h));
        col = mix(col, topColor, smoothstep(0.2, 0.72, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return new THREE.Mesh(skyGeo, skyMat);
}

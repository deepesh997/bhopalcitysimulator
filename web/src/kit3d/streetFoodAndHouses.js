// Indian Street Food Promenade (Chai, Pani Puri, Dosa, Fresh Fruits, Momos) & Indian Houses
// Adapted from Yadavbalbir/3d-game-kit (MIT License) for Bhopal City Simulator.

import { THREE, U, C, Build, board, fitText, PI, sin, cos, rng } from "./kit.js";

function makeSteam(parent, x, y, z) {
  const n = 22;
  const a = new Float32Array(n * 3);
  const r = rng((x * 9) | 0);
  const g = new THREE.BufferGeometry();
  for (let i = 0; i < n; i++) a.set([r(), r(), r()], i * 3);
  g.setAttribute("position", new THREE.BufferAttribute(a, 3));
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uT: U.uT, uNight: U.uNight },
    vertexShader:
      "uniform float uT; varying float a; void main(){ float t=fract(position.x+uT*.3); vec3 q=vec3((position.y-.5)*.3+sin(uT*1.3+position.z*9.)*.1*t,t*1.15,(position.z-.5)*.24); vec4 w=modelViewMatrix*vec4(q,1.); a=smoothstep(0.,.15,t)*(1.-t)*smoothstep(.6,2.,-w.z); gl_Position=projectionMatrix*w; gl_PointSize=clamp((120.+t*420.)/-w.z,2.,220.); }",
    fragmentShader:
      "varying float a; uniform float uNight; void main(){ vec2 q=gl_PointCoord*2.-1.; float d=dot(q,q); if(d>1.) discard; gl_FragColor=vec4(mix(vec3(.95),vec3(1.,.86,.68),uNight),a*.075*pow(1.-d,1.5)); }",
  });
  const o = new THREE.Points(g, m);
  o.position.set(x, y, z);
  o.renderOrder = 31;
  o.frustumCulled = false;
  parent.add(o);
}

function cartWheel(b, x, z) {
  const y = 0.31;
  b.geo("rubber", new THREE.TorusGeometry(0.29, 0.028, 6, 18), "#17181a", x, y, z);
  b.geo("metal", new THREE.TorusGeometry(0.26, 0.012, 5, 18), "#a7adb5", x, y, z);
  b.cyl("metal", "#8a9098", 0.035, 0.035, 0.1, x, y, z, PI / 2);
}

function heap(b, k, cols, x, y, z, w, d, r, seed, lv = 4) {
  const q = rng(seed);
  for (let l = 0; l < lv; l++) {
    const W = w - l * r * 2;
    const D = d - l * r * 2;
    if (W < r || D < r) break;
    const nx = Math.max(1, Math.round(W / (r * 1.95)));
    const nz = Math.max(1, Math.round(D / (r * 1.95)));
    for (let i = 0; i < nx; i++) {
      for (let j = 0; j < nz; j++) {
        b.geo(
          k,
          new THREE.IcosahedronGeometry(r * (0.92 + q() * 0.14), 1),
          cols[(q() * cols.length) | 0],
          x + (nx > 1 ? (i / (nx - 1) - 0.5) * (W - r) : 0) + (q() - 0.5) * r * 0.3,
          y + r * 0.8 + l * r * 1.5,
          z + (nz > 1 ? (j / (nz - 1) - 0.5) * (D - r) : 0) + (q() - 0.5) * r * 0.3,
          q() * 3,
          q() * 3
        );
      }
    }
  }
}

function cartBase(c1, c2, paint, { roof = true, skirt = true } = {}) {
  const b = new Build();
  for (const x of [-0.72, 0.72]) for (const z of [-0.42, 0.42]) cartWheel(b, x, z);
  b.box("metal", "#5c6168", 1.7, 0.05, 0.05, 0, 0.55, 0.4).box("metal", "#5c6168", 1.7, 0.05, 0.05, 0, 0.55, -0.4);
  for (let i = 0; i < 8; i++) b.box("matte", ["#8a5f38", "#7a5230", "#946840"][i % 3], 2.15, 0.045, 0.13, 0, 0.8, -0.47 + i * 0.134);
  b.box("paint", paint, 2.18, 0.2, 0.035, 0, 0.72, 0.56).box("paint", paint, 2.18, 0.2, 0.035, 0, 0.72, -0.56);
  b.box("paint", paint, 0.035, 0.2, 1.1, 1.08, 0.72, 0).box("paint", paint, 0.035, 0.2, 1.1, -1.08, 0.72, 0);
  for (const x of [-1.03, 1.03]) for (const z of [-0.5, 0.5]) b.box("matte", "#6e4a2a", 0.05, 0.8, 0.05, x, 0.42, z);
  if (skirt) {
    for (let i = 0; i < 15; i++) b.box("canvas", i % 2 ? c1 : c2, 2.1 / 15 + 0.012, 0.46, 0.02, (i / 14 - 0.5) * 2.1, 0.39, 0.575 + sin(i * 1.7) * 0.02);
  }
  if (roof) {
    for (const x of [-1.03, 1.03]) for (const z of [-0.52, 0.52]) b.cyl("metal", "#8b9199", 0.018, 0.018, 1.45, x, 1.52, z);
    for (let i = 0; i < 12; i++) {
      const x = ((i + 0.5) / 12 - 0.5) * 2.5;
      b.box("canvas", i % 2 ? c1 : c2, 2.5 / 12 + 0.004, 0.018, 0.86, x, 2.36, 0.4, 0.22);
      b.box("canvas", i % 2 ? c1 : c2, 2.5 / 12 + 0.004, 0.018, 0.86, x, 2.36, -0.4, -0.22);
    }
    b.box("metal", "#8b9199", 2.5, 0.025, 0.025, 0, 2.45, 0);
  }
  b.cyl("matte", "#1c1d20", 0.006, 0.006, 0.34, 0, 2.2, 0.3).sph("bulb", "#ffd9a0", 0.06, 0, 2, 0.3);
  return b;
}

function stallSign(g, w, h, title, bg, fg, y = 2.62, z = 0.3) {
  return board(
    g,
    w,
    h,
    512,
    (c, W, H) => {
      c.fillStyle = bg;
      c.fillRect(0, 0, W, H);
      c.strokeStyle = fg;
      c.lineWidth = 6;
      c.strokeRect(9, 9, W - 18, H - 18);
      fitText(c, title, W / 2, H * 0.54, H * 0.6, W - 50, fg, 800, "center");
    },
    0,
    y,
    z,
    0,
    { glow: 0.38 }
  );
}

function pot(b, x, z, r, h, topCol = "#6f757c") {
  b.cyl("metal", "#c3c8cd", r, r * 0.92, h, x, 0.825 + h / 2, z, 0, 0, 0, 16);
  b.cyl("matte", topCol, r * 0.93, r * 0.93, 0.012, x, 0.825 + h - 0.012, z, 0, 0, 0, 16);
}

function buildChaiStall() {
  const b = cartBase("#6b4226", "#f3e2c0", "#6b4226", { skirt: false });
  b.box("matte", "#8a5f38", 2.1, 0.5, 0.03, 0, 0.47, 0.57);
  b.box("metal", "#24262a", 0.75, 0.12, 0.5, -0.55, 0.89, -0.05);
  b.cyl("metal", "#b9bfc5", 0.17, 0.2, 0.24, -0.68, 1.07, -0.05, 0, 0, 0, 18);
  pot(b, -0.33, -0.05, 0.12, 0.15, "#9a6238");
  for (let i = 0; i < 12; i++) b.cyl("glass", i % 3 ? "#b98a5a" : "#e4ecef", 0.03, 0.024, 0.085, 0.02 + (i % 6) * 0.09, 0.87, 0.3 + ((i / 6) | 0) * 0.1);
  const g = b.done();
  stallSign(g, 1.65, 0.42, "BHOPAL CHAI • चाय", "#4a2a18", "#ffe2b0");
  makeSteam(g, -0.33, 1.15, -0.05);
  return g;
}

function buildPaniPuriStall() {
  const b = cartBase("#b3262a", "#f4ead2", "#b3262a");
  b.box("glass", "#cfe0e6", 0.9, 0.02, 0.6, -0.5, 1.42, 0.1);
  heap(b, "matte", ["#d9a04a", "#e2b05a", "#c88a38"], -0.5, 0.83, 0.1, 0.82, 0.52, 0.045, 3, 5);
  pot(b, 0.78, 0.12, 0.16, 0.3, "#4c7a34");
  pot(b, 0.78, -0.27, 0.13, 0.2, "#8a4a1f");
  const g = b.done();
  stallSign(g, 1.65, 0.42, "PANI PURI • चाट", "#b3262a", "#fff3d2");
  return g;
}

function buildFruitStall() {
  const b = cartBase("#2b6fb0", "#f4f2ea", "#2b6fb0", { roof: false });
  const F = [
    ["#f08a1c", "#f59b32"],
    ["#c4262b", "#d8443c"],
    ["#f2c230", "#e8b325"],
    ["#8fb83a", "#a8c84e"],
  ];
  F.forEach((c, i) => {
    const x = -0.68 + (i % 2) * 0.68;
    const z = i < 2 ? 0.25 : -0.25;
    b.box("matte", "#a77a48", 0.65, 0.07, 0.46, x, 0.86, z);
    heap(b, "matte", c, x, 0.88, z, 0.58, 0.4, 0.052, 11 + i, 4);
  });
  b.cyl("metal", "#d8d9db", 0.022, 0.022, 2.2, 0, 1.75, -0.35);
  const C8 = ["#d9382e", "#f2b632", "#2f8f4e", "#f4f1e6", "#2f6fc4", "#f4f1e6", "#d9382e", "#f2b632"];
  for (let i = 0; i < 8; i++) {
    b.geo("canvas", new THREE.ConeGeometry(1.4, 0.45, 8, 1, true, (i * PI) / 4, PI / 4), C8[i], 0, 2.65, -0.3);
  }
  const g = b.done();
  stallSign(g, 1.5, 0.34, "FRESH FRUITS", "#f4f1e6", "#1f5f9e", 1.62, 0.58);
  return g;
}

function buildDosaStall() {
  const b = cartBase("#e39a1f", "#fdf6e4", "#d8dde1", { skirt: false });
  b.box("metal", "#d3d8dc", 2.12, 0.44, 0.03, 0, 0.5, 0.57);
  b.cyl("metal", "#26282b", 0.42, 0.42, 0.03, -0.45, 0.96, 0.02, 0, 0, 0, 24);
  pot(b, 0.33, -0.2, 0.16, 0.26, "#f3ecd8");
  pot(b, 0.78, -0.2, 0.17, 0.3, "#c9862f");
  const g = b.done();
  stallSign(g, 1.65, 0.42, "POHA • JALEBI", "#f0b429", "#4a1a08");
  makeSteam(g, -0.45, 1.0, 0.02);
  return g;
}

function buildCoconutStall() {
  const b = cartBase("#2f7a45", "#f0eddc", "#2f7a45");
  heap(b, "matte", ["#5f9a3a", "#4c8530", "#78ad4a", "#6a9c3e"], 0, 0.83, 0, 1.8, 0.85, 0.12, 5, 4);
  const g = b.done();
  stallSign(g, 1.8, 0.42, "TENDER COCONUT", "#1f6b3a", "#fffbe0");
  return g;
}

function buildFlowerStall() {
  const b = cartBase("#c2457a", "#fdf3e6", "#c2457a");
  const O = [["#f09a1c", "#f5b433"], ["#fbf8ec", "#f1ecd6"], ["#c4262b", "#d9444a"], ["#f2c230", "#f7d85a"]];
  O.forEach((cols, i) => {
    const x = -0.68 + i * 0.45;
    b.cyl("matte", "#a77a48", 0.18, 0.14, 0.16, x, 0.9, 0.12);
    heap(b, "matte", cols, x, 0.96, 0.12, 0.26, 0.26, 0.036, 21 + i, 3);
  });
  const g = b.done();
  stallSign(g, 1.5, 0.4, "FLOWERS • फूल", "#8a1f52", "#ffe9f2");
  return g;
}

function buildCornStall() {
  const b = cartBase("#e8b325", "#3f7a3a", "#3f7a3a");
  b.box("metal", "#2a2c30", 0.95, 0.16, 0.55, -0.45, 0.9, 0.05);
  for (let i = 0; i < 24; i++) {
    b.geo(i % 3 ? "matte" : "bulb", new THREE.IcosahedronGeometry(0.032, 0), i % 3 ? "#2b2523" : "#ff5a1c", -0.82 + (i % 8) * 0.09, 0.99, -0.1 + ((i / 8) | 0) * 0.12);
  }
  const g = b.done();
  stallSign(g, 1.5, 0.42, "HOT CORN • भुट्टा", "#2f6a33", "#ffe27a");
  makeSteam(g, -0.45, 1.05, 0.05);
  return g;
}

function buildMomoStall() {
  const b = cartBase("#1f6f8c", "#f2efe6", "#1f6f8c");
  for (const [x, n] of [[-0.6, 4], [-0.12, 3]]) {
    for (let i = 0; i < n; i++) b.cyl("metal", i % 2 ? "#c3c8cd" : "#d5dadd", 0.22, 0.22, 0.11, x, 0.9 + i * 0.115, -0.05, 0, 0, 0, 18);
  }
  const g = b.done();
  stallSign(g, 1.5, 0.42, "MOMOS • मोमोज़", "#0f566e", "#ffffff");
  makeSteam(g, -0.6, 1.32, -0.05);
  return g;
}

function buildStoneFountain(x, z, s = 1.35) {
  const g = new THREE.Group();
  const K = new Build();
  K.cyl("matte", "#8d867c", 3.4 * s, 3.4 * s, 0.5, 0, 0.25, 0);
  K.cyl("matte", "#6f695f", 3.0 * s, 3.0 * s, 0.54, 0, 0.27, 0);
  K.cyl("glass", "#38bdf8", 2.8 * s, 2.8 * s, 0.56, 0, 0.28, 0);
  K.cyl("matte", "#8a8378", 0.75 * s, 0.95 * s, 1.1, 0, 0.65, 0);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * PI * 2;
    K.sph("matte", i % 2 ? "#e0252b" : "#f3c22b", 0.28 * s, cos(a) * 3.8 * s, 0.22, sin(a) * 3.8 * s);
  }
  K.done(g);

  // Rising fountain water-jet particles
  const n = 360;
  const a = new Float32Array(n * 3);
  const r = rng(3);
  for (let i = 0; i < n; i++) a.set([r(), r(), r()], i * 3);
  const pg = new THREE.BufferGeometry();
  pg.setAttribute("position", new THREE.BufferAttribute(a, 3));
  const pm = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uT: U.uT, uNight: U.uNight, uH: { value: 3.2 * s }, uS: { value: 0.65 * s } },
    vertexShader:
      "uniform float uT,uH,uS; varying float a; void main(){ float t=fract(position.x+uT*.62); float v=4.*t*(1.-t); float k=.35+.65*position.y; float an=position.z*6.283; float rr=(.05+uS*t*(1.2-k*.75)); vec3 q=vec3(cos(an)*rr,uH*v*k,sin(an)*rr); vec4 w=modelViewMatrix*vec4(q,1.); a=(.35+.65*k)*smoothstep(0.,.08,t)*smoothstep(1.,.75,t); gl_Position=projectionMatrix*w; gl_PointSize=clamp(240./-w.z,1.5,24.); }",
    fragmentShader:
      "varying float a; uniform float uNight; void main(){ vec2 q=gl_PointCoord*2.-1.; float d=dot(q,q); gl_FragColor=vec4(vec3(.95,.98,1.)*mix(1.,.62,uNight),a*.38*max(0.,1.-d)); }",
  });
  const pts = new THREE.Points(pg, pm);
  pts.position.set(0, 1.1, 0);
  pts.frustumCulled = false;
  g.add(pts);
  g.position.set(x, 0, z);
  return g;
}

function buildFuelStation(x, z) {
  const g = new THREE.Group();
  const b = new Build();
  // Canopy & brand stripe
  b.box("paint", "#f1f3f5", 9.0, 0.75, 11.5, 0, 5.3, 0);
  b.box("paint", "#e8481c", 9.05, 0.3, 11.55, 0, 5.2, 0);
  b.box("bulb", "#fff3d8", 6.8, 0.05, 9.0, 0, 4.92, 0);
  for (const vz of [-3.4, 3.4]) {
    b.cyl("metal", "#dfe3e8", 0.22, 0.22, 5.0, 0, 2.5, vz);
    b.box("wall", "#c9c6be", 1.2, 0.2, 3.0, 0, 0.1, vz);
    for (const s of [-0.95, 0.95]) {
      b.box("paint", "#e8481c", 0.6, 1.7, 0.85, 0, 0.95, vz + s);
      b.box("matte", "#14181d", 0.62, 0.42, 0.52, 0, 1.48, vz + s);
    }
  }
  b.done(g);
  stallSign(g, 4.8, 0.7, "BHOPAL PETROL PUMP", "#e8481c", "#ffffff", 5.3, 5.82);
  g.position.set(x, 0, z);
  return g;
}

function buildPlayground(x, z) {
  const g = new THREE.Group();
  const b = new Build();
  // Slide
  b.box("paint", "#e8b13a", 0.65, 0.07, 2.8, 0, 1.0, 0.6, 0.66);
  b.box("paint", "#2f6fc4", 0.95, 0.08, 0.95, 0, 1.8, -0.9);
  for (const [a, c] of [[-0.4, -1.3], [0.4, -1.3], [-0.4, -0.5], [0.4, -0.5]]) {
    b.cyl("paint", "#d9382e", 0.045, 0.045, 1.9, a, 0.95, c);
  }
  // Swings
  const sx = 3.5;
  for (const s of [-1, 1]) for (const q of [-1, 1]) b.cyl("paint", "#2f9e6a", 0.05, 0.05, 2.6, sx + s * 1.5, 1.25, q * 0.55, q * -0.43);
  b.cyl("paint", "#2f9e6a", 0.05, 0.05, 3.1, sx, 2.42, 0, 0, 0, PI / 2);
  for (const s of [-0.7, 0.7]) {
    b.box("matte", "#c94b2b", 0.5, 0.05, 0.22, sx + s, 0.5, 0);
    for (const q of [-0.22, 0.22]) b.box("metal", "#aab2bf", 0.02, 1.9, 0.02, sx + s + q, 1.45, 0);
  }
  b.done(g);
  g.position.set(x, 0, z);
  return g;
}

function buildIndianHouse(w, h, d, wallHex, trimHex, hasBalcony = true, hasShop = false) {
  const g = new THREE.Group();
  const b = new Build(1);
  // Main plaster body
  b.box("wall", wallHex, w, h, d, 0, h / 2, 0);
  // Roof parapet & trim cornice
  b.box("wall", trimHex, w + 0.35, 0.35, d + 0.35, 0, h + 0.15, 0);
  b.box("matte", "#8f8c86", w - 0.3, 0.12, d - 0.3, 0, h + 0.04, 0);
  // Rooftop black syntax water tank
  b.cyl("matte", "#17181c", 0.75, 0.75, 1.25, w * 0.22, h + 0.95, d * 0.15, 0, 0, 0, 12);
  b.box("matte", "#8d8a84", 1.3, 0.4, 1.3, w * 0.22, h + 0.22, d * 0.15);

  const floors = Math.max(1, Math.round(h / 3.4));
  const fh = h / floors;
  const cols = Math.max(2, Math.floor(w / 3.2));
  for (let f = 0; f < floors; f++) {
    const wy = f * fh + fh * 0.55;
    // Floor slab band
    if (f > 0) b.box("wall", trimHex, w + 0.22, 0.18, d + 0.22, 0, f * fh, 0);
    for (let c = 0; c < cols; c++) {
      const wx = ((c + 0.5) / cols - 0.5) * (w - 1.6);
      // Front & rear windows with glowing night glass + chhajja sunshades
      for (const s of [-1, 1]) {
        const fz = s * (d / 2 + 0.03);
        if (f === 0 && hasShop && s === 1) {
          b.box("glass", "#1e293b", 2.2, 2.3, 0.08, wx, 1.25, fz);
          b.box("canvas", c % 2 === 0 ? "#c2410c" : "#0369a1", 2.4, 0.45, 0.85, wx, 2.65, fz + 0.35, -0.35);
        } else {
          b.box("win", "#ffe6b3", 1.25, 1.35, 0.08, wx, wy, fz);
          b.box("wall", trimHex, 1.5, 0.12, 0.42, wx, wy + 0.75, fz + s * 0.18);
        }
      }
    }
    if (hasBalcony && f > 0) {
      b.box("wall", trimHex, w * 0.62, 0.16, 1.15, 0, f * fh + 0.08, d / 2 + 0.55);
      b.box("metal", "#334155", w * 0.62, 0.78, 0.08, 0, f * fh + 0.52, d / 2 + 1.08);
    }
  }
  b.done(g);
  return g;
}

/**
 * Adds a 3d-game-kit Indian Street Food Promenade & detailed Indian Houses along VIP Road
 * without touching active asphalt lanes.
 */
export function buildKitStreetLife(scene) {
  const root = new THREE.Group();
  root.name = "kit3d_street_life";

  // 1. All 8 Indian Street Food Stalls + New Market Night Bazaar (on VIP Road South Sidewalk, off asphalt)
  const stalls = [
    buildChaiStall(),
    buildPaniPuriStall(),
    buildDosaStall(),
    buildFruitStall(),
    buildCoconutStall(),
    buildFlowerStall(),
    buildCornStall(),
    buildMomoStall(),
    buildChaiStall(),
    buildPaniPuriStall(),
    buildDosaStall(),
    buildFruitStall(),
  ];
  stalls.forEach((cart, i) => {
    cart.scale.setScalar(1.38);
    cart.position.set(-86 + i * 14.5, 0.05, 44.5);
    cart.rotation.y = Math.PI; // Face toward VIP Road
    root.add(cart);
  });

  // 1b. Extra Lakeside Night Market Stalls along North Promenade (Boat Club)
  const northMarket = [buildFlowerStall(), buildCoconutStall(), buildCornStall(), buildMomoStall()];
  northMarket.forEach((cart, i) => {
    cart.scale.setScalar(1.32);
    cart.position.set(34 + i * 14, 0.05, 1.6);
    cart.rotation.y = 0; // Face toward VIP Road
    root.add(cart);
  });

  // Overhead warm string-light poles over the food street
  const poles = new Build();
  for (let i = 0; i <= 4; i++) {
    const px = -80 + i * 20;
    poles.cyl("matte", "#2b2f35", 0.07, 0.09, 5.2, px, 2.6, 42.0);
    poles.cyl("matte", "#2b2f35", 0.07, 0.09, 5.2, px, 2.6, 47.0);
    for (let k = 1; k < 5; k++) {
      poles.sph("bulb", "#ffcf8a", 0.075, px, 5.05 - Math.sin((k / 5) * PI) * 0.45, 42.0 + k);
    }
  }
  poles.done(root);

  // Boat Club Plaza Fountain, Playground & Petrol Pump
  root.add(buildStoneFountain(-12, 2.2, 1.25));
  root.add(buildPlayground(-96, 2.0));
  root.add(buildFuelStation(128, 56));

  // Colorful plastic street stools near the food carts
  const stoolKit = new Build();
  const stoolCols = ["#c4262b", "#2f6fc4", "#2f8f4e", "#e39a1f"];
  for (let i = 0; i < 8; i++) {
    const sx = -48 + i * 4.6;
    const sz = 41.2 + (i % 2) * 1.1;
    const col = stoolCols[i % stoolCols.length];
    stoolKit.cyl("matte", col, 0.24, 0.22, 0.48, sx, 0.24, sz);
  }
  stoolKit.done(root);

  // 2. Detailed Indian Houses & Commercial Buildings (facing VIP Road along z = 56 & z = 62, off asphalt)
  const houseSpecs = [
    { x: -112, z: 58, w: 14, h: 10.5, d: 11, wall: "#e8d9bd", trim: "#b5654a", bal: true, shop: true },
    { x: -82,  z: 59, w: 16, h: 13.8, d: 12, wall: "#d8e2dc", trim: "#475569", bal: true, shop: true },
    { x: -52,  z: 60, w: 13, h: 7.2,  d: 10, wall: "#f3e6cf", trim: "#c2410c", bal: true, shop: false },
    { x: -18,  z: 59, w: 17, h: 14.2, d: 12, wall: "#e6c7b2", trim: "#7c2d12", bal: true, shop: true },
    { x: 24,   z: 58, w: 15, h: 10.8, d: 11, wall: "#ead58f", trim: "#92400e", bal: true, shop: true },
    { x: 58,   z: 60, w: 14, h: 7.4,  d: 10, wall: "#c9d6cf", trim: "#0f766e", bal: true, shop: false },
    { x: 94,   z: 58, w: 16, h: 13.6, d: 12, wall: "#f0e8d8", trim: "#1e3a8a", bal: true, shop: true },
  ];

  for (const h of houseSpecs) {
    const house = buildIndianHouse(h.w, h.h, h.d, h.wall, h.trim, h.bal, h.shop);
    house.position.set(h.x, 0, h.z);
    house.rotation.y = Math.PI; // Balconies & shopfronts face VIP Road (-Z)
    root.add(house);
  }

  scene.add(root);
  return root;
}

// Sculpted, organic Three.js world for Bhopal City Simulator (Upper Lake & VIP Road).
// Uses curved roofs, arched gateways, tapered cylinders, capsule characters,
// palm trees, striped shop awnings, procedural textures, contact shadows, and clouds.

import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { CONFIG } from "./config.js";
import { buildMumbaiStyleAuto } from "./mumbaiStyleAuto.js?v=maauto1";
import {
  createGrassTexture,
  createPaverTexture,
  createAsphaltTexture,
  createPbrAsphaltSet,
  createPbrPaverSet,
  createCurbTexture,
  createSandstoneTexture,
  createBuildingFacade,
  createWaterTexture,
  createTextTexture,
  createSkyDome,
} from "./textures.js?v=env2";

function makeBox(w, h, d, color, opts = {}) {
  const mat = new THREE.MeshStandardMaterial({
    color: opts.map ? 0xffffff : color,
    map: opts.map ?? null,
    roughness: opts.roughness ?? 0.8,
    metalness: opts.metalness ?? 0.05,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
  });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.castShadow = opts.castShadow ?? false;
  mesh.receiveShadow = opts.receiveShadow ?? true;
  return mesh;
}

function makeContactShadow(rx, rz, opacity = 0.28) {
  const geo = new THREE.CircleGeometry(1, 20);
  const mat = new THREE.MeshBasicMaterial({
    color: 0x0b1016,
    transparent: true,
    opacity,
    depthWrite: false,
  });
  const m = new THREE.Mesh(geo, mat);
  m.rotation.x = -Math.PI / 2;
  m.scale.set(rx, rz, 1);
  m.position.y = 0.04;
  return m;
}

function pushBoxCollider(colliders, x, z, w, d) {
  if (!colliders) return;
  colliders.push({
    minX: x - w / 2,
    maxX: x + w / 2,
    minZ: z - d / 2,
    maxZ: z + d / 2,
  });
}

function addBilingualSign(scene, x, z, rotY, textEn, textHi, bgHex, colliders) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotY;

  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.24, 7.6, 12),
    new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.55, roughness: 0.4 })
  );
  pole.position.y = 3.8;
  group.add(pole);

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.5, 0.62, 0.45, 12),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 })
  );
  base.position.y = 0.22;
  group.add(base);

  const tex = createTextTexture(textEn, textHi, bgHex);
  const edge = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.45 });
  const face = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42 });
  const board = new THREE.Mesh(new THREE.BoxGeometry(9.8, 3.25, 0.28), [edge, edge, edge, edge, face, face]);
  board.position.y = 7.4;
  board.castShadow = true;
  group.add(board);

  scene.add(group);
  pushBoxCollider(colliders, x, z, 0.9, 0.9);
}

function addPatch(scene, x, z, w, d) {
  const p = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshStandardMaterial({ color: 0x22262b, roughness: 0.96 })
  );
  p.rotation.x = -Math.PI / 2;
  p.position.set(x, 0.32, z);
  scene.add(p);
}

function addRoad(scene, x, z, length, width, alongX, curbTex, paverTex) {
  const sx = alongX ? length : width;
  const sz = alongX ? width : length;
  const rx = alongX ? Math.round(length / 18) : 1;
  const rz = alongX ? 1 : Math.round(length / 18);
  const pbr = createPbrAsphaltSet("cracked", rx, rz);
  const roadMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: pbr.map,
    normalMap: pbr.normalMap,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap: pbr.roughnessMap,
    roughness: 0.92,
    aoMap: pbr.aoMap,
    aoMapIntensity: 0.65,
    metalness: 0.04,
    receiveShadow: true,
  });
  const road = new THREE.Mesh(new THREE.BoxGeometry(sx, 0.3, sz), roadMat);
  road.receiveShadow = true;
  road.position.set(x, 0.15, z);
  scene.add(road);

  // Subtle asphalt repair patches (authentic Indian road texture from ref image 2)
  if (alongX) {
    addPatch(scene, x - 75, z - 5.5, 9, 4.5);
    addPatch(scene, x + 48, z + 6.0, 7.5, 3.8);
    addPatch(scene, x - 12, z - 6.2, 6, 3.2);
  }

  const dashStep = 14;
  const count = Math.floor(length / dashStep);
  for (let i = 0; i < count; i++) {
    const d = -length / 2 + 7 + i * dashStep;
    const dash = makeBox(alongX ? 7 : 0.45, 0.05, alongX ? 0.45 : 7, 0xf8fafc, { roughness: 0.72 });
    dash.position.set(alongX ? x + d : x, 0.33, alongX ? z : z + d);
    scene.add(dash);
  }

  // Central concrete median with continuous leafy hedge strip (no spaced bowling balls!)
  if (alongX && z === 14) {
    const median = makeBox(length - 36, 0.58, 1.5, 0xffffff, { map: curbTex, roughness: 0.85 });
    median.position.set(x, 0.45, z);
    scene.add(median);
    const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x266b32, roughness: 0.92 });
    for (const [hx, hw] of [[-72, 92], [72, 92]]) {
      const hedge = makeBox(hw, 0.95, 1.05, 0x266b32, { roughness: 0.94 });
      hedge.position.set(hx, 1.12, z);
      scene.add(hedge);
      const topTrim = makeBox(hw, 0.35, 1.15, 0x35823e, { roughness: 0.9 });
      topTrim.position.set(hx, 1.62, z);
      scene.add(topTrim);
    }
  }

  const fpW = 4.2;
  // Stop vertical connector footpaths cleanly short of VIP Road & South Road so they never cut across asphalt!
  const fpLen = alongX ? length : Math.max(20, length - width - 6);
  for (const side of [-1, 1]) {
    const offset = side * (width / 2 + fpW / 2);
    const isLakeside = alongX && z === 14 && side === -1;
    const fp = makeBox(alongX ? fpLen : fpW, 0.56, alongX ? fpW : fpLen, isLakeside ? 0xa66b5b : 0xffffff, {
      map: isLakeside ? null : paverTex,
      roughness: 0.92,
    });
    fp.position.set(alongX ? x : x + offset, 0.28, alongX ? z + offset : z);
    scene.add(fp);

    if (isLakeside) {
      const strip = makeBox(length, 0.06, 0.55, 0xeab308, { roughness: 0.85 });
      strip.position.set(x, 0.58, z + offset - 0.8);
      scene.add(strip);
    }

    const curbOffset = side * (width / 2 + 0.28);
    const curb = makeBox(alongX ? fpLen : 0.55, 0.48, alongX ? 0.55 : fpLen, 0xffffff, {
      map: curbTex,
      roughness: 0.85,
    });
    curb.position.set(alongX ? x : x + curbOffset, 0.36, alongX ? z + curbOffset : z);
    scene.add(curb);
  }
}

function addStripedAwning(parent, w, d, colorHex, y, z) {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 64;
  const ctx = c.getContext("2d");
  for (let x = 0; x < 128; x += 32) {
    ctx.fillStyle = (x / 32) % 2 === 0 ? colorHex : "#fff7ed";
    ctx.fillRect(x, 0, 32, 64);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(Math.max(2, Math.round(w / 3.5)), 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(w, 0.24, d),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 })
  );
  awning.position.set(0, y, z);
  awning.rotation.x = 0.28;
  awning.castShadow = true;
  parent.add(awning);
}

function addDetailedBuilding(scene, x, z, w, h, d, baseHex, rows, cols, shopInfo = null, colliders = null) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);

  const facadeTex = createBuildingFacade(baseHex, rows, cols, 0.48);
  const body = makeBox(w, h, d, 0xffffff, { map: facadeTex, castShadow: true, receiveShadow: true, roughness: 0.84 });
  body.position.y = h / 2;
  group.add(body);

  // Subtle plinth foundation
  const plinth = makeBox(w + 0.9, 1.0, d + 0.9, 0x8a7d6f, { roughness: 0.9 });
  plinth.position.y = 0.5;
  group.add(plinth);

  // Molded cornice & terracotta parapet
  const cornice = makeBox(w + 1.2, 0.7, d + 1.2, 0xd8c3aa, { roughness: 0.8 });
  cornice.position.y = h + 0.25;
  group.add(cornice);
  const trim = makeBox(w + 0.8, 0.9, d + 0.8, 0xb4693c, { roughness: 0.8 });
  trim.position.y = h + 0.95;
  group.add(trim);

  // Rooftop water tank + AC box (authentic Indian skyline)
  const tank = new THREE.Mesh(
    new THREE.CylinderGeometry(1.35, 1.35, 2.2, 16),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 })
  );
  tank.position.set(w * 0.22, h + 2.4, -d * 0.16);
  group.add(tank);
  const tankLid = new THREE.Mesh(
    new THREE.CylinderGeometry(1.45, 1.45, 0.22, 16),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 })
  );
  tankLid.position.set(w * 0.22, h + 3.55, -d * 0.16);
  group.add(tankLid);

  // Ornamental rooftop chhatri dome on Boat Club
  if (shopInfo && shopInfo.en.includes("BOAT CLUB")) {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(4.2, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0xf4eee4, roughness: 0.55 })
    );
    dome.position.set(0, h + 1.4, 0);
    group.add(dome);
    const finial = new THREE.Mesh(
      new THREE.ConeGeometry(0.45, 2.0, 10),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.7, roughness: 0.3 })
    );
    finial.position.set(0, h + 6.4, 0);
    group.add(finial);
  }

  // Bilingual shopfront awning & glowing fascia board
  if (shopInfo) {
    addStripedAwning(group, Math.min(w * 0.82, 16), 3.4, shopInfo.bg, 3.4, -d / 2 - 1.5);
    const tex = createTextTexture(shopInfo.en, shopInfo.hi, shopInfo.bg, "#fef3c7", 384, 112);
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(Math.min(w * 0.78, 15), 3.1),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45 })
    );
    sign.position.set(0, 5.2, -d / 2 - 0.18);
    sign.rotation.y = Math.PI;
    group.add(sign);
  }

  scene.add(group);
  pushBoxCollider(colliders, x, z, w, d);
}

function addOrganicTree(scene, x, z, scale = 1, colliders = null) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  // Tapered cylindrical trunk with iconic Indian white & red painted base bands (ref image 2)
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28 * scale, 0.52 * scale, 4.4 * scale, 10),
    new THREE.MeshStandardMaterial({ color: 0x6b4a2e, roughness: 0.94 })
  );
  trunk.position.y = 2.2 * scale;
  trunk.castShadow = true;
  g.add(trunk);

  const whiteBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45 * scale, 0.53 * scale, 1.45 * scale, 10),
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.9 })
  );
  whiteBand.position.y = 0.72 * scale;
  g.add(whiteBand);
  const redBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46 * scale, 0.49 * scale, 0.36 * scale, 10),
    new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.88 })
  );
  redBand.position.y = 0.95 * scale;
  g.add(redBand);

  // Soft overlapping canopy puffs
  const greens = [0x266b38, 0x2f8144, 0x3b9450, 0x225d31];
  const puffs = [
    [0, 5.1, 0, 2.5],
    [-1.4, 4.7, 0.8, 1.85],
    [1.3, 4.9, -0.7, 1.9],
    [0.5, 6.2, 0.4, 1.75],
    [-0.7, 5.7, -0.9, 1.6],
  ];
  puffs.forEach(([px, py, pz, r], i) => {
    const leaf = new THREE.Mesh(
      new THREE.SphereGeometry(r * scale, 12, 10),
      new THREE.MeshStandardMaterial({ color: greens[i % greens.length], roughness: 0.92 })
    );
    leaf.position.set(px * scale, py * scale, pz * scale);
    leaf.scale.set(1.12, 0.86, 1.08);
    leaf.castShadow = true;
    g.add(leaf);
  });

  const shadow = makeContactShadow(3.1 * scale, 3.1 * scale, 0.24);
  g.add(shadow);

  scene.add(g);
  pushBoxCollider(colliders, x, z, 1.15 * scale, 1.15 * scale);
}

function addPalmTree(scene, x, z, scale = 1, colliders = null) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  // Gently curving segmented trunk
  let cy = 0;
  let cx = 0;
  for (let i = 0; i < 6; i++) {
    const rBot = (0.48 - i * 0.04) * scale;
    const rTop = (0.44 - i * 0.04) * scale;
    const seg = new THREE.Mesh(
      new THREE.CylinderGeometry(rTop, rBot, 1.55 * scale, 9),
      new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0x7c5c3e : 0x6c4f35, roughness: 0.95 })
    );
    seg.position.set(cx, cy + 0.75 * scale, 0);
    seg.rotation.z = -0.05 * i;
    seg.castShadow = true;
    g.add(seg);
    cy += 1.45 * scale;
    cx += 0.14 * i * scale;
  }

  // Naturally drooping arched palm fronds (no flat ceiling-fan cones!)
  const frondMat = new THREE.MeshStandardMaterial({ color: 0x2d7a36, roughness: 0.86, side: THREE.DoubleSide });
  for (let i = 0; i < 9; i++) {
    const ang = (i / 9) * Math.PI * 2;
    const pivot = new THREE.Group();
    pivot.position.set(cx, cy + 0.35 * scale, 0);
    pivot.rotation.y = ang;

    const inner = new THREE.Mesh(new THREE.BoxGeometry(2.6 * scale, 0.14 * scale, 0.65 * scale), frondMat);
    inner.position.set(1.25 * scale, 0.55 * scale, 0);
    inner.rotation.z = 0.36;
    pivot.add(inner);

    const outer = new THREE.Mesh(new THREE.ConeGeometry(0.45 * scale, 2.8 * scale, 5), frondMat);
    outer.position.set(3.2 * scale, -0.05 * scale, 0);
    outer.rotation.z = -Math.PI / 1.55;
    outer.scale.set(0.55, 1, 1.35);
    pivot.add(outer);

    g.add(pivot);
  }

  scene.add(g);
  pushBoxCollider(colliders, x, z, 1.1 * scale, 1.1 * scale);
}

function addBench(scene, x, z, colliders = null) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const wood = new THREE.MeshStandardMaterial({ color: 0x854d2b, roughness: 0.78 });
  const iron = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.4 });
  for (let i = 0; i < 3; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.14, 0.34), wood);
    slat.position.set(0, 1.05, -0.36 + i * 0.38);
    slat.castShadow = true;
    g.add(slat);
  }
  const back = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.85, 0.16), wood);
  back.position.set(0, 1.65, 0.46);
  back.rotation.x = -0.18;
  g.add(back);
  for (const sx of [-1.75, 1.75]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.05, 8), iron);
    leg.position.set(sx, 0.52, -0.35);
    g.add(leg);
    const legB = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.65, 8), iron);
    legB.position.set(sx, 0.82, 0.4);
    g.add(legB);
  }
  scene.add(g);
  pushBoxCollider(colliders, x, z, 4.3, 1.4);
}

function addTrafficSignal(scene, x, z, id, colliders = null) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.38 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 9.2, 12), poleMat);
  pole.position.y = 4.6;
  g.add(pole);
  pushBoxCollider(colliders, x, z, 0.9, 0.9);

  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 4.6, 10), poleMat);
  arm.rotation.z = Math.PI / 2;
  arm.position.set(-2.2, 8.8, 0);
  g.add(arm);

  const housing = makeBox(1.15, 3.3, 0.85, 0x181c22, { roughness: 0.5 });
  housing.position.set(-4.1, 7.6, 0);
  g.add(housing);

  const lensGeo = new THREE.CircleGeometry(0.36, 18);
  const makeLens = (y, col) => {
    const mat = new THREE.MeshBasicMaterial({ color: col });
    const l = new THREE.Mesh(lensGeo, mat);
    l.position.set(-4.1, y, 0.44);
    g.add(l);
    const lBack = l.clone();
    lBack.position.z = -0.44;
    lBack.rotation.y = Math.PI;
    g.add(lBack);
    return mat;
  };

  const red = makeLens(8.55, 0x451212);
  const amber = makeLens(7.6, 0x453512);
  const green = makeLens(6.65, 0x10b981);

  scene.add(g);
  return { id, x, z, red, amber, green };
}

function addDistantTajUlMasajid(scene) {
  // Layered hazy hills across Upper Lake (Shyamla / Arera distant ridges — ref image 2)
  const hillBackMat = new THREE.MeshStandardMaterial({ color: 0x3b5866, roughness: 0.96 });
  const hillMidMat = new THREE.MeshStandardMaterial({ color: 0x2f5446, roughness: 0.94 });
  const hillSpecs = [
    [-260, -340, 150, 38, 70, hillBackMat],
    [-90,  -355, 170, 44, 75, hillBackMat],
    [120,  -345, 165, 36, 72, hillBackMat],
    [290,  -335, 150, 40, 68, hillBackMat],
    [-190, -295, 120, 22, 55, hillMidMat],
    [25,   -300, 135, 24, 58, hillMidMat],
    [210,  -295, 125, 20, 52, hillMidMat],
  ];
  for (const [hx, hz, rx, ry, rz, mat] of hillSpecs) {
    const h = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat);
    h.scale.set(rx, ry, rz);
    h.position.set(hx, -2, hz);
    scene.add(h);
  }

  const group = new THREE.Group();
  group.position.set(95, 0, -290);
  const stone = new THREE.MeshStandardMaterial({ color: 0xdfb2a0, roughness: 0.85 });
  const domeMat = new THREE.MeshStandardMaterial({ color: 0xf6ede8, roughness: 0.55 });

  const hall = new THREE.Mesh(new THREE.BoxGeometry(64, 22, 24), stone);
  hall.position.y = 11;
  group.add(hall);

  for (const [dx, r] of [[-18, 9], [0, 12], [18, 9]]) {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), domeMat);
    dome.position.set(dx, 22, 0);
    group.add(dome);
  }
  for (const mx of [-34, 34]) {
    const min = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.6, 56, 16), stone);
    min.position.set(mx, 28, 8);
    group.add(min);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(3.2, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), domeMat);
    cap.position.set(mx, 56, 8);
    group.add(cap);
  }
  scene.add(group);
}

function addBoat(scene, x, z) {
  const b = new THREE.Group();
  // Tapered sculpted hull
  const hull = new THREE.Mesh(
    new THREE.CylinderGeometry(1.5, 1.1, 7.2, 12),
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35 })
  );
  hull.rotation.x = Math.PI / 2;
  hull.scale.set(1.2, 1, 0.52);
  hull.position.y = 0.25;
  b.add(hull);

  // Curved canopy roof
  const canopy = new THREE.Mesh(
    new THREE.CylinderGeometry(1.65, 1.65, 4.4, 14, 1, false, 0, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.55 })
  );
  canopy.rotation.z = Math.PI / 2;
  canopy.rotation.y = Math.PI / 2;
  canopy.position.set(0, 1.75, -0.3);
  b.add(canopy);

  // Orange lifebuoy ring on bow
  const buoy = new THREE.Mesh(
    new THREE.TorusGeometry(0.45, 0.14, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5 })
  );
  buoy.position.set(0, 0.9, -2.8);
  buoy.rotation.x = Math.PI / 2;
  b.add(buoy);

  b.position.set(x, -0.25, z);
  scene.add(b);
  return b;
}

function addClouds(scene) {
  const cloudMat = new THREE.MeshBasicMaterial({ color: 0xfff5e8, transparent: true, opacity: 0.55 });
  const clouds = [];
  for (let i = 0; i < 8; i++) {
    const cg = new THREE.Group();
    for (let j = 0; j < 3; j++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(12 + j * 4, 10, 8), cloudMat);
      puff.position.set((j - 1) * 14, j === 1 ? 4 : 0, (j % 2) * 5);
      puff.scale.set(1.4, 0.55, 1.0);
      cg.add(puff);
    }
    cg.position.set(-280 + i * 85, 86 + (i % 3) * 14, -240 - (i % 4) * 35);
    scene.add(cg);
    clouds.push(cg);
  }
  return clouds;
}

export function buildWorld(scene) {
  const colliders = [];
  const skyDome = createSkyDome();
  scene.add(skyDome);

  // Crisp tasteful sun/moon disc (no blinding giant white egg)
  const sunDisc = new THREE.Mesh(
    new THREE.SphereGeometry(6.8, 24, 18),
    new THREE.MeshBasicMaterial({ color: 0xffe8b0 })
  );
  sunDisc.position.set(-160, 72, -320);
  scene.add(sunDisc);

  const clouds = addClouds(scene);

  // Textured grass ground
  const grassTex = createGrassTexture(22, 16);
  const ground = makeBox(680, 1, 380, 0xffffff, { map: grassTex, roughness: 0.96 });
  ground.position.set(0, -0.5, 180);
  scene.add(ground);

  // Upper Lake (Bhojtal) — Custom GLSL Fresnel + Sun Specular Water Shader (threejs-shaders)
  const waterTex = createWaterTexture();
  const waterMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uRain: { value: 0 },
      uSunDir: { value: new THREE.Vector3(-0.4, 0.35, -0.8).normalize() },
      uSunColor: { value: new THREE.Color(0xfff1d6) },
      uDeepColor: { value: new THREE.Color(0x0b3a5b) },
      uShallowColor: { value: new THREE.Color(0x1f7ca3) },
      uSkyColor: { value: new THREE.Color(0x8ec5e8) },
      uFogColor: { value: new THREE.Color(0xd9e8f5) },
      uFogDensity: { value: 0.0016 },
    },
    vertexShader: `
      uniform float uTime;
      uniform float uRain;
      varying vec3 vWorldPos;
      varying float vFogDepth;
      void main() {
        vec3 pos = position;
        float w = (sin(pos.x * 0.06 + uTime * 1.3) + cos(pos.y * 0.07 + uTime * 1.1)) * (0.08 + uRain * 0.14);
        pos.z += w;
        vec4 wp = modelMatrix * vec4(pos, 1.0);
        vWorldPos = wp.xyz;
        vec4 mv = viewMatrix * wp;
        vFogDepth = -mv.z;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uRain;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uDeepColor;
      uniform vec3 uShallowColor;
      uniform vec3 uSkyColor;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      varying vec3 vWorldPos;
      varying float vFogDepth;
      void main() {
        vec2 p = vWorldPos.xz;
        float speed = 1.0 + uRain * 1.8;
        float h1 = sin(p.x * 0.14 + uTime * 1.5 * speed) * cos(p.y * 0.12 - uTime * 1.1 * speed);
        float h2 = sin(p.x * 0.31 - uTime * 2.1 * speed + p.y * 0.19);
        // Concentric ghat & boat ripples near Upper Lake shore
        float d1 = length(p - vec2(-14.0, -18.0));
        float d2 = length(p - vec2(18.0, -24.0));
        float rip = sin(d1 * 0.85 - uTime * 2.8) * exp(-d1 * 0.03) * 0.12
                  + sin(d2 * 0.9 - uTime * 2.5) * exp(-d2 * 0.03) * 0.1;
        float nx = (h1 * 0.11 + h2 * 0.06 + rip);
        float nz = (cos(p.y * 0.18 + uTime * 1.4 * speed) * 0.1 + h2 * 0.05 + rip);
        vec3 N = normalize(vec3(nx, 1.0, nz));
        vec3 V = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.6);

        float shoreFactor = clamp(abs(vWorldPos.z) / 140.0, 0.0, 1.0);
        vec3 baseCol = mix(uShallowColor, uDeepColor, shoreFactor);
        // Shoreline foam along Upper Lake promenade edge
        float foamWave = sin(p.x * 0.35 + uTime * 2.2) * 0.5 + 0.5;
        float shorelineFoam = smoothstep(10.0, 1.2, abs(vWorldPos.z)) * (0.28 + 0.25 * foamWave);
        baseCol = mix(baseCol, vec3(0.88, 0.94, 0.98), shorelineFoam);

        // Richer sky & sun-shimmer mirror reflections + night lamp shimmer
        vec3 R = reflect(-V, N);
        float skyRef = clamp(R.y * 0.8 + 0.25, 0.0, 1.0);
        vec3 reflectCol = mix(uSkyColor, uSunColor * 0.95, pow(max(dot(R, normalize(uSunDir)), 0.0), 6.0) * 0.55);
        float nightShimmer = smoothstep(0.35, 0.0, length(uSkyColor)) * (0.12 + 0.1 * sin(p.x * 0.5 + uTime * 2.0));
        reflectCol += vec3(1.0, 0.72, 0.32) * nightShimmer;
        vec3 col = mix(baseCol, reflectCol, clamp(fresnel * 0.82 * skyRef + 0.12, 0.0, 0.9));

        vec3 H = normalize(normalize(uSunDir) + V);
        float spec = pow(max(dot(N, H), 0.0), 110.0);
        col += uSunColor * spec * 1.55;

        // Rain-drop ring ripples on lake surface
        if (uRain > 0.05) {
          float rDrop = sin(length(fract(p * 0.25) - 0.5) * 28.0 - uTime * 9.0) * 0.5 + 0.5;
          col += vec3(0.18, 0.22, 0.28) * rDrop * uRain * 0.18;
        }

        float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
        col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const lake = new THREE.Mesh(new THREE.PlaneGeometry(880, 460, 48, 32), waterMat);
  lake.rotation.x = -Math.PI / 2;
  lake.position.set(0, -0.45, -230);
  scene.add(lake);

  // Sandstone embankment wall + pillars with flower planter boxes (ref image 2)
  const sandTex = createSandstoneTexture(24, 1);
  const wall = makeBox(400, 2.3, 2.6, 0xffffff, { map: sandTex, castShadow: true });
  wall.position.set(0, 1.05, 0);
  scene.add(wall);
  const coping = makeBox(400, 0.35, 3.0, 0xe8dcc8, { roughness: 0.78 });
  coping.position.set(0, 2.35, 0);
  scene.add(coping);
  for (let px = -120; px <= 120; px += 30) {
    const pillar = makeBox(3.4, 3.0, 3.2, 0xd8c3a5, { map: sandTex });
    pillar.position.set(px, 1.5, 0);
    scene.add(pillar);
    const planter = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 0.7, 0.75, 10),
      new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.85 })
    );
    planter.position.set(px, 3.35, 0);
    scene.add(planter);
    for (let fi = 0; fi < 4; fi++) {
      const fl = new THREE.Mesh(
        new THREE.SphereGeometry(0.45, 7, 6),
        new THREE.MeshStandardMaterial({ color: fi % 2 === 0 ? 0xf43f5e : 0x22c55e, roughness: 0.9 })
      );
      fl.position.set(px + Math.cos(fi * 1.57) * 0.45, 3.85, Math.sin(fi * 1.57) * 0.45);
      scene.add(fl);
    }
  }

  // Drivable VIP Road loop with paved footpaths
  const curbTex = createCurbTexture(20);
  const paverTex = createPaverTexture(20, 1);
  const rw = CONFIG.roadWidth;
  addRoad(scene, 0, 14, 300, rw, true, curbTex, paverTex);
  addRoad(scene, 0, 120, 300, rw, true, curbTex, paverTex);
  addRoad(scene, -135, 67, 128, rw, false, curbTex, paverTex);
  addRoad(scene, 0, 67, 128, rw, false, curbTex, paverTex);
  addRoad(scene, 135, 67, 128, rw, false, curbTex, paverTex);

  // Boat Club wooden pier with mooring bollards
  const pier = makeBox(26, 0.85, 42, 0xa27b52, { castShadow: true });
  pier.position.set(-14, 0.35, -21);
  scene.add(pier);
  for (const bz of [-8, -22, -36]) {
    for (const bx of [-25.5, -2.5]) {
      const bollard = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.5, 1.35, 10),
        new THREE.MeshStandardMaterial({ color: 0x3f2e21, roughness: 0.85 })
      );
      bollard.position.set(bx, 1.1, bz);
      scene.add(bollard);
    }
  }

  // Street-side Bhopal Chai Stall ("भोपाल वाली चाय") with warm inviting lantern glow
  const chaiGroup = new THREE.Group();
  chaiGroup.position.set(42, 0, 32);
  const stallBody = makeBox(5.2, 2.3, 2.6, 0x7c2d12, { castShadow: true });
  stallBody.position.y = 1.15;
  chaiGroup.add(stallBody);
  const chaiLight = new THREE.PointLight(0xffb454, 0, 26, 1.6);
  chaiLight.position.set(0, 3.3, -1.8);
  chaiGroup.add(chaiLight);
  const chaiBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffb74d, emissiveIntensity: 1.6 })
  );
  chaiBulb.position.set(0, 3.25, -1.4);
  chaiGroup.add(chaiBulb);
  const chaiTex = createTextTexture("BHOPAL CHAI", "भोपाल वाली चाय ☕", "#451a03", "#fef3c7", 320, 112);
  const chaiBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(5.1, 1.75),
    new THREE.MeshBasicMaterial({ map: chaiTex })
  );
  chaiBoard.position.set(0, 1.2, -1.34);
  chaiBoard.rotation.y = Math.PI;
  chaiGroup.add(chaiBoard);
  addStripedAwning(chaiGroup, 5.8, 3.4, "#991b1b", 3.6, -0.4);
  const kettle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.45, 0.7, 12),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.22 })
  );
  kettle.position.set(-1.3, 2.65, 0);
  chaiGroup.add(kettle);
  scene.add(chaiGroup);
  pushBoxCollider(colliders, 42, 32, 5.4, 2.8);

  // Buildings with awnings & architectural trim
  addDetailedBuilding(scene, -44, 48, 28, 11, 18, "#f0e3cf", 2, 4, {
    en: "BOAT CLUB • BHOPAL",
    hi: "बोट क्लब • भोपाल",
    bg: "#125686",
  }, colliders);
  addDetailedBuilding(scene, 68, 62, 34, 18, 26, "#e8d4bc", 4, 4, {
    en: "POHA JALEBI & CHAI",
    hi: "पोहा जलेबी और चाय",
    bg: "#9a3412",
  }, colliders);
  addDetailedBuilding(scene, 98, 82, 24, 13, 20, "#e0c6ac", 3, 3, null, colliders);
  addDetailedBuilding(scene, -68, 66, 32, 16, 24, "#ebdcc6", 3, 4, {
    en: "LAKE VIEW CAFE",
    hi: "लेक व्यू कैफे",
    bg: "#105834",
  }, colliders);
  addDetailedBuilding(scene, -100, 82, 22, 20, 22, "#dabca2", 4, 3, null, colliders);
  addDetailedBuilding(scene, 68, 164, 48, 16, 24, "#ece2d2", 3, 5, null, colliders);
  addDetailedBuilding(scene, -68, 164, 44, 18, 24, "#e2d0ba", 4, 5, null, colliders);

  // Curved Sandstone VIP Road Heritage Archway with ornamental chhatri domes!
  const archGroup = new THREE.Group();
  for (const az of [1.5, 26.5]) {
    const pillar = makeBox(3.8, 14, 3.8, 0xffffff, { map: sandTex, castShadow: true });
    pillar.position.set(135, 7, az);
    archGroup.add(pillar);
    pushBoxCollider(colliders, 135, az, 3.8, 3.8);

    const chhatri = new THREE.Mesh(
      new THREE.SphereGeometry(2.3, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0xf4ece1, roughness: 0.55 })
    );
    chhatri.position.set(135, 16.2, az);
    archGroup.add(chhatri);
    const finial = new THREE.Mesh(
      new THREE.ConeGeometry(0.28, 1.3, 10),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.75, roughness: 0.25 })
    );
    finial.position.set(135, 19.0, az);
    archGroup.add(finial);
  }
  // Curved arch span across VIP Road
  const archCurve = new THREE.Mesh(
    new THREE.TorusGeometry(12.5, 1.85, 12, 28, Math.PI),
    new THREE.MeshStandardMaterial({ map: sandTex, roughness: 0.78 })
  );
  archCurve.position.set(135, 12.2, 14);
  archCurve.rotation.y = Math.PI / 2;
  archCurve.castShadow = true;
  archGroup.add(archCurve);
  const archLint = makeBox(4.0, 2.2, 29, 0xd6b280, { castShadow: true });
  archLint.position.set(135, 15.2, 14);
  archGroup.add(archLint);
  scene.add(archGroup);

  // Tapered streetlights with warm sodium-vapor PointLight pools + subtle volumetric haze cones!
  const lampBulbs = [];
  const lampLights = [chaiLight];
  const lampCones = [];
  const coneGeo = new THREE.ConeGeometry(5.6, 10.2, 16, 1, true);
  const coneMat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(0xffc873) },
      uOpacity: { value: 0.0 },
    },
    transparent: true,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        float fade = smoothstep(0.0, 0.88, vUv.y);
        gl_FragColor = vec4(uColor, uOpacity * fade);
      }
    `,
  });

  for (let x = -135; x <= 135; x += 45) {
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.32 });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 10.6, 10), poleMat);
    pole.position.set(x, 5.3, 1.6);
    scene.add(pole);
    pushBoxCollider(colliders, x, 1.6, 0.8, 0.8);

    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 2.4, 8), poleMat);
    arm.rotation.x = Math.PI / 2.3;
    arm.position.set(x, 10.6, 2.6);
    scene.add(arm);

    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xfff3c4,
      emissive: 0xffbf5e,
      emissiveIntensity: 1.8,
    });
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 10), bulbMat);
    globe.position.set(x, 10.25, 3.55);
    scene.add(globe);
    lampBulbs.push(bulbMat);

    // Subtle additive light cone under every streetlamp
    const cone = new THREE.Mesh(coneGeo, coneMat);
    cone.position.set(x, 5.1, 3.55);
    scene.add(cone);
    lampCones.push(cone);

    // Real warm amber PointLight illuminating road, promenade & benches
    const pt = new THREE.PointLight(0xffc366, 0, 56, 1.6);
    pt.position.set(x, 9.5, 6.2);
    scene.add(pt);
    lampLights.push(pt);
  }
  lampBulbs.push(chaiBulb.material);

  // Benches
  for (const bx of [-100, -55, 28, 72, 112]) {
    addBench(scene, bx, 2.6, colliders);
  }

  // Organic trees + scenic lakefront palm trees
  for (const [tx, tz, s] of [
    [-112, 33, 1.1], [46, 32, 1.0], [-40, 96, 1.0], [42, 98, 1.05],
    [-115, 146, 1.2], [115, 146, 1.1], [0, 152, 1.25], [-156, 52, 1.0], [158, 66, 1.1],
  ]) {
    addOrganicTree(scene, tx, tz, s, colliders);
  }
  for (const [px, pz, s] of [[-80, 32, 1.0], [104, 32, 1.05], [14, 3.0, 0.9], [-36, 3.0, 0.95]]) {
    addPalmTree(scene, px, pz, s, colliders);
  }

  addDistantTajUlMasajid(scene);

  const boats = [
    addBoat(scene, -42, -54),
    addBoat(scene, 24, -46),
    addBoat(scene, 88, -72),
  ];

  const signals = [
    addTrafficSignal(scene, 14, 106, "lake_view_chowk", colliders),
    addTrafficSignal(scene, -120, 26, "vip_road_west", colliders),
    addTrafficSignal(scene, 122, 106, "shyamla_hills", colliders),
  ];

  addBilingualSign(scene, -14, 1.2, 0, "Boat Club • Upper Lake", "बोट क्लब • बड़ा तालाब", "#125686", colliders);
  addBilingualSign(scene, -135, 1.2, 0, "VIP Road Sunset", "वीआईपी रोड सूर्यास्त", "#105834", colliders);
  addBilingualSign(scene, 128, 1.2, 0, "VIP Road Gate", "वीआईपी रोड द्वार", "#105834", colliders);
  addBilingualSign(scene, 135, 135, Math.PI, "Shyamla Hills", "श्यामला हिल्स", "#105834", colliders);
  addBilingualSign(scene, 0, 135, Math.PI, "Lake View Chowk", "लेक व्यू चौक", "#105834", colliders);
  addBilingualSign(scene, -135, 135, Math.PI, "Lower Lake Gate", "छोटा तालाब पुल", "#125686", colliders);

  return { lake, waterTex, waterMat, skyDome, sunDisc, lampBulbs, lampLights, lampCones, coneMat, boats, signals, colliders, clouds };
}

export function buildAutoRickshaw() {
  return buildMumbaiStyleAuto();
}

function buildLegacyAutoRickshawUnused() {
  const auto = new THREE.Group();
  // Automotive clearcoat PBR paint inspired by threejs webgl_materials_car!
  const greenMat = new THREE.MeshPhysicalMaterial({ color: 0x0f7535, metalness: 0.55, roughness: 0.26, clearcoat: 1.0, clearcoatRoughness: 0.08, envMapIntensity: 1.2 });
  const yellowMat = new THREE.MeshPhysicalMaterial({ color: 0xf5c218, metalness: 0.18, roughness: 0.38, clearcoat: 0.75, clearcoatRoughness: 0.16, envMapIntensity: 1.1 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e2228, metalness: 0.5, roughness: 0.45 });
  const chromeMat = new THREE.MeshPhysicalMaterial({ color: 0xe5e7eb, metalness: 1.0, roughness: 0.12, clearcoat: 0.6, envMapIntensity: 1.3 });

  // Soft contact shadow directly under auto-rickshaw
  auto.add(makeContactShadow(2.4, 3.6, 0.36));

  // Rounded body deck
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(3.35, 0.6, 5.4), greenMat);
  chassis.position.y = 0.85;
  chassis.castShadow = true;
  auto.add(chassis);

  // Curved front cowl
  const cowl = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.38, 1.45, 18), greenMat);
  cowl.scale.set(1, 1, 0.92);
  cowl.position.set(0, 1.65, -1.9);
  cowl.castShadow = true;
  auto.add(cowl);

  // Curved yellow safety band
  const frontBand = new THREE.Mesh(new THREE.CylinderGeometry(1.36, 1.38, 0.36, 18), yellowMat);
  frontBand.scale.set(1, 1, 0.94);
  frontBand.position.set(0, 1.35, -1.9);
  auto.add(frontBand);

  // Curved front fender / mudguard
  const fender = new THREE.Mesh(
    new THREE.CylinderGeometry(0.75, 0.75, 0.65, 14, 1, false, 0, Math.PI),
    greenMat
  );
  fender.rotation.z = Math.PI / 2;
  fender.position.set(0, 0.95, -2.2);
  auto.add(fender);

  // Rear passenger shell with rounded shoulders
  const rearBack = new THREE.Mesh(new THREE.BoxGeometry(3.35, 1.45, 0.4), greenMat);
  rearBack.position.set(0, 1.7, 2.5);
  rearBack.castShadow = true;
  auto.add(rearBack);
  const rearBand = new THREE.Mesh(new THREE.BoxGeometry(3.42, 0.36, 0.44), yellowMat);
  rearBand.position.set(0, 1.75, 2.5);
  auto.add(rearBand);

  for (const side of [-1, 1]) {
    const sidePanel = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.15, 2.8), greenMat);
    sidePanel.position.set(side * 1.56, 1.58, 1.0);
    auto.add(sidePanel);
    // Side mirror (round housing)
    const mirror = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.08, 12), darkMat);
    mirror.rotation.x = Math.PI / 2;
    mirror.position.set(side * 1.62, 2.7, -1.3);
    auto.add(mirror);
  }

  // Compact, properly scaled interior dashboard, fare meter, speedometer, handlebar & driver hands
  const dashBody = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.34, 0.42), darkMat);
  dashBody.position.set(0, 1.94, -1.28);
  auto.add(dashBody);
  const meterTex = createTextTexture("₹ 25.00", "METER", "#052e16", "#4ade80", 160, 72);
  const fareMeter = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.19, 0.1), new THREE.MeshBasicMaterial({ map: meterTex }));
  fareMeter.position.set(0.54, 2.2, -1.24);
  auto.add(fareMeter);
  const speedoTex = createTextTexture("KM/H", "CNG", "#0f172a", "#38bdf8", 144, 68);
  const speedoDial = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.17), new THREE.MeshBasicMaterial({ map: speedoTex }));
  speedoDial.position.set(0, 2.12, -1.06);
  auto.add(speedoDial);

  // Steering handlebar with dark rubber grips & subtle driver hands
  const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.38, 10), chromeMat);
  handlebar.rotation.z = Math.PI / 2;
  handlebar.position.set(0, 2.28, -0.78);
  auto.add(handlebar);
  const handMat = new THREE.MeshStandardMaterial({ color: 0xc68652, roughness: 0.7 });
  for (const gx of [-0.58, 0.58]) {
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.24, 10), darkMat);
    grip.rotation.z = Math.PI / 2;
    grip.position.set(gx, 2.28, -0.78);
    auto.add(grip);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), handMat);
    hand.position.set(gx, 2.31, -0.72);
    auto.add(hand);
  }
  auto.userData.handlebar = handlebar;

  // Sloped curved windshield
  const wind = new THREE.Mesh(
    new THREE.BoxGeometry(2.55, 1.28, 0.14),
    new THREE.MeshStandardMaterial({ color: 0xaedcf5, transparent: true, opacity: 0.48, metalness: 0.4, roughness: 0.1 })
  );
  wind.position.set(0, 2.76, -1.38);
  wind.rotation.x = 0.18;
  auto.add(wind);

  // Iconic airtight arched yellow canvas canopy roof (ExtrudeGeometry along Z — zero gaps!)
  const canopyMat = new THREE.MeshStandardMaterial({ color: 0xf4be14, roughness: 0.78, metalness: 0.04 });
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-1.72, 0);
  roofShape.quadraticCurveTo(-1.72, 0.76, 0, 0.82);
  roofShape.quadraticCurveTo(1.72, 0.76, 1.72, 0);
  roofShape.lineTo(-1.72, 0);
  const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
    depth: 4.18,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.06,
    bevelSegments: 4,
    curveSegments: 20,
  });
  const roof = new THREE.Mesh(roofGeo, canopyMat);
  roof.position.set(0, 3.22, -1.52);
  roof.castShadow = true;
  auto.add(roof);

  // Rolled black canvas edge piping along canopy eaves
  for (const sx of [-1.72, 1.72]) {
    const eave = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4.35, 8), darkMat);
    eave.rotation.x = Math.PI / 2;
    eave.position.set(sx, 3.22, 0.56);
    auto.add(eave);
  }

  // Rear canvas side flaps curving cleanly into the green body
  for (const sx of [-1.58, 1.58]) {
    const sideCanvas = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.28, 1.15), canopyMat);
    sideCanvas.position.set(sx, 2.68, 2.02);
    sideCanvas.castShadow = true;
    auto.add(sideCanvas);
  }

  // Cylindrical pillars
  for (const [px, pz] of [[-1.36, -1.28], [1.36, -1.28], [-1.56, 2.48], [1.56, 2.48]]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 1.7, 8), darkMat);
    p.position.set(px, 2.52, pz);
    auto.add(p);
  }

  // Bilingual roof sign tucked neatly at the front brow
  const signTex = createTextTexture("AUTO", "ऑटो", "#121820", "#f5c218", 256, 96);
  const roofSign = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.48, 0.22),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.4 })
  );
  roofSign.position.set(0, 4.22, -0.85);
  auto.add(roofSign);

  // Rear engine louvers + steel exhaust + mudflaps + red reflector (ref image 2)
  const louverMat = new THREE.MeshStandardMaterial({ color: 0x0b4822, roughness: 0.65 });
  for (let lv = 0; lv < 5; lv++) {
    const slot = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.08, 0.08), louverMat);
    slot.position.set(0, 1.38 + lv * 0.19, 2.74);
    auto.add(slot);
  }
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.1, 10), chromeMat);
  exhaust.rotation.x = Math.PI / 2;
  exhaust.position.set(0.45, 0.68, 2.55);
  auto.add(exhaust);
  for (const sx of [-1.45, 1.45]) {
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.52, 0.08), darkMat);
    flap.position.set(sx, 0.56, 2.66);
    auto.add(flap);
  }
  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.18, 0.22), darkMat);
  rearBumper.position.set(0, 0.82, 2.76);
  auto.add(rearBumper);

  const reflector = new THREE.Mesh(
    new THREE.BoxGeometry(1.45, 0.13, 0.08),
    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.7 })
  );
  reflector.position.set(0, 1.05, 2.76);
  auto.add(reflector);

  // Crisp CNG diamond sticker (back-left & front)
  const cngTex = createTextTexture("CNG", "सीएनजी", "#f8fafc", "#15803d", 160, 120);
  const cngBack = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.46), new THREE.MeshBasicMaterial({ map: cngTex }));
  cngBack.position.set(-1.12, 2.02, 2.75);
  auto.add(cngBack);
  const cngFront = cngBack.clone();
  cngFront.position.set(-0.98, 1.62, -2.92);
  cngFront.rotation.y = Math.PI;
  auto.add(cngFront);

  // Solid closed yellow canvas rear panel meeting roof arch seamlessly!
  const rearCanvas = new THREE.Mesh(new THREE.BoxGeometry(3.44, 1.52, 0.28), canopyMat);
  rearCanvas.position.set(0, 2.64, 2.52);
  rearCanvas.castShadow = true;
  auto.add(rearCanvas);

  const rearWinFrame = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.88, 0.34), darkMat);
  rearWinFrame.position.set(0, 2.86, 2.52);
  auto.add(rearWinFrame);

  const rearWin = new THREE.Mesh(
    new THREE.BoxGeometry(1.92, 0.68, 0.37),
    new THREE.MeshStandardMaterial({ color: 0x162231, transparent: true, opacity: 0.74, metalness: 0.38 })
  );
  rearWin.position.set(0, 2.86, 2.52);
  auto.add(rearWin);

  // Rear-view mirror tucked cleanly at top center of windshield
  const rvm = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.18, 0.08), darkMat);
  rvm.position.set(0, 3.22, -1.18);
  auto.add(rvm);

  // Subtle driver silhouette (named so DRIVER camera can hide it to prevent clipping!)
  const drvGroup = new THREE.Group();
  drvGroup.name = "DriverSilhouette";
  const drvHead = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.85 })
  );
  drvHead.position.set(0, 2.88, 0.6);
  drvGroup.add(drvHead);
  const drvTorso = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.32, 0.55, 6, 8),
    new THREE.MeshStandardMaterial({ color: 0x9c8b75, roughness: 0.85 })
  );
  drvTorso.position.set(0, 2.18, 0.6);
  drvGroup.add(drvTorso);
  auto.add(drvGroup);
  auto.userData.driverGroup = drvGroup;

  // Black headlight mask + amber side indicators (ref image 3)
  const hlMask = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.72, 0.18), darkMat);
  hlMask.position.set(0, 1.7, -2.86);
  auto.add(hlMask);
  for (const sx of [-0.72, 0.72]) {
    const ind = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.24, 0.12),
      new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xf97316, emissiveIntensity: 0.85 })
    );
    ind.position.set(sx, 1.74, -2.96);
    auto.add(ind);
  }

  // Animated windshield wiper (sweeps automatically during rain!)
  const wiperPivot = new THREE.Group();
  wiperPivot.position.set(0.35, 2.25, -1.52);
  const wiperBlade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.15, 0.06), darkMat);
  wiperBlade.position.set(0, 0.55, 0);
  wiperPivot.add(wiperBlade);
  auto.add(wiperPivot);
  auto.userData.wiperPivot = wiperPivot;

  // High-contrast MP 04 RA 7328 yellow commercial plate (clear of right tail-light pod!)
  const plateTex = createTextTexture("MP 04 RA", "7328", "#facc15", "#111827", 256, 108);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.44), new THREE.MeshBasicMaterial({ map: plateTex }));
  plate.position.set(0.68, 1.38, 2.77);
  auto.add(plate);

  // Iconic Bhopal auto-rickshaw rear bumper slogan & hanging colorful tassels (लटकन)
  const sloganTex = createTextTexture("झीलों की नगरी • भोपाल", "HORN • OK • PLEASE", "#b91c1c", "#fef08a", 512, 84);
  const sloganBanner = new THREE.Mesh(new THREE.PlaneGeometry(2.35, 0.36), new THREE.MeshBasicMaterial({ map: sloganTex }));
  sloganBanner.position.set(0, 2.12, 2.76);
  auto.add(sloganBanner);

  const tasselColors = [0xf97316, 0xf8fafc, 0x15803d, 0xfacc15];
  for (const sx of [-1.54, 1.54]) {
    tasselColors.forEach((col, i) => {
      const bead = new THREE.Mesh(
        new THREE.SphereGeometry(0.085, 8, 6),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.72 })
      );
      bead.position.set(sx, 1.95 - i * 0.22, 2.75);
      auto.add(bead);
    });
  }

  // Dual vertical tail-light clusters (red brake + amber indicator — reactive brake brightness!)
  const brakeMats = [];
  for (const sx of [-1.42, 1.42]) {
    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.76, 0.14), darkMat);
    pod.position.set(sx, 1.54, 2.73);
    auto.add(pod);
    const bMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.1 });
    brakeMats.push(bMat);
    const brakeL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.16), bMat);
    brakeL.position.set(sx, 1.66, 2.74);
    auto.add(brakeL);
    const indL = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.24, 0.16),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0.9 })
    );
    indL.position.set(sx, 1.32, 2.74);
    auto.add(indL);
  }
  auto.userData.brakeMats = brakeMats;

  // Round chrome headlight bezel + glowing lens
  const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 0.18, 16), chromeMat);
  bezel.rotation.x = Math.PI / 2;
  bezel.position.set(0, 1.68, -2.95);
  auto.add(bezel);
  const hlLens = new THREE.Mesh(
    new THREE.CircleGeometry(0.31, 16),
    new THREE.MeshBasicMaterial({ color: 0xfff8cc })
  );
  hlLens.position.set(0, 1.68, -3.05);
  hlLens.rotation.y = Math.PI;
  auto.add(hlLens);

  const headBeam = new THREE.SpotLight(0xffe9b5, 0.9, 52, Math.PI / 4.6, 0.55);
  headBeam.position.set(0, 1.7, -3.0);
  headBeam.target.position.set(0, 0.2, -24);
  auto.add(headBeam);
  auto.add(headBeam.target);

  // Subtle additive ground headlight pool cone (visible at dusk/night)
  const beamPoolMat = new THREE.MeshBasicMaterial({
    color: 0xffe8b5,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const beamPool = new THREE.Mesh(new THREE.ConeGeometry(4.6, 15, 16, 1, true), beamPoolMat);
  beamPool.rotation.x = Math.PI / 2;
  beamPool.position.set(0, 0.65, -10.5);
  auto.add(beamPool);
  auto.userData.beamPoolMat = beamPoolMat;

  // Sculpted wheels with silver hubcaps
  const wheelGeo = new THREE.CylinderGeometry(0.62, 0.62, 0.46, 20);
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x1a1d22, roughness: 0.92 });
  const rimGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.5, 14);
  const wheels = [];
  for (const [wx, wz] of [[0, -2.2], [-1.56, 1.48], [1.56, 1.48]]) {
    const wGroup = new THREE.Group();
    const tire = new THREE.Mesh(wheelGeo, tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    wGroup.add(tire);
    const rim = new THREE.Mesh(rimGeo, chromeMat);
    rim.rotation.z = Math.PI / 2;
    wGroup.add(rim);
    wGroup.position.set(wx, 0.62, wz);
    auto.add(wGroup);
    wheels.push(wGroup);
  }

  auto.userData.wheels = wheels;
  auto.userData.headBeam = headBeam;
  return auto;
}

function makeExtrudedCarBody(profilePts, width, mat) {
  const shape = new THREE.Shape();
  shape.moveTo(profilePts[0][0], profilePts[0][1]);
  for (let i = 1; i < profilePts.length; i++) shape.lineTo(profilePts[i][0], profilePts[i][1]);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: true, bevelThickness: 0.14, bevelSize: 0.1, bevelSegments: 2 });
  geo.center();
  // Rotate so profile X maps to vehicle Z (length, front at -Z) and extrusion depth maps to X (width)
  geo.rotateY(Math.PI / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function buildNpcVehicle(kind) {
  if (kind === "auto") return buildAutoRickshaw();

  const g = new THREE.Group();
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x14171c, roughness: 0.92 });
  const chromeMat = new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.18, clearcoat: 0.5 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x162231, roughness: 0.08, metalness: 0.45, clearcoat: 1.0 });
  const addWheel = (wx, wz, r = 0.58) => {
    const wg = new THREE.Group();
    const w = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.44, 18), tireMat);
    w.rotation.z = Math.PI / 2;
    w.castShadow = true;
    wg.add(w);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.56, r * 0.56, 0.47, 14), chromeMat);
    rim.rotation.z = Math.PI / 2;
    wg.add(rim);
    wg.position.set(wx, r, wz);
    g.add(wg);
  };

  if (kind === "bus") {
    g.add(makeContactShadow(2.4, 5.2, 0.36));
    const busRed = new THREE.MeshPhysicalMaterial({ color: 0xc81e1e, roughness: 0.34, metalness: 0.25, clearcoat: 0.75 });
    const body = new THREE.Mesh(new RoundedBoxGeometry(3.75, 3.35, 9.8, 3, 0.22), busRed);
    body.position.y = 2.3; body.castShadow = true; g.add(body);
    const stripe = makeBox(3.8, 0.42, 9.7, 0xfef3c7, { roughness: 0.35 });
    stripe.position.y = 1.48; g.add(stripe);
    const acPod = new THREE.Mesh(new RoundedBoxGeometry(1.8, 0.34, 2.2, 2, 0.08), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 }));
    acPod.position.set(0, 4.12, 0.3); g.add(acPod);
    const band = makeBox(3.82, 1.05, 8.9, glassMat);
    band.position.y = 2.95; g.add(band);
    const hlMat = new THREE.MeshBasicMaterial({ color: 0xfff8cc });
    const tlMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.2 });
    for (const sx of [-1.25, 1.25]) {
      const hl = makeBox(0.5, 0.28, 0.12, hlMat); hl.position.set(sx, 1.15, -4.92); g.add(hl);
      const tl = makeBox(0.45, 0.55, 0.12, tlMat); tl.position.set(sx, 1.28, 4.92); g.add(tl);
    }
    for (const [wx, wz] of [[-1.75, -3.1], [1.75, -3.1], [-1.75, 3.1], [1.75, 3.1]]) addWheel(wx, wz, 0.72);
  } else {
    g.add(makeContactShadow(2.0, 3.4, 0.34));
    const colors = [0xf8fafc, 0x2563eb, 0xd97706, 0x475569, 0x059669, 0x991b1b];
    const col = colors[Math.floor(Math.random() * colors.length)];
    const paint = new THREE.MeshPhysicalMaterial({ color: col, metalness: 0.68, roughness: 0.22, clearcoat: 1.0, clearcoatRoughness: 0.06 });
    const lower = new THREE.Mesh(new RoundedBoxGeometry(3.2, 1.0, 6.2, 4, 0.22), paint);
    lower.position.y = 0.96; lower.castShadow = true; g.add(lower);
    const cabin = new THREE.Mesh(new RoundedBoxGeometry(2.75, 0.86, 3.2, 4, 0.24), paint);
    cabin.position.set(0, 1.78, 0.18); cabin.castShadow = true; g.add(cabin);
    const sideWin = new THREE.Mesh(new RoundedBoxGeometry(2.82, 0.58, 2.55, 2, 0.06), glassMat);
    sideWin.position.set(0, 1.82, 0.16); g.add(sideWin);
    const grille = makeBox(1.4, 0.36, 0.1, 0x111827, { roughness: 0.5 });
    grille.position.set(0, 0.88, -3.12); g.add(grille);
    const hlMat = new THREE.MeshBasicMaterial({ color: 0xfff8cc });
    const tlMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.2 });
    for (const sx of [-1.08, 1.08]) {
      const hl = makeBox(0.46, 0.22, 0.1, hlMat); hl.position.set(sx, 0.98, -3.12); g.add(hl);
      const tl = makeBox(0.5, 0.24, 0.1, tlMat); tl.position.set(sx, 1.08, 3.12); g.add(tl);
    }
    for (const [wx, wz] of [[-1.54, -2.0], [1.54, -2.0], [-1.54, 2.0], [1.54, 2.0]]) addWheel(wx, wz, 0.56);
  }
  return g;
}

function createNpcFaceMaterial(isFemale = false, hasMustache = true) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, 256, 256);
  ctx.save();
  ctx.beginPath();
  ctx.arc(128, 128, 120, 0, Math.PI * 2);
  ctx.clip();

  const skin = ctx.createRadialGradient(128, 108, 20, 128, 128, 120);
  skin.addColorStop(0, isFemale ? "#e0a97e" : "#d99d72");
  skin.addColorStop(1, isFemale ? "#be8258" : "#ad724a");
  ctx.fillStyle = skin;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle cheeks
  ctx.fillStyle = isFemale ? "rgba(210, 88, 102, 0.22)" : "rgba(180, 92, 68, 0.14)";
  ctx.beginPath(); ctx.ellipse(76, 146, 22, 13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(180, 146, 22, 13, 0, 0, Math.PI * 2); ctx.fill();

  // Eyebrows
  ctx.strokeStyle = "#1a1410";
  ctx.lineWidth = isFemale ? 7 : 10;
  ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(64, 96); ctx.quadraticCurveTo(88, 86, 110, 96); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(146, 96); ctx.quadraticCurveTo(168, 86, 192, 96); ctx.stroke();

  // Eyes with iris & catchlight
  for (const ex of [88, 168]) {
    ctx.fillStyle = "#f9fafb";
    ctx.beginPath(); ctx.ellipse(ex, 120, 17, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#331e12";
    ctx.beginPath(); ctx.arc(ex, 121, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#110a06";
    ctx.beginPath(); ctx.arc(ex, 121, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(ex - 3, 117.5, 2.8, 0, Math.PI * 2); ctx.fill();
  }

  // Nose
  ctx.strokeStyle = "rgba(115, 68, 38, 0.48)";
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(128, 114); ctx.lineTo(123, 146); ctx.stroke();
  ctx.fillStyle = "rgba(110, 62, 34, 0.34)";
  ctx.beginPath(); ctx.ellipse(128, 152, 13, 6, 0, 0, Math.PI * 2); ctx.fill();

  // Optional subtle bindi for female characters
  if (isFemale) {
    ctx.fillStyle = "#b91c1c";
    ctx.beginPath(); ctx.arc(128, 88, 4.5, 0, Math.PI * 2); ctx.fill();
  }

  // Mustache for men
  if (!isFemale && hasMustache) {
    ctx.fillStyle = "#221914";
    ctx.beginPath();
    ctx.moveTo(92, 170);
    ctx.quadraticCurveTo(128, 157, 164, 170);
    ctx.quadraticCurveTo(128, 176, 92, 170);
    ctx.fill();
  }

  // Friendly smile
  ctx.strokeStyle = isFemale ? "#a83c4b" : "#703a31";
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(98, 182);
  ctx.quadraticCurveTo(128, 198, 158, 182);
  ctx.stroke();

  ctx.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.6 });
}

function createSssSkinMaterial(hex) {
  // Physically-based Subsurface Scattering approximation on human skin (warm peach-red backlit glow)
  return new THREE.MeshPhysicalMaterial({
    color: hex,
    roughness: 0.48,
    metalness: 0.0,
    sheen: 0.5,
    sheenRoughness: 0.6,
    sheenColor: new THREE.Color(0xff7b54),
    thickness: 0.7,
    attenuationColor: new THREE.Color(0xd9482b),
    attenuationDistance: 0.45,
  });
}

function createSilkMaterial(hex) {
  // Realistic Indian silk fabric shader properties (luminous sheen + subtle iridescent fold shimmer)
  return new THREE.MeshPhysicalMaterial({
    color: hex,
    roughness: 0.32,
    metalness: 0.06,
    sheen: 1.0,
    sheenRoughness: 0.24,
    sheenColor: new THREE.Color(0xffe4b5),
    iridescence: 0.38,
    iridescenceIOR: 1.32,
  });
}

export function buildPlayerCharacter(nameEn, nameHi, shirtHex = 0x06b6d4, pantsHex = 0x1e3a8a, badgeBg = "#0e7490") {
  const g = new THREE.Group();
  const isFemale = ["Priya", "Neha", "Meera"].includes(nameEn);
  const skinMat = createSssSkinMaterial(isFemale ? 0xd99b6c : 0xc68652);
  const shirtMat = isFemale ? createSilkMaterial(shirtHex) : new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.62 });
  const pantsMat = isFemale ? createSilkMaterial(pantsHex) : new THREE.MeshStandardMaterial({ color: pantsHex, roughness: 0.85 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x1e242c, roughness: 0.8 });

  // Soft ground contact shadow
  g.add(makeContactShadow(0.95, 0.95, 0.32));

  // Rounded legs + shoes
  const legGeo = new THREE.CapsuleGeometry(0.19, 0.92, 6, 12);
  const legL = new THREE.Mesh(legGeo, pantsMat);
  legL.position.set(-0.26, 0.78, 0);
  legL.castShadow = true;
  g.add(legL);
  const legR = new THREE.Mesh(legGeo, pantsMat);
  legR.position.set(0.26, 0.78, 0);
  legR.castShadow = true;
  g.add(legR);

  for (const lx of [-0.26, 0.26]) {
    const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), shoeMat);
    shoe.scale.set(0.95, 0.55, 1.45);
    shoe.position.set(lx, 0.14, -0.08);
    g.add(shoe);
  }

  // Sculpted rounded torso (capsule)
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.46, 0.82, 8, 14), shirtMat);
  torso.scale.set(1.18, 1.0, 0.72);
  torso.position.y = 2.08;
  torso.castShadow = true;
  g.add(torso);

  // Shoulders collar
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.32, 10), skinMat);
  neck.position.y = 2.86;
  g.add(neck);

  // Rounded arms + hands
  const armGeo = new THREE.CapsuleGeometry(0.15, 0.86, 6, 10);
  const armL = new THREE.Group();
  const armLMesh = new THREE.Mesh(armGeo, shirtMat);
  armLMesh.castShadow = true;
  armL.add(armLMesh);
  const handL = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), skinMat);
  handL.position.y = -0.52;
  armL.add(handL);
  armL.position.set(-0.74, 2.15, 0);
  g.add(armL);

  const armR = armL.clone();
  armR.position.set(0.74, 2.15, 0);
  g.add(armR);

  // Soft round 3D head, cheeks, nose bridge, hair & long flowing hair for women
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.47, 18, 16), skinMat);
  head.scale.set(1.02, 0.96, 1.0); // Soft round facial silhouette
  head.position.y = 3.35;
  head.castShadow = true;
  g.add(head);

  // Subtle 3D nose bridge & soft rounded cheeks so face has real 3D form from side angles
  const nose3d = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.14, 8), skinMat);
  nose3d.rotation.x = -Math.PI / 2.2;
  nose3d.position.set(0, 3.32, -0.49);
  g.add(nose3d);
  for (const cx of [-0.18, 0.18]) {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), skinMat);
    cheek.position.set(cx, 3.25, -0.38);
    g.add(cheek);
  }

  const hairMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.75, metalness: 0.08 });
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.49, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat
  );
  hair.position.y = 3.42;
  g.add(hair);

  // Long flowing 3D hair locks past the shoulders for female residents (Priya, Neha, Meera)
  if (isFemale) {
    const backMane = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 0.92, 6, 12), hairMat);
    backMane.scale.set(1.12, 1.0, 0.55);
    backMane.position.set(0, 2.75, 0.28);
    backMane.castShadow = true;
    g.add(backMane);
    for (const sx of [-0.34, 0.34]) {
      const lock = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.85, 6, 8), hairMat);
      lock.position.set(sx, 2.8, 0.06);
      lock.rotation.z = sx < 0 ? 0.12 : -0.12;
      g.add(lock);
    }
  }

  // Expressive feathered front-facing face plate for EVERY resident & passenger (zero clipping!)
  const npcFaceMat = createNpcFaceMaterial(isFemale, !isFemale);
  const npcFace = new THREE.Mesh(new THREE.CircleGeometry(0.4, 22), npcFaceMat);
  npcFace.position.set(0, 3.33, -0.49);
  npcFace.rotation.y = Math.PI;
  g.add(npcFace);

  // Rain umbrella (auto-opens during rain — ref image 3!)
  const umbrella = new THREE.Group();
  const umbColor = badgeBg === "#0e7490" ? 0xdc2626 : badgeBg === "#be185d" ? 0x2563eb : 0xb91c1c;
  const canopy = new THREE.Mesh(
    new THREE.ConeGeometry(1.45, 0.55, 12),
    new THREE.MeshStandardMaterial({ color: umbColor, roughness: 0.65 })
  );
  canopy.position.set(0.55, 4.18, 0);
  umbrella.add(canopy);
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 1.9, 6),
    new THREE.MeshStandardMaterial({ color: 0x1e293b })
  );
  shaft.position.set(0.55, 3.2, 0);
  umbrella.add(shaft);
  umbrella.visible = false;
  g.add(umbrella);

  // Subtle compact floating bilingual name tag (no giant blocking billboard!)
  if (nameEn) {
    const labelTex = createTextTexture(nameEn, nameHi, badgeBg, "#f8fafc", 256, 84);
    const labelMat = new THREE.SpriteMaterial({ map: labelTex, transparent: true, opacity: 0.88, depthTest: true });
    const sprite = new THREE.Sprite(labelMat);
    sprite.position.set(0, 4.35, 0);
    sprite.scale.set(1.85, 0.62, 1);
    g.add(sprite);
  }

  g.userData = { legL, legR, armL, armR, umbrella };
  return g;
}

export function buildUserAvatar() {
  // Stylized Deepesh avatar matching reference: charcoal-black tailored blazer,
  // open white button-down shirt, dark trousers, crisp white sneakers,
  // SSS skin, soft round 3D face, side-parted dark hair, and friendly smile.
  const g = new THREE.Group();
  const skinMat = createSssSkinMaterial(0xc98c62);
  const suitMat = new THREE.MeshStandardMaterial({ color: 0x22262b, roughness: 0.78, metalness: 0.05 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0xf4f4f5, roughness: 0.55 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.8 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x16161a, roughness: 0.88 });

  g.add(makeContactShadow(0.95, 0.95, 0.3));

  // Tailored charcoal blazer torso texture (open lapels revealing crisp white button-down shirt)
  const suitCanvas = document.createElement("canvas");
  suitCanvas.width = 256;
  suitCanvas.height = 256;
  const sCtx = suitCanvas.getContext("2d");
  // Dark charcoal blazer base
  sCtx.fillStyle = "#22262b";
  sCtx.fillRect(0, 0, 256, 256);
  // Crisp white shirt V-center opening
  sCtx.fillStyle = "#f8fafc";
  sCtx.beginPath();
  sCtx.moveTo(92, 0);
  sCtx.lineTo(164, 0);
  sCtx.lineTo(148, 256);
  sCtx.lineTo(108, 256);
  sCtx.closePath();
  sCtx.fill();
  // Shirt placket & buttons
  sCtx.strokeStyle = "#cbd5e1";
  sCtx.lineWidth = 2;
  sCtx.beginPath(); sCtx.moveTo(128, 0); sCtx.lineTo(128, 256); sCtx.stroke();
  sCtx.fillStyle = "#e2e8f0";
  for (const by of [68, 118, 168, 218]) {
    sCtx.beginPath(); sCtx.arc(128, by, 4, 0, Math.PI * 2); sCtx.fill();
  }
  // Open skin V-neck at collar
  sCtx.fillStyle = "#c98c62";
  sCtx.beginPath();
  sCtx.moveTo(110, 0); sCtx.lineTo(146, 0); sCtx.lineTo(128, 36); sCtx.closePath(); sCtx.fill();
  // Blazer lapels & pocket line
  sCtx.strokeStyle = "#111317";
  sCtx.lineWidth = 5;
  sCtx.beginPath(); sCtx.moveTo(88, 0); sCtx.lineTo(106, 256); sCtx.stroke();
  sCtx.beginPath(); sCtx.moveTo(168, 0); sCtx.lineTo(150, 256); sCtx.stroke();
  sCtx.fillStyle = "#181b20";
  sCtx.fillRect(174, 86, 46, 6);
  // Subtle jacket buttons
  sCtx.fillStyle = "#111317";
  for (const jb of [162, 206]) {
    sCtx.beginPath(); sCtx.arc(96, jb, 6, 0, Math.PI * 2); sCtx.fill();
  }
  const suitTex = new THREE.CanvasTexture(suitCanvas);
  suitTex.colorSpace = THREE.SRGBColorSpace;
  const frontSuitMat = new THREE.MeshStandardMaterial({ map: suitTex, roughness: 0.78 });

  // High-res (512x512) front-facing feathered face texture (ALWAYS centered & right-side up!)
  const faceCanvas = document.createElement("canvas");
  faceCanvas.width = 512;
  faceCanvas.height = 512;
  const fCtx = faceCanvas.getContext("2d");

  // Clear transparent background, paint feathered circular skin base
  fCtx.clearRect(0, 0, 512, 512);
  fCtx.save();
  fCtx.beginPath();
  fCtx.arc(256, 256, 240, 0, Math.PI * 2);
  fCtx.clip();

  const skinGrad = fCtx.createRadialGradient(256, 220, 40, 256, 260, 240);
  skinGrad.addColorStop(0, "#d99d72");
  skinGrad.addColorStop(0.7, "#c98b5f");
  skinGrad.addColorStop(1, "#a86e48");
  fCtx.fillStyle = skinGrad;
  fCtx.fillRect(0, 0, 512, 512);

  // Hairline sweep across forehead
  fCtx.fillStyle = "#16161a";
  fCtx.beginPath();
  fCtx.moveTo(0, 0);
  fCtx.lineTo(512, 0);
  fCtx.lineTo(512, 130);
  fCtx.quadraticCurveTo(420, 75, 290, 92);
  fCtx.quadraticCurveTo(160, 62, 0, 145);
  fCtx.closePath();
  fCtx.fill();

  // Warm cheek contour shading
  fCtx.fillStyle = "rgba(180, 92, 68, 0.14)";
  fCtx.beginPath(); fCtx.ellipse(158, 292, 46, 28, 0, 0, Math.PI * 2); fCtx.fill();
  fCtx.beginPath(); fCtx.ellipse(354, 292, 46, 28, 0, 0, Math.PI * 2); fCtx.fill();

  // Light beard & jaw stubble fade
  const beardGrad = fCtx.createRadialGradient(256, 390, 20, 256, 390, 175);
  beardGrad.addColorStop(0, "rgba(32, 24, 19, 0.42)");
  beardGrad.addColorStop(0.75, "rgba(32, 24, 19, 0.25)");
  beardGrad.addColorStop(1, "rgba(32, 24, 19, 0)");
  fCtx.fillStyle = beardGrad;
  fCtx.beginPath(); fCtx.ellipse(256, 390, 165, 118, 0, 0, Math.PI * 2); fCtx.fill();

  // Defined dark eyebrows (matches Deepesh's thick natural arch)
  fCtx.strokeStyle = "#161210";
  fCtx.lineWidth = 22;
  fCtx.lineCap = "round";
  fCtx.beginPath(); fCtx.moveTo(132, 196); fCtx.quadraticCurveTo(176, 174, 218, 196); fCtx.stroke();
  fCtx.beginPath(); fCtx.moveTo(294, 196); fCtx.quadraticCurveTo(336, 174, 380, 196); fCtx.stroke();

  // Expressive dark-brown eyes with iris ring & dual catchlights
  for (const ex of [178, 334]) {
    // Upper eyelid crease
    fCtx.strokeStyle = "rgba(80, 46, 26, 0.55)";
    fCtx.lineWidth = 5;
    fCtx.beginPath(); fCtx.arc(ex, 244, 42, Math.PI * 1.15, Math.PI * 1.85); fCtx.stroke();
    // Sclera
    fCtx.fillStyle = "#f9fafb";
    fCtx.beginPath(); fCtx.ellipse(ex, 244, 34, 24, 0, 0, Math.PI * 2); fCtx.fill();
    // Dark brown iris & pupil
    fCtx.fillStyle = "#3a2214";
    fCtx.beginPath(); fCtx.arc(ex, 246, 18, 0, Math.PI * 2); fCtx.fill();
    fCtx.fillStyle = "#120a06";
    fCtx.beginPath(); fCtx.arc(ex, 246, 10, 0, Math.PI * 2); fCtx.fill();
    // Catchlights
    fCtx.fillStyle = "#ffffff";
    fCtx.beginPath(); fCtx.arc(ex - 6, 239, 5.5, 0, Math.PI * 2); fCtx.fill();
    fCtx.beginPath(); fCtx.arc(ex + 6, 252, 2.5, 0, Math.PI * 2); fCtx.fill();
    // Lash line
    fCtx.strokeStyle = "#120e0c";
    fCtx.lineWidth = 7;
    fCtx.beginPath(); fCtx.arc(ex, 246, 33, Math.PI * 1.12, Math.PI * 1.88); fCtx.stroke();
  }

  // Soft sculpted nose bridge, tip & nostrils
  fCtx.strokeStyle = "rgba(128, 76, 44, 0.45)";
  fCtx.lineWidth = 7;
  fCtx.beginPath(); fCtx.moveTo(256, 224); fCtx.lineTo(246, 294); fCtx.stroke();
  fCtx.fillStyle = "rgba(120, 68, 38, 0.35)";
  fCtx.beginPath(); fCtx.ellipse(256, 304, 28, 12, 0, 0, Math.PI * 2); fCtx.fill();
  fCtx.fillStyle = "rgba(62, 34, 18, 0.65)";
  fCtx.beginPath(); fCtx.ellipse(240, 306, 8, 5, -0.3, 0, Math.PI * 2); fCtx.fill();
  fCtx.beginPath(); fCtx.ellipse(272, 306, 8, 5, 0.3, 0, Math.PI * 2); fCtx.fill();

  // Groomed mustache matching reference photo
  fCtx.fillStyle = "#201813";
  fCtx.beginPath();
  fCtx.moveTo(180, 344);
  fCtx.quadraticCurveTo(222, 318, 256, 326);
  fCtx.quadraticCurveTo(290, 318, 332, 344);
  fCtx.quadraticCurveTo(290, 356, 256, 346);
  fCtx.quadraticCurveTo(222, 356, 180, 344);
  fCtx.fill();

  // Warm natural closed-mouth smile
  fCtx.fillStyle = "#b06e62";
  fCtx.beginPath();
  fCtx.moveTo(202, 366);
  fCtx.quadraticCurveTo(256, 396, 310, 366);
  fCtx.quadraticCurveTo(256, 376, 202, 366);
  fCtx.fill();
  fCtx.strokeStyle = "#6e3930";
  fCtx.lineWidth = 6;
  fCtx.beginPath();
  fCtx.moveTo(198, 364);
  fCtx.quadraticCurveTo(256, 390, 314, 364);
  fCtx.stroke();

  fCtx.restore();

  const faceTex = new THREE.CanvasTexture(faceCanvas);
  faceTex.colorSpace = THREE.SRGBColorSpace;
  const faceMat = new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.58 });

  // Articulated 2-bone legs (Hip -> Thigh -> Knee -> Shin -> White Sneaker) for IK & natural gait!
  const thighGeo = new THREE.CapsuleGeometry(0.175, 0.46, 6, 10);
  const shinGeo = new THREE.CapsuleGeometry(0.155, 0.44, 6, 10);
  const makeArticulatedLeg = (lx) => {
    const hip = new THREE.Group();
    hip.position.set(lx, 1.36, 0);
    const thigh = new THREE.Mesh(thighGeo, suitMat);
    thigh.position.y = -0.3;
    thigh.castShadow = true;
    hip.add(thigh);
    const knee = new THREE.Group();
    knee.position.set(0, -0.62, 0);
    const shin = new THREE.Mesh(shinGeo, suitMat);
    shin.position.y = -0.3;
    shin.castShadow = true;
    knee.add(shin);
    const sneaker = new THREE.Mesh(new THREE.SphereGeometry(0.23, 12, 8), shoeMat);
    sneaker.scale.set(0.95, 0.54, 1.48);
    sneaker.position.set(0, -0.62, -0.09);
    knee.add(sneaker);
    const sole = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.22, 0.08, 12), soleMat);
    sole.scale.set(0.98, 1, 1.5);
    sole.position.set(0, -0.7, -0.09);
    knee.add(sole);
    hip.add(knee);
    g.add(hip);
    return { hip, knee };
  };
  const legLeft = makeArticulatedLeg(-0.22);
  const legRight = makeArticulatedLeg(0.22);
  const legL = legLeft.hip;
  const legR = legRight.hip;
  const kneeL = legLeft.knee;
  const kneeR = legRight.knee;

  // Tailored charcoal blazer torso (solid dark suit + centered crisp white shirt strip on -Z FRONT!)
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.45, 0.86, 8, 14), suitMat);
  torso.scale.set(1.16, 1.0, 0.7);
  torso.position.y = 2.08;
  torso.castShadow = true;
  g.add(torso);

  // Dead-center open white shirt front (button placket + collar V) on front of blazer
  const shirtFront = new THREE.Mesh(
    new THREE.PlaneGeometry(0.38, 1.18),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 })
  );
  shirtFront.position.set(0, 2.08, -0.34);
  shirtFront.rotation.y = Math.PI;
  g.add(shirtFront);

  // Crisp white shirt collar peeking above blazer
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.065, 8, 16), shirtMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 2.75;
  g.add(collar);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.195, 0.32, 10), skinMat);
  neck.position.y = 2.88;
  g.add(neck);

  // Articulated 2-bone arms with rounded shoulder joints tucked cleanly inside blazer (no floating gap!)
  const upperArmGeo = new THREE.CapsuleGeometry(0.145, 0.44, 6, 10);
  const foreArmGeo = new THREE.CapsuleGeometry(0.13, 0.46, 6, 10);
  const shoulderCapGeo = new THREE.SphereGeometry(0.175, 10, 8);
  const makeArticulatedArm = (sx) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(sx, 2.52, 0);
    const cap = new THREE.Mesh(shoulderCapGeo, suitMat);
    shoulder.add(cap);
    const upper = new THREE.Mesh(upperArmGeo, suitMat);
    upper.position.y = -0.26;
    upper.castShadow = true;
    shoulder.add(upper);
    const elbow = new THREE.Group();
    elbow.position.set(0, -0.54, 0);
    const fore = new THREE.Mesh(foreArmGeo, suitMat);
    fore.position.y = -0.26;
    fore.castShadow = true;
    elbow.add(fore);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.128, 0.128, 0.1, 10), shirtMat);
    cuff.position.y = -0.48;
    elbow.add(cuff);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.125, 10, 8), skinMat);
    hand.position.y = -0.58;
    elbow.add(hand);
    shoulder.add(elbow);
    g.add(shoulder);
    return { shoulder, elbow };
  };
  const armLeft = makeArticulatedArm(-0.46);
  const armRight = makeArticulatedArm(0.46);
  const armL = armLeft.shoulder;
  const armR = armRight.shoulder;
  const elbowL = armLeft.elbow;
  const elbowR = armRight.elbow;

  // Slightly larger stylized head group (matches the clean avatar proportions!)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 3.4, 0);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.54, 22, 16), skinMat);
  head.castShadow = true;
  headGroup.add(head);

  // Guaranteed front-facing (-Z) feathered face plate proud of r=0.54 head sphere (ZERO clipping!)
  const facePlate = new THREE.Mesh(new THREE.CircleGeometry(0.49, 28), faceMat);
  facePlate.position.set(0, -0.02, -0.56);
  facePlate.rotation.y = Math.PI;
  headGroup.add(facePlate);

  for (const ex of [-0.53, 0.53]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), skinMat);
    ear.scale.set(0.55, 1.1, 0.8);
    ear.position.set(ex, -0.02, 0.02);
    headGroup.add(ear);
  }

  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.565, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
    hairMat
  );
  hairCap.position.set(0, 0.07, 0.03);
  headGroup.add(hairCap);
  const hairSweep = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), hairMat);
  hairSweep.scale.set(1.25, 0.55, 0.9);
  hairSweep.position.set(0.09, 0.48, -0.16);
  hairSweep.rotation.z = -0.18;
  headGroup.add(hairSweep);
  g.add(headGroup);

  const labelTex = createTextTexture("Deepesh", "दीपेश", "#181b20", "#f8fafc", 256, 84);
  const labelMat = new THREE.SpriteMaterial({ map: labelTex, transparent: true, opacity: 0.9, depthTest: true });
  const sprite = new THREE.Sprite(labelMat);
  sprite.position.set(0, 4.55, 0);
  sprite.scale.set(1.9, 0.62, 1);
  g.add(sprite);

  g.userData = { legL, legR, kneeL, kneeR, armL, armR, elbowL, elbowR, headGroup, labelSprite: sprite };
  return g;
}

export function setAvatarLabel(avatarGroup, nameEn, nameHi = "", bgHex = "#181b20", fgHex = "#f8fafc") {
  const sprite = avatarGroup?.userData?.labelSprite;
  if (!sprite) return;
  const oldMap = sprite.material.map;
  sprite.material.map = createTextTexture(nameEn || "Player", nameHi, bgHex, fgHex, 256, 84);
  sprite.material.needsUpdate = true;
  if (oldMap && oldMap.dispose) oldMap.dispose();
}

export function buildRajuCharacter() {
  return buildPlayerCharacter("Raju", "राजू", 0x06b6d4, 0x1e3a8a, "#0e7490");
}

export function buildPassengerNpc() {
  return buildPlayerCharacter("Passenger", "यात्री", 0xf97316, 0x1e3a5f, "#c2410c");
}

function makeToonLabel(nameEn, nameHi, bgHex) {
  const tex = createTextTexture(nameEn, nameHi, bgHex, "#fef9c3", 256, 84);
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0.95 }));
  spr.scale.set(2.1, 0.68, 1);
  return spr;
}

export function buildMotuCharacter() {
  const g = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe3a87b, roughness: 0.62 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.72 });
  const vestMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.78 });
  const dhotiMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.82 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.88 });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25 });

  g.add(makeContactShadow(0.95, 0.95, 0.36));

  // Sturdy legs & brown sandals
  const legL = new THREE.Group();
  legL.position.set(-0.32, 0.95, 0);
  const legLMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.62, 6, 12), dhotiMat);
  legLMesh.position.y = -0.35; legLMesh.castShadow = true;
  const footL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.46), shoeMat);
  footL.position.set(0, -0.78, -0.06);
  legL.add(legLMesh, footL);
  g.add(legL);

  const legR = new THREE.Group();
  legR.position.set(0.32, 0.95, 0);
  const legRMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.62, 6, 12), dhotiMat);
  legRMesh.position.y = -0.35; legRMesh.castShadow = true;
  const footR = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.46), shoeMat);
  footR.position.set(0, -0.78, -0.06);
  legR.add(legRMesh, footR);
  g.add(legR);

  // Smooth rounded red kurta torso + curved open black Nehru vest (no intersecting box corners!)
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.86, 22, 18), redMat);
  belly.scale.set(1.04, 1.06, 0.92);
  belly.position.set(0, 1.86, 0);
  belly.castShadow = true;
  g.add(belly);

  // Curved open vest shell wrapping cleanly around the sides & back of the kurta
  const vestShell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.86, 0.94, 0.96, 22, 1, true, Math.PI * 0.2, Math.PI * 1.6),
    new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.8, side: THREE.DoubleSide })
  );
  vestShell.position.set(0, 1.94, 0.04);
  vestShell.rotation.y = Math.PI;
  vestShell.castShadow = true;
  g.add(vestShell);

  // Kurta collar
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.07, 8, 18), redMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 2.58, 0);
  g.add(collar);

  // Arms + skin hands
  const armL = new THREE.Group();
  armL.position.set(-0.96, 2.38, 0);
  const armLMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.72, 6, 10), redMat);
  armLMesh.position.y = -0.38; armLMesh.castShadow = true;
  const handL = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), skinMat);
  handL.position.y = -0.82;
  armL.add(armLMesh, handL);
  armL.rotation.z = 0.22;
  g.add(armL);

  const armR = new THREE.Group();
  armR.position.set(0.96, 2.38, 0);
  const armRMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.72, 6, 10), redMat);
  armRMesh.position.y = -0.38; armRMesh.castShadow = true;
  const handR = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), skinMat);
  handR.position.y = -0.82;
  armR.add(armRMesh, handR);
  armR.rotation.z = -0.22;
  g.add(armR);

  // 3D sculpted head, ears, tucked side hair, 3D eyes, nose & iconic curled mustache
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.58, 22, 18), skinMat);
  head.position.set(0, 3.12, 0);
  head.castShadow = true;
  g.add(head);

  for (const sx of [-1, 1]) {
    // Ears
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), skinMat);
    ear.scale.set(0.55, 1.0, 0.75);
    ear.position.set(sx * 0.56, 3.08, 0.02);
    g.add(ear);
    // Subtle sculpted side-hair patch (no giant black ball!)
    const sideHair = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), hairMat);
    sideHair.scale.set(0.45, 0.95, 1.15);
    sideHair.position.set(sx * 0.52, 3.24, 0.12);
    g.add(sideHair);
    // 3D Eyes & brows
    const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), eyeWhiteMat);
    eyeW.position.set(sx * 0.2, 3.18, -0.51);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), pupilMat);
    pupil.position.set(sx * 0.2, 3.18, -0.58);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.045, 0.05), hairMat);
    brow.position.set(sx * 0.2, 3.32, -0.53);
    brow.rotation.z = sx * -0.12;
    g.add(eyeW, pupil, brow);
  }
  // Back hair rim
  const backHair = new THREE.Mesh(new THREE.SphereGeometry(0.56, 16, 12, 0, Math.PI * 2, Math.PI * 0.38, Math.PI * 0.38), hairMat);
  backHair.position.set(0, 3.14, 0.08);
  g.add(backHair);

  // Round nose + smiling mouth + iconic curled handlebar mustache
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), skinMat);
  nose.position.set(0, 3.06, -0.59);
  g.add(nose);
  for (const sx of [-1, 1]) {
    const stache = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.038, 8, 12, Math.PI * 0.95), hairMat);
    stache.position.set(sx * 0.14, 2.94, -0.57);
    stache.rotation.z = sx > 0 ? Math.PI * 0.95 : Math.PI * 0.05;
    g.add(stache);
  }

  const label = makeToonLabel("Motu", "मोटू • समोसा प्रेमी", "#b91c1c");
  label.position.set(0, 4.55, 0);
  g.add(label);

  g.userData = { armL, armR, legL, legR, name: "Motu" };
  return g;
}

export function buildPatluCharacter() {
  const g = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe6b48c, roughness: 0.62 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.68 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.78 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.85 });
  const glassFrameMat = new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.8, roughness: 0.25 });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25 });

  g.add(makeContactShadow(0.65, 0.65, 0.32));

  // Tall slim legs & dark shoes
  const legL = new THREE.Group();
  legL.position.set(-0.18, 1.15, 0);
  const legLMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.92, 6, 10), pantsMat);
  legLMesh.position.y = -0.5; legLMesh.castShadow = true;
  const footL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.36), shoeMat);
  footL.position.set(0, -1.04, -0.05);
  legL.add(legLMesh, footL);
  g.add(legL);

  const legR = new THREE.Group();
  legR.position.set(0.18, 1.15, 0);
  const legRMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.92, 6, 10), pantsMat);
  legRMesh.position.y = -0.5; legRMesh.castShadow = true;
  const footR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.36), shoeMat);
  footR.position.set(0, -1.04, -0.05);
  legR.add(legRMesh, footR);
  g.add(legR);

  // Tall slim yellow kurta torso
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 1.12, 8, 14), yellowMat);
  torso.position.set(0, 2.02, 0); torso.castShadow = true; g.add(torso);

  // Slim arms + hands
  const armL = new THREE.Group();
  armL.position.set(-0.42, 2.48, 0);
  const armLMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.85, 6, 10), yellowMat);
  armLMesh.position.y = -0.44; armLMesh.castShadow = true;
  const handL = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), skinMat);
  handL.position.y = -0.92;
  armL.add(armLMesh, handL);
  armL.rotation.z = 0.14;
  g.add(armL);

  const armR = new THREE.Group();
  armR.position.set(0.42, 2.48, 0);
  const armRMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.85, 6, 10), yellowMat);
  armRMesh.position.y = -0.44; armRMesh.castShadow = true;
  const handR = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), skinMat);
  handR.position.y = -0.92;
  armR.add(armRMesh, handR);
  armR.rotation.z = -0.14;
  g.add(armR);

  // Tall sculpted head, neat hair cap, 3D eyes, nose & iconic round spectacles
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 16), skinMat);
  head.scale.set(0.94, 1.12, 0.94);
  head.position.set(0, 3.26, 0); head.castShadow = true; g.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.43, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.48), hairMat);
  hair.position.set(0, 3.36, 0.04); g.add(hair);

  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), skinMat);
    ear.scale.set(0.55, 1, 0.7);
    ear.position.set(sx * 0.4, 3.24, 0.02);
    const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), eyeWhiteMat);
    eyeW.position.set(sx * 0.14, 3.28, -0.37);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), pupilMat);
    pupil.position.set(sx * 0.14, 3.28, -0.43);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.02, 8, 16), glassFrameMat);
    rim.position.set(sx * 0.14, 3.28, -0.44);
    g.add(ear, eyeW, pupil, rim);
  }
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.025, 0.02), glassFrameMat);
  bridge.position.set(0, 3.28, -0.44);
  g.add(bridge);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), skinMat);
  nose.scale.set(0.85, 1.1, 1.2);
  nose.position.set(0, 3.19, -0.44);
  g.add(nose);

  const label = makeToonLabel("Patlu", "पतलू • आइडिया मास्टर", "#ca8a04");
  label.position.set(0, 4.55, 0);
  g.add(label);

  g.userData = { armL, armR, legL, legR, name: "Patlu" };
  return g;
}

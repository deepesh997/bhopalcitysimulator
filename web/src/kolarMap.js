// Kolar Road (Bhopal) 3D District Builder
// Features: 6-lane Kolar Main Road with green median & overhead bilingual gantries,
// Bima Kunj roundabout, Lalita Nagar market, Kolar Supermarket Plaza, Kolar Hospital,
// Police Chowki, Petrol Pump, residential colonies, chai/poha stalls, Neem trees & Kolar hills.

import * as THREE from "three";
import { createAsphaltTexture, createCurbTexture, createGrassTexture, createBuildingFacade, createTextTexture } from "./textures.js";

function makeBox(w, h, d, colorOrMat, opts = {}) {
  const mat = colorOrMat instanceof THREE.Material
    ? colorOrMat
    : new THREE.MeshStandardMaterial({ color: colorOrMat, roughness: opts.roughness ?? 0.8, metalness: opts.metalness ?? 0.05 });
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  if (opts.castShadow) m.castShadow = true;
  if (opts.receiveShadow) m.receiveShadow = true;
  return m;
}

function addCollider(colliders, cx, cz, halfX, halfZ, kind = "building") {
  colliders.push({ minX: cx - halfX, maxX: cx + halfX, minZ: cz - halfZ, maxZ: cz + halfZ, kind });
}

function makeRoadStrip(w, d, asphaltMat, y = 0.15) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.3, d), asphaltMat);
  m.position.y = y;
  m.receiveShadow = true;
  return m;
}

function buildSignGantry(textTop, textBot, x, z, rotY = 0) {
  const g = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.35 });
  for (const sx of [-12.5, 12.5]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 9.2, 10), poleMat);
    p.position.set(sx, 4.6, 0);
    p.castShadow = true;
    g.add(p);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(26, 0.55, 0.55), poleMat);
  beam.position.set(0, 8.9, 0);
  g.add(beam);

  const signTex = createTextTexture(textTop, textBot, "#14532d", "#f8fafc", 512, 128);
  const boardMat = new THREE.MeshBasicMaterial({ map: signTex });
  const front = new THREE.Mesh(new THREE.PlaneGeometry(14.5, 3.2), boardMat);
  front.position.set(0, 8.9, 0.35);
  g.add(front);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(14.5, 3.2), boardMat);
  back.position.set(0, 8.9, -0.35);
  back.rotation.y = Math.PI;
  g.add(back);

  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  return g;
}

function buildTree(x, z, scale = 1) {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.92 });
  const paintBand = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8 });
  const redBand = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.85 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 5.2, 8), trunkMat);
  trunk.position.y = 2.6; trunk.castShadow = true; g.add(trunk);
  const wBand = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.44, 1.3, 8), paintBand);
  wBand.position.y = 1.65; g.add(wBand);
  const rBand = new THREE.Mesh(new THREE.CylinderGeometry(0.40, 0.42, 0.45, 8), redBand);
  rBand.position.y = 1.65; g.add(rBand);

  const leafColors = [0x2d6a2e, 0x3b7a35, 0x255a27];
  const lMat = new THREE.MeshStandardMaterial({ color: leafColors[Math.abs(Math.round(x + z)) % leafColors.length], roughness: 0.88 });
  for (const [lx, ly, lz, lr] of [[0, 6.2, 0, 2.7], [1.4, 5.5, 0.9, 1.9], [-1.3, 5.6, -0.8, 2.0], [0.4, 7.2, -0.6, 1.7]]) {
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(lr, 1), lMat);
    crown.position.set(lx, ly, lz);
    crown.castShadow = true;
    g.add(crown);
  }
  g.scale.setScalar(scale);
  g.position.set(x, 0, z);
  return g;
}

function buildApartment(w, h, d, wallHex, trimHex, x, z, colliders) {
  const g = new THREE.Group();
  const facTex = createBuildingFacade(wallHex, Math.max(3, Math.round(h / 4.5)), 4, 0.45);
  const mat = new THREE.MeshStandardMaterial({ map: facTex, roughness: 0.82 });
  const body = makeBox(w, h, d, mat, { castShadow: true, receiveShadow: true });
  body.position.y = h / 2;
  g.add(body);
  // Roof parapet & iconic Indian rooftop water tanks
  const parapet = makeBox(w + 0.5, 0.9, d + 0.5, trimHex, { roughness: 0.85 });
  parapet.position.y = h + 0.45;
  g.add(parapet);
  const tankMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55 });
  for (const tx of [-w * 0.2, w * 0.2]) {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 1.9, 12), tankMat);
    tank.position.set(tx, h + 1.4, -d * 0.15);
    g.add(tank);
  }
  g.position.set(x, 0, z);
  addCollider(colliders, x, z, w / 2 + 0.5, d / 2 + 0.5, "building");
  return g;
}

function buildShopSign(titleEn, titleHi, bgHex, fgHex, w, h, x, y, z, rotY = 0) {
  const tex = createTextTexture(titleEn, titleHi, bgHex, fgHex, 512, 128);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
  m.position.set(x, y, z);
  m.rotation.y = rotY;
  return m;
}

export function buildKolarWorld() {
  const group = new THREE.Group();
  const colliders = [];
  const lampBulbs = [];
  const lampLights = [];
  const roadMeshes = [];

  const grassTex = createGrassTexture();
  grassTex.repeat.set(36, 36);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(520, 520),
    new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.98 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  const asphaltTex = createAsphaltTexture();
  asphaltTex.repeat.set(2, 22);
  const asphaltMainMat = new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.94, metalness: 0.04 });
  const asphaltCrossTex = createAsphaltTexture();
  asphaltCrossTex.repeat.set(16, 2);
  const asphaltCrossMat = new THREE.MeshStandardMaterial({ map: asphaltCrossTex, roughness: 0.94, metalness: 0.04 });
  const curbTex = createCurbTexture();
  curbTex.repeat.set(28, 1);
  const curbMat = new THREE.MeshStandardMaterial({ map: curbTex, roughness: 0.85 });

  // --- 1. 6-Lane Kolar Main Road (North-South spine: x=0, z=-165..165) ---
  const mainRoad = makeRoadStrip(26, 330, asphaltMainMat, 0.15);
  group.add(mainRoad);
  roadMeshes.push(mainRoad);

  // Dashed lane markings along Kolar Main Road
  const dashMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
  for (let z = -155; z <= 155; z += 14) {
    for (const lx of [-6.8, 6.8]) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 6.2), dashMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(lx, 0.32, z);
      group.add(dash);
    }
  }

  // Central green landscaped median dividers (leaving intersection gaps at z=-120, -40, 45)
  const medianSegs = [[-160, -134], [-106, -54], [-26, 31], [59, 155]];
  for (const [z0, z1] of medianSegs) {
    const len = z1 - z0;
    const zc = (z0 + z1) / 2;
    const med = makeBox(1.8, 0.55, len, curbMat, { receiveShadow: true });
    med.position.set(0, 0.38, zc);
    group.add(med);
    const hedge = makeBox(1.15, 0.85, len - 0.8, 0x166534, { castShadow: true, roughness: 0.9 });
    hedge.position.set(0, 0.95, zc);
    group.add(hedge);
    addCollider(colliders, 0, zc, 1.0, len / 2, "median");
  }

  // --- 2. East-West Cross Streets (Sarvdharm z=-120, Lalita/Bima z=-40, Mandakini z=45) ---
  for (const cz of [-120, -40, 45]) {
    const cross = makeRoadStrip(250, 18, asphaltCrossMat, 0.14);
    cross.position.set(0, 0.14, cz);
    group.add(cross);
    roadMeshes.push(cross);
  }
  // West & East Parallel Colony Ring Roads (x=-105, x=105)
  for (const cx of [-105, 105]) {
    const ring = makeRoadStrip(16, 190, asphaltMainMat, 0.14);
    ring.position.set(cx, 0.14, -37.5);
    group.add(ring);
    roadMeshes.push(ring);
  }

  // --- 3. Bima Kunj Central Roundabout Planter (x=0, z=-40) ---
  const rbBase = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 5.2, 0.7, 24), curbMat);
  rbBase.position.set(0, 0.35, -40);
  group.add(rbBase);
  const rbLawn = new THREE.Mesh(new THREE.CylinderGeometry(4.3, 4.3, 0.25, 24), new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.9 }));
  rbLawn.position.set(0, 0.75, -40);
  group.add(rbLawn);
  const rbPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.95, 4.2, 12), new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.6 }));
  rbPillar.position.set(0, 2.8, -40);
  rbPillar.castShadow = true;
  group.add(rbPillar);
  const rbOrb = new THREE.Mesh(new THREE.SphereGeometry(0.95, 16, 12), new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0.45 }));
  rbOrb.position.set(0, 5.2, -40);
  group.add(rbOrb);
  addCollider(colliders, 0, -40, 4.8, 4.8, "roundabout");

  // --- 4. Overhead Bilingual Kolar Road Gantries ---
  group.add(buildSignGantry("KOLAR ROAD • BHOPAL", "कोलार रोड • बीमा कुंज • मंदाकिनी", 0, -14));
  group.add(buildSignGantry("SARVDHARM • NEW MARKET", "सर्वधर्म कॉलोनी • न्यू मार्केट ↑", 0, -96));
  group.add(buildSignGantry("KOLAR DAM • KERWA ROAD", "कोलार डैम • केरवा रोड ↓", 0, 88));

  // --- 5. Iconic Kolar Road Landmarks ---
  // Kolar Supermarket Plaza (East of Bima Kunj: x=46, z=-68)
  const mart = makeBox(38, 13, 24, 0xf8fafc, { castShadow: true, receiveShadow: true, roughness: 0.6 });
  mart.position.set(46, 6.5, -68);
  group.add(mart);
  const martBand = makeBox(38.4, 3.2, 24.4, 0x15803d, { roughness: 0.4 });
  martBand.position.set(46, 11.4, -68);
  group.add(martBand);
  const martGlass = makeBox(24, 5.2, 0.3, new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.12, metalness: 0.7 }));
  martGlass.position.set(46, 3.0, -55.9);
  group.add(martGlass);
  group.add(buildShopSign("KOLAR SUPERMART", "कोलार सुपरमार्केट • पार्किंग", "#14532d", "#facc15", 18, 4.2, 46, 11.4, -55.6));
  addCollider(colliders, 46, -68, 19.5, 12.5, "building");

  // Kolar Hospital & Medical Centre (East of Sarvdharm: x=50, z=-148)
  const hosp = makeBox(36, 16, 22, 0xe2e8f0, { castShadow: true, receiveShadow: true, roughness: 0.65 });
  hosp.position.set(50, 8, -148);
  group.add(hosp);
  const crossMat = new THREE.MeshBasicMaterial({ color: 0xdc2626 });
  const cH = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.3, 0.3), crossMat);
  cH.position.set(50, 12.5, -136.8);
  group.add(cH);
  const cV = new THREE.Mesh(new THREE.BoxGeometry(1.3, 4.2, 0.3), crossMat);
  cV.position.set(50, 12.5, -136.8);
  group.add(cV);
  group.add(buildShopSign("KOLAR HOSPITAL", "कोलार अस्पताल • 24x7 आपातकालीन", "#0c4a6e", "#f8fafc", 18, 3.8, 50, 6.2, -136.8));
  addCollider(colliders, 50, -148, 18.5, 11.5, "building");

  // Kolar Petrol Pump (East side near Mandakini: x=42, z=72)
  const pumpCanopy = makeBox(18, 1.2, 12, 0xdc2626, { castShadow: true, roughness: 0.35 });
  pumpCanopy.position.set(42, 6.4, 72);
  group.add(pumpCanopy);
  const pumpTrim = makeBox(18.4, 0.4, 12.4, 0xf8fafc);
  pumpTrim.position.set(42, 5.8, 72);
  group.add(pumpTrim);
  for (const [px, pz] of [[34.5, 67.5], [49.5, 67.5], [34.5, 76.5], [49.5, 76.5]]) {
    const pil = makeBox(0.85, 6.0, 0.85, 0xe2e8f0, { castShadow: true });
    pil.position.set(px, 3.0, pz);
    group.add(pil);
    addCollider(colliders, px, pz, 0.6, 0.6, "pillar");
  }
  for (const fx of [39, 45]) {
    const disp = makeBox(1.1, 2.2, 0.9, 0x0f172a, { castShadow: true });
    disp.position.set(fx, 1.1, 72);
    group.add(disp);
  }
  group.add(buildShopSign("BHOPAL FUEL • PETROL", "पेट्रोल पंप • डीज़ल / CNG", "#b91c1c", "#fde047", 14, 2.6, 42, 7.6, 65.8));

  // Lalita Nagar Market & Chai/Poha Stalls (West side)
  group.add(buildApartment(26, 15, 18, "#f5ead6", "#9a3412", -34, -76, colliders));
  group.add(buildShopSign("LALITA NAGAR MARKET", "ललिता नगर मार्केट • किराना • पोहा", "#7c2d12", "#fef08a", 16, 3.4, -20.8, 4.5, -76, Math.PI / 2));

  group.add(buildApartment(24, 19, 18, "#e6dfd3", "#334155", -36, -12, colliders));
  group.add(buildApartment(26, 17, 20, "#dbeafe", "#1e3a8a", -36, 16, colliders));
  group.add(buildApartment(28, 22, 20, "#fde8d7", "#7c2d12", 38, 12, colliders));
  group.add(buildApartment(28, 18, 18, "#dcfce7", "#14532d", -38, -148, colliders));
  group.add(buildApartment(24, 16, 18, "#f1f5f9", "#475569", -38, 86, colliders));
  group.add(buildApartment(24, 14, 18, "#fef3c7", "#92400e", 42, 112, colliders));

  // Iconic Kolar Road Chai & Poha Stall with warm lantern
  const stall = makeBox(5.5, 3.4, 3.2, 0x92400e, { castShadow: true });
  stall.position.set(-18.5, 1.7, 3);
  group.add(stall);
  const awning = makeBox(6.2, 0.3, 4.2, 0xdc2626);
  awning.position.set(-18.5, 3.55, 3);
  group.add(awning);
  group.add(buildShopSign("KOLAR CHAI & POHA", "कोलार चाय • पोहा जलेबी", "#7f1d1d", "#fde047", 5.2, 1.4, -15.6, 3.8, 3, Math.PI / 2));
  const chaiLight = new THREE.PointLight(0xffb347, 1.8, 22, 1.6);
  chaiLight.position.set(-15.5, 3.0, 3);
  group.add(chaiLight);
  lampLights.push(chaiLight);
  addCollider(colliders, -18.5, 3, 3.0, 1.8, "stall");

  // --- 6. Streetlamps along Kolar Main Boulevard ---
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.35 });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfff3c4 });
  for (let z = -140; z <= 140; z += 40) {
    if (Math.abs(z + 40) < 12) continue;
    for (const sx of [-15.2, 15.2]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 9.2, 8), poleMat);
      pole.position.set(sx, 4.6, z);
      group.add(pole);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(sx < 0 ? 2.8 : -2.8, 0.18, 0.18), poleMat);
      arm.position.set(sx + (sx < 0 ? 1.4 : -1.4), 9.0, z);
      group.add(arm);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), bulbMat);
      bulb.position.set(sx + (sx < 0 ? 2.6 : -2.6), 8.75, z);
      group.add(bulb);
      lampBulbs.push(bulb);
    }
    const pt = new THREE.PointLight(0xffdf9e, 1.6, 38, 1.5);
    pt.position.set(0, 8.2, z);
    group.add(pt);
    lampLights.push(pt);
  }

  // --- 7. Kolar Road Neem & Avenue Trees ---
  for (let z = -148; z <= 148; z += 26) {
    if (Math.abs(z + 120) < 14 || Math.abs(z + 40) < 14 || Math.abs(z - 45) < 14) continue;
    group.add(buildTree(-17.8, z, 0.95 + (Math.abs(z) % 3) * 0.12));
    group.add(buildTree(17.8, z, 1.0 + (Math.abs(z + 7) % 3) * 0.1));
  }

  // --- 8. Distant Green Kerwa / Kolar Hills on the Southern Horizon ---
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x3b6049, roughness: 0.96 });
  for (const [hx, hz, rx, ry, rz] of [
    [-90, 225, 95, 36, 48],
    [15, 240, 115, 44, 52],
    [125, 220, 90, 32, 46],
  ]) {
    const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), hillMat);
    hill.scale.set(rx, ry, rz);
    hill.position.set(hx, -4, hz);
    group.add(hill);
  }

  return { group, colliders, lampBulbs, lampLights, roadMeshes };
}

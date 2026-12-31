// Big Bhopal Open-World Extension
// Seamlessly extends Upper Lake / VIP Road into a large drivable Bhopal city:
// - East Corridor: New Market -> MP Nagar -> DB City Mall -> Rani Kamlapati Railway Station
// - South Corridor: Kolar Road (Bima Kunj Roundabout, Supermarket, Hospital, Petrol Pump, Mandakini)
// - South-East: Arera Colony & Shahpura Lake
// - West Corridor: Van Vihar National Park Gate & Forest Reserve
// - North-West: Old Bhopal & Taj-ul-Masajid silhouette landmark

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

function addBoxCollider(colliders, cx, cz, hw, hd, kind = "building") {
  colliders.push({ minX: cx - hw, maxX: cx + hw, minZ: cz - hd, maxZ: cz + hd, kind });
}

function makeGantry(titleEn, titleHi, x, z, rotY = 0) {
  const g = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.35 });
  for (const sx of [-11.5, 11.5]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 9.2, 8), poleMat);
    p.position.set(sx, 4.6, 0);
    g.add(p);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(24, 0.5, 0.5), poleMat);
  beam.position.set(0, 8.9, 0);
  g.add(beam);

  const tex = createTextTexture(titleEn, titleHi, "#14532d", "#f8fafc", 512, 128);
  const mat = new THREE.MeshBasicMaterial({ map: tex });
  const f = new THREE.Mesh(new THREE.PlaneGeometry(14, 3.1), mat);
  f.position.set(0, 8.9, 0.32);
  g.add(f);
  const b = new THREE.Mesh(new THREE.PlaneGeometry(14, 3.1), mat);
  b.position.set(0, 8.9, -0.32);
  b.rotation.y = Math.PI;
  g.add(b);
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  return g;
}

function makeSignBoard(titleEn, titleHi, bgHex, fgHex, w, h, x, y, z, rotY = 0) {
  const tex = createTextTexture(titleEn, titleHi, bgHex, fgHex, 512, 128);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
  m.position.set(x, y, z);
  m.rotation.y = rotY;
  return m;
}

function makeQuickTree(x, z, scale = 1, tint = 0x2d6a2e) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.48, 5.0, 7),
    new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.92 })
  );
  trunk.position.y = 2.5;
  g.add(trunk);
  const crown = new THREE.Mesh(
    new THREE.IcosahedronGeometry(2.8, 1),
    new THREE.MeshStandardMaterial({ color: tint, roughness: 0.88 })
  );
  crown.position.y = 6.2;
  crown.castShadow = true;
  g.add(crown);
  g.scale.setScalar(scale);
  g.position.set(x, 0, z);
  return g;
}

export function buildBigBhopalExtension(scene, colliders) {
  const extGroup = new THREE.Group();
  const grassTex = createGrassTexture(48, 48);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(1400, 900),
    new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.98 })
  );
  ground.rotation.x = -Math.PI / 2;
  // Start south of Upper Lake (z >= 0) so Upper Lake water (y = -0.45) & floating flowers are NEVER covered!
  ground.position.set(80, -0.06, 450);
  ground.receiveShadow = true;
  extGroup.add(ground);

  const asphaltNS = createAsphaltTexture(2, 26);
  const asphaltEW = createAsphaltTexture(26, 2);
  const roadMatNS = new THREE.MeshStandardMaterial({ map: asphaltNS, roughness: 0.94, metalness: 0.04 });
  const roadMatEW = new THREE.MeshStandardMaterial({ map: asphaltEW, roughness: 0.94, metalness: 0.04 });
  const curbTex = createCurbTexture(24);
  const curbMat = new THREE.MeshStandardMaterial({ map: curbTex, roughness: 0.85 });
  const dashMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });

  const addRoadEW = (x1, x2, z, width = 22) => {
    const len = x2 - x1;
    const m = new THREE.Mesh(new THREE.BoxGeometry(len, 0.3, width), roadMatEW);
    m.position.set((x1 + x2) / 2, 0.14, z);
    m.receiveShadow = true;
    extGroup.add(m);
    for (let x = x1 + 8; x < x2 - 8; x += 16) {
      const d = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 0.32), dashMat);
      d.rotation.x = -Math.PI / 2;
      d.position.set(x, 0.31, z);
      extGroup.add(d);
    }
  };

  const addRoadNS = (x, z1, z2, width = 22) => {
    const len = z2 - z1;
    const m = new THREE.Mesh(new THREE.BoxGeometry(width, 0.3, len), roadMatNS);
    m.position.set(x, 0.14, (z1 + z2) / 2);
    m.receiveShadow = true;
    extGroup.add(m);
    for (let z = z1 + 8; z < z2 - 8; z += 16) {
      const d = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 6.5), dashMat);
      d.rotation.x = -Math.PI / 2;
      d.position.set(x, 0.31, z);
      extGroup.add(d);
    }
  };

  // --- 1. HUGE INTERCONNECTED BHOPAL HIGHWAY GRID ---
  // Extend East-West road at z=120: Van Vihar (-360) -> Lower Lake (-135) -> Shyamla (135) -> New Market (260) -> MP Nagar (390)
  addRoadEW(-360, -135, 120, 22);
  addRoadEW(135, 405, 120, 22);

  // Main Southern Ring Road at z=260: Van Vihar S (-280) -> Kolar Bima Kunj (0) -> Arera Colony (220) -> Rani Kamlapati (390)
  addRoadEW(-280, 405, 260, 22);

  // Far South Kolar Link at z=380: West (-135) -> Mandakini (0) -> Shahpura (220)
  addRoadEW(-145, 235, 380, 20);

  // North-South Arterials
  addRoadNS(0, 120, 430, 24);      // Kolar Main Road spine!
  addRoadNS(220, 120, 390, 20);    // New Market -> Arera Colony -> Shahpura Lake
  addRoadNS(390, 14, 272, 24);     // MP Nagar -> DB City Mall -> Rani Kamlapati Station
  addRoadEW(135, 405, 14, 22);     // Extended East VIP/Bhopal Jn corridor
  addRoadNS(-260, 110, 272, 20);   // Van Vihar scenic loop road

  // --- 2. OVERHEAD BILINGUAL DIRECTION GANTRIES ---
  extGroup.add(makeGantry("NEW MARKET → MP NAGAR", "न्यू मार्केट → एमपी नगर • डीबी मॉल", 185, 120, Math.PI / 2));
  extGroup.add(makeGantry("KOLAR ROAD • BIMA KUNJ", "कोलार रोड • बीमा कुंज • मंदाकिनी", 0, 168));
  extGroup.add(makeGantry("RANI KAMLAPATI STATION", "रानी कमलापति रेलवे स्टेशन ↓", 390, 195));
  extGroup.add(makeGantry("VAN VIHAR NATIONAL PARK", "वन विहार राष्ट्रीय उद्यान ←", -205, 120, Math.PI / 2));

  // --- 3. NEW MARKET (x=220..265, z=88) ---
  const nmFac = new THREE.MeshStandardMaterial({ map: createBuildingFacade("#f5e6c8", 3, 6, 0.6), roughness: 0.8 });
  const nmBody = makeBox(46, 15, 22, nmFac, { castShadow: true, receiveShadow: true });
  nmBody.position.set(252, 7.5, 86);
  extGroup.add(nmBody);
  const nmTrim = makeBox(47, 2.2, 23, 0x9a3412);
  nmTrim.position.set(252, 15.6, 86);
  extGroup.add(nmTrim);
  extGroup.add(makeSignBoard("NEW MARKET BHOPAL", "न्यू मार्केट • भोपाल", "#7c2d12", "#fef08a", 20, 4.4, 252, 11.2, 97.3));
  addBoxCollider(colliders, 252, 86, 23.5, 11.5);

  // --- 4. MP NAGAR & DB CITY MALL (x=345..445, z=80..155) ---
  const glassTowerMat = new THREE.MeshPhysicalMaterial({ color: 0x1e3a5f, metalness: 0.78, roughness: 0.14, clearcoat: 0.9 });
  const dbMall = makeBox(52, 24, 34, 0xf8fafc, { castShadow: true, receiveShadow: true });
  dbMall.position.set(428, 12, 84);
  extGroup.add(dbMall);
  const dbAtrium = makeBox(32, 21, 35, glassTowerMat);
  dbAtrium.position.set(428, 11.5, 84);
  extGroup.add(dbAtrium);
  extGroup.add(makeSignBoard("DB CITY MALL • MP NAGAR", "डीबी सिटी मॉल • एमपी नगर", "#0f172a", "#facc15", 24, 4.8, 401.5, 14.5, 84, -Math.PI / 2));
  addBoxCollider(colliders, 428, 84, 26.5, 17.5);

  // MP Nagar Zone-1/2 commercial glass office towers
  for (const [tx, tz, tw, th, td, col] of [
    [345, 58, 22, 34, 20, "#cbd5e1"],
    [345, 166, 24, 28, 20, "#e2e8f0"],
    [432, 168, 26, 36, 22, "#dbeafe"],
  ]) {
    const tMat = new THREE.MeshStandardMaterial({ map: createBuildingFacade(col, Math.round(th / 5), 4, 0.55), roughness: 0.65 });
    const tower = makeBox(tw, th, td, tMat, { castShadow: true });
    tower.position.set(tx, th / 2, tz);
    extGroup.add(tower);
    addBoxCollider(colliders, tx, tz, tw / 2 + 0.5, td / 2 + 0.5);
  }

  // --- 5. RANI KAMLAPATI RAILWAY STATION (x=390, z=308) ---
  const stBase = makeBox(62, 14, 26, 0xe2e8f0, { castShadow: true });
  stBase.position.set(390, 7, 308);
  extGroup.add(stBase);
  // Signature curved futuristic silver-glass canopy
  const stShape = new THREE.Shape();
  stShape.moveTo(-32, 0);
  stShape.quadraticCurveTo(0, 12, 32, 0);
  stShape.closePath();
  const stGeo = new THREE.ExtrudeGeometry(stShape, { depth: 30, bevelEnabled: false });
  stGeo.translate(0, 0, -15);
  const stRoof = new THREE.Mesh(stGeo, glassTowerMat);
  stRoof.position.set(390, 14, 308);
  extGroup.add(stRoof);
  extGroup.add(makeSignBoard("RANI KAMLAPATI STATION", "रानी कमलापति रेलवे स्टेशन", "#0c4a6e", "#f8fafc", 28, 4.6, 390, 12, 294.7, Math.PI));
  addBoxCollider(colliders, 390, 308, 31.5, 13.5);

  // --- 6. KOLAR ROAD SOUTH (Bima Kunj Roundabout z=260, Supermarket, Hospital, Petrol Pump) ---
  const rbBase = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.6, 0.7, 24), curbMat);
  rbBase.position.set(0, 0.35, 260);
  extGroup.add(rbBase);
  const rbPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.0, 4.5, 12), new THREE.MeshStandardMaterial({ color: 0xfef3c7 }));
  rbPillar.position.set(0, 2.9, 260);
  extGroup.add(rbPillar);
  const rbOrb = new THREE.Mesh(new THREE.SphereGeometry(1.0, 16, 12), new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0.5 }));
  rbOrb.position.set(0, 5.4, 260);
  extGroup.add(rbOrb);
  addBoxCollider(colliders, 0, 260, 5.2, 5.2);

  // Kolar Supermarket
  const mart = makeBox(38, 13, 22, 0xf8fafc, { castShadow: true });
  mart.position.set(46, 6.5, 224);
  extGroup.add(mart);
  extGroup.add(makeSignBoard("KOLAR SUPERMART", "कोलार सुपरमार्केट", "#14532d", "#facc15", 18, 4.0, 46, 10.5, 212.8, Math.PI));
  addBoxCollider(colliders, 46, 224, 19.5, 11.5);

  // Kolar Hospital
  const hosp = makeBox(34, 16, 22, 0xe2e8f0, { castShadow: true });
  hosp.position.set(-48, 8, 224);
  extGroup.add(hosp);
  extGroup.add(makeSignBoard("KOLAR HOSPITAL • 24x7", "कोलार अस्पताल", "#0c4a6e", "#f8fafc", 18, 4.0, -48, 11.2, 212.8, Math.PI));
  addBoxCollider(colliders, -48, 224, 17.5, 11.5);

  // Kolar Petrol Pump
  const pumpRoof = makeBox(18, 1.2, 12, 0xdc2626, { castShadow: true });
  pumpRoof.position.set(36, 6.4, 326);
  extGroup.add(pumpRoof);
  extGroup.add(makeSignBoard("BHOPAL FUEL • CNG", "पेट्रोल पंप", "#b91c1c", "#fde047", 14, 2.5, 36, 7.6, 319.8, Math.PI));

  // --- 7. SHAHPURA LAKE (x=225, z=320) ---
  const shahpuraMat = new THREE.MeshPhysicalMaterial({ color: 0x0e7490, roughness: 0.16, metalness: 0.15, clearcoat: 0.8 });
  const shahpura = new THREE.Mesh(new THREE.CircleGeometry(54, 32), shahpuraMat);
  shahpura.rotation.x = -Math.PI / 2;
  shahpura.position.set(275, 0.08, 325);
  extGroup.add(shahpura);

  // --- 8. VAN VIHAR NATIONAL PARK GATE & LUSH FOREST (West x=-280..-420) ---
  const gateL = makeBox(4, 12, 4, 0x92400e, { castShadow: true });
  gateL.position.set(-345, 6, 108);
  extGroup.add(gateL);
  const gateR = makeBox(4, 12, 4, 0x92400e, { castShadow: true });
  gateR.position.set(-345, 6, 132);
  extGroup.add(gateR);
  const gateTop = makeBox(5, 3.2, 30, 0x166534, { castShadow: true });
  gateTop.position.set(-345, 12.6, 120);
  extGroup.add(gateTop);
  extGroup.add(makeSignBoard("VAN VIHAR NATIONAL PARK", "वन विहार राष्ट्रीय उद्यान", "#14532d", "#fef08a", 20, 3.2, -342.2, 12.6, 120, Math.PI / 2));

  // Dense lush forest around Van Vihar
  for (let i = 0; i < 42; i++) {
    const tx = -290 - (i % 7) * 26 - ((i * 7) % 11);
    const tz = 45 + Math.floor(i / 7) * 40 + ((i * 5) % 15);
    if (Math.abs(tz - 120) < 18) continue;
    extGroup.add(makeQuickTree(tx, tz, 1.05 + (i % 3) * 0.2, i % 2 === 0 ? 0x22543d : 0x2d6a2e));
  }

  // Avenue trees lining Kolar Road & East Highway
  for (let z = 148; z <= 408; z += 36) {
    if (Math.abs(z - 260) < 22 || Math.abs(z - 380) < 18) continue;
    extGroup.add(makeQuickTree(-17, z, 1.05));
    extGroup.add(makeQuickTree(17, z, 1.05));
  }
  for (let x = 165; x <= 375; x += 38) {
    if (Math.abs(x - 220) < 18) continue;
    extGroup.add(makeQuickTree(x, 102, 1.0));
    extGroup.add(makeQuickTree(x, 138, 1.0));
  }

  // Distant Arera / Kolar hills framing the big open world
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x3b6049, roughness: 0.96 });
  for (const [hx, hz, rx, ry, rz] of [
    [-260, 520, 180, 48, 80],
    [120, 540, 220, 56, 90],
    [520, 320, 140, 46, 180],
  ]) {
    const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), hillMat);
    hill.scale.set(rx, ry, rz);
    hill.position.set(hx, -6, hz);
    extGroup.add(hill);
  }

  scene.add(extGroup);
  return extGroup;
}

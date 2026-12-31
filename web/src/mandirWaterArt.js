// Carved Indian Sandstone Mandir Tower & Floating Upper Lake Flowers (Marigold + Pink Lotus)
// Procedural carved sandstone relief bump/albedo, LatheGeometry temple pillars, stepped Shikhara spire,
// fluted Amalaka crown, golden Kalash, fluttering saffron flag, and animated bobbing lake blossoms.

import * as THREE from "three";
import { createTextTexture } from "./textures.js";

function createCarvedSandstoneTextures() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");

  // Warm Bhopal ochre-pink sandstone base
  ctx.fillStyle = "#d99b66";
  ctx.fillRect(0, 0, 256, 256);

  // Subtle natural stone grain
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = i % 2 === 0 ? "rgba(145, 78, 32, 0.14)" : "rgba(255, 224, 185, 0.14)";
    ctx.fillRect((i * 47) % 256, (i * 83) % 256, 4, 2);
  }

  // Carved horizontal architectural friezes & vertical temple niche reliefs
  ctx.strokeStyle = "rgba(104, 48, 18, 0.55)";
  ctx.lineWidth = 3;
  for (let y = 32; y < 256; y += 64) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke();
    // Lotus-petal carved scallops along frieze
    for (let x = 16; x < 256; x += 32) {
      ctx.beginPath();
      ctx.arc(x, y + 14, 11, 0, Math.PI);
      ctx.stroke();
    }
  }
  for (let x = 0; x < 256; x += 64) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 256); ctx.stroke();
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 3);

  const bump = new THREE.CanvasTexture(c);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(2, 3);

  return { map, bump };
}

export function buildCarvedMandir(x, z, colliders) {
  const g = new THREE.Group();
  const { map, bump } = createCarvedSandstoneTextures();

  const stoneMat = new THREE.MeshStandardMaterial({
    map,
    bumpMap: bump,
    bumpScale: 0.28,
    roughness: 0.78,
    metalness: 0.04,
  });
  const trimStoneMat = new THREE.MeshStandardMaterial({
    color: 0xc27844,
    bumpMap: bump,
    bumpScale: 0.22,
    roughness: 0.76,
  });
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xfbbf24,
    metalness: 0.94,
    roughness: 0.16,
    clearcoat: 0.6,
  });
  const saffronFlagMat = new THREE.MeshPhysicalMaterial({
    color: 0xf97316,
    roughness: 0.42,
    sheen: 0.9,
    sheenColor: 0xfde047,
    side: THREE.DoubleSide,
  });

  // 1. Stepped Sandstone Plinth (Jagati) + Front Steps
  const plinth1 = new THREE.Mesh(new THREE.BoxGeometry(16, 1.4, 16), trimStoneMat);
  plinth1.position.y = 0.7; plinth1.castShadow = true; plinth1.receiveShadow = true;
  g.add(plinth1);
  const plinth2 = new THREE.Mesh(new THREE.BoxGeometry(13.6, 1.2, 13.6), stoneMat);
  plinth2.position.y = 2.0; plinth2.castShadow = true; plinth2.receiveShadow = true;
  g.add(plinth2);

  for (let s = 0; s < 4; s++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.5, 1.4), trimStoneMat);
    step.position.set(0, 0.25 + s * 0.5, -8.5 + s * 0.9);
    g.add(step);
  }

  // 2. Carved LatheGeometry Mandap Pillars (4 corners + inner archway)
  const pillarPts = [
    new THREE.Vector2(0.65, 0),
    new THREE.Vector2(0.65, 0.7),
    new THREE.Vector2(0.45, 1.0),
    new THREE.Vector2(0.42, 3.6),
    new THREE.Vector2(0.54, 4.1),
    new THREE.Vector2(0.38, 4.4),
    new THREE.Vector2(0.62, 4.9),
    new THREE.Vector2(0.62, 5.4),
  ];
  const pillarGeo = new THREE.LatheGeometry(pillarPts, 14);
  for (const [px, pz] of [[-4.6, -4.6], [4.6, -4.6], [-4.6, 4.6], [4.6, 4.6]]) {
    const col = new THREE.Mesh(pillarGeo, stoneMat);
    col.position.set(px, 2.6, pz);
    col.castShadow = true;
    g.add(col);
  }

  // Sanctum Garbhagriha inner room + carved cornice roof
  const sanctum = new THREE.Mesh(new THREE.BoxGeometry(7.2, 5.4, 7.2), stoneMat);
  sanctum.position.set(0, 5.3, 1.1);
  sanctum.castShadow = true;
  g.add(sanctum);

  const eave = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.75, 11.8), trimStoneMat);
  eave.position.y = 8.2;
  eave.castShadow = true;
  g.add(eave);

  // 3. Multi-Tiered Carved Shikhara Spire (Recessed Sandstone Tiers + Corner Ribs)
  const tiers = [
    { w: 8.8, h: 2.4, y: 9.7 },
    { w: 7.1, h: 2.4, y: 12.1 },
    { w: 5.4, h: 2.4, y: 14.5 },
    { w: 3.8, h: 2.3, y: 16.8 },
    { w: 2.4, h: 2.0, y: 18.9 },
  ];
  for (const t of tiers) {
    const tierMesh = new THREE.Mesh(new THREE.BoxGeometry(t.w, t.h, t.w), stoneMat);
    tierMesh.position.y = t.y;
    tierMesh.castShadow = true;
    g.add(tierMesh);
    // Corner carved miniature spirelets (Urushringa reliefs)
    for (const [cx, cz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.65, t.h + 0.3, 0.65), trimStoneMat);
      rib.position.set(cx * (t.w / 2 - 0.12), t.y, cz * (t.w / 2 - 0.12));
      g.add(rib);
    }
  }

  // 4. Fluted Amalaka Stone Disc, Golden Kalash Finial & Saffron Temple Flag (ध्वज)
  const amalaka = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.42, 10, 18), trimStoneMat);
  amalaka.rotation.x = Math.PI / 2;
  amalaka.position.y = 20.35;
  g.add(amalaka);

  const kalashPts = [
    new THREE.Vector2(0.05, 0),
    new THREE.Vector2(0.45, 0.35),
    new THREE.Vector2(0.52, 0.8),
    new THREE.Vector2(0.22, 1.35),
    new THREE.Vector2(0.32, 1.65),
    new THREE.Vector2(0.04, 2.35),
  ];
  const kalash = new THREE.Mesh(new THREE.LatheGeometry(kalashPts, 14), goldMat);
  kalash.position.y = 20.75;
  g.add(kalash);

  const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 3.6, 8), goldMat);
  flagPole.position.set(0.55, 22.2, 0);
  g.add(flagPole);

  const flagShape = new THREE.Shape();
  flagShape.moveTo(0, 0);
  flagShape.lineTo(2.4, 0.65);
  flagShape.lineTo(0, 1.3);
  flagShape.closePath();
  const flag = new THREE.Mesh(new THREE.ShapeGeometry(flagShape), saffronFlagMat);
  flag.position.set(0.55, 22.65, 0);
  g.add(flag);

  // 5. Warm Diya Illumination & Bilingual Mandir Signboard
  const diyaLight = new THREE.PointLight(0xffb347, 2.2, 26, 1.5);
  diyaLight.position.set(0, 4.8, -4.5);
  g.add(diyaLight);

  const signTex = createTextTexture("BHOPAL MANDIR", "श्री राम मंदिर • शुभ दर्शन", "#7c2d12", "#fef08a", 384, 96);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.4), new THREE.MeshBasicMaterial({ map: signTex }));
  sign.position.set(0, 7.2, -5.95);
  sign.rotation.y = Math.PI;
  g.add(sign);

  g.position.set(x, 0, z);
  if (colliders) {
    colliders.push({ minX: x - 8.2, maxX: x + 8.2, minZ: z - 8.2, maxZ: z + 8.2, kind: "building" });
  }
  return { group: g, flag };
}

export function buildFloatingLakeFlowers() {
  const group = new THREE.Group();
  const padMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.72, side: THREE.DoubleSide });
  const lotusMat = new THREE.MeshPhysicalMaterial({
    color: 0xf472b6, roughness: 0.35, sheen: 0.9, sheenColor: 0xfce7f3, clearcoat: 0.25,
  });
  const marigoldMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.75 });
  const centerMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.6 });

  const items = [];
  for (let i = 0; i < 38; i++) {
    const fg = new THREE.Group();
    const isLotus = i % 2 === 0;
    if (isLotus) {
      const pad = new THREE.Mesh(new THREE.CircleGeometry(0.68, 12, 0.2, Math.PI * 1.85), padMat);
      pad.rotation.x = -Math.PI / 2;
      fg.add(pad);
      // Layered lotus petals
      for (let p = 0; p < 6; p++) {
        const ang = (p / 6) * Math.PI * 2;
        const petal = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.42, 6), lotusMat);
        petal.position.set(Math.cos(ang) * 0.16, 0.18, Math.sin(ang) * 0.16);
        petal.rotation.z = -Math.cos(ang) * 0.55;
        petal.rotation.x = Math.sin(ang) * 0.55;
        fg.add(petal);
      }
      const stamen = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), centerMat);
      stamen.position.y = 0.2;
      fg.add(stamen);
    } else {
      // Marigold flower offering
      const bloom = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), marigoldMat);
      bloom.position.y = 0.12;
      fg.add(bloom);
    }

    const fx = -95 + ((i * 37) % 190);
    const fz = -6 - ((i * 19) % 44);
    fg.position.set(fx, -0.34, fz);
    group.add(fg);
    items.push({ mesh: fg, baseX: fx, baseZ: fz, phase: i * 0.73 });
  }

  return {
    group,
    update(elapsedSec) {
      for (const it of items) {
        it.mesh.position.y = -0.34 + Math.sin(elapsedSec * 1.8 + it.phase) * 0.06;
        it.mesh.position.x = it.baseX + Math.sin(elapsedSec * 0.45 + it.phase) * 0.85;
        it.mesh.rotation.y = elapsedSec * 0.25 + it.phase;
      }
    },
  };
}

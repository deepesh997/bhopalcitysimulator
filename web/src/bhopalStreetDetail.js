// Mumbai-Auto-inspired lived-in Indian street architecture & surface storytelling for Bhopal:
// - Varied pastel Bhopal buildings (cream, sage green, terracotta, dusty rose, mustard)
// - Pitched clay-tile roofs, projecting balconies with railings, exterior AC condenser units
// - Hanging laundry lines with colorful kurtas/sarees, window grilles & low compound walls
// - Reflective sky-mirroring asphalt puddles scattered organically along VIP Road & Kolar Road

import * as THREE from "three";
import { createTextTexture } from "./textures.js";

function makePastelHouse({ x, z, w = 13, h = 11, d = 10, wallHex, trimHex, roofType = "pitched", hasLaundry = true, rotY = 0 }) {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: wallHex, roughness: 0.86, metalness: 0.02 });
  const trimMat = new THREE.MeshStandardMaterial({ color: trimHex, roughness: 0.78 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.22, metalness: 0.55 });
  const grilleMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.7 });
  const acMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.55, metalness: 0.15 });
  const roofTileMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.88 });

  // Main facade mass
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  body.position.y = h / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Colored ground plinth & mid-floor cornice band
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.35, 1.1, d + 0.35), trimMat);
  plinth.position.y = 0.55;
  g.add(plinth);
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.45, d + 0.5), trimMat);
  cornice.position.y = Math.min(h - 1.5, 5.2);
  g.add(cornice);

  // Front windows with iron grilles + shutters + AC units
  const floors = Math.max(1, Math.round(h / 4.8));
  const cols = Math.max(2, Math.floor(w / 4.2));
  for (let f = 0; f < floors; f++) {
    const wy = 2.6 + f * 4.5;
    if (wy > h - 1.4) continue;
    for (let c = 0; c < cols; c++) {
      const wx = (c - (cols - 1) / 2) * (w / (cols + 0.35));
      // Window recess + dark glass
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.85, 0.16), glassMat);
      win.position.set(wx, wy, -d / 2 - 0.04);
      g.add(win);
      // Horizontal security grille bars
      for (let b = -0.6; b <= 0.6; b += 0.4) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.06, 0.22), grilleMat);
        bar.position.set(wx, wy + b, -d / 2 - 0.06);
        g.add(bar);
      }
      // Subtle angled chajja (Indian concrete rain overhang)
      const chajja = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.18, 0.72), trimMat);
      chajja.position.set(wx, wy + 1.05, -d / 2 - 0.32);
      g.add(chajja);

      // Exterior AC condenser box on selected upper windows
      if (f >= 1 && (c + f) % 2 === 0) {
        const ac = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.78, 0.56), acMat);
        ac.position.set(wx + 1.15, wy - 0.5, -d / 2 - 0.32);
        ac.castShadow = true;
        g.add(ac);
        const fan = new THREE.Mesh(new THREE.CircleGeometry(0.24, 10), grilleMat);
        fan.position.set(wx + 0.96, wy - 0.5, -d / 2 - 0.61);
        fan.rotation.y = Math.PI;
        g.add(fan);
      }
    }

    // Projecting Indian balcony + vertical railing on upper floor
    if (f === 1 && w >= 10) {
      const bW = Math.min(w - 2.2, 6.2);
      const slab = new THREE.Mesh(new THREE.BoxGeometry(bW, 0.24, 1.45), trimMat);
      slab.position.set(0, wy - 1.25, -d / 2 - 0.72);
      slab.castShadow = true;
      g.add(slab);
      const topRail = new THREE.Mesh(new THREE.BoxGeometry(bW, 0.1, 0.1), grilleMat);
      topRail.position.set(0, wy - 0.15, -d / 2 - 1.38);
      g.add(topRail);
      for (let rx = -bW / 2 + 0.35; rx <= bW / 2 - 0.3; rx += 0.65) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.05, 0.06), grilleMat);
        bar.position.set(rx, wy - 0.68, -d / 2 - 1.38);
        g.add(bar);
      }
      // Colorful hanging laundry line on balcony!
      if (hasLaundry) {
        const rope = new THREE.Mesh(new THREE.BoxGeometry(bW - 0.6, 0.03, 0.03), grilleMat);
        rope.position.set(0, wy + 0.55, -d / 2 - 1.28);
        g.add(rope);
        const clothCols = [0xef4444, 0xfacc15, 0x38bdf8, 0xec4899, 0x22c55e, 0xf8fafc];
        for (let ci = 0; ci < 4; ci++) {
          const cx = -bW * 0.32 + ci * (bW * 0.21);
          const cloth = new THREE.Mesh(
            new THREE.BoxGeometry(0.62, 0.92 + (ci % 2) * 0.22, 0.05),
            new THREE.MeshStandardMaterial({ color: clothCols[(ci + Math.round(Math.abs(x))) % clothCols.length], roughness: 0.92 })
          );
          cloth.position.set(cx, wy + 0.05, -d / 2 - 1.28);
          g.add(cloth);
        }
      }
    }
  }

  // Roof style: pitched clay-tile roof OR flat parapet + water tank
  if (roofType === "pitched") {
    const rShape = new THREE.Shape();
    rShape.moveTo(-w / 2 - 0.6, 0);
    rShape.lineTo(0, 2.35);
    rShape.lineTo(w / 2 + 0.6, 0);
    rShape.closePath();
    const rGeo = new THREE.ExtrudeGeometry(rShape, { depth: d + 1.0, bevelEnabled: false });
    rGeo.translate(0, 0, -(d + 1.0) / 2);
    const roof = new THREE.Mesh(rGeo, roofTileMat);
    roof.position.y = h;
    roof.castShadow = true;
    g.add(roof);
  } else {
    const para = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.85, d + 0.4), trimMat);
    para.position.y = h + 0.42;
    g.add(para);
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 1.55, 12), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 }));
    tank.position.set(w * 0.22, h + 1.45, 0.4);
    g.add(tank);
  }

  // Low front compound wall with vertical gate fence
  const cWall = new THREE.Mesh(new THREE.BoxGeometry(w + 0.8, 1.15, 0.35), trimMat);
  cWall.position.set(0, 0.58, -d / 2 - 2.3);
  g.add(cWall);
  for (let fx = -w / 2; fx <= w / 2; fx += 0.9) {
    const picket = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.95, 0.08), grilleMat);
    picket.position.set(fx, 1.58, -d / 2 - 2.3);
    g.add(picket);
  }

  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  return g;
}

export function buildBhopalStreetEnhancements(scene, colliders) {
  const group = new THREE.Group();

  // --- 1. Lived-In Pastel Indian Neighborhood Houses along VIP Road South & Side Lanes ---
  const houseConfigs = [
    { x: -102, z: 46, w: 14, h: 10.5, d: 10, wallHex: 0xf6e6c2, trimHex: 0x9a3412, roofType: "pitched", hasLaundry: true },
    { x: -82,  z: 48, w: 13, h: 12.2, d: 10, wallHex: 0xd9ead3, trimHex: 0x166534, roofType: "flat",    hasLaundry: true },
    { x: -62,  z: 47, w: 12, h: 9.8,  d: 9,  wallHex: 0xf4cccc, trimHex: 0x991b1b, roofType: "pitched", hasLaundry: false },
    { x: 58,   z: 47, w: 14, h: 11.4, d: 10, wallHex: 0xfde8c8, trimHex: 0xb45309, roofType: "flat",    hasLaundry: true },
    { x: 78,   z: 46, w: 13, h: 10.0, d: 9,  wallHex: 0x86c5a0, trimHex: 0x14532d, roofType: "pitched", hasLaundry: true },
    { x: 98,   z: 48, w: 14, h: 12.5, d: 10, wallHex: 0xfce5cd, trimHex: 0x7c2d12, roofType: "flat",    hasLaundry: true },
  ];
  for (const cfg of houseConfigs) {
    group.add(makePastelHouse(cfg));
    colliders.push({
      minX: cfg.x - cfg.w / 2 - 0.4,
      maxX: cfg.x + cfg.w / 2 + 0.4,
      minZ: cfg.z - cfg.d / 2 - 0.4,
      maxZ: cfg.z + cfg.d / 2 + 0.4,
      kind: "building",
    });
  }

  // --- 2. Reflective Sky-Mirroring Asphalt Puddles (Mumbai Auto signature road feel!) ---
  const puddleMat = new THREE.MeshPhysicalMaterial({
    color: 0x6ea8c4,
    metalness: 0.72,
    roughness: 0.06,
    transparent: true,
    opacity: 0.48,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    depthWrite: false,
  });

  const puddleSpots = [
    // VIP Road puddles catching warm afternoon sky & buildings
    [-58, 9.2, 6.2, 3.0], [-18, 12.2, 5.4, 2.5], [16, 8.8, 7.2, 3.2],
    [52, 18.8, 6.5, 2.8], [94, 10.4, 5.8, 2.7], [-96, 17.5, 6.0, 2.6],
    // Kolar Road boulevard puddles
    [-6.2, 172, 3.1, 6.8], [6.4, 224, 3.0, 5.8], [-5.8, 305, 3.2, 7.2],
    // East New Market / MP Nagar puddles
    [188, 118, 6.4, 3.0], [295, 122, 7.0, 3.2],
  ];
  for (const [px, pz, rx, rz] of puddleSpots) {
    const p = new THREE.Mesh(new THREE.CircleGeometry(1, 20), puddleMat);
    p.rotation.x = -Math.PI / 2;
    p.scale.set(rx, rz, 1);
    p.position.set(px, 0.315, pz);
    group.add(p);
  }

  // --- 3. Classic Floating World-Space Bhopal Pickup Signpost helper (for waiting passengers) ---
  const signpost = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.4 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.6, 8), postMat);
  pole.position.y = 2.3;
  signpost.add(pole);
  const boardMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 1.8),
    new THREE.MeshBasicMaterial({
      map: createTextTexture("Pickup Here", "₹150 • VIP Road", "#181b20", "#facc15", 320, 140),
      side: THREE.DoubleSide,
    })
  );
  boardMesh.position.y = 5.4;
  signpost.add(boardMesh);
  signpost.visible = false;

  scene.add(group);
  scene.add(signpost);

  return {
    group,
    signpost,
    updateSignpost(x, z, titleEn, subText) {
      signpost.position.set(x, 0, z);
      const old = boardMesh.material.map;
      boardMesh.material.map = createTextTexture(titleEn, subText, "#181b20", "#facc15", 320, 140);
      boardMesh.material.needsUpdate = true;
      old?.dispose?.();
      signpost.visible = true;
    },
    hideSignpost() {
      signpost.visible = false;
    },
  };
}

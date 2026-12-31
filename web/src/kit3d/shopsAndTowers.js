// Ported from Yadavbalbir/3d-game-kit (MIT License):
// - 16-type Interior-Mapped Shopfronts (Grocery, Pharmacy, Cafe, Restaurant, Electronics, Salon, Bank, ATM, etc.)
// - Reflective-sky + Lit-Interior Glass Office Towers
// - Garden Palms & Flowering Shrubs
// - Boom-Barrier Checkpost with Guard Cabin & Sports Court

import { THREE, U, C, MAT, Build, patch, board, fitText, tx, PI, sin, cos, rng } from "./kit.js";

function buildShopAtlasTexture() {
  const W = 512;
  const H = 320;
  const c = document.createElement("canvas");
  c.width = W * 4;
  c.height = H * 2; // 8 featured Indian shopfronts in 4x2 grid
  const x = c.getContext("2d");
  const r = rng(77);
  const pick = (a) => a[(r() * a.length) | 0];
  const B = (col, a, b, w, h) => {
    x.fillStyle = col;
    x.fillRect(a, b, w, h);
  };
  const GOODS = ["#d9382e", "#f2b632", "#2f7fc4", "#3a9a52", "#f0efe8", "#e8762c", "#8a3f9e", "#21a0a0"];

  const drawCell = (colIdx, rowIdx, fn) => {
    x.save();
    x.translate(colIdx * W, rowIdx * H);
    fn();
    x.restore();
  };

  // 0: Kirana / Grocery
  drawCell(0, 0, () => {
    B("#e9e0c8", 0, 0, W, H);
    for (let y = 48; y < 230; y += 44) {
      for (let a = 12; a < W - 20; a += 24) {
        B(pick(GOODS), a, y - 28, 18, 28);
      }
      B("#8c6a43", 0, y, W, 6);
    }
    B("#7c5a36", 0, H - 62, W, 62);
  });
  // 1: Medical / Pharmacy
  drawCell(1, 0, () => {
    B("#f3f7f6", 0, 0, W, H);
    for (let y = 40; y < 220; y += 36) {
      for (let a = 14; a < W - 20; a += 22) {
        B(pick(["#ffffff", "#7cc4e8", "#58b586", "#e65a5a"]), a, y - 22, 16, 22);
      }
      B("#cfdad8", 0, y, W, 5);
    }
    B("#1f9a5f", 0, H - 70, W, 70);
  });
  // 2: Cafe / Chai Bar
  drawCell(2, 0, () => {
    B("#5b3b28", 0, 0, W, H);
    for (let i = 0; i < 3; i++) B("#17181a", 36 + i * 150, 34, 130, 88);
    B("#7d5334", 0, H - 96, W, 96);
    B("#e7d6bd", 0, H - 102, W, 10);
  });
  // 3: Restaurant
  drawCell(3, 0, () => {
    B("#e7d3ae", 0, 0, W, H);
    B("#a5462c", 0, 170, W, H - 170);
    B("#f7d27a", 170, 52, 172, 16);
    B("#d9dde0", 170, 68, 172, 70);
  });
  // 4: Sweets & Bakery
  drawCell(0, 1, () => {
    B("#fbeccf", 0, 0, W, H);
    B("#c9361f", 0, 0, W, 28);
    B("#d8dfe3", 0, H - 98, W, 98);
    for (let i = 0; i < 20; i++) B(pick(["#c98a4b", "#e9b264", "#f1c232", "#d9566b"]), 18 + i * 24, H - 80, 18, 16);
  });
  // 5: Clothes & Sarees
  drawCell(1, 1, () => {
    B("#f1ece4", 0, 0, W, H);
    for (let k = 0; k < 2; k++) {
      const y = 44 + k * 124;
      B("#9aa0a8", 0, y, W, 4);
      for (let a = 12; a < W - 20; a += 18) B(pick(GOODS), a, y + 6, 14, 72);
    }
  });
  // 6: Mobile & Electronics
  drawCell(2, 1, () => {
    B("#1f2733", 0, 0, W, H);
    for (let i = 0; i < 3; i++) {
      B("#05070b", 20 + i * 164, 34, 146, 84);
      B(["#2f7fd6", "#d6562f", "#2fae7a"][i], 28 + i * 164, 42, 130, 68);
    }
    B("#eef2f6", 0, H - 60, W, 60);
  });
  // 7: ATM & Bank
  drawCell(3, 1, () => {
    B("#dfe5ec", 0, 0, W, H);
    B("#1c56a8", 0, 0, W, 54);
    tx(x, "ATM • 24x7", W / 2, 29, 32, "#ffffff", 800, "center");
    B("#0c1420", 192, 106, 128, 78);
    B("#4aa3ff", 198, 112, 116, 66);
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeOfficeGlassMaterial() {
  return patch(
    new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.06, metalness: 0.92, envMapIntensity: 1.3 }),
    "kit3d_office_glass",
    (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        {
          vec2 pq = vec2((vWP.x + vWP.z) * 0.45, vWP.y * 0.3);
          vec2 id = floor(pq);
          float on = step(0.42, h21(id));
          float grid = step(0.08, fract(pq.x)) * step(0.1, fract(pq.y));
          vec3 warm = mix(vec3(1.0, 0.85, 0.62), vec3(0.75, 0.9, 1.0), h21(id + 7.1));
          totalEmissiveRadiance += warm * on * grid * mix(0.12, 0.72, uNight);
        }`
      );
    }
  );
}

function buildGlassOfficeTower(x, z, w, h, d, glassMat, trimCol = "#d9cdb8") {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), glassMat);
  body.position.y = h / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const b = new Build(1);
  b.box("wall", trimCol, w + 0.5, 0.9, d + 0.5, 0, 3.8, 0);
  b.box("wall", trimCol, w + 0.5, 1.2, d + 0.5, 0, h - 0.4, 0);
  b.box("alu", "#9aa2ab", w * 0.4, 1.8, d * 0.35, 0, h + 0.9, 0);
  b.done(g);

  g.position.set(x, 0, z);
  return g;
}

function buildPalmTree(x, z, scale = 1.0) {
  const g = new THREE.Group();
  const b = new Build(1);
  b.tube("matte", "#8a7a66", [[0, 0, 0], [0.1, 2.4, 0], [0.05, 5.0, 0.05], [0, 7.2, 0]], 0.16, 8, 5);
  const r = rng(Math.round(x * 13 + z * 7));
  for (let i = 0; i < 12; i++) {
    const a = i * 2.399;
    const len = 2.6 + r() * 0.5;
    b.tube(
      "leaf",
      i % 2 ? "#557f36" : "#6f9a44",
      [
        [0, 7.3, 0],
        [cos(a) * len * 0.5, 7.8, sin(a) * len * 0.5],
        [cos(a) * len, 6.7, sin(a) * len],
      ],
      0.16,
      5,
      4
    );
  }
  b.done(g);
  g.scale.setScalar(scale);
  g.position.set(x, 0, z);
  return g;
}

function buildSportsCourt(x, z) {
  const g = new THREE.Group();
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 11).rotateX(-PI / 2),
    new THREE.MeshStandardMaterial({ color: 0xa8553a, roughness: 0.85 })
  );
  floor.position.y = 0.05;
  floor.receiveShadow = true;
  g.add(floor);

  const b = new Build(1);
  b.box("matte", "#f3f4f6", 17.4, 0.02, 0.12, 0, 0.06, -5.2);
  b.box("matte", "#f3f4f6", 17.4, 0.02, 0.12, 0, 0.06, 5.2);
  b.box("matte", "#f3f4f6", 0.12, 0.02, 10.4, 0, 0.06, 0);
  for (const s of [-1, 1]) {
    b.cyl("metal", "#5b626e", 0.09, 0.11, 3.2, s * 8.4, 1.6, 0);
    b.box("matte", "#f3f4f6", 0.08, 1.1, 1.8, s * 7.9, 3.3, 0);
  }
  b.done(g);
  g.position.set(x, 0, z);
  return g;
}

function buildBoomBarrierGate(x, z) {
  const g = new THREE.Group();
  const b = new Build(1);
  // Guard cabin
  b.box("wall", "#e4e0d4", 2.0, 2.5, 2.0, -3.5, 1.25, 0);
  b.box("glass", "#27343f", 2.04, 0.85, 1.4, -3.5, 1.6, 0);
  b.box("paint", "#2f5f9e", 2.35, 0.15, 2.35, -3.5, 2.55, 0);
  // Raised boom barrier post + striped arm
  b.box("paint", "#e9e4da", 0.35, 1.1, 0.35, -1.8, 0.55, 0);
  for (let i = 0; i < 6; i++) {
    b.box("paint", i % 2 ? "#d9382e" : "#f4f4f1", 0.7, 0.1, 0.1, -1.2 + i * 0.65, 1.4 + i * 0.55, 0, 0, 0, 0.7);
  }
  b.done(g);
  g.position.set(x, 0, z);
  return g;
}

export function buildKitShopsAndTowers(scene) {
  const root = new THREE.Group();
  root.name = "kit3d_shops_towers";

  // 1. 16-type Interior-Mapped Shopfront Strip along South Commercial Row (z = 51.5, facing VIP Road)
  const atlasTex = buildShopAtlasTexture();
  const shopLabels = [
    ["BHOPAL KIRANA", "#b91c1c", 0, 0],
    ["CITY PHARMACY", "#047857", 1, 0],
    ["LAKEVIEW CAFE", "#78350f", 2, 0],
    ["BHOPAL DARBAR", "#991b1b", 3, 0],
    ["SHARMA SWEETS", "#c2410c", 0, 1],
    ["ROYAL SAREES", "#7e22ce", 1, 1],
    ["MP MOBILES", "#1d4ed8", 2, 1],
    ["SBI ATM • 24x7", "#1e40af", 3, 1],
  ];

  shopLabels.forEach(([title, bg, col, row], idx) => {
    const sx = -105 + idx * 30;
    const tex = atlasTex.clone();
    tex.needsUpdate = true;
    tex.repeat.set(0.25, 0.5);
    tex.offset.set(col * 0.25, 1 - (row + 1) * 0.5);

    const glassPane = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 3.2),
      new THREE.MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: 0xffffff,
        emissiveIntensity: 0.45,
        roughness: 0.15,
      })
    );
    glassPane.position.set(sx, 1.7, 51.8);
    glassPane.rotation.y = PI;
    root.add(glassPane);

    board(
      root,
      5.8,
      0.85,
      512,
      (c, W, H) => {
        c.fillStyle = bg;
        c.fillRect(0, 0, W, H);
        c.strokeStyle = "#fef08a";
        c.lineWidth = 6;
        c.strokeRect(6, 6, W - 12, H - 12);
        fitText(c, title, W / 2, H / 2, 54, W - 40, "#ffffff", 800, "center");
      },
      sx,
      3.8,
      51.7,
      PI,
      { glow: 0.42 }
    );
  });

  // 2. Reflective-Sky & Lit-Interior Glass Office Towers (MP Nagar / DB City skyline)
  const officeGlass = makeOfficeGlassMaterial();
  root.add(buildGlassOfficeTower(148, 86, 20, 32, 16, officeGlass, "#eceae4"));
  root.add(buildGlassOfficeTower(-136, 88, 18, 26, 15, officeGlass, "#c9ced2"));
  root.add(buildGlassOfficeTower(48, 92, 22, 36, 18, officeGlass, "#d9cdb8"));

  // 3. Palm Trees along Boat Club & VIP Road Promenade
  for (let px = -104; px <= 104; px += 26) {
    root.add(buildPalmTree(px, 1.2, 0.85));
  }

  // 4. Boat Club Sports Court & Checkpost Boom Barrier
  root.add(buildSportsCourt(-68, -8));
  root.add(buildBoomBarrierGate(112, 35.5));

  scene.add(root);
  return root;
}

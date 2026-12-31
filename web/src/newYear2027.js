// Happy New Year 2027 — Live IST Countdown, 3D Upper Lake Fireworks & Viral WhatsApp/Social Share
// Built for Bhopal City Simulator publicity & New Year celebration.

import * as THREE from "three";

const SHARE_URL = "https://bhopalcitysimulator.vercel.app/";

export function getNewYearCountdownIST() {
  const now = new Date();
  // Target: 2027-01-01 00:00:00 IST (+05:30)
  const targetUtc = Date.UTC(2026, 11, 31, 18, 30, 0);
  const diffMs = targetUtc - now.getTime();
  if (diffMs <= 0) {
    return { isNewYear: true, label: "🎆 HAPPY NEW YEAR 2027!" };
  }
  const totalSec = Math.floor(diffMs / 1000);
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n) => String(n).padStart(2, "0");
  return {
    isNewYear: false,
    label: `🎆 2027 in ${pad(hrs)}:${pad(mins)}:${pad(secs)}`,
  };
}

export function buildNewYearMessage(playerName = "Deepesh", rides = 0, cash = 500) {
  const name = (playerName || "Friend").trim();
  return (
    `🎆 *Happy New Year 2027 from Bhopal!* 🛺\n` +
    `${name} is riding around Upper Lake & VIP Road in *Bhopal City Simulator* (${rides} rides • ₹${cash})!\n` +
    `Play & send your 2027 wish here 👉 ${SHARE_URL}`
  );
}

export function openWhatsAppShare(playerName, rides, cash) {
  const text = encodeURIComponent(buildNewYearMessage(playerName, rides, cash));
  window.open(`https://wa.me/?text=${text}`, "_blank", "noopener,noreferrer");
}

export async function nativeOrCopyShare(playerName, rides, cash) {
  const msg = buildNewYearMessage(playerName, rides, cash);
  if (navigator.share) {
    try {
      await navigator.share({
        title: "Happy New Year 2027 • Bhopal City Simulator",
        text: msg,
        url: SHARE_URL,
      });
      return "shared";
    } catch {
      // Fall through to clipboard
    }
  }
  try {
    await navigator.clipboard.writeText(msg);
    return "copied";
  } catch {
    return "failed";
  }
}

/**
 * Lightweight 3D fireworks particle system over Upper Lake & Boat Club.
 */
export function createFireworksSystem(scene) {
  const MAX_SPARKS = 240;
  const positions = new Float32Array(MAX_SPARKS * 3);
  const colors = new Float32Array(MAX_SPARKS * 3);
  const vel = Array.from({ length: MAX_SPARKS }, () => ({ vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1 }));

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.PointsMaterial({
    size: 1.5,
    vertexColors: true,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.visible = false;
  scene.add(points);

  const PALETTE = [
    new THREE.Color(0xfbbf24), // Gold
    new THREE.Color(0xf43f5e), // Rose
    new THREE.Color(0x38bdf8), // Sky
    new THREE.Color(0x22c55e), // Emerald
    new THREE.Color(0xa855f7), // Violet
  ];

  let burstTimer = 0;
  let cursor = 0;
  let enabled = true;

  function burst(cx, cy, cz) {
    const col = PALETTE[Math.floor(Math.random() * PALETTE.length)];
    const count = 48;
    for (let i = 0; i < count; i++) {
      const idx = (cursor + i) % MAX_SPARKS;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const speed = 10 + Math.random() * 14;
      positions[idx * 3] = cx;
      positions[idx * 3 + 1] = cy;
      positions[idx * 3 + 2] = cz;
      colors[idx * 3] = col.r;
      colors[idx * 3 + 1] = col.g;
      colors[idx * 3 + 2] = col.b;
      vel[idx].vx = Math.sin(phi) * Math.cos(theta) * speed;
      vel[idx].vy = Math.cos(phi) * speed + 4;
      vel[idx].vz = Math.sin(phi) * Math.sin(theta) * speed;
      vel[idx].life = 0;
      vel[idx].maxLife = 1.2 + Math.random() * 0.7;
    }
    cursor = (cursor + count) % MAX_SPARKS;
  }

  return {
    setEnabled(val) {
      enabled = Boolean(val);
      points.visible = enabled;
    },
    isEnabled() {
      return enabled;
    },
    triggerBurst(px = 0, pz = -40) {
      burst(px + (Math.random() - 0.5) * 90, 28 + Math.random() * 20, pz - 45 - Math.random() * 60);
    },
    update(dt, isNight, anchorX = 0, anchorZ = 0) {
      const active = enabled && isNight;
      points.visible = active;
      if (!active) return;

      burstTimer += dt;
      if (burstTimer > 1.35) {
        burstTimer = 0;
        burst(anchorX + (Math.random() - 0.5) * 140, 30 + Math.random() * 22, anchorZ - 55 - Math.random() * 75);
      }

      for (let i = 0; i < MAX_SPARKS; i++) {
        const v = vel[i];
        if (v.life >= v.maxLife) {
          positions[i * 3 + 1] = -999;
          continue;
        }
        v.life += dt;
        v.vy -= 9.5 * dt;
        positions[i * 3] += v.vx * dt;
        positions[i * 3 + 1] += v.vy * dt;
        positions[i * 3 + 2] += v.vz * dt;
      }
      geo.attributes.position.needsUpdate = true;
      geo.attributes.color.needsUpdate = true;
    },
  };
}

/**
 * Festive New Year 2027 Bhopal Decorations:
 * - Grand "WELCOME 2027 • BHOPAL" Arch Gate over VIP Road (high clearance for buses/tankers)
 * - Colorful fairy-light strings & marigold-gold festive pillars along Boat Club & VIP Road
 * - Market celebration bunting flags
 */
export function buildBhopalNewYearDecor(scene) {
  const root = new THREE.Group();
  root.name = "bhopal_new_year_2027_decor";

  const pillarMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.45, metalness: 0.25 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.65,
    roughness: 0.25,
    metalness: 0.6,
  });

  // 1. Grand Welcome 2027 Arch Gate over VIP Road (x = 12, spanning z = 8..34, 9.2m tall clearance)
  const archX = 12;
  for (const az of [7.5, 34.5]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.58, 9.8, 12), pillarMat);
    post.position.set(archX, 4.9, az);
    post.castShadow = true;
    root.add(post);

    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.65, 12, 10), goldMat);
    cap.position.set(archX, 10.1, az);
    root.add(cap);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.85, 28.5), pillarMat);
  beam.position.set(archX, 9.6, 21.0);
  beam.castShadow = true;
  root.add(beam);

  // Banner Canvas: "WELCOME 2027 • नया साल मुबारक • BHOPAL"
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 192;
  const ctx = c.getContext("2d");
  const grad = ctx.createLinearGradient(0, 0, 1024, 0);
  grad.addColorStop(0, "#7c2d12");
  grad.addColorStop(0.5, "#b91c1c");
  grad.addColorStop(1, "#7c2d12");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 192);
  ctx.strokeStyle = "#fbbf24";
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 1008, 176);
  ctx.fillStyle = "#fef08a";
  ctx.font = "900 54px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("🎆 WELCOME 2027 • नया साल मुबारक 🎆", 512, 74);
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 34px system-ui, sans-serif";
  ctx.fillText("BHOPAL CITY SIMULATOR • झीलों की नगरी", 512, 138);

  const bannerTex = new THREE.CanvasTexture(c);
  bannerTex.colorSpace = THREE.SRGBColorSpace;
  const bannerMat = new THREE.MeshStandardMaterial({
    map: bannerTex,
    emissiveMap: bannerTex,
    emissive: 0xffffff,
    emissiveIntensity: 0.75,
    roughness: 0.4,
  });
  for (const [bx, ry] of [
    [archX - 0.58, -Math.PI / 2],
    [archX + 0.58, Math.PI / 2],
  ]) {
    const face = new THREE.Mesh(new THREE.PlaneGeometry(25.5, 1.65), bannerMat);
    face.position.set(bx, 9.6, 21.0);
    face.rotation.y = ry;
    root.add(face);
  }

  // 2. Colorful Festive Fairy-Light Bulbs & Garlands along VIP Road & Markets
  const bulbColors = [0xfbbf24, 0xf43f5e, 0x38bdf8, 0x22c55e, 0xe879f9];
  const bulbMats = bulbColors.map(
    (hex) =>
      new THREE.MeshBasicMaterial({
        color: hex,
      })
  );
  const bulbGeo = new THREE.SphereGeometry(0.18, 8, 8);
  const cordMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });

  // String festive fairy lights along both sidewalks (north lakeside z = 5.5, south market z = 39.5)
  for (const sz of [5.5, 39.5]) {
    for (let sx = -110; sx < 110; sx += 18) {
      // Decorative light pole
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 5.4, 8), cordMat);
      p.position.set(sx, 2.7, sz);
      root.add(p);

      // Glowing bulb cluster at pole top
      const topOrb = new THREE.Mesh(bulbGeo, bulbMats[Math.abs(sx) % bulbMats.length]);
      topOrb.scale.setScalar(1.6);
      topOrb.position.set(sx, 5.5, sz);
      root.add(topOrb);

      // Sagging garland of 7 colorful bulbs to next pole
      for (let k = 1; k <= 7; k++) {
        const t = k / 8;
        const bx = sx + t * 18;
        const by = 5.3 - Math.sin(t * Math.PI) * 0.85;
        const b = new THREE.Mesh(bulbGeo, bulbMats[(k + Math.abs(sx)) % bulbMats.length]);
        b.position.set(bx, by, sz);
        root.add(b);
      }
    }
  }

  // 3. Festive Marigold & Lantern Pillars around Boat Club Fountain & Market
  for (const [lx, lz] of [
    [-20, 2.2],
    [-4, 2.2],
    [-82, 42.5],
    [12, 42.5],
    [60, 42.5],
  ]) {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 2.2, 10), pillarMat);
    base.position.set(lx, 1.1, lz);
    root.add(base);
    const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), goldMat);
    lantern.position.set(lx, 2.55, lz);
    root.add(lantern);
  }

  scene.add(root);
  return root;
}


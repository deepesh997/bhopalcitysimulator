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

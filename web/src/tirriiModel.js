// Photorealistic Bhopal Tirri (E-Rickshaw / टिर्री) — MP 04 ER 2026
// Built with Three.js RoundedBoxGeometry (bevelled edges & smooth normals), 40-lug treaded tyres,
// 6-bolt alloy hubs, steerable front fork pivot, tubular steel roll-cage, deep navy canopy,
// digital dashboard, twin mirrors, wiper, reactive brake lights & automatic headlight SpotLight.

import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { createTextTexture } from "./textures.js";

function makeContactShadow(rx, rz, opacity = 0.4) {
  const m = new THREE.Mesh(
    new THREE.CircleGeometry(1, 24),
    new THREE.MeshBasicMaterial({ color: 0x070b10, transparent: true, opacity, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  m.scale.set(rx, rz, 1);
  m.position.y = 0.03;
  return m;
}

export function buildHeroTirrii() {
  const root = new THREE.Group();
  root.add(makeContactShadow(2.15, 4.1, 0.4));

  // Inner scaled assembly (~2.15x meters -> Bhopal City Simulator world scale)
  const g = new THREE.Group();
  g.scale.setScalar(2.15);
  root.add(g);

  const mat = (color, metalness = 0, roughness = 0.55) =>
    new THREE.MeshStandardMaterial({ color, metalness, roughness, envMapIntensity: 1.15 });

  const blue = new THREE.MeshPhysicalMaterial({
    color: 0x126eae,
    metalness: 0.55,
    roughness: 0.28,
    clearcoat: 0.9,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.35,
  });
  const steel = new THREE.MeshPhysicalMaterial({
    color: 0xaab4ba,
    metalness: 0.9,
    roughness: 0.2,
    clearcoat: 0.45,
    envMapIntensity: 1.35,
  });
  const black = mat(0x191b1c, 0, 0.9);
  const seat = mat(0x25292b, 0, 0.68);
  const roof = new THREE.MeshPhysicalMaterial({
    color: 0x18334a,
    metalness: 0.04,
    roughness: 0.88,
    sheen: 0.65,
    sheenRoughness: 0.6,
    sheenColor: new THREE.Color(0x3b6387),
  });
  const red = new THREE.MeshStandardMaterial({ color: 0x9d1515, emissive: 0xef4444, emissiveIntensity: 1.0, roughness: 0.25 });
  const amber = new THREE.MeshStandardMaterial({ color: 0xf49b16, emissive: 0xf59e0b, emissiveIntensity: 0.75, roughness: 0.25 });
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0xc9e8ed,
    transparent: true,
    opacity: 0.24,
    roughness: 0.08,
    clearcoat: 1.0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  function mesh(geo, m, x, y, z, p = g) {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    o.castShadow = true;
    o.receiveShadow = true;
    p.add(o);
    return o;
  }

  function box(w, h, d, x, y, z, m, rad = 0.04, p = g) {
    return mesh(new RoundedBoxGeometry(w, h, d, 4, rad), m, x, y, z, p);
  }

  function rod(a, b, rad, m, p = g) {
    const A = new THREE.Vector3(...a);
    const B = new THREE.Vector3(...b);
    const v = B.clone().sub(A);
    const o = mesh(new THREE.CylinderGeometry(rad, rad, v.length(), 12), m, ...A.clone().add(B).multiplyScalar(0.5).toArray(), p);
    o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize());
    return o;
  }

  function label(line1, line2, w, h, x, y, z, rot, bg = "#168044", fg = "#ffffff") {
    const t = createTextTexture(line1, line2, bg, fg, 512, 128);
    const o = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t }), x, y, z);
    o.rotation.y = rot;
    return o;
  }

  // --- Bevelled Chassis, Passenger Body, Driver Seat & Ribbed Bench ---
  box(1.3, 0.17, 2.4, 0, 0.52, 0.15, black);
  box(1.36, 0.3, 1.65, 0, 0.73, 0.52, blue, 0.12);
  box(1.32, 0.08, 1.65, 0, 0.91, 0.52, black);
  box(0.94, 0.46, 0.48, 0, 0.82, -0.91, blue, 0.16);
  box(0.75, 0.16, 0.38, 0, 1.04, -0.37, seat, 0.07);
  box(0.76, 0.36, 0.13, 0, 1.23, -0.17, seat, 0.06);
  box(1.23, 0.17, 0.53, 0, 1.02, 0.86, seat, 0.07);
  box(1.23, 0.45, 0.16, 0, 1.28, 1.12, seat, 0.07);
  for (let i = -5; i <= 5; i++) {
    box(0.008, 0.008, 0.45, i * 0.1, 1.108, 0.86, steel, 0.003);
    box(0.008, 0.37, 0.008, i * 0.1, 1.28, 1.032, steel, 0.003);
  }

  // --- Tubular Steel Roll-Cage, Side Steps, Grab Rails & Canopy Roof ---
  for (const x of [-0.65, 0.65]) {
    rod([x, 0.8, -0.83], [x, 2.12, -0.68], 0.025, steel);
    rod([x, 0.85, 1.2], [x, 2.12, 1.2], 0.025, steel);
    rod([x, 0.94, 0.22], [x, 2.12, 0.22], 0.022, steel);
    rod([x, 1.34, 0.24], [x, 1.34, 1.18], 0.025, steel);
    box(0.045, 0.23, 0.8, x, 0.84, 0.65, blue);
    box(0.16, 0.06, 0.5, x, 0.43, 0.0, steel);
    rod([x, 2.12, -0.8], [x, 2.12, 1.25], 0.025, steel);
  }
  box(1.49, 0.15, 2.25, 0, 2.19, 0.19, roof, 0.075);
  for (const x of [-0.72, 0.72]) box(0.04, 0.12, 2.12, x, 2.12, 0.19, roof);

  // --- Windshield, Wiper, Steering Column, Handlebar, Twin Mirrors & Digital Dash ---
  const wind = box(1.19, 0.87, 0.025, 0, 1.65, -0.77, glass, 0.01);
  wind.rotation.x = -0.12;
  rod([-0.56, 1.21, -0.83], [0.56, 1.21, -0.83], 0.024, steel);
  rod([-0.28, 1.23, -0.86], [0.1, 1.69, -0.82], 0.012, black);
  rod([0.1, 1.69, -0.82], [0.29, 1.91, -0.79], 0.016, black);
  rod([0, 0.72, -0.85], [0, 1.28, -0.67], 0.035, steel);
  rod([-0.34, 1.29, -0.65], [0.34, 1.29, -0.65], 0.023, steel);
  for (const x of [-0.32, 0.32]) {
    rod([x - 0.07, 1.29, -0.65], [x + 0.07, 1.29, -0.65], 0.035, black);
    rod([x, 1.29, -0.65], [x * 1.7, 1.63, -0.68], 0.013, steel);
    box(0.19, 0.12, 0.05, x * 1.7, 1.63, -0.68, black);
    box(0.16, 0.09, 0.012, x * 1.7, 1.63, -0.65, steel);
  }
  box(0.27, 0.09, 0.18, 0, 1.33, -0.69, black);
  label("25 km/h", "EV 100%", 0.22, 0.06, 0, 1.38, -0.59, 0, "#17252b", "#d0f6e8");

  // --- Detailed 40-Lug Treaded Tyres & 6-Bolt Rims with Steerable Front Pivot ---
  const wheels = [];
  function wheel(x, z) {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.34, z);
    g.add(pivot);
    const spin = new THREE.Group();
    pivot.add(spin);
    const tire = mesh(new THREE.TorusGeometry(0.25, 0.085, 20, 48), black, 0, 0, 0, spin);
    tire.rotation.y = Math.PI / 2;
    const rim = mesh(new THREE.CylinderGeometry(0.185, 0.185, 0.15, 32), steel, 0, 0, 0, spin);
    rim.rotation.z = Math.PI / 2;
    for (let i = 0; i < 36; i++) {
      const a = (i * Math.PI * 2) / 36;
      const tread = box(0.15, 0.018, 0.045, 0, 0.328 * Math.cos(a), 0.328 * Math.sin(a), black, 0.007, spin);
      tread.rotation.x = a;
    }
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(0.018, 8, 8), black, s * 0.081, 0.12 * Math.cos(a), 0.12 * Math.sin(a), spin);
    }
    wheels.push(spin);
    return pivot;
  }

  const frontPivot = wheel(0, -1.03);
  wheel(-0.69, 0.87);
  wheel(0.69, 0.87);

  // Front mudguard attached to front steering pivot + twin telescopic forks + rear arches/struts
  const fGuard = mesh(new THREE.TorusGeometry(0.365, 0.045, 10, 32, Math.PI), blue, 0, 0, 0, frontPivot);
  fGuard.rotation.y = Math.PI / 2;
  for (const x of [-0.12, 0.12]) rod([x, 0.34, -1.03], [x, 0.88, -0.82], 0.035, steel);
  for (const x of [-0.69, 0.69]) {
    const rGuard = mesh(new THREE.TorusGeometry(0.365, 0.035, 8, 32, Math.PI), blue, x, 0.34, 0.87);
    rGuard.rotation.y = Math.PI / 2;
    rod([x, 0.38, 0.87], [x * 0.83, 0.8, 0.65], 0.035, steel);
  }

  // --- Headlights, Amber Indicators, Tail/Brake Pods, EV Plates & Bilingual Bhopal Header ---
  const lamp = new THREE.MeshStandardMaterial({ color: 0xfff0c8, emissive: 0xffe4ad, emissiveIntensity: 0.9, roughness: 0.2, metalness: 0.1 });
  box(0.38, 0.19, 0.07, 0, 0.98, -1.17, steel);
  box(0.32, 0.14, 0.045, 0, 0.98, -1.215, lamp);
  for (const x of [-0.43, 0.43]) box(0.11, 0.08, 0.06, x, 0.97, -1.13, amber);
  for (const x of [-0.52, 0.52]) {
    box(0.16, 0.12, 0.05, x, 0.82, 1.37, red);
    box(0.16, 0.05, 0.05, x, 0.72, 1.37, amber);
  }
  label("MP 04 ER", "2026", 0.52, 0.15, 0, 0.62, 1.402, 0, "#168044", "#ffffff");
  label("MP 04 ER", "2026", 0.48, 0.14, 0, 0.65, -1.16, Math.PI, "#168044", "#ffffff");
  label("भोपाल", "BHOPAL TIRRI", 0.58, 0.14, 0, 2.18, -0.944, Math.PI, "#17334a", "#f4e7c9");

  const headBeam = new THREE.SpotLight(0xffe8bd, 1.2, 48, 0.45, 0.5);
  headBeam.position.set(0, 0.98, -1.25);
  headBeam.target.position.set(0, 0, -10);
  g.add(headBeam, headBeam.target);

  root.userData = {
    wheels,
    frontPivot,
    headBeam,
    lampMat: lamp,
    brakeMats: [red],
  };
  return root;
}

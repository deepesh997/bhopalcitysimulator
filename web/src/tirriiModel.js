// High-Detail 3D Bhopal Tirrii (E-Rickshaw / टिर्री) — Handcrafted Three.js Hero Vehicle
// Designed with ExtrudeGeometry fenders & cambered canopy, TubeGeometry bent roll-cage & grab rails,
// MeshPhysicalMaterial automotive clearcoat paint, telescopic fork suspension, ribbed vinyl 6-seater
// facing benches, glowing EV dashboard, wiper, side mirrors, marigold garland, luggage rack & LEDs.

import * as THREE from "three";
import { createTextTexture } from "./textures.js";

function makeContactShadow(rx, rz, opacity = 0.38) {
  const m = new THREE.Mesh(
    new THREE.CircleGeometry(1, 24),
    new THREE.MeshBasicMaterial({ color: 0x070b10, transparent: true, opacity, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  m.scale.set(rx, rz, 1);
  m.position.y = 0.04;
  return m;
}

function makeDetailedWheel(radius, width, chromeMat, tireMat, accentMat) {
  const wg = new THREE.Group();

  // Rounded rubber tyre tread using Torus + Cylinder core
  const tread = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 24), tireMat);
  tread.rotation.z = Math.PI / 2;
  tread.castShadow = true;
  wg.add(tread);

  // Sidewall shoulders for realistic plump tyre profile
  for (const sx of [-width * 0.42, width * 0.42]) {
    const sw = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.84, radius * 0.14, 10, 24), tireMat);
    sw.rotation.y = Math.PI / 2;
    sw.position.x = sx;
    wg.add(sw);
  }

  // Deep alloy rim dish & brake hub
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.56, radius * 0.56, width + 0.04, 18), chromeMat);
  rim.rotation.z = Math.PI / 2;
  wg.add(rim);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.22, radius * 0.22, width + 0.1, 14), accentMat);
  hub.rotation.z = Math.PI / 2;
  wg.add(hub);

  // 5 alloy spokes so rotation is visually crisp when driving!
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(width + 0.07, radius * 0.54, radius * 0.09), chromeMat);
    spoke.rotation.x = ang;
    wg.add(spoke);
  }

  return wg;
}

function addNumberPlate(parent, line1, line2, bgHex, fgHex, x, y, z, rotY = 0, scale = 1) {
  const tex = createTextTexture(line1, line2, bgHex, fgHex, 256, 92);
  const p = new THREE.Mesh(new THREE.PlaneGeometry(1.38 * scale, 0.48 * scale), new THREE.MeshBasicMaterial({ map: tex }));
  p.position.set(x, y, z);
  p.rotation.y = rotY;
  parent.add(p);
}

function makeMarigoldGarland(y, z, width = 2.65) {
  const g = new THREE.Group();
  const orangeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.78 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.75 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 });

  const count = 13;
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const fx = (t - 0.5) * width;
    const sag = Math.sin(t * Math.PI) * 0.28;
    const mat = i % 3 === 0 ? yellowMat : orangeMat;
    const flower = new THREE.Mesh(new THREE.DodecahedronGeometry(0.115, 0), mat);
    flower.position.set(fx, y - sag, z);
    g.add(flower);
    if (i === 0 || i === count - 1 || i === Math.floor(count / 2)) {
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.2, 5), leafMat);
      leaf.position.set(fx, y - sag - 0.14, z);
      leaf.rotation.x = Math.PI;
      g.add(leaf);
    }
  }
  return g;
}

export function buildHeroTirrii() {
  const g = new THREE.Group();

  // --- Shared PBR Materials ---
  const tealPaint = new THREE.MeshPhysicalMaterial({
    color: 0x0284c7, metalness: 0.52, roughness: 0.22, clearcoat: 1.0, clearcoatRoughness: 0.06, envMapIntensity: 1.3,
  });
  const deepBlueMat = new THREE.MeshPhysicalMaterial({
    color: 0x0369a1, metalness: 0.45, roughness: 0.26, clearcoat: 0.9, clearcoatRoughness: 0.08,
  });
  const whiteCanopyMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc, metalness: 0.12, roughness: 0.28, clearcoat: 0.55,
  });
  const yellowTrimMat = new THREE.MeshPhysicalMaterial({
    color: 0xf59e0b, metalness: 0.28, roughness: 0.26, clearcoat: 0.85,
  });
  const chromeMat = new THREE.MeshPhysicalMaterial({
    color: 0xe5e7eb, metalness: 1.0, roughness: 0.12, clearcoat: 0.6, envMapIntensity: 1.35,
  });
  const darkSteelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.68, roughness: 0.38 });
  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x14171c, roughness: 0.94, metalness: 0.04 });
  const seatMaroonMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.68, metalness: 0.05 });
  const seatBolsterMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.62, metalness: 0.05 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xcbe8f6, metalness: 0.05, roughness: 0.04, transparent: true, opacity: 0.34, clearcoat: 1.0, clearcoatRoughness: 0.03, side: THREE.DoubleSide,
  });
  const brakeMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.2 });
  const amberMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0.9 });
  const headlightMat = new THREE.MeshStandardMaterial({ color: 0xfff8d6, emissive: 0xfff3b0, emissiveIntensity: 1.8 });
  const reflectRedMat = new THREE.MeshBasicMaterial({ color: 0xe11d48 });
  const reflectWhiteMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });

  g.add(makeContactShadow(2.25, 4.55, 0.4));

  // --- 1. Extended Steel Chassis, Floor Deck, Battery Box & Rear Entry Step ---
  const chassisDeck = new THREE.Mesh(new THREE.BoxGeometry(3.12, 0.24, 7.25), darkSteelMat);
  chassisDeck.position.set(0, 0.72, 0.38);
  chassisDeck.castShadow = true;
  chassisDeck.receiveShadow = true;
  g.add(chassisDeck);

  // Ribbed anti-slip passenger floor mat
  const matBase = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.05, 4.65), rubberMat);
  matBase.position.set(0, 0.86, 1.38);
  g.add(matBase);
  for (let rz = -0.6; rz <= 3.4; rz += 0.48) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.03, 0.08), darkSteelMat);
    rib.position.set(0, 0.89, rz);
    g.add(rib);
  }

  // Rear axle shaft + differential housing under rear deck
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 3.05, 10), darkSteelMat);
  axle.rotation.z = Math.PI / 2;
  axle.position.set(0, 0.58, 2.58);
  g.add(axle);
  const diff = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), darkSteelMat);
  diff.position.set(0, 0.58, 2.58);
  g.add(diff);

  // Rear boarding step + chrome edge lip
  const rearStep = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.12, 0.68), darkSteelMat);
  rearStep.position.set(0, 0.54, 4.18);
  rearStep.castShadow = true;
  g.add(rearStep);
  const stepLip = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.06, 0.08), chromeMat);
  stepLip.position.set(0, 0.56, 4.52);
  g.add(stepLip);

  // 48V EV Battery pack housing under passenger seats (with subtle louvers)
  const battBox = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.52, 2.6), darkSteelMat);
  battBox.position.set(0, 0.92, 1.55);
  g.add(battBox);
  const evBadgeTex = createTextTexture("48V EV", "100% ELECTRIC", "#064e3b", "#6ee7b7", 256, 72);
  const evBadgeMat = new THREE.MeshBasicMaterial({ map: evBadgeTex });
  for (const sx of [-1.59, 1.59]) {
    const b = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.34), evBadgeMat);
    b.position.set(sx, 1.02, -0.35);
    b.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
    g.add(b);
  }

  // --- 2. Sculpted Side Body Panels, Curved Wheel Arches & Reflective Safety Strips ---
  for (const sx of [-1.52, 1.52]) {
    // Main lower side panel
    const sidePanel = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.78, 5.55), tealPaint);
    sidePanel.position.set(sx, 1.22, 1.15);
    sidePanel.castShadow = true;
    sidePanel.receiveShadow = true;
    g.add(sidePanel);

    // Classic yellow commercial stripe + white accent molding
    const stripeY = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.16, 5.58), yellowTrimMat);
    stripeY.position.set(sx, 1.44, 1.15);
    g.add(stripeY);
    const stripeW = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 5.58), whiteCanopyMat);
    stripeW.position.set(sx, 1.3, 1.15);
    g.add(stripeW);

    // Curved rear mudguard arch (ExtrudeGeometry)
    const archShape = new THREE.Shape();
    archShape.absarc(0, 0, 0.76, 0, Math.PI, false);
    archShape.absarc(0, 0, 0.62, Math.PI, 0, true);
    archShape.closePath();
    const archGeo = new THREE.ExtrudeGeometry(archShape, { depth: 0.48, bevelEnabled: false });
    archGeo.center();
    archGeo.rotateY(Math.PI / 2);
    const arch = new THREE.Mesh(archGeo, deepBlueMat);
    arch.position.set(sx > 0 ? 1.5 : -1.5, 0.92, 2.58);
    arch.castShadow = true;
    g.add(arch);

    // Rubber rear mudflap
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.44, 0.05), rubberMat);
    flap.position.set(sx > 0 ? 1.5 : -1.5, 0.42, 3.22);
    g.add(flap);

    // Reflective safety chevron segments
    for (let r = 0; r < 4; r++) {
      const ref = new THREE.Mesh(
        new THREE.BoxGeometry(0.03, 0.09, 0.45),
        r % 2 === 0 ? reflectRedMat : reflectWhiteMat
      );
      ref.position.set(sx + (sx > 0 ? 0.1 : -0.1), 0.98, 0.2 + r * 0.9);
      g.add(ref);
    }
  }

  // --- 3. Spacious 6–8 Seater Facing Padded Benches (Signature Bhopal Tirrii Interior!) ---
  for (const side of [-1, 1]) {
    // Bench seat cushion (long & roomy!)
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.24, 4.45), seatMaroonMat);
    cushion.position.set(side * 1.05, 1.38, 1.42);
    cushion.castShadow = true;
    g.add(cushion);

    // Rounded front bolster roll on bench
    const bolster = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 4.45, 10), seatBolsterMat);
    bolster.rotation.x = Math.PI / 2;
    bolster.position.set(side * 0.68, 1.38, 1.42);
    g.add(bolster);

    // Vertical ribbed padded backrest
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.86, 4.45), seatMaroonMat);
    back.position.set(side * 1.38, 1.9, 1.42);
    g.add(back);
    for (let sz = -0.5; sz <= 3.3; sz += 0.62) {
      const seam = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.82, 0.05), seatBolsterMat);
      seam.position.set(side * 1.37, 1.9, sz);
      g.add(seam);
    }

    // Bent chrome side safety grab rail (TubeGeometry)
    const railCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 1.44, 2.38, -2.6),
      new THREE.Vector3(side * 1.5, 2.38, 0.5),
      new THREE.Vector3(side * 1.46, 2.38, 3.65),
    ]);
    const sideRail = new THREE.Mesh(new THREE.TubeGeometry(railCurve, 16, 0.048, 8, false), chromeMat);
    g.add(sideRail);
  }

  // Contoured Driver Front Bench + Backrest
  const driverSeat = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.24, 0.82), seatMaroonMat);
  driverSeat.position.set(0, 1.48, -1.62);
  g.add(driverSeat);
  const driverBack = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.78, 0.16), seatMaroonMat);
  driverBack.position.set(0, 1.96, -1.16);
  g.add(driverBack);

  // --- 4. Sculpted Front Cowl, Chrome Bull-Bar, Twin Forks & Suspension ---
  const noseShape = new THREE.Shape();
  noseShape.moveTo(-1.15, 0);
  noseShape.quadraticCurveTo(-1.35, 0.9, -1.08, 1.65);
  noseShape.lineTo(1.08, 1.65);
  noseShape.quadraticCurveTo(1.35, 0.9, 1.15, 0);
  noseShape.closePath();
  const noseGeo = new THREE.ExtrudeGeometry(noseShape, { depth: 1.42, bevelEnabled: true, bevelThickness: 0.14, bevelSize: 0.1, bevelSegments: 3 });
  noseGeo.translate(0, 0, -0.71);
  const noseCowl = new THREE.Mesh(noseGeo, tealPaint);
  noseCowl.position.set(0, 0.82, -2.55);
  noseCowl.castShadow = true;
  g.add(noseCowl);

  // Front decorative yellow nose accent band
  const noseBand = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.18, 1.56), yellowTrimMat);
  noseBand.position.set(0, 1.24, -2.55);
  g.add(noseBand);

  // Curved chrome front bull-bar bumper
  const bumperCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.32, 0.92, -3.15),
    new THREE.Vector3(-1.15, 0.92, -3.56),
    new THREE.Vector3(0, 0.92, -3.66),
    new THREE.Vector3(1.15, 0.92, -3.56),
    new THREE.Vector3(1.32, 0.92, -3.15),
  ]);
  const bumper = new THREE.Mesh(new THREE.TubeGeometry(bumperCurve, 20, 0.08, 10, false), chromeMat);
  bumper.castShadow = true;
  g.add(bumper);

  // Twin chrome telescopic front forks + coil springs + curved front mudguard
  for (const fx of [-0.28, 0.28]) {
    const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.65, 10), chromeMat);
    fork.position.set(fx, 1.18, -2.86);
    fork.rotation.x = -0.22;
    g.add(fork);
    // Stacked coil spring rings
    for (let s = 0; s < 5; s++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.022, 6, 12), yellowTrimMat);
      ring.rotation.x = Math.PI / 2 - 0.22;
      ring.position.set(fx, 0.95 + s * 0.11, -2.88 + s * 0.025);
      g.add(ring);
    }
  }
  const fGuardShape = new THREE.Shape();
  fGuardShape.absarc(0, 0, 0.64, 0.15, Math.PI - 0.15, false);
  fGuardShape.absarc(0, 0, 0.56, Math.PI - 0.15, 0.15, true);
  fGuardShape.closePath();
  const fGuardGeo = new THREE.ExtrudeGeometry(fGuardShape, { depth: 0.44, bevelEnabled: false });
  fGuardGeo.center();
  fGuardGeo.rotateY(Math.PI / 2);
  const fGuard = new THREE.Mesh(fGuardGeo, tealPaint);
  fGuard.position.set(0, 0.72, -2.92);
  g.add(fGuard);

  // --- 5. Open Perimeter Windshield Frame, Clear Glass, Wiper, Dashboard, Mirrors & Handlebar ---
  // 4 thin perimeter steel strips so the windshield is 100% SEE-THROUGH (driver visible inside!)
  const wfGroup = new THREE.Group();
  wfGroup.position.set(0, 3.06, -2.96);
  wfGroup.rotation.x = 0.16;
  const barTop = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.14, 0.12), darkSteelMat);
  barTop.position.y = 0.74; wfGroup.add(barTop);
  const barBot = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.14, 0.12), darkSteelMat);
  barBot.position.y = -0.74; wfGroup.add(barBot);
  const barL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.56, 0.12), darkSteelMat);
  barL.position.x = -1.3; wfGroup.add(barL);
  const barR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.56, 0.12), darkSteelMat);
  barR.position.x = 1.3; wfGroup.add(barR);
  const windshield = new THREE.Mesh(new THREE.PlaneGeometry(2.48, 1.36), glassMat);
  windshield.position.z = -0.02;
  wfGroup.add(windshield);
  g.add(wfGroup);

  // Single wiper arm & rubber blade
  const wiperArm = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.92, 0.05), rubberMat);
  wiperArm.position.set(0.22, 2.86, -3.05);
  wiperArm.rotation.z = -0.34;
  g.add(wiperArm);

  // Curved Dashboard + glowing EV digital meter + handlebar
  const dash = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.34, 0.56), darkSteelMat);
  dash.position.set(0, 2.18, -2.42);
  g.add(dash);
  const meterTex = createTextTexture("EV 100%", "00 km/h", "#090d16", "#22d3ee", 128, 64);
  const meter = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.24), new THREE.MeshBasicMaterial({ map: meterTex }));
  meter.position.set(0, 2.32, -2.13);
  meter.rotation.x = -0.45;
  g.add(meter);

  const hBar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.56, 10), chromeMat);
  hBar.rotation.z = Math.PI / 2;
  hBar.position.set(0, 2.36, -2.26);
  g.add(hBar);
  for (const gx of [-0.7, 0.7]) {
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.28, 10), rubberMat);
    grip.rotation.z = Math.PI / 2;
    grip.position.set(gx, 2.36, -2.26);
    g.add(grip);
  }

  // Twin side-view mirrors on chrome stalks
  for (const side of [-1, 1]) {
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.55, 8), chromeMat);
    stalk.position.set(side * 1.48, 2.86, -2.84);
    stalk.rotation.z = side * -0.95;
    g.add(stalk);
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.24), darkSteelMat);
    mirror.position.set(side * 1.72, 3.04, -2.84);
    g.add(mirror);
  }

  // --- 6. 6-Pillar Tubular Roll-Cage, Cambered Canopy Roof, Luggage Rack & Hanging Straps ---
  for (const sx of [-1.46, 1.46]) {
    for (const pz of [-2.76, 0.48, 3.74]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 2.48, 10), darkSteelMat);
      p.position.set(sx, 2.74, pz);
      p.castShadow = true;
      g.add(p);
    }
  }
  // Twin rear entry vertical chrome grab bars
  for (const gx of [-1.22, 1.22]) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 2.0, 8), chromeMat);
    bar.position.set(gx, 2.48, 3.74);
    g.add(bar);
  }

  // Cambered extruded roof canopy + yellow valance skirt + blue trim
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-1.68, 0);
  roofShape.quadraticCurveTo(0, 0.42, 1.68, 0);
  roofShape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: 7.05, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 2 });
  roofGeo.translate(0, 0, -3.525);
  const roof = new THREE.Mesh(roofGeo, whiteCanopyMat);
  roof.position.set(0, 3.92, 0.48);
  roof.castShadow = true;
  g.add(roof);

  const valance = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.16, 7.12), yellowTrimMat);
  valance.position.set(0, 3.88, 0.48);
  g.add(valance);

  // Rooftop chrome luggage carrier rack
  for (const rx of [-1.18, 1.18]) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 5.2, 8), chromeMat);
    rail.rotation.x = Math.PI / 2;
    rail.position.set(rx, 4.38, 0.65);
    g.add(rail);
  }
  for (let cz = -1.7; cz <= 3.0; cz += 0.94) {
    const cross = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 2.38, 8), chromeMat);
    cross.rotation.z = Math.PI / 2;
    cross.position.set(0, 4.38, cz);
    g.add(cross);
  }

  // Ceiling overhead passenger straps
  for (const sz of [0.2, 1.5, 2.8]) {
    for (const sx of [-0.62, 0.62]) {
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.02, 6, 12), yellowTrimMat);
      strap.position.set(sx, 3.68, sz);
      g.add(strap);
    }
  }

  // Warm interior ceiling dome lamp
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff3c4 }));
  dome.position.set(0, 3.86, 1.45);
  g.add(dome);

  // Festive orange/yellow marigold garland draped across front roof edge
  g.add(makeMarigoldGarland(3.84, -3.14, 2.75));

  // --- 7. Bilingual Header Signboards & Green EV Number Plates ---
  const signTex = createTextTexture("BHOPAL TIRRII", "भोपाल टिर्री • 6-सीटर EV", "#0c4a6e", "#facc15", 512, 96);
  const signMat = new THREE.MeshBasicMaterial({ map: signTex });
  const frontSign = new THREE.Mesh(new THREE.PlaneGeometry(2.72, 0.56), signMat);
  frontSign.position.set(0, 4.18, -3.12);
  frontSign.rotation.y = Math.PI;
  g.add(frontSign);
  const rearSign = new THREE.Mesh(new THREE.PlaneGeometry(2.72, 0.56), signMat);
  rearSign.position.set(0, 4.18, 4.08);
  g.add(rearSign);

  addNumberPlate(g, "MP 04 ER", "0812", "#16a34a", "#f8fafc", 0, 1.12, -3.48, Math.PI, 0.92);
  addNumberPlate(g, "MP 04 ER", "0812", "#16a34a", "#f8fafc", 0, 1.12, 4.0, 0, 0.96);

  // --- 8. Headlights, Turn Indicators, Stacked Rear Brake/Turn Pods & Headlight Beam ---
  // Proudly mounted on exterior front face of nose cowl (z ~ -3.45..-3.54)
  const frontGrille = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.62, 0.14), darkSteelMat);
  frontGrille.position.set(0, 1.72, -3.4);
  g.add(frontGrille);
  const hlBezel = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.4, 0.22, 18), chromeMat);
  hlBezel.rotation.x = Math.PI / 2;
  hlBezel.position.set(0, 1.72, -3.45);
  g.add(hlBezel);
  const hlLens = new THREE.Mesh(new THREE.CircleGeometry(0.3, 18), headlightMat);
  hlLens.position.set(0, 1.72, -3.57);
  hlLens.rotation.y = Math.PI;
  g.add(hlLens);

  for (const sx of [-0.96, 0.96]) {
    const fInd = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.16), amberMat);
    fInd.position.set(sx, 1.72, -3.47);
    g.add(fInd);
    // Stacked rear tail-light pod (red brake + amber indicator)
    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.12), darkSteelMat);
    pod.position.set(sx * 1.38, 1.24, 3.92);
    g.add(pod);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.14), brakeMat);
    tl.position.set(sx * 1.38, 1.36, 3.94);
    g.add(tl);
    const rInd = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.14), amberMat);
    rInd.position.set(sx * 1.38, 1.12, 3.94);
    g.add(rInd);
  }

  // Headlight SpotLight + soft volumetric beam cone (synced with real Bhopal IST day/night!)
  const headBeam = new THREE.SpotLight(0xffecc2, 1.0, 48, Math.PI / 5, 0.45);
  headBeam.position.set(0, 1.62, -3.48);
  headBeam.target.position.set(0, 0.2, -20);
  g.add(headBeam);
  g.add(headBeam.target);

  const beamPoolMat = new THREE.MeshBasicMaterial({
    color: 0xfff3b0, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  });
  const beamCone = new THREE.Mesh(new THREE.ConeGeometry(4.2, 14, 18, 1, true), beamPoolMat);
  beamCone.rotation.x = Math.PI / 2;
  beamCone.position.set(0, 1.2, -10.5);
  g.add(beamCone);

  // --- 9. Grounded Detailed 3-Wheel Configuration ---
  const wF = makeDetailedWheel(0.52, 0.36, chromeMat, rubberMat, yellowTrimMat);
  wF.position.set(0, 0.52, -2.92);
  const wRL = makeDetailedWheel(0.58, 0.44, chromeMat, rubberMat, deepBlueMat);
  wRL.position.set(-1.5, 0.58, 2.58);
  const wRR = makeDetailedWheel(0.58, 0.44, chromeMat, rubberMat, deepBlueMat);
  wRR.position.set(1.5, 0.58, 2.58);
  g.add(wF, wRL, wRR);

  g.userData.wheels = [wF, wRL, wRR];
  g.userData.headBeam = headBeam;
  g.userData.beamPoolMat = beamPoolMat;
  g.userData.brakeMats = [brakeMat];
  return g;
}

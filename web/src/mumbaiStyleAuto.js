// Mumbai-Auto-inspired Classic Indian Bajaj RE Auto-Rickshaw (भोपाल ऑटो)
// Compact, sleek proportions: matte black soft-top curved canopy with clear rounded rear window,
// saffron-yellow beltline with Hindi/English bumper quotes, satin black lower engine cover,
// dual red/amber tail-light pods, chrome rear tubular bumper, hanging tricolor tassels (लटकन),
// golden MP 04 TA 1234 plate, steerable front wheel, and visible driver + passenger interior.

import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { createTextTexture } from "./textures.js";

function makeContactShadow(rx, rz, opacity = 0.42) {
  const m = new THREE.Mesh(
    new THREE.CircleGeometry(1, 24),
    new THREE.MeshBasicMaterial({ color: 0x070b10, transparent: true, opacity, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  m.scale.set(rx, rz, 1);
  m.position.y = 0.03;
  return m;
}

export function buildMumbaiStyleAuto() {
  const root = new THREE.Group();
  root.add(makeContactShadow(1.65, 2.75, 0.42));

  // Inner assembly scaled ~1.88x so it sits at exact Bhopal world scale
  const g = new THREE.Group();
  g.scale.setScalar(1.88);
  root.add(g);

  // Authentic Mumbai-Auto palette: Saffron-Yellow + Satin Black + Matte Black Soft-Top Canopy
  const yellowMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4b41a,
    metalness: 0.25,
    roughness: 0.3,
    clearcoat: 0.85,
    clearcoatRoughness: 0.1,
  });
  const blackBodyMat = new THREE.MeshPhysicalMaterial({
    color: 0x18181b,
    metalness: 0.28,
    roughness: 0.36,
    clearcoat: 0.7,
  });
  const canopyMat = new THREE.MeshPhysicalMaterial({
    color: 0x22201e,
    roughness: 0.9,
    metalness: 0.04,
    sheen: 0.5,
    sheenRoughness: 0.75,
    sheenColor: new THREE.Color(0x4a4540),
  });
  const chromeMat = new THREE.MeshPhysicalMaterial({
    color: 0xe5e7eb,
    metalness: 0.95,
    roughness: 0.16,
    clearcoat: 0.5,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x141619, roughness: 0.92 });
  const seatRedMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.72 });
  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x111214, roughness: 0.9 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xdbeafe,
    transparent: true,
    opacity: 0.22,
    roughness: 0.06,
    clearcoat: 1.0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const brakeMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.2 });
  const amberMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0.85 });
  const lampMat = new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffe49e, emissiveIntensity: 1.2 });

  function mesh(geo, m, x, y, z, p = g) {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    o.castShadow = true;
    o.receiveShadow = true;
    p.add(o);
    return o;
  }

  function rbox(w, h, d, x, y, z, m, rad = 0.05, p = g) {
    return mesh(new RoundedBoxGeometry(w, h, d, 4, rad), m, x, y, z, p);
  }

  function rod(a, b, r, m, p = g) {
    const A = new THREE.Vector3(...a);
    const B = new THREE.Vector3(...b);
    const v = B.clone().sub(A);
    const o = mesh(new THREE.CylinderGeometry(r, r, v.length(), 10), m, ...A.clone().add(B).multiplyScalar(0.5).toArray(), p);
    o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize());
    return o;
  }

  // --- 1. Lower Chassis, Floorboard, Black Engine Skirt & Saffron-Yellow Beltline ---
  rbox(1.18, 0.14, 2.25, 0, 0.36, 0.06, blackBodyMat, 0.05);
  // Satin black lower rear engine compartment
  rbox(1.22, 0.42, 0.72, 0, 0.54, 0.82, blackBodyMat, 0.08);
  // Saffron-yellow upper beltline wrapping rear & sides
  rbox(1.24, 0.24, 0.74, 0, 0.84, 0.82, yellowMat, 0.06);
  // Side lower skirts (left/right, open doorway ahead of rear seat)
  for (const sx of [-0.57, 0.57]) {
    rbox(0.08, 0.36, 0.85, sx, 0.58, 0.55, blackBodyMat, 0.03);
    rbox(0.09, 0.2, 0.85, sx, 0.84, 0.55, yellowMat, 0.03);
  }

  // --- 2. Sculpted Rounded Front Cowl (Saffron-Yellow & Black) ---
  rbox(0.96, 0.52, 0.58, 0, 0.62, -0.92, yellowMat, 0.18);
  rbox(0.88, 0.26, 0.54, 0, 0.4, -0.94, blackBodyMat, 0.12);
  // Front windshield frame & clear laminated glass + wiper
  rod([-0.46, 0.88, -0.84], [-0.42, 1.56, -0.68], 0.022, rubberMat);
  rod([0.46, 0.88, -0.84], [0.42, 1.56, -0.68], 0.022, rubberMat);
  rod([-0.42, 1.56, -0.68], [0.42, 1.56, -0.68], 0.022, rubberMat);
  const wind = mesh(new THREE.PlaneGeometry(0.84, 0.68), glassMat, 0, 1.22, -0.77);
  wind.rotation.x = -0.22;
  const wiperPivot = new THREE.Group();
  wiperPivot.position.set(0, 0.92, -0.84);
  const wiperBlade = mesh(new THREE.BoxGeometry(0.025, 0.46, 0.02), rubberMat, 0, 0.23, 0, wiperPivot);
  wiperBlade.rotation.z = -0.35;
  g.add(wiperPivot);

  // --- 3. Classic Curved Matte-Black Soft-Top Canopy (Open Rear Window Frame!) ---
  // Left & right curved roof pillars + arched top canopy
  for (const sx of [-0.54, 0.54]) {
    rod([sx, 0.94, 1.12], [sx * 0.92, 1.56, 1.06], 0.025, canopyMat);
    rod([sx, 0.94, 0.22], [sx * 0.92, 1.58, 0.22], 0.022, canopyMat);
    // Side canopy curtain wing
    rbox(0.07, 0.62, 0.98, sx * 0.96, 1.26, 0.66, canopyMat, 0.03);
  }
  // Curved arched canopy roof spanning from front windshield to rear window top
  rbox(1.14, 0.14, 1.82, 0, 1.6, 0.2, canopyMat, 0.07);
  rbox(1.04, 0.08, 1.72, 0, 1.66, 0.2, canopyMat, 0.04);

  // Rear canopy back panel with LARGE CLEAR REAR WINDOW (so driver is visible from behind!)
  // Top header strip, bottom sill strip, left/right pillars around open window
  rbox(1.1, 0.14, 0.08, 0, 1.5, 1.08, canopyMat, 0.03);
  rbox(1.14, 0.14, 0.08, 0, 0.99, 1.12, canopyMat, 0.03);
  rbox(0.18, 0.5, 0.08, -0.47, 1.25, 1.1, canopyMat, 0.03);
  rbox(0.18, 0.5, 0.08, 0.47, 1.25, 1.1, canopyMat, 0.03);
  // Subtle rubber gasket frame + clear glass pane
  mesh(new THREE.PlaneGeometry(0.74, 0.38), glassMat, 0, 1.25, 1.11);

  // --- 4. Interior: Red Driver Seat, Rear Passenger Bench & Handlebar ---
  rbox(0.46, 0.12, 0.36, 0, 0.68, -0.28, seatRedMat, 0.05);
  rbox(0.44, 0.28, 0.1, 0, 0.84, -0.1, seatRedMat, 0.04);
  rbox(1.02, 0.14, 0.42, 0, 0.72, 0.62, seatRedMat, 0.05);
  rbox(1.02, 0.34, 0.12, 0, 0.95, 0.82, seatRedMat, 0.05);
  rod([-0.32, 0.98, -0.62], [0.32, 0.98, -0.62], 0.02, chromeMat);
  for (const sx of [-0.3, 0.3]) {
    rod([sx, 0.98, -0.62], [sx * 1.65, 1.26, -0.66], 0.012, chromeMat);
    rbox(0.14, 0.09, 0.04, sx * 1.65, 1.26, -0.66, blackBodyMat, 0.02);
  }

  // --- 5. Mumbai-Auto Signature Rear Details: Quotes, MP 04 Plate, Tail Pods, Chrome Bumper & Tassels ---
  // Yellow beltline Hindi/English quote
  const topQuoteTex = createTextTexture("झीलों की नगरी • भोपाल", "SLOW IS ALSO A SPEED", "#f4b41a", "#7c2d12", 512, 96);
  mesh(new THREE.PlaneGeometry(1.06, 0.18), new THREE.MeshBasicMaterial({ map: topQuoteTex }), 0, 0.84, 1.195);

  // Lower black bumper quote + golden MP 04 TA 1234 plate on right
  const botQuoteTex = createTextTexture("भोपाल ऑटो", "सावधान • दूरी बनाए रखें", "#18181b", "#f4b41a", 320, 96);
  mesh(new THREE.PlaneGeometry(0.54, 0.18), new THREE.MeshBasicMaterial({ map: botQuoteTex }), -0.22, 0.56, 1.185);
  const plateTex = createTextTexture("MP 04", "TA 1234", "#facc15", "#111827", 256, 112);
  mesh(new THREE.PlaneGeometry(0.36, 0.16), new THREE.MeshBasicMaterial({ map: plateTex }), 0.28, 0.56, 1.185);

  // Dual recessed red/amber tail-light pods
  const brakeMats = [brakeMat];
  for (const sx of [-0.48, 0.48]) {
    rbox(0.16, 0.16, 0.04, sx, 0.68, 1.18, blackBodyMat, 0.02);
    rbox(0.12, 0.07, 0.05, sx, 0.72, 1.185, brakeMat, 0.015);
    rbox(0.12, 0.05, 0.05, sx, 0.64, 1.185, amberMat, 0.015);
  }

  // Curved chrome rear tubular bumper
  rod([-0.58, 0.34, 1.2], [0.58, 0.34, 1.2], 0.026, chromeMat);
  for (const sx of [-0.54, 0.54]) rod([sx, 0.34, 1.05], [sx, 0.34, 1.2], 0.024, chromeMat);

  // Hanging colorful rear tassels (लटकन) on both sides
  const tasselCols = [0xf97316, 0xf8fafc, 0x15803d, 0xfacc15];
  for (const sx of [-0.62, 0.62]) {
    tasselCols.forEach((col, idx) => {
      const bead = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 6), new THREE.MeshStandardMaterial({ color: col, roughness: 0.7 }));
      bead.position.set(sx, 0.78 - idx * 0.09, 1.16);
      g.add(bead);
    });
  }

  // Front chrome-ringed round headlight + amber indicators
  mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.08, 16), chromeMat, 0, 0.68, -1.2).rotation.x = Math.PI / 2;
  const hlLens = mesh(new THREE.CircleGeometry(0.11, 16), lampMat, 0, 0.68, -1.245);
  hlLens.rotation.y = Math.PI;
  for (const sx of [-0.34, 0.34]) rbox(0.1, 0.07, 0.06, sx, 0.68, -1.16, amberMat, 0.02);

  // --- 6. Three Detailed Treaded Wheels with Steerable Front Pivot & Mudguard ---
  const wheels = [];
  function makeAutoWheel(wx, wz) {
    const pivot = new THREE.Group();
    pivot.position.set(wx, 0.28, wz);
    g.add(pivot);
    const spin = new THREE.Group();
    pivot.add(spin);
    const tire = mesh(new THREE.TorusGeometry(0.2, 0.075, 16, 36), tireMat, 0, 0, 0, spin);
    tire.rotation.y = Math.PI / 2;
    const rim = mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.13, 24), chromeMat, 0, 0, 0, spin);
    rim.rotation.z = Math.PI / 2;
    for (let i = 0; i < 28; i++) {
      const a = (i * Math.PI * 2) / 28;
      const lug = rbox(0.13, 0.015, 0.036, 0, 0.27 * Math.cos(a), 0.27 * Math.sin(a), tireMat, 0.005, spin);
      lug.rotation.x = a;
    }
    wheels.push(spin);
    return pivot;
  }

  const frontPivot = makeAutoWheel(0, -0.96);
  makeAutoWheel(-0.56, 0.78);
  makeAutoWheel(0.56, 0.78);

  const fGuard = mesh(new THREE.TorusGeometry(0.3, 0.04, 8, 24, Math.PI), yellowMat, 0, 0, 0, frontPivot);
  fGuard.rotation.y = Math.PI / 2;

  // Headlight SpotLight beam
  const headBeam = new THREE.SpotLight(0xffe8bd, 1.4, 48, 0.45, 0.5);
  headBeam.position.set(0, 0.68, -1.26);
  headBeam.target.position.set(0, 0, -10);
  g.add(headBeam, headBeam.target);

  root.userData = {
    wheels,
    frontPivot,
    wiperPivot,
    headBeam,
    lampMat,
    brakeMats,
  };
  return root;
}

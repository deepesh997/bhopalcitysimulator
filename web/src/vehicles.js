// Complete sculpted Indian Vehicle Fleet for Bhopal City Simulator.
// Each vehicle has realistic proportions, contact shadow, lights, rotating wheels,
// and distinct physical handling (speed, acceleration, braking, lean, turning radius, camera).

import * as THREE from "three";
import { createTextTexture } from "./textures.js";
import { loadDracoGlb } from "./assetLoader.js";

const texLoader = new THREE.TextureLoader();

function makeShadow(rx, rz, opacity = 0.34) {
  const m = new THREE.Mesh(
    new THREE.CircleGeometry(1, 20),
    new THREE.MeshBasicMaterial({ color: 0x0b1016, transparent: true, opacity, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  m.scale.set(rx, rz, 1);
  m.position.y = 0.04;
  return m;
}

function makeWheel(radius, width, chromeMat, tireMat) {
  const g = new THREE.Group();
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 20), tireMat);
  tire.rotation.z = Math.PI / 2;
  tire.castShadow = true;
  g.add(tire);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.52, radius * 0.52, width + 0.04, 14), chromeMat);
  rim.rotation.z = Math.PI / 2;
  g.add(rim);
  return g;
}

function addPlate(parent, textTop, textBot, bgHex, fgHex, y, z, rotY = 0) {
  const tex = createTextTexture(textTop, textBot, bgHex, fgHex, 256, 96);
  const p = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 0.45), new THREE.MeshBasicMaterial({ map: tex }));
  p.position.set(0, y, z);
  p.rotation.y = rotY;
  parent.add(p);
}

export const VEHICLE_SPECS = [
  {
    id: "auto",
    nameEn: "Auto-Rickshaw",
    nameHi: "ऑटो-रिक्शा",
    plate: "MP 04 TA 1234",
    badge: "3-Wheeler • Commercial",
    maxSpeed: 38,     // ~57 km/h display
    reverseMax: 14,
    accel: 32,
    brake: 42,
    turnRate: 2.35,
    leanMax: 0.075,
    bounceAmp: 0.04,
    colRadius: 2.5,
    camBack: 15.5,
    camHeight: 8.6,
    driverY: 3.12,
    driverZ: 0.92,
    fuelRate: 0.22,
    speedScale: 1.5,
    baseFreq: 48,
  },
  {
    id: "scooter",
    nameEn: "Scooter",
    nameHi: "स्कूटर",
    plate: "MP 04 SC 4021",
    badge: "2-Wheeler • Nimble City",
    maxSpeed: 44,     // ~68 km/h display
    reverseMax: 8,
    accel: 38,
    brake: 46,
    turnRate: 2.85,
    leanMax: 0.24,
    bounceAmp: 0.025,
    colRadius: 1.7,
    camBack: 12.5,
    camHeight: 7.2,
    driverY: 2.85,
    driverZ: 0.2,
    fuelRate: 0.14,
    speedScale: 1.55,
    baseFreq: 68,
  },
  {
    id: "bike",
    nameEn: "Motorcycle",
    nameHi: "मोटरसाइकिल",
    plate: "MP 04 BK 7718",
    badge: "2-Wheeler • Sport Commuter",
    maxSpeed: 60,     // ~98 km/h display
    reverseMax: 8,
    accel: 54,
    brake: 56,
    turnRate: 2.65,
    leanMax: 0.3,
    bounceAmp: 0.022,
    colRadius: 1.8,
    camBack: 13.0,
    camHeight: 7.4,
    driverY: 2.9,
    driverZ: 0.0,
    fuelRate: 0.18,
    speedScale: 1.63,
    baseFreq: 76,
  },
  {
    id: "hatchback",
    nameEn: "Hatchback Car",
    nameHi: "हैचबैक कार",
    plate: "MP 04 CX 3190",
    badge: "4-Wheeler • Balanced Grip",
    maxSpeed: 68,     // ~112 km/h display
    reverseMax: 18,
    accel: 42,
    brake: 52,
    turnRate: 1.95,
    leanMax: 0.055,
    bounceAmp: 0.015,
    colRadius: 2.9,
    camBack: 16.5,
    camHeight: 8.6,
    driverY: 2.6,
    driverZ: 0.1,
    fuelRate: 0.28,
    speedScale: 1.65,
    baseFreq: 42,
  },
  {
    id: "suv",
    nameEn: "Bhopal SUV",
    nameHi: "एसयूवी",
    plate: "MP 04 SV 9001",
    badge: "4-Wheeler • Heavy Cruiser",
    maxSpeed: 74,     // ~124 km/h display
    reverseMax: 18,
    accel: 38,
    brake: 48,
    turnRate: 1.72,
    leanMax: 0.085,
    bounceAmp: 0.02,
    colRadius: 3.3,
    camBack: 19.0,
    camHeight: 10.2,
    driverY: 3.25,
    driverZ: -0.1,
    fuelRate: 0.36,
    speedScale: 1.68,
    baseFreq: 36,
  },
  {
    id: "bus",
    nameEn: "City Bus (BCLL)",
    nameHi: "सिटी बस",
    plate: "MP 04 BS 0108",
    badge: "Transit • Heavy Air-Brake",
    maxSpeed: 48,     // ~74 km/h display
    reverseMax: 12,
    accel: 22,
    brake: 32,
    turnRate: 1.25,
    leanMax: 0.045,
    bounceAmp: 0.018,
    colRadius: 4.5,
    camBack: 25.0,
    camHeight: 12.6,
    driverY: 3.7,
    driverZ: -3.2,
    fuelRate: 0.45,
    speedScale: 1.54,
    baseFreq: 28,
  },
  {
    id: "ferrari",
    nameEn: "Sports Car (458)",
    nameHi: "स्पोर्ट्स कार",
    plate: "MP 04 SP 0458",
    badge: "Supercar • 3D GLB Clearcoat",
    maxSpeed: 96,     // ~168 km/h display
    reverseMax: 24,
    accel: 68,
    brake: 74,
    turnRate: 2.15,
    leanMax: 0.032,
    bounceAmp: 0.01,
    colRadius: 3.2,
    camBack: 17.5,
    camHeight: 7.8,
    driverY: 2.15,
    driverZ: 0.15,
    fuelRate: 0.42,
    speedScale: 1.75,
    baseFreq: 56,
  },
];

export function getVehicleSpec(id) {
  return VEHICLE_SPECS.find((v) => v.id === id) || VEHICLE_SPECS[0];
}

export function buildVehicleMesh(id, autoFactory) {
  if (id === "auto") return autoFactory();

  const g = new THREE.Group();
  const chromeMat = new THREE.MeshPhysicalMaterial({ color: 0xe5e7eb, metalness: 1.0, roughness: 0.12, clearcoat: 0.6, envMapIntensity: 1.25 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.92, metalness: 0.05 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e2228, roughness: 0.55, metalness: 0.35 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x1b2b3d, metalness: 0.1, roughness: 0.06, transparent: true, opacity: 0.56, clearcoat: 1.0, clearcoatRoughness: 0.04, envMapIntensity: 1.4 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.35 });
  const carPaint = (hex, metalness = 0.85, roughness = 0.28) =>
    new THREE.MeshPhysicalMaterial({
      color: hex,
      metalness,
      roughness,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.25,
    });
  const wheels = [];

  const addHeadBeam = (y, z) => {
    const beam = new THREE.SpotLight(0xffecc2, 0.9, 44, Math.PI / 5, 0.45);
    beam.position.set(0, y, z);
    beam.target.position.set(0, 0.2, z - 18);
    g.add(beam);
    g.add(beam.target);
    return beam;
  };

  let headBeam = null;

  if (id === "scooter") {
    const bodyMat = carPaint(0x0284c7, 0.72, 0.26);
    const creamMat = carPaint(0xf8fafc, 0.18, 0.25);
    g.add(makeShadow(1.3, 2.3, 0.32));

    // Floorboard & rear fairing
    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.28, 2.2), darkMat);
    deck.position.set(0, 0.65, 0.1);
    g.add(deck);
    const rear = new THREE.Mesh(new THREE.CapsuleGeometry(0.56, 1.3, 8, 14), bodyMat);
    rear.rotation.x = Math.PI / 2;
    rear.position.set(0, 1.2, 0.95);
    rear.castShadow = true;
    g.add(rear);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.34, 1.65), darkMat);
    seat.position.set(0, 1.75, 0.65);
    g.add(seat);
    // Front curved apron
    const apron = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 1.9, 14), creamMat);
    apron.position.set(0, 1.55, -1.05);
    apron.rotation.x = -0.18;
    apron.castShadow = true;
    g.add(apron);
    // Handlebar & round headlamp
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.55, 10), darkMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 2.55, -0.92);
    g.add(bar);
    const lamp = new THREE.Mesh(new THREE.CircleGeometry(0.24, 14), new THREE.MeshBasicMaterial({ color: 0xfff8cc }));
    lamp.position.set(0, 2.5, -1.22);
    lamp.rotation.y = Math.PI;
    g.add(lamp);
    headBeam = addHeadBeam(2.4, -1.3);

    const wF = makeWheel(0.48, 0.34, chromeMat, tireMat); wF.position.set(0, 0.48, -1.35);
    const wR = makeWheel(0.48, 0.34, chromeMat, tireMat); wR.position.set(0, 0.48, 1.25);
    g.add(wF, wR); wheels.push(wF, wR);
    addPlate(g, "MP 04 SC", "4021", "#f8fafc", "#111827", 1.15, 1.95);
  } else if (id === "bike") {
    const redMat = carPaint(0xc81e1e, 0.88, 0.22);
    g.add(makeShadow(1.2, 2.6, 0.34));

    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.85, 2.8), darkMat);
    frame.position.set(0, 1.25, 0);
    g.add(frame);
    const tank = new THREE.Mesh(new THREE.CapsuleGeometry(0.5, 1.15, 8, 14), redMat);
    tank.rotation.x = Math.PI / 2;
    tank.position.set(0, 1.95, -0.45);
    tank.castShadow = true;
    g.add(tank);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.32, 1.65), darkMat);
    seat.position.set(0, 1.85, 0.95);
    g.add(seat);
    // Exhaust pipe
    const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 2.0, 10), chromeMat);
    ex.rotation.x = Math.PI / 2.2;
    ex.position.set(0.45, 0.85, 1.0);
    g.add(ex);
    // Twin front forks
    for (const fx of [-0.24, 0.24]) {
      const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.85, 8), chromeMat);
      fork.position.set(fx, 1.45, -1.42);
      fork.rotation.x = -0.3;
      g.add(fork);
    }
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.8, 10), darkMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 2.48, -1.05);
    g.add(bar);
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.26, 0.22, 16), chromeMat);
    hl.rotation.x = Math.PI / 2;
    hl.position.set(0, 2.1, -1.55);
    g.add(hl);
    headBeam = addHeadBeam(2.1, -1.65);

    const wF = makeWheel(0.62, 0.32, chromeMat, tireMat); wF.position.set(0, 0.62, -1.65);
    const wR = makeWheel(0.64, 0.38, chromeMat, tireMat); wR.position.set(0, 0.64, 1.55);
    g.add(wF, wR); wheels.push(wF, wR);
    addPlate(g, "MP 04 BK", "7718", "#f8fafc", "#111827", 1.35, 1.9);
  } else if (id === "hatchback") {
    const paint = carPaint(0xf1f5f9, 0.65, 0.22);
    g.add(makeShadow(2.2, 3.6, 0.34));

    const lower = new THREE.Mesh(new THREE.BoxGeometry(3.5, 1.08, 6.4), paint);
    lower.position.y = 1.08;
    lower.castShadow = true;
    g.add(lower);
    const cabin = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.72, 3.4, 16), paint);
    cabin.rotation.x = Math.PI / 2;
    cabin.scale.set(1.06, 1, 0.68);
    cabin.position.set(0, 2.02, 0.35);
    cabin.castShadow = true;
    g.add(cabin);
    const win = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.72, 2.65), glassMat);
    win.position.set(0, 2.04, 0.32);
    g.add(win);
    for (const sx of [-1.2, 1.2]) {
      const hl = new THREE.Mesh(new THREE.CircleGeometry(0.28, 12), new THREE.MeshBasicMaterial({ color: 0xfff8cc }));
      hl.position.set(sx, 1.2, -3.22); hl.rotation.y = Math.PI; g.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.3, 0.14), tailMat);
      tl.position.set(sx, 1.25, 3.22); g.add(tl);
    }
    headBeam = addHeadBeam(1.2, -3.3);
    for (const [wx, wz] of [[-1.68, -2.05], [1.68, -2.05], [-1.68, 2.05], [1.68, 2.05]]) {
      const w = makeWheel(0.58, 0.44, chromeMat, tireMat); w.position.set(wx, 0.58, wz); g.add(w); wheels.push(w);
    }
    addPlate(g, "MP 04 CX", "3190", "#f8fafc", "#111827", 0.9, 3.22);
  } else if (id === "suv") {
    const paint = carPaint(0x162e4f, 0.88, 0.24);
    g.add(makeShadow(2.5, 4.2, 0.38));

    const lower = new THREE.Mesh(new THREE.BoxGeometry(3.9, 1.38, 7.6), paint);
    lower.position.y = 1.4;
    lower.castShadow = true;
    g.add(lower);
    const upper = new THREE.Mesh(new THREE.BoxGeometry(3.55, 1.25, 5.2), paint);
    upper.position.set(0, 2.68, 0.55);
    upper.castShadow = true;
    g.add(upper);
    const win = new THREE.Mesh(new THREE.BoxGeometry(3.62, 0.85, 4.4), glassMat);
    win.position.set(0, 2.7, 0.5);
    g.add(win);
    // Roof rails
    for (const sx of [-1.4, 1.4]) {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.4, 8), chromeMat);
      rail.rotation.x = Math.PI / 2;
      rail.position.set(sx, 3.45, 0.55);
      g.add(rail);
    }
    // Tailgate spare wheel
    const spare = makeWheel(0.76, 0.42, chromeMat, tireMat);
    spare.rotation.y = Math.PI / 2;
    spare.position.set(0, 1.85, 3.92);
    g.add(spare);
    for (const sx of [-1.35, 1.35]) {
      const hl = new THREE.Mesh(new THREE.CircleGeometry(0.32, 12), new THREE.MeshBasicMaterial({ color: 0xfff8cc }));
      hl.position.set(sx, 1.5, -3.82); hl.rotation.y = Math.PI; g.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.48, 0.14), tailMat);
      tl.position.set(sx, 1.6, 3.82); g.add(tl);
    }
    headBeam = addHeadBeam(1.5, -3.9);
    for (const [wx, wz] of [[-1.88, -2.5], [1.88, -2.5], [-1.88, 2.5], [1.88, 2.5]]) {
      const w = makeWheel(0.78, 0.52, chromeMat, tireMat); w.position.set(wx, 0.78, wz); g.add(w); wheels.push(w);
    }
    addPlate(g, "MP 04 SV", "9001", "#f8fafc", "#111827", 1.0, 3.83);
  } else if (id === "bus") {
    const redMat = carPaint(0xb91c1c, 0.48, 0.34);
    const creamMat = carPaint(0xfef3c7, 0.18, 0.36);
    g.add(makeShadow(2.8, 6.2, 0.4));

    const body = new THREE.Mesh(new THREE.BoxGeometry(4.2, 3.7, 11.4), redMat);
    body.position.y = 2.55;
    body.castShadow = true;
    g.add(body);
    const roof = new THREE.Mesh(
      new THREE.CylinderGeometry(2.1, 2.1, 11.2, 18, 1, false, 0, Math.PI),
      creamMat
    );
    roof.rotation.z = Math.PI / 2;
    roof.rotation.y = Math.PI / 2;
    roof.scale.set(1, 0.24, 1);
    roof.position.y = 4.38;
    g.add(roof);
    const windows = new THREE.Mesh(new THREE.BoxGeometry(4.28, 1.25, 10.2), glassMat);
    windows.position.y = 3.15;
    g.add(windows);
    const wind = new THREE.Mesh(new THREE.BoxGeometry(3.85, 1.5, 0.16), glassMat);
    wind.position.set(0, 3.15, -5.72);
    g.add(wind);
    // Bilingual LED destination board
    const destTex = createTextTexture("BHOPAL BCLL", "न्यू मार्केट • VIP", "#0f172a", "#facc15", 256, 72);
    const dest = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 0.72), new THREE.MeshBasicMaterial({ map: destTex }));
    dest.position.set(0, 4.1, -5.74);
    dest.rotation.y = Math.PI;
    g.add(dest);
    for (const sx of [-1.45, 1.45]) {
      const hl = new THREE.Mesh(new THREE.CircleGeometry(0.35, 12), new THREE.MeshBasicMaterial({ color: 0xfff8cc }));
      hl.position.set(sx, 1.35, -5.73); hl.rotation.y = Math.PI; g.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.65, 0.14), tailMat);
      tl.position.set(sx, 1.45, 5.73); g.add(tl);
    }
    headBeam = addHeadBeam(1.4, -5.8);
    for (const [wx, wz] of [[-1.98, -3.6], [1.98, -3.6], [-1.98, 3.6], [1.98, 3.6]]) {
      const w = makeWheel(0.82, 0.56, chromeMat, tireMat); w.position.set(wx, 0.82, wz); g.add(w); wheels.push(w);
    }
    addPlate(g, "MP 04 BS", "0108", "#f5c218", "#111827", 1.15, 5.74);
  } else if (id === "ferrari") {
    // Low-profile clearcoat supercar (loads real Draco GLB from JS-3D-Car)
    const fallbackGroup = new THREE.Group();
    const rossoMat = carPaint(0xcc1111, 0.85, 0.18);
    const fbBody = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.9, 8.0), rossoMat);
    fbBody.position.y = 0.85;
    fbBody.castShadow = true;
    fallbackGroup.add(fbBody);
    const fbCabin = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.65, 3.6), glassMat);
    fbCabin.position.set(0, 1.55, 0.35);
    fallbackGroup.add(fbCabin);
    fallbackGroup.add(makeShadow(2.4, 4.4, 0.36));
    g.add(fallbackGroup);

    headBeam = addHeadBeam(1.25, -4.2);

    loadDracoGlb("./public/assets/vehicles/ferrari.glb").then((sourceScene) => {
      if (!sourceScene) return;
      // Clone hierarchy so repeated switches never mutate the cached source
      const carRoot = sourceScene.clone(true);
      const bodyPaint = new THREE.MeshPhysicalMaterial({
        color: 0xcc1111,
        metalness: 0.88,
        roughness: 0.16,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        envMapIntensity: 1.35,
      });
      const rimMat = new THREE.MeshPhysicalMaterial({
        color: 0xd4d8de,
        metalness: 1.0,
        roughness: 0.16,
        clearcoat: 0.5,
        envMapIntensity: 1.3,
      });
      const carGlassMat = new THREE.MeshPhysicalMaterial({
        color: 0x101820,
        metalness: 0.25,
        roughness: 0.06,
        transparent: true,
        opacity: 0.42,
        clearcoat: 1.0,
        clearcoatRoughness: 0.03,
        envMapIntensity: 1.45,
      });

      const foundWheels = [];
      carRoot.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          const n = child.name;
          if (n === "body") child.material = bodyPaint;
          else if (n === "rim_fl" || n === "rim_fr" || n === "rim_rl" || n === "rim_rr" || n === "trim") child.material = rimMat;
          else if (n === "glass") child.material = carGlassMat;
        }
        if (
          child.name === "wheel_fl" ||
          child.name === "wheel_fr" ||
          child.name === "wheel_rl" ||
          child.name === "wheel_rr"
        ) {
          foundWheels.push(child);
        }
      });

      // Normalize Ferrari scale (~4.5m source -> ~8.2 Bhopal world units) & ground tyres flush at y=0
      const targetScale = 1.82;
      carRoot.scale.setScalar(targetScale);
      const box = new THREE.Box3().setFromObject(carRoot);
      carRoot.position.y -= box.min.y;

      // Ambient-occlusion ground shadow map from JS-3D-Car
      const aoTex = texLoader.load("./public/assets/vehicles/ferrari_ao.png");
      const aoPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(0.655 * 4 * targetScale, 1.3 * 4 * targetScale).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ map: aoTex, opacity: 0.78, transparent: true, depthWrite: false })
      );
      aoPlane.position.y = 0.05;
      aoPlane.renderOrder = 2;

      g.remove(fallbackGroup);
      g.add(aoPlane);
      g.add(carRoot);
      g.userData.wheels = foundWheels;

      // Rear MP-04 plate placed just proud of the GLB rear bumper recess
      addPlate(g, "MP 04 SP", "0458", "#f8fafc", "#111827", 1.12, 4.26);
    });
  }

  g.userData.wheels = wheels;
  g.userData.headBeam = headBeam;
  return g;
}

// Complete sculpted Indian Vehicle Fleet for Bhopal City Simulator.
// Each vehicle has realistic proportions, contact shadow, lights, rotating wheels,
// and distinct physical handling (speed, acceleration, braking, lean, turning radius, camera).

import * as THREE from "three";
import { createTextTexture } from "./textures.js";
import { loadDracoGlb } from "./assetLoader.js";
import { buildHeroTirrii } from "./tirriiModel.js?v=tirri4";
import { buildKitVehicle } from "./kit3d/wheelsAndBuild.js?v=bike1";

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
    maxSpeed: 34,     // ~51 km/h realistic city auto limit
    reverseMax: 12,
    accel: 22,
    brake: 36,
    turnRate: 2.35,
    leanMax: 0.075,
    bounceAmp: 0.04,
    colRadius: 2.5,
    camBack: 6.8,
    camHeight: 3.9,
    driverY: 2.72,
    driverZ: 1.54,
    fuelRate: 0.22,
    speedScale: 1.5,
    baseFreq: 48,
  },
  {
    id: "tirrii",
    nameEn: "Tirrii (E-Rickshaw)",
    nameHi: "टिर्री (ई-रिक्शा)",
    plate: "MP 04 ER 2027",
    badge: "Bhopal EV • 25 km/h",
    maxSpeed: 16.9,   // ~25 km/h realistic Bhopali e-rickshaw limit
    reverseMax: 4.1,  // ~6 km/h reverse speed
    accel: 16,
    brake: 32,
    turnRate: 2.25,
    leanMax: 0.065,
    bounceAmp: 0.032,
    colRadius: 2.75,
    camBack: 7.3,
    camHeight: 3.7,
    driverY: 2.92,
    driverZ: 1.72,
    bonnetY: 2.15,
    bonnetZ: 2.55,
    passengerX: 0.45,
    passengerY: 2.85,
    passengerZ: -0.35,
    fuelRate: 0.08,
    speedScale: 1.48,
    baseFreq: 86,
  },
  {
    id: "scooter",
    nameEn: "Scooter",
    nameHi: "स्कूटर",
    plate: "MP 04 SC 4021",
    badge: "2-Wheeler • Nimble City",
    maxSpeed: 36,     // ~55 km/h city scooter limit
    reverseMax: 7,
    accel: 26,
    brake: 40,
    turnRate: 2.85,
    leanMax: 0.24,
    bounceAmp: 0.025,
    colRadius: 1.7,
    camBack: 5.9,
    camHeight: 3.4,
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
    maxSpeed: 46,     // ~75 km/h city bike limit
    reverseMax: 7,
    accel: 36,
    brake: 46,
    turnRate: 2.65,
    leanMax: 0.3,
    bounceAmp: 0.022,
    colRadius: 1.8,
    camBack: 6.3,
    camHeight: 3.6,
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
    maxSpeed: 45,     // ~74 km/h city car limit
    reverseMax: 14,
    accel: 28,
    brake: 44,
    turnRate: 1.95,
    leanMax: 0.055,
    bounceAmp: 0.015,
    colRadius: 2.9,
    camBack: 8.2,
    camHeight: 4.1,
    driverY: 2.6,
    driverZ: 0.1,
    fuelRate: 0.28,
    speedScale: 1.65,
    baseFreq: 42,
  },
  {
    id: "sedan",
    nameEn: "Indian Sedan",
    nameHi: "सेडान कार",
    plate: "MP 04 SD 5502",
    badge: "4-Wheeler • Smooth Cruiser",
    maxSpeed: 48,     // ~80 km/h city sedan limit
    reverseMax: 15,
    accel: 30,
    brake: 46,
    turnRate: 1.9,
    leanMax: 0.05,
    bounceAmp: 0.015,
    colRadius: 3.1,
    camBack: 8.8,
    camHeight: 4.2,
    driverY: 2.58,
    driverZ: 0.15,
    fuelRate: 0.30,
    speedScale: 1.65,
    baseFreq: 40,
  },
  {
    id: "suv",
    nameEn: "Bhopal SUV",
    nameHi: "एसयूवी",
    plate: "MP 04 SV 9001",
    badge: "4-Wheeler • Heavy Cruiser",
    maxSpeed: 50,     // ~84 km/h SUV limit
    reverseMax: 15,
    accel: 26,
    brake: 42,
    turnRate: 1.72,
    leanMax: 0.085,
    bounceAmp: 0.02,
    colRadius: 3.3,
    camBack: 9.4,
    camHeight: 4.6,
    driverY: 3.25,
    driverZ: -0.1,
    fuelRate: 0.36,
    speedScale: 1.68,
    baseFreq: 36,
  },
  {
    id: "police",
    nameEn: "Bhopal Police SUV",
    nameHi: "पुलिस जीप",
    plate: "MP 04 PL 0100",
    badge: "Emergency • Police Patrol",
    maxSpeed: 54,     // ~90 km/h police patrol limit
    reverseMax: 16,
    accel: 32,
    brake: 48,
    turnRate: 1.85,
    leanMax: 0.07,
    bounceAmp: 0.018,
    colRadius: 3.2,
    camBack: 9.2,
    camHeight: 4.5,
    driverY: 3.05,
    driverZ: 0.0,
    fuelRate: 0.34,
    speedScale: 1.68,
    baseFreq: 38,
  },
  {
    id: "bus",
    nameEn: "City Bus (BCLL)",
    nameHi: "सिटी बस",
    plate: "MP 04 BS 0108",
    badge: "Transit • Heavy Air-Brake",
    maxSpeed: 34,     // ~52 km/h city bus limit
    reverseMax: 10,
    accel: 14,
    brake: 26,
    turnRate: 1.25,
    leanMax: 0.045,
    bounceAmp: 0.018,
    colRadius: 4.5,
    camBack: 13.5,
    camHeight: 6.2,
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
    maxSpeed: 64,     // ~112 km/h city supercar cap
    reverseMax: 20,
    accel: 46,
    brake: 60,
    turnRate: 2.15,
    leanMax: 0.032,
    bounceAmp: 0.01,
    colRadius: 3.2,
    camBack: 8.6,
    camHeight: 3.8,
    driverY: 2.15,
    driverZ: 0.15,
    fuelRate: 0.42,
    speedScale: 1.75,
    baseFreq: 56,
  },
  {
    id: "tanker",
    nameEn: "Water Tanker",
    nameHi: "पानी का टैंकर",
    plate: "MP 04 WT 2044",
    badge: "Heavy Utility • Horn OK Please",
    maxSpeed: 30,     // ~45 km/h heavy tanker limit
    reverseMax: 9,
    accel: 12,
    brake: 24,
    turnRate: 1.15,
    leanMax: 0.04,
    bounceAmp: 0.016,
    colRadius: 4.2,
    camBack: 12.2,
    camHeight: 5.8,
    driverY: 3.4,
    driverZ: -2.9,
    fuelRate: 0.42,
    speedScale: 1.5,
    baseFreq: 24,
  },
];

export function getVehicleSpec(id) {
  return VEHICLE_SPECS.find((v) => v.id === id) || VEHICLE_SPECS[0];
}

export function buildVehicleMesh(id, autoFactory) {
  if (["auto", "scooter", "bike", "hatchback", "sedan", "suv", "police", "bus", "tanker"].includes(id)) {
    return buildKitVehicle(id);
  }
  if (id === "tirrii") return buildHeroTirrii();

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
  } else if (id === "tirrii") {
    // Authentic Bhopal Tirrii (Long-Body 6-8 Seater E-Rickshaw / टिर्री)
    const bluePaint = carPaint(0x0369a1, 0.45, 0.3);
    const whiteMat = carPaint(0xf8fafc, 0.2, 0.32);
    const yellowTrim = carPaint(0xf59e0b, 0.3, 0.32);
    const seatMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.78 });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.75, roughness: 0.35 });
    g.add(makeShadow(2.1, 4.3, 0.36));

    // Extended chassis floorboard with rear entry step
    const deck = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.28, 7.1), darkMat);
    deck.position.set(0, 0.72, 0.35);
    deck.castShadow = true;
    deck.receiveShadow = true;
    g.add(deck);
    const rearStep = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 0.65), frameMat);
    rearStep.position.set(0, 0.56, 4.05);
    g.add(rearStep);

    // Lower side skirts (royal blue with yellow commercial stripe) + wheel arches
    for (const sx of [-1.52, 1.52]) {
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.72, 5.4), bluePaint);
      skirt.position.set(sx, 1.18, 1.15);
      skirt.castShadow = true;
      g.add(skirt);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.16, 5.42), yellowTrim);
      stripe.position.set(sx, 1.38, 1.15);
      g.add(stripe);
      const arch = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.42, 14, 1, false, 0, Math.PI), bluePaint);
      arch.rotation.z = Math.PI / 2;
      arch.rotation.x = Math.PI;
      arch.position.set(sx > 0 ? 1.45 : -1.45, 0.75, 2.55);
      g.add(arch);
    }

    // Two LONG facing passenger benches (room for 6-8 passengers — classic Bhopal Tirrii!)
    for (const sx of [-1.08, 1.08]) {
      const bench = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.24, 4.3), seatMat);
      bench.position.set(sx, 1.36, 1.35);
      g.add(bench);
      const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.78, 4.3), seatMat);
      backrest.position.set(sx > 0 ? 1.38 : -1.38, 1.85, 1.35);
      g.add(backrest);
    }
    // Driver front bench + backrest
    const driverSeat = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.24, 0.78), seatMat);
    driverSeat.position.set(0, 1.48, -1.6);
    g.add(driverSeat);
    const driverBack = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.72, 0.16), seatMat);
    driverBack.position.set(0, 1.92, -1.18);
    g.add(driverBack);

    // Front nose cowl, chrome bumper, windshield + wiper, handlebar
    const nose = new THREE.Mesh(new THREE.BoxGeometry(2.65, 1.55, 1.55), bluePaint);
    nose.position.set(0, 1.55, -2.55);
    nose.castShadow = true;
    g.add(nose);
    const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.22, 0.24), chromeMat);
    frontBumper.position.set(0, 0.88, -3.42);
    g.add(frontBumper);
    const wind = new THREE.Mesh(new THREE.BoxGeometry(2.55, 1.45, 0.12), glassMat);
    wind.position.set(0, 3.05, -2.85);
    wind.rotation.x = 0.16;
    g.add(wind);
    const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.85, 0.06), darkMat);
    wiper.position.set(0.25, 2.85, -2.93);
    wiper.rotation.z = -0.35;
    g.add(wiper);
    const dash = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.35, 0.5), darkMat);
    dash.position.set(0, 2.18, -2.42);
    g.add(dash);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.65, 10), darkMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 2.32, -2.28);
    g.add(bar);

    // 6 slender steel canopy pillars + side grab rails
    for (const sx of [-1.46, 1.46]) {
      for (const pz of [-2.75, 0.45, 3.72]) {
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 2.38, 8), frameMat);
        pillar.position.set(sx, 2.75, pz);
        g.add(pillar);
      }
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 6.45, 8), chromeMat);
      rail.rotation.x = Math.PI / 2;
      rail.position.set(sx, 2.25, 0.48);
      g.add(rail);
    }

    // Sleek slightly-arched Tirrii canopy roof + yellow lip + bilingual header sign
    const tRoofShape = new THREE.Shape();
    tRoofShape.moveTo(-1.62, 0);
    tRoofShape.quadraticCurveTo(0, 0.28, 1.62, 0);
    tRoofShape.closePath();
    const tRoofGeo = new THREE.ExtrudeGeometry(tRoofShape, { depth: 6.95, bevelEnabled: false });
    tRoofGeo.translate(0, 0, -3.475);
    const tRoof = new THREE.Mesh(tRoofGeo, whiteMat);
    tRoof.position.set(0, 3.92, 0.48);
    tRoof.castShadow = true;
    g.add(tRoof);
    const roofLip = new THREE.Mesh(new THREE.BoxGeometry(3.28, 0.14, 7.0), yellowTrim);
    roofLip.position.set(0, 3.85, 0.48);
    g.add(roofLip);

    const signTex = createTextTexture("E-RICKSHAW", "भोपाल टिर्री • 6-सीटर", "#0f172a", "#38bdf8", 256, 72);
    const header = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.56), new THREE.MeshBasicMaterial({ map: signTex }));
    header.position.set(0, 4.18, -2.98);
    header.rotation.y = Math.PI;
    g.add(header);
    const headerRear = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.56), new THREE.MeshBasicMaterial({ map: signTex }));
    headerRear.position.set(0, 4.18, 3.98);
    g.add(headerRear);

    // Headlight, indicators, & rear tail lights
    const hl = new THREE.Mesh(new THREE.CircleGeometry(0.32, 16), new THREE.MeshBasicMaterial({ color: 0xfff8cc }));
    hl.position.set(0, 1.56, -3.35);
    hl.rotation.y = Math.PI;
    g.add(hl);
    const indMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    for (const sx of [-0.95, 0.95]) {
      const ind = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.1), indMat);
      ind.position.set(sx, 1.62, -3.34);
      g.add(ind);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.28, 0.12), tailMat);
      tl.position.set(sx * 1.38, 1.24, 3.92);
      g.add(tl);
    }
    headBeam = addHeadBeam(1.6, -3.45);

    const wF = makeWheel(0.54, 0.36, chromeMat, tireMat); wF.position.set(0, 0.54, -2.78);
    const wRL = makeWheel(0.58, 0.42, chromeMat, tireMat); wRL.position.set(-1.5, 0.58, 2.55);
    const wRR = makeWheel(0.58, 0.42, chromeMat, tireMat); wRR.position.set(1.5, 0.58, 2.55);
    g.add(wF, wRL, wRR);
    wheels.push(wF, wRL, wRR);
    const specObj = VEHICLE_SPECS.find((v) => v.id === "tirrii");
    const plateParts = (specObj?.plate || "MP 04 ER 2027").split(" ");
    addPlate(g, plateParts.slice(0, 3).join(" "), plateParts[3] || "2027", "#16a34a", "#f8fafc", 1.12, 3.92);
  } else if (id === "hatchback") {
    const paint = carPaint(0xf1f5f9, 0.65, 0.22);
    g.add(makeShadow(2.2, 3.6, 0.34));

    const shape = new THREE.Shape();
    [[-3.2, 0.0], [3.2, 0.0], [3.15, 0.88], [2.3, 1.1], [1.45, 1.92], [-1.15, 1.95], [-1.95, 1.08], [-3.15, 0.78]].forEach(([x, y], i) => {
      if (i === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
    });
    shape.closePath();
    const bGeo = new THREE.ExtrudeGeometry(shape, { depth: 3.1, bevelEnabled: true, bevelThickness: 0.16, bevelSize: 0.12, bevelSegments: 2 });
    bGeo.center();
    bGeo.rotateY(Math.PI / 2);
    const body = new THREE.Mesh(bGeo, paint);
    body.position.y = 1.44;
    body.castShadow = true;
    g.add(body);
    const sideWin = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.64, 2.45), glassMat);
    sideWin.position.set(0, 1.96, 0.05);
    g.add(sideWin);
    const windF = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.78, 0.14), glassMat);
    windF.position.set(0, 1.92, -1.58); windF.rotation.x = 0.68; g.add(windF);
    const windR = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.72, 0.14), glassMat);
    windR.position.set(0, 1.92, 1.88); windR.rotation.x = -0.62; g.add(windR);
    for (const sx of [-1.15, 1.15]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.24, 0.12), new THREE.MeshBasicMaterial({ color: 0xfff8cc }));
      hl.position.set(sx, 1.08, -3.32); g.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.26, 0.14), tailMat);
      tl.position.set(sx, 1.2, 3.32); g.add(tl);
    }
    headBeam = addHeadBeam(1.15, -3.4);
    for (const [wx, wz] of [[-1.68, -2.05], [1.68, -2.05], [-1.68, 2.05], [1.68, 2.05]]) {
      const w = makeWheel(0.58, 0.44, chromeMat, tireMat); w.position.set(wx, 0.58, wz); g.add(w); wheels.push(w);
    }
    addPlate(g, "MP 04 CX", "3190", "#f8fafc", "#111827", 0.9, 3.35);
  } else if (id === "suv") {
    const paint = carPaint(0x162e4f, 0.85, 0.24);
    g.add(makeShadow(2.5, 4.2, 0.38));

    // Sculpted modern SUV side profile (front hood at -Z, sloped windshield, high greenhouse)
    const shape = new THREE.Shape();
    [[-3.85, 0.0], [3.85, 0.0], [3.82, 1.25], [3.4, 2.38], [-1.25, 2.42], [-2.0, 1.38], [-3.82, 1.12]].forEach(([x, y], i) => {
      if (i === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
    });
    shape.closePath();
    const bGeo = new THREE.ExtrudeGeometry(shape, { depth: 3.55, bevelEnabled: true, bevelThickness: 0.16, bevelSize: 0.12, bevelSegments: 2 });
    bGeo.center();
    bGeo.rotateY(Math.PI / 2);
    const body = new THREE.Mesh(bGeo, paint);
    body.position.y = 1.88;
    body.castShadow = true;
    g.add(body);
    const sideWin = new THREE.Mesh(new THREE.BoxGeometry(3.88, 0.82, 4.65), glassMat);
    sideWin.position.set(0, 2.48, 0.95);
    g.add(sideWin);
    const windF = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.96, 0.14), glassMat);
    windF.position.set(0, 2.42, -1.62); windF.rotation.x = 0.62; g.add(windF);
    const windR = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.78, 0.14), glassMat);
    windR.position.set(0, 2.48, 3.68); windR.rotation.x = -0.32; g.add(windR);
    for (const sx of [-1.42, 1.42]) {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 4.3, 8), chromeMat);
      rail.rotation.x = Math.PI / 2;
      rail.position.set(sx, 3.24, 0.9);
      g.add(rail);
    }
    const spare = makeWheel(0.76, 0.42, chromeMat, tireMat);
    spare.rotation.y = Math.PI / 2;
    spare.position.set(0, 1.72, 4.18);
    g.add(spare);
    for (const sx of [-1.35, 1.35]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.28, 0.12), new THREE.MeshBasicMaterial({ color: 0xfff8cc }));
      hl.position.set(sx, 1.48, -3.98); g.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.48, 0.14), tailMat);
      tl.position.set(sx, 1.62, 3.98); g.add(tl);
    }
    headBeam = addHeadBeam(1.5, -4.1);
    for (const [wx, wz] of [[-1.88, -2.5], [1.88, -2.5], [-1.88, 2.5], [1.88, 2.5]]) {
      const w = makeWheel(0.78, 0.52, chromeMat, tireMat); w.position.set(wx, 0.78, wz); g.add(w); wheels.push(w);
    }
    addPlate(g, "MP 04 SV", "9001", "#f8fafc", "#111827", 0.96, 4.02);
  } else if (id === "bus") {
    const redMat = carPaint(0xb91c1c, 0.42, 0.32);
    const creamMat = carPaint(0xfef3c7, 0.18, 0.36);
    g.add(makeShadow(2.8, 6.2, 0.4));

    const body = new THREE.Mesh(new THREE.BoxGeometry(4.2, 3.55, 11.4), redMat);
    body.position.y = 2.48;
    body.castShadow = true;
    g.add(body);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(4.24, 0.42, 11.42), creamMat);
    stripe.position.y = 1.55;
    g.add(stripe);
    // Sleek low-profile extruded arched bus roof (fixes giant white dome!)
    const rShape = new THREE.Shape();
    rShape.moveTo(-2.1, 0);
    rShape.quadraticCurveTo(0, 0.55, 2.1, 0);
    rShape.closePath();
    const rGeo = new THREE.ExtrudeGeometry(rShape, { depth: 11.3, bevelEnabled: false });
    rGeo.translate(0, 0, -5.65);
    const roof = new THREE.Mesh(rGeo, creamMat);
    roof.position.y = 4.24;
    roof.castShadow = true;
    g.add(roof);
    const acPod = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.32, 2.6), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 }));
    acPod.position.set(0, 4.72, 0.4);
    g.add(acPod);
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

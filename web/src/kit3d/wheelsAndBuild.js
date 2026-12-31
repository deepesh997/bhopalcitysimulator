// Wraps Yadavbalbir/3d-game-kit detailed vehicles with rotating wheelOf() 3D wheels,
// contact shadows, and SpotLight headlamps for Bhopal City Simulator.

import * as THREE from "three";
import { Build } from "./kit.js";
import { wheelOf } from "./shell.js";
import { auto, hatch, sedan, suv, thar, police } from "./cars.js";
import { bus, scooter, tanker } from "./vehicles.js";

function makeWheelMesh(radius, width, style, flipX = false) {
  const b = new Build(1);
  wheelOf(b, radius, width, style, 1);
  const w = b.done(new THREE.Group(), true);
  if (flipX) w.rotation.y = Math.PI;
  return w;
}

function addShadow(g, rx, rz) {
  const m = new THREE.Mesh(
    new THREE.CircleGeometry(1, 20),
    new THREE.MeshBasicMaterial({ color: 0x0b1016, transparent: true, opacity: 0.34, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  m.scale.set(rx, rz, 1);
  m.position.y = 0.04;
  g.add(m);
}

export function buildKitVehicle(id) {
  const root = new THREE.Group();
  const wheels = [];
  let body;
  let scale = 1.75;
  let wheelSpecs = [];
  let headZ = -2.0;
  let shadow = [2.2, 3.8];

  if (id === "auto") {
    body = auto({ body: "#0b7a3c", top: "#f3b50d", pax: false, driver: true, text: true, q: 1 });
    scale = 1.85;
    headZ = -1.25;
    shadow = [1.8, 2.7];
    wheelSpecs = [
      { x: 0, y: 0.21, z: -0.98, r: 0.21, w: 0.14, style: "scoot", flip: false },
      { x: -0.56, y: 0.21, z: 0.92, r: 0.21, w: 0.15, style: "scoot", flip: true },
      { x: 0.56, y: 0.21, z: 0.92, r: 0.21, w: 0.15, style: "scoot", flip: false },
    ];
  } else if (id === "scooter") {
    body = scooter("#e23b3b", null, "#2563eb", true, 1).full;
    scale = 1.85;
    headZ = -0.65;
    shadow = [0.95, 1.95];
    wheelSpecs = [
      { x: 0, y: 0.225, z: -0.64, r: 0.225, w: 0.11, style: "scoot", flip: false },
      { x: 0, y: 0.225, z: 0.62, r: 0.225, w: 0.12, style: "scoot", flip: false },
    ];
  } else if (id === "hatchback") {
    body = hatch("#e11d48", { driver: "#f8fafc", q: 1 });
    scale = 1.78;
    headZ = -1.96;
    shadow = [2.1, 3.7];
    wheelSpecs = [
      { x: -0.78, y: 0.30, z: -1.20, r: 0.30, w: 0.21, style: "alloy", flip: true },
      { x: 0.78, y: 0.30, z: -1.20, r: 0.30, w: 0.21, style: "alloy", flip: false },
      { x: -0.78, y: 0.30, z: 1.23, r: 0.30, w: 0.21, style: "alloy", flip: true },
      { x: 0.78, y: 0.30, z: 1.23, r: 0.30, w: 0.21, style: "alloy", flip: false },
    ];
  } else if (id === "sedan") {
    body = sedan("#f8fafc", { driver: "#1e293b", q: 1 });
    scale = 1.78;
    headZ = -2.22;
    shadow = [2.2, 4.1];
    wheelSpecs = [
      { x: -0.80, y: 0.31, z: -1.33, r: 0.31, w: 0.21, style: "alloy", flip: true },
      { x: 0.80, y: 0.31, z: -1.33, r: 0.31, w: 0.21, style: "alloy", flip: false },
      { x: -0.80, y: 0.31, z: 1.28, r: 0.31, w: 0.21, style: "alloy", flip: true },
      { x: 0.80, y: 0.31, z: 1.28, r: 0.31, w: 0.21, style: "alloy", flip: false },
    ];
  } else if (id === "suv") {
    body = thar("#1e293b", { driver: "#f59e0b", q: 1 });
    scale = 1.75;
    headZ = -1.92;
    shadow = [2.2, 3.8];
    wheelSpecs = [
      { x: -0.82, y: 0.40, z: -1.24, r: 0.40, w: 0.25, style: "rough", flip: true },
      { x: 0.82, y: 0.40, z: -1.24, r: 0.40, w: 0.25, style: "rough", flip: false },
      { x: -0.82, y: 0.40, z: 1.21, r: 0.40, w: 0.25, style: "rough", flip: true },
      { x: 0.82, y: 0.40, z: 1.21, r: 0.40, w: 0.25, style: "rough", flip: false },
    ];
  } else if (id === "police") {
    body = police({ driver: true, q: 1 });
    scale = 1.78;
    headZ = -2.08;
    shadow = [2.2, 3.9];
    wheelSpecs = [
      { x: -0.80, y: 0.345, z: -1.28, r: 0.345, w: 0.23, style: "alloy", flip: true },
      { x: 0.80, y: 0.345, z: -1.28, r: 0.345, w: 0.23, style: "alloy", flip: false },
      { x: -0.80, y: 0.345, z: 1.30, r: 0.345, w: 0.23, style: "alloy", flip: true },
      { x: 0.80, y: 0.345, z: 1.30, r: 0.345, w: 0.23, style: "alloy", flip: false },
    ];
  } else if (id === "bus") {
    body = bus().full;
    scale = 1.32;
    headZ = -5.55;
    shadow = [2.6, 7.2];
    wheelSpecs = [
      { x: -1.16, y: 0.50, z: -3.4, r: 0.50, w: 0.32, style: "truck", flip: true },
      { x: 1.16, y: 0.50, z: -3.4, r: 0.50, w: 0.32, style: "truck", flip: false },
      { x: -1.16, y: 0.50, z: 3.1, r: 0.50, w: 0.32, style: "truck", flip: true },
      { x: 1.16, y: 0.50, z: 3.1, r: 0.50, w: 0.32, style: "truck", flip: false },
    ];
  } else if (id === "tanker") {
    body = tanker().full;
    scale = 1.45;
    headZ = -3.45;
    shadow = [2.4, 5.8];
    wheelSpecs = [
      { x: -0.96, y: 0.48, z: -2.45, r: 0.48, w: 0.28, style: "truck", flip: true },
      { x: 0.96, y: 0.48, z: -2.45, r: 0.48, w: 0.28, style: "truck", flip: false },
      { x: -0.96, y: 0.48, z: 0.65, r: 0.48, w: 0.28, style: "truck", flip: true },
      { x: 0.96, y: 0.48, z: 0.65, r: 0.48, w: 0.28, style: "truck", flip: false },
      { x: -0.96, y: 0.48, z: 2.05, r: 0.48, w: 0.28, style: "truck", flip: true },
      { x: 0.96, y: 0.48, z: 2.05, r: 0.48, w: 0.28, style: "truck", flip: false },
    ];
  } else {
    body = suv("#0284c7", { driver: null, q: 1 });
    scale = 1.78;
    headZ = -2.08;
    shadow = [2.2, 3.9];
    wheelSpecs = [
      { x: -0.80, y: 0.345, z: -1.28, r: 0.345, w: 0.23, style: "alloy", flip: true },
      { x: 0.80, y: 0.345, z: -1.28, r: 0.345, w: 0.23, style: "alloy", flip: false },
      { x: -0.80, y: 0.345, z: 1.30, r: 0.345, w: 0.23, style: "alloy", flip: true },
      { x: 0.80, y: 0.345, z: 1.30, r: 0.345, w: 0.23, style: "alloy", flip: false },
    ];
  }

  if (body && !body.isObject3D && body.full) {
    body = body.full;
  }

  for (const ws of wheelSpecs) {
    const w = makeWheelMesh(ws.r, ws.w, ws.style, ws.flip);
    w.position.set(ws.x, ws.y, ws.z);
    body.add(w);
    wheels.push(w);
  }

  body.scale.setScalar(scale);
  root.add(body);
  addShadow(root, shadow[0], shadow[1]);

  const headBeam = new THREE.SpotLight(0xffe8bd, 0, 56, 0.45, 0.55);
  headBeam.position.set(0, 1.55, headZ * scale);
  headBeam.target.position.set(0, 0, headZ * scale - 18);
  root.add(headBeam, headBeam.target);

  root.userData.wheels = wheels;
  root.userData.headBeam = headBeam;
  return root;
}

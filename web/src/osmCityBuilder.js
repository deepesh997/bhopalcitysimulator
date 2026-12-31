// Real 3D Bhopal City Builder from OpenStreetMap (bhopal_osm.json)
// Projects 398 real curved Bhopal roads & 1,810 real building footprints 1:1 with OpenFreeMap.
// Iteration 1 Realism: crisp architectural facades, white road dashes, organic mirror puddles,
// roadside Neem/Palm trees, streetlamps, Hindi hoardings, Chai stall, and 3-aspect signals.

import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { createAsphaltTexture, createGrassTexture, createBuildingFacade, createTextTexture } from "./textures.js?v=real2";

export const OSM_ORIGIN = {
  lat: 23.2555,
  lng: 77.3980,
};
export const METERS_PER_UNIT = 0.5; // 2 game units = 1 meter (realistic 1:1 proportions)
const DEG_LAT_M = 111320;
const DEG_LNG_M = 111320 * Math.cos((OSM_ORIGIN.lat * Math.PI) / 180);

export function latLonToWorld(lat, lon) {
  return {
    x: ((lon - OSM_ORIGIN.lng) * DEG_LNG_M) / METERS_PER_UNIT,
    z: ((OSM_ORIGIN.lat - lat) * DEG_LAT_M) / METERS_PER_UNIT,
  };
}

const ROAD_WIDTHS = {
  primary: 16,
  primary_link: 13,
  secondary: 13,
  secondary_link: 11,
  tertiary: 10.5,
  residential: 8.2,
  unclassified: 8.0,
  service: 5.8,
};

function buildRibbonGeo(pts, width, y) {
  if (pts.length < 2) return null;
  const positions = [];
  const uvs = [];
  const indices = [];
  const half = width / 2;
  let distAcc = 0;

  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(pts.length - 1, i + 1)];
    let dx = next.x - prev.x;
    let dz = next.z - prev.z;
    const len = Math.hypot(dx, dz) || 1;
    dx /= len;
    dz /= len;
    const nx = -dz;
    const nz = dx;

    if (i > 0) distAcc += Math.hypot(p.x - prev.x, p.z - prev.z);
    positions.push(p.x - nx * half, y, p.z - nz * half);
    positions.push(p.x + nx * half, y, p.z + nz * half);
    uvs.push(0, distAcc * 0.09, 1, distAcc * 0.09);

    if (i > 0) {
      const b = (i - 1) * 2;
      indices.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function makeOrganicPuddle(cx, cz, scale) {
  const s = new THREE.Shape();
  s.moveTo(-1.1, 0);
  s.bezierCurveTo(-1.2, 0.7, -0.3, 1.0, 0.4, 0.7);
  s.bezierCurveTo(1.2, 0.5, 1.3, -0.4, 0.6, -0.8);
  s.bezierCurveTo(-0.1, -1.1, -1.0, -0.6, -1.1, 0);
  const geo = new THREE.ShapeGeometry(s, 14);
  geo.rotateX(-Math.PI / 2);
  geo.scale(scale, 1, scale * 0.65);
  geo.translate(cx, 0.165, cz);
  return geo.index ? geo.toNonIndexed() : geo;
}

export async function buildOsmBhopalCity(scene, colliders) {
  const res = await fetch("./public/assets/bhopal_osm.json");
  if (!res.ok) throw new Error("bhopal_osm.json not found");
  const data = await res.json();
  const elements = data.elements || [];

  const cityGroup = new THREE.Group();
  const roadSegments = [];
  const drivablePaths = [];
  const osmSignals = [];

  // 1. Natural Earthy Bhopal Ground Plane (muted dry olive/soil)
  const grassTex = createGrassTexture(96, 96);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(4200, 4200),
    new THREE.MeshStandardMaterial({ map: grassTex, color: 0x5c6449, roughness: 0.96 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.02;
  ground.receiveShadow = true;
  cityGroup.add(ground);

  // 2. Curved Real Bhopal Roads + White Center Dashes + Organic Reflective Puddles
  const curbGeos = [];
  const roadGeos = [];
  const dashGeos = [];
  const puddleGeos = [];
  let vipSpawn = { x: 0, z: 0, heading: -Math.PI / 2, name: "VIP Road" };
  let bestVipDist = Infinity;

  for (const el of elements) {
    const tags = el.tags || {};
    if (!tags.highway || !Array.isArray(el.geometry) || el.geometry.length < 2) continue;

    const pts = el.geometry.map((pt) => latLonToWorld(pt.lat, pt.lon));
    const hw = tags.highway;
    const width = ROAD_WIDTHS[hw] || 8.0;
    const roadName = tags.name || tags["name:en"] || (hw.charAt(0).toUpperCase() + hw.slice(1) + " Road");

    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      roadSegments.push({ x: p.x, z: p.z, name: roadName, highway: hw });
      const isVip = roadName.toLowerCase().includes("vip");
      const d = Math.hypot(p.x, p.z) - (isVip ? 300 : 0);
      if (i < pts.length - 1 && d < bestVipDist) {
        bestVipDist = d;
        const nxt = pts[i + 1];
        vipSpawn = {
          x: p.x,
          z: p.z,
          heading: Math.atan2(-(nxt.x - p.x), -(nxt.z - p.z)),
          name: roadName,
        };
      }
    }

    const rGeo = buildRibbonGeo(pts, width, 0.14);
    if (rGeo) roadGeos.push(rGeo);
    const cGeo = buildRibbonGeo(pts, width + 2.6, 0.06);
    if (cGeo) curbGeos.push(cGeo);

    // White dashed road centerlines on primary/secondary/tertiary avenues
    if (hw === "primary" || hw === "secondary" || hw === "tertiary") {
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1];
        const segL = Math.hypot(b.x - a.x, b.z - a.z);
        if (segL < 8) continue;
        const steps = Math.floor(segL / 14);
        const ang = Math.atan2(-(b.x - a.x), -(b.z - a.z));
        for (let k = 0; k < steps; k++) {
          const t = (k + 0.5) / steps;
          const dg = new THREE.PlaneGeometry(0.28, 5.0);
          dg.rotateX(-Math.PI / 2);
          dg.rotateY(ang);
          dg.translate(a.x + (b.x - a.x) * t, 0.16, a.z + (b.z - a.z) * t);
          dashGeos.push(dg.index ? dg.toNonIndexed() : dg);
        }
      }
    }

    if ((hw === "primary" || hw === "secondary" || hw === "tertiary" || hw === "residential") && pts.length >= 3) {
      let pathLen = 0;
      for (let i = 1; i < pts.length; i++) pathLen += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
      if (pathLen > 75 && Math.hypot(pts[0].x, pts[0].z) < 750) {
        drivablePaths.push({ pts, width, name: roadName, hw });
      }
    }

    if ((hw === "primary" || hw === "secondary" || hw === "tertiary") && pts.length > 2) {
      const mp = pts[Math.floor(pts.length / 2)];
      puddleGeos.push(makeOrganicPuddle(mp.x + 1.4, mp.z - 0.9, width * 0.24));
    }
  }

  if (curbGeos.length) {
    const curbMesh = new THREE.Mesh(
      mergeGeometries(curbGeos, false),
      new THREE.MeshStandardMaterial({ color: 0xbeb49c, roughness: 0.92, side: THREE.DoubleSide })
    );
    curbMesh.receiveShadow = true;
    cityGroup.add(curbMesh);
  }
  if (roadGeos.length) {
    const asphaltTex = createAsphaltTexture(1, 1);
    const roadMesh = new THREE.Mesh(
      mergeGeometries(roadGeos, false),
      new THREE.MeshStandardMaterial({ map: asphaltTex, color: 0x4b5159, roughness: 0.84, metalness: 0.08, side: THREE.DoubleSide })
    );
    roadMesh.receiveShadow = true;
    cityGroup.add(roadMesh);
  }
  if (dashGeos.length) {
    const dashMesh = new THREE.Mesh(
      mergeGeometries(dashGeos, false),
      new THREE.MeshBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.78 })
    );
    cityGroup.add(dashMesh);
  }
  if (puddleGeos.length) {
    const puddleMat = new THREE.MeshPhysicalMaterial({
      color: 0x89bfd6,
      metalness: 0.92,
      roughness: 0.04,
      transparent: true,
      opacity: 0.62,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      envMapIntensity: 1.9,
      depthWrite: false,
    });
    cityGroup.add(new THREE.Mesh(mergeGeometries(puddleGeos, false), puddleMat));
  }

  // 3. 1,810 Real Bhopal Buildings (High-Contrast Facades + Roof Parapets & Water Tanks!)
  const PALETTES = ["#f3e3c3", "#d4e6d2", "#f4cec2", "#ead6a6", "#dce6ef", "#e8d4bc"];
  const bucketGeos = PALETTES.map(() => []);
  const roofGeos = [];
  const tankGeos = [];

  for (let idx = 0; idx < elements.length; idx++) {
    const el = elements[idx];
    const tags = el.tags || {};
    if (!tags.building || !Array.isArray(el.geometry) || el.geometry.length < 3) continue;

    const pts = el.geometry.map((pt) => latLonToWorld(pt.lat, pt.lon));
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const p of pts) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.z < minZ) minZ = p.z;
      if (p.z > maxZ) maxZ = p.z;
    }
    const spanX = maxX - minX;
    const spanZ = maxZ - minZ;
    if (spanX < 2 || spanZ < 2 || spanX > 260 || spanZ > 260) continue;

    const levels = Number(tags["building:levels"]) || (1 + (idx % 3));
    const height = Math.min(48, Math.max(8.5, levels * 6.8 + (idx % 3) * 1.4));

    const shape = new THREE.Shape();
    shape.moveTo(pts[0].x, -pts[0].z);
    for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i].x, -pts[i].z);
    shape.closePath();

    try {
      const geo = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false });
      geo.rotateX(-Math.PI / 2);
      const nonIdx = geo.index ? geo.toNonIndexed() : geo;
      nonIdx.computeVertexNormals();
      // Box-project crisp world-space UVs onto every wall so facade windows repeat cleanly!
      const pos = nonIdx.attributes.position;
      const norm = nonIdx.attributes.normal;
      const uv = nonIdx.attributes.uv;
      for (let u = 0; u < pos.count; u++) {
        const px = pos.getX(u), py = pos.getY(u), pz = pos.getZ(u);
        const nx = Math.abs(norm.getX(u)), nz = Math.abs(norm.getZ(u));
        uv.setXY(u, (nx > nz ? pz : px) * 0.045, py * 0.052);
      }
      bucketGeos[idx % PALETTES.length].push(nonIdx);

      const cx = (minX + maxX) / 2;
      const cz = (minZ + maxZ) / 2;
      const cap = new THREE.BoxGeometry(Math.max(2, spanX * 0.94), 0.75, Math.max(2, spanZ * 0.94));
      cap.translate(cx, height + 0.37, cz);
      roofGeos.push(cap.index ? cap.toNonIndexed() : cap);

      // Iconic Indian black rooftop water tanks on buildings near spawn
      if (Math.hypot(cx, cz) < 420 && idx % 3 === 0) {
        const tank = new THREE.CylinderGeometry(0.9, 0.9, 1.8, 10);
        tank.translate(cx + 1.2, height + 1.6, cz - 1.0);
        tankGeos.push(tank.index ? tank.toNonIndexed() : tank);
      }

      colliders.push({ minX, maxX, minZ, maxZ, kind: "building" });
    } catch {
      // Skip degenerate polygons
    }
  }

  for (let b = 0; b < PALETTES.length; b++) {
    if (!bucketGeos[b].length) continue;
    const merged = mergeGeometries(bucketGeos[b], false);
    if (!merged) continue;
    const facTex = createBuildingFacade(PALETTES[b], 4, 4, 0.35);
    const mat = new THREE.MeshStandardMaterial({
      map: facTex,
      roughness: 0.8,
      metalness: 0.05,
    });
    const m = new THREE.Mesh(merged, mat);
    m.castShadow = true;
    m.receiveShadow = true;
    cityGroup.add(m);
  }

  if (roofGeos.length) {
    const roofMesh = new THREE.Mesh(
      mergeGeometries(roofGeos, false),
      new THREE.MeshStandardMaterial({ color: 0x8c3f2b, roughness: 0.88 })
    );
    roofMesh.receiveShadow = true;
    cityGroup.add(roofMesh);
  }
  if (tankGeos.length) {
    cityGroup.add(new THREE.Mesh(
      mergeGeometries(tankGeos, false),
      new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.55 })
    ));
  }

  // Sort drivablePaths closest to vipSpawn
  drivablePaths.sort((a, b) => {
    const da = Math.hypot(a.pts[0].x - vipSpawn.x, a.pts[0].z - vipSpawn.z);
    const db = Math.hypot(b.pts[0].x - vipSpawn.x, b.pts[0].z - vipSpawn.z);
    return da - db;
  });

  // Helper to ensure trees, poles, and hoardings NEVER sit on any asphalt road!
  function isNearAnyRoad(x, z, clearance = 10.5) {
    for (let i = 0; i < roadSegments.length; i += 2) {
      const s = roadSegments[i];
      if (Math.hypot(s.x - x, s.z - z) < clearance) return true;
    }
    return false;
  }

  // 4. Roadside Neem Trees, Streetlamps, & Hindi Hoarding strictly off asphalt!
  const trunkGeos = [];
  const crownGeos = [];
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.72, roughness: 0.35 });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfff3c4 });

  const treeSpots = [];
  for (let pIdx = 0; pIdx < Math.min(20, drivablePaths.length); pIdx++) {
    const path = drivablePaths[pIdx];
    for (let i = 0; i < path.pts.length - 1; i += 2) {
      const a = path.pts[i], b = path.pts[i + 1];
      const dx = b.x - a.x, dz = b.z - a.z;
      const len = Math.hypot(dx, dz) || 1;
      const nx = -dz / len, nz = dx / len;
      const side = (i + pIdx) % 2 === 0 ? 1 : -1;
      const tx = a.x + nx * (path.width * 0.5 + 4.4) * side;
      const tz = a.z + nz * (path.width * 0.5 + 4.4) * side;
      if (Math.hypot(tx - vipSpawn.x, tz - vipSpawn.z) > 360) continue;
      if (isNearAnyRoad(tx, tz, path.width * 0.5 + 2.8)) continue;
      if (treeSpots.some((s) => Math.hypot(s.x - tx, s.z - tz) < 16)) continue;
      treeSpots.push({ x: tx, z: tz });

      const tr = new THREE.CylinderGeometry(0.32, 0.48, 5.4, 7);
      tr.translate(tx, 2.7, tz);
      trunkGeos.push(tr.index ? tr.toNonIndexed() : tr);

      for (const [ox, oy, oz, rad] of [[0, 6.6, 0, 3.0], [1.5, 5.8, 1.0, 2.1], [-1.4, 5.9, -0.9, 2.2]]) {
        const cr = new THREE.IcosahedronGeometry(rad, 1);
        cr.translate(tx + ox, oy, tz + oz);
        crownGeos.push(cr.index ? cr.toNonIndexed() : cr);
      }

      if (treeSpots.length % 2 === 0) {
        const lx = a.x + nx * (path.width * 0.5 + 2.0) * side;
        const lz = a.z + nz * (path.width * 0.5 + 2.0) * side;
        const lp = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 8.2, 8), poleMat);
        lp.position.set(lx, 4.1, lz);
        cityGroup.add(lp);
        const lb = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 8), bulbMat);
        lb.position.set(lx - nx * 0.9 * side, 8.2, lz - nz * 0.9 * side);
        cityGroup.add(lb);
      }
    }
  }
  if (trunkGeos.length) {
    const tm = new THREE.Mesh(mergeGeometries(trunkGeos, false), new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.92 }));
    tm.castShadow = true;
    cityGroup.add(tm);
  }
  if (crownGeos.length) {
    const cm = new THREE.Mesh(mergeGeometries(crownGeos, false), new THREE.MeshStandardMaterial({ color: 0x2f6a2e, roughness: 0.88 }));
    cm.castShadow = true;
    cityGroup.add(cm);
  }

  // Bilingual Welcome Hoarding placed safely on the first clear roadside treeSpot!
  if (treeSpots.length > 0) {
    const hs = treeSpots[0];
    const hoardPost = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 7.2, 8), poleMat);
    hoardPost.position.set(hs.x, 3.6, hs.z);
    cityGroup.add(hoardPost);
    const hoardTex = createTextTexture("झीलों की नगरी • भोपाल", "VIP ROAD • BADA TALAB", "#14532d", "#fef08a", 512, 128);
    const hoardMat = new THREE.MeshBasicMaterial({ map: hoardTex });
    const hF = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 2.6), hoardMat);
    hF.position.set(hs.x, 7.2, hs.z + 0.1);
    const hB = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 2.6), hoardMat);
    hB.position.set(hs.x, 7.2, hs.z - 0.1); hB.rotation.y = Math.PI;
    cityGroup.add(hF, hB);
  }

  // 5. Real 3-Aspect Traffic Signals at major OSM road junctions near spawn
  const housingMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });
  const placedSignalPts = [];
  for (const path of drivablePaths) {
    if (osmSignals.length >= 8) break;
    if (path.hw !== "primary" && path.hw !== "secondary" && path.hw !== "tertiary") continue;
    const jp = path.pts[Math.floor(path.pts.length / 2)];
    if (placedSignalPts.some((sp) => Math.hypot(sp.x - jp.x, sp.z - jp.z) < 85)) continue;
    placedSignalPts.push(jp);

    const sg = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 7.6, 8), poleMat);
    pole.position.y = 3.8;
    sg.add(pole);
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.35, 0.75), housingMat);
    box.position.y = 6.9;
    sg.add(box);
    const rMat = new THREE.MeshBasicMaterial({ color: 0x451212 });
    const aMat = new THREE.MeshBasicMaterial({ color: 0x453512 });
    const gMat = new THREE.MeshBasicMaterial({ color: 0x10b981 });
    for (const [ly, mat] of [[7.65, rMat], [6.9, aMat], [6.15, gMat]]) {
      const bulbF = new THREE.Mesh(new THREE.CircleGeometry(0.24, 12), mat);
      bulbF.position.set(0, ly, 0.39);
      sg.add(bulbF);
      const bulbB = new THREE.Mesh(new THREE.CircleGeometry(0.24, 12), mat);
      bulbB.position.set(0, ly, -0.39);
      bulbB.rotation.y = Math.PI;
      sg.add(bulbB);
    }
    sg.position.set(jp.x + (path.width / 2 + 1.0), 0, jp.z);
    cityGroup.add(sg);
    osmSignals.push({ id: `osm_sig_${osmSignals.length}`, x: jp.x, z: jp.z, red: rMat, amber: aMat, green: gMat });
  }

  // Real Upper Lake water body west/northwest of Kamla Park & VIP Road
  const lakeGeo = new THREE.PlaneGeometry(2400, 1600);
  lakeGeo.rotateX(-Math.PI / 2);
  const lakeMesh = new THREE.Mesh(
    lakeGeo,
    new THREE.MeshPhysicalMaterial({
      color: 0x166d8e,
      roughness: 0.14,
      metalness: 0.18,
      clearcoat: 0.85,
      envMapIntensity: 1.4,
    })
  );
  lakeMesh.position.set(-1480, -0.45, -180);
  cityGroup.add(lakeMesh);

  scene.add(cityGroup);

  return {
    group: cityGroup,
    vipSpawn,
    drivablePaths,
    signals: osmSignals,
    roadCount: roadGeos.length,
    buildingCount: roofGeos.length,
    getRoadNameAt(x, z) {
      let best = "Bhopal Street";
      let bestD = Infinity;
      for (let i = 0; i < roadSegments.length; i += 2) {
        const s = roadSegments[i];
        const d = (s.x - x) * (s.x - x) + (s.z - z) * (s.z - z);
        if (d < bestD) {
          bestD = d;
          best = s.name;
        }
      }
      return best;
    },
  };
}

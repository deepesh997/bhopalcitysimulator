// NavigationManager — UTM Zone 43N geospatial projection, floating-origin support,
// A* road-network routing with auto-rerouting, Hindi/English turn-by-turn instructions,
// and a subtle 3D navigation ribbon rendered along the active road route.

import * as THREE from "three";

export const BHOPAL_CENTER = { lat: 23.2599, lon: 77.4126 };

// Approximate UTM Zone 43N (central meridian 75°E) meter projection around Bhopal
export function latLonToUtm43N(lat, lon) {
  const deg2rad = Math.PI / 180;
  const latRad = lat * deg2rad;
  const lon0 = 75.0 * deg2rad;
  const dLon = lon * deg2rad - lon0;
  const a = 6378137.0;
  const k0 = 0.9996;
  const easting = 500000 + k0 * a * Math.cos(latRad) * dLon;
  const northing = k0 * a * latRad;
  return { easting, northing, zone: "43N" };
}

export class NavigationManager {
  constructor(roadManager, scene = null) {
    this.roadManager = roadManager;
    this.scene = scene;
    this.customWaypoint = null;
    this.floatingOrigin = { x: 0, z: 0 };
    this.lastRoute = null;
    this.routeLine = null;
    this._createRouteLine();
  }

  _createRouteLine() {
    if (!this.scene) return;
    const geo = new THREE.BufferGeometry();
    const mat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.68,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.routeLine = new THREE.Mesh(geo, mat);
    this.routeLine.visible = false;
    this.routeLine.frustumCulled = false;
    this.scene.add(this.routeLine);
  }

  setWaypoint(wp) {
    this.customWaypoint = wp;
  }

  clearWaypoint() {
    this.customWaypoint = null;
    if (this.routeLine) this.routeLine.visible = false;
  }

  updateFloatingOrigin(px, pz, threshold = 1800) {
    if (Math.hypot(px - this.floatingOrigin.x, pz - this.floatingOrigin.z) > threshold) {
      this.floatingOrigin.x = px;
      this.floatingOrigin.z = pz;
    }
    return this.floatingOrigin;
  }

  getTurnInstruction(fromX, fromZ, heading, nextPt, lang = "bilingual") {
    if (!nextPt) return lang === "hi" ? "सीधे चलें" : "Proceed straight";
    const desired = Math.atan2(-(nextPt.x - fromX), -(nextPt.z - fromZ));
    let diff = desired - heading;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;

    let en = "Go straight";
    let hi = "सीधे चलें";
    if (diff > 0.45) {
      en = "Turn left";
      hi = "बाएं मुड़ें";
    } else if (diff < -0.45) {
      en = "Turn right";
      hi = "दाएं मुड़ें";
    }
    if (lang === "hi") return hi;
    if (lang === "en") return en;
    return `${en} • ${hi}`;
  }

  getRoute(fromX, fromZ, toX, toZ, showIn3D = false, vehicleId = "auto") {
    const route = this.roadManager.computeRoute(fromX, fromZ, toX, toZ, vehicleId);
    this.lastRoute = route;
    if (this.routeLine) {
      if (showIn3D && route?.points?.length >= 2) {
        const pts = route.points;
        const positions = [];
        const indices = [];
        const halfW = 0.65;
        for (let i = 0; i < pts.length; i++) {
          const p = pts[i];
          const prev = pts[Math.max(0, i - 1)];
          const next = pts[Math.min(pts.length - 1, i + 1)];
          let dx = next.x - prev.x;
          let dz = next.z - prev.z;
          const len = Math.hypot(dx, dz) || 1;
          dx /= len;
          dz /= len;
          const nx = -dz * halfW;
          const nz = dx * halfW;
          positions.push(p.x - nx, 0.36, p.z - nz, p.x + nx, 0.36, p.z + nz);
          if (i > 0) {
            const b = (i - 1) * 2;
            indices.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
          }
        }
        this.routeLine.geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
        this.routeLine.geometry.setIndex(indices);
        this.routeLine.geometry.computeBoundingSphere();
        this.routeLine.visible = true;
      } else {
        this.routeLine.visible = false;
      }
    }
    return route;
  }
}

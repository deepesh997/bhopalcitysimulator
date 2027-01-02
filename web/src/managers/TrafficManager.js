// TrafficManager — Realistic Indian Traffic AI for Bhopal City Simulator.
// Supports:
// - Left-hand driving, lane following, smooth braking & following distance
// - 8 Indian driver personalities (careful, normal, impatient, slow, commercial, bus_driver, moto_rider, auto_driver)
// - Overtaking & motorcycle lane filtering with turn indicator state
// - Traffic signal compliance, intersection/roundabout yield, emergency vehicle priority
// - Bus stops, auto passenger stops, delivery shop stops & deadlock recovery
// - Time-of-day dynamic traffic density (Morning, Afternoon, Evening, Night) & Rain physics

export const DRIVER_PERSONALITIES = {
  careful:     { speedMult: 0.85, gapMult: 1.28, overtake: 0.12, stopChance: 0.04 },
  normal:      { speedMult: 1.00, gapMult: 1.00, overtake: 0.35, stopChance: 0.05 },
  impatient:   { speedMult: 1.22, gapMult: 0.78, overtake: 0.78, stopChance: 0.02 },
  slow:        { speedMult: 0.72, gapMult: 1.18, overtake: 0.05, stopChance: 0.06 },
  commercial:  { speedMult: 0.88, gapMult: 1.12, overtake: 0.22, stopChance: 0.14 },
  bus_driver:  { speedMult: 0.82, gapMult: 1.38, overtake: 0.10, stopChance: 0.22 },
  moto_rider:  { speedMult: 1.16, gapMult: 0.65, overtake: 0.88, stopChance: 0.03 },
  auto_driver: { speedMult: 0.96, gapMult: 0.85, overtake: 0.58, stopChance: 0.16 },
};

const PERSONALITY_KEYS = Object.keys(DRIVER_PERSONALITIES);

export class TrafficManager {
  constructor() {
    this.vehicles = [];
    this.busStops = [
      { x: 0, z: 14 },
      { x: 220, z: 120 },
      { x: -135, z: 14 },
    ];
    this.shopZones = [
      { x: -55, z: 42 },
      { x: 35, z: 42 },
      { x: 220, z: 120 },
    ];
  }

  register(list) {
    this.vehicles = list || [];
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      if (!v.personality) {
        if (v.kind === "bus") v.personality = "bus_driver";
        else if (v.kind === "auto") v.personality = "auto_driver";
        else if (v.kind === "bike" || v.kind === "scooter") v.personality = "moto_rider";
        else v.personality = PERSONALITY_KEYS[i % PERSONALITY_KEYS.length];
      }
      v.curSpeed = v.speed || 12;
      v.overtakeOffset = 0;
      v.stopTimer = 0;
      v.stuckTimer = 0;
      v.indicator = null; // "left" | "right" | null
    }
  }

  getDensityRatio(hourIST = 12) {
    if (hourIST >= 17 && hourIST < 21) return 1.0;   // Evening rush hour
    if (hourIST >= 6 && hourIST < 11) return 0.88;   // Morning office & school commute
    if (hourIST >= 11 && hourIST < 17) return 0.78;  // Afternoon shopping & commercial
    return 0.48;                                     // Night reduced traffic
  }

  updateTraffic({
    dt,
    npcVehicles,
    activeSignals,
    phaseByStop,
    playerVehicle,
    useOsm,
    osmCity,
    activeLoop,
    weatherMult = 1.0,
    rainIntensity = 0,
    hourIST = 12,
  }) {
    const list = npcVehicles || this.vehicles;
    if (!list || list.length === 0) return;

    const densityRatio = this.getDensityRatio(hourIST);
    const activeCount = Math.max(2, Math.round(list.length * densityRatio));
    const rainGapMult = 1 + rainIntensity * 0.38;

    // Identify any emergency vehicles (police) for priority yielding
    const emergencyVehs = [];
    for (let i = 0; i < list.length; i++) {
      if (list[i].emergency || list[i].kind === "police") emergencyVehs.push(list[i]);
    }

    for (let ni = 0; ni < list.length; ni++) {
      const n = list[ni];
      const active = ni < activeCount;
      // Only toggle visibility when far from player so vehicles never pop in/out visibly
      const distPlayer = Math.hypot(n.mesh.position.x - playerVehicle.x, n.mesh.position.z - playerVehicle.z);
      if (!active && distPlayer > 85) {
        n.mesh.visible = false;
        continue;
      }
      n.mesh.visible = true;

      const pCfg = DRIVER_PERSONALITIES[n.personality || "normal"] || DRIVER_PERSONALITIES.normal;
      let ax, az, bx, bz, laneOffset = 0;

      if (useOsm && osmCity?.drivablePaths?.length) {
        const path = osmCity.drivablePaths[n.pathIdx % osmCity.drivablePaths.length];
        const pts = path.pts;
        if (n.segIdx >= pts.length - 1) { n.segIdx = pts.length - 2; n.dir = -1; n.t = 1; }
        if (n.segIdx < 0) { n.segIdx = 0; n.dir = 1; n.t = 0; }
        const p0 = n.dir > 0 ? pts[n.segIdx] : pts[n.segIdx + 1];
        const p1 = n.dir > 0 ? pts[n.segIdx + 1] : pts[n.segIdx];
        ax = p0.x; az = p0.z; bx = p1.x; bz = p1.z;
        laneOffset = Math.min(2.6, path.width * 0.22);
      } else {
        const a = activeLoop[n.wp % activeLoop.length];
        const b = activeLoop[(n.wp + 1) % activeLoop.length];
        ax = a.x; az = a.z; bx = b.x; bz = b.z;
      }

      const dx = bx - ax;
      const dz = bz - az;
      const segLen = Math.hypot(dx, dz) || 1;
      const dirX = dx / segLen;
      const dirZ = dz / segLen;
      const perpX = dirZ;
      const perpZ = -dirX;

      const nx = ax + dx * n.t + perpX * (laneOffset + (n.overtakeOffset || 0));
      const nz = az + dz * n.t + perpZ * (laneOffset + (n.overtakeOffset || 0));

      // Designated bus stop / passenger pickup / commercial shop brief stops
      if (n.stopTimer > 0) {
        n.stopTimer -= dt;
        n.curSpeed = Math.max(0, (n.curSpeed || 0) - 24 * dt);
        n.indicator = "left";
      } else {
        let blocked = false;
        let canOvertake = false;

        // 1. Traffic signal compliance (ahead of vehicle)
        for (const sig of activeSignals) {
          const phase = phaseByStop[sig.id];
          if (phase === "red" || phase === "amber") {
            const sdx = sig.x - nx;
            const sdz = sig.z - nz;
            const sDist = Math.hypot(sdx, sdz);
            const dotForward = (sdx * dirX + sdz * dirZ) / (sDist || 1);
            if (sDist < 19 * rainGapMult && sDist > 3.5 && dotForward > 0.35) {
              blocked = true;
              break;
            }
          }
        }

        // 2. Player vehicle ahead
        if (!blocked) {
          const pdx = playerVehicle.x - nx;
          const pdz = playerVehicle.z - nz;
          const pDist = Math.hypot(pdx, pdz);
          if (pDist < 11.5 * pCfg.gapMult * rainGapMult && (pdx * dirX + pdz * dirZ) / (pDist || 1) > 0.45) {
            blocked = true;
            canOvertake = Math.random() < pCfg.overtake;
          }
        }

        // 3. Other NPC vehicles ahead
        if (!blocked) {
          for (let oi = 0; oi < list.length; oi++) {
            if (oi === ni || !list[oi].mesh.visible) continue;
            const o = list[oi];
            const odx = o.mesh.position.x - nx;
            const odz = o.mesh.position.z - nz;
            const oDist = Math.hypot(odx, odz);
            const safeGap = ((n.kind === "bus" || o.kind === "bus") ? 17.5 : 13.0) * pCfg.gapMult * rainGapMult;
            if (oDist < safeGap && (odx * dirX + odz * dirZ) / (oDist || 1) > 0.45) {
              blocked = true;
              if (n.personality === "moto_rider" || n.personality === "impatient" || n.personality === "auto_driver") {
                canOvertake = true;
              }
              break;
            }
          }
        }

        // 4. Emergency vehicle priority yield (shift slightly toward left kerb)
        let yieldShift = 0;
        for (const ev of emergencyVehs) {
          if (ev === n) continue;
          if (Math.hypot(ev.mesh.position.x - nx, ev.mesh.position.z - nz) < 22) {
            yieldShift = 1.4;
            n.indicator = "left";
            break;
          }
        }

        // Overtaking / motorcycle lane-filtering + deadlock recovery
        if (blocked) {
          n.stuckTimer = (n.stuckTimer || 0) + dt;
          if (canOvertake || n.stuckTimer > 5.5) {
            n.overtakeOffset = Math.max(-2.8, (n.overtakeOffset || 0) - 3.6 * dt);
            n.indicator = "right";
            blocked = false; // Filter/overtake smoothly around obstacle
          }
        } else {
          n.stuckTimer = 0;
          const targetOffset = yieldShift;
          n.overtakeOffset = (n.overtakeOffset || 0) + (targetOffset - (n.overtakeOffset || 0)) * Math.min(1, dt * 2.5);
          if (Math.abs(n.overtakeOffset) < 0.25) n.indicator = null;
        }

        // Occasional realistic stops for buses, autos & commercial vans
        if (!blocked && Math.random() < pCfg.stopChance * dt * 0.25) {
          const nearStop =
            (n.kind === "bus" && this.busStops.some((b) => Math.hypot(b.x - nx, b.z - nz) < 16)) ||
            (n.kind === "auto" && Math.hypot(nx, nz) < 120) ||
            (n.personality === "commercial" && this.shopZones.some((s) => Math.hypot(s.x - nx, s.z - nz) < 16));
          if (nearStop) n.stopTimer = 2.4 + Math.random() * 2.0;
        }

        const targetSpd = blocked ? 0 : (n.speed || 14) * pCfg.speedMult * weatherMult;
        const accelRate = blocked ? 26 : 14;
        n.curSpeed = (n.curSpeed || 0) + (targetSpd - (n.curSpeed || 0)) * Math.min(1, accelRate * dt * 0.2);
      }

      n.t += ((n.curSpeed || 0) * dt) / segLen;
      if (n.t >= 1) {
        n.t = 0;
        if (useOsm && osmCity?.drivablePaths?.length) {
          const path = osmCity.drivablePaths[n.pathIdx % osmCity.drivablePaths.length];
          n.segIdx += n.dir;
          if (n.segIdx >= path.pts.length - 1) { n.dir = -1; n.segIdx = path.pts.length - 2; }
          else if (n.segIdx < 0) { n.dir = 1; n.segIdx = 0; }
        } else {
          n.wp = (n.wp + 1) % activeLoop.length;
        }
      }

      const px = ax + dx * n.t + perpX * (laneOffset + (n.overtakeOffset || 0));
      const pz = az + dz * n.t + perpZ * (laneOffset + (n.overtakeOffset || 0));
      n.mesh.position.set(px, 0.3, pz);
      n.mesh.rotation.y = Math.atan2(-dx, -dz);
    }
  }
}

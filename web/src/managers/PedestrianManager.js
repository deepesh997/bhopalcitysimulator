// PedestrianManager — Diverse Bhopal pedestrian population & state-machine behaviours
// with distance-based animation LOD and vehicle avoidance.

export const PEDESTRIAN_ROLES = [
  "office_worker",
  "student",
  "shopper",
  "tea_lover",
  "commuter",
  "tourist",
];

export const PEDESTRIAN_STATES = [
  "walk",
  "talk",
  "tea",
  "phone",
  "wait_transport",
  "sit",
];

export class PedestrianManager {
  constructor() {
    this.pedestrians = [];
    this._lodTick = 0;
  }

  register(list) {
    this.pedestrians = list || [];
    for (let i = 0; i < this.pedestrians.length; i++) {
      const p = this.pedestrians[i];
      p.role = p.role || PEDESTRIAN_ROLES[i % PEDESTRIAN_ROLES.length];
      p.state = "walk";
      p.stateTimer = 2 + (i % 5);
      p.heightScale = p.heightScale || (0.94 + (i % 4) * 0.04);
      if (p.mesh) p.mesh.scale.setScalar(p.heightScale);
    }
  }

  findNearest(x, z, maxDist = 14) {
    let best = null;
    let bestD = maxDist;
    for (let i = 0; i < this.pedestrians.length; i++) {
      const p = this.pedestrians[i];
      const d = Math.hypot(p.x - x, p.z - z);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
  }

  /**
   * Updates pedestrian state transitions and animation LOD based on distance from player.
   * Returns true if the pedestrian should animate at full rate this frame.
   */
  stepBehaviourAndLod(p, idx, dt, playerX, playerZ, vehicleSpeed = 0) {
    const dist = Math.hypot(p.x - playerX, p.z - playerZ);
    if (p.mesh) p.mesh.visible = dist < 210;
    if (dist >= 210) return false;

    // Vehicle avoidance: step aside / pause if player vehicle approaches closely
    if (dist < 7.5 && Math.abs(vehicleSpeed) > 3) {
      p.pauseTimer = Math.max(p.pauseTimer || 0, 1.2);
      p.state = "wait_transport";
    }

    p.stateTimer = (p.stateTimer || 0) - dt;
    if (p.stateTimer <= 0) {
      const r = Math.random();
      if (r < 0.58) {
        p.state = "walk";
        p.stateTimer = 4 + Math.random() * 6;
      } else if (r < 0.72) {
        p.state = "phone";
        p.pauseTimer = 2.2;
        p.stateTimer = 2.5;
      } else if (r < 0.86) {
        p.state = "wait_transport";
        p.pauseTimer = 2.4;
        p.stateTimer = 3.0;
      } else {
        p.state = "tea";
        p.pauseTimer = 2.8;
        p.stateTimer = 3.2;
      }
    }

    // Distance-based animation LOD: full rate < 85m, every 3rd frame beyond 85m
    this._lodTick = (this._lodTick + 1) % 3;
    if (dist > 85 && (idx % 3) !== this._lodTick) {
      return false;
    }
    return true;
  }
}

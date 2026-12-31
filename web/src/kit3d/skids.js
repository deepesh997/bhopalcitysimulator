// Standalone Skids (tyre skid marks) ported from Yadavbalbir/3d-game-kit roads.js (MIT License).
import { THREE, U } from "./kit.js";

const FA = Float32Array;
const BA = THREE.BufferAttribute;

export class Skids {
  constructor(scene, n = 700) {
    this.n = n;
    this.i = 0;
    this.p = new FA(n * 12);
    this.a = new FA(n * 4);
    const g = (this.g = new THREE.BufferGeometry());
    const idx = [];
    for (let i = 0; i < n; i++) idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2);
    g.setAttribute("position", new BA(this.p, 3));
    g.setAttribute("a", new BA(this.a, 1));
    g.setIndex(idx);
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: { uWet: U.uWet },
      vertexShader: "attribute float a; varying float v; void main(){ v=a; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
      fragmentShader: "varying float v; uniform float uWet; void main(){ gl_FragColor=vec4(.02,.02,.025,v*(1.-.6*uWet)); }",
    });
    const o = new THREE.Mesh(g, m);
    o.frustumCulled = false;
    o.renderOrder = 4;
    scene.add(o);
    this.o = o;
    this.last = {};
  }

  mark(id, x, z, k, w = 0.22) {
    const l = this.last[id];
    if (k <= 0.02) {
      if (l?.at != null) {
        this.a[l.at * 4 + 2] = this.a[l.at * 4 + 3] = 0;
        this.g.attributes.a.needsUpdate = true;
      }
      this.last[id] = null;
      return;
    }
    if (!l) {
      this.last[id] = { x, z, k: 0 };
      return;
    }
    const dx = x - l.x;
    const dz = z - l.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.14) return;
    if (d > 3.5) {
      this.last[id] = null;
      return;
    }
    const nx = (dz / d) * (w / 2);
    const nz = (-dx / d) * (w / 2);
    const i = this.i;
    this.i = (i + 1) % this.n;
    const q = l.q ?? [l.x + nx, l.z + nz, l.x - nx, l.z - nz];
    const e = [x + nx, z + nz, x - nx, z - nz];
    this.p.set([q[0], 0.06, q[1], q[2], 0.06, q[3], e[0], 0.06, e[1], e[2], 0.06, e[3]], i * 12);
    this.a.set([l.k, l.k, k, k], i * 4);
    this.g.attributes.position.needsUpdate = this.g.attributes.a.needsUpdate = true;
    this.last[id] = { x, z, k, q: e, at: i };
  }
}

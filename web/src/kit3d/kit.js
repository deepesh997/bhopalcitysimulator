// Shared maths, materials and the solid builder. Same builder as the auto chase film, with lighter materials that run live in a browser.
import * as THREE from "three"; import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js"; import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
export { THREE }; export const { sin, cos, min, max, abs, floor, PI, exp, round, hypot, atan2, random } = Math;
export const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, k) => a + (b - a) * k, C = (c) => new THREE.Color(c);
export const wrap = (a) => { a = (a + PI) % (2 * PI); return (a < 0 ? a + 2 * PI : a) - PI; };
export const rng = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
export const FONT = "'Poppins','Segoe UI',system-ui,sans-serif", KN = "'Noto Sans Kannada','Kannada Sangam MN','Kannada MN','Tunga',sans-serif";
export const tx = (x, s, px, py, size, col, wt = 700, al = "left", font = FONT) => { x.font = `${wt} ${size}px ${font}`; x.textAlign = al; x.textBaseline = "middle"; x.fillStyle = col; x.fillText(s, px, py); };
export const fitText = (x, s, px, py, size, w, col, wt = 700, al = "left", font = FONT) => { do x.font = `${wt} ${size}px ${font}`; while (x.measureText(s).width > w && (size -= 2) > 8); tx(x, s, px, py, size, col, wt, al, font); return size; };
// time and weather, shared by every shader
export const U = { uT: { value: 0 }, uWet: { value: 0 }, uNight: { value: 0 }, uRain: { value: 0 }, uRefl: { value: null }, uReflM: { value: new THREE.Matrix4() }, uMirror: { value: 0 }, uSkyC: { value: C("#8fb4e0") } };
export const NOISE = `float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vn(p); p=p*2.03+17.1; a*=.5; } return s; }`;
/** opens a standard material's shader: gives world position and noise, then the caller's own edits */
export function patch(m, key, edit) { m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWP;").replace("#include <project_vertex>", `#include <project_vertex>
 vec4 wq=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 wq=instanceMatrix*wq;
 #endif
 vWP=(modelMatrix*wq).xyz;`); s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vWP; uniform float uT,uWet,uNight,uRain,uMirror; uniform vec3 uSkyC; uniform sampler2D uRefl; uniform mat4 uReflM; ${NOISE}\n/*+*/`); edit(s); }; m.customProgramCacheKey = () => key; return m; }
export const street = (m) => m;
const V = { vertexColors: true }, mk = (o) => new THREE.MeshStandardMaterial({ ...V, ...o });
const lit = (key, day, night) => patch(mk({ roughness: .3 }), key, (s) => { s.fragmentShader = s.fragmentShader.replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>\n totalEmissiveRadiance+=vColor.rgb*mix(${day.toFixed(2)},${night.toFixed(2)},uNight);`); });
export const MAT = { wall: mk({ roughness: .9 }), matte: mk({ roughness: .85 }), paint: new THREE.MeshPhysicalMaterial({ ...V, roughness: .5, metalness: 0, specularIntensity: .35, clearcoat: .8, clearcoatRoughness: .04, envMapIntensity: 1.1 }), canvas: mk({ roughness: .78, side: 2 }), metal: mk({ roughness: .32, metalness: .85 }), glass: mk({ roughness: .06, metalness: .4, envMapIntensity: 1.6 }), rubber: mk({ roughness: .75 }), pane: mk({ roughness: .05, metalness: .1, envMapIntensity: 2.4, transparent: true, opacity: .5, depthWrite: false }), leaf: mk({ roughness: .75, side: 2 }), win: lit("win", .25, 1.5), head: lit("head", .5, 3.2), tail: lit("tail", .35, 2.2), bulb: lit("bulb", .15, 4) };
const bx = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e3 = new THREE.Euler(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3();
export class Build {
  constructor(q = 1) { this.g = {}; this.lo = !q; }   // q lowers the detail for things seen many at a time
  geo(k, g, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) { g = (g.index ? g.toNonIndexed() : g.clone()); for (const n of Object.keys(g.attributes)) if (!["position", "normal"].includes(n)) g.deleteAttribute(n); m4.compose(p3.set(x, y, z), q4.setFromEuler(e3.set(rx, ry, rz)), s3.set(sx, sy, sz)); g.applyMatrix4(m4); const n = g.attributes.position.count, a = new Float32Array(n * 3), col = c.isColor ? c : C(c); for (let i = 0; i < n; i++) col.toArray(a, i * 3); g.setAttribute("color", new THREE.BufferAttribute(a, 3)); (this.g[k] ??= []).push(g); return this; }
  box(k, c, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) { return this.geo(k, bx, c, x, y, z, rx, ry, rz, w, h, d); }
  rbox(k, c, w, h, d, r, x, y, z, rx = 0, ry = 0, rz = 0) { r = min(r, w / 2.05, h / 2.05, d / 2.05); return this.lo || max(w, h, d) < .5 || r < .035 ? this.box(k, c, w, h, d, x, y, z, rx, ry, rz) : this.geo(k, new RoundedBoxGeometry(w, h, d, 2, r), c, x, y, z, rx, ry, rz); }
  cyl(k, c, a, b, h, x, y, z, rx = 0, ry = 0, rz = 0, n = 20) { return this.geo(k, new THREE.CylinderGeometry(a, b, h, this.lo ? 7 : max(a, b) < .12 ? 8 : min(n, 16)), c, x, y, z, rx, ry, rz); }
  sph(k, c, r, x, y, z, sx = 1, sy = 1, sz = 1, n = 18) { n = this.lo ? (r < .08 ? 4 : 7) : r < .06 ? 6 : min(n, 14); return this.geo(k, new THREE.SphereGeometry(r, n, max(4, n * .7 | 0)), c, x, y, z, 0, 0, 0, sx, sy, sz); }
  tube(k, c, pts, r, n = 14, s = 6, straight = false) { const v = pts.map((p) => new THREE.Vector3(...p)); let cv; if (this.lo) { n = straight ? n : min(n, max(2, v.length - 1)); s = 3; } if (straight) { cv = new THREE.CurvePath(); for (let i = 1; i < v.length; i++) cv.add(new THREE.LineCurve3(v[i - 1], v[i])); } else cv = new THREE.CatmullRomCurve3(v); return this.geo(k, new THREE.TubeGeometry(cv, straight ? (v.length - 1) * 2 : min(n, 8), r, min(s, 5)), c); }
  prof(k, c, pts, w, r = .1, x = 0, y = 0, z = 0, bev = .04) { if (this.lo) bev = 0; const s = roundPoly(pts, r), g = new THREE.ExtrudeGeometry(s, { depth: w - bev * 2, bevelEnabled: bev > 0, bevelSize: bev, bevelThickness: bev, bevelOffset: -bev, bevelSegments: 2, curveSegments: this.lo ? 1 : 3 }); g.translate(0, 0, -(w - bev * 2) / 2); g.rotateY(-PI / 2); return this.geo(k, g, c, x, y, z); }
  parts() { return Object.fromEntries(Object.entries(this.g).map(([k, g]) => [k, mergeGeometries(g)])); }
  done(p = new THREE.Group(), shadow = true) { for (const k in this.g) { const m = new THREE.Mesh(mergeGeometries(this.g[k]), MAT[k]); m.castShadow = shadow && !["win", "head", "tail", "bulb", "pane"].includes(k); m.receiveShadow = true; m.name = k; p.add(m); } return p; }
}
export function roundPoly(pts, r) { const s = new THREE.Shape(), n = pts.length; for (let i = 0; i < n; i++) { const a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n], rr = b[2] ?? r, la = hypot(a[0] - b[0], a[1] - b[1]), lc = hypot(c[0] - b[0], c[1] - b[1]), k = min(rr, la * .48, lc * .48), p = [b[0] + (a[0] - b[0]) / la * k, b[1] + (a[1] - b[1]) / la * k], q = [b[0] + (c[0] - b[0]) / lc * k, b[1] + (c[1] - b[1]) / lc * k]; i ? s.lineTo(...p) : s.moveTo(...p); s.quadraticCurveTo(b[0], b[1], ...q); } s.closePath(); return s; }
/** a flat board with a drawn picture; glow is how brightly it lights up at night */
export function board(p, w, h, pw, draw, x, y, z, ry = 0, { glow = 1, rx = 0 } = {}) { const ph = round(pw * h / w), c = document.createElement("canvas"); c.width = pw; c.height = ph; draw(c.getContext("2d"), pw, ph); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.MeshStandardMaterial({ map: t, roughness: .55, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0 }); if (glow) { signs.add(m); m.userData.glow = glow; m.emissiveIntensity = U.uNight.value * glow * .9; } const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); q.position.set(x, y, z); q.rotation.set(rx, ry, 0); p.add(q); return q; }
export const signs = new Set(); export const lightSigns = () => { for (const m of signs) m.emissiveIntensity = U.uNight.value * m.userData.glow * .9; };
// ---------- things repeated all over the city: only the ones near you are sent to be drawn
const SP = []; let spx = 1e9, spz = 0;
export function sparse(m, R) { SP.push({ m, R, all: m.instanceMatrix.array.slice(0, m.count * 16) }); }
export function nearOnly(x, z) { if (Math.hypot(x - spx, z - spz) < 30) return; spx = x; spz = z; for (const { m, R, all } of SP) { const a = m.instanceMatrix.array, r = (R + 30) ** 2; let n = 0; for (let i = 0; i < all.length; i += 16) { const dx = all[i + 12] - x, dz = all[i + 14] - z; if (dx * dx + dz * dz > r) continue; for (let k = 0; k < 16; k++) a[n + k] = all[i + k]; n += 16; } m.count = n / 16; m.instanceMatrix.needsUpdate = true; } }

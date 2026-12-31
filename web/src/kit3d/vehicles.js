// everything on wheels. Each maker returns {full, block}: the modelled version and the plain boxes of level 0. Front is -z, sizes in metres.
import { THREE, PI, sin, cos, tx, fitText, Build, board, street } from "./kit.js"; import { GAME } from "./map.js";
const KN = "'Noto Sans Kannada','Kannada Sangam MN','Kannada MN',sans-serif", TIRE = "#17181c", HUB = "#b9bec8", GL = "#0d141c";
const pair = (full) => ({ full });
export const person = (b, x, y, z, { shirt = "#c9a66b", skin = "#8a5a3c", hair = "#15120f", pants = "#2f3546", sit = false, s = 1, arms = null, face = 0 } = {}) => {
  if (!sit) b.geo("matte", new THREE.CapsuleGeometry(.075, .62, 4, 8), pants, x - .09, y + .4 * s, z, 0, 0, 0, s).geo("matte", new THREE.CapsuleGeometry(.075, .62, 4, 8), pants, x + .09, y + .4 * s, z, 0, 0, 0, s);
  const h = sit ? y : y + .78 * s; b.geo("matte", new THREE.CapsuleGeometry(.17, .36, b.lo ? 2 : 6, b.lo ? 7 : 14), shirt, x, h + .34 * s, z, 0, 0, 0, s, s, s * .72).sph("matte", skin, .115 * s, x, h + .8 * s, z, .92, 1.12, 1).sph("matte", hair, .124 * s, x, h + .845 * s, z + .012, .96, .98, 1);
  if (face) { for (const d of [-1, 1]) b.sph("matte", "#ffffff", .026 * s, x + d * .042 * s, h + .82 * s, z - .1 * s, 1, 1.15, .6).sph("rubber", "#0b0b0d", .015 * s, x + d * .042 * s, h + .82 * s, z - .116 * s).rbox("matte", hair, .046, .012, .012, .005, x + d * .042 * s, h + .868 * s, z - .108 * s, 0, 0, d * -.14); b.sph("matte", skin, .024 * s, x, h + .785 * s, z - .122 * s); if (face > 1) for (const d of [-1, 1]) b.sph("matte", hair, .03, x + d * .026, h + .748, z - .112, 1.25, .5, .5); else b.rbox("matte", "#7a2a2a", .05, .013, .012, .006, x, h + .735 * s, z - .108 * s); }
  if (arms) for (const a of arms) b.tube("matte", shirt, a, .052, 10, 7); else for (const d of [-1, 1]) b.geo("matte", new THREE.CapsuleGeometry(.05, .46, b.lo ? 1 : 4, b.lo ? 4 : 8), shirt, x + d * .225 * s, h + .3 * s, z, .12 * d, 0, d * .1, s); };
export function flag() {   // Karnataka's yellow and red flag; the wave is computed from time
  const g = new THREE.PlaneGeometry(.95, .56, 26, 10); g.translate(.475, 0, 0); const n = g.attributes.position.count, a = new Float32Array(n * 3), y = new THREE.Color("#ffd400"), r = new THREE.Color("#e0161d"); const base = g.attributes.position.array.slice(); for (let i = 0; i < n; i++) (base[i * 3 + 1] >= -.001 ? y : r).toArray(a, i * 3); g.setAttribute("color", new THREE.BufferAttribute(a, 3));
  const m = new THREE.Mesh(g, street(new THREE.MeshStandardMaterial({ vertexColors: true, side: 2, roughness: .7 }))); m.castShadow = true; m.wave = (t) => { const p = g.attributes.position; for (let i = 0; i < n; i++) { const x = base[i * 3], v = base[i * 3 + 1], k = x / .95; p.setXYZ(i, x * (.97 - .03 * sin(t * 9)), v - k * k * .1 + sin(t * 11 - x * 7) * .035 * k, sin(t * 15 - x * 9 + v * 2.2) * .15 * k + sin(t * 23 - x * 15) * .035 * k); } p.needsUpdate = true; g.computeVertexNormals(); }; return m; }
export function bus() {
  const g = new THREE.Group(), b = new Build(), c = "#1565b8";
  b.rbox("paint", c, 2.5, 2.72, 11, .18, 0, 1.72, 0).rbox("paint", "#f4f6fa", 2.53, .34, 10.8, .05, 0, 1.36, 0).rbox("glass", GL, 2.54, .92, 10.2, .06, 0, 2.18, 0).rbox("paint", "#0e4b90", 2.3, .2, 8, .08, 0, 3.12, .4);
  for (const d of [-1, 1]) { for (let i = 0; i < 9; i++) b.box("paint", c, .02, .94, .09, d * 1.275, 2.18, -4.5 + i * 1.12); for (const z of [-3.4, 3.1]) { b.cyl("rubber", "#0b0c0f", .56, .56, .06, d * 1.235, .5, z, 0, 0, PI / 2, 24); } b.rbox("tail", "#ff1a14", .16, .42, .04, .03, d * 1.05, 1.0, 5.51).rbox("bulb", "#ff8a10", .16, .16, .04, .03, d * 1.05, 1.36, 5.515).rbox("head", "#fff4dc", .34, .2, .04, .03, d * .9, .8, -5.51); b.box("win", "#ffe2b0", .012, .1, 9.6, d * 1.275, 2.56, 0); }
  b.rbox("glass", GL, 1.9, .8, .04, .08, 0, 2.2, 5.5).rbox("glass", GL, 2.2, 1.3, .04, .08, 0, 2.05, -5.5).rbox("rubber", "#1b1d22", 2.4, .24, .12, .05, 0, .5, 5.5); for (let i = 0; i < 5; i++) b.box("rubber", "#0c2f5c", 1.5, .03, .02, 0, .82 + i * .08, 5.51); b.done(g);
  const led = (x, w, h) => { x.fillStyle = "#0b0b0d"; x.fillRect(0, 0, w, h); fitText(x, GAME.busRoute ?? "1  CITY CENTRE", w / 2, h / 2 + 4, 110, w - 50, "#ffae1a", 800, "center", KN); }; board(g, 1.7, .32, 760, led, 0, 2.82, 5.512, 0, { glow: 1.5 }); board(g, 1.7, .32, 760, led, 0, 2.86, -5.512, PI, { glow: 1.5 });
  board(g, 1.5, .26, 700, (x, w, h) => { x.fillStyle = "#f4f6fa"; x.fillRect(0, 0, w, h); fitText(x, GAME.bus ?? "CITY BUS", w / 2, h / 2 + 3, 66, w - 40, "#1565b8", 800, "center"); }, 0, 1.38, 5.53, 0, { glow: 0 });
  return pair(g, [[c, 2.5, 2.7, 11, 0, 1.7, 0]]);
}
export function tanker() {
  const g = new THREE.Group(), b = new Build(), c = "#1b8f9c";
  b.rbox("paint", "#e8892b", 2.1, 1.7, 1.7, .16, 0, 1.55, -2.6).rbox("glass", GL, 1.86, .66, .1, .06, 0, 1.95, -3.42).cyl("paint", c, 1.02, 1.02, 4.6, 0, 1.92, .75, PI / 2, 0, 0, 40).rbox("rubber", "#22252c", 1.1, .22, 6.2, .04, 0, .8, 0); for (const z of [-1.5, 3.02]) b.sph("paint", c, 1.02, 0, 1.92, z, 1, 1, .16, 30); for (const z of [-.7, .75, 2.2]) b.cyl("metal", "#cfd4dd", 1.035, 1.035, .06, 0, 1.92, z, PI / 2, 0, 0, 40);
  for (const d of [-1, 1]) { b.rbox("tail", "#ff1a14", .24, .13, .04, .03, d * .8, .84, 3.2); b.tube("metal", "#cfd4dd", [[d * .2 + .55, .9, 3.24], [d * .2 + .55, 2.7, 3.2]], .022, 2, 6, true); } for (let i = 0; i < 6; i++) b.tube("metal", "#cfd4dd", [[.35, 1.05 + i * .28, 3.23], [.75, 1.05 + i * .28, 3.23]], .018, 2, 5, true); b.rbox("rubber", "#1b1d22", 2, .16, .1, .04, 0, .66, 3.2).cyl("paint", c, .3, .3, .2, 0, 2.98, .75); b.done(g);
  board(g, 1.0, .46, 520, (x, w, h) => { x.fillStyle = "#f5f7fa"; x.fillRect(0, 0, w, h); tx(x, "WATER", w / 2, h * .34, 118, "#0e5f9c", 800, "center"); tx(x, "TANKER", w / 2, h * .78, 70, "#0e5f9c", 800, "center"); }, -.32, 1.95, 3.2, 0, { glow: 0 });
  board(g, 1.5, .17, 760, (x, w, h) => { x.fillStyle = "#ffd21a"; x.fillRect(0, 0, w, h); tx(x, "HORN OK PLEASE", w / 2, h / 2 + 3, 62, "#c2181f", 800, "center"); }, 0, 1.02, 3.26, 0, { glow: 0 });
  return pair(g, [["#e8892b", 2.1, 1.7, 1.7, 0, 1.5, -2.6], [c, 2, 2, 4.7, 0, 1.8, .8]]);
}
export function scooter(c = "#e23b3b", bag = null, shirt = "#4d7bd6", driver = true, q = 1) {
  const g = new THREE.Group(), b = new Build(q), BLK = "#1a1c20", GRY = "#3a3d44", R = .225;
  // front: mudguard, fork, leg shield leaning back towards the rider, nose
  b.geo("paint", new THREE.TorusGeometry(R + .012, .062, q ? 7 : 4, q ? 14 : 6, 2.15), c, 0, R, -.66, 0, PI / 2, .3, 1, 1, 1.05);
  for (const d of [-1, 1]) b.tube("metal", "#8d939d", [[d * .075, R, -.66], [d * .07, .52, -.565]], .018, 2, 5, true);
  b.prof("paint", c, [[-.47, .3], [-.565, .5], [-.5, .74], [-.425, .97], [-.36, .97], [-.405, .7], [-.4, .3]], .4, .06, 0, 0, 0, .05).sph("paint", c, .2, 0, .69, -.485, .62, 1.35, .46).rbox("matte", GRY, .3, .42, .03, .015, 0, .68, -.372, .1);
  b.rbox("matte", BLK, .1, .16, .02, .01, 0, .7, -.612, .3); for (const d of [-1, 1]) b.sph("bulb", "#ff8a10", .042, d * .145, .8, -.515, 1.2, .7, .5);
  // head: rounded cowl, lamp, meter
  b.sph("paint", c, .15, 0, 1.03, -.4, 1.15, .72, .92, 18).sph("head", "#fff4dc", .088, 0, 1.025, -.5, 1.05, .72, .5).rbox("glass", GL, .15, .012, .07, .005, 0, 1.125, -.345, .55);
  // handlebar, grips, levers, mirrors
  b.tube("rubber", BLK, [[-.31, 1.07, -.235], [-.17, 1.06, -.33], [0, 1.05, -.37], [.17, 1.06, -.33], [.31, 1.07, -.235]], .016, 8, 5);
  for (const d of [-1, 1]) { b.tube("rubber", "#101114", [[d * .235, 1.07, -.285], [d * .335, 1.072, -.218]], .021, 2, 6, true).tube("metal", "#cfd4dd", [[d * .2, 1.062, -.345], [d * .33, 1.055, -.275]], .007, 2, 4, true).tube("metal", BLK, [[d * .19, 1.07, -.33], [d * .27, 1.2, -.36], [d * .3, 1.27, -.35]], .008, 5, 4).sph("rubber", BLK, .062, d * .31, 1.3, -.35, 1.15, .8, .3).sph("glass", "#a9c3d6", .054, d * .31, 1.3, -.338, 1.1, .75, .15); }
  // floor board and rider's foot space
  b.rbox("paint", c, .37, .07, .46, .03, 0, .31, -.2).box("rubber", BLK, .33, .012, .4, 0, .35, -.19); for (const x of [-.1, 0, .1]) b.box("rubber", "#2c2f36", .03, .014, .36, x, .354, -.19);
  // body: side panels sweeping up to the tail, dark belly, engine, exhaust
  b.prof("paint", c, [[-.06, .34], [-.04, .7], [.1, .775], [.5, .8], [.9, .83], [.93, .76], [.78, .6], [.5, .5], [.2, .36]], .36, .07, 0, 0, 0, .07).prof("matte", GRY, [[.02, .28], [.02, .5], [.5, .58], [.8, .66], [.74, .52], [.4, .3]], .27, .05, 0, 0, 0, .03);
  b.rbox("metal", "#7d838d", .12, .15, .46, .05, -.12, .27, .42).cyl("metal", "#9aa0aa", .075, .075, .05, -.185, .27, .62, 0, 0, PI / 2).cyl("metal", "#5a5f69", .042, .05, .42, .165, .29, .62, PI / 2 - .13).cyl("rubber", BLK, .028, .028, .02, .165, .317, .835, PI / 2 - .13).rbox("matte", "#c9ced6", .012, .06, .24, .005, .21, .3, .6, .13);
  b.sph("paint", c, .2, 0, .64, .43, .95, .7, 2.0, 20).sph("paint", c, .13, 0, .755, .76, 1.05, .6, 1.3);
  // seat with a small step, grab rail
  b.prof("rubber", BLK, [[-.1, .77], [-.09, .83], [.08, .85], [.36, .855], [.46, .885], [.8, .89], [.84, .84], [.5, .79]], .29, .05, 0, 0, 0, .045);
  for (const d of [-1, 1]) b.tube("metal", BLK, [[d * .15, .83, .5], [d * .175, .87, .72], [d * .14, .9, .92], [0, .905, .96]], .013, 7, 5);
  // back: lamp, blinkers, plate, mudguard
  b.sph("tail", "#ff1a14", .1, 0, .765, .915, 1.1, .5, .4); for (const d of [-1, 1]) b.sph("bulb", "#ff8a10", .034, d * .14, .765, .885, .9, .9, .7);
  b.prof("rubber", BLK, [[.74, .62], [.86, .7], [.95, .42], [.92, .4]], .15, .02, 0, 0, 0, .01).rbox("matte", "#f3f4f6", .2, .12, .012, .006, 0, .56, .925, .27);
  if (driver) { person(b, 0, .86, .2, { shirt, sit: true, arms: [[[-.17, 1.36, .19], [-.32, 1.17, .06], [-.29, 1.085, -.25]], [[.17, 1.36, .19], [.32, 1.17, .06], [.29, 1.085, -.25]]] }); for (const d of [-1, 1]) b.tube("matte", "#2f3546", [[d * .1, .92, .22], [d * .15, .86, -.14], [d * .125, .62, -.17], [d * .12, .42, -.12]], .068, 10, 7).sph("rubber", "#15161a", .06, d * .12, .39, -.18, .85, .65, 1.9).sph("matte", "#8a5a3c", .04, d * .29, 1.085, -.255); b.sph("paint", c === "#e23b3b" ? "#f3f4f6" : "#23262e", .155, 0, 1.68, .2, 1, 1.05, 1.1).box("glass", GL, .2, .1, .04, 0, 1.66, .05); }
  if (bag) b.rbox("matte", bag, .46, .46, .4, .05, 0, 1.22, .72); b.done(g); return pair(g, [[c, .4, .8, 1.5, 0, .5, 0], [shirt, .4, .8, .35, 0, 1.3, .3]]);
}

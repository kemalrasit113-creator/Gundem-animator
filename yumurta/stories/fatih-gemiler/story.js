// Fatih'in gemileri — 22 Nisan 1453: Haliç'in ağzı zincirle kapalı; Osmanlı gemileri Galata'nın arkasındaki tepeden,
// yağlanmış kütüklerin üstünde karadan yürütülüp Haliç'e indirilir.
// One world for the whole story (x≈0): the Golden Horn runs along x (water at -28 < z < -2, x < 62), the chain closes its
// mouth at x = 63, the Bosphorus is x > 64, Galata's hill rises north of the water and the ships' road climbs over it.
// The analogy (a wardrobe on rolling pins) is a small room at x = 300.
// Light: night = moon (cool, shadows) against torches (warm pools); dawn = a low sun from the Bosphorus, pink sky.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { stoneTex, woodTex, wallTex, painted, flat, rng } from '/engine/src/paint.js';
import { Toon, Arm3D, PLUM, flap, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { glow, ribbon } from '/engine/src/fx.js';

export const NAME = 'fatih-gemiler';
export const FPS = 30;
export let DUR = 40;
export const CUES = [];

const S = smoother;
const ramp = (t, a, b) => S((t - a) / (b - a));
const lin = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const lerpN = (a, b, k) => a + (b - a) * k;
const V = (...a) => new THREE.Vector3(...a);
const HDR = (r, g, b) => new THREE.Color().setRGB(r, g, b);
const sstep = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
let W, cast = {}, dyn = {};

function wordTimes(words) {
  const norm = s => s.toLocaleLowerCase('tr-TR').replace(/[^\p{L}\p{N}]/gu, '');
  return (w, n = 1) => { let k = 0; for (const x of words) if (norm(x.word) === norm(w) && ++k === n) return x.start; throw new Error('word not found: ' + w); };
}
function shadows(g) {
  g.traverse(o => {
    if (!o.isMesh) return;
    if (o.material.isMeshLambertMaterial) o.receiveShadow = true;
    if (!o.userData.noShadow && /Box|Cylinder|Extrude|Cone|Sphere|Torus|Buffer/.test(o.geometry.type) && !o.userData.ground) o.castShadow = true;
  });
}

// ---------------------------------------------------------------- TERRAIN
function H(x, z) {
  const a = Math.min(z + 2, 64 - x);                     // inside the north land (Galata) by this many metres
  const bank = sstep(0, 5, a);
  const hill = 15.5 * Math.exp(-(((x - 37) / 19) ** 2 + ((z - 31) / 17) ** 2)) + 3 * Math.exp(-(((x - 5) / 22) ** 2 + ((z - 34) / 14) ** 2));
  const hN = -3 + bank * (3.8 + hill * sstep(2, 12, a));
  const b = Math.min(-28 - z, 62 - x);                   // the city (south) land
  const hS = -3 + sstep(0, 3, b) * 4.6 + sstep(8, 40, b) * 5;
  return Math.max(hN, hS);
}
const PATH_XZ = [[76, 44], [64, 44], [54, 42], [44, 36], [36, 29], [28, 20], [20, 10], [14, 2], [10, -6], [7, -12]];
function pathHeight(x, z) { return Math.max(H(x, z), 0) + .34; }       // the hull rests on logs (r .2) on the ground, or floats

function buildWorld(scene) {
  const g = new THREE.Group(); scene.add(g); dyn.world = g;
  // path curve (the ships' road): y follows the ground, then the water
  const pts = PATH_XZ.map(([x, z]) => V(x, 0, z));
  const flatCurve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const samp = flatCurve.getSpacedPoints(400).map(p => V(p.x, pathHeight(p.x, p.z), p.z));
  const sm = samp.map((p, i) => { let y = 0, n = 0; for (let k = -4; k <= 4; k++) { const q = samp[Math.max(0, Math.min(samp.length - 1, i + k))]; y += q.y; n++; } return V(p.x, y / n, p.z); });
  dyn.road = new THREE.CatmullRomCurve3(sm.filter((_, i) => i % 4 === 0 || i === sm.length - 1));
  dyn.roadLen = dyn.road.getLength();
  const road2d = flatCurve.getSpacedPoints(300);
  const roadDist = (x, z) => { let d = 1e9; for (const p of road2d) d = Math.min(d, (p.x - x) ** 2 + (p.z - z) ** 2); return Math.sqrt(d); };
  dyn.roadDist = roadDist;
  // ground mesh with vertex colours
  const geo = new THREE.PlaneGeometry(900, 700, 300, 230); geo.rotateX(-Math.PI / 2); geo.translate(20, 0, -10);
  const pos = geo.attributes.position, col = [], R = rng(3), cc = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), h = H(x, z), d = roadDist(x, z);
    let y = h; if (d < 3.2 && h > -.5) y = lerpN(Math.max(h, 0), dyn.road.getPointAt(0).y * 0 + pathHeight(x, z) - .34, 1 - sstep(2, 3.2, d));
    pos.setY(i, y);
    const n = R() * .06;
    if (h < .25) cc.set('#c9b48a');                                         // sand at the waterline
    else if (z < -27) cc.set('#b7a27e');                                    // the city's ground
    else cc.set('#5f9a4c').offsetHSL(n - .03, 0, n - .03 + Math.min(.08, h * .004));
    if (d < 2.6 && h > -.4) cc.lerp(new THREE.Color('#a07a4c'), 1 - sstep(1.8, 2.6, d));
    col.push(cc.r, cc.g, cc.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true })); ground.userData.ground = true; g.add(ground);
  // water: a painted ripple texture, colour set per time of day
  const wc = document.createElement('canvas'); wc.width = wc.height = 512; const wg = wc.getContext('2d');
  wg.fillStyle = '#ffffff'; wg.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 420; i++) { wg.strokeStyle = `rgba(160,190,235,${.25 + R() * .35})`; wg.lineWidth = 2 + R() * 3; const x = R() * 512, y = R() * 512, w = 14 + R() * 40; wg.beginPath(); wg.moveTo(x, y); wg.quadraticCurveTo(x + w / 2, y - 5, x + w, y); wg.stroke(); }
  const wt = new THREE.CanvasTexture(wc); wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.repeat.set(86, 66); wt.colorSpace = THREE.SRGBColorSpace;
  dyn.water = new THREE.Mesh(new THREE.PlaneGeometry(900, 700), new THREE.MeshLambertMaterial({ map: wt, color: '#3c63b8' }));
  dyn.water.rotation.x = -Math.PI / 2; dyn.water.position.set(20, 0, -10); dyn.water.userData.ground = true; g.add(dyn.water);
  // trees: cypresses and round trees on the hill, none on the road
  const cyp = [], rnd = [];
  for (let i = 0; i < 900 && cyp.length + rnd.length < 170; i++) {
    const x = -50 + R() * 116, z = 2 + R() * 70, h = H(x, z);
    if (h < 1.5 || roadDist(x, z) < 6.5) continue;
    (R() < .45 ? cyp : rnd).push([x, h, z, .8 + R() * .5]);
  }
  const inst = (geo, mat, list, f) => { const m = new THREE.InstancedMesh(geo, mat, list.length), M = new THREE.Matrix4(); list.forEach((p, i) => { f(M, p); m.setMatrixAt(i, M); }); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
  const cg = new THREE.ConeGeometry(.9, 6.5, 8); cg.translate(0, 3.6, 0);
  inst(cg, flat('#2f6a46'), cyp, (M, p) => M.makeScale(p[3], p[3] * 1.1, p[3]).setPosition(p[0], p[1], p[2]));
  const rg = new THREE.IcosahedronGeometry(2.2, 1); rg.translate(0, 3.4, 0);
  inst(rg, flat('#4f8a44'), rnd, (M, p) => M.makeScale(p[3], p[3] * .85, p[3]).setPosition(p[0], p[1], p[2]));
  const tg = new THREE.CylinderGeometry(.18, .25, 2, 6); tg.translate(0, 1, 0);
  inst(tg, flat('#6a4a30'), rnd, (M, p) => M.makeScale(p[3], p[3], p[3]).setPosition(p[0], p[1], p[2]));
  buildWalls(g, R); buildChain(g); buildLogs(g);
  // Galata's tower on the north shore at the chain's end
  const gt = new THREE.Group(); gt.position.set(60, H(60, 2), 2); g.add(gt);
  const stM = painted(stoneTex({ base: '#d9c7a2', rep: [2, 3] }));
  const tw = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.7, 14, 20), stM); tw.position.y = 7; gt.add(tw);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(3, 4.5, 20), flat('#4a5a8a')); cap.position.y = 16.2; gt.add(cap);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 2.9, .6, 20), flat('#b8a27c')); rim.position.y = 14.1; gt.add(rim);
  shadows(g);
}

// sea walls of the city along z = -28.5, towers, a chain tower at x = 61; houses and domes behind them
function buildWalls(g, R) {
  const stM = painted(stoneTex({ base: '#d8c6a0', seam: '#8a7458', rep: [30, 2] })), stT = painted(stoneTex({ base: '#cdb890', seam: '#806a4e', rep: [3, 3] }));
  const wall = new THREE.Mesh(new THREE.BoxGeometry(124, 6, 3), stM); wall.position.set(0, 3 + 1.6, -30); g.add(wall);
  const walk = new THREE.Mesh(new THREE.BoxGeometry(124, .2, 3.2), flat('#bba783')); walk.position.set(0, 7.7, -30); g.add(walk);
  const merl = new THREE.BoxGeometry(.9, 1.1, .5), mM = flat('#d8c6a0'), ml = [];
  for (let x = -61.5; x < 62; x += 1.6) ml.push(x);
  const mi = new THREE.InstancedMesh(merl, mM, ml.length), M4 = new THREE.Matrix4(); ml.forEach((x, i) => { M4.makeTranslation(x, 8.15, -28.65); mi.setMatrixAt(i, M4); }); g.add(mi);
  dyn.towers = [];
  for (let x = -56; x <= 61; x += 13) {
    const big = x > 55, t = new THREE.Mesh(new THREE.BoxGeometry(big ? 6 : 4.4, big ? 13 : 10, big ? 6 : 4.4), stT); t.position.set(x, (big ? 6.5 : 5) + 1.6, -30); g.add(t);
    const tm = big ? 13 + 1.6 : 10 + 1.6;
    for (let k = -2; k <= 2; k++) for (const [dx, dz] of [[k, -1], [k, 1], [-1, k], [1, k]]) {
      const s = big ? 1.25 : .9, m = new THREE.Mesh(new THREE.BoxGeometry(.7, 1, .7), mM); m.position.set(x + dx * s * (Math.abs(dx) === 1 && Math.abs(dz) !== 1 ? 1.9 : 1), tm + .5, -30 + dz * s * (Math.abs(dz) === 1 && Math.abs(dx) !== 1 ? 1.9 : 1)); if ((k + 9) % 2 === 0) g.add(m);
    }
    dyn.towers.push(V(x, tm, -30));
  }
  // banded brick courses (red lines) on the wall's water face, as on the real sea walls
  for (const y of [3.2, 5.6]) { const b = new THREE.Mesh(new THREE.BoxGeometry(124, .3, .1), flat('#b0503a')); b.position.set(0, y, -28.46); b.userData.noShadow = true; g.add(b); }
  // the city: houses (instanced), a few domes; warm windows at night
  const hs = [], R2 = rng(17);
  for (let i = 0; i < 260; i++) { const x = -60 + R2() * 120, z = -34 - R2() * 50; if (Math.hypot(x - 18, z + 52) < 13) continue; hs.push([x, H(x, z), z, 2.5 + R2() * 3, 2 + R2() * 4, 2.5 + R2() * 3, R2()]); }
  const hg = new THREE.BoxGeometry(1, 1, 1); hg.translate(0, .5, 0);
  const hm = new THREE.InstancedMesh(hg, new THREE.MeshLambertMaterial({ color: '#ffffff' }), hs.length), C = new THREE.Color();
  hs.forEach((p, i) => { M4.makeScale(p[3], p[4], p[5]).setPosition(p[0], p[1], p[2]); hm.setMatrixAt(i, M4); hm.setColorAt(i, C.set(['#e9d8b8', '#d9b896', '#f0e2c6', '#c99a7a', '#e2c9a0'][Math.floor(p[6] * 5)])); });
  g.add(hm);
  const rf = new THREE.ConeGeometry(.75, .7, 4); rf.rotateY(Math.PI / 4); rf.translate(0, .35, 0);
  const rm = new THREE.InstancedMesh(rf, flat('#b0503a'), hs.length);
  hs.forEach((p, i) => { M4.makeScale(p[3], p[3] * .8, p[5]).setPosition(p[0], p[1] + p[4], p[2]); rm.setMatrixAt(i, M4); }); g.add(rm);
  const domeM = flat('#9aa8c8'), body = painted(stoneTex({ base: '#d8a888', rep: [3, 2] }));
  for (const [x, z, r] of [[18, -52, 9], [-22, -46, 4], [40, -44, 3.5], [-44, -58, 4.5]]) {
    const y = H(x, z), b = new THREE.Mesh(new THREE.BoxGeometry(r * 2.4, r * 1.3, r * 2.4), body); b.position.set(x, y + r * .65, z); g.add(b);
    const d = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), domeM); d.position.set(x, y + r * 1.3, z); g.add(d);
  }
  // warm windows: tiny HDR squares on the houses' north faces (they bloom at night only)
  const wn = [], R3 = rng(29);
  hs.forEach(p => { if (R3() < .55) wn.push([p[0] + (R3() - .5) * p[3] * .6, p[1] + p[4] * (.35 + R3() * .3), p[2] + p[5] / 2 + .02]); });
  const wgeo = new THREE.PlaneGeometry(.5, .6);
  dyn.windows = new THREE.InstancedMesh(wgeo, new THREE.MeshBasicMaterial({ color: HDR(2.2, 1.4, .55) }), wn.length);
  wn.forEach((p, i) => { M4.makeTranslation(...p); dyn.windows.setMatrixAt(i, M4); }); dyn.windows.userData.noShadow = true; g.add(dyn.windows);
}

// The chain: big iron links floating on wooden floats from the city's chain tower (61,-27) to the Galata shore (63,-2)
function buildChain(g) {
  const A = V(61.5, 1.0, -27), B = V(63, .9, -1.5), n = 34;
  const lg = new THREE.TorusGeometry(.5, .13, 8, 16); lg.scale(1.45, 1, 1);
  const lm = new THREE.InstancedMesh(lg, flat('#4a4c5a'), n), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  const dir = B.clone().sub(A).normalize(), yaw = Math.atan2(-dir.z, dir.x);
  dyn.chainPts = [];
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1), p = A.clone().lerp(B, u); p.y = .32 + .12 * Math.sin(u * 40) * 0 + (1 - Math.sin(u * Math.PI)) * .8;
    E.set(i % 2 ? Math.PI / 2 : 0, yaw, 0, 'YXZ'); Q.setFromEuler(E); M.compose(p, Q, V(1, 1, 1)); lm.setMatrixAt(i, M); dyn.chainPts.push(p);
  }
  g.add(lm); dyn.chain = lm;
  const fg = new THREE.CylinderGeometry(.42, .42, 1.6, 10); fg.rotateX(Math.PI / 2);
  const fm = new THREE.InstancedMesh(fg, painted(woodTex({ base: '#8a5a34' })), 13);
  for (let i = 0; i < 13; i++) { const p = A.clone().lerp(B, (i + .5) / 13); E.set(0, yaw + Math.PI / 2, 0); Q.setFromEuler(E); M.compose(V(p.x, .05, p.z), Q, V(1, 1, 1)); fm.setMatrixAt(i, M); }
  g.add(fm);
  // anchor: a short pier and post at both ends
  for (const p of [A, B]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(.35, .4, 3, 10), flat('#5a3a28')); post.position.set(p.x, 1, p.z); g.add(post); }
}

// The logs of the road: laid across the path every 1.5 m. They appear one by one ("diziliyor"), then shine with oil.
function buildLogs(g) {
  const lg = new THREE.CylinderGeometry(.2, .2, 3.4, 10); lg.rotateZ(Math.PI / 2);
  const step = 1.5, n = Math.floor(dyn.roadLen / step);
  dyn.logMat = painted(woodTex({ base: '#d09a5a', plank: 128, rep: [1, 1] }), { emissive: new THREE.Color('#000000') });
  dyn.logs = new THREE.InstancedMesh(lg, dyn.logMat, n); dyn.logs.castShadow = dyn.logs.receiveShadow = true;
  dyn.logInfo = [];
  for (let i = 0; i < n; i++) {
    const s = (i + .5) * step / dyn.roadLen, p = dyn.road.getPointAt(s), tg = dyn.road.getTangentAt(s);
    const yaw = Math.atan2(-tg.z, tg.x), y = Math.max(H(p.x, p.z), -1) + .2;
    dyn.logInfo.push({ s, p: V(p.x, y, p.z), yaw, wet: H(p.x, p.z) < .2 });
  }
  g.add(dyn.logs);
}
function setLogs(t, appear, roll) {
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  dyn.logInfo.forEach((l, i) => {
    const k = appear(l.s), sc = k <= 0 ? 1e-4 : S(Math.min(1, k)) * (1 + .25 * Math.sin(Math.min(1, k) * Math.PI));
    E.set(roll(l.s), l.yaw, 0, 'YZX'); Q.setFromEuler(E);
    M.compose(V(l.p.x, l.p.y + (1 - Math.min(1, k)) * 1.2, l.p.z), Q, V(sc, sc, sc)); dyn.logs.setMatrixAt(i, M);
  });
  dyn.logs.instanceMatrix.needsUpdate = true;
}

// ---------------------------------------------------------------- SHIPS
// A galley: pointed bow, rounded stern, a red band, a deck, a mast with a furled lateen sail, oars, a red flag.
// Parts are merged by material, so a fleet is a few InstancedMeshes.
function shipParts() {
  const L = 11, Wd = 2.6, Hh = 1.5;
  const sh = new THREE.Shape(); sh.moveTo(L * .5, 0); sh.quadraticCurveTo(L * .2, Wd * .5, -L * .2, Wd * .5); sh.quadraticCurveTo(-L * .5, Wd * .48, -L * .5, 0);
  sh.quadraticCurveTo(-L * .5, -Wd * .48, -L * .2, -Wd * .5); sh.quadraticCurveTo(L * .2, -Wd * .5, L * .5, 0);
  const hull = new THREE.ExtrudeGeometry(sh, { depth: Hh, bevelEnabled: false, curveSegments: 10 }); hull.rotateX(-Math.PI / 2);
  const hp = hull.attributes.position;
  for (let i = 0; i < hp.count; i++) {
    const y = hp.getY(i), x = hp.getX(i), k = y / Hh;                       // narrow keel, bow and stern sweep up
    hp.setZ(i, hp.getZ(i) * (.38 + .62 * k)); hp.setY(i, y + (Math.abs(x) / (L * .5)) ** 3 * .9 * (k > .5 ? 1 : .4));
  }
  hull.computeVertexNormals();
  const band = new THREE.ExtrudeGeometry(sh, { depth: .26, bevelEnabled: false, curveSegments: 10 }); band.rotateX(-Math.PI / 2); band.scale(1.012, 1, 1.04);
  const bp = band.attributes.position; for (let i = 0; i < bp.count; i++) { const x = bp.getX(i); bp.setY(i, bp.getY(i) + Hh - .42 + (Math.abs(x) / (L * .5)) ** 3 * .9); } band.computeVertexNormals();
  const deck = new THREE.ShapeGeometry(sh, 10); deck.rotateX(-Math.PI / 2); deck.scale(.94, 1, .9); deck.translate(0, Hh - .12, 0);
  const wood = [];
  const mast = new THREE.CylinderGeometry(.09, .12, 6, 8); mast.translate(.8, Hh + 3.0, 0); wood.push(mast);
  const yard = new THREE.CylinderGeometry(.06, .06, 6.5, 6); yard.rotateZ(Math.PI / 2 - .3); yard.translate(.8, Hh + 5.6, 0); wood.push(yard);
  for (let k = 0; k < 9; k++) for (const s of [-1, 1]) {
    const o = new THREE.BoxGeometry(.08, .06, 3.2); o.rotateX(s * .35); o.translate(-3.2 + k * .85, Hh - .35, s * 2.4); wood.push(o);
  }
  const stern = new THREE.CylinderGeometry(.05, .05, 2.2, 6); stern.translate(-L * .5 + .3, Hh + 1.6, 0); wood.push(stern);
  const sail = new THREE.CylinderGeometry(.2, .16, 6, 10); sail.rotateZ(Math.PI / 2 - .3); sail.translate(.8, Hh + 5.38, 0);
  const flag = new THREE.PlaneGeometry(1.4, .9); flag.translate(-L * .5 + 1.0, Hh + 2.3, 0);
  const cabin = new THREE.BoxGeometry(2.2, .8, 2.0); cabin.translate(-L * .5 + 2.2, Hh + .3, 0);
  return { hull, band, deck, wood: mergeGeometries(wood), sail, flag, cabin, L, Hh };
}
function makeShip(P, mats) {
  const g = new THREE.Group();
  for (const k of ['hull', 'band', 'deck', 'wood', 'sail', 'flag', 'cabin']) { const m = new THREE.Mesh(P[k], mats[k]); if (k === 'flag') m.userData.noShadow = true; g.add(m); }
  return g;
}
function fleet(scene, P, mats, list) {
  const out = {};
  for (const k of ['hull', 'band', 'deck', 'wood', 'sail', 'flag', 'cabin']) {
    const m = new THREE.InstancedMesh(P[k], mats[k], list.length); const M = new THREE.Matrix4(), Q = new THREE.Quaternion();
    list.forEach((p, i) => { Q.setFromAxisAngle(V(0, 1, 0), p[2]); M.compose(V(p[0], -.15, p[1]), Q, V(1, 1, 1)); m.setMatrixAt(i, M); });
    m.castShadow = k !== 'flag'; m.receiveShadow = true; scene.add(m); out[k] = m;
  }
  out.show = v => Object.values(out).forEach(m => { if (m.isObject3D) m.visible = v; });
  return out;
}

// ---------------------------------------------------------------- OXEN (3D, low-poly, they walk)
function ox() {
  const g = new THREE.Group(), hide = flat('#8a5a3a'), dark = flat('#5a3a28'), horn = flat('#efe2c6');
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), hide); body.scale.set(1.25, .62, .55); body.position.y = 1.25; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.42, 12, 8), hide); head.scale.set(1.1, .9, .85); head.position.set(1.35, 1.35, 0); g.add(head);
  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(.25, 10, 8), flat('#c89a7a')); muzzle.position.set(1.72, 1.2, 0); g.add(muzzle);
  for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.ConeGeometry(.07, .5, 6), horn); h.position.set(1.3, 1.72, s * .36); h.rotation.x = -s * .9; g.add(h); }
  g.legs = [];
  for (const [x, z] of [[.75, .3], [.75, -.3], [-.75, .3], [-.75, -.3]]) {
    const pv = new THREE.Group(); pv.position.set(x, 1.0, z); g.add(pv);
    const l = new THREE.Mesh(new THREE.CylinderGeometry(.11, .09, 1, 6), dark); l.position.y = -.5; pv.add(l); g.legs.push(pv);
  }
  const yoke = new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, 2.6, 6), flat('#6a4a2a')); yoke.rotation.x = Math.PI / 2; yoke.position.set(1.0, 1.85, 0); g.add(yoke); g.yoke = yoke;
  return g;
}

// ---------------------------------------------------------------- ROOM (x = 300): a wardrobe on rolling pins
function buildRoom(scene) {
  const g = new THREE.Group(); g.position.x = 300; scene.add(g); dyn.room = g;
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(10, 12), painted(woodTex({ base: '#c08a50', rep: [3, 2] }))); fl.rotation.x = -Math.PI / 2; g.add(fl);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(12, 6), painted(wallTex({ base: '#9fc8d8', frame: '#4a4458', cols: 3, rows: [1], night: false }))); back.position.set(0, 3, -2.2); g.add(back);
  const side = new THREE.Mesh(new THREE.PlaneGeometry(12, 6), flat('#e8d2a8')); side.position.set(-3.6, 3, 3.8); side.rotation.y = Math.PI / 2; g.add(side);
  const base = new THREE.Mesh(new THREE.BoxGeometry(8, .14, .04), flat('#7a5236')); base.position.set(0, .07, -2.17); g.add(base);
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.4), flat('#c8403a')); rug.rotation.x = -Math.PI / 2; rug.position.set(2.4, .005, .6); g.add(rug);
  // wardrobe
  const w = new THREE.Group(); g.add(w); dyn.wardrobe = w;
  const wm = painted(woodTex({ base: '#8a5230', plank: 96, rep: [1, 1], vertical: true }));
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.1, .62), wm); body.position.y = 1.05 + .09; w.add(body);
  for (const s of [-1, 1]) { const d = new THREE.Mesh(new THREE.BoxGeometry(.58, 1.8, .05), painted(woodTex({ base: '#a0663a', plank: 96, vertical: true }))); d.position.set(s * .31, 1.12, .33); w.add(d);
    const k = new THREE.Mesh(new THREE.SphereGeometry(.035, 8, 6), flat('#e8b84a')); k.position.set(s * .06, 1.15, .37); w.add(k); }
  const crown = new THREE.Mesh(new THREE.BoxGeometry(1.42, .12, .7), wm); crown.position.y = 2.24; w.add(crown);
  dyn.pins = [];
  for (let i = 0; i < 3; i++) { const pg = new THREE.Group(), p = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, .9, 12), painted(woodTex({ base: '#f0d098' }))); p.rotation.x = Math.PI / 2; pg.add(p);
    for (const e of [-1, 1]) { const h = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .18, 8), flat('#c89a5a')); h.rotation.x = Math.PI / 2; h.position.z = e * .54; pg.add(h); }
    g.add(pg); dyn.pins.push(pg); }
  const L = new THREE.Group();
  L.add(new THREE.HemisphereLight('#dfe8ff', '#8a7a9a', 2.2));
  const sun = new THREE.DirectionalLight('#ffd49a', 3.2); sun.position.set(304, 5, 4); sun.target.position.set(300, 0, -.5); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: .5, far: 20 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .02; sun.shadow.radius = 3;
  L.add(sun); L.add(sun.target); scene.add(L); dyn.roomL = L;
  shadows(g);
}

// ---------------------------------------------------------------- SKY + LIGHT
function skyTex(stops) {
  const c = document.createElement('canvas'); c.width = 16; c.height = 512; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 512); stops.forEach(([o, col]) => gr.addColorStop(o, col)); g.fillStyle = gr; g.fillRect(0, 0, 16, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function buildSky(scene) {
  const geo = new THREE.SphereGeometry(330, 32, 16);
  const mk = (stops, ro) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: skyTex(stops), side: THREE.BackSide, transparent: true, depthWrite: false, fog: false })); m.renderOrder = ro; scene.add(m); return m; };
  dyn.skyN = mk([[0, '#0d1238'], [.36, '#22307a'], [.5, '#5a5aa8'], [.56, '#3a3a7a'], [1, '#2a2a5a']], -10);
  dyn.skyD = mk([[0, '#4a86d8'], [.34, '#8cb8ec'], [.47, '#ffc4a0'], [.51, '#ffe0b0'], [.56, '#e8c8b8'], [1, '#c8b0b8']], -9);
  // moon (HDR: it blooms) and stars
  dyn.moon = new THREE.Mesh(new THREE.CircleGeometry(9, 40), new THREE.MeshBasicMaterial({ color: HDR(1.7, 1.75, 1.9), fog: false }));
  dyn.moon.position.set(130, 120, 250); dyn.moon.lookAt(0, 0, 0); scene.add(dyn.moon);
  const sp = [], R = rng(41);
  for (let i = 0; i < 700; i++) { const a = R() * 6.283, e = .12 + R() * 1.3, r = 320; sp.push(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  dyn.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: HDR(1.3, 1.3, 1.5), size: 1.6, sizeAttenuation: false, transparent: true, fog: false })); scene.add(dyn.stars);
  dyn.sun = new THREE.Mesh(new THREE.CircleGeometry(10, 40), new THREE.MeshBasicMaterial({ color: HDR(2.6, 1.9, 1.1), fog: false }));
  dyn.sun.position.set(320, 22, -40); dyn.sun.lookAt(0, 0, 0); scene.add(dyn.sun);
  // lights
  dyn.hemi = new THREE.HemisphereLight('#6a7ae0', '#2a2450', 1.3); scene.add(dyn.hemi);
  dyn.key = new THREE.DirectionalLight('#a8baff', 1.8); dyn.key.castShadow = true;
  dyn.key.shadow.mapSize.set(2048, 2048); Object.assign(dyn.key.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 160 });
  dyn.key.shadow.bias = -.0008; dyn.key.shadow.normalBias = .04; dyn.key.shadow.radius = 3; scene.add(dyn.key); scene.add(dyn.key.target);
  dyn.torchLights = [0, 1, 2, 3].map(() => { const l = new THREE.PointLight('#ffa850', 14, 14, 1.6); scene.add(l); return l; });
  scene.fog = new THREE.Fog('#141a40', 90, 300);
}

// ---------------------------------------------------------------- CAST
export const LOOK = {
  fatih: { hat: 'sarik-big', beard: '#3a2a22', beardLen: .45, mustache: '#3a2a22', body: 'robe', cloth: '#2f6a4a', trim: '#e8b23e', sash: '#c23a40', height: 1.78 },
  yen1: { hat: 'bork', cloth: '#2f5aa8', buttons: '#e8b23e', mustache: '#3a2a24', height: 1.7 },
  yen2: { hat: 'bork', cloth: '#b8323a', buttons: '#e8b23e', mustache: '#4a3020', height: 1.66, headW: 268 },
  yen3: { hat: 'bork', cloth: '#3a7a5a', buttons: '#e8b23e', mustache: '#2a2020', height: 1.72, headW: 280, headH: 262 },
  biz1: { hat: 'kask', cloth: '#7a3a8a', trim: '#e8b23e', beard: '#6a4a30', beardLen: .5, height: 1.7 },
  biz2: { hat: 'kask', hatColor: '#b8a46a', cloth: '#3a5aa8', mustache: '#5a3a24', height: 1.64, headW: 262 },
  adam: { cloth: '#e0a040', hair: '#3a2a24', mustache: '#3a2a24', height: 1.72 },
};

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  W = wordTimes(ctx.words);
  DUR = Math.ceil((ctx.words[ctx.words.length - 1].end + .6) * FPS) / FPS;
  const { scene } = ctx;
  scene.background = new THREE.Color('#0d1238');
  buildSky(scene); buildWorld(scene); buildRoom(scene);
  const P = shipParts();
  const mats = { hull: painted(woodTex({ base: '#6a4428', plank: 40, rep: [3, 1] })), band: flat('#b8323a'), deck: painted(woodTex({ base: '#c49a62', rep: [4, 1] })),
    wood: flat('#5a3a24'), sail: flat('#f2ead8'), flag: flat('#c8282e', { side: THREE.DoubleSide }), cabin: painted(woodTex({ base: '#8a5a34' })) };
  dyn.P = P;
  dyn.ship = makeShip(P, mats); scene.add(dyn.ship); shadows(dyn.ship);
  dyn.ship2 = makeShip(P, mats); scene.add(dyn.ship2); shadows(dyn.ship2);
  // the fleet outside the chain (night), and inside the Golden Horn (dawn)
  const R = rng(7), out = [], inn = [];
  for (let i = 0; i < 22; i++) out.push([76 + R() * 36, 2 + R() * 34, Math.PI / 2 + (R() - .5) * .5]);
  for (let i = 0; i < 46; i++) { const x = -40 + R() * 95, z = -24 + R() * 17; if (Math.hypot(x - 8, z + 10) < 7) continue; inn.push([x, z, Math.PI + (R() - .5) * .8]); }
  dyn.fleetOut = fleet(scene, P, mats, out); dyn.fleetIn = fleet(scene, P, mats, inn);
  dyn.lanterns = out.map(p => glow(scene, [p[0] - 5.2 * Math.cos(p[2]), 2.6, p[1] + 5.2 * Math.sin(p[2])], '#ffb050', 1.6, .9));
  // oxen: four, in two pairs
  dyn.oxen = [0, 1, 2, 3].map(() => { const o = ox(); scene.add(o); shadows(o); return o; });
  dyn.ropeM = flat('#d8b878');
  dyn.ropes = Array.from({ length: 8 }, () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, 1, 5), dyn.ropeM); m.castShadow = true; scene.add(m); return m; });
  // torches: flames on poles along the road and in soldiers' hands (glow sprites + HDR cores)
  dyn.flames = [0, 1, 2, 3].map(() => {
    const core = new THREE.Mesh(new THREE.ConeGeometry(.12, .45, 8), new THREE.MeshBasicMaterial({ color: HDR(3.2, 1.9, .55) })); core.layers.set(1); scene.add(core);
    return { core, halo: glow(scene, [0, 0, 0], '#ffa040', 1.6, .55) };
  });
  dyn.route = ribbon(scene, [...PATH_XZ.map(([x, z]) => [x, pathHeight(x, z) + 2.2, z])], { radius: .38, color: '#ffd070' });
  dyn.oilSpark = glow(scene, [0, 0, 0], '#fff2c0', .5, .8);
  for (const [k, l] of Object.entries(LOOK)) cast[k] = new Toon(l, scene);
  cast.yen4 = new Toon(LOOK.yen1, scene); cast.yen5 = new Toon(LOOK.yen2, scene);
  dyn.cam = cameraPath();
  const cue = (t, type, extra = {}) => CUES.push({ t: +t.toFixed(3), type, ...extra });
  cue(W('Bakın') - .12, 'whoosh'); cue(W('Ama') - .1, 'whoosh'); cue(W('Tıpkı'), 'cut'); cue(W('Sabah') - .12, 'whoosh');
  cue(W('yürüttü.'), 'boom'); cue(W('giremiyordu.'), 'chain'); cue(W('gülüyor:'), 'laugh', { dur: W('Ama') - W('gülüyor:') - .3 });
  cue(W('kütükler'), 'thuds', { dur: W('hepsi') - W('kütükler') }); cue(W('yağla'), 'pour', { dur: 1.2 }); cue(W('çekiliyor,'), 'creak', { dur: W('Tıpkı') - W('çekiliyor,') });
  cue(W('yuvarlamak'), 'roll', { dur: 1.4 }); cue(W('inanamıyor.'), 'gasp'); cue(W('Yetmişe'), 'horn'); cue(W('kırılmadı.'), 'boom'); cue(W('dolaşıldı.'), 'shimmer');
}

// ship pose on the road: u = 0..1 along it; the hull pitches with the slope
function poseOnRoad(obj, u) {
  const p = dyn.road.getPointAt(u), tg = dyn.road.getTangentAt(u);
  obj.position.copy(p);
  const yaw = Math.atan2(-tg.z, tg.x), pitch = Math.asin(Math.max(-1, Math.min(1, tg.y)));
  obj.rotation.set(0, yaw, pitch, 'YZX');
  return { p, tg, yaw };
}
const roadAt = (u) => dyn.road.getPointAt(Math.max(0, Math.min(1, u)));
const roadSide = (u, side, up = 0) => { const p = roadAt(u), tg = dyn.road.getTangentAt(Math.max(0, Math.min(1, u))), r = V(-tg.z, 0, tg.x).normalize(); return p.addScaledVector(r, side).add(V(0, up, 0)); };
function rope(m, a, b) { const d = b.clone().sub(a), len = d.length(); m.visible = true; m.position.copy(a).lerp(b, .5); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); }

// ---------------------------------------------------------------- CAMERA
// road fractions: CREST ≈ the hill top, SHORE = where the road leaves the Bosphorus
const CREST = .44, SHORE = .12, FU = .17;
function cameraPath() {
  const t = W;
  const c = u => roadAt(u).toArray();
  const at = (u, side, up, fw = 0) => { const p = roadSide(u, side, up); const tg = dyn.road.getTangentAt(u); p.addScaledVector(tg, fw); p.y = Math.max(p.y, Math.max(H(p.x, p.z), 0) + up); return p.toArray(); };
  const F = roadSide(FU, -3, 0); F.y = H(F.x, F.z);
  const keys = [
    // hook: low beside the logs, the bow comes over the crest against the moon -> rise: the whole road down to the water
    { t: 0, pos: at(CREST + .07, 12, 3.2), look: at(CREST - .03, 0, 2.6), fov: 50, creep: .3, drift: .05 },
    { t: t('gecede') - .1, dur: 1.4, pos: at(CREST + .12, 24, 14), look: at(CREST - .07, 0, 0), fov: 54, creep: .25 },
    // the chain across the mouth, from above the Galata shore; ships outside
    { t: t('Bakın') + .2, dur: .32, move: 'whip', pos: [86, 7, -27], look: [62, 1, -12], fov: 50, creep: .27 },
    { t: t('zincir') - .1, dur: 1.2, pos: [66.5, 1.3, -21], look: [62.4, .6, -10], fov: 48, creep: .25 },
    { t: t('hiçbir') - .2, dur: 1.2, pos: [77, 4.2, -6.5], look: [63, 1, -14], fov: 50, creep: .3 },
    // on the walls: the soldiers laugh
    { t: t('Surlardaki') + .3, dur: .6, pos: [53.5, 9.3, -24.5], look: [56.2, 9, -29.6], fov: 44, creep: .25 },
    // the hill: Fatih points over it
    { t: t('Ama') + .1, dur: .32, move: 'whip', pos: at(FU - .028, .8, 1.5), look: [F.x, F.y + 1.25, F.z], fov: 46, creep: .28 },
    { t: t('karadan') - .2, dur: 1.4, pos: at(FU - .03, -5.6, 1.7), look: at(FU + .04, -2, 1.5), fov: 54, creep: .26 },
    // logs laid up the hill, then oiled
    { t: t('Galatanın') + .2, dur: .8, pos: at(.42, 5, 3.4), look: at(.3, 0, .2), fov: 52, creep: .2, drift: .08 },
    { t: t('yağla') - .2, dur: 1.1, pos: at(.33, 1.2, 2.6), look: at(.303, -2.1, .8), fov: 50, creep: .28 },
    // the ship hauled up: oxen and men on the ropes
    { t: t('Gemiler') - .1, dur: .6, pos: at(.2, -10, 3.5), look: at(.17, 0, 2), fov: 52, creep: .24, drift: .1 },
    { t: t('öküzler') - .1, dur: .8, pos: at(.3, 14, 6), look: at(.28, 0, 1.2), fov: 50, creep: .26 },
    // analogy
    { t: t('Tıpkı'), move: 'cut', pos: [299.0, 1.5, 5.6], look: [298.7, 1, -.6], fov: 48, creep: .26 },
    { t: t('oklava') - .15, dur: .9, pos: [299.0, .6, 2.6], look: [298.9, .3, -.5], fov: 50, creep: .3 },
    // dawn: on the walls, the soldiers can't believe it; then the harbour full of ships behind the chain
    { t: t('Sabah') + .05, dur: .32, move: 'whip', pos: [40.5, 9.4, -25.4], look: [43.2, 9.2, -30], fov: 44, creep: .25 },
    { t: t('Yetmişe') - .1, dur: 1.0, pos: [-22, 24, -34], look: [34, 0, -12], fov: 50, creep: .22 },
    // aerial: the chain untouched, the route glowing over the hill
    { t: t('Yani') - .1, dur: 1.6, pos: [92, 62, -70], look: [40, 2, 4], fov: 52, creep: .12, drift: .3 },
  ];
  for (let i = 1; i < keys.length; i++) if (keys[i].move !== 'cut') keys[i].dur = Math.max(.28, Math.min(keys[i].dur ?? 1, keys[i].t - keys[i - 1].t - .45));
  const cp = new CamPath(keys, { fps: FPS });
  cp.kick(t('yürüttü.') + .03, .8); cp.kick(t('giremiyordu.') + .05, .6); cp.kick(t('inanamıyor.') + .05, .5);
  return cp;
}

// ---------------------------------------------------------------- PER FRAME
const NIGHT = '#d6d1f2', DAY = '#ece4f2', WARM = '#ffb45a';
export function frame(t, ctx) {
  const { cam, env } = ctx, T = W;
  const cp = dyn.cam.apply(cam, t);
  const where = cam.position.x > 200 ? 'room' : 'world';
  const A = (w, n) => W(w, n) - 2 / FPS;
  const bl = (seed, ...sw) => blinkAt(t, seed, sw, FPS);
  // ---- time of day: night until the whip to "Sabah"
  const dawn = t >= T('Sabah') - .02 ? 1 : 0;
  dyn.skyN.visible = !dawn; dyn.skyD.visible = !!dawn; dyn.moon.visible = dyn.stars.visible = !dawn; dyn.sun.visible = !!dawn;
  dyn.hemi.color.set(dawn ? '#ffe0d0' : '#8090ec'); dyn.hemi.groundColor.set(dawn ? '#7a6a9a' : '#4a4078'); dyn.hemi.intensity = dawn ? 2.0 : 3.2;
  dyn.key.color.set(dawn ? '#ffc48a' : '#a8baff'); dyn.key.intensity = dawn ? 2.8 : 3.4;
  const kd = dawn ? V(-1, -.42, .25).normalize() : V(-.45, -.7, -.55).normalize();
  const lk = new THREE.Vector3(); cam.getWorldDirection(lk); const focusP = cam.position.clone().addScaledVector(lk, 18);
  dyn.key.target.position.copy(focusP); dyn.key.position.copy(focusP).addScaledVector(kd, -70); dyn.key.target.updateMatrixWorld();
  dyn.water.material.color.set(dawn ? '#5a86d0' : '#4a5c94');
  ctx.scene.fog.color.set(dawn ? '#e8c8b8' : '#141a40');
  dyn.windows.visible = !dawn;
  dyn.lanterns.forEach(l => l.visible = !dawn);
  dyn.fleetOut.show(!dawn); dyn.fleetIn.show(!!dawn);
  dyn.world.visible = where === 'world'; dyn.room.visible = dyn.roomL.visible = where === 'room';
  dyn.key.visible = dyn.hemi.visible = where === 'world';
  // ---- logs: laid one by one up the hill ("diziliyor"), already there in the hook and after
  const layT0 = T('kütükler') - .2, layT1 = T('hepsi') + .1, oil = ramp(t, T('yağla') - .1, T('Gemiler') - .2);
  const inLay = t >= layT0 - .5 && t < T('Gemiler');
  const appear = s => !inLay && t >= T('Ama') - .2 && t < layT0 ? 0 : inLay ? (t - lerpN(layT0, layT1, Math.min(1, Math.max(0, (s - .17) / .2)))) / .25 : 1;
  // the hero ship's place on the road
  let shipU = -1;
  if (t < T('Bakın')) shipU = CREST - .06 + .05 * lin(t, 0, T('Bakın'));
  else if (t >= T('Gemiler') - .3 && t < T('Tıpkı')) shipU = .1 + .14 * lin(t, T('Gemiler') - .3, T('Tıpkı'));
  else if (t >= T('Yani') - .2) shipU = -1;
  const roll = s => shipU > 0 && Math.abs(s - shipU) < .06 ? (shipU - s) * dyn.roadLen / .2 : 0;
  setLogs(t, appear, roll);
  dyn.logMat.emissive.set('#000000').lerp(new THREE.Color('#5a3a10'), oil * .6 + (t < T('Bakın') || t >= T('Gemiler') ? .35 : 0));
  dyn.ship.visible = where === 'world' && shipU > 0;
  if (dyn.ship.visible) poseOnRoad(dyn.ship, shipU);
  // the second ship: in the water at the road's end at dawn (just launched), and at the Bosphorus shore while the logs are laid
  const atChain = t >= T('hiçbir') - 1.2 && t < T('Surlardaki') - .3;
  dyn.ship2.visible = where === 'world' && (dawn || atChain || (t >= T('Ama') && t < T('Gemiler')));
  if (dyn.ship2.visible) { if (atChain) { const k = S(lin(t, T('hiçbir') - 1.2, T('giremiyordu.'))), bump = t > T('giremiyordu.') ? .35 * Math.exp(-(t - T('giremiyordu.')) * 5) * Math.sin((t - T('giremiyordu.')) * 30) : 0; dyn.ship2.position.set(lerpN(75, 68.6, k) + bump, -.15, -14.5); dyn.ship2.rotation.set(0, Math.PI, 0); } else if (dawn) { dyn.ship2.position.set(9, -.15, -12); dyn.ship2.rotation.set(0, Math.PI * .62, 0); } else { poseOnRoad(dyn.ship2, .05); dyn.ship2.position.y = -.15; dyn.ship2.rotation.z = 0; } }
  // ---- oxen + ropes + haulers, relative to the ship
  dyn.oxen.forEach(o => o.visible = false); dyn.ropes.forEach(r => r.visible = false);
  const haul = dyn.ship.visible && where === 'world';
  const step = t * 3.2;
  if (haul) {
    const shipLen = dyn.P.L / dyn.roadLen, bow = roadSide(shipU + shipLen * .5, 0, 1.2);
    dyn.oxen.forEach((o, i) => {
      const u = shipU + shipLen * .5 + (6 + Math.floor(i / 2) * 3.4) / dyn.roadLen, side = i % 2 ? 1.1 : -1.1;
      const p = roadSide(u, side, 0), tg = dyn.road.getTangentAt(Math.min(1, u)); p.y = Math.max(H(p.x, p.z), 0);
      o.visible = true; o.position.copy(p); o.rotation.set(0, Math.atan2(-tg.z, tg.x), Math.asin(tg.y) * .8, 'YZX');
      o.legs.forEach((l, k) => l.rotation.z = Math.sin(step * 2 + (k % 2 ? Math.PI : 0) + (k > 1 ? Math.PI : 0)) * .35);
      if (i % 2 === 0) { o.updateMatrixWorld(); rope(dyn.ropes[i / 2], bow, o.localToWorld(V(1.0, 1.85, -1.1 * Math.sign(side) * 0))); }
    });
  }
  // ---- torches: two on poles where the action is, two carried
  const torchPos = [];
  if (where === 'world' && !dawn) {
    if (haul) { torchPos.push(roadSide(shipU + .02, -3.2, 2.6), roadSide(shipU + .07, 3.2, 2.6), roadSide(shipU - .03, 3.4, 2.6), roadSide(shipU + .12, -3.3, 2.6)); }
    else if (t >= T('Ama') - .1) { torchPos.push(roadSide(SHORE, 3, 2.6), roadSide(.3, -3.2, 2.6), roadSide(.33, 3.2, 2.6), roadSide(.22, -3.2, 2.6)); }
    else torchPos.push(V(56, 10.4, -29.3), V(46, 10.4, -29.3), V(63, 3, -2), V(58, 3, -3));
  }
  dyn.flames.forEach((f, i) => {
    const p = torchPos[i], on = !!p; f.core.visible = f.halo.visible = on; dyn.torchLights[i].visible = on;
    if (on) { const fl = 1 + .18 * Math.sin(t * 23 + i * 3) * Math.sin(t * 13 + i); f.core.position.copy(p); f.core.scale.set(1, fl, 1); f.halo.position.copy(p); f.halo.scale.setScalar(1.5 * fl); dyn.torchLights[i].position.copy(p).add(V(0, .3, 0)); dyn.torchLights[i].intensity = 10 * fl; f.halo.scale.setScalar(1.1 * fl); }
  });
  // ---- the route ribbon at the end
  dyn.route.material.uniforms.uT.value = t; dyn.route.material.uniforms.uOn.value = ramp(t, T('Sadece') - .3, T('dolaşıldı.') + .3); dyn.route.visible = where === 'world' && t > T('Yani');
  // ---- room
  if (where === 'room') {
    const d = 1.0 * ramp(t, T('altına') - .1, T('gibi.') + .3);
    dyn.wardrobe.position.set(-1.6 + d, .0, -.6);
    dyn.pins.forEach((p, i) => { p.position.set(-1.6 + (-.45 + i * .45) + d / 2, .045, -.6); p.rotation.set(0, 0, -d / 2 / .045); });
  }
  // ---- cast
  for (const c of Object.values(cast)) c.hide();
  const tint = [1, 1, 1];
  const shade = dawn ? DAY : NIGHT;
  if (where === 'world') {
    // hook: Fatih on the crest beside the passing ship, lit by torches
    if (t < T('Bakın')) {
      const p = roadSide(CREST + .01, 4.0, 0); p.y = H(p.x, p.z);
      cast.fatih.show(); cast.fatih.place(p.x, p.y, p.z, cam, tint, 1.08);
      const up = ramp(t, A('yürüttü.') - .3, A('yürüttü.'));
      cast.fatih.draw({ expr: up > .5 ? 'proud' : 'focused', look: -.6, lookY: -.2, blink: bl(1, A('yürüttü.')), armR: [lerpN(20, 150, up), lerpN(10, -20, up)], armL: [22, 70], propL: 'scroll', lit: 1, shade, rim: { color: WARM, a: .45 } });
      cast.fatih.castFrom(dyn.torchLights[0].position);
    }
    // the walls: soldiers laugh (night), are stunned (dawn)
    if (t >= T('Surlardaki') - 1.3 && t < T('Ama') || dawn && t < T('Yetmişe') + 1) {
      const bx = dawn ? 42.6 : 55.3, bz = -29.6;
      const talk = !dawn && t > A('Zincir', 2) - .05 && t < A('bizim."') + .45, laugh = !dawn && !talk && t > A('gülüyor:') - .1;
      const shock = dawn && t > A('Bizanslılar') - .1;
      cast.biz1.show(); cast.biz1.place(bx, 7.8, bz, cam, tint);
      cast.biz1.draw({ mouth: talk ? flap(env, t) : shock ? .8 : 0, expr: talk ? 'smug' : laugh ? 'laugh' : shock ? 'surprised' : 'neutral', brow: talk ? .6 : 0, look: dawn ? -.6 : .5, lookY: dawn ? .2 : 0,
        blink: bl(2, A('gülüyor:'), A('Bizanslılar')), armL: talk ? [70 + Math.sin(t * 7) * 15, 40] : shock ? [150, 30] : [20, 10], armR: [30, 60], bob: laugh ? Math.abs(Math.sin(t * 14)) * -10 : 0,
        lean: talk ? 3 + Math.sin(t * 5) * 1.5 : 0, lit: dawn ? 1 : -1, shade, rim: { color: dawn ? '#ffd0a0' : WARM, a: .4 } });
      cast.biz2.show(); cast.biz2.place(bx + 1.5, 7.8, bz - .1, cam, tint);
      cast.biz2.draw({ expr: laugh || talk ? 'laugh' : shock ? 'worried' : 'neutral', mouth: laugh ? .5 + .5 * Math.abs(Math.sin(t * 13)) : 0, laughMarks: laugh ? .9 : 0, sweat: shock ? 1 : 0, look: dawn ? -.8 : -.4,
        blink: bl(3, A('gülüyor:'), A('Bizanslılar')), armL: laugh ? [150, 20] : shock ? [160, 40] : [20, 10], armR: shock ? [160, 40] : [30, 60], bob: laugh ? Math.abs(Math.sin(t * 13 + 1)) * -12 : 0,
        lit: dawn ? 1 : -1, shade, rim: { color: dawn ? '#ffd0a0' : WARM, a: .4 } });
    }
    // Fatih at the shore pointing over the hill; the soldiers laying the logs and pouring oil
    if (t >= T('Ama') - .2 && t < T('Gemiler')) {
      const p = roadSide(FU, -3, 0); p.y = H(p.x, p.z);
      const point = ramp(t, A('karadan') - .3, A('karadan') + .1);
      cast.fatih.show(); cast.fatih.place(p.x, p.y, p.z, cam, tint, 1.08);
      cast.fatih.draw({ expr: point > .5 ? 'proud' : 'focused', look: .6, lookY: -.4, blink: bl(1, A('karadan')), armR: [lerpN(20, 140, point), lerpN(10, -30, point)], armL: [22, 70], propL: 'scroll', lit: -1, shade, rim: { color: WARM, a: .45 } });
      const lay = t >= T('Galatanın') - .2;
      if (lay) {
        const tl = lin(t, layT0, layT1), uL = .17 + .2 * tl;
        [cast.yen1, cast.yen2].forEach((c, i) => { const q = roadSide(Math.max(.02, uL - .02 - i * .025), i ? 2.2 : -2.2, 0); q.y = H(q.x, q.z); c.show(); c.place(q.x, q.y, q.z, cam, tint);
          c.draw({ expr: 'focused', look: i ? -.4 : .4, armL: [60, 70 + Math.sin(t * 8 + i) * 10], armR: [60, 70 + Math.sin(t * 8 + i) * 10], bob: Math.abs(Math.sin(t * 9 + i)) * -8, blink: bl(4 + i), lit: -1, shade, rim: { color: WARM, a: .4 } }); });
        const oq = roadSide(.303, -2.4, 0); oq.y = H(oq.x, oq.z);
        const pour = ramp(t, A('yağla') - .2, A('yağla') + .2);
        cast.yen3.show(); cast.yen3.place(oq.x, oq.y, oq.z, cam, tint);
        cast.yen3.draw({ expr: pour > .5 ? 'smile' : 'focused', look: .6, lookY: .8, armR: [lerpN(30, 110, pour), lerpN(30, 10, pour)], propR: 'bucket', armL: [20, 40], blink: bl(6, A('yağla')), lit: -1, shade, rim: { color: WARM, a: .45 } });
        const sp = roadSide(.302, -1.4, .25 + .1 * Math.sin(t * 20)); dyn.oilSpark.position.copy(sp); dyn.oilSpark.visible = pour > .3 && t < T('Gemiler');
      }
    } else dyn.oilSpark.visible = false;
    // haulers on the ropes beside the ship
    if (haul && t >= T('Gemiler') - .3) {
      const shipLen = dyn.P.L / dyn.roadLen, bow = roadSide(shipU + shipLen * .5, 0, 1.2);
      [cast.yen1, cast.yen2, cast.yen4, cast.yen5].forEach((c, i) => {
        const u = shipU + shipLen * .5 + (1.6 + i * 1.3) / dyn.roadLen, side = i % 2 ? 2.4 : -2.4, q = roadSide(u, side, 0); q.y = H(q.x, q.z);
        c.show(); c.place(q.x, q.y, q.z, cam, tint);
        const strain = Math.sin(t * 6 + i * 1.7);
        c.draw({ expr: i % 2 ? 'angry' : 'focused', look: .7 * (i % 2 ? -1 : 1), armL: [70, 20], armR: [70, 20], propR: 'rope', lean: (i % 2 ? -1 : 1) * (8 + strain * 3), bob: Math.abs(strain) * -10, sweat: i === 1 ? 1 : 0,
          blink: bl(7 + i), lit: -1, shade, rim: { color: WARM, a: .45 } });
        c.castFrom(dyn.torchLights[i % 4].position);
        rope(dyn.ropes[2 + i], bow, c.toWorld(0, 420, .02));
      });
    }
  } else {
    const d = ramp(t, T('altına') - .1, T('gibi.') + .3);
    cast.adam.show(); cast.adam.place(300 - 2.45 + 1.0 * d, 0, -.45, cam, tint);
    cast.adam.draw({ expr: d > .95 ? 'proud' : d > .05 ? 'focused' : 'worried', look: .8, armL: [80, 0], armR: [80, 0], lean: d > .05 && d < .95 ? 10 : 0, bob: d > .05 && d < .95 ? Math.abs(Math.sin(t * 10)) * -6 : 0, sweat: d < .05 ? 1 : 0,
      blink: bl(9, A('oklava')), lit: 1, shade: DAY, rim: { color: '#ffe2a0', a: .35 } });
    cast.adam.castFrom(V(304, 5, 4));
  }
  // ---- look
  const focusOn = (p, coc, range) => ({ focus: cam.position.distanceTo(p), coc, range });
  let look;
  if (where === 'room') look = { ...focusOn(V(299.4, 1, -.6), 5, 2.5), sat: 1.4, lift: [.098, .09, .15], bloom: .6, vignette: .2 };
  else if (dawn) look = { focus: 30, coc: 0, range: 30, sat: 1.25, lift: [.11, .095, .14], bloom: .8, vignette: .16 };
  else look = { focus: 12, coc: 2, range: 14, sat: 1.2, lift: [.15, .14, .23], bloom: .8, vignette: .16 };
  if (t > T('Yani') - .1) Object.assign(look, { coc: 0 });
  look.tint = where === 'room' ? [1.03, 1, .95] : dawn ? [1.04, 1, .96] : [.97, .97, 1.06];
  look.blur = cp.moving > .15 ? 16 : 0;
  look.flash = t >= T('Tıpkı') && t < T('Tıpkı') + 2 / FPS ? .35 : 0;
  return look;
}

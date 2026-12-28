// Mısır Seferi 1516-17 — uzun video (16:9, yumurta stili). Yavuz Sultan Selim çölü geçer, Ridaniye'de Tomanbay'ın sabit toplarını dolaşır.
// Sets (each its own place on x, shown one at a time):
//   field  x≈0     Ridaniye: Mamluk gun line (z=-12, facing +z) with a trench; the expected road comes from +z; Mukattam hills east (x>45);
//                  Cairo's domes and minarets far behind (z≈-160). Also Mercidabık (merci: Ottoman line at z=+20 facing -z).
//   col    x=500   the Sinai: dunes, a camel caravan walking +x (night, rain, dawn)
//   city   x=1000  Cairo street and the Bab Zuweyle gate
//   tent   x=1500  Yavuz's tent (kit)       palace x=1900  Tomanbay's hall (kit)      map x=2300  parchment map (kit)
// Timing: every shot starts on a word of the voice (W.in(section, word)), so the video follows the real narration.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { woodTex, painted, flat, rng } from '/engine/src/paint.js';
import { Toon, flap, blinkAt } from '/engine/src/toon.js';
import { CamPath } from '/engine/src/camera.js';
import { glow, Smoke } from '/engine/src/fx.js';
import { V, HDR, S, ramp, lin, lerpN, sstep, wordTimes, shadows, Crowd, horseGeo, cannonGeo, terrain, skyDome, clouds, Rain,
  tent, tentInterior, throneRoom, ParchmentMap } from '/kit/kit.js';

export const NAME = 'misir';
export const FPS = 30;
export let DUR = 60;
export const CUES = [];

let W, cast = {}, dyn = {}, SHOTS = [];
const X = { field: 0, col: 500, city: 1000, tent: 1500, palace: 1900, map: 2300 };

// ---------------------------------------------------------------- FIELD TERRAIN (Ridaniye)
function H(x, z) {
  let y = .25 * Math.sin(x * .035 + 1) * Math.cos(z * .041) + .15 * Math.sin(x * .1 + z * .07);
  y += 15 * sstep(48, 92, x) * (.75 + .25 * Math.sin(z * .045));                 // Mukattam hills (east)
  y += 6 * sstep(120, 200, -x) * (.6 + .4 * Math.sin(z * .03 + x * .02));        // dunes far west
  return y;
}
const G = (x, z) => H(x, z);
const MZ = -12;                                                                  // the Mamluk gun line

// ---------------------------------------------------------------- MAP (Anatolia, Syria, Egypt)
const MAPB = { lon: [26, 42], lat: [26, 41.6] };
const MCITY = { 'İstanbul': [28.97, 41.01], 'Halep': [37.16, 36.2], 'Mercidabık': [37.45, 36.62], 'Şam': [36.29, 33.51], 'Kudüs': [35.23, 31.78], 'Gazze': [34.47, 31.5], 'Kahire': [31.24, 30.04] };
const MED_E = [[26, 40.1], [26.2, 39.4], [26.8, 38.6], [27.2, 37.9], [27.4, 37.0], [28.0, 36.6], [29.6, 36.2], [30.6, 36.8], [32, 36.1], [34, 36.3], [35.9, 36.8], [35.8, 35.9], [35.9, 35.0],
  [35.5, 34.0], [35.1, 33.0], [34.8, 32.2], [34.5, 31.5], [33.8, 31.1], [32.3, 31.2], [31.6, 31.5], [31.0, 31.6], [30.0, 31.3], [29.0, 30.9], [27.5, 31.2], [26, 31.6]];
const CYPRUS = [[32.3, 35.1], [33.0, 35.4], [34.6, 35.7], [34.0, 35.0], [33.0, 34.6], [32.4, 34.7]];
const RED_SEA = [[32.55, 29.95], [32.7, 29.6], [33.2, 28.6], [33.6, 27.9], [34.0, 27.3], [34.5, 26.0], [36.6, 26.0], [35.6, 27.6], [34.8, 28.1], [35.0, 29.5], [34.6, 28.6], [34.4, 27.9], [33.9, 27.9], [33.5, 28.4], [32.9, 29.4]];
const BLACK_S = [[28.0, 41.2], [29.1, 41.2], [31, 41.1], [33, 42], [35, 42], [37, 41.1], [39.7, 41], [41.5, 41.5], [42, 42], [26, 42]];
const MARM = [[26.7, 40.4], [27.5, 40.97], [28.9, 41.0], [29.9, 40.75], [29.0, 40.4], [27.5, 40.3]];
const NILE = [[32.2, 26.0], [31.4, 27.2], [30.8, 28.0], [31.1, 29.0], [31.24, 30.04], [31.0, 30.6], [30.6, 31.4]];
const NILE2 = [[31.24, 30.04], [31.5, 30.7], [31.8, 31.45]];
const FIRAT = [[38.8, 39.6], [38.4, 38.0], [38.0, 36.8], [39.5, 35.8], [41, 34.6], [42, 33.9]];
const MEMLUK = [[35.9, 36.8], [37.5, 37.1], [38.6, 36.9], [39.6, 36.1], [40.4, 35.0], [38.6, 33.0], [37.6, 31.0], [35.0, 29.5], [34.6, 28.1], [33.2, 28.6], [32.6, 29.9], [32.7, 26], [26, 26], [26, 31.6],
  [29.0, 30.9], [31.0, 31.6], [32.3, 31.2], [34.5, 31.5], [35.1, 33.0], [35.9, 35.0]];
const OTT = [[26, 41.6], [42, 41.6], [42, 38.6], [40, 38.2], [38.6, 37.6], [37.5, 37.1], [35.9, 36.8], [34, 36.3], [32, 36.1], [30.6, 36.8], [29.6, 36.2], [28.0, 36.6], [27.4, 37.0], [26, 37.2]];

const LOOK = {
  yavuz: { hat: 'kavuk', mustache: '#3a2418', body: 'robe', cloth: '#8a1f2a', trim: '#e8b23e', sash: '#2f5aa8', height: 1.84, headW: 262 },
  sinan: { hat: 'sarik-big', beard: '#c8c4bc', beardLen: .32, mustache: '#c8c4bc', body: 'robe', cloth: '#2f5aa8', trim: '#e8b23e', height: 1.74, headW: 270 },
  toman: { hat: 'sarik', beard: '#2a1a14', beardLen: .18, mustache: '#2a1a14', body: 'robe', cloth: '#c8a040', trim: '#2f7a5a', sash: '#2f7a5a', height: 1.78, headW: 268 },
  emir1: { hat: 'sarik-big', beard: '#5a3a24', beardLen: .45, cloth: '#2f7a5a', trim: '#e8c040', height: 1.72 },
  emir2: { hat: 'sarik', mustache: '#3a2a24', beard: '#3a2a24', beardLen: .25, cloth: '#7a3a6a', trim: '#e8c040', height: 1.68, headW: 284 },
  memluk: { hat: 'sarik', beard: '#3a2418', beardLen: .2, mustache: '#3a2418', cloth: '#d8a83a', sash: '#c23a40', height: 1.74 },
  yen1: { hat: 'bork', cloth: '#2f5aa8', buttons: '#e8b23e', mustache: '#3a2a24', height: 1.7 },
  haberci: { hat: 'sarik', cloth: '#3a7a5a', sash: '#c23a40', mustache: '#2a2020', height: 1.68 },
  serif: { hat: 'sarik-big', beard: '#2a2020', beardLen: .5, body: 'robe', cloth: '#f0ead8', trim: '#2f7a5a', height: 1.74 },
};
const tomanSit = { ...LOOK.toman, body: 'sit' };

// ---------------------------------------------------------------- small geometry helpers (vertex coloured, merged)
function colored(geo, hex) { geo = geo.index ? geo.toNonIndexed() : geo; const c = new THREE.Color(hex), n = geo.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo; }
const P_ = (geo, hex, f) => { f && f(geo); return colored(geo, hex); };
function camelGeo() {   // faces +x, ~2.3 m tall, water skins on both sides
  const P = [], c = '#c8a070';
  P.push(P_(new THREE.SphereGeometry(1, 14, 10), c, g => { g.scale(.95, .5, .45); g.translate(0, 1.5, 0); }));
  P.push(P_(new THREE.SphereGeometry(1, 12, 8), '#b89060', g => { g.scale(.48, .42, .36); g.translate(-.05, 1.9, 0); }));
  P.push(P_(new THREE.CylinderGeometry(.13, .2, 1.0, 8), c, g => { g.rotateZ(-.45); g.translate(1.05, 1.95, 0); }));
  P.push(P_(new THREE.BoxGeometry(.55, .24, .24), c, g => { g.translate(1.42, 2.4, 0); }));
  for (const [x, z] of [[.55, .2], [.55, -.2], [-.55, .2], [-.55, -.2]]) P.push(P_(new THREE.CylinderGeometry(.07, .06, 1.2, 6), c, g => g.translate(x, .6, z)));
  for (const z of [-.5, .5]) P.push(P_(new THREE.SphereGeometry(.32, 10, 8), '#6a4a2a', g => { g.scale(1.2, 1, .7); g.translate(.05, 1.35, z); }));
  P.push(P_(new THREE.BoxGeometry(.9, .12, 1.05), '#b8323a', g => g.translate(-.05, 2.0, 0)));
  return mergeGeometries(P);
}
function domeHouse(P, x, z, w, h, d, col, dome) {
  P.push(P_(new THREE.BoxGeometry(w, h, d), col, g => g.translate(x, h / 2, z)));
  if (dome) P.push(P_(new THREE.SphereGeometry(Math.min(w, d) * .42, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), dome, g => g.translate(x, h, z)));
}
function minaret(P, x, z, h, col = '#e8dcc0', y0 = 0) {
  P.push(P_(new THREE.CylinderGeometry(.55, .7, h, 10), col, g => g.translate(x, y0 + h / 2, z)));
  P.push(P_(new THREE.CylinderGeometry(.95, .95, .3, 10), '#b89a70', g => g.translate(x, y0 + h * .78, z)));
  P.push(P_(new THREE.ConeGeometry(.6, 1.8, 10), '#8a7a5a', g => g.translate(x, y0 + h + .9, z)));
}

// ---------------------------------------------------------------- BUILD
function buildField(scene) {
  const g = new THREE.Group(); scene.add(g); dyn.field = g;
  const sand = new THREE.Color('#dcbc88'), sand2 = new THREE.Color('#c8a06a'), rock = new THREE.Color('#b08a62'), road = new THREE.Color('#b8925e');
  terrain(g, { w: 760, d: 520, seg: [280, 190], at: [0, -20], h: H, color: (c, x, z, y) => {
    c.copy(sand).lerp(sand2, .4 * (Math.sin(x * .06 + z * .05) * .5 + .5)).lerp(rock, Math.min(1, y / 10) * .8);
    if (z > -6) c.lerp(road, .22 * (1 - sstep(2, 5, Math.abs(x + z * .05))));                        // the road the Ottomans were expected on
  } });
  const R = rng(3), P = [];
  // trench + earth berm in front of the guns
  P.push(P_(new THREE.BoxGeometry(96, .2, 1.8), '#5a4630', g => g.translate(0, .02, MZ + 3.4)));
  P.push(P_(new THREE.BoxGeometry(96, .7, 1.4), '#b8925e', g => g.translate(0, .3, MZ + 1.9)));
  // Cairo far behind: domes and minarets; the citadel on a rise; pyramids far west
  for (let i = 0; i < 46; i++) { const x = -110 + R() * 170, z = -150 - R() * 40, w = 5 + R() * 9, h = 4 + R() * 8; domeHouse(P, x, z, w, h, w * (.7 + R() * .4), ['#e6d6b6', '#d8c4a0', '#eadcc4'][i % 3], R() < .4 ? ['#c8b896', '#5a8a7a', '#e8dcc0'][i % 3] : null); }
  for (let i = 0; i < 12; i++) minaret(P, -100 + R() * 150, -146 - R() * 40, 14 + R() * 10);
  P.push(P_(new THREE.CylinderGeometry(26, 30, 8, 16), '#c8b08a', g => g.translate(30, 4, -170)));
  domeHouse(P, 30, -170, 20, 14, 16, '#e0d0b0', '#7a9a8a'); minaret(P, 22, -164, 18, '#e8dcc0', 8); minaret(P, 38, -164, 18, '#e8dcc0', 8);
  for (const [x, z, s] of [[-210, -280, 40], [-160, -300, 34], [-250, -250, 22]]) P.push(P_(new THREE.ConeGeometry(s * .72, s * .64, 4), '#d8bc86', g => { g.rotateY(Math.PI / 4); g.translate(x, s * .32, z); }));
  // palms along the edge of the city
  for (let i = 0; i < 40; i++) { const x = -120 + R() * 180, z = -125 - R() * 14, h = 5 + R() * 3; P.push(P_(new THREE.CylinderGeometry(.18, .26, h, 6), '#7a5a3a', g => g.translate(x, h / 2, z)));
    P.push(P_(new THREE.IcosahedronGeometry(1.8, 0), '#4f7a44', g => { g.scale(1.4, .55, 1.4); g.translate(x, h + .2, z); })); }
  // Ottoman camp on the hills (east) with the sultan's red tent
  const city = new THREE.Mesh(mergeGeometries(P), new THREE.MeshLambertMaterial({ vertexColors: true })); g.add(city);
  for (let i = 0; i < 14; i++) { const x = 62 + R() * 30, z = -40 + R() * 70; const t = tent({ r: 2.1 + R(), a: i % 3 ? '#e8e0c8' : '#2f7a5a', b: i % 3 ? '#c8282e' : '#f2e6c8', flag: i % 2 === 0 }); t.position.set(x, G(x, z), z); t.rotation.y = R() * 6; g.add(t); }
  dyn.tentP = [46, G(46, -16), -16];
  const st = tent({ r: 3.6, h: 2.8, roof: 3, a: '#c8282e', b: '#e8b23e' }); st.position.set(...dyn.tentP); st.rotation.y = -Math.PI / 2; g.add(st);
  // Mamluk guns: a line along x at z = MZ, facing the road (+z), fixed in the ground
  const cg = cannonGeo(), cm = new THREE.MeshLambertMaterial({ vertexColors: true });
  dyn.mgunX = []; for (let x = -40; x <= 40; x += 2.6) dyn.mgunX.push(x);
  dyn.mguns = new THREE.InstancedMesh(cg, cm, dyn.mgunX.length); dyn.mguns.castShadow = true;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), -Math.PI / 2);
  dyn.mgunX.forEach((x, i) => { M.compose(V(x, G(x, MZ), MZ), Q, V(1, 1, 1)); dyn.mguns.setMatrixAt(i, M); }); g.add(dyn.mguns);
  // stakes holding each gun down
  const sg = []; dyn.mgunX.forEach(x => { for (const s of [-1, 1]) { const c = new THREE.CylinderGeometry(.06, .03, 1.1, 5); c.rotateX(.5 * s); c.translate(x + s * .5, .3, MZ - .9); sg.push(c); } });
  g.add(new THREE.Mesh(mergeGeometries(sg), flat('#5a3a24')));
  // Ottoman guns: re-placed per mode (flank: x=26 facing -x; line: z=+20 facing -z)
  dyn.ogunN = 12; dyn.oguns = new THREE.InstancedMesh(cg, cm, dyn.ogunN); dyn.oguns.castShadow = true; dyn.oguns.frustumCulled = false; g.add(dyn.oguns);
  dyn.ogun = (mode) => {
    const pts = []; for (let i = 0; i < dyn.ogunN; i++) pts.push(mode === 'line' ? { p: V(-30 + i * 5.4, 0, 20), yaw: Math.PI / 2, m: V(0, .86, -1.8) } : { p: V(26, 0, -36 + i * 2.6), yaw: Math.PI, m: V(-1.8, .86, 0) });
    pts.forEach((o, i) => { o.p.y = G(o.p.x, o.p.z); M.compose(o.p, new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), o.yaw), V(1, 1, 1)); dyn.oguns.setMatrixAt(i, M); });
    dyn.oguns.instanceMatrix.needsUpdate = true; return pts.map(o => o.p.clone().add(o.m));
  };
  dyn.flashes = []; for (let i = 0; i < dyn.ogunN; i++) { const s = glow(scene, [0, 0, 0], '#ffd080', 3.2, 1); s.visible = false; dyn.flashes.push(s); }
  // horses: Mamluk cavalry (instanced) + Yavuz (grey) + Tomanbay (black)
  dyn.horseN = 110;
  dyn.horses = new THREE.InstancedMesh(horseGeo({ coat: '#8a5a34', cloth: '#d8a83a' }), new THREE.MeshLambertMaterial({ vertexColors: true }), dyn.horseN);
  dyn.horses.castShadow = true; dyn.horses.frustumCulled = false; g.add(dyn.horses);
  dyn.horseY = new THREE.Mesh(horseGeo({ coat: '#d8d4cc', cloth: '#8a1f2a' }), new THREE.MeshLambertMaterial({ vertexColors: true })); dyn.horseY.castShadow = true; scene.add(dyn.horseY);
  dyn.horseT = new THREE.Mesh(horseGeo({ coat: '#2a2220', cloth: '#2f7a5a' }), new THREE.MeshLambertMaterial({ vertexColors: true })); dyn.horseT.castShadow = true; scene.add(dyn.horseT);
  shadows(g);
}
function buildCol(scene) {
  const g = new THREE.Group(); g.position.x = X.col; scene.add(g); dyn.col = g;
  const ch = (x, z) => 2.6 * Math.sin(x * .045 + z * .02) * sstep(8, 30, Math.abs(z)) + 4 * Math.sin(z * .06 + x * .013) * sstep(14, 50, Math.abs(z)) + .25 * Math.sin(x * .3 + z * .2) + 8 * sstep(60, 140, Math.abs(z));
  dyn.ch = ch;
  terrain(g, { w: 420, d: 320, seg: [200, 160], at: [0, 0], h: ch, color: (c, x, z, y) => c.set('#e2c08a').lerp(new THREE.Color('#c49a62'), .45 * (Math.sin(x * .09 + z * .2 + y) * .5 + .5)) });
  dyn.camelN = 44;
  dyn.camels = new THREE.InstancedMesh(camelGeo(), new THREE.MeshLambertMaterial({ vertexColors: true }), dyn.camelN); dyn.camels.castShadow = true; dyn.camels.frustumCulled = false; g.add(dyn.camels);
  // a few rocks and dry shrubs
  const R = rng(21), P = [];
  for (let i = 0; i < 60; i++) { const x = -180 + R() * 360, z = (R() < .5 ? -1 : 1) * (7 + R() * 60), s = .4 + R() * 1.4; P.push(P_(new THREE.DodecahedronGeometry(s, 0), i % 3 ? '#a8845a' : '#6a7a44', gg => gg.translate(x, ch(x, z) + s * .3, z))); }
  g.add(new THREE.Mesh(mergeGeometries(P), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })));
  dyn.moon = new THREE.Mesh(new THREE.CircleGeometry(9, 32), new THREE.MeshBasicMaterial({ color: HDR(1.6, 1.6, 1.8), fog: false })); dyn.moon.position.set(X.col + 120, 90, -300); dyn.moon.lookAt(X.col, 0, 0); scene.add(dyn.moon);
  const sp = []; const R2 = rng(5); for (let i = 0; i < 500; i++) { const a = R2() * 6.28, e = .15 + R2() * 1.2, r = 330; sp.push(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  dyn.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#ffffff', size: 1.6, sizeAttenuation: false, fog: false })); scene.add(dyn.stars);
  shadows(g);
}
function buildCity(scene) {
  const g = new THREE.Group(); g.position.x = X.city; scene.add(g); dyn.city = g;
  terrain(g, { w: 200, d: 200, seg: [60, 60], at: [0, 0], h: () => 0, color: (c, x, z) => c.set(Math.abs(x) < 5 ? '#c8ac80' : '#d8bc90').lerp(new THREE.Color('#b89a70'), .3 * (Math.sin(x * .7) * Math.sin(z * .5) * .5 + .5)) });
  const P = [], R = rng(31), cols = ['#e6d2ae', '#d8c098', '#eadcc0', '#d4b48a'];
  // houses lining the street (x = ±8), inside the walls (z > -18)
  for (const s of [-1, 1]) for (let z = -14; z < 60; z += 5 + R() * 2) { const h = 5 + R() * 6, w = 6 + R() * 3; domeHouse(P, s * (6 + w / 2), z, w, h, 4.6, cols[(z | 0) & 3], R() < .25 ? '#e8dcc0' : null);
    P.push(P_(new THREE.BoxGeometry(.3, 1.4, 1.6), '#7a4a2a', gg => gg.translate(s * 5.9, h * .62, z))); P.push(P_(new THREE.BoxGeometry(.2, 1.9, 1.1), '#3a2a20', gg => gg.translate(s * 5.95, .95, z + 1.6))); }
  // the gate: wall across the street with two round towers, an arch opening (x -2.2..2.2)
  const WZ = -20, wc = '#cdb48a';
  P.push(P_(new THREE.BoxGeometry(40, 9, 2.4), wc, gg => gg.translate(-22.2, 4.5, WZ))); P.push(P_(new THREE.BoxGeometry(40, 9, 2.4), wc, gg => gg.translate(22.2, 4.5, WZ)));
  P.push(P_(new THREE.BoxGeometry(4.4, 3.2, 2.4), wc, gg => gg.translate(0, 7.4, WZ)));
  for (const s of [-1, 1]) { P.push(P_(new THREE.CylinderGeometry(2.6, 2.8, 12, 16), '#d4bc92', gg => gg.translate(s * 4.6, 6, WZ))); minaret(P, s * 4.6, WZ, 7, '#e0caa0', 12); }
  for (let x = -40; x <= 40; x += 1.6) if (Math.abs(x) > 7.5) P.push(P_(new THREE.BoxGeometry(.8, .8, 2.4), wc, gg => gg.translate(x, 9.4, WZ)));
  // outside the walls: the citadel's domes and minarets beyond
  for (let i = 0; i < 18; i++) domeHouse(P, -60 + R() * 120, -40 - R() * 40, 6 + R() * 8, 6 + R() * 8, 7, cols[i & 3], R() < .5 ? '#7a9a8a' : '#e0d4bc');
  for (let i = 0; i < 6; i++) minaret(P, -50 + R() * 100, -45 - R() * 30, 16 + R() * 6);
  g.add(new THREE.Mesh(mergeGeometries(P), new THREE.MeshLambertMaterial({ vertexColors: true })));
  // Ottoman banner raised over the gate (red, white crescent)
  const c = document.createElement('canvas'); c.width = 256; c.height = 160; const cg = c.getContext('2d'); cg.fillStyle = '#c8282e'; cg.fillRect(0, 0, 256, 160);
  cg.fillStyle = '#f6f0e4'; cg.beginPath(); cg.arc(110, 80, 46, 0, 6.29); cg.fill(); cg.fillStyle = '#c8282e'; cg.beginPath(); cg.arc(128, 80, 38, 0, 6.29); cg.fill();
  const bt = new THREE.CanvasTexture(c); bt.colorSpace = THREE.SRGBColorSpace;
  dyn.flag = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2), new THREE.MeshLambertMaterial({ map: bt, side: THREE.DoubleSide })); dyn.flag.position.set(1.7, 11.2, WZ + 1.4); g.add(dyn.flag);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 4, 6), flat('#e8b23e')); pole.position.set(0, 10.8, WZ + 1.4); g.add(pole); dyn.pole = pole;
  shadows(g);
}

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  const sections = await (await fetch('/stories/misir/voice/sections.json')).json();
  W = wordTimes(ctx.words, sections);
  DUR = Math.ceil((ctx.words[ctx.words.length - 1].end + 1.2) * FPS) / FPS;
  const { scene } = ctx;
  scene.background = new THREE.Color('#d8c8a8');
  scene.fog = new THREE.Fog('#e0d0b0', 80, 360);
  dyn.skyB = skyDome(scene, 'day', 380); dyn.skyD = skyDome(scene, 'dusk', 380); dyn.skyN = skyDome(scene, 'night', 380); dyn.skyO = skyDome(scene, 'overcast', 380);
  dyn.cloudsO = clouds(scene, { r: 340, n: 30, y: [60, 140], color: '#9aa0b4', opacity: .9 });
  dyn.sun = new THREE.Mesh(new THREE.CircleGeometry(14, 40), new THREE.MeshBasicMaterial({ color: HDR(2.6, 1.7, 1.0), fog: false })); scene.add(dyn.sun);
  dyn.hemi = new THREE.HemisphereLight('#fff4e0', '#8a6a4a', 2.2); scene.add(dyn.hemi);
  dyn.key = new THREE.DirectionalLight('#fff0d8', 2.6); dyn.key.castShadow = true;
  dyn.key.shadow.mapSize.set(2048, 2048); Object.assign(dyn.key.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 200 });
  dyn.key.shadow.bias = -.0008; dyn.key.shadow.normalBias = .04; dyn.key.shadow.radius = 4; scene.add(dyn.key); scene.add(dyn.key.target);
  buildField(scene); buildCol(scene); buildCity(scene);
  dyn.tent = tentInterior(scene, X.tent, { wall: '#8a1f2a', motif: '#e8b23e' });
  // a chest under green cloth, and the golden keys on a cushion (emanet)
  const tg = dyn.tent.g;
  const chest = new THREE.Group(); const cm = painted(woodTex({ base: '#6a3a20' }));
  const box = new THREE.Mesh(new THREE.BoxGeometry(1.3, .7, .8), cm); box.position.y = .35; chest.add(box);
  const cloth = new THREE.Mesh(new THREE.BoxGeometry(1.42, .08, .92), flat('#2f7a4a')); cloth.position.y = .74; chest.add(cloth);
  for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.PlaneGeometry(.9, .5), flat('#2f7a4a', { side: THREE.DoubleSide })); f.position.set(s * .71, .5, 0); f.rotation.y = Math.PI / 2; chest.add(f); }
  const band = new THREE.Mesh(new THREE.BoxGeometry(1.44, .06, .1), flat('#e8c040')); band.position.y = .78; chest.add(band);
  chest.position.set(2.4, 0, -2.6); chest.rotation.y = -.5; tg.add(chest); dyn.chest = chest;
  const keys = new THREE.Group(); const gold = new THREE.MeshStandardMaterial({ color: '#f0c048', metalness: .9, roughness: .3, emissive: '#3a2a00' });
  const cush = new THREE.Mesh(new THREE.BoxGeometry(.8, .12, .5), flat('#2f7a4a')); keys.add(cush);
  for (const z of [-.1, .1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(.07, .02, 6, 14), gold); r.rotation.x = Math.PI / 2; r.position.set(-.22, .08, z); keys.add(r);
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, .42, 6), gold); sh.rotation.z = Math.PI / 2; sh.position.set(.06, .08, z); keys.add(sh);
    const bt = new THREE.Mesh(new THREE.BoxGeometry(.06, .02, .08), gold); bt.position.set(.24, .08, z + .03); keys.add(bt); }
  tg.add(keys); dyn.keys = keys; keys.visible = false;
  dyn.palace = throneRoom(scene, X.palace, { banner: '#2f7a5a', emblem: '#e8c040', stone: '#dcc8a4', seamC: '#9a7a54' });
  dyn.map = new ParchmentMap(scene, X.map, { bounds: MAPB, cities: MCITY, seas: [MED_E, RED_SEA, BLACK_S, MARM], rivers: [[NILE, 8], [NILE2, 6], [FIRAT, 6]], rodos: false,
    labels: [['AKDENİZ', [27.6, 33.4], 'sea'], ['KARADENİZ', [33.5, 41.4], 'sea'], ['Nil', [30.2, 28.3], 'river'], ['Fırat', [39.6, 35.6], 'river'], ['SİNA ÇÖLÜ', [32.6, 29.3], 'land'], ['MISIR', [28.2, 28.0], 'land'], ['SURİYE', [37.3, 34.6], 'land'], ['ANADOLU', [31.5, 38.8], 'land']] });
  // land over the sea: Cyprus
  { const g = dyn.map.g; dyn.map.drawCyprus = () => { g.beginPath(); CYPRUS.forEach((p, i) => { const [x, y] = dyn.map.px(p); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); g.fillStyle = '#ead9b0'; g.fill(); g.strokeStyle = '#4a5a7a'; g.lineWidth = 3; g.stroke(); dyn.map.tex.needsUpdate = true; }; }
  // rain + smoke
  dyn.rain = new Rain(scene, { n: 4000, box: [46, 26, 46], speed: 26, slant: .3 });
  dyn.smoke = new Smoke(scene, { color: '#e8e0d4', maxPoints: 6000, H: ctx.H });
  dyn.dust = new Smoke(scene, { color: '#d8b880', maxPoints: 5000, H: ctx.H });
  // cast + crowds
  for (const [k, l] of Object.entries(LOOK)) cast[k] = new Toon(l, scene);
  cast.tomanSit = new Toon(tomanSit, scene); cast.yen2 = new Toon({ ...LOOK.yen1, cloth: '#b8323a', headW: 270 }, scene);
  cast.mem2 = new Toon({ ...LOOK.memluk, cloth: '#2f7a5a', sash: '#e8c040', headW: 276 }, scene);
  const P = (o) => ({ pose: { expr: 'focused', look: -.4, ...o } });
  dyn.ott = new Crowd(scene, [
    { look: LOOK.yen1, ...P({ propR: 'musket', armR: [60, 40], armL: [40, 90] }) },
    { look: { ...LOOK.yen1, cloth: '#b8323a' }, ...P({ propR: 'musket', armR: [60, 40], armL: [40, 90] }) },
    { look: { hat: 'sarik', cloth: '#b8323a', sash: '#e8b23e', mustache: '#4a3020', beard: '#4a3020', beardLen: .3, height: 1.7, headW: 280 }, ...P({ propR: 'spear', armR: [30, 60] }) },
    { look: { hat: 'sarik', cloth: '#3a7a5a', sash: '#c23a40', mustache: '#4a3020', height: 1.7 }, ...P({ propR: 'spear', armR: [30, 60], expr: 'angry' }) },
    { look: { hat: 'sarik', cloth: '#c8a040', sash: '#b8323a', mustache: '#3a2a24', height: 1.7 }, ...P({ propR: 'banner', armR: [40, 40], bannerColor: '#c8282e', bannerMark: '#f2e6c8' }) },
  ], 520, { bob: .05, bobSpeed: 9 });
  dyn.mem = new Crowd(scene, [
    { look: LOOK.memluk, ...P({ propR: 'spear', armR: [40, 40], look: .4 }) },
    { look: { ...LOOK.memluk, cloth: '#2f7a5a', sash: '#e8c040' }, ...P({ propR: 'sword', armR: [120, -30], look: .4, expr: 'angry' }) },
    { look: { ...LOOK.memluk, cloth: '#c23a40', sash: '#e8c040' }, ...P({ propR: 'banner', armR: [40, 40], bannerColor: '#e8c040', bannerMark: '#2f7a5a', look: .4 }) },
    { look: { hat: 'sarik', cloth: '#f0ead8', sash: '#2f7a5a', mustache: '#3a2418', height: 1.7 }, ...P({ propR: 'spear', armR: [30, 60], look: .4 }) },
    { look: { hat: 'sarik', cloth: '#7a3a6a', beard: '#2a1a14', beardLen: .3, height: 1.7 }, ...P({ propR: 'shield', armR: [30, 60], armL: [40, 60], look: .4 }) },
  ], 420, { bob: .05, bobSpeed: 10 });
  dyn.march = new Crowd(scene, [
    { look: LOOK.yen1, ...P({ propR: 'musket', armR: [20, 10], armL: [10, 10] }) },
    { look: { ...LOOK.yen1, cloth: '#b8323a' }, ...P({ propR: 'musket', armR: [20, 10], armL: [10, 10] }) },
    { look: { hat: 'sarik', cloth: '#c8a040', sash: '#b8323a', height: 1.7 }, ...P({ propR: 'spear', armR: [30, 60] }) },
    { look: { hat: 'sarik', cloth: '#3a7a5a', sash: '#c23a40', height: 1.7 }, ...P({ propR: 'banner', armR: [40, 40], bannerColor: '#c8282e', bannerMark: '#f2e6c8' }) },
  ], 240, { bob: .06, bobSpeed: 9 });
  buildShots();
  dyn.cam = cameraPath();
  if (new URLSearchParams(location.search).has('debug')) console.error('SHOTS ' + SHOTS.map(s => s.t.toFixed(1) + ':' + s.where).join(' ') + ' DUR ' + DUR);
  // sound cues
  const cue = (t, type, extra = {}) => CUES.push({ t: +t.toFixed(3), type, ...extra });
  SHOTS.forEach((s, i) => { if (i && s.where !== SHOTS[i - 1].where) cue(s.t - .08, 'whoosh'); });
  cue(W.in('giris', 'susturuldu.'), 'boom'); cue(W.in('savas', 'açtı.'), 'cannons'); cue(W.in('savas', 'açtı.') + .6, 'muskets');
  cue(W.in('savas', 'Seçme'), 'gallop', { dur: W.in('savas', 'Hedefi') - W.in('savas', 'Seçme') + 1.5 });
  cue(W.in('col', 'Çöle'), 'rain', { dur: W.in('col', 'On') - W.in('col', 'Çöle') });
  cue(W.in('giris', 'Hazırsan'), 'title');
}

// ---------------------------------------------------------------- SHOTS
// each: { t, where, weather, cam: [pos, look, fov], to?: [pos, look, fov] (glide over the shot), act(t, k) }
function sh(t, where, cam, act, opt = {}) { SHOTS.push({ t, where, cam, act, ...opt }); }
function buildShots() {
  const I = W.in, C = X.col, TN = X.tent, PL = X.palace, CT = X.city;
  const [tx, ty, tz] = dyn.tentP, yv = [56, G(56, -30), -30];
  // ---- giris
  sh(0, 'col', [[C - 30, 4, 16], [C - 6, 2, 0], 44], (t) => colScene(t, { walk: t }), { to: [[C - 22, 3.4, 13], [C, 2, 0], 42], weather: 'night' });
  sh(I('giris', 'Karşılarında') - .1, 'field', [[-6, 1.6, MZ + 9], [-2, 1, MZ], 42], (t) => battle(t, {}), { to: [[2, 1.6, MZ + 8], [4, 1, MZ], 42], weather: 'day' });
  sh(I('giris', 'Ama') - .1, 'field', [[-22, 12, 30], [10, 0, -20], 48], (t) => battle(t, { flank: 1, fire: 1, fireAt: I('giris', 'susturuldu.') }), { to: [[-18, 10, 24], [12, 0, -20], 46], weather: 'day' });
  sh(I('giris', 'Yıl') - .1, 'field', [[0, 30, 90], [0, 6, -120], 50], (t) => battle(t, {}), { to: [[0, 22, 70], [0, 8, -130], 48], weather: 'day' });
  sh(I('giris', 'Bu') - .1, 'tent', [[TN + 2.2, 1.8, 2.4], [TN - .6, 1.7, -2.2], 46], (t) => tentScene(t, { yExpr: 'focused' }), { to: [[TN + 1.2, 1.9, 1.2], [TN - .9, 1.9, -2.4], 40] });
  sh(I('giris', 'Develerle') - .1, 'col', [[C + 4, 2.4, 6], [C + 1, 1.6, 0], 42], (t) => colScene(t, { walk: t }), { weather: 'day' });
  sh(I('giris', 'çölde') - .1, 'col', [[C - 14, 3, 12], [C, 2, 0], 46], (t) => colScene(t, { walk: t, cheer: 1 }), { weather: 'rain' });
  sh(I('giris', 'ters') - .1, 'field', [[30, 3.4, MZ - 6], [0, 1, MZ], 44], (t) => battle(t, { flank: 1 }), { to: [[30, 3.4, MZ - 2], [-6, 1, MZ], 44], weather: 'day' });
  sh(I('giris', 'padişahı') - .1, 'field', [[tx - 9, ty + 2.4, tz - 6], [tx - 4.4, ty + 1.2, tz + 1], 46], (t) => battle(t, { raid: lin(t, I('giris', 'padişahı') - 1.2, I('giris', 'Hazırsan') + .6), sinan: 1 }), { weather: 'day' });
  sh(I('giris', 'Hazırsan') - .1, 'field', [[0, 26, 110], [0, 4, -60], 50], (t) => battle(t, {}), { to: [[0, 30, 116], [0, 4, -70], 50], weather: 'dusk', title: 1 });
  // ---- yavuz
  sh(I('yavuz', 'Önce') - .1, 'tent', [[TN + 2.6, 1.7, 2.6], [TN - .5, 1.6, -2.2], 46], (t) => tentScene(t, { yExpr: 'proud' }), { to: [[TN + 1.4, 1.8, 1.4], [TN - .9, 1.9, -2.4], 40] });
  sh(I('yavuz', 'Sakal') - .1, 'tent', [[TN - .9, 1.8, .4], [TN - 1.0, 1.72, -2.4], 38], (t) => tentScene(t, { yExpr: 'angry' }), { to: [[TN - .95, 1.8, 0], [TN - 1.0, 1.75, -2.4], 36] });
  sh(I('yavuz', 'Az') - .1, 'field', [[5, 2.3, 63], [0, 1.9, 59.5], 40], (t) => battle(t, { ride: 1, road: t - I('yavuz', 'Az') }), { to: [[5, 2.3, 59.5], [0, 1.9, 56], 40], weather: 'day' });
  sh(I('yavuz', 'Tahtta') - .1, 'tent', [[TN, 1.4, 2.6], [TN - .6, 1.4, -2.2], 46], (t) => tentScene(t, { yExpr: 'focused', sinan: 1 }));
  sh(I('yavuz', 'Ama') - .1, 'map', mapCam([33, 34], 7.5), (t) => mapDraw(t, { regions: [{ pts: OTT, color: '#c8282e', a: .25 + .3 * ramp(t, I('yavuz', 'iki') - .3, I('yavuz', 'çıktı.')) }], show: ['İstanbul', 'Halep', 'Şam', 'Kahire'] }));
  sh(I('yavuz', 'Ve') - .1, 'map', mapCam([31.5, 30.5], 4.4), (t) => mapDraw(t, { regions: [{ pts: OTT, color: '#c8282e', a: .55 }, { pts: MEMLUK, color: '#2f7a5a', a: .4 * ramp(t, I('yavuz', 'Ve'), I('yavuz', 'Mısır\'dı.')) }], show: ['İstanbul', 'Halep', 'Şam', 'Kahire'], pulse: t > I('yavuz', 'Mısır\'dı.') - .3 ? 'Kahire' : null }));
  // ---- memluk
  sh(I('memluk', 'Karşı') - .1, 'city', [[CT + 3, 3, 40], [CT, 5, -20], 46], (t) => cityScene(t, {}), { to: [[CT + 1, 3.2, 28], [CT, 6, -20], 44], weather: 'day' });
  sh(I('memluk', 'Kahire\'den') - .1, 'map', mapCam([34, 32], 6.5), (t) => mapDraw(t, { regions: [{ pts: OTT, color: '#c8282e', a: .4 }, { pts: MEMLUK, color: '#2f7a5a', a: .5 }], show: ['Kahire', 'Kudüs', 'Şam', 'Halep'], pulse: 'Kahire' }));
  sh(I('memluk', 'Ordularının') - .1, 'field', [[-3.4, 2.7, MZ - 15], [-1, 2.4, MZ - 22], 38], (t) => battle(t, { hero: 1 }), { to: [[-2.4, 2.7, MZ - 16.4], [-1, 2.5, MZ - 22], 34], weather: 'day' });
  sh(I('memluk', 'Bin') - .1, 'map', mapCam([33.5, 38], 7), (t) => mapDraw(t, { routes: [{ pts: ['İstanbul', [32.5, 39.6], [35.5, 37.5], 'Mercidabık'], p: ramp(t, I('memluk', 'Bin') + .2, I('memluk', 'karşılaştı.')) }], show: ['İstanbul', 'Halep', 'Mercidabık'], pulse: t > I('memluk', 'karşılaştı.') - .4 ? 'Mercidabık' : null }));
  sh(I('memluk', 'Osmanlı') - .1, 'field', [[-30, 8, 40], [0, 1, 0], 48], (t) => battle(t, { merci: lin(t, I('memluk', 'Osmanlı') - 1, I('memluk', 'dağıldı.') + .5), fire: 1, fireAt: I('memluk', 'tüfekleri'), noMam: 1 }), { to: [[-24, 9, 46], [0, 1, -4], 48], weather: 'day' });
  sh(I('memluk', 'Yaşlı') - .1, 'palace', [[PL, 3.2, 9], [PL, 1.6, -7.4], 44], (t) => palaceScene(t, { empty: 1, emirs: 'worried' }), { to: [[PL, 2.6, 3], [PL, 1.6, -7.4], 42] });
  sh(I('memluk', 'Kahire\'de') - .1, 'palace', [[PL + 3, 2.2, -2], [PL, 1.7, -7.5], 44], (t) => palaceScene(t, { tExpr: 'proud', emirs: 'smile' }), { to: [[PL + 1.6, 2.1, -3.4], [PL, 1.8, -7.5], 40] });
  sh(I('memluk', 'Genç,') - .1, 'palace', [[PL + .4, 2.0, -4.2], [PL, 1.95, -7.5], 36], (t) => palaceScene(t, { tExpr: 'focused', emirs: 'smile' }));
  sh(I('memluk', 'Yavuz') - .1, 'tent', [[TN + .3, 1.8, 2.6], [TN - .2, 1.2, -1.6], 44], (t) => tentScene(t, { yExpr: 'focused', write: 1, messenger: lin(t, I('memluk', 'gönderdi.') - .4, I('memluk', 'Bana')) }), { to: [[TN, 1.7, 1.6], [TN - .4, 1.3, -1.8], 40] });
  sh(I('memluk', 'Bana') - .1, 'tent', [[TN - .9, 1.8, .4], [TN - 1.0, 1.72, -2.4], 38], (t) => tentScene(t, { yExpr: 'smug', talk: 1 }));
  sh(I('memluk', 'Tomanbay', 2) - .1, 'palace', [[PL + 1.2, 1.7, -4.4], [PL, 1.7, -7.5], 38], (t) => palaceScene(t, { tExpr: 'angry', letter: 1, tear: ramp(t, I('memluk', 'reddetti.') - .3, I('memluk', 'reddetti.') + .6), emirs: 'angry' }));
  // ---- col
  sh(I('col', 'Artık') - .1, 'map', mapCam([34, 31.6], 5.6), (t) => mapDraw(t, { routes: [{ pts: ['Halep', 'Şam', 'Gazze', [33.2, 30.6], 'Kahire'], p: lerpN(.0, 1, ramp(t, I('col', 'Artık') + .2, I('col', 'vardı.') + .4)) }], show: ['Halep', 'Şam', 'Kudüs', 'Gazze', 'Kahire'], pulse: t > I('col', 'Sina') - .2 ? 'Gazze' : null }));
  sh(I('col', 'Kum,') - .1, 'col', [[C - 40, 6, 40], [C, 0, -10], 46], (t) => colScene(t, { empty: 1 }), { to: [[C - 30, 5, 34], [C + 10, 0, -10], 44], weather: 'hot' });
  sh(I('col', 'Büyük') - .1, 'col', [[C + 30, 26, 60], [C, 0, 0], 48], (t) => colScene(t, { empty: 1 }), { to: [[C + 24, 34, 70], [C, 0, 0], 50], weather: 'hot' });
  sh(I('col', 'Yavuz') - .1, 'col', [[C - 14, 5, 20], [C, 1.4, 0], 46], (t) => colScene(t, { herd: 1, yavuz: 1 }), { to: [[C - 10, 4, 16], [C, 1.4, 0], 44], weather: 'day' });
  sh(I('col', 'Develerin') - .1, 'col', [[C + 3.6, 2.2, 4.4], [C + .6, 1.6, 0], 40], (t) => colScene(t, { walk: t, still: 1 }), { to: [[C + 2.6, 2.2, 4.0], [C - .4, 1.5, 0], 38], weather: 'day' });
  sh(I('col', 'Ordu,') - .1, 'col', [[C - 30, 5, 18], [C, 1.6, 0], 46], (t) => colScene(t, { walk: t }), { to: [[C - 20, 4, 15], [C + 6, 1.6, 0], 44], weather: 'night' });
  sh(I('col', 'Ve') - .1, 'col', [[C + 10, 1.6, 9], [C - 4, 6, -30], 50], (t) => colScene(t, { walk: t }), { to: [[C + 10, 1.6, 9], [C - 4, 14, -30], 50], weather: 'storm' });
  sh(I('col', 'Çöle') - .1, 'col', [[C - 12, 2.6, 10], [C, 1.8, 0], 44], (t) => colScene(t, { walk: t, cheer: 1 }), { weather: 'rain' });
  sh(I('col', 'Askerler') - .1, 'col', [[C + .5, 1.9, 4.2], [C - .2, 1.75, 1.2], 36], (t) => colScene(t, { walk: t, hero: 1 }), { weather: 'rain' });
  sh(I('col', 'On') - .1, 'col', [[C + 60, 12, 40], [C, 2, 0], 46], (t) => colScene(t, { walk: t + 30 }), { to: [[C + 70, 16, 46], [C + 10, 2, 0], 46], weather: 'dusk' });
  // ---- plan
  sh(I('plan', 'Tomanbay') - .1, 'field', [[-3, 2.4, MZ - 6], [-1, 1.7, MZ - 2], 40], (t) => battle(t, { toman: 1 }), { to: [[-2.2, 2.3, MZ - 5], [-1, 1.8, MZ - 2], 36], weather: 'day' });
  sh(I('plan', 'Kahire\'nin') - .1, 'field', [[40, 40, 40], [0, 0, -40], 50], (t) => battle(t, {}), { to: [[30, 46, 50], [0, 0, -50], 50], weather: 'day' });
  sh(I('plan', 'Hendekler') - .1, 'field', [[-20, 1.4, MZ + 7], [-6, .4, MZ + 3], 44], (t) => battle(t, { dig: 1 }), { to: [[-14, 1.4, MZ + 7], [0, .4, MZ + 3], 44], weather: 'day' });
  sh(I('plan', 'Yüzlerce') - .1, 'field', [[-36, 1.5, MZ + 3.2], [-14, .9, MZ], 44], (t) => battle(t, {}), { to: [[-10, 1.5, MZ + 3.2], [12, .9, MZ], 44], weather: 'day' });
  sh(I('plan', 'Plan') - .1, 'field', [[-34, 16, 56], [0, 0, 10], 50], (t) => battle(t, { ghost: lin(t, I('plan', 'Plan') - .1, I('plan', 'Ama', 1)) }), { to: [[-30, 14, 50], [0, 0, 4], 48], weather: 'day' });
  sh(I('plan', 'Ama') - .1, 'tent', [[TN + 2.0, 1.8, 2.0], [TN - .5, 1.5, -2.0], 44], (t) => tentScene(t, { yExpr: 'smug', spy: 1 }), { to: [[TN + 1.2, 1.8, 1.0], [TN - .6, 1.6, -2.2], 40] });
  // ---- savas
  sh(I('savas', 'Yirmi') - .1, 'field', [[0, 2.2, MZ - 3], [0, 1, 40], 46], (t) => battle(t, {}), { to: [[0, 2.6, MZ - 2], [0, 1.2, 40], 42], weather: 'day' });
  sh(I('savas', 'Osmanlı') - .1, 'field', [[2, 1.8, 60], [0, 1, 20], 44], (t) => battle(t, {}), { weather: 'day' });
  sh(I('savas', 'Yavuz') - .1, 'field', [[-10, 70, 50], [24, 0, -18], 52], (t) => battle(t, { flank: lin(t, I('savas', 'Yavuz') - .3, I('savas', 'Yere') - .2) }), { to: [[-4, 62, 40], [24, 0, -20], 50], weather: 'day' });
  sh(I('savas', 'Yere') - .1, 'field', [[-8, 3.6, MZ - 10], [12, 1, MZ - 4], 46], (t) => battle(t, { flank: 1 }), { to: [[-4, 3.6, MZ - 10], [16, 1, MZ - 6], 44], weather: 'day' });
  sh(I('savas', 'Onları') - .1, 'field', [[16, 1.9, MZ - 4.4], [12, 1.4, MZ - 1], 42], (t) => battle(t, { flank: 1, panic: 1 }), { weather: 'day' });
  sh(I('savas', 'Osmanlı', 2) - .1, 'field', [[12, 2.4, -40], [26, 1, -20], 46], (t) => battle(t, { flank: 1, fire: 1, fireAt: I('savas', 'açtı.'), muskets: 1 }), { weather: 'day' });
  sh(I('savas', 'Ama') - .1, 'field', [[-1.6, 3.2, MZ - 21], [0, 2.8, MZ - 25], 38], (t) => battle(t, { flank: 1, toman: 2, shout: 1 }), { weather: 'day' });
  sh(I('savas', 'Seçme') - .1, 'field', [[-4, 6, MZ - 34], [30, 1, -18], 48], (t) => battle(t, { flank: 1, raid: lin(t, I('savas', 'Seçme') - .2, I('savas', 'Çadıra') + .4) }), { to: [[4, 6, MZ - 32], [38, 1, -17], 46], weather: 'day' });
  sh(I('savas', 'Hedefi') - .1, 'field', [[yv[0] - 1.5, yv[1] + 2.4, yv[2] + 4.5], [yv[0], yv[1] + 2.1, yv[2]], 40], (t) => battle(t, { flank: 1, ride: 2 }), { to: [[yv[0] - 1.2, yv[1] + 2.4, yv[2] + 3.8], [yv[0], yv[1] + 2.2, yv[2]], 36], weather: 'day' });
  sh(I('savas', 'Çadıra') - .1, 'field', [[tx - 9, ty + 2.4, tz - 6], [tx - 4.4, ty + 1.2, tz + 1], 46], (t) => battle(t, { raid: lerpN(.75, 1, lin(t, I('savas', 'Çadıra'), I('savas', 'Yavuz', 3))), sinan: 1 }), { weather: 'day' });
  sh(I('savas', 'Yavuz', 3) - .1, 'field', [[-30, 18, 20], [0, 0, -30], 48], (t) => battle(t, { flank: 1, flee: lin(t, I('savas', 'Yavuz', 3), I('savas', 'Ama', 2)) }), { weather: 'dusk' });
  sh(I('savas', 'Ama', 2) - .1, 'tent', [[TN + 1.4, 1.8, 2.0], [TN - .8, 1.7, -2.4], 44], (t) => tentScene(t, { yExpr: 'worried', dim: 1 }), { to: [[TN + .6, 1.9, 1.0], [TN - .9, 1.8, -2.4], 40] });
  sh(I('savas', 'Mısır\'ı') - .1, 'tent', [[TN - .9, 1.8, .4], [TN - 1.0, 1.72, -2.4], 38], (t) => tentScene(t, { yExpr: 'worried', talk: 1, dim: 1 }), { to: [[TN - .95, 1.8, 0], [TN - 1.0, 1.74, -2.4], 36] });
  // ---- kahire
  sh(I('kahire', 'Savaş,') - .1, 'city', [[CT + 4, 2.4, 30], [CT, 2, 0], 46], (t) => cityScene(t, { march: t - I('kahire', 'Savaş,'), smoke: 1 }), { to: [[CT + 3, 2.4, 22], [CT, 2, -6], 44], weather: 'day' });
  sh(I('kahire', 'Sonunda') - .1, 'city', [[CT - 3, 4, -2], [CT, 9, -20], 46], (t) => cityScene(t, { flag: ramp(t, I('kahire', 'Sonunda'), I('kahire', 'geçti.') + .3) }), { to: [[CT - 2, 3.4, -6], [CT, 10, -20], 44], weather: 'day' });
  sh(I('kahire', 'Tomanbay') - .1, 'city', [[CT + 3, 2.2, 22], [CT, 1.6, 6], 44], (t) => cityScene(t, { flee: lin(t, I('kahire', 'Tomanbay') - .2, I('kahire', 'Ama') + .2) }), { weather: 'day' });
  sh(I('kahire', 'Ama') - .1, 'city', [[CT, 1.9, -10.5], [CT, 1.6, -15], 40], (t) => cityScene(t, { caught: 1, flag: 1 }), { to: [[CT, 1.9, -11.5], [CT, 1.7, -15], 38], weather: 'day' });
  sh(I('kahire', 'Yavuz') - .1, 'tent', [[TN + 2.4, 1.7, .6], [TN - .2, 1.6, -2.4], 44], (t) => tentScene(t, { yExpr: 'focused', toman: 1, talk: 1 }), { to: [[TN + 1.8, 1.7, .2], [TN - .2, 1.6, -2.4], 42] });
  sh(I('kahire', 'Yine') - .1, 'map', mapCam([31.8, 30.6], 4.6), (t) => mapDraw(t, { regions: [{ pts: OTT, color: '#c8282e', a: .5 }, { pts: MEMLUK, color: '#2f7a5a', a: .5 * (1 - ramp(t, I('kahire', 'iki') - .2, I('kahire', 'erdi.'))) }, { pts: MEMLUK, color: '#c8282e', a: .45 * ramp(t, I('kahire', 'iki') - .2, I('kahire', 'erdi.')) }], show: ['Kahire', 'Şam', 'Halep'] }));
  // ---- emanet
  sh(I('emanet', 'Bu') - .1, 'tent', [[TN + 3, 2.2, 3], [TN, 1.4, -2], 46], (t) => tentScene(t, { yExpr: 'proud' }), { to: [[TN + 2, 2, 2], [TN, 1.4, -2], 42] });
  sh(I('emanet', 'Mekke\'nin') - .1, 'tent', [[TN + 3.2, 1.9, 2.6], [TN + .6, 1.2, -1.2], 44], (t) => tentScene(t, { yExpr: 'surprised', serif: lin(t, I('emanet', 'Mekke\'nin') - .3, I('emanet', 'anahtarlarını') + .2), keys: 1 }), { to: [[TN + 2.6, 1.8, 2.0], [TN + .6, 1.2, -1.2], 42] });
  sh(I('emanet', 'Peygamberimizin') - .1, 'tent', [[TN + 4.2, 1.8, .2], [TN + 2.4, .5, -2.6], 44], (t) => tentScene(t, { yExpr: 'proud', chest: 1 }), { to: [[TN + 3.8, 1.6, -.4], [TN + 2.4, .5, -2.6], 42] });
  sh(I('emanet', 'Bugün') - .1, 'map', mapCam([30, 36], 7.5), (t) => mapDraw(t, { routes: [{ pts: ['Kahire', [31.5, 32.5], [29.5, 35.5], [28.6, 39.5], 'İstanbul'], p: ramp(t, I('emanet', 'Bugün') + .1, I('emanet', 'duruyorlar.')), color: '#2f7a4a' }], show: ['Kahire', 'İstanbul'], pulse: t > I('emanet', 'duruyorlar.') - .4 ? 'İstanbul' : null }));
  sh(I('emanet', 'Ve') - .1, 'tent', [[TN - .9, 1.8, .4], [TN - 1.0, 1.72, -2.4], 38], (t) => tentScene(t, { yExpr: 'proud' }), { to: [[TN - .9, 2.3, 2.6], [TN - 1.0, 1.9, -2.4], 42] });
  // ---- final
  sh(I('final', 'Yani') - .1, 'col', [[C - 40, 6, 30], [C, 2, 0], 46], (t) => colScene(t, { walk: t }), { to: [[C - 30, 5, 26], [C + 8, 2, 0], 44], weather: 'dusk' });
  sh(I('final', 'ters') - .1, 'field', [[28, 3, MZ - 6], [0, 1, MZ], 44], (t) => battle(t, { flank: 1 }), { weather: 'dusk' });
  sh(I('final', 'Sence') - .1, 'tent', [[TN - .9, 1.8, .4], [TN - 1.0, 1.72, -2.4], 38], (t) => tentScene(t, { yExpr: 'smile', talk: 1 }));
  sh(I('final', 'Yorumlarda') - .1, 'field', [[yv[0] - 4, yv[1] + 2.6, yv[2] + 5], [yv[0], yv[1] + 2.2, yv[2]], 44], (t) => battle(t, { flank: 1, ride: 2, gone: 1 }), { to: [[yv[0] - 30, yv[1] + 34, yv[2] + 40], [0, 0, -60], 50], weather: 'dusk', end: 1 });
  SHOTS.sort((a, b) => a.t - b.t);
}
function mapCam(lonlat, h) { const p = dyn.map.world(lonlat); return [[p.x, h, p.z + h * .55], [p.x, 0, p.z - h * .05], 44]; }

function cameraPath() {
  const keys = [];
  SHOTS.forEach((s, i) => {
    const t1 = i + 1 < SHOTS.length ? SHOTS[i + 1].t : DUR, len = t1 - s.t;
    keys.push({ t: Math.max(0, s.t), move: i ? 'cut' : undefined, pos: s.cam[0], look: s.cam[1], fov: s.cam[2], creep: s.to ? 0 : .05, drift: s.to ? 0 : .08 });
    if (s.to) keys.push({ t: t1 - .05, dur: Math.max(.3, len - .15), pos: s.to[0], look: s.to[1], fov: s.to[2], creep: 0, drift: 0 });
  });
  const cp = new CamPath(keys, { fps: FPS });
  cp.kick(W.in('giris', 'susturuldu.') + .03, .8); cp.kick(W.in('savas', 'açtı.') + .03, 1.2); cp.kick(W.in('savas', 'açtı.') + .63, .6);
  return cp;
}

// ---------------------------------------------------------------- PER-SET ACTION
const hideAll = () => { Object.values(cast).forEach(c => c.hide()); dyn.ott.show(false); dyn.mem.show(false); dyn.march.show(false); dyn.horses.visible = false; dyn.horseY.visible = false; dyn.horseT.visible = false; dyn.flashes.forEach(f => f.visible = false); dyn.keys.visible = false; };
let CTX, T0, tint = [1, 1, 1], LIT = -1, SHADE = '#e6e1f4';
const bl = (t, seed, ...sw) => blinkAt(t, seed, sw, FPS);
function put(c, x, y, z, p, scale = 1) { const cam = CTX.cam; c.show(); c.place(x, y, z, cam, tint, scale); c.draw({ lit: LIT, shade: SHADE, blink: bl(T0, (x * 7 + z * 3) & 15), ...p }); c.castFrom(dyn.key.position); }
const M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), E4 = new THREE.Euler();
const yawTo = (dx, dz) => Math.atan2(-dz, dx);

// Ridaniye (and Mercidabık). o: { flank (0..1), fire, fireAt, muskets, raid (0..1), sinan, toman (1 at the guns, 2 on horse), shout, hero, ride (1 road, 2 hill),
//   road, merci (0..1), noMam, panic, dig, ghost (0..1), flee (0..1), gone }
function battle(t, o) {
  const fl = o.flank || 0, R = rng(5);
  dyn.mguns.visible = !o.noMam;
  const muzzles = dyn.ogun(o.merci != null ? 'line' : 'flank');
  dyn.oguns.visible = o.merci != null || fl > .6;
  // ---- Ottoman infantry
  let k = 0;
  if (o.merci != null) {                                                   // Mercidabık: a long line at z 22..27 facing -z
    for (let r = 0; r < 4; r++) for (let q = 0; q < 60; q++) { const x = (q - 29.5) * 1.3 + (R() - .5) * .3, z = 23 + r * 1.4 + (R() - .5) * .3; dyn.ott.set(k++, x, G(x, z), z, { v: R() < .1 ? 4 : R() < .5 ? 0 : R() < .5 ? 1 : 2 }); }
  } else if (fl > 0 && !o.gone) {                                         // around the hills: a column that ends up on the Mamluk flank (x 28..36)
    for (let i = 0; i < 300; i++) {
      const lane = i % 6, row = Math.floor(i / 6), s = fl * 1.25 - row * .012;
      let x, z;
      if (s < .5) { const u = s / .5; x = lerpN(70, 62, u) + lane * 1.2; z = lerpN(70, -10, u) - row * .1; }
      else { const u = Math.min(1, (s - .5) / .5); x = lerpN(62, 28, u) + lane * 1.25 + (R() - .5) * .3; z = lerpN(-10, -40 + (row % 26) * 1.4, u); }
      if (s <= 0) continue;
      dyn.ott.set(k++, x, G(x, z), z, { v: i % 13 === 0 ? 4 : i % 2 ? 0 : i % 3 ? 1 : 2, flip: -1 });
    }
  } else if (o.ghost) {                                                    // the plan: the column the Mamluks expected, walking down the road
    const g0 = o.ghost; for (let i = 0; i < 120; i++) { const lane = i % 4 - 1.5, row = Math.floor(i / 4), z = 70 - g0 * 55 + row * 1.5; if (z > 120) continue; const x = lane * 1.2; dyn.ott.set(k++, x, G(x, z), z, { v: i % 9 === 0 ? 4 : i % 2 }); }
  }
  if (o.ride === 1) { const rz = 60 - (o.road || 0) * .9; for (let i = 0; i < 160; i++) { const lane = i % 4 - 1.5, row = Math.floor(i / 4), z = rz + 3 + row * 1.5, x = lane * 1.2 + (R() - .5) * .2; dyn.ott.set(k++, x, G(x, z), z, { v: i % 11 === 0 ? 4 : i % 2 }); } }
  dyn.ott.hideFrom(k); dyn.ott.commit(); dyn.ott.show(k > 0); dyn.ott.mat.color.setRGB(...tint); dyn.ott.update(t);
  // ---- Mamluks: gunners at the guns, cavalry behind
  let c = 0, h = 0; const R2 = rng(9);
  const placeHorse = (x, z, yaw, gal, i) => { const y = G(x, z), gb = gal ? Math.abs(Math.sin(t * 9 + i)) * .18 : 0; Q4.setFromEuler(E4.set(0, yaw, 0, 'YXZ')); M4.compose(V(x, y + gb, z), Q4, V(.9, .9, .9)); dyn.horses.setMatrixAt(h++, M4); return y + gb; };
  if (o.merci != null) {                                                   // Mamluk cavalry charge then scatter
    const m = o.merci;
    for (let r = 0; r < 3; r++) for (let q = 0; q < 26; q++) {
      const i = r * 26 + q, x0 = (q - 12.5) * 2.6 + (R2() - .5), back = sstep(.55, 1, m), z = lerpN(-34, 10, Math.min(1, m / .55)) - r * 3 - back * (24 + R2() * 20);
      const x = x0 + back * (R2() - .5) * 30, yaw = back > .05 ? yawTo((R2() - .5), -1) : yawTo(0, 1);
      const y = placeHorse(x, z, yaw, 1, i); dyn.mem.set(c++, x, y + .78, z, { v: R2() < .2 ? 2 : R2() < .5 ? 1 : 0, s: .86, flip: back > .05 ? -1 : 1 });
    }
  } else if (!o.gone) {
    const pan = o.panic ? 1 : 0, fleeK = o.flee || 0;
    dyn.mgunX.forEach((x, i) => { if (i % 2) return; const z = MZ - 1.6 - (R2() * .6) - fleeK * 30, xx = x + .6 + pan * Math.sin(t * 6 + i) * .6 - fleeK * 10; dyn.mem.set(c++, xx, G(xx, z), z, { v: R2() < .5 ? 3 : 4, flip: pan && (i % 4 === 0) ? -1 : 1 }); });
    if (o.dig) for (let i = 0; i < 26; i++) { const x = -40 + i * 3.1, z = MZ + 3.6; dyn.mem.set(c++, x, G(x, z) - .4, z, { v: 3 }); }
    const raid = o.raid || 0;
    for (let r = 0; r < 3; r++) for (let q = 0; q < 24; q++) {
      const i = r * 24 + q; let x = (q - 11.5) * 2.4 + (R2() - .5) * .6, z = MZ - 22 - r * 3.2 + (R2() - .5) * .4, yaw = yawTo(0, 1), gal = 0;
      if (fleeK) { z -= fleeK * 60; x += fleeK * (R2() - .5) * 40; yaw = yawTo(0, -1); gal = 1; }
      if (raid && r === 0 && q > 14) {                                     // the sultan's chosen riders: across to the Ottoman tent on the hill
        const u = S(Math.min(1, raid * 1.15 - (23 - q) * .02)), [tx, , tz] = dyn.tentP;
        x = lerpN(x, tx - 5 - (q - 15) * 1.4, u); z = lerpN(z, tz + (q % 3 - 1) * 2.2, u); yaw = yawTo(tx - x + .01, tz - z); gal = u > 0 && u < 1 ? 1 : 0;
      }
      if (o.toman === 2 && r === 0 && q === 12) { dyn.heroT = [x, z]; continue; }
      const y = placeHorse(x, z, yaw, gal, i);
      if (o.hero && r === 0 && q === 12) { dyn.heroM = [x, y, z]; continue; }
      dyn.mem.set(c++, x, y + .78, z, { v: R2() < .12 ? 2 : R2() < .5 ? 1 : 0, s: .86 });
    }
  }
  for (let i = h; i < dyn.horseN; i++) { M4.makeScale(0, 0, 0); dyn.horses.setMatrixAt(i, M4); }
  dyn.horses.instanceMatrix.needsUpdate = true; dyn.horses.visible = h > 0;
  dyn.mem.hideFrom(c); dyn.mem.commit(); dyn.mem.show(c > 0); dyn.mem.mat.color.setRGB(...tint); dyn.mem.update(t); dyn.mem.u.uBob.value = o.raid || o.merci != null || o.flee ? .12 : .04;
  // ---- characters
  if (o.hero && dyn.heroM) { const [x, y, z] = dyn.heroM; put(cast.mem2, x, y + .78, z, { expr: 'focused', look: .2, propR: 'sword', armR: [60, 20], armL: [30, 60] }, .86); }
  if (o.toman === 1) { put(cast.toman, -1, G(-1, MZ - 2), MZ - 2, { expr: 'proud', look: .5, armR: [80, 40], armL: [22, 70], mouth: flap(CTX.env, t) * .5 }); put(cast.emir1, 1.2, G(1.2, MZ - 2.6), MZ - 2.6, { expr: 'focused', look: -.6, armR: [20, 20], armL: [20, 20] }); }
  if (o.toman === 2 && dyn.heroT) {
    const [x, z] = dyn.heroT, y = G(x, z); dyn.horseT.visible = true; dyn.horseT.position.set(x, y + Math.abs(Math.sin(t * 6)) * .1, z); dyn.horseT.rotation.set(0, yawTo(0, 1), 0); dyn.horseT.scale.setScalar(.9);
    put(cast.toman, x, y + .78, z, { expr: 'angry', look: .2, mouth: o.shout ? .6 + .4 * Math.sin(t * 13) : 0, propR: 'sword', armR: o.shout ? [150, -20] : [60, 20], armL: [30, 60] }, .86);
  }
  if (o.ride) {
    const [x, y, z] = o.ride === 2 ? [56, G(56, -30), -30] : [0, G(0, 60 - (o.road || 0) * .9), 60 - (o.road || 0) * .9];
    dyn.horseY.visible = true; dyn.horseY.position.set(x, y + (o.ride === 1 ? Math.abs(Math.sin(t * 5)) * .06 : 0), z); dyn.horseY.rotation.set(0, o.ride === 2 ? yawTo(-1, .2) : yawTo(0, -1), 0); dyn.horseY.scale.setScalar(.9);
    put(cast.yavuz, x, y + .78, z, { expr: o.gone ? 'smile' : 'focused', look: -.3, armR: [30, 40], armL: [30, 60] }, .86);
    if (o.ride === 2) put(cast.yen1, x + 1.6, G(x + 1.6, z + 1.2), z + 1.2, { expr: 'focused', look: -.4, propR: 'banner', armR: [40, 40], bannerColor: '#c8282e', bannerMark: '#f2e6c8', wave: t * 4 });
  }
  if (o.sinan) { const [x, y, z] = dyn.tentP; const r = o.raid || 0; put(cast.sinan, x - 4.4, G(x - 4.4, z + 1), z + 1, { expr: r > .7 ? 'surprised' : 'focused', look: -.7, propR: 'sword', armR: r > .7 ? [120, -10] : [40, 20], armL: [30, 60] });
    put(cast.yen2, x - 4.2, G(x - 4.2, z - 1.6), z - 1.6, { expr: 'angry', look: -.6, propR: 'musket', armR: [60, 40], armL: [40, 90] }); }
  // ---- fire: Ottoman guns (flank or Mercidabık line) + muskets
  const fT = o.fireAt ?? 1e9;
  dyn.fireT = fT - .05; dyn.fireEnd = fT + 6; dyn.muzzles = muzzles;
  if (o.fire) dyn.flashes.forEach((f, i) => { const d = t - fT - (i % 4) * .05; f.position.copy(muzzles[i]); f.visible = d > 0 && d < .25; f.scale.setScalar(3.4 * (1 - d / .3)); });
  if (o.muskets) { const mt = fT + .6; dyn.flashes.forEach((f, i) => { const d = t - mt - (i % 6) * .03; if (d > 0 && d < .16) { f.visible = true; f.position.set(29.5, G(29.5, -36 + i * 2.6) + 1.3, -36 + i * 2.6); f.scale.setScalar(1.2); } }); }
  dyn.smoke.wisps = muzzles.map((p, i) => ({ n: 50, size: 2.4, alpha: .5, speed: .07, seed: i, on: tt => o.fire && tt > dyn.fireT && tt < dyn.fireEnd,
    fade: tt => sstep(dyn.fireT, dyn.fireT + .3, tt) * (1 - sstep(dyn.fireEnd - 2, dyn.fireEnd, tt)),
    path: (u, tt, k2) => { const a = (k2 * 2.39) % 6.283, dx = o.merci != null ? 0 : -1, dz = o.merci != null ? -1 : 0; return [p.x + dx * u * 9 + Math.sin(a) * u * 3, p.y + u * 3.5, p.z + dz * u * 9 + Math.cos(a) * u * 2]; } }));
  // dust behind galloping riders
  const dustOn = !!(o.raid || o.merci != null || o.flee);
  dyn.dust.wisps = dustOn ? [{ n: 160, size: 3, alpha: .28, speed: .2, seed: 3, on: () => true, fade: () => 1, path: (u, tt, k2) => { const a = k2 * 2.39; return [-20 + ((k2 * 37) % 60) + Math.sin(a) * 3, .5 + u * 2.5, MZ - 24 + ((k2 * 17) % 30) * (o.merci != null ? 1.2 : 1)]; } }] : [];
}
// the Sinai: o: { walk (time along the march), empty, herd, yavuz, still, cheer, hero }
function colScene(t, o) {
  const x0 = X.col, R = rng(13), ch = dyn.ch;
  let n = 0, k = 0;
  if (!o.empty) {
    const sp = o.still ? .15 : 1.1, off = (o.walk || 0) * sp;
    for (let i = 0; i < dyn.camelN; i++) {
      let x, z;
      if (o.herd) { x = -24 + (i % 11) * 4.4 + (R() - .5) * 2; z = -10 + Math.floor(i / 11) * 5 + (R() - .5) * 2; }
      else { x = ((i * 5.2 + off) % 230) - 110; z = (i % 2 ? 1.6 : -1.6) + Math.sin(i * 1.7) * .4; }
      const y = ch(x, z) + Math.abs(Math.sin(t * 3 + i)) * .05 * (o.herd ? 0 : 1);
      Q4.setFromEuler(E4.set(0, o.herd ? yawTo(Math.cos(i), Math.sin(i * 2)) : 0, 0, 'YXZ')); M4.compose(V(x, y, z), Q4, V(1, 1, 1)); dyn.camels.setMatrixAt(n++, M4);
      if (!o.herd) for (const s of [-1, 1]) { const xx = x + 2.4, zz = z + s * 1.3; dyn.march.set(k++, x0 + xx, ch(xx, zz), zz, { v: (i + s) % 7 === 0 ? 3 : (i + s) % 3 === 0 ? 2 : (i % 2), s: .96 }); }
    }
    if (o.herd) for (let i = 0; i < 40; i++) { const x = -30 + R() * 60, z = -14 + R() * 26; dyn.march.set(k++, x0 + x, ch(x, z), z, { v: i % 4 }); }
  }
  for (let i = n; i < dyn.camelN; i++) { M4.makeScale(0, 0, 0); dyn.camels.setMatrixAt(i, M4); }
  dyn.camels.instanceMatrix.needsUpdate = true; dyn.camels.visible = n > 0;
  dyn.march.hideFrom(k); dyn.march.commit(); dyn.march.show(k > 0); dyn.march.mat.color.setRGB(...tint); dyn.march.update(t); dyn.march.u.uBob.value = o.cheer ? .12 : .05;
  if (o.yavuz) { const x = 2, z = 6; dyn.horseY.visible = true; dyn.horseY.position.set(x0 + x, ch(x, z), z); dyn.horseY.rotation.set(0, yawTo(-1, -.6), 0); dyn.horseY.scale.setScalar(.9);
    put(cast.yavuz, x0 + x, ch(x, z) + .78, z, { expr: 'focused', look: -.5, armR: [80, 40], armL: [30, 60] }, .86); }
  if (o.hero) { put(cast.yen1, x0 - .2, ch(-.2, 1.2), 1.2, { expr: 'laugh', look: .2, lookY: .4, armR: [150, -20], armL: [140, -20], mouth: .6 }); put(cast.yen2, x0 + 1.3, ch(1.3, .2), .2, { expr: 'smile', look: -.3, lookY: .5, propR: 'musket', armR: [60, 40], armL: [130, -10] }); }
}
// Cairo: o: { march (time), smoke, flag (0..1), flee (0..1), caught }
function cityScene(t, o) {
  const x0 = X.city; let k = 0; const R = rng(17);
  if (o.march != null) for (let i = 0; i < 150; i++) { const lane = i % 4 - 1.5, row = Math.floor(i / 4), z = -30 + row * 1.6 - o.march * 1.2 + 14; if (z > 40 || z < -60) continue; const x = lane * 1.1 + (R() - .5) * .2; dyn.march.set(k++, x0 + x, 0, z, { v: i % 9 === 0 ? 3 : i % 2 }); }
  if (o.flag > 0 || o.caught) for (let i = 0; i < 40; i++) { const s = i % 2 ? 1 : -1, x = s * (2 + (i % 5) * .4), z = -12 + Math.floor(i / 2) * 1.4; dyn.march.set(k++, x0 + x, 0, z, { v: i % 7 === 0 ? 3 : i % 2 }); }
  dyn.march.hideFrom(k); dyn.march.commit(); dyn.march.show(k > 0); dyn.march.mat.color.setRGB(...tint); dyn.march.update(t);
  const f = o.flag || 0; dyn.flag.visible = dyn.pole.visible = f > 0; dyn.flag.position.y = 9.6 + 1.6 * f; dyn.flag.rotation.y = Math.sin(t * 3) * .15;
  if (o.flee != null) { const u = o.flee, x = -1 + u * 2, z = 10 - u * 26; dyn.horseT.visible = true; dyn.horseT.position.set(x0 + x, Math.abs(Math.sin(t * 9)) * .18, z); dyn.horseT.rotation.set(0, yawTo(.05, -1), 0); dyn.horseT.scale.setScalar(.9);
    put(cast.toman, x0 + x, dyn.horseT.position.y + .78, z, { expr: 'worried', look: .6, armR: [40, 30], armL: [30, 60], sweat: 1 }, .86); }
  if (o.caught) { put(cast.toman, x0, 0, -15, { expr: 'proud', look: .2, armR: [10, 10], armL: [10, 10] }); put(cast.yen1, x0 - 1.3, 0, -15.4, { expr: 'focused', look: .4, propR: 'musket', armR: [60, 40], armL: [40, 90] }); put(cast.yen2, x0 + 1.3, 0, -15.4, { expr: 'focused', look: -.4, propR: 'musket', armR: [60, 40], armL: [40, 90] }); }
  dyn.smoke.wisps = o.smoke ? [0, 1, 2].map(j => ({ n: 50, size: 4, alpha: .35, speed: .05, seed: j, on: () => true, fade: () => 1, path: (u, tt, k2) => [x0 + (j - 1) * 18 + Math.sin(k2) * 2, 6 + u * 14, -40 - j * 8 + Math.cos(k2) * 2] })) : [];
}
// the tent: Yavuz at the table; Sinan; a messenger, a spy, Tomanbay, the Sharif with the keys
function tentScene(t, o) {
  const x0 = X.tent;
  LIT = 1; SHADE = o.dim ? '#d8c8d8' : '#ecdcd8';
  const rim = { color: '#ffb860', a: .4 };
  put(cast.yavuz, x0 - 1.0, 0, -2.4, { expr: o.yExpr, look: o.toman ? .6 : .3, lookY: o.write ? -.5 : -.1, armR: o.talk ? [30, 60] : o.write ? [60, 10] : [20, 20], armL: [22, 70], propR: o.write ? 'pen' : undefined, propL: o.write ? undefined : 'scroll', mouth: o.talk ? flap(CTX.env, t) || .3 * Math.abs(Math.sin(t * 9)) : 0, rim }, 1);
  if (o.sinan) put(cast.sinan, x0 + .5, 0, -2.2, { expr: 'focused', look: -.5, armR: [20, 20], armL: [20, 20], rim });
  if (o.messenger) { const m = o.messenger; put(cast.haberci, x0 + 1.3 + m * 1.4, 0, -1.4 + m * 4, { expr: 'focused', look: -.8, armR: [60, 40], propR: 'letter', lean: 6, rim }); }
  if (o.spy) put(cast.haberci, x0 + .2, 0, -1.9, { expr: 'smug', look: -.9, armR: [80, 60], mouth: .3 + .3 * Math.abs(Math.sin(t * 10)), lean: 10, rim });
  if (o.toman) put(cast.toman, x0 + 1.0, 0, -2.0, { expr: 'proud', look: -.7, armR: [20, 20], armL: [20, 20], mouth: o.talk ? .25 * Math.abs(Math.sin(t * 7 + 1)) : 0, rim });
  if (o.serif != null) { const m = o.serif; put(cast.serif, x0 + 1.9 - m * .9, 0, -.2 - m * 1.2, { expr: 'smile', look: -.7, armR: [70, 40], armL: [70, 40], lean: 8, rim });
    dyn.keys.visible = !!o.keys; dyn.keys.position.set(1.4 - m * .9, 1.05, -.1 - m * 1.2); }
  dyn.chest.visible = true;
}
function palaceScene(t, o) {
  const x0 = X.palace; LIT = -1; SHADE = '#ece0d0';
  const rim = { color: '#fff0d0', a: .3 };
  if (!o.empty) put(cast.tomanSit, x0, .92, -7.5, { expr: o.tExpr || 'neutral', look: 0, lookY: -.1, armR: o.letter ? [60 + (o.tear || 0) * 60, 30] : [30, 70], propR: o.letter && (o.tear || 0) < .6 ? 'letter' : undefined, armL: [30 + (o.tear || 0) * 60, 70], mouth: o.tExpr === 'angry' ? .3 + .3 * Math.abs(Math.sin(t * 9)) : 0, rim });
  const e = o.emirs;
  put(cast.emir1, x0 - 1.6, .5, -5.9, { expr: e === 'angry' ? 'angry' : e === 'worried' ? 'worried' : 'smile', look: .9, armR: [20, 20], armL: [20, 20], rim });
  put(cast.emir2, x0 + 1.7, .5, -5.9, { expr: e === 'angry' ? 'angry' : e === 'worried' ? 'worried' : 'smug', look: -.9, armL: [20, 20], armR: [20, 20], mouth: e === 'worried' ? .3 * Math.abs(Math.sin(t * 8)) : 0, rim });
}
function mapDraw(t, o) { const before = dyn.map.key; dyn.map.draw({ t, show: o.show || Object.keys(MCITY), ...o }); if (dyn.map.key !== before) dyn.map.drawCyprus(); }

// ---------------------------------------------------------------- PER FRAME
const WEATHER = {
  day:   { sky: 'B', hemi: ['#fff4e0', '#9a7a54', 2.2], key: ['#fff0d8', 3.0], fog: ['#e8dcc4', 110, 420], tint: [1, 1, 1], look: { sat: 1.15, lift: [.055, .05, .04], vignette: .18, bloom: .7, contrast: 1.02 } },
  hot:   { sky: 'B', hemi: ['#fff0d0', '#b08a5a', 2.4], key: ['#ffe8c0', 3.4], fog: ['#f0dcb4', 60, 300], tint: [1.04, 1, .94], look: { sat: 1.1, lift: [.08, .06, .03], vignette: .22, bloom: 1.0, contrast: 1.0 } },
  dusk:  { sky: 'D', hemi: ['#ffd8c8', '#5a4a6a', 1.8], key: ['#ffb070', 3.2], fog: ['#d8a890', 90, 380], tint: [1.04, .98, .95], look: { sat: 1.2, lift: [.08, .06, .1], vignette: .2, bloom: .9 } },
  night: { sky: 'N', hemi: ['#8a9ad8', '#2a2a4a', 1.4], key: ['#b8c8ff', 1.1], fog: ['#2a3060', 60, 320], tint: [.78, .82, 1.0], look: { sat: .9, lift: [.03, .04, .09], vignette: .3, bloom: .9, contrast: 1.05 } },
  storm: { sky: 'O', hemi: ['#b8c0d8', '#4a4a5a', 1.6], key: ['#c8d0e8', 1.0], fog: ['#6a7088', 50, 260], tint: [.86, .88, .98], look: { sat: .95, lift: [.05, .05, .09], vignette: .26, bloom: .5 } },
  rain:  { sky: 'O', hemi: ['#c8d0e4', '#5a5a5a', 2.0], key: ['#dde4f4', 1.3], fog: ['#7a8098', 40, 240], tint: [.9, .92, 1.0], rain: 1, look: { sat: 1.0, lift: [.07, .07, .1], vignette: .22, bloom: .5, contrast: 1.03 } },
  none:  { sky: 'B', hemi: ['#cfe0ff', '#6a7a4a', 0], key: ['#fff0d8', 0], fog: ['#c8d8e8', 90, 340], tint: [1, 1, 1], look: { sat: 1.18, lift: [.055, .05, .08], vignette: .18, bloom: .7 } },
};
export function frame(t, ctx) {
  CTX = ctx; T0 = t; const { cam } = ctx;
  const cp = dyn.cam.apply(cam, t);
  let si = 0; while (si + 1 < SHOTS.length && SHOTS[si + 1].t <= t) si++;
  const shot = SHOTS[si], where = shot.where, wx = shot.weather || 'none';
  const Wt = WEATHER[wx] || WEATHER.none;
  hideAll();
  dyn.field.visible = where === 'field'; dyn.col.visible = where === 'col'; dyn.city.visible = where === 'city';
  dyn.tent.g.visible = where === 'tent'; dyn.palace.g.visible = where === 'palace'; dyn.map.g3.visible = where === 'map';
  const outdoor = ['field', 'col', 'city'].includes(where);
  dyn.skyB.visible = outdoor && Wt.sky === 'B'; dyn.skyD.visible = outdoor && Wt.sky === 'D'; dyn.skyN.visible = outdoor && Wt.sky === 'N'; dyn.skyO.visible = outdoor && Wt.sky === 'O';
  dyn.cloudsO.visible = outdoor && Wt.sky === 'O'; dyn.sun.visible = outdoor && (Wt.sky === 'D' || wx === 'hot');
  dyn.moon.visible = dyn.stars.visible = outdoor && Wt.sky === 'N';
  dyn.hemi.visible = dyn.key.visible = outdoor;
  for (const m of [dyn.skyB, dyn.skyD, dyn.skyN, dyn.skyO, dyn.cloudsO, dyn.stars]) m.position.set(cam.position.x, 0, cam.position.z);
  if (outdoor) {
    dyn.hemi.color.set(Wt.hemi[0]); dyn.hemi.groundColor.set(Wt.hemi[1]); dyn.hemi.intensity = Wt.hemi[2];
    dyn.key.color.set(Wt.key[0]); dyn.key.intensity = Wt.key[1];
    const kd = Wt.sky === 'D' ? V(.9, -.35, -.4).normalize() : V(-.4, -.8, -.45).normalize();
    const lk = new THREE.Vector3(); cam.getWorldDirection(lk); const fp = cam.position.clone().addScaledVector(lk, Math.min(30, 8 + cam.position.y * .6));
    dyn.key.target.position.copy(fp); dyn.key.position.copy(fp).addScaledVector(kd, -90); dyn.key.target.updateMatrixWorld();
    const sc = Math.min(70, 18 + cam.position.y * 1.1); Object.assign(dyn.key.shadow.camera, { left: -sc, right: sc, top: sc, bottom: -sc }); dyn.key.shadow.camera.updateProjectionMatrix();
    ctx.scene.fog.color.set(Wt.fog[0]); ctx.scene.fog.near = Wt.fog[1]; ctx.scene.fog.far = Wt.fog[2];
    const sx = where === 'col' ? X.col : where === 'city' ? X.city : 0;
    dyn.sun.position.set(sx + (Wt.sky === 'D' ? -300 : -120), Wt.sky === 'D' ? 26 : 160, Wt.sky === 'D' ? -120 : -260); dyn.sun.lookAt(sx, 0, 0);
  } else { ctx.scene.fog.near = 200; ctx.scene.fog.far = 900; }
  tint = Wt.tint; LIT = Wt.sky === 'D' ? 1 : -1; SHADE = Wt.sky === 'D' ? '#f0d8e0' : Wt.sky === 'N' ? '#c8d0f0' : '#ece6dc';
  dyn.smoke.wisps = []; dyn.dust.wisps = [];
  shot.act(t, shot);
  dyn.rain.show(!!Wt.rain && outdoor); if (Wt.rain) dyn.rain.update(t, cam.position);
  dyn.smoke.update(where === 'field' || where === 'city' ? t : -1); dyn.dust.update(where === 'field' ? t : -1);
  // ---- look
  let look = { focus: 12, coc: 0, range: 20, ...Wt.look };
  if (where === 'tent') look = { focus: cam.position.distanceTo(V(X.tent - 1, 1.6, -2.4)), coc: 4, range: 3, sat: 1.05, lift: [.07, .06, .08], bloom: .6, vignette: .22, tint: o2(shot) };
  if (where === 'palace') look = { focus: cam.position.distanceTo(V(X.palace, 1.4, -7)), coc: 3, range: 5, sat: 1.15, lift: [.07, .07, .08], bloom: .8, vignette: .2 };
  if (where === 'map') look = { focus: cam.position.y, coc: 3, range: 4, sat: 1.1, lift: [.06, .05, .05], bloom: .4, vignette: .3, tint: [1.04, 1, .94] };
  look.blur = cp.moving > .15 ? 12 : 0;
  look.flash = (dyn.flashes.some(f => f.visible) && where === 'field') ? .18 : 0;
  look.captions = !shot.title;
  dyn.titleA = shot.title ? lin(t, shot.t + .05, shot.t + .3) : 0;
  dyn.endA = shot.end ? lin(t, DUR - 4, DUR - 3.4) : 0;
  return look;
}
const o2 = () => [1.02, 1, .97];
export function overlay(g, t, ctx) {
  const { W: w, H: h } = ctx;
  if (dyn.titleA > 0) {
    g.save(); g.globalAlpha = dyn.titleA; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `900 ${Math.round(h * .14)}px Georgia, serif`; g.lineWidth = h * .018; g.strokeStyle = '#2a1424'; g.fillStyle = '#f6e7c4';
    g.strokeText('MISIR SEFERİ', w / 2, h * .42); g.fillText('MISIR SEFERİ', w / 2, h * .42);
    g.font = `700 ${Math.round(h * .07)}px Georgia, serif`; g.lineWidth = h * .012; g.strokeText('1517', w / 2, h * .58); g.fillStyle = '#e8b23e'; g.fillText('1517', w / 2, h * .58);
    g.restore();
  }
  if (dyn.endA > 0) {
    g.save(); g.globalAlpha = dyn.endA; g.textAlign = 'center'; g.font = `800 ${Math.round(h * .06)}px Georgia, serif`; g.lineWidth = h * .01; g.strokeStyle = '#2a1424'; g.fillStyle = '#f6e7c4';
    g.strokeText('Abone ol, sıradaki hikâyeyi kaçırma!', w / 2, h * .2); g.fillText('Abone ol, sıradaki hikâyeyi kaçırma!', w / 2, h * .2); g.restore();
  }
}

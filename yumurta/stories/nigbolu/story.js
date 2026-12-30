// Niğbolu 1396 — uzun video (16:9, yumurta stili). Yıldırım Bayezid, Tuna kıyısında Haçlı şövalyelerini kazıklar ve saklı süvarilerle yener.
// Sets (each its own place on x, shown one at a time):
//   field  x≈0     Niğbolu: the fortress on a rock by the Danube (north, z≈-95), the plain, the Ottoman hill to the south:
//                  light troops z≈24, a field of sharp stakes z≈36..40, archers z≈46, crest z≈85, sipahis hidden behind it (z≈105)
//   siege  x=500   Istanbul's land walls with Ottoman tents in front
//   yol    x=1000  green hills: the army marching north (+x)
//   tent   x=1500  Bayezid's tent (kit)      hall x=1900  Sigismund's hall (kit)      map x=2300  parchment map (kit)
//   river  x=2700  the Danube bank: Sigismund escapes in a boat
// Timing: every shot starts on a word of the voice (W.in(section, word)), so the video follows the real narration.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { woodTex, painted, flat, rng } from '/engine/src/paint.js';
import { Toon, flap, blinkAt } from '/engine/src/toon.js';
import { CamPath } from '/engine/src/camera.js';
import { glow, Smoke } from '/engine/src/fx.js';
import { V, HDR, S, ramp, lin, lerpN, sstep, wordTimes, shadows, Crowd, horseGeo, terrain, skyDome, clouds, waterMat,
  tent, tentInterior, throneRoom, ParchmentMap } from '/kit/kit.js';

export const NAME = 'nigbolu';
export const FPS = 30;
export let DUR = 60;
export const CUES = [];

let W, cast = {}, dyn = {}, SHOTS = [];
const X = { field: 0, siege: 500, yol: 1000, tent: 1500, hall: 1900, map: 2300, river: 2700 };

// ---------------------------------------------------------------- FIELD TERRAIN
const FX = -50, FZ = -95;                                                           // the fortress rock
function H(x, z) {
  let y = .3 * Math.sin(x * .033 + 1) * Math.cos(z * .041) + .18 * Math.sin(x * .1 + z * .07);
  y += 16 * sstep(18, 80, z) - 9 * sstep(92, 140, z);                               // the Ottoman hill (crest ≈ z 85)
  y += 15 * (1 - sstep(15, 26, Math.hypot(x - FX, z - FZ)));                       // the flat-topped rock under the fortress
  y -= 7 * sstep(108, 124, -z);                                                     // down to the Danube
  return y;
}
const G = (x, z) => H(x, z);
const FY = () => G(FX, FZ);
const SZ = 37;                                                                      // the stake line

const LOOK = {
  bayezid: { hat: 'sarik-big', beard: '#3a2418', beardLen: .34, mustache: '#3a2418', body: 'robe', cloth: '#8a1f2a', trim: '#e8b23e', sash: '#2f5aa8', height: 1.84, headW: 266 },
  dogan: { hat: 'sarik', beard: '#4a3020', beardLen: .26, mustache: '#4a3020', cloth: '#2f5aa8', sash: '#e8b23e', height: 1.74 },
  sigis: { hat: 'tac', hair: '#8a5a34', beard: '#8a5a34', beardLen: .42, mustache: '#8a5a34', body: 'robe', cloth: '#2a3a7a', trim: '#e8b23e', height: 1.8, headW: 262 },
  nevers: { hat: 'sapka', hatColor: '#2f4aa8', plume: '#f2e6c8', hair: '#e0b860', cloth: '#2f4aa8', buttons: '#e8c040', height: 1.72, headW: 256 },
  imp: { hat: 'tac', beard: '#d0ccc4', beardLen: .55, body: 'robe', cloth: '#6a2a7a', trim: '#e8b23e', height: 1.72 },
  soylu: { hat: 'sapka', hatColor: '#6a2a2a', beard: '#7a5a3a', beardLen: .45, cloth: '#5a3a7a', trim: '#c8a040', height: 1.7 },
  sovalye: { hat: 'migfer', cloth: '#a4adc0', clothDark: '#5a6274', trim: '#2f4aa8', height: 1.76 },
  yen1: { hat: 'bork', cloth: '#2f5aa8', buttons: '#e8b23e', mustache: '#3a2a24', height: 1.7 },
  okcu: { hat: 'sarik', cloth: '#3a7a5a', sash: '#c23a40', mustache: '#2a2020', beard: '#2a2020', beardLen: .2, height: 1.7 },
  haberci: { hat: 'sarik', cloth: '#c8a040', sash: '#b8323a', mustache: '#2a2020', height: 1.68 },
};
const sigisSit = { ...LOOK.sigis, body: 'sit' };

// ---------------------------------------------------------------- MAP
const MCITY = { 'İstanbul': [28.97, 41.01], 'Edirne': [26.55, 41.68], 'Sofya': [23.32, 42.7], 'Niğbolu': [24.9, 43.7], 'Vidin': [22.88, 43.99], 'Belgrad': [20.46, 44.82], 'Budin': [19.05, 47.5] };
const OTT = [[22.4, 40.0], [32, 40.0], [32, 41.3], [29.2, 41.25], [28.0, 41.6], [27.9, 42.3], [28.6, 43.3], [28.7, 44.3], [27.3, 44.1], [25.9, 43.85], [24, 43.7], [22.9, 43.5], [22.2, 42.6], [21.2, 41.6], [20.6, 40.9]];
const CRUS = [['Budin'], ['Belgrad'], ['Vidin'], ['Niğbolu']];

// ---------------------------------------------------------------- small geometry helpers (vertex coloured, merged)
function colored(geo, hex) { geo = geo.index ? geo.toNonIndexed() : geo; const c = new THREE.Color(hex), n = geo.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo; }
const P_ = (geo, hex, f) => { f && f(geo); return colored(geo, hex); };
const VC = () => new THREE.MeshLambertMaterial({ vertexColors: true });
function tower(P, x, y0, z, r, h, col, roof = '#8a3a2a') {
  P.push(P_(new THREE.CylinderGeometry(r, r * 1.08, h, 14), col, g => g.translate(x, y0 + h / 2, z)));
  for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283; P.push(P_(new THREE.BoxGeometry(.7, .8, .7), col, g => g.translate(x + Math.cos(a) * r, y0 + h + .4, z + Math.sin(a) * r))); }
  if (roof) P.push(P_(new THREE.ConeGeometry(r * 1.1, r * 1.4, 14), roof, g => g.translate(x, y0 + h + r * .7 + .2, z)));
}
function wallSeg(P, x1, z1, x2, z2, y0, h, th, col) {
  const dx = x2 - x1, dz = z2 - z1, L = Math.hypot(dx, dz), a = Math.atan2(dz, dx);
  P.push(P_(new THREE.BoxGeometry(L, h, th), col, g => { g.rotateY(-a); g.translate((x1 + x2) / 2, y0 + h / 2, (z1 + z2) / 2); }));
  const n = Math.floor(L / 1.6); for (let i = 0; i < n; i++) { const u = (i + .5) / n; if (i % 2) continue; P.push(P_(new THREE.BoxGeometry(.8, .8, th), col, g => { g.rotateY(-a); g.translate(x1 + dx * u, y0 + h + .4, z1 + dz * u); })); }
}
function boatGeo() {
  const hull = new THREE.CylinderGeometry(.8, .8, 4.2, 12, 1, false, 0, Math.PI); hull.rotateZ(Math.PI / 2); hull.rotateX(Math.PI); hull.scale(1, .5, 1);
  const P = [P_(hull, '#6a4428'), P_(new THREE.BoxGeometry(3.8, .08, 1.3), '#b88a52', g => g.translate(0, .02, 0))];
  return mergeGeometries(P);
}

// ---------------------------------------------------------------- BUILD
function buildField(scene) {
  const g = new THREE.Group(); scene.add(g); dyn.field = g;
  const grass = new THREE.Color('#7aa04e'), dark = new THREE.Color('#577a3a'), dry = new THREE.Color('#b8a060'), rock = new THREE.Color('#9a907e');
  terrain(g, { w: 700, d: 440, seg: [260, 170], at: [0, -10], h: H, color: (c, x, z, y) => {
    c.copy(grass).lerp(dark, .35 * (Math.sin(x * .07 + z * .05) * .5 + .5)).lerp(dry, .35 * sstep(10, 70, z) * (Math.sin(x * .13) * .5 + .5));
    const rk = 1 - sstep(14, 28, Math.hypot(x - FX, z - FZ)); c.lerp(rock, Math.min(.9, rk * 1.4));
    if (y < -5) c.lerp(new THREE.Color('#8a7a5a'), .7);
  } });
  const w = new THREE.Mesh(new THREE.PlaneGeometry(700, 120), waterMat('#6a8ab8', [80, 14])); w.rotation.x = -Math.PI / 2; w.position.set(0, -5.6, -178); w.userData.ground = true; w.receiveShadow = true; g.add(w);
  const R = rng(3), P = [];
  // the fortress: square curtain walls with four round towers and a keep, on the rock
  const y0 = FY() - .2, s = 13, wc = '#cdbf9e';
  for (const [a, b] of [[[-s, -s], [s, -s]], [[s, -s], [s, s]], [[s, s], [-s, s]], [[-s, s], [-s, -s]]]) wallSeg(P, FX + a[0], FZ + a[1], FX + b[0], FZ + b[1], y0, 6, 1.6, wc);
  for (const [dx, dz] of [[-s, -s], [s, -s], [s, s], [-s, s]]) tower(P, FX + dx, y0, FZ + dz, 2.4, 9, '#d8caa8');
  tower(P, FX, y0, FZ, 4, 14, '#d4c6a4', '#7a3a2a');
  P.push(P_(new THREE.BoxGeometry(3, 4, .4), '#3a2a20', gg => gg.translate(FX, y0 + 2, FZ + s + .82)));
  // Crusader camp on the plain near the fortress
  for (let i = 0; i < 22; i++) { const x = -110 + R() * 150, z = -70 + R() * 26; const t = tent({ r: 2 + R(), a: ['#f2e6c8', '#2f4aa8', '#c8282e'][i % 3], b: ['#2f4aa8', '#f2e6c8', '#f2e6c8'][i % 3], flag: i % 2 === 0 }); t.position.set(x, G(x, z), z); t.rotation.y = R() * 6; g.add(t); }
  // Ottoman camp on the crest; the sultan's tent
  for (let i = 0; i < 12; i++) { const x = -55 + i * 10 + (R() - .5) * 3, z = 96 + R() * 8; const t = tent({ r: 2.1 + R(), a: i % 3 ? '#e8e0c8' : '#2f7a5a', b: i % 3 ? '#c8282e' : '#f2e6c8', flag: i % 2 === 0 }); t.position.set(x, G(x, z), z); t.rotation.y = Math.PI + (R() - .5) * .4; g.add(t); }
  dyn.tentP = [28, G(28, 90), 90];
  const st = tent({ r: 4, h: 3, roof: 3.2, a: '#c8282e', b: '#e8b23e' }); st.position.set(...dyn.tentP); st.rotation.y = Math.PI; g.add(st);
  // trees on the edges
  const tg = [], tc = [];
  for (let i = 0; i < 140; i++) { const side = R() < .5, x = side ? -150 + R() * 50 : 95 + R() * 60, z = -80 + R() * 200, sz = 2 + R() * 2.5;
    const c = new THREE.IcosahedronGeometry(sz, 0); c.scale(1, 1.25, 1); c.translate(x, G(x, z) + sz * 1.4, z); tg.push(c); const tr = new THREE.CylinderGeometry(.25, .35, sz * 1.2, 5); tr.translate(x, G(x, z) + sz * .5, z); tc.push(tr); }
  g.add(new THREE.Mesh(mergeGeometries(tg), flat('#4f7a44', { flatShading: true }))); g.add(new THREE.Mesh(mergeGeometries(tc), flat('#5a3a2a')));
  g.add(new THREE.Mesh(mergeGeometries(P), VC()));
  // ladders against the south wall (siege)
  const lg = []; for (let i = 0; i < 5; i++) { const x = FX - 9 + i * 4.5, z = FZ + s + 2.2; for (const sx of [-.35, .35]) { const r = new THREE.BoxGeometry(.12, 8, .12); r.rotateX(-.28); r.translate(x + sx, y0 + 3.6, z); lg.push(r); } for (let k = 0; k < 9; k++) { const r = new THREE.BoxGeometry(.8, .08, .08); r.translate(x, y0 + .6 + k * .85, z - .25 * k * .9 + .9); lg.push(r); } }
  dyn.ladders = new THREE.Mesh(mergeGeometries(lg), flat('#7a5030')); g.add(dyn.ladders);
  // the stakes: three staggered rows across the slope, leaning downhill
  const sg = [], R2 = rng(7);
  for (let r = 0; r < 3; r++) for (let x = -48; x <= 48; x += 1.1) { const xx = x + (r % 2) * .55 + (R2() - .5) * .2, zz = SZ + r * 1.4; const c = new THREE.ConeGeometry(.12, 2.2, 5); c.translate(0, 1.1, 0); c.rotateX(-.55 - R2() * .15); c.translate(xx, G(xx, zz) - .1, zz); sg.push(c); }
  dyn.stakes = new THREE.Mesh(mergeGeometries(sg), flat('#8a6a42', { flatShading: true })); dyn.stakes.castShadow = true; g.add(dyn.stakes);
  // horses: knights (armoured, blue-white) and sipahis (Ottoman); instanced
  dyn.kN = 110; dyn.kh = new THREE.InstancedMesh(horseGeo({ coat: '#a87a54', cloth: '#2f4aa8', armour: '#d4dae4' }), VC(), dyn.kN); dyn.kh.castShadow = true; dyn.kh.frustumCulled = false; g.add(dyn.kh);
  dyn.sN = 120; dyn.sh = new THREE.InstancedMesh(horseGeo({ coat: '#6a4a30', cloth: '#c8282e' }), VC(), dyn.sN); dyn.sh.castShadow = true; dyn.sh.frustumCulled = false; g.add(dyn.sh);
  dyn.horseB = new THREE.Mesh(horseGeo({ coat: '#e8e0d8', cloth: '#8a1f2a' }), VC()); dyn.horseB.castShadow = true; scene.add(dyn.horseB);
  dyn.horseS = new THREE.Mesh(horseGeo({ coat: '#3a2a20', cloth: '#2a3a7a', armour: '#d4dae4' }), VC()); dyn.horseS.castShadow = true; scene.add(dyn.horseS);
  shadows(g); w.receiveShadow = true;
}
function buildSiege(scene) {
  const g = new THREE.Group(); g.position.x = X.siege; scene.add(g); dyn.siege = g;
  terrain(g, { w: 300, d: 240, seg: [80, 70], at: [0, 0], h: (x, z) => .2 * Math.sin(x * .1 + z * .07), color: (c, x, z) => c.set('#86a85a').lerp(new THREE.Color('#a89a6a'), .3 * (Math.sin(x * .2) * Math.sin(z * .17) * .5 + .5)) });
  const P = [], R = rng(31), wc = '#c8b896';
  // the land walls: outer + inner wall with square towers, along x at z = -30 / -36
  wallSeg(P, -120, -30, 120, -30, 0, 6, 2, wc); wallSeg(P, -120, -37, 120, -37, 0, 10, 2.6, '#bfae8a');
  for (let x = -112; x <= 112; x += 16) { P.push(P_(new THREE.BoxGeometry(5, 14, 5), '#c4b28c', gg => gg.translate(x, 7, -37))); for (let k = 0; k < 4; k++) P.push(P_(new THREE.BoxGeometry(1, .9, 1), '#c4b28c', gg => gg.translate(x - 1.8 + k * 1.2, 14.4, -34.6))); }
  // brick bands
  P.push(P_(new THREE.BoxGeometry(240, .6, 2.7), '#9a5a3a', gg => gg.translate(0, 4, -37))); P.push(P_(new THREE.BoxGeometry(240, .5, 2.1), '#9a5a3a', gg => gg.translate(0, 2.6, -30)));
  // the city beyond: houses and the great dome
  for (let i = 0; i < 40; i++) { const x = -110 + R() * 220, z = -50 - R() * 50, w = 5 + R() * 6, h = 5 + R() * 6; P.push(P_(new THREE.BoxGeometry(w, h, w * .8), ['#e0d0b0', '#d8c4a0', '#c8b490'][i % 3], gg => gg.translate(x, h / 2, z))); P.push(P_(new THREE.ConeGeometry(w * .72, 2.2, 4), '#a8503a', gg => { gg.rotateY(Math.PI / 4); gg.translate(x, h + 1.1, z); })); }
  P.push(P_(new THREE.BoxGeometry(34, 18, 34), '#d8b890', gg => gg.translate(10, 9, -90))); P.push(P_(new THREE.SphereGeometry(13, 24, 12, 0, 6.283, 0, Math.PI / 2), '#a8a8a0', gg => gg.translate(10, 18, -90)));
  g.add(new THREE.Mesh(mergeGeometries(P), VC()));
  for (let i = 0; i < 18; i++) { const x = -90 + i * 10 + (R() - .5) * 3, z = 14 + R() * 12; if (Math.abs(x - 6) < 10) continue; const t = tent({ r: 2 + R(), a: i % 3 ? '#e8e0c8' : '#2f7a5a', b: i % 3 ? '#c8282e' : '#f2e6c8', flag: i % 2 === 0 }); t.position.set(x, 0, z); t.rotation.y = R() * 6; g.add(t); }
  const st = tent({ r: 4, h: 3, roof: 3.2, a: '#c8282e', b: '#e8b23e' }); st.position.set(6, 0, 22); g.add(st);
  shadows(g);
}
function buildYol(scene) {
  const g = new THREE.Group(); g.position.x = X.yol; scene.add(g); dyn.yol = g;
  const yh = (x, z) => .4 * Math.sin(x * .05 + z * .03) + 5 * sstep(14, 50, Math.abs(z)) * (.6 + .4 * Math.sin(x * .04 + z * .02)) + 30 * sstep(70, 160, Math.abs(z)) * (.6 + .4 * Math.sin(x * .02));
  dyn.yh = yh;
  terrain(g, { w: 420, d: 340, seg: [180, 150], at: [0, 0], h: yh, color: (c, x, z, y) => { c.set('#7aa04e').lerp(new THREE.Color('#4f7a3a'), .4 * (Math.sin(x * .07 + z * .09) * .5 + .5)).lerp(new THREE.Color('#8a8478'), sstep(14, 30, y)); if (Math.abs(z) < 2.4) c.lerp(new THREE.Color('#a08a62'), .55); } });
  const R = rng(41), tg = [];
  for (let i = 0; i < 160; i++) { const x = -200 + R() * 400, z = (R() < .5 ? -1 : 1) * (10 + R() * 70), sz = 2 + R() * 2; const c = new THREE.ConeGeometry(sz, sz * 3, 6); c.translate(x, yh(x, z) + sz * 1.5, z); tg.push(c); }
  g.add(new THREE.Mesh(mergeGeometries(tg), flat('#3f6a3a', { flatShading: true })));
  shadows(g);
}
function buildRiver(scene) {
  const g = new THREE.Group(); g.position.x = X.river; scene.add(g); dyn.river = g;
  const rh = (x, z) => z > 4 ? .3 + .2 * Math.sin(x * .2) + 2 * sstep(20, 60, z) : -.6 - 2 * sstep(4, 10, -z);
  terrain(g, { w: 200, d: 160, seg: [100, 90], at: [0, 0], h: rh, color: (c, x, z, y) => c.set(y < 0 ? '#8a7a5a' : '#6f9a4a').lerp(new THREE.Color('#4f7a3a'), .3 * (Math.sin(x * .1 + z * .13) * .5 + .5)) });
  const w = new THREE.Mesh(new THREE.PlaneGeometry(200, 90), waterMat('#6a8ab8', [40, 18], 5)); w.rotation.x = -Math.PI / 2; w.position.set(0, -.25, -41); w.userData.ground = true; w.receiveShadow = true; g.add(w);
  dyn.boat = new THREE.Mesh(boatGeo(), VC()); dyn.boat.castShadow = true; g.add(dyn.boat);
  dyn.oar = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, 2.6, 5), flat('#7a5030')); g.add(dyn.oar);
  // a galley far out on the river
  const gp = [P_(new THREE.BoxGeometry(16, 1.6, 3), '#5a3a24', gg => gg.translate(0, .6, 0)), P_(new THREE.CylinderGeometry(.15, .15, 9, 6), '#5a3a24', gg => gg.translate(0, 5.4, 0)),
    P_(new THREE.PlaneGeometry(6, 5), '#e8dcc0', gg => { gg.rotateY(Math.PI / 2); gg.translate(.2, 6, 0); })];
  dyn.galley = new THREE.Mesh(mergeGeometries(gp), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); dyn.galley.position.set(-30, -.4, -62); g.add(dyn.galley);
  const R = rng(51), tg = [];
  for (let i = 0; i < 60; i++) { const x = -90 + R() * 180, z = 14 + R() * 60, sz = 2 + R() * 2; const c = new THREE.IcosahedronGeometry(sz, 0); c.scale(1, 1.3, 1); c.translate(x, rh(x, z) + sz * 1.4, z); tg.push(c); }
  g.add(new THREE.Mesh(mergeGeometries(tg), flat('#4f7a44', { flatShading: true })));
  shadows(g);
}

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  const sections = await (await fetch('/stories/nigbolu/voice/sections.json')).json();
  W = wordTimes(ctx.words, sections);
  DUR = Math.ceil((ctx.words[ctx.words.length - 1].end + 1.2) * FPS) / FPS;
  const { scene } = ctx;
  scene.background = new THREE.Color('#c8d8e8');
  scene.fog = new THREE.Fog('#d0dce8', 90, 380);
  dyn.skyB = skyDome(scene, 'day', 380); dyn.skyD = skyDome(scene, 'dusk', 380); dyn.skyO = skyDome(scene, 'overcast', 380);
  dyn.cloudsO = clouds(scene, { r: 340, n: 30, y: [60, 140], color: '#aab0c0', opacity: .9 });
  dyn.sun = new THREE.Mesh(new THREE.CircleGeometry(14, 40), new THREE.MeshBasicMaterial({ color: HDR(2.6, 1.7, 1.0), fog: false })); scene.add(dyn.sun);
  dyn.hemi = new THREE.HemisphereLight('#f4f0ff', '#6a7a4a', 2.2); scene.add(dyn.hemi);
  dyn.key = new THREE.DirectionalLight('#fff0d8', 2.6); dyn.key.castShadow = true;
  dyn.key.shadow.mapSize.set(2048, 2048); Object.assign(dyn.key.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 200 });
  dyn.key.shadow.bias = -.0008; dyn.key.shadow.normalBias = .04; dyn.key.shadow.radius = 4; scene.add(dyn.key); scene.add(dyn.key.target);
  buildField(scene); buildSiege(scene); buildYol(scene); buildRiver(scene);
  dyn.tent = tentInterior(scene, X.tent, { wall: '#8a1f2a', motif: '#e8b23e' });
  dyn.hall = throneRoom(scene, X.hall, { banner: '#2a3a7a', emblem: '#e8c040', stone: '#b8b4c4', seamC: '#6a6480' });
  dyn.map = new ParchmentMap(scene, X.map, { bounds: { lon: [18, 32], lat: [39.6, 48.4] }, cities: MCITY, rodos: false,
    labels: [['KARADENİZ', [30.6, 43.2], 'sea'], ['Tuna', [21.4, 44.95], 'river'], ['MACARİSTAN', [20.6, 46.6], 'land'], ['BALKANLAR', [23.6, 42.1], 'land'], ['ANADOLU', [30.4, 40.2], 'land'], ['EFLAK', [25.4, 44.6], 'land']] });
  dyn.smoke = new Smoke(scene, { color: '#d8d0c4', maxPoints: 4000, H: ctx.H });
  dyn.arrows = new Smoke(scene, { color: '#2a2018', maxPoints: 3000, H: ctx.H });
  dyn.dust = new Smoke(scene, { color: '#c8b088', maxPoints: 4000, H: ctx.H });
  for (const [k, l] of Object.entries(LOOK)) cast[k] = new Toon(l, scene);
  cast.sigisSit = new Toon(sigisSit, scene); cast.sov2 = new Toon({ ...LOOK.sovalye, trim: '#c8282e', headW: 270 }, scene); cast.yen2 = new Toon({ ...LOOK.yen1, cloth: '#b8323a', headW: 270 }, scene);
  cast.soylu2 = new Toon({ hat: 'sapka', hatColor: '#2a5a3a', plume: '#e8d070', mustache: '#3a2a24', cloth: '#2f6a5a', buttons: '#e8b23e', height: 1.66, headW: 284 }, scene);
  const P = (o) => ({ pose: { expr: 'focused', look: -.4, ...o } });
  dyn.ott = new Crowd(scene, [
    { look: LOOK.yen1, ...P({ propR: 'spear', armR: [40, 40] }) },
    { look: { ...LOOK.yen1, cloth: '#b8323a' }, ...P({ propR: 'spear', armR: [40, 40] }) },
    { look: LOOK.okcu, ...P({ armR: [120, 10], armL: [90, 80] }) },
    { look: { ...LOOK.okcu, cloth: '#c8a040', sash: '#2f5aa8' }, ...P({ armR: [120, 10], armL: [90, 80], expr: 'angry' }) },
    { look: { hat: 'sarik', cloth: '#c8a040', sash: '#b8323a', mustache: '#3a2a24', height: 1.7 }, ...P({ propR: 'banner', armR: [40, 40], bannerColor: '#c8282e', bannerMark: '#f2e6c8' }) },
  ], 560, { bob: .05, bobSpeed: 9 });
  dyn.hac = new Crowd(scene, [
    { look: LOOK.sovalye, ...P({ propR: 'spear', armR: [40, 40], look: .4 }) },
    { look: { ...LOOK.sovalye, trim: '#c8282e' }, ...P({ propR: 'sword', armR: [120, -30], look: .4, expr: 'angry' }) },
    { look: { ...LOOK.sovalye, cloth: '#c8ccd8', trim: '#e8c040' }, ...P({ propR: 'banner', armR: [40, 40], bannerColor: '#2f4aa8', bannerMark: '#e8c040', look: .4 }) },
    { look: { ...LOOK.sovalye, trim: '#2f7a5a' }, ...P({ propR: 'shield', armR: [30, 60], armL: [40, 60], look: .4 }) },
    { look: { hat: 'kask', cloth: '#8a6a4a', mustache: '#5a3a24', height: 1.7 }, ...P({ propR: 'spear', armR: [30, 60], look: .4 }) },
  ], 460, { bob: .05, bobSpeed: 10 });
  dyn.march = new Crowd(scene, [
    { look: LOOK.yen1, ...P({ propR: 'spear', armR: [20, 10], armL: [10, 10] }) },
    { look: { ...LOOK.yen1, cloth: '#b8323a' }, ...P({ propR: 'spear', armR: [20, 10], armL: [10, 10] }) },
    { look: LOOK.okcu, ...P({ armR: [20, 10] }) },
    { look: { hat: 'sarik', cloth: '#3a7a5a', sash: '#c23a40', height: 1.7 }, ...P({ propR: 'banner', armR: [40, 40], bannerColor: '#c8282e', bannerMark: '#f2e6c8' }) },
  ], 260, { bob: .06, bobSpeed: 9 });
  buildShots();
  dyn.cam = cameraPath();
  if (new URLSearchParams(location.search).has('debug')) console.error('SHOTS ' + SHOTS.map(s => s.t.toFixed(1) + ':' + s.where).join(' ') + ' DUR ' + DUR);
  const cue = (t, type, extra = {}) => CUES.push({ t: +t.toFixed(3), type, ...extra });
  SHOTS.forEach((s, i) => { if (i && s.where !== SHOTS[i - 1].where) cue(s.t - .08, 'whoosh'); });
  cue(W.in('giris', 'Hazırsan'), 'title');
  cue(W.in('savas', 'Şeref'), 'gallop', { dur: W.in('savas', 'Ama', 2) - W.in('savas', 'Şeref') + 1 });
  cue(W.in('savas', 'Ama', 2), 'crash'); cue(W.in('savas', 'Tam'), 'boom');
  cue(W.in('savas', 'Tam') + .3, 'gallop', { dur: W.in('sonra', 'Kral') - W.in('savas', 'Tam') });
  cue(W.in('sonra', 'Tuna'), 'splash');
}

// ---------------------------------------------------------------- SHOTS
function sh(t, where, cam, act, opt = {}) { SHOTS.push({ t, where, cam, act, ...opt }); }
function buildShots() {
  const I = W.in, TN = X.tent, HL = X.hall, SG = X.siege, Y = X.yol, RV = X.river;
  const fy = FY(), [tx, ty, tz] = dyn.tentP, by = [36, G(36, 82), 82];
  // ---- giris
  sh(0, 'field', [[-14, 2.2, -18], [0, 1.4, 10], 42], (t) => battle(t, { line: 1 }), { to: [[-10, 2.2, -14], [0, 1.6, 12], 42], weather: 'day' });
  sh(I('giris', 'Zırhları') - .1, 'field', [[3.6, 3.0, -27.6], [1.2, 2.4, -32], 38], (t) => battle(t, { line: 1, hero: 1 }), { to: [[3.2, 3.0, -28.4], [1.2, 2.4, -32], 34], weather: 'day' });
  sh(I('giris', 'Hatta') - .1, 'hall', [[HL + .6, 2.0, -3.8], [HL, 1.9, -7.5], 38], (t) => hallScene(t, { sExpr: 'smug', talk: 1, emirs: 'laugh' }), { to: [[HL + .3, 2.0, -4.6], [HL, 1.95, -7.5], 34] });
  sh(I('giris', 'Ama') - .1, 'field', [[26, 9, -28], [0, 1, -78], 48], (t) => battle(t, { rout: lin(t, I('giris', 'Ama') - .3, I('giris', 'Yıl')), sip: 1 }), { to: [[22, 9, -34], [0, 1, -84], 48], weather: 'day' });
  sh(I('giris', 'Yıl') - .1, 'field', [[30, 18, -30], [FX, fy + 4, FZ], 46], (t) => battle(t, { camp: 1 }), { to: [[20, 14, -40], [FX, fy + 5, FZ], 44], weather: 'day' });
  sh(I('giris', 'Bu') - .1, 'field', [[-12, G(-12, 30) + 1.4, 30], [-2, G(-2, SZ) + .8, SZ], 42], (t) => battle(t, { line: 1 }), { to: [[-4, G(-4, 30) + 1.4, 30], [4, G(4, SZ) + .8, SZ], 42], weather: 'day' });
  sh(I('giris', 'tepenin') - .1, 'field', [[0, G(0, 86) + 3, 86], [0, G(0, 106) + 1, 106], 44], (t) => battle(t, { line: 1 }), { weather: 'day' });
  sh(I('giris', 'Yıldırım') - .1, 'field', [[by[0] - 2, by[1] + 2.6, by[2] - 4], [by[0], by[1] + 2.1, by[2]], 40], (t) => battle(t, { line: 1, sultan: 1 }), { weather: 'day' });
  sh(I('giris', 'Hazırsan') - .1, 'field', [[0, 30, -120], [0, 6, 20], 50], (t) => battle(t, { line: 1, camp: 1 }), { to: [[0, 34, -126], [0, 6, 10], 50], weather: 'day', title: 1 });
  // ---- yildirim
  sh(I('yildirim', 'Önce') - .1, 'tent', [[TN + 2.6, 1.7, 2.6], [TN - .5, 1.6, -2.2], 46], (t) => tentScene(t, { bExpr: 'proud' }), { to: [[TN + 1.4, 1.8, 1.4], [TN - .9, 1.9, -2.4], 40] });
  sh(I('yildirim', 'Ona') - .1, 'yol', [[Y - 22, 8, 8], [Y, 1.6, 0], 46], (t) => yolScene(t, { walk: t, fast: 1 }), { to: [[Y - 14, 7, 7], [Y + 10, 1.6, 0], 44], weather: 'day' });
  sh(I('yildirim', 'Bir') - .1, 'map', mapCam([26, 42.5], 7.5), (t) => mapDraw(t, { routes: [{ pts: [[31.5, 40.4], 'İstanbul', 'Edirne', 'Sofya'], p: ramp(t, I('yildirim', 'Bir'), I('yildirim', 'O') - .2) }], show: ['İstanbul', 'Edirne', 'Sofya'] }));
  sh(I('yildirim', 'O') - .1, 'siege', [[SG + 6, 3, 50], [SG, 6, -36], 46], (t) => siegeScene(t, {}), { to: [[SG + 3, 3.4, 40], [SG, 7, -36], 44], weather: 'day' });
  sh(I('yildirim', 'Şehri') - .1, 'siege', [[SG - 40, 30, 70], [SG, 2, -30], 50], (t) => siegeScene(t, {}), { to: [[SG - 30, 34, 76], [SG + 10, 2, -30], 50], weather: 'day' });
  sh(I('yildirim', 'imparatoru') - .1, 'hall', [[HL, 3.2, 9], [HL, 1.6, -7.4], 44], (t) => hallScene(t, { imp: 1, sExpr: 'focused' }), { to: [[HL, 2.6, 3], [HL, 1.6, -7.4], 42] });
  // ---- hacli
  sh(I('hacli', 'Ve') - .1, 'hall', [[HL + 3, 2.2, -2], [HL, 1.7, -7.5], 44], (t) => hallScene(t, { sExpr: 'proud', emirs: 'smile' }), { to: [[HL + 1.6, 2.1, -3.4], [HL, 1.8, -7.5], 40] });
  sh(I('hacli', 'Fransa\'dan') - .1, 'map', mapCam([22, 45.5], 8), (t) => mapDraw(t, { routes: [{ pts: [[16.5, 48.3], 'Budin'], p: ramp(t, I('hacli', 'Fransa\'dan'), I('hacli', 'Başlarında')), color: '#2f4aa8' }], show: ['Budin', 'Belgrad', 'Vidin', 'Niğbolu'], pulse: 'Budin' }));
  sh(I('hacli', 'Başlarında') - .1, 'field', [[1.6, 2.8, -24.5], [0, 2.3, -29], 36], (t) => battle(t, { line: 1, nevers: 1 }), { to: [[1.3, 2.8, -25.3], [0, 2.3, -29], 32], weather: 'day' });
  sh(I('hacli', 'Haçlılar') - .1, 'map', mapCam([22.5, 45], 7), (t) => mapDraw(t, { regions: [{ pts: OTT, color: '#c8282e', a: .35 }], routes: [{ pts: ['Budin', 'Belgrad', 'Vidin', 'Niğbolu'], p: ramp(t, I('hacli', 'Haçlılar') + .2, I('hacli', 'Niğbolu\'nun') + .3), color: '#2f4aa8' }], show: ['Budin', 'Belgrad', 'Vidin', 'Niğbolu'], pulse: t > I('hacli', 'Niğbolu\'nun') - .3 ? 'Niğbolu' : null }));
  // ---- kusatma
  sh(I('kusatma', 'Niğbolu') - .1, 'field', [[FX + 50, fy + 6, FZ + 60], [FX, fy + 5, FZ], 44], (t) => battle(t, { camp: 1 }), { to: [[FX + 40, fy + 8, FZ + 50], [FX, fy + 6, FZ], 42], weather: 'day' });
  sh(I('kusatma', 'İçeride') - .1, 'field', [[FX + 2.4, fy + 6.6, FZ + 9], [FX, fy + 6.2, FZ + 13.2], 38], (t) => battle(t, { dogan: 1 }), { weather: 'day' });
  sh(I('kusatma', 'Haçlılar') - .1, 'field', [[FX + 26, fy + 3, FZ + 34], [FX, fy + 4, FZ + 12], 44], (t) => battle(t, { siege: 1 }), { to: [[FX + 20, fy + 3, FZ + 30], [FX - 2, fy + 4, FZ + 12], 44], weather: 'day' });
  sh(I('kusatma', 'Surları') - .1, 'field', [[FX + 14, fy + 3, FZ + 36], [FX - 2, fy + 4, FZ + 14], 42], (t) => battle(t, { siege: 1, ladders: 1 }), { weather: 'day' });
  sh(I('kusatma', 'Doğan', 2) - .1, 'field', [[FX + 2.4, fy + 6.6, FZ + 9], [FX, fy + 6.2, FZ + 13.2], 38], (t) => battle(t, { dogan: 2 }), { to: [[FX + 1.8, fy + 6.6, FZ + 9.8], [FX, fy + 6.3, FZ + 13.2], 34], weather: 'overcast' });
  // ---- yol
  sh(I('yol', 'Haber') - .1, 'siege', [[SG + 9, 2, 30], [SG + 6, 1.6, 22], 42], (t) => siegeScene(t, { sultan: 1, messenger: lin(t, I('yol', 'Haber') - .5, I('yol', 'Kuşatmayı')) }), { to: [[SG + 8.2, 2, 28.6], [SG + 6, 1.7, 22], 40], weather: 'day' });
  sh(I('yol', 'Kuşatmayı') - .1, 'yol', [[Y + 8, 2.6, 7], [Y + 2, 1.6, 0], 42], (t) => yolScene(t, { walk: t, sultan: 1 }), { to: [[Y + 6, 2.6, 6], [Y - 2, 1.6, 0], 42], weather: 'day' });
  sh(I('yol', 'Dağları,') - .1, 'yol', [[Y + 40, 30, 70], [Y, 2, 0], 50], (t) => yolScene(t, { walk: t * 1.5 }), { to: [[Y + 30, 26, 60], [Y - 10, 2, 0], 48], weather: 'dusk' });
  sh(I('yol', 'Haçlılar') - .1, 'field', [[-8, 2.2, -44], [-4, 1.4, -56], 42], (t) => battle(t, { camp: 1, party: 1 }), { weather: 'day' });
  sh(I('yol', 'belirdi.') - .3, 'field', [[0, 3, -20], [0, G(0, 84) + 2, 84], 46], (t) => battle(t, { line: ramp(t, I('yol', 'belirdi.') - .3, I('yol', 'Yıldırım')) }), { to: [[0, 3, -16], [0, G(0, 84) + 3, 84], 40], weather: 'day' });
  // ---- plan
  sh(I('plan', 'Peki') - .1, 'tent', [[TN + 2.0, 1.8, 2.0], [TN - .5, 1.5, -2.0], 44], (t) => tentScene(t, { bExpr: 'smug', talk: 1 }), { to: [[TN + 1.2, 1.8, 1.0], [TN - .6, 1.6, -2.2], 40] });
  sh(I('plan', 'Ordusunu') - .1, 'field', [[-70, 30, 20], [0, 6, 60], 48], (t) => battle(t, { line: 1 }), { to: [[-64, 34, 26], [0, 6, 60], 48], weather: 'day' });
  sh(I('plan', 'En') - .1, 'field', [[-8, G(-8, 18) + 1.6, 18], [0, G(0, 25) + 1.2, 25], 42], (t) => battle(t, { line: 1 }), { to: [[-2, G(-2, 18) + 1.6, 18], [6, G(6, 25) + 1.2, 25], 42], weather: 'day' });
  sh(I('plan', 'Onların') - .1, 'field', [[-30, G(-30, SZ) + 1.3, SZ - 3], [-10, G(-10, SZ) + .9, SZ], 42], (t) => battle(t, { line: 1, dig: 1 }), { to: [[-6, G(-6, SZ) + 1.3, SZ - 3], [14, G(14, SZ) + .9, SZ], 42], weather: 'day' });
  sh(I('plan', 'Kazıkların') - .1, 'field', [[3, G(3, 43) + 1.8, 43], [0, G(0, 47) + 1.6, 47], 40], (t) => battle(t, { line: 1, archHero: 1 }), { weather: 'day' });
  sh(I('plan', 'Ama') - .1, 'field', [[-26, G(-26, 124) + 7, 124], [0, G(0, 106) + 1, 106], 46], (t) => battle(t, { line: 1, sip: 1 }), { to: [[-18, G(-18, 124) + 7, 122], [6, G(6, 106) + 1, 106], 44], weather: 'day' });
  sh(I('plan', 'Aşağıdan') - .1, 'field', [[0, 2.2, -30], [0, G(0, 60) + 4, 60], 44], (t) => battle(t, { line: 1, hero: 1 }), { weather: 'day' });
  // ---- savas
  sh(I('savas', 'Yirmi') - .1, 'hall', [[HL + 1.2, 1.7, -4.4], [HL, 1.7, -7.5], 38], (t) => hallScene(t, { sExpr: 'worried', talk: 1, emirs: 'angry' }), { weather: 'day' });
  sh(I('savas', 'Ama') - .1, 'field', [[1.6, 2.8, -24.5], [0, 2.3, -29], 34], (t) => battle(t, { line: 1, nevers: 2 }), { weather: 'day' });
  sh(I('savas', 'Şeref') - .1, 'field', [[30, 6, -10], [0, 1, -20], 48], (t) => battle(t, { line: 1, charge: lin(t, I('savas', 'Şeref') - .2, I('savas', 'Ama', 2)) }), { to: [[30, 6, 4], [0, 1, 10], 48], weather: 'day' });
  sh(I('savas', 'Öndeki') - .1, 'field', [[-10, G(-10, 10) + 3, 10], [0, 1, 24], 46], (t) => battle(t, { line: 1, charge: lerpN(.6, .92, lin(t, I('savas', 'Öndeki'), I('savas', 'Ama', 2))), scatter: 1 }), { weather: 'day' });
  sh(I('savas', 'Ama', 2) - .1, 'field', [[8, G(8, SZ + 4) + 1.6, SZ + 5], [2, G(2, SZ) + .8, SZ - 3], 42], (t) => battle(t, { line: 1, charge: 1, scatter: 1 }), { weather: 'day' });
  sh(I('savas', 'Atlar') - .1, 'field', [[-22, G(-22, 40) + 4, 34], [0, G(0, 60) + 2, 60], 46], (t) => battle(t, { line: 1, scatter: 1, foot: lin(t, I('savas', 'Atlar'), I('savas', 'Tam')) }), { to: [[-18, G(-18, 46) + 4, 40], [0, G(0, 66) + 2, 66], 46], weather: 'day' });
  sh(I('savas', 'Okçular') - .1, 'field', [[12, G(12, 50) + 3, 52], [0, G(0, 50) + 1, 44], 44], (t) => battle(t, { line: 1, scatter: 1, foot: lerpN(.35, .7, lin(t, I('savas', 'Okçular'), I('savas', 'Tam'))), arrows: 1 }), { weather: 'day' });
  sh(I('savas', 'Şövalyeler', 2) - .1, 'field', [[2, G(2, 74) + 2, 74], [0, G(0, 70) + 1.6, 68], 40], (t) => battle(t, { line: 1, scatter: 1, foot: lerpN(.85, 1, lin(t, I('savas', 'Şövalyeler', 2), I('savas', 'Tam'))), tired: 1 }), { weather: 'day' });
  sh(I('savas', 'Tam') - .1, 'field', [[-30, G(-30, 70) + 8, 56], [0, G(0, 88) + 1, 90], 46], (t) => battle(t, { line: 1, scatter: 1, foot: 1, sip: 1, charge2: lin(t, I('savas', 'Tam'), I('savas', 'Sırp')) }), { weather: 'day' });
  sh(I('savas', 'Yorgun') - .1, 'field', [[by[0] - 2, by[1] + 2.4, by[2] - 4], [by[0], by[1] + 2.1, by[2]], 40], (t) => battle(t, { line: 1, sultan: 2 }), { weather: 'day' });
  sh(I('savas', 'Sırp') - .1, 'field', [[0, 30, -60], [0, 2, 30], 50], (t) => battle(t, { rout: lin(t, I('savas', 'Sırp'), I('sonra', 'Kral')), sip: 1, serb: lin(t, I('savas', 'Sırp') - .3, I('sonra', 'Kral')) }), { to: [[0, 34, -70], [0, 2, 20], 50], weather: 'dusk' });
  // ---- sonra
  sh(I('sonra', 'Kral') - .1, 'river', [[RV + 8, 2.4, 12], [RV, 1, 0], 44], (t) => riverScene(t, { run: lin(t, I('sonra', 'Kral') - .2, I('sonra', 'Tuna') + .3) }), { weather: 'dusk' });
  sh(I('sonra', 'Tuna') - .1, 'river', [[RV + 6, 2.2, 6], [RV - 2, .6, -8], 42], (t) => riverScene(t, { row: lin(t, I('sonra', 'Tuna'), I('sonra', 'Jean')) }), { to: [[RV + 4, 3, 4], [RV - 10, .6, -24], 44], weather: 'dusk' });
  sh(I('sonra', 'Jean') - .1, 'tent', [[TN + 2.4, 1.7, .6], [TN - .2, 1.6, -2.4], 44], (t) => tentScene(t, { bExpr: 'smug', nevers: 1, talk: 1 }), { to: [[TN + 1.8, 1.7, .2], [TN - .2, 1.6, -2.4], 42] });
  sh(I('sonra', 'Niğbolu,') - .1, 'map', mapCam([23.5, 44.5], 7.5), (t) => mapDraw(t, { regions: [{ pts: OTT, color: '#c8282e', a: .35 + .25 * ramp(t, I('sonra', 'Niğbolu,'), I('sonra', 'Bu')) }], show: ['İstanbul', 'Edirne', 'Sofya', 'Niğbolu', 'Vidin', 'Belgrad', 'Budin'], pulse: 'Niğbolu' }));
  sh(I('sonra', 'Bu') - .1, 'field', [[0, 26, -110], [0, 6, 30], 50], (t) => battle(t, { line: 1, camp: 0 }), { to: [[0, 30, -116], [0, 6, 30], 50], weather: 'dusk' });
  // ---- final
  sh(I('final', 'Yani') - .1, 'field', [[-12, G(-12, 30) + 1.4, 30], [-2, G(-2, SZ) + .8, SZ], 42], (t) => battle(t, { line: 1 }), { to: [[-4, G(-4, 30) + 1.4, 30], [4, G(4, SZ) + .8, SZ], 42], weather: 'dusk' });
  sh(I('final', 'Sence') - .1, 'tent', [[TN - .9, 1.8, .4], [TN - 1.0, 1.72, -2.4], 38], (t) => tentScene(t, { bExpr: 'smile', talk: 1 }));
  sh(I('final', 'Yorumlarda') - .1, 'field', [[by[0] - 4, by[1] + 2.6, by[2] - 5], [by[0], by[1] + 2.2, by[2]], 44], (t) => battle(t, { line: 1, sultan: 1 }), { to: [[by[0] - 10, by[1] + 14, by[2] - 20], [FX, fy + 6, FZ], 50], weather: 'dusk', end: 1 });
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
  cp.kick(W.in('savas', 'Ama', 2) + .03, .7); cp.kick(W.in('savas', 'Tam') + .03, 1);
  return cp;
}

// ---------------------------------------------------------------- PER-SET ACTION
const hideAll = () => { Object.values(cast).forEach(c => c.hide()); dyn.ott.show(false); dyn.hac.show(false); dyn.march.show(false); dyn.kh.visible = false; dyn.sh.visible = false; dyn.horseB.visible = false; dyn.horseS.visible = false; };
let CTX, T0, tint = [1, 1, 1], LIT = -1, SHADE = '#e6e1f4';
const bl = (t, seed, ...sw) => blinkAt(t, seed, sw, FPS);
function put(c, x, y, z, p, scale = 1) { const cam = CTX.cam; c.show(); c.place(x, y, z, cam, tint, scale); c.draw({ lit: LIT, shade: SHADE, blink: bl(T0, (x * 7 + z * 3) & 15), ...p }); c.castFrom(dyn.key.position); }
const M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), E4 = new THREE.Euler();
const yawTo = (dx, dz) => Math.atan2(-dz, dx);
function horseAt(mesh, i, x, z, yaw, t, gal) { const y = G(x, z), b = gal ? Math.abs(Math.sin(t * 9 + i)) * .18 : 0; Q4.setFromEuler(E4.set(0, yaw, 0, 'YXZ')); M4.compose(V(x, y + b, z), Q4, V(.9, .9, .9)); mesh.setMatrixAt(i, M4); return y + b; }
function clearRest(mesh, from, n) { for (let i = from; i < n; i++) { M4.makeScale(0, 0, 0); mesh.setMatrixAt(i, M4); } mesh.instanceMatrix.needsUpdate = true; mesh.visible = from > 0; }

// Niğbolu field. o: { line (0..1 Ottomans on the hill), camp, siege, ladders, party, dogan, hero, nevers, sultan, charge (0..1 knights mounted, z -30 -> 32),
//   scatter (front troops gone), foot (0..1 knights on foot climbing 36 -> 80), tired, arrows, sip (sipahis visible), charge2 (0..1 sipahis over the crest),
//   rout (0..1 crusaders flee north), serb (0..1 Serbian riders from the east), dig, archHero }
function battle(t, o) {
  const R = rng(5), ln = o.line ?? 0;
  dyn.ladders.visible = !!o.ladders || !!o.siege;
  // ---- Ottomans: light troops (z≈24), archers (z≈46..52), banners on the crest
  let k = 0;
  if (ln > 0) {
    const rise = 1 - S(Math.min(1, ln));
    if (!o.scatter) for (let r = 0; r < 3; r++) for (let q = 0; q < 50; q++) { const x = (q - 24.5) * 1.6 + (R() - .5) * .4, z = 22 + r * 1.5 + (R() - .5) * .4; dyn.ott.set(k++, x, G(x, z) - rise * 3, z, { v: q % 9 === 0 ? 4 : r % 2 }); }
    else for (let q = 0; q < 40; q++) { const x = (q - 19.5) * 2.4 + (R() - .5) * 2, z = 44 + R() * 6; dyn.ott.set(k++, x, G(x, z), z, { v: q % 2, flip: -1 }); }
    for (let r = 0; r < 3; r++) for (let q = 0; q < 56; q++) { const x = (q - 27.5) * 1.5 + (R() - .5) * .3, z = 45 + r * 1.6 + (R() - .5) * .4; dyn.ott.set(k++, x, G(x, z) - rise * 3, z, { v: q % 11 === 0 ? 4 : 2 + (q % 2) }); }
    if (o.dig) for (let i = 0; i < 22; i++) { const x = -40 + i * 3.8, z = SZ - 1.4; dyn.ott.set(k++, x, G(x, z), z, { v: i % 2 }); }
  }
  if (o.siege || o.dogan) for (let i = 0; i < 34; i++) { const a = i / 34 * 6.283, s = 13; const x = FX + Math.cos(a) * s * 1.05, z = FZ + Math.sin(a) * s * 1.05; if (Math.abs(Math.cos(a)) < .7 && Math.abs(Math.sin(a)) < .7) continue; dyn.ott.set(k++, x, FY() + 5.4, z, { v: 2 + (i % 2) }); }
  dyn.ott.hideFrom(k); dyn.ott.commit(); dyn.ott.show(k > 0); dyn.ott.mat.color.setRGB(...tint); dyn.ott.update(t);
  // ---- Crusaders
  let c = 0, h = 0; const R2 = rng(9), rout = o.rout || 0;
  if (o.siege) for (let i = 0; i < 140; i++) { const x = FX - 30 + R2() * 60, z = FZ + 18 + R2() * 22; dyn.hac.set(c++, x, G(x, z), z, { v: i % 5, flip: -1 }); }
  else if (o.camp || o.party) for (let i = 0; i < 120; i++) { const x = -100 + R2() * 140, z = -64 + R2() * 30; dyn.hac.set(c++, x, G(x, z), z, { v: i % 5 }); }
  else if (o.line != null || rout) {
    const ch = o.charge ?? 0, ft = o.foot ?? -1;
    // mounted knights: a broad line charging uphill toward the stakes
    if (ft < 0 || rout) for (let r = 0; r < 3; r++) for (let q = 0; q < 32; q++) {
      const i = r * 32 + q; let x = (q - 15.5) * 2.4 + (R2() - .5) * .5, z = lerpN(-32, SZ - 3.2, S(Math.min(1, ch))) - r * 3.2, yaw = yawTo(0, 1), gal = ch > 0 && ch < 1;
      if (rout) { z = lerpN(z, -80 - R2() * 40, S(rout)); x += rout * (R2() - .5) * 40; yaw = yawTo(0, -1); gal = true; }
      const y = horseAt(dyn.kh, h++, x, z, yaw, t, gal);
      if (o.hero && r === 0 && q === 16 && !rout) { dyn.heroK = [x, y, z]; continue; }
      dyn.hac.set(c++, x, y + .78, z, { v: i % 4, s: .86, flip: rout ? -1 : 1 });
    }
    // on foot: the knights left the horses at the stakes and climb the slope
    if (ft >= 0 && !rout) {
      for (let q = 0; q < 70; q++) { const x = (q % 35 - 17) * 2.6 + (R2() - .5), z = SZ - 4 - Math.floor(q / 35) * 3.5; horseAt(dyn.kh, h++, x, z, yawTo((R2() - .5), 1), t, 0); }
      const fall = o.charge2 || 0;
      for (let i = 0; i < 150; i++) { const x = (i % 30 - 14.5) * 2.6 + (R2() - .5) * 1.2, z = lerpN(SZ + 2, 78, S(Math.min(1, ft))) - Math.floor(i / 30) * 2.2 + (R2() - .5); const back = fall * (6 + R2() * 14);
        dyn.hac.set(c++, x, G(x, z - back), z - back, { v: i % 4, flip: fall > .3 ? -1 : 1 }); }
    }
  }
  clearRest(dyn.kh, h, dyn.kN);
  dyn.hac.hideFrom(c); dyn.hac.commit(); dyn.hac.show(c > 0); dyn.hac.mat.color.setRGB(...tint); dyn.hac.update(t); dyn.hac.u.uBob.value = o.tired ? .02 : (o.charge > 0 && o.charge < 1) || rout ? .12 : .05;
  // ---- sipahis (behind the crest, then over it) and the Serbian riders
  let s = 0;
  if (o.sip || o.serb) {
    const c2 = o.charge2 || 0;
    for (let r = 0; r < 3; r++) for (let q = 0; q < 30; q++) { const x = (q - 14.5) * 2.6 + (R2() - .5), z = lerpN(106 + r * 3.4, 70 + r * 3.4, S(c2)) + (rout ? -rout * 30 : 0); horseAt(dyn.sh, s++, x, z, yawTo(0, -1), t, c2 > 0 && c2 < 1 || rout > 0); }
    if (o.serb) for (let q = 0; q < 26; q++) { const x = lerpN(110, 30, S(o.serb)) + (q % 5) * 2.6, z = -10 + Math.floor(q / 5) * 3; horseAt(dyn.sh, s++, x, z, yawTo(-1, -.2), t, true); }
  }
  clearRest(dyn.sh, s, dyn.sN);
  // ---- characters
  if (o.hero && dyn.heroK) { const [x, y, z] = dyn.heroK; put(cast.sov2, x, y + .78, z, { expr: 'smug', look: .2, propR: 'spear', armR: [40, 40], armL: [30, 60] }, .86); }
  if (o.nevers) { const x = 0, z = -29, y = G(x, z); dyn.horseS.visible = true; dyn.horseS.position.set(x, y, z); dyn.horseS.rotation.set(0, yawTo(1, .25), 0); dyn.horseS.scale.setScalar(.9);
    put(cast.nevers, x, y + .78, z, { expr: o.nevers === 2 ? 'angry' : 'proud', look: .3, propR: 'sword', armR: o.nevers === 2 ? [150, -20] : [60, 20], armL: [30, 60], mouth: o.nevers === 2 ? .5 + .4 * Math.sin(t * 12) : 0 }, .86); }
  if (o.sultan) { const [x, , z] = [36, 0, 82], y = G(x, z); dyn.horseB.visible = true; dyn.horseB.position.set(x, y, z); dyn.horseB.rotation.set(0, yawTo(-.3, -1), 0); dyn.horseB.scale.setScalar(.9);
    put(cast.bayezid, x, y + .78, z, { expr: o.sultan === 2 ? 'angry' : 'focused', look: -.3, propR: o.sultan === 2 ? 'sword' : undefined, armR: o.sultan === 2 ? [150, -20] : [30, 40], armL: [30, 60], mouth: o.sultan === 2 ? .5 + .4 * Math.sin(t * 11) : 0 }, .86);
    put(cast.yen1, x + 1.8, G(x + 1.8, z - .6), z - .6, { expr: 'focused', look: -.4, propR: 'banner', armR: [40, 40], bannerColor: '#c8282e', bannerMark: '#f2e6c8', wave: t * 4 }); }
  if (o.dogan) put(cast.dogan, FX, FY() + 5.4, FZ + 13.2, { expr: o.dogan === 2 ? 'angry' : 'focused', look: .2, propR: 'sword', armR: o.dogan === 2 ? [140, -20] : [40, 20], armL: [30, 60], mouth: o.dogan === 2 ? flap(CTX.env, t) || .4 * Math.abs(Math.sin(t * 9)) : 0 });
  if (o.archHero) { put(cast.okcu, 0, G(0, 47), 47, { expr: 'focused', look: -.6, armR: [120, 10], armL: [90, 80] }); put(cast.yen2, 1.4, G(1.4, 46), 46, { expr: 'smug', look: -.5, propR: 'spear', armR: [40, 40] }); }
  if (o.tired) { put(cast.sov2, 0, G(0, 70), 70, { expr: 'worried', look: .3, lookY: .4, propR: 'sword', armR: [30, 30], armL: [20, 20], sweat: 1, mouth: .4 * Math.abs(Math.sin(t * 6)) }); }
  // ---- arrows: dark streaks arcing from the archers down onto the knights
  dyn.arrows.wisps = o.arrows ? [0, 1, 2, 3].map(j => ({ n: 120, size: .5, alpha: .9, speed: .5, seed: j, on: () => true, fade: () => 1,
    path: (u, tt, k2) => { const x0 = -40 + ((k2 * 37 + j * 13) % 80), z0 = 46, z1 = 40 + ((k2 * 7) % 16), x1 = x0 + ((k2 * 11) % 6) - 3; return [lerpN(x0, x1, u), G(x0, z0) + 1.6 + Math.sin(Math.PI * u) * 9 - u * 1.2, lerpN(z0, z1, u) - Math.sin(Math.PI * u) * 4]; } })) : [];
  dyn.dust.wisps = ((o.charge > 0 && o.charge < 1) || o.charge2 || rout || o.serb) ? [{ n: 180, size: 3, alpha: .25, speed: .2, seed: 3, on: () => true, fade: () => 1, path: (u, tt, k2) => { const x = -40 + ((k2 * 37) % 80), z = o.charge2 ? 70 + ((k2 * 17) % 30) : -20 + ((k2 * 17) % 50); return [x + Math.sin(k2) * 3, G(x, z) + .5 + u * 2.5, z]; } }] : [];
}
function siegeScene(t, o) {
  const x0 = X.siege; let k = 0; const R = rng(17);
  for (let i = 0; i < 160; i++) { const x = -90 + R() * 180, z = 4 + R() * 30; dyn.march.set(k++, x0 + x, 0, z, { v: i % 4, flip: -1 }); }
  dyn.march.hideFrom(k); dyn.march.commit(); dyn.march.show(true); dyn.march.mat.color.setRGB(...tint); dyn.march.update(t);
  if (o.sultan) { put(cast.bayezid, x0 + 6, 0, 22, { expr: o.messenger > .8 ? 'angry' : 'focused', look: .5, armR: o.messenger > .8 ? [140, -20] : [30, 40], armL: [30, 60], mouth: o.messenger > .8 ? .4 + .3 * Math.sin(t * 10) : 0 });
    const m = o.messenger || 0; put(cast.haberci, x0 + 6 + 3.4 - m * 1.6, 0, 22 + 2 - m * 1.2, { expr: 'worried', look: -.8, armR: [60, 40], propR: 'letter', lean: 8, sweat: 1 }); }
}
function yolScene(t, o) {
  const x0 = X.yol, yh = dyn.yh, R = rng(13); let k = 0;
  const off = (o.walk || 0) * (o.fast ? 2.4 : 1.4);
  for (let i = 0; i < 240; i++) { const lane = i % 4 - 1.5, row = Math.floor(i / 4), x = ((row * 1.6 + off) % 200) - 100, z = lane * 1.1 + (R() - .5) * .2; dyn.march.set(k++, x0 + x, yh(x, z), z, { v: row % 9 === 0 ? 3 : i % 3 }); }
  dyn.march.hideFrom(k); dyn.march.commit(); dyn.march.show(true); dyn.march.mat.color.setRGB(...tint); dyn.march.update(t); dyn.march.u.uBob.value = o.fast ? .1 : .06;
  if (o.sultan) { const x = 2, z = 3.2, y = yh(x, z); dyn.horseB.visible = true; dyn.horseB.position.set(x0 + x, y + Math.abs(Math.sin(t * 5)) * .06, z); dyn.horseB.rotation.set(0, 0, 0); dyn.horseB.scale.setScalar(.9);
    put(cast.bayezid, x0 + x, y + .78, z, { expr: 'focused', look: .4, armR: [80, 40], armL: [30, 60] }, .86); }
}
function riverScene(t, o) {
  const x0 = X.river;
  if (o.run != null) { const u = o.run, x = 6 - u * 7, z = 10 - u * 9; put(cast.sigis, x0 + x, Math.max(0, .3), z, { expr: 'worried', look: -.6, armR: [60, 40], armL: [60, 40], sweat: 1, lean: 10 });
    dyn.boat.position.set(-1, -.3, -3); dyn.boat.rotation.y = 0; }
  if (o.row != null) { const u = o.row, bx = -1 - u * 12, bz = -3 - u * 22; dyn.boat.position.set(bx, -.3 + Math.sin(t * 2) * .05, bz); dyn.boat.rotation.y = yawTo(-.5, -1) - Math.PI / 2 + Math.PI / 2;
    put(cast.sigis, x0 + bx, .1, bz, { expr: 'worried', look: .6, armR: [90 + 30 * Math.sin(t * 4), 40], armL: [90 + 30 * Math.sin(t * 4), 40], sweat: 1 }); }
  dyn.oar.visible = false;
}
function tentScene(t, o) {
  const x0 = X.tent; LIT = 1; SHADE = '#ecdcd8';
  const rim = { color: '#ffb860', a: .4 };
  put(cast.bayezid, x0 - 1.0, 0, -2.4, { expr: o.bExpr, look: o.nevers ? .6 : .3, lookY: -.1, armR: o.talk ? [30, 60] : [20, 20], armL: [22, 70], propL: 'scroll', mouth: o.talk ? flap(CTX.env, t) || .3 * Math.abs(Math.sin(t * 9)) : 0, rim });
  if (o.nevers) { put(cast.nevers, x0 + 1.0, 0, -2.0, { expr: 'worried', look: -.7, armR: [10, 10], armL: [10, 10], rim }); put(cast.yen1, x0 + 1.9, 0, -2.6, { expr: 'focused', look: -.6, propR: 'spear', armR: [40, 40], rim }); }
}
function hallScene(t, o) {
  const x0 = X.hall; LIT = -1; SHADE = '#ece0d0';
  const rim = { color: '#fff0d0', a: .3 };
  put(cast.sigisSit, x0, .92, -7.5, { expr: o.sExpr || 'neutral', look: 0, lookY: -.1, armR: o.talk ? [60 + 20 * Math.sin(t * 3), 30] : [30, 70], armL: [30, 70], mouth: o.talk ? flap(CTX.env, t) || .3 * Math.abs(Math.sin(t * 9)) : 0, rim });
  const e = o.emirs;
  put(cast.nevers, x0 - 1.6, .5, -5.9, { expr: e === 'angry' ? 'angry' : e === 'laugh' ? 'laugh' : 'proud', look: .9, armR: e === 'angry' ? [120, -10] : [20, 20], armL: [20, 20], mouth: e === 'laugh' || e === 'angry' ? .4 + .3 * Math.sin(t * 10) : 0, rim });
  put(o.imp ? cast.imp : cast.soylu2, x0 + 1.7, .5, -5.9, { expr: o.imp ? 'worried' : e === 'laugh' ? 'laugh' : 'smug', look: -.9, armL: [20, 20], armR: o.imp ? [70, 40] : [20, 20], mouth: o.imp ? .3 * Math.abs(Math.sin(t * 8)) : 0, rim });
}
function mapDraw(t, o) { dyn.map.draw({ t, show: o.show || Object.keys(MCITY), ...o }); }

// ---------------------------------------------------------------- PER FRAME
const WEATHER = {
  day:      { sky: 'B', hemi: ['#f4f0ff', '#6a7a4a', 2.2], key: ['#fff0d8', 3.0], fog: ['#d8e2ec', 110, 420], tint: [1, 1, 1], look: { sat: 1.15, lift: [.055, .05, .06], vignette: .18, bloom: .7, contrast: 1.02 } },
  overcast: { sky: 'O', hemi: ['#dde2ee', '#5a6a4a', 2.1], key: ['#f0f0f8', 1.5], fog: ['#a8b0bc', 70, 320], tint: [.95, .96, 1], look: { sat: 1.02, lift: [.07, .07, .09], vignette: .22, bloom: .5 } },
  dusk:     { sky: 'D', hemi: ['#ffd8c8', '#6a5a6a', 2.6], key: ['#ffb070', 3.2], fog: ['#d8a890', 90, 380], tint: [1.04, .98, .95], look: { sat: 1.2, lift: [.08, .06, .1], vignette: .2, bloom: .9 } },
  none:     { sky: 'B', hemi: ['#cfe0ff', '#6a7a4a', 0], key: ['#fff0d8', 0], fog: ['#c8d8e8', 90, 340], tint: [1, 1, 1], look: { sat: 1.18, lift: [.055, .05, .08], vignette: .18, bloom: .7 } },
};
export function frame(t, ctx) {
  CTX = ctx; T0 = t; const { cam } = ctx;
  const cp = dyn.cam.apply(cam, t);
  let si = 0; while (si + 1 < SHOTS.length && SHOTS[si + 1].t <= t) si++;
  const shot = SHOTS[si], where = shot.where, wx = shot.weather || 'none', Wt = WEATHER[wx] || WEATHER.none;
  hideAll();
  dyn.field.visible = where === 'field'; dyn.siege.visible = where === 'siege'; dyn.yol.visible = where === 'yol'; dyn.river.visible = where === 'river';
  dyn.tent.g.visible = where === 'tent'; dyn.hall.g.visible = where === 'hall'; dyn.map.g3.visible = where === 'map';
  const outdoor = ['field', 'siege', 'yol', 'river'].includes(where);
  dyn.skyB.visible = outdoor && Wt.sky === 'B'; dyn.skyD.visible = outdoor && Wt.sky === 'D'; dyn.skyO.visible = outdoor && Wt.sky === 'O';
  dyn.cloudsO.visible = outdoor && Wt.sky === 'O'; dyn.sun.visible = outdoor && Wt.sky === 'D';
  for (const m of [dyn.skyB, dyn.skyD, dyn.skyO, dyn.cloudsO]) m.position.set(cam.position.x, 0, cam.position.z);
  dyn.hemi.visible = dyn.key.visible = outdoor;
  if (outdoor) {
    dyn.hemi.color.set(Wt.hemi[0]); dyn.hemi.groundColor.set(Wt.hemi[1]); dyn.hemi.intensity = Wt.hemi[2];
    dyn.key.color.set(Wt.key[0]); dyn.key.intensity = Wt.key[1];
    const kd = Wt.sky === 'D' ? V(.9, -.35, .4).normalize() : V(-.4, -.8, .45).normalize();
    const lk = new THREE.Vector3(); cam.getWorldDirection(lk); const fp = cam.position.clone().addScaledVector(lk, Math.min(30, 8 + cam.position.y * .6));
    dyn.key.target.position.copy(fp); dyn.key.position.copy(fp).addScaledVector(kd, -90); dyn.key.target.updateMatrixWorld();
    const sc = Math.min(70, 18 + cam.position.y * 1.1); Object.assign(dyn.key.shadow.camera, { left: -sc, right: sc, top: sc, bottom: -sc }); dyn.key.shadow.camera.updateProjectionMatrix();
    ctx.scene.fog.color.set(Wt.fog[0]); ctx.scene.fog.near = Wt.fog[1]; ctx.scene.fog.far = Wt.fog[2];
    const sx = X[where] || 0;
    dyn.sun.position.set(sx - 300, 30, 120); dyn.sun.lookAt(cam.position);
  } else { ctx.scene.fog.near = 200; ctx.scene.fog.far = 900; }
  tint = Wt.tint; LIT = Wt.sky === 'D' ? 1 : -1; SHADE = Wt.sky === 'D' ? '#f0d8e0' : '#ece6dc';
  dyn.smoke.wisps = []; dyn.arrows.wisps = []; dyn.dust.wisps = [];
  shot.act(t, shot);
  dyn.smoke.update(-1); dyn.arrows.update(where === 'field' ? t : -1); dyn.dust.update(where === 'field' ? t : -1);
  let look = { focus: 12, coc: 0, range: 20, ...Wt.look };
  if (where === 'tent') look = { focus: cam.position.distanceTo(V(X.tent - 1, 1.6, -2.4)), coc: 4, range: 3, sat: 1.05, lift: [.07, .06, .08], bloom: .6, vignette: .22, tint: [1.02, 1, .97] };
  if (where === 'hall') look = { focus: cam.position.distanceTo(V(X.hall, 1.4, -7)), coc: 3, range: 5, sat: 1.12, lift: [.07, .07, .08], bloom: .8, vignette: .2 };
  if (where === 'map') look = { focus: cam.position.y, coc: 3, range: 4, sat: 1.1, lift: [.06, .05, .05], bloom: .4, vignette: .3, tint: [1.04, 1, .94] };
  look.blur = cp.moving > .15 ? 12 : 0;
  look.captions = !shot.title;
  dyn.titleA = shot.title ? lin(t, shot.t + .05, shot.t + .3) : 0;
  dyn.endA = shot.end ? lin(t, DUR - 4, DUR - 3.4) : 0;
  return look;
}
export function overlay(g, t, ctx) {
  const { W: w, H: h } = ctx;
  if (dyn.titleA > 0) {
    g.save(); g.globalAlpha = dyn.titleA; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `900 ${Math.round(h * .15)}px Georgia, serif`; g.lineWidth = h * .018; g.strokeStyle = '#2a1424'; g.fillStyle = '#f6e7c4';
    g.strokeText('NİĞBOLU', w / 2, h * .42); g.fillText('NİĞBOLU', w / 2, h * .42);
    g.font = `700 ${Math.round(h * .07)}px Georgia, serif`; g.lineWidth = h * .012; g.strokeText('1396', w / 2, h * .58); g.fillStyle = '#e8b23e'; g.fillText('1396', w / 2, h * .58);
    g.restore();
  }
  if (dyn.endA > 0) {
    g.save(); g.globalAlpha = dyn.endA; g.textAlign = 'center'; g.font = `800 ${Math.round(h * .06)}px Georgia, serif`; g.lineWidth = h * .01; g.strokeStyle = '#2a1424'; g.fillStyle = '#f6e7c4';
    g.strokeText('Abone ol, sıradaki hikâyeyi kaçırma!', w / 2, h * .2); g.fillText('Abone ol, sıradaki hikâyeyi kaçırma!', w / 2, h * .2); g.restore();
  }
}

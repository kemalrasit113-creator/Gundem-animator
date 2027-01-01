// Kosova 1389 — uzun video (16:9, yumurta stili). Sırp süvari hücumu, Bayezid'in yan saldırısı, zaferden sonra Sultan Murad'ın şehit edilmesi.
// Sets (each its own place on x, shown one at a time):
//   field  x≈0     Kosova plain: Ottoman line z≈14..30 facing north (-z): left wing (Yakub) x<-20, centre (janissaries) , right wing (Bayezid) x>20;
//                  Murad's tent behind (0, 64); the Serbian army to the north (z≈-40); low hills around
//   yol    x=1000  green hills: the army marching      tent x=1500 Murad's tent (kit)      hall x=1900 Lazar's hall (kit)
//   map    x=2300  parchment map (kit)                 turbe x=2700 the tomb on the plain today
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { woodTex, painted, flat, rng } from '/engine/src/paint.js';
import { Toon, flap, blinkAt } from '/engine/src/toon.js';
import { CamPath } from '/engine/src/camera.js';
import { glow, Smoke } from '/engine/src/fx.js';
import { V, HDR, S, ramp, lin, lerpN, sstep, wordTimes, shadows, Crowd, horseGeo, terrain, skyDome, clouds, waterMat,
  tent, tentInterior, throneRoom, ParchmentMap } from '/kit/kit.js';

export const NAME = 'kosova';
export const FPS = 30;
export let DUR = 60;
export const CUES = [];

let W, cast = {}, dyn = {}, SHOTS = [];
const X = { field: 0, yol: 1000, tent: 1500, hall: 1900, map: 2300, turbe: 2700 };

function H(x, z) {
  let y = .25 * Math.sin(x * .031 + 1) * Math.cos(z * .037) + .15 * Math.sin(x * .09 + z * .07);
  const r = Math.hypot(x * .8, z);
  y += 22 * sstep(150, 260, r) * (.6 + .4 * Math.sin(x * .02 + z * .013));         // hills ring the plain
  return y;
}
const G = (x, z) => H(x, z);
const TENT = [0, 64];

const LOOK = {
  murad: { hat: 'sarik-big', beard: '#e8e4dc', beardLen: .45, mustache: '#e8e4dc', body: 'robe', cloth: '#2f6a3a', trim: '#e8b23e', sash: '#c8282e', height: 1.8, headW: 266 },
  bayezid: { hat: 'sarik', beard: '#2a1a12', beardLen: .26, mustache: '#2a1a12', cloth: '#8a1f2a', sash: '#e8b23e', buttons: '#e8b23e', height: 1.82, headW: 258 },
  yakub: { hat: 'sarik', beard: '#4a3020', beardLen: .18, mustache: '#4a3020', cloth: '#2f5aa8', sash: '#e8b23e', height: 1.76 },
  lazar: { hat: 'tac', hair: '#6a4a2a', beard: '#6a4a2a', beardLen: .5, mustache: '#6a4a2a', body: 'robe', cloth: '#8a2030', trim: '#e8c040', height: 1.8, headW: 262 },
  milos: { hair: '#2a1e18', beard: '#2a1e18', beardLen: .3, mustache: '#2a1e18', cloth: '#4a4a6a', buttons: '#a8a8b0', height: 1.78, headW: 254 },
  soylu: { hat: 'sapka', hatColor: '#2a3a7a', plume: '#e8d070', beard: '#7a5a3a', beardLen: .35, cloth: '#2a3a7a', trim: '#c8a040', height: 1.72 },
  sovalye: { hat: 'migfer', cloth: '#b0b8c8', clothDark: '#5a6274', trim: '#8a2030', height: 1.76 },
  yen1: { hat: 'bork', cloth: '#2f5aa8', buttons: '#e8b23e', mustache: '#3a2a24', height: 1.7 },
  okcu: { hat: 'sarik', cloth: '#3a7a5a', sash: '#c23a40', mustache: '#2a2020', beard: '#2a2020', beardLen: .2, height: 1.7 },
  haberci: { hat: 'sarik', cloth: '#c8a040', sash: '#b8323a', mustache: '#2a2020', height: 1.68 },
};
const lazarSit = { ...LOOK.lazar, body: 'sit' };

const MCITY = { 'İstanbul': [28.97, 41.01], 'Edirne': [26.55, 41.68], 'Bursa': [29.06, 40.18], 'Sofya': [23.32, 42.7], 'Priştine': [21.17, 42.67], 'Belgrad': [20.46, 44.82], 'Kruşevats': [21.33, 43.58] };
const OTT = [[21.6, 40.6], [23.8, 40.3], [26.2, 40.1], [26.6, 40.6], [28.9, 41.1], [28.1, 41.7], [27.8, 42.5], [26.2, 42.9], [24.2, 42.75], [22.8, 42.2], [21.9, 41.5]];
const ANA = [[26.2, 39.6], [30.4, 39.6], [30.4, 40.9], [29.3, 41.05], [27.2, 40.5], [26.4, 40.2]];
const SRB = [[19.6, 42.2], [21.6, 42.1], [22.6, 42.9], [22.4, 44.2], [21.2, 44.7], [19.8, 44.3], [19.3, 43.2]];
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
  const grass = new THREE.Color('#84a852'), dark = new THREE.Color('#5f8640'), dry = new THREE.Color('#b8a862'), rock = new THREE.Color('#8a8478');
  terrain(g, { w: 700, d: 560, seg: [240, 200], at: [0, 0], h: H, color: (c, x, z, y) => {
    c.copy(grass).lerp(dark, .35 * (Math.sin(x * .06 + z * .05) * .5 + .5)).lerp(dry, .3 * (Math.sin(x * .11 - z * .07) * .5 + .5));
    c.lerp(rock, sstep(10, 22, y) * .6);
  } });
  const R = rng(3);
  // a stream across the west of the plain
  const w = new THREE.Mesh(new THREE.PlaneGeometry(6, 400), waterMat('#6a8ab8', [2, 60])); w.rotation.x = -Math.PI / 2; w.rotation.z = .25; w.position.set(-110, .12, 0); w.userData.ground = true; g.add(w);
  // Ottoman camp behind the line; the sultan's tent
  for (let i = 0; i < 18; i++) { const x = -80 + i * 9.4 + (R() - .5) * 3, z = 78 + R() * 14; if (Math.abs(x - TENT[0]) < 10) continue; const t = tent({ r: 2 + R(), a: i % 3 ? '#e8e0c8' : '#2f7a5a', b: i % 3 ? '#c8282e' : '#f2e6c8', flag: i % 2 === 0 }); t.position.set(x, G(x, z), z); t.rotation.y = Math.PI + (R() - .5) * .5; g.add(t); }
  const st = tent({ r: 4.4, h: 3.2, roof: 3.4, a: '#2f6a3a', b: '#e8b23e' }); st.position.set(TENT[0], G(...TENT), TENT[1]); st.rotation.y = Math.PI; g.add(st);
  // Serbian camp far north
  for (let i = 0; i < 16; i++) { const x = -70 + R() * 140, z = -92 - R() * 24; const t = tent({ r: 2 + R(), a: ['#f2e6c8', '#8a2030', '#2a3a7a'][i % 3], b: ['#8a2030', '#f2e6c8', '#f2e6c8'][i % 3], flag: i % 2 === 0 }); t.position.set(x, G(x, z), z); t.rotation.y = R() * 6; g.add(t); }
  // trees: groves on the edges
  const tg = [], tc = [];
  for (let i = 0; i < 160; i++) { const a = R() * 6.283, rr = 120 + R() * 90, x = Math.cos(a) * rr, z = Math.sin(a) * rr * .9, sz = 2 + R() * 2.5;
    const c = new THREE.IcosahedronGeometry(sz, 0); c.scale(1, 1.25, 1); c.translate(x, G(x, z) + sz * 1.4, z); tg.push(c); const tr = new THREE.CylinderGeometry(.25, .35, sz * 1.2, 5); tr.translate(x, G(x, z) + sz * .5, z); tc.push(tr); }
  g.add(new THREE.Mesh(mergeGeometries(tg), flat('#4f7a44', { flatShading: true }))); g.add(new THREE.Mesh(mergeGeometries(tc), flat('#5a3a2a')));
  dyn.kN = 120; dyn.kh = new THREE.InstancedMesh(horseGeo({ coat: '#8a6a4a', cloth: '#8a2030', armour: '#d4dae4' }), VC(), dyn.kN); dyn.kh.castShadow = true; dyn.kh.frustumCulled = false; g.add(dyn.kh);
  dyn.sN = 100; dyn.sh = new THREE.InstancedMesh(horseGeo({ coat: '#5a3a24', cloth: '#c8282e' }), VC(), dyn.sN); dyn.sh.castShadow = true; dyn.sh.frustumCulled = false; g.add(dyn.sh);
  dyn.horseB = new THREE.Mesh(horseGeo({ coat: '#2a2020', cloth: '#8a1f2a' }), VC()); dyn.horseB.castShadow = true; scene.add(dyn.horseB);
  dyn.horseM = new THREE.Mesh(horseGeo({ coat: '#e8e0d8', cloth: '#2f6a3a' }), VC()); dyn.horseM.castShadow = true; scene.add(dyn.horseM);
  shadows(g); w.receiveShadow = true;
}
function buildTurbe(scene) {
  const g = new THREE.Group(); g.position.x = X.turbe; scene.add(g); dyn.turbe = g;
  terrain(g, { w: 240, d: 200, seg: [80, 70], at: [0, 0], h: (x, z) => .2 * Math.sin(x * .1 + z * .07) + 14 * sstep(60, 110, Math.hypot(x, z)), color: (c, x, z) => c.set('#7aa04e').lerp(new THREE.Color('#4f7a3a'), .3 * (Math.sin(x * .2) * Math.sin(z * .17) * .5 + .5)) });
  const P = [];
  P.push(P_(new THREE.BoxGeometry(14, .6, 14), '#cfc6b4', q => q.translate(0, .3, 0)));
  P.push(P_(new THREE.CylinderGeometry(4.2, 4.2, 5.6, 8), '#e8e0cc', q => q.translate(0, 3.4, 0)));
  P.push(P_(new THREE.CylinderGeometry(4.5, 4.5, .5, 8), '#cfc6b4', q => q.translate(0, 6.3, 0)));
  P.push(P_(new THREE.SphereGeometry(4, 20, 10, 0, 6.283, 0, Math.PI / 2), '#6f7c88', q => q.translate(0, 6.5, 0)));
  P.push(P_(new THREE.ConeGeometry(.3, 1.6, 6), '#e2b23a', q => q.translate(0, 11.2, 0)));
  P.push(P_(new THREE.BoxGeometry(2, 3.2, .4), '#5a3a24', q => q.translate(0, 2.2, 4.1)));
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + .39; if (i === 2) continue; P.push(P_(new THREE.BoxGeometry(.9, 1.6, .3), '#2d5f8a', q => { q.rotateY(-a + Math.PI / 2); q.translate(Math.cos(a) * 4.15, 4, Math.sin(a) * 4.15); })); }
  // garden wall
  for (const [x1, z1, x2, z2] of [[-16, -14, 16, -14], [16, -14, 16, 14], [16, 14, 3, 14], [-3, 14, -16, 14], [-16, 14, -16, -14]]) { const L = Math.hypot(x2 - x1, z2 - z1), a = Math.atan2(z2 - z1, x2 - x1); P.push(P_(new THREE.BoxGeometry(L, 1.6, .6), '#d8cfbc', q => { q.rotateY(-a); q.translate((x1 + x2) / 2, .8, (z1 + z2) / 2); })); }
  g.add(new THREE.Mesh(mergeGeometries(P), VC()));
  const cg = []; for (const [x, z] of [[-10, 8], [10, 8], [-10, -8], [10, -8], [-6, 11], [6, 11]]) { const c = new THREE.ConeGeometry(1, 8, 7); c.translate(x, 4, z); cg.push(c); }
  g.add(new THREE.Mesh(mergeGeometries(cg), flat('#2f5a3a', { flatShading: true })));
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

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  const sections = await (await fetch('/stories/kosova/voice/sections.json')).json();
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
  buildField(scene); buildYol(scene); buildTurbe(scene);
  dyn.tent = tentInterior(scene, X.tent, { wall: '#2f6a3a', motif: '#e8b23e' });
  dyn.hall = throneRoom(scene, X.hall, { banner: '#8a2030', emblem: '#f2e6c8', stone: '#c4bcb0', seamC: '#7a7060' });
  dyn.map = new ParchmentMap(scene, X.map, { bounds: { lon: [18, 31], lat: [39.2, 46] }, cities: MCITY, rodos: false,
    labels: [['KARADENİZ', [30.2, 43.2], 'sea'], ['Tuna', [24.6, 44.1], 'river'], ['SIRBİSTAN', [20.6, 43.9], 'land'], ['BOSNA', [18.9, 44.3], 'land'], ['RUMELİ', [24.6, 41.6], 'land'], ['ANADOLU', [29.2, 39.6], 'land'], ['Kosova', [20.9, 42.35], 'land']] });
  dyn.smoke = new Smoke(scene, { color: '#d8d0c4', maxPoints: 4000, H: ctx.H });
  dyn.arrows = new Smoke(scene, { color: '#2a2018', maxPoints: 3000, H: ctx.H });
  dyn.dust = new Smoke(scene, { color: '#c8b088', maxPoints: 4000, H: ctx.H });
  for (const [k, l] of Object.entries(LOOK)) cast[k] = new Toon(l, scene);
  cast.lazarSit = new Toon(lazarSit, scene); cast.sov2 = new Toon({ ...LOOK.sovalye, trim: '#2a3a7a', headW: 270 }, scene); cast.yen2 = new Toon({ ...LOOK.yen1, cloth: '#b8323a', headW: 270 }, scene);
  cast.soylu2 = new Toon({ hat: 'sapka', hatColor: '#2a5a3a', plume: '#e8d070', mustache: '#3a2a24', cloth: '#2f6a5a', buttons: '#e8b23e', height: 1.66, headW: 284 }, scene);
  cast.pasa = new Toon({ hat: 'kavuk', beard: '#5a4a3a', beardLen: .35, body: 'robe', cloth: '#5a2a6a', trim: '#e8b23e', height: 1.74 }, scene);
  const P = (o) => ({ pose: { expr: 'focused', look: -.4, ...o } });
  dyn.ott = new Crowd(scene, [
    { look: LOOK.yen1, ...P({ propR: 'spear', armR: [40, 40] }) },
    { look: { ...LOOK.yen1, cloth: '#b8323a' }, ...P({ propR: 'spear', armR: [40, 40] }) },
    { look: LOOK.okcu, ...P({ armR: [120, 10], armL: [90, 80] }) },
    { look: { ...LOOK.okcu, cloth: '#c8a040', sash: '#2f5aa8' }, ...P({ armR: [120, 10], armL: [90, 80], expr: 'angry' }) },
    { look: { hat: 'sarik', cloth: '#c8a040', sash: '#b8323a', mustache: '#3a2a24', height: 1.7 }, ...P({ propR: 'banner', armR: [40, 40], bannerColor: '#c8282e', bannerMark: '#f2e6c8' }) },
  ], 560, { bob: .05, bobSpeed: 9 });
  dyn.srb = new Crowd(scene, [
    { look: LOOK.sovalye, ...P({ propR: 'spear', armR: [40, 40], look: .4 }) },
    { look: { ...LOOK.sovalye, trim: '#2a3a7a' }, ...P({ propR: 'sword', armR: [120, -30], look: .4, expr: 'angry' }) },
    { look: { ...LOOK.sovalye, cloth: '#c8ccd8', trim: '#e8c040' }, ...P({ propR: 'banner', armR: [40, 40], bannerColor: '#8a2030', bannerMark: '#f2e6c8', look: .4 }) },
    { look: { ...LOOK.sovalye, trim: '#f2e6c8' }, ...P({ propR: 'shield', armR: [30, 60], armL: [40, 60], look: .4 }) },
    { look: { hat: 'kask', cloth: '#7a5a4a', mustache: '#5a3a24', height: 1.7 }, ...P({ propR: 'spear', armR: [30, 60], look: .4 }) },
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
  cue(W.in('hucum', 'Savaş'), 'gallop', { dur: W.in('hucum', 'Sol') - W.in('hucum', 'Savaş') + 1 });
  cue(W.in('hucum', 'duvar'), 'crash');
  cue(W.in('bayezid', 'Sağ'), 'gallop', { dur: W.in('bayezid', 'Prens') - W.in('bayezid', 'Sağ') });
  cue(W.in('bayezid', 'Sırp'), 'boom');
  cue(W.in('suikast', 'hançeri'), 'boom');
}

// ---------------------------------------------------------------- SHOTS
function sh(t, where, cam, act, opt = {}) { SHOTS.push({ t, where, cam, act, ...opt }); }
function buildShots() {
  const I = W.in, TN = X.tent, HL = X.hall, Y = X.yol, TB = X.turbe;
  const mx = TENT[0] + 6, mz = TENT[1] - 10, my = G(mx, mz);
  // ---- giris
  sh(0, 'field', [[4, 5, -34], [0, 1, -90], 46], (t) => battle(t, { rout: .5 + .5 * lin(t, 0, 7), win: 1 }), { to: [[3, 5.4, -38], [0, 1, -94], 46], weather: 'dusk' });
  sh(I('giris', 'Düşman') - .1, 'field', [[6, 1.6, -24], [0, .6, -30], 42], (t) => battle(t, { fallen: 1, rout: .7 }), { to: [[4, 1.8, -25], [0, .5, -30], 40], weather: 'dusk' });
  sh(I('giris', 'Sultan') - .1, 'field', [[mx - 5, my + 2.6, mz - 6], [mx, my + 2.2, mz], 40], (t) => battle(t, { murad: 1, guards: 1 }), { to: [[mx - 4, my + 2.6, mz - 5], [mx, my + 2.2, mz], 38], weather: 'dusk' });
  sh(I('giris', 'Tam') - .1, 'tent', [[TN + 2.4, 1.8, 2.6], [TN + .8, 1.5, -2.2], 46], (t) => tentScene(t, { milos: 'in', mExpr: 'focused' }), { to: [[TN + 2.0, 1.8, 2.0], [TN + .8, 1.5, -2.2], 42] });
  sh(I('giris', 'Ve') - .1, 'tent', [[TN + 1.0, 1.6, 1.5], [TN + .9, 1.2, -2.1], 42], (t) => tentScene(t, { milos: 'kneel', mExpr: 'neutral' }));
  sh(I('giris', 'Yıl') - .1, 'field', [[0, 34, 150], [0, 2, -20], 50], (t) => battle(t, { line: 1, camps: 1 }), { to: [[0, 38, 160], [0, 2, -30], 50], weather: 'day' });
  sh(I('giris', 'Bu') - .1, 'field', [[-70, 6, 0], [-40, 1.6, 20], 46], (t) => battle(t, { line: 1, hucum: lin(t, I('giris', 'Bu'), I('giris', 'Hazırsan') + 1) }), { weather: 'day' });
  sh(I('giris', 'şehzadenin') - .1, 'field', [[64, 3, 0], [50, 2, 20], 42], (t) => battle(t, { line: 1, bayezidH: 1 }), { weather: 'day' });
  sh(I('giris', 'Hazırsan') - .1, 'field', [[0, 30, -140], [0, 6, 20], 50], (t) => battle(t, { line: 1, serb: 1, camps: 1 }), { to: [[0, 34, -150], [0, 6, 10], 50], weather: 'day', title: 1 });
  // ---- murad
  sh(I('murad', 'Önce') - .1, 'tent', [[TN + 2.2, 1.7, 2.0], [TN - 1, 1.6, -2.4], 44], (t) => tentScene(t, { mExpr: 'proud', talk: 1, sons: 1 }), { to: [[TN + 1.2, 1.8, 1.2], [TN - 1, 1.8, -2.4], 40] });
  sh(I('murad', 'Babası') - .1, 'map', mapCam([28.5, 40.5], 6.5), (t) => mapDraw(t, { regions: [{ pts: ANA, color: '#c8282e', a: .35 }], show: ['Bursa', 'İstanbul'], pulse: 'Bursa' }));
  sh(I('murad', 'Edirne\'yi') - .1, 'map', mapCam([25.5, 41.5], 8), (t) => mapDraw(t, { regions: [{ pts: ANA, color: '#c8282e', a: .35 }, { pts: OTT, color: '#c8282e', a: .35 * ramp(t, I('murad', 'Edirne\'yi'), I('murad', 'Yeniçeri')) }], routes: [{ pts: ['Bursa', 'Edirne'], p: ramp(t, I('murad', 'Edirne\'yi'), I('murad', 'Yeniçeri') - .3) }], show: ['Bursa', 'İstanbul', 'Edirne', 'Sofya'], pulse: 'Edirne' }));
  sh(I('murad', 'Yeniçeri') - .1, 'yol', [[Y + 8, 2.6, 7], [Y + 2, 1.6, 0], 42], (t) => yolScene(t, { walk: t }), { to: [[Y + 6, 2.6, 6], [Y - 2, 1.6, 0], 42], weather: 'day' });
  sh(I('murad', 'Yanında') - .1, 'tent', [[TN + .4, 1.7, 1.4], [TN + .4, 1.6, -2.2], 44], (t) => tentScene(t, { mExpr: 'smile', sons: 2 }), { to: [[TN + .4, 1.7, .6], [TN + .4, 1.6, -2.2], 42] });
  // ---- lazar
  sh(I('lazar', 'Karşısında') - .1, 'hall', [[HL, 3.2, 9], [HL, 1.6, -7.4], 44], (t) => hallScene(t, { sExpr: 'proud' }), { to: [[HL, 2.4, 2], [HL, 1.7, -7.4], 40] });
  sh(I('lazar', 'Osmanlı\'nın') - .1, 'hall', [[HL + 1.2, 1.7, -4.4], [HL, 1.7, -7.5], 38], (t) => hallScene(t, { sExpr: 'worried', talk: 1 }));
  sh(I('lazar', 'Bosna') - .1, 'map', mapCam([20.8, 43.4], 6.5), (t) => mapDraw(t, { regions: [{ pts: SRB, color: '#2a3a7a', a: .35 }, { pts: OTT, color: '#c8282e', a: .35 }], routes: [{ pts: [[18.4, 44.2], 'Priştine'], p: ramp(t, I('lazar', 'Bosna'), I('lazar', 'Lazar', 2)), color: '#2a3a7a' }, { pts: ['Kruşevats', 'Priştine'], p: ramp(t, I('lazar', 'Bosna') + .5, I('lazar', 'Lazar', 2)), color: '#8a2030' }], show: ['Belgrad', 'Kruşevats', 'Priştine', 'Sofya'], pulse: 'Kruşevats' }));
  sh(I('lazar', 'Lazar', 2) - .1, 'hall', [[HL + 3, 2.2, -2], [HL, 1.7, -7.5], 44], (t) => hallScene(t, { sExpr: 'angry', talk: 1, nobles: 'angry' }), { to: [[HL + 1.6, 2.1, -3.4], [HL, 1.8, -7.5], 40] });
  // ---- ova
  sh(I('ova', 'İki') - .1, 'map', mapCam([23.5, 41.8], 7), (t) => mapDraw(t, { regions: [{ pts: SRB, color: '#2a3a7a', a: .35 }, { pts: OTT, color: '#c8282e', a: .35 }], routes: [{ pts: ['Edirne', 'Sofya', 'Priştine'], p: ramp(t, I('ova', 'İki'), I('ova', 'Osmanlı') - .2) }], show: ['Edirne', 'Sofya', 'Priştine', 'Kruşevats'], pulse: t > I('ova', 'Osmanlı') - .8 ? 'Priştine' : null }));
  sh(I('ova', 'Osmanlı') - .1, 'field', [[-70, 26, 80], [0, 2, 20], 48], (t) => battle(t, { line: 1 }), { to: [[70, 26, 80], [0, 2, 20], 48], weather: 'day' });
  sh(I('ova', 'Önlerine') - .1, 'field', [[-8, G(-8, 4) + 1.6, 4], [0, G(0, 12) + 1.2, 12], 42], (t) => battle(t, { line: 1, archHero: 1 }), { to: [[-2, G(-2, 4) + 1.6, 4], [6, G(6, 12) + 1.2, 12], 42], weather: 'day' });
  sh(I('ova', 'Karşıda') - .1, 'field', [[3.6, 3.0, -34], [1.2, 2.4, -40], 38], (t) => battle(t, { serb: 1, hero: 1 }), { to: [[3.2, 3.0, -34.8], [1.2, 2.4, -40], 34], weather: 'day' });
  // ---- hucum
  sh(I('hucum', 'Savaş') - .1, 'field', [[-10, 6, -70], [-30, 1, -20], 48], (t) => battle(t, { line: 1, hucum: lin(t, I('hucum', 'Savaş') - .2, I('hucum', 'duvar')) }), { to: [[-20, 6, -50], [-40, 1, 0], 48], weather: 'day' });
  sh(I('hucum', 'Okların') - .1, 'field', [[-20, G(-20, 18) + 3, 18], [-40, 1, 0], 44], (t) => battle(t, { line: 1, hucum: lerpN(.55, 1, lin(t, I('hucum', 'Okların'), I('hucum', 'duvar'))), arrows: 1 }), { weather: 'day' });
  sh(I('hucum', 'duvar') - .3, 'field', [[-28, 3, 4], [-40, 1.4, 16], 42], (t) => battle(t, { line: 1, hucum: 1, push: lin(t, I('hucum', 'duvar'), I('hucum', 'Bir') + 1) }), { weather: 'day' });
  sh(I('hucum', 'Sol') - .1, 'field', [[-40, 30, -40], [-36, 0, 24], 48], (t) => battle(t, { line: 1, hucum: 1, push: lerpN(.4, .8, lin(t, I('hucum', 'Sol'), I('bayezid', 'İşte'))) }), { to: [[-46, 34, -46], [-36, 0, 28], 48], weather: 'day' });
  sh(I('hucum', 'Bir') - .1, 'field', [[mx - 4, my + 2.4, mz - 5], [mx, my + 2.2, mz], 40], (t) => battle(t, { murad: 2, guards: 1 }), { weather: 'day' });
  // ---- bayezid
  sh(I('bayezid', 'İşte') - .1, 'field', [[51, G(51, 22) + 2.4, 22], [46, G(46, 27) + 2.2, 27], 40], (t) => battle(t, { line: 1, hucum: 1, push: .8, bayezidH: 2 }), { weather: 'day' });
  sh(I('bayezid', 'Sağ') - .1, 'field', [[70, 8, -20], [30, 1, 20], 48], (t) => battle(t, { line: 1, hucum: 1, push: .8, flank: lin(t, I('bayezid', 'Sağ') - .3, I('bayezid', 'Sırp') + .5) }), { to: [[40, 8, -30], [0, 1, 20], 48], weather: 'day' });
  sh(I('bayezid', 'Sırp') - .1, 'field', [[-10, 24, -50], [-30, 0, 16], 48], (t) => battle(t, { line: 1, hucum: 1, push: .8, flank: 1, rout: lin(t, I('bayezid', 'Sırp') + .4, I('bayezid', 'Birkaç')) }), { weather: 'day' });
  sh(I('bayezid', 'Prens') - .1, 'field', [[-30, 2.4, -26], [-34, 1.7, -30], 40], (t) => battle(t, { lazarCap: 1, rout: 1 }), { to: [[-31, 2.4, -26.6], [-34, 1.8, -30], 36], weather: 'day' });
  sh(I('bayezid', 'Birkaç') - .1, 'field', [[0, 30, -120], [0, 2, 20], 50], (t) => battle(t, { line: 1, rout: lerpN(.55, 1, lin(t, I('bayezid', 'Birkaç'), I('suikast', 'Ama'))), win: 1 }), { to: [[0, 34, -130], [0, 2, 10], 50], weather: 'dusk' });
  // ---- suikast
  sh(I('suikast', 'Ama') - .1, 'field', [[mx - 5, my + 2.6, mz - 6], [mx, my + 2.2, mz], 42], (t) => battle(t, { murad: 1, guards: 1, fallen: 1 }), { to: [[mx - 3, my + 2.4, mz - 4], [mx, my + 2.2, mz], 40], weather: 'dusk' });
  sh(I('suikast', 'Milos') - .1, 'tent', [[TN + 2.4, 1.8, 2.6], [TN + .8, 1.5, -2.2], 46], (t) => tentScene(t, { milos: 'in', mExpr: 'focused', guardsT: 1 }), { to: [[TN + 2.0, 1.7, 1.0], [TN, 1.5, -2.2], 42] });
  sh(I('suikast', 'Sultanın', 2) - .1, 'tent', [[TN + 1.0, 1.6, 1.5], [TN + .9, 1.2, -2.1], 42], (t) => tentScene(t, { milos: 'kneel', mExpr: 'neutral', guardsT: 1 }));
  sh(I('suikast', 'hançeri') - .1, 'tent', [[TN + .9, 1.6, 1.1], [TN + .9, 1.35, -2.1], 40], (t) => tentScene(t, { milos: 'stab', stab: lin(t, I('suikast', 'hançeri'), I('suikast', 'sapladı') + .2), mExpr: 'surprised', guardsT: 1 }));
  sh(I('suikast', 'Muhafızlar') - .1, 'tent', [[TN + 2.4, 1.8, 1.4], [TN, 1.4, -2.2], 46], (t) => tentScene(t, { milos: 'held', mExpr: 'worried', guardsT: 2 }));
  sh(I('suikast', 'Sultan', 2) - .1, 'field', [[TENT[0] + 10, G(...TENT) + 4, TENT[1] - 18], [TENT[0], G(...TENT) + 3, TENT[1]], 46], (t) => battle(t, { camp: 1, mourn: 1 }), { to: [[TENT[0] + 14, G(...TENT) + 8, TENT[1] - 26], [TENT[0], G(...TENT) + 3, TENT[1]], 48], weather: 'dusk' });
  // ---- sonra
  sh(I('sonra', 'Bayezid') - .1, 'field', [[mx - 4, my + 2.6, mz - 5], [mx, my + 2.2, mz], 40], (t) => battle(t, { bayezidS: 1, guards: 1 }), { to: [[mx - 3, my + 2.5, mz - 4], [mx, my + 2.2, mz], 38], weather: 'dusk' });
  sh(I('sonra', 'Kosova') - .1, 'map', mapCam([23.5, 42.2], 7.5), (t) => mapDraw(t, { regions: [{ pts: OTT, color: '#c8282e', a: .35 }, { pts: SRB, color: '#c8282e', a: .35 * ramp(t, I('sonra', 'Kosova'), I('sonra', 'Sultan')) }, { pts: ANA, color: '#c8282e', a: .35 }], show: ['Edirne', 'İstanbul', 'Sofya', 'Priştine', 'Belgrad', 'Kruşevats', 'Bursa'], pulse: 'Priştine' }));
  sh(I('sonra', 'Sultan') - .1, 'turbe', [[TB + 22, 6, 30], [TB, 4, 0], 46], (t) => {}, { to: [[TB + 12, 4, 20], [TB, 4.5, 0], 44], weather: 'day' });
  sh(I('sonra', 'Naaşı') - .1, 'map', mapCam([27.5, 41.2], 7), (t) => mapDraw(t, { regions: [{ pts: OTT, color: '#c8282e', a: .35 }, { pts: ANA, color: '#c8282e', a: .35 }], routes: [{ pts: ['Priştine', 'Sofya', 'Edirne', 'Bursa'], p: ramp(t, I('sonra', 'Naaşı'), I('final', 'Yani') - .3) }], show: ['Priştine', 'Sofya', 'Edirne', 'Bursa', 'İstanbul'], pulse: 'Bursa' }));
  // ---- final
  sh(I('final', 'Yani') - .1, 'field', [[64, 3, 0], [50, 2, 20], 42], (t) => battle(t, { line: 1, bayezidH: 1 }), { to: [[60, 3, -4], [46, 2, 20], 42], weather: 'dusk' });
  sh(I('final', 'hançerdi') - .4, 'tent', [[TN + .9, 1.6, 1.1], [TN + .9, 1.35, -2.1], 40], (t) => tentScene(t, { milos: 'stab', stab: 1, mExpr: 'surprised' }));
  sh(I('final', 'Sence') - .1, 'turbe', [[TB - 20, 3, 22], [TB, 4, 0], 46], (t) => {}, { to: [[TB - 14, 3, 16], [TB, 4.5, 0], 44], weather: 'dusk' });
  sh(I('final', 'Yorumlarda') - .1, 'turbe', [[TB + 8, 3, 18], [TB, 5, 0], 46], (t) => {}, { to: [[TB + 30, 30, 60], [TB, 3, 0], 50], weather: 'dusk', end: 1 });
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
  cp.kick(W.in('hucum', 'duvar') + .03, .7); cp.kick(W.in('suikast', 'hançeri') + .03, .8);
  return cp;
}

// ---------------------------------------------------------------- PER-SET ACTION
const hideAll = () => { Object.values(cast).forEach(c => c.hide()); dyn.ott.show(false); dyn.srb.show(false); dyn.march.show(false); dyn.kh.visible = false; dyn.sh.visible = false; dyn.horseB.visible = false; dyn.horseM.visible = false; };
let CTX, T0, tint = [1, 1, 1], LIT = -1, SHADE = '#e6e1f4';
const bl = (t, seed, ...sw) => blinkAt(t, seed, sw, FPS);
function put(c, x, y, z, p, scale = 1) { const cam = CTX.cam; c.show(); c.place(x, y, z, cam, tint, scale); c.draw({ lit: LIT, shade: SHADE, blink: bl(T0, (x * 7 + z * 3) & 15), ...p }); c.castFrom(dyn.key.position); }
const M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), E4 = new THREE.Euler();
const yawTo = (dx, dz) => Math.atan2(-dz, dx);
function horseAt(mesh, i, x, z, yaw, t, gal) { const y = G(x, z), b = gal ? Math.abs(Math.sin(t * 9 + i)) * .18 : 0; Q4.setFromEuler(E4.set(0, yaw, 0, 'YXZ')); M4.compose(V(x, y + b, z), Q4, V(.9, .9, .9)); mesh.setMatrixAt(i, M4); return y + b; }
function clearRest(mesh, from, n) { for (let i = from; i < n; i++) { M4.makeScale(0, 0, 0); mesh.setMatrixAt(i, M4); } mesh.instanceMatrix.needsUpdate = true; mesh.visible = from > 0; }

// Kosova field. o: { line, camps, camp, serb (Serbian army waiting), hero, hucum (0..1 Serbian knights charge onto the Ottoman left), push (0..1 left wing pushed back),
//   arrows, flank (0..1 Bayezid's riders sweep in from the east), rout (0..1 Serbs flee north), win, fallen (banners/bodies on the ground),
//   murad (1 calm, 2 worried), guards, bayezidH (1 on horse, 2 shouting), bayezidS (proclaimed sultan), lazarCap, archHero, mourn }
function battle(t, o) {
  const R = rng(5), push = S(o.push || 0), rout = o.rout || 0;
  let k = 0;
  // ---- Ottoman line: archers z≈12, janissaries centre z≈20, wings of foot soldiers at x<-20 (Yakub) and x>20 (Bayezid, partly mounted)
  if (o.line || o.win) {
    for (let q = 0; q < 70; q++) { const x = (q - 34.5) * 1.6 + (R() - .5) * .3, z = 12 + (R() - .5) * .5; if (x < -20 && push > .3) continue; dyn.ott.set(k++, x, G(x, z), z, { v: 2 + (q % 2) }); }
    for (let r = 0; r < 4; r++) for (let q = 0; q < 22; q++) { const x = (q - 10.5) * 1.5 + (R() - .5) * .3, z = 18 + r * 1.6; dyn.ott.set(k++, x, G(x, z), z, { v: q % 9 === 0 ? 4 : r % 2 }); }
    for (let r = 0; r < 4; r++) for (let q = 0; q < 24; q++) { let x = -22 - q * 1.6 + (R() - .5) * .4, z = 18 + r * 1.6 + (R() - .5) * .4; z += push * (10 + R() * 12); x += push * (R() - .5) * 6; dyn.ott.set(k++, x, G(x, z), z, { v: q % 8 === 0 ? 4 : r % 2, flip: push > .5 && R() < .5 ? -1 : 1 }); }
    if (!o.flank) for (let r = 0; r < 3; r++) for (let q = 0; q < 24; q++) { const x = 22 + q * 1.6 + (R() - .5) * .4, z = 18 + r * 1.6; dyn.ott.set(k++, x, G(x, z), z, { v: q % 8 === 0 ? 4 : r % 2 }); }
  }
  if (o.camp || o.mourn) for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI + Math.PI, rr = 9 + (i % 3) * 1.6, x = TENT[0] + Math.cos(a) * rr, z = TENT[1] - 6 + Math.sin(a) * rr * .6; dyn.ott.set(k++, x, G(x, z), z, { v: i % 2 }); }
  if (o.guards) { const [tx, tz] = [TENT[0] + 6, TENT[1] - 10]; for (let i = 0; i < 10; i++) { const x = tx - 6 + i * 1.6, z = tz + 3.5; dyn.ott.set(k++, x, G(x, z), z, { v: i % 2 }); } }
  dyn.ott.hideFrom(k); dyn.ott.commit(); dyn.ott.show(k > 0); dyn.ott.mat.color.setRGB(...tint); dyn.ott.update(t);
  // ---- Serbs: foot soldiers and knights to the north; the knights charge the Ottoman left
  let c = 0, h = 0; const R2 = rng(9);
  if (o.serb || o.line || rout || o.hucum) {
    const hc = S(Math.min(1, o.hucum || 0));
    for (let r = 0; r < 3; r++) for (let q = 0; q < 34; q++) {
      const i = r * 34 + q; let x = (q - 16.5) * 2.4 + (R2() - .5) * .5, z = -42 - r * 3.2, yaw = yawTo(0, 1), gal = false;
      if (hc > 0 && q < 20) { const tx = -48 + q * 1.3, tz = 14 - r * 3; x = lerpN(x, tx, hc); z = lerpN(z, tz + push * 10, hc); yaw = yawTo(tx - (q - 16.5) * 2.4, 56); gal = hc < 1 || push > 0 && push < 1; }
      if (rout) { x += rout * (R2() - .5) * 30; z = lerpN(z, -90 - R2() * 40, S(rout)); yaw = yawTo(0, -1); gal = true; }
      const y = horseAt(dyn.kh, h++, x, z, yaw, t, gal);
      if (o.hero && r === 0 && q === 17) { dyn.heroK = [x, y, z]; continue; }
      dyn.srb.set(c++, x, y + .78, z, { v: i % 4, s: .86, flip: rout ? -1 : 1 });
    }
    if (!rout) for (let r = 0; r < 3; r++) for (let q = 0; q < 40; q++) { const x = (q - 19.5) * 1.9 + (R2() - .5) * .4, z = -54 - r * 1.7; dyn.srb.set(c++, x, G(x, z), z, { v: 4 - (q % 2) * 2 }); }
    else for (let i = 0; i < 80; i++) { const x = -60 + R2() * 120, z = -56 - rout * (20 + R2() * 40); dyn.srb.set(c++, x, G(x, z), z, { v: 4 - (i % 2) * 2, flip: -1 }); }
  }
  if (o.lazarCap) for (let i = 0; i < 20; i++) { const x = -40 + R2() * 14, z = -36 - R2() * 10; dyn.srb.set(c++, x, G(x, z), z, { v: i % 4, flip: -1 }); }
  clearRest(dyn.kh, h, dyn.kN);
  dyn.srb.hideFrom(c); dyn.srb.commit(); dyn.srb.show(c > 0); dyn.srb.mat.color.setRGB(...tint); dyn.srb.update(t); dyn.srb.u.uBob.value = rout || (o.hucum > 0 && o.hucum < 1) ? .12 : .05;
  // ---- Bayezid's riders sweeping in from the east
  let s = 0;
  if (o.flank != null || o.bayezidH) {
    const f = S(o.flank || 0);
    for (let r = 0; r < 3; r++) for (let q = 0; q < 28; q++) { const x0 = 30 + q * 1.9, z0 = 24 + r * 3; const x = lerpN(x0, -30 + q * 1.2, f), z = lerpN(z0, -12 + r * 3 - q * .5, f) - (rout ? rout * 20 : 0); if (o.bayezidH && Math.hypot(x - 46, z - 27) < 7) continue; horseAt(dyn.sh, s++, x, z, f > 0 ? yawTo(-1, -.6) : yawTo(0, -1), t, f > 0 && f < 1 || rout > 0); }
  }
  clearRest(dyn.sh, s, dyn.sN);
  // ---- characters
  if (o.hero && dyn.heroK) { const [x, y, z] = dyn.heroK; put(cast.sov2, x, y + .78, z, { expr: 'smug', look: .2, propR: 'spear', armR: [40, 40], armL: [30, 60] }, .86); }
  if (o.murad) { const x = TENT[0] + 6, z = TENT[1] - 10, y = G(x, z); dyn.horseM.visible = true; dyn.horseM.position.set(x + 2.2, y, z + .6); dyn.horseM.rotation.set(0, yawTo(0, -1), 0); dyn.horseM.scale.setScalar(.9);
    put(cast.murad, x, y, z, { expr: o.murad === 2 ? 'worried' : 'proud', look: -.3, armR: o.murad === 2 ? [60, 30] : [30, 60], armL: [20, 70], mouth: o.murad === 2 ? .3 * Math.abs(Math.sin(t * 8)) : 0 });
    put(cast.pasa, x - 1.6, y, z + .4, { expr: o.murad === 2 ? 'worried' : 'smile', look: .6, armR: [30, 40], armL: [20, 60] }); }
  if (o.bayezidS) { const x = TENT[0] + 6, z = TENT[1] - 10, y = G(x, z);
    put(cast.bayezid, x, y, z, { expr: 'focused', look: -.2, armR: [30, 60], armL: [20, 70] }); put(cast.pasa, x - 1.6, y, z + .4, { expr: 'worried', look: .6, armR: [60, 40], armL: [20, 60] }); put(cast.yen2, x + 1.6, y, z + .4, { expr: 'focused', look: -.5, propR: 'banner', armR: [40, 40], bannerColor: '#c8282e', bannerMark: '#f2e6c8', wave: t * 4 }); }
  if (o.bayezidH) { const x = 46, z = 27, y = G(x, z); dyn.horseB.visible = true; dyn.horseB.position.set(x, y, z); dyn.horseB.rotation.set(0, yawTo(-.5, -1), 0); dyn.horseB.scale.setScalar(.9);
    put(cast.bayezid, x, y + .78, z, { expr: o.bayezidH === 2 ? 'angry' : 'focused', look: -.4, propR: 'sword', armR: o.bayezidH === 2 ? [150, -20] : [50, 30], armL: [30, 60], mouth: o.bayezidH === 2 ? .5 + .4 * Math.sin(t * 11) : 0 }, .86); }
  if (o.lazarCap) { const x = -34, z = -30, y = G(x, z);
    put(cast.lazar, x, y, z, { expr: 'worried', look: .4, armR: [10, 10], armL: [10, 10], lean: 6 });
    put(cast.yen1, x - 1.5, G(x - 1.5, z + .6), z + .6, { expr: 'angry', look: .6, propR: 'spear', armR: [40, 40] }); put(cast.yen2, x + 1.5, G(x + 1.5, z + .6), z + .6, { expr: 'focused', look: -.6, propR: 'spear', armR: [40, 40] }); }
  if (o.archHero) { put(cast.okcu, 0, G(0, 12), 12, { expr: 'focused', look: -.6, armR: [120, 10], armL: [90, 80] }); put(cast.yen2, 1.4, G(1.4, 18), 18, { expr: 'smug', look: -.5, propR: 'spear', armR: [40, 40] }); }
  if (o.fallen) { for (let i = 0; i < 6; i++) { const x = -6 + i * 2.4, z = -30 + (i % 2) * 1.4; put(i % 2 ? cast.soylu : cast.sov2, x, G(x, z), z, { expr: 'worried', look: .2, armR: [10, 10], armL: [10, 10], lean: 80 + i * 3 }); if (i > 1) break; } }
  // ---- arrows and dust
  dyn.arrows.wisps = o.arrows ? [0, 1, 2, 3].map(j => ({ n: 120, size: .5, alpha: .9, speed: .5, seed: j, on: () => true, fade: () => 1,
    path: (u, tt, k2) => { const x0 = -50 + ((k2 * 37 + j * 13) % 60), z0 = 12, z1 = -4 - ((k2 * 7) % 20), x1 = x0 - 4 + ((k2 * 11) % 6); return [lerpN(x0, x1, u), G(x0, z0) + 1.6 + Math.sin(Math.PI * u) * 9 - u * 1.2, lerpN(z0, z1, u)]; } })) : [];
  dyn.dust.wisps = ((o.hucum > 0 && o.hucum < 1) || (o.flank > 0 && o.flank < 1) || (rout > 0 && rout < 1)) ? [{ n: 180, size: 3, alpha: .25, speed: .2, seed: 3, on: () => true, fade: () => 1, path: (u, tt, k2) => { const x = (o.flank ? -20 : -50) + ((k2 * 37) % 70), z = -30 + ((k2 * 17) % 50); return [x + Math.sin(k2) * 3, G(x, z) + .5 + u * 2.5, z]; } }] : [];
}
function yolScene(t, o) {
  const x0 = X.yol, yh = dyn.yh, R = rng(13); let k = 0;
  const off = (o.walk || 0) * (o.fast ? 2.4 : 1.4);
  for (let i = 0; i < 240; i++) { const lane = i % 4 - 1.5, row = Math.floor(i / 4), x = ((row * 1.6 + off) % 200) - 100, z = lane * 1.1 + (R() - .5) * .2; dyn.march.set(k++, x0 + x, yh(x, z), z, { v: row % 9 === 0 ? 3 : i % 3 }); }
  dyn.march.hideFrom(k); dyn.march.commit(); dyn.march.show(true); dyn.march.mat.color.setRGB(...tint); dyn.march.update(t); dyn.march.u.uBob.value = o.fast ? .1 : .06;
  if (o.sultan) { const x = 2, z = 3.2, y = yh(x, z); dyn.horseB.visible = true; dyn.horseB.position.set(x0 + x, y + Math.abs(Math.sin(t * 5)) * .06, z); dyn.horseB.rotation.set(0, 0, 0); dyn.horseB.scale.setScalar(.9);
    put(cast.bayezid, x0 + x, y + .78, z, { expr: 'focused', look: .4, armR: [80, 40], armL: [30, 60] }, .86); }
}
function tentScene(t, o) {
  const x0 = X.tent; LIT = 1; SHADE = '#e4e8d8';
  const rim = { color: '#ffb860', a: .4 };
  const st = o.stab || 0, hit = st > .55;
  put(cast.murad, x0 + .4 - (hit ? .15 : 0), 0, -2.4, { expr: o.mExpr, look: o.milos ? .5 : .3, lookY: o.milos === 'kneel' ? .3 : -.1, armR: o.talk ? [30, 60] : hit ? [70, 50] : [20, 20], armL: hit ? [60, 60] : [22, 70], mouth: o.talk ? flap(CTX.env, t) || .3 * Math.abs(Math.sin(t * 9)) : (hit ? .5 : 0), lean: hit ? -8 * S(lin(st, .55, 1)) : 0, rim });
  if (o.sons) { put(cast.bayezid, x0 - 1.4, 0, -1.8, { expr: o.sons === 2 ? 'smug' : 'focused', look: .6, armR: [20, 20], armL: [20, 20], rim }); put(cast.yakub, x0 + 2.2, 0, -1.8, { expr: o.sons === 2 ? 'smile' : 'neutral', look: -.6, armR: [20, 20], armL: [20, 20], rim }); }
  if (o.milos) {
    const m = o.milos, kneel = m === 'kneel', stab = m === 'stab', held = m === 'held';
    const mx = x0 + (m === 'in' ? 1.9 : 1.35), mz = m === 'in' ? -1.7 : -1.9;
    put(cast.milos, mx, kneel ? -.55 : 0, mz, { expr: stab ? 'angry' : held ? 'angry' : kneel ? 'neutral' : 'focused', look: -.6, lookY: kneel ? .3 : 0, lean: kneel ? 18 : stab ? -14 * S(lin(st, 0, .6)) : held ? 10 : 0,
      armR: stab ? [lerpN(20, 120, S(lin(st, 0, .5))), lerpN(20, -10, S(lin(st, .45, .7)))] : held ? [40, 20] : [10, 10], armL: [10, 10], propR: stab || (held) ? 'sword' : undefined, mouth: stab ? .4 : 0, rim });
    if (o.guardsT) { const gx = o.guardsT === 2 ? .6 : 1.6; put(cast.yen1, x0 + 1.35 + gx, 0, -1.6, { expr: o.guardsT === 2 ? 'angry' : 'focused', look: -.7, propR: 'spear', armR: o.guardsT === 2 ? [80, 30] : [40, 40], rim }); put(cast.yen2, x0 + 1.35 - (o.guardsT === 2 ? .2 : -2.4), 0, -1.0, { expr: o.guardsT === 2 ? 'angry' : 'focused', look: -.6, propR: 'spear', armR: [40, 40], rim }); }
  }
}
function hallScene(t, o) {
  const x0 = X.hall; LIT = -1; SHADE = '#ece0d0';
  const rim = { color: '#fff0d0', a: .3 };
  put(cast.lazarSit, x0, .92, -7.5, { expr: o.sExpr || 'neutral', look: 0, lookY: -.1, armR: o.talk ? [60 + 20 * Math.sin(t * 3), 30] : [30, 70], armL: [30, 70], mouth: o.talk ? flap(CTX.env, t) || .3 * Math.abs(Math.sin(t * 9)) : 0, rim });
  const e = o.nobles;
  put(cast.soylu, x0 - 1.6, .5, -5.9, { expr: e === 'angry' ? 'angry' : 'proud', look: .9, armR: e === 'angry' ? [120, -10] : [20, 20], armL: [20, 20], mouth: e === 'angry' ? .4 + .3 * Math.sin(t * 10) : 0, rim });
  put(cast.soylu2, x0 + 1.7, .5, -5.9, { expr: e === 'angry' ? 'angry' : 'smug', look: -.9, armL: [20, 20], armR: e === 'angry' ? [110, -10] : [20, 20], rim });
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
  dyn.field.visible = where === 'field'; dyn.yol.visible = where === 'yol'; dyn.turbe.visible = where === 'turbe';
  dyn.tent.g.visible = where === 'tent'; dyn.hall.g.visible = where === 'hall'; dyn.map.g3.visible = where === 'map';
  const outdoor = ['field', 'yol', 'turbe'].includes(where);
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
    g.strokeText('KOSOVA', w / 2, h * .42); g.fillText('KOSOVA', w / 2, h * .42);
    g.font = `700 ${Math.round(h * .07)}px Georgia, serif`; g.lineWidth = h * .012; g.strokeText('1389', w / 2, h * .58); g.fillStyle = '#e8b23e'; g.fillText('1389', w / 2, h * .58);
    g.restore();
  }
  if (dyn.endA > 0) {
    g.save(); g.globalAlpha = dyn.endA; g.textAlign = 'center'; g.font = `800 ${Math.round(h * .06)}px Georgia, serif`; g.lineWidth = h * .01; g.strokeStyle = '#2a1424'; g.fillStyle = '#f6e7c4';
    g.strokeText('Abone ol, sıradaki hikâyeyi kaçırma!', w / 2, h * .2); g.fillText('Abone ol, sıradaki hikâyeyi kaçırma!', w / 2, h * .2); g.restore();
  }
}

// Mohaç 1526 — uzun video (16:9, yumurta stili). Kanuni'nin ordusu Mohaç Ovası'nda Macar şövalyelerini iki saatte yener.
// Sets (each its own place on x, shown one at a time):
//   field  x≈0     the plain: Ottomans south (z > 0, facing -z) with the chained cannons, Hungarians north (z < 0), ridge at z≈60
//   bridge x=400   the Drava: a pontoon bridge built, crossed, then broken
//   tent   x=800   Süleyman's tent (kit)        throne x=1200  Layoş's throne room (kit)
//   map    x=1600  parchment map (kit)          fish   x=2000  the analogy: a fisherman reeling in
//   stream x=2400  the flooded creek where the king falls
// Timing: every shot starts on a word of the voice (W.in(section, word)), so the video follows the real narration.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { woodTex, painted, flat, rng } from '/engine/src/paint.js';
import { Toon, flap, blinkAt } from '/engine/src/toon.js';
import { CamPath } from '/engine/src/camera.js';
import { glow, Smoke } from '/engine/src/fx.js';
import { V, HDR, S, ramp, lin, lerpN, sstep, wordTimes, shadows, Crowd, ranks, horseGeo, cannonGeo, terrain, skyDome, clouds, Rain, waterMat,
  tent, tentInterior, throneRoom, ParchmentMap, CITIES } from '/kit/kit.js';

export const NAME = 'mohac';
export const FPS = 30;
export let DUR = 60;
export const CUES = [];

let W, cast = {}, dyn = {}, SHOTS = [];
const X = { field: 0, bridge: 400, tent: 800, throne: 1200, map: 1600, fish: 2000, stream: 2400 };

// ---------------------------------------------------------------- FIELD TERRAIN
function H(x, z) {
  let y = .35 * Math.sin(x * .031 + 1) * Math.cos(z * .043) + .2 * Math.sin(x * .11 + z * .07);
  y += 9 * sstep(38, 80, z) * (1 + .15 * Math.sin(x * .05));                 // the ridge behind the Ottomans
  y -= 2.4 * Math.exp(-(((x + 95) / 3.2) ** 2));                              // the creek west of the field
  y -= 3 * sstep(130, 150, x);                                               // down to the Danube
  return y;
}
const G = (x, z) => Math.max(H(x, z), -1.2);

const LOOK = {
  kanuni: { hat: 'kavuk', beard: '#4a3020', beardLen: .32, mustache: '#4a3020', body: 'robe', cloth: '#2f7a5a', trim: '#e8b23e', sash: '#c23a40', height: 1.82 },
  ibrahim: { hat: 'sarik-big', beard: '#2a2020', beardLen: .26, mustache: '#2a2020', body: 'robe', cloth: '#2f5aa8', trim: '#e8b23e', height: 1.74, headW: 268 },
  layos: { hat: 'tac', hair: '#e0b860', body: 'robe', cloth: '#a82432', trim: '#e8b23e', height: 1.64, headW: 258, headH: 250 },
  soylu1: { hat: 'sapka', hatColor: '#2a3a6a', beard: '#7a5a3a', beardLen: .55, cloth: '#5a3a7a', trim: '#c8a040', height: 1.72 },
  soylu2: { hat: 'sapka', hatColor: '#6a2a2a', plume: '#e8d070', mustache: '#3a2a24', cloth: '#2f6a5a', buttons: '#e8b23e', height: 1.66, headW: 286 },
  sovalye: { hat: 'migfer', cloth: '#a4adc0', clothDark: '#5a6274', trim: '#c8282e', height: 1.76 },
  yen1: { hat: 'bork', cloth: '#2f5aa8', buttons: '#e8b23e', mustache: '#3a2a24', height: 1.7 },
  rum1: { hat: 'sarik', cloth: '#b8323a', sash: '#e8b23e', mustache: '#4a3020', beard: '#4a3020', beardLen: .3, height: 1.7, headW: 280 },
  haberci: { hat: 'sarik', cloth: '#3a7a5a', sash: '#c23a40', mustache: '#2a2020', height: 1.68 },
  balikci: { hair: '#5a3a24', cloth: '#e0a040', mustache: '#5a3a24', height: 1.72 },
};
const layosSit = { ...LOOK.layos, body: 'sit' };

// ---------------------------------------------------------------- BUILD
function buildField(scene) {
  const g = new THREE.Group(); scene.add(g); dyn.field = g;
  const mud = new THREE.Color('#7a6a4a'), grass = new THREE.Color('#6f9a4a'), dark = new THREE.Color('#4f7a3a'), R = rng(3);
  dyn.ground = terrain(g, { w: 700, d: 420, seg: [260, 160], at: [0, 20], h: H, color: (c, x, z, y) => {
    const m = sstep(-50, 20, -Math.abs(z - 0) + 30) * .5 + .25 * (Math.sin(x * .2) * Math.sin(z * .23) * .5 + .5);
    c.copy(grass).lerp(dark, .35 * (Math.sin(x * .07 + z * .05) * .5 + .5)).lerp(mud, Math.min(.8, m)); if (y < -1) c.lerp(new THREE.Color('#5a5040'), .6);
  } });
  // water: the Danube (east), the creek (west) and puddles all over the middle of the plain
  dyn.waterM = waterMat('#7a90b8', [60, 30]);
  const dan = new THREE.Mesh(new THREE.PlaneGeometry(200, 420), dyn.waterM); dan.rotation.x = -Math.PI / 2; dan.position.set(240, -1.6, 20); dan.userData.ground = true; g.add(dan);
  const cr = new THREE.Mesh(new THREE.PlaneGeometry(5, 420), dyn.waterM); cr.rotation.x = -Math.PI / 2; cr.position.set(-95, -1.2, 20); cr.userData.ground = true; g.add(cr);
  const pm = new THREE.MeshLambertMaterial({ color: '#8a9cc0' }), pg = [];
  for (let i = 0; i < 90; i++) { const x = -70 + R() * 140, z = -34 + R() * 46, r = 1 + R() * 3.5; const c = new THREE.CircleGeometry(r, 18); c.scale(1, .6 + R() * .5, 1); c.rotateX(-Math.PI / 2); c.translate(x, G(x, z) + .05, z); pg.push(c); }
  const pud = new THREE.Mesh(mergeGeometries(pg), pm); pud.userData.ground = true; pud.receiveShadow = true; g.add(pud); dyn.puddleM = pm;
  // trees along the edges, low-poly
  const tg = [], tc = [];
  for (let i = 0; i < 140; i++) {
    const side = R() < .5, x = side ? -110 + R() * 30 : 95 + R() * 40, z = -110 + R() * 200, s = 2 + R() * 2.5;
    const cone = new THREE.IcosahedronGeometry(s, 0); cone.scale(1, 1.25, 1); cone.translate(x, G(x, z) + s * 1.4, z); tg.push(cone);
    const tr = new THREE.CylinderGeometry(.25, .35, s * 1.2, 5); tr.translate(x, G(x, z) + s * .5, z); tc.push(tr);
  }
  const trees = new THREE.Mesh(mergeGeometries(tg), flat('#4f7a44', { flatShading: true })); g.add(trees);
  g.add(new THREE.Mesh(mergeGeometries(tc), flat('#5a3a2a')));
  // Ottoman camp on the ridge: tents and banners; Süleyman's red-gold tent in the middle
  for (let i = 0; i < 16; i++) { const x = -60 + i * 8 + (R() - .5) * 3, z = 76 + R() * 10; const t = tent({ r: 2.2 + R(), a: i % 3 ? '#e8e0c8' : '#2f7a5a', b: i % 3 ? '#c8282e' : '#f2e6c8', flag: i % 2 === 0 }); t.position.set(x, G(x, z), z); t.rotation.y = Math.PI + (R() - .5) * .4; g.add(t); }
  const st = tent({ r: 4.2, h: 3, roof: 3.2, a: '#c8282e', b: '#e8b23e' }); st.position.set(4, G(4, 72), 72); st.rotation.y = Math.PI; g.add(st);
  // cannons: a line along x at z = 26, facing north (-z), chained to each other
  dyn.cannonX = []; for (let x = -42; x <= 42; x += 2.6) dyn.cannonX.push(x);
  const cg = cannonGeo(), cm = new THREE.MeshLambertMaterial({ vertexColors: true });
  dyn.cannons = new THREE.InstancedMesh(cg, cm, dyn.cannonX.length); dyn.cannons.castShadow = true; dyn.cannons.receiveShadow = true;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.PI / 2);
  dyn.cannonX.forEach((x, i) => { M.compose(V(x, G(x, 26), 26), Q, V(1, 1, 1)); dyn.cannons.setMatrixAt(i, M); }); g.add(dyn.cannons);
  const chainG = [];
  for (let i = 0; i + 1 < dyn.cannonX.length; i++) {
    const a = dyn.cannonX[i] + .45, b = dyn.cannonX[i + 1] - .45, n = 7;
    for (let k = 0; k <= n; k++) { const u = k / n, x = lerpN(a, b, u), y = G(x, 26.3) + .55 - .32 * Math.sin(Math.PI * u); const l = new THREE.TorusGeometry(.09, .03, 5, 10); if (k % 2) l.rotateY(Math.PI / 2); l.rotateZ(Math.PI / 2); l.translate(x, y, 26.3); chainG.push(l); }
  }
  dyn.chains = new THREE.Mesh(mergeGeometries(chainG), flat('#3a3a44')); dyn.chains.castShadow = true; g.add(dyn.chains);
  dyn.muzzle = dyn.cannonX.map(x => V(x, G(x, 26) + .86, 24.2));
  dyn.flashes = dyn.muzzle.map(p => { const s = glow(scene, p.toArray(), '#ffd080', 3.2, 1); s.visible = false; return s; });
  // horses: knights' (armoured, red cloth) and a few Ottoman (for Süleyman on the ridge); instanced
  dyn.horseN = 96;
  dyn.horses = new THREE.InstancedMesh(horseGeo({ coat: '#a87a54', cloth: '#c83a40', armour: '#d4dae4' }), new THREE.MeshLambertMaterial({ vertexColors: true }), dyn.horseN);
  dyn.horses.castShadow = true; dyn.horses.frustumCulled = false; g.add(dyn.horses);
  dyn.horse1 = new THREE.Mesh(horseGeo({ coat: '#e8e0d8', cloth: '#a82432', armour: '#e8e0d8' }), new THREE.MeshLambertMaterial({ vertexColors: true })); dyn.horse1.castShadow = true; scene.add(dyn.horse1);
  shadows(g); dan.receiveShadow = true;
}
function buildBridge(scene) {
  const g = new THREE.Group(); g.position.x = X.bridge; scene.add(g); dyn.bridge = g;
  const bh = (x, z) => -1.6 + 3.2 * sstep(13, 20, Math.abs(z)) + .3 * Math.sin(x * .2 + z * .1);
  dyn.bh = bh;
  terrain(g, { w: 240, d: 160, seg: [120, 100], at: [0, 0], h: bh, color: (c, x, z, y) => c.set(y < -.6 ? '#8a7a5a' : '#6f9a4a').lerp(new THREE.Color('#4f7a3a'), .3 * (Math.sin(x * .1 + z * .13) * .5 + .5)) });
  const w = new THREE.Mesh(new THREE.PlaneGeometry(240, 34), waterMat('#6a8ac0', [50, 8], 5)); w.rotation.x = -Math.PI / 2; w.position.y = -.3; w.userData.ground = true; w.receiveShadow = true; g.add(w); dyn.riverW = w;
  dyn.boatZ = []; for (let z = -14; z <= 14.01; z += 2.55) dyn.boatZ.push(z);
  const hullG = new THREE.CylinderGeometry(.9, .9, 4.6, 12, 1, false, 0, Math.PI); hullG.rotateZ(Math.PI / 2); hullG.rotateX(Math.PI); hullG.scale(1, .55, 1);
  const hullM = painted(woodTex({ base: '#6a4428', rep: [2, 1] })), deckM = painted(woodTex({ base: '#b88a52', rep: [1, 4], vertical: true }));
  dyn.boats = dyn.boatZ.map(z => { const b = new THREE.Mesh(hullG, hullM); b.rotation.y = Math.PI / 2; b.position.set(0, -.25, z); g.add(b); return b; });
  dyn.planks = dyn.boatZ.map(z => { const p = new THREE.Mesh(new THREE.BoxGeometry(3.6, .14, 2.6), deckM); p.position.set(0, .42, z); g.add(p); return p; });
  dyn.rails = dyn.boatZ.map(z => { const r = new THREE.Group(); for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(.08, .08, 2.6), flat('#5a3a24')); m.position.set(s * 1.7, 1.2, 0); r.add(m); const p = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .8, 5), flat('#5a3a24')); p.position.set(s * 1.7, .8, 0); r.add(p); } r.position.set(0, 0, z); g.add(r); return r; });
  const R = rng(11), tg = [];
  for (let i = 0; i < 80; i++) { const x = -110 + R() * 220, z = (R() < .5 ? -1 : 1) * (24 + R() * 50), s = 2 + R() * 2.5; const c = new THREE.IcosahedronGeometry(s, 0); c.scale(1, 1.3, 1); c.translate(x, bh(x, z) + s * 1.4, z); tg.push(c); }
  g.add(new THREE.Mesh(mergeGeometries(tg), flat('#4f7a44', { flatShading: true })));
  shadows(g);
}
function buildFish(scene) {
  const g = new THREE.Group(); g.position.x = X.fish; scene.add(g); dyn.fish = g;
  terrain(g, { w: 80, d: 60, seg: [60, 50], at: [0, 0], h: (x, z) => z < -2 ? -.6 : .1 * Math.sin(x * .3), color: (c, x, z, y) => c.set(y < -.3 ? '#7a6a4a' : '#7aa84e') });
  const w = new THREE.Mesh(new THREE.PlaneGeometry(80, 30), waterMat('#5a8ad0', [16, 6], 7)); w.rotation.x = -Math.PI / 2; w.position.set(0, -.3, -17); w.userData.ground = true; g.add(w);
  dyn.rod = new THREE.Mesh(new THREE.CylinderGeometry(.02, .035, 3, 6), flat('#7a5030')); g.add(dyn.rod);
  dyn.line = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, 1, 4), new THREE.MeshBasicMaterial({ color: '#f4f4f4' })); g.add(dyn.line);
  const fg = new THREE.SphereGeometry(.3, 14, 10); fg.scale(1.6, .8, .6); const tail = new THREE.ConeGeometry(.22, .4, 4); tail.rotateZ(Math.PI / 2); tail.translate(-.6, 0, 0);
  dyn.fishM = new THREE.Mesh(mergeGeometries([fg, tail]), flat('#f0903a')); g.add(dyn.fishM);
  const sun = new THREE.DirectionalLight('#fff0d0', 2.2); sun.position.set(X.fish - 10, 14, 10); sun.target.position.set(X.fish, 0, -2); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10 }); g.add(sun); g.add(sun.target); g.add(new THREE.HemisphereLight('#cfe4ff', '#6a7a4a', 2));
  shadows(g);
}
function buildStream(scene) {
  const g = new THREE.Group(); g.position.x = X.stream; scene.add(g); dyn.stream = g;
  const sh = (x, z) => .2 * Math.sin(x * .2) - 2.6 * (1 - sstep(2.2, 4.5, Math.abs(z)));
  dyn.sh = sh;
  terrain(g, { w: 120, d: 80, seg: [120, 90], at: [0, 0], h: sh, color: (c, x, z, y) => c.set(y < -1 ? '#6a5a40' : '#5f8a44').lerp(new THREE.Color('#7a6a4a'), .4 * (Math.sin(x * .3 + z) * .5 + .5)) });
  const w = new THREE.Mesh(new THREE.PlaneGeometry(120, 6), waterMat('#7088b0', [30, 2], 9)); w.rotation.x = -Math.PI / 2; w.position.y = -1.5; w.userData.ground = true; g.add(w); dyn.streamW = w;
  dyn.crown = new THREE.Group();
  const band = new THREE.Mesh(new THREE.CylinderGeometry(.22, .2, .14, 16, 1, true), flat('#f0c048', { side: THREE.DoubleSide })); dyn.crown.add(band);
  for (let k = 0; k < 6; k++) { const s = new THREE.Mesh(new THREE.ConeGeometry(.05, .16, 4), flat('#f0c048')); const a = k / 6 * 6.283; s.position.set(Math.cos(a) * .21, .14, Math.sin(a) * .21); dyn.crown.add(s); }
  g.add(dyn.crown);
  const R = rng(19), tg = [];
  for (let i = 0; i < 60; i++) { const x = -55 + R() * 110, z = (R() < .5 ? -1 : 1) * (7 + R() * 30), s = 1.6 + R() * 2.4; const c = new THREE.IcosahedronGeometry(s, 0); c.scale(1, 1.3, 1); c.translate(x, sh(x, z) + s * 1.3, z); tg.push(c); }
  g.add(new THREE.Mesh(mergeGeometries(tg), flat('#4a6e40', { flatShading: true })));
  shadows(g);
}

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  const sections = await (await fetch('/stories/mohac/voice/sections.json')).json();
  W = wordTimes(ctx.words, sections);
  DUR = Math.ceil((ctx.words[ctx.words.length - 1].end + 1.2) * FPS) / FPS;
  const { scene } = ctx;
  scene.background = new THREE.Color('#9aa0b0');
  scene.fog = new THREE.Fog('#9aa0b0', 70, 330);
  dyn.skyO = skyDome(scene, 'overcast', 380); dyn.skyD = skyDome(scene, 'dusk', 380); dyn.skyB = skyDome(scene, 'day', 380);
  dyn.cloudsO = clouds(scene, { r: 340, n: 30, y: [60, 140], color: '#c8ccd8', opacity: .85 });
  dyn.sun = new THREE.Mesh(new THREE.CircleGeometry(14, 40), new THREE.MeshBasicMaterial({ color: HDR(2.6, 1.7, 1.0), fog: false })); dyn.sun.position.set(-300, 30, 120); dyn.sun.lookAt(0, 0, 0); scene.add(dyn.sun);
  dyn.hemi = new THREE.HemisphereLight('#d4dcf0', '#5a5a48', 2.2); scene.add(dyn.hemi);
  dyn.key = new THREE.DirectionalLight('#eef0ff', 1.8); dyn.key.castShadow = true;
  dyn.key.shadow.mapSize.set(2048, 2048); Object.assign(dyn.key.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 200 });
  dyn.key.shadow.bias = -.0008; dyn.key.shadow.normalBias = .04; dyn.key.shadow.radius = 4; scene.add(dyn.key); scene.add(dyn.key.target);
  buildField(scene); buildBridge(scene); buildFish(scene); buildStream(scene);
  dyn.tent = tentInterior(scene, X.tent);
  dyn.throne = throneRoom(scene, X.throne);
  // an empty treasure chest in the throne room
  const chest = new THREE.Group(); const cm = painted(woodTex({ base: '#7a4a2a' }));
  const box = new THREE.Mesh(new THREE.BoxGeometry(1.4, .8, .9), cm); box.position.y = .4; chest.add(box);
  const inside = new THREE.Mesh(new THREE.PlaneGeometry(1.3, .8), flat('#2a1a14')); inside.rotation.x = -Math.PI / 2; inside.position.y = .79; chest.add(inside);
  dyn.lid = new THREE.Mesh(new THREE.BoxGeometry(1.44, .12, .94), cm); dyn.lid.geometry.translate(0, 0, .47); dyn.lid.position.set(0, .82, -.45); chest.add(dyn.lid);
  for (const x of [-.55, .55]) { const b = new THREE.Mesh(new THREE.BoxGeometry(.08, .82, .94), flat('#c8a040')); b.position.set(x, .41, 0); chest.add(b); }
  chest.position.set(X.throne + 3.2, 0, -3.6); chest.rotation.y = -.5; scene.add(chest); shadows(chest); dyn.throne.g.add(chest); chest.position.set(3.2, 0, -3.6);
  dyn.map = new ParchmentMap(scene, X.map);
  // rain + smoke + cannon flashes
  dyn.rain = new Rain(scene, { n: 4000, box: [46, 26, 46], speed: 26, slant: .3 });
  dyn.smoke = new Smoke(scene, { color: '#d8d4dc', maxPoints: 9000, H: ctx.H });
  dyn.smoke.wisps = dyn.muzzle.map((p, i) => ({ n: 60, size: 2.4, alpha: .5, speed: .07, seed: i, on: t => t > dyn.fireT && t < dyn.fireEnd,
    fade: t => sstep(dyn.fireT, dyn.fireT + .3, t) * (1 - sstep(dyn.fireEnd - 2, dyn.fireEnd, t)),
    path: (u, t, k) => { const a = (k * 2.39) % 6.283; return [p.x + Math.sin(a) * u * 4 + u * 3, p.y + u * 3.5, p.z - u * 9 - Math.cos(a) * u * 2]; } }));
  dyn.splash = new Smoke(scene, { color: '#e8f0ff', maxPoints: 400, H: ctx.H, additive: true });
  // cast + crowds
  for (const [k, l] of Object.entries(LOOK)) cast[k] = new Toon(l, scene);
  cast.layosSit = new Toon(layosSit, scene); cast.sov2 = new Toon({ ...LOOK.sovalye, trim: '#f2e6c8', height: 1.7 }, scene); cast.yen2 = new Toon({ ...LOOK.yen1, cloth: '#b8323a', headW: 270 }, scene);
  const P = (o) => ({ pose: { expr: 'focused', look: -.4, ...o } });
  dyn.ott = new Crowd(scene, [
    { look: LOOK.yen1, ...P({ propR: 'musket', armR: [60, 40], armL: [40, 90] }) },
    { look: { ...LOOK.yen1, cloth: '#b8323a' }, ...P({ propR: 'musket', armR: [60, 40], armL: [40, 90] }) },
    { look: LOOK.rum1, ...P({ propR: 'spear', armR: [30, 60] }) },
    { look: { ...LOOK.rum1, cloth: '#3a7a5a', sash: '#c23a40' }, ...P({ propR: 'spear', armR: [30, 60], expr: 'angry' }) },
    { look: { ...LOOK.rum1, cloth: '#c8a040', sash: '#b8323a' }, ...P({ propR: 'banner', armR: [40, 40], bannerColor: '#c8282e', bannerMark: '#f2e6c8' }) },
  ], 700, { bob: .04, bobSpeed: 8 });
  dyn.hun = new Crowd(scene, [
    { look: LOOK.sovalye, ...P({ propR: 'spear', armR: [40, 40], look: .4 }) },
    { look: { ...LOOK.sovalye, trim: '#f2e6c8', hatColor: '#c4ccd8' }, ...P({ propR: 'sword', armR: [120, -30], look: .4, expr: 'angry' }) },
    { look: { ...LOOK.sovalye, trim: '#2f7a5a' }, ...P({ propR: 'banner', armR: [40, 40], bannerColor: '#c8282e', look: .4 }) },
    { look: { hat: 'kask', hatColor: '#b4bccc', cloth: '#6a5a8a', mustache: '#5a3a24', height: 1.66 }, ...P({ propR: 'spear', armR: [30, 60], look: .4 }) },
    { look: { hat: 'sapka', hatColor: '#3a3a5a', cloth: '#8a3a3a', beard: '#7a5a3a', beardLen: .4, height: 1.7 }, ...P({ propR: 'spear', armR: [30, 60], look: .4 }) },
  ], 520, { bob: .05, bobSpeed: 10 });
  dyn.march = new Crowd(scene, [
    { look: LOOK.yen1, ...P({ propR: 'musket', armR: [20, 10], armL: [10, 10] }) },
    { look: { ...LOOK.yen1, cloth: '#b8323a' }, ...P({ propR: 'musket', armR: [20, 10], armL: [10, 10] }) },
    { look: LOOK.rum1, ...P({ propR: 'spear', armR: [30, 60] }) },
    { look: { ...LOOK.rum1, cloth: '#c8a040' }, ...P({ propR: 'banner', armR: [40, 40], bannerColor: '#c8282e', bannerMark: '#f2e6c8' }) },
  ], 260, { bob: .06, bobSpeed: 9 });
  buildShots();
  dyn.cam = cameraPath();
  if (new URLSearchParams(location.search).has('debug')) console.error('SHOTS ' + SHOTS.map(s => s.t.toFixed(1) + ':' + s.where).join(' ') + ' DUR ' + DUR);
  // sound cues
  const cue = (t, type, extra = {}) => CUES.push({ t: +t.toFixed(3), type, ...extra });
  SHOTS.forEach((s, i) => { if (i && s.where !== SHOTS[i - 1].where) cue(s.t - .08, 'whoosh'); });
  cue(W.in('giris', 'sürmedi.'), 'boom'); cue(W.in('savas', 'ateşlendi.'), 'cannons'); cue(W.in('savas', 'patladı.'), 'muskets');
  cue(W.in('savas', 'hücuma'), 'gallop', { dur: W.in('savas', 'belirdi.') - W.in('savas', 'hücuma') }); cue(W.in('yol', 'yıkıldı.'), 'crash');
  cue(W.in('layos', 'suya'), 'splash'); cue(W.in('giris', 'Hazırsan'), 'title');
}

// ---------------------------------------------------------------- SHOTS
// each: { t, where, weather, cam: [pos, look, fov], to?: [pos, look, fov] (glide over the shot), act(t, k) }
function sh(t, where, cam, act, opt = {}) { SHOTS.push({ t, where, cam, act, ...opt }); }
const OTT_Z = 26;
function buildShots() {
  const I = W.in, F = X.field;
  const kan = [4, G(4, 64), 64], kanP = V(...kan);
  // ---- giris
  sh(0, 'field', [[2.2, 2.3, 28.6], [-1, .8, 8], 46], (t) => { army(t, { fire: 1, retreat: 1, knightsZ: -2 + t * 1.6, charge: 1 }); }, { to: [[2.0, 2.0, 28.2], [-1, .9, 8], 40], weather: 'rain' });
  sh(I('giris', 'Ama') - .1, 'map', mapCam([19, 47], 5.5), (t) => mapDraw(t, { regions: [{ pts: HUN, color: '#c8282e', a: 1 - ramp(t, I('giris', 'silindi') - .2, I('giris', 'silindi') + .8) }], show: ['Budin', 'Viyana', 'Mohaç', 'Belgrad'] }));
  sh(I('giris', 'genç') - .1, 'stream', [[X.stream - 3, .4, 5.5], [X.stream, -1.2, 0], 44], (t) => crownFloat(t, I('giris', 'genç') - .1), { to: [[X.stream - 1.5, .2, 4.8], [X.stream + 1.5, -1.3, 0], 40], weather: 'rain' });
  sh(I('giris', 'Yıl') - .1, 'field', [[-80, 40, -90], [0, 0, 0], 50], (t) => army(t, {}), { to: [[-40, 32, -100], [0, 0, 0], 48], weather: 'rain' });
  sh(I('giris', 'Bataklığa') - .1, 'field', [[-12, .6, -24], [-14, .6, -32], 44], (t) => army(t, { knightsZ: -30, stuck: 1 }), { to: [[-11, .9, -23], [-14, .8, -32], 40], weather: 'rain' });
  sh(I('giris', 'zincirlerle') - .1, 'field', [[-8, 1.0, 23.8], [4, .7, 26.3], 42], (t) => army(t, {}), { to: [[-4, 1.0, 23.8], [8, .7, 26.3], 42], weather: 'rain' });
  sh(I('giris', 'bilerek') - .1, 'field', [[20, 14, -14], [0, 0, 18], 50], (t) => army(t, { retreat: lin(t, I('giris', 'bilerek'), I('giris', 'kazanan')) }), { weather: 'rain' });
  sh(I('giris', 'kazanan') - .1, 'tent', [[X.tent - .2, 1.9, 1.6], [X.tent - .9, 1.9, -2.4], 40], (t) => tentScene(t, { kExpr: 'focused', iShow: false }), { to: [[X.tent - .5, 2.0, .8], [X.tent - 1.0, 2.0, -2.4], 36] });
  sh(I('giris', 'Hazırsan') - .1, 'field', [[0, 24, 100], [0, 0, 12], 50], (t) => army(t, {}), { to: [[0, 28, 104], [0, 0, 8], 50], weather: 'rain', title: 1 });
  // ---- kanuni
  sh(I('kanuni', 'Önce') - .1, 'tent', [[X.tent + 2.6, 1.7, 2.6], [X.tent - .5, 1.6, -2.2], 46], (t) => tentScene(t, { kExpr: 'proud', iShow: false }), { to: [[X.tent + 1.4, 1.8, 1.4], [X.tent - .9, 1.9, -2.4], 40] });
  sh(I('kanuni', 'Biz') - .1, 'tent', [[X.tent - .9, 2.0, .2], [X.tent - 1.0, 2.0, -2.4], 34], (t) => tentScene(t, { kExpr: 'smile', iShow: false }));
  sh(I('kanuni', 'Babası') - .1, 'tent', [[X.tent, 1.3, 2.5], [X.tent, .7, -1.2], 48], (t) => tentScene(t, { kExpr: 'focused', iShow: false, gold: 1 }), { to: [[X.tent, 1.6, 1.5], [X.tent, .6, -1.2], 44] });
  sh(I('kanuni', 'Yanında') - .1, 'tent', [[X.tent + .3, 1.8, 2.8], [X.tent, 1.7, -2.3], 46], (t) => tentScene(t, { kExpr: 'smile', iExpr: 'smile', iShow: true }), { to: [[X.tent + .6, 1.9, 1.8], [X.tent + .4, 1.8, -2.3], 42] });
  sh(I('kanuni', 'Bakın,') - .1, 'map', mapCam([24, 43], 7.5), (t) => mapDraw(t, { routes: [{ pts: ['İstanbul', 'Edirne', 'Sofya', 'Belgrad'], p: ramp(t, I('kanuni', 'Belgrad\'ı') - 1, I('kanuni', 'Belgrad\'ı') + .8) }], pulse: t > I('kanuni', 'Rodos\'u') - .2 ? 'Rodos' : t > I('kanuni', 'Belgrad\'ı') ? 'Belgrad' : null }));
  sh(I('kanuni', 'Avrupa\'nın') - .1, 'map', mapCam([19.5, 46.5], 4.6), (t) => mapDraw(t, { routes: [{ pts: ['İstanbul', 'Edirne', 'Sofya', 'Belgrad'], p: 1 }], pulse: t > I('kanuni', 'Macaristan\'dı.') - .3 ? 'Budin' : null, regions: [{ pts: HUN, color: '#c8282e', a: .35 * ramp(t, I('kanuni', 'Macaristan\'dı.') - .3, I('kanuni', 'Macaristan\'dı.') + .4) }] }), { to: mapCam([19.5, 46.8], 3.6) });
  // ---- macar
  const TH = X.throne;
  sh(I('macar', 'Karşı') - .1, 'throne', [[TH, 3.2, 9], [TH, 1.6, -7.4], 44], (t) => throneScene(t, {}), { to: [[TH, 2.4, 2], [TH, 1.6, -7.4], 40] });
  sh(I('macar', 'Macaristan\'ın') - .1, 'throne', [[TH + .4, 2.0, -4.2], [TH, 1.9, -7.5], 38], (t) => throneScene(t, { lExpr: 'worried' }));
  sh(I('macar', 'Ülkesi') - .1, 'throne', [[TH - 2.8, 1.8, -.6], [TH + .6, 1.4, -4.6], 44], (t) => throneScene(t, { argue: 1 }), { to: [[TH - 2.2, 1.8, -1.4], [TH + .6, 1.4, -4.6], 40] });
  sh(I('macar', 'hazine') - .1, 'throne', [[TH + 4.6, 2.0, -1.6], [TH + 3.2, .5, -3.6], 40], (t) => throneScene(t, { argue: 1, lid: ramp(t, I('macar', 'hazine') - .2, I('macar', 'hazine') + .5) }));
  sh(I('macar', 'Layoş', 2) - .1, 'throne', [[TH + 1.2, 1.6, -4.2], [TH, 1.5, -7.5], 38], (t) => throneScene(t, { lExpr: 'focused', letter: 1, messenger: lin(t, I('macar', 'elçiler') - .2, I('macar', 'gelen')) }));
  sh(I('macar', 'gelen') - .1, 'field', [[30, 2.2, -68], [24, 1, -80], 44], (t) => army(t, { few: 1 }), { weather: 'cloudy' });
  sh(I('macar', 'Herkes') - .1, 'throne', [[TH - 1.8, 1.7, -3.6], [TH, 1.5, -7.5], 40], (t) => throneScene(t, { lExpr: 'worried', nobles: 0 }));
  sh(I('macar', 'Yani') - .1, 'throne', [[TH, 1.6, -5.2], [TH, 1.5, -7.6], 36], (t) => throneScene(t, { lExpr: 'worried', nobles: 0, alone: 1 }), { to: [[TH, 5, 9], [TH, 1.4, -7.6], 44] });
  // ---- yol
  sh(I('yol', 'Bin') - .1, 'map', mapCam([23.5, 44], 8), (t) => mapDraw(t, { routes: [{ pts: ['İstanbul', 'Edirne', 'Sofya', 'Belgrad', 'Ösek'], p: ramp(t, I('yol', 'Bin') + .3, I('yol', 'Drava') - .2) }] }), { to: mapCam([20, 45.4], 5) });
  const BX = X.bridge;
  sh(I('yol', 'Drava') - .1, 'bridge', [[BX - 24, 6.5, 25], [BX, -.2, 0], 46], (t) => bridgeScene(t, { built: 0 }), { to: [[BX - 16, 5, 20], [BX, -.2, 0], 44], weather: 'day' });
  sh(I('yol', 'Osmanlı', 2) - .1, 'bridge', [[BX + 18, 7, 14], [BX, 0, -2], 46], (t) => bridgeScene(t, { built: ramp(t, I('yol', 'Osmanlı', 2), I('yol', 'Ordu') - .3) }), { to: [[BX + 14, 6, 6], [BX, 0, -2], 44], weather: 'day' });
  sh(I('yol', 'Ordu') - .1, 'bridge', [[BX - 9, 2.4, 24], [BX, 1.2, 8], 48], (t) => bridgeScene(t, { built: 1, cross: lin(t, I('yol', 'Ordu') - .5, I('yol', 'ardından') + .2) }), { weather: 'day' });
  sh(I('yol', 'ardından') - .1, 'bridge', [[BX + 30, 9, 26], [BX, 0, 0], 46], (t) => bridgeScene(t, { built: 1, cross: 1, broken: ramp(t, I('yol', 'yıkıldı.') - .4, I('yol', 'Yani') + .3) }), { weather: 'day' });
  sh(I('yol', 'Yani') - .1, 'bridge', [[BX - 2, 3.4, 43], [BX, 2.9, 37.4], 40], (t) => bridgeScene(t, { built: 1, cross: 1, broken: 1, hero: 1 }), { to: [[BX - 1.4, 3.3, 42], [BX, 3.0, 37.4], 36], weather: 'day' });
  // ---- ova
  sh(I('ova', 'Ve') - .1, 'field', [[-42, 13, 38], [0, 0, -14], 50], (t) => army(t, {}), { to: [[-30, 15, 44], [0, 0, -14], 50], weather: 'rain' });
  sh(I('ova', 'Ama') - .1, 'field', [[-20, 3.5, -8], [-24, 0, -16], 46], (t) => army(t, {}), { to: [[-21, 2.6, -10], [-24, 0, -16], 44], weather: 'rain' });
  sh(I('ova', 'Macarların') - .1, 'field', [[-1.5, 2.4, -26.5], [0, 2.0, -34], 38], (t) => army(t, { hero: 1 }), { to: [[-.8, 2.3, -27.6], [0, 2.1, -34], 34], weather: 'rain' });
  sh(I('ova', 'Düz', 2) - .1, 'field', [[40, 3, -22], [0, 1.5, -36], 46], (t) => army(t, { knightsZ: -36 + 10 * lin(t, I('ova', 'Düz', 2), I('ova', 'Ama', 2)) }), { weather: 'rain' });
  sh(I('ova', 'Ama', 2) - .1, 'field', [[-12, .6, -24], [-14, .6, -32], 42], (t) => army(t, { knightsZ: -30, stuck: ramp(t, I('ova', 'Ama', 2), I('ova', 'Osmanlı') - .5) }), { weather: 'rain' });
  sh(I('ova', 'Osmanlı') - .1, 'field', [[kan[0] - 3.4, kan[1] + 2.4, kan[2] - 3.6], [kan[0], kan[1] + 1.4, kan[2]], 40], (t) => army(t, { kanuni: 1 }), { to: [[kan[0] - 2.6, kan[1] + 2.0, kan[2] - 2.6], [kan[0], kan[1] + 1.6, kan[2]], 38], weather: 'rain' });
  // ---- plan
  sh(I('plan', 'Peki') - .1, 'field', [[0, 70, 12], [0, 0, 8], 52], (t) => army(t, {}), { to: [[0, 58, 22], [0, 0, 14], 50], weather: 'rain' });
  sh(I('plan', 'Ordunun') - .1, 'field', [[6, 1.9, 10.6], [3, 1.5, 16], 44], (t) => army(t, {}), { to: [[2, 1.9, 10.6], [-1, 1.5, 16], 44], weather: 'rain' });
  sh(I('plan', 'Yüzlerce') - .1, 'field', [[-30, 1.4, 22.5], [-10, .8, 26], 44], (t) => army(t, { chainGlow: 1 }), { to: [[-8, 1.4, 22.5], [10, .8, 26], 44], weather: 'rain' });
  sh(I('plan', 'Topların') - .1, 'field', [[2.4, 2.0, 27.6], [0, 1.7, 31.5], 40], (t) => army(t, {}), { to: [[1.4, 2.0, 27.8], [-1, 1.7, 31.5], 38], weather: 'rain' });
  sh(I('plan', 'Plan', 2) - .1, 'field', [[0, 34, -26], [0, 0, 14], 50], (t) => army(t, { retreat: ramp(t, I('plan', 'Öndeki') - .2, I('plan', 'Tıpkı') - .3), knightsZ: -36 + 30 * lin(t, I('plan', 'Öndeki'), I('plan', 'Tıpkı') - .3) }), { weather: 'rain' });
  sh(I('plan', 'Tıpkı') - .1, 'fish', [[X.fish + 3.4, 1.6, 4.6], [X.fish - .5, .8, -3], 44], (t) => fishScene(t, I('plan', 'Tıpkı') - .1, I('plan', 'Şövalyeler', 2) - .1), { weather: 'none' });
  sh(I('plan', 'Şövalyeler', 2) - .1, 'field', [[0, 34, -26], [0, 0, 14], 50], (t) => army(t, { retreat: 1, knightsZ: -6 + 14 * lin(t, I('plan', 'Şövalyeler', 2), I('plan', 'geleceklerdi.') + .5) }), { to: [[0, 26, -10], [0, 0, 18], 50], weather: 'rain' });
  // ---- savas
  sh(I('savas', 'Yirmi') - .1, 'field', [[12, 1.2, -18], [0, 1.4, -34], 44], (t) => army(t, { knightsZ: -36 + 6 * ramp(t, I('savas', 'Yirmi'), I('savas', 'Ön') - .2), charge: lin(t, I('savas', 'hücuma') - .3, I('savas', 'hücuma') + .4) }), { weather: 'rain' });
  sh(I('savas', 'Ön') - .1, 'field', [[34, 8, 0], [0, 1, 16], 46], (t) => army(t, { knightsZ: -30 + 22 * lin(t, I('savas', 'Ön'), I('savas', 'Şövalyeler', 1)), charge: 1, retreat: ramp(t, I('savas', 'Ön'), I('savas', 'Şövalyeler', 1)) * .5 }), { weather: 'rain' });
  sh(I('savas', 'Şövalyeler', 1) - .1, 'field', [[3.2, 2.8, -3.5], [0, 2.3, -10], 40], (t) => army(t, { knightsZ: -8 + 8 * lin(t, I('savas', 'Şövalyeler', 1), I('savas', 'Tam') - .1), charge: 1, retreat: .5, hero: 1, shout: 1 }), { weather: 'rain' });
  sh(I('savas', 'Tam') - .1, 'field', [[0, 40, -12], [0, 0, 16], 50], (t) => army(t, { knightsZ: 0 + 6 * lin(t, I('savas', 'Tam'), I('savas', 'Ve', 1) + .4), charge: 1, retreat: lerpN(.5, 1, ramp(t, I('savas', 'iki', 1) - .3, I('savas', 'açıldı.') + .3)) }), { weather: 'rain' });
  sh(I('savas', 'Ve', 1) - .1, 'field', [[2, 2.6, 10], [0, 1, 26], 46], (t) => army(t, { knightsZ: 6, charge: .4, retreat: 1 }), { to: [[1.6, 2.4, 12], [0, 1, 26], 42], weather: 'rain' });
  sh(I('savas', 'Toplar') - .1, 'field', [[-38, 2.4, 28.5], [-10, 1, 21], 46], (t) => army(t, { knightsZ: 6, retreat: 1, fire: 1 }), { weather: 'rain' });
  sh(I('savas', 'Arkasından') - .1, 'field', [[8, 2.0, 37.5], [0, 1.6, 30], 44], (t) => army(t, { knightsZ: 6, retreat: 1, fire: 1, muskets: 1 }), { weather: 'rain' });
  sh(I('savas', 'Duman') - .1, 'field', [[-50, 20, -20], [0, 2, 16], 50], (t) => army(t, { knightsZ: 6, retreat: 1, fire: 1, stuck: 1 }), { to: [[-56, 24, -14], [0, 2, 16], 50], weather: 'rain' });
  sh(I('savas', 'Çamura') - .1, 'field', [[-6, .8, 13], [-4, 1, 5], 44], (t) => army(t, { knightsZ: 6, retreat: 1, fire: 1, stuck: 1 }), { weather: 'rain' });
  sh(I('savas', 'Ve', 2) - .1, 'field', [[kan[0] + 4, kan[1] + 3.5, kan[2] - 6], [0, 0, 10], 48], (t) => army(t, { knightsZ: 6, retreat: 1, stuck: 1, kanuni: 1, fire: 1 }), { to: [[kan[0] + 6, kan[1] + 6, kan[2] - 4], [0, 0, 6], 48], weather: 'rain' });
  // ---- layos
  const SX = X.stream;
  sh(I('layos', 'Peki') - .1, 'field', [[-14, 7, -48], [-28, 1, -70], 50], (t) => army(t, { gone: 1, flee: lin(t, I('layos', 'Peki'), I('layos', 'Yolu') + .2) }), { weather: 'rain' });
  sh(I('layos', 'Yolu') - .1, 'stream', [[SX + 7, 1.8, 4], [SX, .2, -7], 46], (t) => streamScene(t, { ride: lin(t, I('layos', 'Yolu'), I('layos', 'Atı') + .2) }), { weather: 'rain' });
  sh(I('layos', 'Atı') - .1, 'stream', [[SX + 5, .4, 3.5], [SX, -.4, -3.2], 44], (t) => streamScene(t, { ride: 1, slip: lin(t, I('layos', 'kaydı'), I('layos', 'suya') + .1) }), { weather: 'rain' });
  sh(I('layos', 'Üstündeki') - .1, 'stream', [[SX - 3, .4, 5.5], [SX, -1.2, 0], 42], (t) => crownFloat(t, I('layos', 'Üstündeki') - .1, 1), { to: [[SX - 1, .3, 4.8], [SX + 2.5, -1.3, 0], 40], weather: 'rain' });
  sh(I('layos', 'Haber') - .1, 'tent', [[X.tent + 2.2, 1.8, 2.2], [X.tent - .6, 1.6, -2.2], 44], (t) => tentScene(t, { kExpr: 'neutral', messenger: 1, iShow: true }));
  sh(I('layos', 'Ona') - .1, 'tent', [[X.tent - .9, 1.75, .4], [X.tent - 1.0, 1.65, -2.4], 38], (t) => tentScene(t, { kExpr: 'worried', talk: 1, iShow: false }), { to: [[X.tent - .95, 1.75, -.1], [X.tent - 1.0, 1.65, -2.4], 34] });
  // ---- sonra
  sh(I('sonra', 'Mohaç\'tan') - .1, 'map', mapCam([19, 46.8], 3.6), (t) => mapDraw(t, { routes: [{ pts: ['Mohaç', 'Budin'], p: ramp(t, I('sonra', 'Mohaç\'tan') + .3, I('sonra', 'girdi.')) }], pulse: t > I('sonra', 'girdi.') - .3 ? 'Budin' : null }));
  sh(I('sonra', 'Krallık') - .1, 'map', mapCam([19, 47], 5.5), (t) => mapDraw(t, { routes: [{ pts: ['Mohaç', 'Budin'], p: 1 }], regions: [{ pts: HUN_E, color: '#2f7a5a', a: .45 * ramp(t, I('sonra', 'ikiye') - .2, I('sonra', 'ikiye') + .5) }, { pts: HUN_W, color: '#c8a040', a: .45 * ramp(t, I('sonra', 'ikiye') - .2, I('sonra', 'ikiye') + .5) }] }));
  sh(I('sonra', 'Bu') - .1, 'field', [[16, 4, -34], [0, 1.2, -8], 48], (t) => army(t, { gone: 1, march: I('sonra', 'Bu') }), { to: [[14, 5, -40], [0, 1.2, -12], 48], weather: 'dusk' });
  sh(I('sonra', 'Üç') - .1, 'map', mapCam([17.5, 47.8], 4), (t) => mapDraw(t, { routes: [{ pts: ['Mohaç', 'Budin', 'Viyana'], p: lerpN(.5, 1, ramp(t, I('sonra', 'Üç'), I('sonra', 'Viyana') + .3)) }], pulse: t > I('sonra', 'Viyana') - .2 ? 'Viyana' : null }));
  // ---- final
  sh(I('final', 'Yani') - .1, 'field', [[kan[0] - 6, kan[1] + 2.6, kan[2] - 7], [kan[0], kan[1] + 1.4, kan[2]], 44], (t) => army(t, { kanuni: 1, gone: 1 }), { to: [[kan[0] - 4, kan[1] + 2.2, kan[2] - 4.6], [kan[0], kan[1] + 1.6, kan[2]], 40], weather: 'dusk' });
  sh(I('final', 'Sence') - .1, 'field', [[kan[0] - 2.4, kan[1] + 2.0, kan[2] - 2.6], [kan[0], kan[1] + 1.7, kan[2]], 36], (t) => army(t, { kanuni: 1, gone: 1, kExpr: 'smile' }), { weather: 'dusk' });
  sh(I('final', 'Yorumlarda') - .1, 'field', [[kan[0] - 4, kan[1] + 2.2, kan[2] - 5], [kan[0] - 30, kan[1] - 4, kan[2] - 60], 46], (t) => army(t, { kanuni: 1, gone: 1, kExpr: 'proud' }), { to: [[kan[0] - 2, kan[1] + 30, kan[2] + 10], [kan[0] - 10, 0, kan[2] - 50], 50], weather: 'dusk', end: 1 });
  SHOTS.sort((a, b) => a.t - b.t);
}
const HUN = [[16.1, 48.3], [17.2, 48.9], [19.5, 48.6], [22.2, 48.5], [23.2, 47.8], [22.5, 46.5], [21.5, 45.6], [19.6, 45.2], [18.6, 45.5], [17.2, 45.9], [16.1, 46.7]];
const HUN_W = [[16.1, 48.3], [17.2, 48.9], [19.0, 48.7], [19.2, 47.5], [18.7, 46.0], [18.6, 45.5], [17.2, 45.9], [16.1, 46.7]];
const HUN_E = [[19.0, 48.7], [19.5, 48.6], [22.2, 48.5], [23.2, 47.8], [22.5, 46.5], [21.5, 45.6], [19.6, 45.2], [18.6, 45.5], [18.7, 46.0], [19.2, 47.5]];
function mapCam(lonlat, h) { const p = dyn.map.world(lonlat); return [[p.x, h, p.z + h * .55], [p.x, 0, p.z - h * .05], 44]; }

function cameraPath() {
  const keys = [];
  SHOTS.forEach((s, i) => {
    const t1 = i + 1 < SHOTS.length ? SHOTS[i + 1].t : DUR, len = t1 - s.t;
    keys.push({ t: Math.max(0, s.t), move: i ? 'cut' : undefined, pos: s.cam[0], look: s.cam[1], fov: s.cam[2], creep: s.to ? 0 : .05, drift: s.to ? 0 : .08 });
    if (s.to) keys.push({ t: t1 - .05, dur: Math.max(.3, len - .15), pos: s.to[0], look: s.to[1], fov: s.to[2], creep: 0, drift: 0 });
  });
  const cp = new CamPath(keys, { fps: FPS });
  cp.kick(W.in('giris', 'sürmedi.') + .03, 1); cp.kick(W.in('savas', 'ateşlendi.') + .03, 1.2); cp.kick(W.in('savas', 'patladı.') + .03, .7); cp.kick(W.in('yol', 'yıkıldı.'), .6);
  return cp;
}

// ---------------------------------------------------------------- PER-SET ACTION
const hideAll = () => { Object.values(cast).forEach(c => c.hide()); dyn.ott.show(false); dyn.hun.show(false); dyn.march.show(false); dyn.horses.visible = false; dyn.horse1.visible = false; dyn.flashes.forEach(f => f.visible = false); dyn.crown.visible = false; };
let CTX, T0, tint = [1, 1, 1], LIT = -1, SHADE = '#e6e1f4';
const bl = (t, seed, ...sw) => blinkAt(t, seed, sw, FPS);
function put(c, x, y, z, p, scale = 1) { const cam = CTX.cam; c.show(); c.place(x, y, z, cam, tint, scale); c.draw({ lit: LIT, shade: SHADE, blink: bl(T0, (x * 7 + z * 3) & 15), ...p }); c.castFrom(dyn.key.position); }

// the field: armies, cannons, horses. o: { knightsZ, charge, retreat, fire, muskets, stuck, hero, shout, kanuni, few, gone, flee, march, chainGlow, kExpr }
function army(t, o) {
  const cam = CTX.cam;
  const kz = o.knightsZ ?? -36, gallop = o.charge ? 1 : 0;
  // Ottoman crowd: Rumeli front (z 13..20), janissaries behind the guns (z 30..36)
  let k = 0;
  if (!o.gone) {
    const rt = o.retreat || 0, R = rng(5);
    for (let r = 0; r < 5; r++) for (let q = 0; q < 46; q++) {
      const x0 = (q - 22.5) * 1.45 + (R() - .5) * .3, z0 = 13 + r * 1.5 + (R() - .5) * .3;
      const back = Math.min(rt * 2, 1) * 3, side = sstep(.5, 1, rt) * 34 * Math.sign(x0) * (1 + Math.abs(x0) / 40);
      const x = x0 + side, z = z0 + back;
      dyn.ott.set(k++, x, G(x, z), z, { v: R() < .12 ? 4 : R() < .5 ? 2 : 3, flip: side && Math.abs(side) > 1 ? -Math.sign(x0) : 1 });
    }
    for (let r = 0; r < 5; r++) for (let q = 0; q < 50; q++) { const x = (q - 24.5) * 1.3 + (R() - .5) * .3, z = 30.5 + r * 1.35 + (R() - .5) * .3; dyn.ott.set(k++, x, G(x, z), z, { v: R() < .5 ? 0 : 1 }); }
  }
  if (o.march) {                                                    // marching north-west into the dusk (after the battle)
    const R = rng(8);
    const tm = t - o.march; for (let r = 0; r < 24; r++) for (let q = 0; q < 6; q++) { const x = -4 + q * 1.3 + (R() - .5) * .3, z = 14 - r * 1.6 - tm * 1.3; dyn.ott.set(k++, x, G(x, z), z, { v: R() < .1 ? 4 : R() < .5 ? 0 : 1 }); }
  }
  dyn.ott.hideFrom(k); dyn.ott.commit(); dyn.ott.show(k > 0); dyn.ott.mat.color.setRGB(...tint); dyn.ott.update(t);
  // Hungarians: knights on horses (3 rows) + infantry behind
  let h = 0, c = 0; const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), R2 = rng(9);
  const placeHorse = (x, z, yaw, sink, rear, i) => {
    const y = G(x, z) - sink, gb = gallop ? Math.abs(Math.sin(t * 9 + i)) * .18 : 0;
    Q.setFromEuler(new THREE.Euler(0, yaw, rear, 'YXZ')); M.compose(V(x, y + gb, z), Q, V(.9, .9, .9)); dyn.horses.setMatrixAt(h++, M);
    return y + gb;
  };
  if (!o.gone) {
    const rows = o.few ? 1 : 3, cols = o.few ? 4 : 30;
    for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
      const i = r * cols + q; if (h >= dyn.horseN) break;
      let x = (q - (cols - 1) / 2) * 2.3 + (R2() - .5) * .8, z = kz - r * 3.2 + (R2() - .5) * (gallop ? 1.6 : .4);
      if (o.few) { x = 24 + (q - 1.5) * 2.4; z = -80 + t * 1.6 % 6; }
      const sink = (o.stuck || 0) * (.25 + .2 * R2()), rear = (o.stuck || 0) * (R2() - .3) * .35;
      const y = placeHorse(x, z, -Math.PI / 2, sink, rear, i);
      if (o.hero && r === 0 && q === 15) { dyn.heroK = [x, y, z]; continue; }
      dyn.hun.set(c++, x, y + .78, z, { v: R2() < .12 ? 2 : R2() < .5 ? 1 : 0, s: .86 });
    }
    if (!o.few) for (let r = 0; r < 4; r++) for (let q = 0; q < 50; q++) { const x = (q - 24.5) * 1.3 + (R2() - .5) * .3, z = Math.min(kz - 12, -46) - r * 1.4 + (R2() - .5) * .3; dyn.hun.set(c++, x, G(x, z), z, { v: R2() < .5 ? 3 : 4 }); }
  }
  // the king (white horse) with his guard: at the back; fleeing west in "layos"
  if (!o.few) {
    const f = o.flee || 0, x = -2 - f * 50, z = -64 - f * 10, y = G(x, z);
    dyn.horse1.visible = true; dyn.horse1.position.set(x, y + (f ? Math.abs(Math.sin(t * 9)) * .18 : 0), z); dyn.horse1.rotation.set(0, f ? Math.PI * .92 : -Math.PI / 2, 0); dyn.horse1.scale.setScalar(.9);
    put(cast.layos, x, dyn.horse1.position.y + .78, z, { expr: f ? 'worried' : 'focused', look: f ? -.6 : .3, armR: [40, 30], armL: [30, 60], sweat: f ? 1 : 0 }, .86);
    for (let gI = 0; gI < 3; gI++) { const gx = x + 2.6 + gI * 2.4 * (f ? .6 : 1), gz = z + (f ? 1.5 * gI : -1.5); const gy = placeHorse(gx, gz, f ? Math.PI * .92 : -Math.PI / 2, 0, 0, gI + 200); dyn.hun.set(c++, gx, gy + .78, gz, { v: gI === 1 ? 2 : 0, s: .86 }); }
  }
  for (let i = h; i < dyn.horseN; i++) { M.makeScale(0, 0, 0); dyn.horses.setMatrixAt(i, M); }
  dyn.horses.instanceMatrix.needsUpdate = true; dyn.horses.visible = h > 0;
  dyn.hun.hideFrom(c); dyn.hun.commit(); dyn.hun.show(c > 0); dyn.hun.mat.color.setRGB(...tint); dyn.hun.update(t); dyn.hun.u.uBob.value = gallop ? .12 : .04;
  // hero knight close-up card (on his horse)
  if (o.hero && dyn.heroK) { const [x, y, z] = dyn.heroK; put(cast.sovalye, x, y + .78, z, { expr: o.shout ? 'angry' : 'focused', mouth: o.shout ? .7 + .3 * Math.sin(t * 14) : 0, look: .2, propR: o.shout ? 'sword' : 'spear', armR: o.shout ? [150, -20] : [40, 40], armL: [30, 60] }, .86); }
  // Süleyman on the ridge with İbrahim and a janissary
  if (o.kanuni) {
    const [x, y, z] = [4, G(4, 64), 64];
    put(cast.kanuni, x, y, z, { expr: o.kExpr || 'focused', look: .2, lookY: -.2, armR: [20, 20], armL: [22, 70], propL: 'scroll' }, 1);
    put(cast.ibrahim, x + 1.5, G(x + 1.5, z + .8), z + .8, { expr: 'focused', look: -.4, armR: [20, 20], armL: [20, 20] });
    put(cast.yen1, x - 1.6, G(x - 1.6, z + .6), z + .6, { expr: 'focused', look: .4, propR: 'banner', armR: [40, 40], bannerColor: '#c8282e', bannerMark: '#f2e6c8', wave: t * 4 });
  }
  // cannon fire: all at once on "ateşlendi"; muskets after
  const fT = W.in('savas', 'ateşlendi.'), hook = W.in('giris', 'sürmedi.');
  const fireAt = t < W.sec('kanuni') ? hook : fT;
  dyn.fireT = fireAt - .05; dyn.fireEnd = fireAt + (fireAt === hook ? 5 : 14);
  if (o.fire) dyn.flashes.forEach((f, i) => { const d = t - fireAt - (i % 5) * .03; f.visible = d > 0 && d < .25; f.scale.setScalar(3.4 * (1 - d / .3)); });
  if (o.muskets) { const mt = W.in('savas', 'patladı.'); /* the janissaries' volley: flashes along their front rank */
    dyn.flashes.forEach((f, i) => { const d = t - mt - (i % 7) * .025; if (d > 0 && d < .18) { f.visible = true; f.position.set(dyn.cannonX[i] + .6, G(dyn.cannonX[i], 30.4) + 1.3, 30.2); f.scale.setScalar(1.3); } }); }
  else dyn.flashes.forEach((f, i) => f.position.copy(dyn.muzzle[i]));
  dyn.chains.material.emissive.set(o.chainGlow ? '#3a3020' : '#000000');
}
// the tent: Süleyman at the map table; İbrahim; a messenger
function tentScene(t, o) {
  const x0 = X.tent;
  LIT = 1; SHADE = '#ecdcd8';
  const rim = { color: '#ffb860', a: .4 };
  put(cast.kanuni, x0 - 1.0, 0, -2.4, { expr: o.kExpr, look: .3, lookY: o.gold ? -.6 : -.1, armR: o.talk ? [30, 60] : [20, 20], armL: [22, 70], propL: 'scroll', mouth: o.talk ? flap(CTX.env, t) || .3 * Math.abs(Math.sin(t * 9)) : 0, rim }, 1);
  if (o.iShow) put(cast.ibrahim, x0 + .5, 0, -2.2, { expr: o.iExpr || 'focused', look: -.5, armR: [20, 20], armL: [20, 20], rim });
  if (o.messenger) put(cast.haberci, x0 + 1.5, 0, -1.3, { expr: 'worried', look: -.8, armR: [60, 40], propR: 'letter', lean: 8, rim });
  dyn.tentGold = o.gold;
}
function throneScene(t, o) {
  const x0 = X.throne; LIT = -1; SHADE = '#e2e0f4';
  const rim = { color: '#fff0d0', a: .3 };
  put(cast.layosSit, x0, .92, -7.5, { expr: o.lExpr || 'neutral', look: o.argue ? .6 : 0, lookY: -.1, armR: o.letter ? [60, 30] : [30, 70], propR: o.letter ? 'letter' : undefined, armL: [30, 70], sweat: o.alone ? .8 : 0, rim });
  if (o.nobles !== 0) {
    const a = o.argue ? 1 : 0;
    put(cast.soylu1, x0 - 1.6, .5, -5.9, { expr: a ? 'angry' : 'neutral', look: .9, mouth: a ? .5 + .5 * Math.abs(Math.sin(t * 11)) : 0, armR: a ? [110 + 20 * Math.sin(t * 6), -10] : [20, 20], armL: [20, 20], rim });
    put(cast.soylu2, x0 + 1.7, .5, -5.9, { expr: a ? 'angry' : 'smug', look: -.9, mouth: a ? .5 + .5 * Math.abs(Math.sin(t * 12 + 1)) : 0, armL: a ? [110 + 20 * Math.sin(t * 7), -10] : [20, 20], armR: [20, 20], rim });
  }
  if (o.messenger != null && o.messenger > 0) { const m = o.messenger; put(cast.haberci, x0 + .8 - m * 1.2, 0, -4.4 + m * 12, { expr: 'focused', look: .8, armR: [60, 40], propR: 'letter', bob: Math.abs(Math.sin(t * 10)) * -8, rim }); }
  dyn.lid.rotation.x = -(o.lid || 0) * 1.6;
}
function bridgeScene(t, o) {
  const x0 = X.bridge, n = dyn.boatZ.length;
  dyn.boats.forEach((b, i) => {
    const on = (o.built ?? 1) * n > i;
    const br = Math.max(0, (o.broken || 0) * n * 1.2 - (n - 1 - i) * .6);
    b.visible = on; b.position.set(br * 5 + br * br * 2, -.25 - Math.min(br, 1) * .2, dyn.boatZ[i]); b.rotation.set(0, Math.PI / 2 + br * .4, br * .1);
    dyn.planks[i].visible = dyn.rails[i].visible = on && br < 1;
    dyn.planks[i].position.set(br * 2, .42 - br * 1.2, dyn.boatZ[i]); dyn.planks[i].rotation.set(br * .6, 0, br * .4);
    dyn.rails[i].position.set(br * 2, -br * 1.2, dyn.boatZ[i]); dyn.rails[i].rotation.copy(dyn.planks[i].rotation);
  });
  // the army: a column marching south -> north across the bridge, then gathered on the north bank
  let k = 0; const cr = o.cross || 0, R = rng(4);
  if (o.built >= 1) for (let i = 0; i < 180; i++) {
    const lane = (i % 3 - 1) * 1.0, s = -40 + (i / 3) * 1.3 + cr * 70 + (R() - .5) * .2;
    let x = lane, z = s, y;
    if (z > 26) { x = lane + ((i * 7) % 15 - 7) * 1.4; z = 24 + ((i * 13) % 9) * 1.2; }
    if (o.broken && Math.abs(z) < 17) continue;
    y = Math.abs(z) < 16.5 ? .5 : dyn.bh(x, z);
    dyn.march.set(k++, x0 + x, y, z, { v: i % 11 === 0 ? 3 : i % 5 === 0 ? 2 : i % 2 });
  }
  dyn.march.hideFrom(k); dyn.march.commit(); dyn.march.show(k > 0); dyn.march.update(t); dyn.march.mat.color.setRGB(...tint);
  if (o.hero) { put(cast.yen1, x0 - .3, dyn.bh(0, 37.4), 37.4, { expr: 'focused', look: -.2, lookY: .1, propR: 'musket', armR: [60, 40], armL: [40, 90] }); put(cast.yen2, x0 + 1.0, dyn.bh(1, 37.8), 37.8, { expr: 'angry', look: -.4, propR: 'musket', armR: [60, 40], armL: [40, 90] }); }
}
function fishScene(t, a, b) {
  const x0 = X.fish, k = S(lin(t, a + .2, b - .1));
  LIT = 1; SHADE = '#e6e1f4';
  put(cast.balikci, x0, 0, -1.2, { expr: k > .9 ? 'proud' : 'focused', look: -.4, armR: [70 - 30 * k, 20], armL: [60 - 20 * k, 30], lean: -6 - 4 * Math.sin(t * 6) });
  const hand = cast.balikci.hand(1) || V(x0 + .3, 1.2, -1.1), tip = V(x0 - .8 + .6 * k, 2.6 + .3 * k, -3.2 + .8 * k);
  const d = tip.clone().sub(hand); dyn.rod.position.copy(hand).lerp(tip, .5); dyn.rod.scale.set(1, d.length() / 3, 1); dyn.rod.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
  const fz = lerpN(-9, -3.4, k), fy = -.25 + Math.max(0, Math.sin(t * 7)) * .5 * (1 - k * .5), fp = V(x0 - .6, fy, fz);
  dyn.fishM.position.copy(fp).sub(V(x0, 0, 0)); dyn.fishM.rotation.set(0, Math.PI / 2, Math.sin(t * 12) * .4);
  const ld = fp.clone().sub(tip); dyn.line.position.copy(tip).lerp(fp, .5).sub(V(x0, 0, 0)); dyn.line.scale.set(1, ld.length(), 1); dyn.line.quaternion.setFromUnitVectors(V(0, 1, 0), ld.normalize());
  dyn.rod.position.sub(V(x0, 0, 0));
}
function streamScene(t, o) {
  const x0 = X.stream, r = o.ride || 0, s = S(o.slip || 0);
  const z = lerpN(-14, -3.4, Math.min(1, r)) + s * 2.2, x = x0 + 1 - r * 2, y = dyn.sh(x - x0, z) - s * 1.0;
  dyn.horse1.visible = true; dyn.horse1.position.set(x, y + (s < .05 ? Math.abs(Math.sin(t * 9)) * .18 : 0), z); dyn.horse1.rotation.set(0, -Math.PI / 2 - .2, 0, 'YXZ'); dyn.horse1.rotateZ(-s * .7); dyn.horse1.scale.setScalar(.9);
  put(cast.layos, x, dyn.horse1.position.y + .78 - s * .2, z + s * .4, { expr: s > .2 ? 'surprised' : 'worried', look: .2, armR: [40 + s * 100, 30], armL: [30 + s * 90, 60], sweat: 1, lean: s * 20 }, .86);
  // the splash as he goes in
  const st = W.in('layos', 'suya');
  dyn.splash.wisps = [{ n: 120, size: .35, alpha: .3, speed: .9, on: tt => tt > st - .1 && tt < st + 1.2, fade: tt => 1 - lin(tt, st, st + 1.2),
    path: (u, tt, k) => { const a = k * 2.39, rr = u * 1.6; return [x0 - 1 + Math.cos(a) * rr, -1.5 + Math.sin(Math.PI * u) * 1.4, -1.2 + Math.sin(a) * rr * .6]; } }];
}
function crownFloat(t, t0, sad) {
  const x0 = X.stream, k = t - t0;
  dyn.crown.visible = true; dyn.crown.position.set(-1 + k * .5, -1.42 + .03 * Math.sin(t * 3), .2 * Math.sin(k * .7)); dyn.crown.rotation.set(.35 + .05 * Math.sin(t * 2), k * .3, .2);
}
function mapDraw(t, o) { dyn.map.draw({ t, show: o.show || ['İstanbul', 'Edirne', 'Sofya', 'Belgrad', 'Ösek', 'Mohaç', 'Budin', 'Viyana', 'Rodos'], ...o }); }

// ---------------------------------------------------------------- PER FRAME
const WEATHER = {
  rain:   { sky: 'O', hemi: ['#dde4f4', '#7a7a60', 2.6], key: ['#eef0ff', 1.6], fog: ['#9aa0b0', 60, 300], tint: [.94, .95, 1.0], rain: 1, look: { sat: 1.05, lift: [.09, .09, .12], vignette: .2, bloom: .5, contrast: 1.03 } },
  cloudy: { sky: 'O', hemi: ['#e0e4f0', '#6a6a50', 2.2], key: ['#fff8ee', 2.0], fog: ['#a8acb8', 80, 320], tint: [.98, .98, 1], rain: 0, look: { sat: 1.1, lift: [.07, .07, .1], vignette: .2, bloom: .6 } },
  day:    { sky: 'B', hemi: ['#cfe0ff', '#6a7a4a', 2.0], key: ['#fff0d8', 2.8], fog: ['#c8d8e8', 90, 340], tint: [1, 1, 1], rain: 0, look: { sat: 1.15, lift: [.055, .05, .08], vignette: .18, bloom: .7 } },
  dusk:   { sky: 'D', hemi: ['#ffd8c8', '#5a4a6a', 1.8], key: ['#ffb070', 3.2], fog: ['#c8a0a0', 80, 330], tint: [1.04, .98, .95], rain: 0, look: { sat: 1.2, lift: [.08, .06, .1], vignette: .2, bloom: .9 } },
  none:   { sky: 'B', hemi: ['#cfe0ff', '#6a7a4a', 0], key: ['#fff0d8', 0], fog: ['#c8d8e8', 90, 340], tint: [1, 1, 1], rain: 0, look: { sat: 1.18, lift: [.055, .05, .08], vignette: .18, bloom: .7 } },
};
export function frame(t, ctx) {
  CTX = ctx; T0 = t; const { cam } = ctx;
  const cp = dyn.cam.apply(cam, t);
  let si = 0; while (si + 1 < SHOTS.length && SHOTS[si + 1].t <= t) si++;
  const shot = SHOTS[si], where = shot.where, wx = shot.weather || (where === 'field' ? 'rain' : 'none');
  const Wt = WEATHER[wx] || WEATHER.none;
  hideAll();
  dyn.field.visible = where === 'field'; dyn.bridge.visible = where === 'bridge'; dyn.fish.visible = where === 'fish'; dyn.stream.visible = where === 'stream';
  dyn.tent.g.visible = where === 'tent'; dyn.throne.g.visible = where === 'throne'; dyn.map.g3.visible = where === 'map';
  const outdoor = ['field', 'bridge', 'stream'].includes(where);
  dyn.skyO.visible = outdoor && Wt.sky === 'O'; dyn.skyD.visible = outdoor && Wt.sky === 'D'; dyn.skyB.visible = (outdoor && Wt.sky === 'B') || where === 'fish';
  dyn.cloudsO.visible = outdoor && Wt.sky !== 'B'; dyn.sun.visible = outdoor && Wt.sky === 'D';
  dyn.hemi.visible = dyn.key.visible = outdoor;
  if (outdoor) {
    dyn.hemi.color.set(Wt.hemi[0]); dyn.hemi.groundColor.set(Wt.hemi[1]); dyn.hemi.intensity = Wt.hemi[2];
    dyn.key.color.set(Wt.key[0]); dyn.key.intensity = Wt.key[1];
    const kd = Wt.sky === 'D' ? V(.9, -.35, -.4).normalize() : V(-.4, -.8, -.45).normalize();
    const lk = new THREE.Vector3(); cam.getWorldDirection(lk); const fp = cam.position.clone().addScaledVector(lk, Math.min(30, 8 + cam.position.y * .6));
    dyn.key.target.position.copy(fp); dyn.key.position.copy(fp).addScaledVector(kd, -90); dyn.key.target.updateMatrixWorld();
    const sc = Math.min(70, 18 + cam.position.y * 1.1); Object.assign(dyn.key.shadow.camera, { left: -sc, right: sc, top: sc, bottom: -sc }); dyn.key.shadow.camera.updateProjectionMatrix();
    ctx.scene.fog.color.set(Wt.fog[0]); ctx.scene.fog.near = Wt.fog[1]; ctx.scene.fog.far = Wt.fog[2];
    dyn.waterM.color.set(Wt.sky === 'D' ? '#c8a0b8' : '#7a90b8'); dyn.puddleM.color.set(Wt.sky === 'D' ? '#e0b0b0' : '#9aaccc');
  } else { ctx.scene.fog.near = 200; ctx.scene.fog.far = 900; }
  tint = Wt.tint; LIT = Wt.sky === 'D' ? 1 : -1; SHADE = Wt.sky === 'D' ? '#f0d8e0' : '#e4e2f2';
  shot.act(t, shot);
  dyn.rain.show(!!Wt.rain && outdoor); if (Wt.rain) dyn.rain.update(t, cam.position);
  dyn.smoke.update(where === 'field' ? t : -1); dyn.splash.update(where === 'stream' ? t : -1);
  // ---- look
  let look = { focus: 12, coc: 0, range: 20, ...Wt.look };
  if (where === 'tent') look = { focus: cam.position.distanceTo(V(X.tent - 1, 1.6, -2.4)), coc: 4, range: 3, sat: 1.05, lift: [.07, .06, .08], bloom: .6, vignette: .22, tint: [1.02, 1, .97] };
  if (where === 'throne') look = { focus: cam.position.distanceTo(V(X.throne, 1.4, -7)), coc: 3, range: 5, sat: 1.15, lift: [.07, .07, .1], bloom: .8, vignette: .2 };
  if (where === 'map') look = { focus: cam.position.y, coc: 3, range: 4, sat: 1.1, lift: [.06, .05, .05], bloom: .4, vignette: .3, tint: [1.04, 1, .94] };
  look.blur = cp.moving > .15 ? 12 : 0;
  look.flash = (dyn.flashes.some(f => f.visible) && where === 'field') ? .18 : 0;
  look.captions = !shot.title;
  dyn.titleA = shot.title ? lin(t, shot.t + .05, shot.t + .3) : 0;
  dyn.endA = shot.end ? lin(t, DUR - 4, DUR - 3.4) : 0;
  return look;
}
export function overlay(g, t, ctx) {
  const { W: w, H: h } = ctx;
  if (dyn.titleA > 0) {
    g.save(); g.globalAlpha = dyn.titleA; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `900 ${Math.round(h * .16)}px Georgia, serif`; g.lineWidth = h * .018; g.strokeStyle = '#2a1424'; g.fillStyle = '#f6e7c4';
    g.strokeText('MOHAÇ', w / 2, h * .42); g.fillText('MOHAÇ', w / 2, h * .42);
    g.font = `700 ${Math.round(h * .07)}px Georgia, serif`; g.lineWidth = h * .012; g.strokeText('1526', w / 2, h * .58); g.fillStyle = '#e8b23e'; g.fillText('1526', w / 2, h * .58);
    g.restore();
  }
  if (dyn.endA > 0) {
    g.save(); g.globalAlpha = dyn.endA; g.textAlign = 'center'; g.font = `800 ${Math.round(h * .06)}px Georgia, serif`; g.lineWidth = h * .01; g.strokeStyle = '#2a1424'; g.fillStyle = '#f6e7c4';
    g.strokeText('Abone ol, sıradaki hikâyeyi kaçırma!', w / 2, h * .2); g.fillText('Abone ol, sıradaki hikâyeyi kaçırma!', w / 2, h * .2); g.restore();
  }
}

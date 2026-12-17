// World for "Malazgirt 1071" (long-form, 16:9). Our own simple low-poly designs.
// Places are far apart on the x axis; the battlefield (ova) sits in the middle of the backdrop ring.
import * as S from './sets.js';

export const LOC = {
  ova: [0, 0, 0], bkamp: [-170, 0, 0], skamp: [210, 0, 0], kale: [1000, 0, 0], otag: [1300, 0, 0], saray: [1600, 0, 0],
  harita: [1900, 0, 0], nehir: [2200, 0, 0], sehir: [2600, 0, 0],
};

// ---------- instanced crowds (thousands of tiny soldiers for the wide battle shots) ----------
function ndInst(THREE) {
  return new THREE.ShaderMaterial({
    vertexShader: `varying vec3 vN; varying float vD; void main(){ vec4 p = vec4(position,1.); vec3 nn = normal;
      #ifdef USE_INSTANCING
      p = instanceMatrix * p; nn = mat3(instanceMatrix) * nn;
      #endif
      vN = normalize(normalMatrix*nn); vec4 mv = modelViewMatrix*p; vD = -mv.z; gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `varying vec3 vN; varying float vD; void main(){ vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n; gl_FragColor = vec4(n*.5+.5, vD); }`,
    side: THREE.DoubleSide,
  });
}
function crowdMesh(ctx, parts, n) {
  const { THREE, world } = ctx, nd = ndInst(THREE);
  return parts.map(([geo, mat]) => { const m = new THREE.InstancedMesh(geo, mat, n); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.userData.nd = nd; world.add(m); return m; });
}
const rnd = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

function tent(ctx, x, z, col = '#e8e0c8', s = 1, stripe = '#6a2a8a') {
  const { THREE, add, toon } = ctx;
  add(new THREE.ConeGeometry(2.6 * s, 3.2 * s, 12), toon({ color: col }), x, 1.6 * s, z, ctx.world);
  add(new THREE.CylinderGeometry(2.6 * s, 2.6 * s, 0.4 * s, 12, 1, true), toon({ color: stripe, side: THREE.DoubleSide }), x, 0.2 * s, z, ctx.world);
}
function yurt(ctx, x, z, s = 1, felt = '#ece4cc', band = '#a8322f') { // Turkic felt tent: round wall + dome roof
  const { THREE, add, toon } = ctx, g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); ctx.world.add(g);
  add(new THREE.CylinderGeometry(3, 3, 2.2, 18), toon({ color: felt }), 0, 1.1, 0, g);
  add(new THREE.CylinderGeometry(3.02, 3.02, 0.35, 18, 1, true), toon({ color: band, side: THREE.DoubleSide }), 0, 1.9, 0, g, { cast: false });
  const roof = add(new THREE.SphereGeometry(3.1, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), toon({ color: felt }), 0, 2.2, 0, g); roof.scale.y = 0.55;
  add(new THREE.CylinderGeometry(0.5, 0.5, 0.25, 10), toon({ color: band }), 0, 3.85, 0, g);
  add(new THREE.BoxGeometry(1.1, 1.6, 0.1), toon({ color: '#7a4a2a' }), 0, 0.8, 3.0, g);
  return g;
}
function banner(ctx, x, z, h, col, parent = ctx.world, w = 2.6) {
  const { THREE, add, toon, M } = ctx;
  add(new THREE.CylinderGeometry(0.07, 0.07, h, 6), M.wood, x, h / 2, z, parent);
  const fl = add(new THREE.PlaneGeometry(w, w * 0.6, 8, 3), toon({ color: col, side: THREE.DoubleSide }), x + w / 2, h - w * 0.35, z, parent, { cast: false });
  fl.userData.base = fl.geometry.attributes.position.array.slice(); return fl;
}
function tug(ctx, x, z, h = 5, parent = ctx.world) { // horse-tail standard with a gold crescent ball
  const { THREE, add, toon, M } = ctx;
  add(new THREE.CylinderGeometry(0.07, 0.07, h, 6), M.wood, x, h / 2, z, parent);
  add(new THREE.SphereGeometry(0.22, 10, 8), toon({ color: '#e0b040' }), x, h + 0.2, z, parent);
  const tail = add(new THREE.ConeGeometry(0.45, 1.6, 10), toon({ color: '#2a1e18' }), x, h - 0.75, z, parent); tail.rotation.x = Math.PI;
}

// ---------- the animated map (canvas redrawn each frame) ----------
function makeMap(ctx) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const g = c.getContext('2d');
  const tex = ctx.P.tex(c); tex.wrapS = tex.wrapT = ctx.THREE.ClampToEdgeWrapping;
  const mesh = ctx.add(new ctx.THREE.PlaneGeometry(48, 24), new ctx.THREE.MeshBasicMaterial({ map: tex }), LOC.harita[0], 0.12, 0, ctx.world, { cast: false }); mesh.rotation.x = -Math.PI / 2;
  const land = '#e8d6a8', sea = '#7fb2c8', ink = '#3a2a22';
  const X = (lon) => (lon - 26) / 26 * 2048, Y = (lat) => (44 - lat) / 13 * 1024, ll = (pts) => pts.map(([lo, la]) => [X(lo), Y(la)]);
  const poly = (pts, fill, w = 5) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fillStyle = fill; g.fill(); if (w) { g.lineWidth = w; g.strokeStyle = ink; g.stroke(); } };
  const line = (pts, col, w, dash = []) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.setLineDash(dash); g.lineWidth = w; g.strokeStyle = col; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); g.setLineDash([]); };
  const label = (t, x, y, s = 44, col = ink) => { g.font = `900 ${s}px Arial Black, Arial`; g.textAlign = 'center'; g.lineWidth = s / 5; g.strokeStyle = '#fff8e6'; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); };
  const city = (t, lo, la, col = '#3a2a22', dy = -22, s = 34, dx = 0) => { const x = X(lo), y = Y(la); g.beginPath(); g.arc(x, y, 12, 0, 7); g.fillStyle = col; g.fill(); g.lineWidth = 4; g.strokeStyle = '#fff8e6'; g.stroke(); label(t, x + dx, y + dy, s); };
  // partial path arrow along a polyline (k 0..1)
  const path = (pts, col, k, w = 16, dash = []) => {
    if (k <= 0) return; const P = ll(pts), L = []; let tot = 0; for (let i = 1; i < P.length; i++) { const d = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); L.push(d); tot += d; }
    let rem = tot * Math.min(1, k); const out = [P[0]]; let a = 0;
    for (let i = 1; i < P.length && rem > 0; i++) { const d = L[i - 1], t = Math.min(1, rem / d); out.push([P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t]); a = Math.atan2(P[i][1] - P[i - 1][1], P[i][0] - P[i - 1][0]); rem -= d; }
    line(out, col, w, dash); const [x, y] = out[out.length - 1];
    poly([[x + Math.cos(a) * 34, y + Math.sin(a) * 34], [x + Math.cos(a + 2.5) * 28, y + Math.sin(a + 2.5) * 28], [x + Math.cos(a - 2.5) * 28, y + Math.sin(a - 2.5) * 28]], col, 3);
  };
  const ANAT = ll([[26.2, 40.0], [26.8, 39.0], [26.9, 38.4], [27.3, 37.0], [28, 36.7], [29, 36.4], [30.5, 36.3], [31.5, 36.6], [32.5, 36.1], [34, 36.3], [35, 36.6], [36.1, 36.8], [38, 36.9], [40.5, 37.1], [42.5, 37.2], [44.5, 37.6], [44.8, 39.5], [43.5, 41.1], [41.6, 41.6], [40, 41.0], [38, 41.0], [36.5, 41.3], [35, 42.1], [33, 42.0], [31, 41.1], [29.1, 41.2], [29.4, 40.75], [29.0, 40.35], [27.8, 40.35], [27.1, 40.3]]);
  let last = '';
  return (M) => {
    const key = JSON.stringify(M); if (key === last) return; last = key;
    g.fillStyle = land; g.fillRect(0, 0, 2048, 1024);
    g.globalAlpha = 0.07; for (let i = 0; i < 300; i++) { g.fillStyle = i % 2 ? '#fff' : '#000'; g.fillRect((i * 733) % 2048, (i * 911) % 1024, 6, 6); } g.globalAlpha = 1;
    // Anatolia shading: Byzantine purple, after 1071 turns Turkish red from the east
    if (M.byzLand !== false) { g.globalAlpha = 0.28; poly(ANAT, '#8a5aa8', 0); g.globalAlpha = 1; }
    if (M.turk > 0) { g.save(); g.beginPath(); ANAT.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.clip(); g.globalAlpha = 0.45; g.fillStyle = '#c0353a'; const x0 = X(45.5) - (X(45.5) - X(26)) * Math.min(1, M.turk); g.fillRect(x0, 0, 2048, 1024); g.restore(); g.globalAlpha = 1; }
    if (M.sel > 0) { g.globalAlpha = 0.3 * Math.min(1, M.sel); poly(ll([[44.8, 39.5], [44.5, 37.6], [42.5, 37.2], [43, 34], [46, 31], [52, 31], [52, 37], [50, 38], [48, 39.5], [46.5, 41]]), '#2f6a4a', 0); g.globalAlpha = 1; }
    // seas and lakes
    poly(ll([[28, 41.3], [29.1, 41.2], [31, 41.1], [33, 42.0], [35, 42.1], [36.5, 41.3], [38, 41.0], [40, 41.0], [41.6, 41.6], [41.7, 42.5], [40, 43.8], [38, 44.3], [28, 44.3]]), sea);
    poly(ll([[25, 40.2], [26.2, 40.0], [26.8, 39.0], [26.9, 38.4], [27.3, 37.0], [28, 36.7], [29, 36.4], [30.5, 36.3], [31.5, 36.6], [32.5, 36.1], [34, 36.3], [35, 36.6], [36.1, 36.8], [36.0, 35.9], [35.8, 34.6], [35.2, 33.0], [34.5, 31.5], [34, 30.5], [25, 30.5]]), sea);
    poly(ll([[27.0, 40.5], [27.5, 40.95], [28.8, 41.0], [29.4, 40.75], [29.0, 40.35], [27.8, 40.35], [27.1, 40.3]]), sea, 4);
    poly(ll([[49, 44.3], [47.5, 44], [47, 43], [47.6, 42], [49, 40.5], [49.5, 38.5], [49, 37.5], [50.5, 36.8], [52, 36.9], [53, 37.0], [53, 44.3]]), sea);
    poly(ll([[42.3, 38.8], [43, 39.0], [43.6, 38.9], [43.4, 38.4], [42.9, 38.3], [42.4, 38.4]]), sea, 4);
    poly(ll([[45.3, 38.2], [45.8, 38.1], [45.9, 37.4], [45.4, 37.2]]), sea, 3);
    line(ll([[38.9, 39.8], [38.5, 38.6], [38.2, 37.2], [38.0, 36.6], [39.5, 35.5], [41, 34.4], [43.5, 33], [45.5, 31.5]]), '#5a8eb0', 9); // Euphrates
    if (M.labels !== false) { label('KARADENİZ', X(34), Y(43.1), 46, '#1e3a4a'); label('AKDENİZ', X(30), Y(34.2), 46, '#1e3a4a'); label('ANADOLU', X(33), Y(39.2), 64, '#5a3a6a'); label('FIRAT', X(39.8), Y(35.3), 30, '#1e3a4a'); label('VAN GÖLÜ', X(43.3), Y(37.85), 26, '#1e3a4a'); }
    city('İSTANBUL', 28.98, 41.01, '#6a2a8a'); city('HALEP', 37.16, 36.2, '#2f6a4a', 40); city('REY', 51.43, 35.6, '#2f6a4a'); city('İSFAHAN', 51.67, 32.65, '#2f6a4a', 40);
    if (M.iznik) city('İZNİK', 29.72, 40.43, '#c0353a', 40, 30);
    if (M.ahlat) city('AHLAT', 42.49, 38.75, '#3a2a22', 10, 28, -80);
    city('MALAZGİRT', 42.53, 39.14, '#c0353a', -24, 36);
    if (M.byzRoute) path([[28.98, 41.01], [32.0, 39.9], [37.0, 39.75], [41.27, 39.9], [42.45, 39.2]], '#6a2a8a', M.byzRoute, 18);
    if (M.selRoute) path([[37.16, 36.2], [38.8, 37.15], [43.13, 36.34], [44.95, 38.55], [42.65, 39.15]], '#2f6a4a', M.selRoute, 16);
    if (M.split) path([[42.45, 39.25], [42.2, 38.95], [42.45, 38.82]], '#8a5aa8', M.split, 12, [26, 16]);
    if (M.rey) path([[42.6, 39.1], [46, 37.5], [51.3, 35.65]], '#6a2a8a', M.rey, 12, [24, 18]);
    if (M.tribes > 0) for (let i = 0; i < 5; i++) path([[45 + i * 0.3, 37 + i * 0.8], [41 - i * 0.5, 38.4 + i * 0.3], [36 - i, 38.6 + (i % 2) * 0.8], [31 - i * 0.3, 39 + i * 0.25]], '#c0353a', Math.min(1, M.tribes * 1.3 - i * 0.07), 12);
    if (M.crusade) path([[26, 42.5], [28.6, 41.2], [30, 40.1], [33, 38.8], [36.2, 37]], '#3a5a9a', M.crusade, 16, [30, 14]);
    tex.needsUpdate = true;
  };
}

function wallLine(ctx, { x0 = -60, x1 = 60 } = {}) {
  const { THREE, add, tbox, M, toon, world } = ctx, g = new THREE.Group(); world.add(g);
  const ST = M.stone, BR = toon({ color: '#b69a78' }), STR = toon({ color: '#a8583c' }), len = x1 - x0;
  for (let x = x0; x < x1; x += 6) {
    add(tbox(6.02, 11, 4, 3), ST, x + 3, 5.5, 0, g); add(tbox(6.02, 5.5, 2.4, 3), BR, x + 3, 2.75, 7.5, g);
    for (const [zz, yy] of [[1.6, 11], [8.4, 5.5]]) add(tbox(1.6, 0.9, 0.8, 1.5), zz < 5 ? ST : BR, x + 1, yy + 0.45, zz, g);
    add(tbox(6.03, 0.4, 4.03, 1), STR, x + 3, 3.5, 0, g, { cast: false }); add(tbox(6.03, 0.4, 4.03, 1), STR, x + 3, 7.5, 0, g, { cast: false });
  }
  const flags = [];
  for (let x = x0 + 9; x < x1; x += 18) {
    const t = new THREE.Group(); t.position.set(x, 0, 1.2); g.add(t);
    add(tbox(6.5, 16, 6.5, 3), ST, 0, 8, 0, t); add(tbox(6.6, 0.45, 6.6, 1), STR, 0, 6, 0, t, { cast: false }); add(tbox(6.6, 0.45, 6.6, 1), STR, 0, 11, 0, t, { cast: false });
    for (let i = -1; i <= 1; i += 2) for (let k = -1; k <= 1; k += 2) add(tbox(1.4, 1.0, 1.4, 1), ST, i * 2.5, 16.5, k * 2.5, t);
    flags.push(banner(ctx, 0, 0, 20, '#6a2a8a', t, 2.4));
  }
  const moat = add(new THREE.PlaneGeometry(len, 6), toon({ color: '#4f8590' }), (x0 + x1) / 2, 0.12, 13, g, { cast: false }); moat.rotation.x = -Math.PI / 2;
  add(tbox(3.2, 5, 0.3, 1), M.door, 0, 2.5, 2.05, g);
  return flags;
}

export function buildWorld(ctx) {
  const { THREE, M, P, add, tbox, box, toon } = ctx;
  // dry late-summer steppe of eastern Anatolia
  {
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), r = P.rng(1071), hs = (h, s, l, a) => `hsla(${h},${s}%,${l}%,${a})`;
    g.fillStyle = '#b8a45a'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 90; i++) { g.fillStyle = hs(42 + r() * 18, 38, 46 + r() * 14, .5); g.beginPath(); g.ellipse(r() * 512, r() * 512, 20 + r() * 50, 12 + r() * 30, r() * 3, 0, 7); g.fill(); }
    for (let i = 0; i < 1400; i++) { const x = r() * 512, y = r() * 512; g.strokeStyle = hs(40 + r() * 28, 40, 38 + r() * 26, .9); g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r() * 4 - 2, y - 5 - r() * 7); g.stroke(); }
    M.grass.map = P.tex(c, 40, 40); M.grass.color.set('#ffffff'); M.grass.needsUpdate = true;
  }
  M.hill.color.set('#b49f58'); M.hillFar.color.set('#c2b27a'); M.bush.color.set('#8a8a44');
  S.ground(ctx, { size: 6000, mat: 'grass', tile: 7, y: -0.08 });
  S.backdrop(ctx, { seed: 71, hills: 18, mountains: 12, snowCaps: true, near: 320, far: 620, avoid: [[-230, 0, 140], [270, 0, 140], [0, 0, 200]] });
  const FLAGS = [];
  // ---------------- OVA: the battlefield ----------------
  // Byzantine camp (west): striped tents, the purple imperial pavilion
  const BK = LOC.bkamp;
  for (let i = 0; i < 36; i++) { const x = BK[0] - 30 - (i % 6) * 11 - (Math.floor(i / 6) % 2) * 5, z = -60 + Math.floor(i / 6) * 22 + (i % 3) * 3; tent(ctx, x, z, i % 7 === 0 ? '#e8d4f0' : '#efe8d8', 1, i % 2 ? '#6a2a8a' : '#a8322f'); }
  { const g = new THREE.Group(); g.position.set(BK[0] - 22, 0, 0); ctx.world.add(g);
    add(tbox(10, 4, 8, 1), toon({ color: '#6a2a8a' }), 0, 2, 0, g); const roof = add(new THREE.ConeGeometry(7.4, 4, 4), toon({ color: '#d9a845' }), 0, 6, 0, g); roof.rotation.y = Math.PI / 4;
    add(tbox(2.4, 3, 0.2, 1), toon({ color: '#3a1a4a' }), 0, 1.5, 4.05, g); FLAGS.push(banner(ctx, -6, 6, 9, '#6a2a8a', g, 3.2)); FLAGS.push(banner(ctx, 6, 6, 9, '#d9a845', g, 3.2)); }
  for (let i = 0; i < 20; i++) { const w = add(new THREE.CylinderGeometry(0.6, 0.6, 0.25, 12), M.wood, BK[0] - 100 - (i % 5) * 4, 0.6, -40 + Math.floor(i / 5) * 4 + 20, ctx.world); w.rotation.z = Math.PI / 2; } // baggage wheels
  // Seljuk camp (east): felt yurts, horse lines, Alparslan's red otağ with tuğ standards
  const SK = LOC.skamp;
  for (let i = 0; i < 24; i++) yurt(ctx, SK[0] + 20 + (i % 6) * 12 + (Math.floor(i / 6) % 2) * 6, -50 + Math.floor(i / 6) * 26 + (i % 2) * 4, 0.9 + (i % 3) * 0.1, i % 5 ? '#ece4cc' : '#d8c8a0', i % 2 ? '#a8322f' : '#2f6a4a');
  { const g = yurt(ctx, SK[0] + 4, 0, 2.2, '#b8322f', '#d9a845'); tug(ctx, SK[0] - 4, 8, 7); tug(ctx, SK[0] - 4, -8, 7); FLAGS.push(banner(ctx, SK[0] - 2, 12, 9, '#2f6a4a', ctx.world, 3)); }
  // hill east of the plain where the Seljuk riders hide (the crescent)
  const hl = add(new THREE.SphereGeometry(60, 32, 14), toon({ color: '#c2b06a' }), 150, -40, 90, ctx.world); hl.scale.set(1.4, 1, 0.8);
  const hl2 = add(new THREE.SphereGeometry(55, 32, 14), toon({ color: '#bba762' }), 140, -38, -95, ctx.world); hl2.scale.set(1.3, 1, 0.8);
  for (let i = 0; i < 14; i++) S.bush(ctx, -120 + (i * 53) % 240, (i % 2 ? 1 : -1) * (40 + (i * 37) % 60), { s: 0.8 + (i % 3) * 0.3 });

  // instanced armies
  const NB = 1100, NS = 520;
  const bMat = { tunic: toon({ color: '#9a2a2a' }), skin: toon({ color: '#e8c4a0' }), steel: toon({ color: '#aeb6bf' }), shield: toon({ color: '#6a2a8a' }), spear: toon({ color: '#6a4a2a' }) };
  const BYZ = crowdMesh(ctx, [
    [new THREE.CylinderGeometry(0.28, 0.34, 1.1, 8).translate(0, 0.55, 0), bMat.tunic], [new THREE.SphereGeometry(0.2, 8, 6).translate(0, 1.32, 0), bMat.skin],
    [new THREE.SphereGeometry(0.22, 8, 6, 0, 6.3, 0, 1.6).translate(0, 1.38, 0), bMat.steel], [new THREE.BoxGeometry(0.08, 0.9, 0.6).translate(0.34, 0.75, 0), bMat.shield],
    [new THREE.CylinderGeometry(0.025, 0.025, 2.8, 4).translate(0.2, 1.4, -0.25), bMat.spear],
  ], NB);
  const sMat = { horse: toon({ color: '#7a5434' }), horse2: toon({ color: '#3a2a22' }), tunic: toon({ color: '#3a6a5a' }), skin: toon({ color: '#e2bf98' }), steel: toon({ color: '#aeb6bf' }) };
  const SEL = crowdMesh(ctx, [
    [new THREE.BoxGeometry(1.9, 0.7, 0.55).translate(0, 1.2, 0), sMat.horse], [new THREE.BoxGeometry(0.45, 0.9, 0.35).rotateZ(-0.6).translate(1.05, 1.65, 0), sMat.horse],
    [new THREE.BoxGeometry(1.5, 0.9, 0.45).translate(0, 0.45, 0), sMat.horse2],
    [new THREE.CylinderGeometry(0.22, 0.26, 0.8, 8).translate(0, 1.95, 0), sMat.tunic], [new THREE.SphereGeometry(0.18, 8, 6).translate(0, 2.5, 0), sMat.skin],
    [new THREE.ConeGeometry(0.2, 0.4, 8).translate(0, 2.78, 0), sMat.steel],
  ], NS);
  const O3 = new THREE.Object3D();
  const placeByz = (W, f) => {
    const B = W.byz; BYZ.forEach((m) => (m.visible = !!B)); if (!B) return;
    const cols = 64, rows = Math.ceil(NB / cols), br = B.broken || 0;
    for (let i = 0; i < NB; i++) {
      const c = i % cols, r = Math.floor(i / cols); let x = B.x - r * 1.6 + (rnd(i, 1) - 0.5) * 0.5, z = (c - cols / 2) * 1.35 * (B.w || 1) + (rnd(i, 2) - 0.5) * 0.4;
      if (br) { x += (rnd(i, 3) - 0.7) * 60 * br; z += (rnd(i, 4) - 0.5) * 50 * br; }
      const step = (B.march || br) ? Math.abs(Math.sin(f * 0.25 + i)) * 0.06 : 0;
      O3.position.set(x, step, z + (B.z || 0)); O3.rotation.set(0, (br ? (rnd(i, 5) - 0.5) * 3 : 0) + (B.face === -1 ? Math.PI : 0), 0); O3.updateMatrix();
      BYZ.forEach((m) => m.setMatrixAt(i, O3.matrix));
    }
    BYZ.forEach((m) => (m.instanceMatrix.needsUpdate = true));
  };
  const placeSel = (W, f) => {
    const A = W.sel; SEL.forEach((m) => (m.visible = !!A)); if (!A) return;
    const cx = A.cx ?? 0, R = A.r ?? 90, arc = A.arc || 0, half = (A.w || 220) / 2;
    for (let i = 0; i < NS; i++) {
      const t = (i / (NS - 1)) * 2 - 1, j1 = (rnd(i, 1) - 0.5), j2 = (rnd(i, 2) - 0.5);
      const lx = A.x + j1 * (A.depth || 24), lz = t * half;                                // line
      const th = t * (Math.PI / 2 + arc * 1.25), cxr = cx + Math.cos(th) * (R + j1 * 14), czr = Math.sin(th) * (R + j1 * 14); // crescent around (cx, 0)
      const k = Math.min(1, arc * 1.6); let x = lx + (cxr - lx) * k, z = lz + (czr - lz) * k + j2 * 3;
      const gal = A.gallop ? Math.sin(f * 0.5 + i * 1.7) : 0; if (A.swirl) { const w = f * 0.03 + i; x += Math.sin(w) * 6; z += Math.cos(w * 0.8) * 4; }
      O3.position.set(x, Math.abs(gal) * 0.18, z); O3.rotation.set(0, (A.face === 1 ? 0 : Math.PI) + (rnd(i, 6) - 0.5) * 0.3, gal * 0.05); O3.updateMatrix();
      SEL.forEach((m) => m.setMatrixAt(i, O3.matrix));
    }
    SEL.forEach((m) => (m.instanceMatrix.needsUpdate = true));
  };
  // arrow volleys: thin shafts flying on parabolas from the riders to the Byzantine block
  const NA = 260, AR = crowdMesh(ctx, [[new THREE.CylinderGeometry(0.03, 0.03, 1.1, 4).rotateZ(Math.PI / 2), toon({ color: '#3a2a22' })]], NA)[0];
  const placeArrows = (W, f) => {
    const A = W.arrows; AR.visible = !!A; if (!A) return;
    for (let i = 0; i < NA; i++) {
      const p = ((f * 0.02 * (A.speed || 1)) + rnd(i, 1)) % 1, x0 = A.from + (rnd(i, 2) - 0.5) * 20, x1 = A.to + (rnd(i, 3) - 0.5) * 16, z = (rnd(i, 4) - 0.5) * (A.w || 160);
      const x = x0 + (x1 - x0) * p, y = 2 + Math.sin(p * Math.PI) * (A.h || 26), dy = Math.cos(p * Math.PI) * Math.PI * (A.h || 26), dx = x1 - x0;
      O3.position.set(x, y, z); O3.rotation.set(0, 0, Math.atan2(dy, dx)); O3.updateMatrix(); AR.setMatrixAt(i, O3.matrix);
    }
    AR.instanceMatrix.needsUpdate = true;
  };

  // ---------------- KALE: Malazgirt fortress on a mound ----------------
  const KA = LOC.kale;
  const mound = add(new THREE.SphereGeometry(40, 40, 16), toon({ color: '#b9a85c' }), KA[0], -8, 0, ctx.world); mound.scale.y = 0.4;
  const KFL = [];
  { const n = 8, R = 22, pts = [];
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + 0.2; pts.push([KA[0] + Math.cos(a) * R, Math.sin(a) * R]); }
    pts.forEach(([x, z], i) => {
      add(new THREE.CylinderGeometry(3.2, 3.6, 17, 14), M.stone, x, 8.5, z, ctx.world);
      add(new THREE.CylinderGeometry(3.7, 3.7, 0.6, 14), toon({ color: '#9a8a70' }), x, 17.2, z, ctx.world);
      for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; add(tbox(0.9, 0.9, 0.9, 1), M.stone, x + Math.cos(a) * 3.1, 17.9, z + Math.sin(a) * 3.1, ctx.world); }
      if (i % 2 === 0) KFL.push(banner(ctx, x, z, 22, '#6a2a8a', ctx.world, 2.6));
      const [x2, z2] = pts[(i + 1) % n], L = Math.hypot(x2 - x, z2 - z);
      const w = add(tbox(L, 13, 2.6, 2), M.stone, (x + x2) / 2, 6.5, (z + z2) / 2, ctx.world); w.rotation.y = -Math.atan2(z2 - z, x2 - x);
      for (let k = 1; k < 6; k += 2) { const t = k / 6; const c = add(tbox(1.4, 1, 2.6, 1), M.stone, x + (x2 - x) * t, 13.5, z + (z2 - z) * t, ctx.world); c.rotation.y = w.rotation.y; }
    });
    add(tbox(3.6, 5.5, 0.4, 1), M.door, KA[0] + 2, 7.5, 21.6, ctx.world);
    for (let i = 0; i < 6; i++) S.house(ctx, KA[0] - 9 + (i % 3) * 8, -6 + Math.floor(i / 3) * 10, { w: 6, d: 5, h: 4, y: 5.5, detail: 1, mat: i % 2 ? 'plaster' : 'plaster2' });
  }
  S.road(ctx, { x: KA[0] + 2, z: 70, len: 90, width: 5, rot: 0, kind: 'dirt' });

  // ---------------- OTAĞ: Alparslan's tent (interior) ----------------
  const OT = LOC.otag;
  S.room(ctx, { x: OT[0], z: 0, w: 10, d: 8, h: 4, wall: '#9a2a2a', floor: 'floorWood', window: false, door: false });
  { const gold = toon({ color: '#d9a845' }), red = toon({ color: '#a8322f' }), green = toon({ color: '#2f6a4a' });
    for (let i = 0; i < 9; i++) add(box(0.05, 3.9, 0.12), gold, OT[0] - 4.95, 2, -3.6 + i * 0.9, ctx.world, { cast: false });  // felt seams
    for (let i = 0; i < 11; i++) add(box(0.12, 3.9, 0.05), gold, OT[0] - 4.5 + i * 0.9, 2, -3.95, ctx.world, { cast: false });
    add(box(10, 0.4, 0.06), green, OT[0], 3.2, -3.93, ctx.world, { cast: false });
    const rugs = [['#8a2a2a', 6, 5, 0], ['#c8a050', 5, 4, 0.005], ['#2a3a6a', 4.2, 3.2, 0.01]];
    rugs.forEach(([c, w, d, dy]) => { const r = add(new THREE.PlaneGeometry(w, d), toon({ color: c }), OT[0], 0.04 + dy, -0.4, ctx.world, { cast: false }); r.rotation.x = -Math.PI / 2; });
    add(tbox(3.2, 0.5, 1.2, 1), green, OT[0], 0.25, -3.1, ctx.world); add(tbox(3.2, 0.7, 0.25, 1), red, OT[0], 0.85, -3.6, ctx.world); // throne-sedir
    for (const s of [-1, 1]) add(tbox(0.5, 0.45, 0.5, 1), gold, OT[0] + s * 1.0, 0.72, -3.1, ctx.world);
    tug(ctx, OT[0] - 2.4, -3.4, 3.2); tug(ctx, OT[0] + 2.4, -3.4, 3.2);
    // low round meal tray with bowls (sofra)
    add(new THREE.CylinderGeometry(0.75, 0.75, 0.06, 24), toon({ color: '#c89a40' }), OT[0] + 1.6, 0.32, 0.8, ctx.world); add(new THREE.CylinderGeometry(0.12, 0.2, 0.28, 10), M.wood, OT[0] + 1.6, 0.15, 0.8, ctx.world);
    for (let i = 0; i < 5; i++) { const a = i * 1.26; add(new THREE.SphereGeometry(0.12, 10, 6, 0, 6.3, 1.6, 1.6), toon({ color: '#e8e0cc' }), OT[0] + 1.6 + Math.cos(a) * 0.45, 0.47, 0.8 + Math.sin(a) * 0.45, ctx.world); }
    // brazier
    add(new THREE.CylinderGeometry(0.4, 0.25, 0.6, 12), toon({ color: '#5a4a3a' }), OT[0] - 2.8, 0.3, 1.2, ctx.world); add(new THREE.CircleGeometry(0.34, 12), M.glowWarm, OT[0] - 2.8, 0.61, 1.2, ctx.world, { cast: false }).rotation.x = -Math.PI / 2;
    for (const s of [-1, 1]) { add(tbox(1.2, 0.35, 0.6, 1), red, OT[0] + s * 3.8, 0.18, 0.5, ctx.world); }
  }
  S.lamp(ctx, OT[0] - 2.8, 1.4, 1.2, { intensity: 10, dist: 8 }); S.lamp(ctx, OT[0], 3.4, -0.5, { intensity: 8, dist: 9 });

  // ---------------- SARAY: Byzantine throne hall ----------------
  const BZ = LOC.saray;
  S.room(ctx, { x: BZ[0], z: 0, w: 10, d: 8, h: 5, wall: '#e6dcc6', floor: 'tiles' });
  { const gold = toon({ color: '#d9a845' }), purple = toon({ color: '#5a2a7a', side: THREE.DoubleSide }), porph = toon({ color: '#7a3a4a' }), cush = toon({ color: '#a8322f' });
    add(tbox(3.6, 0.3, 2.2, 1), M.marble, BZ[0], 0.15, -3.0, ctx.world); add(tbox(2.6, 0.2, 1.6, 1), M.marble, BZ[0], 0.4, -3.1, ctx.world);
    const T0 = [BZ[0], 0.5, -3.25];
    add(tbox(1.3, 0.12, 0.9, 1), gold, T0[0], T0[1] + 0.55, T0[2] + 0.1, ctx.world); add(tbox(1.15, 0.1, 0.8, 1), cush, T0[0], T0[1] + 0.66, T0[2] + 0.12, ctx.world);
    add(tbox(1.3, 1.7, 0.14, 1), gold, T0[0], T0[1] + 1.4, T0[2] - 0.38, ctx.world);
    add(new THREE.CylinderGeometry(0.65, 0.65, 0.14, 20, 1, false, -Math.PI / 2, Math.PI), gold, T0[0], T0[1] + 2.25, T0[2] - 0.38, ctx.world).rotation.x = Math.PI / 2;
    add(tbox(0.9, 1.2, 0.05, 1), cush, T0[0], T0[1] + 1.35, T0[2] - 0.3, ctx.world);
    for (const s of [-1, 1]) { add(tbox(0.14, 0.5, 0.85, 1), gold, T0[0] + s * 0.62, T0[1] + 0.85, T0[2] + 0.08, ctx.world); add(new THREE.SphereGeometry(0.1, 10, 8), gold, T0[0] + s * 0.62, T0[1] + 1.12, T0[2] + 0.5, ctx.world); }
    for (const s of [-1, 1]) for (const zz of [-3.4, -1.2, 1.0]) { add(new THREE.CylinderGeometry(0.28, 0.3, 4.4, 14), porph, BZ[0] + s * 4.3, 2.2, zz, ctx.world); add(tbox(0.8, 0.3, 0.8, 1), gold, BZ[0] + s * 4.3, 4.55, zz, ctx.world); add(tbox(0.8, 0.25, 0.8, 1), M.marble, BZ[0] + s * 4.3, 0.12, zz, ctx.world); }
    add(box(10, 0.5, 0.05), gold, BZ[0], 3.9, -3.88, ctx.world, { cast: false });
    for (let i = 0; i < 18; i++) add(box(0.22, 0.22, 0.04), toon({ color: ['#3f6a9a', '#a8322f', '#2f6a4a'][i % 3] }), BZ[0] - 4.6 + i * 0.54, 3.9, -3.85, ctx.world, { cast: false });
    for (const s of [-1, 1]) { const dr = add(new THREE.PlaneGeometry(1.4, 4.6, 6, 1), purple, BZ[0] + s * 2.2, 2.4, -3.82, ctx.world, { cast: false }); const p = dr.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.12 * Math.sin(p.getX(i) * 9)); p.needsUpdate = true; dr.geometry.computeVertexNormals(); }
    add(new THREE.CircleGeometry(1.2, 32), gold, BZ[0], 3.2, -3.84, ctx.world, { cast: false });
    const rug = add(new THREE.PlaneGeometry(2, 5), toon({ color: '#7a2a3a' }), BZ[0], 0.04, 0.2, ctx.world, { cast: false }); rug.rotation.x = -Math.PI / 2;
  }
  S.lamp(ctx, BZ[0], 3.5, 0, { intensity: 10, dist: 10 });

  // ---------------- NEHİR: the Euphrates crossing ----------------
  const NH = LOC.nehir;
  const riv = S.sea(ctx, { size: 1, scale: 2 }); riv.geometry = new THREE.PlaneGeometry(46, 900); riv.position.set(NH[0], 0.08, 0);
  for (const s of [-1, 1]) { const b = add(new THREE.PlaneGeometry(8, 900), M.sand, NH[0] + s * 27, 0.1, 0, ctx.world, { cast: false }); b.rotation.x = -Math.PI / 2; }
  for (let i = 0; i < 60; i++) { const s = i % 2 ? 1 : -1; add(new THREE.ConeGeometry(0.25, 1.6 + (i % 3) * 0.4, 5), toon({ color: '#7a9a4a' }), NH[0] + s * (23.5 + (i * 7) % 4), 0.8, -120 + (i * 41) % 240, ctx.world); }
  S.forest(ctx, { area: [NH[0] + 40, NH[0] + 140, -120, 120], n: 18, seed: 5, kinds: ['oak'] });

  // ---------------- ŞEHİR: Constantinople ----------------
  const CI = LOC.sehir;
  { const g0 = new THREE.Group(); g0.position.set(CI[0], 0, 0); ctx.world.add(g0); }
  const sur = wallLine({ ...ctx, world: (() => { const g = new THREE.Group(); g.position.set(CI[0], 0, 0); ctx.world.add(g); return g; })() }, {});
  for (let i = 0; i < 24; i++) S.house(ctx, CI[0] - 55 + (i % 8) * 15 + ((i * 7) % 5), -16 - Math.floor(i / 8) * 15, { w: 7, d: 6, h: 5 + (i % 3) * 1.5, mat: i % 2 ? 'plaster' : 'plaster2', detail: 1 });
  { const g = new THREE.Group(); g.position.set(CI[0] + 10, 0, -70); ctx.world.add(g); const W = toon({ color: '#d99a7a' }), D = toon({ color: '#8a9aa8' }); // Hagia Sophia (a church in 1071: no minarets)
    add(tbox(34, 14, 30, 3), W, 0, 7, 0, g); add(tbox(18, 6, 34, 3), W, 0, 17, 0, g);
    const dome = add(new THREE.SphereGeometry(10, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), D, 0, 20, 0, g); dome.scale.y = 0.55;
    for (const s of [-1, 1]) { const h = add(new THREE.SphereGeometry(8, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2), D, 0, 14, s * 13, g); h.scale.set(1, 0.5, 0.8); } }
  S.road(ctx, { x: CI[0], z: 40, len: 300, width: 8, rot: Math.PI / 2, kind: 'dirt' });

  // ---------------- HARİTA ----------------
  const drawMap = makeMap(ctx);

  const waveAll = (list, f, amp = 0.12) => list.forEach((fl, i) => { const pa = fl.geometry.attributes.position, b = fl.userData.base; for (let k = 0; k < pa.count; k++) { const x = b[k * 3]; pa.setZ(k, Math.sin(f * 0.15 + x * 2.4 + i) * amp * (x + 1.3)); } pa.needsUpdate = true; });
  return {
    ground: 0,
    update(W, f) {
      waveAll(FLAGS, f); waveAll(sur, f); waveAll(KFL, f);
      KFL.forEach((fl) => fl.material.color.set(W.kaleSel ? '#2f6a4a' : '#6a2a8a'));
      placeByz(W, f); placeSel(W, f); placeArrows(W, f);
      drawMap(W.map || { labels: true });
    },
  };
}

// World for "Çanakkale 18 Mart 1915" (long-form, 16:9). Our own simple low-poly designs.
// One big sea covers every outdoor place; places are far apart on the x axis.
// bogaz: the strait runs along x (Aegean at -x, Marmara at +x); Asian shore z<0 (Erenköy bay at x≈-260), European shore z>0.
import * as S from './sets.js';

export const LOC = {
  bogaz: [0, 0, 0], mecidiye: [1000, 0, 0], nusret: [1400, 0, 0], sualti: [1800, 0, 0],
  harita: [2300, 0, 0], londra: [2600, 0, 0], karargah: [2900, 0, 0], muze: [3300, 0, 0],
};
export const MINES = Array.from({ length: 26 }, (_, i) => [-340 + i * 6.4, -196]);   // Nusret's line, parallel to the Erenköy shore

// ---------- instancing helpers (normal/depth pass needs the instance matrix too) ----------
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
function instMesh(ctx, parts, n) {
  const { THREE, world } = ctx, nd = ndInst(THREE);
  return parts.map(([geo, mat]) => { const m = new THREE.InstancedMesh(geo, mat, n); m.castShadow = true; m.receiveShadow = false; m.frustumCulled = false; m.userData.nd = nd; world.add(m); return m; });
}
const rnd = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const merge = (THREE, list) => { const pos = []; for (const gg of list) { const p = gg.toNonIndexed().attributes.position.array; for (let k = 0; k < p.length; k++) pos.push(p[k]); }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.computeVertexNormals(); return out; };

// ---------- flags (canvas textures) ----------
function flagTex(ctx, kind) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 160; const g = c.getContext('2d');
  if (kind === 'tr') { g.fillStyle = '#e30a17'; g.fillRect(0, 0, 256, 160); g.fillStyle = '#fff'; g.beginPath(); g.arc(100, 80, 40, 0, 7); g.fill(); g.fillStyle = '#e30a17'; g.beginPath(); g.arc(110, 80, 32, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 7 : 17; g.lineTo(160 + Math.cos(a) * r, 80 + Math.sin(a) * r); } g.fill(); }
  else if (kind === 'uk') { g.fillStyle = '#1e3a7a'; g.fillRect(0, 0, 256, 160); g.lineCap = 'butt';
    const X = (w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(0, 0); g.lineTo(256, 160); g.moveTo(256, 0); g.lineTo(0, 160); g.stroke(); };
    X(30, '#fff'); X(10, '#c8202a'); g.fillStyle = '#fff'; g.fillRect(104, 0, 48, 160); g.fillRect(0, 56, 256, 48); g.fillStyle = '#c8202a'; g.fillRect(114, 0, 28, 160); g.fillRect(0, 66, 256, 28); }
  else if (kind === 'fr') { g.fillStyle = '#1e3a8a'; g.fillRect(0, 0, 86, 160); g.fillStyle = '#f4f1ea'; g.fillRect(86, 0, 85, 160); g.fillStyle = '#d0202a'; g.fillRect(171, 0, 85, 160); }
  return ctx.P.tex(c);
}
function flag(ctx, x, y, z, kind, parent, w = 2.6, pole = 3) {
  const { THREE, add, M } = ctx;
  add(new THREE.CylinderGeometry(0.06, 0.06, pole, 6), M.wood, x, y + pole / 2, z, parent);
  const fl = add(new THREE.PlaneGeometry(w, w * 0.62, 8, 3), new THREE.MeshToonMaterial({ map: flagTex(ctx, kind), side: THREE.DoubleSide, gradientMap: ctx.grad }), x + w / 2, y + pole - w * 0.31, z, parent, { cast: false });
  fl.userData.base = fl.geometry.attributes.position.array.slice(); return fl;
}

// ---------- ships ----------
// steel battleship (pre-dreadnought look): bow along +x. Returns { group, inner, funnels:[world-space tops via inner], flag }
function battleship(ctx, { x = 0, z = 0, rot = 0, len = 96, beam = 16, hull = '#8a929a', dark = '#5a626a', kind = 'uk', funnels = 2, parent } = {}) {
  const { THREE, add, tbox, toon, M } = ctx, g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; (parent || ctx.world).add(g);
  const inner = new THREE.Group(); g.add(inner);                                      // inner tilts / sinks
  const L = len / 2, H = toon({ color: hull }), D = toon({ color: dark }), red = toon({ color: '#7a2a2a' });
  const sh = new THREE.Shape(); sh.moveTo(-L, 6); sh.lineTo(L - 6, 6); sh.lineTo(L + 2, 7); sh.quadraticCurveTo(L - 2, 0, L - 8, -3); sh.lineTo(-L + 6, -3); sh.quadraticCurveTo(-L, -2, -L, 6);
  const hg = new THREE.ExtrudeGeometry(sh, { depth: beam, bevelEnabled: false }); hg.translate(0, 0, -beam / 2);
  add(hg, [H, D], 0, 0, 0, inner);
  add(tbox(len - 2, 1.4, beam + 0.2, 2), red, -1, -1.6, 0, inner, { cast: false });                  // red waterline band
  add(tbox(len - 14, 0.3, beam - 1, 2), M.plank, -3, 6.1, 0, inner, { cast: false });                  // deck
  add(tbox(len * 0.34, 4, beam * 0.62, 2), H, -2, 8, 0, inner);                                     // citadel
  add(tbox(8, 4, beam * 0.5, 2), H, len * 0.16, 12, 0, inner); add(tbox(9, 0.4, beam * 0.62, 1), D, len * 0.16, 14.2, 0, inner);   // bridge
  const tops = [];
  for (let k = 0; k < funnels; k++) { const fx = -6 + k * 9 - (funnels - 2) * 4; const fn = add(new THREE.CylinderGeometry(1.8, 2.1, 10, 14), H, fx, 14.5, 0, inner); add(new THREE.CylinderGeometry(1.85, 1.85, 1.4, 14), D, fx, 19.3, 0, inner); tops.push([fx, 20, 0]); }
  const turret = (tx, dir) => { const t = new THREE.Group(); t.position.set(tx, 7, 0); inner.add(t);
    add(new THREE.CylinderGeometry(4, 4.4, 3.2, 16), H, 0, 1.6, 0, t);
    for (const s of [-1, 1]) { const b = add(new THREE.CylinderGeometry(0.42, 0.5, 11, 10), D, dir * 7, 2.2, s * 1.2, t); b.rotation.z = Math.PI / 2; }
    return t; };
  const TR = [turret(len * 0.32, 1), turret(-len * 0.34, -1)];
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const b = add(new THREE.CylinderGeometry(0.25, 0.28, 4, 8), D, -12 + i * 7, 8.5, s * (beam * 0.31 + 1.8), inner); b.rotation.x = Math.PI / 2; }
  add(new THREE.CylinderGeometry(0.4, 0.6, 30, 8), D, len * 0.1, 21, 0, inner); add(new THREE.CylinderGeometry(1.4, 1.4, 1.6, 10), D, len * 0.1, 28, 0, inner);   // fighting mast with top
  add(new THREE.CylinderGeometry(0.3, 0.45, 22, 8), D, -len * 0.22, 17, 0, inner);
  const fl = flag(ctx, -L + 0.5, 6, 0, kind, inner, 4.2, 6);
  return { group: g, inner, tops, turrets: TR, flag: fl };
}
// Nusret: small black minelayer (~40 m), one funnel, two masts, mines on stern rails. Bow along +x.
function minelayer(ctx, { x = 0, z = 0, rot = 0, parent, fresh = false } = {}) {
  const { THREE, add, tbox, toon, M } = ctx, g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; (parent || ctx.world).add(g);
  const B = toon({ color: fresh ? '#2a2a30' : '#26262c' }), W = toon({ color: '#ece6d6' }), R = toon({ color: '#8a2a2a' });
  const sh = new THREE.Shape(); sh.moveTo(-16, 2.2); sh.lineTo(14, 2.2); sh.lineTo(17.5, 2.9); sh.quadraticCurveTo(15.5, -0.4, 12, -1.6); sh.lineTo(-13, -1.6); sh.quadraticCurveTo(-16.4, -0.8, -16, 2.2);
  const hg = new THREE.ExtrudeGeometry(sh, { depth: 6, bevelEnabled: false }); hg.translate(0, 0, -3); add(hg, [B, B], 0, 0, 0, g);
  add(tbox(32, 0.5, 6.2, 1), R, 0, -0.9, 0, g, { cast: false });
  add(tbox(29, 0.16, 5.6, 1), M.plank, -0.5, 2.25, 0, g, { cast: false });
  for (const s of [-1, 1]) add(tbox(30, 0.5, 0.1, 1), W, -0.5, 2.7, s * 2.95, g, { cast: false });          // white rail
  add(tbox(6, 2.6, 4.2, 1), W, 5, 3.6, 0, g); add(tbox(4.4, 1.6, 3.8, 1), W, 5.6, 5.7, 0, g); add(tbox(5, 0.2, 4.4, 1), B, 5.6, 6.6, 0, g);   // deckhouse + bridge
  for (let i = 0; i < 4; i++) add(tbox(0.7, 0.6, 0.05, 1), toon({ color: '#1e2a3a' }), 7.85, 5.9, -1.4 + i * 0.95, g, { cast: false });
  add(new THREE.CylinderGeometry(0.85, 0.95, 4.2, 12), B, 3.2, 6.9, 0, g); add(new THREE.CylinderGeometry(0.9, 0.9, 0.7, 12), R, 3.2, 8.7, 0, g);
  add(new THREE.CylinderGeometry(0.15, 0.2, 12, 6), M.wood, 10.5, 8, 0, g); add(new THREE.CylinderGeometry(0.13, 0.18, 10, 6), M.wood, -9, 7, 0, g);
  // stern rails + 26 mines: two rails, 13 per rail
  const mines = [], mm = toon({ color: '#2e3034' }), hm = toon({ color: '#6a6a6a' });
  for (const s of [-1, 1]) add(tbox(13, 0.12, 0.2, 1), M.iron, -9.5, 2.35, s * 1.3, g, { cast: false });
  for (let i = 0; i < 26; i++) { const mg = new THREE.Group(); mg.position.set(-15.5 + (i % 13) * 0.95, 2.95, (i < 13 ? -1 : 1) * 1.3); g.add(mg);
    add(new THREE.SphereGeometry(0.46, 12, 8), mm, 0, 0, 0, mg); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; const h = add(new THREE.CylinderGeometry(0.05, 0.07, 0.3, 5), hm, Math.cos(a) * 0.44, 0.24, Math.sin(a) * 0.44, mg, { cast: false }); h.rotation.set(Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9); }
    add(tbox(0.6, 0.35, 0.6, 1), M.iron, 0, -0.5, 0, mg); mines.push(mg); }
  const fl = flag(ctx, -15.6, 2.4, 0, 'tr', g, 2.4, 3.2);
  return { group: g, mines, flag: fl };
}
// sea mine (anchored): sphere + horns + chain + anchor block. Returns group; its origin is the mine centre.
function seaMine(ctx, parent, x, y, z, chain = 0) {
  const { THREE, add, toon, M } = ctx, g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  add(new THREE.SphereGeometry(1, 16, 12), toon({ color: '#34363a' }), 0, 0, 0, g);
  const up = new THREE.Vector3(0, 1, 0), hm = toon({ color: '#8a8a86' });
  for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2, el = k % 2 ? 0.5 : -0.1, d = new THREE.Vector3(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el));
    const h = add(new THREE.CylinderGeometry(0.08, 0.13, 0.55, 6), hm, d.x * 1.05, d.y * 1.05, d.z * 1.05, g, { cast: false }); h.quaternion.setFromUnitVectors(up, d); }
  add(new THREE.CylinderGeometry(0.1, 0.1, 0.4, 6), hm, 0, 1.15, 0, g, { cast: false });
  if (chain) { add(new THREE.CylinderGeometry(0.05, 0.05, chain, 4), M.iron, 0, -1 - chain / 2, 0, g, { cast: false }); add(ctx.tbox(1.4, 0.9, 1.4, 1), M.iron, 0, -1 - chain, 0, g); }
  return g;
}

// ---------- the Dardanelles map (canvas redrawn when its state changes) ----------
function makeMap(ctx) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const g = c.getContext('2d');
  const tex = ctx.P.tex(c); tex.wrapS = tex.wrapT = ctx.THREE.ClampToEdgeWrapping;
  const mesh = ctx.add(new ctx.THREE.PlaneGeometry(48, 24), new ctx.THREE.MeshBasicMaterial({ map: tex }), LOC.harita[0], 0.3, 0, ctx.world, { cast: false }); mesh.rotation.x = -Math.PI / 2;
  const land = '#e8d6a8', sea = '#7fb2c8', ink = '#3a2a22';
  const X = (lon) => (lon - 25.6) / 3.8 * 2048, Y = (lat) => (41.4 - lat) / 1.8 * 1024, ll = (pts) => pts.map(([lo, la]) => [X(lo), Y(la)]);
  const poly = (pts, fill, w = 5) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fillStyle = fill; g.fill(); if (w) { g.lineWidth = w; g.strokeStyle = ink; g.lineJoin = 'round'; g.stroke(); } };
  const line = (pts, col, w, dash = []) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.setLineDash(dash); g.lineWidth = w; g.strokeStyle = col; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); g.setLineDash([]); };
  const label = (t, x, y, s = 44, col = ink, rot = 0) => { g.save(); g.translate(x, y); g.rotate(rot); g.font = `900 ${s}px Arial Black, Arial`; g.textAlign = 'center'; g.lineWidth = s / 5; g.strokeStyle = '#fff8e6'; g.strokeText(t, 0, 0); g.fillStyle = col; g.fillText(t, 0, 0); g.restore(); };
  const city = (t, lo, la, col = ink, dy = -22, s = 32, dx = 0) => { const x = X(lo), y = Y(la); g.beginPath(); g.arc(x, y, 11, 0, 7); g.fillStyle = col; g.fill(); g.lineWidth = 4; g.strokeStyle = '#fff8e6'; g.stroke(); label(t, x + dx, y + dy, s); };
  const path = (pts, col, k, w = 14, dash = []) => {
    if (k <= 0) return; const P = ll(pts), L = []; let tot = 0; for (let i = 1; i < P.length; i++) { const d = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); L.push(d); tot += d; }
    let rem = tot * Math.min(1, k); const out = [P[0]]; let a = 0;
    for (let i = 1; i < P.length && rem > 0; i++) { const d = L[i - 1], t = Math.min(1, rem / d); out.push([P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t]); a = Math.atan2(P[i][1] - P[i - 1][1], P[i][0] - P[i - 1][0]); rem -= d; }
    line(out, col, w, dash); const [x, y] = out[out.length - 1];
    poly([[x + Math.cos(a) * 30, y + Math.sin(a) * 30], [x + Math.cos(a + 2.5) * 24, y + Math.sin(a + 2.5) * 24], [x + Math.cos(a - 2.5) * 24, y + Math.sin(a - 2.5) * 24]], col, 3);
  };
  const EGE = ll([[25.6, 40.85], [26.05, 40.72], [26.6, 40.62], [26.85, 40.6], [26.62, 40.5], [26.32, 40.37], [26.13, 40.22], [26.16, 40.05], [26.19, 40.02], [26.13, 39.8], [26.06, 39.6], [25.6, 39.6]]);
  const STRAIT = ll([[26.17, 40.05], [26.3, 40.13], [26.37, 40.17], [26.43, 40.23], [26.55, 40.36], [26.66, 40.44], [26.78, 40.48], [26.83, 40.41], [26.69, 40.34], [26.52, 40.22], [26.42, 40.15], [26.36, 40.1], [26.29, 40.03], [26.2, 39.98]]);
  const MAR = ll([[26.74, 40.46], [27.0, 40.62], [27.5, 40.98], [28.0, 41.02], [28.6, 40.98], [29.0, 41.03], [29.08, 40.95], [29.3, 40.76], [29.4, 40.72], [29.4, 40.38], [28.9, 40.36], [28.0, 40.42], [27.5, 40.3], [27.3, 40.46], [27.0, 40.36], [26.8, 40.4]]);
  const BOS = ll([[28.98, 41.0], [29.02, 41.1], [29.06, 41.25], [29.1, 41.4], [29.16, 41.4], [29.1, 41.2], [29.06, 41.03]]);
  let last = '';
  return { tex, draw: (M) => {
    const key = JSON.stringify(M); if (key === last) return; last = key;
    g.fillStyle = land; g.fillRect(0, 0, 2048, 1024);
    g.globalAlpha = 0.07; for (let i = 0; i < 300; i++) { g.fillStyle = i % 2 ? '#fff' : '#000'; g.fillRect((i * 733) % 2048, (i * 911) % 1024, 6, 6); } g.globalAlpha = 1;
    poly(EGE, sea); poly(MAR, sea); poly(BOS, sea, 3); poly(STRAIT, sea, 4);
    label('EGE DENİZİ', X(25.85), Y(40.05), 40, '#1e3a4a', -1.2); label('MARMARA DENİZİ', X(28.1), Y(40.7), 50, '#1e3a4a');
    label('GELİBOLU', X(26.42), Y(40.38), 30, '#5a4a3a', -0.75); label('ANADOLU', X(27.4), Y(39.9), 48, '#5a4a3a'); label('TRAKYA', X(27.3), Y(41.25), 40, '#5a4a3a');
    city('İSTANBUL', 28.98, 41.01, '#b8282b', -26, 36); city('ÇANAKKALE', 26.41, 40.15, '#b8282b', 50, 30, 70);
    if (M.erenkoy) city('ERENKÖY', 26.3, 40.03, '#3a2a22', 50, 28, 20);
    if (M.tabya) for (const [lo, la] of [[26.2, 40.04], [26.19, 40.0], [26.36, 40.14], [26.4, 40.13], [26.37, 40.18], [26.44, 40.15]]) { g.fillStyle = '#b8282b'; g.fillRect(X(lo) - 9, Y(la) - 9, 18, 18); g.strokeStyle = '#fff8e6'; g.lineWidth = 3; g.strokeRect(X(lo) - 9, Y(la) - 9, 18, 18); }
    if (M.mayin) for (let r = 0; r < 9; r++) { const t = r / 8, lo = 26.33 + t * 0.08, la = 40.12 + t * 0.03; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(X(lo - 0.02 + k * 0.012), Y(la + 0.02 - k * 0.012), 4, 0, 7); g.fillStyle = '#1e1e24'; g.fill(); } }
    if (M.donus) { g.globalAlpha = Math.min(1, M.donus); line(ll(Array.from({ length: 30 }, (_, i) => [26.27 + Math.cos(i / 29 * 6.3) * 0.035, 40.06 + Math.sin(i / 29 * 6.3) * 0.02])), '#2a4a8a', 6, [14, 10]); g.globalAlpha = 1; }
    if (M.nusret) { const n = Math.round(26 * Math.min(1, M.nusret)); for (let k = 0; k < n; k++) { g.beginPath(); g.arc(X(26.24 + k * 0.0032), Y(40.035 + k * 0.0011), 5, 0, 7); g.fillStyle = '#c8202a'; g.fill(); } }
    if (M.rota) path([[25.7, 39.85], [26.1, 39.98], [26.3, 40.1], [26.5, 40.27], [26.75, 40.45], [27.6, 40.8], [28.4, 40.9], [28.9, 40.98]], '#2a4a8a', M.rota, 14);
    if (M.rus) { path([[28.95, 41.0], [29.05, 41.15], [29.12, 41.38]], '#2a4a8a', M.rus, 10, [20, 12]); if (M.rus > 0.9) label('RUSYA', X(28.7), Y(41.3), 34, '#2a4a8a'); }
    if (M.geri) path([[26.25, 40.06], [26.05, 39.95], [25.75, 39.8]], '#2a4a8a', M.geri, 14);
    if (M.cikarma) for (const [a, b] of [[[25.8, 40.0], [26.18, 40.05]], [[25.8, 40.3], [26.2, 40.24]]]) path([a, b], '#2a4a8a', M.cikarma, 12, [22, 12]);
    tex.needsUpdate = true;
  } };
}

// ---------- land blocks on the sea ----------
function landTex(ctx) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), r = ctx.P.rng(1915), hs = (h, s, l, a) => `hsla(${h},${s}%,${l}%,${a})`;
  g.fillStyle = '#a8a468'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 90; i++) { g.fillStyle = hs(48 + r() * 30, 30, 42 + r() * 14, .5); g.beginPath(); g.ellipse(r() * 512, r() * 512, 20 + r() * 50, 12 + r() * 30, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 1400; i++) { const x = r() * 512, y = r() * 512; g.strokeStyle = hs(45 + r() * 40, 34, 34 + r() * 26, .9); g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r() * 4 - 2, y - 5 - r() * 7); g.stroke(); }
  return ctx.toon({ map: ctx.P.tex(c, 1, 1) });
}
function slab(ctx, x0, x1, z0, z1, mat, h = 1.2) {
  const { THREE, add, M } = ctx, w = x1 - x0, d = z1 - z0;
  const m = mat.clone(); if (mat.map) { m.map = mat.map.clone(); m.map.repeat.set(w / 40, d / 40); m.map.needsUpdate = true; }
  add(new THREE.BoxGeometry(w + 6, 0.8, d + 6, 1, 1, 1), M.sand, (x0 + x1) / 2, 0.2, (z0 + z1) / 2, ctx.world, { cast: false });
  return add(new THREE.BoxGeometry(w, h, d, Math.ceil(w / 40), 1, Math.ceil(d / 40)), m, (x0 + x1) / 2, h / 2, (z0 + z1) / 2, ctx.world, { cast: false });
}
const hill = (ctx, mat, x, z, r, sy = 0.45) => { const h = ctx.add(new ctx.THREE.SphereGeometry(r, 24, 10), mat, x, -r * 0.25, z, ctx.world, { cast: false }); h.scale.y = sy; return h; };
// earthwork coastal battery: low earth bank + guns pointing toward `face` (+1: +z, -1: -z)
function battery(ctx, x, z, face, FL, n = 4) {
  const { THREE, add, tbox, toon, M } = ctx, earth = toon({ color: '#9a8a5a' }), g = new THREE.Group(); g.position.set(x, 1.2, z); g.rotation.y = face > 0 ? 0 : Math.PI; ctx.world.add(g);
  add(tbox(n * 7 + 8, 2.6, 4, 1), earth, 0, 1.3, 4, g); add(tbox(n * 7 + 8, 1, 10, 1), toon({ color: '#b0a070' }), 0, 0.3, -2, g, { cast: false });
  for (let i = 0; i < n; i++) { const gx = -((n - 1) * 7) / 2 + i * 7; add(new THREE.CylinderGeometry(1.4, 1.6, 1.2, 12), M.iron, gx, 1.2, 1, g);
    const b = add(new THREE.CylinderGeometry(0.32, 0.45, 6, 10), M.iron, gx, 2.4, 3.2, g); b.rotation.x = Math.PI / 2 - 0.12; }
  for (let i = 0; i < 3; i++) add(tbox(3, 2, 3, 1), toon({ color: '#c8b88a' }), -n * 3 - 2 + i * 3.4, 1, -6, g);
  FL.push(flag(ctx, n * 3.5 + 3, 2.6, 4, 'tr', g, 3, 4));
  return g;
}

export function buildWorld(ctx) {
  const { THREE, M, add, tbox, toon } = ctx;
  const sea = S.sea(ctx, { size: 9000, scale: 2 }); sea.position.x = 1500;
  const LAND = landTex(ctx), HILL = toon({ color: '#8f9a5a' }), HILL2 = toon({ color: '#a2a468' });
  S.backdrop(ctx, { seed: 18, hills: 0, mountains: 0, snowCaps: false, near: 700, far: 900, avoid: [] });
  const FLAGS = [];

  // ---------------- BOĞAZ ----------------
  // Asian shore (south) with the Erenköy bay recess at x∈[-400,-120]; European shore (north)
  slab(ctx, -1400, -400, -800, -150, LAND, 1.4); slab(ctx, -400, -120, -800, -232, LAND, 1.4); slab(ctx, -120, 1400, -800, -150, LAND, 1.4);
  slab(ctx, -1400, 1400, 150, 800, LAND, 1.4);
  for (let i = 0; i < 14; i++) hill(ctx, i % 2 ? HILL : HILL2, -1100 + i * 170 + rnd(i, 1) * 60, -320 - rnd(i, 2) * 160, 90 + rnd(i, 3) * 70);
  for (let i = 0; i < 14; i++) hill(ctx, i % 2 ? HILL2 : HILL, -1100 + i * 170 + rnd(i, 4) * 60, 330 + rnd(i, 5) * 160, 90 + rnd(i, 6) * 80, 0.55);
  hill(ctx, HILL, -260, -330, 80, 0.4);
  // forts: Asian side (Hamidiye, Çimenlik) and European side (Mecidiye, Namazgah, Rumeli)
  const FORTS = { hamidiye: [320, -168, 1], cimenlik: [420, -168, 1], rumeli: [300, 168, -1], namazgah: [380, 168, -1], mecid: [160, 168, -1], kumkale: [-700, -168, 1] };
  for (const [x, z, face] of Object.values(FORTS)) battery(ctx, x, z, face, FLAGS);
  // Kilitbahir castle on the European shore + Çanakkale town on the Asian shore
  S.castle(ctx, { x: 360, z: 205, rot: Math.PI, y: 1.4, w: 26, h: 10, banners: false });
  for (let i = 0; i < 26; i++) S.house(ctx, 440 + (i % 9) * 14 + (Math.floor(i / 9) % 2) * 6, -190 - Math.floor(i / 9) * 14, { w: 8, d: 7, h: 4 + (i % 3), y: 1.4, mat: i % 2 ? 'plaster' : 'plaster2', detail: 1 });
  S.forest(ctx, { area: [-1000, -450, -230, -170], n: 30, seed: 9, kinds: ['cypress', 'oak'], y: 1.4 });
  S.forest(ctx, { area: [-80, 260, -230, -175], n: 18, seed: 12, kinds: ['oak', 'cypress'], y: 1.4 });
  S.forest(ctx, { area: [-1000, 120, 180, 260], n: 36, seed: 19, kinds: ['oak', 'cypress'], y: 1.4 });
  for (let i = 0; i < 6; i++) S.house(ctx, -300 + i * 16, -250 - (i % 2) * 12, { w: 7, d: 6, h: 4, y: 1.4, mat: 'plaster', detail: 1 });   // Erenköy village
  // Nusret's mine line in the bay: mines float just under the surface (top shows)
  const MG = new THREE.Group(); ctx.world.add(MG); const MLINE = MINES.map(([x, z]) => { const m = seaMine(ctx, MG, x, -0.55, z); m.scale.setScalar(0.9); return m; });
  // old mine lines across the strait near the narrows (buoys)
  for (let r = 0; r < 6; r++) for (let k = 0; k < 9; k++) add(new THREE.SphereGeometry(0.8, 10, 8), toon({ color: '#3a3c40' }), 120 + r * 30, -0.3, -130 + k * 32, ctx.world, { cast: false });

  // fleets (instanced): UK grey and French darker
  const shipParts = (hullC, darkC) => {
    const sh = new THREE.Shape(); sh.moveTo(-46, 6); sh.lineTo(42, 6); sh.lineTo(50, 7); sh.quadraticCurveTo(46, 0, 40, -3); sh.lineTo(-42, -3); sh.quadraticCurveTo(-48, -2, -46, 6);
    const hull = new THREE.ExtrudeGeometry(sh, { depth: 16, bevelEnabled: false }).translate(0, 0, -8);
    const sup = merge(THREE, [new THREE.BoxGeometry(32, 4, 10).translate(-2, 8, 0), new THREE.BoxGeometry(8, 4, 8).translate(15, 12, 0),
      new THREE.CylinderGeometry(4, 4.4, 3.2, 12).translate(31, 8.6, 0), new THREE.CylinderGeometry(4, 4.4, 3.2, 12).translate(-32, 8.6, 0)]);
    const fun = merge(THREE, [new THREE.CylinderGeometry(1.8, 2.1, 10, 10).translate(-6, 14.5, 0), new THREE.CylinderGeometry(1.8, 2.1, 10, 10).translate(3, 14.5, 0),
      new THREE.CylinderGeometry(0.4, 0.6, 30, 6).translate(10, 21, 0), new THREE.CylinderGeometry(0.3, 0.45, 22, 6).translate(-21, 17, 0)]);
    const guns = merge(THREE, [-1, 1].flatMap((s) => [new THREE.CylinderGeometry(0.42, 0.5, 11, 8).rotateZ(Math.PI / 2).translate(38, 9, s * 1.2), new THREE.CylinderGeometry(0.42, 0.5, 11, 8).rotateZ(Math.PI / 2).translate(-39, 9, s * 1.2)]));
    return [[hull, toon({ color: hullC })], [sup, toon({ color: hullC })], [fun, toon({ color: darkC })], [guns, toon({ color: darkC })], [new THREE.BoxGeometry(94, 1.4, 16.2).translate(-1, -1.6, 0), toon({ color: '#7a2a2a' })]];
  };
  const NUK = 12, NFR = 6, UK = instMesh(ctx, shipParts('#8a929a', '#5a626a'), NUK), FR = instMesh(ctx, shipParts('#6e7480', '#40464e'), NFR);
  const NTR = 10, TRW = instMesh(ctx, (() => { const sh = new THREE.Shape(); sh.moveTo(-7, 2); sh.lineTo(6, 2); sh.lineTo(8, 2.6); sh.quadraticCurveTo(7, -0.4, 5, -1); sh.lineTo(-6, -1); sh.quadraticCurveTo(-7.4, -0.4, -7, 2);
    return [[new THREE.ExtrudeGeometry(sh, { depth: 4, bevelEnabled: false }).translate(0, 0, -2), toon({ color: '#5a3a2a' })], [merge(THREE, [new THREE.BoxGeometry(3, 2.2, 2.6).translate(-1, 3.1, 0), new THREE.CylinderGeometry(0.4, 0.45, 4, 8).translate(0.8, 4, 0), new THREE.CylinderGeometry(0.1, 0.12, 8, 5).translate(4, 6, 0)]), toon({ color: '#d8d0bc' })]]; })(), NTR);
  const O3 = new THREE.Object3D();
  // formation: F = { x, z, cols, dx, dz, rot, show, move:[vx,vz] (applied with F.t), wobble }
  const placeFleet = (MESH, F, n, f, tops) => {
    MESH.forEach((m) => (m.visible = !!F)); if (!F) return;
    const cols = F.cols || n;
    for (let i = 0; i < n; i++) { const r = Math.floor(i / cols), cI = i % cols;
      const x = F.x + (cI - (Math.min(cols, n) - 1) / 2) * (F.dx ?? 0) + r * (F.rx ?? 0) + (rnd(i, 1) - 0.5) * (F.jit ?? 8), z = F.z + (cI - (Math.min(cols, n) - 1) / 2) * (F.dz ?? 60) + r * (F.rz ?? 0) + (rnd(i, 2) - 0.5) * (F.jit ?? 8);
      const rot = (F.rot ?? 0) + (rnd(i, 3) - 0.5) * (F.rj ?? 0.06), bob = Math.sin(f * 0.04 + i) * 0.2;
      O3.position.set(x, bob - 0.4, z); O3.rotation.set(Math.sin(f * 0.03 + i * 1.3) * 0.01, rot, Math.sin(f * 0.035 + i) * 0.01); O3.scale.setScalar(i < (F.show ?? n) ? (F.s || 1) : 0.0001); O3.updateMatrix(); MESH.forEach((m) => m.setMatrixAt(i, O3.matrix));
      if (tops && i < (F.show ?? n)) for (const fx of [-6, 3]) tops.push([x + Math.cos(rot) * fx * (F.s || 1), 20 * (F.s || 1), z - Math.sin(rot) * fx * (F.s || 1)]); }
    MESH.forEach((m) => (m.instanceMatrix.needsUpdate = true));
  };
  // smoke puffs (instanced): A = { x, z, w, d, s, speed, y, col } around an area; funnel smoke from a list of tops
  const smokeMesh = (col, op, n) => { const m = instMesh(ctx, [[new THREE.SphereGeometry(1, 10, 8), new THREE.MeshToonMaterial({ color: col, gradientMap: ctx.grad, transparent: true, opacity: op })]], n)[0]; m.castShadow = false; return m; };
  const NSM = 200, SM = smokeMesh('#e8e4dc', 0.85, NSM), NFS = 240, FS = smokeMesh('#8a8a90', 0.5, NFS), NSP = 60;
  const SP = instMesh(ctx, [[new THREE.ConeGeometry(1, 2, 8).translate(0, 1, 0), new THREE.MeshToonMaterial({ color: '#f4f8fa', gradientMap: ctx.grad, transparent: true, opacity: 0.85 })]], NSP)[0]; SP.castShadow = false;
  const placeSmoke = (A, f) => { SM.visible = !!A; if (!A) return;
    for (let i = 0; i < NSM; i++) { const ph = ((f * 0.012 * (A.speed || 1)) + rnd(i, 1)) % 1, x = A.x + (rnd(i, 2) - 0.5) * (A.w || 300), z = A.z + (rnd(i, 3) - 0.5) * (A.d || 60);
      const s = (0.6 + ph * 3) * (A.s || 1) * (ph < 0.95 ? 1 : 0.0001); O3.position.set(x + ph * 6, (A.y ?? 2) + ph * 7 * (A.s || 1), z); O3.rotation.set(0, 0, 0); O3.scale.setScalar(s); O3.updateMatrix(); SM.setMatrixAt(i, O3.matrix); }
    SM.instanceMatrix.needsUpdate = true; };
  const placeFunnels = (tops, f) => { FS.visible = tops.length > 0; if (!tops.length) return; const per = Math.min(8, Math.max(1, Math.floor(NFS / tops.length)));
    for (let i = 0; i < NFS; i++) { const k = Math.floor(i / per), T = tops[k]; if (!T || k >= tops.length) { O3.scale.setScalar(0.0001); O3.updateMatrix(); FS.setMatrixAt(i, O3.matrix); continue; }
      const ph = ((f * 0.008) + (i % per) / per) % 1, s = (0.7 + ph * 2.6) * (T[3] || 1); O3.position.set(T[0] - ph * 34 * (T[3] || 1), T[1] + ph * 14, T[2] + ph * 10); O3.scale.setScalar(s); O3.updateMatrix(); FS.setMatrixAt(i, O3.matrix); }
    FS.instanceMatrix.needsUpdate = true; };
  // shell splashes around an area: A = { x, z, w, d }
  const placeSplash = (A, f) => { SP.visible = !!A; if (!A) return;
    for (let i = 0; i < NSP; i++) { const cyc = 70 + rnd(i, 4) * 50, ph = ((f + rnd(i, 1) * cyc) % cyc) / cyc, x = A.x + (rnd(i, 2 + Math.floor((f + rnd(i, 1) * cyc) / cyc)) - 0.5) * (A.w || 200), z = A.z + (rnd(i, 3) - 0.5) * (A.d || 60);
      const up = ph < 0.3 ? ph / 0.3 : Math.max(0, 1 - (ph - 0.3) / 0.35); O3.position.set(x, -0.5, z); O3.scale.set((1.2 + up * 0.8) * (A.s || 1), 0.01 + up * 4.5 * (A.s || 1), (1.2 + up * 0.8) * (A.s || 1)); O3.updateMatrix(); SP.setMatrixAt(i, O3.matrix); }
    SP.instanceMatrix.needsUpdate = true; };
  // explosion: orange core + white water column + dark smoke
  const BOOM = new THREE.Group(); ctx.world.add(BOOM);
  const boomCore = add(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({ color: '#ffb040', transparent: true }), 0, 0, 0, BOOM, { cast: false }); boomCore.userData.ndSkip = true;
  const boomCol = add(new THREE.CylinderGeometry(7, 3, 1, 16, 1, true).translate(0, 0.5, 0), toon({ color: '#f4f8fa', transparent: true, opacity: 0.65, side: THREE.DoubleSide }), 0, 0, 0, BOOM, { cast: false });
  const boomSmoke = add(new THREE.SphereGeometry(1, 14, 10), toon({ color: '#3a3a3c', transparent: true, opacity: 0.85 }), 0, 0, 0, BOOM, { cast: false });
  // searchlight beams (transparent cones, no ink)
  const beamGeo = new THREE.CylinderGeometry(0.5, 16, 320, 20, 1, true).translate(0, -160, 0).rotateX(Math.PI / 2);
  const BEAMS = Array.from({ length: 6 }, () => { const piv = new THREE.Group(); ctx.world.add(piv);
    const m = add(beamGeo, new THREE.MeshBasicMaterial({ color: '#fff4c8', transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }), 0, 0, 0, piv, { cast: false });
    m.userData.ndSkip = true; m.renderOrder = 3; const lamp = add(new THREE.SphereGeometry(1.1, 10, 8), new THREE.MeshBasicMaterial({ color: '#fff8e0' }), 0, 0, 0, piv, { cast: false }); lamp.userData.ndSkip = true; piv.visible = false; return { piv, m }; });

  // hero ships (moved per shot with W.hb / W.nus)
  const HB = {
    qe: battleship(ctx, { x: -5000, len: 110, beam: 18, funnels: 2 }), bouvet: battleship(ctx, { x: -5000, len: 90, beam: 16, hull: '#6e7480', dark: '#40464e', kind: 'fr', funnels: 2 }),
    irr: battleship(ctx, { x: -5000, len: 96, kind: 'uk' }), ocean: battleship(ctx, { x: -5000, len: 96, kind: 'uk', hull: '#848c94' }), infl: battleship(ctx, { x: -5000, len: 100, funnels: 3 }),
  };
  Object.values(HB).forEach((h) => FLAGS.push(h.flag));
  const NUS = minelayer(ctx, { x: -5000 }); FLAGS.push(NUS.flag);

  // ---------------- MECİDİYE: the European-side battery (close set; sea toward +z) ----------------
  const MC = LOC.mecidiye, earth = toon({ color: '#a8946a' }), sandbag = toon({ color: '#c8b48a' });
  slab(ctx, MC[0] - 200, MC[0] + 200, -260, 14, LAND, 1.2);
  add(tbox(60, 3, 5, 1), earth, MC[0], 2.6, 10, ctx.world);                                           // parapet
  for (let i = 0; i < 24; i++) add(tbox(1.4, 0.6, 0.9, 1), sandbag, MC[0] - 14 + (i % 12) * 1.5, 4.3 + Math.floor(i / 12) * 0.6, 8.2, ctx.world, { cast: false });
  const BIGGUN = new THREE.Group(); BIGGUN.position.set(MC[0] + 6, 1.2, 4); ctx.world.add(BIGGUN);
  add(new THREE.CylinderGeometry(2.4, 2.7, 0.8, 18), M.iron, 0, 0.4, 0, BIGGUN); for (const s of [-1, 1]) add(tbox(0.4, 2.2, 2.6, 1), toon({ color: '#4a4c4e' }), s * 1.0, 1.7, 0, BIGGUN);
  const barrel = add(new THREE.CylinderGeometry(0.42, 0.62, 9, 14), toon({ color: '#3e4042' }), 0, 2.9, 3.6, BIGGUN); barrel.rotation.x = Math.PI / 2 - 0.14;
  add(new THREE.CylinderGeometry(0.66, 0.66, 1.6, 14), toon({ color: '#3e4042' }), 0, 2.4, -0.2, BIGGUN).rotation.x = Math.PI / 2;
  // shell stack + the broken shell crane (post, fallen jib, dangling hook)
  const shellM = toon({ color: '#8a8a86' }), brass = toon({ color: '#c8a050' });
  for (let i = 0; i < 9; i++) { const s = new THREE.Group(); s.position.set(MC[0] - 8.6 + (i % 3) * 0.6, 1.45 + Math.floor(i / 3) * 0.46, 2.8); s.rotation.z = Math.PI / 2; ctx.world.add(s);
    add(new THREE.CylinderGeometry(0.22, 0.22, 0.9, 10), shellM, 0, 0, 0, s); add(new THREE.ConeGeometry(0.22, 0.4, 10), shellM, 0, 0.65, 0, s); add(new THREE.CylinderGeometry(0.23, 0.23, 0.12, 10), brass, 0, -0.42, 0, s); }
  add(tbox(0.5, 6, 0.5, 1), M.wood, MC[0] - 10.4, 4.2, 0.6, ctx.world);
  const jib = add(tbox(0.4, 0.4, 6, 1), M.wood, MC[0] - 10.2, 3.0, 2.6, ctx.world); jib.rotation.x = 0.8; jib.rotation.y = 0.3;
  add(new THREE.CylinderGeometry(0.03, 0.03, 2.2, 4), M.iron, MC[0] - 9.6, 2.4, 4.4, ctx.world, { cast: false });
  add(new THREE.TorusGeometry(0.25, 0.06, 6, 10, Math.PI * 1.4), M.iron, MC[0] - 9.6, 1.25, 4.4, ctx.world, { cast: false });
  for (let i = 0; i < 6; i++) add(tbox(2.4, 2, 2, 1), toon({ color: '#d8c8a0' }), MC[0] + 16 + (i % 3) * 3, 2.2, -8 - Math.floor(i / 3) * 4, ctx.world);   // tents/huts
  FLAGS.push(flag(ctx, MC[0] + 14, 4.1, 9, 'tr', ctx.world, 3.2, 5));
  S.forest(ctx, { area: [MC[0] - 160, MC[0] + 160, -200, -60], n: 26, seed: 51, kinds: ['oak', 'cypress'], y: 1.2 });
  slab(ctx, MC[0] - 600, MC[0] + 600, 420, 900, LAND, 1.4);
  for (let i = 0; i < 8; i++) hill(ctx, i % 2 ? HILL : HILL2, MC[0] - 500 + i * 140, 520 + rnd(i, 7) * 80, 90 + rnd(i, 8) * 50);

  // ---------------- NUSRET (deck set at night) ----------------
  const NS = LOC.nusret, NUSD = minelayer(ctx, { x: NS[0], z: 0 }); FLAGS.push(NUSD.flag);
  slab(ctx, NS[0] - 700, NS[0] + 700, -620, -330, LAND, 1.4); slab(ctx, NS[0] - 700, NS[0] + 700, 330, 620, LAND, 1.4);
  for (let i = 0; i < 10; i++) { hill(ctx, HILL, NS[0] - 600 + i * 130, -430 - rnd(i, 9) * 60, 80 + rnd(i, 10) * 40); hill(ctx, HILL2, NS[0] - 600 + i * 130, 440 + rnd(i, 11) * 60, 80 + rnd(i, 12) * 40); }

  // ---------------- SUALTI: underwater set (box below the sea surface) ----------------
  const SU = LOC.sualti, UW = new THREE.Group(); UW.position.set(SU[0], 0, 0); ctx.world.add(UW);
  const uwBox = add(new THREE.BoxGeometry(600, 70, 600), new THREE.MeshBasicMaterial({ color: '#2f86a8', side: THREE.BackSide, fog: true }), 0, -35.6, 0, UW, { cast: false }); uwBox.userData.ndSkip = true;
  const bed = add(new THREE.PlaneGeometry(600, 600, 30, 30), toon({ color: '#b8a878' }), 0, -40, 0, UW, { cast: false }); bed.rotation.x = -Math.PI / 2;
  { const pa = bed.geometry.attributes.position; for (let k = 0; k < pa.count; k++) pa.setZ(k, Math.sin(pa.getX(k) * 0.05) * 1.5 + Math.cos(pa.getY(k) * 0.07) * 1.2); bed.geometry.computeVertexNormals(); }
  for (let i = 0; i < 40; i++) { const r = add(new THREE.DodecahedronGeometry(1 + rnd(i, 1) * 2.5, 0), toon({ color: '#6a6a5a' }), (rnd(i, 2) - 0.5) * 300, -39.5, (rnd(i, 3) - 0.5) * 200, UW, { cast: false }); r.scale.y = 0.5; }
  for (let i = 0; i < 30; i++) { const w = add(new THREE.ConeGeometry(0.35, 4 + rnd(i, 4) * 5, 5), toon({ color: '#3a7a4a' }), (rnd(i, 5) - 0.5) * 200, -38, (rnd(i, 6) - 0.5) * 120, UW, { cast: false }); w.rotation.z = (rnd(i, 7) - 0.5) * 0.4; }
  const UWM = Array.from({ length: 26 }, (_, i) => seaMine(ctx, UW, -80 + i * 6.4, -5, 0, 33));
  const shaftM = new THREE.MeshBasicMaterial({ color: '#bfe8ff', transparent: true, opacity: 0.08, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false });
  for (let i = 0; i < 10; i++) { const s = add(new THREE.PlaneGeometry(6, 70), shaftM, -100 + i * 22, -35, -20 + rnd(i, 8) * 30, UW, { cast: false }); s.rotation.z = 0.25; s.userData.ndSkip = true; }
  const UWHULL = new THREE.Group(); UW.add(UWHULL);
  { const sh = new THREE.Shape(); sh.moveTo(-45, 0); sh.lineTo(40, 0); sh.quadraticCurveTo(46, -2, 40, -8); sh.lineTo(-40, -8); sh.quadraticCurveTo(-46, -6, -45, 0);
    add(new THREE.ExtrudeGeometry(sh, { depth: 16, bevelEnabled: false }).translate(0, 0, -8), toon({ color: '#3a4048' }), 0, -0.6, 0, UWHULL); add(tbox(90, 1, 16.2, 1), toon({ color: '#6a2a2a' }), 0, -1.4, 0, UWHULL, { cast: false }); }
  const bubbles = smokeMesh('#d8f4ff', 0.55, 80);

  // ---------------- HARİTA ----------------
  const MAP = makeMap(ctx);

  // ---------------- LONDRA: the Admiralty office ----------------
  const LN = LOC.londra;
  S.room(ctx, { x: LN[0], z: 0, w: 10, d: 8, h: 4.4, wall: 'wallpaper', floor: 'floorWood', window: true, door: true });
  { add(tbox(3.4, 0.12, 1.5, 1), M.wood, LN[0], 0.82, -1.2, ctx.world); for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(tbox(0.12, 0.8, 0.12, 1), M.wood, LN[0] + sx * 1.55, 0.4, -1.2 + sz * 0.6, ctx.world);
    for (let i = 0; i < 4; i++) add(new THREE.PlaneGeometry(0.4, 0.55), toon({ color: '#f2ead6' }), LN[0] - 1 + i * 0.6, 0.89, -1.2 + (i % 2) * 0.2, ctx.world, { cast: false }).rotation.x = -Math.PI / 2;
    const wm = add(new THREE.PlaneGeometry(3.2, 1.6), new THREE.MeshBasicMaterial({ map: MAP.tex }), LN[0] - 1.6, 2.6, -3.88, ctx.world, { cast: false });
    add(tbox(3.4, 1.8, 0.04, 1), M.wood, LN[0] - 1.6, 2.6, -3.9, ctx.world, { cast: false });
    add(new THREE.PlaneGeometry(1.4, 0.9), new THREE.MeshToonMaterial({ map: flagTex(ctx, 'uk'), side: THREE.DoubleSide, gradientMap: ctx.grad }), LN[0] + 3.4, 2.8, -3.88, ctx.world, { cast: false });
    add(new THREE.CylinderGeometry(0.25, 0.2, 0.3, 10), toon({ color: '#d0d0d0' }), LN[0] + 0.9, 1.0, -1.0, ctx.world); }
  S.lamp(ctx, LN[0], 3.6, 0, { intensity: 9, dist: 10 });

  // ---------------- KARARGÂH: Cevat Paşa's headquarters ----------------
  const KR = LOC.karargah;
  S.room(ctx, { x: KR[0], z: 0, w: 10, d: 8, h: 4.4, wall: 'plaster', floor: 'floorWood', window: true, door: false });
  { add(tbox(3.6, 0.14, 2.2, 1), M.wood, KR[0], 0.86, -0.6, ctx.world); for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(tbox(0.14, 0.84, 0.14, 1), M.wood, KR[0] + sx * 1.6, 0.42, -0.6 + sz * 0.9, ctx.world);
    const tm = add(new THREE.PlaneGeometry(3.4, 1.7), new THREE.MeshBasicMaterial({ map: MAP.tex }), KR[0], 0.94, -0.6, ctx.world, { cast: false }); tm.rotation.x = -Math.PI / 2;
    add(new THREE.PlaneGeometry(1.8, 1.1), new THREE.MeshToonMaterial({ map: flagTex(ctx, 'tr'), side: THREE.DoubleSide, gradientMap: ctx.grad }), KR[0], 2.9, -3.88, ctx.world, { cast: false });
    for (let i = 0; i < 3; i++) add(new THREE.CylinderGeometry(0.07, 0.07, 0.2, 6), toon({ color: '#b8282b' }), KR[0] - 0.6 + i * 0.5, 1.03, -0.5 + (i % 2) * 0.3, ctx.world, { cast: false }); }
  S.lamp(ctx, KR[0], 3.6, 0, { intensity: 9, dist: 10 });

  // ---------------- MÜZE: today's Çanakkale shore ----------------
  const MZ = LOC.muze;
  slab(ctx, MZ[0] - 300, MZ[0] + 300, -300, -6, LAND, 1.2);
  add(tbox(160, 1.6, 8, 2), M.stone, MZ[0], 0.8, -4, ctx.world);                                        // quay
  const museum = minelayer(ctx, { x: MZ[0] - 10, z: 9, fresh: true }); FLAGS.push(museum.flag);
  for (let i = 0; i < 6; i++) { add(new THREE.CylinderGeometry(0.08, 0.08, 7, 6), toon({ color: '#d8d8d8' }), MZ[0] - 40 + i * 16, 4.7, -6, ctx.world); FLAGS.push(flag(ctx, MZ[0] - 40 + i * 16, 5.2, -6, 'tr', ctx.world, 2.6, 3)); }
  { const g = new THREE.Group(); g.position.set(MZ[0] + 30, 1.2, -90); ctx.world.add(g); const st = toon({ color: '#d8d4c8' });   // memorial: four pillars + slab on a stepped base
    add(tbox(40, 2, 40, 2), st, 0, 1, 0, g); add(tbox(32, 2, 32, 2), st, 0, 3, 0, g);
    for (const [px, pz] of [[-9, -9], [9, -9], [-9, 9], [9, 9]]) add(tbox(5, 28, 5, 2), st, px, 18, pz, g);
    add(tbox(26, 6, 26, 2), st, 0, 35, 0, g); }
  { const g = new THREE.Group(); g.position.set(MZ[0] - 26, 1.2, -16); ctx.world.add(g); add(tbox(3, 3, 3, 1), M.stone, 0, 1.5, 0, g); add(tbox(3.4, 0.3, 3.4, 1), M.stone, 0, 3.1, 0, g); }   // statue pedestal
  S.forest(ctx, { area: [MZ[0] - 200, MZ[0] + 200, -260, -130], n: 30, seed: 88, kinds: ['cypress', 'oak'], y: 1.2 });
  for (let i = 0; i < 12; i++) S.house(ctx, MZ[0] - 120 + (i % 6) * 18, -40 - Math.floor(i / 6) * 18, { w: 9, d: 8, h: 6 + (i % 3) * 2, y: 1.2, mat: i % 2 ? 'plaster' : 'plaster2', detail: 1 });
  slab(ctx, MZ[0] - 600, MZ[0] + 600, 420, 900, LAND, 1.4);

  const waveAll = (list, f, amp = 0.12) => list.forEach((fl, i) => { if (!fl) return; const pa = fl.geometry.attributes.position, b = fl.userData.base; for (let k = 0; k < pa.count; k++) { const x = b[k * 3]; pa.setZ(k, Math.sin(f * 0.15 + x * 2.4 + i) * amp * (x + 1.3)); } pa.needsUpdate = true; });
  const v3 = new THREE.Vector3();
  return {
    ground: 0,
    update(W, f) {
      waveAll(FLAGS, f);
      const tops = [];
      // hero battleships: W.hb = { key: [x, z, rot, sink 0..1, roll sign] }
      for (const [k, h] of Object.entries(HB)) { const v = W.hb && W.hb[k];
        if (!v) { h.group.position.x = -5000; continue; }
        const sink = v[3] || 0, rs = v[4] ?? 1; h.group.position.set(v[0], Math.sin(f * 0.04 + k.length) * 0.25 - sink * 14, v[1]); h.group.rotation.y = v[2] ?? 0;
        h.inner.rotation.x = rs * (sink * 0.9) + Math.sin(f * 0.03) * 0.008; h.inner.rotation.z = sink * 0.35 * rs;
        if (sink < 0.7 && !W.noFunnel) for (const t of h.tops) { v3.set(...t); h.inner.localToWorld(v3); tops.push([v3.x, v3.y, v3.z, 1.2]); } }
      // Nusret hero in the strait: W.nus = [x, z, rot]; mines left on deck: W.nusMines
      if (W.nus) { NUS.group.position.set(W.nus[0], Math.sin(f * 0.05) * 0.15, W.nus[1]); NUS.group.rotation.y = W.nus[2] ?? 0; } else NUS.group.position.x = -5000;
      const left = W.nusMines ?? 26; NUS.mines.forEach((m, i) => (m.visible = i < left)); NUSD.mines.forEach((m, i) => (m.visible = i < (W.deckMines ?? 26)));
      NUSD.group.position.y = Math.sin(f * 0.05) * 0.12; NUSD.group.rotation.z = Math.sin(f * 0.04) * 0.012;
      MLINE.forEach((m, i) => (m.visible = i < (W.mines ?? 0) && (W.minesX === undefined || MINES[i][0] > W.minesX)));
      UWM.forEach((m, i) => { m.visible = i < (W.uwMines ?? 26); m.rotation.y = Math.sin(f * 0.01 + i) * 0.2; m.position.y = -5 + Math.sin(f * 0.02 + i) * 0.2; });
      UWHULL.position.set(W.uwHull ? W.uwHull[0] : -2000, W.uwHull ? (W.uwHull[1] || 0) : 0, W.uwHull ? (W.uwHull[2] || 0) : 0);
      bubbles.visible = !!W.uw; if (W.uw) { for (let i = 0; i < 80; i++) { const ph = (f * 0.004 + rnd(i, 1)) % 1; O3.position.set(SU[0] - 120 + rnd(i, 2) * 240, -38 + ph * 37, (rnd(i, 3) - 0.5) * 60); O3.scale.setScalar(0.15 + rnd(i, 4) * 0.3); O3.updateMatrix(); bubbles.setMatrixAt(i, O3.matrix); } bubbles.instanceMatrix.needsUpdate = true; }
      placeFleet(UK, W.uk, NUK, f, W.funnels === false ? null : tops); placeFleet(FR, W.fr, NFR, f, W.funnels === false ? null : tops); placeFleet(TRW, W.trawl, NTR, f);
      placeFunnels(W.funnels === false ? [] : tops, f); placeSmoke(W.smoke, f); placeSplash(W.splash, f);
      // explosion W.boom = [x, z, k 0..1]
      BOOM.visible = !!W.boom; if (W.boom) { const [bx, bz, k] = W.boom; BOOM.position.set(bx, 0, bz);
        boomCore.scale.setScalar(k < 0.25 ? 2 + k * 60 : Math.max(0.01, 17 * (1 - (k - 0.25) / 0.35))); boomCore.material.opacity = k < 0.6 ? 1 : 0; boomCore.position.y = 6;
        const col = Math.min(1, k * 3); boomCol.scale.set(1 + k, 2 + col * 46 * (k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3), 1 + k); boomCol.material.opacity = 0.65 * (k < 0.8 ? 1 : (1 - k) / 0.2);
        boomSmoke.scale.setScalar(4 + k * 26); boomSmoke.position.set(-k * 20, 12 + k * 30, 0); }
      // searchlights W.search = [[x, y, z, yaw, amp, speed, pitch], ...]
      BEAMS.forEach((B, i) => { const s = W.search && W.search[i]; B.piv.visible = !!s; if (!s) return; B.piv.position.set(s[0], s[1], s[2]); B.piv.rotation.set(0, s[3] + (s[4] || 0) * Math.sin(f * (s[5] || 0.01) + i * 1.7), 0); B.m.rotation.x = s[6] ?? -0.05; });
      drawMapState(W);
    },
  };
  function drawMapState(W) { MAP.draw(W.map || { tabya: true }); }
}

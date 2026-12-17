// World for "Preveze 1538" (long-form, 16:9). Our own simple low-poly designs.
// One big sea covers every place; land masses sit on it. Places are far apart on the x axis.
import * as S from './sets.js';

export const LOC = {
  deniz: [0, 0, 0], korfez: [0, 0, -320], midilli: [1000, 0, 0], cezayir: [1300, 0, 0], tersane: [1600, 0, 0],
  saray: [1900, 0, 0], konsey: [2100, 0, 0], harita: [2300, 0, 0], turbe: [2600, 0, 0], guverte: [0, 0, 120],
};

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

// ---------- flags (canvas textures) ----------
function flagTex(ctx, kind) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 160; const g = c.getContext('2d');
  const crescent = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(x + r * 0.3, y, r * 0.8, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over'; };
  if (kind === 'osm') { g.fillStyle = '#b8282b'; g.fillRect(0, 0, 256, 160); crescent(110, 80, 46, '#f4f1ea'); crescent(110, 80, 46, '#f4f1ea'); g.fillStyle = '#b8282b'; g.beginPath(); g.arc(110 + 14, 80, 37, 0, 7); g.fill(); }
  else if (kind === 'tr') { g.fillStyle = '#e30a17'; g.fillRect(0, 0, 256, 160); g.fillStyle = '#fff'; g.beginPath(); g.arc(100, 80, 40, 0, 7); g.fill(); g.fillStyle = '#e30a17'; g.beginPath(); g.arc(110, 80, 32, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 7 : 17; g.lineTo(160 + Math.cos(a) * r, 80 + Math.sin(a) * r); } g.fill(); }
  else if (kind === 'liga') { g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, 256, 160); g.fillStyle = '#b8282b'; g.fillRect(108, 0, 40, 160); g.fillRect(0, 60, 256, 40); }
  else if (kind === 'ven') { g.fillStyle = '#a8202a'; g.fillRect(0, 0, 256, 160); g.fillStyle = '#e8b83a'; g.beginPath(); g.ellipse(120, 85, 44, 34, 0, 0, 7); g.fill(); g.beginPath(); g.arc(96, 50, 18, 0, 7); g.fill(); g.fillRect(150, 70, 60, 10); }
  else if (kind === 'papa') { g.fillStyle = '#f2c230'; g.fillRect(0, 0, 128, 160); g.fillStyle = '#f4f1ea'; g.fillRect(128, 0, 128, 160); }
  else if (kind === 'isp') { g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, 256, 160); g.strokeStyle = '#b8282b'; g.lineWidth = 22; g.beginPath(); g.moveTo(20, 10); g.lineTo(236, 150); g.moveTo(236, 10); g.lineTo(20, 150); g.stroke(); }
  return ctx.P.tex(c);
}
function flag(ctx, x, y, z, kind, parent, w = 2.6) {
  const { THREE, add, M } = ctx;
  add(new THREE.CylinderGeometry(0.06, 0.06, 3, 6), M.wood, x, y + 1.5, z, parent);
  const fl = add(new THREE.PlaneGeometry(w, w * 0.62, 8, 3), new THREE.MeshToonMaterial({ map: flagTex(ctx, kind), side: THREE.DoubleSide, gradientMap: ctx.grad }), x + w / 2, y + 3 - w * 0.31, z, parent, { cast: false });
  fl.userData.base = fl.geometry.attributes.position.array.slice(); return fl;
}

// ---------- ships ----------
// galley: long, low, oared; bow (with a ram) points along +x. Returns { group, oars:[...], lantern, sail }
function galley(ctx, { x = 0, z = 0, rot = 0, stripe = '#b8282b', awning = '#b8282b', kind = 'osm', sail = true, len = 26, parent } = {}) {
  const { THREE, M, add, tbox, toon } = ctx, g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; (parent || ctx.world).add(g);
  const L = len / 2, sh = new THREE.Shape(); sh.moveTo(-L, 1.9); sh.lineTo(L, 1.6); sh.lineTo(L + 4, 1.9); sh.lineTo(L + 4, 1.6); sh.lineTo(L - 1, 0.6); sh.quadraticCurveTo(L - 3, -0.6, L - 6, -0.7); sh.lineTo(-L + 3, -0.7); sh.quadraticCurveTo(-L, -0.3, -L, 1.9);
  add(new THREE.ExtrudeGeometry(sh, { depth: 3.6, bevelEnabled: false }), [M.wood, toon({ color: '#5a3a24' })], 0, 0, -1.8, g);
  add(tbox(len - 1, 0.18, 5.2, 1), M.plank, -0.5, 1.8, 0, g);                                   // outrigger deck (oar frame)
  for (const s of [-1, 1]) add(tbox(len - 2, 0.35, 0.14, 1), toon({ color: stripe }), -0.5, 1.45, s * 2.62, g, { cast: false });
  add(tbox(len - 4, 0.5, 0.6, 1), toon({ color: '#6a4a2a' }), 0, 2.15, 0, g);                    // central gangway (corsia)
  // stern castle + awning
  add(tbox(4.2, 1.2, 3.8, 1), M.wood, -L + 2.2, 2.5, 0, g);
  const aw = add(new THREE.CylinderGeometry(2.1, 2.1, 4.4, 14, 1, true, 0, Math.PI), toon({ color: awning, side: THREE.DoubleSide }), -L + 2.2, 3.1, 0, g); aw.rotation.z = Math.PI / 2;
  const lantern = add(new THREE.SphereGeometry(0.42, 10, 8), toon({ color: '#ffe08a', emissive: '#000000' }), -L - 0.5, 4.6, 0, g);
  add(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 6), M.iron, -L - 0.5, 3.7, 0, g);
  // bow platform with a cannon
  add(tbox(3, 0.8, 3.2, 1), M.wood, L - 2.2, 2.2, 0, g); const gun = add(new THREE.CylinderGeometry(0.28, 0.34, 2.6, 10), M.iron, L - 1.0, 2.8, 0, g); gun.rotation.z = Math.PI / 2;
  // mast + lateen yard + sail
  if (sail) { add(new THREE.CylinderGeometry(0.16, 0.22, 12, 8), M.wood, 3, 7.8, 0, g);
    const yard = add(new THREE.CylinderGeometry(0.1, 0.1, 18, 6), M.wood, 3.5, 11.5, 0, g); yard.rotation.z = 1.05; }
  let sl = null;
  if (sail) { const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute([-4.2, 7.0, 0, 11.3, 15.9, 0, 3.4, 3.2, 0], 3)); sg.computeVertexNormals();
    sl = add(sg, toon({ color: kind === 'osm' ? '#f2ece0' : '#ece6d6', side: THREE.DoubleSide }), 0, 0, 0.25, g, { cast: true }); }
  const fl = flag(ctx, -L - 0.2, 3.6, 0, kind, g, 2.4);
  // oars: 16 per side, pivot at the frame edge
  const oars = [], om = M.wood;
  for (const s of [-1, 1]) for (let i = 0; i < 16; i++) {
    const pv = new THREE.Group(); pv.position.set(-L + 5 + i * ((len - 9) / 15), 1.8, s * 2.6); g.add(pv);
    const o = add(new THREE.CylinderGeometry(0.06, 0.06, 7, 5), om, 0, 0, s * 3.2, pv, { cast: false }); o.rotation.x = Math.PI / 2;
    pv.rotation.x = -s * 0.42; pv.userData.s = s; pv.userData.i = i; oars.push(pv);
  }
  // rowers' heads along the benches + a few sailors on the gangway
  const skin = toon({ color: '#e2bf98' }), cap = toon({ color: kind === 'osm' ? '#b8282b' : '#3a3a48' });
  for (const s of [-1, 1]) for (let i = 0; i < 16; i += 2) { add(new THREE.SphereGeometry(0.2, 8, 6), skin, -L + 5 + i * ((len - 9) / 15), 2.12, s * 1.75, g, { cast: false }); add(new THREE.SphereGeometry(0.21, 8, 6, 0, 6.3, 0, 1.4), cap, -L + 5 + i * ((len - 9) / 15), 2.2, s * 1.75, g, { cast: false }); }
  return { group: g, oars, lantern, sail: sl, flag: fl };
}
// Venetian great galleon: tall, square sails, rows of gun ports
function galleon(ctx, { x = 0, z = 0, rot = 0 } = {}) {
  const { THREE, M, add, tbox, toon } = ctx, g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; ctx.world.add(g);
  const sh = new THREE.Shape(); sh.moveTo(-17, 10); sh.lineTo(-11, 10); sh.lineTo(-11, 7); sh.lineTo(10, 7); sh.lineTo(10, 9); sh.lineTo(17, 9.5); sh.lineTo(20, 8); sh.quadraticCurveTo(15, -0.5, 9, -2.5); sh.lineTo(-12, -2.5); sh.quadraticCurveTo(-17, 0, -17, 10);
  const hull = add(new THREE.ExtrudeGeometry(sh, { depth: 9, bevelEnabled: false }), [toon({ color: '#6a4228' }), toon({ color: '#4a2e1c' })], 0, 0, -4.5, g);
  add(tbox(21, 0.2, 8.6, 1), M.plank, -0.5, 6.9, 0, g);
  for (const s of [-1, 1]) {
    add(tbox(32, 0.6, 0.15, 1), toon({ color: '#d9a845' }), 0, 6.2, s * 4.56, g, { cast: false });
    add(tbox(32, 0.5, 0.15, 1), toon({ color: '#a8202a' }), 0, 3.4, s * 4.56, g, { cast: false });
    for (let i = 0; i < 9; i++) { add(tbox(0.9, 0.9, 0.12, 1), toon({ color: '#1e1612' }), -11 + i * 2.7, 4.7, s * 4.6, g, { cast: false });
      const c = add(new THREE.CylinderGeometry(0.22, 0.26, 1.4, 8), M.iron, -11 + i * 2.7, 4.7, s * 5.2, g); c.rotation.x = Math.PI / 2; }
  }
  const masts = [[-9, 22], [1, 28], [11, 20]], sails = [], sm = toon({ color: '#efe7d6', side: THREE.DoubleSide });
  masts.forEach(([mx, h], k) => { add(new THREE.CylinderGeometry(0.3, 0.42, h, 10), M.wood, mx, 7 + h / 2, 0, g);
    for (const [yy, w, hh] of [[0.42, 12 - k * 1.5, 7], [0.75, 9 - k, 5]]) { const yd = add(new THREE.CylinderGeometry(0.14, 0.14, w + 1, 6), M.wood, mx, 7 + h * yy + hh / 2, 0, g); yd.rotation.x = Math.PI / 2;
      const s = add(new THREE.PlaneGeometry(w, hh, 6, 4), sm, mx + 0.4, 7 + h * yy, 0, g); s.rotation.y = Math.PI / 2; sails.push(s); s.userData.base = s.geometry.attributes.position.array.slice(); } });
  const bow = add(new THREE.CylinderGeometry(0.15, 0.2, 12, 6), M.wood, 22, 11, 0, g); bow.rotation.z = -1.1;
  const fl = [flag(ctx, -16, 10, 0, 'ven', g, 4), flag(ctx, 1, 35, 0, 'ven', g, 3.2)];
  const lantern = add(new THREE.SphereGeometry(0.6, 10, 8), toon({ color: '#ffe08a' }), -17.5, 12.5, 0, g);
  return { group: g, sails, flags: fl, lantern, hull };
}

// ---------- the Mediterranean map (canvas redrawn when its state changes) ----------
function makeMap(ctx) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const g = c.getContext('2d');
  const tex = ctx.P.tex(c); tex.wrapS = tex.wrapT = ctx.THREE.ClampToEdgeWrapping;
  const mesh = ctx.add(new ctx.THREE.PlaneGeometry(48, 24), new ctx.THREE.MeshBasicMaterial({ map: tex }), LOC.harita[0], 0.3, 0, ctx.world, { cast: false }); mesh.rotation.x = -Math.PI / 2;
  const land = '#e8d6a8', sea = '#7fb2c8', ink = '#3a2a22';
  const X = (lon) => (lon + 6) / 42 * 2048, Y = (lat) => (49 - lat) / 21 * 1024, ll = (pts) => pts.map(([lo, la]) => [X(lo), Y(la)]);
  const poly = (pts, fill, w = 5) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fillStyle = fill; g.fill(); if (w) { g.lineWidth = w; g.strokeStyle = ink; g.lineJoin = 'round'; g.stroke(); } };
  const line = (pts, col, w, dash = []) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.setLineDash(dash); g.lineWidth = w; g.strokeStyle = col; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); g.setLineDash([]); };
  const label = (t, x, y, s = 44, col = ink) => { g.font = `900 ${s}px Arial Black, Arial`; g.textAlign = 'center'; g.lineWidth = s / 5; g.strokeStyle = '#fff8e6'; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); };
  const city = (t, lo, la, col = ink, dy = -22, s = 32, dx = 0) => { const x = X(lo), y = Y(la); g.beginPath(); g.arc(x, y, 11, 0, 7); g.fillStyle = col; g.fill(); g.lineWidth = 4; g.strokeStyle = '#fff8e6'; g.stroke(); label(t, x + dx, y + dy, s); };
  const path = (pts, col, k, w = 14, dash = []) => {
    if (k <= 0) return; const P = ll(pts), L = []; let tot = 0; for (let i = 1; i < P.length; i++) { const d = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); L.push(d); tot += d; }
    let rem = tot * Math.min(1, k); const out = [P[0]]; let a = 0;
    for (let i = 1; i < P.length && rem > 0; i++) { const d = L[i - 1], t = Math.min(1, rem / d); out.push([P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t]); a = Math.atan2(P[i][1] - P[i - 1][1], P[i][0] - P[i - 1][0]); rem -= d; }
    line(out, col, w, dash); const [x, y] = out[out.length - 1];
    poly([[x + Math.cos(a) * 30, y + Math.sin(a) * 30], [x + Math.cos(a + 2.5) * 24, y + Math.sin(a + 2.5) * 24], [x + Math.cos(a - 2.5) * 24, y + Math.sin(a - 2.5) * 24]], col, 3);
  };
  const MED = ll([[-5.6, 36.0], [-4.4, 36.7], [-2.1, 36.7], [-0.4, 38.4], [-0.3, 39.5], [0.9, 40.8], [2.2, 41.4], [3.2, 42.2], [3.5, 43.3], [6, 43.1], [7.5, 43.8], [8.9, 44.4], [10.3, 43.5], [11.2, 42.4], [12.5, 41.5], [14.2, 40.8], [15.6, 40.0], [15.8, 38.2], [16.6, 38.4], [17.1, 39.0], [16.6, 39.9], [17.2, 40.4], [18.5, 40.1], [18.0, 40.6], [17.0, 41.1], [15.6, 41.9], [14.0, 42.6], [12.4, 44.2], [12.3, 45.4], [13.7, 45.6], [14.5, 45.2], [15.9, 43.5], [17.5, 43.0], [18.5, 42.4], [19.4, 41.8], [19.4, 40.5], [20.0, 39.6], [20.7, 39.0], [21.1, 38.4], [21.7, 36.8], [22.4, 36.4], [23.2, 36.4], [23.0, 37.3], [24.0, 37.7], [23.1, 38.2], [22.9, 39.3], [22.9, 40.6], [24.4, 40.9], [26.0, 40.8], [26.2, 40.1], [26.2, 39.5], [26.8, 39.0], [26.7, 38.3], [27.3, 37.0], [28, 36.7], [30.5, 36.3], [32.5, 36.1], [34, 36.3], [36.1, 36.8], [35.9, 35.4], [35.0, 33.0], [34.5, 31.5], [32.3, 31.2], [29.9, 31.2], [25, 31.7], [23, 32.6], [20.1, 32.1], [19.0, 30.3], [15.5, 31.5], [13.2, 32.9], [11, 33.5], [10.2, 34.3], [11.0, 35.7], [10.3, 36.9], [9.0, 37.3], [7.8, 36.9], [5.1, 36.8], [3.06, 36.77], [1.0, 36.5], [-0.6, 35.7], [-2.0, 35.1], [-5.3, 35.9]]);
  const ISL = [[[12.4, 38.1], [13.4, 38.2], [15.6, 38.3], [15.1, 36.7], [12.5, 37.6]], [[8.4, 41.0], [9.8, 41.1], [9.6, 39.1], [8.5, 38.9]], [[8.6, 43.0], [9.5, 42.9], [9.3, 41.4], [8.8, 41.6]],
    [[23.6, 35.6], [26.3, 35.3], [26.1, 35.0], [23.6, 35.2]], [[32.3, 35.1], [34.6, 35.7], [34.0, 34.6], [32.6, 34.7]], [[27.7, 36.4], [28.2, 36.2], [27.8, 35.9]], [[25.9, 39.35], [26.6, 39.35], [26.5, 38.95], [25.9, 39.05]], [[2.4, 39.8], [3.4, 39.9], [3.3, 39.3], [2.4, 39.5]], [[19.7, 39.8], [20.1, 39.7], [19.9, 39.4]]].map(ll);
  const BLACK = ll([[28, 41.6], [29.1, 41.2], [31, 41.1], [33, 42.0], [35, 42.1], [36.5, 41.3], [38, 41.0], [40, 41.0], [41.6, 41.6], [41.7, 42.5], [40, 43.4], [37.5, 44.7], [36.5, 45.3], [35, 45], [33.5, 44.5], [32.5, 45.4], [30.7, 46.5], [29.7, 45.3], [28.6, 44.3], [27.9, 42.7]]);
  const OSM = [ll([[19.4, 41.8], [18.6, 43.2], [19.2, 44.9], [21.5, 45.0], [22.6, 44.6], [24.5, 44.0], [28.6, 44.3], [27.9, 42.7], [28, 41.6], [26.0, 40.8], [24.4, 40.9], [22.9, 40.6], [22.9, 39.3], [24.0, 37.7], [23.2, 36.4], [21.7, 36.8], [21.1, 38.4], [20.7, 39.0], [20.0, 39.6], [19.4, 40.5]]),
    ll([[26.2, 40.1], [26.8, 39.0], [27.3, 37.0], [30.5, 36.3], [34, 36.3], [36.1, 36.8], [38, 36.9], [42.5, 37.2], [42, 41.5], [40, 41.0], [36.5, 41.3], [33, 42.0], [29.1, 41.2]]),
    ll([[36.1, 36.8], [35.9, 35.4], [35.0, 33.0], [34.5, 31.5], [32.3, 31.2], [29.9, 31.2], [25, 31.7], [25, 28.5], [36, 28.5], [38.5, 33], [39, 36.8]]),
    ll([[-1, 35.5], [1.0, 36.5], [3.06, 36.77], [5.1, 36.8], [7.8, 36.9], [8.2, 34.2], [-1, 33.6]])];
  let last = '';
  return (M) => {
    const key = JSON.stringify(M); if (key === last) return; last = key;
    g.fillStyle = land; g.fillRect(0, 0, 2048, 1024);
    g.globalAlpha = 0.07; for (let i = 0; i < 300; i++) { g.fillStyle = i % 2 ? '#fff' : '#000'; g.fillRect((i * 733) % 2048, (i * 911) % 1024, 6, 6); } g.globalAlpha = 1;
    if (M.osm) { g.globalAlpha = 0.32 * Math.min(1, M.osm); OSM.forEach((p) => poly(p, '#c0353a', 0)); g.globalAlpha = 1; }
    poly(MED, sea); poly(BLACK, sea); poly(ll([[-6, 30], [-5.6, 36.0], [-6, 37]]), sea, 0);
    ISL.forEach((p) => poly(p, land, 4));
    if (M.labels !== false) { label('AKDENİZ', X(17.5), Y(34.4), 52, '#1e3a4a'); label('KARADENİZ', X(34), Y(43.4), 40, '#1e3a4a'); label('İSPANYA', X(-3), Y(40.2), 40, '#5a4a3a'); label('İTALYA', X(12.6), Y(43.0), 34, '#5a4a3a'); label('ANADOLU', X(32.5), Y(39.2), 44, '#5a4a3a'); label('KUZEY AFRİKA', X(6), Y(32.4), 40, '#5a4a3a'); }
    city('İSTANBUL', 28.98, 41.01, '#b8282b'); city('VENEDİK', 12.33, 45.44, '#3a2a22', -22, 30); city('ROMA', 12.5, 41.9, '#3a2a22', -22, 30); city('CENEVİZ', 8.93, 44.41, '#3a2a22', -22, 30, -40);
    city('CEZAYİR', 3.06, 36.77, '#b8282b', 44); if (M.midilli) city('MİDİLLİ', 26.3, 39.1, '#b8282b', -26, 32); if (M.preveze) city('PREVEZE', 20.75, 38.96, '#b8282b', 46, 38, -40);
    if (M.tunus) city('TUNUS', 10.2, 36.8, '#3a2a22', 44, 28); if (M.rodos) city('RODOS', 28.0, 36.3, '#3a2a22', 44, 28);
    if (M.andalus) for (let i = 0; i < 3; i++) path([[-4.5 + i, 37.2 - i * 0.2], [-1 + i * 0.8, 36.3], [1 + i * 1.1, 36.6 - i * 0.1]], '#2f6a4a', Math.min(1, M.andalus * 1.3 - i * 0.12), 10, [22, 14]);
    if (M.toIst) path([[3.06, 36.77], [9.5, 37.6], [15.2, 36.2], [21.5, 35.9], [25.0, 37.0], [26.2, 39.6], [28.9, 40.95]], '#b8282b', M.toIst, 14);
    if (M.liga) { path([[12.33, 45.3], [14.5, 43.5], [18.0, 41.4], [19.7, 39.8]], '#2a4a8a', M.liga, 12); path([[8.93, 44.3], [9.9, 42.2], [11.5, 39.3], [15.4, 38.9], [18.8, 39.3], [19.6, 39.6]], '#2a4a8a', M.liga, 12); path([[-0.4, 39.4], [4.5, 38.8], [11.5, 38.6], [16.2, 38.6], [19.5, 39.5]], '#2a4a8a', M.liga, 12); }
    if (M.toPrev) path([[28.9, 40.95], [26.3, 40.0], [25.0, 37.5], [23.4, 36.2], [21.4, 36.6], [20.9, 38.2], [20.72, 38.94]], '#b8282b', M.toPrev, 14);
    if (M.zafer > 0) { g.globalAlpha = Math.min(1, M.zafer); label('« TÜRK GÖLÜ »', X(17.5), Y(32.9), 46, '#b8282b'); g.globalAlpha = 1; }
    tex.needsUpdate = true;
  };
}

// ---------- land blocks on the sea ----------
function landTex(ctx) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), r = ctx.P.rng(1538), hs = (h, s, l, a) => `hsla(${h},${s}%,${l}%,${a})`;
  g.fillStyle = '#a8a860'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 90; i++) { g.fillStyle = hs(55 + r() * 30, 34, 42 + r() * 14, .5); g.beginPath(); g.ellipse(r() * 512, r() * 512, 20 + r() * 50, 12 + r() * 30, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 1400; i++) { const x = r() * 512, y = r() * 512; g.strokeStyle = hs(50 + r() * 40, 38, 34 + r() * 26, .9); g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r() * 4 - 2, y - 5 - r() * 7); g.stroke(); }
  const m = ctx.toon({ map: ctx.P.tex(c, 1, 1) }); return m;
}
// a flat land slab (rect) at sea level, with a sandy beach rim
function slab(ctx, x0, x1, z0, z1, mat, h = 1.2) {
  const { THREE, add, M } = ctx, w = x1 - x0, d = z1 - z0;
  const m = mat.clone(); if (mat.map) { m.map = mat.map.clone(); m.map.repeat.set(w / 40, d / 40); m.map.needsUpdate = true; }
  add(new THREE.BoxGeometry(w + 6, 0.8, d + 6, 1, 1, 1), M.sand, (x0 + x1) / 2, 0.2, (z0 + z1) / 2, ctx.world, { cast: false });
  return add(new THREE.BoxGeometry(w, h, d, Math.ceil(w / 40), 1, Math.ceil(d / 40)), m, (x0 + x1) / 2, h / 2, (z0 + z1) / 2, ctx.world, { cast: false });
}

export function buildWorld(ctx) {
  const { THREE, M, add, tbox, box, toon } = ctx;
  const sea = S.sea(ctx, { size: 9000, scale: 2 }); sea.position.x = 1300;
  const LAND = landTex(ctx);
  S.backdrop(ctx, { seed: 38, hills: 16, mountains: 10, snowCaps: false, near: 380, far: 640, avoid: [[0, 300, 260]] });
  const FLAGS = [], OARS = [], LANTERNS = [];

  // ---------------- DENİZ / KÖRFEZ: the Preveza strait ----------------
  // north shore with a narrow strait at x∈[-16,16]; behind it the gulf (korfez, z≈-320), closed by land at z≈-470
  slab(ctx, -700, -16, -265, -200, LAND, 1.4); slab(ctx, 16, 700, -265, -205, LAND, 1.4);
  slab(ctx, -700, 700, -620, -470, LAND, 1.4);
  slab(ctx, -700, -260, -470, -265, LAND, 1.4); slab(ctx, 260, 700, -470, -265, LAND, 1.4);
  // Preveza castle (west of the strait) on a low hill
  { const PX = -46, PZ = -226, hill = add(new THREE.SphereGeometry(30, 32, 12), LAND, PX, -14, PZ, ctx.world); hill.scale.y = 0.62;
    const n = 6, R = 14, pts = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; pts.push([PX + Math.cos(a) * R, PZ + Math.sin(a) * R]); }
    pts.forEach(([x, z], i) => {
      add(new THREE.CylinderGeometry(2.6, 3, 12, 12), M.stone, x, 9, z, ctx.world); add(new THREE.CylinderGeometry(3.1, 3.1, 0.5, 12), toon({ color: '#9a8a70' }), x, 15.2, z, ctx.world);
      const [x2, z2] = pts[(i + 1) % n], L = Math.hypot(x2 - x, z2 - z); const w = add(tbox(L, 9, 2.2, 2), M.stone, (x + x2) / 2, 7.5, (z + z2) / 2, ctx.world); w.rotation.y = -Math.atan2(z2 - z, x2 - x);
      if (i % 2 === 0) FLAGS.push(flag(ctx, x, 15.4, z, 'osm', ctx.world, 3));
    });
    for (let i = 0; i < 3; i++) S.house(ctx, PX - 5 + i * 5, PZ - 2, { w: 4, d: 4, h: 3, y: 4, detail: 1, mat: 'plaster' });
  }
  // Aktion point (east of the strait): Ottoman earthwork battery
  const AKT = [44, -214];
  { add(tbox(26, 2.2, 8, 1), toon({ color: '#9a8a5a' }), AKT[0], 2.2, AKT[1] + 6, ctx.world);
    for (let i = 0; i < 4; i++) { const g = new THREE.Group(); g.position.set(AKT[0] - 9 + i * 6, 3.3, AKT[1] + 9); g.rotation.y = Math.PI / 2; ctx.world.add(g);
      const b = add(new THREE.CylinderGeometry(0.4, 0.5, 3, 10), M.iron, 0, 0.6, 0, g); b.rotation.z = Math.PI / 2 - 0.1; for (const s of [-1, 1]) add(new THREE.CylinderGeometry(0.6, 0.6, 0.2, 12), M.wood, -0.5, 0.2, s * 0.6, g).rotation.x = Math.PI / 2; }
    for (let i = 0; i < 6; i++) { const t = add(new THREE.ConeGeometry(2.2, 3, 10), toon({ color: i % 2 ? '#f2ece0' : '#e8d8b0' }), AKT[0] - 14 + i * 5.5, 2.9, AKT[1] - 8, ctx.world); }
    FLAGS.push(flag(ctx, AKT[0] + 12, 3.3, AKT[1] + 6, 'osm', ctx.world, 3)); }
  S.forest(ctx, { area: [-300, -90, -262, -212], n: 30, seed: 9, kinds: ['cypress', 'oak'], y: 1.4 });
  S.forest(ctx, { area: [90, 320, -262, -212], n: 26, seed: 19, kinds: ['oak', 'cypress'], y: 1.4 });

  // ---------------- fleets (instanced) ----------------
  const NO = 120, NL = 170;
  const galleyParts = (stripe, sailCol, cap) => {
    const sh = new THREE.Shape(); sh.moveTo(-12, 1.9); sh.lineTo(13, 1.6); sh.lineTo(17, 1.9); sh.lineTo(17, 1.6); sh.lineTo(12, 0.6); sh.quadraticCurveTo(10, -0.6, 7, -0.7); sh.lineTo(-9, -0.7); sh.quadraticCurveTo(-12, -0.3, -12, 1.9);
    const hull = new THREE.ExtrudeGeometry(sh, { depth: 3.6, bevelEnabled: false }).translate(0, 0, -1.8);
    const frame = new THREE.BoxGeometry(25, 0.2, 5.4).translate(0, 1.8, 0);
    const oarsG = []; for (const s of [-1, 1]) for (let i = 0; i < 12; i++) oarsG.push(new THREE.BoxGeometry(0.16, 0.12, 6).rotateX(s * 0.45).translate(-8 + i * 1.7, 0.8, s * 5.2));
    const merge = (list) => { const pos = [], idx = []; let o = 0; for (const gg of list) { const ng = gg.toNonIndexed(); const p = ng.attributes.position.array; for (let k = 0; k < p.length; k++) pos.push(p[k]); } const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.computeVertexNormals(); return out; };
    const mast = new THREE.CylinderGeometry(0.16, 0.22, 12, 6).translate(3, 7.8, 0);
    const sailG = new THREE.BufferGeometry(); sailG.setAttribute('position', new THREE.Float32BufferAttribute([-4.2, 7.0, 0.25, 11.3, 15.9, 0.25, 3.4, 3.2, 0.25], 3)); sailG.computeVertexNormals();
    const stern = new THREE.CylinderGeometry(2.1, 2.1, 4.4, 10, 1, true, 0, Math.PI).rotateZ(Math.PI / 2).translate(-10, 3.1, 0);
    return [[hull, M.wood], [frame, toon({ color: stripe })], [merge(oarsG), M.wood], [mast, M.wood], [sailG, toon({ color: sailCol, side: THREE.DoubleSide })], [stern, toon({ color: cap, side: THREE.DoubleSide })]];
  };
  const OTT = instMesh(ctx, galleyParts('#b8282b', '#f2ece0', '#b8282b'), NO);
  const LIG = instMesh(ctx, galleyParts('#2a4a8a', '#e6dfcf', '#d9a845'), NL);
  const NBIG = 24, BIG = instMesh(ctx, (() => { const h = new THREE.BoxGeometry(26, 7, 8).translate(0, 2.5, 0), c1 = new THREE.BoxGeometry(7, 4, 8).translate(-10, 7.5, 0), m1 = new THREE.CylinderGeometry(0.3, 0.3, 22, 6).translate(0, 15, 0), s1 = new THREE.PlaneGeometry(10, 7).rotateY(Math.PI / 2).translate(0.3, 15, 0), s2 = new THREE.PlaneGeometry(8, 6).rotateY(Math.PI / 2).translate(-8, 13, 0);
    return [[h, toon({ color: '#5a3a24' })], [c1, toon({ color: '#6a4228' })], [m1, M.wood], [s1, toon({ color: '#efe7d6', side: THREE.DoubleSide })], [s2, toon({ color: '#efe7d6', side: THREE.DoubleSide })]]; })(), NBIG);
  const O3 = new THREE.Object3D();
  // formation → position of galley i: line across x facing ±z, crescent bends the wings forward, gulf = parked in rows
  const formPos = (F, i, n, f) => {
    const cols = F.cols || 40, row = Math.floor(i / cols), col = i % cols, nc = Math.min(cols, n - row * cols), t = nc > 1 ? col / (nc - 1) * 2 - 1 : 0;
    let x = F.x + t * (F.w || 380) / 2, z = F.z - row * (F.gap || 26) * (F.face || 1), rot = (F.face || 1) > 0 ? -Math.PI / 2 : Math.PI / 2;
    if (F.form === 'crescent') z += (F.face || 1) * (1 - t * t) * -(F.bend || 40) + (F.face || 1) * (F.bend || 40);
    if (F.form === 'gulf') { x = F.x + (col - cols / 2) * 11; z = F.z - row * 34; rot = Math.PI; }
    if (F.scatter) { x += (rnd(i, 3) - 0.5) * 120 * F.scatter; z += (rnd(i, 4) - 0.5) * 90 * F.scatter + F.scatter * 60 * (F.face || 1) * -1; rot += (rnd(i, 5) - 0.5) * 2 * F.scatter; }
    x += (rnd(i, 1) - 0.5) * 3; z += (rnd(i, 2) - 0.5) * 3 + (F.move || 0) * (F.face || 1);
    return [x, z, rot];
  };
  const placeFleet = (MESH, F, n, f) => {
    MESH.forEach((m) => (m.visible = !!F)); if (!F) return;
    for (let i = 0; i < n; i++) { const [x, z, rot] = formPos(F, i, n, f), bob = Math.sin(f * 0.05 + i) * 0.12;
      O3.position.set(x, bob - 0.1, z); O3.rotation.set(Math.sin(f * 0.04 + i * 1.3) * 0.02, rot, Math.sin(f * 0.05 + i) * 0.015); O3.scale.setScalar(i < (F.show ?? n) ? 1 : 0.0001); O3.updateMatrix(); MESH.forEach((m) => m.setMatrixAt(i, O3.matrix)); }
    MESH.forEach((m) => (m.instanceMatrix.needsUpdate = true));
  };
  // cannon smoke puffs (instanced spheres)
  const NSM = 160, SM = instMesh(ctx, [[new THREE.SphereGeometry(1, 10, 8), new THREE.MeshToonMaterial({ color: '#e8e4dc', gradientMap: ctx.grad, transparent: true, opacity: 0.85 })]], NSM)[0]; SM.castShadow = false;
  const placeSmoke = (W, f) => { const A = W.smoke; SM.visible = !!A; if (!A) return;
    for (let i = 0; i < NSM; i++) { const ph = ((f * 0.012 * (A.speed || 1)) + rnd(i, 1)) % 1, x = A.x + (rnd(i, 2) - 0.5) * (A.w || 300), z = A.z + (rnd(i, 3) - 0.5) * (A.d || 60);
      const s = (0.6 + ph * 3) * (A.s || 1) * (ph < 0.95 ? 1 : 0.0001); O3.position.set(x + ph * 6, 2 + ph * 7, z); O3.rotation.set(0, 0, 0); O3.scale.setScalar(s); O3.updateMatrix(); SM.setMatrixAt(i, O3.matrix); }
    SM.instanceMatrix.needsUpdate = true; };

  // hero ships near the camera spots
  const HERO = [];
  const hg = (o) => { const h = galley(ctx, o); HERO.push(h); OARS.push(...h.oars); LANTERNS.push(h.lantern); FLAGS.push(h.flag); return h; };
  const G = LOC.guverte;                                              // close-up galley (deck scenes): bow toward +x
  const DECK = hg({ x: G[0], z: G[2], rot: 0, kind: 'osm', sail: false });
  const ESC = [hg({ x: G[0] - 30, z: G[2] + 26, kind: 'osm' }), hg({ x: G[0] + 34, z: G[2] + 30, kind: 'osm', sail: false }), hg({ x: G[0] + 6, z: G[2] - 40, kind: 'osm' })];
  const KAL = galleon(ctx, { x: 60, z: 260, rot: Math.PI }); LANTERNS.push(KAL.lantern); FLAGS.push(...KAL.flags);
  const LIGH = [hg({ x: -80, z: 300, rot: Math.PI / 2, kind: 'liga', stripe: '#2a4a8a', awning: '#d9a845' }), hg({ x: 120, z: 310, rot: Math.PI / 2, kind: 'liga', stripe: '#2a4a8a', awning: '#d9a845' })];
  const DORIA = hg({ x: -20, z: 360, rot: Math.PI / 2, kind: 'liga', stripe: '#1e1e24', awning: '#a8202a' });

  // ---------------- MİDİLLİ: the island village ----------------
  const MD = LOC.midilli;
  slab(ctx, MD[0] - 120, MD[0] + 120, -160, -14, LAND, 1.2);
  for (let i = 0; i < 9; i++) S.house(ctx, MD[0] - 40 + (i % 5) * 14 + (i > 4 ? 7 : 0), -30 - Math.floor(i / 5) * 16, { w: 7, d: 6, h: 4 + (i % 3), y: 1.2, mat: i % 2 ? 'plaster' : 'plaster2', detail: 1 });
  S.forest(ctx, { area: [MD[0] - 110, MD[0] + 110, -150, -60], n: 26, seed: 31, kinds: ['oak', 'cypress'], y: 1.2 });
  add(tbox(4, 0.5, 26, 1), M.plank, MD[0] + 22, 1.0, -2, ctx.world); for (let i = 0; i < 5; i++) add(new THREE.CylinderGeometry(0.25, 0.25, 3, 6), M.wood, MD[0] + 20.5 + (i % 2) * 3, 0, -12 + i * 5, ctx.world);
  const boat = S.ship(ctx, { x: MD[0] + 30, z: 8, len: 12, sail: '#efe6d2', stripe: '#2a6a8a' });

  // ---------------- CEZAYİR: white city on a hill above the harbour ----------------
  const CZ = LOC.cezayir;
  slab(ctx, CZ[0] - 160, CZ[0] + 160, -200, -16, LAND, 1.2);
  const czHill = add(new THREE.SphereGeometry(70, 32, 14), LAND, CZ[0], -34, -90, ctx.world); czHill.scale.set(1.5, 1, 1);
  for (let i = 0; i < 46; i++) { const x = CZ[0] - 70 + (i % 10) * 15 + (Math.floor(i / 10) % 2) * 6, z = -28 - Math.floor(i / 10) * 13, hy = Math.max(1.2, 34 - Math.hypot((x - CZ[0]) / 1.5, z + 90) * 0.5 - 34 + 34 * 0.95);
    const y = Math.max(1.2, -34 + Math.sqrt(Math.max(0, 70 * 70 - ((x - CZ[0]) / 1.5) ** 2 - (z + 90) ** 2)));
    add(tbox(9, 6, 8, 1), toon({ color: i % 4 ? '#f4f1ea' : '#ece4d4' }), x, y + 2.5, z, ctx.world); if (i % 7 === 0) add(new THREE.SphereGeometry(2.4, 12, 6, 0, 6.3, 0, 1.6), toon({ color: '#f4f1ea' }), x, y + 5.5, z, ctx.world); }
  { const y = 34; add(tbox(30, 10, 20, 2), toon({ color: '#e0d6c0' }), CZ[0], y + 5, -96, ctx.world); FLAGS.push(flag(ctx, CZ[0], y + 10, -96, 'osm', ctx.world, 4));
    add(new THREE.CylinderGeometry(1.4, 1.6, 20, 10), toon({ color: '#f4f1ea' }), CZ[0] + 30, y + 6, -70, ctx.world); add(new THREE.ConeGeometry(1.8, 4, 10), toon({ color: '#2f6a4a' }), CZ[0] + 30, y + 18, -70, ctx.world); }
  add(tbox(200, 5, 4, 2), M.stone, CZ[0], 2.5, -18, ctx.world);                       // sea wall
  add(tbox(6, 3, 70, 2), M.stone, CZ[0] + 70, 1.2, 15, ctx.world);                    // the mole
  const CZG = [hg({ x: CZ[0] - 20, z: 14, rot: 0, kind: 'osm' }), hg({ x: CZ[0] + 30, z: 30, rot: 0, kind: 'osm', sail: false }), hg({ x: CZ[0] + 15, z: 6, rot: Math.PI, kind: 'osm' })];

  // ---------------- TERSANE: Istanbul shipyard on the Golden Horn ----------------
  const TS = LOC.tersane;
  slab(ctx, TS[0] - 200, TS[0] + 200, -200, -6, LAND, 1.2);
  const SHEDS = [];
  for (let i = 0; i < 6; i++) { const x = TS[0] - 75 + i * 30, g = new THREE.Group(); g.position.set(x, 1.2, -34); ctx.world.add(g); SHEDS.push(g);
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) add(tbox(0.8, 9, 0.8, 1), M.wood, s * 9, 4.5, -18 + k * 10, g);
    const roof = add(new THREE.CylinderGeometry(10.5, 10.5, 34, 4, 1, true, Math.PI / 4, Math.PI / 2), toon({ color: '#a8583c', side: THREE.DoubleSide }), 0, 8.6, -3, g); roof.rotation.x = Math.PI / 2; roof.scale.set(1, 1, 0.45);
    // a hull on the slipway: keel + ribs (unfinished) or planked
    add(tbox(1, 1, 28, 1), M.wood, 0, 0.9, -3, g);
    if (i % 2 === 0) for (let k = 0; k < 9; k++) { const r = add(new THREE.TorusGeometry(2.6, 0.18, 6, 12, Math.PI), M.wood, 0, 3.4, -14 + k * 3, g); r.rotation.z = Math.PI; }
    else { const h = add(new THREE.CylinderGeometry(2.6, 2.6, 26, 14, 1, false, Math.PI / 2, Math.PI), M.wood, 0, 3.6, -3, g); h.rotation.x = Math.PI / 2; h.rotation.z = Math.PI; } }
  for (let i = 0; i < 30; i++) add(tbox(5, 0.5, 0.5, 1), M.wood, TS[0] - 90 + (i % 10) * 3, 1.5 + Math.floor(i / 10) * 0.5, -8 - (i % 3) * 0.6, ctx.world);   // timber stacks
  const TSG = [hg({ x: TS[0] - 40, z: 22, rot: 0, kind: 'osm' }), hg({ x: TS[0] + 30, z: 30, rot: 0, kind: 'osm', sail: false })];
  // across the water: the old city skyline (Hagia Sophia, by now a mosque with minarets)
  slab(ctx, TS[0] - 400, TS[0] + 400, 160, 320, LAND, 1.2);
  for (let i = 0; i < 40; i++) add(tbox(8, 5 + (i % 4) * 2, 7, 1), toon({ color: ['#e8dcc4', '#d8c8a8', '#c8a888', '#e8d0b0'][i % 4] }), TS[0] - 160 + (i % 20) * 16, 3.5, 178 + Math.floor(i / 20) * 14, ctx.world);
  { const g = new THREE.Group(); g.position.set(TS[0] + 20, 1.2, 210); ctx.world.add(g); const W = toon({ color: '#d99a7a' }), D = toon({ color: '#8a9aa8' });
    add(tbox(34, 14, 30, 3), W, 0, 7, 0, g); const dome = add(new THREE.SphereGeometry(10, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), D, 0, 14, 0, g); dome.scale.y = 0.55;
    for (const [mx, mz] of [[-19, -17], [19, -17]]) { add(new THREE.CylinderGeometry(0.9, 1.1, 30, 10), toon({ color: '#f0e8d8' }), mx, 15, mz, g); add(new THREE.ConeGeometry(1.2, 5, 10), D, mx, 32.5, mz, g); } }
  { const g = new THREE.Group(); g.position.set(TS[0] - 120, 1.2, 200); ctx.world.add(g); add(tbox(40, 8, 20, 2), toon({ color: '#e8dcc4' }), 0, 4, 0, g); add(new THREE.CylinderGeometry(4, 4, 14, 8), toon({ color: '#e8dcc4' }), 22, 7, 0, g); add(new THREE.ConeGeometry(5, 6, 8), D2(ctx), 22, 17, 0, g); }

  // ---------------- SARAY: Kanuni's chamber (Ottoman interior) ----------------
  const SR = LOC.saray;
  { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#f2ede2'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = i * 64 + 32, y = j * 64 + 32; g.fillStyle = '#2a5a9a'; g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, r = k % 2 ? 12 : 26; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill(); g.fillStyle = '#c0353a'; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); g.strokeStyle = '#3a8a8a'; g.lineWidth = 3; g.strokeRect(i * 64 + 2, j * 64 + 2, 60, 60); }
    M.izn = toon({ map: ctx.P.tex(c, 3, 2) }); }
  S.room(ctx, { x: SR[0], z: 0, w: 10, d: 8, h: 4.6, wall: '#e8dcc4', floor: 'floorWood', window: false, door: false });
  { const back = add(new THREE.PlaneGeometry(10, 3.2), M.izn, SR[0], 1.6, -3.94, ctx.world, { cast: false });
    for (const s of [-1, 1]) { const sw = add(new THREE.PlaneGeometry(8, 3.2), M.izn, SR[0] + s * 4.94, 1.6, 0, ctx.world, { cast: false }); sw.rotation.y = -s * Math.PI / 2; }
    const gold = toon({ color: '#d9a845' }), red = toon({ color: '#a8322f' }), green = toon({ color: '#2f5a3a' });
    add(tbox(10, 0.5, 0.06, 1), gold, SR[0], 3.3, -3.92, ctx.world, { cast: false });
    for (const s of [-1, 1]) { const wdw = add(new THREE.PlaneGeometry(1.2, 1.8), toon({ color: '#9ac8e8' }), SR[0] + s * 3, 2.2, -3.9, ctx.world, { cast: false }); add(new THREE.CircleGeometry(0.6, 16, 0, Math.PI), toon({ color: '#9ac8e8' }), SR[0] + s * 3, 3.1, -3.9, ctx.world, { cast: false }); }
    add(tbox(5, 0.45, 1.3, 1), green, SR[0], 0.23, -3.2, ctx.world); add(tbox(5, 0.8, 0.25, 1), red, SR[0], 0.85, -3.75, ctx.world);
    for (const s of [-1, 1]) add(tbox(0.6, 0.5, 0.6, 1), gold, SR[0] + s * 1.6, 0.72, -3.2, ctx.world);
    const rugs = [['#8a2a2a', 7, 5.5, 0], ['#c8a050', 6, 4.5, 0.005], ['#2a3a6a', 4.8, 3.4, 0.01]];
    rugs.forEach(([cc, w, d, dy]) => { const r = add(new THREE.PlaneGeometry(w, d), toon({ color: cc }), SR[0], 0.04 + dy, -0.2, ctx.world, { cast: false }); r.rotation.x = -Math.PI / 2; });
    add(new THREE.CylinderGeometry(0.55, 0.45, 0.9, 12), toon({ color: '#c89a40' }), SR[0] + 3.6, 0.45, -2.6, ctx.world);
  }
  S.lamp(ctx, SR[0], 3.6, 0, { intensity: 10, dist: 10 });

  // ---------------- KONSEY: the Holy League council hall ----------------
  const KS = LOC.konsey;
  S.room(ctx, { x: KS[0], z: 0, w: 10, d: 8, h: 5, wall: 'stone', floor: 'tiles', window: false, door: false });
  { add(tbox(5, 0.12, 1.6, 1), M.wood, KS[0], 0.82, -0.8, ctx.world); for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(tbox(0.12, 0.8, 0.12, 1), M.wood, KS[0] + sx * 2.3, 0.4, -0.8 + sz * 0.65, ctx.world);
    add(new THREE.PlaneGeometry(4.2, 1.2), toon({ color: '#e8dcb8' }), KS[0], 0.89, -0.8, ctx.world, { cast: false }).rotation.x = -Math.PI / 2;
    [['papa', -3], ['ven', 0], ['isp', 3]].forEach(([k, dx]) => { const fl = add(new THREE.PlaneGeometry(1.8, 2.6), new THREE.MeshToonMaterial({ map: flagTex(ctx, k), side: THREE.DoubleSide, gradientMap: ctx.grad }), KS[0] + dx, 3, -3.9, ctx.world, { cast: false }); });
    for (let i = 0; i < 4; i++) add(new THREE.CylinderGeometry(0.06, 0.06, 0.5, 6), M.gold, KS[0] - 1.5 + i, 1.1, -0.9, ctx.world);
  }
  S.lamp(ctx, KS[0], 3.6, 0, { intensity: 9, dist: 10 });

  // ---------------- TÜRBE: Barbaros' tomb on the Beşiktaş shore + a modern navy ship ----------------
  const TB = LOC.turbe;
  slab(ctx, TB[0] - 200, TB[0] + 200, -200, -8, LAND, 1.2);
  { const g = new THREE.Group(); g.position.set(TB[0], 1.2, -26); ctx.world.add(g); const st = toon({ color: '#e8e0cc' }), lead = toon({ color: '#8a9aa8' });
    const oct = add(new THREE.CylinderGeometry(6, 6, 8, 8), st, 0, 4, 0, g); oct.rotation.y = Math.PI / 8; add(new THREE.CylinderGeometry(6.4, 6.4, 0.5, 8), st, 0, 8.2, 0, g).rotation.y = Math.PI / 8;
    const dome = add(new THREE.SphereGeometry(5.4, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), lead, 0, 8.4, 0, g); dome.scale.y = 0.75; add(new THREE.ConeGeometry(0.3, 2, 8), toon({ color: '#d9a845' }), 0, 13.4, 0, g);
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; const w = add(tbox(1.3, 2.2, 0.2, 1), toon({ color: '#3a4a5a' }), Math.cos(a) * 5.9, 4.5, Math.sin(a) * 5.9, g); w.rotation.y = -a + Math.PI / 2; }
    add(tbox(40, 1.5, 0.6, 1), st, 0, 0.75, 14, g); }
  S.forest(ctx, { area: [TB[0] - 120, TB[0] + 120, -120, -50], n: 16, seed: 77, kinds: ['cypress'], y: 1.2 });
  const NAVY = new THREE.Group(); NAVY.position.set(TB[0], 0, 70); ctx.world.add(NAVY);
  { const gr = toon({ color: '#8a929a' }), dk = toon({ color: '#5a626a' }); const sh = new THREE.Shape(); sh.moveTo(-30, 5); sh.lineTo(32, 5); sh.quadraticCurveTo(30, 0, 22, -2); sh.lineTo(-28, -2); sh.lineTo(-30, 5);
    add(new THREE.ExtrudeGeometry(sh, { depth: 9, bevelEnabled: false }), gr, 0, 0, -4.5, NAVY); add(tbox(22, 6, 7, 2), gr, -4, 8, 0, NAVY); add(tbox(8, 4, 5, 1), dk, -2, 13, 0, NAVY); add(new THREE.CylinderGeometry(0.4, 0.5, 10, 8), dk, 2, 18, 0, NAVY);
    add(tbox(4, 1.5, 2.5, 1), dk, 20, 6, 0, NAVY); const gun = add(new THREE.CylinderGeometry(0.2, 0.2, 5, 8), dk, 23, 6.5, 0, NAVY); gun.rotation.z = Math.PI / 2;
    FLAGS.push(flag(ctx, -29, 5, 0, 'tr', NAVY, 3.2)); add(tbox(1, 1, 9.1, 1), toon({ color: '#f4f1ea' }), 26, 2.5, 0, NAVY); }

  // ---------------- HARİTA ----------------
  const drawMap = makeMap(ctx);

  const waveAll = (list, f, amp = 0.12) => list.forEach((fl, i) => { if (!fl) return; const pa = fl.geometry.attributes.position, b = fl.userData.base; for (let k = 0; k < pa.count; k++) { const x = b[k * 3]; pa.setZ(k, Math.sin(f * 0.15 + x * 2.4 + i) * amp * (x + 1.3)); } pa.needsUpdate = true; });
  const billow = (f) => KAL.sails.forEach((s, i) => { const pa = s.geometry.attributes.position, b = s.userData.base; for (let k = 0; k < pa.count; k++) { const x = b[k * 3], y = b[k * 3 + 1]; pa.setZ(k, (1 - (x / 6) ** 2) * (0.6 + 0.15 * Math.sin(f * 0.05 + i))); } pa.needsUpdate = true; });
  const lanternMat = LANTERNS.map((l) => l.material);
  return {
    ground: 0,
    update(W, f) {
      waveAll(FLAGS, f); billow(f);
      // oars sweep (row) unless the ship rests
      const row = W.row ?? 1;
      OARS.forEach((pv) => { const s = pv.userData.s, ph = f * 0.16 * row + pv.userData.i * 0.05; pv.rotation.x = -s * (0.42 + 0.12 * Math.sin(ph) * row); pv.rotation.y = 0.35 * Math.cos(ph) * row * s; });
      lanternMat.forEach((m) => { m.color.set(W.lanternsOff ? '#3a3a3a' : '#ffe08a'); m.emissive && m.emissive.set(W.night && !W.lanternsOff ? '#ffb030' : '#000000'); });
      HERO.forEach((h, i) => { h.group.position.y = Math.sin(f * 0.05 + i) * 0.15; h.group.rotation.z = Math.sin(f * 0.04 + i) * 0.012; });
      KAL.group.position.y = Math.sin(f * 0.03) * 0.2; KAL.group.rotation.x = Math.sin(f * 0.035) * 0.012;
      if (W.kalyon) { KAL.group.position.x = W.kalyon[0]; KAL.group.position.z = W.kalyon[1]; KAL.group.rotation.y = W.kalyon[2] ?? Math.PI; }
      // hero League galleys + Doria's flagship can be moved per shot
      if (W.doria) { DORIA.group.position.set(W.doria[0], DORIA.group.position.y, W.doria[1]); DORIA.group.rotation.y = W.doria[2] ?? Math.PI / 2; }
      NAVY.position.x = LOC.turbe[0] + (W.navyX ?? 0);
      placeFleet(OTT, W.ott, NO, f); placeFleet(LIG, W.lig, NL, f); placeFleet(BIG, W.big, NBIG, f); placeSmoke(W, f);
      drawMap(W.map || { labels: true });
    },
  };
}
function D2(ctx) { return ctx.toon({ color: '#8a9aa8' }); }

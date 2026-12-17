// World for "İstanbul'un Fethi'nin İnanılmaz Detayları" (long-form, 16:9).
// Places are ~300 m apart on the x axis. Every builder below is our own simple low-poly design.
import * as S from './sets.js';

export const LOC = {
  sur: [0, 0, 0], halic: [300, 0, -600], tepe: [600, 0, 0], hisar: [900, 0, 0], saray: [1200, 0, 0], biz: [1240, 0, 0],
  dokum: [1500, 0, 0], sehir: [1800, 0, 0], tunel: [2100, 0, 0], harita: [2400, 0, 0], kamp: [0, 0, 70],
};

const crenels = (ctx, g, len, y, z, d, mat, step = 1.6) => { const { add, tbox } = ctx; for (let x = -len / 2 + step / 2; x < len / 2; x += step * 2) add(tbox(step, 0.9, d, 1.5), mat, x, y + 0.45, z, g); };

function wallLine(ctx, { x0 = -90, x1 = 90 } = {}) {
  const { THREE, add, tbox, M, toon, world } = ctx, g = new THREE.Group(); world.add(g);
  const ST = M.stone, BR = toon({ color: '#b69a78' }), len = x1 - x0;
  // inner wall (tall) at z=0, outer wall (low) at z=7, moat at z=14
  const pieces = [];
  for (let x = x0; x < x1; x += 6) {
    const gap = x >= -42 && x < -30;
    if (gap) add(tbox(6.02, 5, 4, 3), ST, x + 3, 2.5, 0, g); else pieces.push(add(tbox(6.02, 11, 4, 3), ST, x + 3, 5.5, 0, g));
    if (Math.abs(x + 3) > 4) add(tbox(6.02, 5.5, 2.4, 3), BR, x + 3, 2.75, 7.5, g);
    for (const [zz, yy] of [[1.6, 11], [8.4, 5.5]]) if (!(gap && yy > 6)) add(tbox(1.6, 0.9, 0.8, 1.5), zz < 5 ? ST : BR, x + 1, yy + 0.45, zz, g);
    // brick stripes (Theodosian look)
    add(tbox(6.03, 0.4, 4.03, 1), toon({ color: '#a8583c' }), x + 3, 3.5, 0, g, { cast: false });
    add(tbox(6.03, 0.4, 4.03, 1), toon({ color: '#a8583c' }), x + 3, 7.5, 0, g, { cast: false });
  }
  const towers = [];
  for (let x = x0 + 9; x < x1; x += 18) {
    const t = new THREE.Group(); t.position.set(x, 0, 1.2); g.add(t);
    add(tbox(6.5, 16, 6.5, 3), ST, 0, 8, 0, t); add(tbox(6.6, 0.45, 6.6, 1), toon({ color: '#a8583c' }), 0, 6, 0, t, { cast: false }); add(tbox(6.6, 0.45, 6.6, 1), toon({ color: '#a8583c' }), 0, 11, 0, t, { cast: false });
    for (let i = -1; i <= 1; i += 2) for (let k = -1; k <= 1; k += 2) add(tbox(1.4, 1.0, 1.4, 1), ST, i * 2.5, 16.5, k * 2.5, t);
    const pole = add(new THREE.CylinderGeometry(0.06, 0.06, 4, 6), M.wood, 0, 18, 0, t);
    const flag = add(new THREE.PlaneGeometry(2.4, 1.5, 6, 3), toon({ color: '#6a2a8a', side: THREE.DoubleSide }), 1.2, 19.2, 0, t, { cast: false });
    flag.userData.base = flag.geometry.attributes.position.array.slice();
    towers.push({ t, flag });
  }
  // moat + gate
  const moat = add(new THREE.PlaneGeometry(len, 6), toon({ color: '#4f8590' }), (x0 + x1) / 2, 0.03, 13, g, { cast: false }); moat.rotation.x = -Math.PI / 2;
  add(tbox(len, 0.6, 0.5, 2), BR, (x0 + x1) / 2, 0.3, 16.2, g);
  const gate = add(tbox(3.2, 5, 0.3, 1), M.door, 0, 2.5, 2.05, g);
  // breach: a block of the inner wall that can crumble (pivot group)
  const breach = new THREE.Group(); breach.position.set(-36, 0, 0); g.add(breach); const bp = [];
  for (let i = 0; i < 32; i++) { const b = add(tbox(1.5, 1.4, 4.0, 2), ST, -5.25 + (i % 8) * 1.5, 5.7 + Math.floor(i / 8) * 1.4, 0, breach); b.userData.p0 = b.position.clone(); bp.push(b); }
  return { g, towers, bp };
}

function bombard(ctx, x, y, z, ry = 0, s = 1) {
  const { THREE, add, tbox, toon, M } = ctx, g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; g.scale.setScalar(s); ctx.world.add(g);
  const BR = toon({ color: '#9a7a3a' });
  const barrel = add(new THREE.CylinderGeometry(0.62, 0.72, 8, 20), BR, 0, 1.4, 0, g); barrel.rotation.x = Math.PI / 2;
  for (const zz of [-3.5, -1.5, 0.5, 2.5]) { const r = add(new THREE.TorusGeometry(0.74, 0.08, 6, 20), toon({ color: '#7a5a2a' }), 0, 1.4, zz, g); }
  add(new THREE.CircleGeometry(0.5, 20), toon({ color: '#1a1414' }), 0, 1.4, 4.02, g, { cast: false });
  add(tbox(2.2, 0.6, 8.6, 1), M.beam || M.wood, 0, 0.45, 0, g);
  for (const [xx, zz] of [[-1.25, -3], [1.25, -3], [-1.25, 3], [1.25, 3]]) { const w = add(new THREE.CylinderGeometry(0.55, 0.55, 0.3, 14), M.wood, xx, 0.55, zz, g); w.rotation.z = Math.PI / 2; }
  return g;
}

function tent(ctx, x, z, col = '#e8e0c8', s = 1, stripe = '#b8322f') {
  const { THREE, add, toon } = ctx;
  const c = add(new THREE.ConeGeometry(2.6 * s, 3.2 * s, 12), toon({ color: col }), x, 1.6 * s, z, ctx.world);
  add(new THREE.CylinderGeometry(2.6 * s, 2.6 * s, 0.4 * s, 12, 1, true), toon({ color: stripe, side: THREE.DoubleSide }), x, 0.2 * s, z, ctx.world);
  return c;
}

function shipKit(ctx, o) { const sh = S.ship(ctx, o); return sh; }

function hagiaSophia(ctx, x, z) {
  const { THREE, add, tbox, toon } = ctx, g = new THREE.Group(); g.position.set(x, 0, z); ctx.world.add(g);
  const W = toon({ color: '#d99a7a' }), D = toon({ color: '#8a9aa8' });
  add(tbox(34, 14, 30, 3), W, 0, 7, 0, g);
  add(tbox(18, 6, 34, 3), W, 0, 17, 0, g);
  const dome = add(new THREE.SphereGeometry(10, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), D, 0, 20, 0, g); dome.scale.y = 0.55;
  for (const s of [-1, 1]) { const h = add(new THREE.SphereGeometry(8, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2), D, 0, 14, s * 13, g); h.scale.set(1, 0.5, 0.8); }
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; add(tbox(0.4, 1.2, 0.2, 1), toon({ color: '#f4e8c8' }), Math.cos(a) * 9.6, 20.4, Math.sin(a) * 9.6, g).rotation.y = -a; }
  const minarets = [];
  for (const [mx, mz] of [[-19, -17], [19, -17], [-19, 17], [19, 17]]) {
    const m = new THREE.Group(); m.position.set(mx, 0, mz); g.add(m);
    add(new THREE.CylinderGeometry(0.9, 1.1, 30, 12), toon({ color: '#efe4cc' }), 0, 15, 0, m); add(new THREE.CylinderGeometry(1.5, 1.5, 0.5, 12), toon({ color: '#efe4cc' }), 0, 24, 0, m);
    add(new THREE.ConeGeometry(1.0, 4.5, 12), D, 0, 32, 0, m); minarets.push(m);
  }
  return { g, minarets };
}

function galata(ctx, x, z) {
  const { THREE, add, toon } = ctx;
  add(new THREE.CylinderGeometry(4.2, 4.6, 34, 18), ctx.M.stone, x, 17, z, ctx.world);
  add(new THREE.CylinderGeometry(4.9, 4.9, 1.2, 18), toon({ color: '#c9b89a' }), x, 34, z, ctx.world);
  add(new THREE.ConeGeometry(4.6, 9, 18), toon({ color: '#5a6e7e' }), x, 39, z, ctx.world);
}


// ---------- the animated map (canvas redrawn each frame) ----------
function makeMap(ctx) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 2048; const g = c.getContext('2d');
  const tex = ctx.P.tex(c); tex.wrapS = tex.wrapT = ctx.THREE.ClampToEdgeWrapping;
  const mesh = ctx.add(new ctx.THREE.PlaneGeometry(40, 40), new ctx.THREE.MeshBasicMaterial({ map: tex }), LOC.harita[0], 0.12, 0, ctx.world, { cast: false }); mesh.rotation.x = -Math.PI / 2;
  const land = '#e8d6a8', sea = '#7fb2c8', ink = '#3a2a22';
  const poly = (pts, fill, w = 6) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fillStyle = fill; g.fill(); g.lineWidth = w; g.strokeStyle = ink; g.stroke(); };
  const line = (pts, col, w, dash = []) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.setLineDash(dash); g.lineWidth = w; g.strokeStyle = col; g.stroke(); g.setLineDash([]); };
  const label = (t, x, y, s = 64, col = ink) => { g.font = `900 ${s}px Arial Black, Arial`; g.textAlign = 'center'; g.lineWidth = s / 6; g.strokeStyle = '#fff8e6'; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); };
  const arrow = (x0, y0, x1, y1, col, k) => { const x = x0 + (x1 - x0) * k, y = y0 + (y1 - y0) * k; line([[x0, y0], [x, y]], col, 22); const a = Math.atan2(y1 - y0, x1 - x0); poly([[x + Math.cos(a) * 50, y + Math.sin(a) * 50], [x + Math.cos(a + 2.4) * 40, y + Math.sin(a + 2.4) * 40], [x + Math.cos(a - 2.4) * 40, y + Math.sin(a - 2.4) * 40]], col, 4); };
  let last = '';
  return (M) => {
    const key = JSON.stringify(M); if (key === last) return; last = key;
    g.fillStyle = sea; g.fillRect(0, 0, 2048, 2048);
    // paper grain
    g.globalAlpha = 0.08; for (let i = 0; i < 400; i++) { g.fillStyle = i % 2 ? '#fff' : '#000'; g.fillRect((i * 733) % 2048, (i * 911) % 2048, 6, 6); } g.globalAlpha = 1;
    // Europe side (west/left) and Asia side (east/right), Bosphorus running north-south, Golden Horn going west
    poly([[0, 0], [1180, 0], [1150, 300], [1080, 560], [1020, 760], [560, 820], [300, 760], [1010, 900], [960, 1120], [860, 1320], [600, 1500], [0, 1560]], land);
    poly([[1380, 0], [2048, 0], [2048, 2048], [1500, 2048], [1460, 1500], [1330, 1120], [1300, 760], [1350, 400]], land);
    // city triangle (Constantinople) south of the Golden Horn
    poly([[300, 900], [1000, 920], [940, 1130], [840, 1310], [600, 1480], [300, 1500]], M.ottoman ? '#e9b0a0' : '#d8c0e0', 8);
    // land walls
    line([[300, 900], [300, 1500]], '#5a4632', 26);
    label('KONSTANTİNOPOLİS', 640, 1220, 62);
    if (M.labels) { label('HALİÇ', 680, 860, 52, '#1e3a4a'); label('BOĞAZ', 1240, 380, 52, '#1e3a4a'); label('MARMARA', 1100, 1800, 64, '#1e3a4a'); label('GALATA', 760, 640, 46); }
    if (M.chain) line([[960, 830], [1020, 920]], '#2a2a2a', 18, [24, 12]);
    if (M.hisar) { g.fillStyle = '#7a4a2a'; g.fillRect(1120, 260, 50, 50); g.fillRect(1320, 280, 50, 50); label('RUMELİ HİSARI', 900, 250, 40); }
    if (M.army > 0) { g.globalAlpha = Math.min(1, M.army); for (let i = 0; i < 40; i++) { const x = 140 + (i % 4) * 40, y = 920 + Math.floor(i / 4) * 56; g.fillStyle = '#c0353a'; g.fillRect(x, y, 26, 26); } g.globalAlpha = 1; }
    if (M.haul > 0) { line([[1120, 520], [980, 640], [860, 760]], '#c0353a', 14, [30, 18]); const k = M.haul, x = 1120 - 260 * k, y = 520 + 240 * k; poly([[x - 40, y], [x + 40, y - 20], [x + 30, y + 20], [x - 30, y + 30]], '#c0353a', 4); }
    if (M.arrow) arrow(...M.arrow);
    tex.needsUpdate = true;
  };
}

export function buildWorld(ctx) {
  const { THREE, M, P, add, tbox, box, toon } = ctx;
  S.ground(ctx, { size: 6000, mat: 'grass', tile: 7, y: -0.08 });
  // ---------------- SUR (land walls) ----------------
  const WL = wallLine(ctx, {});
  // city behind (z < 0)
  for (let i = 0; i < 30; i++) { const hx = -70 + (i % 10) * 15 + ((i * 7) % 5), hz = -16 - Math.floor(i / 10) * 16 - ((i * 3) % 4); S.house(ctx, hx, hz, { w: 7, d: 6, h: 5 + (i % 3) * 1.5, mat: i % 2 ? 'plaster' : 'plaster2', rot: (i % 4) * 0.1 }); }
  // Ottoman camp in front (z > 20)
  for (let i = 0; i < 26; i++) { const x = -80 + (i % 13) * 13 + (Math.floor(i / 13) % 2) * 6, z = 62 + Math.floor(i / 13) * 14; tent(ctx, x, z, i % 5 === 0 ? '#c0353a' : '#ece4cc', i % 5 === 0 ? 1.3 : 1, i % 5 === 0 ? '#d9a845' : '#b8322f'); }
  tent(ctx, 6, 92, '#c0353a', 2.0, '#d9a845'); // sultan's tent
  const BOMB = bombard(ctx, -36, 0, 46, Math.PI, 1.0);
  for (let i = 0; i < 4; i++) bombard(ctx, 18 + i * 14, 0, 44, Math.PI, 0.55);
  // stone balls
  for (let i = 0; i < 6; i++) add(new THREE.SphereGeometry(0.45, 12, 8), M.stone, -32 + (i % 3) * 1.0, 0.45, 52 + Math.floor(i / 3), ctx.world);
  // siege tower (wooden, hides wet hides)
  const SIEGE = new THREE.Group(); SIEGE.position.set(30, 0, 19); ctx.world.add(SIEGE);
  add(tbox(5, 14, 5, 2), toon({ color: '#8a6a44' }), 0, 7, 0, SIEGE); add(tbox(5.2, 9, 5.2, 2), toon({ color: '#6e5038' }), 0, 9.5, 0, SIEGE);
  for (const [xx, zz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) { const w = add(new THREE.CylinderGeometry(0.6, 0.6, 0.4, 12), M.wood, xx, 0.6, zz, SIEGE); w.rotation.z = Math.PI / 2; }
  S.backdrop(ctx, { seed: 21, mountains: 0, snowCaps: false, avoid: [[300, -600, 320], [0, 60, 120]] });
  // ---------------- HALIC (Golden Horn) ----------------
  const H = LOC.halic;
  const HZ = H[2];
  const seaH = S.sea(ctx, { size: 1, scale: 2 }); seaH.geometry = new THREE.PlaneGeometry(900, 600); seaH.position.set(H[0], 0.08, HZ);
  add(tbox(540, 3, 80, 3), toon({ color: '#9aa86a' }), H[0] - 180, 1.0, HZ + 120, ctx.world); // Galata shore (north)
  add(tbox(540, 3, 80, 3), toon({ color: '#9aa86a' }), H[0] - 180, 1.0, HZ - 120, ctx.world); // city shore (south)
  S.village(ctx, { cx: H[0] - 20, cz: HZ + 120, n: 22, radius: [10, 40], seed: 9, y: 2.5 });
  galata(ctx, H[0] + 10, HZ + 100);
  S.village(ctx, { cx: H[0] - 20, cz: HZ - 120, n: 22, radius: [8, 40], seed: 13, y: 2.5 });
  // chain on floats across the mouth (x = H+90, from z=-80 to z=80)
  const chain = [];
  for (let z = -80; z <= 80; z += 2.4) { const fl = add(tbox(1.4, 0.5, 1.0, 1), M.wood, H[0] + 90, 0.25, HZ + z, ctx.world); const lk = add(new THREE.TorusGeometry(0.5, 0.12, 6, 12), toon({ color: '#3a3a40' }), H[0] + 90, 0.75, HZ + z + 1.2, ctx.world); lk.rotation.y = Math.PI / 2; chain.push(fl, lk); }
  const BYZ = [], OTT = [];
  for (let i = 0; i < 5; i++) BYZ.push(shipKit(ctx, { x: H[0] + 60 - i * 3, z: HZ - 50 + i * 24, rot: Math.PI / 2, len: 16, sail: '#e8dcc0', stripe: '#6a2a8a' }));
  for (let i = 0; i < 8; i++) OTT.push(shipKit(ctx, { x: H[0] + 115 + (i % 2) * 14, z: HZ - 60 + i * 16, rot: -Math.PI / 2, len: 14, sail: '#f0e8d8', stripe: '#c0353a' }));
  // the four relief ships + small Ottoman boats (sea battle)
  const RELIEF = []; for (let i = 0; i < 4; i++) RELIEF.push(shipKit(ctx, { x: H[0] + 150, z: HZ - 20 + i * 9, rot: Math.PI, len: 20, sail: i === 3 ? '#e0c8f0' : '#f4ecd8', stripe: i === 3 ? '#6a2a8a' : '#2a4a8a' }));
  // ---------------- TEPE (overland haul) ----------------
  const T0 = LOC.tepe;
  const hill = add(new THREE.SphereGeometry(70, 48, 24), toon({ color: '#8fa05a' }), T0[0], -52, -10, ctx.world); hill.scale.set(1.6, 1, 0.9);
  const rails = [];
  for (let x = T0[0] - 60; x <= T0[0] + 60; x += 2.2) { const y = Math.max(0.2, hillY(x)); const r = add(new THREE.CylinderGeometry(0.18, 0.18, 6, 8), toon({ color: '#7a5a3a' }), x, y + 0.2, 0, ctx.world); r.rotation.x = Math.PI / 2; rails.push(r); }
  function hillY(x) { const dx = (x - T0[0]) / (70 * 1.6), dz = 10 / (70 * 0.9); const k = 1 - dx * dx - dz * dz; return k > 0 ? -52 + 70 * Math.sqrt(k) : -1; }
  const HAUL = shipKit(ctx, { x: T0[0] - 50, z: 0, rot: 0, len: 14, sail: '#f0e8d8', stripe: '#c0353a' });
  for (let i = 0; i < 14; i++) S.pine(ctx, T0[0] - 70 + (i * 37) % 140, -30 - (i * 13) % 30, { h: 6 });
  // ---------------- HISAR (Rumeli Hisarı) ----------------
  const R0 = LOC.hisar;
  const seaB = S.sea(ctx, { size: 1, scale: 2 }); seaB.geometry = new THREE.PlaneGeometry(140, 600); seaB.position.set(R0[0] + 70, 0.08, 0);
  add(tbox(120, 4, 600, 3), toon({ color: '#8fa05a' }), R0[0] + 200, 1.6, 0, ctx.world); // Asian shore
  const HIS = [];
  for (const [dx, dz, h, r] of [[-10, 0, 22, 6], [-30, -40, 18, 5], [-28, 36, 20, 5.5]]) { const t = new THREE.Group(); t.position.set(R0[0] + dx, 0, dz); ctx.world.add(t); const body = add(new THREE.CylinderGeometry(r, r * 1.1, h, 18), M.stone, 0, h / 2, 0, t); const roof = add(new THREE.ConeGeometry(r * 1.1, r * 1.3, 18), toon({ color: '#5a6e7e' }), 0, h + r * 0.65, 0, t); HIS.push({ t, h, body, roof }); }
  for (const [a, b] of [[[-10, 0], [-30, -40]], [[-10, 0], [-28, 36]], [[-30, -40], [-60, -10]], [[-28, 36], [-60, -10]]]) { const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); const w = add(tbox(L, 8, 2.4, 3), M.stone, R0[0] + (a[0] + b[0]) / 2, 4, (a[1] + b[1]) / 2, ctx.world); w.rotation.y = -Math.atan2(dz, dx); HIS.push({ wall: w }); }
  { const t = add(new THREE.CylinderGeometry(4, 4.4, 14, 16), M.stone, R0[0] + 160, 7 + 3.6, 10, ctx.world); add(new THREE.ConeGeometry(4.4, 5, 16), toon({ color: '#5a6e7e' }), R0[0] + 160, 20.5 + 3.6 - 3.5, 10, ctx.world); }
  const scaff = []; for (let i = 0; i < 10; i++) scaff.push(add(new THREE.CylinderGeometry(0.1, 0.1, 14, 6), M.wood, R0[0] - 10 + Math.cos(i) * 7, 7, Math.sin(i) * 7, ctx.world));
  // ---------------- SARAY (Ottoman study) + BIZ (Byzantine hall) ----------------
  const SA = LOC.saray;
  S.room(ctx, { x: SA[0], z: 0, w: 9, d: 7, h: 3.6, wall: '#7a2a2a', floor: 'floorWood' });
  S.desk(ctx, SA[0], -1.2, { monitor: false });
  const mapCv = P.paper('KONSTANTİNOPOLİS', { sub: 'surlar ve kapılar' });
  S.textPlane(ctx, mapCv, { x: SA[0], y: 0.79, z: -1.2, w: 1.0, rx: -Math.PI / 2 });
  S.shelf(ctx, SA[0] - 3.4, -3.35, { seed: 3 }); S.shelf(ctx, SA[0] + 3.4, -3.35, { seed: 7 });
  { // Ottoman study dressing: çini tile band, carpet, cushioned sedir, arched niche
    const tileA = toon({ color: '#2f6a9a' }), tileB = toon({ color: '#f2efe8' });
    for (let i = 0; i < 30; i++) add(box(0.3, 0.3, 0.03), i % 2 ? tileA : tileB, SA[0] - 4.35 + i * 0.3, 1.3, -3.39, ctx.world, { cast: false });
    for (let i = 0; i < 30; i++) add(box(0.3, 0.3, 0.03), i % 2 ? tileB : tileA, SA[0] - 4.35 + i * 0.3, 1.6, -3.39, ctx.world, { cast: false });
    const carpet = add(new THREE.PlaneGeometry(4.2, 3.2), toon({ color: '#9a2a2a' }), SA[0], 0.045, -0.4, ctx.world, { cast: false }); carpet.rotation.x = -Math.PI / 2;
    const inner = add(new THREE.PlaneGeometry(3.4, 2.4), toon({ color: '#c8a050' }), SA[0], 0.05, -0.4, ctx.world, { cast: false }); inner.rotation.x = -Math.PI / 2;
    const inner2 = add(new THREE.PlaneGeometry(3.0, 2.0), toon({ color: '#2a3a6a' }), SA[0], 0.055, -0.4, ctx.world, { cast: false }); inner2.rotation.x = -Math.PI / 2;
    for (const s of [-1, 1]) { add(tbox(1.8, 0.45, 0.8, 1), toon({ color: '#2f6a4a' }), SA[0] + s * 3.3, 0.23, -0.2, ctx.world); add(tbox(1.8, 0.5, 0.2, 1), toon({ color: '#c0353a' }), SA[0] + s * 3.3, 0.7, -0.55, ctx.world); }
  }
  S.lamp(ctx, SA[0] - 0.6, 2.2, 0.5, { intensity: 8, dist: 7 }); S.lamp(ctx, SA[0] + 2.5, 2.6, 1.5, { intensity: 5, dist: 8 });
  const BZ = LOC.biz;
  S.room(ctx, { x: BZ[0], z: 0, w: 10, d: 8, h: 5, wall: 'marble', floor: 'tiles' });
  { // Byzantine throne hall: columns, gold mosaic band, purple drapes, raised dais, carved throne
    const gold = toon({ color: '#d9a845' }), purple = toon({ color: '#5a2a7a', side: THREE.DoubleSide }), porph = toon({ color: '#7a3a4a' }), cush = toon({ color: '#a8322f' });
    add(tbox(3.6, 0.3, 2.2, 1), M.marble, BZ[0], 0.15, -3.0, ctx.world);                       // dais
    add(tbox(2.6, 0.2, 1.6, 1), M.marble, BZ[0], 0.4, -3.1, ctx.world);
    const T0 = [BZ[0], 0.5, -3.25];
    add(tbox(1.3, 0.12, 0.9, 1), gold, T0[0], T0[1] + 0.55, T0[2] + 0.1, ctx.world);              // seat
    add(tbox(1.15, 0.1, 0.8, 1), cush, T0[0], T0[1] + 0.66, T0[2] + 0.12, ctx.world);
    add(tbox(1.3, 1.7, 0.14, 1), gold, T0[0], T0[1] + 1.4, T0[2] - 0.38, ctx.world);              // high back
    add(new THREE.CylinderGeometry(0.65, 0.65, 0.14, 20, 1, false, -Math.PI / 2, Math.PI), gold, T0[0], T0[1] + 2.25, T0[2] - 0.38, ctx.world).rotation.x = Math.PI / 2;
    add(tbox(0.9, 1.2, 0.05, 1), cush, T0[0], T0[1] + 1.35, T0[2] - 0.3, ctx.world);              // back cushion
    for (const s of [-1, 1]) { add(tbox(0.14, 0.5, 0.85, 1), gold, T0[0] + s * 0.62, T0[1] + 0.85, T0[2] + 0.08, ctx.world);   // arms
      add(new THREE.SphereGeometry(0.1, 10, 8), gold, T0[0] + s * 0.62, T0[1] + 1.12, T0[2] + 0.5, ctx.world);
      for (const dz of [-0.3, 0.45]) add(new THREE.CylinderGeometry(0.07, 0.09, 0.55, 8), gold, T0[0] + s * 0.55, T0[1] + 0.27, T0[2] + dz, ctx.world); }
    for (const s of [-1, 1]) for (const zz of [-3.4, -1.2, 1.0]) {                                 // porphyry columns with gold capitals
      add(new THREE.CylinderGeometry(0.28, 0.3, 4.4, 14), porph, BZ[0] + s * 4.3, 2.2, zz, ctx.world);
      add(tbox(0.8, 0.3, 0.8, 1), gold, BZ[0] + s * 4.3, 4.55, zz, ctx.world); add(tbox(0.8, 0.25, 0.8, 1), M.marble, BZ[0] + s * 4.3, 0.12, zz, ctx.world); }
    add(box(10, 0.5, 0.05), gold, BZ[0], 3.9, -3.88, ctx.world, { cast: false });                  // mosaic band
    for (let i = 0; i < 18; i++) add(box(0.22, 0.22, 0.04), toon({ color: ['#3f6a9a', '#a8322f', '#2f6a4a'][i % 3] }), BZ[0] - 4.6 + i * 0.54, 3.9, -3.85, ctx.world, { cast: false });
    for (const s of [-1, 1]) { const dr = add(new THREE.PlaneGeometry(1.4, 4.6, 6, 1), purple, BZ[0] + s * 2.2, 2.4, -3.82, ctx.world, { cast: false });
      const p = dr.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.12 * Math.sin(p.getX(i) * 9)); p.needsUpdate = true; dr.geometry.computeVertexNormals(); }
    add(new THREE.CircleGeometry(1.2, 32), gold, BZ[0], 3.2, -3.84, ctx.world, { cast: false });       // imperial disc behind throne
    const rug = add(new THREE.PlaneGeometry(2, 5), toon({ color: '#7a2a3a' }), BZ[0], 0.04, 0.2, ctx.world, { cast: false }); rug.rotation.x = -Math.PI / 2;
  }
  S.lamp(ctx, BZ[0], 3.5, 0, { intensity: 10, dist: 10 });
  // ---------------- DOKUM (foundry + road to the city) ----------------
  const D0 = LOC.dokum;
  const furnace = add(new THREE.CylinderGeometry(3, 3.6, 7, 14), M.brick, D0[0] - 10, 3.5, -8, ctx.world);
  const glow = add(new THREE.CircleGeometry(1.2, 16), M.glowWarm, D0[0] - 10, 2, -4.75, ctx.world, { cast: false });
  S.lamp(ctx, D0[0] - 10, 2.5, -3.5, { intensity: 18, dist: 14 });
  S.road(ctx, { x: D0[0], z: 6, len: 300, width: 6, rot: Math.PI / 2, kind: 'dirt' });
  const BIG = bombard(ctx, D0[0], 0, 6, -Math.PI / 2, 1.0);
  S.forest(ctx, { area: [D0[0] - 120, D0[0] + 160, 42, 100], n: 30, seed: 31, kinds: ['oak', 'pine'] });
  // ---------------- SEHIR (streets + Hagia Sophia) ----------------
  const C0 = LOC.sehir;
  S.road(ctx, { x: C0[0], z: 0, len: 160, width: 8, rot: Math.PI / 2, kind: 'stone' });
  for (let i = 0; i < 12; i++) S.house(ctx, C0[0] - 60 + i * 11, -11, { w: 8, d: 7, h: 6 + (i % 3) * 2, mat: i % 2 ? 'plaster' : 'plaster2', rot: 0 });
  for (let i = 0; i < 7; i++) S.house(ctx, C0[0] - 60 + i * 10, 11, { w: 7, d: 7, h: 5 + (i % 2) * 2, mat: i % 2 ? 'plaster2' : 'plaster', rot: Math.PI });
  const AYA = hagiaSophia(ctx, C0[0] + 40, 36);
  // ---------------- TUNEL (underground) ----------------
  const U0 = LOC.tunel;
  const room = S.room(ctx, { x: U0[0], z: 0, w: 4, d: 30, h: 2.6, wall: 'dirt', floor: 'dirt', window: false, door: false });
  for (let z = -13; z <= 13; z += 3.2) { add(tbox(0.25, 2.6, 0.25, 1), M.wood, U0[0] - 1.8, 1.3, z, ctx.world); add(tbox(0.25, 2.6, 0.25, 1), M.wood, U0[0] + 1.8, 1.3, z, ctx.world); add(tbox(3.8, 0.25, 0.3, 1), M.wood, U0[0], 2.45, z, ctx.world); }
  for (const z of [-9, -1, 7]) S.lamp(ctx, U0[0] + 1.5, 1.8, z, { intensity: 7, dist: 6 });
  // ---------------- HARITA (map table) ----------------
  const drawMap = makeMap(ctx);

  return {
    ground: 0,
    update(W, f) {
      // flags: purple (Byzantine) -> red (Ottoman)
      WL.towers.forEach(({ flag }, i) => {
        flag.material.color.set(W.ottomanFlags && (i % 2 === 0 || W.ottomanFlags > 1) ? '#c0353a' : '#6a2a8a');
        const pa = flag.geometry.attributes.position, b = flag.userData.base;
        for (let k = 0; k < pa.count; k++) { const x = b[k * 3]; pa.setZ(k, Math.sin(f * 0.15 + x * 2.4 + i) * 0.12 * (x + 1.2)); } pa.needsUpdate = true;
      });
      WL.bp.forEach((b, i) => { const k = Math.max(0, Math.min(1, (W.breach || 0) * 1.6 - (31 - i) / 40)); b.position.copy(b.userData.p0); b.position.y -= k * k * (b.userData.p0.y - 0.6); b.position.z += k * 3 * ((i % 3) - 0.3); b.rotation.set(k * 1.2 * (i % 2 ? 1 : -1), 0, k * 0.8); });
      SIEGE.visible = (W.siege ?? 0) > 0; if (SIEGE.visible) { SIEGE.scale.y = Math.max(0.05, 1 - (W.siegeBurn || 0)); SIEGE.rotation.z = (W.siegeBurn || 0) * 0.5; }
      // sea battle ships move; haul ship slides over the hill
      RELIEF.forEach((s, i) => { s.group.position.x = H[0] + 150 - (W.relief || 0) * 100; s.group.position.z = HZ - 20 + i * 9; s.group.rotation.z = Math.sin(f * 0.05 + i) * 0.03; });
      OTT.forEach((s, i) => { s.group.position.x = W.ottInHorn ? H[0] - 40 - (i % 3) * 22 : H[0] + 115 + (i % 2) * 14 - (W.ottPush || 0) * 18; s.group.rotation.z = Math.sin(f * 0.04 + i) * 0.025; });
      BYZ.forEach((s, i) => { s.group.rotation.z = Math.sin(f * 0.045 + i * 2) * 0.025; });
      { const k = W.haul ?? 0, x = T0[0] - 50 + k * 100, y = Math.max(0.2, hillY(x)) + 0.9, x2 = x + 3, y2 = Math.max(0.2, hillY(x2)) + 0.9; HAUL.group.position.set(x, y, 0); HAUL.group.rotation.z = Math.atan2(y2 - y, 3); }
      // Rumeli Hisarı rises with build progress
      { const k = W.hisar ?? 1; HIS.forEach((o) => { if (o.t) { o.t.scale.y = Math.max(0.04, k); o.roof.visible = k > 0.98; } if (o.wall) o.wall.scale.y = Math.max(0.04, Math.min(1, k * 1.2)); }); scaff.forEach((s) => (s.visible = k < 0.98)); }
      glow.material.color.set(f % 6 < 3 ? '#ffb24a' : '#ff9a3a');
      AYA.minarets.forEach((m) => (m.visible = !!W.minare));
      BIG.position.x = D0[0] + (W.cannonRoad || 0) * 120;
      drawMap(W.map || { labels: true });
    },
  };
}

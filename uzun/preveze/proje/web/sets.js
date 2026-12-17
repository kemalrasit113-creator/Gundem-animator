// Reusable set pieces. Every builder takes the render context `ctx` (from core.js) and an options object,
// adds inked toon meshes to the scene and returns handles you can animate from world.update().
// Coordinates: metres, +y up. A character card is 2.25 m tall. Ground height is `y` (default 0).
// Usage in web/world.js:   import * as S from './sets.js';   S.backdrop(ctx, { seed: 3 });
const P2 = Math.PI / 2;
const par = (ctx, o) => o.parent || ctx.world;
const grp = (ctx, o, x = 0, y = 0, z = 0, ry = 0) => { const g = new ctx.THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; par(ctx, o).add(g); return g; };
const rng = (ctx, seed) => ctx.P.rng(seed);
const matOf = (ctx, m, fallback) => (typeof m === 'string' ? (ctx.M[m] || ctx.toon({ color: m })) : m) || fallback;
/** clone a textured material with a different repeat (so one tile = `t` metres on big planes) */
const tiled = (ctx, m, rx, ry) => { const c = m.clone(); if (m.map) { c.map = m.map.clone(); c.map.repeat.set(rx, ry); c.map.needsUpdate = true; } return c; };

// ---------------------------------------------------------------- ground & sky dressing
/** flat ground plane. mat: 'grass' | 'dirt' | 'sand' | 'asphalt' | 'floorWood' | any colour string */
export function ground(ctx, { size = 600, mat = 'grass', y = 0, tile = 6, x = 0, z = 0, ...o } = {}) {
  const { THREE } = ctx, m = tiled(ctx, matOf(ctx, mat), size / tile, size / tile);
  const g = ctx.add(new THREE.PlaneGeometry(size, size, Math.min(120, Math.ceil(size / 50)), Math.min(120, Math.ceil(size / 50))), m, x, y, z, par(ctx, o), { cast: false }); g.rotation.x = -P2; return g;
}
/** distant rolling hills + snowy mountains + painted clouds. Use in every outdoor world (it sells the depth). */
export function backdrop(ctx, { seed = 3, hills = 16, mountains = 14, clouds = 14, hillMat = null, near = 160, far = 520, snowCaps = true, avoid = [], ...o } = {}) {
  // avoid: [[x, z, r], ...] keeps hills away from other places in the same world (interiors, streets)
  const { THREE, M, add } = ctx, r = rng(ctx, seed), out = { hills: [], mountains: [], clouds: [] };
  for (let i = 0; i < hills; i++) {
    const a = r() * Math.PI * 2, d = near + r() * near, hx = Math.cos(a) * d, hz = Math.sin(a) * d;
    if (avoid.some(([ax, az, ar]) => Math.hypot(hx - ax, hz - az) < ar + 80)) continue;
    const h = add(new THREE.SphereGeometry(40 + r() * 40, 20, 10), hillMat ? matOf(ctx, hillMat) : (i % 2 ? M.hill : M.hillFar), Math.cos(a) * d, -12, Math.sin(a) * d, par(ctx, o), { cast: false });
    h.scale.y = 0.5 + r() * 0.3; out.hills.push(h);
  }
  for (let i = 0; i < mountains; i++) {
    const a = r() * Math.PI * 2, d = far + r() * 200, hh = 120 + r() * 120, r_ = 110 + r() * 70, g = grp(ctx, o, Math.cos(a) * d, -5, Math.sin(a) * d);
    add(new THREE.ConeGeometry(r_, hh, 7), M.mount, 0, hh / 2, 0, g, { cast: false });
    if (snowCaps) add(new THREE.ConeGeometry(r_ * 0.3, hh * 0.3, 7), M.snow, 0, hh * 0.86, 0, g, { cast: false });
    out.mountains.push(g);
  }
  for (let i = 0; i < clouds; i++) out.clouds.push(cloud(ctx, { seed: seed * 31 + i, r }));
  return out;
}
/** one painted cloud billboard (no fog, no ink), faces the camera */
export function cloud(ctx, { seed = 1, r = null, pos = null, scale = null } = {}) {
  const { THREE, T, P } = ctx; r = r || rng(ctx, seed);
  const c = document.createElement('canvas'); c.width = 600; c.height = 400; const pen = new T.Pen(c.getContext('2d')); pen.ol = 0;
  pen.g.translate(300, 200); pen.g.scale(1.4, 1.2); pen.g.translate(-300, -200); T.fxCloud(pen, (seed % 9) + 1);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.667), new THREE.MeshBasicMaterial({ map: P.tex(c), transparent: true, fog: false, depthWrite: false }));
  const a = r() * Math.PI * 2, d = 650 + r() * 250; m.position.set(...(pos || [Math.cos(a) * d, 120 + r() * 160, Math.sin(a) * d])); m.scale.setScalar(scale || 160 + r() * 140);
  m.userData.ndSkip = true; m.renderOrder = -1; ctx.scene.add(m); ctx.billboards.push(m); return m;
}

// ---------------------------------------------------------------- vegetation
export function cypress(ctx, x, z, { h = 7, y = 0, ...o } = {}) {
  const { THREE, M, add } = ctx, g = grp(ctx, o, x, y, z);
  add(new THREE.CylinderGeometry(0.15, 0.2, 1, 6), M.trunk, 0, 0.5, 0, g);
  const c = add(new THREE.SphereGeometry(1, 10, 10), M.cypress, 0, 0.9 + h / 2, 0, g); c.scale.set(0.95, h / 2, 0.95); return g;
}
export function pine(ctx, x, z, { h = 6, y = 0, ...o } = {}) {
  const { THREE, M, add } = ctx, g = grp(ctx, o, x, y, z);
  const t = add(new THREE.CylinderGeometry(0.2, 0.3, h, 6), M.trunk, 0, h / 2, 0, g); t.rotation.z = 0.08;
  const c = add(new THREE.SphereGeometry(1, 12, 8), M.pine, 0.3, h + 0.3, 0, g); c.scale.set(3.2, 1.1, 3.2); return g;
}
/** conifer (stacked cones) for snow / mountain scenes */
export function fir(ctx, x, z, { h = 7, y = 0, snow = false, ...o } = {}) {
  const { THREE, M, add } = ctx, g = grp(ctx, o, x, y, z);
  add(new THREE.CylinderGeometry(0.18, 0.25, 1.2, 6), M.trunk, 0, 0.6, 0, g);
  for (let i = 0; i < 3; i++) { const r_ = (1.9 - i * 0.5) * h / 7, hh = h * 0.42; add(new THREE.ConeGeometry(r_, hh, 8), snow && i === 2 ? M.snow : M.cypress, 0, 1 + i * h * 0.24 + hh / 2, 0, g); }
  return g;
}
/** big leafy round tree (oak / park tree): trunk + 4-6 clustered blobs */
export function oak(ctx, x, z, { h = 6, y = 0, seed = 1, ...o } = {}) {
  const { THREE, M, add } = ctx, r = rng(ctx, seed), g = grp(ctx, o, x, y, z);
  const t = add(new THREE.CylinderGeometry(0.28 * h / 6, 0.45 * h / 6, h * 0.65, 7), M.trunk, 0, h * 0.32, 0, g); t.rotation.z = (r() - 0.5) * 0.12;
  const n = 4 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) { const a = i / n * 6.28 + r(), d = h * (0.18 + r() * 0.16), s = h * (0.28 + r() * 0.12);
    const b = add(new THREE.SphereGeometry(1, 12, 9), i % 2 ? M.leaf : M.leafDark, Math.cos(a) * d, h * (0.72 + r() * 0.18), Math.sin(a) * d, g); b.scale.set(s, s * 0.8, s); }
  add(new THREE.SphereGeometry(h * 0.34, 12, 9), M.leaf, 0, h * 0.95, 0, g);
  return g;
}
export function bush(ctx, x, z, { s = 1, y = 0, mat = null, ...o } = {}) {
  const b = ctx.add(new ctx.THREE.SphereGeometry(0.9 * s, 10, 8), mat ? matOf(ctx, mat) : ctx.M.bush, x, y + 0.3 * s, z, par(ctx, o)); b.scale.y = 0.7; return b;
}
/** scatter trees in a rectangle, skipping `avoid` circles [[x,z,r],...]. kinds: cypress | pine | fir | oak */
export function forest(ctx, { area = [-80, -20, -60, 60], n = 30, seed = 44, y = 0, kinds = ['cypress', 'pine'], avoid = [], h = [5, 9], snow = false, ...o } = {}) {
  const r = rng(ctx, seed), out = [], fn = { cypress, pine, fir, oak };
  for (let i = 0; i < n; i++) {
    const x = area[0] + r() * (area[1] - area[0]), z = area[2] + r() * (area[3] - area[2]), hh = h[0] + r() * (h[1] - h[0]);
    if (avoid.some(([ax, az, ar]) => Math.hypot(x - ax, z - az) < ar)) continue;
    out.push(fn[kinds[i % kinds.length]](ctx, x, z, { h: hh, y, seed: seed + i, snow, ...o }));
  }
  return out;
}

// ---------------------------------------------------------------- buildings
/** gabled house. mat: plaster | plaster2 | brick | stone | wood colour; roof: material or colour */
const _hm = {}; const hmat = (ctx, c) => _hm[c] || (_hm[c] = ctx.toon({ color: c }));
const PLASTER = ['#efe3c8', '#e6cfa4', '#d9a77e', '#c98a6a', '#e9dccb', '#cdbb9a', '#b8c4c2'];
/** period house (Ottoman/Byzantine town): stone ground floor, plaster upper floor with timber frame and an overhang,
 *  framed windows with shutters, arched door, eaved tile roof. detail: 0 = simple box, 1 = village, 2 = full */
export function house(ctx, x, z, { w = 5, d = 5, h = 4, rot = 0, y = 0, mat = 'plaster', roof = 'roof', door = true, windows = true, chimney = false, lit = false, detail = 2, ...o } = {}) {
  const { THREE, M, add, box, tbox } = ctx, g = grp(ctx, o, x, y, z, rot);
  const sd = Math.abs(Math.round(x * 13.7 + z * 7.3)), pick = (n, k = 0) => (sd * 31 + k * 17) % n;
  if (detail === 0) {
    add(tbox(w, h, d, 2), matOf(ctx, mat), 0, h / 2, 0, g);
    const rf = add(new THREE.ConeGeometry(Math.hypot(w, d) / 2 + 0.5, 1.8, 4), matOf(ctx, roof), 0, h + 0.9, 0, g); rf.rotation.y = Math.PI / 4;
    rf.scale.set(w / Math.hypot(w, d) * 1.414, 1, d / Math.hypot(w, d) * 1.414);
    return g;
  }
  const wood = hmat(ctx, ['#5a3a24', '#6a4630', '#4a3020'][pick(3, 1)]), shutter = hmat(ctx, ['#5d7a4a', '#7a3a2a', '#3f5a6a', '#6a4630'][pick(4, 2)]);
  const plaster = mat === 'plaster' || mat === 'plaster2' ? hmat(ctx, PLASTER[pick(PLASTER.length, 3)]) : matOf(ctx, mat);
  const g0 = Math.min(2.6, h * 0.45), oh = detail > 1 ? 0.45 : 0.25, h1 = h - g0;
  add(tbox(w, g0, d, 2), M.stone, 0, g0 / 2, 0, g);                                        // stone ground floor
  add(tbox(w, h1, d + oh, 2), plaster, 0, g0 + h1 / 2, oh / 2, g);                           // overhanging upper floor
  add(box(w + 0.12, 0.22, d + oh + 0.12), wood, 0, g0 + 0.05, oh / 2, g, { cast: false });   // floor beam
  const fz = d / 2 + oh + 0.03;
  for (const sx of [-1, 1]) add(box(0.18, h1, 0.18), wood, sx * (w / 2 - 0.02), g0 + h1 / 2, fz - 0.06, g, { cast: false }); // corner posts
  if (detail > 1) { // brackets under the overhang + timber frame on the front
    for (let i = 0; i < 4; i++) { const bx = -w / 2 + 0.4 + i * (w - 0.8) / 3, br = add(box(0.14, 0.7, 0.14), wood, bx, g0 - 0.3, d / 2 + oh * 0.45, g, { cast: false }); br.rotation.x = -0.6; }
    add(box(w, 0.12, 0.06), wood, 0, g0 + h1 * 0.5, fz, g, { cast: false });
    for (const sx of [-1, 1]) { const dg = add(box(0.1, h1 * 0.62, 0.06), wood, sx * (w / 2 - 0.45), g0 + h1 * 0.26, fz, g, { cast: false }); dg.rotation.z = sx * 0.55; }
  }
  // roof with eaves + ridge
  const ew = w + 1.0, ed = d + oh + 1.0, rh = 1.2 + w * 0.12;
  const rf = add(new THREE.ConeGeometry(Math.hypot(ew, ed) / 2, rh, 4, 1), matOf(ctx, roof), 0, h + rh / 2, oh / 2, g); rf.rotation.y = Math.PI / 4;
  rf.scale.set(ew / Math.hypot(ew, ed) * 1.414, 1, ed / Math.hypot(ew, ed) * 1.414);
  add(box(ew + 0.05, 0.12, ed + 0.05), wood, 0, h + 0.04, oh / 2, g, { cast: false }); // eave board
  // windows: upper floor row (with shutters), small ground windows
  if (windows) {
    const n = Math.max(2, Math.floor(w / 2.1)), glass = lit ? M.glowWarm : M.window;
    for (let i = 0; i < n; i++) {
      const wx = -w / 2 + (i + 0.5) * w / n, wy = g0 + h1 * 0.55;
      add(box(0.78, 1.0, 0.08), glass, wx, wy, fz + 0.01, g, { cast: false });
      if (detail > 1) {
        add(box(0.96, 0.1, 0.14), wood, wx, wy + 0.55, fz + 0.03, g, { cast: false }); add(box(1.0, 0.1, 0.2), wood, wx, wy - 0.55, fz + 0.05, g, { cast: false });
        add(box(0.06, 1.0, 0.1), wood, wx, wy, fz + 0.04, g, { cast: false });
        for (const sx of [-1, 1]) add(box(0.4, 1.0, 0.05), shutter, wx + sx * 0.62, wy, fz + 0.05, g, { cast: false });
      }
    }
    if (detail > 1) for (const sx of [-1, 1]) add(box(0.5, 0.4, 0.08), glass, sx * w * 0.32, g0 * 0.6, d / 2 + 0.03, g, { cast: false });
  }
  if (door) { // arched door in a stone frame + step
    add(box(1.0, 1.75, 0.1), M.door, 0, 0.88, d / 2 + 0.04, g, { cast: false });
    const arch = add(new THREE.CylinderGeometry(0.5, 0.5, 0.1, 12, 1, false, 0, Math.PI), M.door, 0, 1.75, d / 2 + 0.04, g, { cast: false }); arch.rotation.set(Math.PI / 2, 0, Math.PI / 2);
    if (detail > 1) { add(box(1.4, 0.15, 0.5), M.stone, 0, 0.07, d / 2 + 0.25, g, { cast: false }); add(box(1.3, 0.14, 0.14), M.stone, 0, 2.3, d / 2 + 0.06, g, { cast: false }); }
  }
  if (chimney || (detail > 1 && pick(3, 5) === 0)) add(tbox(0.6, 1.8, 0.6, 1), M.brick, w * 0.28, h + rh * 0.6, 0, g);
  return g;
}
/** cluster of houses around a centre, facing roughly toward it */
export function village(ctx, { cx = 0, cz = 0, n = 8, radius = [12, 40], seed = 12, y = 0, mats = ['plaster', 'plaster2'], lit = false, avoid = [], ...o } = {}) {
  const r = rng(ctx, seed), out = [];
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, d = radius[0] + r() * (radius[1] - radius[0]), x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
    if (avoid.some(([ax, az, ar]) => Math.hypot(x - ax, z - az) < ar)) continue;
    out.push(house(ctx, x, z, { detail: 1, w: 4 + r() * 3, d: 4 + r() * 2.5, h: 3.2 + r() * 2.4, rot: Math.atan2(cx - x, cz - z) + (r() - 0.5) * 0.4, y, mat: mats[i % mats.length], lit, chimney: r() < 0.3, ...o }));
  }
  return out;
}
/** castle front: curtain wall with crenellations, two round towers, gate arch, optional banners */
export function castle(ctx, { x = 0, z = 0, rot = 0, y = 0, w = 22, h = 9, banners = true, ...o } = {}) {
  const { THREE, M, add, tbox } = ctx, g = grp(ctx, o, x, y, z, rot), out = { group: g, gate: null, towers: [] };
  for (const s of [-1, 1]) add(tbox(w / 2 - 2.2, h, 2.4, 2.4), M.stone, s * (w / 4 + 1.1), h / 2, 0, g);
  add(tbox(4.4, h - 5, 2.4, 2.4), M.stone, 0, 5 + (h - 5) / 2, 0, g); // lintel above the gate
  for (let i = -w / 2 + 0.6; i <= w / 2 - 0.6; i += 1.4) add(tbox(0.8, 0.9, 2.6, 1), M.stone, i, h + 0.45, 0, g);
  const gate = add(new THREE.BoxGeometry(4.2, 5, 0.3), M.door, 0, 2.5, 0.2, g); out.gate = gate;
  for (const s of [-1, 1]) {
    const t = grp(ctx, { parent: g }, s * (w / 2 + 1.2), 0, 0.4);
    add(new THREE.CylinderGeometry(2.6, 2.9, h + 4, 16), M.stone, 0, (h + 4) / 2, 0, t);
    add(new THREE.ConeGeometry(3.2, 4.2, 16), M.roof, 0, h + 4 + 2.1, 0, t);
    add(new THREE.BoxGeometry(0.5, 1.2, 0.2), M.window, 0, h, 2.8, t, { cast: false });
    out.towers.push(t);
    if (banners) { const bm = ctx.toon({ map: ctx.P.tex(ctx.P.banner('', banners === true ? undefined : banners)), alphaTest: 0.5, side: THREE.DoubleSide });
      const b = add(new THREE.PlaneGeometry(1.6, 3.6), bm, s * (w / 4 + 1.1), h - 2.4, 1.25, g); out.banner = b; }
  }
  return out;
}
/** classical temple on a podium. Returns parts and collapse(k 0..1+) for a fall set piece. */
export function temple(ctx, { x = 0, y = 0, z = 0, rot = 0, ...o } = {}) {
  const { THREE, M, add, tbox } = ctx, g = grp(ctx, o, x, y, z, rot);
  add(tbox(14, 1.6, 22, 2), M.marbleTop, 0, 0.8, 0, g);
  for (let i = 0; i < 4; i++) add(tbox(14, 0.3, 1.4, 2), M.marbleTop, 0, 0.15 + i * 0.3, 12 - i * 0.35, g);
  const cella = add(tbox(9, 7, 13, 2), M.plaster, 0, 5.1, -3.5, g), columns = [];
  const colGeo = new THREE.CylinderGeometry(0.55, 0.62, 7, 14); colGeo.translate(0, 3.5, 0);
  const colPos = []; for (let i = 0; i < 6; i++) colPos.push([-5.6 + i * 2.24, 9.5]); for (let i = 0; i < 5; i++) { colPos.push([-5.6, 7 - i * 3.6]); colPos.push([5.6, 7 - i * 3.6]); }
  for (const [cx, cz] of colPos) { const c = add(colGeo, M.marble, cx, 1.6, cz, g); c.userData.base = c.position.clone(); columns.push(c); }
  const entab = add(tbox(13, 1.1, 21, 2), M.marbleTop, 0, 9.15, -0.5, g);
  const pedShape = new THREE.Shape(); pedShape.moveTo(-6.8, 0); pedShape.lineTo(6.8, 0); pedShape.lineTo(0, 2.6); pedShape.closePath();
  const roofG = grp(ctx, { parent: g }, 0, 9.7, -0.5);
  add(new THREE.ExtrudeGeometry(pedShape, { depth: 21.6, bevelEnabled: false }), M.marbleTop, 0, 0, -10.8, roofG);
  for (const s of [-1, 1]) { const rf = add(tbox(7.4, 0.35, 22.2, 2), M.roof, s * 3.35, 1.3, 0, roofG); rf.rotation.z = -s * Math.atan2(2.6, 6.8); }
  entab.userData.base = entab.position.clone(); roofG.userData.base = roofG.position.clone();
  const collapse = (k) => {
    columns.forEach((c, i) => { const ord = (i * 7) % columns.length, t = Math.min(1, Math.max(0, k * 1.6 - ord / columns.length * 0.6)), e = t * t;
      c.rotation.set(0, 0, 0); c.position.copy(c.userData.base); if (t > 0) { const dir = (i % 3) - 1 || 1; c.rotation.z = dir * e * 1.45; c.rotation.x = ((i % 2) * 2 - 1) * e * 0.35; c.position.y -= e * 0.4; } });
    const kr = Math.min(1, Math.max(0, k * 1.4 - 0.15)), er = kr * kr;
    entab.position.copy(entab.userData.base); entab.position.y -= er * 7.6; entab.rotation.set(er * 0.1, 0, er * 0.22);
    roofG.position.copy(roofG.userData.base); roofG.position.y -= er * 8.2; roofG.rotation.set(-er * 0.12, 0, -er * 0.38);
    cella.scale.y = 1 - er * 0.45; cella.position.y = 5.1 - er * 1.6;
  };
  return { group: g, columns, entab, roofG, cella, collapse };
}
/** interior room open toward +z (the camera side): floor, back + side walls, optional ceiling, window, door.
 *  Put the camera inside (z < d/2). Add lamp() for warm practical light. */
export function room(ctx, { x = 0, y = 0, z = 0, rot = 0, w = 8, d = 7, h = 3.2, wall = 'wallpaper', floor = 'floorWood', ceiling = true, window: win = true, door = true, skirting = '#5a3a24', ...o } = {}) {
  const { THREE, M, add, tbox, box } = ctx, g = grp(ctx, o, x, y, z, rot), wm = matOf(ctx, wall), out = { group: g };
  const fl = add(new THREE.PlaneGeometry(w, d), tiled(ctx, matOf(ctx, floor), w / 2, d / 2), 0, 0.03, 0, g, { cast: false }); fl.rotation.x = -P2;
  add(tbox(w, h, 0.2, 2), wm, 0, h / 2, -d / 2, g);
  for (const s of [-1, 1]) add(tbox(0.2, h, d, 2), wm, s * w / 2, h / 2, 0, g);
  if (ceiling) add(tbox(w, 0.15, d, 2), M.white, 0, h + 0.07, 0, g, { cast: false });
  const sk = matOf(ctx, skirting); add(box(w, 0.14, 0.06), sk, 0, 0.07, -d / 2 + 0.13, g, { cast: false });
  if (win) { // window with glow pane on the back wall
    const fr = grp(ctx, { parent: g }, w * 0.22, h * 0.55, -d / 2 + 0.12);
    add(box(1.6, 1.3, 0.08), M.glowCool, 0, 0, 0, fr, { cast: false });
    for (const [bw, bh, bx, by] of [[1.8, 0.12, 0, 0.7], [1.8, 0.12, 0, -0.7], [0.12, 1.5, 0.85, 0], [0.12, 1.5, -0.85, 0], [0.08, 1.3, 0, 0], [1.6, 0.08, 0, 0]]) add(box(bw, bh, 0.12), M.wood, bx, by, 0.04, fr);
    out.window = fr;
  }
  if (door) { const dr = add(box(1.0, 2.1, 0.1), M.door, -w * 0.3, 1.05, -d / 2 + 0.13, g); add(new THREE.SphereGeometry(0.05, 8, 6), M.gold, -w * 0.3 + 0.38, 1.0, -d / 2 + 0.2, g); out.door = dr; }
  return out;
}

// ---------------------------------------------------------------- roads, water, bridges
/** straight road strip along local z. kind: 'asphalt' (lane lines) | 'dirt' | 'stone' */
export function road(ctx, { x = 0, z = 0, y = 0.01, len = 200, width = 7, rot = 0, kind = 'asphalt', ...o } = {}) {
  const { THREE } = ctx, base = kind === 'asphalt' ? ctx.M.asphalt : matOf(ctx, kind);
  const m = tiled(ctx, base, 1, len / width);
  const r = ctx.add(new THREE.PlaneGeometry(width, len), m, x, y, z, par(ctx, o), { cast: false }); r.rotation.x = -P2; r.rotation.z = rot; return r;
}
/** river along z with sloped grass banks. Bank tops at `bankY`. Returns { water }. */
export function river(ctx, { halfWidth = 14.5, bankY = 6, bankTop = 20.5, len = 2300, ...o } = {}) {
  const { THREE, M, add, waterMat, waterNd, waterU } = ctx;
  waterU.edgeA.value = halfWidth - 4.5; waterU.edgeB.value = halfWidth + 2.5;
  const water = new THREE.Mesh(new THREE.PlaneGeometry(halfWidth * 4, len), waterMat); water.rotation.x = -P2;
  water.userData.nd = waterNd; water.receiveShadow = false; ctx.scene.add(water);
  const bankGeo = (s) => { const sh = new THREE.Shape(); sh.moveTo(halfWidth * s, -1.2); sh.lineTo(bankTop * s, bankY - 0.02); sh.lineTo(1150 * s, bankY - 0.02); sh.lineTo(1150 * s, -1.2);
    const g = new THREE.ExtrudeGeometry(sh, { depth: len, bevelEnabled: false }); g.translate(0, 0, -len / 2); return g; };
  const bankMat = tiled(ctx, M.grass, 0.25, 0.25);
  for (const s of [-1, 1]) add(bankGeo(s), [M.dirt, bankMat], 0, 0, 0, par(ctx, o), { cast: false });
  return { water };
}
/** open sea / lake plane (no banks). Waves come from the shader; set LIGHTS water colours per preset. */
export function sea(ctx, { y = 0, size = 2400, scale = 2 } = {}) {
  const { THREE, waterMat, waterNd, waterU } = ctx; waterU.edgeA.value = 0; waterU.edgeB.value = 0; waterU.scale.value = scale;
  const w = new THREE.Mesh(new THREE.PlaneGeometry(size, size), waterMat); w.rotation.x = -P2; w.position.y = y; w.userData.nd = waterNd; w.receiveShadow = false; ctx.scene.add(w); return w;
}
/** timber trestle bridge along x at deck height `deck`. Returns piles/braces for damage set pieces. */
export function bridge(ctx, { deck = 6, half = 26, bw = 2.3, piles = [-12, -6, 0, 6, 12], abutments = true, ...o } = {}) {
  const { THREE, M, add, tbox } = ctx, P_ = par(ctx, o), out = { piles: [], braces: [] };
  if (abutments) for (const s of [-1, 1]) add(tbox(7, deck + 1.5, 6.4, 2.4), M.stone, s * (half - 4.8), (deck - 1.5) / 2 - 0.25, 0, P_);
  const plank = M.plank.clone(); plank.map = M.plank.map.clone(); plank.map.rotation = P2; plank.map.needsUpdate = true;
  out.deck = add(tbox(half * 2 - 2, 0.28, bw * 2, 1), plank, 0, deck - 0.14, 0, P_);
  for (const z of [-1.6, 0, 1.6]) add(tbox(half * 2 - 4, 0.45, 0.35, 2), M.beam, 0, deck - 0.5, z, P_);
  for (const x of piles) {
    add(tbox(0.5, 0.45, bw * 2 + 0.6, 2), M.beam, x, deck - 0.95, 0, P_);
    for (const z of [-1.8, 0, 1.8]) out.piles.push(add(new THREE.CylinderGeometry(0.3, 0.34, deck + 1.2, 12, 1), z === 0 ? M.rotB : M.rot, x, (deck - 1.2) / 2 - 0.6, z, P_));
    for (const s of [-1, 1]) { const b = add(tbox(0.18, deck, 0.22, 2), M.beamDark, x + 0.32, deck * 0.47, 0, P_); b.rotation.x = s * Math.atan2(3.6, 5.6); }
  }
  for (let i = 0; i < piles.length - 1; i++) for (const z of [-1.8, 1.8]) {
    const x0 = piles[i], x1 = piles[i + 1], L = Math.hypot(x1 - x0, 3.4);
    const b = add(tbox(L, 0.22, 0.18, 2), M.beamDark, (x0 + x1) / 2, deck * 0.53, z + Math.sign(z) * 0.36, P_); b.rotation.z = (i % 2 ? 1 : -1) * Math.atan2(3.4, x1 - x0);
    b.userData.p0 = b.position.clone(); b.userData.r0 = b.rotation.z; out.braces.push(b);
  }
  for (let x = -half + 2; x <= half - 2; x += 2.5) for (const z of [-bw + 0.12, bw - 0.12]) add(tbox(0.16, 1.15, 0.16, 1), M.beam, x, deck + 0.57, z, P_);
  for (const z of [-bw + 0.12, bw - 0.12]) { add(tbox(half * 2 - 4, 0.16, 0.2, 2), M.beam, 0, deck + 1.12, z, P_); add(tbox(half * 2 - 4, 0.1, 0.12, 2), M.beam, 0, deck + 0.6, z, P_); }
  return out;
}
/** sailing ship (hull, deck, mast, sail). Hull points along +x. Rock it with g.rotation.z in update(). */
export function ship(ctx, { x = 0, y = 0, z = 0, rot = 0, len = 16, sail = '#efe6d2', stripe = '#b8282b', ...o } = {}) {
  const { THREE, M, add, tbox } = ctx, g = grp(ctx, o, x, y, z, rot);
  const sh = new THREE.Shape(); const L = len / 2; sh.moveTo(-L, 2.2); sh.lineTo(L + 1.2, 2.6); sh.quadraticCurveTo(L, -0.4, L - 3, -0.8); sh.lineTo(-L + 1.5, -0.8); sh.quadraticCurveTo(-L, 0, -L, 2.2);
  const hull = add(new THREE.ExtrudeGeometry(sh, { depth: 4.4, bevelEnabled: false }), [M.wood, M.door], 0, 0, -2.2, g);
  add(tbox(len - 1, 0.2, 4.2, 1), M.plank, 0, 2.1, 0, g);
  add(tbox(len, 0.25, 0.12, 1), matOf(ctx, stripe), 0, 1.5, 2.25, g, { cast: false }); add(tbox(len, 0.25, 0.12, 1), matOf(ctx, stripe), 0, 1.5, -2.25, g, { cast: false });
  add(tbox(4, 1.8, 4, 1), M.wood, -L + 2.6, 3.1, 0, g);
  const mast = add(new THREE.CylinderGeometry(0.16, 0.2, 13, 8), M.wood, 0.5, 8.5, 0, g);
  const sm = ctx.toon({ color: sail, side: THREE.DoubleSide });
  const s1 = add(new THREE.PlaneGeometry(6.5, 5.5, 6, 6), sm, 0.7, 9.5, 0, g); s1.rotation.y = P2;
  add(new THREE.CylinderGeometry(0.08, 0.08, 7, 6), M.wood, 0.6, 12.3, 0, g).rotation.x = P2;
  return { group: g, hull, mast, sail: s1 };
}

// ---------------------------------------------------------------- props
export function table(ctx, x, z, { w = 1.6, d = 0.9, h = 0.78, y = 0, rot = 0, mat = 'wood', ...o } = {}) {
  const { add, tbox } = ctx, g = grp(ctx, o, x, y, z, rot), m = matOf(ctx, mat);
  add(tbox(w, 0.08, d, 1), m, 0, h, 0, g);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(tbox(0.08, h, 0.08, 1), m, sx * (w / 2 - 0.08), h / 2, sz * (d / 2 - 0.08), g);
  return g;
}
export function chair(ctx, x, z, { y = 0, rot = 0, mat = 'wood', ...o } = {}) {
  const { add, tbox } = ctx, g = grp(ctx, o, x, y, z, rot), m = matOf(ctx, mat);
  add(tbox(0.5, 0.06, 0.5, 1), m, 0, 0.46, 0, g); add(tbox(0.5, 0.55, 0.06, 1), m, 0, 0.75, -0.22, g);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(tbox(0.05, 0.46, 0.05, 1), m, sx * 0.21, 0.23, sz * 0.21, g);
  return g;
}
export function desk(ctx, x, z, { y = 0, rot = 0, monitor = true, ...o } = {}) {
  const { add, tbox, M } = ctx, g = grp(ctx, o, x, y, z, rot);
  add(tbox(1.6, 0.06, 0.8, 1), ctx.toon({ color: '#e8e2d4' }), 0, 0.75, 0, g); add(tbox(0.45, 0.72, 0.75, 1), ctx.toon({ color: '#c9c2b2' }), 0.55, 0.36, 0, g);
  for (const sx of [-1]) for (const sz of [-1, 1]) add(tbox(0.05, 0.72, 0.05, 1), M.iron, sx * 0.75, 0.36, sz * 0.35, g);
  if (monitor) { add(tbox(0.7, 0.45, 0.05, 1), M.window, 0, 1.08, -0.2, g); add(tbox(0.08, 0.25, 0.08, 1), M.iron, 0, 0.88, -0.22, g); }
  return g;
}
export function shelf(ctx, x, z, { y = 0, rot = 0, w = 1.4, h = 2, seed = 5, ...o } = {}) {
  const { add, tbox, M } = ctx, g = grp(ctx, o, x, y, z, rot), r = rng(ctx, seed), cols = ['#b8282b', '#3f6a9a', '#d9a441', '#5d8a3a', '#7b5ac9', '#e8e0cc'];
  add(tbox(w, h, 0.05, 1), M.wood, 0, h / 2, -0.17, g);
  for (const s of [-1, 1]) add(tbox(0.05, h, 0.38, 1), M.wood, s * w / 2, h / 2, 0, g);
  for (let k = 0; k < 4; k++) { const yy = 0.05 + k * h / 4; add(tbox(w, 0.04, 0.38, 1), M.wood, 0, yy, 0, g);
    for (let xx = -w / 2 + 0.08; xx < w / 2 - 0.08;) { const bw = 0.05 + r() * 0.06, bh = h / 4 * (0.55 + r() * 0.35); add(tbox(bw, bh, 0.24, 1), ctx.toon({ color: cols[(r() * cols.length) | 0] }), xx + bw / 2, yy + 0.02 + bh / 2, 0, g); xx += bw + 0.005; } }
  return g;
}
export function crate(ctx, x, z, { s = 0.8, y = 0, rot = 0, ...o } = {}) { return ctx.add(ctx.tbox(s, s, s, s), ctx.M.plank, x, y + s / 2, z, par(ctx, o)).rotateY(rot); }
export function barrel(ctx, x, z, { y = 0, h = 1.1, ...o } = {}) {
  const { THREE, M, add } = ctx, g = grp(ctx, o, x, y, z);
  add(new THREE.CylinderGeometry(0.42, 0.42, h, 14), M.beam, 0, h / 2, 0, g);
  add(new THREE.CylinderGeometry(0.47, 0.47, h * 0.55, 14), M.beam, 0, h / 2, 0, g);
  for (const yy of [0.12, 0.88]) add(new THREE.TorusGeometry(0.44, 0.03, 6, 20), M.iron, 0, h * yy, 0, g).rotation.x = P2;
  return g;
}
export function fence(ctx, { from = [0, 0], to = [10, 0], y = 0, h = 1.1, gap = 1.6, mat = 'wood', ...o } = {}) {
  const { add, tbox } = ctx, m = matOf(ctx, mat), dx = to[0] - from[0], dz = to[1] - from[1], L = Math.hypot(dx, dz), a = -Math.atan2(dz, dx), n = Math.max(1, Math.round(L / gap));
  const g = grp(ctx, o, from[0], y, from[1], a);
  for (let i = 0; i <= n; i++) add(tbox(0.14, h, 0.14, 1), m, i * L / n, h / 2, 0, g);
  for (const yy of [h * 0.4, h * 0.85]) add(tbox(L, 0.1, 0.08, 1), m, L / 2, yy, 0, g);
  return g;
}
/** street lamp with a real point light (shows at dusk/night through LIGHTS[..].lamps) */
export function lampPost(ctx, x, z, { y = 0, h = 4, color = '#ffd27a', intensity = 18, dist = 14, ...o } = {}) {
  const { THREE, M, add } = ctx, g = grp(ctx, o, x, y, z);
  add(new THREE.CylinderGeometry(0.08, 0.12, h, 8), M.iron, 0, h / 2, 0, g);
  add(new THREE.BoxGeometry(0.4, 0.5, 0.4), M.glowWarm, 0, h + 0.2, 0, g, { cast: false });
  add(new THREE.ConeGeometry(0.35, 0.3, 4), M.iron, 0, h + 0.6, 0, g).rotation.y = Math.PI / 4;
  lamp(ctx, x, y + h + 0.1, z, { color, intensity, dist });
  return g;
}
/** bare point light (indoor bulb, fire, window glow). Scaled by LIGHTS[..].lamps each frame. */
export function lamp(ctx, x, y, z, { color = '#ffd27a', intensity = 12, dist = 12, bulb = false } = {}) {
  const { THREE } = ctx, l = new THREE.PointLight(color, 0, dist, 1.6); l.position.set(x, y, z); ctx.scene.add(l); ctx.lamps.push({ light: l, base: intensity });
  if (bulb) ctx.add(new THREE.SphereGeometry(0.12, 10, 8), ctx.M.glowWarm, x, y, z, ctx.scene, { cast: false });
  return l;
}
/** flat sign / plaque / poster / newspaper with readable text. face: canvas from P.sign / P.paper / P.carved.
 *  The text reads correctly from the +z side of the (rotated) plane. Check stills for mirroring. */
export function textPlane(ctx, canvas, { x = 0, y = 1.5, z = 0, w = 1.6, h = null, ry = 0, rx = 0, basic = false, ...o } = {}) {
  const { THREE, P } = ctx, t = P.tex(canvas); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; h = h ?? w * canvas.height / canvas.width;
  const mat = basic ? new THREE.MeshBasicMaterial({ map: t }) : ctx.toon({ map: t });
  const m = ctx.add(new THREE.PlaneGeometry(w, h), mat, x, y, z, par(ctx, o), { cast: false }); m.rotation.set(rx, ry, 0); return m;
}
/** signpost: two poles + a board with text on both sides */
export function signpost(ctx, x, z, lines, { y = 0, rot = 0, w = 1.8, h = 0.9, post = 2.2, ...o } = {}) {
  const { add, tbox, M } = ctx, g = grp(ctx, o, x, y, z, rot);
  for (const s of [-1, 1]) add(tbox(0.12, post, 0.12, 1), M.wood, s * w * 0.4, post / 2, 0, g);
  add(tbox(w, h, 0.08, 1), M.wood, 0, post - h / 2 + 0.1, 0, g);
  const face = ctx.P.sign(lines);
  textPlane(ctx, face, { parent: g, x: 0, y: post - h / 2 + 0.1, z: 0.045, w: w * 0.96, h: h * 0.92 });
  textPlane(ctx, face, { parent: g, x: 0, y: post - h / 2 + 0.1, z: -0.045, w: w * 0.96, h: h * 0.92, ry: Math.PI });
  return g;
}
/** bell on a post (village bell, school bell) */
export function bell(ctx, x, z, { y = 0, h = 3, ...o } = {}) {
  const { THREE, M, add, tbox } = ctx, g = grp(ctx, o, x, y, z);
  add(tbox(0.2, h, 0.2, 1), M.wood, 0, h / 2, 0, g); add(tbox(1.2, 0.18, 0.22, 1), M.wood, 0.45, h, 0, g);
  const b = add(new THREE.CylinderGeometry(0.18, 0.42, 0.6, 16, 1, true), ctx.toon({ color: '#e0a830', side: THREE.DoubleSide }), 0.75, h - 0.42, 0, g);
  return { group: g, bell: b };
}
/** car body (boxy 70s sedan / police / truck look). Points along +x. */
export function car(ctx, x, z, { y = 0, rot = 0, color = '#d8d2c4', stripe = null, ...o } = {}) {
  const { THREE, M, add, tbox } = ctx, g = grp(ctx, o, x, y, z, rot), body = ctx.toon({ color });
  add(tbox(4.4, 0.75, 1.9, 1), body, 0, 0.75, 0, g); add(tbox(2.4, 0.65, 1.7, 1), body, -0.2, 1.45, 0, g);
  for (const s of [-1, 1]) add(tbox(2.2, 0.48, 0.02, 1), M.window, -0.2, 1.47, s * 0.86, g, { cast: false });
  add(tbox(0.02, 0.48, 1.5, 1), M.window, 1.0, 1.47, 0, g, { cast: false });
  if (stripe) for (const s of [-1, 1]) add(tbox(4.42, 0.16, 0.02, 1), ctx.toon({ color: stripe }), 0, 0.8, s * 0.96, g, { cast: false });
  for (const sx of [-1.4, 1.4]) for (const sz of [-0.95, 0.95]) { const w = add(new THREE.CylinderGeometry(0.38, 0.38, 0.28, 14), ctx.toon({ color: '#222' }), sx, 0.38, sz, g); w.rotation.x = P2; }
  for (const sz of [-0.6, 0.6]) add(tbox(0.04, 0.2, 0.3, 1), M.glowWarm, 2.21, 0.85, sz, g, { cast: false });
  return g;
}

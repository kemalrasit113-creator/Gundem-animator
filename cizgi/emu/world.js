// World for "Orduyu Yenen Kuşlar" (Emu War, Western Australia 1932).
// One place: a wheat farm beside a long dirt road. Field north of the road (z < -5), open scrub south (z > 4) for the chase.
import * as S from './sets.js';

export const FIELD = { x0: -40, x1: 40, z0: -46, z1: -6 };

// merge many copies of one geometry into a single mesh (cheap wheat)
function scatter(ctx, geo, mat, list) {
  const { THREE } = ctx, g0 = geo.index ? geo.toNonIndexed() : geo, P = g0.attributes.position.array, N = g0.attributes.normal.array;
  const pos = new Float32Array(P.length * list.length), nor = new Float32Array(N.length * list.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), nm = new THREE.Matrix3();
  list.forEach(([x, y, z, s, ry, tilt], k) => {
    e.set(tilt || 0, ry || 0, (tilt || 0) * 0.6); q.setFromEuler(e); m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(s, s, s)); nm.getNormalMatrix(m);
    for (let i = 0; i < P.length; i += 3) {
      v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(m); pos.set([v.x, v.y, v.z], k * P.length + i);
      v.set(N[i], N[i + 1], N[i + 2]).applyMatrix3(nm).normalize(); nor.set([v.x, v.y, v.z], k * N.length + i);
    }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  return ctx.add(g, mat, 0, 0, 0, ctx.world, { cast: false });
}

function truck(ctx) {
  const { THREE, add, tbox, toon, M } = ctx, g = new THREE.Group(); ctx.world.add(g);
  const OL = toon({ color: '#6f6c3e' }), DK = toon({ color: '#3f3d26' }), TY = toon({ color: '#222' });
  add(tbox(5.2, 0.3, 1.9, 1), DK, 0, 0.75, 0, g);                       // chassis
  add(tbox(1.5, 0.9, 1.5, 1), OL, 1.85, 1.35, 0, g);                    // hood
  add(tbox(0.08, 0.7, 1.3, 1), toon({ color: '#9a9a8a' }), 2.62, 1.35, 0, g); // grille
  add(tbox(1.3, 1.5, 1.9, 1), OL, 0.55, 1.65, 0, g);                    // cab
  add(tbox(0.04, 0.6, 1.6, 1), M.window, 1.22, 1.95, 0, g, { cast: false });
  for (const s of [-1, 1]) add(tbox(0.8, 0.55, 0.04, 1), M.window, 0.55, 1.95, s * 0.96, g, { cast: false });
  add(tbox(3.0, 0.15, 2.0, 1), M.plank, -1.55, 1.0, 0, g);              // flatbed
  for (const s of [-1, 1]) add(tbox(3.0, 0.45, 0.1, 1), M.plank, -1.55, 1.3, s * 0.98, g);
  add(tbox(0.1, 0.45, 2.0, 1), M.plank, -3.0, 1.3, 0, g);
  for (const [x, z] of [[1.85, 1], [1.85, -1], [-1.0, 1], [-1.0, -1], [-2.2, 1], [-2.2, -1]]) { const w = add(new THREE.CylinderGeometry(0.46, 0.46, 0.3, 16), TY, x, 0.46, z, g); w.rotation.x = Math.PI / 2; }
  for (const s of [-1, 1]) { const f = add(new THREE.CylinderGeometry(0.6, 0.6, 0.36, 16, 1, false, 0, Math.PI), OL, 1.85, 0.52, s * 1.0, g); f.rotation.x = Math.PI / 2; f.rotation.z = Math.PI / 2; }
  const gun = machineGun(ctx, g, -1.2, 1.08, 0); gun.rotation.y = Math.PI; // gun on the bed, pointing back/side
  return { g, gun };
}

function machineGun(ctx, parent, x, y, z) {
  const { THREE, add, tbox, toon } = ctx, g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const IR = toon({ color: '#3a3a40' }), WD = toon({ color: '#7a4a2a' });
  for (const a of [0, 2.1, 4.2]) { const l = add(new THREE.CylinderGeometry(0.03, 0.03, 1.0, 6), IR, Math.cos(a) * 0.3, 0.42, Math.sin(a) * 0.3, g); l.rotation.set(Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55); }
  const top = new THREE.Group(); top.position.y = 0.88; g.add(top);
  add(new THREE.CylinderGeometry(0.11, 0.11, 0.95, 12), IR, 0.25, 0, 0, top).rotation.z = Math.PI / 2;   // cooling jacket
  add(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 8), IR, 0.92, 0, 0, top).rotation.z = Math.PI / 2;     // muzzle
  add(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 18), IR, 0.1, 0.18, 0, top);                              // pan magazine
  add(tbox(0.35, 0.12, 0.1, 1), WD, -0.42, -0.04, 0, top);                                                   // stock
  g.userData.top = top; return g;
}

export function buildWorld(ctx) {
  const { THREE, M, P, add, tbox, toon } = ctx;
  S.ground(ctx, { size: 1400, mat: '#b9a45a', tile: 6 });
  S.ground(ctx, { size: 1, mat: 'dirt' }).visible = false;
  // tilled soil under the field
  const soil = add(new THREE.PlaneGeometry(FIELD.x1 - FIELD.x0, FIELD.z1 - FIELD.z0), toon({ color: '#8a6a3c' }), (FIELD.x0 + FIELD.x1) / 2, 0.02, (FIELD.z0 + FIELD.z1) / 2, ctx.world, { cast: false }); soil.rotation.x = -Math.PI / 2;
  // wheat: golden tufts in rows
  const r = P.rng(7), A = [], B = [];
  for (let z = FIELD.z0 + 0.6; z < FIELD.z1 - 0.4; z += 0.85) for (let x = FIELD.x0 + 0.5; x < FIELD.x1 - 0.4; x += 0.7) {
    const k = [x + (r() - 0.5) * 0.4, 0, z + (r() - 0.5) * 0.3, 0.8 + r() * 0.45, r() * 6, (r() - 0.5) * 0.25];
    (r() < 0.55 ? A : B).push(k);
  }
  const tuft = new THREE.ConeGeometry(0.22, 1.05, 5); tuft.translate(0, 0.52, 0);
  scatter(ctx, tuft, toon({ color: '#e6bf52' }), A); scatter(ctx, tuft, toon({ color: '#cf9e3c' }), B);
  // flattened, eaten patches (dark soil disks) appear as the emus feed
  const patches = [];
  { const rp = P.rng(19); for (let i = 0; i < 14; i++) { const p = add(new THREE.CircleGeometry(1.6 + rp() * 2.2, 18), toon({ color: '#6e5230' }), -30 + rp() * 60, 1.12, -40 + rp() * 30, ctx.world, { cast: false }); p.rotation.x = -Math.PI / 2; p.scale.setScalar(0.001); patches.push(p); } }
  // road, fence, farm
  S.road(ctx, { x: 0, z: 0, len: 600, width: 5, rot: Math.PI / 2, kind: 'dirt' });
  S.fence(ctx, { from: [FIELD.x0, -4.6], to: [-3, -4.6] }); S.fence(ctx, { from: [3, -4.6], to: [FIELD.x1, -4.6] });
  S.house(ctx, -24, -56, { w: 9, d: 6, h: 3.4, mat: 'plaster', chimney: true });
  S.house(ctx, -12, -58, { w: 6, d: 5, h: 4.2, mat: '#a8452f' }); // red barn
  // farm windmill (water pump)
  { const WX = 16, WZ = -54, IR = toon({ color: '#8a8a86' });
    for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const l = add(new THREE.CylinderGeometry(0.06, 0.08, 10.4, 6), IR, WX + dx * 0.7, 5, WZ + dz * 0.7, ctx.world); l.rotation.set(-dz * 0.07, 0, dx * 0.07); }
    var rotor = new THREE.Group(); rotor.position.set(WX, 10.2, WZ + 0.4); ctx.world.add(rotor);
    for (let i = 0; i < 12; i++) { const b = add(tbox(0.35, 1.7, 0.04, 1), toon({ color: '#d8d4c8' }), 0, 1.1, 0, rotor); const pv = new THREE.Group(); pv.rotation.z = i / 12 * Math.PI * 2; rotor.add(pv); pv.add(b); }
    add(tbox(0.05, 0.9, 2.2, 1), toon({ color: '#d8d4c8' }), WX, 10.2, WZ - 1.3, ctx.world); }
  // camp: tent + gun + ammo crates south of the road
  { const tent = add(new THREE.ConeGeometry(2.6, 2.6, 4), toon({ color: '#8f8a5a' }), -9, 1.3, 11, ctx.world); tent.rotation.y = Math.PI / 4;
    for (let i = 0; i < 6; i++) S.crate(ctx, 3.0 + (i % 3) * 0.75, 6.6 + Math.floor(i / 3) * 0.78, { s: 0.7, rot: i * 0.3 });
    for (let i = 0; i < 3; i++) S.crate(ctx, 3.375 + (i % 2) * 0.75, 6.6 + Math.floor(i / 2) * 0.78, { s: 0.7, y: 0.7, rot: i * 0.5 }); }
  var guns = [machineGun(ctx, ctx.world, -0.6, 0, 6.6), machineGun(ctx, ctx.world, 1.1, 0, 6.6)];
  for (const gn of guns) { gn.rotation.y = Math.PI / 2; gn.scale.setScalar(1.35); }
  // scrub + gum trees
  const rs = P.rng(23);
  for (let i = 0; i < 40; i++) S.bush(ctx, -150 + rs() * 300, 14 + rs() * 50, { s: 0.6 + rs() * 0.6, mat: rs() < 0.5 ? '#7d8a4a' : '#8f9a5a' });
  for (let i = 0; i < 18; i++) S.oak(ctx, -120 + rs() * 240, 30 + rs() * 50, { h: 7 + rs() * 4, seed: i });
  for (let i = 0; i < 10; i++) S.oak(ctx, -70 + rs() * 140, -66 - rs() * 30, { h: 7 + rs() * 4, seed: 40 + i });
  S.backdrop(ctx, { seed: 11, snowCaps: false, hillMat: '#a99a64' });
  const T = truck(ctx);
  return {
    ground: 0,
    update(W, f) {
      rotor.rotation.z = f * 0.05;
      patches.forEach((p, i) => p.scale.setScalar(Math.max(0.001, Math.min(1, W.eaten * 1.6 - i / 14))));
      T.g.visible = !!W.truck;
      if (W.truck) { T.g.position.set(W.truck.x, W.truck.bump || 0, W.truck.z); T.g.rotation.set(0, W.truck.ry || 0, W.truck.roll || 0); T.gun.userData.top.rotation.z = W.truck.gunTilt || 0; }
      guns.forEach((g, i) => { g.visible = W.camp !== false; g.userData.top.rotation.y = (W.gunPan || 0) * (i ? 1 : -1); });
    },
  };
}

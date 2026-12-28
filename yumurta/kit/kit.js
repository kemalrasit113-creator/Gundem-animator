// kit.js — reusable pieces for long history videos in the egg-head style.
//   crowds of drawn soldiers (instanced camera-facing cards), horses, cannons, terrain, skies, rain,
//   tents, a throne room, a tent interior, a parchment map with an animated route, camera shot presets.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { stoneTex, woodTex, carpetTex, painted, flat, rng } from '/engine/src/paint.js';
import { Toon } from '/engine/src/toon.js';
import { smoother } from '/engine/src/camera.js';

export const V = (...a) => new THREE.Vector3(...a);
export const HDR = (r, g, b) => new THREE.Color().setRGB(r, g, b);
export const S = smoother;
export const ramp = (t, a, b) => S((t - a) / (b - a));
export const lin = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
export const lerpN = (a, b, k) => a + (b - a) * k;
export const sstep = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const D2R = Math.PI / 180;

// W('kelime', n) -> start of the n-th match; W.end(...) -> its end; W.sec('id') -> start of a section (sections.json)
export function wordTimes(words, sections = []) {
  const norm = s => s.toLocaleLowerCase('tr-TR').replace(/[^\p{L}\p{N}]/gu, '');
  const find = (w, n = 1) => { let k = 0; for (const x of words) if (norm(x.word) === norm(w) && ++k === n) return x; throw new Error('word not found: ' + w + ' #' + n); };
  const W = (w, n) => find(w, n).start;
  W.end = (w, n) => find(w, n).end;
  W.sec = id => { const s = sections.find(s => s.id === id); if (!s) throw new Error('section ' + id); return words[s.word].start; };
  W.secEnd = id => { const i = sections.findIndex(s => s.id === id); return i + 1 < sections.length ? words[sections[i + 1].word].start : words[words.length - 1].end + .5; };
  // n-th word of a section (0-based): unambiguous cues inside long scripts
  // first match of a word inside a section (from the section's start)
  W.in = (id, w, n = 1) => { const s = sections.findIndex(x => x.id === id), a = sections[s].word, b = s + 1 < sections.length ? sections[s + 1].word : words.length; let k = 0; for (let i = a; i < b; i++) if (norm(words[i].word) === norm(w) && ++k === n) return words[i].start; throw new Error('word ' + w + ' not in ' + id); };
  W.at = (id, k) => { const s = sections.find(s => s.id === id); return words[s.word + k].start; };
  return W;
}
export function shadows(g) {
  g.traverse(o => {
    if (!o.isMesh) return;
    if (o.material.isMeshLambertMaterial) o.receiveShadow = true;
    if (!o.userData.noShadow && !o.userData.ground) o.castShadow = true;
  });
}

// ---------------------------------------------------------------- CROWD: many drawn soldiers as instanced cards
// variants: [{ look, pose }] drawn once into an atlas; each instance picks a variant, faces the camera (around y),
// can be mirrored (flip) and bobs (marching / cheering). Positions are set with set(i, x, y, z, {v, flip, s}).
const CW = 768, CH = 1184, TOP = 160, SOLE = 1000;
export class Crowd {
  constructor(scene, variants, n, { height = 1.7, bob = .05, bobSpeed = 9, cell = 3 } = {}) {
    const cw = Math.round(CW * 1.5 / cell), ch = Math.round(CH * 1.5 / cell);
    const atlas = document.createElement('canvas'); atlas.width = cw * variants.length; atlas.height = ch; const ag = atlas.getContext('2d');
    const tmp = new THREE.Scene();
    variants.forEach((v, i) => { const t = new Toon(v.look, tmp); t.draw({ lit: -1, ...v.pose }); ag.drawImage(t.c, i * cw, 0, cw, ch); t.tex.dispose(); });
    const tex = new THREE.CanvasTexture(atlas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const px = height / (SOLE - 84), geo = new THREE.PlaneGeometry(CW * px, CH * px); geo.translate(0, (CH / 2 - (CH - SOLE - TOP)) * px, 0);
    this.var = new Float32Array(n); this.flip = new Float32Array(n).fill(1); this.phase = new Float32Array(n);
    const R = rng(n * 7 + variants.length); for (let i = 0; i < n; i++) this.phase[i] = R() * 6.28;
    geo.setAttribute('aVar', new THREE.InstancedBufferAttribute(this.var, 1));
    geo.setAttribute('aFlip', new THREE.InstancedBufferAttribute(this.flip, 1));
    geo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(this.phase, 1));
    this.u = { uTime: { value: 0 }, uN: { value: variants.length }, uBob: { value: bob }, uBobSpeed: { value: bobSpeed } };
    this.mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: .5, side: THREE.DoubleSide });
    this.mat.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, this.u);
      sh.vertexShader = 'attribute float aVar; attribute float aFlip; attribute float aPhase; uniform float uTime; uniform float uN; uniform float uBob; uniform float uBobSpeed;\n' +
        sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_MAP\n vMapUv = vec2((uv.x + aVar) / uN, uv.y);\n#endif')
          .replace('#include <project_vertex>', `
            vec4 base = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
            float sc = length(instanceMatrix[0].xyz);
            vec3 camR = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]); camR.y = 0.0; camR = normalize(camR);
            float bb = abs(sin(uTime * uBobSpeed + aPhase)) * uBob;
            vec3 wp = base.xyz + camR * transformed.x * sc * aFlip + vec3(0.0, transformed.y * sc + bb, 0.0);
            vec4 mvPosition = viewMatrix * vec4(wp, 1.0);
            gl_Position = projectionMatrix * mvPosition;`);
    };
    this.mesh = new THREE.InstancedMesh(geo, this.mat, n); this.mesh.layers.set(1); this.mesh.frustumCulled = false; scene.add(this.mesh);
    // soft contact shadows on the ground
    const sc = document.createElement('canvas'); sc.width = sc.height = 64; const sx = sc.getContext('2d');
    const gr = sx.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(34,20,44,.9)'); gr.addColorStop(.6, 'rgba(34,20,44,.7)'); gr.addColorStop(1, 'rgba(34,20,44,0)'); sx.fillStyle = gr; sx.fillRect(0, 0, 64, 64);
    const sg = new THREE.PlaneGeometry(.75, .45); sg.rotateX(-Math.PI / 2);
    this.shad = new THREE.InstancedMesh(sg, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, opacity: .45, depthWrite: false }), n);
    this.shad.layers.set(1); this.shad.renderOrder = -1; this.shad.frustumCulled = false; scene.add(this.shad);
    this.n = n; this.M = new THREE.Matrix4(); this.count = n;
  }
  set(i, x, y, z, { v = 0, flip = 1, s = 1 } = {}) {
    this.M.makeScale(s, s, s).setPosition(x, y, z); this.mesh.setMatrixAt(i, this.M);
    this.M.makeScale(s, 1, s).setPosition(x, y + .02, z); this.shad.setMatrixAt(i, this.M);
    this.var[i] = v; this.flip[i] = flip;
  }
  hideFrom(k) { for (let i = k; i < this.n; i++) this.set(i, 0, -999, 0); }
  commit() {
    this.mesh.instanceMatrix.needsUpdate = this.shad.instanceMatrix.needsUpdate = true;
    this.mesh.geometry.attributes.aVar.needsUpdate = this.mesh.geometry.attributes.aFlip.needsUpdate = true;
  }
  update(t) { this.u.uTime.value = t; }
  show(v) { this.mesh.visible = this.shad.visible = v; }
}
// a block of soldiers in ranks: fills the crowd from index k; returns the next free index
export function ranks(crowd, k, { x, z, y = h => 0, rows, cols, dx = 1.1, dz = 1.3, yaw = 0, vars = [0], flip = 1, jitter = .2, seed = 1 }) {
  const R = rng(seed), c = Math.cos(yaw), s = Math.sin(yaw);
  for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
    if (k >= crowd.n) return k;
    const lx = (q - (cols - 1) / 2) * dx + (R() - .5) * jitter, lz = (r - (rows - 1) / 2) * dz + (R() - .5) * jitter;
    const wx = x + lx * c + lz * s, wz = z - lx * s + lz * c;
    crowd.set(k++, wx, y(wx, wz), wz, { v: vars[Math.floor(R() * vars.length)], flip, s: .94 + R() * .12 });
  }
  return k;
}

// ---------------------------------------------------------------- HORSE (3D, merged, vertex coloured): for riders and cavalry
function colored(geo, hex) { const c = new THREE.Color(hex), n = geo.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo.toNonIndexed ? geo : geo; }
function part(geo, hex, f) { f(geo); geo = geo.index ? geo.toNonIndexed() : geo; return colored(geo, hex); }
export function horseGeo({ coat = '#7a4a2e', cloth = '#b8323a', armour = null } = {}) {
  const P = [];
  P.push(part(new THREE.SphereGeometry(1, 14, 10), armour || coat, g => { g.scale(1.05, .5, .42); g.translate(0, 1.35, 0); }));
  P.push(part(new THREE.CylinderGeometry(.2, .3, 1.0, 10), armour || coat, g => { g.rotateZ(-.7); g.translate(.95, 1.85, 0); }));
  P.push(part(new THREE.BoxGeometry(.75, .3, .3), coat, g => { g.rotateZ(-.5); g.translate(1.45, 2.15, 0); }));
  P.push(part(new THREE.ConeGeometry(.06, .2, 5), coat, g => { g.translate(1.2, 2.45, .1); }));
  P.push(part(new THREE.ConeGeometry(.06, .2, 5), coat, g => { g.translate(1.2, 2.45, -.1); }));
  P.push(part(new THREE.BoxGeometry(.5, .08, .2), '#2a1a1a', g => { g.rotateZ(-.7); g.translate(.85, 2.15, 0); }));          // mane
  for (const [x, z] of [[.65, .22], [.65, -.22], [-.65, .22], [-.65, -.22]]) P.push(part(new THREE.CylinderGeometry(.08, .07, 1.05, 6), coat, g => g.translate(x, .55, z)));
  P.push(part(new THREE.CylinderGeometry(.06, .02, .8, 6), '#2a1a1a', g => { g.rotateZ(-2.4); g.translate(-1.2, 1.25, 0); }));   // tail
  P.push(part(new THREE.BoxGeometry(1.1, .5, .9), cloth, g => g.translate(-.05, 1.55, 0)));                                     // saddle cloth
  return mergeGeometries(P);
}
export function horse(opts) { const m = new THREE.Mesh(horseGeo(opts), new THREE.MeshLambertMaterial({ vertexColors: true })); m.castShadow = true; return m; }
export function cannonGeo() {
  const P = [];
  P.push(part(new THREE.CylinderGeometry(.16, .24, 2.2, 14), '#4a4a52', g => { g.rotateZ(Math.PI / 2 - .08); g.translate(.3, .78, 0); }));
  P.push(part(new THREE.TorusGeometry(.2, .05, 6, 14), '#8a6a3a', g => { g.rotateY(Math.PI / 2); g.translate(1.38, .86, 0); }));
  P.push(part(new THREE.BoxGeometry(1.8, .3, .55), '#7a5034', g => g.translate(-.1, .5, 0)));
  for (const z of [-.38, .38]) P.push(part(new THREE.CylinderGeometry(.42, .42, .12, 14), '#5a3a24', g => { g.rotateX(Math.PI / 2); g.translate(.25, .42, z); }));
  return mergeGeometries(P);
}

// ---------------------------------------------------------------- TERRAIN, SKY, RAIN, WATER
export function terrain(scene, { w = 600, d = 400, seg = [200, 140], at = [0, 0], h, color }) {
  const geo = new THREE.PlaneGeometry(w, d, seg[0], seg[1]); geo.rotateX(-Math.PI / 2); geo.translate(at[0], 0, at[1]);
  const p = geo.attributes.position, col = [], c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = h(x, z); p.setY(i, y); color(c, x, z, y); col.push(c.r, c.g, c.b); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true })); m.userData.ground = true; m.receiveShadow = true; scene.add(m); return m;
}
export function skyTex(stops) {
  const c = document.createElement('canvas'); c.width = 16; c.height = 512; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 512); stops.forEach(([o, col]) => gr.addColorStop(o, col)); g.fillStyle = gr; g.fillRect(0, 0, 16, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export const SKIES = {
  day: [[0, '#3f7ad6'], [.35, '#86b4ee'], [.49, '#d8e8f8'], [.52, '#e8e0d0'], [1, '#c8c0b0']],
  overcast: [[0, '#5a6274'], [.3, '#7c8496'], [.49, '#a8acb8'], [.52, '#9a9a9a'], [1, '#8a8a8a']],
  dusk: [[0, '#2a3a7a'], [.33, '#6a6ab0'], [.46, '#f0a07a'], [.5, '#ffd0a0'], [.53, '#8a7aa0'], [1, '#5a5070']],
  night: [[0, '#0d1238'], [.36, '#22307a'], [.5, '#5a5aa8'], [.53, '#3a3a7a'], [1, '#2a2a5a']],
};
export function skyDome(scene, kind, r = 900) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16), new THREE.MeshBasicMaterial({ map: skyTex(SKIES[kind] || kind), side: THREE.BackSide, depthWrite: false, fog: false }));
  m.renderOrder = -10; scene.add(m); return m;
}
// painted flat clouds on a ring (for overcast / day skies)
export function clouds(scene, { r = 700, n = 26, y = [90, 200], color = '#ffffff', opacity = .9, seed = 5 } = {}) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'); const R = rng(seed);
  g.fillStyle = '#fff'; for (let i = 0; i < 14; i++) { g.beginPath(); g.ellipse(80 + R() * 350, 150 - R() * 50, 50 + R() * 60, 35 + R() * 30, 0, 0, 6.29); g.fill(); }
  const t = new THREE.CanvasTexture(c); const grp = new THREE.Group(); const R2 = rng(seed + 1);
  for (let i = 0; i < n; i++) {
    const a = R2() * 6.283, s = 120 + R2() * 160, m = new THREE.Mesh(new THREE.PlaneGeometry(s, s / 2), new THREE.MeshBasicMaterial({ map: t, color, transparent: true, opacity, depthWrite: false, fog: false }));
    m.position.set(Math.cos(a) * r, lerpN(y[0], y[1], R2()), Math.sin(a) * r); m.lookAt(0, m.position.y * .6, 0); m.renderOrder = -9; grp.add(m);
  }
  scene.add(grp); return grp;
}
export class Rain {
  constructor(scene, { n = 3000, box = [40, 24, 40], color = '#c8d4ff', speed = 22, slant = .25 } = {}) {
    const p = new Float32Array(n * 6); this.seed = new Float32Array(n * 3); const R = rng(77);
    for (let i = 0; i < n; i++) { this.seed[i * 3] = R(); this.seed[i * 3 + 1] = R(); this.seed[i * 3 + 2] = R(); }
    this.geo = new THREE.BufferGeometry(); this.geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
    this.mesh = new THREE.LineSegments(this.geo, new THREE.LineBasicMaterial({ color, transparent: true, opacity: .5, depthWrite: false }));
    this.mesh.layers.set(1); this.mesh.frustumCulled = false; scene.add(this.mesh); Object.assign(this, { n, box, speed, slant });
  }
  update(t, center) {
    const p = this.geo.attributes.position.array, [bx, by, bz] = this.box;
    for (let i = 0; i < this.n; i++) {
      const s = this.seed, x = center.x + (s[i * 3] - .5) * bx, z = center.z + (s[i * 3 + 2] - .5) * bz;
      const y = center.y + by / 2 - ((s[i * 3 + 1] * by + t * this.speed) % by);
      p.set([x, y, z, x - this.slant * .5, y - .5, z], i * 6);
    }
    this.geo.attributes.position.needsUpdate = true;
  }
  show(v) { this.mesh.visible = v; }
}
export function waterMat(color = '#4a6ab0', rep = [40, 40], seed = 3) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); const R = rng(seed);
  g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 420; i++) { g.strokeStyle = `rgba(160,190,235,${.25 + R() * .35})`; g.lineWidth = 2 + R() * 3; const x = R() * 512, y = R() * 512, w = 14 + R() * 40; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 5, x + w, y); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshLambertMaterial({ map: t, color });
}

// ---------------------------------------------------------------- TENTS + INTERIORS
function stripeTex(a, b, n = 12, w = 512, h = 256) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect(i * w / n, 0, w / n + 1, h); }
  g.fillStyle = '#e8b23e'; g.fillRect(0, h - 22, w, 14);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function tent({ r = 3, h = 2.4, roof = 2.2, a = '#c8282e', b = '#f2e6c8', flag = true } = {}) {
  const g = new THREE.Group(), tex = stripeTex(a, b);
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 24, 1, true), painted(tex, { side: THREE.DoubleSide })); wall.position.y = h / 2; g.add(wall);
  const top = new THREE.Mesh(new THREE.ConeGeometry(r * 1.08, roof, 24), painted(stripeTex(b, a, 16))); top.position.y = h + roof / 2; g.add(top);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 1.4, 6), flat('#e8b23e')); pole.position.y = h + roof + .6; g.add(pole);
  if (flag) { const f = new THREE.Mesh(new THREE.PlaneGeometry(.9, .55), flat('#c8282e', { side: THREE.DoubleSide })); f.position.set(.48, h + roof + 1.0, 0); f.userData.noShadow = true; g.add(f); }
  const door = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.8), flat('#3a1a1a')); door.position.set(0, .9, r + .01); g.add(door);
  shadows(g); return g;
}
// the inside of a sultan's tent: round painted walls, carpets, cushions, a low table, a hanging lamp
export function tentInterior(scene, x0, { wall = '#b8323a', motif = '#e8b23e' } = {}) {
  const g = new THREE.Group(); g.position.x = x0; scene.add(g);
  const c = document.createElement('canvas'); c.width = 2048; c.height = 512; const cg = c.getContext('2d');
  cg.fillStyle = wall; cg.fillRect(0, 0, 2048, 512); cg.fillStyle = 'rgba(40,10,30,.25)'; cg.fillRect(0, 0, 2048, 512);
  for (let i = 0; i < 16; i++) { const x = i * 128 + 64; cg.fillStyle = motif; cg.beginPath(); cg.moveTo(x, 90); cg.quadraticCurveTo(x + 52, 200, x, 420); cg.quadraticCurveTo(x - 52, 200, x, 90); cg.fill();
    cg.fillStyle = '#f2e6c8'; cg.beginPath(); cg.moveTo(x, 150); cg.quadraticCurveTo(x + 26, 230, x, 360); cg.quadraticCurveTo(x - 26, 230, x, 150); cg.fill(); }
  cg.fillStyle = '#2f5aa8'; cg.fillRect(0, 0, 2048, 40); cg.fillRect(0, 470, 2048, 42); cg.fillStyle = motif; cg.fillRect(0, 40, 2048, 10); cg.fillRect(0, 462, 2048, 8);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const w = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 3.6, 48, 1, true), painted(t, { side: THREE.BackSide })); w.position.y = 1.8; g.add(w);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(6.2, 3, 48, 1, true), painted(stripeTex('#c8282e', '#f2e6c8', 24), { side: THREE.BackSide })); roof.position.y = 3.6 + 1.5; g.add(roof);
  const fl = new THREE.Mesh(new THREE.CircleGeometry(6, 48), painted(carpetTex({ base: '#8a2a30', band: '#e0b050', rep: [3, 3] }))); fl.rotation.x = -Math.PI / 2; g.add(fl);
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.2), painted(carpetTex({ base: '#2f5aa8', band: '#e8b23e', rep: [1, 1], rows: 2 }))); rug.rotation.x = -Math.PI / 2; rug.position.set(0, .01, -1.6); g.add(rug);
  for (const [x, z, col] of [[-1.2, -3.6, '#e8b23e'], [0, -3.8, '#c8282e'], [1.2, -3.6, '#2f7a5a']]) { const cu = new THREE.Mesh(new THREE.SphereGeometry(.55, 16, 10), flat(col)); cu.scale.set(1, .45, .8); cu.position.set(x, .25, z); g.add(cu); }
  const table = new THREE.Mesh(new THREE.CylinderGeometry(.9, .9, .1, 24), painted(woodTex({ base: '#8a5230' }))); table.position.set(0, .5, -1.2); g.add(table);
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(.5, .6, .45, 12), painted(woodTex({ base: '#6a4024' }))); leg.position.set(0, .225, -1.2); g.add(leg);
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(1.0, .7), new THREE.MeshBasicMaterial({ color: '#efe0b8' })); paper.rotation.x = -Math.PI / 2; paper.rotation.z = .2; paper.position.set(0, .56, -1.2); g.add(paper);
  for (const x of [-1, 1]) { const st = new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, 4.5, 8), flat('#e8b23e')); st.position.set(x * 3.4, 2.25, -3.9); g.add(st); }
  const L = new THREE.Group(); g.add(L);
  L.add(new THREE.HemisphereLight('#fff0e0', '#7a5a5a', 2.2));
  const lamp = new THREE.PointLight('#ffc080', 12, 14, 1.4); lamp.position.set(0, 3.2, -1); lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -.003; L.add(lamp);
  const glass = new THREE.Mesh(new THREE.SphereGeometry(.22, 16, 12), new THREE.MeshBasicMaterial({ color: HDR(2.6, 1.8, .7) })); glass.position.copy(lamp.position); g.add(glass);
  const sun = new THREE.DirectionalLight('#ffd8a0', 1.2); sun.position.set(x0 + 4, 8, 6); sun.target.position.set(x0, 0, -1); L.add(sun); L.add(sun.target);
  shadows(g); w.receiveShadow = true;
  return { g, lamp: lamp.position.clone().add(V(x0, 0, 0)) };
}
// a European throne room: stone walls, tall windows, a red carpet to a throne on a dais, banners
export function throneRoom(scene, x0, { banner = '#c8282e', emblem = '#f2e6c8', stone = '#b8b4c4', seamC = '#6a6480' } = {}) {
  const g = new THREE.Group(); g.position.x = x0; scene.add(g);
  const st = painted(stoneTex({ base: stone, seam: seamC, rep: [6, 3] }));
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(16, 24), painted(stoneTex({ base: '#8a8496', seam: '#4a4458', bw: 128, bh: 128, rep: [4, 6] }))); fl.rotation.x = -Math.PI / 2; g.add(fl);
  const carpet = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 18), painted(carpetTex({ base: '#a82432', band: '#e0b050', rep: [1, 6], rows: 1 }))); carpet.rotation.x = -Math.PI / 2; carpet.position.set(0, .01, 1); g.add(carpet);
  for (const [w, x, z, ry] of [[16, 0, -9, 0], [24, -8, 1, Math.PI / 2], [24, 8, 1, -Math.PI / 2]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 9), st); m.position.set(x, 4.5, z); m.rotation.y = ry; g.add(m); }
  // windows: HDR glass, they bloom; shafts of light come in from the left
  for (const z of [-5, 0, 5]) for (const s of [-1, 1]) {
    const wf = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 3.6), new THREE.MeshBasicMaterial({ color: HDR(1.25, 1.3, 1.5) })); wf.position.set(s * 7.98, 4.4, z); wf.rotation.y = -s * Math.PI / 2; g.add(wf);
    const ar = new THREE.Mesh(new THREE.CircleGeometry(.7, 20, 0, Math.PI), wf.material); ar.position.set(s * 7.98, 6.2, z); ar.rotation.y = -s * Math.PI / 2; g.add(ar);
  }
  for (const z of [-6, -2, 2, 6]) for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.35, .4, 9, 14), st); c.position.set(s * 4.5, 4.5, z); g.add(c); }
  const dais = new THREE.Mesh(new THREE.BoxGeometry(5, .5, 3), st); dais.position.set(0, .25, -7.2); g.add(dais);
  const throne = new THREE.Group(); throne.position.set(0, .5, -7.6); g.add(throne);
  const gold = flat('#e0b040'), red = flat('#a82432');
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.4, .5, 1), red); seat.position.y = .5; throne.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.4, .2), red); back.position.set(0, 1.5, -.45); throne.add(back);
  const fr = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.7, .12), gold); fr.position.set(0, 1.55, -.56); throne.add(fr);
  for (const s of [-1, 1]) { const arm = new THREE.Mesh(new THREE.BoxGeometry(.2, .6, 1), gold); arm.position.set(s * .75, .85, 0); throne.add(arm); }
  const bc = document.createElement('canvas'); bc.width = 128; bc.height = 256; const bg = bc.getContext('2d');
  bg.fillStyle = banner; bg.fillRect(0, 0, 128, 230); bg.beginPath(); bg.moveTo(0, 230); bg.lineTo(64, 256); bg.lineTo(128, 230); bg.fill();
  bg.fillStyle = emblem; for (let i = 0; i < 4; i++) bg.fillRect(14, 40 + i * 44, 100, 18);
  const bt = new THREE.CanvasTexture(bc); bt.colorSpace = THREE.SRGBColorSpace;
  for (const x of [-3.2, 3.2]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.8), new THREE.MeshLambertMaterial({ map: bt, side: THREE.DoubleSide })); b.position.set(x, 5.5, -8.95); g.add(b); }
  const L = new THREE.Group(); g.add(L);
  L.add(new THREE.HemisphereLight('#e4e6ff', '#7a7090', 3.0));
  const sun = new THREE.DirectionalLight('#fff0d0', 2.6); sun.position.set(x0 - 20, 14, 2); sun.target.position.set(x0, 0, -2); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 60 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
  L.add(sun); L.add(sun.target);
  for (const z of [-6, 4]) { const p = new THREE.PointLight('#ffb860', 8, 10, 1.5); p.position.set(0, 3, z); L.add(p); }
  shadows(g);
  return { g, throne: V(x0, .5, -7.6) };
}

// ---------------------------------------------------------------- MAP: a parchment with coasts, rivers, cities and an animated route
const MAP = { lon: [12, 36], lat: [36, 50] };
const BLACK_SEA = [[28.0, 41.2], [29.1, 41.2], [31, 41.1], [33, 42], [35, 42], [37, 41.1], [39.7, 41], [41.5, 41.5], [41.6, 42.6], [40, 43.4], [38, 44.4], [37, 45], [35.5, 45.2], [33.5, 44.5], [33, 45.5], [31.5, 46.6], [30.5, 46.5], [29.6, 45.3], [28.7, 44.3], [28.6, 43.3], [27.9, 42.3]];
const MED = [[13.7, 45.7], [14.5, 45.2], [15.2, 44.2], [16.4, 43.5], [17.6, 43], [18.6, 42.4], [19.4, 41.8], [19.5, 40.8], [19.3, 40.0], [20.2, 39.5], [20.7, 38.8], [21.1, 38.3], [21.6, 37.6], [21.9, 36.8], [22.5, 36.4], [23.1, 36.6], [22.9, 37.5], [23.5, 38.0], [24.0, 38.2], [23.0, 38.9], [22.6, 39.6], [22.9, 40.5], [23.7, 40.2], [24.4, 40.9], [25.9, 40.8], [26.3, 40.4], [26.6, 40.1], [26.2, 39.4], [26.8, 38.6], [27.2, 37.9], [27.4, 37.0], [28.0, 36.6], [29.6, 36.2], [30.6, 36.8], [32, 36.5], [34, 36.3], [36.5, 36.6], [36.5, 35], [11, 35], [11, 37.5], [15.6, 38], [16.6, 39.0], [17.2, 40.4], [18.5, 40.2], [18.0, 40.7], [16, 41.5], [15, 42], [14.2, 42.5], [13.6, 43.5], [12.4, 44.5], [12.3, 45.3]];
const MARMARA = [[26.7, 40.4], [27.5, 40.97], [28.9, 41.0], [29.9, 40.75], [29.0, 40.4], [27.5, 40.3]];
const DANUBE = [[16.37, 48.21], [17.1, 48.15], [17.8, 47.75], [18.75, 47.8], [19.05, 47.5], [18.9, 46.9], [18.68, 45.99], [18.9, 45.6], [19.0, 45.35], [19.8, 45.25], [20.46, 44.82], [21.5, 44.7], [22.5, 44.6], [22.7, 44.0], [24, 43.7], [25.9, 43.85], [27.3, 44.1], [28, 44.2], [28.2, 45.4], [29.6, 45.2]];
const DRAVA = [[15.6, 46.6], [16.8, 46.3], [17.8, 45.9], [18.69, 45.55], [18.95, 45.55]];
export const CITIES = { 'İstanbul': [28.97, 41.01], 'Edirne': [26.55, 41.68], 'Sofya': [23.32, 42.7], 'Belgrad': [20.46, 44.82], 'Ösek': [18.69, 45.55], 'Mohaç': [18.68, 45.99], 'Budin': [19.05, 47.5], 'Viyana': [16.37, 48.21], 'Rodos': [28.2, 36.4] };
export class ParchmentMap {
  constructor(scene, x0, { w = 1600, h = 1250, size = 8, bounds = MAP, cities = CITIES, seas = [BLACK_SEA, MED, MARMARA], rivers = [[DANUBE, 9], [DRAVA, 6]], labels = null, rodos = true } = {}) {
    this.M = bounds; this.cities = cities; this.seas = seas; this.rivers = rivers; this.rodos = rodos;
    this.labels = labels || [['KARADENİZ', [31.2, 43.6], 'sea'], ['AKDENİZ', [22.5, 35.6], 'sea'], ['Tuna', [24.4, 44.0], 'river'], ['Drava', [16.2, 46.15], 'river']];
    this.c = document.createElement('canvas'); this.c.width = w; this.c.height = h; this.g = this.c.getContext('2d'); this.w = w; this.h = h;
    this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    this.size = [size, size * h / w];
    const grp = new THREE.Group(); grp.position.x = x0; scene.add(grp); this.g3 = grp;
    const table = new THREE.Mesh(new THREE.BoxGeometry(this.size[0] + 1.4, .3, this.size[1] + 1.4), painted(woodTex({ base: '#6a4024', rep: [2, 2] }))); table.position.y = -.16; grp.add(table);
    this.paper = new THREE.Mesh(new THREE.PlaneGeometry(...this.size), new THREE.MeshBasicMaterial({ map: this.tex })); this.paper.rotation.x = -Math.PI / 2; this.paper.position.y = .005; grp.add(this.paper);
    const L = new THREE.Group(); grp.add(L); L.add(new THREE.HemisphereLight('#fff0d8', '#5a4040', 2.0));
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), flat('#3a2a2a')); fl.rotation.x = -Math.PI / 2; fl.position.y = -1.2; grp.add(fl);
    this.x0 = x0; this.key = ''; this.draw({});
  }
  px([lon, lat]) { const M = this.M; return [(lon - M.lon[0]) / (M.lon[1] - M.lon[0]) * this.w, (M.lat[1] - lat) / (M.lat[1] - M.lat[0]) * this.h]; }
  world(lonlat, y = .02) { const [x, yy] = this.px(lonlat); return V(this.x0 + (x / this.w - .5) * this.size[0], y, (yy / this.h - .5) * this.size[1]); }
  // routes: [{ pts:[city names or [lon,lat]], p:0..1, color }], show: [city names], pulse: city name, label size
  draw({ routes = [], show = Object.keys(this.cities), pulse = null, t = 0, regions = [] }) {
    const key = JSON.stringify({ routes: routes.map(r => [r.p.toFixed(3), r.pts.length]), show, pulse, tt: pulse ? Math.round(t * 8) : 0, regions: regions.map(r => r.a.toFixed(2)) });
    if (key === this.key) return; this.key = key;
    const g = this.g, w = this.w, h = this.h, R = rng(9);
    g.fillStyle = '#ead9b0'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(150,110,60,${.03 + R() * .05})`; g.beginPath(); g.ellipse(R() * w, R() * h, 30 + R() * 120, 20 + R() * 80, R() * 3, 0, 6.29); g.fill(); }
    const poly = (pts, fill, stroke) => { g.beginPath(); pts.forEach((p, i) => { const [x, y] = this.px(p); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); g.fillStyle = fill; g.fill(); if (stroke) { g.strokeStyle = stroke; g.lineWidth = 5; g.stroke(); } };
    regions.forEach(r => { if (r.a > 0) { g.globalAlpha = r.a; poly(r.pts, r.color); g.globalAlpha = 1; } });
    for (const sea of this.seas) poly(sea, '#8fb4d0', '#4a5a7a');
    if (this.rodos && this.cities['Rodos']) { g.fillStyle = '#8fb4d0'; g.beginPath(); const [rx, ry] = this.px(this.cities['Rodos']); g.ellipse(rx, ry, 14, 9, -.4, 0, 6.29); g.strokeStyle = '#4a5a7a'; g.lineWidth = 3; g.fillStyle = '#ead9b0'; g.fill(); g.stroke(); }
    const line = (pts, col, lw) => { g.beginPath(); pts.forEach((p, i) => { const [x, y] = this.px(p); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.strokeStyle = col; g.lineWidth = lw; g.lineJoin = g.lineCap = 'round'; g.stroke(); };
    for (const [rv, lw] of this.rivers) line(rv, '#6a94c0', lw);
    g.font = '700 34px Georgia, serif'; g.fillStyle = '#5a6a8a'; const lbl = (s, ll) => { const [x, y] = this.px(ll); g.fillText(s, x, y); };
    for (const [s, ll, k] of this.labels) { g.font = k === 'sea' ? '700 34px Georgia, serif' : k === 'land' ? '700 30px Georgia, serif' : 'italic 700 26px Georgia, serif'; g.fillStyle = k === 'land' ? '#8a6a4a' : '#5a6a8a'; lbl(s, ll); }
    for (const r of routes) {
      const pts = r.pts.map(p => typeof p === 'string' ? this.cities[p] : p).map(p => this.px(p));
      const seg = []; let L = 0; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; }
      let left = L * r.p, end = pts[0];
      g.beginPath(); g.moveTo(...pts[0]);
      for (let i = 1; i < pts.length && left > 0; i++) { const k = Math.min(1, left / seg[i - 1]); end = [lerpN(pts[i - 1][0], pts[i][0], k), lerpN(pts[i - 1][1], pts[i][1], k)]; g.lineTo(...end); left -= seg[i - 1]; this.head = { x: end[0], y: end[1], dir: Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0]) }; }
      g.strokeStyle = '#3a1a1a'; g.lineWidth = 16; g.setLineDash([]); g.stroke(); g.strokeStyle = r.color || '#c8282e'; g.lineWidth = 10; g.setLineDash([26, 16]); g.stroke(); g.setLineDash([]);
      if (r.p > .01 && this.head) { g.save(); g.translate(this.head.x, this.head.y); g.rotate(this.head.dir); g.fillStyle = r.color || '#c8282e'; g.strokeStyle = '#3a1a1a'; g.lineWidth = 5; g.beginPath(); g.moveTo(26, 0); g.lineTo(-16, -20); g.lineTo(-8, 0); g.lineTo(-16, 20); g.closePath(); g.fill(); g.stroke(); g.restore(); }
      r.headWorld = this.head ? this.world([this.M.lon[0] + this.head.x / w * (this.M.lon[1] - this.M.lon[0]), this.M.lat[1] - this.head.y / h * (this.M.lat[1] - this.M.lat[0])]) : null;
    }
    for (const name of show) {
      const [x, y] = this.px(this.cities[name]), pz = name === pulse ? 1 + .35 * Math.abs(Math.sin(t * 5)) : 1;
      g.fillStyle = name === pulse ? '#c8282e' : '#3a2a2a'; g.beginPath(); g.arc(x, y, 11 * pz, 0, 6.29); g.fill(); g.strokeStyle = '#f2e6c8'; g.lineWidth = 4; g.stroke();
      g.font = `700 ${name === pulse ? 44 : 34}px Georgia, serif`; g.lineWidth = 8; g.strokeStyle = 'rgba(234,217,176,.9)'; g.strokeText(name, x + 18, y - 14); g.fillStyle = '#2a1a1a'; g.fillText(name, x + 18, y - 14);
    }
    g.strokeStyle = '#6a4a2a'; g.lineWidth = 14; g.strokeRect(14, 14, w - 28, h - 28); g.lineWidth = 4; g.strokeRect(36, 36, w - 72, h - 72);
    this.tex.needsUpdate = true;
  }
}

// ---------------------------------------------------------------- SHOTS: camera presets from a subject
// type: 'yakin' (face), 'orta' (waist up), 'boy' (full figure), 'ikili' (two characters), 'genis' (a place), 'kus' (bird's eye)
// target: [x,y,z] at the subject's feet (or a place); az: the side the camera stands on (deg, 0 = +z), el: degrees up
export function shot(type, target, { az = 0, el, dist, fov, up, side = 0, look } = {}) {
  const P = { yakin: [2.4, 6, 1.5, 34], orta: [3.6, 8, 1.25, 40], boy: [6, 10, 1.0, 44], ikili: [5.5, 9, 1.2, 44], genis: [22, 16, 0, 50], kus: [55, 48, 0, 50] }[type];
  const d = dist ?? P[0], e = (el ?? P[1]) * D2R, u = up ?? P[2], f = fov ?? P[3];
  const T = V(...target).add(V(0, u, 0)), a = az * D2R;
  const pos = T.clone().add(V(Math.sin(a) * Math.cos(e) * d, Math.sin(e) * d, Math.cos(a) * Math.cos(e) * d));
  if (side) { const r = V(Math.cos(a), 0, -Math.sin(a)); pos.addScaledVector(r, side); }
  return { pos: pos.toArray(), look: (look || T.toArray()), fov: f };
}
export const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];

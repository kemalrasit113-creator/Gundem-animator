// Gündem Animatör — 3D "adım adım inşa" motoru (ücretsiz, tarayıcıda three.js ile)
// Bir vadide (dere, tepeler, orman) yapay zekânın seçtiği yapıları adım adım kurar.
import * as THREE from './lib/three.module.min.js';

/* ---------- yardımcılar ---------- */
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => 1 - (1 - x) ** 3;
const smooth = x => x * x * (3 - 2 * x);
const lerp = (a, b, k) => a + (b - a) * k;
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
function vnoise(x, z) { const xi = Math.floor(x), zi = Math.floor(z), xf = smooth(x - xi), zf = smooth(z - zi);
  return lerp(lerp(hash(xi, zi), hash(xi + 1, zi), xf), lerp(hash(xi, zi + 1), hash(xi + 1, zi + 1), xf), zf) * 2 - 1; }
const fbm = (x, z) => vnoise(x, z) * .55 + vnoise(x * 2.1, z * 2.1) * .27 + vnoise(x * 4.3, z * 4.3) * .13 + vnoise(x * 8.7, z * 8.7) * .06;

/* ---------- arazi: ortasından dere geçen vadi; aşağıda (z+) geniş ova ---------- */
export const RIVER_Y = -0.9;
export const xc = z => 6 * Math.sin(z * .025) + 2 * Math.sin(z * .07);
export function h(x, z) {
  const d = Math.abs(x - xc(z)), open = lerp(1, .38, smooth(clamp((z - 28) / 34)));
  if (d < 5) return -1.9 * (1 - (d / 5) ** 2) + fbm(x * .4, z * .4) * .12;
  const base = ((d - 5) ** 1.3) * .22 * open, k = clamp((d - 5) / 6);
  return base + fbm(x * .045, z * .045) * (.5 + Math.min(d, 45) * .14) * k * (open * .8 + .2);
}

/* ---------- dokular ---------- */
function canvasTex(w, hh, draw, rep = 1) { const c = document.createElement('canvas'); c.width = w; c.height = hh; draw(c.getContext('2d'), w, hh);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.colorSpace = THREE.SRGBColorSpace; return t; }
function waterTex() { return canvasTex(256, 256, (g, w, hh) => { g.fillStyle = '#527c7a'; g.fillRect(0, 0, w, hh); const r = rng(7);
  for (let i = 0; i < 260; i++) { const x = r() * w, y = r() * hh, l = 8 + r() * 40; g.strokeStyle = `rgba(255,255,255,${.05 + r() * .22})`; g.lineWidth = 1 + r() * 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .5) * 6, y + l); g.stroke(); } }); }
function concreteTex() { return canvasTex(256, 256, (g, w, hh) => { g.fillStyle = '#a9aaa4'; g.fillRect(0, 0, w, hh); const r = rng(3);
  for (let i = 0; i < 3000; i++) { const v = 140 + r() * 60 | 0; g.fillStyle = `rgba(${v},${v},${v - 6},.35)`; g.fillRect(r() * w, r() * hh, 2, 2); }
  g.strokeStyle = 'rgba(60,60,60,.25)'; g.lineWidth = 2; for (let y = 0; y < hh; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } }, 1); }

/* ---------- motor ---------- */
export function createEngine(width = 1080, height = 1920) {
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setSize(width, height, false); renderer.setPixelRatio(1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(55, width / height, .3, 900);
  const R = rng(42);

  // gökyüzü (gündüz / akşam / gece arasında geçiş)
  const skyC = document.createElement('canvas'); skyC.width = 4; skyC.height = 256; const skyG = skyC.getContext('2d');
  const skyTex = new THREE.CanvasTexture(skyC); skyTex.colorSpace = THREE.SRGBColorSpace; scene.background = skyTex;
  const SKY = { gunduz: ['#6f9fc9', '#cfe0ea', '#dfe6e3'], aksam: ['#3b3f6e', '#e08a5a', '#f3c08a'], gece: ['#070b1c', '#1b2442', '#2b3350'] };
  scene.fog = new THREE.Fog(0xdfe6e3, 70, 260);
  const hemi = new THREE.HemisphereLight(0xdfefff, 0x4a4632, 1.1); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1dc, 2.6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 260 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = .04;
  scene.add(sun, sun.target);

  // arazi
  const TW = 260, TD = 330, SX = 190, SZ = 240, Z0 = 30;
  const tg = new THREE.PlaneGeometry(TW, TD, SX, SZ); tg.rotateX(-Math.PI / 2); tg.translate(0, 0, Z0);
  const pos = tg.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color(), tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), y = h(x, z); pos.setY(i, y);
    const sl = Math.hypot(h(x + 1, z) - h(x - 1, z), h(x, z + 1) - h(x, z - 1)) / 2, d = Math.abs(x - xc(z)), n = fbm(x * .15, z * .15);
    if (d < 5.6) c.set('#7a7058').lerp(tmp.set('#968c72'), clamp(n + .5));
    else { c.set('#66703a').lerp(tmp.set('#9a9058'), clamp(n * .9 + .45)); if (fbm(x * .05 + 3, z * .05) > .15) c.lerp(tmp.set('#4f5a2c'), .45); if (d < 7.5) c.lerp(tmp.set('#8f8565'), clamp((7.5 - d) / 2));
      if (sl > .75) c.lerp(tmp.set('#77736a'), clamp((sl - .75) * 1.6)); if (y > 24) c.lerp(tmp.set('#6e6c66'), clamp((y - 24) / 14)); }
    col.set([c.r, c.g, c.b], i * 3);
  }
  tg.setAttribute('color', new THREE.BufferAttribute(col, 3)); tg.computeVertexNormals();
  const detail = canvasTex(512, 512, (g, w, hh) => { const id = g.createImageData(w, hh), r = rng(9); for (let i = 0; i < w * hh; i++) { const v = 200 + r() * 55 - (r() < .04 ? 60 : 0); id.data.set([v, v, v * .98, 255], i * 4); } g.putImageData(id, 0, 0); }, 70);
  detail.colorSpace = THREE.NoColorSpace;
  const terrain = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ vertexColors: true, map: detail, roughness: 1 })); terrain.receiveShadow = true; scene.add(terrain);

  // dere (akan su şeridi) ve göl
  const wt = waterTex(); wt.repeat.set(2, 12);
  const waterMat = new THREE.MeshStandardMaterial({ color: 0x9cbcb4, map: wt, roughness: .1, metalness: .2, transparent: true, opacity: .78 });
  const rg = new THREE.PlaneGeometry(11, TD, 4, 220); rg.rotateX(-Math.PI / 2); rg.translate(0, RIVER_Y, Z0);
  { const p = rg.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + xc(p.getZ(i))); rg.computeVertexNormals(); }
  const river = new THREE.Mesh(rg, waterMat); river.receiveShadow = true; scene.add(river);
  const lt2 = waterTex(); lt2.repeat.set(10, 10);
  const lakeMat = new THREE.MeshStandardMaterial({ color: 0x7fa3a0, map: lt2, roughness: .06, metalness: .3, transparent: true, opacity: .9 });
  const lake = new THREE.Mesh(new THREE.PlaneGeometry(200, 150).rotateX(-Math.PI / 2), lakeMat); lake.receiveShadow = true; lake.visible = false; scene.add(lake);

  // ağaçlar ve kayalar (sabit dekor)
  const reserve = (x, z) => (z > -9 && z < 8 && Math.abs(x) < 30) || (z > 58 && z < 108 && Math.abs(x - xc(z)) < 26) || (x < -9 && x > -42 && z > 26 && z < 62) || (x > 12 && x < 34 && z > 8 && z < 60);
  const trees = [];
  for (let i = 0; trees.length < 900 && i < 9000; i++) { const x = (R() - .5) * TW * .95, z = Z0 + (R() - .5) * TD * .95, d = Math.abs(x - xc(z));
    if (d < 8.5 || reserve(x, z)) continue; const y = h(x, z); if (y > 34 || fbm(x * .03 + 9, z * .03) < -.18) continue; trees.push([x, y, z, .7 + R() * .8]); }
  const coneG = new THREE.ConeGeometry(1.6, 4.2, 7), trunkG = new THREE.CylinderGeometry(.18, .25, 1.4, 5);
  const cones = new THREE.InstancedMesh(coneG, new THREE.MeshStandardMaterial({ color: 0x2f4a2a, roughness: .9, flatShading: true }), trees.length * 2);
  const trunks = new THREE.InstancedMesh(trunkG, new THREE.MeshStandardMaterial({ color: 0x4a3626 }), trees.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v3 = new THREE.Vector3(), sc3 = new THREE.Vector3();
  trees.forEach(([x, y, z, s], i) => { trunks.setMatrixAt(i, m4.compose(v3.set(x, y + .7 * s, z), q, sc3.set(s, s, s)));
    cones.setMatrixAt(i * 2, m4.compose(v3.set(x, y + 3 * s, z), q, sc3.set(s, s, s))); cones.setMatrixAt(i * 2 + 1, m4.compose(v3.set(x, y + 4.8 * s, z), q, sc3.set(s * .7, s * .75, s * .7)));
    tmp.setHSL(.25 + R() * .08, .28 + R() * .12, .24 + R() * .1); cones.setColorAt(i * 2, tmp); cones.setColorAt(i * 2 + 1, tmp); });
  cones.castShadow = trunks.castShadow = true; scene.add(cones, trunks);
  const rockG = new THREE.IcosahedronGeometry(1, 1); { const p = rockG.attributes.position, rr = rng(5); for (let i = 0; i < p.count; i++) { const f = .75 + rr() * .45; p.setXYZ(i, p.getX(i) * f, p.getY(i) * f * .8, p.getZ(i) * f); } rockG.computeVertexNormals(); }
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .92, flatShading: true });
  const rocks = []; for (let i = 0; rocks.length < 260 && i < 5000; i++) { const z = Z0 + (R() - .5) * TD * .9, x = xc(z) + (R() - .5) * 34, d = Math.abs(x - xc(z)); if (d < 4.6 || reserve(x, z) || (z > -12 && z < 24 && d < 11)) continue; rocks.push([x, h(x, z), z, .4 + R() ** 2 * 2.2]); }
  const rockM = new THREE.InstancedMesh(rockG, stoneMat, rocks.length);
  rocks.forEach(([x, y, z, s], i) => { q.setFromEuler(new THREE.Euler(R() * 3, R() * 3, R() * 3)); rockM.setMatrixAt(i, m4.compose(v3.set(x, y + s * .3, z), q, sc3.set(s, s * .8, s)));
    tmp.setHSL(.07 + R() * .04, .12 + R() * .15, .3 + R() * .2); rockM.setColorAt(i, tmp); });
  rockM.castShadow = rockM.receiveShadow = true; scene.add(rockM);
  const peb = new THREE.InstancedMesh(rockG, stoneMat, 700); for (let i = 0; i < 700; i++) { const z = -100 + R() * 220, x = xc(z) + (R() - .5) * 11.5, s = .12 + R() ** 2 * .45;
    q.setFromEuler(new THREE.Euler(R() * 3, R() * 3, R() * 3)); peb.setMatrixAt(i, m4.compose(v3.set(x, h(x, z) + s * .2, z), q, sc3.set(s, s * .6, s))); tmp.setHSL(.08, .06 + R() * .1, .3 + R() * .25); peb.setColorAt(i, tmp); }
  peb.receiveShadow = true; scene.add(peb);
  const tuftG = new THREE.ConeGeometry(.28, .5, 5), tufts = new THREE.InstancedMesh(tuftG, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true }), 2600);
  for (let i = 0, k = 0; k < 2600 && i < 20000; i++) { const z = -60 + R() * 190, x = xc(z) + (R() - .5) * 80, d = Math.abs(x - xc(z)); if (d < 9 || reserve(x, z)) continue; const s = .5 + R() * .9;
    tufts.setMatrixAt(k, m4.compose(v3.set(x, h(x, z) + .3 * s, z), q.identity(), sc3.set(s, s, s))); tmp.setHSL(.15 + R() * .07, .35, .25 + R() * .15); tufts.setColorAt(k++, tmp); }
  scene.add(tufts);

  /* ---------- inşa edilebilir yapılar ---------- */
  const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .8, ...o });
  const winMat = new THREE.MeshStandardMaterial({ color: 0x2a2a2a, emissive: 0xffc56b, emissiveIntensity: 0, roughness: .4 });
  const lampMat = new THREE.MeshStandardMaterial({ color: 0x444444, emissive: 0xfff0b0, emissiveIntensity: 0 });
  const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
  function stone(x, y, z, s, r) { const o = mesh(rockG, stoneMat.clone(), x, y, z); o.material.color.setHSL(.08 + r() * .04, .08 + r() * .1, .22 + r() * .17);
    o.scale.set(s * (1 + r() * .3), s * .75, s * (.9 + r() * .3)); o.rotation.set(r() * .4, r() * 3, r() * .4); return o; }
  // taş grubu: her taş sırayla yukarıdan düşer
  function stones(list) { const g = new THREE.Group(); list.forEach(s => { s.o.userData.home = s.o.position.y; g.add(s.o); });
    g.userData.appear = p => list.forEach((s, i) => { const a = clamp((p - i / list.length * .8) / .2); s.o.visible = a > 0; s.o.position.y = s.o.userData.home + (1 - ease(a)) * 6 - Math.sin(a * Math.PI) * .0; }); return g; }
  const pop = (g, f = 'y') => { g.userData.appear = p => { const a = ease(clamp(p)); g.visible = a > .01; if (f === 'y') g.scale.set(1, Math.max(.01, a), 1); else g.scale.setScalar(Math.max(.01, a < 1 ? a * (1 + .25 * Math.sin(a * Math.PI)) : 1)); }; return g; };
  const house = (x, z, w, d, rot, r) => { const y = h(x, z), g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rot;
    const wall = ['#efe6d2', '#e4d3b5', '#d9c3a0', '#f3efe6', '#c9b08c'][r() * 5 | 0];
    g.add(mesh(new THREE.BoxGeometry(w + .4, 3, d + .4), M(0x6f675c), 0, -1, 0));
    g.add(mesh(new THREE.BoxGeometry(w, 2.6, d), M(wall), 0, 1.3, 0));
    const roof = mesh(new THREE.ConeGeometry(Math.max(w, d) * .78, 1.9, 4), M(['#8a3b2a', '#6b3a2a', '#4f4a48'][r() * 3 | 0], { flatShading: true }), 0, 3.55, 0); roof.rotation.y = Math.PI / 4; roof.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d)); g.add(roof);
    for (const sx of [-w / 4, w / 4]) { const wi = mesh(new THREE.PlaneGeometry(.7, .8), winMat, sx, 1.5, d / 2 + .02); g.add(wi); const wb = wi.clone(); wb.position.z = -d / 2 - .02; wb.rotation.y = Math.PI; g.add(wb); }
    g.add(mesh(new THREE.PlaneGeometry(.8, 1.4), M(0x5a3b25), 0, .7, d / 2 + .03)); return g; };
  const curveOnGround = (pts, lift, n = 80) => { const cv = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z))); return cv.getSpacedPoints(n).map(p => new THREE.Vector3(p.x, h(p.x, p.z) + lift, p.z)); };
  const ribbon = (pts, w, mat, lift = .05) => { const n = pts.length, g = new THREE.BufferGeometry(), v = [], uv = [], idx = [];
    for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, nx = -dz / l * w / 2, nz = dx / l * w / 2, p = pts[i];
      v.push(p.x + nx, h(p.x + nx, p.z + nz) + lift, p.z + nz, p.x - nx, h(p.x - nx, p.z - nz) + lift, p.z - nz); uv.push(0, i / 6, 1, i / 6); if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } }
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const o = mesh(g, mat); o.castShadow = false; o.userData.appear = p => { const k = Math.floor(ease(clamp(p)) * (n - 1)); o.visible = k > 0; g.setDrawRange(0, k * 6); }; return o; };
  const spin = []; // dönen parçalar
  const B = {}; // yapı tanımları: build() → grup, at → odak noktası, size → kamera mesafesi, top → su seti yüksekliği
  B.tas_set = { abs: 1, at: [0, 0, 0], size: 9, top: .1, build() { const r = rng(11), L = []; for (let x = -7; x <= 7; x += 1.05) { const yb = h(x, 0); for (let y = yb + .45; y < .35; y += .95) L.push({ o: stone(x + (r() - .5) * .3, y, (r() - .5) * .5, .62 + r() * .2, r) }); } L.sort((a, b) => a.o.position.y - b.o.position.y); return stones(L); } };
  B.tas_duvar = { abs: 1, at: [0, 1.2, -1.5], size: 12, top: 2.2, build() { const r = rng(12), L = []; for (let y = -1.5; y < 2.6; y += .8) for (let x = -11; x <= 11; x += 1.15) { const z = -2.2 + (x / 11) ** 2 * 2.5; if (h(x, z) > y + .6) continue; L.push({ o: stone(x + (r() - .5) * .3, y, z + (r() - .5) * .4, .6 + r() * .18, r) }); } return stones(L); } };
  B.tas_kanal = { at: [12, .6, 14], size: 14, build() { const r = rng(13), path = curveOnGround([[9, -1], [12, 8], [14.5, 18], [15, 30]], .3, 40), L = [];
      path.forEach((p, i) => { if (i % 2) return; for (const s of [-1.3, 1.3]) L.push({ o: stone(p.x + s, p.y, p.z + (r() - .5) * .3, .5 + r() * .15, r) }); }); const g = stones(L);
      const w = ribbon(curveOnGround([[9, -1], [12, 8], [14.5, 18], [15, 30]], 0, 40), 1.8, waterMat, .12); g.add(w); const ap = g.userData.appear; g.userData.appear = p => { ap(p); w.userData.appear(clamp(p * 1.3 - .3)); }; return g; } };
  B.beton_baraj = { abs: 1, at: [0, 5, 0], size: 30, top: 8.6, build() { const s = new THREE.Shape(); s.moveTo(-3.8, -2); s.lineTo(3.8, -2); s.lineTo(1.1, 9.5); s.lineTo(-1.1, 9.5); s.lineTo(-3.8, -2);
      const g0 = new THREE.ExtrudeGeometry(s, { depth: 60, bevelEnabled: false }); g0.translate(0, 0, -30); g0.rotateY(Math.PI / 2);
      const ct = concreteTex(); ct.repeat.set(.08, .08); const o = mesh(g0, M(0xc9c9c2, { map: ct, roughness: .85 }), 0, 0, 0);
      const g = new THREE.Group(); g.add(o); for (let x = -26; x <= 26; x += 2) g.add(mesh(new THREE.BoxGeometry(.15, .9, .15), M(0x777777), x, 9.95, 1)); g.add(mesh(new THREE.BoxGeometry(54, .1, .1), M(0x777777), 0, 10.4, 1)); return pop(g); } };
  const pipePath = () => [new THREE.Vector3(14, 6.2, 2.2), ...curveOnGround([[16, 7], [19, 14], [21, 22]], 1).slice(5)];
  B.boru = { at: [18, 1.2, 12], size: 13, build() { const cv = new THREE.CatmullRomCurve3(pipePath()), g0 = new THREE.TubeGeometry(cv, 80, .55, 12), o = mesh(g0, M(0x4f6f8a, { metalness: .6, roughness: .35 }));
      const n = g0.index.count; o.userData.appear = p => { const k = ease(clamp(p)); o.visible = k > .01; g0.setDrawRange(0, Math.floor(k * n / 6) * 6); }; return o; } };
  B.kapak = { abs: 1, at: [14.5, 6.4, 2.6], size: 4, build() { const g = new THREE.Group(); g.position.set(14.5, 6.2, 2.8); g.add(mesh(new THREE.BoxGeometry(1.8, 1.8, .8), M(0x2f5f9a, { metalness: .4 })));
      const wh = mesh(new THREE.TorusGeometry(.55, .09, 8, 20), M(0xc8312c, { metalness: .4 }), 0, 1.4, 0); wh.rotation.x = Math.PI / 2; g.add(wh); spin.push([wh, 'z', .6]); return pop(g, 's'); } };
  B.cark = { at: [21.5, 2.4, 23.5], size: 6, build() { const x = 21.5, z = 23.5, y = h(x, z), g = new THREE.Group(); g.position.set(x, y + 2.6, z);
      const wheel = new THREE.Group(); wheel.add(mesh(new THREE.TorusGeometry(2.1, .14, 8, 30), M(0x8a8f96, { metalness: .7, roughness: .3 })));
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, b = mesh(new THREE.BoxGeometry(.18, 1.1, .9), M(0x9aa0a6, { metalness: .6 }), Math.cos(a) * 2, Math.sin(a) * 2, 0); b.rotation.z = a; wheel.add(b); }
      wheel.add(mesh(new THREE.CylinderGeometry(.35, .35, 1.2, 12).rotateX(Math.PI / 2), M(0x333333))); wheel.rotation.y = Math.PI / 2; g.add(wheel); spin.push([wheel, 'x', 2.2]);
      g.add(mesh(new THREE.BoxGeometry(5.5, .6, 3), M(0x6d6d68), 0, -2.6, 0)); return pop(g, 's'); } };
  B.jenerator = { at: [24.5, 1.5, 23.5], size: 6, build() { const x = 24.5, z = 23.5, y = h(x, z), g = new THREE.Group(); g.position.set(x, y + 1.2, z);
      g.add(mesh(new THREE.BoxGeometry(2.6, 2.2, 2.2), M(0x24384f, { metalness: .5, roughness: .4 }))); g.add(mesh(new THREE.CylinderGeometry(.9, .9, 2.4, 20).rotateZ(Math.PI / 2), M(0xb87333, { metalness: .8, roughness: .3 }), 0, 1.5, 0));
      g.add(mesh(new THREE.CylinderGeometry(.15, .15, 3, 8).rotateZ(Math.PI / 2), M(0x999999, { metalness: .8 }), -2.2, 1.1, 0)); return pop(g, 's'); } };
  B.santral = { at: [28, 2.5, 29], size: 8, build() { const x = 28, z = 29, y = h(x, z), g = new THREE.Group(); g.position.set(x, y, z); g.add(mesh(new THREE.BoxGeometry(7, 5, 5), M(0xb9b4a8), 0, 2.2, 0));
      g.add(mesh(new THREE.BoxGeometry(7.4, .4, 5.4), M(0x55585c), 0, 4.9, 0)); for (const sx of [-2, 0, 2]) g.add(mesh(new THREE.PlaneGeometry(1, 1.4), winMat, sx, 2.8, 2.52)); return pop(g); } };
  const POLES = [[23, 28], [20, 42], [16, 56], [12, 69], [8, 81], [3, 92]];
  B.direk = { at: [14, 5, 58], size: 24, build() { const g = new THREE.Group(), poles = [], tops = [];
      POLES.forEach(([x, z], i) => { const y = h(x, z), p = new THREE.Group(); p.position.set(x, y, z); p.add(mesh(new THREE.CylinderGeometry(.13, .2, 7.5, 6), M(0x5b4636), 0, 3.75, 0));
        p.add(mesh(new THREE.BoxGeometry(2.4, .14, .14), M(0x5b4636), 0, 7, 0)); g.add(p); poles.push(p); tops.push(new THREE.Vector3(x, y + 7.1, z)); });
      const wires = []; for (let i = 0; i < tops.length - 1; i++) for (const o of [-1, 0, 1]) { const a = tops[i].clone().add(new THREE.Vector3(o, 0, 0)), b = tops[i + 1].clone().add(new THREE.Vector3(o, 0, 0)), pts = [];
        for (let k = 0; k <= 12; k++) { const t = k / 12; pts.push(new THREE.Vector3(lerp(a.x, b.x, t), lerp(a.y, b.y, t) - Math.sin(t * Math.PI) * .9, lerp(a.z, b.z, t))); }
        const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x222222 })); l.userData.i = i; g.add(l); wires.push(l); }
      g.userData.appear = p => { poles.forEach((o, i) => { const a = ease(clamp((p - i * .1) / .25)); o.visible = a > .01; o.scale.set(1, Math.max(.01, a), 1); }); wires.forEach(l => l.visible = p > .55 + l.userData.i * .07); }; return g; } };
  const VILLAGE = (() => { const r = rng(21), L = []; for (let i = 0; L.length < 16 && i < 400; i++) { const z = 66 + r() * 40, s = r() < .5 ? -1 : 1, x = xc(z) + s * (8 + r() * 16);
      if (L.some(o => Math.hypot(o[0] - x, o[1] - z) < 6.5)) continue; L.push([x, z, 3 + r() * 1.6, 3 + r() * 1.4, (r() - .5) * .8]); } return L; })();
  B.ev = { at: [VILLAGE[0][0], 1.5, VILLAGE[0][1]], size: 7, build() { const [x, z, w, d, ro] = VILLAGE[0]; return pop(house(x, z, w, d, ro, rng(30)), 's'); } };
  B.koy = { at: [0, 2, 86], size: 26, build() { const r = rng(31), g = new THREE.Group(), hs = VILLAGE.slice(1).map(([x, z, w, d, ro]) => { const o = house(x, z, w, d, ro, r); g.add(o); return o; });
      g.userData.appear = p => hs.forEach((o, i) => { const a = clamp((p - i / hs.length * .75) / .25), s = a < 1 ? ease(a) * (1 + .2 * Math.sin(a * Math.PI)) : 1; o.visible = a > 0; o.scale.setScalar(Math.max(.01, s)); }); return g; } };
  B.lamba = { at: [0, 2, 84], size: 20, build() { const g = new THREE.Group(), L = []; for (let z = 64; z < 106; z += 7) for (const s of [-1, 1]) { const x = xc(z) + s * 6.5, y = h(x, z), p = new THREE.Group(); p.position.set(x, y, z);
        p.add(mesh(new THREE.CylinderGeometry(.06, .08, 3.4, 5), M(0x333333), 0, 1.7, 0)); p.add(mesh(new THREE.SphereGeometry(.22, 8, 6), lampMat, 0, 3.4, 0)); g.add(p); L.push(p); }
      g.userData.appear = p => L.forEach((o, i) => { const a = ease(clamp((p - i / L.length * .7) / .3)); o.visible = a > 0; o.scale.set(1, Math.max(.01, a), 1); }); return g; } };
  B.degirmen = { at: [-10, 2, 18], size: 9, build() { const x = -11, z = 18, y = h(x, z), g = new THREE.Group(); g.position.set(x, y, z);
      g.add(mesh(new THREE.BoxGeometry(5, 4, 4.5), M(0xb8a888), 0, 1.5, 0)); const rf = mesh(new THREE.ConeGeometry(4.2, 2.4, 4), M(0x6b3a2a, { flatShading: true }), 0, 4.7, 0); rf.rotation.y = Math.PI / 4; g.add(rf);
      const wheel = new THREE.Group(); wheel.position.set(4.3, .6 - y + RIVER_Y + 1.2, 0); wheel.add(mesh(new THREE.TorusGeometry(2, .16, 6, 24), M(0x5b4030)));
      for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, b = mesh(new THREE.BoxGeometry(.15, 1, 1.2), M(0x6b4a33), Math.cos(a) * 1.9, Math.sin(a) * 1.9, 0); b.rotation.z = a; wheel.add(b); }
      wheel.rotation.y = Math.PI / 2; g.add(wheel); spin.push([wheel, 'x', -1.4]); return pop(g, 's'); } };
  B.kopru = { at: [xc(45), 1.8, 45], size: 12, build() { const x0 = xc(45), g = new THREE.Group(); g.position.set(x0, 0, 45); const deck = mesh(new THREE.BoxGeometry(18, .45, 3), M(0x7a5a3e), 0, 1.3, 0); g.add(deck);
      for (const s of [-1.4, 1.4]) g.add(mesh(new THREE.BoxGeometry(18, .12, .12), M(0x5b4030), 0, 2.4, s)); for (let x = -8.5; x <= 8.5; x += 1.7) for (const s of [-1.4, 1.4]) g.add(mesh(new THREE.BoxGeometry(.12, 1.1, .12), M(0x5b4030), x, 1.9, s));
      for (const x of [-3.5, 3.5]) g.add(mesh(new THREE.BoxGeometry(1, 3, 2.6), M(0x77736a), x, -.4, 0));
      g.userData.appear = p => { const a = ease(clamp(p)); g.visible = a > .01; g.scale.set(Math.max(.01, a), 1, 1); }; return g; } };
  B.kuyu = { at: [-16, 1, 60], size: 5, build() { const x = -16, z = 60, y = h(x, z), g = new THREE.Group(); g.position.set(x, y, z); g.add(mesh(new THREE.CylinderGeometry(1.2, 1.3, 1.1, 16, 1, true), M(0x8a8478, { side: THREE.DoubleSide }), 0, .55, 0));
      g.add(mesh(new THREE.CircleGeometry(1.15, 16).rotateX(-Math.PI / 2), M(0x2b4b55, { roughness: .1 }), 0, .3, 0)); for (const s of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(.15, 2.4, .15), M(0x5b4030), s * 1.1, 1.6, 0));
      const rf = mesh(new THREE.ConeGeometry(1.8, 1, 4), M(0x6b3a2a), 0, 3.2, 0); rf.rotation.y = Math.PI / 4; g.add(rf); return pop(g, 's'); } };
  B.su_kulesi = { at: [-24, 7, 80], size: 10, build() { const x = -24, z = 80, y = h(x, z), g = new THREE.Group(); g.position.set(x, y, z);
      for (const [a, b] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) g.add(mesh(new THREE.CylinderGeometry(.15, .2, 8, 6), M(0x666a6e, { metalness: .5 }), a, 4, b));
      g.add(mesh(new THREE.CylinderGeometry(2.6, 2.6, 3.4, 20), M(0x9fb4c2, { metalness: .5, roughness: .4 }), 0, 9.6, 0)); g.add(mesh(new THREE.ConeGeometry(2.8, 1.2, 20), M(0x6f7f8a, { metalness: .5 }), 0, 11.9, 0)); return pop(g); } };
  B.ruzgar = { at: [40, 10, 45], size: 22, build() { const g = new THREE.Group(), L = []; for (const [x, z] of [[38, 30], [44, 47], [37, 64]]) { const y = h(x, z), t = new THREE.Group(); t.position.set(x, y, z);
        t.add(mesh(new THREE.CylinderGeometry(.35, .6, 16, 10), M(0xeeeeee), 0, 8, 0)); t.add(mesh(new THREE.BoxGeometry(1, 1, 2.4), M(0xeeeeee), 0, 16.2, 0));
        const rot = new THREE.Group(); rot.position.set(0, 16.2, 1.3); for (let i = 0; i < 3; i++) { const b = mesh(new THREE.BoxGeometry(.5, 7.5, .12), M(0xf4f4f4), 0, 3.6, 0), arm = new THREE.Group(); arm.add(b); arm.rotation.z = i * Math.PI * 2 / 3; rot.add(arm); }
        rot.rotation.y = .4; t.add(rot); spin.push([rot, 'z', 1.1]); g.add(t); L.push(t); }
      g.userData.appear = p => L.forEach((o, i) => { const a = ease(clamp((p - i * .2) / .5)); o.visible = a > .01; o.scale.set(1, Math.max(.01, a), 1); }); return g; } };
  B.gunes = { at: [24, 1, 50], size: 12, build() { const g = new THREE.Group(), L = []; for (let z = 42; z < 58; z += 3.2) for (let x = 19; x < 31; x += 4) { const y = h(x, z), p = new THREE.Group(); p.position.set(x, y, z);
        p.add(mesh(new THREE.BoxGeometry(.12, 1.2, .12), M(0x777777), 0, .6, 0)); const pn = mesh(new THREE.BoxGeometry(3.6, .08, 2), M(0x1c2f5e, { metalness: .6, roughness: .2 }), 0, 1.3, 0); pn.rotation.x = -.5; p.add(pn); g.add(p); L.push(p); }
      g.userData.appear = p => L.forEach((o, i) => { const a = ease(clamp((p - i / L.length * .7) / .3)); o.visible = a > .01; o.scale.setScalar(Math.max(.01, a)); }); return g; } };
  B.tarla = { at: [-24, 1, 44], size: 14, build() { const g = new THREE.Group(), L = [], r = rng(41); for (let z = 30; z < 58; z += 7) for (let x = -38; x < -12; x += 8) { const pg = new THREE.PlaneGeometry(7.4, 6.4, 8, 8).rotateX(-Math.PI / 2), p = pg.attributes.position;
        for (let i = 0; i < p.count; i++) p.setY(i, h(x + p.getX(i), z + p.getZ(i)) + .08 - h(x, z)); pg.computeVertexNormals();
        const o = mesh(pg, M(['#9b8a3a', '#6f8f2f', '#b5a04a', '#7d6a45', '#88a33a'][r() * 5 | 0]), x, h(x, z), z); o.castShadow = false; g.add(o); L.push(o); }
      g.userData.appear = p => L.forEach((o, i) => { const a = clamp((p - i / L.length * .8) / .2); o.visible = a > 0; o.scale.set(Math.max(.01, ease(a)), 1, Math.max(.01, ease(a))); }); return g; } };
  B.sulama = { at: [-12, .5, 40], size: 12, build() { return ribbon(curveOnGround([[-5.5, 28], [-11, 34], [-14, 44], [-14, 58]], 0, 50), 1.2, waterMat, .14); } };
  B.yol = { at: [12, 1, 55], size: 24, build() { return ribbon(curveOnGround([[16, 10], [17, 30], [14, 50], [10, 70], [8, 105]], 0, 90), 3.2, M(0x56534d, { roughness: 1 }), .1); } };
  B.agac = { at: [-6, 2, 74], size: 14, build() { const g = new THREE.Group(), r = rng(51), L = []; for (let i = 0; i < 18; i++) { const z = 62 + r() * 40, x = xc(z) + (r() < .5 ? -1 : 1) * (6 + r() * 20), y = h(x, z), t = new THREE.Group(); t.position.set(x, y, z);
        t.add(mesh(trunkG, trunks.material, 0, .7, 0)); const cr = mesh(new THREE.IcosahedronGeometry(1.5, 0), M(0x4c7a34, { flatShading: true }), 0, 2.4, 0); t.add(cr); g.add(t); L.push(t); }
      g.userData.appear = p => L.forEach((o, i) => { const a = ease(clamp((p - i / L.length * .7) / .3)); o.visible = a > .01; o.scale.setScalar(Math.max(.01, a)); }); return g; } };
  B.sera = { at: [-27, 1.5, 70], size: 9, build() { const x = -27, z = 70, y = h(x, z), g = new THREE.Group(); g.position.set(x, y, z);
      g.add(mesh(new THREE.CylinderGeometry(2.6, 2.6, 10, 16, 1, true, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), M(0xdff3f3, { transparent: true, opacity: .55, roughness: .1, side: THREE.DoubleSide }), 0, .2, 0));
      for (let i = -4; i <= 4; i += 2) g.add(mesh(new THREE.BoxGeometry(1.2, .5, 4), M(0x4c8a34), 0, .3, i)); g.rotation.y = .3; return pop(g); } };
  B.balik = { at: [-12, .5, 8], size: 8, build() { const g = new THREE.Group(), L = []; for (const [x, z] of [[-11, 4], [-11, 11], [-17, 7.5]]) { const y = h(x, z), o = new THREE.Group(); o.position.set(x, y, z);
        o.add(mesh(new THREE.CylinderGeometry(2.4, 2.4, .6, 20), M(0x8a8478), 0, .1, 0)); o.add(mesh(new THREE.CircleGeometry(2.1, 20).rotateX(-Math.PI / 2), M(0x3e6f7a, { roughness: .05 }), 0, .45, 0)); g.add(o); L.push(o); }
      g.userData.appear = p => L.forEach((o, i) => { const a = ease(clamp((p - i * .25) / .5)); o.visible = a > .01; o.scale.setScalar(Math.max(.01, a)); }); return g; } };
  B.vadi = { at: [0, 2, 10], size: 40, build: null };
  const KEYS = Object.keys(B).filter(k => B[k].build);

  // köpük / sızıntı parçacıkları
  const foamG = new THREE.BufferGeometry(), FN = 260, fpos = new Float32Array(FN * 3); foamG.setAttribute('position', new THREE.BufferAttribute(fpos, 3));
  const foam = new THREE.Points(foamG, new THREE.PointsMaterial({ color: 0xffffff, size: .32, transparent: true, opacity: .85, depthWrite: false })); foam.visible = false; scene.add(foam);

  /* ---------- zaman çizelgesi ---------- */
  let built = {}, plan = null;
  function build(story, segs) {
    for (const k in built) scene.remove(built[k].box); built = {}; spin.length = 0;
    const steps = story.scenes, ev = [];
    let level = RIVER_Y, lights = 0, tod = 'gunduz';
    const lvl = [], tods = [], lit = [], foamAt = [];
    steps.forEach((s, i) => {
      const seg = segs[i + 1], t0 = seg.start + .35, dur = Math.min(2.4, Math.max(1.2, seg.dur * .62));
      (s.ekle || []).forEach((k, j) => { if (!B[k] || !B[k].build || built[k]) return; const obj = B[k].build(), box = new THREE.Group(); box.add(obj); obj.userData.appear?.(0); scene.add(box);
        built[k] = { obj, box, t0: t0 + j * .5, dur, gone: Infinity }; });
      (s.kaldir || []).forEach(k => { if (built[k]) built[k].gone = seg.start + seg.dur * .5; });
      const top = Math.max(-5, ...Object.keys(built).filter(k => built[k].gone === Infinity && B[k].top != null).map(k => B[k].top));
      const target = s.su == null ? null : RIVER_Y + clamp(+s.su) * (Math.max(top, RIVER_Y + .3) - RIVER_Y);
      if (target != null) { lvl.push([seg.start + .4, level, target, seg.dur * .8]); level = target; }
      if (s.zaman && SKY[s.zaman] && s.zaman !== tod) { tods.push([seg.start + .2, tod, s.zaman, Math.min(3, seg.dur * .7)]); tod = s.zaman; }
      if (s.isik && !lights) { lit.push([seg.start + seg.dur * .3, Math.min(2.5, seg.dur * .6)]); lights = 1; }
      if (s.efekt === 'sizinti') foamAt.push([seg.start, seg.start + seg.dur]);
    });
    // beton baraj gelince eski taş setler kaybolur
    if (built.beton_baraj) for (const k of ['tas_set', 'tas_duvar']) if (built[k]) built[k].gone = Math.min(built[k].gone, built.beton_baraj.t0 + built.beton_baraj.dur);
    plan = { story, segs, lvl, tods, lit, foamAt };
    return plan;
  }
  const anchor = k => { const b = B[k] || B.vadi, [x, y, z] = b.at; return b.abs ? new THREE.Vector3(x, y, z) : new THREE.Vector3(x, Math.max(h(x, z), RIVER_Y) + y, z); };
  function focusOf(i) { // i: parça indeksi (0 = kanca, 1..n = adımlar, n+1 = kapanış)
    const st = plan.story.scenes, n = st.length;
    if (i <= 0) return { k: 'vadi', cam: 'giris' };
    if (i > n) return { k: st[n - 1]?.odak || 'vadi', cam: 'kapanis' };
    const s = st[i - 1]; let k = s.odak && B[s.odak] ? s.odak : (s.ekle || []).find(x => B[x]);
    if (!k) for (let j = i - 1; j >= 1 && !k; j--) k = st[j - 1].odak && B[st[j - 1].odak] ? st[j - 1].odak : (st[j - 1].ekle || []).find(x => B[x]);
    return { k: k || 'vadi', cam: s.kamera || 'yakin' };
  }
  function camPose(i, lt, dur) {
    const { k, cam } = focusOf(i), tgt = anchor(k), size = (B[k] || B.vadi).size, sd = (i * 37) % 5 - 2;
    const dx = tgt.x - xc(tgt.z), side = Math.abs(dx) > 6 ? Math.sign(dx) : 0;
    let dist = size * 2.1 + 6, el = .38, az = (side ? -side * .75 : .3) + sd * .1, spd = .05;
    if (cam === 'giris') { dist = 95; el = .42; az = .12; spd = .02; tgt.set(0, 0, 18); }
    else if (cam === 'kapanis') { dist = 120; el = .55; az = .3; spd = .03; tgt.set(4, 0, 40); }
    else if (cam === 'genis') { dist = Math.max(60, size * 3); el = .5; }
    else if (cam === 'alcak') { el = .12; dist *= 1.1; az -= .7; }
    else if (cam === 'ust') { el = 1.05; dist *= 1.2; }
    else if (cam === 'yan') { az = side ? -side * 1.25 : 1.15; el = .3; }
    else if (cam === 'dron') { spd = .12; el = .55; dist *= 1.4; }
    const a = az + spd * lt, dd = dist * (1 - .1 * clamp(lt / Math.max(dur, 1)));
    const at = e2 => new THREE.Vector3(tgt.x + Math.sin(a) * Math.cos(e2) * dd, tgt.y + Math.sin(e2) * dd, tgt.z + Math.cos(a) * Math.cos(e2) * dd);
    let p = at(el);
    for (let it = 0; it < 8; it++) { let blocked = false; for (let s2 = .15; s2 < .92; s2 += .07) { const x = lerp(p.x, tgt.x, s2), z = lerp(p.z, tgt.z, s2); if (h(x, z) > lerp(p.y, tgt.y, s2) - .6) { blocked = true; break; } }
      if (!blocked) break; el = Math.min(1.25, el + .13); p = at(el); }
    p.y = Math.max(p.y, h(p.x, p.z) + 2.5, (lake.visible ? lake.position.y : RIVER_Y) + 1.5);
    return { p, tgt };
  }
  const env = (arr, t, f0) => { let v = f0; for (const e of arr) if (t >= e[0]) v = e; return v; };
  function setSky(a, b, k) { const A = SKY[a], Bc = SKY[b], g = skyG.createLinearGradient(0, 0, 0, 256), mix = (x, y) => '#' + new THREE.Color(x).lerp(new THREE.Color(y), k).getHexString();
    g.addColorStop(0, mix(A[0], Bc[0])); g.addColorStop(.62, mix(A[1], Bc[1])); g.addColorStop(1, mix(A[2], Bc[2])); skyG.fillStyle = g; skyG.fillRect(0, 0, 4, 256); skyTex.needsUpdate = true;
    scene.fog.color.set(mix(A[2], Bc[2])); const night = (b === 'gece' ? k : 0) + (a === 'gece' ? 1 - k : 0), dusk = (b === 'aksam' ? k : 0) + (a === 'aksam' ? 1 - k : 0);
    sun.intensity = 2.6 * (1 - night * .9) * (1 - dusk * .35); sun.color.set('#fff1dc').lerp(new THREE.Color('#ffae6b'), dusk); hemi.intensity = 1.1 * (1 - night * .7) * (1 - dusk * .3);
    renderer.toneMappingExposure = 1.05 - night * .25; return { night, dusk }; }

  function render(t) {
    if (!plan) return canvas;
    const segs = plan.segs; let i = segs.findIndex(e => t >= e.start && t < e.start + e.dur); if (i < 0) i = t < 1 ? 0 : segs.length - 1;
    const e = segs[i], lt = t - e.start;
    for (const k in built) { const b = built[k], p = clamp((t - b.t0) / b.dur); b.obj.userData.appear?.(p); if (!b.obj.userData.appear) b.obj.visible = p > 0;
      if (t > b.gone) { const g = clamp((t - b.gone) / 1.5); b.box.visible = g < 1; b.box.position.y = -g * 4; } else { b.box.visible = true; b.box.position.y = 0; } }
    // su seviyesi
    let L = RIVER_Y; for (const [s, a, b, d] of plan.lvl) if (t >= s) L = lerp(a, b, smooth(clamp((t - s) / d)));
    lake.visible = L > RIVER_Y + .05; lake.position.set(0, L, -75 + (built.beton_baraj && t > built.beton_baraj.t0 ? 0 : -1.5));
    wt.offset.y = -t * .35; lt2.offset.set(t * .004, -t * .01);
    // gündüz / akşam / gece
    let a = 'gunduz', b = 'gunduz', k = 1; for (const [s, x, y, d] of plan.tods) if (t >= s) { a = x; b = y; k = smooth(clamp((t - s) / d)); }
    setSky(a, b, k);
    let li = 0; for (const [s, d] of plan.lit) li = clamp((t - s) / d); winMat.emissiveIntensity = li * 2.2; lampMat.emissiveIntensity = li * 3;
    for (const [o, ax, sp] of spin) o.rotation[ax] = t * sp;
    // köpük
    const fa = plan.foamAt.some(([s, e2]) => t >= s && t < e2 + 1.5); foam.visible = fa && L > RIVER_Y + .05;
    if (foam.visible) { const top = L; for (let j = 0; j < FN; j++) { const ph = (t * .9 + j * .618) % 1, x = -6 + (j * 7.31 % 12), y0 = Math.min(top, -.3) - (j % 5) * .15;
      fpos[j * 3] = x + (hash(j, 1) - .5) * .4; fpos[j * 3 + 1] = y0 + Math.sin(ph * 2.4) * .5 - ph * ph * 1.2; fpos[j * 3 + 2] = .6 + ph * 3.2; } foamG.attributes.position.needsUpdate = true; }
    // kamera (adımlar arası yumuşak geçiş)
    const cur = camPose(i, lt, e.dur);
    if (i > 0 && lt < 1.4) { const pe = segs[i - 1], prev = camPose(i - 1, pe.dur + lt, pe.dur), k2 = smooth(clamp(lt / 1.4)); cur.p.lerpVectors(prev.p, cur.p, k2); cur.tgt.lerpVectors(prev.tgt, cur.tgt, k2); }
    camera.position.copy(cur.p); camera.lookAt(cur.tgt);
    sun.position.set(cur.tgt.x - 60, cur.tgt.y + 90, cur.tgt.z - 30); sun.target.position.copy(cur.tgt); sun.target.updateMatrixWorld();
    renderer.render(scene, camera);
    return canvas;
  }
  function project(k, w, hh) { const v = anchor(k).add(new THREE.Vector3(0, ((B[k] || B.vadi).size || 6) * .12, 0)).project(camera); return { x: (v.x + 1) / 2 * w, y: (1 - v.y) / 2 * hh, ok: v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1 }; }
  return { canvas, build, render, project, KEYS, focusOf };
}

/* yapay zekâya anlatılan yapı listesi */
export const KITS = {
  tas_set: 'derenin önüne dizilen tek sıra taş (küçük set)', tas_duvar: 'üst üste taşlardan yüksek, kavisli duvar (göl oluşur)', tas_kanal: 'suyu yana taşıyan taş kanal',
  beton_baraj: 'büyük beton baraj (eski taş setlerin yerini alır, koca bir göl oluşur)', boru: 'barajdan aşağı inen çelik boru (cebri boru)', kapak: 'borunun başındaki kapak/vana',
  cark: 'suyun çevirdiği çelik çark/türbin', jenerator: 'çarkın döndürdüğü jeneratör', santral: 'küçük santral binası', direk: 'köye giden elektrik direkleri ve teller',
  ev: 'ilk ev', koy: 'vadideki köy (birçok ev)', lamba: 'köy yolundaki sokak lambaları', degirmen: 'dere kenarında dönen su değirmeni', kopru: 'dere üzerinde köprü',
  kuyu: 'taş kuyu', su_kulesi: 'su deposu kulesi', ruzgar: 'tepedeki rüzgar türbinleri', gunes: 'güneş paneli tarlası', tarla: 'ekili tarlalar', sulama: 'dereden tarlaya sulama kanalı',
  yol: 'vadiden köye inen yol', agac: 'köye dikilen ağaçlar', sera: 'sera', balik: 'dere kenarında balık havuzları'
};

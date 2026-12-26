import * as THREE from '../../lib/three.module.min.js';
import { Sky } from '../../lib/jsm/Sky.js';

const W = 720, H = 1280, FPS = 30;
// ---- zaman çizelgesi ----
const LV = [
  ['Düz Renk', 'Her şey dümdüz'],
  ['Işık', 'Şekiller ortaya çıktı'],
  ['Gölge Haritası', 'Gölgeler yere düştü'],
  ['Doku + Kabartma', 'Taş artık taş gibi'],
  ['GPU Instancing', 'Tek balon gökyüzünü doldurdu'],
  ['Sis Perspektifi', 'Vadi uçsuz bucaksız'],
  ['Atmosfer Saçılması', 'Güneş doğdu'],
  ['Parçacık Sistemi', 'Hava canlandı'],
  ['Bloom', 'Alevler parladı'],
  ['Renk Düzenleme', 'Al sana film'],
];
const INTRO = 1.6, L1 = 1.8, LD = 2.1, WIPE = .5, END = 2.4;
const starts = [INTRO]; for (let i = 1; i < LV.length; i++) starts.push(INTRO + L1 + (i - 1) * LD);
const TOTAL = INTRO + L1 + (LV.length - 1) * LD + END;
window.TOTAL_FRAMES = Math.round(TOTAL * FPS);
window.STARTS = starts;

// ---- yardımcılar ----
const rng = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(7);
function hash(x, y) { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
function vnoise(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
const fbm = (x, y) => { let s = 0, a = .5, f = 1; for (let i = 0; i < 5; i++) { s += a * vnoise(x * f, y * f); a *= .5; f *= 2; } return s; };
const hT = (x, z) => Math.pow(Math.min(Math.abs(x) / 240, 1.7), 2) * 75 + fbm(x * .008 + 9, z * .008) * 26 + fbm(x * .05, z * .05) * 3;

function canvasTex(w, h, draw, rep = 1) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function noiseTex(base, amp, sx, sy, strata) { return canvasTex(256, 256, (g, w, h) => { const id = g.createImageData(w, h), b = new THREE.Color(base);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let n = fbm(x / sx, y / sy) - .5; if (strata) n += Math.sin(y * .35 + fbm(x / 40, y / 40) * 6) * .12; const k = 1 + n * amp, i = (y * w + x) * 4;
    id.data[i] = Math.min(255, b.r * 255 * k); id.data[i + 1] = Math.min(255, b.g * 255 * k); id.data[i + 2] = Math.min(255, b.b * 255 * k); id.data[i + 3] = 255; }
  g.putImageData(id, 0, 0); }); }

// ---- sahne ----
const gl = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
gl.setSize(W, H); gl.setPixelRatio(1); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap;
gl.toneMapping = THREE.ACESFilmicToneMapping; gl.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(52, W / H, .5, 6000);
const sun = new THREE.DirectionalLight(0xffffff, 2.4); sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -220, right: 220, top: 220, bottom: -220, near: 10, far: 900 }); sun.shadow.bias = -.0006;
scene.add(sun, sun.target); const hemi = new THREE.HemisphereLight(0xcfe6ff, 0x9a7a5a, .7); scene.add(hemi);
const sky = new Sky(); sky.scale.setScalar(4000); scene.add(sky);
Object.assign(sky.material.uniforms.turbidity, { value: 7 }); sky.material.uniforms.rayleigh.value = 2.2; sky.material.uniforms.mieCoefficient.value = .006; sky.material.uniforms.mieDirectionalG.value = .86;

// malzeme setleri: [düz, ışıklı, dokulu]
const sets = []; // {mesh, m:[basic, lit, tex]}
function M(color, tex, bump, extra = {}) { const c = new THREE.Color(color);
  return [new THREE.MeshBasicMaterial({ color: c, ...(extra.basic || {}) }), new THREE.MeshStandardMaterial({ color: c, roughness: .9, ...(extra.std || {}) }),
    new THREE.MeshStandardMaterial({ color: tex ? 0xffffff : c, map: tex || null, bumpMap: bump || null, bumpScale: 2.5, roughness: .92, ...(extra.std || {}) })]; }
const reg = (mesh, m) => { mesh.material = m[0]; sets.push({ mesh, m }); return mesh; };

// arazi
const tg = new THREE.PlaneGeometry(1400, 2600, 170, 320); tg.rotateX(-Math.PI / 2); tg.translate(0, 0, -900);
const tp = tg.attributes.position; for (let i = 0; i < tp.count; i++) tp.setY(i, hT(tp.getX(i), tp.getZ(i))); tg.computeVertexNormals();
const groundTex = noiseTex('#ecc9a0', .4, 18, 18), groundBump = noiseTex('#888888', 1, 6, 6); groundTex.repeat.set(60, 110); groundBump.repeat.set(60, 110);
const ground = reg(new THREE.Mesh(tg), M('#d7b089', groundTex, groundBump)); ground.receiveShadow = true; scene.add(ground);

// peribacaları
const rockTex = noiseTex('#e6c7a1', .5, 30, 10, true), rockBump = noiseTex('#888888', 1.2, 8, 3, true), capTex = noiseTex('#7d5a44', .6, 10, 10);
const rockM = M('#e6c7a1', rockTex, rockBump), capM = M('#7d5a44', capTex, rockBump);
for (let i = 0; i < 150; i++) { const side = i % 2 ? 1 : -1, x = side * (42 + rng() * 200), z = 60 - rng() * 1300, h = 16 + rng() * 34, r = 5 + rng() * 6, y = hT(x, z) - 2;
  const cone = reg(new THREE.Mesh(new THREE.CylinderGeometry(r * .35, r, h, 18, 6)), rockM); cone.position.set(x, y + h / 2, z); cone.castShadow = cone.receiveShadow = true; scene.add(cone);
  const cap = reg(new THREE.Mesh(new THREE.ConeGeometry(r * .62, r * .9, 16)), capM); cap.position.set(x, y + h + r * .4, z); cap.castShadow = true; scene.add(cap); }

// balon
const prof = [[1.4, 0], [2.6, 1.6], [5.6, 4.6], [7.8, 8.2], [8.6, 11.8], [8.2, 15.4], [6.6, 18.4], [3.8, 20.3], [0, 21.1]].map(([x, y]) => new THREE.Vector2(x, y));
const envG = new THREE.LatheGeometry(prof, 40);
const PAL = [['#d93a2b', '#f2c230'], ['#2f6fb0', '#f4f2ee'], ['#3c8f5a', '#f2c230'], ['#e07a2f', '#7a3f8f'], ['#c43a6a', '#f4f2ee'], ['#2a9d9a', '#e0a020']];
const balloonMats = PAL.map(([a, b]) => { const t = canvasTex(256, 64, (g, w, h) => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect(i * w / 16, 0, w / 16 + 1, h); } g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, h * .82, w, h * .18); });
  return M(a, t, null, { std: { roughness: .65 } }); });
const basketM = M('#8a5a34', noiseTex('#8a5a34', .7, 3, 12), null), ropeM = M('#3a3028', null, null);
const flameMat = new THREE.MeshBasicMaterial({ color: 0xffb040, transparent: true, opacity: .95 });
const balloons = [];
function balloon(pi, s = 1) { const g = new THREE.Group();
  const env = reg(new THREE.Mesh(envG), balloonMats[pi % PAL.length]); env.castShadow = true; g.add(env);
  const bk = reg(new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.8, 2.6)), basketM); bk.position.y = -5.4; bk.castShadow = true; g.add(bk);
  for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const a = new THREE.Vector3(dx * 1.2, -4.5, dz * 1.2), b = new THREE.Vector3(dx * 1.4, .2, dz * 1.4), len = a.distanceTo(b);
    const rp = reg(new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, len, 4)), ropeM); rp.position.copy(a).add(b).multiplyScalar(.5); rp.lookAt(b); rp.rotateX(Math.PI / 2); g.add(rp); }
  const fl = new THREE.Mesh(new THREE.ConeGeometry(.55, 3.2, 12), flameMat); fl.position.y = -2.6; g.add(fl); g.userData.fl = fl;
  g.scale.setScalar(s); scene.add(g); balloons.push(g); return g; }
const hero = balloon(0, 1.1);
const fixed = [[-70, 95, -260, 1], [90, 120, -420, 2], [-30, 150, -600, 3]];
fixed.forEach(([x, y, z, p]) => { const b = balloon(p); b.position.set(x, y, z); b.userData.always = true; });
for (let i = 0; i < 64; i++) { const b = balloon(i + 4, .9 + rng() * .3); b.position.set((rng() - .5) * 420, 70 + rng() * 170, -120 - rng() * 1100); b.userData.extra = true; b.userData.ph = rng() * 6; }

// parçacıklar
const dot = canvasTex(64, 64, (g, w, h) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.4, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); });
const ND = 1600, dpos = new Float32Array(ND * 3), dseed = []; for (let i = 0; i < ND; i++) dseed.push([rng() * 160 - 80, rng() * 110 - 50, rng() * 220, rng()]);
const dustG = new THREE.BufferGeometry(); dustG.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
const dust = new THREE.Points(dustG, new THREE.PointsMaterial({ map: dot, size: .9, color: 0xffd9a8, transparent: true, opacity: .75, depthWrite: false, blending: THREE.AdditiveBlending })); dust.frustumCulled = false; scene.add(dust);
const NS = 160, spos = new Float32Array(NS * 3), sseed = []; for (let i = 0; i < NS; i++) sseed.push([rng(), rng() - .5, rng() - .5]);
const sparkG = new THREE.BufferGeometry(); sparkG.setAttribute('position', new THREE.BufferAttribute(spos, 3));
const sparks = new THREE.Points(sparkG, new THREE.PointsMaterial({ map: dot, size: .55, color: 0xffa030, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); sparks.frustumCulled = false; scene.add(sparks);

// ---- seviye uygula ----
function apply(L) {
  const k = L >= 4 ? 2 : L >= 2 ? 1 : 0; for (const s of sets) s.mesh.material = s.m[k];
  sun.castShadow = L >= 3; ground.receiveShadow = L >= 3;
  for (const b of balloons) if (b.userData.extra) b.visible = L >= 5;
  const atmo = L >= 7;
  scene.fog = L >= 6 ? new THREE.Fog(atmo ? 0xe9b98c : 0xd3e3f0, 120, atmo ? 1150 : 1000) : null;
  sky.visible = atmo; scene.background = atmo ? null : new THREE.Color(L >= 6 ? 0xc8dcee : 0x8fc2f0);
  gl.toneMappingExposure = atmo ? .62 : 1;
  sun.color.set(atmo ? 0xffc890 : 0xffffff); sun.intensity = atmo ? 3.4 : 2.4;
  hemi.color.set(atmo ? 0xffd2a8 : 0xcfe6ff); hemi.groundColor.set(atmo ? 0x8a5a3a : 0x9a7a5a); hemi.intensity = atmo ? .55 : .7;
  dust.visible = sparks.visible = L >= 8;
  flameMat.color.set(L >= 9 ? 0xffd070 : 0xffb040);
  return { atmo };
}

// ---- kare ----
const lay = [0, 1].map(() => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; });
const blurC = document.createElement('canvas'); blurC.width = W / 2; blurC.height = H / 2; const bctx = blurC.getContext('2d');
const out = document.createElement('canvas'); out.width = W; out.height = H; document.body.append(out); const ctx = out.getContext('2d');

function place(t, atmo) {
  const z = 40 - t * 9, cx = -6 + Math.sin(t * .35) * 6, cy = 58 + Math.sin(t * .5) * 3;
  cam.position.set(cx, cy, z); cam.lookAt(cx + 4, cy + 4, z - 60);
  hero.position.set(cx + 17, cy - 3 + Math.sin(t * 1.1) * .6, z - 58); hero.rotation.y = t * .15;
  for (const b of balloons) { const f = b.userData.fl; const on = b === hero ? 1 : (Math.sin(t * 1.7 + (b.userData.ph || 0) * 3) > .3 ? 1 : 0);
    f.visible = on > 0; f.scale.set(1, .8 + .4 * Math.abs(Math.sin(t * 23 + (b.userData.ph || 0))), 1);
    if (b.userData.extra) b.position.y += 0; }
  // güneş
  const el = atmo ? 11 : 38, az = atmo ? 118 : 28, phi = THREE.MathUtils.degToRad(90 - el), th = THREE.MathUtils.degToRad(az), sp = new THREE.Vector3().setFromSphericalCoords(1, phi, th);
  sky.material.uniforms.sunPosition.value.copy(sp); sky.position.copy(cam.position);
  sun.target.position.set(cx, 0, z - 120); sun.position.copy(sun.target.position).addScaledVector(sp, 500);
  // toz
  for (let i = 0; i < ND; i++) { const [ox, oy, oz, s] = dseed[i]; const zz = ((oz + t * 4 * (0.5 + s)) % 220); dpos[i * 3] = cx + ox + Math.sin(t * .6 + s * 9) * 2; dpos[i * 3 + 1] = cy + oy + Math.sin(t * .4 + s * 7) * 1.5; dpos[i * 3 + 2] = z - 20 - zz; }
  dustG.attributes.position.needsUpdate = true;
  const hp = hero.position; for (let i = 0; i < NS; i++) { const [p, dx, dz] = sseed[i], life = (t * 1.3 + p) % 1;
    spos[i * 3] = hp.x + dx * 1.5 * life * 3; spos[i * 3 + 1] = hp.y - 2 + life * 9 * 1.1; spos[i * 3 + 2] = hp.z + dz * 1.5 * life * 3; }
  sparkG.attributes.position.needsUpdate = true;
}

function renderLevel(L, t, c) {
  const { atmo } = apply(L); place(t, atmo); gl.render(scene, cam);
  const g = c.getContext('2d'); g.filter = 'none'; g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  if (L >= 10) g.filter = 'contrast(1.12) saturate(1.22) sepia(.12)';
  g.drawImage(gl.domElement, 0, 0); g.filter = 'none';
  if (L >= 9) { bctx.filter = 'brightness(1.25) contrast(2.6) blur(10px)'; bctx.clearRect(0, 0, W / 2, H / 2); bctx.drawImage(gl.domElement, 0, 0, W / 2, H / 2); bctx.filter = 'none';
    g.globalCompositeOperation = 'screen'; g.globalAlpha = .55; g.drawImage(blurC, 0, 0, W, H); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  if (L >= 10) { g.globalCompositeOperation = 'soft-light'; const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(255,150,70,.55)'); gr.addColorStop(1, 'rgba(20,70,110,.5)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'source-over'; const v = g.createRadialGradient(W / 2, H * .48, H * .28, W / 2, H * .5, H * .72); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.55)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(255,255,255,${(hash(i, Math.floor(t * 30)) * .05).toFixed(3)})`; g.fillRect(hash(i * 3, Math.floor(t * 30)) * W, hash(i * 7, Math.floor(t * 30) + 1) * H, 1.5, 1.5); } }
}

function txt(s, x, y, size, col = '#fff', weight = 800) { ctx.font = `${weight} ${size}px "Segoe UI", "Noto Sans", Arial, sans-serif`; ctx.lineJoin = 'round'; ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3;
  ctx.fillStyle = col; ctx.fillText(s, x, y); ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; }
function wrapTxt(s, x, y, size, maxW, col, weight) { ctx.font = `${weight} ${size}px "Segoe UI", "Noto Sans", Arial, sans-serif`; const words = s.split(' '); let line = '', yy = y;
  for (const w of words) { const t2 = line ? line + ' ' + w : w; if (ctx.measureText(t2).width > maxW && line) { txt(line, x, yy, size, col, weight); line = w; yy += size * 1.15; } else line = t2; } txt(line, x, yy, size, col, weight); }

window.frame = async (i) => {
  const t = i / FPS;
  let L, prev = null, p = 1;
  if (t < INTRO) L = 10; else { L = 1; for (let k = 0; k < starts.length; k++) if (t >= starts[k]) L = k + 1; const ls = starts[L - 1]; if (L > 1 && t - ls < WIPE) { prev = L - 1; p = (t - ls) / WIPE; p = p * p * (3 - 2 * p); } }
  renderLevel(L, t, lay[0]); if (prev) renderLevel(prev, t, lay[1]);
  ctx.clearRect(0, 0, W, H);
  if (prev) { const x = Math.round(p * W); ctx.drawImage(lay[1], 0, 0); ctx.drawImage(lay[0], 0, 0, x, H, 0, 0, x, H);
    const gr = ctx.createLinearGradient(x - 14, 0, x + 14, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = gr; ctx.fillRect(x - 14, 0, 28, H); }
  else ctx.drawImage(lay[0], 0, 0);
  // yazılar
  const X = 40;
  if (t < INTRO) { wrapTxt('Bu sahneyi sadece kodla yaptım', X, 250, 58, W - 80, '#fff', 800); txt('Başta nasıldı? 👇', X, 400, 38, '#ffd23a', 700); }
  else {
    const [a, b] = LV[L - 1], age = t - starts[L - 1], al = Math.min(1, age / .25);
    ctx.globalAlpha = al; txt(`${L}`, X, 205, 54, '#ffd23a', 900); const nw = (ctx.font = '900 54px Arial', ctx.measureText(`${L}`).width); txt(`/${LV.length}`, X + nw + 2, 205, 30, '#fff', 800);
    wrapTxt(a, X, 275, 60, W - 80, '#fff', 900); txt(b, X, 275 + 62 * (ctx.measureText(a).width > W - 80 ? 2 : 1) - 8, 34, '#fff', 700); ctx.globalAlpha = 1;
    if (t > TOTAL - 1.6) { ctx.globalAlpha = Math.min(1, (t - (TOTAL - 1.6)) / .3); wrapTxt('Sence en büyük farkı hangisi yaptı?', X, H - 330, 46, W - 80, '#fff', 800); ctx.globalAlpha = 1; }
  }
  return out.toDataURL('image/jpeg', .93);
};
window.READY = true;

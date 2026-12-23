// Gündem Animatör — GENEL 3D "adım adım" motoru (ücretsiz, tarayıcıda three.js ile)
// Yapay zekâ her konu için (araba, gökdelen, roket, gemi, motor, köprü, tünel, uzay…) bir ortam ve parça listesi yazar;
// bu motor parçaları adım adım kurar, hareket ettirir ve kamerayı otomatik ayarlar.
import * as THREE from './lib/three.module.min.js';
import { Sky } from './lib/jsm/Sky.js';
import { RoundedBoxGeometry } from './lib/jsm/RoundedBoxGeometry.js';
import { RGBELoader } from './lib/jsm/RGBELoader.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => 1 - (1 - x) ** 3;
const smooth = x => x * x * (3 - 2 * x);
const lerp = (a, b, k) => a + (b - a) * k;
const backOut = x => { const c = 1.6; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const col = (s, d = '#cccccc') => { const c = new THREE.Color(); try { c.set(/^#[0-9a-f]{3,6}$/i.test(String(s)) ? s : d); } catch { c.set(d); } return c; };
function tex(w, h, draw, rx = 1, ry = rx) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
const noiseTex = (seed, lo = 205, amp = 50) => tex(256, 256, (g, w, h) => { const id = g.createImageData(w, h), r = rng(seed); for (let i = 0; i < w * h; i++) { const v = lo + r() * amp - (r() < .03 ? 40 : 0); id.data.set([v, v, v, 255], i * 4); } g.putImageData(id, 0, 0); });
const TX = {};
// yükseklikten normal haritası (gerçekçi yüzey pürüzü): rough = beton/taş/toprak, brushed = fırçalanmış metal, wave = su dalgası
function normalTex(kind) { return T('n_' + kind, () => { const N = 256, r = rng(kind.length * 17 + 3), H = new Float32Array(N * N);
  const oct = kind === 'wave' ? [[8, 1], [16, .5], [32, .2]] : kind === 'brushed' ? [[64, 1], [128, .6]] : [[16, 1], [32, .6], [64, .35], [128, .25]];
  for (const [g, a] of oct) { const G = []; for (let i = 0; i < g * g; i++) G.push(r());
    const gx = kind === 'brushed' ? 4 : g; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const fx = x / N * gx, fy = y / N * g, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = smooth(fx - x0), ty = smooth(fy - y0);
      const v = (i, j) => G[((j % g) * g + (i % gx)) % (g * g)]; H[y * N + x] += a * lerp(lerp(v(x0, y0), v(x0 + 1, y0), tx), lerp(v(x0, y0 + 1), v(x0 + 1, y0 + 1), tx), ty); } }
  const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), id = g.createImageData(N, N), k = kind === 'wave' ? 6 : kind === 'brushed' ? 3 : 4, h = (x, y) => H[((y + N) % N) * N + (x + N) % N];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let nx = (h(x - 1, y) - h(x + 1, y)) * k, ny = (h(x, y - 1) - h(x, y + 1)) * k; const l = Math.hypot(nx, ny, 1); id.data.set([(nx / l * .5 + .5) * 255, (ny / l * .5 + .5) * 255, (1 / l * .5 + .5) * 255, 255], (y * N + x) * 4); }
  g.putImageData(id, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; return t; }); }
const NORM = { beton: ['rough', .8], tas: ['rough', 1.2], toprak: ['rough', 1], kum: ['rough', .6], kar: ['rough', .4], metal: ['brushed', .25], celik: ['brushed', .3], ahsap: ['rough', .35], tugla: ['rough', .5], karbon: ['brushed', .4], lastik: ['rough', .3] };
const T = (k, f) => TX[k] || (TX[k] = f());

/* ---------- malzemeler ---------- */
const MATS = {
  boya: { color: '#d8d8d8', roughness: .55 }, plastik: { color: '#e0533f', roughness: .4 },
  metal: { color: '#a3abb5', metalness: .85, roughness: .32 }, celik: { color: '#8d96a0', metalness: .9, roughness: .38 },
  altin: { color: '#d8a93a', metalness: .95, roughness: .25 }, bakir: { color: '#c0703f', metalness: .9, roughness: .3 },
  beton: { color: '#b0aca4', roughness: .95, tx: 'noise' }, tas: { color: '#8f877b', roughness: .95, tx: 'noise', flatShading: true },
  ahsap: { color: '#a4723f', roughness: .8, tx: 'wood' }, tugla: { color: '#ffffff', roughness: .9, tx: 'brick' },
  toprak: { color: '#7c5b3b', roughness: 1, tx: 'noise' }, kum: { color: '#d9c08f', roughness: 1, tx: 'noise' },
  cam: { color: '#a8d8ff', metalness: .1, roughness: .05, transparent: true, opacity: .32, depthWrite: false },
  su: { color: '#2f86c9', metalness: .15, roughness: .06, transparent: true, opacity: .62, depthWrite: false, tx: 'water' },
  isik: { color: '#fff4cf', emissive: '#ffd16b', emissiveIntensity: 2.2 }, lastik: { color: '#1d1d1f', roughness: .92 },
  karbon: { color: '#26292e', metalness: .4, roughness: .35 }, kar: { color: '#f4f7fb', roughness: .9, tx: 'noise' },
  bitki: { color: '#4f8a3a', roughness: .9, flatShading: true }, et: { color: '#d98b6f', roughness: .6 }
};
function texFor(k) {
  if (k === 'noise') return T('noise', () => noiseTex(3));
  if (k === 'wood') return T('wood', () => tex(256, 256, (g, w, h) => { g.fillStyle = '#c8c8c8'; g.fillRect(0, 0, w, h); const r = rng(7);
    for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(60,40,20,${.08 + r() * .18})`; g.lineWidth = 1 + r() * 3; g.beginPath(); const y = r() * h; g.moveTo(0, y); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x * .03 + i) * 4); g.stroke(); } }));
  if (k === 'brick') return T('brick', () => tex(256, 256, (g, w, h) => { g.fillStyle = '#d8d2c8'; g.fillRect(0, 0, w, h); const r = rng(11);
    for (let y = 0; y < 16; y++) for (let x = -1; x < 8; x++) { const ox = (y % 2) * 16; g.fillStyle = `hsl(${10 + r() * 12},${45 + r() * 15}%,${33 + r() * 12}%)`; g.fillRect(x * 32 + ox + 1, y * 16 + 1, 30, 14); } }));
  if (k === 'water') return T('water', () => tex(256, 256, (g, w, h) => { g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, w, h); const r = rng(5);
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,255,${.05 + r() * .25})`; g.fillRect(r() * w, r() * h, 2 + r() * 26, 1 + r() * 2); } }, 3));
  return null;
}
function mat(name, renk, extra = {}) {
  const p = { ...(MATS[name] || MATS.boya) }, o = { roughness: p.roughness ?? .6, metalness: p.metalness ?? 0, flatShading: !!p.flatShading };
  o.color = col(renk || p.color, p.color);
  if (p.emissive) { o.emissive = col(renk || p.emissive, p.emissive); o.emissiveIntensity = p.emissiveIntensity; }
  if (p.transparent) { o.transparent = true; o.opacity = p.opacity; o.depthWrite = p.depthWrite !== false; }
  if (p.tx) { const t = texFor(p.tx); if (t) o.map = t; }
  if (name === 'cam' || name === 'su') o.side = THREE.DoubleSide;
  const nm = NORM[name]; if (nm) { o.normalMap = normalTex(nm[0]); o.normalScale = new THREE.Vector2(nm[1], nm[1]); }
  const M = new THREE.MeshStandardMaterial({ ...o, ...extra }); M.userData.tile = !!(nm || p.tx === 'noise'); return M;
}

/* ---------- geometri yardımcıları ---------- */
const UP = new THREE.Vector3(0, 1, 0);
function mesh(g, m, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; }
function beam(a, b, r, m, seg = 8) { const d = new THREE.Vector3().subVectors(b, a), L = Math.max(d.length(), .001);
  const o = mesh(new THREE.CylinderGeometry(r, r, L, seg), m); o.position.copy(a).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(UP, d.normalize()); return o; }
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const grp = (...xs) => { const g = new THREE.Group(); xs.flat().forEach(x => x && g.add(x)); return g; };
function wheel(r, wd, m) { const g = new THREE.Group(), t = mesh(new THREE.CylinderGeometry(r, r, wd, 28), mat('lastik')); t.rotation.x = Math.PI / 2; g.add(t);
  const rim = mesh(new THREE.CylinderGeometry(r * .6, r * .6, wd * 1.04, 20), m || mat('metal')); rim.rotation.x = Math.PI / 2; g.add(rim);
  for (let i = 0; i < 5; i++) { const s = mesh(new THREE.BoxGeometry(r * 1.1, r * .12, wd * 1.08), mat('celik')); s.rotation.z = i * Math.PI / 5; g.add(s); } return g; }
function windowTex(seed, lit) { return tex(128, 256, (g, w, h) => { const r = rng(seed); g.fillStyle = lit ? '#000' : '#c9c4ba'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) { if (lit) { if (r() < .55) { g.fillStyle = `hsl(42,90%,${55 + r() * 25}%)`; g.fillRect(x * 32 + 6, y * 32 + 7, 20, 18); } }
    else { g.fillStyle = `hsl(205,25%,${18 + r() * 18}%)`; g.fillRect(x * 32 + 6, y * 32 + 7, 20, 18); } } }); }

/* ---------- parça kütüphanesi: her parçanın kökeni ALT ORTA noktasıdır; boy = [en(x), yükseklik(y), derinlik(z)] ---------- */
const night = []; // gece yanan malzemeler
export const PARTS = {
  kutu: 'kutu/blok', silindir: 'dik silindir (en = çap)', kure: 'küre (en = çap)', koni: 'koni', piramit: 'kare tabanlı piramit', kubbe: 'yarım küre kubbe',
  halka: 'dik duran halka (en = çap, derinlik = kalınlık)', boru: 'x ekseni boyunca yatay boru (en = uzunluk, yükseklik = çap)', kapsul: 'kapsül', kemer: 'kemer (en, yükseklik, derinlik)',
  duvar: 'tuğla duvar', zemin: 'ince zemin plakası (asfalt/toprak/çim için renk ver)', yol: 'x boyunca asfalt yol (en = uzunluk, derinlik = genişlik)', ray: 'x boyunca demiryolu rayı',
  merdiven: 'merdiven (en, yükseklik, derinlik)', tunel: 'z boyunca tünel kabuğu (en = çap, derinlik = uzunluk)', dag: 'tepe/dağ (en = taban çapı)', kaya: 'kaya',
  bina: 'pencereli bina (gece ışıkları yanar)', gokdelen: 'cam gökdelen', ev: 'çatılı ev', kule: 'kafes çelik kule', vinc: 'kule vinç (en = bom uzunluğu, yükseklik = kule)',
  direk: 'elektrik direği', lamba: 'sokak lambası', kablo: 'iki nokta arası kablo/halat/ip ("son":[x,y,z] ver)', kopru: 'x boyunca köprü (en = uzunluk, yükseklik = tabliye yüksekliği, derinlik = genişlik)',
  araba: 'otomobil (en = uzunluk ~4.3)', kamyon: 'kamyon (en = uzunluk ~8)', tren: 'tren vagonu (en = uzunluk)', otobus: 'otobüs', bisiklet: 'bisiklet',
  tekerlek: 'tekerlek, x-y düzleminde dik (en = çap, derinlik = genişlik)', cark: 'dönme dolap çarkı, x-y düzleminde dik, z ekseninde döner (en = çap, derinlik = genişlik; "kabin": sayı; "sadece": "iskelet"|"kabin")', disli: 'dişli çark, x-y düzleminde dik (en = çap, derinlik = kalınlık)', pervane: 'pervane/fan, x-y düzleminde (en = çap)',
  motor: 'motor bloğu (silindirli)', piston: 'piston (içinde inip çıkan kafa)', yay: 'helezon yay', tank: 'dik depo/tank', panel: 'güneş paneli', ayna: 'güneş santrali ayna tarlası (en = dış çap, derinlik = iç çap)', turbin: 'rüzgâr türbini (kendiliğinden döner)',
  roket: 'roket (yükseklik = boy)', ucak: 'uçak (en = uzunluk)', helikopter: 'helikopter (en = uzunluk)', gemi: 'gemi (en = uzunluk)', denizalti: 'denizaltı (en = uzunluk)', uydu: 'uydu', gezegen: 'gezegen (en = çap)',
  agac: 'ağaç', insan: 'basit insan figürü (yükseklik ~1.8)', ates: 'alev (canlı)', duman: 'duman (canlı)', su: 'su kütlesi (şeffaf mavi kutu; "yuksel" ile dolar)',
  ekran: 'parlayan ekran/panel', cit: 'x boyunca çit', koni_trafik: 'trafik konisi', varil: 'varil', kasa: 'ahşap kasa', yildiz: 'parlayan yıldız/enerji küresi'
};
const B = {
  kutu: (b, m) => { const mn = Math.min(b[0], b[1], b[2]); return mesh(mn > .08 ? new RoundedBoxGeometry(b[0], b[1], b[2], 2, Math.min(.6, mn * .06)) : new THREE.BoxGeometry(b[0], b[1], b[2]), m, 0, b[1] / 2, 0); },
  silindir: (b, m) => mesh(new THREE.CylinderGeometry(b[0] / 2, b[0] / 2, b[1], 36), m, 0, b[1] / 2, 0),
  kure: (b, m) => mesh(new THREE.SphereGeometry(b[0] / 2, 36, 24), m, 0, b[0] / 2, 0),
  koni: (b, m) => mesh(new THREE.ConeGeometry(b[0] / 2, b[1], 36), m, 0, b[1] / 2, 0),
  piramit: (b, m) => { const o = mesh(new THREE.ConeGeometry(b[0] * .7071, b[1], 4), m, 0, b[1] / 2, 0); o.rotation.y = Math.PI / 4; return o; },
  kubbe: (b, m) => mesh(new THREE.SphereGeometry(b[0] / 2, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2), m),
  halka: (b, m) => mesh(new THREE.TorusGeometry(b[0] / 2 - (b[2] || b[0] * .1) / 2, (b[2] || b[0] * .1) / 2, 16, 56), m, 0, b[0] / 2, 0),
  boru: (b, m) => { const r = (b[1] || 1) / 2, g = new THREE.Group(), o = mesh(new THREE.CylinderGeometry(r, r, b[0], 28, 1, true), m.clone()); o.material.side = THREE.DoubleSide; o.rotation.z = Math.PI / 2; o.position.y = r; g.add(o);
    for (const s of [-1, 1]) { const f = mesh(new THREE.TorusGeometry(r, r * .08, 8, 28), m); f.rotation.y = Math.PI / 2; f.position.set(s * b[0] / 2, r, 0); g.add(f); } return g; },
  kapsul: (b, m) => { if (b[0] > b[1] * 1.15) { const r = Math.min(b[1], b[2]) / 2, o = mesh(new THREE.CapsuleGeometry(r, Math.max(.01, b[0] - 2 * r), 8, 24), m, 0, r, 0); o.rotation.z = Math.PI / 2; return o; } // yatay kapsül (ör. jeneratör gövdesi)
    const r = Math.min(b[0], b[2]) / 2; return mesh(new THREE.CapsuleGeometry(r, Math.max(.01, b[1] - 2 * r), 8, 24), m, 0, b[1] / 2, 0); },
  kemer: (b, m) => { const R = b[0] / 2, H = Math.max(b[1], R), th = Math.max(.1, Math.min(b[0] * .16, R * .5)), s = new THREE.Shape();
    s.moveTo(-R, 0); s.lineTo(-R, H - R); s.absarc(0, H - R, R, Math.PI, 0, true); s.lineTo(R, 0); s.lineTo(R - th, 0); s.lineTo(R - th, H - R); s.absarc(0, H - R, R - th, 0, Math.PI, false); s.lineTo(-R + th, 0); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: b[2], bevelEnabled: false }); g.translate(0, 0, -b[2] / 2); return mesh(g, m); },
  duvar: (b, m, p) => { if (!p.malzeme) { m = mat('tugla', p.renk); } if (m.map) { m.map = m.map.clone(); m.map.repeat.set(b[0] / 4, b[1] / 2); m.map.needsUpdate = true; } return B.kutu(b, m); },
  zemin: (b, m) => mesh(new THREE.BoxGeometry(b[0], .06, b[2]), m, 0, .03, 0),
  yol: (b) => { const t = T('road', () => tex(256, 128, (g, w, h) => { g.fillStyle = '#3a3c40'; g.fillRect(0, 0, w, h); const r = rng(2); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(255,255,255,${r() * .06})`; g.fillRect(r() * w, r() * h, 2, 2); }
      g.fillStyle = '#e8e2c8'; g.fillRect(0, 6, w, 4); g.fillRect(0, h - 10, w, 4); g.fillStyle = '#f2d24b'; for (let x = 0; x < w; x += 64) g.fillRect(x, h / 2 - 3, 36, 6); })).clone();
    t.needsUpdate = true; t.repeat.set(b[0] / (b[2] * 2 || 8), 1); return mesh(new THREE.BoxGeometry(b[0], .08, b[2]), new THREE.MeshStandardMaterial({ map: t, roughness: .9 }), 0, .04, 0); },
  ray: (b) => { const g = new THREE.Group(), L = b[0], w = 1.435; for (const s of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(L, .15, .08), mat('celik'), 0, .26, s * w / 2));
    for (let x = -L / 2 + .3; x < L / 2; x += .65) g.add(mesh(new THREE.BoxGeometry(.24, .16, 2.4), mat('ahsap', '#6b4a2f'), x, .1, 0)); g.add(mesh(new THREE.BoxGeometry(L, .1, 3.2), mat('tas', '#7d7770'), 0, .02, 0)); return g; },
  merdiven: (b, m) => { const g = new THREE.Group(), n = Math.max(3, Math.round(b[1] / .18)); for (let i = 0; i < n; i++) g.add(mesh(new THREE.BoxGeometry(b[0], b[1] / n * (i + 1), b[2] / n), m, 0, b[1] / n * (i + 1) / 2, -b[2] / 2 + b[2] / n * (i + .5))); return g; },
  tunel: (b, m) => { const R = b[0] / 2, arch = new THREE.Group(), seg = 20, th = Math.max(.25, R * .12);
    for (let i = 0; i < seg; i++) { const am = Math.PI * (i + .5) / seg, pl = mesh(new THREE.BoxGeometry(2 * R * Math.sin(Math.PI / seg / 2) + .03, th, b[2]), m); pl.position.set(Math.cos(am) * R, Math.sin(am) * R, 0); pl.rotation.z = am - Math.PI / 2; arch.add(pl); }
    arch.add(mesh(new THREE.BoxGeometry(2 * R, .1, b[2]), mat('beton', '#5f6166'), 0, .05, 0)); return arch; },
  dag: (b, m, p) => { const r = b[0] / 2, hgt = b[1] || r * .8, g = new THREE.ConeGeometry(r, hgt, 28, 8), pos = g.attributes.position, rr = rng(p.id.length * 7 + 3);
    for (let i = 0; i < pos.count; i++) { const y = pos.getY(i); if (y < hgt / 2 - .01) { const f = 1 + (rr() - .5) * .25; pos.setX(i, pos.getX(i) * f); pos.setZ(i, pos.getZ(i) * f); pos.setY(i, y + (rr() - .5) * hgt * .06); } }
    g.computeVertexNormals(); return mesh(g, p.malzeme || p.renk ? m : mat('tas', '#6f7a52', { flatShading: true }), 0, hgt / 2, 0); },
  kaya: (b, m, p) => { const g = new THREE.IcosahedronGeometry(b[0] / 2, 1), pos = g.attributes.position, r = rng(p.id.length * 13 + 1); for (let i = 0; i < pos.count; i++) { const f = .78 + r() * .4; pos.setXYZ(i, pos.getX(i) * f, pos.getY(i) * f * .75, pos.getZ(i) * f); }
    g.computeVertexNormals(); return mesh(g, p.malzeme || p.renk ? m : mat('tas'), 0, b[0] * .3, 0); },
  bina: (b, m, p) => { const seed = p.id.length * 31 + Math.round(b[1]), day = windowTex(seed, false), lit = windowTex(seed, true), rx = Math.max(1, b[0] / 10), ry = Math.max(1, b[1] / 26);
    for (const t of [day, lit]) t.repeat.set(rx, ry); const base = col(p.renk || '#c9c4ba');
    const mm = new THREE.MeshStandardMaterial({ map: day, color: base, roughness: .8, emissive: 0xffffff, emissiveMap: lit, emissiveIntensity: 0 }); night.push([mm, 1.3]);
    const roof = new THREE.MeshStandardMaterial({ color: base.clone().multiplyScalar(.7), roughness: .9 });
    const o = mesh(new THREE.BoxGeometry(b[0], b[1], b[2]), [mm, mm, roof, roof, mm, mm], 0, b[1] / 2, 0); return grp(o, mesh(new THREE.BoxGeometry(b[0] * 1.02, .4, b[2] * 1.02), roof, 0, b[1] + .2, 0)); },
  gokdelen: (b, m, p) => { const g = new THREE.Group(), glass = new THREE.MeshStandardMaterial({ color: col(p.renk || '#5c86a8'), metalness: .85, roughness: .12, emissive: 0xffd98a, emissiveIntensity: 0 }); night.push([glass, .25]);
    g.add(mesh(new THREE.BoxGeometry(b[0], b[1], b[2]), glass, 0, b[1] / 2, 0)); const band = mat('metal', '#d7dde3'), n = Math.max(4, Math.round(b[1] / 4));
    for (let i = 1; i < n; i++) g.add(mesh(new THREE.BoxGeometry(b[0] * 1.01, .18, b[2] * 1.01), band, 0, b[1] / n * i, 0));
    g.add(mesh(new THREE.BoxGeometry(b[0] * .6, b[1] * .05, b[2] * .6), band, 0, b[1] * 1.025, 0), mesh(new THREE.CylinderGeometry(.08, .15, b[1] * .12, 6), band, 0, b[1] * 1.1, 0)); return g; },
  ev: (b, m, p) => { const [w, h, d] = b, g = new THREE.Group(), wall = p.malzeme ? m : mat('boya', p.renk || '#e9dfcc'); g.add(mesh(new THREE.BoxGeometry(w, h * .62, d), wall, 0, h * .31, 0));
    const roofG = new THREE.Group(); const prism = new THREE.Shape(); prism.moveTo(-d / 2 - .2, 0); prism.lineTo(d / 2 + .2, 0); prism.lineTo(0, h * .38); prism.closePath();
    const pg = new THREE.ExtrudeGeometry(prism, { depth: w * 1.08, bevelEnabled: false }); pg.translate(0, 0, -w * 1.08 / 2); const pm = mesh(pg, mat('boya', '#9b3b2c')); pm.rotation.y = Math.PI / 2; pm.position.y = h * .62; roofG.add(pm); g.add(roofG);
    const wm = new THREE.MeshStandardMaterial({ color: 0x2b3440, emissive: 0xffc56b, emissiveIntensity: 0, roughness: .3 }); night.push([wm, 2.2]);
    for (const x of [-w * .28, w * .28]) g.add(mesh(new THREE.BoxGeometry(w * .2, h * .16, .05), wm, x, h * .36, d / 2 + .02)); g.add(mesh(new THREE.BoxGeometry(w * .16, h * .3, .05), mat('ahsap', '#6e4a2c'), 0, h * .15, d / 2 + .02)); return g; },
  kule: (b, m, p) => { const g = new THREE.Group(), H = b[1], a = b[0] / 2, mm = p.malzeme ? m : mat('celik', p.renk || '#9aa3ab'), r = Math.max(.04, b[0] * .025), top = a * .3, L = (y) => lerp(a, top, y / H);
    const cs = [[1, 1], [1, -1], [-1, -1], [-1, 1]]; cs.forEach(([sx, sz]) => g.add(beam(V(sx * a, 0, sz * a), V(sx * top, H, sz * top), r * 1.6, mm)));
    const n = Math.max(4, Math.round(H / (a * 1.2))); for (let i = 0; i < n; i++) { const y0 = H * i / n, y1 = H * (i + 1) / n, l0 = L(y0), l1 = L(y1);
      for (let k = 0; k < 4; k++) { const [x0, z0] = cs[k], [x1, z1] = cs[(k + 1) % 4]; g.add(beam(V(x0 * l0, y0, z0 * l0), V(x1 * l1, y1, z1 * l1), r, mm), beam(V(x1 * l0, y0, z1 * l0), V(x0 * l1, y1, z0 * l1), r, mm), beam(V(x0 * l1, y1, z0 * l1), V(x1 * l1, y1, z1 * l1), r, mm)); } }
    return g; },
  vinc: (b, m, p) => { const g = new THREE.Group(), H = b[1] || 30, J = b[0] || 25, y = p.malzeme ? m : mat('boya', p.renk || '#f2b705'), s = Math.max(1.2, H * .05);
    const mast = B.kule([s, H, s], y, { id: 'mast', malzeme: 'boya', renk: p.renk || '#f2b705' }); g.add(mast);
    const top = new THREE.Group(); top.position.y = H; g.add(top); top.add(mesh(new THREE.BoxGeometry(J, s * .7, s * .7), y, J / 2, s * .35, 0), mesh(new THREE.BoxGeometry(J * .3, s * .6, s * .7), y, -J * .15, s * .3, 0));
    top.add(mesh(new THREE.BoxGeometry(s * 1.4, s * 1.6, s * 1.4), mat('beton'), -J * .26, -s * .3, 0), mesh(new THREE.BoxGeometry(s * 1.2, s, s * 1.2), mat('cam', '#cfe8ff'), s * .2, -s * .6, s * .6));
    top.add(beam(V(0, s * .7, 0), V(0, s * 3, 0), s * .08, y), beam(V(0, s * 3, 0), V(J * .9, s * .7, 0), s * .03, mat('celik')), beam(V(0, s * 3, 0), V(-J * .3, s * .6, 0), s * .03, mat('celik')));
    const hk = J * .7; top.add(beam(V(hk, 0, 0), V(hk, -H * .55, 0), .03, mat('celik')), mesh(new THREE.BoxGeometry(.5, .6, .5), mat('boya', '#d23b2e'), hk, -H * .55, 0)); return g; },
  direk: (b, m, p) => { const H = b[1] || 9, mm = p.malzeme ? m : mat('ahsap', p.renk || '#5d4330'); return grp(mesh(new THREE.CylinderGeometry(.13, .18, H, 8), mm, 0, H / 2, 0), mesh(new THREE.BoxGeometry(2, .14, .14), mm, 0, H - .5, 0),
    ...[-.8, 0, .8].map(x => mesh(new THREE.CylinderGeometry(.06, .06, .22, 6), mat('boya', '#e8e8e8'), x, H - .32, 0))); },
  lamba: (b, m, p) => { const H = b[1] || 5, lm = new THREE.MeshStandardMaterial({ color: 0x555555, emissive: 0xfff0b0, emissiveIntensity: .2 }); night.push([lm, 3.5]);
    return grp(mesh(new THREE.CylinderGeometry(.07, .1, H, 8), mat('celik', '#4a4f55'), 0, H / 2, 0), mesh(new THREE.BoxGeometry(.9, .08, .1), mat('celik', '#4a4f55'), .4, H, 0), mesh(new THREE.BoxGeometry(.4, .14, .26), lm, .8, H - .08, 0)); },
  kablo: (b, m, p, rel) => { const a = V(0, 0, 0), e = rel || V(b[0], 0, 0), d = e.clone(), L = Math.max(d.length(), .01), r = Math.max(.03, (b[1] && (b[1] < 1 || b[1] > 1.5) ? b[1] : .06) / 2, L * .006); // uzun kablo uzaktan da görünsün
    const o = mesh(new THREE.CylinderGeometry(r, r, L, 8), p.malzeme || p.renk ? m : mat('karbon')); o.geometry.translate(0, L / 2, 0); o.quaternion.setFromUnitVectors(UP, d.normalize()); const g = grp(o);
    g.userData.draw = k => { o.scale.set(1, Math.max(.001, k), 1); }; return g; },
  kopru: (b, m, p) => { const [L, H, W] = [b[0], b[1] || 6, b[2] || 8], g = new THREE.Group(), mm = p.malzeme ? m : mat('beton'), n = Math.max(2, Math.round(L / 25));
    g.add(mesh(new THREE.BoxGeometry(L, .9, W), mm, 0, H, 0)); for (let i = 0; i <= n; i++) { const x = -L / 2 + L * i / n; g.add(mesh(new THREE.BoxGeometry(1.4, H, W * .5), mm, x, H / 2, 0)); }
    for (const s of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(L, .8, .15), mat('celik', '#c9ced3'), 0, H + .85, s * W / 2)); g.add(mesh(new THREE.BoxGeometry(L, .02, W * .8), mat('boya', '#3a3c40'), 0, H + .46, 0)); return g; },
  araba: (b, m, p) => { const L = b[0] || 4.3, W = b[2] || L * .43, r = L * .085, g = new THREE.Group(), body = p.malzeme ? m : mat('boya', p.renk || '#c8312b', { metalness: .55, roughness: .3 });
    const s = new THREE.Shape(); s.moveTo(-L / 2, r * .7); s.lineTo(-L / 2, r * 2.3); s.lineTo(-L * .2, r * 2.5); s.lineTo(-L * .08, r * 3.8); s.lineTo(L * .2, r * 3.8); s.lineTo(L * .32, r * 2.5); s.lineTo(L / 2, r * 2.2); s.lineTo(L / 2, r * .7); s.closePath();
    const eg = new THREE.ExtrudeGeometry(s, { depth: W, bevelEnabled: true, bevelSize: r * .25, bevelThickness: r * .25, bevelSegments: 3 }); eg.translate(0, 0, -W / 2); g.add(mesh(eg, body));
    g.add(mesh(new THREE.BoxGeometry(L * .27, r * 1.15, W * 1.06), mat('cam', '#253545', { opacity: .75 }), L * .06, r * 3.1, 0));
    const wh = []; for (const x of [-L * .3, L * .3]) for (const z of [-W / 2, W / 2]) { const w = wheel(r, r * .7); w.position.set(x, r, z); g.add(w); wh.push(w); }
    const hl = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff3c0, emissiveIntensity: .3 }); night.push([hl, 3]); for (const z of [-W * .33, W * .33]) g.add(mesh(new THREE.BoxGeometry(.06, r * .35, r * .8), hl, L / 2 + r * .2, r * 1.8, z));
    g.userData.wheels = { list: wh, r }; return g; },
  kamyon: (b, m, p) => { const L = b[0] || 8, W = b[2] || 2.5, r = .5, g = new THREE.Group(); g.add(mesh(new THREE.BoxGeometry(L * .25, 2.6, W), p.malzeme ? m : mat('boya', p.renk || '#2b6cb0', { metalness: .4, roughness: .35 }), L * .37, r + 1.4, 0));
    g.add(mesh(new THREE.BoxGeometry(.05, 1, W * .85), mat('cam', '#253545', { opacity: .8 }), L * .5 + .01, r + 2, 0), mesh(new THREE.BoxGeometry(L * .72, 3, W), mat('boya', '#e8e8e8'), -L * .13, r + 1.7, 0), mesh(new THREE.BoxGeometry(L, .3, W * .9), mat('celik'), 0, r + .1, 0));
    const wh = []; for (const x of [L * .38, -L * .1, -L * .35]) for (const z of [-W / 2, W / 2]) { const w = wheel(r, .4); w.position.set(x, r, z); g.add(w); wh.push(w); } g.userData.wheels = { list: wh, r }; return g; },
  otobus: (b, m, p) => { const L = b[0] || 11, W = 2.5, r = .5, g = new THREE.Group(); g.add(mesh(new THREE.BoxGeometry(L, 2.8, W), p.malzeme ? m : mat('boya', p.renk || '#e0a21b', { roughness: .4 }), 0, r + 1.5, 0));
    g.add(mesh(new THREE.BoxGeometry(L * .92, .9, W * 1.01), mat('cam', '#253545', { opacity: .8 }), 0, r + 2.2, 0)); const wh = []; for (const x of [L * .33, -L * .33]) for (const z of [-W / 2, W / 2]) { const w = wheel(r, .4); w.position.set(x, r, z); g.add(w); wh.push(w); }
    g.userData.wheels = { list: wh, r }; return g; },
  tren: (b, m, p) => { const L = b[0] || 14, W = 3, g = new THREE.Group(); g.add(mesh(new THREE.BoxGeometry(L, 3.2, W), p.malzeme ? m : mat('boya', p.renk || '#d9d9d9', { metalness: .4, roughness: .35 }), 0, 2.4, 0));
    g.add(mesh(new THREE.BoxGeometry(L * .9, .8, W * 1.01), mat('cam', '#1f2a36', { opacity: .85 }), 0, 3, 0), mesh(new THREE.BoxGeometry(L, .35, W * 1.02), mat('boya', '#c62f2f'), 0, 1.6, 0));
    const wh = []; for (const x of [-L * .38, -L * .3, L * .3, L * .38]) for (const z of [-.72, .72]) { const w = wheel(.42, .15, mat('celik')); w.position.set(x, .7, z); g.add(w); wh.push(w); } g.userData.wheels = { list: wh, r: .42 }; return g; },
  bisiklet: (b, m, p) => { const L = b[0] || 1.8, r = L * .19, g = new THREE.Group(), f = p.malzeme ? m : mat('boya', p.renk || '#1f7ae0', { metalness: .5 }), wh = [];
    for (const x of [-L * .3, L * .3]) { const w = new THREE.Group(), t = mesh(new THREE.TorusGeometry(r, r * .08, 8, 32), mat('lastik')); w.add(t); for (let i = 0; i < 8; i++) w.add(beam(V(0, 0, 0), V(Math.cos(i * .785) * r, Math.sin(i * .785) * r, 0), .008, mat('celik'))); w.position.set(x, r, 0); g.add(w); wh.push(w); }
    const pd = V(0, r, 0), seat = V(-L * .08, r * 2.3, 0), head = V(L * .2, r * 2.5, 0); g.add(beam(V(-L * .3, r, 0), pd, .025, f), beam(pd, seat, .025, f), beam(seat, head, .025, f), beam(pd, head, .025, f), beam(head, V(L * .3, r, 0), .025, f), beam(V(-L * .3, r, 0), seat, .02, f));
    g.add(mesh(new THREE.BoxGeometry(.25, .05, .1), mat('lastik'), seat.x, seat.y + .05, 0), mesh(new THREE.BoxGeometry(.05, .05, .5), mat('celik'), head.x, head.y + .08, 0)); g.userData.wheels = { list: wh, r }; return g; },
  tekerlek: (b, m, p) => { const g = wheel(b[0] / 2, b[2] || b[0] * .3, p.malzeme || p.renk ? m : null); g.position.y = b[0] / 2; return grp(g); },
  // dönme dolap çarkı: göbek y = R + kabin boyu; görünmez dengeleyiciler kutuyu göbeğe ortalar (dönüş ekseni göbekte kalır)
  // sadece: 'iskelet' (kabinsiz) | 'kabin' (yalnız kabinler); 'ciz' girişi dilim dilim kurar; kabinler dönerken dik asılı kalır
  cark: (b, m, p) => { const R = b[0] / 2, W = b[2] || R * .16, n = clamp(Math.round(p.kabin || 24), 8, 48), rr = Math.max(.12, R * .014), cr = Math.min(R * Math.PI / n * .55, W * .45), ch = cr * 2.4, hy = R + ch * 1.4;
    const g = new THREE.Group(), w = new THREE.Group(); w.position.y = hy; g.add(w); const st = p.malzeme || p.renk ? m : mat('boya', '#f1f1ee'), cel = mat('celik', '#a7afb7'), segs = [], hang = [];
    const inv = new THREE.MeshBasicMaterial({ visible: false }); for (const [x, y] of [[0, -hy], [0, hy], [-R - cr * 2, 0], [R + cr * 2, 0]]) w.add(new THREE.Mesh(new THREE.BoxGeometry(.01, .01, .01), inv).translateX(x).translateY(y));
    const P = (a, r, z) => V(Math.cos(a) * r, Math.sin(a) * r, z), da = Math.PI * 2 / n, kab = ['#d64541', '#f2b134', '#3a87c8', '#4caf7a', '#9b59b6', '#ef7d32'];
    const lm = new THREE.MeshStandardMaterial({ color: 0xfff6d8, emissive: 0xffd27a, emissiveIntensity: 0, roughness: .4 }); night.push([lm, 2.6]);
    if (p.sadece !== 'kabin') { const hub = mesh(new THREE.CylinderGeometry(R * .07, R * .07, W * 1.6, 24), cel); hub.rotation.x = Math.PI / 2; w.add(hub); }
    for (let i = 0; i < n; i++) { const a = i * da, s = new THREE.Group(); w.add(s); segs.push(s);
      if (p.sadece !== 'kabin') { for (const z of [-W / 2, W / 2]) { const t1 = mesh(new THREE.TorusGeometry(R, rr * 1.7, 8, 12, da + .002), st), t2 = mesh(new THREE.TorusGeometry(R * .9, rr, 8, 12, da + .002), st); t1.rotation.z = t2.rotation.z = a; t1.position.z = t2.position.z = z; s.add(t1, t2);
          s.add(beam(P(a, R * .9, z), P(a + da / 2, R, z), rr * .7, st), beam(P(a + da / 2, R, z), P(a + da, R * .9, z), rr * .7, st), beam(V(0, 0, z * 1.6), P(a, R * .9, z), rr * .55, cel), beam(V(0, 0, z * 1.6), P(a + da / 2, R, z * .96), rr * .4, cel)); }
        s.add(beam(P(a, R, -W / 2), P(a, R, W / 2), rr, st), beam(P(a + da / 2, R * .9, -W / 2), P(a + da / 2, R * .9, W / 2), rr * .8, st));
        const bulb = mesh(new THREE.SphereGeometry(rr * 2.2, 8, 6), lm); bulb.position.copy(P(a + da / 2, R + rr * 2, W / 2 + rr)); s.add(bulb); }
      if (p.sadece !== 'iskelet') { const h = new THREE.Group(); h.position.copy(P(a, R, 0)); s.add(h); hang.push(h); const km = mat('boya', kab[i % kab.length]);
        h.add(beam(V(0, 0, -W * .5), V(0, 0, W * .5), rr * .9, cel), beam(V(0, 0, 0), V(0, -ch * .3, 0), rr * .8, cel));
        const body = mesh(new THREE.CapsuleGeometry(cr, ch - cr * 2, 6, 16), km, 0, -ch * .3 - ch / 2, 0), glass = mesh(new THREE.CylinderGeometry(cr * 1.03, cr * 1.03, ch * .32, 16), mat('cam', '#bfe3ff'), 0, -ch * .3 - ch * .42, 0);
        h.add(body, glass, mesh(new THREE.ConeGeometry(cr * .75, ch * .22, 16), km, 0, -ch * .3 + ch * .02, 0)); } }
    g.userData.draw = k => { const c = k >= 1 ? n : Math.floor(k * n); segs.forEach((s, i) => { s.visible = i < c; }); };
    g.userData.auto = () => { const pv = g.parent?.parent, a = pv ? pv.rotation.z : 0; for (const h of hang) h.rotation.z = -a; }; return g; },
  disli: (b, m, p) => { const r = b[0] / 2, d = b[2] || r * .3, n = clamp(Math.round(r * 14), 10, 40), s = new THREE.Shape(), r0 = r * .86;
    for (let i = 0; i < n * 4; i++) { const a = i / (n * 4) * Math.PI * 2, rr = [r0, r, r, r0][i % 4]; i ? s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } s.closePath();
    const hole = new THREE.Path(); hole.absarc(0, 0, r * .2, 0, Math.PI * 2, true); s.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: d * .06, bevelThickness: d * .06, bevelSegments: 1 }); g.translate(0, 0, -d / 2); return mesh(g, p.malzeme || p.renk ? m : mat('celik'), 0, r, 0); },
  pervane: (b, m, p) => { const r = b[0] / 2, g = new THREE.Group(), mm = p.malzeme || p.renk ? m : mat('metal'); g.add(mesh(new THREE.SphereGeometry(r * .14, 16, 12), mm));
    for (let i = 0; i < 3; i++) { const bl = mesh(new THREE.BoxGeometry(r * .22, r * .9, r * .03), mm, 0, r * .55, 0), h = new THREE.Group(); bl.rotation.y = .4; h.add(bl); h.rotation.z = i * Math.PI * 2 / 3; g.add(h); } g.position.y = r; return grp(g); },
  motor: (b, m, p) => { const [w, h, d] = [b[0] || 1.2, b[1] || .9, b[2] || .7], g = new THREE.Group(), mm = p.malzeme || p.renk ? m : mat('metal', '#8b939c'); g.add(mesh(new THREE.BoxGeometry(w, h * .6, d), mm, 0, h * .3, 0));
    for (let i = 0; i < 4; i++) g.add(mesh(new THREE.CylinderGeometry(d * .2, d * .2, h * .35, 20), mat('celik', '#6d757d'), -w * .36 + i * w * .24, h * .78, 0)); g.add(mesh(new THREE.BoxGeometry(w * 1.02, h * .08, d * .7), mat('boya', '#c23b2e'), 0, h * .99, 0));
    const pul = mesh(new THREE.CylinderGeometry(h * .2, h * .2, .08, 24), mat('celik')); pul.rotation.z = Math.PI / 2; pul.position.set(w / 2 + .05, h * .25, 0); g.add(pul); return g; },
  piston: (b, m, p) => { const r = (b[0] || .4) / 2, H = b[1] || 1, g = new THREE.Group(), c = mesh(new THREE.CylinderGeometry(r, r, H, 28, 1, true), mat('cam', '#cfe6ff')); c.position.y = H / 2; g.add(c);
    const head = new THREE.Group(); head.add(mesh(new THREE.CylinderGeometry(r * .95, r * .95, H * .2, 28), p.malzeme || p.renk ? m : mat('metal'), 0, 0, 0), beam(V(0, 0, 0), V(0, -H * .6, 0), r * .2, mat('celik'))); head.position.y = H * .55; g.add(head);
    g.userData.cyc = (t, on) => { head.position.y = H * (.55 + (on ? .3 * Math.sin(t * 9) : 0)); }; return g; },
  yay: (b, m, p) => { const r = (b[0] || .5) / 2, H = b[1] || 1, pts = []; for (let i = 0; i <= 160; i++) { const a = i / 160 * Math.PI * 2 * 7; pts.push(V(Math.cos(a) * r, i / 160 * H, Math.sin(a) * r)); }
    return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 320, r * .08, 8), p.malzeme || p.renk ? m : mat('celik')); },
  tank: (b, m, p) => { const r = b[0] / 2, H = b[1] || b[0] * 1.5, mm = p.malzeme || p.renk ? m : mat('metal', '#d7dbdf'); return grp(mesh(new THREE.CylinderGeometry(r, r, H, 36), mm, 0, H / 2, 0), mesh(new THREE.SphereGeometry(r, 36, 12, 0, Math.PI * 2, 0, Math.PI / 2), mm, 0, H, 0)); },
  panel: (b, m, p) => { const w = b[0] || 2, d = b[2] || 1.2, t = T('pv', () => tex(128, 128, (g, W, H) => { g.fillStyle = '#16264a'; g.fillRect(0, 0, W, H); g.strokeStyle = '#8aa0c8'; g.lineWidth = 2; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 16, 0); g.lineTo(i * 16, H); g.stroke(); g.beginPath(); g.moveTo(0, i * 16); g.lineTo(W, i * 16); g.stroke(); } }));
    const pl = mesh(new THREE.BoxGeometry(w, .06, d), new THREE.MeshStandardMaterial({ map: t, metalness: .5, roughness: .25 })); pl.rotation.x = -.5; pl.position.y = (b[1] || 1.2); return grp(pl, mesh(new THREE.CylinderGeometry(.05, .05, b[1] || 1.2, 6), mat('celik'), 0, (b[1] || 1.2) / 2, 0)); },
  ayna: (b, m, p) => { // güneş kulesi santrali için ayna (heliostat) tarlası: merkezdeki kuleye dönük halkalar. en = dış çap, yükseklik = ayak boyu, derinlik = iç çap
    const R1 = b[0] / 2, R0 = Math.max(10, (b[2] || 0) / 2), hp = b[1] || 4, w = 9, d = 6, gap = 13, g = new THREE.Group(), pos = [];
    for (let r = R0; r <= R1; r += gap) { const n = Math.max(6, Math.floor(2 * Math.PI * r / gap)), o = (r / gap) % 2 * .5; for (let i = 0; i < n; i++) { const a = (i + o) / n * Math.PI * 2; pos.push([Math.cos(a) * r, Math.sin(a) * r]); } }
    const mm = new THREE.MeshStandardMaterial({ color: col(p.renk || '#d6e8f5', '#d6e8f5'), metalness: .92, roughness: .07 }), pm = mat('celik', '#7d858e');
    const mi = new THREE.InstancedMesh(new THREE.BoxGeometry(w, .14, d), mm, pos.length), pi = new THREE.InstancedMesh(new THREE.CylinderGeometry(.25, .3, hp, 6), pm, pos.length);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S1 = V(1, 1, 1);
    pos.forEach(([x, z], i) => { const L = Math.hypot(x, z) || 1, nrm = V(-x / L * .7, 1, -z / L * .7).normalize(), side = V(-z / L, 0, x / L);
      Q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, nrm, side.clone().cross(nrm).normalize()));
      mi.setMatrixAt(i, M.compose(V(x, hp, z), Q, S1)); pi.setMatrixAt(i, M.compose(V(x, hp / 2, z), new THREE.Quaternion(), S1)); });
    mi.castShadow = pi.castShadow = true; mi.receiveShadow = true; g.add(mi, pi); g.userData.adet = pos.length; return g; },
  turbin: (b, m, p) => { const H = b[1] || 30, L = H * .45, g = new THREE.Group(), wm = mat('boya', p.renk || '#f2f4f5'); g.add(mesh(new THREE.CylinderGeometry(H * .018, H * .035, H, 16), wm, 0, H / 2, 0), mesh(new THREE.BoxGeometry(H * .06, H * .05, H * .12), wm, 0, H, -H * .02));
    const rot = new THREE.Group(); rot.position.set(0, H, H * .05); for (let i = 0; i < 3; i++) { const bl = mesh(new THREE.BoxGeometry(H * .03, L, H * .008), wm, 0, L / 2, 0), h = new THREE.Group(); h.add(bl); h.rotation.z = i * Math.PI * 2 / 3; rot.add(h); }
    rot.add(mesh(new THREE.SphereGeometry(H * .025, 12, 10), wm)); g.add(rot); g.userData.auto = t => { rot.rotation.z = t * 1.4; }; return g; },
  roket: (b, m, p) => { const H = b[1] || 20, r = (b[0] && b[0] < H ? b[0] : H * .12) / 2, g = new THREE.Group(), mm = p.malzeme || p.renk ? m : mat('boya', '#f1f2f4', { metalness: .3, roughness: .35 });
    g.add(mesh(new THREE.CylinderGeometry(r, r, H * .72, 32), mm, 0, H * .08 + H * .36, 0), mesh(new THREE.ConeGeometry(r, H * .2, 32), mat('boya', '#2c2f36'), 0, H * .8 + H * .1, 0), mesh(new THREE.CylinderGeometry(r * 1.01, r * 1.01, H * .04, 32), mat('boya', '#2c2f36'), 0, H * .5, 0));
    g.add(mesh(new THREE.ConeGeometry(r * .7, H * .08, 24, 1, true), mat('celik', '#54585e'), 0, H * .04, 0)); for (let i = 0; i < 4; i++) { const f = mesh(new THREE.BoxGeometry(r * .08, H * .14, r * 1.2), mat('boya', '#2c2f36')), h = new THREE.Group(); f.position.set(0, H * .15, r * 1.1); h.add(f); h.rotation.y = i * Math.PI / 2; g.add(h); } return g; },
  ucak: (b, m, p) => { const L = b[0] || 30, r = L * .055, g = new THREE.Group(), mm = p.malzeme || p.renk ? m : mat('boya', '#f3f4f6', { metalness: .3, roughness: .35 });
    const f = mesh(new THREE.CapsuleGeometry(r, L - 2 * r, 8, 24), mm); f.rotation.z = Math.PI / 2; f.position.y = r * 1.6; g.add(f); g.add(mesh(new THREE.BoxGeometry(L * .18, r * .2, L * .95), mm, -L * .02, r * 1.3, 0), mesh(new THREE.BoxGeometry(L * .1, r * .15, L * .32), mm, -L * .44, r * 1.9, 0), mesh(new THREE.BoxGeometry(L * .12, L * .14, r * .15), mat('boya', p.renk || '#1d5fb8'), -L * .44, r * 1.6 + L * .07, 0));
    for (const z of [-L * .22, L * .22]) { const e = mesh(new THREE.CylinderGeometry(r * .45, r * .45, L * .12, 18), mat('metal')); e.rotation.z = Math.PI / 2; e.position.set(L * .02, r * .9, z); g.add(e); }
    g.add(mesh(new THREE.BoxGeometry(L * .06, r * .5, r * 1.6), mat('cam', '#223', { opacity: .85 }), L * .43, r * 2, 0)); return g; },
  helikopter: (b, m, p) => { const L = b[0] || 12, g = new THREE.Group(), mm = p.malzeme || p.renk ? m : mat('boya', '#c4382c', { roughness: .35 }); g.add(mesh(new THREE.SphereGeometry(L * .15, 24, 16), mm, L * .15, L * .2, 0)); g.children[0].scale.set(1.4, 1, 1);
    g.add(beam(V(0, L * .22, 0), V(-L * .55, L * .26, 0), L * .03, mm), mesh(new THREE.BoxGeometry(L * .02, L * .12, L * .02), mm, -L * .55, L * .3, 0), mesh(new THREE.SphereGeometry(L * .1, 16, 12), mat('cam', '#223', { opacity: .8 }), L * .27, L * .23, 0));
    for (const z of [-L * .1, L * .1]) g.add(mesh(new THREE.BoxGeometry(L * .5, .08, .08), mat('celik'), L * .1, .04, z)); const rot = new THREE.Group(); rot.position.set(L * .15, L * .38, 0);
    for (let i = 0; i < 4; i++) { const hb = new THREE.Group(); hb.add(mesh(new THREE.BoxGeometry(L * .6, .04, L * .04), mat('karbon'), L * .3, 0, 0)); hb.rotation.y = i * Math.PI / 2; rot.add(hb); }
    g.add(rot); g.userData.auto = t => { rot.rotation.y = t * 9; }; return g; },
  gemi: (b, m, p) => { const L = b[0] || 40, W = b[2] || L * .16, H = b[1] || L * .12, g = new THREE.Group(), s = new THREE.Shape();
    s.moveTo(-L / 2, -W / 2); s.lineTo(L * .3, -W / 2); s.quadraticCurveTo(L / 2, -W * .3, L / 2, 0); s.quadraticCurveTo(L / 2, W * .3, L * .3, W / 2); s.lineTo(-L / 2, W / 2); s.closePath();
    const hull = new THREE.ExtrudeGeometry(s, { depth: H * .55, bevelEnabled: false }); hull.rotateX(-Math.PI / 2); const hm = mesh(hull, p.malzeme || p.renk ? m : mat('boya', '#1f3550', { roughness: .5 })); g.add(hm);
    const red = new THREE.ExtrudeGeometry(s, { depth: H * .18, bevelEnabled: false }); red.rotateX(-Math.PI / 2); const rm = mesh(red, mat('boya', '#a8322a')); rm.scale.set(.995, 1, .995); rm.position.y = -.01; g.add(rm);
    g.add(mesh(new THREE.BoxGeometry(L * .18, H * .5, W * .7), mat('boya', '#eef0f2'), -L * .3, H * .8, 0), mesh(new THREE.CylinderGeometry(W * .09, W * .1, H * .5, 16), mat('boya', '#c43a2f'), -L * .36, H * 1.25, 0));
    for (let i = 0; i < 4; i++) g.add(mesh(new THREE.BoxGeometry(L * .1, H * .25, W * .8), mat('boya', ['#c8553d', '#3d7cc8', '#e0b23a', '#4f9a5b'][i]), -L * .1 + i * L * .11, H * .67, 0)); return g; },
  denizalti: (b, m, p) => { const L = b[0] || 20, r = L * .08, g = new THREE.Group(), mm = p.malzeme || p.renk ? m : mat('boya', '#2d3238', { metalness: .4, roughness: .45 }); const f = mesh(new THREE.CapsuleGeometry(r, L - 2 * r, 8, 24), mm); f.rotation.z = Math.PI / 2; f.position.y = r; g.add(f);
    g.add(mesh(new THREE.BoxGeometry(L * .12, r * 1.1, r * .5), mm, L * .1, r * 2.3, 0), mesh(new THREE.BoxGeometry(L * .05, r * 1.2, r * .05), mm, -L * .46, r, 0), mesh(new THREE.BoxGeometry(L * .05, r * .05, r * 1.6), mm, -L * .46, r, 0)); return g; },
  uydu: (b, m, p) => { const s = b[0] || 3, g = new THREE.Group(); g.add(mesh(new THREE.BoxGeometry(s * .4, s * .4, s * .4), mat('altin'), 0, s * .4, 0));     for (const x of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(s * .9, s * .02, s * .35), new THREE.MeshStandardMaterial({ color: 0x1b2f63, metalness: .6, roughness: .25 }), x * s * .7, s * .4, 0), beam(V(x * s * .2, s * .4, 0), V(x * s * .25, s * .4, 0), s * .02, mat('celik')));
    g.add(mesh(new THREE.SphereGeometry(s * .2, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2.4), mat('boya', '#eeeeee'), 0, s * .62, 0)); return g; },
  gezegen: (b, m, p) => { const t = tex(256, 128, (g, w, h) => { const r = rng(p.id.length * 5 + 2), base = col(p.renk || '#c98b5a'); for (let y = 0; y < h; y++) { const k = .75 + .25 * Math.sin(y * .18 + r() * .5) + (r() - .5) * .08; g.fillStyle = '#' + base.clone().multiplyScalar(k).getHexString(); g.fillRect(0, y, w, 1); } }, 1, 1);
    return mesh(new THREE.SphereGeometry(b[0] / 2, 48, 32), new THREE.MeshStandardMaterial({ map: t, roughness: .9 }), 0, b[0] / 2, 0); },
  agac: (b, m, p) => { const H = b[1] || 6, g = new THREE.Group(), sd = hash(Math.round(H * 31), (p.poz?.[0] | 0) * 7 + (p.poz?.[2] | 0)); // 23 Ara: oyuncak gibi duran tek küre yerine dallı gövde + düzensiz yaprak kümeleri
    g.add(mesh(new THREE.CylinderGeometry(H * .035, H * .065, H * .55, 12), mat('ahsap', '#5a3d27'), 0, H * .275, 0));
    for (let i = 0; i < 3; i++) { const a = sd * 6 + i * 2.1, br = mesh(new THREE.CylinderGeometry(H * .012, H * .022, H * .26, 7), mat('ahsap', '#5a3d27'), Math.cos(a) * H * .07, H * (.5 + i * .06), Math.sin(a) * H * .07); br.rotation.set(Math.sin(a) * .7, 0, -Math.cos(a) * .7); g.add(br); }
    const base = new THREE.Color(p.renk || '#3f7a35');
    for (let i = 0; i < 9; i++) { const a = i * 2.4 + sd * 5, rr = i ? H * (.1 + .08 * hash(i, sd * 9)) : 0, y = H * (.62 + .2 * hash(i, 3) + (i ? 0 : .06)), r = H * (i ? .13 + .07 * hash(i, 5) : .22);
      const c = base.clone().offsetHSL((hash(i, 7) - .5) * .04, 0, (hash(i, 11) - .5) * .1), geo = new THREE.IcosahedronGeometry(r, 2), pa = geo.attributes.position;
      for (let v = 0; v < pa.count; v++) { const k = 1 + (hash(v, i + 13) - .5) * .22; pa.setXYZ(v, pa.getX(v) * k, pa.getY(v) * k * .85, pa.getZ(v) * k); } geo.computeVertexNormals();
      g.add(mesh(geo, mat('bitki', '#' + c.getHexString()), Math.cos(a) * rr, y, Math.sin(a) * rr)); } return g; },
  insan: (b, m, p) => { const H = b[1] || 1.8, g = new THREE.Group(), sk = mat('et'), sh = mat('boya', p.renk || '#2f6db5'), pa = mat('boya', '#2b2f3a');
    for (const z of [-.09, .09]) g.add(mesh(new THREE.CapsuleGeometry(H * .045, H * .38, 4, 8), pa, 0, H * .24, z * H / 1.8));
    g.add(mesh(new THREE.CapsuleGeometry(H * .1, H * .22, 4, 12), sh, 0, H * .62, 0), mesh(new THREE.SphereGeometry(H * .07, 16, 12), sk, 0, H * .9, 0));
    for (const z of [-.2, .2]) { const a = mesh(new THREE.CapsuleGeometry(H * .035, H * .3, 4, 8), sh, 0, H * .6, z * H / 1.8); a.rotation.x = z > 0 ? -.15 : .15; g.add(a); }
    g.add(mesh(new THREE.SphereGeometry(H * .075, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat('boya', '#f2b705'), 0, H * .93, 0)); return g; },
  ates: (b) => { const s = b[0] || 1, g = new THREE.Group(), cones = []; for (let i = 0; i < 7; i++) { const c = mesh(new THREE.ConeGeometry(s * (.18 + hash(i) * .14), s * (.6 + hash(i, 2) * .7), 10), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xff7a1a : 0xffc23a, transparent: true, opacity: .85 }));
      c.castShadow = false; c.position.set((hash(i, 3) - .5) * s * .5, 0, (hash(i, 4) - .5) * s * .5); g.add(c); cones.push(c); }
    const L = new THREE.PointLight(0xff8a3a, 6, s * 12, 1.6); L.position.y = s * .6; g.add(L);
    g.userData.auto = t => cones.forEach((c, i) => { const k = .75 + .35 * Math.sin(t * (9 + i) + i * 2); c.scale.set(1, k, 1); c.position.y = c.geometry.parameters.height * k / 2; L.intensity = 5 + Math.sin(t * 13) * 1.5; }); return g; },
  duman: (b, m, p = {}) => { const s = b[0] || 2, g = new THREE.Group(), puffs = []; const sm = new THREE.MeshStandardMaterial({ color: p.renk ? col(p.renk) : 0x9a9a9a, transparent: true, opacity: .5, roughness: 1, depthWrite: false });
    for (let i = 0; i < 12; i++) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(s * .25, 1), sm.clone()); g.add(c); puffs.push(c); }
    g.userData.auto = t => puffs.forEach((c, i) => { const ph = (t * .25 + i / puffs.length) % 1; c.position.set((hash(i) - .5) * s * .6 + ph * s * .6, ph * s * 3, (hash(i, 7) - .5) * s * .6); c.scale.setScalar(.5 + ph * 2); c.material.opacity = .55 * (1 - ph); }); return g; },
  su: (b, m, p) => { const mm = mat('su', p.renk); if (mm.map) { mm.map = mm.map.clone(); mm.map.needsUpdate = true; } const o = mesh(new THREE.BoxGeometry(b[0], b[1], b[2]), mm, 0, b[1] / 2, 0); o.castShadow = false; const g = grp(o); g.userData.auto = t => { if (mm.map) mm.map.offset.set(t * .03, t * .05); }; return g; },
  ekran: (b, m, p) => { const em = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: col(p.renk || '#41d3c9'), emissiveIntensity: 1.6 }); return grp(mesh(new THREE.BoxGeometry(b[0], b[1], .08), mat('karbon'), 0, b[1] / 2, 0), mesh(new THREE.BoxGeometry(b[0] * .92, b[1] * .88, .02), em, 0, b[1] / 2, .05)); },
  cit: (b, m, p) => { const L = b[0] || 10, H = b[1] || 1.2, g = new THREE.Group(), mm = p.malzeme || p.renk ? m : mat('ahsap', '#8a6a48'); for (let x = -L / 2; x <= L / 2 + .01; x += 1.5) g.add(mesh(new THREE.BoxGeometry(.1, H, .1), mm, x, H / 2, 0));
    for (const y of [H * .35, H * .8]) g.add(mesh(new THREE.BoxGeometry(L, .08, .05), mm, 0, y, 0)); return g; },
  koni_trafik: (b) => grp(mesh(new THREE.ConeGeometry(.2, .7, 16), mat('plastik', '#ff6a13'), 0, .38, 0), mesh(new THREE.BoxGeometry(.45, .04, .45), mat('plastik', '#222'), 0, .02, 0)),
  varil: (b, m, p) => mesh(new THREE.CylinderGeometry(.3, .3, .9, 20), p.malzeme || p.renk ? m : mat('boya', '#2f6db5', { metalness: .5, roughness: .4 }), 0, .45, 0),
  kasa: (b, m, p) => B.kutu([b[0] || 1, b[1] || 1, b[2] || 1], p.malzeme || p.renk ? m : mat('ahsap'), p),
  yildiz: (b, m, p) => { const s = b[0] || 1, em = new THREE.MeshBasicMaterial({ color: col(p.renk || '#ffe9a8') }), o = mesh(new THREE.SphereGeometry(s / 2, 24, 16), em, 0, s / 2, 0); o.castShadow = false;
    const L = new THREE.PointLight(col(p.renk || '#ffd27a'), 8, s * 20, 1.5); L.position.y = s / 2; const g = grp(o, L); g.userData.auto = t => { const k = 1 + .08 * Math.sin(t * 6); o.scale.setScalar(k); }; return g; }
};
B.plaka = B.kutu;

/* ---------- ortamlar ---------- */
const SKY = { gunduz: ['#5f93c4', '#bcd6ea', '#e2e9ea'], aksam: ['#353a6b', '#e08a5a', '#f6c48e'], gece: ['#050916', '#141c38', '#232c48'] };
export const ORTAM = { studyo: 'koyu, şık stüdyo zemini (makine, motor, cihaz, iç yapı, kesit için ideal)', sehir: 'şehir: asfalt zemin, uzakta binalar', santiye: 'şantiye: toprak zemin, çit, koniler',
  kirsal: 'yeşil arazi, ağaçlar, uzakta tepeler', col: 'çöl: kum tepeleri', kar: 'karlı arazi, çam ağaçları', deniz: 'açık deniz (y=0 su yüzeyi)', deniz_alti: 'deniz altı: kum zemin, mavi su',
  uzay: 'uzay: yıldızlar, uzakta gezegen (zemin yok)' };

export function createEngine(width = 1080, height = 1920) {
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setSize(width, height, false); renderer.setPixelRatio(1); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, width / height, .1, 4000);
  const skyC = document.createElement('canvas'); skyC.width = 4; skyC.height = 256; const skyG = skyC.getContext('2d'); const skyTex = new THREE.CanvasTexture(skyC); skyTex.colorSpace = THREE.SRGBColorSpace;
  const hemi = new THREE.HemisphereLight(0xdfefff, 0x4a4632, 1.1), sun = new THREE.DirectionalLight(0xfff1dc, 2.6), rim = new THREE.DirectionalLight(0x9fc4ff, 0);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0005; sun.shadow.normalBias = .03; scene.add(hemi, sun, sun.target, rim);
  let envG = new THREE.Group(), world = new THREE.Group(); scene.add(envG, world);
  const pmrem = new THREE.PMREMGenerator(renderer), envCache = {};
  function envMap(key, top, mid, bot, panels) { if (envCache[key]) return envCache[key]; const s = new THREE.Scene();
    const t = tex(4, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, top); gr.addColorStop(.5, mid); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, 1, 1);
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide })));
    for (const [x, y, z, w, hh, k] of panels) { const pl = new THREE.Mesh(new THREE.PlaneGeometry(w, hh), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k), side: THREE.DoubleSide })); pl.position.set(x, y, z); pl.lookAt(0, 0, 0); s.add(pl); }
    return envCache[key] = pmrem.fromScene(s, .02).texture; }
  // gerçek fotoğraf ortam ışığı (CC0 HDRI) — stüdyoda metal/cam yansımaları için
  let hdrEnv = null; const ready = new RGBELoader().loadAsync(new URL('./lib/env/royal_esplanade_1k.hdr', import.meta.url).href)
    .then(t => { t.mapping = THREE.EquirectangularReflectionMapping; hdrEnv = pmrem.fromEquirectangular(t).texture; t.dispose(); }).catch(e => console.warn('hdr', e));
  // fiziksel gökyüzü (Rayleigh/Mie saçılımı) + ondan üretilen ortam yansıması
  const skyGain = m => { m.uniforms.gain = { value: .5 }; m.fragmentShader = m.fragmentShader.replace('uniform vec3 up;', 'uniform vec3 up;\nuniform float gain;').replace('gl_FragColor = vec4( retColor, 1.0 );', 'gl_FragColor = vec4( retColor * gain, 1.0 );'); return m; };
  const sky = new Sky(); skyGain(sky.material); sky.frustumCulled = false; Object.assign(sky.material.uniforms.turbidity, { value: 3.5 }); sky.material.uniforms.rayleigh.value = 1.4; sky.material.uniforms.mieCoefficient.value = .004; sky.material.uniforms.mieDirectionalG.value = .82;
  const SUN_AZ = Math.atan2(-1.6, 1.2), sunDir = new THREE.Vector3(), lightDir = new THREE.Vector3(); let useSky = false;
  const ELEV = { gunduz: 48, aksam: 4, gece: -9 };
  function sunAt(el, out) { const e = THREE.MathUtils.degToRad(el); return out.set(Math.sin(SUN_AZ) * Math.cos(e), Math.sin(e), Math.cos(SUN_AZ) * Math.cos(e)); }
  function skyEnv(key, groundCol) { if (envCache[key]) return envCache[key]; const s = new THREE.Scene(), k = new Sky(); skyGain(k.material); k.scale.setScalar(80); k.material.uniforms.turbidity.value = sky.material.uniforms.turbidity.value; k.material.uniforms.rayleigh.value = 1.4;
    k.material.uniforms.mieCoefficient.value = .004; sunAt(ELEV.gunduz, k.material.uniforms.sunPosition.value); s.add(k);
    const gd = new THREE.Mesh(new THREE.CircleGeometry(60, 32), new THREE.MeshBasicMaterial({ color: groundCol })); gd.rotation.x = -Math.PI / 2; gd.position.y = -2; s.add(gd);
    return envCache[key] = pmrem.fromScene(s, .03, .1, 200).texture; }
  let parts = {}, plan = null, vadi = null, ortam = 'studyo', S = 10, C0 = new THREE.Vector3(), allBox = new THREE.Box3(), waterT = null, stars = null, waterM = null;
  const hf = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect);

  function bg(top, mid, bot) { if (useSky && envG.children.includes(sky)) { scene.background = null; return; } const g = skyG.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, top); g.addColorStop(.62, mid); g.addColorStop(1, bot); skyG.fillStyle = g; skyG.fillRect(0, 0, 4, 256); skyTex.needsUpdate = true; scene.background = skyTex; }
  function tileM(m, R) { if (!m.userData?.tile) return m; const rp = clamp(R / 6, 1, 400); for (const k of ['map', 'normalMap']) if (m[k]) { m[k] = m[k].clone(); m[k].repeat.set(rp, rp); m[k].needsUpdate = true; } m.userData.tile = false; return m; }
  function ground(R, m) { tileM(m, R * 2); const g = mesh(new THREE.CircleGeometry(R, 64), m); g.rotation.x = -Math.PI / 2; g.castShadow = false; return g; }
  function ring(n, r0, r1, f, seed = 1) { const r = rng(seed), out = []; for (let i = 0; i < n; i++) { const a = r() * Math.PI * 2, d = r0 + r() * (r1 - r0); out.push(f(Math.cos(a) * d + C0.x, Math.sin(a) * d + C0.z, r, i)); } return out; }
  function trees(n, r0, r1, pine, seed, yer) { const cone = new THREE.InstancedMesh(pine ? new THREE.ConeGeometry(1.6, 5, 7) : new THREE.IcosahedronGeometry(2, 0), mat('bitki', pine ? '#2f5a35' : '#4a7d36'), n), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
    const yerles = yer ? (f => { const r = rng(seed); for (let i = 0; i < n; i++) { let p = null; for (let t = 0; t < 30 && !p; t++) p = yer(r); p = p || [0, -99, 0]; f(p[0], p[2], r, i, p[1]); } }) : f => ring(n, r0, r1, f, seed);
    yerles((x, z, r, i, y0 = 0) => { const k = .8 + r() * 1.2; cone.setMatrixAt(i, m4.compose(v.set(x, y0 + (pine ? 2.5 : 3) * k, z), q, s.set(k, k, k))); cone.setColorAt(i, c.setHSL(.27 + r() * .07, .35, (pine ? .2 : .28) + r() * .1)); }); cone.castShadow = true; return cone; }
  function city(n, r0, r1, seed) { const m = new THREE.MeshStandardMaterial({ map: windowTex(5, false), roughness: .85 }), im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), m, n), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
    m.map.repeat.set(2, 3); ring(n, r0, r1, (x, z, r, i) => { const w = 10 + r() * 16, h = 12 + r() ** 2 * 70; im.setMatrixAt(i, m4.compose(v.set(x, h / 2, z), q, s.set(w, h, w))); im.setColorAt(i, c.setHSL(.08 + r() * .5, .08, .55 + r() * .25)); }, seed); return im; }
  function dunes(R, flat, amp, color, seed) { const g = new THREE.PlaneGeometry(R * 2, R * 2, 140, 140); g.rotateX(-Math.PI / 2); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x, z), f = smooth(clamp((d - flat) / (flat * 1.5))); const q = 40 / Math.max(40, amp); p.setY(i, f * amp * (Math.sin(x * .035 * q + seed) * .6 + Math.cos(z * .028 * q + seed * 2) * .5 + Math.sin((x + z) * .09 * q) * .2 + .4)); } // büyük sahnede tepeler sivri diken gibi olmasın
    g.computeVertexNormals(); const o = mesh(g, tileM(mat('kum', color), R * 2)); o.position.set(C0.x, 0, C0.z); o.castShadow = false; return o; }

  // vadi: köprü/baraj gibi şablonlarda dere x=0 boyunca (z ekseninde) akar, |x| > bant ötesinde iki yanda dağlar yükselir
  function vadiH(wx, wz) { const v = vadi, e = Math.abs(wx) - v.bant; if (e <= 0) return 0; const f = smooth(clamp(e / (+v.rampa || v.bant * .9)));
    const n = .72 + .22 * Math.sin(wz * .0047 + (wx > 0 ? 1.3 : 4.1)) + .12 * Math.sin(wz * .013 + wx * .006) + .06 * Math.sin(wz * .041 - wx * .03);
    return f * v.yuk * n + e * .04 * Math.sin(wz * .02 + wx * .015); }
  function vadiZemin(R, kar) { const g = new THREE.PlaneGeometry(R * 2, R * 2, 220, 220); g.rotateX(-Math.PI / 2); const p = g.attributes.position, cl = new Float32Array(p.count * 3), c = new THREE.Color();
    const cim = new THREE.Color(kar ? '#eef2f5' : '#6f8a44'), kaya = new THREE.Color(kar ? '#8d949b' : '#7a7466'), tepe = new THREE.Color(kar ? '#ffffff' : '#f2f4f6');
    for (let i = 0; i < p.count; i++) { const wx = p.getX(i) + C0.x, wz = p.getZ(i) + C0.z, h = vadiH(wx, wz); p.setY(i, h); const u = h / vadi.yuk;
      c.copy(cim).lerp(kaya, smooth(clamp((u - .18) / .3))); if (u > .78) c.lerp(tepe, smooth(clamp((u - .78) / .12))); cl.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(cl, 3)); g.computeVertexNormals();
    const m = mat('boya', '#ffffff', { roughness: 1, map: texFor('noise'), normalMap: normalTex('rough'), vertexColors: true }); m.userData.tile = true;
    const o = mesh(g, tileM(m, R * 2)); o.position.set(C0.x, 0, C0.z); o.castShadow = false; return o; }
  function vadiAgac(n, pine, seed, R) { const v = vadi, nh = +v.nehir || v.bant * .5;
    return trees(n, 0, 0, pine, seed, r => { const x = (r() < .5 ? -1 : 1) * (nh + 8 + r() * (v.bant + (+v.rampa || v.bant * .9) * .6 - nh)), z = (r() * 2 - 1) * R + C0.z, h = vadiH(x, z);
      if (h > v.yuk * .45 || (Math.abs(z) < 30 && Math.abs(x) < v.bant + (+v.rampa || 0))) return null; return [x, h - .5, z]; }); }

  function setupEnv() {
    scene.remove(envG); envG = new THREE.Group(); scene.add(envG); waterT = null; waterM = null; stars = null; scene.fog = null; rim.intensity = 0; scene.environmentIntensity = 1; scene.environmentRotation.set(0, 0, 0);
    useSky = !['studyo', 'uzay', 'deniz_alti'].includes(ortam);
    scene.environment = ortam === 'studyo' && hdrEnv ? hdrEnv : useSky ? skyEnv('sky_' + ortam, ortam === 'deniz' ? 0x0d3550 : ortam === 'col' ? 0x9c8460 : ortam === 'kar' ? 0xb8c0c8 : ortam === 'sehir' ? 0x4a4c50 : 0x4d5a36) : ortam === 'studyo' ? envMap('st', '#3a4252', '#1a1f28', '#0c0e12', [[0, 30, 20, 40, 14, 3], [-35, 15, -10, 14, 30, 1.6], [30, 10, -25, 10, 25, 1.2]])
      : ortam === 'uzay' ? envMap('uz', '#05060c', '#0a0c18', '#020308', [[-30, 25, 20, 10, 10, 6]])
      : ortam === 'deniz_alti' ? envMap('da', '#3d9cc9', '#145a85', '#06243a', [[0, 40, 0, 30, 30, 1.5]])
      : envMap('dis', '#5f93c4', '#e6eef2', '#6b6253', [[-25, 30, 20, 16, 16, 4]]);
    const R0 = Math.max(40, S * 2.2), add = (...x) => x.forEach(o => envG.add(o));
    hemi.color.set(0xdfefff); hemi.groundColor.set(0x4a4632); hemi.intensity = .75; sun.intensity = 2.6; sun.color.set(0xfff1dc); renderer.toneMappingExposure = 1.05;
    if (ortam === 'studyo') { bg('#2a3140', '#151a23', '#0b0e13'); scene.fog = new THREE.Fog(0x0b0e13, S * 4, S * 11); const fl = ground(S * 14, new THREE.MeshStandardMaterial({ color: 0x2a2f38, roughness: .45, metalness: .25 })); fl.position.set(C0.x, 0, C0.z); add(fl);
      const disc = ground(S * 1.4, new THREE.MeshStandardMaterial({ color: 0x353b46, roughness: .35, metalness: .3 })); disc.position.set(C0.x, .005, C0.z); add(disc);
      hemi.color.set(0xbcd2ff); hemi.groundColor.set(0x1a1c22); hemi.intensity = .45; sun.intensity = 2.8; rim.intensity = 1.6; if (hdrEnv) scene.environmentIntensity = .55; }
    else if (ortam === 'uzay') { scene.background = new THREE.Color(0x02030a); const n = 2500, pg = new THREE.BufferGeometry(), pa = new Float32Array(n * 3), r = rng(4);
      for (let i = 0; i < n; i++) { const u = r() * 2 - 1, a = r() * Math.PI * 2, s = Math.sqrt(1 - u * u); pa.set([Math.cos(a) * s * 1800, u * 1800, Math.sin(a) * s * 1800], i * 3); }
      pg.setAttribute('position', new THREE.BufferAttribute(pa, 3)); stars = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false })); add(stars);
      const pl = mesh(new THREE.SphereGeometry(420, 64, 48), new THREE.MeshStandardMaterial({ map: tex(512, 256, (g, w, h) => { const rr = rng(8); for (let y = 0; y < h; y++) { g.fillStyle = `hsl(${205 + Math.sin(y * .05) * 15},${40 + rr() * 10}%,${30 + Math.sin(y * .13) * 10 + rr() * 6}%)`; g.fillRect(0, y, w, 1); } }, 1, 1), roughness: 1 }));
      pl.position.set(C0.x - 300, -520, C0.z - 900); pl.castShadow = pl.receiveShadow = false; add(pl); hemi.intensity = .25; sun.intensity = 3.4; sun.color.set(0xffffff); rim.intensity = .8; }
    else if (ortam === 'deniz_alti') { bg('#1d6f9e', '#0d3f63', '#062238'); scene.fog = new THREE.FogExp2(0x0b3a5c, .9 / (S * 4)); const fl = dunes(S * 12, S * 1.5, S * .25, '#c8b48a', 3); add(fl);
      add(...ring(60, S * 1.2, S * 6, (x, z, r) => { const k = mesh(new THREE.IcosahedronGeometry(.5 + r() * S * .12, 0), mat('tas', '#5d6a6e')); k.position.set(x, 0, z); return k; }, 6));
      add(...ring(80, S * 1.1, S * 5, (x, z, r) => { const k = mesh(new THREE.ConeGeometry(.15, 1 + r() * S * .25, 5), mat('bitki', '#2e7a4f')); k.position.set(x, .5, z); return k; }, 9));
      hemi.color.set(0x9fdcff); hemi.groundColor.set(0x0b2a40); sun.color.set(0xbfe6ff); sun.intensity = 1.8; }
    else {
      bg(...SKY.gunduz); scene.fog = new THREE.Fog(0xe2e9ea, R0 * 1.2, R0 * 6);
      sky.material.uniforms.turbidity.value = ortam === 'col' ? 7 : ortam === 'sehir' ? 5 : 3.5; sky.scale.setScalar(camera.far * .5); sunAt(ELEV.gunduz, sky.material.uniforms.sunPosition.value); envG.add(sky);
      if (ortam === 'sehir') { const g = ground(R0 * 8, mat('beton', '#6f7377')); g.position.set(C0.x, 0, C0.z); add(g, city(170, R0, R0 * 3.2, 3), trees(40, R0 * .8, R0 * 1.6, false, 5)); }
      else if (ortam === 'santiye') { const g = ground(R0 * 8, mat('toprak', '#8a6a48')); g.position.set(C0.x, 0, C0.z); add(g, city(90, R0 * 1.6, R0 * 4, 4), trees(60, R0 * 1.1, R0 * 3, false, 7));
        add(...ring(14, S * .9, S * 1.4, (x, z) => { const c = B.koni_trafik([1]); c.position.set(x, 0, z); return c; }, 2)); }
      else if (ortam === 'col') { bg('#6aa3d6', '#d9d2b6', '#f0dfb8'); scene.fog = new THREE.Fog(0xf0dfb8, R0 * 1.2, R0 * 6); add(dunes(R0 * 7, S * 1.4, S * .9 + 6, '#dcbf86', 1)); sun.color.set(0xfff0d6); sun.intensity = 3; }
      else if (vadi && (ortam === 'kar' || ortam === 'kirsal')) { const kar = ortam === 'kar';
        if (kar) { bg('#9db7cf', '#dfe8ef', '#f2f5f7'); scene.fog = new THREE.Fog(0xf2f5f7, R0 * 1.2, R0 * 6); } else scene.fog = new THREE.Fog(0xe2e9ea, R0 * 1.6, R0 * 8);
        for (const k in parts) { const q = parts[k], bz = Array.isArray(q.p.boy) ? +q.p.boy[2] : 0, pz = +q.p.poz[2] || 0; if (q.p.tip !== 'su' || bz < 1500) continue; // uzun dere/göl ufka kadar aksın, bir anda kesilmesin
          if (Math.abs(pz) < 1) q.holder.scale.z = Math.max(1, R0 * 16 / bz);
          else { const L = Math.max(bz, R0 * 8), near = Math.abs(pz) - bz / 2; q.holder.scale.z = L / bz; q.base.z = q.holder.position.z = Math.sign(pz) * (near + L / 2); } }
        for (const k in parts) { const q = parts[k]; if (q.p.tip === 'su') { q.holder.updateMatrixWorld(true); q.wbox = new THREE.Box3().setFromObject(q.holder); } }
        add(vadiZemin(R0 * 8, kar), vadiAgac(kar ? 700 : 900, kar, 4, R0 * 5)); }
      else if (ortam === 'kar') { bg('#9db7cf', '#dfe8ef', '#f2f5f7'); scene.fog = new THREE.Fog(0xf2f5f7, R0, R0 * 5); add(dunes(R0 * 7, S * 1.4, S * .6 + 5, '#f4f7fa', 2), trees(260, R0 * .9, R0 * 3, true, 3)); }
      else if (ortam === 'deniz') { const wt = normalTex('wave').clone(); wt.needsUpdate = true; const rep = R0 * 12 / 9; wt.repeat.set(rep, rep); waterT = wt;
        const w = waterM = ground(R0 * 12, new THREE.MeshStandardMaterial({ color: 0x0b4f72, normalMap: wt, normalScale: new THREE.Vector2(.55, .55), roughness: .05, metalness: .05, transparent: true, opacity: .8, depthWrite: false }));
        w.position.set(C0.x, 0, C0.z); w.receiveShadow = true; w.renderOrder = 2; add(w);
        // deniz tabanı: su yüzeyinin altında kalan kazıklar/temeller görünsün
        const D = Math.max(12, -allBox.min.y + 3), sb = dunes(R0 * 6, S * 2, Math.min(S * .3, D * .5), '#5d6b5a', 6); sb.position.y = -D; add(sb);
        scene.fog = new THREE.Fog(0xcfdde4, R0 * 1.4, R0 * 7); }
      else { const g = dunes(R0 * 7, S * 1.4, S * .45 + 6, '#6f8f45', 5); g.material = (() => { const m = mat('boya', '#6f8a44', { roughness: 1, map: texFor('noise'), normalMap: normalTex('rough') }); m.userData.tile = true; return tileM(m, R0 * 14); })(); add(g, trees(300, R0 * 1.6, R0 * 4, false, 4)); } // ağaçlar kameranın önüne düşmesin (yakın çekimde dev yeşil küre)
    }
    if (useSky) scene.background = null; sunAt(ELEV.gunduz, sunDir); lightDir.copy(sunDir);
  }

  /* ---------- kurulum ---------- */
  const v3 = a => Array.isArray(a) ? V(+a[0] || 0, +a[1] || 0, +a[2] || 0) : V(0, 0, 0);
  function makePart(p) {
    const b = (Array.isArray(p.boy) ? p.boy : [1, 1, 1]).map(x => Math.max(.02, Math.min(2000, +x || 1))); while (b.length < 3) b.push(b[0]);
    const m = mat(p.malzeme, p.renk), rel = p.tip === 'kablo' ? v3(p.son).sub(v3(p.poz)) : null;
    let obj; try { obj = (B[p.tip] || B.kutu)(b, m, p, rel); } catch (e) { console.warn('parça', p.tip, e); obj = B.kutu(b, m, p); }
    const holder = new THREE.Group(), pivot = new THREE.Group(), inner = new THREE.Group(); inner.add(obj);
    const lb = new THREE.Box3().setFromObject(obj), lc = lb.getCenter(new THREE.Vector3()); pivot.position.copy(lc); inner.position.copy(lc).negate(); pivot.add(inner);
    const app = new THREE.Group(); app.add(pivot); holder.add(app); holder.position.copy(v3(p.poz)); const r = v3(p.don).multiplyScalar(Math.PI / 180); holder.rotation.set(r.x, r.y, r.z);
    world.add(holder); holder.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(holder);
    // doku ölçeği parçanın gerçek boyutuna göre (büyük beton blokta doku gerilmesin)
    const dim = box.getSize(new THREE.Vector3()), rp = clamp(Math.max(dim.x, dim.y, dim.z) / 3, 1, 40), done = new Set();
    if (rp > 1.2) obj.traverse(o => { if (!o.isMesh) return; for (const M of [].concat(o.material)) if (M?.userData?.tile && !done.has(M)) { done.add(M);
      for (const k of ['map', 'normalMap']) if (M[k]) { M[k] = M[k].clone(); M[k].repeat.set(rp, rp); M[k].needsUpdate = true; } } });
    let giris = p.giris; if (!['dus', 'buyu', 'yuksel', 'kay', 'ciz', 'belir'].includes(giris)) giris = p.tip === 'kablo' ? 'ciz' : ['bina', 'gokdelen', 'kule', 'su', 'duvar', 'tank', 'direk', 'turbin', 'vinc', 'dag'].includes(p.tip) ? 'yuksel' : ['araba', 'kamyon', 'otobus', 'tren', 'bisiklet', 'gemi', 'denizalti', 'ucak', 'helikopter'].includes(p.tip) ? 'kay' : ['zemin', 'yol', 'ray', 'cit', 'ates', 'duman', 'yildiz', 'gezegen'].includes(p.tip) ? 'buyu' : 'dus';
    return { p, holder, app, pivot, obj, box, giris, fix: V(0, 0, 0), size: Math.max(.5, box.getSize(new THREE.Vector3()).length() / 2), base: holder.position.clone(), t0: Infinity, dur: 1.2, gone: Infinity, moves: [], spins: [] };
  }
  /* ---------- fizik düzeltici: havada asılı parça, suya batmış gemi, milinden kopuk pervane kalmasın ---------- */
  const ENVT = new Set(['su', 'zemin']), cevre = q => ENVT.has(q.p.tip) || /^cevre_/.test(q.p.id); // cevre_*: şablonların arka plan parçaları (kara, komşu bina) kadraja girmez // nehir/zemin gibi çevre parçaları kadrajı ve sahne ölçeğini büyütmesin
  const FREE = new Set(['kablo', 'ucak', 'helikopter', 'uydu', 'gezegen', 'yildiz', 'duman', 'ates', 'denizalti']), ROT = new Set(['pervane', 'tekerlek', 'disli']);
  function physics(story) {
    if (ortam === 'uzay') return;
    const order = [], seen = new Set(), added = new Set(), push = k => { if (parts[k] && !seen.has(k)) { seen.add(k); order.push(parts[k]); } };
    (story.scenes || []).forEach(s => (s.ekle || []).forEach(k => added.add(k)));
    for (const k in parts) if (!added.has(k)) push(k);
    (story.scenes || []).forEach(s => (s.ekle || []).forEach(push));
    const placed = [], log = [], all = Object.values(parts);
    const shift = (q, d, why) => { if (d.lengthSq() < 1e-6) return; q.holder.position.add(d); q.base.add(d); q.box.translate(d); q.fix.add(d); q.holder.updateMatrixWorld(true); log.push(q.p.id + ':' + why); };
    const touches = (q, tol) => all.some(o => o !== q && !FREE.has(o.p.tip) && o.box.clone().expandByScalar(tol).intersectsBox(q.box));
    const xz = (a, b, m) => a.min.x < b.max.x - m && a.max.x > b.min.x + m && a.min.z < b.max.z - m && a.max.z > b.min.z + m;
    const gravity = (q, tol) => { const b = q.box; let sup = 0;
      if (ortam !== 'deniz' && b.max.y < tol && !['tunel', 'boru', 'zemin', 'yol', 'ray'].includes(q.p.tip)) { shift(q, V(0, -b.min.y, 0), 'gömülü'); return; }
      for (const o of all) { if (o === q || FREE.has(o.p.tip) || !xz(o.box, b, Math.min(.05, (b.max.x - b.min.x) * .1))) continue;
        if (o.box.min.y <= b.min.y + tol) { if (o.box.max.y >= b.min.y - tol) return; sup = Math.max(sup, o.box.max.y); } }
      if (b.min.y > sup + tol) shift(q, V(0, sup - b.min.y, 0), 'havada'); };
    for (const q of order) {
      const tip = q.p.tip, b = q.box, sz = b.getSize(new THREE.Vector3()), tol = Math.max(.04, Math.max(sz.x, sz.y, sz.z) * .03);
      if (FREE.has(tip)) { placed.push(q); continue; }
      if (ortam === 'deniz' && tip === 'gemi') { shift(q, V(0, -sz.y * .28 - b.min.y, 0), 'yüzdür'); placed.push(q); continue; }
      if (ROT.has(tip)) {
        if (b.min.y > tol && !touches(q, tol)) {
          // yapay zekâ çoğu zaman göbek merkezini verir: önce merkez yorumunu dene
          const d = V(0, -sz.y / 2, 0); q.box.translate(d); const ok = touches(q, tol); q.box.translate(d.clone().negate());
          if (ok) shift(q, d, 'göbek');
          else { let best = null, bd = Infinity; const c = b.getCenter(new THREE.Vector3());
            for (const o of all) if (o !== q && !FREE.has(o.p.tip)) { const dd = o.box.distanceToPoint(c); if (dd < bd) { bd = dd; best = o; } }
            if (best && bd < Math.max(sz.x, sz.y, sz.z) * 3) { const cp = best.box.clampPoint(c, new THREE.Vector3()), dir = c.clone().sub(cp); if (dir.lengthSq() < 1e-6) dir.set(0, 0, 1); dir.normalize();
              const half = Math.abs(dir.x) * sz.x / 2 + Math.abs(dir.y) * sz.y / 2 + Math.abs(dir.z) * sz.z / 2; shift(q, cp.addScaledVector(dir, half * .55).sub(c), 'mile bağla'); }
            else gravity(q, tol); } }
        placed.push(q); continue; }
      gravity(q, tol); placed.push(q);
    }
    if (log.length) console.log('fizik düzeltme:', log.join(', '));
  }
  function build(story, segs) {
    night.length = 0; scene.remove(world); world = new THREE.Group(); scene.add(world); parts = {};
    ortam = ORTAM[story.ortam] ? story.ortam : 'studyo';
    vadi = story.vadi && +story.vadi.bant > 0 && +story.vadi.yuk > 0 ? story.vadi : null;
    for (const p of story.parcalar || []) if (p && p.id && !parts[p.id]) {
      // açık denizde dev "su" kutusu her şeyi yutuyordu: deniz zaten var
      if (ortam === 'deniz' && (p.tip === 'su' || (p.tip === 'zemin' && (p.malzeme === 'su' || (Array.isArray(p.poz) && +p.poz[1] < 0))))) { const b = Array.isArray(p.boy) ? p.boy : [1, 1, 1]; if ((+b[0] || 1) * (+b[2] || +b[0] || 1) > 60) continue; }
      parts[p.id] = makePart(p); }
    if (!story.sablon) physics(story); // şablonlar elle doğru tasarlandı (asılı tabliye gibi) — düzeltici dokunmasın
    allBox = new THREE.Box3(); for (const k in parts) if (!cevre(parts[k])) allBox.union(parts[k].box); if (allBox.isEmpty()) for (const k in parts) allBox.union(parts[k].box); if (allBox.isEmpty()) allBox.set(V(-5, 0, -5), V(5, 5, 5));
    allBox.getCenter(C0); S = Math.max(4, allBox.getSize(new THREE.Vector3()).length() / 2);
    Object.assign(sun.shadow.camera, { left: -S * 1.4, right: S * 1.4, top: S * 1.4, bottom: -S * 1.4, near: .5, far: S * 8 }); sun.shadow.camera.updateProjectionMatrix();
    camera.near = Math.max(.05, S * .01); camera.far = Math.max(4000, S * 60); camera.updateProjectionMatrix();
    setupEnv();
    const tods = [], lit = [], fx = []; let tod = 'gunduz', lights = 0;
    story.scenes.forEach((s, i) => {
      const seg = segs[i + 1], t0 = seg.start + .3, dur = Math.min(2.2, Math.max(1, seg.dur * .55));
      (s.ekle || []).forEach((k, j) => { const q = parts[k]; if (q && q.t0 === Infinity) { q.t0 = t0 + j * Math.min(.45, seg.dur * .5 / Math.max(1, s.ekle.length)); q.dur = dur; } });
      (s.kaldir || []).forEach(k => { if (parts[k]) parts[k].gone = Math.min(parts[k].gone, seg.start + seg.dur * .4); });
      (s.hareket || []).forEach(h => { const q = parts[h?.id]; if (!q) return; const st = seg.start + .3;
        if (h.tip === 'git' && Array.isArray(h.hedef)) q.moves.push({ st, d: Math.max(1, Math.min(+h.sure || seg.dur * .85, seg.dur * 1.5)), to: v3(h.hedef).add(q.fix) });
        else if (h.tip === 'don' || h.tip === 'calis') q.spins.push({ st, ax: ['x', 'y', 'z'].includes(h.eksen) ? h.eksen : 'y', sp: clamp(+h.hiz || 1, -6, 6) });
        else if (h.tip === 'dur') q.spins.push({ st, ax: 'y', sp: 0 }); });
      if (s.zaman && SKY[s.zaman] && s.zaman !== tod && !['studyo', 'uzay', 'deniz_alti'].includes(ortam)) { tods.push([seg.start + .2, tod, s.zaman, Math.min(3, seg.dur * .7)]); tod = s.zaman; }
      if (s.isik && !lights) { lit.push([seg.start + seg.dur * .3, Math.min(2.5, seg.dur * .6)]); lights = 1; }
    });
    for (const k in parts) { const q = parts[k], h = q.p.hareket; if (h && (h.tip === 'don' || h.tip === 'calis')) q.spins.unshift({ st: q.t0, ax: ['x', 'y', 'z'].includes(h.eksen) ? h.eksen : 'y', sp: clamp(+h.hiz || 1, -6, 6) });
      // hiç eklenmeyen parça: baştan görünür (ör. zemin)
      if (q.t0 === Infinity) { q.t0 = -10; q.dur = .01; } }
    plan = { story, segs, tods, lit, fx };
    return plan;
  }

  function focusOf(i) {
    const st = plan.story.scenes, n = st.length;
    if (i <= 0) return { k: '*', cam: 'giris' };
    if (i > n) return { k: '*', cam: 'kapanis' };
    const s = st[i - 1]; if (s.odak === '*') return { k: '*', cam: s.kamera || 'genis' }; let k = s.odak && parts[s.odak] ? s.odak : (s.ekle || []).find(x => parts[x]) || (s.hareket || []).map(h => h?.id).find(x => parts[x]);
    for (let j = i - 1; j >= 1 && !k; j--) { const q = st[j - 1]; k = q.odak && parts[q.odak] ? q.odak : (q.ekle || []).find(x => parts[x]); }
    return { k: k || '*', cam: s.kamera || 'yakin' };
  }
  const posAt = (q, t) => { let p = q.base.clone(); for (const m of q.moves) if (t > m.st) { const k = smooth(clamp((t - m.st) / m.d)); p.lerp(m.to, k); } return p; };
  function boxOf(k, t) { if (k === '*' || !parts[k]) { if (!t || t < plan.segs[1].start) return allBox.clone(); const b = new THREE.Box3();
      const sg = plan.segs.find(e => t >= e.start && t < e.start + e.dur), te = sg ? sg.start + sg.dur : t; // sahne sonunda görünecek her şey (kamera sahne boyunca sabit kadraj)
      for (const kk in parts) { const q = parts[kk]; if (te > q.t0 && t < q.gone + .5 && !cevre(q)) b.union(boxOf(kk, t)); } return b.isEmpty() ? allBox.clone() : b; } const q = parts[k], b = q.box.clone(); return b.translate(posAt(q, t).sub(q.base)); }
  function camPose(i, lt, dur, t) {
    const { k, cam } = focusOf(i), bx = boxOf(k, t), c = bx.getCenter(new THREE.Vector3()), sz = bx.getSize(new THREE.Vector3()), r0 = Math.max(.6, sz.length() / 2), r = k === '*' ? r0 : Math.max(r0, Math.min(S * .3, r0 * 3)), sd = ((i * 37) % 5 - 2);
    const fit = r / Math.sin(hf / 2) * .92; let dist = fit, el = .32, az = .55 + sd * .22, spd = .06;
    if (cam === 'giris') { dist = fit * 1.15; el = .3; az = .4; spd = .05; }
    else if (cam === 'kapanis') { dist = fit * 1.1; el = .42; az = 1.1; spd = .07; }
    else if (cam === 'genis') { dist = Math.max(fit * 1.8, S / Math.sin(hf / 2) * .7); el = .45; }
    else if (cam === 'alcak') { el = .12; dist = fit * 1.05; az -= .5; }
    else if (cam === 'ust') { el = 1.15; dist = fit * 1.1; }
    else if (cam === 'yan') { az = sd * .04; el = .14; }
    else if (cam === 'dron') { spd = .14; el = .6; dist = fit * 1.5; }
    else if (cam === 'ic') { dist = fit * .8; el = .15; }
    const a = az + spd * lt, dd = dist * (1 - .08 * clamp(lt / Math.max(dur, 1)));
    const tgt = c.clone(); tgt.y -= r * .22;
    const p = V(tgt.x + Math.sin(a) * Math.cos(el) * dd, tgt.y + Math.sin(el) * dd, tgt.z + Math.cos(a) * Math.cos(el) * dd);
    if (vadi) { // kamera dağın içine girmesin: vadi boyunca bak, yamacın üstünde kal
      const lim = vadi.bant * .8, h = Math.hypot(p.x - tgt.x, p.z - tgt.z), nx = clamp(p.x, -lim, lim) - tgt.x;
      if (Math.abs(nx) < Math.abs(p.x - tgt.x)) { p.x = tgt.x + nx; p.z = tgt.z + Math.sign(p.z - tgt.z || 1) * Math.sqrt(Math.max(0, h * h - nx * nx)); }
      if (vadi.yon && Math.sign(p.z - tgt.z) !== Math.sign(vadi.yon)) p.z = tgt.z - (p.z - tgt.z);
      for (const k in parts) { const q = parts[k]; if (q.p.tip !== 'su' || !q.wbox || t < q.t0 && q.t0 < Infinity || t > q.gone) continue; const b = q.wbox; // kamera suyun (gölün) içine girmesin
        if (p.x > b.min.x && p.x < b.max.x && p.z > b.min.z && p.z < b.max.z && p.y < b.max.y + 4) p.y = b.max.y + 4; }
      p.y = Math.max(p.y, vadiH(p.x, p.z) + 6); }
    if (!['uzay', 'deniz_alti'].includes(ortam)) p.y = Math.max(p.y, ortam === 'deniz' ? .8 : Math.max(.35, r * .08));
    return { p, tgt };
  }
  function setSky(a, b, k) {
    if (['studyo', 'uzay', 'deniz_alti'].includes(ortam)) return 0;
    const A = SKY[a], Bc = SKY[b], mix = (x, y) => '#' + new THREE.Color(x).lerp(new THREE.Color(y), k).getHexString();
    const night2 = (b === 'gece' ? k : 0) + (a === 'gece' ? 1 - k : 0), dusk = (b === 'aksam' ? k : 0) + (a === 'aksam' ? 1 - k : 0);
    if (a !== 'gunduz' || b !== 'gunduz') { bg(mix(A[0], Bc[0]), mix(A[1], Bc[1]), mix(A[2], Bc[2])); scene.fog && scene.fog.color.set(mix(A[2], Bc[2])); }
    sun.intensity = 2.8 * (1 - night2 * .88) * (1 - dusk * .35); sun.color.set('#fff1dc').lerp(new THREE.Color('#ffae6b'), dusk); hemi.intensity = .75 * (1 - night2 * .7) * (1 - dusk * .3); scene.environmentIntensity = 1 - night2 * .75 - dusk * .3;
    renderer.toneMappingExposure = 1.05 - night2 * .2;
    const el = lerp(ELEV[a], ELEV[b], k); sunAt(el, sunDir); sunAt(night2 > .5 ? 40 : Math.max(20, el), lightDir); if (useSky) sky.material.uniforms.sunPosition.value.copy(sunDir);
    return night2;
  }

  function render(t) {
    if (!plan) return canvas;
    const segs = plan.segs; let i = segs.findIndex(e => t >= e.start && t < e.start + e.dur); if (i < 0) i = t < 1 ? 0 : segs.length - 1;
    const e = segs[i], lt = t - e.start;
    const hook = i === 0;
    for (const k in parts) { const q = parts[k], p = hook ? (q.t0 <= 0 || q.gone === Infinity ? 1 : 0) : clamp((t - q.t0) / q.dur), ep = ease(p); // giriş: önce BİTMİŞ yapı gösterilir (sonuç önce kancası), sonra sıfırdan adım adım kurulur
      q.holder.visible = p > 0; q.app.position.set(0, 0, 0); q.app.scale.set(1, 1, 1);
      if (q.giris === 'yuksel') q.app.scale.set(1, Math.max(.001, ep), 1);
      else if (q.giris === 'buyu' || q.giris === 'belir') q.app.scale.setScalar(Math.max(.001, p < 1 ? backOut(p) : 1));
      else if (q.giris === 'dus') q.app.position.y = (1 - ep) * Math.max(3, q.size * 2.2);
      else if (q.giris === 'kay') q.app.position.x = -(1 - ep) * Math.max(4, q.size * 3);
      if (q.giris === 'ciz') q.obj.userData.draw?.(ep);
      const pos = hook ? posAt(q, 1e9) : posAt(q, t); q.holder.position.copy(pos);
      // tekerlekler gidilen yola göre döner
      const W = q.obj.userData.wheels; if (W) { const dist = pos.distanceTo(q.base) + (q.giris === 'kay' ? -q.app.position.x : 0); W.list.forEach(w => { w.rotation.z = -dist / W.r; }); }
      let ang = 0, ax = 'y'; for (const s of q.spins) if (t > s.st) { ax = s.ax; const ramp = Math.min(t - s.st, 1); ang += s.sp * Math.PI * 2 * (t - s.st - (1 - ramp) * .5 * ramp); }
      q.pivot.rotation.set(0, 0, 0); if (q.spins.length) q.pivot.rotation[ax] = ang;
      q.obj.userData.auto?.(t); q.obj.userData.cyc?.(t, q.spins.some(s => t > s.st && s.sp));
      if (!hook && t > q.gone) { const g = clamp((t - q.gone) / .9); q.app.scale.multiplyScalar(Math.max(.001, 1 - ease(g))); q.holder.visible = g < 1; } }
    let a = 'gunduz', b = 'gunduz', k = 1; for (const [s, x, y, d] of plan.tods) if (t >= s) { a = x; b = y; k = smooth(clamp((t - s) / d)); }
    const nt = setSky(a, b, k);
    let li = 0; for (const [s, d] of plan.lit) li = clamp((t - s) / d); li = Math.max(li, nt * .7); for (const [m, kk] of night) m.emissiveIntensity = Math.max(m.userData.base0 ?? (m.userData.base0 = m.emissiveIntensity), li * kk);
    if (waterT) waterT.offset.set(t * .012, t * .02); if (stars) stars.rotation.y = t * .004;
    const cur = camPose(i, lt, e.dur, t);
    if (i > 0 && lt < 1.4) { const pe = segs[i - 1], prev = camPose(i - 1, pe.dur + lt, pe.dur, t), k2 = smooth(clamp(lt / 1.4)); cur.p.lerpVectors(prev.p, cur.p, k2); cur.tgt.lerpVectors(prev.tgt, cur.tgt, k2); }
    camera.position.copy(cur.p); camera.lookAt(cur.tgt);
    // odak su altındaysa (kazık, temel, kablo) su yüzeyi saydamlaşır
    if (waterM) { const op = j => { const bx = boxOf(focusOf(j).k, t); return bx.max.y < 1.5 ? .3 : bx.min.y < -1 && focusOf(j).k !== '*' ? .55 : .8; };
      let o = op(i); if (i > 0 && lt < 1.4) o = lerp(op(i - 1), o, smooth(clamp(lt / 1.4))); waterM.material.opacity = o; }
    if (useSky) sky.position.copy(camera.position);
    sun.position.copy(cur.tgt).addScaledVector(useSky ? lightDir : V(-1.6, 3, 1.2).normalize(), S * 3.6); sun.target.position.copy(cur.tgt); sun.target.updateMatrixWorld();
    rim.position.set(cur.tgt.x + S * 2, cur.tgt.y + S, cur.tgt.z - S * 2);
    renderer.render(scene, camera);
    return canvas;
  }
  function project(k, w, h) { const t = plan ? (plan._t || 0) : 0, bx = boxOf(k, t), c = bx.getCenter(new THREE.Vector3()); c.y = lerp(c.y, bx.max.y, .5);
    const v = c.project(camera); return { x: (v.x + 1) / 2 * w, y: (1 - v.y) / 2 * h, ok: v.z < 1 && Math.abs(v.x) < .95 && Math.abs(v.y) < .95 }; }
  const KEYS = () => Object.keys(parts);
  return { canvas, ready, build, render: t => { if (plan) plan._t = t; return render(t); }, project, KEYS, focusOf };
}

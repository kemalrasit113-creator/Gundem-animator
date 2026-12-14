// Gündem Animatör — "Evinin altını kazarsan" 3D kesit motoru (ücretsiz, tarayıcıda three.js).
// Toprak önden kesilmiş görünür (z=0 düzlemi); odalar bu yüzeyde adım adım oyulur.
// Oyuklar bir maske tuvaline çizilir (toprak yüzü alphaMap ile delinir), içleri ters yüzlü ekstrüzyonla görünür.
import * as THREE from './lib/three.module.min.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => 1 - (1 - x) ** 3;
const smooth = x => x * x * (3 - 2 * x);
const lerp = (a, b, k) => a + (b - a) * k;
const rng = seed => { let s = (Math.abs(Math.floor(seed)) % 2147483646) + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

const XW = 24, YD = 48, MW = 1024, MH = 1024; // toprak yüzü: x -24..24, y -48..0; maske çözünürlüğü

/* ---------------- senaryo: yeraltı şehri ---------------- */
// oyuk: x0,x1,y0,y1 (metre), tip kare|kemer, d derinlik, buyu: asagi|yukari|yatay|sol|olcek
const OYUK = {
  kuyuA: { x0: -8, x1: -6.6, y0: -6.6, y1: 0, tip: 'kare', d: 2.2, buyu: 'asagi' },
  tunA: { x0: -6.6, x1: -5.4, y0: -6.6, y1: -4.6, tip: 'kare', d: 2.2, buyu: 'yatay' },
  oda1k: { x0: -5.4, x1: -1.2, y0: -6.6, y1: -3.9, tip: 'kare', d: 3, buyu: 'yatay' },
  oda1: { x0: -5.4, x1: -1.2, y0: -6.6, y1: -3.2, tip: 'kemer', d: 3, buyu: 'olcek' },
  kapi12: { x0: -1.2, x1: .4, y0: -6.6, y1: -4.5, tip: 'kemer', d: 2.4, buyu: 'yatay' },
  oda2: { x0: .4, x1: 4.8, y0: -6.6, y1: -3.2, tip: 'kemer', d: 3, buyu: 'olcek' },
  tunV: { x0: 4.8, x1: 5.6, y0: -6.6, y1: -4.8, tip: 'kare', d: 1.6, buyu: 'yatay' },
  baca: { x0: 5.6, x1: 6.4, y0: -6.6, y1: 0, tip: 'kare', d: 1.2, buyu: 'yukari' },
  kuyuA2: { x0: -8, x1: -6.6, y0: -12.6, y1: -6.6, tip: 'kare', d: 2.2, buyu: 'asagi' },
  tunA2: { x0: -6.6, x1: -5.4, y0: -12.6, y1: -10.6, tip: 'kare', d: 2.2, buyu: 'yatay' },
  salon: { x0: -5.4, x1: .6, y0: -12.6, y1: -9, tip: 'kemer', d: 4, buyu: 'olcek' },
  tun23: { x0: .6, x1: 1.8, y0: -12.6, y1: -10.5, tip: 'kare', d: 2.4, buyu: 'yatay' },
  ahir: { x0: 1.8, x1: 6.8, y0: -12.6, y1: -9.3, tip: 'kemer', d: 3.5, buyu: 'olcek' },
  kuyuW: { x0: 3.8, x1: 4.6, y0: -20.6, y1: -12.6, tip: 'kare', d: 1, buyu: 'asagi' },
  kuyuA3: { x0: -8, x1: -6.6, y0: -18.6, y1: -12.6, tip: 'kare', d: 2.2, buyu: 'asagi' },
  tunA3: { x0: -6.6, x1: -5.4, y0: -18.6, y1: -16.6, tip: 'kare', d: 2.2, buyu: 'yatay' },
  sapel: { x0: -5.4, x1: 2.6, y0: -18.6, y1: -14.4, tip: 'kemer', d: 4.5, buyu: 'olcek' },
  tun3b: { x0: 2.6, x1: 3.8, y0: -18.6, y1: -16.7, tip: 'kare', d: 2, buyu: 'yatay' },
  oda3: { x0: 4.6, x1: 8.4, y0: -18.6, y1: -15.2, tip: 'kemer', d: 3, buyu: 'olcek' }
};

export const SENARYO = {
  ad: 'Evinin altına yeraltı şehri',
  adim: [
    { metin: 'Bahçende kimse görmeden dik bir kuyu kazarsan, işe aşağıdan başlarsın.', kaz: ['kuyuA'], ekle: ['merdivenA', 'agiz'], kam: [-3, -1, 30] },
    { metin: 'Çıkan toprağı gece taşırsın, komşuların hiçbir şey fark etmez.', kaz: ['tunA'], ekle: ['yigin'], kam: [-3.5, -2, 25] },
    { metin: 'Ama odayı kare oyarsan, tavan toprağın ağırlığına dayanamaz ve çöker.', kaz: ['oda1k'], ekle: ['moloz'], efekt: 'cokus', kam: [-3.4, -5, 15] },
    { metin: 'Bu yüzden tavanı kemer gibi oyar, aradaki kalın duvarı taşıyıcı bırakırsın.', kaldir: ['oda1k', 'moloz'], kaz: ['oda1', 'kapi12', 'oda2'], kam: [-.4, -5, 19] },
    { metin: 'Aşağısı zifiri karanlık; duvara oyduğun nişlere kandil yakarsın.', ekle: ['k1', 'k2', 'k3', 'k4', 'yatak', 'masa'], isik: 1, kam: [-.4, -5, 16] },
    { metin: 'Ama kandil havayı tüketir, duman birikir. Yüzeye bir hava bacası açarsın.', kaz: ['tunV', 'baca'], ekle: ['duman', 'agizV'], oklar: [[-7.3, -2.5, 'asagi'], [-3.2, -5.6, 'sag'], [2.6, -5.6, 'sag'], [6, -2.5, 'yukari']], kam: [-.6, -3.4, 25] },
    { metin: 'Daha derine inersin. Aşağısı yaz kış aynı serinlikte: burası kilerin olur.', kaz: ['kuyuA2', 'tunA2', 'salon'], ekle: ['merdivenA2', 'kupler', 'k5', 'k6'], kam: [-1.5, -9.8, 22] },
    { metin: 'Su için bir kuyuyu taban suyuna kadar indirirsin; dışarı çıkmana gerek kalmaz.', kaz: ['tun23', 'ahir', 'kuyuW'], ekle: ['su', 'kova', 'k7', 'saman'], kam: [2.4, -15, 25] },
    { metin: 'Tehlike gelirse dev yuvarlak taş kapıyı yuvarlar, geçidi içeriden kapatırsın.', ekle: ['kapi'], hareket: ['kapi'], kam: [.6, -11.3, 11] },
    { metin: 'Kat kat inersin: ahırlar, salonlar, yatak odaları. Artık bir şehrin var.', kaz: ['kuyuA3', 'tunA3', 'sapel', 'tun3b', 'oda3'], ekle: ['merdivenA3', 'k8', 'k9', 'k10', 'sira', 'yatak3'], kam: [0, -11, 40] },
    { metin: 'Kapadokya\'da Derinkuyu tam böyle; seksen metreden derine iner. Sen olsan ilk neyi kazardın?', gece: .75, isik: 1, kam: [0, -7.5, 50] }
  ],
  varsayilan: { title: 'Evinin Altına Şehir', yt_title: 'Evinin Altına Yeraltı Şehri Kazarsan Ne Olur?', yt_desc: 'Kemerli odalar, hava bacaları, kuyular ve yuvarlak taş kapılar: Kapadokya yeraltı şehirleri adım adım. Sen olsan ilk neyi kazardın?', hashtags: ['#shorts', '#yeraltışehri', '#kapadokya', '#derinkuyu', '#mühendislik', '#tarih'] }
};

/* ---------------- dokular ---------------- */
function tex(w, h, draw, rep = [1, 1], srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function soilDraw(dark) {
  return (g, w, h) => {
    const r = rng(dark ? 7 : 3);
    // katmanlar (yatay toprak tabakaları)
    let y = 0; while (y < h) { const bh = 20 + r() * 70, l = (dark ? 16 : 26) + r() * 10, hue = 24 + r() * 8; g.fillStyle = `hsl(${hue},${38 + r() * 14}%,${l}%)`; g.fillRect(0, y, w, bh + 2); y += bh; }
    // ince doku
    for (let i = 0; i < 26000; i++) { const x = r() * w, yy = r() * h, l = (dark ? 10 : 18) + r() * 26; g.fillStyle = `hsla(26,35%,${l}%,${.25 + r() * .35})`; g.fillRect(x, yy, 1 + r() * 2.5, 1 + r() * 2.5); }
    // dikey çatlaklar / kazma izleri
    g.lineCap = 'round';
    for (let i = 0; i < (dark ? 160 : 90); i++) { const x = r() * w, yy = r() * h, L = 10 + r() * (dark ? 30 : 60); g.strokeStyle = `hsla(25,40%,${dark ? 6 : 12}%,${.35 + r() * .3})`; g.lineWidth = 1 + r() * 2; g.beginPath(); g.moveTo(x, yy); g.lineTo(x + (r() - .5) * (dark ? 18 : 8), yy + L); g.stroke(); }
    // taşlar
    for (let i = 0; i < 70; i++) { const x = r() * w, yy = r() * h, s = 3 + r() * 9, l = 30 + r() * 18; g.fillStyle = `hsl(30,18%,${l}%)`; g.beginPath(); g.ellipse(x, yy, s, s * (.6 + r() * .4), r() * 3, 0, 7); g.fill(); }
  };
}

/* ---------------- motor ---------------- */
export function createKazi(width, height) {
  const canvas = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(width, height, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, width / height, .1, 600);
  const DAY = new THREE.Color('#a9cdea'), NIGHT = new THREE.Color('#0a1226'); scene.background = DAY.clone();
  const hemi = new THREE.HemisphereLight(0xdfeeff, 0x5a4630, 1.3); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1dc, 2.4); sun.position.set(14, 30, 26); sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -10, near: 1, far: 90 }); sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0005; scene.add(sun, sun.target);
  const ambUnder = new THREE.AmbientLight(0xffb070, 0); scene.add(ambUnder);

  const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .85, ...o });
  const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y + h / 2, z); b.castShadow = b.receiveShadow = true; return b; };

  /* yüzey: çimen, ev, bahçe */
  const grassTex = tex(512, 512, (g, w, h) => { const r = rng(11); g.fillStyle = '#5f9a3a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { g.fillStyle = `hsla(${88 + r() * 20},${45 + r() * 20}%,${30 + r() * 20}%,.6)`; g.fillRect(r() * w, r() * h, 1.5, 3 + r() * 4); } for (let i = 0; i < 8; i++) { g.fillStyle = `rgba(255,255,255,${i % 2 ? .04 : 0})`; g.fillRect(0, i * h / 8, w, h / 8); } }, [24, 24]);
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(160, 120), M('#ffffff', { map: grassTex, roughness: 1 })); grass.rotation.x = -Math.PI / 2; grass.position.set(0, 0, -60); grass.receiveShadow = true; scene.add(grass);

  const house = new THREE.Group(); house.position.set(0, 0, -15); scene.add(house);
  const wallM = M('#cfcbc3', { roughness: .9 }), trimM = M('#f4f2ee'), roofM = M('#8f3d2f', { roughness: .75 }), shutM = M('#24395e');
  const glassM = new THREE.MeshStandardMaterial({ color: '#1d2b3d', roughness: .15, metalness: .4, emissive: '#ffcf7a', emissiveIntensity: 0 });
  house.add(box(13, .5, 9, M('#8d8a83'), 0, 0, 0), box(12.4, 6.6, 8.4, wallM, 0, .5, 0));
  { const sh = new THREE.Shape(); sh.moveTo(-7, 0); sh.lineTo(7, 0); sh.lineTo(0, 3.4); sh.closePath(); const g = new THREE.ExtrudeGeometry(sh, { depth: 9.6, bevelEnabled: false }); g.translate(0, 0, -4.8);
    const roof = new THREE.Mesh(g, roofM); roof.position.y = 7.1; roof.castShadow = true; house.add(roof); house.add(box(1, 2.4, 1, M('#7a6a5c'), 3.6, 8.2, -1.5)); }
  const winds = [];
  const win = (x, y) => { const z = 4.21; house.add(box(1.5, 1.9, .12, trimM, x, y - .1, z)); const gl = box(1.25, 1.6, .14, glassM, x, y + .05, z + .02); house.add(gl); winds.push(gl);
    house.add(box(.12, 1.6, .16, trimM, x, y + .05, z + .03), box(1.25, .1, .16, trimM, x, y + .8, z + .03)); house.add(box(.5, 1.8, .1, shutM, x - 1.05, y - .05, z), box(.5, 1.8, .1, shutM, x + 1.05, y - .05, z)); };
  [-4.6, -1.8, 1.8, 4.6].forEach(x => win(x, 4.6)); [-4.6, 4.6].forEach(x => win(x, 1.6));
  house.add(box(2.6, 2.6, .12, trimM, 0, .5, 4.21), box(2.2, 2.3, .16, glassM, 0, .55, 4.24)); winds.push(house.children.at(-1));
  house.add(box(4.6, .2, 2.2, trimM, 0, 3.4, 5.2), box(.16, 2.9, .16, trimM, -2.1, .5, 6.1), box(.16, 2.9, .16, trimM, 2.1, .5, 6.1));
  const treeM = [M('#3d6e2c'), M('#4f8a34'), M('#2f5a24')], trunkM = M('#5b4430');
  const tree = (x, z, s = 1) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.add(box(.45 * s, 2.6 * s, .45 * s, trunkM)); const r = rng(x * 13 + z * 7 + 99);
    for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry((1.3 + r() * .7) * s, 1), treeM[i % 3]); b.position.set((r() - .5) * 1.6 * s, (2.8 + r() * 1.6) * s, (r() - .5) * 1.6 * s); b.castShadow = true; g.add(b); } scene.add(g); };
  tree(-11, -9, 1.2); tree(10.5, -11, 1.4); tree(-15, -24, 1.6); tree(16, -26, 1.5); tree(4, -30, 1.8); tree(-6, -32, 1.7);
  const fenceM = M('#e8e4dc'); for (let x = -22; x <= 22; x += 1.2) scene.add(box(.12, 1.1, .12, fenceM, x, 0, -26)); scene.add(box(44, .1, .08, fenceM, 0, .9, -26), box(44, .1, .08, fenceM, 0, .5, -26));
  { const t = box(1.4, .08, 1, M('#6d5640'), 6.5, .8, -6); scene.add(t, box(.1, .8, .1, trunkM, 6.5, 0, -6)); for (const dx of [-1, 1]) scene.add(box(.6, .5, .6, M('#6d5640'), 6.5 + dx * 1.1, 0, -6)); }

  /* toprak kesit yüzü */
  const maskC = document.createElement('canvas'); maskC.width = MW; maskC.height = MH; const mg = maskC.getContext('2d');
  const maskT = new THREE.CanvasTexture(maskC); maskT.colorSpace = THREE.NoColorSpace;
  const soilT = tex(1024, 1024, soilDraw(false), [3, 3]), soilB = tex(1024, 1024, soilDraw(false), [3, 3], false);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(2 * XW, YD), new THREE.MeshStandardMaterial({ map: soilT, bumpMap: soilB, bumpScale: 2.2, alphaMap: maskT, alphaTest: .5, roughness: 1, color: '#d9c2a6' }));
  face.position.set(0, -YD / 2, 0); face.receiveShadow = true; scene.add(face);
  // toprağın üst kenarında koyu çimen şeridi (kesit çizgisi)
  scene.add(box(2 * XW, .18, .3, M('#3f6d28'), 0, -.12, -.12));
  const innerT = tex(512, 512, soilDraw(true), [1, 1]), innerB = tex(512, 512, soilDraw(true), [1, 1], false);
  const innerM = new THREE.MeshStandardMaterial({ map: innerT, bumpMap: innerB, bumpScale: 3, color: '#c79a72', roughness: 1, side: THREE.BackSide, emissive: '#ff8a3a', emissiveIntensity: 0, emissiveMap: innerT });

  const cav = {}; // id → {def, mesh, p}
  function shapePts(c, p) {
    let { x0, x1, y0, y1 } = c; const cx = (x0 + x1) / 2;
    if (c.buyu === 'asagi') y0 = y1 - (y1 - y0) * p; else if (c.buyu === 'yukari') y1 = y0 + (y1 - y0) * p;
    else if (c.buyu === 'yatay') x1 = x0 + (x1 - x0) * p; else if (c.buyu === 'sol') x0 = x1 - (x1 - x0) * p;
    else { const w = (x1 - x0) * p, h = (y1 - y0) * p; x0 = cx - w / 2; x1 = cx + w / 2; y1 = y0 + h; }
    if (x1 - x0 < .02 || y1 - y0 < .02) return null;
    if (c.tip !== 'kemer') return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    const r = Math.min((x1 - x0) / 2, y1 - y0), sp = y1 - r, mx = (x0 + x1) / 2, pts = [[x0, y0], [x1, y0], [x1, sp]];
    for (let i = 1; i < 18; i++) { const a = Math.PI * i / 18; pts.push([mx + Math.cos(a) * (x1 - x0) / 2, sp + Math.sin(a) * r]); }
    pts.push([x0, sp]); return pts;
  }
  for (const [id, def] of Object.entries(OYUK)) { const mesh = new THREE.Mesh(new THREE.BufferGeometry(), innerM); mesh.visible = false; mesh.receiveShadow = true; scene.add(mesh); cav[id] = { def, mesh, p: -1 }; }
  function setCav(id, p) {
    const c = cav[id]; p = Math.round(p * 60) / 60; if (c.p === p) return false; c.p = p;
    const pts = p > 0 ? shapePts(c.def, p) : null; c.pts = pts; c.mesh.visible = !!pts;
    if (pts) { const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))); const g = new THREE.ExtrudeGeometry(sh, { depth: c.def.d, bevelEnabled: false, curveSegments: 4 }); g.translate(0, 0, -c.def.d);
      // UV: dünyaya göre (doku ölçeği sabit kalsın)
      const pos = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i); uv.setXY(i, (x + z * .7) / 6, (y + z * .3) / 6); }
      c.mesh.geometry.dispose(); c.mesh.geometry = g; }
    return true;
  }
  function drawMask() {
    mg.fillStyle = '#fff'; mg.fillRect(0, 0, MW, MH); mg.fillStyle = '#000';
    for (const c of Object.values(cav)) { if (!c.pts) continue; mg.beginPath(); c.pts.forEach(([x, y], i) => { const px = (x + XW) / (2 * XW) * MW, py = -y / YD * MH; i ? mg.lineTo(px, py) : mg.moveTo(px, py); }); mg.closePath(); mg.fill(); }
    maskT.needsUpdate = true;
  }

  /* nesneler */
  const props = {}; // id → {obj, tip, ...}
  const woodM = M('#7a5734'), clayM = M('#9a5b36', { roughness: .7 }), stoneM = M('#d6cbb8', { roughness: 1, map: tex(256, 256, soilDraw(false), [1, 1]) });
  const addP = (id, obj, ex = {}) => { obj.visible = false; scene.add(obj); props[id] = { obj, base: obj.position.clone(), ...ex }; return obj; };
  const ladder = (y0, y1, x = -7.3, z = -.7) => { const g = new THREE.Group(); g.position.set(x, y0, z); const L = y1 - y0; g.add(box(.08, L, .08, woodM, -.32, 0, 0), box(.08, L, .08, woodM, .32, 0, 0)); for (let y = .3; y < L; y += .38) g.add(box(.64, .06, .08, woodM, 0, y, 0)); return g; };
  addP('merdivenA', ladder(-6.6, .6)); addP('merdivenA2', ladder(-12.6, -6.6)); addP('merdivenA3', ladder(-18.6, -12.6));
  const mouth = (x, z) => { const g = new THREE.Group(); g.position.set(x, 0, z); const ring = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.05, .35, 20, 1, true), stoneM); ring.position.y = .17; ring.material.side = THREE.DoubleSide; ring.castShadow = true;
    const hole = new THREE.Mesh(new THREE.CircleGeometry(.95, 20), new THREE.MeshBasicMaterial({ color: '#0d0905' })); hole.rotation.x = -Math.PI / 2; hole.position.y = .02; g.add(ring, hole); return g; };
  addP('agiz', mouth(-7.3, -1.1)); addP('agizV', mouth(6, -.7));
  { const g = new THREE.Group(); g.position.set(-3.2, 0, -5.5); const c = new THREE.Mesh(new THREE.ConeGeometry(1.9, 1.5, 18), M('#6b4a2e', { map: soilT })); c.position.y = .75; c.castShadow = true; g.add(c); addP('yigin', g, { giris: 'buyu' }); }
  { const g = new THREE.Group(), r = rng(5); for (let i = 0; i < 16; i++) { const s = .25 + r() * .5, m = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), stoneM); m.position.set(-5 + r() * 3.4, -6.6 + s * .6 + (i > 10 ? .4 : 0), -.5 - r() * 2.2); m.rotation.set(r() * 3, r() * 3, r() * 3); m.userData.fall = 1.5 + r() * 1.2; g.add(m); } addP('moloz', g, { giris: 'cokus' }); }
  const lights = [];
  const kandil = (id, x, y, z, light = true) => { const g = new THREE.Group(); g.position.set(x, y, z);
    const nis = new THREE.Mesh(new THREE.BoxGeometry(.7, .6, .3), new THREE.MeshStandardMaterial({ color: '#2a1a10', roughness: 1 })); nis.position.set(0, .25, -.05); g.add(nis);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(.16, 12, 8), clayM); lamp.scale.y = .5; g.add(lamp);
    const fl = new THREE.Mesh(new THREE.ConeGeometry(.06, .22, 8), new THREE.MeshBasicMaterial({ color: '#ffcf6b' })); fl.position.y = .17; g.add(fl);
    let L = null; if (light) { L = new THREE.PointLight(0xffa64d, 0, 9, 1.6); L.position.set(0, .4, .6); g.add(L); lights.push(L); }
    addP(id, g, { giris: 'buyu', flame: fl, light: L }); };
  kandil('k1', -4.6, -4.9, -2.85); kandil('k2', -2.1, -4.9, -2.85); kandil('k3', 1.4, -4.9, -2.85); kandil('k4', 3.9, -4.9, -2.85);
  kandil('k5', -4, -10.6, -3.85); kandil('k6', -.8, -10.6, -3.85, false); kandil('k7', 5.6, -10.8, -3.35);
  kandil('k8', -3.6, -16.4, -4.35); kandil('k9', 1, -16.4, -4.35, false); kandil('k10', 6.4, -16.8, -2.85);
  addP('yatak', (() => { const g = new THREE.Group(); g.position.set(3.4, -6.6, -2); g.add(box(1.9, .35, 1, woodM), box(1.8, .15, .95, M('#a8452f'), 0, .35, 0)); return g; })(), { giris: 'dus' });
  addP('masa', (() => { const g = new THREE.Group(); g.position.set(1.6, -6.6, -1.6); g.add(box(1, .08, .7, woodM, 0, .6, 0), box(.1, .6, .1, woodM, -.4, 0, -.25), box(.1, .6, .1, woodM, .4, 0, .25), box(.1, .6, .1, woodM, -.4, 0, .25), box(.1, .6, .1, woodM, .4, 0, -.25)); return g; })(), { giris: 'dus' });
  addP('kupler', (() => { const g = new THREE.Group(), prof = []; for (let i = 0; i <= 12; i++) { const t = i / 12; prof.push(new THREE.Vector2(.12 + Math.sin(t * Math.PI) * .38 - (t > .85 ? .1 : 0), t * 1.2)); }
    const geo = new THREE.LatheGeometry(prof, 16); [-4.4, -3.5, -2.6, -1.5, -.6].forEach((x, i) => { const m = new THREE.Mesh(geo, clayM); m.position.set(x, -12.6, -1.4 - (i % 2) * 1.2); m.scale.setScalar(.9 + (i % 3) * .12); m.castShadow = true; g.add(m); }); return g; })(), { giris: 'dus' });
  addP('su', (() => { const g = new THREE.Group(); const wm = new THREE.MeshStandardMaterial({ color: '#3a8fd6', transparent: true, opacity: .75, roughness: .2, emissive: '#0d3a66', emissiveIntensity: .4 });
    const band = new THREE.Mesh(new THREE.PlaneGeometry(2 * XW, 1.6), wm); band.position.set(0, -20.8, .03); g.add(band); return g; })(), { giris: 'buyu' });
  addP('kova', (() => { const g = new THREE.Group(); g.position.set(4.2, -19.6, -.5); const b = new THREE.Mesh(new THREE.CylinderGeometry(.2, .15, .35, 12), woodM); g.add(b);
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, 1, 4), M('#d9c39a')); rope.position.y = .5; g.add(rope); g.userData.rope = rope; return g; })(), { giris: 'belir', kova: true });
  addP('saman', (() => { const g = new THREE.Group(); [[2.8, 0], [3.9, -.5], [5.9, -.2]].forEach(([x, z]) => g.add(box(1, .7, .7, M('#d8b55a'), x, -12.6, -1.3 + z))); g.add(box(.9, .6, .6, M('#d8b55a'), 3.3, -11.9, -1.3)); return g; })(), { giris: 'dus' });
  addP('kapi', (() => { const g = new THREE.Group(); g.position.set(-.35, -11.6, -.7); const d = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, .45, 28), stoneM); d.rotation.x = Math.PI / 2; d.castShadow = true;
    const h = new THREE.Mesh(new THREE.CylinderGeometry(.18, .18, .5, 12), new THREE.MeshStandardMaterial({ color: '#2a2018' })); h.rotation.x = Math.PI / 2; g.add(d, h); return g; })(), { giris: 'buyu', kapi: { x1: 1.2, r: 1 } });
  addP('sira', (() => { const g = new THREE.Group(); for (const x of [-3.8, -1.6, .6]) g.add(box(1.6, .45, .5, woodM, x, -18.6, -2.4)); return g; })(), { giris: 'dus' });
  addP('yatak3', (() => { const g = new THREE.Group(); g.position.set(6.6, -18.6, -1.8); g.add(box(1.9, .35, 1, woodM), box(1.8, .15, .95, M('#3d6aa8'), 0, .35, 0)); return g; })(), { giris: 'dus' });
  // duman parçacıkları (baca) + evin bacası
  const smokeTex = tex(64, 64, (g, w) => { const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); });
  const mkSmoke = (n, col) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); return new THREE.Points(g, new THREE.PointsMaterial({ map: smokeTex, color: col, size: 1.4, transparent: true, opacity: .55, depthWrite: false })); };
  const vSmoke = mkSmoke(40, '#8a8580'), hSmoke = mkSmoke(30, '#d8d8d8'); vSmoke.visible = false; scene.add(vSmoke, hSmoke); props.duman = { obj: vSmoke, base: new THREE.Vector3(), giris: 'belir', smoke: true };

  /* zaman çizelgesi */
  let plan = null, segs = [];
  function setPlan(adimlar, sg) {
    plan = adimlar; segs = sg;
    const ev = { cav: {}, prop: {}, kaldir: {} };
    plan.forEach((a, i) => { const s = segs[i]; if (!s) return;
      (a.kaz || []).forEach((id, j) => { if (cav[id]) ev.cav[id] = { t: s.start + .3 + j * .9, dur: 1.5 }; });
      (a.ekle || []).forEach((id, j) => { if (props[id]) ev.prop[id] = { t: s.start + (props[id].giris === 'cokus' ? 2.3 : .5 + j * .22), step: i }; });
      (a.kaldir || []).forEach(id => { ev.kaldir[id] = s.start + .15; }); });
    plan.ev = ev;
  }
  const camCur = { x: 0, y: 0, d: 30 };
  function stepAt(t) { let i = segs.findIndex(s => t < s.start + s.dur); return i < 0 ? segs.length - 1 : i; }
  function level(key, t) { // isik/gece: adımlar arasında yumuşak geçiş
    let v = 0; for (let i = 0; i < plan.length; i++) { const s = segs[i]; if (!s || t < s.start) break; const want = plan[i][key] ?? (i ? null : 0); if (want == null) continue; const k = smooth(clamp((t - s.start) / 1.8)); v = lerp(v, want, k); } return v;
  }

  function render(t) {
    if (!plan) return canvas;
    const ev = plan.ev; let maskDirty = false;
    for (const id in cav) { const e = ev.cav[id], kal = ev.kaldir[id]; let p = e ? ease(clamp((t - e.t) / e.dur)) : 0; if (kal != null && t >= kal) p = 0; if (e && t < e.t) p = 0; maskDirty = setCav(id, p) || maskDirty; }
    if (maskDirty) drawMask();
    const isik = level('isik', t), gece = level('gece', t);
    for (const [id, pr] of Object.entries(props)) {
      const e = ev.prop[id], kal = ev.kaldir[id], o = pr.obj; let vis = e && t >= e.t && !(kal != null && t >= kal);
      o.visible = !!vis; if (!vis) { if (pr.light) pr.light.intensity = 0; continue; }
      const k = clamp((t - e.t) / .7), lt = t - e.t;
      o.position.copy(pr.base); o.scale.setScalar(1);
      if (pr.giris === 'buyu') o.scale.setScalar(Math.max(.001, ease(k)));
      else if (pr.giris === 'dus') o.position.y += (1 - ease(k)) * 2.5;
      else if (pr.giris === 'cokus') o.children.forEach(m => { const f = clamp(lt / .9); m.position.y = (m.userData.y0 ??= m.position.y) + (1 - f * f) * m.userData.fall * 1.6; m.visible = lt > m.userData.fall * .15; });
      if (pr.flame) { const fl = .85 + .15 * Math.sin(t * 17 + o.position.x * 5) + .08 * Math.sin(t * 31 + o.position.y); pr.flame.scale.set(1, fl, 1); if (pr.light) pr.light.intensity = (4 + 8 * isik + 10 * gece) * fl * ease(k); }
      if (pr.kova) { const yy = Math.sin(lt * .9) * .5 + .3; o.position.y = pr.base.y + yy; o.userData.rope.scale.y = 7 - yy; o.userData.rope.position.y = (7 - yy) / 2; }
      if (pr.kapi) { const step = plan.findIndex(a => (a.hareket || []).includes(id)), s = segs[step]; if (s) { const q = smooth(clamp((t - s.start - 1.4) / 2.2)), x = lerp(pr.base.x, pr.kapi.x1, q); o.position.x = x; o.children[0].rotation.y = -(x - pr.base.x) / pr.kapi.r; } }
      if (pr.smoke) { const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const ph = ((lt * .35 + i / a.count) % 1); a.setXYZ(i, 6 + Math.sin(i * 7.1 + lt) * .25 * ph * 3, -6 + ph * 12, -.6 + Math.cos(i * 3.3) * .3); } a.needsUpdate = true; o.material.opacity = .5 * ease(k); }
    }
    { const a = hSmoke.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const ph = ((t * .12 + i / a.count) % 1); a.setXYZ(i, 3.6 + ph * 2.5 + Math.sin(i + t) * .3, 10.6 + ph * 6, -16.5 + Math.cos(i) * .3); } a.needsUpdate = true; }
    // ışık ve gece
    scene.background.copy(DAY).lerp(NIGHT, gece); hemi.intensity = lerp(1.3, .35, gece); sun.intensity = lerp(2.4, .3, gece); ambUnder.intensity = .25 * isik + .35 * gece;
    glassM.emissiveIntensity = 2.2 * gece; innerM.emissiveIntensity = .1 * isik + .22 * gece; face.material.color.set('#d9c2a6').multiplyScalar(lerp(1, .8, gece));
    // kamera
    const i = stepAt(t), s = segs[i], want = plan[i].kam || [0, -5, 30], prev = i ? (plan[i - 1].kam || want) : want, k = smooth(clamp((t - s.start) / 1.6));
    camCur.x = lerp(prev[0], want[0], k); camCur.y = lerp(prev[1], want[1], k); camCur.d = lerp(prev[2], want[2], k);
    let sx = 0, sy = 0; if (plan[i].efekt === 'cokus') { const lt = t - s.start - 2.3; if (lt > 0 && lt < 1.2) { const a = (1 - lt / 1.2) * .25; sx = Math.sin(lt * 61) * a; sy = Math.cos(lt * 47) * a; } }
    const drift = Math.sin(t * .25) * camCur.d * .012;
    camera.position.set(camCur.x + drift + sx, camCur.y + camCur.d * .09 + sy, camCur.d); camera.lookAt(camCur.x + drift * .5, camCur.y, -1.2);
    renderer.render(scene, camera); return canvas;
  }
  function project(x, y, z) { const v = new THREE.Vector3(x, y, z).project(camera); return { x: (v.x + 1) / 2 * width, y: (1 - v.y) / 2 * height, ok: v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05 }; }
  function resize(w, h) { width = w; height = h; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  // ses efektleri için olay listesi: ne, ne zaman, ne kadar
  function events() {
    if (!plan) return []; const ev = plan.ev, out = [];
    for (const [id, e] of Object.entries(ev.cav)) out.push({ t: e.t, dur: e.dur, ne: /kuyu|baca/.test(id) ? 'kazDik' : 'kaz', id });
    for (const [id, e] of Object.entries(ev.prop)) {
      const ne = /^k\d/.test(id) ? 'kandil' : id === 'moloz' ? 'cokus' : id === 'duman' ? 'ruzgar' : id === 'su' ? 'su' : id === 'kova' ? 'kova' : id === 'kapi' ? 'kapi' : id === 'yigin' ? 'toprak' : /merdiven|agiz/.test(id) ? 'tahta' : 'koy';
      const x = { t: e.t, ne, id }; if (ne === 'kapi') { const i = plan.findIndex(a => (a.hareket || []).includes(id)); if (segs[i]) { x.t = segs[i].start + 1.4; x.dur = 2.2; } } out.push(x);
    }
    const gi = plan.findIndex(a => a.gece); if (gi >= 0 && segs[gi]) out.push({ t: segs[gi].start, ne: 'gece' });
    const yi = plan.findIndex(a => (a.kaz || []).some(id => !/kuyuA$|tunA$/.test(id))); if (yi >= 0 && segs[yi]) out.push({ t: segs[yi].start, ne: 'yeralti' });
    return out.sort((a, b) => a.t - b.t);
  }
  return { canvas, setPlan, render, project, resize, events, stepAt: t => stepAt(t) };
}

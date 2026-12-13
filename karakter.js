// Gündem Animatör — SUNUCU KARAKTER (kullanıcının verdiği görselden, ücretsiz, tarayıcıda)
// Görsel (lib/sunucu.webp) bir 2D iskelete bağlanır: gövde, baş, kollar, el ve kumaş ayrı ayrı bükülür.
// Nefes alma, ağırlık aktarma, göz kırpma, sesle senkron ağız hareketi ve el kol hareketleri.
// (Eski 3D işçi karakteri: karakter-3d.js)
import * as THREE from './lib/three.module.min.js';

export const ACTIONS = { bekle: 'rahat duruş, konuşurken hafif el hareketleri', el_salla: 'el sallar (selam/veda)', goster: 'yapıyı eliyle gösterir', dusun: 'eli çenesinde düşünür',
  sasir: 'şaşırır (eller yukarı)', basparmak: 'zafer/onay hareketi', alkis: 'alkışlar', yuru: 'hafifçe sallanır' };

const OX = 100, OY = 60, IW = 820, IH = 940;          // görsel, orijinal 1024'lük resimden kırpıldı (OX, OY)
const CX = 508;                                        // gövde orta çizgisi
const J = { root: [508, 985], hips: [508, 620], spine: [508, 440], head: [508, 250],
  uL: [432, 266], fL: [300, 276], hL: [172, 286], dL: [350, 272],
  uR: [584, 266], fR: [716, 276], hR: [844, 286], dR: [666, 272] };
const PARENT = { root: null, hips: 'root', spine: 'hips', head: 'spine', uL: 'spine', fL: 'uL', hL: 'fL', dL: 'uL', uR: 'spine', fR: 'uR', hR: 'fR', dR: 'uR' };
const NAMES = Object.keys(J);
const LAYER = { root: 0, hips: 0, spine: 0, head: 0, dL: 1, dR: 1, uL: 2, uR: 2, fL: 3, fR: 3, hL: 4, hR: 4 };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const X = x => x - CX, Y = y => -y;
const PI2 = Math.PI * 2;

// her köşe hangi kemiğe ne kadar bağlı (kollar yatay T-duruşunda)
function weightsAt(x, y) {
  const w = {};
  const side = x < 444 ? 'L' : x > 572 ? 'R' : null, m = side === 'R' ? 1016 - x : x; // sağ kolu sola aynala
  const drape = side && m > 316 && m < 376 && y > 286 && y < 430;
  if (side && (y < 312 || drape)) {
    if (drape) { w['d' + side] = 1; return w; }
    const s = sstep(452, 416, m), e = sstep(314, 288, m), h = sstep(184, 160, m);
    w.spine = 1 - s; w['u' + side] = s * (1 - e); w['f' + side] = s * e * (1 - h); w['h' + side] = s * e * h; return w;
  }
  const hd = sstep(266, 232, y), hp = sstep(410, 452, y), rt = sstep(590, 650, y);
  w.head = hd; w.spine = (1 - hd) * (1 - hp); w.hips = hp * (1 - rt); w.root = rt; return w;
}

// pozlar (derece). Sol kol (ekranın solu) için + aşağı, sağ kol için − aşağı.
const REST = { root: 0, hips: 0, spine: 0, head: 0, uL: 77, fL: 7, hL: 6, uR: -77, fR: -7, hR: -6, hop: 0 };
const POSES = {
  bekle: (lt, t) => ({ uL: 76 + 2.5 * Math.sin(t * 1.3), fL: 10 + 9 * Math.max(0, Math.sin(t * 1.7)) ** 2, hL: 8 + 6 * Math.sin(t * 2.1), uR: -76 - 2 * Math.sin(t * 1.1 + 1), fR: -9 - 5 * Math.max(0, Math.sin(t * 1.4 + 2)) }),
  goster: (lt, t) => ({ uL: 20 + 3 * Math.sin(t * 1.6), fL: -3, hL: -16 + 4 * Math.sin(t * 2.3), spine: 1.8, head: 4, hips: .6 }),
  el_salla: (lt, t) => { const k = Math.sin(PI2 * 1.7 * lt); return { uR: 32, fR: 86 + 15 * k, hR: 12 * Math.sin(PI2 * 1.7 * lt - .7), head: -3, spine: -1.2, uL: 78 }; },
  dusun: (lt, t) => ({ uL: 62, fL: 184 + 2 * Math.sin(t * 1.2), hL: 22, head: 6 + 1.5 * Math.sin(t * .9), spine: .8, uR: -80, fR: -14 }),
  sasir: (lt, t) => ({ uL: 34, fL: -122, hL: -14, uR: -34, fR: 122, hR: 14, spine: 0, head: -2 * Math.sin(lt * 9) * Math.exp(-lt * 2), hop: 14 * Math.max(0, Math.sin(Math.min(lt, .45) / .45 * Math.PI)) }),
  basparmak: (lt, t) => ({ uR: -52, fR: 124 + 7 * Math.sin(PI2 * 1.4 * lt), hR: 10, head: 2.5 * Math.sin(PI2 * 1.4 * lt), spine: -.8, uL: 78 }),
  alkis: (lt, t) => { const k = (1 + Math.sin(PI2 * 2.6 * lt)) / 2; return { uL: 68, fL: 126 - 13 * k, hL: 8, uR: -68, fR: -126 + 13 * k, hR: -8, head: 1.5 * Math.sin(PI2 * 1.3 * lt) }; },
  yuru: (lt, t) => ({ root: 2.2 * Math.sin(PI2 * .9 * lt), spine: -1.2 * Math.sin(PI2 * .9 * lt), uL: 74 + 8 * Math.sin(PI2 * .9 * lt), uR: -74 + 8 * Math.sin(PI2 * .9 * lt) })
};

export async function createPresenter(width = 620, height = 800) {
  const img = new Image(); img.src = new URL('./lib/sunucu.webp', import.meta.url).href; await img.decode();
  const base = document.createElement('canvas'); base.width = IW; base.height = IH; const bg = base.getContext('2d', { willReadFrequently: true }); bg.drawImage(img, 0, 0);
  const alpha = bg.getImageData(0, 0, IW, IH).data;
  const A = (x, y) => { const xi = Math.round(x - OX), yi = Math.round(y - OY); return xi < 0 || yi < 0 || xi >= IW || yi >= IH ? 0 : alpha[(yi * IW + xi) * 4 + 3]; };
  const px = (x, y) => { const i = (Math.round(y - OY) * IW + Math.round(x - OX)) * 4; return `rgb(${alpha[i]},${alpha[i + 1]},${alpha[i + 2]})`; };

  // göz kapalı / ağız açık varyantları (görsel üzerine boyanır)
  function variant(blink, mouth) {
    const c = document.createElement('canvas'); c.width = IW; c.height = IH; const g = c.getContext('2d'); g.drawImage(base, 0, 0); g.translate(-OX, -OY);
    if (blink) for (const [ex, ey] of [[490, 174], [524, 174]]) {
      const grd = g.createLinearGradient(0, ey - 6, 0, ey + 6); grd.addColorStop(0, px(ex, ey - 8)); grd.addColorStop(1, px(ex, ey + 9));
      g.fillStyle = grd; g.beginPath(); g.ellipse(ex, ey - .5, 9.8, 6, 0, 0, PI2); g.fill();
      g.strokeStyle = 'rgba(40,24,22,.95)'; g.lineWidth = 1.8; g.lineCap = 'round'; g.beginPath(); g.moveTo(ex - 9, ey); g.quadraticCurveTo(ex, ey + 3.4, ex + 9, ey); g.stroke();
    }
    if (mouth) { const ry = mouth === 1 ? 1.5 : 2.7; g.fillStyle = '#4e161c'; g.beginPath(); g.ellipse(506, 204.6, 5.2, ry, 0, 0, PI2); g.fill();
      if (mouth === 2) { g.fillStyle = 'rgba(245,235,230,.85)'; g.fillRect(502.5, 202.6, 7, 1.1); } }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  const TEX = {}; for (const b of [0, 1]) for (const m of [0, 1, 2]) TEX[b + '' + m] = variant(b, m);

  // ızgara ağ + kemik ağırlıkları
  const STEP = 7, nx = Math.ceil(IW / STEP) + 1, ny = Math.ceil(IH / STEP) + 1, pos = [], uv = [], si = [], sw = [], lay = [], dom = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = OX + Math.min(IW, i * STEP), y = OY + Math.min(IH, j * STEP); pos.push(X(x), Y(y), 0); uv.push((x - OX) / IW, 1 - (y - OY) / IH);
    const w = Object.entries(weightsAt(x, y)).filter(e => e[1] > 1e-3).sort((a, b) => b[1] - a[1]).slice(0, 4), sum = w.reduce((a, e) => a + e[1], 0) || 1;
    for (let k = 0; k < 4; k++) { si.push(w[k] ? NAMES.indexOf(w[k][0]) : 0); sw.push(w[k] ? w[k][1] / sum : 0); }
    lay.push(w.reduce((a, e) => Math.max(a, e[1] > .35 ? LAYER[e[0]] : 0), 0));
    dom.push(w[0] ? LAYER[w[0][0]] : 0);
  }
  const tris = [];
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1, x0 = OX + i * STEP, y0 = OY + j * STEP;
    let vis = 0; for (let yy = 0; yy <= STEP && !vis; yy += 2) for (let xx = 0; xx <= STEP; xx += 2) if (A(x0 + xx, y0 + yy) > 8) { vis = 1; break; }
    if (!vis) continue;
    // farklı hareket eden parçaları birbirine bağlayan hücreler uzayıp çizgi yapmasın
    const ds = [dom[a], dom[b], dom[c], dom[d]], lo = Math.min(...ds), hi = Math.max(...ds); if ((lo <= 1 && hi >= 3) || (lo === 0 && hi === 1)) continue;
    const L = Math.max(lay[a], lay[b], lay[c], lay[d]); tris.push([L, a, c, b], [L, b, c, d]);
  }
  tris.sort((p, q) => p[0] - q[0]); // ressam sırası: gövde → kumaş → kol → ön kol → el
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); geo.setIndex(tris.flatMap(t => t.slice(1)));

  const bones = {}; for (const n of NAMES) { const b = new THREE.Bone(); b.name = n; const p = PARENT[n], P = p ? J[p] : [CX, 0]; b.position.set(J[n][0] - P[0], -(J[n][1] - P[1]), 0); bones[n] = b; if (p) bones[p].add(b); }
  const mat = new THREE.MeshBasicMaterial({ map: TEX['00'], transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide });
  const mesh = new THREE.SkinnedMesh(geo, mat); mesh.add(bones.root); mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(NAMES.map(n => bones[n]))); mesh.frustumCulled = false; mesh.renderOrder = 1;

  // ayak altı yumuşak gölge
  const sc = document.createElement('canvas'); sc.width = 256; sc.height = 64; const sg = sc.getContext('2d'), rg = sg.createRadialGradient(128, 128, 4, 128, 128, 124);
  rg.addColorStop(0, 'rgba(0,0,0,.55)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); sg.setTransform(1, 0, 0, .25, 0, 0); sg.fillStyle = rg; sg.fillRect(0, 0, 256, 256);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(330, 80), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthTest: false, depthWrite: false }));
  shadow.position.set(0, Y(975), 0); shadow.renderOrder = 0;

  const scene = new THREE.Scene(); scene.add(shadow, mesh);
  const S = Math.min(.78, height / 1060), cam = new THREE.OrthographicCamera(-width / 2 / S, width / 2 / S, height / 2 / S, -height / 2 / S, -10, 10);
  cam.position.set((Math.min(230, width * .4) - width / 2) / S, Y(985) - 26 / S + height / 2 / S, 5);
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true, premultipliedAlpha: true });
  renderer.setPixelRatio(1); renderer.setSize(width, height, false); renderer.setClearColor(0, 0); renderer.outputColorSpace = THREE.SRGBColorSpace;

  let tl = [{ start: 0, act: 'bekle' }], showFrom = 0, showTo = 1e9;
  function setTimeline(list, from = 0, to = 1e9) { tl = (list && list.length ? list : [{ start: 0, act: 'bekle' }]).slice().sort((a, b) => a.start - b.start); showFrom = from; showTo = to; }
  const actAt = t => { let i = 0; for (let k = 0; k < tl.length; k++) if (tl[k].start <= t) i = k; return i; };
  function poseAt(t) {
    const i = actAt(t), cur = tl[i], f = POSES[cur.act] || POSES.bekle, lt = Math.max(0, t - cur.start), o = { ...REST, ...f(lt, t) };
    const BL = .5; if (i > 0 && lt < BL) { const pv = tl[i - 1], pf = POSES[pv.act] || POSES.bekle, po = { ...REST, ...pf(t - pv.start, t) }, k = sstep(0, BL, lt);
      for (const n in o) o[n] = po[n] + (o[n] - po[n]) * k; }
    // canlılık katmanı: ağırlık aktarma, nefes, baş mikro hareketi
    o.root += .9 * Math.sin(PI2 * t / 6.3); o.hips += -.6 * Math.sin(PI2 * t / 6.3 + .4); o.spine += .5 * Math.sin(PI2 * t / 3.9);
    o.head += 1.3 * Math.sin(PI2 * t / 4.4 + 1) + .6 * Math.sin(PI2 * t / 1.9);
    return o;
  }
  const blinkAt = t => { const p = 3.6, k = Math.floor(t / p), ph = t - k * p - ((k * 7919) % 13) / 13 * 1.6; return ph > 0 && ph < .12; };

  function render(t, voice) {
    const o = poseAt(t), D = THREE.MathUtils.degToRad;
    // sesle ağız: dışarıdan ses seviyesi gelirse onu kullan, yoksa konuşma ritmi
    const lv = voice != null ? voice : (t > showFrom + .3 && t < showTo - 1.2 ? Math.max(0, Math.sin(t * 11.3) * Math.sin(t * 3.1 + 1) * 1.4) : 0);
    o.head += lv * 1.6 * Math.sin(t * 6.5);
    for (const n of ['root', 'hips', 'spine', 'head', 'uL', 'fL', 'hL', 'uR', 'fR', 'hR']) bones[n].rotation.z = D(o[n]);
    bones.root.position.y = -J.root[1] + o.hop; bones.spine.scale.set(1, 1 + .006 * Math.sin(PI2 * t / 3.9), 1);
    // kumaş sarkar: kol dönse de yerçekimiyle aşağı bakar, biraz gecikmeli sallanır
    for (const s of ['L', 'R']) { const p = poseAt(t - .12), wa = p.root + p.hips + p.spine + p['u' + s]; bones['d' + s].rotation.z = D(-wa * .92 + 2.5 * Math.sin(t * 2.4 + (s === 'L' ? 0 : 1.3))); }
    mat.map = TEX[(blinkAt(t) ? 1 : 0) + '' + (lv > .45 ? 2 : lv > .12 ? 1 : 0)];
    const a = clamp((t - showFrom) / .35) * clamp((showTo - t) / .35), sc = .85 + .15 * Math.min(1, (t - showFrom) / .35 * 1.15);
    mesh.visible = shadow.visible = a > 0; mat.opacity = a; shadow.material.opacity = a; const k = Math.max(.01, Math.min(1, sc)); mesh.scale.setScalar(k); mesh.position.y = Y(985) * (1 - k);
    renderer.render(scene, cam); return canvas;
  }
  return { canvas, render, setTimeline };
}

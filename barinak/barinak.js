// 2D suluboya "doğada barınak" Shorts motoru (23 Aralık 2026).
// Esin: doğada hazır bir yapı bulunur → kazılır → kütük iskelet → dal/yosun/kil örtü → ocak → kapı → karlı/yağmurlu gece.
// Hepsi kodla çizilir (telifsiz): kağıt dokusu, titreyen suluboya lekeleri ("line boil", 8 kare/sn), mürekkep kontur.
export const W = 1080, H = 1920, GY = 1290;

const MEVSIM = {
  sonbahar: { gok: ['#f3dcb8', '#e9b98c'], uzak: '#b9a58f', orta: '#8f7a5f', yer: '#9b7b4c', cim: '#7d6a35', yaprak: ['#d9822b', '#c4562a', '#e3b04b', '#a8442a'], dusen: true, kar: 0 },
  kis: { gok: ['#e6ecf0', '#c9d3db'], uzak: '#a9b4bd', orta: '#7e8d96', yer: '#eef1f2', cim: '#c5cdd2', yaprak: ['#5f7a63', '#4b6650'], dusen: false, kar: 1 },
  yaz: { gok: ['#e4efe3', '#bcd8cf'], uzak: '#9fb59d', orta: '#6d8f63', yer: '#86a35a', cim: '#5f8442', yaprak: ['#5d8f3e', '#7aa84a', '#4c7a35'], dusen: false, kar: 0 },
  ilkbahar: { gok: ['#f1ece0', '#cfe0dc'], uzak: '#b3c2ad', orta: '#7f9c72', yer: '#93a862', cim: '#6c8d45', yaprak: ['#8dbb5a', '#f2b8c6', '#a9cf6b'], dusen: false, kar: 0 }
};
const MUREKKEP = '#3b2a1e';

function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const hsh = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k);
const hex = (c, a) => { const n = parseInt(c.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; };
const koyu = (c, f = .7) => { const n = parseInt(c.slice(1), 16); const r = (n >> 16) * f | 0, g = (n >> 8 & 255) * f | 0, b = (n & 255) * f | 0; return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1); };

export function createBarinak(cfg = {}) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  const M = MEVSIM[cfg.mevsim] || MEVSIM.sonbahar, SEED = hsh(JSON.stringify(cfg)), hava = cfg.hava || (M.kar ? 'kar' : 'yagmur');
  const coat = cfg.mont || '#4f6b45', cap = cfg.bere || '#b8452f';
  let boil = 0; // her 1/8 sn değişen titreme tohumu
  const R = key => mulberry(hsh(key) ^ SEED ^ (boil * 7919));
  const RS = key => mulberry(hsh(key) ^ SEED); // sabit (titremesiz) rastgele

  /* ---------- kağıt dokusu ---------- */
  const paper = document.createElement('canvas'); paper.width = W; paper.height = H; { const p = paper.getContext('2d'), r = mulberry(99);
    p.fillStyle = '#f4ecdc'; p.fillRect(0, 0, W, H); const id = p.getImageData(0, 0, W, H), d = id.data;
    for (let i = 0; i < d.length; i += 4) { const n = (r() - .5) * 26; d[i] += n; d[i + 1] += n; d[i + 2] += n * .9; } p.putImageData(id, 0, 0);
    p.globalAlpha = .07; p.strokeStyle = '#8a7556'; for (let i = 0; i < 900; i++) { const x = r() * W, y = r() * H, a = r() * 6.3, l = 6 + r() * 22; p.lineWidth = .6 + r(); p.beginPath(); p.moveTo(x, y); p.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); p.stroke(); }
    p.globalAlpha = 1; const v = p.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, H * .75); v.addColorStop(0, 'rgba(255,255,255,0)'); v.addColorStop(1, 'rgba(120,90,60,.35)'); p.fillStyle = v; p.fillRect(0, 0, W, H); }

  /* ---------- suluboya fırçaları ---------- */
  function smooth(pts) { g.beginPath(); const n = pts.length; for (let i = 0; i <= n; i++) { const a = pts[i % n], b = pts[(i + 1) % n], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; i ? g.quadraticCurveTo(a[0], a[1], mx, my) : g.moveTo(mx, my); } g.closePath(); }
  function wash(key, pts, col, o = {}) { const r = R(key), j = o.j ?? 5, a = o.a ?? .5;
    for (let L = 0; L < 3; L++) { smooth(pts.map(([x, y]) => [x + (r() - .5) * j * (L + 1), y + (r() - .5) * j * (L + 1)])); g.fillStyle = hex(col, a * (L ? .45 : .8)); g.fill(); }
    if (o.kenar !== false) { smooth(pts.map(([x, y]) => [x + (r() - .5) * j, y + (r() - .5) * j])); g.strokeStyle = hex(koyu(col, .55), o.ka ?? .45); g.lineWidth = o.kw ?? 2.6; g.stroke(); } }
  function blob(key, cx, cy, rx, ry, col, o = {}) { const r = RS(key + 'b'), n = o.n || 14, pts = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, k = 1 + (r() - .5) * (o.d ?? .35); pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); } wash(key, pts, col, o); }
  function cizgi(key, pts, col, w, o = {}) { const r = R(key), j = o.j ?? 2.2; g.lineCap = 'round'; g.lineJoin = 'round';
    for (let L = 0; L < (o.kat ?? 2); L++) { g.beginPath(); pts.forEach(([x, y], i) => { const X = x + (r() - .5) * j, Y = y + (r() - .5) * j; i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.strokeStyle = hex(col, L ? (o.a ?? .9) * .5 : (o.a ?? .9)); g.lineWidth = w * (L ? .55 : 1); g.stroke(); } }
  function kutuk(key, x1, y1, x2, y2, w, col = '#8a6440') { // ince mürekkep kontur + gövde + kabuk çizgileri
    cizgi(key + 'k', [[x1, y1], [x2, y2]], MUREKKEP, w + 5, { a: .75, kat: 1 }); cizgi(key, [[x1, y1], [x2, y2]], col, w, { kat: 2 });
    const r = RS(key), L = Math.hypot(x2 - x1, y2 - y1), n = Math.max(1, L / 40 | 0); g.globalAlpha = .45; for (let i = 0; i < n; i++) { const k = (i + r()) / n, x = lerp(x1, x2, k), y = lerp(y1, y2, k); cizgi(key + i, [[x - (y2 - y1) / L * w * .3, y + (x2 - x1) / L * w * .3], [x + (x2 - x1) / L * 14, y + (y2 - y1) / L * 14]], koyu(col, .55), 1.6, { kat: 1 }); } g.globalAlpha = 1; }

  /* ---------- arka plan ---------- */
  const uzakAgac = [], ortaAgac = [], onAgac = []; { const r = RS('agaclar');
    for (let i = 0; i < 16; i++) uzakAgac.push([i * 75 + r() * 40 - 30, GY - 210 - r() * 60, 150 + r() * 90]);
    for (let i = 0; i < 9; i++) ortaAgac.push([i * 135 + r() * 70 - 40, GY - 90 - r() * 40, 300 + r() * 140]);
    onAgac.push([-60, GY + 60, 900], [1150, GY + 80, 950]); }
  function ladin(key, x, y, h, col, o = {}) { const w = h * .32, kat = 6; cizgi(key + 'g', [[x, y], [x, y - h]], koyu(col, .6), h * .03, { kat: 1, a: o.a ?? .9 });
    for (let i = 0; i < kat; i++) { const yb = y - h * .12 - i * h * .14, ww = w * (1 - i / kat * .82), hh = h * .24; wash(key + i, [[x - ww, yb], [x - ww * .45, yb - hh * .45], [x, yb - hh], [x + ww * .45, yb - hh * .45], [x + ww, yb], [x, yb - hh * .12]], col, { a: o.a ?? .6, j: 4, kw: 1.6, ka: .3 }); }
    if (M.kar) for (let i = 0; i < kat; i++) { const yb = y - h * .12 - i * h * .14, ww = w * (1 - i / kat * .82) * .7; wash(key + 's' + i, [[x - ww, yb - h * .05], [x, yb - h * .2], [x + ww, yb - h * .05], [x, yb - h * .08]], '#ffffff', { a: .7, kenar: false, j: 3 }); } }
  function arkaPlan(gece) {
    const gr = g.createLinearGradient(0, 0, 0, GY); gr.addColorStop(0, M.gok[1]); gr.addColorStop(1, M.gok[0]); g.fillStyle = gr; g.fillRect(-600, -600, W + 1200, GY + 700);
    wash('tepe1', [[-300, GY - 120], [100, GY - 330], [420, GY - 260], [760, GY - 380], [1100, GY - 280], [1400, GY - 200], [1400, GY + 40], [-300, GY + 40]], M.uzak, { a: .4, j: 6, kw: 1.5, ka: .25 });
    for (const [x, y, h] of uzakAgac) ladin('ua' + x, x, y, h, M.uzak, { a: .45 });
    wash('tepe2', [[-300, GY - 60], [300, GY - 140], [900, GY - 90], [1400, GY - 150], [1400, GY + 60], [-300, GY + 60]], M.orta, { a: .45, j: 6, kw: 1.5, ka: .25 });
    for (const [x, y, h] of ortaAgac) ladin('oa' + x, x, y, h, M.orta, { a: .55 });
    // zemin
    wash('zemin', [[-400, GY - 10], [200, GY - 22], [600, GY - 6], [1000, GY - 20], [1500, GY - 8], [1500, H + 300], [-400, H + 300]], M.yer, { a: .75, j: 7, kw: 2, ka: .3 });
    const r = RS('cim'); g.globalAlpha = .6; for (let i = 0; i < 90; i++) { const x = r() * 1500 - 200, y = GY + r() * 560, l = 10 + r() * 18; cizgi('c' + i, [[x, y], [x + (r() - .5) * 8, y - l]], M.cim, 2.2, { kat: 1 }); }
    g.globalAlpha = 1; if (M.dusen) { const r2 = RS('yaprak'); for (let i = 0; i < 70; i++) blob('yp' + i, r2() * 1500 - 200, GY + 10 + r2() * 600, 7 + r2() * 5, 4 + r2() * 3, M.yaprak[i % M.yaprak.length], { a: .75, kenar: false, n: 6 }); }
  }

  /* ---------- devrilmiş ağaç: kök plakası + gövde ---------- */
  const RX = 640, RYc = 1000, RR = 300;
  function devrikAgac() {
    kutuk('govde', RX + 60, RYc + 40, 1500, 560, 150, '#6e5236');
    for (const [k, a, l] of [['d1', -.9, 160], ['d2', -1.4, 130], ['d3', -.5, 120]]) { const x = 1050 + l, y = 760 - l * .3; kutuk(k, x - 60, y + 40, x + Math.cos(a) * l, y + Math.sin(a) * l, 22, '#6e5236'); }
    const r = RS('kok'), pts = []; for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2, k = 1 + (r() - .5) * .28; pts.push([RX + Math.cos(a) * RR * .85 * k, RYc + Math.sin(a) * RR * k]); }
    for (let i = 0; i < 22; i++) { const a = r() * Math.PI * 2, x0 = RX + Math.cos(a) * RR * .75, y0 = RYc + Math.sin(a) * RR * .9, l = 60 + r() * 120; cizgi('kk' + i, [[x0, y0], [x0 + Math.cos(a) * l * .5, y0 + Math.sin(a) * l * .5 + 10], [x0 + Math.cos(a + .3) * l, y0 + Math.sin(a + .3) * l]], '#4a3322', 4 + r() * 5, { kat: 2 }); }
    wash('plaka', pts, '#6b4a2e', { a: .85, j: 6 });
    for (let i = 0; i < 7; i++) blob('pl' + i, RX + (r() - .5) * RR * .9, RYc + (r() - .5) * RR * 1.1, 40 + r() * 50, 30 + r() * 40, i % 2 ? '#4f3722' : '#80603d', { a: .45, kw: 1.4, ka: .25 });
    for (let i = 0; i < 14; i++) { const x = RX + (r() - .5) * RR * 1.1, y = RYc + (r() - .5) * RR * 1.3, rr = 6 + r() * 10; blob('kk' + i, x, y, rr, rr, '#c9a477', { a: .8, kw: 2, ka: .7, n: 9, d: .15 }); blob('kki' + i, x, y, rr * .4, rr * .4, '#6b4a2e', { a: .7, kenar: false, n: 7 }); }
    for (let i = 0; i < 4; i++) blob('tas' + i, RX + (r() - .5) * RR * 1.1, RYc + (r() - .5) * RR * 1.2, 14 + r() * 10, 10 + r() * 7, '#7d786f', { a: .85, d: .5 });
    if (M.kar) wash('plakakar', [[RX - RR * .8, RYc - RR * .55], [RX - RR * .3, RYc - RR * 1.02], [RX + RR * .4, RYc - RR * .98], [RX + RR * .8, RYc - RR * .5], [RX + RR * .3, RYc - RR * .75], [RX - RR * .4, RYc - RR * .78]], '#ffffff', { a: .8, kenar: false });
  }

  /* ---------- sahne öğeleri (zamanla belirir) ---------- */
  const DIREK = 11, poleAt = i => { const k = i / (DIREK - 1); return [110 + k * 250, GY + 34 - k * 58, 470 + k * 110, 735 + k * 95]; };
  function cukur(k) { if (k <= 0) return; blob('cukur', 330, GY + 18, 230 * ease(k), 42 * ease(k), '#3b2a1e', { a: .75, j: 4 }); blob('toprak', 60, GY + 40, 90 * ease(k), 55 * ease(k), '#7a5634', { a: .85 }); }
  function direkler(n, son) { for (let i = 0; i < DIREK; i++) { const k = clamp(n - i); if (k <= 0) continue; const [x1, y1, x2, y2] = poleAt(i), d = (1 - ease(k)) * -140; kutuk('dr' + i, x1, y1 + d, x2, y2 + d, 20, '#9a7148'); } }
  function ortu(kDal, kYosun, kKil) { const P0 = poleAt(0), P1 = poleAt(DIREK - 1), poly = (u) => [[P0[0] - 18, P0[1] + 6], [lerp(P0[0], P0[2], u) - 10, lerp(P0[1], P0[3], u) - 16], [lerp(P1[0], P1[2], u) + 14, lerp(P1[1], P1[3], u) - 12], [P1[0] + 16, P1[1] + 6]];
    if (kDal > 0) { const u = ease(kDal); wash('dal', poly(u), '#3f5f3a', { a: .8, j: 7 }); const r = RS('dalc'); for (let i = 0; i < 60 * u; i++) { const t = r(), s = r() * u, x = lerp(lerp(P0[0], P1[0], t), lerp(P0[2], P1[2], t), s), y = lerp(lerp(P0[1], P1[1], t), lerp(P0[3], P1[3], t), s) - 6; cizgi('dl' + i, [[x - 22, y + 6], [x, y - 4], [x + 22, y + 8]], '#2f4a2c', 3, { kat: 1, a: .8 }); } }
    if (kYosun > 0) { const u = ease(kYosun), r = RS('yosun'); for (let i = 0; i < 34 * u; i++) { const t = r(), s = r() * u * .95, x = lerp(lerp(P0[0], P1[0], t), lerp(P0[2], P1[2], t), s), y = lerp(lerp(P0[1], P1[1], t), lerp(P0[3], P1[3], t), s) - 4; blob('ys' + i, x, y, 26 + r() * 16, 12 + r() * 8, i % 3 ? '#7f8f3a' : '#9aa44a', { a: .75, kw: 1.6 }); } }
    if (kKil > 0) { const u = ease(kKil); wash('kil', poly(u * .35).map(([x, y], i) => i === 1 || i === 2 ? [x, y] : [x, y]), '#a2764a', { a: .55, j: 5 }); }
    if (M.kar && kYosun >= 1) wash('catikar', poly(1).map(([x, y], i) => [x, y - 10 + (i === 0 || i === 3 ? -8 : 0)]).slice(0, 3).concat([[poleAt(4)[2], poleAt(4)[3] + 10]]), '#ffffff', { a: .75, kenar: false }); }
  function ocak(k, t, gece) { if (k <= 0) return; const u = ease(k), x = 470, y = 902; for (let i = 0; i < 4; i++) blob('ot' + i, 300 + i * 34, GY - 12, 22, 16, '#8d877c', { a: .9 });
    wash('baca', [[x - 20, y + 20], [x - 17, y - 130 * u], [x + 19, y - 130 * u], [x + 22, y + 20]], '#9b6a43', { a: .9, j: 3 }); cizgi('bacaag', [[x - 24, y - 130 * u], [x + 24, y - 130 * u]], '#7a5234', 8, { kat: 1 });
    if (k >= 1) duman(x, y - 134, t, gece); }
  function duman(x, y, t, gece) { for (let i = 0; i < 9; i++) { const p = (t * .35 + i / 9) % 1, r = 14 + p * 46; g.globalAlpha = (1 - p) * .35; blob('dm' + i, x + Math.sin(t * .8 + i) * 18 + p * 90, y - p * 380, r, r * .8, gece ? '#8e98a8' : '#d8d2c8', { a: .6, kenar: false, n: 9 }); } g.globalAlpha = 1; }
  function kapi(k) { if (k <= 0) return; const u = ease(k), x = 236, y = GY + 4, w = 74, h = 128 * u; wash('kapiboslugu', [[x - 6, y + 4], [x - 6, y - h - 8], [x + w + 6, y - h - 14], [x + w + 6, y + 4]], '#2a1d14', { a: .9, j: 2 });
    for (let i = 0; i < 4; i++) cizgi('kp' + i, [[x + 8 + i * 18, y], [x + 8 + i * 18, y - h + 4 - i * 1.5]], '#a07a4e', 17, { kat: 2 }); cizgi('kpk', [[x + 4, y - h * .3], [x + w - 4, y - h * .3 - 4]], '#7a5634', 7, { kat: 1 }); cizgi('kpk2', [[x + 4, y - h * .75], [x + w - 4, y - h * .75 - 4]], '#7a5634', 7, { kat: 1 }); }
  function pencere(k) { if (k <= 0) return; blob('pnc', 400, GY - 120, 24 * ease(k), 20 * ease(k), '#2a1d14', { a: .9, n: 10 }); cizgi('pnc1', [[376, GY - 120], [424, GY - 120]], '#7a5634', 5, { kat: 1 }); cizgi('pnc2', [[400, GY - 140], [400, GY - 100]], '#7a5634', 5, { kat: 1 }); }
  function genc(k) { // kesilecek genç ağaç (sağ önde) → devrilir
    const x = 880, y = GY + 40, a = ease(k) * 1.45, h = 330, tx = x + Math.sin(a) * h, ty = y - Math.cos(a) * h; kutuk('genc', x, y, tx, ty, 26, '#8b6b4a');
    if (k < 1) for (let i = 0; i < 3; i++) blob('gy' + i, lerp(x, tx, .7 + i * .12) + (i - 1) * 14, lerp(y, ty, .7 + i * .12), 50 - i * 8, 40, M.yaprak[i % M.yaprak.length], { a: .7 }); else blob('kutukust', x, y - 4, 18, 7, '#d9b07a', { a: .9 }); }
  function yigin(n) { for (let i = 0; i < Math.min(n, 5); i++) kutuk('yg' + i, 760 + i * 4, GY + 50 - i * 16, 1000 + i * 6, GY + 44 - i * 16, 18, '#9a7148'); }
  function kampAtesi(t) { const x = 700, y = GY + 30; for (let i = 0; i < 6; i++) blob('kt' + i, x - 50 + i * 20, y + 4, 14, 10, '#7d776c', { a: .9 }); kutuk('ko1', x - 40, y, x + 36, y - 16, 12, '#5a3d27'); kutuk('ko2', x - 36, y - 16, x + 40, y, 12, '#5a3d27');
    for (let i = 0; i < 5; i++) { const f = .7 + .3 * Math.sin(t * 13 + i * 2.1), hh = (50 + i * 9) * f; wash('al' + i + (boil % 3), [[x - 26 + i * 10, y - 6], [x - 14 + i * 9 + Math.sin(t * 9 + i) * 6, y - hh], [x - 2 + i * 9, y - 6]], i % 2 ? '#f39a2b' : '#ffd25a', { a: .85, kenar: false, j: 4 }); } }

  /* ---------- karakter (sakin, sakallı orman adamı) ---------- */
  function adam(x, dir, poz, t, ek = {}) {
    const s = 1.05, p = t * (poz === 'yuru' ? 1.7 : poz === 'kaz' ? 1.3 : poz === 'balta' ? 1.1 : 1); let bob = 0, gov = 0, kol1 = .15, kol2 = -.1, on1 = -.2, on2 = -.3, bac1 = .05, bac2 = -.05, diz1 = 0, diz2 = 0, kalca = 0, alet = null;
    const sw = Math.sin(p * Math.PI * 2);
    if (poz === 'yuru') { bac1 = sw * .45; bac2 = -sw * .45; diz1 = Math.max(0, -sw) * .6; diz2 = Math.max(0, sw) * .6; kol1 = -sw * .4; kol2 = sw * .4; bob = Math.abs(Math.cos(p * Math.PI * 2)) * 6; }
    else if (poz === 'kaz') { const c = (Math.sin(p * Math.PI * 2) + 1) / 2; gov = .25 + c * .25; kol1 = -.9 + c * .5; kol2 = -.6 + c * .5; on1 = -.5; on2 = -.4; bac1 = .25; bac2 = -.2; diz1 = .3; alet = 'kurek'; }
    else if (poz === 'balta') { const c = (p % 1), up = c < .6 ? ease(c / .6) : 1 - ease((c - .6) / .4); kol1 = -2.9 * up - .5 * (1 - up); kol2 = kol1 + .2; on1 = on2 = -.3 * up; gov = .1 + (1 - up) * .2; bac1 = .3; bac2 = -.25; alet = 'balta'; }
    else if (poz === 'tasi') { kol1 = -2.4; kol2 = -2.2; on1 = on2 = -1.2; alet = 'direk'; bac1 = sw * .35; bac2 = -sw * .35; diz1 = Math.max(0, -sw) * .5; diz2 = Math.max(0, sw) * .5; bob = Math.abs(Math.cos(p * Math.PI * 2)) * 5; }
    else if (poz === 'cak') { const c = Math.abs(Math.sin(p * Math.PI * 2.4)); kol1 = -1.6 - c * .7; on1 = -.6; kol2 = -1.1; on2 = -.4; gov = .15; alet = 'tokmak'; }
    else if (poz === 'ort') { const c = Math.sin(p * Math.PI * 2) * .3; kol1 = -1.9 + c; kol2 = -1.7 - c; on1 = on2 = -.5; gov = .1; }
    else if (poz === 'otur') { kalca = 70; bac1 = -1.45; bac2 = -1.3; diz1 = 1.5; diz2 = 1.4; const c = (t % 5) < 1.4 ? 1 : 0; kol1 = -1.0 - c * .7; on1 = -1.9 + c * .4; kol2 = -.4; on2 = -.9; alet = 'bardak'; }
    else if (poz === 'bak') { kol1 = -.1; kol2 = -2.6 + Math.sin(t * 2) * .1; on2 = -1.6; gov = -.05; }
    else { bob = Math.sin(t * 2) * 2; }
    const L = 74 * s, hipY = GY - 2 * L * .98 - bob + kalca, hip = [x, hipY], omuz = [x + Math.sin(gov) * 118 * s * dir, hipY - Math.cos(gov) * 118 * s];
    const uc = (o, a, l) => [o[0] + Math.sin(a) * l * dir, o[1] + Math.cos(a) * l];
    const d1 = uc(hip, bac1, L), a1 = uc(d1, bac1 - diz1, L), d2 = uc(hip, bac2, L), a2 = uc(d2, bac2 - diz2, L);
    const k1 = uc(omuz, kol1, 56 * s), e1 = uc(k1, kol1 + on1, 52 * s), k2 = uc(omuz, kol2, 56 * s), e2 = uc(k2, kol2 + on2, 52 * s);
    const uzuv = (key, pts, col, w) => { cizgi(key + 'o', pts, MUREKKEP, w + 6, { a: .85, kat: 1, j: 1.2 }); cizgi(key, pts, col, w, { j: 1.2 }); };
    if (alet === 'direk') kutuk('tasinan', e1[0] - 150 * dir, e1[1] - 10, e1[0] + 150 * dir, e1[1] + 6, 18, '#9a7148');
    uzuv('b2', [hip, d2, a2], '#4a4238', 24); uzuv('ay2', [a2, [a2[0] + 16 * dir, a2[1]]], '#2e241c', 16);
    uzuv('k2', [omuz, k2, e2], koyu(coat, .82), 20);
    // gövde (mont)
    const n = [Math.cos(gov) * dir, Math.sin(gov)], gp = [[hip[0] - 30 * n[0] + 8 * dir, hip[1] + 18], [omuz[0] - 34 * n[0], omuz[1] + 6], [omuz[0] + 28 * n[0], omuz[1] + 8], [hip[0] + 32 * n[0] + 6 * dir, hip[1] + 22]];
    wash('mont', gp, coat, { a: .95, j: 2.5, kw: 4, ka: .8 }); cizgi('kemer', [[hip[0] - 28 * dir, hip[1] - 6], [hip[0] + 30 * dir, hip[1] - 6]], '#5a3d27', 7, { kat: 1 });
    uzuv('b1', [hip, d1, a1], '#544b40', 24); uzuv('ay1', [a1, [a1[0] + 16 * dir, a1[1]]], '#2e241c', 16);
    // baş
    const bx = omuz[0] + 6 * dir, by = omuz[1] - 40 * s; blob('bas', bx, by, 30 * s, 34 * s, '#e2b48f', { a: .95, j: 1.5, kw: 3.5, ka: .8, d: .1 });
    wash('sakal', [[bx - 26 * s, by + 2], [bx + 26 * s, by + 2], [bx + 20 * s * dir, by + 34 * s], [bx, by + 44 * s], [bx - 18 * s, by + 30 * s]], '#6b4a2e', { a: .9, j: 2, kw: 2.5, ka: .6 });
    wash('bere', [[bx - 32 * s, by - 8 * s], [bx - 26 * s, by - 34 * s], [bx, by - 46 * s], [bx + 26 * s, by - 34 * s], [bx + 32 * s, by - 8 * s]], cap, { a: .95, j: 2, kw: 3, ka: .7 });
    blob('goz', bx + 14 * dir, by - 6, 3.5, 3.5, MUREKKEP, { a: .95, kenar: false, n: 8, d: .05 }); cizgi('burun', [[bx + 20 * dir, by - 4], [bx + 30 * dir, by + 6], [bx + 22 * dir, by + 8]], '#b98763', 3, { kat: 1 });
    uzuv('k1', [omuz, k1, e1], coat, 20); blob('el', e1[0], e1[1], 10, 10, '#e2b48f', { a: .95, kw: 2.5, ka: .7, n: 8 });
    if (alet === 'kurek') { const v = [Math.sin(kol1 + on1) * dir, Math.cos(kol1 + on1)]; const ucN = [e1[0] + v[0] * 130, e1[1] + v[1] * 130]; cizgi('sap', [[e1[0] - v[0] * 40, e1[1] - v[1] * 40], ucN], '#8a6440', 8, { kat: 1 }); wash('kurekagiz', [[ucN[0] - 16, ucN[1] - 6], [ucN[0] + 16, ucN[1] - 6], [ucN[0] + 12, ucN[1] + 30], [ucN[0] - 12, ucN[1] + 30]], '#8d939a', { a: .95, j: 1.5 }); }
    if (alet === 'balta' || alet === 'tokmak') { const v = [Math.sin(kol1 + on1) * dir, Math.cos(kol1 + on1)], ucN = [e1[0] + v[0] * 80, e1[1] + v[1] * 80]; cizgi('bsap', [[e1[0] - v[0] * 20, e1[1] - v[1] * 20], ucN], '#8a6440', 8, { kat: 1 });
      if (alet === 'balta') wash('bagiz', [[ucN[0], ucN[1]], [ucN[0] + v[1] * 34, ucN[1] - v[0] * 34], [ucN[0] + v[1] * 30 + v[0] * 22, ucN[1] - v[0] * 30 + v[1] * 22], [ucN[0] + v[0] * 14, ucN[1] + v[1] * 14]], '#8d939a', { a: .95, j: 1.5 }); else blob('tokmakb', ucN[0], ucN[1], 22, 16, '#7a5634', { a: .95, n: 8 }); }
    if (alet === 'bardak') { wash('bardak', [[e1[0] - 9, e1[1] - 16], [e1[0] + 11, e1[1] - 16], [e1[0] + 9, e1[1] + 8], [e1[0] - 7, e1[1] + 8]], '#c9d2d6', { a: .95, j: 1 }); for (let i = 0; i < 2; i++) { const p2 = (t * .5 + i * .5) % 1; g.globalAlpha = (1 - p2) * .5; cizgi('buhar' + i, [[e1[0], e1[1] - 20], [e1[0] + Math.sin(t * 3 + i) * 8, e1[1] - 20 - p2 * 50]], '#ffffff', 4, { kat: 1 }); g.globalAlpha = 1; } }
  }

  /* ---------- zaman çizelgesi ---------- */
  const A = [ // [süre, kamera(cx,cy,zoom), yazı, adam poz/konum, olay sesi]
    { d: 3.4, kam: [520, 1060, 1.25], yazi: 'Ormanda devrilmiş dev bir ladin', adam: (k) => ({ x: lerp(-80, 250, ease(clamp(k * 1.3))), poz: k < .77 ? 'yuru' : 'bak', dir: 1 }), ses: 'ruzgar' },
    { d: 4.2, kam: [420, 1150, 1.6], yazi: '1. gün · Kökün altını kazdı', adam: () => ({ x: 250, poz: 'kaz', dir: 1 }), ses: 'kaz' },
    { d: 3.6, kam: [840, 1120, 1.55], yazi: 'Genç bir kavak, düz direkler', adam: () => ({ x: 790, poz: 'balta', dir: 1 }), ses: 'balta' },
    { d: 4.6, kam: [430, 1010, 1.35], yazi: '2. gün · Köke yaslanan iskelet', adam: (k) => ({ x: lerp(820, 120, ease(clamp(k * 2.2))), poz: k < .45 ? 'tasi' : 'cak', dir: k < .45 ? -1 : 1 }), ses: 'tak' },
    { d: 4.2, kam: [420, 1010, 1.38], yazi: 'Ladin dalları ve yosun', adam: () => ({ x: 70, poz: 'ort', dir: 1 }), ses: 'hisirti' },
    { d: 3.8, kam: [400, 990, 1.45], yazi: '3. gün · Taş ocak, kil baca', adam: () => ({ x: 60, poz: 'cak', dir: 1 }), ses: 'tas' },
    { d: 3.6, kam: [300, 1170, 1.7], yazi: 'Kapı ve küçük pencere', adam: () => ({ x: 400, poz: 'cak', dir: -1 }), ses: 'tak' },
    { d: 6.2, kam: [500, 1060, 1.28], yazi: hava === 'kar' ? 'İlk kar düştü. İçerisi sıcak.' : 'Yağmur başladı. İçerisi kuru.', adam: () => ({ x: 610, poz: 'otur', dir: -1 }), ses: 'gece' }
  ];
  const HOOK = 2.4; let acc = 0; A.forEach(a => { a.t0 = acc; acc += a.d; }); const SAHNE = acc, TOTAL = HOOK + SAHNE;
  const durum = st => { const i = A.findIndex(a => st < a.t0 + a.d); const k = i < 0 ? 0 : i; return { i: k, lt: st - A[k].t0, kk: clamp((st - A[k].t0) / A[k].d) }; };
  const ilerle = (i, st, from = 0, to = 1) => clamp(((st - A[i].t0) / A[i].d - from) / (to - from));

  function olaylar() { const ev = []; A.forEach((a, i) => { const t0 = HOOK + a.t0;
      if (a.ses === 'kaz') for (let t = .4; t < a.d - .2; t += 1 / 1.3) ev.push([t0 + t, 'kaz']);
      if (a.ses === 'balta') for (let t = .55; t < a.d * .7; t += 1 / 1.1) ev.push([t0 + t, 'balta']); if (a.ses === 'balta') ev.push([t0 + a.d * .82, 'devril']);
      if (a.ses === 'tak') for (let t = .3; t < a.d - .2; t += .42) ev.push([t0 + t, 'tak']);
      if (a.ses === 'hisirti') for (let t = .2; t < a.d; t += .7) ev.push([t0 + t, 'hisirti']);
      if (a.ses === 'tas') for (let t = .3; t < a.d * .6; t += .35) ev.push([t0 + t, 'tas']); });
    ev.push([0, 'gece_hook'], [HOOK + A[7].t0, 'gece']); return ev; }

  function render(vt) {
    boil = Math.floor(vt * 8);
    const hook = vt < HOOK, st = hook ? SAHNE - .01 : vt - HOOK, { i, kk } = durum(st);
    // kamera: adım arası yumuşak geçiş
    const prev = A[Math.max(0, i - 1)].kam, cur = A[i].kam, tk = hook ? 1 : ease(clamp((st - A[i].t0) / .9)), cam = hook ? [500, 1050, 1.25 + vt * .02] : [lerp(prev[0], cur[0], tk), lerp(prev[1], cur[1], tk), lerp(prev[2], cur[2], tk) * (1 + kk * .025)];
    const gece = hook ? 1 : clamp((st - A[7].t0) / 1.6);
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(paper, 0, 0);
    g.setTransform(cam[2], 0, 0, cam[2], W / 2 - cam[0] * cam[2], H * .5 - (cam[1] - 120) * cam[2]);
    arkaPlan(gece);
    // genç ağaç + yığın (kesim adımından itibaren)
    if (st < A[3].t0 + A[3].d * .5) genc(ilerle(2, st, .72, .9)); else genc(1);
    if (st >= A[2].t0 + A[2].d * .9) yigin(st < A[3].t0 ? 5 : Math.max(0, 5 - Math.floor(ilerle(3, st) * 9)));
    cukur(ilerle(1, st, .05, .95));
    devrikAgac();
    direkler(ilerle(3, st, .3, 1) * DIREK, 0);
    ortu(ilerle(4, st, 0, .55), ilerle(4, st, .45, 1), ilerle(5, st, 0, .4));
    ocak(ilerle(5, st, .3, .9), vt, gece);
    kapi(ilerle(6, st, .1, .6)); pencere(ilerle(6, st, .5, .9));
    if (st >= A[7].t0) kampAtesi(vt);
    const ad = A[i].adam(kk); if (!hook || true) adam(ad.x, ad.dir, hook ? 'otur' : ad.poz, vt, {});
    // gece: soğuk mavi örtü + sıcak ışıklar
    if (gece > 0) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.fillStyle = `rgba(52,66,110,${.62 * gece})`; g.fillRect(0, 0, W, H); g.restore();
      g.save(); g.globalCompositeOperation = 'lighter'; const isik = (x, y, r, a) => { const rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, `rgba(255,170,70,${a})`); rg.addColorStop(1, 'rgba(255,140,40,0)'); g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2); };
      const fl = .85 + .15 * Math.sin(vt * 11) * Math.sin(vt * 7.3); isik(400, GY - 120, 90 * fl, .55 * gece); isik(273, GY - 60, 120, .3 * gece); isik(700, GY, 300 * fl, .5 * gece); g.restore();
      blob('pncisik', 400, GY - 120, 18, 15, '#ffc463', { a: .9 * gece, kenar: false, n: 9 }); }
    // yağış
    if (gece > 0) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); const r = mulberry(7); g.fillStyle = '#ffffff'; g.strokeStyle = 'rgba(220,230,255,.5)';
      for (let k = 0; k < (hava === 'kar' ? 160 : 220); k++) { const x0 = r() * W, sp = hava === 'kar' ? 70 + r() * 60 : 900 + r() * 400, y = (r() * H + vt * sp) % H, x = x0 + (hava === 'kar' ? Math.sin(vt + k) * 20 : -y * .08);
        g.globalAlpha = gece * (.5 + r() * .5); if (hava === 'kar') { g.beginPath(); g.arc(x, y, 2.5 + r() * 3, 0, 7); g.fill(); } else { g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 6, y + 34); g.stroke(); } } g.restore(); }
    // kağıt dokusu üstten (suluboya kağıdı hissi)
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.globalAlpha = .55; g.drawImage(paper, 0, 0); g.restore();
    // yazı
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); const yz = hook ? (hava === 'kar' ? 'Devrik ağacın kökü altında gizli ev' : 'Devrik ağacın kökü altında gizli ev') : A[i].yazi, ya = hook ? 1 : clamp((st - A[i].t0) / .35) * clamp((A[i].t0 + A[i].d - st) / .3);
    g.globalAlpha = ya; g.font = '800 58px "Inter Display", Inter, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const satir = []; { let s = ''; for (const w of yz.split(' ')) { if (g.measureText(s + ' ' + w).width > 900 && s) { satir.push(s); s = w; } else s = s ? s + ' ' + w : w; } satir.push(s); }
    satir.forEach((s, j) => { const y = 300 + j * 72; g.lineWidth = 12; g.strokeStyle = 'rgba(40,28,18,.85)'; g.strokeText(s, W / 2, y); g.fillStyle = '#fff7e8'; g.fillText(s, W / 2, y); });
    g.restore(); if (vt > TOTAL - .6) { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = `rgba(20,14,10,${clamp((vt - (TOTAL - .6)) / .6)})`; g.fillRect(0, 0, W, H); }
    return cv;
  }
  return { canvas: cv, render, TOTAL, olaylar };
}

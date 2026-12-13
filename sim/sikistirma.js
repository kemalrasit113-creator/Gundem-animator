// Gündem Animatör — "SIKIŞTIR, ÇOĞALSIN" fizik simülasyonu (kanala özgü, ücretsiz, tarayıcıda)
// Bir top arenada zıplar; ortadaki makine (makas / pres / dişli) topu GERÇEKTEN sıkıştırınca (iki yüz arasında
// ya da yüz ile duvar/başka top arasında kalıp ezilince) top patlar ve yerine birkaç yeni top çıkar. Sadece
// dokunmak/çarpmak top üretmez — ilk top dahil. Sayaç büyür, sonunda arena patlar.
const TAU = Math.PI * 2;
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export const PALET = {
  neon: { bg: ['#1b0b2e', '#07020f'], arena: '#c45bff', glow: '#9b30ff', toplar: ['#3fe8ff', '#2f7bff', '#9a7bff', '#ffffff'], metal: ['#cfd6e4', '#5a6378'], yazi: '#ffffff', vurgu: '#3fe8ff' },
  lav: { bg: ['#2a0e05', '#0b0302'], arena: '#ff7a1a', glow: '#ff4d00', toplar: ['#ffd23f', '#ff8a1f', '#ff4d4d', '#fff3c4'], metal: ['#e8dccb', '#6b5a4a'], yazi: '#ffffff', vurgu: '#ffd23f' },
  zehir: { bg: ['#06200f', '#010804'], arena: '#4dff7a', glow: '#00ff55', toplar: ['#b6ff3f', '#3fff9b', '#00c2a8', '#f4ffdc'], metal: ['#d4e6d8', '#4c6354'], yazi: '#ffffff', vurgu: '#b6ff3f' },
  pembe: { bg: ['#2b0620', '#0a0108'], arena: '#ff4fa8', glow: '#ff1f8f', toplar: ['#ff9fd6', '#ffffff', '#ff4fa8', '#ffd1ec'], metal: ['#f0dce8', '#6b4a5c'], yazi: '#ffffff', vurgu: '#ff9fd6' },
  buz: { bg: ['#061a2b', '#01060c'], arena: '#7fd8ff', glow: '#2fb4ff', toplar: ['#e8fbff', '#7fd8ff', '#3f8fff', '#b9f0ff'], metal: ['#e4eef6', '#4f6576'], yazi: '#ffffff', vurgu: '#7fd8ff' }
};
export const MEKANIZMA = { makas: 'Makas', pres: 'Hidrolik pres', disli: 'Dişli çark' };
export const ARENA = { daire: 'Daire', altigen: 'Altıgen', kare: 'Yuvarlak köşeli kare' };

export function createSim(cfg = {}) {
  const W = 1080, H = 1920, C = { x: 540, y: 1010 }, R = 470;
  const rnd = rng(cfg.seed || 7), r0 = cfg.r || 15, mult = cfg.mult || 3, cap = cfg.cap || 999, T = cfg.sure || 48, P = PALET[cfg.palet] || PALET.neon;
  const mek = MEKANIZMA[cfg.mekanizma] ? cfg.mekanizma : 'makas', aren = ARENA[cfg.arena] ? cfg.arena : 'daire';
  // zemin yaylı: alttaki duvara çarpan top en az makinenin üstüne kadar geri sıçrar (toplar hiç durulmaz)
  const spring = (b, nx, ny) => { if (ny > -.35) return; const need = Math.sqrt(2 * G * Math.max(0, b.y - (C.y - 140))) * (.92 + rnd() * .25), vn = b.vx * nx + b.vy * ny; if (vn < need) { b.vx += (need - vn) * nx; b.vy += (need - vn) * ny; } };
  const EW = 2, lim = b => { const v = Math.hypot(b.vx, b.vy); if (v > 1500) { b.vx *= 1500 / v; b.vy *= 1500 / v; } };
  let G = cfg.g || 620, t = 0, finale = false, popT = -9, lastN = 1, milestone = [10, 25, 50, 100, 250, 500, 750, 999], msT = -9, msN = 0, shake = 0;
  const balls = [], fx = [], events = [];

  /* ---------- arena ---------- */
  let poly = null;
  if (aren === 'altigen') { poly = []; for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + k * TAU / 6; poly.push([C.x + Math.cos(a) * R * 1.05, C.y + Math.sin(a) * R * 1.05]); } }
  if (aren === 'kare') { poly = []; const s = R * .9, cr = 110; for (const [sx, sy, a0] of [[1, 1, 0], [-1, 1, Math.PI / 2], [-1, -1, Math.PI], [1, -1, Math.PI * 1.5]]) for (let i = 0; i <= 8; i++) { const a = a0 + i / 8 * Math.PI / 2; poly.push([C.x + sx * (s - cr) + Math.cos(a) * cr, C.y + sy * (s - cr) + Math.sin(a) * cr]); } }
  const walls = poly ? poly.map((p, i) => { const q = poly[(i + 1) % poly.length], dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy); let nx = -dy / L, ny = dx / L; if ((C.x - p[0]) * nx + (C.y - p[1]) * ny < 0) { nx = -nx; ny = -ny; } return { ax: p[0], ay: p[1], nx, ny }; }) : null;

  /* ---------- makine pozu (saf zaman fonksiyonu: hız = konum farkı) ---------- */
  const rot = (x, y, a) => [C.x + x * Math.cos(a) - y * Math.sin(a), C.y + x * Math.sin(a) + y * Math.cos(a)];
  function pose(tt) {
    const out = [];
    if (mek === 'makas') { // gerçek makas: alttaki menteşeden yukarı açılan V; ağız açılır, toplar içine düşer, hızla kapanıp ezer
      const P = { x: C.x, y: C.y + 360 }, L = 560, ps = .32 * Math.sin(TAU * tt / 7), f = Math.pow(.5 + .5 * Math.cos(TAU * tt / 2.4), .6), al = .025 + .52 * f;
      for (const s of [-1, 1]) { const a = -Math.PI / 2 + ps + s * al; out.push({ k: 'cap', ax: P.x, ay: P.y, bx: P.x + Math.cos(a) * L, by: P.y + Math.sin(a) * L, w: 12, g: s < 0 ? 'A' : 'B' }); }
      out.push({ k: 'cir', cx: P.x, cy: P.y, R: 26, om: 0, g: 'H' });
    } else if (mek === 'pres') { // alt tepsi sabit (ortası düz, kanatları toplari ortaya yuvarlar), üst tabla aşağı çarpar: altında kalan toplar ezilir
      const w = 16, Y = C.y + 170, u = tt - 1.1, cyc = u < 0 ? .999 : (u % 2.2) / 2.2, down = u < 0 ? 0 : cyc < .12 ? Math.pow(cyc / .12, 2) : cyc < .28 ? 1 : 1 - (cyc - .28) / .72;
      const gap = (2 * (w + r0) - 10) + (310 - 2 * (w + r0) + 10) * (1 - down), hb = 165, ht = 175;
      out.push({ k: 'cap', ax: C.x - hb, ay: Y, bx: C.x + hb, by: Y, w, g: 'A' });
      for (const s of [-1, 1]) out.push({ k: 'cap', ax: C.x + s * hb, ay: Y, bx: C.x + s * 330, by: Y - 95, w, g: 'A' });
      out.push({ k: 'cap', ax: C.x - ht, ay: Y - gap, bx: C.x + ht, by: Y - gap, w, g: 'B' });
      out.push({ k: 'cap', ax: C.x, ay: Y - gap - w, bx: C.x, by: Y - gap - 420, w: 22, g: 'H' }); // piston kolu
      out.push({ k: 'cap', ax: C.x, ay: Y + w, bx: C.x, by: C.y + R, w: 18, g: 'H' }); // ayak
    } else { // disli
      const om = 1.25, n = 9, Rr = 135, Rt = 172, D = Rr + Rt + 8;
      for (const [s, g] of [[-1, 'A'], [1, 'B']]) { const cx = C.x + s * D / 2, th = -s * om * tt; // sol dişli saat yönü: üstü merkeze çeker
        out.push({ k: 'cir', cx, cy: C.y, R: Rr, om: -s * om, g });
        for (let i = 0; i < n; i++) { const a = th + i * TAU / n; out.push({ k: 'cap', ax: cx + Math.cos(a) * (Rr - 6), ay: C.y + Math.sin(a) * (Rr - 6), bx: cx + Math.cos(a) * Rt, by: C.y + Math.sin(a) * Rt, w: 12, g }); } }
    }
    return out;
  }
  let partsNow = pose(0), partsPrev = pose(-1 / 120);

  function addBall(x, y, vx, vy, gen, cd = .45) { balls.push({ x, y, vx, vy, gen, born: t, cd, mem: [] }); }
  // ilk top doğrudan sıkışma bölgesine düşer (makasın ağzı / pres tablası / dişlilerin arası) — yine de ancak sıkışınca çoğalır
  if (mek === 'makas') addBall(C.x + 20, C.y - 300, 0, 0, 0, 0); else if (mek === 'pres') addBall(C.x + 60, C.y + 40, 0, 0, 0, 0); else addBall(C.x, C.y - 380, 0, 0, 0, 0);
  // temas hafızası: her temasın normali (yüzeyden topa), türü ve yüzeyin topa doğru hızı; çok kısa süre (≈3 alt adım) tutulur
  const MEM = .03, touch = (b, nx, ny, g, ap) => { if (b.mem.length < 10) b.mem.push([nx, ny, g, ap, t]); };

  /* ---------- fizik ---------- */
  const cs = r0 * 2, gc = Math.ceil(W / cs) + 2, gr = Math.ceil(H / cs) + 2;
  let head = new Int32Array(gc * gr), next = new Int32Array(4096);
  const ev = (k, v, n) => events.push([+t.toFixed(4), k, Math.round(v), n || 0]);
  function step(dt) {
    t += dt; partsPrev = partsNow; partsNow = pose(t);
    for (const b of balls) { b.vy += G * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.cd > 0) b.cd -= dt; if (b.mem.length) b.mem = b.mem.filter(m => t - m[4] < MEM); }
    // duvarlar
    if (!finale) for (const b of balls) {
      if (!walls) { const dx = b.x - C.x, dy = b.y - C.y, d = Math.hypot(dx, dy); if (d > R - r0) { const nx = -dx / d, ny = -dy / d; b.x = C.x - nx * (R - r0); b.y = C.y - ny * (R - r0); const vn = b.vx * nx + b.vy * ny; if (vn < 0) { b.vx -= EW * vn * nx; b.vy -= EW * vn * ny; spring(b, nx, ny); lim(b); if (-vn > 160) ev('w', -vn); } touch(b, nx, ny, 'W', 0); } }
      else for (const w of walls) { const d = (b.x - w.ax) * w.nx + (b.y - w.ay) * w.ny; if (d < r0) { b.x += w.nx * (r0 - d); b.y += w.ny * (r0 - d); const vn = b.vx * w.nx + b.vy * w.ny; if (vn < 0) { b.vx -= EW * vn * w.nx; b.vy -= EW * vn * w.ny; spring(b, w.nx, w.ny); lim(b); if (-vn > 160) ev('w', -vn); } touch(b, w.nx, w.ny, 'W', 0); } }
    }
    // makine
    for (let pi = 0; pi < partsNow.length; pi++) { const p = partsNow[pi], q = partsPrev[pi];
      for (const b of balls) {
        let qx, qy, vqx, vqy, rr;
        if (p.k === 'cap') { const ex = p.bx - p.ax, ey = p.by - p.ay, L2 = ex * ex + ey * ey; let u = ((b.x - p.ax) * ex + (b.y - p.ay) * ey) / L2; u = u < 0 ? 0 : u > 1 ? 1 : u;
          qx = p.ax + ex * u; qy = p.ay + ey * u; rr = p.w;
          const pqx = q.ax + (q.bx - q.ax) * u, pqy = q.ay + (q.by - q.ay) * u; vqx = (qx - pqx) / dt; vqy = (qy - pqy) / dt; }
        else { const dx = b.x - p.cx, dy = b.y - p.cy, d = Math.hypot(dx, dy) || 1; qx = p.cx + dx / d * p.R; qy = p.cy + dy / d * p.R; rr = 0; vqx = -p.om * (qy - p.cy); vqy = p.om * (qx - p.cx);
          if (d < p.R) { qx = p.cx + dx / d * p.R; qy = p.cy + dy / d * p.R; } }
        let dx = b.x - qx, dy = b.y - qy, d = Math.hypot(dx, dy); const lim = r0 + rr;
        if (p.k === 'cir') { const dc = Math.hypot(b.x - p.cx, b.y - p.cy) || 1; if (dc >= p.R + r0) continue; dx = (b.x - p.cx) / dc; dy = (b.y - p.cy) / dc; b.x = p.cx + dx * (p.R + r0); b.y = p.cy + dy * (p.R + r0); }
        else { if (d >= lim) continue; if (d < 1e-6) { dx = 0; dy = -1; d = 1; } dx /= d; dy /= d; b.x = qx + dx * lim; b.y = qy + dy * lim; }
        const rvx = b.vx - vqx, rvy = b.vy - vqy, vn = rvx * dx + rvy * dy;
        if (vn < 0) { b.vx -= 1.7 * vn * dx; b.vy -= 1.7 * vn * dy; if (-vn > 180) ev('p', -vn); }
        const tx = -dy, ty = dx, vt = (b.vx - vqx) * tx + (b.vy - vqy) * ty; b.vx -= vt * tx * .22; b.vy -= vt * ty * .22; // sürtünme: makine topu sürükler
        touch(b, dx, dy, p.g === 'H' ? 'W' : p.g, vqx * dx + vqy * dy);
      } }
    // top-top
    head.fill(-1); if (next.length < balls.length) next = new Int32Array(balls.length * 2);
    for (let i = 0; i < balls.length; i++) { const b = balls[i], cx = Math.min(gc - 1, Math.max(0, (b.x / cs | 0) + 1)), cy = Math.min(gr - 1, Math.max(0, (b.y / cs | 0) + 1)), c = cy * gc + cx; b.cell = c; next[i] = head[c]; head[c] = i; }
    let bev = 0;
    for (let i = 0; i < balls.length; i++) { const a = balls[i], c = a.cell, cx = c % gc, cy = c / gc | 0;
      for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) { const nx = cx + ox, ny = cy + oy; if (nx < 0 || ny < 0 || nx >= gc || ny >= gr) continue;
        for (let j = head[ny * gc + nx]; j >= 0; j = next[j]) { if (j <= i) continue; const b = balls[j], dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy, m = 2 * r0; if (d2 >= m * m || d2 === 0) continue;
          const d = Math.sqrt(d2), ux = dx / d, uy = dy / d, o = (m - d) / 2; a.x -= ux * o; a.y -= uy * o; b.x += ux * o; b.y += uy * o;
          const vn = (b.vx - a.vx) * ux + (b.vy - a.vy) * uy; if (vn < 0) { const k = -.96 * vn; a.vx -= ux * k; a.vy -= uy * k; b.vx += ux * k; b.vy += uy * k; if (-vn > 260 && bev++ < 3) ev('b', -vn); }
          touch(a, -ux, -uy, 'O', 0); touch(b, ux, uy, 'O', 0); } } }
    // sıkışma → çoğalma. Top ancak gerçekten ezilirse çoğalır: makinenin bir yüzü (A/B) topa değerken, topun tam karşı
    // tarafında da bir dayanak olmalı (öbür çene, duvar ya da sıkışmış başka top) ve en az bir çene topa doğru kapanıyor olmalı.
    // Sadece çarpma / dokunma (karşı tarafta dayanak yok) top üretmez.
    const squeeze = b => { const M = b.mem; let best = null;
      for (let i = 0; i < M.length; i++) { const m = M[i]; if (m[2] !== 'A' && m[2] !== 'B') continue;
        for (let j = 0; j < M.length; j++) { if (j === i) continue; const o = M[j], dot = m[0] * o[0] + m[1] * o[1]; if (dot > -.55) continue;
          const twoJaws = (o[2] === 'A' || o[2] === 'B') && o[2] !== m[2], press = Math.max(m[3], (o[2] === 'A' || o[2] === 'B') ? o[3] : 0);
          if (press > 25 || (twoJaws && press > -5)) { if (!best || press > best[2]) best = [m[0], m[1], press]; } } }
      return best; };
    if (!finale) for (let i = balls.length - 1; i >= 0; i--) { const b = balls[i]; if (b.cd > 0) continue; const sq = squeeze(b); if (!sq) continue; b.cA = sq;
      balls.splice(i, 1); const mk = Math.floor(mult) + (rnd() < mult % 1 ? 1 : 0), k = balls.length + mk > cap ? Math.max(1, cap - balls.length) : mk, tx = -b.cA[1], ty = b.cA[0];
      for (let j = 0; j < k; j++) {
        { const s = (j - (k - 1) / 2), sp = 380 + rnd() * 260, sg = s === 0 ? (rnd() < .5 ? -1 : 1) : Math.sign(s); addBall(b.x + tx * s * r0 * 2.2, b.y + ty * s * r0 * 2.2, tx * sg * sp + (rnd() - .5) * 120, ty * sg * sp + (rnd() - .5) * 120, b.gen + 1); }
      }
      fx.push({ x: b.x, y: b.y, t0: t, col: P.toplar[b.gen % P.toplar.length] }); ev('c', 0, balls.length);
      if (milestone[msN] && balls.length >= milestone[msN]) { msT = t; ev('m', 0, milestone[msN]); msN++; while (milestone[msN] && balls.length >= milestone[msN]) msN++; shake = .25; }
    }
    // final: arena patlar
    if (!finale && t > T - 4.2) { finale = true; G = 1500; ev('x', 0, balls.length); shake = .6; for (const b of balls) { const dx = b.x - C.x, dy = b.y - C.y, d = Math.hypot(dx, dy) || 1; b.vx += dx / d * (500 + rnd() * 700); b.vy += dy / d * (500 + rnd() * 700) - 300; } }
    if (finale) for (let i = balls.length - 1; i >= 0; i--) if (balls[i].y > H + 60 || balls[i].x < -60 || balls[i].x > W + 60) balls.splice(i, 1);
    if (shake > 0) shake -= dt;
  }

  /* ---------- çizim ---------- */
  let bgC = null, arC = null; const spr = {};
  function sprite(col) { if (spr[col]) return spr[col]; const s = r0 * 2 + 4, c = document.createElement('canvas'); c.width = c.height = s; const g = c.getContext('2d'), m = s / 2;
    const gr = g.createRadialGradient(m - r0 * .35, m - r0 * .4, r0 * .1, m, m, r0); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.25, col); gr.addColorStop(1, shade(col, -.45));
    g.fillStyle = gr; g.beginPath(); g.arc(m, m, r0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1; g.stroke(); return spr[col] = c; }
  function shade(hex, k) { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = n >> 8 & 255, b = n & 255; const f = x => Math.round(k < 0 ? x * (1 + k) : x + (255 - x) * k); return `rgb(${f(r)},${f(g)},${f(b)})`; }
  function arenaPath(g) { g.beginPath(); if (!poly) g.arc(C.x, C.y, R + 6, 0, TAU); else { const k = 1 + 6 / R; poly.forEach(([x, y], i) => { const X = C.x + (x - C.x) * k, Y = C.y + (y - C.y) * k; i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.closePath(); } }
  function statics() {
    bgC = document.createElement('canvas'); bgC.width = W; bgC.height = H; let g = bgC.getContext('2d'); const gr = g.createRadialGradient(C.x, C.y, 50, C.x, C.y, 1200); gr.addColorStop(0, P.bg[0]); gr.addColorStop(1, P.bg[1]); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.globalAlpha = .07; g.strokeStyle = P.arena; g.lineWidth = 1; for (let r = 80; r < 1300; r += 80) { g.beginPath(); g.arc(C.x, C.y, r, 0, TAU); g.stroke(); } g.globalAlpha = 1;
    arC = document.createElement('canvas'); arC.width = W; arC.height = H; g = arC.getContext('2d');
    arenaPath(g); g.fillStyle = 'rgba(255,255,255,.025)'; g.fill();
    g.shadowColor = P.glow; g.shadowBlur = 40; g.strokeStyle = P.arena; g.lineWidth = 9; arenaPath(g); g.stroke(); g.shadowBlur = 14; g.lineWidth = 4; g.strokeStyle = '#ffffff'; g.globalAlpha = .55; arenaPath(g); g.stroke();
  }
  function drawParts(g) {
    const [m1, m2] = P.metal;
    for (const p of partsNow) {
      if (p.k === 'cir') { const gr = g.createRadialGradient(p.cx - p.R * .3, p.cy - p.R * .35, p.R * .1, p.cx, p.cy, p.R); gr.addColorStop(0, m1); gr.addColorStop(1, m2); g.fillStyle = gr; g.beginPath(); g.arc(p.cx, p.cy, p.R, 0, TAU); g.fill();
        g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 3; g.stroke();
        g.fillStyle = m2; g.beginPath(); g.arc(p.cx, p.cy, Math.min(26, p.R * .22), 0, TAU); g.fill(); g.fillStyle = m1; g.beginPath(); g.arc(p.cx - 3, p.cy - 3, Math.min(9, p.R * .08), 0, TAU); g.fill(); }
      else { g.lineCap = 'round'; g.strokeStyle = m2; g.lineWidth = p.w * 2 + 4; g.beginPath(); g.moveTo(p.ax, p.ay); g.lineTo(p.bx, p.by); g.stroke(); g.strokeStyle = m1; g.lineWidth = p.w * 2 - 4; g.stroke();
        g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 3; g.beginPath(); g.moveTo(p.ax, p.ay - p.w * .35); g.lineTo(p.bx, p.by - p.w * .35); g.stroke(); }
    }
  }
  function txt(g, s, x, y, size, col, a = 1) { g.globalAlpha = a; g.font = `900 ${size}px "Arial Black", "DejaVu Sans", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = size * .16; g.strokeStyle = 'rgba(0,0,0,.85)'; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y); g.globalAlpha = 1; }
  function draw(g) {
    if (!bgC) statics();
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(bgC, 0, 0);
    if (shake > 0) g.translate((rnd() - .5) * 18 * shake, (rnd() - .5) * 18 * shake);
    const fa = finale ? Math.max(0, 1 - (t - (T - 4.2)) * 2.5) : 1; g.globalAlpha = fa; g.drawImage(arC, 0, 0); g.globalAlpha = 1;
    drawParts(g);
    for (const b of balls) { const s = Math.min(1, (t - b.born) / .15), r = r0 * s, im = sprite(P.toplar[b.gen % P.toplar.length]); g.drawImage(im, b.x - r - 2 * s, b.y - r - 2 * s, (r + 2) * 2, (r + 2) * 2); }
    for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i], k = (t - f.t0) / .45; if (k > 1) { fx.splice(i, 1); continue; } g.globalAlpha = 1 - k; g.strokeStyle = f.col; g.lineWidth = 4 * (1 - k) + 1; g.beginPath(); g.arc(f.x, f.y, r0 + k * 46, 0, TAU); g.stroke();
      for (let j = 0; j < 6; j++) { const a = j * TAU / 6 + f.t0 * 7, d = r0 + k * 70; g.fillStyle = f.col; g.fillRect(f.x + Math.cos(a) * d - 2, f.y + Math.sin(a) * d - 2, 4, 4); } g.globalAlpha = 1; }
    g.setTransform(1, 0, 0, 1, 0, 0);
    // yazılar
    const n = balls.length; if (n !== lastN && !finale) { popT = t; lastN = n; }
    txt(g, cfg.ust || 'SONUNA KADAR İZLE!', W / 2, 190, 86, P.yazi);
    txt(g, cfg.alt || ('1 TOP KAÇ TOPA DÖNÜŞECEK?'), W / 2, 292, 50, P.vurgu);
    txt(g, MEKANIZMA[mek].toUpperCase() + ' • SIKIŞTIR, ÇOĞALSIN', W / 2, 1720, 40, P.vurgu, .85);
    const ps = 1 + .18 * Math.max(0, 1 - (t - popT) / .18);
    if (!finale) txt(g, `${n} TOP`, W / 2, 1600, 118 * ps, P.yazi);
    if (t - msT < 1.1 && !finale) { const k = (t - msT) / 1.1; txt(g, `${milestone[msN - 1]}!`, W / 2, C.y - 40 - k * 80, 190 * (1 + .3 * (1 - k)), P.vurgu, 1 - k * k); }
    if (finale) { const k = Math.min(1, (t - (T - 4.2)) / .4); txt(g, `${lastN} TOP!`, W / 2, C.y, 170 * (.6 + .4 * k), P.vurgu, k); txt(g, 'PATLADI!', W / 2, C.y + 170, 90, P.yazi, k); }
    const fo = Math.max(0, (t - (T - .6)) / .6); if (fo > 0) { g.fillStyle = `rgba(0,0,0,${Math.min(1, fo)})`; g.fillRect(0, 0, W, H); }
  }
  return { step, draw, events, get t() { return t; }, get n() { return balls.length; }, T, W, H };
}

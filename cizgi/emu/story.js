// "Orduyu Yenen Kuşlar" — timed to voice.wav (28.41 s, 852 frames @30).
// 7-103 "1932'de bir ülke kuşlara savaş açtı." | 122-143 "Ve kaybetti." | 159-270 "Avustralya'da yirmi bin emu, buğday tarlalarını yağmalıyordu." |
// 292-361 "Çiftçiler yardım istedi ve ordu geldi." | 372-399 "Üç asker," 408-438 "iki makineli tüfek," 448-470 "on bin mermi." |
// 489-565 "Ama emular küçük gruplara ayrılıp dağıldı." | 584-627 "Askerler kamyonla kovaladı." | 644-692 "Kuşlar, kamyondan hızlıydı." |
// 706-764 "Bir hafta sonra ordu geri çekildi." | 782-817 "Tarlada kalan tek ordu..." 830-846 "emulardı."
import { LIGHTS, blendLight } from './lights.js';
import { M as E, ramp, lerp, clamp, camFromKeys, idle, blinkAt, q } from './motion.js';
export { LIGHTS };

export const SHOTS = [
  { id: 'hook', a: 0, b: 118, light: 'day' },
  { id: 'lost', a: 119, b: 155, light: 'day' },
  { id: 'field', a: 156, b: 285, light: 'day' },
  { id: 'farmer', a: 286, b: 366, light: 'day' },
  { id: 'army', a: 367, b: 485, light: 'day' },
  { id: 'scatter', a: 486, b: 578, light: 'day' },
  { id: 'chase', a: 579, b: 640, light: 'day' },
  { id: 'faster', a: 641, b: 700, light: 'day' },
  { id: 'retreat', a: 701, b: 779, light: 'golden' },
  { id: 'twist', a: 780, b: 851, light: 'dusk' },
];
export const FPS = 30, TOTAL = 852;
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];

const OUTBACK = { ...LIGHTS.day, sky: '#d6dcef', skyHor: '#e9dcc0', fog: '#e6dcc4', sat: 1.12 };
export const lightFor = (S, f) => {
  if (S.id === 'retreat') return { ...LIGHTS.golden, shadowExt: 30 };
  if (S.id === 'twist') return { ...blendLight(LIGHTS.golden, LIGHTS.dusk, E.smooth(ramp(f, 780, 840))), shadowExt: 16 };
  const L = { ...OUTBACK };
  if (S.id === 'field' || S.id === 'scatter') L.shadowExt = 34;
  if (S.id === 'chase' || S.id === 'faster') L.shadowExt = 24;
  return L;
};

// ---------- truck path ----------
const TRK = (f) => {
  const S = shotAt(f);
  if (S.id === 'farmer') { const t = E.easeOut(ramp(f, 300, 352)); return { x: lerp(44, 5, t), z: 0.6, ry: 0, bump: 0.03 * Math.sin(f * 0.9) * (1 - t) }; }
  if (S.id === 'chase' || S.id === 'faster') { const x = -20 + (f - 579) / 30 * 9; return { x, z: 0.4, ry: 0, bump: Math.abs(Math.sin(f * 0.7)) * 0.07, roll: 0.02 * Math.sin(f * 0.5), gunTilt: 0.15 * Math.sin(f * 0.3) }; }
  if (S.id === 'retreat') { const x = 2 - E.easeIn(ramp(f, 712, 779)) * 40; return { x, z: -0.6, ry: Math.PI, bump: Math.abs(Math.sin(f * 0.6)) * 0.04 }; }
  return null;
};

// ---------- cameras ----------
const CAMS = {
  hook: [
    { f: 0, pos: [1.45, 1.66, -5.3], look: [0.32, 1.6, -8], fov: 32 },
    { f: 22, pos: [1.5, 1.66, -5.25], look: [0.32, 1.6, -8], fov: 31 },
    { f: 100, pos: [-5.5, 2.7, 14.0], look: [0.2, 1.2, -1.5], fov: 46, path: [[-2.5, 2.2, -2.5]] },
    { f: 118, pos: [-5.6, 2.75, 14.4], look: [0.2, 1.2, -1.5], fov: 45 },
  ],
  lost: [
    { f: 119, pos: [0.6, 1.6, 11.6], look: [0.3, 1.5, 8], fov: 36 },
    { f: 155, pos: [0.55, 1.6, 11.1], look: [0.2, 1.48, 8], fov: 31, roll: 3 },
  ],
  field: [
    { f: 156, pos: [-7, 2.0, -3.4], look: [0, 1.2, -18], fov: 42 },
    { f: 285, pos: [12, 15, 7], look: [0, 0, -26], fov: 50, path: [[4, 7, 1]] },
  ],
  farmer: [
    { f: 286, pos: [-3.4, 1.6, 0.4], look: [-5.6, 1.4, -3.5], fov: 38 },
    { f: 312, pos: [-3.2, 1.65, 0.8], look: [-5.6, 1.4, -3.5], fov: 37 },
    { f: 352, pos: [0.5, 2.1, 6.5], look: [5.5, 1.3, 0.5], fov: 44 },
    { f: 366, pos: [0.4, 2.1, 6.8], look: [5.5, 1.3, 0.5], fov: 43 },
  ],
  army: [
    { f: 367, pos: [-3.0, 1.6, 1.4], look: [-3.6, 1.35, 6], fov: 46 },
    { f: 400, pos: [-2.9, 1.6, 1.6], look: [-3.6, 1.35, 6], fov: 44 },
    { f: 414, pos: [-2.3, 1.5, 3.4], look: [0.3, 0.95, 6.5], fov: 44, ease: 'easeOut' },
    { f: 444, pos: [-2.1, 1.5, 3.6], look: [0.3, 0.95, 6.5], fov: 42 },
    { f: 456, pos: [3.75, 2.4, 2.4], look: [3.75, 0.7, 7.0], fov: 46, ease: 'easeOut' },
    { f: 485, pos: [3.75, 2.45, 2.8], look: [3.75, 0.7, 7.0], fov: 43 },
  ],
  scatter: [
    { f: 486, pos: [0.3, 3.6, -3.2], look: [0, 0.7, -14], fov: 44 },
    { f: 578, pos: [0.2, 6.4, -0.5], look: [0, 0, -16], fov: 50 },
  ],
};
const camDyn = (f, S) => {
  const T = TRK(f);
  if (S.id === 'chase') { const t = E.smooth(ramp(f, 579, 640)); return { pos: [T.x - lerp(7.5, 6.5, t), lerp(3.4, 3.1, t), 0.9], look: [T.x + 5, 1.5, 1.0], fov: 46 }; }
  if (S.id === 'faster') { const t = E.smooth(ramp(f, 641, 700)); return { pos: [T.x + 14, 2.6, lerp(4.6, 5.4, t)], look: [T.x + lerp(1.5, 4, t), 1.8, lerp(0.8, 1.6, t)], fov: 42, roll: f > 676 ? lerp(0, -3, ramp(f, 676, 700)) : 0 }; }
  if (S.id === 'retreat') { const t = ramp(f, 701, 779); return { pos: [lerp(8.5, 7, t), 2.3, 5.2], look: [T.x + 1.7, 1.9, -0.6], fov: lerp(40, 32, t) }; }
  if (S.id === 'twist') {
    const a = E.smooth(ramp(f, 780, 826)), b = E.easeOut(ramp(f, 828, 846));
    return { pos: [0, lerp(1.45, 1.55, a), lerp(-1.2, -3.2, a) - b * 1.9], look: [0.3, lerp(1.25, 1.55, a + b * 0.3), -8], fov: lerp(lerp(44, 36, a), 26, b), roll: -4 * b };
  }
};
const KICKS = [{ f: 124, a: 0.05 }, { f: 496, a: 0.03 }, { f: 832, a: 0.04 }];
export const camAt = (f) => {
  const S = shotAt(f);
  let c = CAMS[S.id] ? camFromKeys(CAMS[S.id], f, { kicks: KICKS }) : camDyn(f, S);
  if (!CAMS[S.id]) { c.roll = c.roll || 0; c.fov *= 1 - 0.0002 * (f - S.a); for (const k of KICKS) { const d = f - k.f; if (d >= 0 && d < 7) { const s = (d % 2 ? -1 : 1) * k.a * (1 - d / 7); c.look = [c.look[0], c.look[1] + s * 3, c.look[2] + s * 2]; c.roll += s * 20; } } }
  c.flash = f >= 701 && f < 707 ? (1 - (f - 701) / 6) * 0.85 : f >= 780 && f < 784 ? 0.3 * (1 - (f - 780) / 4) : 0;
  if (S.id === 'chase' || S.id === 'faster') c.shadowAt = [TRK(f).x + 4, 0, 3];
  if (S.id === 'retreat') c.shadowAt = [-6, 0, 0];
  if (S.id === 'hook') c.shadowAt = [0, 0, -2];
  if (S.id === 'twist') c.shadowAt = [0, 0, -9];
  if (S.id === 'field' || S.id === 'scatter') c.shadowAt = [0, 0, -22];
  return c;
};

// ---------- lens ----------
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dofAt = (f) => {
  const S = shotAt(f), C = camAt(f);
  switch (S.id) {
    case 'hook': return { focus: dist(C.pos, [0.32, 1.6, -8]), cinf: lerp(12, 0, E.smooth(ramp(f, 22, 70))) };
    case 'lost': return { focus: dist(C.pos, [0.2, 1.5, 8]), cinf: 11 };
    case 'farmer': return f < 330 ? { focus: dist(C.pos, [-5.6, 1.4, -3.6]), cinf: 9 } : { focus: dist(C.pos, [TRK(f).x, 1.4, 0.6]), cinf: 4 };
    case 'army': return { focus: dist(C.pos, f < 408 ? [-3.6, 1.4, 6] : f < 450 ? [0.25, 0.9, 6.6] : [3.75, 0.8, 7]), cinf: 10 };
    case 'faster': return { focus: dist(C.pos, [TRK(f).x + 2, 1.6, 2]), cinf: 6 };
    case 'twist': return { focus: dist(C.pos, [0.3, 1.6, -8]), cinf: lerp(4, 12, E.smooth(ramp(f, 800, 840))) };
  }
  return { focus: 20, cinf: 0 };
};

// ---------- world ----------
export const worldAt = (f) => {
  const S = shotAt(f);
  return { truck: TRK(f), eaten: ramp(f, 170, 280) + (f > 285 ? 1 : 0), camp: S.id !== 'retreat' && S.id !== 'twist', gunPan: S.id === 'scatter' ? 0.35 * Math.sin(f * 0.08) : 0 };
};

// ---------- actors ----------
const PF = (T, who, o, pos, extra = {}) => ({ key: who + JSON.stringify(o), draw: (p) => T.personFront(p, who, o), x: pos[0], y: pos[1], z: pos[2], ...extra });
const EMU = (T, o, pos, extra = {}) => ({ key: 'emu' + JSON.stringify(o), draw: (p) => T.emuCard(p, o), x: pos[0], y: pos[1], z: pos[2], ...extra });
const rnd = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const NOHAT = { tunic: '#9a8650', skin: '#ecd0b6', hair: '#5a3b2a', belt: '#5a4630', moustache: '#5a3b2a', stout: true };

// feeding flock: N emus scattered over the field, pecking on their own rhythm
const flock = (T, f, n, area, out, opt = {}) => {
  for (let i = 0; i < n; i++) {
    const x = lerp(area[0], area[1], rnd(i, 1)), z = lerp(area[2], area[3], rnd(i, 2)), ph = (f * 0.06 + rnd(i, 3) * 6) % 6;
    const peck = ph < 1 ? q(Math.sin(ph * Math.PI), 1) : 0;
    out.push(EMU(T, { seed: i % 3, peck: q(peck >= 0.5 ? 1 : peck > 0.15 ? 0.5 : 0, 1), ...opt }, [x + Math.sin(f * 0.02 + i) * 0.3, 0, z], { flip: rnd(i, 4) < 0.5 }));
  }
};
export const actorsAt = (f, T) => {
  const S = shotAt(f), out = [];
  const life = (seed, o = {}) => { const i = idle(f, seed); return { seed, blink: blinkAt(f, seed), bob: q(i.bob, 3), tilt: q(i.tilt, 1), headTilt: q(i.headTilt, 1), ...o }; };
  const runPh = (f, i, sp = 0.09) => q(((f * sp + rnd(i, 5)) % 1), 1) % 1;
  switch (S.id) {
    case 'hook': {
      out.push(EMU(T, { seed: 0, expr: f < 40 ? 'calm' : 'smug', peck: 0 }, [0, 0, -8]));
      flock(T, f, 14, [-14, 14, -24, -10], out);
      out.push(PF(T, 'sarge', life(5, { expr: 'stern', L: 'point', look: -0.7 }), [-1.9, 0, 6.2]));
      out.push(PF(T, 'digger', life(7, { expr: 'squint', look: -0.6 }), [0.0, 0, 7.4]));
      out.push(PF(T, 'digger', life(9, { expr: 'nervous', look: -0.6 }), [2.2, 0, 7.2]));
      break;
    }
    case 'lost': {
      const hit = f >= 124;
      out.push(PF(T, hit ? NOHAT : 'sarge', life(5, { expr: hit ? 'shock' : 'stern', L: hit ? 'cheek' : 'hip', R: hit ? 'cheek' : 'hip', look: 0.4 }), [0, 0, 8], { order: 2 }));
      if (f >= 130) out.push(EMU(T, { seed: 0, expr: 'smug' }, [lerp(2.6, 1.05, E.back(ramp(f, 130, 146))), 0, 7.3], { order: 1 }));
      break;
    }
    case 'field': flock(T, f, 46, [-34, 34, -44, -8], out); break;
    case 'farmer': {
      out.push(PF(T, 'farmer', life(13, { expr: f < 320 ? 'nervous' : 'grin', L: 'wave', wv: q(f * 0.45 % 6.283, 1), R: f < 320 ? 'point' : 'hip', look: f < 320 ? -0.5 : 0.7 }), [-5.6, 0, -3.6]));
      flock(T, f, 10, [-14, 2, -16, -7], out);
      const t = TRK(f); if (t && f > 300) for (const [k, dx, dz] of [[0, -1.4, 0.45], [1, -2.2, -0.4]]) out.push(PF(T, k ? 'digger' : 'sarge', life(21 + k, { expr: 'grin', L: k ? 'hang' : 'wave', wv: q(f * 0.4 % 6.283, 1) }), [t.x + dx, 1.08, t.z + dz], { s: 0.92 }));
      break;
    }
    case 'army': {
      const pop = (a) => q(E.back(ramp(f, a, a + 10)), 2);
      [[-4.5, 5.9, 'digger', 7], [-3.6, 6.1, 'sarge', 5], [-2.7, 5.9, 'digger', 9]].forEach(([x, z, k, sd], i) => {
        const s = pop(372 + i * 5); if (s > 0.01) out.push(PF(T, k, life(sd, { expr: f > 398 ? 'grin' : 'stern', L: i === 1 ? 'thumb' : 'hang', R: i === 1 ? 'hip' : 'hang', look: (i - 1) * -0.4 }), [x, 0, z], { s: lerp(0.4, 1, s) }));
      });
      break;
    }
    case 'scatter': {
      out.push(PF(T, NOHAT, life(5, { expr: f < 500 ? 'stern' : 'nervous', L: 'point', look: -0.3 }), [-1.8, 0, 7.2]));
      out.push(PF(T, 'digger', life(7, { expr: f < 510 ? 'squint' : 'shock', look: -0.4 }), [2.4, 0, 7.4]));
      const G = [[-4, -10], [4, -10.5], [-0.5, -14], [-8, -15], [8, -16], [1.5, -19]];
      for (let gi = 0; gi < G.length; gi++) for (let j = 0; j < 5; j++) {
        const i = gi * 5 + j, start = 492 + gi * 4, t = Math.max(0, f - start) / 30;
        const dir = Math.atan2(G[gi][0], -G[gi][1] + 8) + (gi % 2 ? 0.4 : -0.4), sp = 2.6 + rnd(i, 6) * 1.2;
        const x = G[gi][0] + (rnd(i, 7) - 0.5) * 3 + Math.sin(dir) * sp * t, z = G[gi][1] + (rnd(i, 8) - 0.5) * 3 - Math.cos(dir) * sp * t * 0.8;
        const running = f > start;
        out.push(EMU(T, { seed: i % 3, run: running ? 1 : 0, ph: running ? runPh(f, i, 0.1) : 0, expr: running ? 'wide' : 'calm' }, [x, 0, z], { flip: Math.sin(dir) < 0 }));
      }
      break;
    }
    case 'chase': case 'faster': {
      const t = TRK(f);
      out.push(PF(T, NOHAT, life(5, { expr: S.id === 'faster' && f > 662 ? 'shock' : 'stern', L: S.id === 'faster' && f > 662 ? 'cheek' : 'point', R: S.id === 'faster' && f > 662 ? 'cheek' : 'hang', look: 0.6 }), [t.x - 1.0, 1.08 + t.bump, t.z + 0.5], { s: 0.9 }));
      out.push(PF(T, 'digger', life(7, { expr: 'squint', look: 0.7, bob: q(t.bump * 0.2, 3) }), [t.x - 2.1, 1.08 + t.bump, t.z - 0.35], { s: 0.9 }));
      if (S.id === 'chase') for (let i = 0; i < 9; i++) {
        const x = t.x + 5 + rnd(i, 10) * 11 + (f - 579) / 30 * (0.6 + rnd(i, 9) * 0.6), z = 0.2 + rnd(i, 11) * 3.4;
        out.push(EMU(T, { seed: i % 3, run: 1, ph: runPh(f, i, 0.13), expr: 'wide' }, [x, 0, z], { s: 0.95 }));
      } else for (let i = 0; i < 6; i++) {
        const u = (f - 641) / 30, x = t.x - 5 - rnd(i, 10) * 3 + u * (5.5 + rnd(i, 9) * 1.5), z = 2.0 + rnd(i, 11) * 1.8;
        const lead = i === 0, lx = t.x + lerp(-3, 7, E.smooth(ramp(f, 641, 684)));
        out.push(EMU(T, { seed: i % 3, run: lead && f > 684 ? 0 : 1, ph: runPh(f, i, 0.13), expr: lead && f > 666 ? 'smug' : 'wide' }, lead ? [lx, 0, 2.4] : [x, 0, z], { flip: lead && f > 684 }));
      }
      break;
    }
    case 'retreat': {
      const t = TRK(f);
      out.push(PF(T, NOHAT, life(5, { expr: 'dazed', look: 0.3 }), [t.x + 1.2, 1.08 + t.bump, t.z - 0.4], { s: 0.9 }));
      out.push(PF(T, 'digger', life(7, { expr: 'nervous', look: 0.4 }), [t.x + 2.2, 1.08 + t.bump, t.z + 0.4], { s: 0.9 }));
      flock(T, f, 18, [-18, 14, -22, -7], out);
      break;
    }
    case 'twist': {
      for (let r = 0; r < 3; r++) for (let c = -3; c <= 3; c++) {
        if (r === 0 && c === 0) continue;
        const i = r * 7 + c + 3, x = c * 1.25 + (r % 2) * 0.6, z = -8 - r * 1.6, bob = q(Math.sin(f * 0.15 + i) * 0.02, 2);
        out.push(EMU(T, { seed: i % 3, expr: f > 830 ? 'smug' : 'calm' }, [x, bob, z], { flip: c > 0 && f < 812 }));
      }
      out.push(EMU(T, { seed: 0, expr: 'smug', hat: true }, [0, 0, -7.6], { order: 3 }));
      break;
    }
  }
  return out;
};

// ---------- 2D effects ----------
const FX = (key, draw, pos, s, extra = {}) => ({ key, draw, x: pos[0], y: pos[1], z: pos[2], s, blob: false, shadow: false, order: 5, ...extra });
export const fxAt = (f, T) => {
  const S = shotAt(f), out = [];
  if (S.id === 'lost' && f >= 124 && f < 152) { // the sarge's hat flies off
    const t = (f - 124) / 28;
    out.push(FX('hat' + q(t, 1), (p) => { p.ell(300, 520, 230, 50, '#6e5e3a', 14); p.poly([[180, 520], [200, 380], [400, 380], [420, 520]], '#6e5e3a', 14); p.stroke([[190, 480], [410, 480]], 22, '#4a3a28'); }, [lerp(0, 1.6, t), 1.9 + Math.sin(t * Math.PI) * 0.7, 8 - t * 0.6], 0.3, { roll: q(t * 4, 1) }));
  }
  if (S.id === 'hook' && f > 50 && f < 74) { const t = q((f - 50) / 24, 2); out.push(FX('st' + t, (p) => T.fxStars(p, t), [0.5, 2.0, -7.9], 0.6)); }
  if (S.id === 'army') for (const [a, x, y, z] of [[372, -3.6, 1.6, 5.9], [408, 0.25, 1.5, 6.4], [448, 3.75, 1.7, 6.9]]) if (f >= a && f < a + 18) { const t = q((f - a) / 18, 2); out.push(FX('pop' + t, (p) => T.fxBurst(p, t), [x, y, z], 1.4)); }
  if (S.id === 'scatter' && f >= 490 && f < 560) for (const [x, k] of [[-0.6, 0], [1.1, 3]]) { if ((f + k) % 6 < 3) out.push(FX('mz', (p) => T.fxBurst(p, 0.25, '#ffe38a', 8, 30, 170), [x, 0.88, 5.9], 0.6)); }
  if (S.id === 'scatter') for (let i = 0; i < 10; i++) { const a = 496 + i * 7; if (f >= a && f < a + 14) { const t = q((f - a) / 14, 2); out.push(FX('d' + t, (p) => T.fxDust(p, t, '#e2cf9a'), [-12 + rnd(i, 1) * 24, 0.3, -10 - rnd(i, 2) * 14], 1.2)); } }
  const t = TRK(f);
  if (t && S.id === 'farmer' && (S.id === 'farmer' ? f < 352 : true)) for (let i = 0; i < 4; i++) { const k = q(((f * 0.06 + i / 4) % 1), 2), back = S.id === 'retreat' ? 1 : -1; out.push(FX('dust' + k, (p) => T.fxDust(p, k, '#d9c08a'), [t.x + back * (3.2 + k * 3), 0.4, t.z + (i - 1.5) * 0.4], 0.7 + k * 0.9, { order: 1, alpha: 0.85 })); }
  if (S.id === 'chase') for (let i = 0; i < 4; i++) { const k = q(((f * 0.08 + i / 6) % 1), 2); out.push(FX('ed' + k, (p) => T.fxDust(p, k, '#e6d4a4'), [TRK(f).x + 9 + i * 2.6 - k * 2, 0.2, 0.6 + (i % 3) * 1.2], 0.4 + k * 0.4, { alpha: 0.8 })); }
  if (S.id === 'twist' && f >= 832 && f < 850) { const k = q((f - 832) / 18, 2); out.push(FX('tw' + k, (p) => T.fxStars(p, k), [0.6, 2.25, -7.5], 0.7)); }
  return out;
};

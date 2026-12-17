// "Malazgirt 1071: Okulda Anlatılmayan İnanılmaz Detaylar" — long-form (16:9). Data-driven plan: every section of metin.txt
// gets a list of shots; a shot starts at fraction u of its section. Section frame ranges come from timing.js.
import { LIGHTS, blendLight } from './lights.js';
import { M as E, ramp, lerp, clamp, camFromKeys, idle, blinkAt, q } from './motion.js';
import { SECTIONS, TOTAL as TT } from './timing.js';
import { LOC } from './world.js';
export { LIGHTS };
export const FPS = 30, TOTAL = TT;

const rnd = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const SEC = Object.fromEntries(SECTIONS.map((s) => [s.id, s]));
const atU = (id, u) => SEC[id].a + Math.round(u * (SEC[id].b - SEC[id].a + 1));

const NIGHT = { ...LIGHTS.night, hemi: 1.05, sunI: 1.1, sky: '#4a5a9a' };
const ROOM = { ...LIGHTS.interior };
const ROOMN = { ...LIGHTS.interior, hemi: 0.55, sunI: 0.4, sky: '#7a6a8a' };
const DUST = { ...LIGHTS.golden, fog: '#d8b890', fogNear: 30, fogFar: 380, skyHor: '#e8c49a' };

// ---------- people helpers ----------
const army = (c, n, x0, x1, z0, z1, kinds = ['selcuklu', 'selcuklu2', 'selcuklu3'], opt = {}) => {
  for (let i = 0; i < n; i++) {
    const wf = c.f * (0.012 + rnd(i, 5) * 0.012) + i * 2.3, up = (opt.y || 0) > 0.5, wx = (opt.still ? 0 : up ? 0.8 : 1.6) * Math.sin(wf), wz = (opt.still || up ? 0 : 0.7) * Math.sin(wf * 0.7 + 1);
    const x = lerp(x0, x1, rnd(i, 1)) + wx, z = lerp(z0, z1, rnd(i, 2)) + wz, moving = !opt.still && Math.abs(Math.cos(wf)) > 0.25;
    c.P(kinds[i % kinds.length], { army: true, seed: i % 7, march: moving || !!(opt.dx || opt.dz || opt.march), expr: opt.expr || (i % 3 ? 'stern' : 'grin'), L: opt.L || (i % 4 === 0 ? 'up' : 'hang'), R: opt.R }, [x + (opt.dx ? opt.dx(i) : 0), opt.y || 0, z + (opt.dz ? opt.dz(i) : 0)], { flip: Math.cos(wf) < 0 });
  }
};
const byzArmy = (c, n, x0, x1, z0, z1, opt = {}) => army(c, n, x0, x1, z0, z1, opt.kinds || ['bizans', 'bizans', 'bizans2', 'varank'], { expr: 'stern', L: 'hang', ...opt });
const crowd = (c, n, x0, x1, z0, z1, y = 0, opt = {}) => army(c, n, x0, x1, z0, z1, opt.kinds || ['halk', 'halk2'], { y, expr: opt.expr || 'neutral', L: opt.L || 'hang', ...opt });
// mounted rider card; the horse faces screen-right unless flip
const rider = (c, who, pos, o = {}) => {
  const ph = o.walk === 0 ? 0 : q(((c.f * (o.sp || 0.07)) + (o.k || 0)) % 1, 1), po = {};
  for (const k of ['expr', 'look', 'L', 'R']) if (o[k] !== undefined) po[k] = o[k];
  c.C('rd' + who + ph + (o.bow ? 'b' : '') + (o.col || '') + JSON.stringify(po) + (o.walk ?? 1), (p) => c.T.riderCard(p, { who, ph, bow: !!o.bow, col: o.col, walk: o.walk ?? 1, ...po }),
    [pos[0], pos[1] + (o.walk === 0 ? 0 : Math.abs(Math.sin(c.f * 0.45 + (o.k || 0) * 6)) * 0.12), pos[2]], { s: o.s || 1.7, flip: !!o.flip, roll: o.roll || 0 });
};
const riders = (c, n, x0, x1, z0, z1, o = {}) => { for (let i = 0; i < n; i++) { const who = (o.kinds || ['selcuklu', 'selcuklu2', 'selcuklu3'])[i % 3], x = lerp(x0, x1, rnd(i, 1)) + (o.dx ? o.dx(i) : 0), z = lerp(z0, z1, rnd(i, 2));
  rider(c, who, [x, 0, z], { bow: o.bow ?? i % 2 === 0, flip: o.flip ?? true, k: rnd(i, 3), col: ['#8a5a3a', '#3a2a22', '#a07050', '#f4f1ea'][i % 4], walk: o.walk, expr: o.expr }); } };
const flag = (c, col, pos, s = 1.6, flip = false) => c.C('fl' + col + q((c.f * 0.15) % 6.283, 1), (p) => c.T.flagCard(p, { col, ph: q((c.f * 0.15) % 6.283, 1) }), pos, { s, flip });
const fire = (c, pos, s = 0.9) => c.FX('fire' + (c.f % 8), (p) => c.T.fxFire(p, c.f * 0.1, 0), pos, s);
// treaty scroll / composite bow props
const scroll = (p) => { p.poly([[150, 260], [450, 260], [450, 760], [150, 760]], '#f2e6c4', 10); for (let i = 0; i < 9; i++) p.stroke([[190, 330 + i * 45], [410 - (i % 3) * 40, 330 + i * 45]], 5, '#7a5a3a');
  p.ell(300, 690, 44, 44, '#b8322f', 6); p.ell(150, 260, 30, 18, '#c8a060', 8); p.ell(150, 760, 30, 18, '#c8a060', 8); p.ell(450, 260, 30, 18, '#c8a060', 8); p.ell(450, 760, 30, 18, '#c8a060', 8); };
const bow = (p) => { p.stroke([[300, 160], [250, 230], [235, 360], [270, 500], [235, 640], [250, 770], [300, 840]], 26, '#6a3a1e'); p.stroke([[300, 160], [250, 230], [235, 360], [270, 500], [235, 640], [250, 770], [300, 840]], 10, '#c89a5a');
  p.stroke([[300, 160], [300, 840]], 4, '#f4f1ea'); for (const y of [300, 700]) p.stroke([[240, y], [262, y + 20]], 8, '#3a2a22'); };

// camera helpers: [pos, look, fov]
const AIR = (x = 0) => [[[x - 60, 70, 170], [x, 0, 0], 40], [[x - 40, 52, 130], [x, 0, 0], 42]];
const OT = (z = 2.8, y = 1.6, lx = 0, lz = -2.4, fov = 40) => [[[lx * 0.6, y, z + 0.8], [lx, 1.4, lz], fov + 2], [[lx * 0.6, y, z], [lx, 1.45, lz], fov]];
const OTC = (x, z = -2.4, d = 1.6) => [[[x * 0.8, 1.6, z + d + 0.6], [x, 1.55, z], 34], [[x * 0.85, 1.6, z + d], [x, 1.6, z], 30]];
const SR = OT;
const MAP = (x = 0, z = 0, h = 30) => [[[x, h * 1.15, z + h * 0.5], [x, 0, z], 40], [[x, h, z + h * 0.42], [x, 0, z], 40]];
const HALEP = [-3.4, 2.4], MALAZ = [6.5, -3.0], ISTB = [-18.5, -6.5];

// ---------- the plan ----------
// shot: { u, at: LOC key, light, cam: [[pos, look, fov], [pos, look, fov]], W, act(c), fx(c), focus: [x,y,z] (relative) }
const P = {
  giris: [
    { u: 0, at: 'ova', light: 'golden', W: { byz: { x: -60 }, sel: { x: 70, w: 200 } }, cam: AIR(0) },
    { u: 0.14, at: 'ova', light: 'golden', W: { byz: { x: -60, march: 1 } }, cam: [[[-30, 2.2, 24], [-50, 2.4, 0], 42], [[-32, 2.1, 20], [-52, 2.4, 0], 40]], act: (c) => byzArmy(c, 12, -40, -30, 4, 14, { dx: () => c.t * 3 }) },
    { u: 0.27, at: 'ova', light: 'golden', W: { sel: { x: 90, w: 200, gallop: 1 } }, cam: [[[60, 2.6, 22], [80, 2.2, 0], 44], [[62, 2.6, 19], [80, 2.4, 0], 42]], act: (c) => riders(c, 7, 66, 82, 4, 12, { dx: () => -c.t * 10 }) },
    { u: 0.42, at: 'ova', light: 'dusk', cam: [[[0, 1.7, 5], [0, 1.4, 0], 38], [[0, 1.65, 4], [0, 1.45, 0], 34]], focus: [0, 1.4, 0], act: (c) => {
      c.P('romanosE', { expr: 'shock', L: 'cheek', R: 'cheek' }, [0, 0, 0]); c.P('selcuklu', { expr: 'grin', L: 'point', talk: false }, [-1.4, 0, -0.6]); c.P('selcuklu2', { expr: 'stern', talk: false }, [1.4, 0, -0.6]);
    } },
    { u: 0.55, at: 'otag', light: ROOM, cam: OT(2.6), focus: [-0.9, 1.4, -1.6], act: (c) => {
      c.P('alparslan', { expr: c.t < 0.5 ? 'stern' : 'smile', R: 'point' }, [-0.9, 0, -1.6]); c.P('romanosE', { expr: 'nervous', talk: false, gest: false }, [0.9, 0, -1.5]);
    } },
    { u: 0.7, at: 'harita', light: 'day', cam: MAP(-2, 0, 30), W: (t) => ({ map: { labels: true, turk: E.smooth(ramp(t, 0.2, 0.95)) } }) },
    { u: 0.86, at: 'ova', light: 'golden', W: { sel: { x: 120, w: 160 } }, cam: [[[60, 6, 40], [140, 18, 60], 44], [[70, 5, 36], [140, 16, 60], 42]], act: (c) => { riders(c, 5, 108, 122, 52, 62, { walk: 0 }); flag(c, '#2f6a4a', [104, 0, 50], 2); } },
  ],
  alparslan: [
    { u: 0, at: 'otag', light: ROOM, cam: OT(3.2), focus: [0, 1.4, -2.4], act: (c) => c.P('alparslan', { expr: 'stern', L: 'hip' }, [0, 0, -2.4]) },
    { u: 0.15, at: 'otag', light: ROOM, cam: OTC(0), focus: [0, 1.6, -2.4], act: (c) => c.P('alparslan', { expr: c.t < 0.5 ? 'grin' : 'smug', L: 'hip', R: 'thumb' }, [0, 0, -2.4]) },
    { u: 0.3, at: 'otag', light: ROOM, cam: OT(2.8), focus: [-0.9, 1.4, -2.2], act: (c) => {
      c.P('tugrul', { expr: 'smile', R: 'point' }, [0.9, 0, -2.2]); c.P('alparslan', { expr: 'grin', talk: true, L: 'hang' }, [-0.9, 0, -2.2]);
    } },
    { u: 0.45, at: 'harita', light: 'day', cam: MAP(8, -1, 22), W: (t) => ({ map: { labels: true, sel: E.smooth(ramp(t, 0.1, 0.6)) } }) },
    { u: 0.6, at: 'kale', light: 'day', W: { kaleSel: true }, cam: [[[20, 4, 80], [0, 10, 0], 44], [[16, 3.4, 66], [0, 10, 0], 42]], act: (c) => army(c, 12, -10, 16, 44, 52, undefined, { L: 'up', expr: 'grin' }) },
    { u: 0.78, at: 'otag', light: ROOM, cam: OT(2.8), focus: [-0.8, 1.4, -2.2], act: (c) => {
      c.P('alparslan', { expr: 'grin', R: 'point' }, [-0.8, 0, -2.2]); c.P('nizam', { expr: 'smile', L: 'hip' }, [0.8, 0, -2.2]);
    } },
  ],
  romanos: [
    { u: 0, at: 'sehir', light: 'day', cam: [[[-70, 18, 80], [0, 8, 0], 44], [[-55, 14, 66], [0, 8, 0], 42]] },
    { u: 0.14, at: 'saray', light: ROOM, cam: SR(2.8), focus: [0, 1.9, -2.8], act: (c) => { c.P('romanos', { expr: 'stern', L: 'hip' }, [0, 0.5, -2.8]); c.P('bizans2', { expr: 'neutral', talk: false, gest: false }, [-2.6, 0, -2.0]); c.P('bizans', { expr: 'neutral', talk: false, gest: false }, [2.6, 0, -2.0]); } },
    { u: 0.3, at: 'saray', light: ROOM, cam: OTC(0, -2.8, 1.7), focus: [0, 1.9, -2.8], act: (c) => c.P('romanos', { expr: 'grin', R: 'up' }, [0, 0.5, -2.8]) },
    { u: 0.46, at: 'saray', light: ROOM, cam: SR(2.6), focus: [-0.7, 1.9, -2.8], act: (c) => { c.P('romanos', { expr: 'smile', talk: true }, [-0.7, 0.5, -2.8]); c.P('evdokia', { expr: 'smile', talk: false, L: 'hip' }, [0.7, 0.5, -2.8]); } },
    { u: 0.62, at: 'saray', light: ROOMN, cam: [[[3.2, 1.7, 1.2], [3.2, 1.5, -1.4], 40], [[3.0, 1.65, 0.6], [3.2, 1.5, -1.4], 36]], focus: [3.2, 1.5, -1.4], act: (c) => {
      c.P('andronikos', { expr: 'smug', L: 'hip' }, [2.6, 0, -1.4]); c.P('bizans2', { expr: 'smug', talk: false, R: 'cheek' }, [3.8, 0, -1.6]);
    } },
    { u: 0.82, at: 'saray', light: ROOMN, cam: OTC(2.6, -1.4, 1.5), focus: [2.6, 1.55, -1.4], act: (c) => c.P('andronikos', { expr: c.t < 0.5 ? 'smug' : 'angry', L: 'hip', R: 'point' }, [2.6, 0, -1.4]) },
  ],
  ordu: [
    { u: 0, at: 'saray', light: ROOM, cam: SR(2.8), focus: [0, 1.9, -2.8], act: (c) => c.P('romanos', { expr: 'angry', R: 'point', L: 'up' }, [0, 0.5, -2.8]) },
    { u: 0.12, at: 'ova', light: 'day', W: (t) => ({ byz: { x: -40 + t * 10, march: 1 } }), cam: [[[-120, 40, 110], [-50, 0, 0], 42], [[-110, 30, 90], [-48, 0, 0], 42]] },
    { u: 0.26, at: 'ova', light: 'day', W: { byz: { x: -60 } }, cam: [[[-48, 1.9, 9], [-48, 1.7, 0], 42], [[-48, 1.85, 7.5], [-48, 1.7, 0], 40]], act: (c) => {
      ['bizans', 'varank', 'bizans2', 'bizans', 'varank'].forEach((w, i) => c.P(w, { expr: i % 2 ? 'stern' : 'grin', army: true, seed: i }, [-50.4 + i * 1.2, 0, 0.6 - (i % 2) * 0.5]));
    } },
    { u: 0.42, at: 'bkamp', light: 'day', cam: [[[4, 1.7, 8], [4, 1.5, 2], 40], [[4, 1.65, 6.6], [4, 1.5, 2], 36]], focus: [4, 1.5, 2], act: (c) => {
      c.P('selcuklu3', { expr: 'grin', L: 'wave', wv: q(c.f * 0.3 % 6.28, 1) }, [3.2, 0, 2]); c.P('selcuklu2', { expr: 'smug', talk: true }, [4.8, 0, 2]); c.P('bizans', { expr: 'nervous', talk: false, gest: false }, [6.4, 0, 1.4]);
    } },
    { u: 0.58, at: 'sehir', light: 'morning', cam: [[[-30, 3, 58], [0, 2, 40], 44], [[-24, 2.6, 54], [6, 2, 40], 42]], act: (c) => { byzArmy(c, 16, -20, 20, 37, 43, { dx: () => c.t * 12 }); rider(c, 'romanos', [-6 + c.t * 12, 0, 41], { flip: false }); } },
    { u: 0.78, at: 'harita', light: 'day', cam: MAP(-4, -2, 30), W: (t) => ({ map: { labels: true, byzRoute: E.smooth(ramp(t, 0.1, 0.9)) } }) },
  ],
  halep: [
    { u: 0, at: 'harita', light: 'day', cam: MAP(HALEP[0], HALEP[1], 14), W: { map: { labels: true, byzRoute: 1 } } },
    { u: 0.14, at: 'otag', light: ROOM, cam: OT(2.8), focus: [-0.8, 1.4, -2.2], act: (c) => {
      c.P('alparslan', { expr: c.t < 0.35 ? 'shock' : 'stern', L: c.t < 0.35 ? 'cheek' : 'hip', R: c.t > 0.5 ? 'point' : 'hang' }, [-0.8, 0, -2.2]); c.P('elci', { expr: 'nervous', talk: c.t < 0.4 }, [0.9, 0, -1.8]);
    } },
    { u: 0.3, at: 'harita', light: 'day', cam: MAP(2, 1, 24), W: (t) => ({ map: { labels: true, byzRoute: 1, selRoute: E.smooth(ramp(t, 0.1, 0.9)) } }) },
    { u: 0.48, at: 'nehir', light: 'day', cam: [[[-40, 4, 30], [0, 1, 0], 44], [[-36, 3.6, 26], [0, 1, 0], 42]], act: (c) => riders(c, 9, 12, 26, -8, 8, { dx: () => -c.t * 26, flip: true }), fx: (c) => {
      for (let i = 0; i < 4; i++) { const k = q((c.t * 3 + i * 0.25) % 1, 1); c.FX('sp' + i + k, (p) => c.T.fxSplash(p, k), [6 - i * 4 - c.t * 10, 0.2, -4 + i * 3], 1.2); } } },
    { u: 0.66, at: 'nehir', light: 'day', cam: [[[-6, 2.2, 14], [0, 0.6, 0], 40], [[-5, 2, 12], [0, 0.6, 0], 38]], act: (c) => {
      rider(c, 'selcuklu2', [0, -0.6, -2 + c.t * 4], { roll: 0.5 + Math.sin(c.f * 0.1) * 0.1, walk: 0, expr: 'shock' }); rider(c, 'selcuklu', [-4, 0, -3], { flip: true, expr: 'nervous' });
    }, fx: (c) => { const k = q((c.t * 4) % 1, 1); c.FX('spl' + k, (p) => c.T.fxSplash(p, k), [0, 0.1, -1.5 + c.t * 4], 1.6); } },
    { u: 0.84, at: 'ova', light: 'day', W: { byz: { x: -60 }, sel: { x: 70, w: 110, depth: 14 } }, cam: AIR(5) },
  ],
  atli: [
    { u: 0, at: 'ova', light: 'day', cam: [[[40, 2.2, 14], [40, 1.6, 0], 40], [[34, 2.2, 12], [34, 1.6, 0], 40]], act: (c) => rider(c, 'selcuklu', [44 - c.t * 10, 0, 0], { flip: true, bow: true, sp: 0.09 }) },
    { u: 0.14, at: 'skamp', light: 'morning', cam: [[[-44, 2, 12], [-38, 1.3, 0], 42], [[-43, 1.9, 10], [-38, 1.3, 0], 40]], focus: [-40, 1.2, 0], act: (c) => {
      c.P('kid', { expr: 'grin', L: 'point' }, [-40, 0, 0]); c.P('selcuklu2', { expr: 'smile', R: 'point' }, [-38, 0, -0.6]); rider(c, 'selcuklu3', [-34 - c.t * 6, 0, -5], { flip: true, bow: true });
    } },
    { u: 0.28, at: 'otag', light: ROOM, cam: [[[0, 1.5, 3.4], [0, 1.4, -1.0], 40], [[0, 1.5, 2.9], [0, 1.4, -1.0], 38]], act: (c) => c.C('bow', bow, [0, 0.3, -1.0], { s: 1.0, roll: 0.15 }) },
    { u: 0.42, at: 'ova', light: 'day', W: { byz: { x: -60 }, sel: { x: 40, w: 200 }, arrows: { from: 40, to: -60, w: 180 } }, cam: [[[-10, 12, 120], [-10, 14, 0], 44], [[-10, 10, 104], [-10, 14, 0], 42]] },
    { u: 0.58, at: 'ova', light: 'day', cam: [[[20, 2.2, 15], [20, 1.6, 0], 40], [[16, 2.2, 13], [16, 1.6, 0], 40]], act: (c) => rider(c, 'selcuklu2', [26 - c.t * 12, 0, 0], { flip: true, bow: true, sp: 0.09, L: 'point', expr: 'grin' }),
      fx: (c) => { const k = q((c.t * 2.5) % 1, 1); c.FX('ar' + k, (p) => p.stroke([[100, 500], [500, 500]], 8, '#3a2a22'), [26 - c.t * 12 + 2 + k * 6, 2.2, 0], 0.6); } },
    { u: 0.72, at: 'skamp', light: 'day', cam: [[[-14, 2.4, 36], [6, 1.4, 22], 44], [[-12, 2.3, 34], [6, 1.4, 22], 42]], act: (c) => { for (let i = 0; i < 6; i++) { c.C('h' + i, (p) => c.T.horseCard(p, { ph: 0, walk: 0, col: ['#8a5a3a', '#3a2a22', '#a07050'][i % 3] }), [-4 + i * 2.2, 0, 20 + (i % 2) * 1.4], { s: 1.5, flip: i % 2 === 0 }); } c.P('selcuklu', { expr: 'grin', L: 'point' }, [-6, 0, 23]); } },
    { u: 0.86, at: 'ova', light: 'day', W: { byz: { x: -60 } }, cam: [[[-48, 1.9, 10], [-50, 1.6, 0], 42], [[-48, 1.85, 8], [-50, 1.6, 0], 40]], act: (c) => byzArmy(c, 10, -54, -45, 0, 3, { dx: () => c.t * 1.2, expr: 'stern' }) },
  ],
  bolunme: [
    { u: 0, at: 'harita', light: 'day', cam: MAP(MALAZ[0], MALAZ[1], 12), W: (t) => ({ map: { labels: true, byzRoute: 1, ahlat: true, split: E.smooth(ramp(t, 0.2, 0.9)) } }) },
    { u: 0.18, at: 'bkamp', light: 'morning', cam: [[[30, 3, 40], [0, 2, 10], 44], [[26, 2.8, 36], [0, 2, 10], 42]], act: (c) => { byzArmy(c, 18, -10, 10, 6, 16, { dz: () => -c.t * 14 }); rider(c, 'varank', [12, 0, 10 - c.t * 14], { flip: true }); } },
    { u: 0.34, at: 'kale', light: 'day', W: { kaleSel: true }, cam: [[[40, 6, 90], [0, 10, 0], 44], [[30, 5, 76], [0, 10, 0], 42]], act: (c) => byzArmy(c, 16, -14, 18, 44, 54, { L: 'up', expr: 'grin', dz: () => -c.t * 4 }) },
    { u: 0.52, at: 'kale', light: 'day', W: { kaleSel: false }, cam: [[[6, 2.4, 46], [3, 3.2, 28], 42], [[6, 2.3, 43], [3, 3.4, 28], 40]], focus: [3, 1.5, 36], act: (c) => { c.P('romanos', { expr: 'grin', L: 'hip', R: 'thumb' }, [3, 0, 36]); byzArmy(c, 6, -2, 9, 33, 35, { L: 'up', expr: 'grin' }); } },
    { u: 0.7, at: 'harita', light: 'day', cam: MAP(MALAZ[0] - 0.5, MALAZ[1] + 1, 9), W: (t) => ({ map: { labels: true, byzRoute: 1, ahlat: true, split: 1 } }) },
    { u: 0.84, at: 'bkamp', light: 'day', cam: [[[-22, 1.8, 11], [-22, 1.6, 6], 40], [[-22, 1.75, 9.5], [-22, 1.6, 6], 36]], focus: [-22, 1.5, 6], act: (c) => {
      c.P('romanos', { expr: 'smug', L: 'hip' }, [-22.8, 0, 6]); c.P('andronikos', { expr: 'smug', talk: false, gest: false }, [-21, 0, 5.6]);
    } },
  ],
  elci: [
    { u: 0, at: 'ova', light: 'day', cam: [[[0, 2.4, 20], [0, 1.6, 0], 42], [[-6, 2.4, 18], [-6, 1.6, 0], 42]], act: (c) => { rider(c, 'elci', [10 - c.t * 24, 0, 0], { flip: true }); flag(c, '#f4f1ea', [11 - c.t * 24, 0, -0.5], 1.4, true); } },
    { u: 0.18, at: 'bkamp', light: 'day', cam: [[[-22, 1.8, 12], [-22, 1.6, 6], 40], [[-22, 1.75, 10.4], [-22, 1.6, 6], 38]], focus: [-21, 1.5, 6], act: (c) => {
      c.P('elci', { expr: 'neutral', talk: true, R: 'up' }, [-20.6, 0, 6]); c.P('romanos', { expr: 'squint', talk: false, L: 'hip' }, [-23.2, 0, 6]);
    } },
    { u: 0.4, at: 'bkamp', light: 'day', cam: OTC(-23.2, 6, 1.6), focus: [-23.2, 1.6, 6], act: (c) => c.P('romanos', { expr: c.t < 0.45 ? 'laugh' : 'smug', R: 'point', talk: c.t > 0.45 }, [-23.2, 0, 6]) },
    { u: 0.58, at: 'harita', light: 'day', cam: MAP(10, -2, 26), W: (t) => ({ map: { labels: true, byzRoute: 1, rey: E.smooth(ramp(t, 0.15, 0.9)) } }) },
    { u: 0.76, at: 'ova', light: 'golden', cam: [[[-10, 2.4, 20], [-10, 1.6, 0], 42], [[-4, 2.4, 18], [-4, 1.6, 0], 42]], act: (c) => rider(c, 'elci', [-16 + c.t * 24, 0, 0], { flip: false, expr: 'stern' }) },
    { u: 0.88, at: 'otag', light: ROOM, cam: OTC(0), focus: [0, 1.6, -2.4], act: (c) => c.P('alparslan', { expr: 'stern', L: 'hip', talk: false }, [0, 0, -2.4]) },
  ],
  kefen: [
    { u: 0, at: 'skamp', light: 'morning', cam: [[[-66, 4, 22], [-40, 1, 0], 44], [[-62, 3.4, 18], [-40, 1, 0], 42]], act: (c) => { for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) c.P(['selcuklu', 'selcuklu2', 'selcuklu3'][(i + r) % 3], { army: true, seed: i + r, expr: 'neutral', L: 'up', R: 'up', gest: false, talk: false }, [-48 + i * 1.6, 0, -2 + r * 2]); } },
    { u: 0.16, at: 'harita', light: 'day', cam: MAP(14, 2, 26), W: (t) => ({ map: { labels: true, sel: 0.6 + 0.4 * Math.sin(t * 9) } }) },
    { u: 0.3, at: 'otag', light: ROOM, cam: OT(2.8), focus: [0, 1.4, -2.2], act: (c) => { c.P('alparslan', { expr: 'stern', L: c.t < 0.5 ? 'reach' : 'up', R: 'hang' }, [0, 0, -2.2]); c.C('bow2', bow, [1.4, 0, -2.6], { s: 0.55, roll: 1.2 }); } },
    { u: 0.46, at: 'skamp', light: 'day', cam: [[[-14, 1.8, 10], [-12, 1.4, 4], 40], [[-13.6, 1.75, 8.6], [-12, 1.4, 4], 38]], focus: [-11, 1.4, 4], act: (c) => {
      c.C('wh', (p) => c.T.horseCard(p, { walk: 0, col: '#f4f1ea' }), [-13, 0, 4], { s: 1.6 }); c.P('alparslanB', { expr: 'stern', L: 'reach', R: 'reach', talk: false, gest: false }, [-10.6, 0, 4.3]);
    } },
    { u: 0.62, at: 'skamp', light: 'day', cam: OTC(-10.6, 4.3, 1.6), focus: [-10.6, 1.6, 4.3], act: (c) => c.P('alparslanB', { expr: 'stern', R: 'up', talk: true }, [-10.6, 0, 4.3]) },
    { u: 0.8, at: 'skamp', light: 'day', cam: [[[-50, 3, 24], [-26, 1.6, 4], 44], [[-47, 2.8, 21], [-26, 1.6, 4], 42]], act: (c) => { army(c, 22, -36, -16, -2, 10, undefined, { L: 'up', R: 'up', expr: 'grin' }); rider(c, 'alparslanB', [-38, 0, 6], { walk: 0, col: '#f4f1ea', L: 'up' }); } },
  ],
  hilal: [
    { u: 0, at: 'ova', light: 'day', W: (t) => ({ byz: { x: -60 + t * 30, march: 1 }, sel: { x: 50 + Math.sin(t * 6.283) * 25, w: 220, gallop: 1, face: Math.cos(t * 6.283) > 0 ? 1 : 0 } }), cam: AIR(-10) },
    { u: 0.15, at: 'ova', light: 'day', W: (t) => ({ arrows: { from: 30, to: -30, w: 60 } }), cam: [[[24, 2.4, 18], [24, 1.6, 0], 42], [[20, 2.4, 16], [20, 1.6, 0], 42]], act: (c) => riders(c, 5, 22, 32, -3, 3, { flip: true, bow: true, dx: () => c.t * 6 - 3 }) },
    { u: 0.3, at: 'ova', light: 'day', W: { byz: { x: -36, march: 1 } }, cam: [[[-14, 1.9, 9], [-20, 1.5, 0], 42], [[-16, 1.85, 8], [-20, 1.5, 0], 40]], act: (c) => byzArmy(c, 12, -24, -16, -2, 3, { dx: () => c.t * 5, expr: c.t > 0.5 ? 'dazed' : 'nervous', march: true }) },
    { u: 0.46, at: 'ova', light: 'day', W: (t) => ({ byz: { x: -30 + t * 30, march: 1 }, sel: { x: 70, cx: -10 + t * 30, r: 90, w: 220, arc: E.smooth(ramp(t, 0, 1)) * 0.6, gallop: 1 } }), cam: [[[-20, 120, 140], [0, 0, 0], 40], [[-10, 110, 120], [5, 0, 0], 40]] },
    { u: 0.62, at: 'ova', light: 'day', W: { sel: { x: 70, cx: 10, r: 90, w: 220, arc: 0.6, gallop: 1 } }, cam: [[[100, 3, 120], [60, 2, 70], 44], [[96, 3, 114], [60, 2, 70], 42]], act: (c) => riders(c, 8, 70, 86, 64, 74, { flip: true, dx: () => -c.t * 14 }) },
    { u: 0.8, at: 'ova', light: 'golden', W: { byz: { x: 10 }, sel: { x: 70, cx: 14, r: 85, w: 220, arc: 0.8, gallop: 1 } }, cam: [[[14, 240, 30], [14, 0, 0], 40], [[14, 220, 26], [14, 0, 0], 40]] },
  ],
  donus: [
    { u: 0, at: 'ova', light: 'golden', W: { byz: { x: 10 } }, cam: [[[34, 2.4, 16], [30, 1.8, 0], 42], [[32, 2.3, 14], [30, 1.8, 0], 40]], focus: [30, 1.6, 0], act: (c) => { rider(c, 'romanos', [30, 0, 0], { flip: c.t > 0.4, walk: c.t > 0.4 ? 1 : 0, L: 'point' }); flag(c, '#6a2a8a', [28.5, 0, -0.8], 1.8, c.t > 0.45); } },
    { u: 0.14, at: 'ova', light: 'golden', cam: [[[0, 1.9, 9], [0, 1.6, 0], 42], [[0, 1.85, 8], [0, 1.6, 0], 40]], act: (c) => byzArmy(c, 10, -5, 5, -1, 2, { expr: 'shock', L: 'cheek', R: 'cheek', still: true }) },
    { u: 0.28, at: 'ova', light: DUST, cam: OTC(-30, 0, 1.7), focus: [-30, 1.6, 0], act: (c) => { c.P('andronikos', { expr: 'smug', R: 'point', talk: true }, [-30, 0, 0]); } },
    { u: 0.42, at: 'ova', light: DUST, W: (t) => ({ byz: { x: 10, broken: t * 0.25, face: -1, march: 1 } }), cam: [[[-60, 60, 120], [0, 0, 0], 42], [[-50, 50, 104], [0, 0, 0], 42]] },
    { u: 0.56, at: 'skamp', light: DUST, cam: [[[-30, 1.2, 12], [-30, 2.4, 0], 40], [[-29, 1.2, 10], [-30, 2.6, 0], 38]], focus: [-30, 2.2, 0], act: (c) => rider(c, 'alparslanB', [-30, 0, 0], { walk: 0, col: '#f4f1ea', L: 'up', expr: 'stern' }) },
    { u: 0.7, at: 'ova', light: DUST, W: (t) => ({ byz: { x: 10, broken: 0.25 }, sel: { x: 70, cx: 10, r: 85 - t * 30, w: 220, arc: 0.8 + t * 0.2, gallop: 1 }, arrows: { from: 60, to: 10, w: 160, h: 20 } }), cam: [[[10, 200, 60], [10, 0, 0], 40], [[10, 180, 50], [10, 0, 0], 40]] },
    { u: 0.86, at: 'ova', light: DUST, cam: [[[4, 1.9, 9], [4, 1.6, 0], 42], [[4, 1.85, 8], [4, 1.6, 0], 40]], act: (c) => {
      byzArmy(c, 6, -2, 2, -1, 1, { expr: 'shock', still: true }); for (let i = 0; i < 2; i++) c.P('selcuklu3', { expr: 'grin', L: 'wave', wv: q(c.f * 0.3 % 6.28, 1), march: true }, [4 + i * 1.4 + c.t * 4, 0, 0.4]);
    } },
  ],
  esir: [
    { u: 0, at: 'ova', light: DUST, W: (t) => ({ byz: { x: 10, broken: 0.5 + t * 0.2 }, sel: { x: 70, cx: 10, r: 50, w: 220, arc: 1, gallop: 1, swirl: 1 } }), cam: [[[-40, 30, 70], [10, 0, 0], 44], [[-34, 24, 60], [10, 0, 0], 42]] },
    { u: 0.15, at: 'ova', light: 'dusk', cam: [[[10, 1.9, 8], [10, 1.5, 0], 40], [[10, 1.85, 7], [10, 1.5, 0], 38]], focus: [10, 1.5, 0], act: (c) => {
      c.P('romanos', { expr: 'angry', R: 'up', L: 'hip', talk: false }, [10, 0, 0]); c.P('varank', { expr: 'stern', L: 'up', army: true }, [8.6, 0, -0.4]); c.P('varank', { expr: 'nervous', army: true, seed: 3 }, [11.5, 0, -0.5]);
      riders(c, 3, 4, 16, -6, -4, { flip: true, dx: () => c.t * 4 });
    } },
    { u: 0.32, at: 'ova', light: 'dusk', cam: [[[10, 1.4, 6], [10, 0.8, 0], 40], [[10, 1.3, 5], [10, 0.8, 0], 38]], focus: [10, 0.9, 0], act: (c) => {
      c.C('dh', (p) => c.T.horseCard(p, { walk: 0, col: '#3a2a22' }), [8.6, 0.2, -0.6], { s: 1.5, roll: 1.45 }); c.P('romanosE', { expr: 'dazed', talk: false, gest: false }, [10.4, -0.6, 0]);
    } },
    { u: 0.48, at: 'ova', light: 'dusk', cam: [[[10, 1.8, 7], [10, 1.4, 0], 40], [[10, 1.75, 6], [10, 1.4, 0], 38]], focus: [9, 1.4, 0], act: (c) => {
      c.P('romanosE', { expr: 'nervous', L: 'up', R: 'up', talk: false, gest: false }, [10, 0, 0]); c.P('selcuklu', { expr: 'grin', R: 'point' }, [8.6, 0, 0.2]); c.P('selcuklu2', { expr: 'stern', talk: false }, [11.4, 0, -0.3]);
    } },
    { u: 0.64, at: 'skamp', light: NIGHT, cam: [[[-40, 1.6, 7], [-40, 1.0, 0], 40], [[-40, 1.55, 6], [-40, 1.0, 0], 38]], act: (c) => {
      c.P('selcuklu', { expr: 'laugh', talk: true }, [-41.6, 0, -0.4]); c.P('selcuklu3', { expr: 'grin', talk: false }, [-38.4, 0, -0.4]); c.P('romanosE', { expr: 'dazed', talk: false, gest: false }, [-37.2, 0, -1.4]);
    }, fx: (c) => fire(c, [-40, 0, 0], 0.7) },
    { u: 0.8, at: 'skamp', light: 'morning', cam: [[[-40, 1.7, 6], [-40, 1.4, 0], 40], [[-40, 1.65, 5], [-40, 1.4, 0], 36]], focus: [-40.8, 1.4, 0], act: (c) => {
      c.P('elci', { expr: c.t < 0.4 ? 'neutral' : 'shock', R: c.t > 0.4 ? 'point' : 'hang', L: c.t > 0.4 ? 'cheek' : 'hang' }, [-40.8, 0, 0]); c.P('romanosE', { expr: 'nervous', talk: false, gest: false }, [-39.1, 0, -0.2]);
    } },
  ],
  sohbet: [
    { u: 0, at: 'otag', light: ROOM, cam: OT(2.9), focus: [0, 1.4, -2.4], act: (c) => {
      c.P('alparslan', { expr: 'stern', L: 'hip', talk: false }, [0, 0, -2.6]); c.P('romanosE', { expr: 'nervous', talk: false, gest: false }, [lerp(2.6, 1.1, E.smooth(c.t)), 0, -0.8]); c.P('selcuklu', { expr: 'stern', army: true }, [3.2, 0, -0.4]);
    } },
    { u: 0.14, at: 'otag', light: ROOM, cam: OTC(0, -2.6, 1.7), focus: [0, 1.6, -2.6], act: (c) => c.P('alparslan', { expr: 'squint', R: 'point', talk: true }, [0, 0, -2.6]) },
    { u: 0.3, at: 'otag', light: ROOM, cam: OTC(1.1, -0.8, 1.6), focus: [1.1, 1.6, -0.8], act: (c) => c.P('romanosE', { expr: 'stubborn', talk: true, R: 'up' }, [1.1, 0, -0.8]) },
    { u: 0.48, at: 'otag', light: ROOM, cam: OTC(0, -2.6, 1.6), focus: [0, 1.6, -2.6], act: (c) => c.P('alparslan', { expr: c.t < 0.4 ? 'squint' : 'smile', L: c.t > 0.4 ? 'up' : 'hip', talk: c.t > 0.4 }, [0, 0, -2.6]) },
    { u: 0.64, at: 'otag', light: ROOM, cam: OT(2.9), focus: [0.5, 1.4, -1.8], act: (c) => {
      c.P('alparslan', { expr: 'smile', R: 'wave', wv: q(c.f * 0.3 % 6.28, 1) }, [-0.4, 0, -2.2]); c.P('romanosE', { expr: c.t < 0.4 ? 'shock' : 'grin', L: c.t < 0.4 ? 'cheek' : 'hang', talk: false }, [1.2, 0, -1.6]);
    } },
    { u: 0.82, at: 'otag', light: ROOM, cam: [[[1.6, 1.4, 3.4], [1.6, 0.9, 0.8], 40], [[1.6, 1.35, 3.0], [1.6, 0.9, 0.8], 38]], focus: [1.6, 1.2, 0.6], act: (c) => {
      c.P('alparslan', { expr: 'laugh', talk: true }, [0.7, 0, 0.3]); c.P('romanos', { expr: 'smile', talk: false }, [2.5, 0, 0.3]);
    } },
  ],
  anlasma: [
    { u: 0, at: 'otag', light: ROOM, cam: [[[0, 1.6, 2.4], [0, 1.4, -1.0], 40], [[0, 1.6, 1.8], [0, 1.4, -1.0], 36]], act: (c) => { c.C('scr', scroll, [0, 0.35, -1.0], { s: 0.9 }); } },
    { u: 0.24, at: 'otag', light: ROOM, cam: OT(2.8), focus: [0, 1.4, -2.2], act: (c) => { c.P('alparslan', { expr: 'smile', R: 'point' }, [-0.9, 0, -2.2]); c.P('romanos', { expr: 'smile', L: 'thumb' }, [0.9, 0, -2.2]); c.P('nizam', { expr: 'smile', talk: false }, [2.6, 0, -2.0]); } },
    { u: 0.5, at: 'skamp', light: 'morning', cam: [[[-20, 2.6, 22], [-26, 1.6, 0], 44], [[-22, 2.5, 19], [-28, 1.6, 0], 42]], act: (c) => {
      rider(c, 'romanos', [-24 - c.t * 10, 0, 0], { flip: true }); for (let i = 0; i < 4; i++) rider(c, ['selcuklu', 'selcuklu2'][i % 2], [-20 - c.t * 10 + i * 2.2, 0, -2 - (i % 2) * 1.5], { flip: true, k: i * 0.3 });
      c.P('alparslan', { expr: 'smile', L: 'wave', wv: q(c.f * 0.3 % 6.28, 1), talk: false }, [-15, 0, 4]);
    } },
    { u: 0.76, at: 'ova', light: 'golden', cam: [[[-70, 6, 50], [-120, 4, 0], 44], [[-74, 5, 44], [-124, 4, 0], 42]], act: (c) => riders(c, 6, -100, -110, -3, 3, { flip: true, dx: () => -c.t * 10 }) },
  ],
  ihanet: [
    { u: 0, at: 'saray', light: ROOMN, cam: SR(2.8), focus: [0, 1.9, -2.8], act: (c) => {
      c.P('imparator', { expr: 'smug', L: 'hip' }, [0, 0.5, -2.8]); c.P('andronikos', { expr: 'smug', R: 'point', talk: true }, [-1.8, 0, -2.0]); c.P('bizans2', { expr: 'smug', talk: false }, [1.8, 0, -2.0]);
    } },
    { u: 0.18, at: 'sehir', light: 'storm', cam: [[[-40, 6, 60], [0, 8, 0], 44], [[-34, 5, 52], [0, 9, 0], 42]], act: (c) => byzArmy(c, 6, -11, -1, 0.4, 1.2, { y: 11, still: true, expr: 'stern' }) },
    { u: 0.36, at: 'ova', light: 'storm', cam: [[[-120, 2.4, 14], [-120, 1.6, 0], 42], [[-120, 2.3, 12], [-120, 1.6, 0], 40]], focus: [-121, 1.5, 0], act: (c) => {
      c.P('romanosE', { expr: 'angry', R: 'up' }, [-121, 0, 0]); byzArmy(c, 6, -126, -115, -3, -1, { expr: 'nervous' });
    } },
    { u: 0.52, at: 'saray', light: ROOMN, cam: OT(2.8), focus: [0, 1.4, -1.6], act: (c) => {
      c.P('romanosE', { expr: 'nervous', talk: false, gest: false, L: 'hang', R: 'hang' }, [0, 0, -1.6]); c.P('bizans', { expr: 'stern', army: true }, [-1.3, 0, -1.8]); c.P('bizans', { expr: 'stern', army: true, seed: 4 }, [1.3, 0, -1.8]);
    } },
    { u: 0.7, at: 'saray', light: { ...ROOMN, hemi: 0.35, sunI: 0.25 }, cam: OTC(0, -1.6, 1.8), focus: [0, 1.6, -1.6], act: (c) => c.P('romanosE', { expr: 'dazed', talk: false, gest: false }, [0, 0, -1.6]) },
    { u: 0.86, at: 'otag', light: ROOM, cam: OTC(0), focus: [0, 1.6, -2.4], act: (c) => c.P('alparslan', { expr: 'nervous', L: 'cheek', talk: c.t > 0.4 }, [0, 0, -2.4]) },
  ],
  alparslanson: [
    { u: 0, at: 'nehir', light: 'morning', cam: [[[40, 4, 30], [0, 1, 0], 44], [[36, 3.6, 26], [0, 1, 0], 42]], act: (c) => { riders(c, 8, -26, -12, -8, 8, { flip: false, dx: () => c.t * 20 }); rider(c, 'alparslan', [-20 + c.t * 20, 0, 0], { flip: false }); } },
    { u: 0.2, at: 'otag', light: ROOMN, cam: OT(2.9), focus: [1.0, 1.4, -1.0], act: (c) => {
      c.P('alparslan', { expr: 'stern', L: 'hip', talk: true }, [-0.6, 0, -2.4]); c.P('yusuf', { expr: 'stubborn', talk: false, gest: false }, [1.0, 0, -1.0]); c.P('selcuklu', { expr: 'stern', army: true }, [2.2, 0, -0.8]);
    } },
    { u: 0.38, at: 'otag', light: ROOMN, cam: OTC(1.0, -1.0, 1.6), focus: [1.0, 1.6, -1.0], act: (c) => c.P('yusuf', { expr: 'angry', R: c.t > 0.5 ? 'up' : 'hang', talk: false, gest: false }, [1.0, 0, -1.0]) },
    { u: 0.52, at: 'otag', light: ROOMN, cam: OT(2.9), focus: [-0.6, 1.4, -2.4], act: (c) => {
      c.P('alparslan', { expr: 'shock', L: 'cheek', talk: false, gest: false }, [-0.6, 0, -2.4]); c.P('selcuklu', { expr: 'shock', R: 'point', march: true }, [lerp(2.6, 1.2, c.t), 0, -1.2]); c.P('selcuklu2', { expr: 'angry', march: true }, [lerp(3.4, 2.0, c.t), 0, -0.6]);
    } },
    { u: 0.68, at: 'ova', light: 'golden', W: { sel: { x: 40, w: 200 } }, cam: [[[116, 3, 46], [130, 13.8, 70], 26], [[118, 3, 48], [130, 14, 70], 24]], focus: [130, 14, 70], act: (c) => { c.P('alparslan', { expr: 'smug', L: 'hip', R: 'thumb' }, [130, 12.6, 70]); } },
    { u: 0.86, at: 'otag', light: { ...ROOMN, hemi: 0.45 }, cam: [[[0, 1.7, 3.4], [0, 1.2, -3.1], 40], [[0, 1.65, 2.6], [0, 1.2, -3.1], 36]] },
  ],
  sonra: [
    { u: 0, at: 'harita', light: 'day', cam: MAP(-2, 0, 30), W: (t) => ({ map: { labels: true, tribes: E.smooth(ramp(t, 0.05, 0.95)), turk: E.smooth(ramp(t, 0.3, 1)) * 0.5 } }) },
    { u: 0.18, at: 'ova', light: 'morning', cam: [[[-10, 2.6, 22], [0, 1.4, 0], 44], [[-6, 2.5, 19], [2, 1.4, 0], 42]], act: (c) => {
      for (let i = 0; i < 3; i++) { const x = 14 - c.t * 10 - i * 6; c.C('ox' + i + q((c.f / 30) % 1, 1), (p) => c.T.oxCard(p, { ph: q((c.f / 30) % 1, 1), seed: i }), [x, 0, -2 + i], { s: 0.9, flip: true }); }
      crowd(c, 8, 4, 16, 1, 4, 0, { dx: () => -c.t * 10, kinds: ['halk', 'halk2', 'kid'], expr: 'grin' }); riders(c, 3, 10, 20, -6, -4, { flip: true, dx: () => -c.t * 10 });
    } },
    { u: 0.36, at: 'harita', light: 'day', cam: MAP(ISTB[0] + 3, ISTB[1] + 1, 14), W: (t) => ({ map: { labels: true, turk: 0.5 + E.smooth(t) * 0.5, iznik: t > 0.2 } }) },
    { u: 0.54, at: 'sehir', light: 'day', cam: [[[-5.4, 13.4, 9], [-5.4, 12.4, 0], 42], [[-5.4, 13.2, 7.4], [-5.4, 12.4, 0], 40]], focus: [-5.4, 12.4, 0.5], act: (c) => {
      c.P('bizans', { expr: 'nervous', talk: true }, [-6.5, 11, 0.6]); c.P('bizans2', { expr: 'shock', L: 'cheek', R: 'point' }, [-4.3, 11, 0.6]);
    } },
    { u: 0.7, at: 'harita', light: 'day', cam: MAP(-8, -2, 26), W: (t) => ({ map: { labels: true, turk: 1, iznik: true, crusade: E.smooth(ramp(t, 0.15, 0.9)) } }) },
    { u: 0.86, at: 'ova', light: 'golden', W: { sel: { x: 60, w: 260 } }, cam: AIR(30) },
  ],
  sonuc: [
    { u: 0, at: 'ova', light: 'golden', W: { sel: { x: 50, cx: -20, r: 90, w: 240, arc: 0.6 } }, cam: [[[-120, 50, 120], [0, 0, 0], 42], [[-100, 40, 100], [0, 0, 0], 42]] },
    { u: 0.18, at: 'otag', light: ROOM, cam: OT(2.8), focus: [0, 1.4, -2.2], act: (c) => { c.P('alparslan', { expr: 'smile', R: 'thumb' }, [-0.8, 0, -2.2]); c.P('romanos', { expr: 'smile', L: 'hip' }, [0.8, 0, -2.2]); } },
    { u: 0.38, at: 'skamp', light: 'golden', cam: OTC(-10.6, 4.3, 1.8), focus: [-10.6, 1.6, 4.3], act: (c) => c.P('alparslanB', { expr: 'smile', L: 'hip' }, [-10.6, 0, 4.3]) },
    { u: 0.56, at: 'harita', light: 'day', cam: MAP(-3, 0, 30), W: { map: { labels: true, turk: 1, iznik: true } } },
    { u: 0.74, at: 'ova', light: 'dusk', W: { sel: { x: 100, w: 200 } }, cam: [[[40, 3, 30], [100, 6, 20], 44], [[44, 3, 28], [100, 6, 20], 42]], act: (c) => { riders(c, 6, 70, 84, 14, 22, { flip: false, dx: () => c.t * 8 }); flag(c, '#2f6a4a', [78 + c.t * 8, 0, 18], 2); } },
  ],
};

// ---------- build the flat shot list ----------
export const SHOTS = [];
for (const s of SECTIONS) {
  const list = P[s.id] || [];
  list.forEach((sh, i) => { const a = atU(s.id, sh.u), b = i + 1 < list.length ? atU(s.id, list[i + 1].u) - 1 : s.b; SHOTS.push({ ...sh, id: s.id + '.' + i, sec: s.id, a, b }); });
}
export const shotAt = (f) => { let lo = 0, hi = SHOTS.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (SHOTS[m].a <= f) lo = m; else hi = m - 1; } return SHOTS[lo]; };
const tOf = (S, f) => clamp((f - S.a) / Math.max(1, S.b - S.a));
const off = (S) => LOC[S.at];
const addv = (o, v) => [o[0] + v[0], o[1] + v[1], o[2] + v[2]];

export const lightFor = (S, f) => {
  const L0 = typeof S.light === 'string' ? LIGHTS[S.light] : S.light || LIGHTS.day;
  const wide = S.cam && Math.hypot(...S.cam[0][0]) > 60;
  return { ...L0, shadowExt: wide ? 90 : 30 };
};

// ---------- world state ----------
const base = (f) => ({ map: { labels: true } });
export const worldAt = (f) => {
  const S = shotAt(f), t = tOf(S, f), W = base(f);
  const w = typeof S.W === 'function' ? S.W(t) : S.W; if (w) Object.assign(W, w);
  return W;
};

// ---------- camera ----------
export const camAt = (f) => {
  const S = shotAt(f), t = tOf(S, f), o = off(S);
  let c;
  if (S.camFn) c = S.camFn(null, t);
  else {
    const [c0, c1] = S.cam, m = S.move ?? (S.act ? 0.12 : 0.3);
    // calm camera: hold near the shot's end framing (usually the closer one) and drift only a little into it
    const k1 = c1, k0 = c1 && m < 1 ? [c1[0].map((v, i) => v + (c0[0][i] - v) * m), c1[1].map((v, i) => v + (c0[1][i] - v) * m), c1[2] + (c0[2] - c1[2]) * m] : c0;
    const K = [{ f: S.a, pos: addv(o, k0[0]), look: addv(o, k0[1]), fov: k0[2] }];
    if (k1) K.push({ f: S.b, pos: addv(o, k1[0]), look: addv(o, k1[1]), fov: k1[2] });
    c = camFromKeys(K, f, { kicks: (S.kicks || []).map((u) => ({ f: S.a + Math.round(u * (S.b - S.a)), a: 0.04 })), creep: 0.0001 });
  }
  c.roll = c.roll || 0;
  // soft fade through black at every section start/end
  const sec = SEC[S.sec], fin = ramp(f, sec.a, sec.a + 10), fout = 1 - ramp(f, sec.b - 8, sec.b);
  c.fade = 1 - Math.min(fin, fout) ;
  c.flash = 0;
  c.shadowAt = c.look;
  return c;
};

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dofAt = (f) => {
  const S = shotAt(f); if (!S.focus) return { focus: 20, cinf: 0 };
  const C = camAt(f); return { focus: dist(C.pos, addv(off(S), S.focus)), cinf: 8 };
};

// ---------- actors / fx ----------
const mkCtx = (S, f, T, out) => {
  const o = off(S), t = tOf(S, f);
  const c = { f, t, T, W: worldAt(f) };
  c.P = (who, opts, pos, extra = {}) => {
    const sd = opts.seed ?? (pos[0] * 7 + pos[2] * 3) | 0, i = idle(f, sd), k = sd * 1.7;
    // living idle: bigger breathing/sway, eyes wander, arms gesture, weight shifts side to side
    const life = { seed: sd, blink: blinkAt(f, sd), bob: q(i.bob * 2.2 + 0.008 * Math.max(0, Math.sin(f * 0.21 + k)), 3), tilt: q(i.tilt * 2.6, 1),
      headTilt: q(opts.headTilt ?? i.headTilt * 2.2, 1), aw: q(f * 0.11 + k, 2), awA: 1 };
    if (opts.look === undefined) life.look = q(0.35 * Math.sin(f * 0.023 + k), 2);
    // the character the shot is about talks: mouth flaps in phrases
    const near = S.focus && Math.hypot(pos[0] - S.focus[0], pos[2] - S.focus[2]) < 1.6;
    if ((near || opts.talk) && opts.talk !== false && !['shock', 'snore', 'laugh'].includes(opts.expr)) {
      const phrase = Math.sin(f * 0.045 + k) > -0.35, m = ['o', 'smile', 'O', 'dash', 'smileWide', 'o'];
      if (phrase) life.mouth = m[Math.floor((f + sd) / 3) % m.length];
    }
    // gestures: arms left free ('hang' or unset) cycle through poses so people talk with their hands
    if (!opts.army && opts.gest !== false) {
      const G = ['point', 'hang', 'up', 'hip', 'wave', 'hang', 'point', 'cheek'], gi = Math.floor((f + sd * 23) / 45);
      if (!opts.R || opts.R === 'hang') life.R = G[gi % G.length];
      if (!opts.L || opts.L === 'hang') life.L = G[(gi + 3) % G.length];
      if (life.R === 'wave' || life.L === 'wave') life.wv = q(f * 0.35 % 6.28, 1);
      life.bob = q(life.bob + 0.02 * Math.max(0, Math.sin(f * 0.14 + k)) ** 4, 3); // little hops on emphasis
    }
    if (opts.march || opts.step) life.step = q(((f * 0.045 + rnd(sd, 9)) % 1), 2);
    const o2 = { ...opts, ...life }; for (const kk of ['L', 'R']) if (opts[kk] && opts[kk] !== 'hang') o2[kk] = opts[kk]; for (const kk of ['expr', 'look', 'headTilt', 'blink', 'seed', 'mouth', 'step', 'wv']) if (opts[kk] !== undefined && !(kk === 'wv' && life.wv !== undefined && opts.wv === undefined)) o2[kk] = opts[kk];
    const sway = 0.05 * Math.sin(f * 0.035 + k);
    out.push({ key: who + JSON.stringify(o2), draw: (p) => T.personFront(p, who, o2), x: o[0] + pos[0] + sway, y: o[1] + pos[1], z: o[2] + pos[2], ...extra });
  };
  c.C = (key, draw, pos, extra = {}) => out.push({ key, draw, x: o[0] + pos[0], y: o[1] + pos[1], z: o[2] + pos[2], ...extra });
  c.FX = (key, draw, pos, s, extra = {}) => out.push({ key, draw, x: o[0] + pos[0], y: o[1] + pos[1], z: o[2] + pos[2], s, blob: false, shadow: false, order: 5, ...extra });
  return c;
};
export const actorsAt = (f, T) => { const S = shotAt(f), out = []; if (S.act) S.act(mkCtx(S, f, T, out)); return out; };
export const fxAt = (f, T) => { const S = shotAt(f), out = []; if (S.fx) S.fx(mkCtx(S, f, T, out)); return out; };

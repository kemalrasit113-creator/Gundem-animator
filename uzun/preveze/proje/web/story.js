// "Preveze 1538: Okulda Anlatılmayan İnanılmaz Detaylar" — long-form (16:9). Data-driven plan: every section of metin.txt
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

const NIGHT = { ...LIGHTS.night, hemi: 1.6, sunI: 1.7, sky: '#4a5a9a', gain: '#e4ecff', lift: '#0c1224', fogFar: 900 };
const GOLD = { ...LIGHTS.golden, waterDeep: '#2f5a84', waterShal: '#5f9ab4' };
const DUSK = { ...LIGHTS.dusk, waterDeep: '#2a4478', waterShal: '#4f7aa6', hemi: 1.1 };
const ROOM = { ...LIGHTS.interior };
const SMOKE = { ...LIGHTS.day, fog: '#d8d4cc', fogNear: 60, fogFar: 520, skyHor: '#e0dcd4' };
const CALM = { ...LIGHTS.day, fog: '#e4ecf0', fogNear: 120, fogFar: 900 };

// ---------- people helpers ----------
const army = (c, n, x0, x1, z0, z1, kinds = ['levent', 'levent2'], opt = {}) => {
  for (let i = 0; i < n; i++) {
    const wf = c.f * (0.012 + rnd(i, 5) * 0.012) + i * 2.3, wx = (opt.still ? 0 : 1.2) * Math.sin(wf), wz = (opt.still ? 0 : 0.5) * Math.sin(wf * 0.7 + 1);
    const x = lerp(x0, x1, rnd(i, 1)) + wx, z = lerp(z0, z1, rnd(i, 2)) + wz, moving = !opt.still && Math.abs(Math.cos(wf)) > 0.25;
    c.P(kinds[i % kinds.length], { army: true, seed: i % 7, march: moving || !!(opt.dx || opt.march), expr: opt.expr || (i % 3 ? 'stern' : 'grin'), L: opt.L || (i % 4 === 0 ? 'up' : 'hang'), R: opt.R }, [x + (opt.dx ? opt.dx(i) : 0), opt.y || 0, z], { flip: Math.cos(wf) < 0 });
  }
};
const crowd = (c, n, x0, x1, z0, z1, y = 0, opt = {}) => army(c, n, x0, x1, z0, z1, opt.kinds || ['halk', 'halk2', 'endulus', 'endulus2'], { y, expr: opt.expr || 'neutral', L: opt.L || 'hang', ...opt });
const rider = (c, who, pos, o = {}) => {
  const ph = q(((c.f * (o.sp || 0.07)) + (o.k || 0)) % 1, 1);
  c.C('rd' + who + ph + (o.col || ''), (p) => c.T.riderCard(p, { who, ph, col: o.col, walk: 1 }), [pos[0], pos[1] + Math.abs(Math.sin(c.f * 0.45)) * 0.12, pos[2]], { s: o.s || 1.7, flip: !!o.flip });
};
const flagC = (c, col, pos, s = 1.6, flip = false) => c.C('fl' + col + q((c.f * 0.15) % 6.283, 1), (p) => c.T.flagCard(p, { col, ph: q((c.f * 0.15) % 6.283, 1) }), pos, { s, flip });
const fire = (c, pos, s = 0.9) => c.FX('fire' + (c.f % 8), (p) => c.T.fxFire(p, c.f * 0.1, 0), pos, s);
const scroll = (p) => { p.poly([[150, 260], [450, 260], [450, 760], [150, 760]], '#f2e6c4', 10); for (let i = 0; i < 9; i++) p.stroke([[190, 330 + i * 45], [410 - (i % 3) * 40, 330 + i * 45]], 5, '#7a5a3a');
  p.ell(300, 690, 44, 44, '#b8322f', 6); p.ell(150, 260, 30, 18, '#c8a060', 8); p.ell(150, 760, 30, 18, '#c8a060', 8); p.ell(450, 260, 30, 18, '#c8a060', 8); p.ell(450, 760, 30, 18, '#c8a060', 8); };
const drum = (p) => { p.ell(300, 520, 170, 60, '#c8a060', 12); p.poly([[130, 520], [470, 520], [450, 760], [150, 760]], '#a8322f', 12); p.ell(300, 760, 150, 50, '#7a2a2a', 10); for (let i = 0; i < 6; i++) p.stroke([[150 + i * 60, 540], [180 + i * 55, 750]], 6, '#f2e6c4'); };

// ---------- shared world states ----------
const OTT_LINE = (z = 140, move = 0, bend = 50) => ({ x: 0, z, w: 420, face: 1, form: 'crescent', bend, cols: 40, move });
const LIG_LINE = (z = 330, scatter = 0) => ({ x: 0, z, w: 560, face: -1, cols: 60, scatter });
const BIG_LINE = (z = 430, scatter = 0) => ({ x: 0, z, w: 520, face: -1, cols: 12, gap: 40, scatter });
const GULF = { x: 0, z: -300, form: 'gulf', cols: 20 };
const BATTLE = (t = 0) => ({ ott: OTT_LINE(150 + t * 40), lig: LIG_LINE(330), big: BIG_LINE(440) });

// camera helpers: [pos, look, fov]
const AIR = (x = 0, z = 200, h = 120) => [[[x - 90, h * 1.15, z + 260], [x, 0, z], 40], [[x - 70, h, z + 220], [x, 0, z], 42]];
const DECK = (lx = -4, h = 5.6, d = 7.6, fov = 40) => [[[lx + 3.4, h + 0.3, d + 1.0], [lx, 3.3, 0], fov + 2], [[lx + 3, h, d], [lx, 3.35, 0], fov]];
const DECKC = (x, y = 2.4, d = 2.6) => [[[x + 0.6, y + 1.7, d + 0.7], [x, y + 1.45, 0], 34], [[x + 0.5, y + 1.65, d], [x, y + 1.5, 0], 30]];
const OT = (z = 2.8, y = 1.6, lx = 0, lz = -2.4, fov = 40) => [[[lx * 0.6, y, z + 0.8], [lx, 1.4, lz], fov + 2], [[lx * 0.6, y, z], [lx, 1.45, lz], fov]];
const OTC = (x, z = -2.4, d = 1.6) => [[[x * 0.8, 1.6, z + d + 0.6], [x, 1.55, z], 34], [[x * 0.85, 1.6, z + d], [x, 1.6, z], 30]];
const MAP = (x = 0, z = 0, h = 30) => [[[x, h * 1.15, z + h * 0.5], [x, 0, z], 40], [[x, h, z + h * 0.42], [x, 0, z], 40]];
const IST = [16.0, -2.9], PRV = [6.6, -0.5], CZR = [-13.6, 2.0], MDL = [12.9, -0.4], VEN = [-3.0, -7.9];
const DK = 2.4;      // standing height on the galley gangway
const KAL = [60, 260];
const onKal = (dx) => [KAL[0] - dx, 7.0, KAL[1]];   // galleon deck (the ship points to -x)

// ---------- the plan ----------
// shot: { u, at: LOC key, light, cam: [[pos, look, fov], [pos, look, fov]], W, act(c), fx(c), focus: [x,y,z] (relative) }
const P = {
  giris: [
    { u: 0, at: 'deniz', light: GOLD, W: { ...BATTLE(), row: 1 }, cam: AIR(0, 230, 110) },
    { u: 0.13, at: 'guverte', light: GOLD, cam: DECK(-5), focus: [-6, DK + 1.4, 0], act: (c) => {
      c.P('barbaros', { expr: 'stern', R: 'point' }, [-6, DK, 0]); c.P('turgut', { expr: 'grin', talk: false }, [-3.6, DK, 0]); c.P('levent', { expr: 'stern', talk: false, gest: false, L: 'up' }, [-1.4, DK, 0]); } },
    { u: 0.27, at: 'deniz', light: GOLD, W: { lig: LIG_LINE(360), big: BIG_LINE(470) }, cam: [[[20, 12, 200], [60, 12, 260], 44], [[26, 11, 206], [60, 12, 260], 42]] },
    { u: 0.41, at: 'konsey', light: ROOM, cam: OT(2.6, 1.6, 0, -1.9), focus: [0, 1.4, -1.9], act: (c) => {
      c.P('doria', { expr: 'smug', R: 'point' }, [0, 0, -1.9]); c.P('papa', { expr: 'smile', talk: false }, [-1.6, 0, -1.9]); c.P('kondulmer', { expr: 'stern', talk: false }, [1.6, 0, -1.9]); } },
    { u: 0.55, at: 'guverte', light: GOLD, cam: DECKC(-2), focus: [-2, DK + 1.5, 0], act: (c) => c.P('oruc', { expr: 'smug', L: 'up' }, [-2, DK, 0]) },
    { u: 0.69, at: 'deniz', light: NIGHT, W: { night: 1, lanternsOff: 1, lig: LIG_LINE(420, 0.6), big: BIG_LINE(520, 0.6) }, cam: [[[-60, 40, 200], [0, 0, 380], 44], [[-50, 36, 210], [0, 0, 390], 42]] },
    { u: 0.84, at: 'harita', light: 'day', cam: MAP(0, 0, 30), W: (t) => ({ map: { labels: true, preveze: true, zafer: E.smooth(ramp(t, 0.2, 0.9)) } }) },
  ],
  kardesler: [
    { u: 0, at: 'midilli', light: 'day', cam: [[[-30, 30, 120], [0, 2, -20], 42], [[-24, 26, 104], [0, 2, -20], 42]] },
    { u: 0.12, at: 'midilli', light: 'day', cam: [[[0, 2.9, -12], [0, 2.4, -22], 40], [[0, 2.85, -13.4], [0, 2.4, -22], 38]], focus: [0, 2.6, -21], act: (c) => {
      c.P('yakup', { expr: 'smile', R: 'point' }, [-2.6, 1.2, -21.5]); c.P('ishak', { expr: 'grin', talk: false }, [-0.9, 1.2, -21]); c.P('ilyas', { expr: 'grin', talk: false }, [0.6, 1.2, -21]); c.P('hizir', { expr: 'smile', talk: false }, [2.0, 1.2, -21]); c.P('oruc', { expr: 'grin', talk: false }, [3.4, 1.2, -21.5]); } },
    { u: 0.27, at: 'midilli', light: GOLD, cam: [[[13, 3.4, 15], [23, 2.4, 6], 42], [[14.5, 3.1, 13.5], [23, 2.4, 6], 38]], focus: [22, 2.4, 6], act: (c) => {
      c.P('oruc', { expr: 'grin', L: 'up' }, [21.2, 1.25, 6]); c.P('hizir', { expr: 'smile' }, [23, 1.25, 7]); } },
    { u: 0.42, at: 'deniz', light: 'day', W: { row: 1 }, cam: [[[-60, 8, 290], [-80, 3, 300], 42], [[-62, 7, 288], [-80, 3, 300], 40]] },
    { u: 0.56, at: 'midilli', light: DUSK, cam: [[[0, 2.9, -12], [0, 2.4, -22], 40], [[0, 2.85, -13], [0, 2.4, -22], 38]], focus: [0, 2.6, -21], act: (c) => {
      c.P('yakup', { expr: 'sad', talk: false }, [-1.4, 1.2, -21.5]); c.P('hizir', { expr: 'sad' }, [0.4, 1.2, -21]); c.P('ishak', { expr: 'sad', talk: false }, [2.1, 1.2, -21.5]); } },
    { u: 0.7, at: 'guverte', light: DUSK, cam: DECK(2), focus: [2, DK + 1.4, 0], act: (c) => { c.P('oruc', { expr: 'dazed', L: 'hang', R: 'hang', gest: false }, [2, 1.9, 1.6]); c.P('venedik', { expr: 'stern', talk: false }, [4, DK, 0]); } },
    { u: 0.85, at: 'midilli', light: DUSK, cam: [[[20, 3.4, 4], [26, 2.4, -2], 40], [[21, 3.3, 3], [26, 2.4, -2], 38]], focus: [24, 2.6, -2], act: (c) => c.P('hizir', { expr: 'stern', R: 'point' }, [24, 1.25, -2]) },
  ],
  oruc: [
    { u: 0, at: 'guverte', light: 'day', cam: DECK(-3), focus: [-3, DK + 1.4, 0], act: (c) => { c.P('oruc', { expr: 'grin', R: 'point' }, [-3, DK, 0]); c.P('levent', { expr: 'grin', talk: false }, [-0.8, DK, 0]); c.P('levent2', { expr: 'stern', talk: false }, [1.2, DK, 0]); } },
    { u: 0.15, at: 'deniz', light: 'day', W: { ott: { x: -60, z: 100, w: 80, face: 1, cols: 6 }, row: 1 }, cam: [[[-120, 20, 160], [-60, 0, 100], 42], [[-110, 18, 150], [-60, 0, 100], 42]] },
    { u: 0.3, at: 'guverte', light: 'day', cam: DECKC(-2), focus: [-2, DK + 1.5, 0], act: (c) => c.P('oruc', { expr: 'smug', L: 'lift' }, [-2, DK, 0]) },
    { u: 0.45, at: 'guverte', light: 'day', cam: DECK(-2, 4.0, 6.4, 36), focus: [-2, DK + 1.4, 0], act: (c) => { c.P('oruc', { expr: 'grin', L: 'up', R: 'point' }, [-2, DK, 0]); c.P('levent', { expr: 'shock', talk: false, gest: false, L: 'cheek', R: 'cheek' }, [0.4, DK, 0]); } },
    { u: 0.6, at: 'harita', light: 'day', cam: MAP(-10, 2, 20), W: (t) => ({ map: { labels: true, andalus: E.smooth(ramp(t, 0.1, 0.8)) } }) },
    { u: 0.76, at: 'cezayir', light: GOLD, cam: [[[62, 5.2, 40], [70, 3.4, 27], 42], [[63, 4.9, 38.5], [70, 3.4, 27], 40]], act: (c) => { crowd(c, 9, 67, 73, 18, 36, 2.7, { kinds: ['endulus', 'endulus2'], expr: 'smile' }); } },
  ],
  cezayir: [
    { u: 0, at: 'cezayir', light: 'day', cam: [[[-40, 40, 150], [0, 10, -40], 42], [[-34, 34, 130], [0, 10, -40], 42]] },
    { u: 0.15, at: 'cezayir', light: 'day', cam: [[[65.4, 4.3, 38.4], [70.2, 3.9, 30], 38], [[65.8, 4.2, 37.2], [70.2, 3.9, 30], 34]], focus: [70, 4.2, 30], act: (c) => { c.P('oruc', { expr: 'stern', R: 'point' }, [69, 2.7, 30]); c.P('hizir', { expr: 'stern', talk: false }, [71.5, 2.7, 30.5]); } },
    { u: 0.3, at: 'deniz', light: DUSK, cam: [[[-100, 10, 330], [-80, 4, 300], 42], [[-98, 9, 326], [-80, 4, 300], 40]] },
    { u: 0.45, at: 'cezayir', light: DUSK, cam: [[[66.4, 4.2, 35.6], [70, 3.9, 30], 36], [[66.8, 4.15, 35], [70, 3.9, 30], 32]], focus: [70, 4.2, 30], act: (c) => c.P('hizir', { expr: 'sad', gest: false }, [70, 2.7, 30]) },
    { u: 0.58, at: 'cezayir', light: 'day', cam: [[[66.4, 4.2, 35.6], [70, 3.9, 30], 36], [[66.8, 4.15, 35], [70, 3.9, 30], 32]], focus: [70, 4.2, 30], act: (c) => c.P('hizir', { expr: 'smug', R: 'point', L: 'hip' }, [70, 2.7, 30]) },
    { u: 0.72, at: 'harita', light: 'day', cam: MAP(-6, 0, 30), W: (t) => ({ map: { labels: true, osm: E.smooth(ramp(t, 0.1, 0.8)) } }) },
    { u: 0.86, at: 'cezayir', light: GOLD, cam: [[[60, 5.4, 42], [70, 3.2, 24], 42], [[61.5, 5, 40], [70, 3.2, 24], 40]], act: (c) => army(c, 12, 67, 73, 10, 40, ['yeniceri', 'yeniceri2'], { y: 2.7, expr: 'grin' }) },
  ],
  kanuni: [
    { u: 0, at: 'saray', light: ROOM, cam: OT(3.2, 1.6, 0, -2.8), focus: [0, 1.4, -2.8], act: (c) => c.P('kanuni', { expr: 'smile', L: 'hip' }, [0, 0, -2.8]) },
    { u: 0.15, at: 'harita', light: 'day', cam: MAP(8, -2, 24), W: { map: { labels: true, osm: 1, rodos: true } } },
    { u: 0.3, at: 'deniz', light: 'day', W: { lig: LIG_LINE(380), big: BIG_LINE(480) }, cam: AIR(0, 400, 90) },
    { u: 0.45, at: 'deniz', light: 'day', W: { doria: [-20, 360, Math.PI / 2] }, cam: [[[-5, 6.2, 363], [-20, 4.4, 360], 40], [[-6, 6, 362], [-20, 4.4, 360], 36]], focus: [-24, 4, 360], act: (c) => {
      c.P('doria', { expr: 'smug', R: 'point' }, [-20, DK, 358.5]); c.P('ispanyol', { expr: 'stern', talk: false }, [-20, DK, 361.5]); } },
    { u: 0.6, at: 'saray', light: ROOM, cam: OTC(0, -2.8), focus: [0, 1.6, -2.8], act: (c) => c.P('kanuni', { expr: 'nervous', R: 'cheek' }, [0, 0, -2.8]) },
    { u: 0.75, at: 'saray', light: ROOM, cam: OT(2.8, 1.6, 0, -2.4), focus: [-0.9, 1.4, -2.6], act: (c) => { c.P('kanuni', { expr: 'smile', R: 'point' }, [-0.9, 0, -2.6]); c.P('ulak', { expr: 'grin', talk: false }, [1.0, 0, -2.0]); } },
    { u: 0.88, at: 'harita', light: 'day', cam: MAP(0, 0, 30), W: (t) => ({ map: { labels: true, osm: 1, toIst: E.smooth(ramp(t, 0.1, 0.9)) } }) },
  ],
  kaptan: [
    { u: 0, at: 'tersane', light: 'day', W: { row: 1 }, cam: [[[-60, 14, 70], [-30, 3, 20], 42], [[-56, 12, 64], [-30, 3, 20], 40]], act: (c) => crowd(c, 18, -40, 10, -12, -4, 1.2, { kinds: ['halk', 'halk2', 'yeniceri', 'yeniceri2'], expr: 'grin', L: 'up' }) },
    { u: 0.15, at: 'saray', light: ROOM, cam: OT(2.8, 1.6, 0, -2.4), focus: [0, 1.4, -2.5], act: (c) => { c.P('kanuni', { expr: 'smile', R: 'point' }, [-1.0, 0, -2.6]); c.P('barbaros', { expr: 'grin', talk: false, L: 'belly' }, [1.0, 0, -2.2]); } },
    { u: 0.32, at: 'saray', light: ROOM, cam: OTC(1.0, -2.2), focus: [1.0, 1.6, -2.2], act: (c) => c.P('barbaros', { expr: 'smug', L: 'hip', R: 'thumb' }, [1.0, 0, -2.2]) },
    { u: 0.48, at: 'tersane', light: 'day', cam: [[[-30, 8, 20], [-15, 5, -30], 42], [[-28, 7, 16], [-15, 5, -30], 40]], act: (c) => { army(c, 10, -24, -6, -14, -8, ['workA', 'workB'], { y: 1.2, expr: 'grin' }); } },
    { u: 0.64, at: 'tersane', light: 'day', cam: [[[0, 3.2, 4], [0, 2.8, -8], 40], [[0, 3.1, 2.8], [0, 2.8, -8], 38]], focus: [0, 2.8, -8], act: (c) => { c.P('barbaros', { expr: 'grin', R: 'point' }, [-0.4, 1.2, -8]); c.P('workA', { expr: 'grin', talk: false }, [-2.4, 1.2, -8.6]); c.P('workB', { expr: 'smile', talk: false }, [1.8, 1.2, -8.4]); } },
    { u: 0.8, at: 'tersane', light: GOLD, cam: [[[0, 3.0, 2.6], [0, 2.6, -8], 42], [[0, 3.0, 1.6], [0, 2.6, -8], 40]], focus: [0, 2.6, -8], act: (c) => {
      [['turgut', -3.3], ['salih', -1.1], ['barbaros', 1.1], ['seydi', 3.3]].forEach(([k, x], i) => c.P(k, { expr: i === 2 ? 'smug' : 'grin', talk: i === 2, L: i === 2 ? 'hip' : 'hang' }, [x, 1.2, -8])); } },
  ],
  kadirga: [
    { u: 0, at: 'guverte', light: 'day', W: { row: 1 }, cam: [[[-34, 20, 44], [0, 2, 0], 42], [[-30, 17, 38], [0, 2, 0], 40]] },
    { u: 0.16, at: 'guverte', light: 'day', W: { row: 1.2 }, cam: [[[9, 6.4, 11], [2, 1.4, 2.4], 42], [[8.4, 6, 10.2], [2, 1.4, 2.4], 40]] },
    { u: 0.32, at: 'guverte', light: 'day', W: { row: 1 }, cam: DECK(-1, 4.4, 8.6, 42), act: (c) => { c.P('levent', { expr: 'grin', R: 'point' }, [-1, DK, 0]); c.C('drum', drum, [1.6, DK, 0.6], { s: 0.9 }); c.P('levent2', { expr: 'stern', talk: false, L: 'up', R: 'up' }, [2.6, DK, 0]); } },
    { u: 0.5, at: 'guverte', light: 'day', cam: [[[22, 5, 7], [15, 3, 0], 40], [[21, 4.6, 6], [15, 3, 0], 38]], focus: [14, 3.2, 0], act: (c) => c.P('levent', { expr: 'grin', L: 'point' }, [13.8, 2.2, 0.4]) },
    { u: 0.66, at: 'deniz', light: 'day', W: { kalyon: [60, 260, Math.PI] }, cam: [[[30, 10, 300], [60, 12, 260], 44], [[34, 9.5, 296], [60, 12, 260], 42]] },
    { u: 0.83, at: 'deniz', light: CALM, W: { kalyon: [60, 260, Math.PI], row: 0 }, cam: [[[100, 6, 320], [60, 14, 260], 44], [[96, 6, 316], [60, 14, 260], 42]] },
  ],
  ittifak: [
    { u: 0, at: 'konsey', light: ROOM, cam: OT(2.8, 1.6, 0, -1.9), focus: [0, 1.4, -1.9], act: (c) => { c.P('papa', { expr: 'stern', R: 'point' }, [0, 0, -1.9]); c.P('sarlken', { expr: 'smug', talk: false }, [-1.7, 0, -1.9]); c.P('kondulmer', { expr: 'stern', talk: false }, [1.7, 0, -1.9]); } },
    { u: 0.16, at: 'konsey', light: ROOM, cam: OTC(0, -1.9), focus: [0, 1.6, -1.9], act: (c) => c.P('papa', { expr: 'angry', R: 'point', L: 'up' }, [0, 0, -1.9]) },
    { u: 0.32, at: 'harita', light: 'day', cam: MAP(-2, -1, 28), W: (t) => ({ map: { labels: true, osm: 1, preveze: true, liga: E.smooth(ramp(t, 0.1, 0.9)) } }) },
    { u: 0.5, at: 'deniz', light: 'day', W: { lig: LIG_LINE(360), big: BIG_LINE(460) }, cam: [[[-200, 60, 560], [0, 0, 400], 42], [[-170, 50, 530], [0, 0, 400], 42]] },
    { u: 0.68, at: 'deniz', light: 'day', W: { ott: { x: 0, z: 160, w: 260, face: 1, cols: 30 }, lig: LIG_LINE(360), big: BIG_LINE(460) }, cam: [[[0, 160, 160], [0, 0, 280], 40], [[0, 150, 170], [0, 0, 280], 40]] },
    { u: 0.84, at: 'guverte', light: 'day', cam: DECK(-4), focus: [-4.6, DK + 1.4, 0], act: (c) => { c.P('barbaros', { expr: 'smug', L: 'hip' }, [-4.6, DK, 0]); c.P('seydi', { expr: 'nervous', talk: false }, [-2.4, DK, 0]); } },
  ],
  doria: [
    { u: 0, at: 'deniz', light: 'day', W: { doria: [-20, 360, Math.PI / 2] }, cam: [[[-5, 6.2, 363], [-20, 4.4, 360], 40], [[-6, 6, 362], [-20, 4.4, 360], 36]], focus: [-20, 4, 360], act: (c) => c.P('doria', { expr: 'stern', L: 'hip' }, [-20, DK, 358.5]) },
    { u: 0.2, at: 'konsey', light: ROOM, cam: OT(2.8, 1.6, 0, -1.9), focus: [0, 1.4, -1.9], act: (c) => { c.P('kondulmer', { expr: 'angry', R: 'point' }, [-1.0, 0, -1.9]); c.P('doria', { expr: 'angry', R: 'point' }, [1.0, 0, -1.9], { flip: true }); } },
    { u: 0.4, at: 'konsey', light: ROOM, cam: OTC(-1.0, -1.9), focus: [-1.0, 1.6, -1.9], act: (c) => c.P('kondulmer', { expr: 'angry', L: 'up' }, [-1.0, 0, -1.9]) },
    { u: 0.55, at: 'konsey', light: ROOM, cam: OTC(1.0, -1.9), focus: [1.0, 1.6, -1.9], act: (c) => c.P('doria', { expr: 'smug', L: 'hip', R: 'thumb' }, [1.0, 0, -1.9]) },
    { u: 0.72, at: 'konsey', light: ROOM, cam: OT(3.0, 1.6, 0, -1.9), focus: [0, 1.4, -1.9], act: (c) => { c.P('sarlken', { expr: 'nervous', R: 'cheek' }, [-1.6, 0, -1.9]); c.P('papa', { expr: 'sad', talk: false }, [0, 0, -1.9]); c.P('kondulmer', { expr: 'angry', talk: false }, [1.6, 0, -1.9]); } },
    { u: 0.87, at: 'harita', light: 'day', cam: MAP(0, -3, 22), W: { map: { labels: true, osm: 1, liga: 1 } } },
  ],
  preveze: [
    { u: 0, at: 'harita', light: 'day', cam: MAP(8, -1, 22), W: (t) => ({ map: { labels: true, osm: 1, preveze: true, toPrev: E.smooth(ramp(t, 0.05, 0.9)) } }) },
    { u: 0.18, at: 'deniz', light: 'day', W: { ott: GULF, lig: LIG_LINE(330), big: BIG_LINE(440) }, cam: [[[-120, 220, 160], [0, 0, -120], 40], [[-100, 200, 140], [0, 0, -120], 40]] },
    { u: 0.34, at: 'deniz', light: 'day', W: { ott: GULF }, cam: [[[-20, 26, -150], [-46, 12, -226], 42], [[-18, 22, -160], [-46, 12, -226], 42]] },
    { u: 0.5, at: 'korfez', light: 'day', W: { ott: GULF, row: 0 }, cam: [[[-60, 14, 20], [0, 2, -10], 42], [[-56, 12, 16], [0, 2, -10], 40]] },
    { u: 0.66, at: 'deniz', light: 'day', W: { ott: GULF, lig: LIG_LINE(300), big: BIG_LINE(410) }, cam: [[[-30, 16, 200], [0, 6, 340], 44], [[-26, 14, 196], [0, 6, 340], 42]] },
    { u: 0.82, at: 'guverte', light: GOLD, cam: DECK(-4), focus: [-4.4, DK + 1.4, 0], act: (c) => { c.P('barbaros', { expr: 'smug', R: 'point' }, [-4.4, DK, 0]); c.P('turgut', { expr: 'nervous', talk: false }, [-2.2, DK, 0]); } },
  ],
  aktion: [
    { u: 0, at: 'deniz', light: 'day', W: { ott: GULF }, cam: [[[34, 6.8, -190], [44, 4.4, -206], 40], [[36, 6.4, -193], [44, 4.4, -206], 38]], focus: [44, 4.2, -206], act: (c) => {
      c.P('turgut', { expr: 'grin', R: 'point' }, [42, 3.3, -206]); c.P('barbaros', { expr: 'stern', talk: false, L: 'hip' }, [45, 3.3, -206.5]); c.P('salih', { expr: 'nervous', talk: false }, [47.6, 3.3, -206]); } },
    { u: 0.18, at: 'deniz', light: 'day', cam: [[[34, 6.8, -190], [44, 4.4, -206], 38], [[35, 6.6, -192], [44, 4.4, -206], 36]], focus: [45, 4.2, -206.5], act: (c) => { c.P('barbaros', { expr: 'smug', R: 'point', L: 'hip' }, [45, 3.3, -206.5]); c.P('turgut', { expr: 'grin', talk: false }, [42, 3.3, -206]); } },
    { u: 0.34, at: 'deniz', light: 'day', cam: [[[56, 9, -186], [40, 3, -205], 42], [[54, 8, -188], [40, 3, -205], 40]], act: (c) => army(c, 14, 28, 52, -204, -196, ['yeniceri', 'yeniceri2', 'levent'], { y: 1.4, expr: 'grin' }) },
    { u: 0.5, at: 'deniz', light: SMOKE, W: { smoke: { x: -46, z: -208, w: 50, d: 20, s: 0.7 } }, cam: [[[-20, 8, -176], [-46, 6, -210], 42], [[-22, 7, -178], [-46, 6, -210], 40]], act: (c) => army(c, 10, -56, -36, -200, -194, ['ispanyol', 'venedik'], { y: 1.4, expr: 'shock', dx: () => c.t * 6 }) },
    { u: 0.66, at: 'deniz', light: NIGHT, W: { night: 1, doria: [-20, 360, Math.PI / 2] }, cam: [[[-5, 6.2, 363], [-20, 4.4, 360], 40], [[-6, 6, 362], [-20, 4.4, 360], 36]], focus: [-20, 4, 360], act: (c) => { c.P('doria', { expr: 'nervous', R: 'cheek' }, [-20, DK, 358.5]); c.P('ispanyol', { expr: 'stern', talk: false }, [-20, DK, 361.5]); } },
    { u: 0.83, at: 'deniz', light: NIGHT, W: { night: 1, ott: GULF }, cam: [[[34, 6.8, -190], [44, 4.4, -206], 38], [[35, 6.6, -192], [44, 4.4, -206], 36]], focus: [45, 4.2, -206.5], act: (c) => { c.P('barbaros', { expr: 'smug', L: 'hip', R: 'thumb' }, [45, 3.3, -206.5]); fire(c, [49, 3.3, -203], 0.8); } },
  ],
  sabah: [
    { u: 0, at: 'deniz', light: GOLD, W: (t) => ({ ott: { x: 0, z: -200 + t * 160, w: 30, face: 1, cols: 3, gap: 30 }, row: 1 }), cam: [[[-60, 50, -40], [0, 0, -180], 42], [[-50, 44, -50], [0, 0, -170], 42]] },
    { u: 0.18, at: 'guverte', light: GOLD, W: { row: 1.2 }, cam: DECK(-5, 4.2, 7.2), focus: [-5.6, DK + 1.4, 0], act: (c) => { c.P('barbaros', { expr: 'angry', R: 'point', L: 'up' }, [-5.6, DK, 0]); c.P('levent', { expr: 'grin', talk: false, L: 'up' }, [-3.2, DK, 0]); } },
    { u: 0.34, at: 'deniz', light: GOLD, W: (t) => ({ ott: { ...OTT_LINE(100 + t * 30), form: 'crescent', bend: 30 + t * 40 }, row: 1 }), cam: [[[0, 260, 40], [0, 0, 110], 40], [[0, 240, 50], [0, 0, 110], 40]] },
    { u: 0.52, at: 'guverte', light: GOLD, W: { row: 1.2 }, cam: DECKC(-3.4), focus: [-3.4, DK + 1.5, 0], act: (c) => c.P('turgut', { expr: 'angry', R: 'point' }, [-3.4, DK, 0]) },
    { u: 0.66, at: 'guverte', light: GOLD, W: { row: 1.3 }, cam: [[[4, 3.4, 7], [0, 1.6, 2], 40], [[3.6, 3.2, 6.4], [0, 1.6, 2], 38]], act: (c) => { c.C('drum', drum, [-1, DK, 0.5], { s: 0.9 }); c.P('levent2', { expr: 'angry', L: 'up', R: 'up', talk: false }, [0.2, DK, 0]); } },
    { u: 0.82, at: 'deniz', light: GOLD, W: { ...BATTLE(0.5), row: 1 }, cam: AIR(0, 220, 120) },
  ],
  kalyon: [
    { u: 0, at: 'deniz', light: 'day', W: { kalyon: [60, 260, Math.PI], row: 0 }, cam: [[[20, 8, 296], [60, 14, 260], 46], [[24, 7.6, 292], [60, 14, 260], 44]] },
    { u: 0.15, at: 'deniz', light: 'day', W: { kalyon: [60, 260, Math.PI] }, cam: [[[52, 10.4, 271], [57, 8.6, 260], 40], [[53, 10.2, 270], [57, 8.6, 260], 38]], focus: [57, 8.4, 260], act: (c) => { c.P('kondulmer', { expr: 'smug', L: 'hip', R: 'point' }, onKal(3)); c.P('venedik', { expr: 'stern', talk: false }, onKal(5.4)); c.P('venedik', { expr: 'grin', talk: false, seed: 4 }, onKal(0.6)); } },
    { u: 0.3, at: 'deniz', light: SMOKE, W: { kalyon: [60, 260, Math.PI], smoke: { x: 60, z: 258, w: 40, d: 14, s: 0.8, speed: 1.3 } }, cam: [[[0, 12, 230], [60, 8, 260], 44], [[6, 11, 234], [60, 8, 260], 42]] },
    { u: 0.46, at: 'deniz', light: SMOKE, W: { kalyon: [60, 260, Math.PI], ott: { x: 60, z: 218, w: 140, face: 1, cols: 10, form: 'crescent', bend: 30 }, smoke: { x: 60, z: 250, w: 80, d: 40, s: 0.9 }, row: 1 }, cam: [[[60, 150, 140], [60, 0, 250], 40], [[60, 140, 150], [60, 0, 250], 40]] },
    { u: 0.62, at: 'guverte', light: SMOKE, W: { smoke: { x: 30, z: 120, w: 30, d: 10, s: 0.5 }, row: 1 }, cam: DECK(-4), focus: [-4.4, DK + 1.4, 0], act: (c) => { c.P('barbaros', { expr: 'angry', R: 'point' }, [-4.4, DK, 0]); c.P('salih', { expr: 'shock', talk: false, gest: false, L: 'cheek', R: 'cheek' }, [-2.0, DK, 0]); } },
    { u: 0.78, at: 'deniz', light: SMOKE, W: { kalyon: [60, 260, Math.PI], smoke: { x: 64, z: 250, w: 30, d: 8, s: 0.45 } }, cam: [[[52, 10.4, 271], [57, 8.6, 260], 40], [[53, 10.2, 270], [57, 8.6, 260], 38]], focus: [57, 8.4, 260], act: (c) => { c.P('kondulmer', { expr: 'angry', R: 'point', L: 'up' }, onKal(3)); c.P('venedik', { expr: 'shock', talk: false }, onKal(5.4)); } },
  ],
  ruzgar: [
    { u: 0, at: 'deniz', light: CALM, W: { lig: LIG_LINE(360), big: BIG_LINE(460), row: 0 }, cam: [[[-90, 20, 290], [0, 8, 420], 44], [[-84, 18, 294], [0, 8, 420], 42]] },
    { u: 0.18, at: 'deniz', light: CALM, W: { kalyon: [60, 260, Math.PI] }, cam: [[[86, 18, 236], [60, 22, 260], 42], [[84, 17, 238], [60, 22, 260], 40]] },
    { u: 0.34, at: 'deniz', light: 'day', W: (t) => ({ ott: { ...OTT_LINE(160 + t * 60), bend: 60 }, lig: LIG_LINE(360, 0.25), big: BIG_LINE(460), row: 1.4 }), cam: AIR(0, 260, 120) },
    { u: 0.52, at: 'guverte', light: 'day', W: { row: 1.5 }, cam: [[[-20, 6, 18], [4, 2, 0], 44], [[-16, 5, 15], [4, 2, 0], 42]] },
    { u: 0.68, at: 'guverte', light: 'day', W: { row: 1.2 }, cam: DECKC(-4.4), focus: [-4.4, DK + 1.5, 0], act: (c) => c.P('barbaros', { expr: 'smug', R: 'point', L: 'hip' }, [-4.4, DK, 0]) },
    { u: 0.84, at: 'deniz', light: 'day', W: { doria: [-20, 400, Math.PI / 2] }, cam: [[[-5, 6.2, 403], [-20, 4.4, 400], 40], [[-6, 6, 402], [-20, 4.4, 400], 36]], focus: [-20, 4, 400], act: (c) => { c.P('doria', { expr: 'nervous', L: 'hip' }, [-20, DK, 398.5]); c.P('ispanyol', { expr: 'shock', talk: false }, [-20, DK, 401.5]); } },
  ],
  kacis: [
    { u: 0, at: 'deniz', light: DUSK, W: { ott: OTT_LINE(240, 0, 70), lig: LIG_LINE(420, 0.5), big: BIG_LINE(520, 0.4), smoke: { x: 0, z: 330, w: 400, d: 80, s: 1 } }, cam: AIR(0, 320, 130) },
    { u: 0.17, at: 'guverte', light: DUSK, cam: DECK(-4, 4.2, 7.8, 42), focus: [-4.4, DK + 1.4, 0], act: (c) => { c.P('barbaros', { expr: 'laugh', L: 'up', R: 'up' }, [-4.4, DK, 0]); c.P('turgut', { expr: 'grin', L: 'up', talk: false }, [-2.0, DK, 0]); c.P('levent', { expr: 'grin', L: 'up', talk: false }, [0.2, DK, 0]); } },
    { u: 0.34, at: 'deniz', light: DUSK, W: { lig: { ...LIG_LINE(330), show: 6 }, kalyon: [60, 280, Math.PI - 0.3] }, cam: [[[20, 30, 180], [40, 0, 300], 42], [[24, 26, 186], [40, 0, 300], 40]] },
    { u: 0.5, at: 'deniz', light: NIGHT, W: { night: 1, doria: [-20, 400, Math.PI / 2] }, cam: [[[-5, 6.2, 403], [-20, 4.4, 400], 40], [[-6, 6, 402], [-20, 4.4, 400], 36]], focus: [-20, 4, 400], act: (c) => { c.P('doria', { expr: 'nervous', R: 'point' }, [-20, DK, 398.5]); } },
    { u: 0.64, at: 'deniz', light: NIGHT, W: (t) => ({ night: 1, lanternsOff: 1, lig: { ...LIG_LINE(420 + t * 120, 0.5) }, big: BIG_LINE(520 + t * 120, 0.5), doria: [-20, 420 + t * 100, Math.PI / 2] }), cam: [[[-80, 40, 260], [0, 0, 440], 44], [[-70, 36, 270], [0, 0, 450], 42]] },
    { u: 0.82, at: 'deniz', light: GOLD, W: { ott: OTT_LINE(200, 0, 60), doria: [-2000, 0] }, cam: [[[0, 30, 120], [0, 0, 500], 42], [[0, 28, 130], [0, 0, 500], 42]] },
  ],
  mektup: [
    { u: 0, at: 'guverte', light: 'day', cam: DECKC(-4.4), focus: [-4.4, DK + 1.5, 0], act: (c) => { c.P('barbaros', { expr: 'smile', R: 'point' }, [-4.4, DK, 0]); c.C('scroll', scroll, [-3.4, DK + 0.6, 0.6], { s: 0.6 }); } },
    { u: 0.2, at: 'tersane', light: 'day', cam: [[[-20, 3.4, 10], [-4, 2.6, -6], 42], [[-18, 3.2, 9], [-4, 2.6, -6], 40]], act: (c) => rider(c, 'ulak', [-14 + c.t * 22, 1.2, -6], { col: '#3a2a22' }) },
    { u: 0.38, at: 'saray', light: ROOM, cam: OT(2.8, 1.6, 0, -2.4), focus: [-0.9, 1.4, -2.6], act: (c) => { c.P('kanuni', { expr: 'grin', L: 'up' }, [-0.9, 0, -2.6]); c.P('ulak', { expr: 'grin', talk: false }, [1.0, 0, -2.0]); c.C('scroll', scroll, [1.5, 1.1, -1.9], { s: 0.45 }); } },
    { u: 0.56, at: 'saray', light: ROOM, cam: OTC(-0.9, -2.6), focus: [-0.9, 1.6, -2.6], act: (c) => c.P('kanuni', { expr: 'laugh', L: 'up', R: 'up' }, [-0.9, 0, -2.6]) },
    { u: 0.72, at: 'tersane', light: GOLD, W: { row: 1 }, cam: [[[-60, 14, 70], [-30, 3, 20], 42], [[-56, 12, 64], [-30, 3, 20], 40]], act: (c) => crowd(c, 20, -42, 12, -12, -4, 1.2, { kinds: ['halk', 'halk2', 'levent', 'yeniceri'], expr: 'grin', L: 'up', R: 'up' }) },
    { u: 0.86, at: 'tersane', light: GOLD, cam: [[[-2, 3.1, 2.4], [-2, 2.7, -8], 40], [[-2, 3.0, 1.6], [-2, 2.7, -8], 38]], focus: [-2, 2.7, -8], act: (c) => { c.P('barbaros', { expr: 'grin', L: 'up' }, [-2.6, 1.2, -8]); crowd(c, 8, -7, 3, -11, -9.5, 1.2, { expr: 'grin', L: 'up' }); } },
  ],
  sonra: [
    { u: 0, at: 'harita', light: 'day', cam: MAP(0, 0, 32), W: (t) => ({ map: { labels: true, osm: 1, zafer: E.smooth(ramp(t, 0.1, 0.8)) } }) },
    { u: 0.16, at: 'konsey', light: ROOM, cam: OT(2.8, 1.6, 0, -1.9), focus: [0, 1.4, -1.9], act: (c) => { c.P('kondulmer', { expr: 'sad', R: 'cheek' }, [-0.9, 0, -1.9]); c.P('venedik', { expr: 'sad', talk: false }, [0.9, 0, -1.9]); } },
    { u: 0.32, at: 'guverte', light: GOLD, cam: DECKC(-4.4), focus: [-4.4, DK + 1.5, 0], act: (c) => c.P('barbaros', { expr: 'smile', L: 'hip' }, [-4.4, DK, 0]) },
    { u: 0.48, at: 'turbe', light: 'day', cam: [[[30, 10, 30], [0, 6, -26], 42], [[26, 9, 26], [0, 6, -26], 40]] },
    { u: 0.64, at: 'turbe', light: 'day', W: (t) => ({ navyX: -140 + t * 120 }), cam: [[[40, 6, -6], [0, 6, 70], 44], [[36, 6, -4], [0, 6, 70], 42]] },
    { u: 0.82, at: 'turbe', light: GOLD, W: (t) => ({ navyX: -20 + t * 60 }), cam: [[[-10, 3.4, -2], [0, 5, 70], 42], [[-9, 3.3, -1], [0, 5, 70], 40]], act: (c) => army(c, 6, -4, 4, -4, -2, ['halk', 'halk2', 'civA', 'civB'], { y: 1.2, expr: 'smile', L: 'up' }) },
  ],
  sonuc: [
    { u: 0, at: 'deniz', light: GOLD, W: { ott: OTT_LINE(160, 0, 60) }, cam: AIR(0, 160, 100) },
    { u: 0.16, at: 'guverte', light: GOLD, cam: DECK(-3, 4.2, 8.4, 42), focus: [-3, DK + 1.4, 0], act: (c) => {
      [['seydi', -6.4], ['salih', -4.4], ['barbaros', -2.4], ['turgut', -0.4]].forEach(([k, x], i) => c.P(k, { expr: i === 2 ? 'smile' : 'grin', talk: i === 2, L: i === 2 ? 'hip' : 'hang' }, [x, DK, 0])); } },
    { u: 0.34, at: 'harita', light: 'day', cam: MAP(6.6, -0.5, 16), W: { map: { labels: true, osm: 1, preveze: true } } },
    { u: 0.5, at: 'guverte', light: GOLD, cam: DECKC(-2.4), focus: [-2.4, DK + 1.5, 0], act: (c) => c.P('barbaros', { expr: 'smile', R: 'point' }, [-2.4, DK, 0]) },
    { u: 0.66, at: 'turbe', light: GOLD, cam: [[[30, 10, 30], [0, 6, -26], 42], [[26, 9, 26], [0, 6, -26], 40]] },
    { u: 0.82, at: 'guverte', light: DUSK, cam: DECK(-3, 4.2, 8.2, 42), focus: [-2.4, DK + 1.4, 0], act: (c) => {
      c.P('barbaros', { expr: 'grin', L: 'up', R: 'point' }, [-2.4, DK, 0]); c.P('turgut', { expr: 'grin', L: 'up', talk: false }, [-0.4, DK, 0]); c.P('levent', { expr: 'grin', L: 'up', talk: false }, [1.6, DK, 0]); } },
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

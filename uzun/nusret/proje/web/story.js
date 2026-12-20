// "Çanakkale 18 Mart 1915: Nusret" — long-form (16:9). Data-driven plan: every section of metin.txt
// gets a list of shots; a shot starts at fraction u of its section. Section frame ranges come from timing.js.
import { LIGHTS, blendLight } from './lights.js';
import { M as E, ramp, lerp, clamp, camFromKeys, idle, blinkAt, q } from './motion.js';
import { SECTIONS, TOTAL as TT } from './timing.js';
import { LOC, MINES } from './world.js';
export { LIGHTS };
export const FPS = 30, TOTAL = TT;

const rnd = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const SEC = Object.fromEntries(SECTIONS.map((s) => [s.id, s]));
const atU = (id, u) => SEC[id].a + Math.round(u * (SEC[id].b - SEC[id].a + 1));

const DAY = { ...LIGHTS.day, fog: '#d4e2ee', fogNear: 120, fogFar: 1300 };
const MORN = { ...LIGHTS.morning, fogNear: 120, fogFar: 1200 };
const NIGHT = { ...LIGHTS.night, hemi: 1.5, sunI: 1.5, sky: '#4a5a9a', gain: '#e4ecff', lift: '#0c1224', fogNear: 80, fogFar: 1100 };
const GOLD = { ...LIGHTS.golden, waterDeep: '#2f5a84', waterShal: '#5f9ab4', fogFar: 1200 };
const DUSK = { ...LIGHTS.dusk, waterDeep: '#2a4478', waterShal: '#4f7aa6', hemi: 1.1, fogFar: 1100 };
const ROOM = { ...LIGHTS.interior };
const SMOKE = { ...LIGHTS.day, fog: '#d8d0c4', fogNear: 60, fogFar: 700, skyHor: '#e0d8cc', sat: 1.0 };
const UWL = { ...LIGHTS.day, fog: '#2f86a8', fogNear: 10, fogFar: 190, hemi: 1.5, sunI: 1.3, sky: '#8ac8e0', ground: '#2a5a6a', gain: '#dff6ff', sat: 1.0, vig: 0.36, lamps: 0 };

// ---------- props ----------
const shell = (p) => { p.poly([[150, 300], [400, 300], [400, 372], [150, 372]], '#8a8a86', 10); p.poly([[400, 300], [470, 336], [400, 372]], '#7a7a76', 10);
  p.poly([[128, 296], [158, 296], [158, 376], [128, 376]], '#c8a050', 10); p.stroke([[200, 312], [360, 312]], 6, '#b0b0aa'); };
const shellBack = (p) => { p.poly([[70, 300], [450, 300], [450, 384], [70, 384]], '#8a8a86', 10); p.poly([[450, 300], [540, 342], [450, 384]], '#7a7a76', 10);
  p.poly([[44, 294], [76, 294], [76, 390], [44, 390]], '#c8a050', 10); p.stroke([[110, 316], [420, 316]], 7, '#b0b0aa'); };
const fire = (c, pos, s = 0.9) => c.FX('fire' + (c.f % 8), (p) => c.T.fxFire(p, c.f * 0.1, 0), pos, s);
const splash = (c, pos, s = 1.2, per = 40) => { const t = (c.f % per) / per; c.FX('spl' + q(t, 2), (p) => c.T.fxSplash(p, t), pos, s); };
const army = (c, n, x0, x1, z0, z1, kinds, opt = {}) => {
  for (let i = 0; i < n; i++) {
    const wf = c.f * (0.012 + rnd(i, 5) * 0.012) + i * 2.3, wx = (opt.still ? 0 : 0.8) * Math.sin(wf);
    const x = lerp(x0, x1, rnd(i, 1)) + wx, z = lerp(z0, z1, rnd(i, 2)), moving = !opt.still && Math.abs(Math.cos(wf)) > 0.25;
    c.P(kinds[i % kinds.length], { army: true, seed: i % 7, march: moving, expr: opt.expr || (i % 3 ? 'smile' : 'grin'), L: opt.L || (i % 4 === 0 ? 'up' : 'hang'), R: opt.R }, [x, opt.y || 0, z], { flip: Math.cos(wf) < 0 });
  }
};

// ---------- shared world states (absolute world coordinates; bogaz is at the origin) ----------
const UKL = (x = -300, z = 0, o = {}) => ({ x, z, cols: 4, dz: 52, dx: 0, rx: -150, ...o });
const FRL = (x = -760, z = 0, o = {}) => ({ x, z, cols: 3, dz: 64, dx: 0, rx: -150, ...o });
const TRL = (x = -100, z = 0, o = {}) => ({ x, z, cols: 5, dz: 34, dx: 6, rx: -30, s: 1, ...o });
const NSA = (k = 1) => { const n = LOC.nusret[0]; return [[n - 520, 16, 120, -2.2, 0.35 * k, 0.012, -0.03], [n + 480, 16, 160, 2.4, 0.3 * k, 0.01, -0.03], [n - 200, 14, -330, 0.4, 0.4 * k, 0.009, -0.04]]; };
const SEARCH = (k = 1) => [[-780, 14, -30, -Math.PI / 2, 0.45 * k, 0.011, -0.03], [-820, 14, 70, -Math.PI / 2 + 0.2, 0.4 * k, 0.009, -0.025], [320, 6, -168, Math.PI - 0.5, 0.5 * k, 0.008, -0.03], [300, 6, 168, 0.5, 0.45 * k, 0.01, -0.03]];
const NUSPATH = (t) => [lerp(220, -150, t), lerp(-120, -178, t), Math.PI];   // narrows → Erenköy bay, hugging the Asian shore
const LAY = (t) => [lerp(-176, -344, t), -188, Math.PI];

// camera helpers: [pos, look, fov]
const MAP = (x = 0, z = 0, h = 30) => [[[x, h * 1.15, z + h * 0.5], [x, 0, z], 40], [[x, h, z + h * 0.42], [x, 0, z], 40]];
const DKN = 2.4;                                                                 // Nusret deck height
const NDECK = (lx = -2, h = 3.8, d = 6.6, fov = 40) => [[[lx + 1.8, h + 0.2, d * 0.72 + 0.7], [lx, 3.5, 0], fov + 2], [[lx + 1.5, h - 0.1, d * 0.72], [lx, 3.55, 0], fov]];
const NDC = (x, z = 0, d = 2.6) => [[[x + 0.6, DKN + 1.7, z + d + 0.7], [x, DKN + 1.45, z], 34], [[x + 0.5, DKN + 1.65, z + d], [x, DKN + 1.5, z], 30]];
const OT = (z = 2.8, y = 1.6, lx = 0, lz = -2.4, fov = 40) => [[[lx * 0.6, y, z + 0.8], [lx, 1.4, lz], fov + 2], [[lx * 0.6, y, z], [lx, 1.45, lz], fov]];
const OTC = (x, z = -2.4, d = 1.6) => [[[x * 0.8, 1.6, z + d + 0.6], [x, 1.55, z], 34], [[x * 0.85, 1.6, z + d], [x, 1.6, z], 30]];
// Mecidiye battery (relative): ground 1.2, gun at [2, 1.2, 4] pointing +z, shells at [-7, 1.5, -2], parapet z=10
const G = 1.2;
const FORT = (lx = 0, h = 3.2, fov = 42) => [[[lx - 1.2, h + 0.3, -5.2], [lx, 2.6, 4], fov + 2], [[lx - 0.9, h, -4.4], [lx, 2.6, 4], fov]];
const FORTC = (x, z = 2, d = 3) => [[[x - 0.5, G + 1.75, z - d - 0.7], [x, G + 1.45, z], 34], [[x - 0.4, G + 1.7, z - d], [x, G + 1.5, z], 30]];
// QE bridge (absolute): ship at [-200, 0, 0] → bridge roof at x = -182.4, y = 14.4
const QE = [-200, 0, 0], BR = [-182.4, 14.4, 0];
const BRC = (dx = 0, d = 3.2) => [[[BR[0] + dx + 0.8, BR[1] + 1.8, d + 0.8], [BR[0] + dx, BR[1] + 1.4, 0], 36], [[BR[0] + dx + 0.6, BR[1] + 1.7, d], [BR[0] + dx, BR[1] + 1.45, 0], 32]];

// ---------- the plan ----------
// shot: { u, at: LOC key, light, cam: [[pos, look, fov], [pos, look, fov]], W, act(c), fx(c), focus: [x,y,z] (relative), kicks }
const SH = -0.3;
const seyitCarry = (c, x, z, expr = 'angry') => { c.P('seyit', { expr, L: 'lift', R: 'lift', gest: false, step: true, talk: false }, [x, G, z]); c.C('shellB', shellBack, [x, G + SH, z - 0.05], { s: 1.0 }); };
const P = {
  giris: [
    { u: 0, at: 'bogaz', light: MORN, W: (t) => ({ uk: UKL(-420 + t * 60), fr: FRL(-880 + t * 60) }), cam: [[[-980, 200, -280], [-300, 0, 20], 44], [[-940, 180, -250], [-260, 0, 20], 42]] },
    { u: 0.13, at: 'bogaz', light: MORN, W: { hb: { qe: [QE[0], 0, 0] }, uk: { ...UKL(-420), show: 0 } }, cam: [[[-120, 7, 70], [-200, 13, 0], 46], [[-128, 6.5, 64], [-200, 13, 0], 44]] },
    { u: 0.27, at: 'mecidiye', light: DAY, cam: FORT(1), focus: [-1.6, G + 1.4, 1.6], act: (c) => { c.P('topcu', { expr: 'stern', R: 'point' }, [-1.6, G, 1.6]); c.P('topcu2', { expr: 'nervous', talk: false }, [3.4, G, 1.4]); } },
    { u: 0.4, at: 'nusret', light: DAY, cam: [[[18, 6, 46], [0, 3, 0], 40], [[14, 5.4, 40], [0, 3, 0], 38]] },
    { u: 0.54, at: 'bogaz', light: NIGHT, W: (t) => ({ night: 1, nus: NUSPATH(0.2 + t * 0.2), search: SEARCH() }), cam: [[[130, 9, -84], [120, 3, -136], 42], [[122, 8.4, -88], [110, 3, -138], 40]] },
    { u: 0.69, at: 'bogaz', light: DUSK, W: (t) => ({ uk: UKL(-200 - t * 80, 0, { rot: Math.PI, rx: 150 }), smoke: { x: -200, z: 0, w: 400, d: 200, s: 1.2, y: 4 } }), cam: [[[200, 70, 260], [-260, 0, 0], 44], [[180, 64, 240], [-280, 0, 0], 42]] },
    { u: 0.84, at: 'mecidiye', light: GOLD, W: { smoke: { x: 1000, z: 70, w: 200, d: 40, s: 0.8 } }, cam: FORT(-2, 3.0, 44), focus: [-2.4, G + 1.4, 0.6], act: (c) => seyitCarry(c, -4 + c.t * 3, 0.6) },
  ],
  bogaz: [
    { u: 0, at: 'harita', light: 'day', cam: MAP(0, 0, 30), W: { map: { tabya: false } } },
    { u: 0.14, at: 'harita', light: 'day', cam: MAP(-13.3, 3.3, 9), W: { map: { tabya: false } } },
    { u: 0.28, at: 'bogaz', light: DAY, cam: [[[-200, 260, -460], [260, 0, 0], 42], [[-150, 240, -420], [280, 0, 0], 42]] },
    { u: 0.42, at: 'harita', light: 'day', cam: MAP(2, -1, 26), W: (t) => ({ map: { rota: E.smooth(ramp(t, 0.05, 0.6)), rus: E.smooth(ramp(t, 0.6, 0.95)) } }) },
    { u: 0.57, at: 'londra', light: ROOM, cam: OT(2.8, 1.6, -0.4, -2.4), focus: [-0.4, 1.4, -2.4], act: (c) => c.P('churchill', { expr: 'smug', R: 'point', L: 'hip' }, [-0.4, 0, -2.4]) },
    { u: 0.72, at: 'londra', light: ROOM, cam: OTC(-0.4, -2.4), focus: [-0.4, 1.6, -2.4], act: (c) => c.P('churchill', { expr: 'grin', R: 'thumb' }, [-0.4, 0, -2.4]) },
    { u: 0.86, at: 'bogaz', light: DAY, W: (t) => ({ uk: UKL(-700 + t * 80), fr: FRL(-1150 + t * 80) }), cam: [[[-980, 120, 180], [-600, 0, 0], 42], [[-960, 110, 170], [-580, 0, 0], 42]] },
  ],
  tabyalar: [
    { u: 0, at: 'bogaz', light: DAY, cam: [[[296, 9, -128], [320, 3, -170], 42], [[300, 8, -134], [320, 3, -170], 40]] },
    { u: 0.14, at: 'mecidiye', light: DAY, cam: [[[2.4, 3.4, -1.6], [6, 2.4, 5], 40], [[2.8, 3.2, -1.0], [6, 2.4, 5], 38]] },
    { u: 0.27, at: 'mecidiye', light: DAY, cam: FORTC(-7.0, 1.2, 2.8), focus: [-7.0, G + 1.4, 1.2], act: (c) => c.P('topcu2', { expr: 'nervous', R: 'point', L: 'cheek' }, [-7.0, G, 1.2]) },
    { u: 0.41, at: 'sualti', light: UWL, W: { uw: 1, uwMines: 26 }, cam: [[[-96, -8, 16], [-50, -5, 0], 44], [[-92, -7.6, 14], [-46, -5, 0], 42]] },
    { u: 0.55, at: 'karargah', light: ROOM, cam: OT(2.8, 1.6, 0, -2.1), focus: [0, 1.4, -2.1], act: (c) => { c.P('cevat', { expr: 'stern', R: 'point' }, [0, 0, -2.1]); c.P('hakki', { expr: 'smile', talk: false }, [-1.7, 0, -2.0]); c.P('nazmi', { expr: 'stern', talk: false }, [1.7, 0, -2.0]); } },
    { u: 0.7, at: 'karargah', light: ROOM, cam: OTC(0, -2.1), focus: [0, 1.6, -2.1], act: (c) => c.P('cevat', { expr: 'smile', L: 'hip' }, [0, 0, -2.1]) },
    { u: 0.85, at: 'bogaz', light: GOLD, cam: [[[-60, 3.3, -164.2], [-60, 2.8, -158], 40], [[-60, 3.25, -163.6], [-60, 2.8, -158], 38]], focus: [-60, 2.8, -159], act: (c) => { c.P('hakki', { expr: 'smile', R: 'point' }, [-61, 1.4, -159]); c.P('nazmi', { expr: 'stern', talk: false }, [-59, 1.4, -159.4]); } },
  ],
  donanma: [
    { u: 0, at: 'bogaz', light: DAY, W: (t) => ({ uk: UKL(-640 + t * 50), fr: FRL(-1100 + t * 50) }), cam: [[[-540, 30, 120], [-700, 6, 0], 44], [[-548, 28, 112], [-700, 6, 0], 42]] },
    { u: 0.15, at: 'bogaz', light: DAY, W: { hb: { qe: [QE[0], 0, 0] } }, cam: [[[-260, 9, 64], [-200, 14, 0], 46], [[-252, 8, 58], [-200, 14, 0], 44]] },
    { u: 0.3, at: 'bogaz', light: DAY, W: (t) => ({ uk: UKL(-520 + t * 40), fr: FRL(-980 + t * 40) }), cam: [[[-760, 220, -10], [-560, 0, 0], 42], [[-740, 210, -8], [-540, 0, 0], 42]] },
    { u: 0.44, at: 'bogaz', light: DAY, W: (t) => ({ trawl: TRL(-60 + t * 8) }), cam: [[[-20, 5, 60], [-60, 2, 0], 42], [[-24, 4.6, 56], [-60, 2, 0], 40]] },
    { u: 0.58, at: 'bogaz', light: DAY, W: (t) => ({ trawl: TRL(-40 + t * 3), splash: { x: -30, z: 0, w: 90, d: 120 } }), cam: [[[-120, 20, 90], [-40, 2, 0], 42], [[-112, 18, 84], [-40, 2, 0], 40]] },
    { u: 0.72, at: 'harita', light: 'day', cam: MAP(-12, 3, 12), W: (t) => ({ map: { tabya: true, mayin: true, rota: E.smooth(ramp(t, 0.1, 0.6)) * 0.4 } }) },
    { u: 0.86, at: 'bogaz', light: DAY, W: (t) => ({ trawl: TRL(-40 - t * 30, 0, { rot: Math.PI, rx: 30 }), splash: { x: -30, z: 0, w: 120, d: 120 } }), cam: [[[30, 12, 40], [-60, 2, 0], 42], [[26, 11, 36], [-60, 2, 0], 40]] },
  ],
  subat: [
    { u: 0, at: 'bogaz', light: DAY, W: { uk: UKL(-980, 30, { show: 8 }), smoke: { x: -700, z: -175, w: 60, d: 20, s: 1 } }, cam: [[[-640, 30, -110], [-760, 6, -80], 44], [[-646, 28, -114], [-760, 6, -80], 42]] },
    { u: 0.18, at: 'bogaz', light: NIGHT, W: (t) => ({ night: 1, trawl: TRL(-60 + t * 10), search: SEARCH(1.2), funnels: false }), cam: [[[-160, 40, 160], [0, 0, -40], 42], [[-150, 36, 150], [0, 0, -40], 40]] },
    { u: 0.36, at: 'mecidiye', light: NIGHT, W: { night: 1 }, cam: FORT(1.4, 3.2, 44), focus: [-1.2, G + 1.4, 1.6], act: (c) => { c.P('topcu', { expr: 'angry', R: 'point' }, [-1.2, G, 1.6]); c.P('topcu2', { expr: 'stern', talk: false, L: 'up' }, [3.4, G, 1.4]); if (c.f % 50 < 8) fire(c, [6, G + 2.4, 13.4], 1.3); } },
    { u: 0.52, at: 'bogaz', light: NIGHT, W: (t) => ({ night: 1, trawl: TRL(-30 + t * 4), splash: { x: -20, z: 0, w: 80, d: 100 }, search: SEARCH(0.8), funnels: false }), cam: [[[-60, 7, 70], [-30, 2, 0], 42], [[-64, 6.4, 64], [-30, 2, 0], 40]] },
    { u: 0.7, at: 'harita', light: 'day', cam: MAP(-15, 6, 8), W: (t) => ({ map: { tabya: true, erenkoy: true, donus: E.smooth(ramp(t, 0.1, 0.8)) } }) },
    { u: 0.85, at: 'bogaz', light: DAY, W: (t) => ({ uk: UKL(-260, -80, { cols: 3, dz: 40, rx: 0, show: 3, rot: Math.PI * (0.2 + t * 0.6), rj: 0.4 }) }), cam: [[[-120, 220, 120], [-260, 0, -100], 42], [[-130, 210, 112], [-260, 0, -100], 42]] },
  ],
  nusret: [
    { u: 0, at: 'nusret', light: DAY, cam: [[[4, 5, 44], [0, 3, 0], 40], [[3, 4.6, 38], [0, 3, 0], 38]] },
    { u: 0.15, at: 'bogaz', light: DAY, W: { hb: { qe: [-200, -30, 0] }, nus: [-200, 30, 0] }, cam: [[[-160, 14, 110], [-200, 6, 0], 44], [[-164, 13, 104], [-200, 6, 0], 42]] },
    { u: 0.3, at: 'nusret', light: DAY, cam: NDECK(-2), focus: [-2.4, DKN + 1.4, 0], act: (c) => { c.P('hakki', { expr: 'smile', R: 'point' }, [-2.4, DKN, 0]); c.P('denizci', { expr: 'grin', talk: false }, [-0.4, DKN, 0.6]); } },
    { u: 0.45, at: 'nusret', light: DAY, cam: [[[-6, 4.4, 4.8], [-11, 2.8, 0], 40], [[-6.6, 4.1, 4.2], [-11, 2.8, 0], 38]] },
    { u: 0.6, at: 'nusret', light: DAY, cam: NDECK(-3, 3.8, 6.4), focus: [-3.4, DKN + 1.4, 0], act: (c) => { c.P('denizci2', { expr: 'smile', R: 'point' }, [-4, DKN, 1.2]); c.P('denizci', { expr: 'grin', talk: false, L: 'up' }, [-2, DKN, 0.4]); } },
    { u: 0.75, at: 'nusret', light: DUSK, W: { night: 0 }, cam: [[[-40, 8, 30], [0, 3, 0], 40], [[-34, 7, 28], [0, 3, 0], 38]] },
    { u: 0.88, at: 'nusret', light: DUSK, cam: NDECK(-2, 4.0, 7), focus: [-2, DKN + 1.4, 0], act: (c) => { [['denizci', -3.6], ['hakki', -1.8], ['denizci2', 0]].forEach(([k, x], i) => c.P(k, { expr: i === 1 ? 'smile' : 'grin', talk: i === 1 }, [x, DKN, 0.3])); } },
  ],
  hakki: [
    { u: 0, at: 'bogaz', light: DAY, W: (t) => ({ uk: UKL(-260, -90, { cols: 3, dz: 40, rx: 0, show: 3, rot: Math.PI * (0.3 + t * 0.5), rj: 0.4 }) }), cam: [[[-120, 26, 40], [-260, 6, -100], 44], [[-126, 24, 34], [-260, 6, -100], 42]] },
    { u: 0.15, at: 'karargah', light: ROOM, cam: OT(2.8, 1.6, 0, -2.1), focus: [-1.0, 1.4, -2.1], act: (c) => { c.P('nazmi', { expr: 'stern', R: 'point' }, [-1.0, 0, -2.1]); c.P('hakki', { expr: 'smile', talk: false }, [1.0, 0, -2.0]); } },
    { u: 0.3, at: 'harita', light: 'day', cam: MAP(-15, 6, 7), W: (t) => ({ map: { tabya: true, erenkoy: true, donus: 1, nusret: E.smooth(ramp(t, 0.3, 0.9)) } }) },
    { u: 0.48, at: 'karargah', light: ROOM, cam: OTC(1.0, -2.0), focus: [1.0, 1.6, -2.0], act: (c) => c.P('hakki', { expr: 'stern', L: 'hip', R: 'point' }, [1.0, 0, -2.0]) },
    { u: 0.64, at: 'nusret', light: GOLD, cam: NDECK(-2.2), focus: [-2.6, DKN + 1.4, 0], act: (c) => { c.P('hakki', { expr: 'stern', R: 'point' }, [-2.6, DKN, 0]); c.P('denizci', { expr: 'stern', talk: false }, [-0.6, DKN, 0.6]); c.P('denizci2', { expr: 'nervous', talk: false }, [-4.4, DKN, 0.8]); } },
    { u: 0.8, at: 'nusret', light: DUSK, cam: NDECK(-2.2, 3.8, 6.8), focus: [-1.4, DKN + 1.4, 0], act: (c) => { c.P('nazmi', { expr: 'smile', R: 'thumb' }, [-1.4, DKN, 0]); c.P('hakki', { expr: 'smile', talk: false, L: 'hip' }, [-3.2, DKN, 0.2]); } },
  ],
  gece: [
    { u: 0, at: 'bogaz', light: NIGHT, W: (t) => ({ night: 1, nus: NUSPATH(t * 0.25), search: SEARCH(), funnels: false }), cam: [[[178, 9, -80], [196, 3, -127], 44], [[182, 8.4, -84], [192, 3, -127], 42]] },
    { u: 0.16, at: 'nusret', light: NIGHT, W: { night: 1, search: NSA() }, cam: NDECK(-2), focus: [-2.4, DKN + 1.4, 0], act: (c) => { c.P('hakki', { expr: 'nervous', R: 'cheek' }, [-2.4, DKN, 0]); c.P('denizci', { expr: 'nervous', talk: false }, [-0.4, DKN, 0.6]); } },
    { u: 0.32, at: 'bogaz', light: NIGHT, W: (t) => ({ night: 1, nus: NUSPATH(0.35 + t * 0.15), search: [[-60, 14, 90, Math.PI * 0.9, 0.5, 0.02, -0.04], ...SEARCH().slice(0, 2)], funnels: false }), cam: [[[20, 6, -80], [60, 3, -130], 42], [[14, 5.6, -84], [52, 3, -131], 40]] },
    { u: 0.5, at: 'nusret', light: NIGHT, W: { night: 1, search: NSA(1.6) }, cam: NDECK(-2.6, 3.6, 6.2), focus: [-2.4, DKN + 1.4, 0.4], act: (c) => { c.P('denizci2', { expr: 'shock', talk: false, gest: false, L: 'cheek', R: 'cheek' }, [-2.4, DKN, 0.4]); c.P('denizci', { expr: 'nervous', talk: false }, [-4.2, DKN, 0.8]); } },
    { u: 0.66, at: 'nusret', light: NIGHT, W: { night: 1, search: NSA() }, cam: NDC(-2.4), focus: [-2.4, DKN + 1.5, 0], act: (c) => c.P('hakki', { expr: 'stern', L: 'cheek' }, [-2.4, DKN, 0]) },
    { u: 0.82, at: 'bogaz', light: NIGHT, W: (t) => ({ night: 1, nus: NUSPATH(0.55 + t * 0.45), search: SEARCH(), funnels: false }), cam: [[[-60, 140, 60], [-40, 0, -150], 42], [[-70, 130, 52], [-60, 0, -160], 42]] },
  ],
  mayinlar: [
    { u: 0, at: 'nusret', light: NIGHT, W: (t) => ({ night: 1, deckMines: 26 - Math.floor(t * 8), search: NSA(0.5) }), cam: [[[-8, 4.4, 5.6], [-13, 2.8, 0], 40], [[-8.6, 4.2, 5.0], [-13, 2.8, 0], 38]], act: (c) => { c.P('denizci', { expr: 'stern', L: 'reach', R: 'reach', gest: false, talk: false }, [-13.8, DKN, 1.9]); c.P('denizci2', { expr: 'stern', L: 'reach', gest: false, talk: false }, [-11.6, DKN, 2.2]); splash(c, [-17.4, 0, 2.6], 1.4, 34); } },
    { u: 0.14, at: 'bogaz', light: NIGHT, W: (t) => ({ night: 1, nus: LAY(t), nusMines: 26 - Math.floor(t * 26), mines: 26, minesX: LAY(t)[0] + 14, search: SEARCH(0.7), funnels: false }), cam: [[[-236, 16, -146], [-262, 1, -190], 42], [[-240, 14, -150], [-266, 1, -190], 40]] },
    { u: 0.3, at: 'harita', light: 'day', cam: MAP(-15.3, 6, 5), W: (t) => ({ map: { tabya: true, erenkoy: true, donus: 1, nusret: E.smooth(ramp(t, 0.05, 0.8)) } }) },
    { u: 0.44, at: 'sualti', light: UWL, W: { uw: 1 }, cam: [[[-94, -7, 14], [-50, -5, 0], 44], [[-90, -6.8, 12], [-46, -5, 0], 42]] },
    { u: 0.57, at: 'bogaz', light: NIGHT, W: (t) => ({ night: 1, nus: [lerp(-300, -120, t), -186, 0], nusMines: 0, mines: 26, search: SEARCH(0.6), funnels: false }), cam: [[[-180, 10, -150], [-220, 3, -190], 42], [[-186, 9, -154], [-220, 3, -190], 40]] },
    { u: 0.71, at: 'bogaz', light: DAY, W: (t) => ({ trawl: TRL(-200 + t * 20, -60, { cols: 3 }) }), cam: [[[-300, 18, -150], [-210, 2, -60], 42], [[-296, 16, -146], [-210, 2, -60], 40]] },
    { u: 0.85, at: 'sualti', light: UWL, W: { uw: 1 }, cam: [[[14, -10, 18], [-10, -5, 0], 44], [[11, -9.6, 16], [-13, -5, 0], 42]] },
  ],
  sabah: [
    { u: 0, at: 'bogaz', light: MORN, W: (t) => ({ uk: UKL(-520 + t * 80) }), cam: [[[-700, 60, -170], [-500, 6, 0], 44], [[-690, 54, -164], [-480, 6, 0], 42]] },
    { u: 0.14, at: 'bogaz', light: MORN, W: (t) => ({ uk: UKL(-420 + t * 60), fr: FRL(-860 + t * 60) }), cam: [[[-1000, 200, 250], [-420, 0, 0], 42], [[-960, 180, 230], [-400, 0, 0], 42]] },
    { u: 0.28, at: 'bogaz', light: SMOKE, W: { smoke: { x: 340, z: -180, w: 160, d: 20, s: 0.9, speed: 1.3 }, splash: { x: 330, z: -145, w: 200, d: 16 } }, cam: [[[250, 16, -80], [320, 4, -168], 44], [[258, 14, -88], [320, 4, -168], 42]] },
    { u: 0.42, at: 'bogaz', light: MORN, W: (t) => ({ uk: UKL(-300 + t * 40), fr: FRL(-700 + t * 50), smoke: { x: 300, z: 0, w: 300, d: 320, s: 1.4, y: 3 } }), cam: [[[-900, 26, 60], [-600, 10, 0], 44], [[-890, 24, 54], [-590, 10, 0], 42]] },
    { u: 0.56, at: 'bogaz', light: MORN, W: { hb: { qe: [QE[0], 0, 0] }, smoke: { x: -140, z: 0, w: 30, d: 20, s: 0.8, y: 8 } }, cam: BRC(0, 3.6), focus: [BR[0], BR[1] + 1.4, 0], act: (c) => { c.P('derobeck', { expr: 'smug', R: 'point' }, [BR[0], BR[1], 0]); c.P('ingiliz', { expr: 'stern', talk: false }, [BR[0] - 1.8, BR[1], 0.4]); } },
    { u: 0.71, at: 'bogaz', light: MORN, W: { hb: { qe: [QE[0], 0, 0] } }, cam: [[[BR[0] + 0.5, BR[1] + 1.7, 2.6], [BR[0], BR[1] + 1.5, 0], 32], [[BR[0] + 0.4, BR[1] + 1.65, 2.2], [BR[0], BR[1] + 1.5, 0], 30]], focus: [BR[0], BR[1] + 1.5, 0], act: (c) => c.P('derobeck', { expr: 'grin', L: 'hip', R: 'thumb' }, [BR[0], BR[1], 0]) },
    { u: 0.85, at: 'bogaz', light: SMOKE, W: (t) => ({ uk: UKL(-200 + t * 30), fr: FRL(-600 + t * 30), smoke: { x: 340, z: 0, w: 260, d: 340, s: 1.6, y: 3 }, splash: { x: -150, z: 0, w: 300, d: 200, s: 1.2 } }), cam: [[[200, 60, 250], [-200, 0, 0], 44], [[190, 56, 240], [-210, 0, 0], 42]] },
  ],
  saldiri: [
    { u: 0, at: 'mecidiye', light: SMOKE, W: { smoke: { x: 1000, z: 50, w: 120, d: 30, s: 0.9, speed: 1.4 } }, cam: FORT(1.4, 3.4, 44), focus: [-1.0, G + 1.4, 1.4], act: (c) => { c.P('topcu', { expr: 'angry', R: 'point' }, [-1.0, G, 1.4]); c.P('topcu2', { expr: 'angry', talk: false, L: 'up' }, [3.4, G, 1.4]); if (c.f % 60 < 8) fire(c, [6, G + 2.4, 13.4], 1.3); } },
    { u: 0.16, at: 'mecidiye', light: SMOKE, W: { smoke: { x: 1000, z: 50, w: 120, d: 30, s: 0.9 } }, cam: FORT(-1, 3.2, 42), focus: [0.4, G + 1.4, 1.6], act: (c) => { c.P('topcu', { expr: 'dazed', L: 'cheek', gest: false, talk: false }, [-3.4, G, 2.2]); c.P('topcu2', { expr: 'angry', R: 'point' }, [0.4, G, 1.6]); c.P('seyit', { expr: 'stern', talk: false, L: 'up' }, [2.4, G, 1.2]); } },
    { u: 0.32, at: 'mecidiye', light: SMOKE, cam: FORTC(-7.6, 1.6, 2.6), focus: [-7.6, G + 1.4, 1.6], act: (c) => c.P('topcu2', { expr: 'stern', R: 'reach', gest: false }, [-7.6, G, 1.6]) },
    { u: 0.48, at: 'bogaz', light: SMOKE, W: (t) => ({ uk: UKL(-160 + t * 20), fr: FRL(-560 + t * 20), splash: { x: -200, z: 0, w: 360, d: 200, s: 1.3 }, smoke: { x: 320, z: 0, w: 300, d: 340, s: 1.4, y: 3 } }), cam: [[[-60, 12, 120], [-200, 10, 0], 44], [[-66, 11, 114], [-210, 10, 0], 42]] },
    { u: 0.64, at: 'harita', light: 'day', cam: MAP(-15, 6, 8), W: { map: { tabya: true, erenkoy: true, donus: 1 } } },
    { u: 0.8, at: 'bogaz', light: DAY, W: (t) => ({ fr: FRL(-240, -60, { cols: 3, dz: 46, rx: 0, rot: Math.PI * (0.3 + t * 0.5), rj: 0.3 }) }), cam: [[[-100, 160, 100], [-250, 0, -80], 42], [[-110, 150, 94], [-260, 0, -80], 42]] },
  ],
  bouvet: [
    { u: 0, at: 'bogaz', light: DAY, W: (t) => ({ hb: { bouvet: [-250 + t * 6, -150, Math.PI * (0.55 + t * 0.35)] } }), cam: [[[-180, 14, -60], [-250, 8, -150], 44], [[-186, 13, -66], [-250, 8, -150], 42]] },
    { u: 0.12, at: 'bogaz', light: DAY, W: (t) => ({ hb: { bouvet: [-244, -150, Math.PI * 0.9, ramp(t, 0.5, 1) * 0.15] }, boom: [-236, -138, ramp(t, 0.15, 1)] }), cam: [[[-170, 16, -70], [-248, 8, -150], 44], [[-176, 15, -74], [-248, 8, -150], 44]], kicks: [0.15] },
    { u: 0.26, at: 'bogaz', light: SMOKE, W: (t) => ({ hb: { bouvet: [-244, -150, Math.PI * 0.9, 0.15 + E.smooth(t) * 0.85, 1] }, smoke: { x: -244, z: -150, w: 40, d: 20, s: 1.2, y: 4 } }), cam: [[[-160, 10, -84], [-244, 4, -150], 44], [[-166, 9, -88], [-244, 4, -150], 42]] },
    { u: 0.42, at: 'sualti', light: UWL, W: (t) => ({ uw: 1, uwHull: [-40 + t * 20, 0, 6] }), cam: [[[-90, -18, 40], [-30, -4, 0], 46], [[-86, -17, 36], [-28, -4, 0], 44]] },
    { u: 0.56, at: 'bogaz', light: SMOKE, W: { hb: { qe: [QE[0], 0, 0] } }, cam: BRC(0, 3.4), focus: [BR[0], BR[1] + 1.4, 0], act: (c) => { c.P('derobeck', { expr: 'shock', talk: false, gest: false, L: 'cheek', R: 'cheek' }, [BR[0], BR[1], 0]); c.P('ingiliz', { expr: 'shock', talk: false }, [BR[0] - 1.8, BR[1], 0.4]); } },
    { u: 0.7, at: 'bogaz', light: SMOKE, W: { hb: { qe: [QE[0], 0, 0] } }, cam: BRC(-0.6, 3.8), focus: [BR[0] - 0.6, BR[1] + 1.4, 0], act: (c) => { c.P('derobeck', { expr: 'nervous', R: 'point' }, [BR[0] - 0.6, BR[1], 0]); c.P('ingiliz2', { expr: 'nervous', talk: false }, [BR[0] + 1.2, BR[1], 0.3]); } },
    { u: 0.85, at: 'sualti', light: UWL, W: { uw: 1, uwMines: 25 }, cam: [[[40, -10, 26], [0, -5, 0], 44], [[36, -9.6, 22], [-4, -5, 0], 42]] },
  ],
  panik: [
    { u: 0, at: 'bogaz', light: SMOKE, W: (t) => ({ hb: { infl: [-200, -110, Math.PI * 0.85, ramp(t, 0.3, 1) * 0.1] }, boom: [-192, -98, ramp(t, 0.1, 1)] }), cam: [[[-110, 16, -20], [-200, 8, -110], 44], [[-116, 15, -24], [-200, 8, -110], 44]], kicks: [0.1] },
    { u: 0.16, at: 'bogaz', light: SMOKE, W: (t) => ({ hb: { irr: [-280, -120, Math.PI * 0.8 + t * 0.2, 0.1 + t * 0.2, -1] }, boom: t < 0.6 ? [-270, -108, ramp(t, 0, 0.6)] : null, smoke: { x: -280, z: -120, w: 40, d: 20, s: 1, y: 6 } }), cam: [[[-190, 12, -40], [-280, 6, -120], 44], [[-196, 11, -44], [-280, 6, -120], 42]], kicks: [0.05] },
    { u: 0.32, at: 'bogaz', light: SMOKE, W: (t) => ({ hb: { irr: [-280, -120, Math.PI, 0.32, -1], ocean: [-200 - t * 40, -60, Math.PI * 1.1] }, boom: t > 0.6 ? [-230, -50, ramp(t, 0.6, 1)] : null, smoke: { x: -280, z: -120, w: 40, d: 20, s: 1, y: 6 } }), cam: [[[-120, 30, 40], [-250, 4, -90], 44], [[-128, 28, 34], [-256, 4, -90], 42]], kicks: [0.62] },
    { u: 0.48, at: 'bogaz', light: DUSK, W: { hb: { irr: [-280, -120, Math.PI, 0.6, -1], ocean: [-240, -60, Math.PI * 1.1, 0.45, 1] }, smoke: { x: -260, z: -90, w: 90, d: 60, s: 1.2, y: 4 } }, cam: [[[-150, 10, 20], [-260, 4, -90], 44], [[-156, 9, 16], [-260, 4, -90], 42]] },
    { u: 0.64, at: 'bogaz', light: SMOKE, W: { hb: { qe: [QE[0], 0, 0] } }, cam: BRC(0, 3.4), focus: [BR[0], BR[1] + 1.4, 0], act: (c) => { c.P('derobeck', { expr: 'shock', R: 'point', L: 'up' }, [BR[0], BR[1], 0]); c.P('ingiliz', { expr: 'nervous', talk: false, L: 'cheek' }, [BR[0] + 1.6, BR[1], 0.4]); c.P('ingiliz2', { expr: 'shock', talk: false }, [BR[0] - 1.8, BR[1], 0.3]); } },
    { u: 0.8, at: 'bogaz', light: DUSK, W: (t) => ({ uk: UKL(-260 - t * 60, -20, { rot: Math.PI, rx: 140, rj: 0.6, jit: 40, show: 9 }), fr: FRL(-500 - t * 60, 10, { rot: Math.PI, rx: 140, rj: 0.6, jit: 40, show: 4 }), smoke: { x: -260, z: -90, w: 200, d: 100, s: 1.3, y: 4 } }), cam: [[[-60, 180, 200], [-360, 0, -40], 42], [[-70, 170, 190], [-370, 0, -40], 42]] },
  ],
  seyit: [
    { u: 0, at: 'mecidiye', light: SMOKE, W: { smoke: { x: 1000, z: 60, w: 140, d: 30, s: 1, speed: 1.4 }, splash: { x: 1000, z: 90, w: 160, d: 40, s: 1.3 } }, cam: [[[-30, 16, -40], [0, 2, 6], 42], [[-26, 14, -36], [0, 2, 6], 40]] },
    { u: 0.16, at: 'mecidiye', light: SMOKE, cam: [[[-6.4, 3.0, -3.4], [-9.6, 2.8, 2.2], 40], [[-6.8, 2.9, -2.8], [-9.6, 2.8, 2.2], 38]], act: (c) => c.P('topcu', { expr: 'shock', R: 'point', gest: false }, [-8.2, G, 0.2]) },
    { u: 0.32, at: 'mecidiye', light: SMOKE, cam: FORTC(-7.8, 1.6, 2.8), focus: [-7.8, G + 1.4, 1.6], act: (c) => { c.P('topcu2', { expr: 'nervous', L: 'reach', R: 'reach', gest: false, talk: false }, [-7.8, G, 1.6]); } },
    { u: 0.48, at: 'mecidiye', light: SMOKE, cam: FORTC(-5.6, 0.6, 2.4), focus: [-5.6, G + 1.5, 0.6], act: (c) => c.P('seyit', { expr: 'stern', L: 'hip' }, [-5.6, G, 0.6]) },
    { u: 0.64, at: 'mecidiye', light: SMOKE, cam: FORTC(-6.8, 1.2, 3.2), focus: [-6.8, G + 1.4, 1.2], act: (c) => { c.P('seyit', { expr: 'angry', L: 'lift', R: 'lift', gest: false, talk: false }, [-6.8, G, 1.2]); c.C('shell', shell, [-6.85, G - 1.25 + E.smooth(ramp(c.t, 0.1, 0.7)) * 1.19, 1.15], { s: 1.0 }); c.P('topcu2', { expr: 'shock', talk: false, gest: false, L: 'cheek', R: 'cheek' }, [-4.8, G, 1.0]); } },
    { u: 0.8, at: 'mecidiye', light: SMOKE, W: { smoke: { x: 1000, z: 40, w: 120, d: 30, s: 0.8 } }, cam: FORT(-2, 3.0, 44), focus: [-2.4, G + 1.4, 0.8], act: (c) => { seyitCarry(c, -6.8 + c.t * 10.6, 1.2 + c.t * 1.0); c.P('topcu', { expr: 'shock', talk: false }, [7.6, G, 1.8]); } },
  ],
  mermi: [
    { u: 0, at: 'mecidiye', light: SMOKE, cam: [[[2.2, 3.4, -1.6], [5.4, 2.6, 3], 40], [[2.6, 3.2, -1.0], [5.4, 2.6, 3], 38]], act: (c) => { c.P('seyit', { expr: 'angry', L: 'reach', R: 'reach', gest: false, talk: false }, [4.4, G, 2.0]); c.C('shell', shell, [4.7 + E.smooth(c.t) * 0.7, G - 0.35, 2.1], { s: 1.0 }); } },
    { u: 0.15, at: 'mecidiye', light: SMOKE, W: (t) => ({ smoke: { x: 1006, z: 16 + t * 6, w: 6, d: 4, s: 0.6, y: 3.6, speed: 1.8 } }), cam: [[[-2, 4, -2.4], [6, 3, 10], 42], [[-1.4, 3.8, -1.8], [6, 3, 10], 40]], kicks: [0.1], act: (c) => { if (c.t > 0.08 && c.t < 0.22) fire(c, [6, G + 2.4, 13.4], 1.6); c.P('seyit', { expr: 'grin', L: 'up', talk: false }, [3.0, G, 1.6]); } },
    { u: 0.3, at: 'bogaz', light: SMOKE, W: (t) => ({ hb: { ocean: [100, 40, Math.PI] }, boom: [112, 52, ramp(t, 0.15, 1)], smoke: { x: 100, z: 40, w: 30, d: 20, s: 0.8, y: 8 } }), cam: [[[200, 20, 140], [100, 8, 40], 44], [[194, 19, 134], [100, 8, 40], 42]], kicks: [0.15] },
    { u: 0.46, at: 'mecidiye', light: GOLD, cam: FORTC(-6.8, 1.2, 3.0), focus: [-6.8, G + 1.4, 1.2], act: (c) => { c.P('seyit', { expr: 'nervous', L: 'reach', R: 'reach', gest: false, talk: false }, [-6.8, G, 1.2]); c.C('shell', shell, [-6.85, G - 1.25, 1.25], { s: 1.0 }); } },
    { u: 0.62, at: 'mecidiye', light: GOLD, cam: FORT(-3, 3.0, 42), focus: [-4, G + 1.4, -0.4], act: (c) => { c.P('seyit', { expr: 'laugh', L: 'up', R: 'up' }, [-4, G, -0.4]); c.P('topcu', { expr: 'laugh', talk: false, L: 'belly' }, [-2, G, 0]); c.P('topcu2', { expr: 'grin', talk: false, R: 'thumb' }, [-6, G, -0.2]); } },
    { u: 0.78, at: 'muze', light: GOLD, cam: [[[-22, 4.4, -7], [-26, 5.6, -16], 40], [[-22.6, 4.6, -8], [-26, 5.8, -16], 38]], act: (c) => { c.P('heykel', { expr: 'stern', L: 'lift', R: 'lift', gest: false, talk: false, blink: 0, look: 0 }, [-26, 4.45, -16], { s: 1.7 }); c.C('shellB', shellBack, [-26, 4.45 - 0.2 * 1.7, -16.06], { s: 1.7 }); } },
  ],
  cekilme: [
    { u: 0, at: 'bogaz', light: DUSK, W: { hb: { qe: [QE[0], 0, 0] } }, cam: BRC(0, 3.4), focus: [BR[0], BR[1] + 1.4, 0], act: (c) => { c.P('derobeck', { expr: 'sad', L: 'hip' }, [BR[0], BR[1], 0]); c.P('ingiliz', { expr: 'sad', talk: false }, [BR[0] - 1.8, BR[1], 0.4]); } },
    { u: 0.16, at: 'bogaz', light: DUSK, W: (t) => ({ uk: UKL(-400 - t * 120, 0, { rot: Math.PI, rx: 150, show: 9 }), fr: FRL(-700 - t * 120, 0, { rot: Math.PI, rx: 150, show: 5 }), smoke: { x: -300, z: -100, w: 120, d: 60, s: 1, y: 4 } }), cam: [[[-200, 50, 160], [-600, 0, 0], 44], [[-210, 46, 152], [-620, 0, 0], 42]] },
    { u: 0.32, at: 'bogaz', light: DUSK, W: { hb: { irr: [-280, -120, Math.PI, 0.86, -1], ocean: [-240, -60, Math.PI * 1.1, 0.8, 1] }, funnels: false }, cam: [[[-200, 14, -60], [-270, 2, -130], 44], [[-206, 13, -64], [-270, 2, -130], 42]] },
    { u: 0.48, at: 'mecidiye', light: DUSK, cam: FORT(-2, 3.2, 44), focus: [-2, G + 1.4, 0.6], act: (c) => army(c, 6, -6, 4, -0.6, 2.2, ['topcu', 'topcu2', 'seyit'], { y: G, expr: 'laugh', L: 'up', R: 'up' }) },
    { u: 0.64, at: 'harita', light: 'day', cam: MAP(-14, 4, 10), W: (t) => ({ map: { tabya: true, nusret: 1, geri: E.smooth(ramp(t, 0.05, 0.5)), cikarma: E.smooth(ramp(t, 0.55, 0.95)) } }) },
    { u: 0.8, at: 'londra', light: ROOM, cam: OTC(-0.4, -2.4), focus: [-0.4, 1.6, -2.4], act: (c) => c.P('churchill', { expr: 'sad', R: 'cheek' }, [-0.4, 0, -2.4]) },
  ],
  sonra: [
    { u: 0, at: 'harita', light: 'day', cam: MAP(-14, 3, 11), W: { map: { tabya: true, cikarma: 1 } } },
    { u: 0.16, at: 'bogaz', light: DAY, W: { uk: UKL(-1000, 260, { cols: 6, dz: 40, show: 8 }), trawl: TRL(-900, 230) }, cam: [[[-700, 120, -200], [-950, 0, 250], 44], [[-710, 112, -190], [-960, 0, 250], 42]] },
    { u: 0.32, at: 'karargah', light: ROOM, cam: OTC(0, -2.1), focus: [0, 1.6, -2.1], act: (c) => c.P('cevat', { expr: 'sad', L: 'hip' }, [0, 0, -2.1]) },
    { u: 0.48, at: 'muze', light: DAY, cam: [[[-34, 7, 34], [-10, 3, 9], 42], [[-30, 6.4, 30], [-10, 3, 9], 40]] },
    { u: 0.64, at: 'muze', light: DAY, cam: [[[-2, 3.2, -3], [-4, 2.6, -11], 40], [[-2.2, 3.1, -4], [-4, 2.6, -11], 38]], focus: [-4, 2.8, -11], act: (c) => { c.P('rehber', { expr: 'smile', R: 'point' }, [-5.6, G, -11]); army(c, 6, -4, 1, -12, -10.4, ['civA', 'civB', 'halk', 'halk2', 'kid'], { y: G, expr: 'smile', still: true }); } },
    { u: 0.82, at: 'muze', light: GOLD, cam: [[[60, 20, 20], [30, 18, -90], 42], [[56, 18, 14], [30, 18, -90], 40]] },
  ],
  sonuc: [
    { u: 0, at: 'bogaz', light: GOLD, cam: [[[-600, 160, -60], [200, 0, 0], 42], [[-560, 150, -56], [220, 0, 0], 42]] },
    { u: 0.16, at: 'nusret', light: GOLD, cam: [[[30, 8, 36], [0, 3, 0], 40], [[26, 7, 32], [0, 3, 0], 38]] },
    { u: 0.32, at: 'mecidiye', light: GOLD, cam: FORT(-1, 3.2, 44), focus: [-1, G + 1.4, 0.6], act: (c) => { [['topcu', -4.6], ['seyit', -2.6], ['hakki', -0.6], ['nazmi', 1.4], ['topcu2', 3.4]].forEach(([k, x], i) => c.P(k, { expr: i === 2 ? 'smile' : 'grin', talk: i === 2, L: i === 2 ? 'hip' : 'hang' }, [x, G, 0.6])); } },
    { u: 0.5, at: 'harita', light: 'day', cam: MAP(-14.6, 5, 7), W: { map: { tabya: true, erenkoy: true, nusret: 1 } } },
    { u: 0.66, at: 'muze', light: GOLD, cam: [[[-20, 3.6, -6], [-26, 5.4, -16], 40], [[-20.6, 3.8, -7], [-26, 5.6, -16], 38]], act: (c) => { c.P('heykel', { expr: 'stern', L: 'lift', R: 'lift', gest: false, talk: false, blink: 0, look: 0 }, [-26, 4.45, -16], { s: 1.7 }); c.C('shellB', shellBack, [-26, 4.45 - 0.2 * 1.7, -16.06], { s: 1.7 }); } },
    { u: 0.82, at: 'muze', light: GOLD, cam: [[[0, 3.2, -2.4], [-2, 2.6, -11], 40], [[-0.2, 3.1, -3.4], [-2, 2.6, -11], 38]], focus: [-2, 2.8, -11], act: (c) => army(c, 8, -6, 2, -12, -10, ['civA', 'civB', 'halk', 'halk2', 'kid', 'rehber'], { y: G, expr: 'grin', L: 'up', R: 'wave' }) },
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

// "İstanbul'un Fethi'nin İnanılmaz Detayları" — long-form (16:9). Data-driven plan: every section of metin.txt
// gets a list of shots; a shot starts at fraction u of its section. Section frame ranges come from timing.js
// (estimated now, replaced from the real voice timing later).
import { LIGHTS, blendLight } from './lights.js';
import { M as E, ramp, lerp, clamp, camFromKeys, idle, blinkAt, q } from './motion.js';
import { SECTIONS, TOTAL as TT } from './timing.js';
import { LOC } from './world.js';
export { LIGHTS };
export const FPS = 30, TOTAL = TT;

const rnd = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const SEC = Object.fromEntries(SECTIONS.map((s) => [s.id, s]));
const atU = (id, u) => SEC[id].a + Math.round(u * (SEC[id].b - SEC[id].a + 1));

// ---------- shared camera spots (relative to a place) ----------
const H = LOC.halic;
const NIGHT = { ...LIGHTS.night, hemi: 1.05, sunI: 1.1, sky: '#4a5a9a' };
const ROOM = { ...LIGHTS.interior };
const ROOMN = { ...LIGHTS.interior, hemi: 0.55, sunI: 0.4, sky: '#7a6a8a' };
const FOG = { ...LIGHTS.storm, fogNear: 6, fogFar: 90, fog: '#c8ccd4', sky: '#c8ccd4' };

// people helpers used in shot actors
const army = (c, n, x0, x1, z0, z1, kinds = ['yeniceri', 'yeniceri2'], opt = {}) => {
  for (let i = 0; i < n; i++) {
    const wf = c.f * (0.012 + rnd(i, 5) * 0.012) + i * 2.3, up = (opt.y || 0) > 0.5, wx = (opt.still ? 0 : up ? 0.8 : 1.6) * Math.sin(wf), wz = (opt.still || up ? 0 : 0.7) * Math.sin(wf * 0.7 + 1);
    const x = lerp(x0, x1, rnd(i, 1)) + wx, z = lerp(z0, z1, rnd(i, 2)) + wz, moving = !opt.still && Math.abs(Math.cos(wf)) > 0.25;
    c.P(kinds[i % kinds.length], { army: true, seed: i % 7, march: moving || !!(opt.dx || opt.dz || opt.march), expr: opt.expr || (i % 3 ? 'stern' : 'grin'), L: opt.L || (i % 4 === 0 ? 'up' : 'hang'), R: opt.R }, [x + (opt.dx ? opt.dx(i) : 0), opt.y || 0, z + (opt.dz ? opt.dz(i) : 0)], { flip: opt.still ? rnd(i, 3) < 0.5 : Math.cos(wf) < 0 });
  }
};
const crowd = (c, n, x0, x1, z0, z1, y = 0, opt = {}) => army(c, n, x0, x1, z0, z1, opt.kinds || ['halk', 'halk2'], { y, expr: opt.expr || 'neutral', L: opt.L || 'hang', ...opt });

// ---------- the plan ----------
// shot: { u, at: LOC key, light, cam: [[pos, look, fov], [pos, look, fov], path?], W, act(c), focus: [x,y,z] (relative) }
const P = {
  giris: [
    { u: 0, at: 'sur', light: 'morning', cam: [[[90, 40, 150], [0, 8, 0], 40], [[50, 22, 85], [-5, 8, 0], 44]], act: (c) => { crowd(c, 6, -40, 30, -0.3, 0.6, 11, { kinds: ['bizansli'], expr: 'stern' }); } },
    { u: 0.12, at: 'sur', light: 'day', cam: [[[-6, 2.2, 46], [0, 3, 18], 44], [[-5, 2.2, 47], [0, 3.5, 18], 42]], act: (c) => {
      const go = E.smooth(ramp(c.t, 0.25, 1));
      army(c, 14, -20, 20, 22, 32, ['legion', 'old'], { expr: 'nervous', dz: (i) => go * 14 });
    } },
    { u: 0.3, at: 'saray', light: ROOM, cam: [[[0.2, 1.6, 2.6], [0, 1.45, -2.2], 40], [[0.1, 1.55, 1.4], [0, 1.5, -2.2], 34]], focus: [0, 1.5, -2.2], act: (c) => {
      c.P('sultan', { expr: c.t < 0.4 ? 'stern' : 'grin', L: 'hip', R: c.t > 0.4 ? 'point' : 'hang', look: -0.2 }, [0, 0, -2.3]);
    } },
    { u: 0.46, at: 'harita', light: 'day', cam: [[[0, 46, 18], [0, 0, 0], 38], [[0, 34, 10], [-4, 0, 2], 38]], W: (t) => ({ map: { labels: false, army: t * 2, arrow: [120, 1200, 300, 1200, '#c0353a', E.smooth(ramp(t, 0.3, 0.9))] } }) },
    { u: 0.6, at: 'sur', light: 'day', cam: [[[-30, 3, 58], [-36, 2, 46], 42], [[-28, 2.6, 55], [-36, 2, 44], 38]], focus: [-36, 1.5, 46], act: (c) => {
      c.P('yeniceri', { expr: c.t > 0.5 ? 'shock' : 'grin', L: c.t > 0.5 ? 'cheek' : 'point', R: c.t > 0.5 ? 'cheek' : 'hang' }, [-32.5, 0, 50]);
    }, fx: (c) => { if (c.t > 0.48 && c.t < 0.7) c.FX('fire', (p) => c.T.fxBurst(p, q(ramp(c.t, 0.48, 0.7), 2), '#ffd25a'), [-36, 1.4, 41.5], 3.5); } },
    { u: 0.74, at: 'tepe', light: 'golden', camFn: haulCam(0.35, 0.65), W: (t) => ({ haul: lerp(0.35, 0.65, t) }), act: (c) => haulers(c) },
    { u: 0.88, at: 'sur', light: 'dusk', cam: [[[0, 6, 40], [0, 12, 0], 46], [[0, 22, 70], [0, 10, 0], 44]], W: { ottomanFlags: 2 } },
  ],
  sehir: [
    { u: 0, at: 'harita', light: 'day', cam: [[[0, 52, 22], [0, 0, 0], 40], [[-3, 30, 12], [-3, 0, 3], 36]], W: { map: { labels: true } } },
    { u: 0.16, at: 'sehir', light: 'day', cam: [[[-40, 2.2, 4], [0, 2, 0], 42], [[-20, 2.2, 3], [10, 2, 0], 42]], act: (c) => { crowd(c, 7, -45, 30, -5, 5); } },
    { u: 0.3, at: 'sehir', light: 'day', cam: [[[10, 14, -40], [40, 14, 36], 44], [[18, 11, -30], [40, 16, 36], 44]] },
    { u: 0.44, at: 'sur', light: 'day', cam: [[[-70, 26, 70], [-10, 5, 4], 44], [[-50, 20, 52], [0, 5, 4], 44]] },
    { u: 0.6, at: 'sur', light: 'day', cam: [[[-70, 2.4, 19], [-30, 4, 10], 46], [[10, 2.4, 19], [50, 4, 10], 46]] },
    { u: 0.76, at: 'sur', light: 'day', cam: [[[12, 14, -10], [0, 12, 0], 42], [[10, 13.4, -7], [0, 12.2, 0], 36]], focus: [0, 12, 0.3], act: (c) => {
      c.P('bizansli', { expr: 'grin', L: 'thumb', look: -0.3 }, [0, 11, 0.3]);
      c.P('halk', { expr: 'grin', L: 'wave', wv: q(c.f * 0.3 % 6.28, 1) }, [-2.2, 11, 0.2]);
      c.P('bizansli', { seed: 4, expr: 'smug' }, [2.4, 11, 0.2]);
    } },
  ],
  padisah: [
    { u: 0, at: 'saray', light: ROOM, cam: [[[-2.6, 1.7, 2.4], [0, 1.4, -2], 44], [[-1.6, 1.6, 2.0], [0, 1.4, -2], 40]], focus: [0, 1.5, -2.2], act: (c) => {
      c.P('sultan', { expr: 'stern', L: 'hip' }, [0, 0, -2.3]); c.P('vezir', { expr: 'neutral', L: 'cross', look: 0.5 }, [-2.2, 0, -1.6]);
    } },
    { u: 0.22, at: 'biz', light: ROOM, cam: [[[0, 1.8, 3.6], [0, 1.5, -2], 42], [[0, 1.7, 2.6], [0, 1.5, -2], 38]], focus: [0, 1.5, -2.2], act: (c) => {
      c.P('king', { expr: 'laugh', L: 'belly', R: 'point' }, [-1.4, 0, -2.0]); c.P('imparator', { expr: 'laugh', L: 'belly' }, [0, 0, -2.1]); c.P('ceneviz', { expr: 'smug' }, [1.5, 0, -2.0]);
    } },
    { u: 0.4, at: 'saray', light: ROOMN, cam: [[[0.6, 1.5, 1.4], [0, 1.1, -1.3], 40], [[0.3, 1.35, 0.6], [0, 1.0, -1.3], 34]], focus: [0, 1.2, -1.5], act: (c) => {
      c.P('sultan', { expr: 'neutral', L: 'reach', R: 'temple', look: 0, blink: c.t > 0.7 ? 0 : undefined }, [0, 0, -2.1]);
    } },
    { u: 0.62, at: 'harita', light: 'day', cam: [[[-6, 26, 6], [-8, 0, 4], 36], [[-8, 18, 6], [-9, 0, 4.5], 34]], W: (t) => ({ map: { labels: true, arrow: [600, 700, 330, 1150, '#c0353a', E.smooth(ramp(t, 0.15, 0.8))] } }) },
    { u: 0.84, at: 'saray', light: ROOM, cam: [[[0, 1.55, 1.8], [0, 1.6, -2.3], 36], [[0, 1.6, 0.6], [0, 1.65, -2.3], 26]], focus: [0, 1.6, -2.3], act: (c) => {
      c.P('sultan', { expr: 'smug', L: 'hip', R: 'hip' }, [0, 0, -2.3]);
    } },
  ],
  hisar: [
    { u: 0, at: 'hisar', light: 'morning', W: { hisar: 0 }, cam: [[[-60, 70, 200], [70, 0, 0], 42], [[-40, 50, 150], [60, 0, 0], 42]] },
    { u: 0.16, at: 'hisar', light: 'morning', W: { hisar: 0 }, cam: [[[-22, 2.6, 67], [-14, 1.5, 60], 42], [[-21, 2.6, 66], [-14, 1.5, 60], 38]], focus: [-14, 1.3, 60], act: (c) => {
      c.P('sultan', { expr: 'stern', L: 'point', look: 0.6 }, [-14, 0, 60]); c.P('vezir', { expr: 'neutral', L: 'cross' }, [-17, 0, 61.5]);
    } },
    { u: 0.3, at: 'hisar', light: 'day', W: (t) => ({ hisar: E.smooth(ramp(t, 0.05, 1)) }), cam: [[[-90, 30, 60], [-20, 8, 0], 44], [[-80, 24, -60], [-20, 10, 0], 44, [[-110, 28, 0]]]], act: (c) => {
      for (let i = 0; i < 18; i++) { const a = rnd(i, 4) * 6.28, r = 9 + rnd(i, 5) * 22; c.P(i % 3 ? 'halk' : 'lagimci', { seed: i % 7, expr: 'stern', L: i % 2 ? 'lift' : 'up', R: 'lift' }, [-20 + Math.cos(a) * r, 0, Math.sin(a) * r * 1.2]); }
    } },
    { u: 0.5, at: 'hisar', light: 'day', W: { hisar: 0.6 }, cam: [[[12, 3, 16], [-6, 4, 12], 44], [[10, 3, 15], [-6, 4.5, 12], 40]], focus: [-4, 1.4, 13], act: (c) => {
      ['vezir', 'vezir', 'vezir'].forEach((k, i) => c.P(k, { seed: 2 + i * 3, expr: i === 1 ? 'grin' : 'stern', L: i === 0 ? 'point' : 'hip', R: 'hang', look: (i - 1) * 0.5 }, [-3.5 - (i % 2), 0, 9 + i * 3.5]));
    } },
    { u: 0.68, at: 'harita', light: 'day', cam: [[[4, 26, -6], [5, 0, -12], 36], [[4, 20, -6], [5, 0, -12], 34]], W: (t) => ({ map: { labels: true, hisar: true, arrow: [1260, 0, 1250, 900, '#2a4a8a', E.smooth(ramp(t, 0.1, 0.8))] } }) },
    { u: 0.86, at: 'hisar', light: 'golden', W: { hisar: 1 }, cam: [[[60, 8, 30], [-15, 12, 0], 44], [[50, 5, 20], [-15, 14, 0], 40]] },
  ],
  top: [
    { u: 0, at: 'dokum', light: 'dusk', cam: [[[-6, 1.8, 6], [-10, 2.2, -5], 44], [[-7, 1.7, 3.8], [-10, 2, -5], 38]], focus: [-8.6, 1.4, -3], act: (c) => {
      c.P('orban', { expr: 'grin', L: 'lift', R: 'hip' }, [-8.4, 0, -3]);
    }, fx: (c) => { c.FX('ff', (p) => c.T.fxFire(p, c.f / 30, 0.2), [-10, 0.6, -4.6], 1.6); } },
    { u: 0.13, at: 'biz', light: ROOM, cam: [[[1.8, 1.7, 2.6], [0, 1.4, -2], 40], [[1.2, 1.6, 1.8], [0, 1.4, -2], 36]], focus: [-0.6, 1.4, -2.2], act: (c) => {
      c.P('imparator', { expr: c.t < 0.4 ? 'neutral' : 'nervous', L: c.t < 0.4 ? 'hang' : 'reach', R: 'hang', look: 0.4 }, [-0.6, 0, -2.0]);
      c.P('orban', { expr: c.t < 0.5 ? 'grin' : 'stern', L: 'point', look: -0.4 }, [1.6, 0, -1.4]);
    } },
    { u: 0.27, at: 'saray', light: ROOM, cam: [[[2.2, 1.6, 2.4], [0, 1.4, -2], 40], [[1.4, 1.6, 1.6], [0, 1.4, -2], 36]], focus: [0, 1.4, -2.2], act: (c) => {
      c.P('sultan', { expr: c.t < 0.5 ? 'stern' : 'grin', L: c.t < 0.5 ? 'point' : 'thumb', look: 0.4 }, [-0.4, 0, -2.3]);
      c.P('orban', { expr: c.t < 0.5 ? 'nervous' : 'laugh', L: c.t < 0.5 ? 'hang' : 'up', look: -0.4 }, [2.0, 0, -1.2]);
    } },
    { u: 0.4, at: 'dokum', light: 'day', cam: [[[-6, 1.4, 11], [2, 1.4, 6], 44], [[8, 2.6, 12], [-1, 1.2, 6], 44, [[2, 1.6, 13]]]], focus: [0, 1.4, 6], act: (c) => {
      c.P('orban', { expr: 'smug', L: 'thumb', R: 'hip' }, [2, 0, 9]); c.P('halk', { expr: 'shock', L: 'cheek', R: 'cheek' }, [-3.5, 0, 9.5]);
    } },
    { u: 0.53, at: 'dokum', light: 'day', W: (t) => ({ cannonRoad: t * 0.6 }), cam: [[[0, 6, 30], [0, 1.5, 6], 46], [[70, 6, 30], [70, 1.5, 6], 46]], camFn: (c, t) => { const x = t * 0.6 * 120; return { pos: [LOC.dokum[0] + x + 16, 4, 24], look: [LOC.dokum[0] + x + 10, 1.4, 6], fov: 46 }; }, act: (c) => {
      const x = c.W.cannonRoad * 120, ph = (c.f / 30) % 1;
      for (let i = 0; i < 12; i++) c.C('ox' + (i % 3) + q(ph + i * 0.13 % 1, 1), (p) => c.T.oxCard(p, { ph: (ph + i * 0.13) % 1, seed: i }), [x + 6 + Math.floor(i / 2) * 3.2, 0, 4.8 + (i % 2) * 2.4], { s: 0.75 });
      for (let i = 0; i < 6; i++) c.P(i % 2 ? 'halk' : 'yeniceri', { seed: i, expr: 'stern', L: 'reach', R: 'reach' }, [x + 4 + i * 4, 0, 10 + (i % 2) * 1.5]);
    } },
    { u: 0.68, at: 'sur', light: 'day', cam: [[[-42, 2.2, 54], [-36, 1.8, 47], 42], [[-41, 2.2, 52.5], [-36, 1.8, 47], 38]], focus: [-36, 1.4, 48], act: (c) => {
      c.P('yeniceri', { expr: 'dazed', L: 'cross' }, [-38.6, 0, 49]); c.P('yeniceri2', { expr: 'snore' }, [-33.5, 0, 50]);
    }, fx: (c) => { c.FX('pf' + q((c.f % 60) / 60, 1), (p) => c.T.fxPuff(p, q((c.f % 60) / 60, 1)), [-36, 2.6, 41.5], 2.2); c.FX('z', (p) => c.T.fxZ(p, q((c.f % 90) / 90, 2)), [-33.2, 2.4, 50.2], 0.8); } },
    { u: 0.8, at: 'sur', light: 'day', W: (t) => ({ breach: E.easeOut(ramp(t, 0.35, 0.8)) * 0.5 }), cam: [[[-60, 8, 70], [-36, 6, 10], 40], [[-56, 7, 64], [-36, 6, 6], 36]], kicks: [0.32], fx: (c) => {
      if (c.t > 0.3 && c.t < 0.48) c.FX('bang', (p) => c.T.fxBurst(p, q(ramp(c.t, 0.3, 0.48), 2), '#ffd25a'), [-36, 1.4, 41.5], 5);
      for (let i = 0; i < 4; i++) { const a = 0.38 + i * 0.04; if (c.t > a && c.t < a + 0.25) c.FX('d' + i + q(ramp(c.t, a, a + 0.25), 2), (p) => c.T.fxDust(p, q(ramp(c.t, a, a + 0.25), 2), '#d8ccb4'), [-36 + (i - 1.5) * 3, 7 + i, 4], 6); }
    } },
  ],
  kusatma: [
    { u: 0, at: 'sur', light: 'morning', W: { breach: 0.5 }, cam: [[[60, 40, 150], [0, 4, 30], 44], [[40, 30, 120], [0, 4, 30], 44]], act: (c) => { const k = E.smooth(ramp(c.t, 0, 0.6)); army(c, 60, -80, 80, 22, 58, ['yeniceri', 'yeniceri2'], { dz: (i) => (1 - k) * 30 }); } },
    { u: 0.18, at: 'harita', light: 'day', cam: [[[-6, 30, 8], [-6, 0, 4], 38], [[-7, 22, 6], [-8, 0, 4], 36]], W: (t) => ({ map: { labels: true, army: E.smooth(ramp(t, 0, 0.6)) } }) },
    { u: 0.34, at: 'sur', light: 'day', W: { breach: 0.5 }, cam: [[[6, 13.4, -7], [0, 12.3, 0], 40], [[4, 13.2, -5], [0, 12.3, 0], 36]], focus: [0, 12, 0.3], act: (c) => {
      c.P('ceneviz', { expr: 'stern', L: 'point', R: 'hip', look: 0.4 }, [0, 11, 0.3]); c.P('bizansli', { seed: 5, expr: 'nervous' }, [-2.4, 11, 0.2]); c.P('bizansli', { seed: 2, expr: 'stern' }, [2.3, 11, 0.2]);
    } },
    { u: 0.52, at: 'sur', light: 'day', W: (t) => ({ breach: lerp(0.5, 0.75, E.easeOut(ramp(t, 0.3, 0.6))) }), cam: [[[-36, 4, 36], [-36, 7, 2], 44], [[-35, 4, 33], [-36, 7, 2], 40]], kicks: [0.28], fx: (c) => {
      for (let i = 0; i < 3; i++) { const a = 0.28 + i * 0.05; if (c.t > a && c.t < a + 0.2) c.FX('d' + i + q(ramp(c.t, a, a + 0.2), 2), (p) => c.T.fxDust(p, q(ramp(c.t, a, a + 0.2), 2), '#d8ccb4'), [-36 + (i - 1) * 3, 7, 4], 6); }
    } },
    { u: 0.7, at: 'sur', light: NIGHT, W: (t) => ({ breach: lerp(0.75, 0.3, E.smooth(ramp(t, 0.1, 0.9))) }), cam: [[[-36, 4, -18], [-36, 5, 0], 44], [[-35, 3.6, -15], [-36, 5, 0], 40]], act: (c) => {
      for (let i = 0; i < 5; i++) c.P(i % 2 ? 'halk' : 'bizansli', { seed: i, expr: 'stern', L: 'lift', R: 'lift' }, [-40 + i * 2, 0, -3.5 - (i % 2)]);
    }, fx: (c) => { for (const x of [-42, -30]) c.FX('t' + x, (p) => c.T.fxFire(p, c.f / 30 + x), [x, 0.3, -4], 0.5); } },
    { u: 0.87, at: 'sur', light: 'morning', W: { breach: 0.4 }, cam: [[[2, 1.7, 30], [0, 1.4, 25], 40], [[1.6, 1.7, 28.5], [0, 1.4, 25], 36]], focus: [0, 1.4, 25], act: (c) => {
      c.P('yeniceri', { expr: 'dazed', L: 'hang' }, [-1, 0, 25]); c.P('yeniceri2', { seed: 3, expr: 'snore' }, [1.4, 0, 24.5]);
    } },
  ],
  deniz: [
    { u: 0, at: 'halic', light: 'day', W: { relief: 0 }, cam: [[[60, 6, -60], [160, 5, -5], 40], [[66, 6, -58], [160, 6, -5], 34]] },
    { u: 0.16, at: 'halic', light: 'day', W: (t) => ({ relief: lerp(0, 0.15, t), ottClose: t }), cam: [[[200, 40, 40], [140, 0, -5], 44], [[190, 30, 30], [140, 0, -5], 44]] },
    { u: 0.3, at: 'halic', light: 'day', W: { relief: 0.2, ottClose: 1 }, cam: [[[0, 4.6, -70], [0, 3.6, -82], 40], [[0, 4.4, -69], [0, 3.6, -82], 36]], focus: [0, 3.6, -82], act: (c) => {
      crowd(c, 8, -7, 7, -84, -81, 2.5, { expr: 'nervous', L: 'cheek' }); c.P('bizansli', { expr: 'shock', L: 'cheek', R: 'cheek' }, [0, 2.5, -80.5]);
    } },
    { u: 0.42, at: 'halic', light: 'day', W: { relief: 0.25, ottClose: 1 }, cam: [[[124, 2.4, 24], [125, 3, 7], 44], [[124, 2.4, 22], [125, 3.5, 7], 40]], kicks: [0.4, 0.7], act: (c) => {
      for (let i = 0; i < 4; i++) c.P('yeniceri', { seed: i, expr: 'nervous', L: 'up', R: 'up' }, [121 + i * 2.2, -0.3, 11.5]);
    }, fx: (c) => { for (let i = 0; i < 3; i++) { const a = (c.t * 3 + i / 3) % 1; c.FX('r' + i + q(a, 1), (p) => c.T.fxBurst(p, q(a, 1), '#ffb24a', 8, 30, 120), [120 + i * 3, 2 + a * 2, -9], 1.2); } } },
    { u: 0.54, at: 'halic', light: 'day', W: { relief: 0.3, ottClose: 1 }, cam: [[[55.5, 1.4, -70.5], [52, 1.0, -76], 36], [[55, 1.4, -70.8], [52, 1.1, -76], 32]], focus: [52, 1, -76], act: (c) => {
      const ph = (c.f / 24) % 1;
      c.C('horse' + q(ph, 1), (p) => c.T.horseCard(p, { ph: q(ph, 1), walk: 1 }), [52, -0.9, -76], { s: 1.1, order: 2 });
      c.P('sultan', { expr: 'angry', L: 'point', R: 'up', look: 0.6 }, [51.9, -0.45, -76.1], { s: 0.8, order: 1 });
    }, fx: (c) => { const k = q((c.f % 30) / 30, 1); c.FX('sp' + k, (p) => c.T.fxSplash(p, k), [52.5, 0.1, -75.6], 2.2); } },
    { u: 0.68, at: 'halic', light: 'golden', W: (t) => ({ relief: lerp(0.3, 1, E.smooth(t)), ottClose: 1 - t }), cam: [[[40, 30, 70], [90, 0, -5], 44], [[20, 24, 60], [70, 0, -5], 44]] },
    { u: 0.83, at: 'halic', light: 'golden', W: { relief: 1 }, cam: [[[-10, 4.8, -70], [0, 3.6, -82], 42], [[-8, 4.6, -71], [0, 3.6, -82], 38]], act: (c) => {
      crowd(c, 9, -8, 8, -84, -81, 2.5, { expr: 'laugh', L: 'up', R: 'wave' });
    } },
    { u: 0.93, at: 'saray', light: ROOM, cam: [[[0, 1.6, 1.8], [0, 1.6, -2.3], 36], [[0, 1.6, 1.2], [0, 1.6, -2.3], 32]], act: (c) => { c.P('sultan', { expr: 'angry', L: 'point', R: 'hip' }, [0, 0, -2.3]); } },
  ],
  zincir: [
    { u: 0, at: 'harita', light: 'day', cam: [[[2, 26, -4], [2, 0, -9], 36], [[3, 16, -5], [3, 0, -8], 34]], W: { map: { labels: true, chain: true } } },
    { u: 0.24, at: 'halic', light: 'day', cam: [[[80, 1.4, -30], [90, 0.8, 10], 44], [[84, 1.4, -24], [90, 0.8, 20], 44]] },
    { u: 0.46, at: 'halic', light: 'day', W: (t) => ({ ottPush: Math.abs(Math.sin(t * Math.PI * 2)) }), cam: [[[70, 24, 80], [100, 0, 0], 44], [[64, 22, 74], [100, 0, 0], 42]] },
    { u: 0.72, at: 'saray', light: ROOMN, cam: [[[0.4, 1.6, 1.8], [0, 1.6, -2.3], 38], [[0.2, 1.6, 1.0], [0, 1.6, -2.3], 32]], focus: [0, 1.6, -2.3], act: (c) => {
      c.P('sultan', { expr: c.t < 0.6 ? 'stern' : 'grin', L: 'temple', R: c.t < 0.6 ? 'hang' : 'up' }, [0, 0, -2.3]);
    }, fx: (c) => { if (c.t > 0.6 && c.t < 0.9) c.FX('st', (p) => c.T.fxStars(p, q(ramp(c.t, 0.6, 0.9), 2)), [0.3, 2.3, -2.2], 0.7); } },
  ],
  gemiler: [
    { u: 0, at: 'tepe', light: NIGHT, W: { haul: 0 }, cam: [[[-72, 15, 30], [-48, 8, 2], 44], [[-66, 15, 28], [-42, 9, 2], 44]], act: (c) => {
      for (let i = 0; i < 8; i++) { const x = -56 + i * 3; c.P(i % 2 ? 'yeniceri' : 'lagimci', { seed: i, expr: 'stern', L: 'lift', R: 'lift' }, [x, Math.max(0.2, hy(x)), 3.5]); }
    }, fx: (c) => { for (const x of [-52, -40]) c.FX('t' + x, (p) => c.T.fxFire(p, c.f / 30 + x), [x, Math.max(0.2, hy(x)) + 0.4, 5], 0.6); } },
    { u: 0.18, at: 'tepe', light: NIGHT, W: (t) => ({ haul: lerp(0.05, 0.45, t) }), camFn: haulCam(0.05, 0.45), act: (c) => haulers(c) },
    { u: 0.4, at: 'tepe', light: 'morning', W: (t) => ({ haul: lerp(0.5, 0.62, t) }), camFn: haulCam(0.5, 0.62, 1), act: (c) => {
      const x = -50 + c.W.haul * 100, y = Math.max(0.2, hy(x)) + 3;
      for (let i = 0; i < 4; i++) c.P('yeniceri', { seed: i, expr: 'grin', L: 'reach', R: 'reach' }, [x - 5 + i * 2.4, y, 0], { s: 0.8 });
    } },
    { u: 0.56, at: 'halic', light: 'morning', W: { ottInHorn: true }, cam: [[[-64, 5.4, -88], [-40, 2, 0], 44], [[-62, 5.4, -89], [-34, 2, 0], 42]], act: (c) => {
      c.P('bizansli', { expr: 'shock', L: 'cheek', R: 'cheek' }, [-61, 2.5, -82]); c.P('halk', { expr: 'shock', L: 'point' }, [-64, 2.5, -82.5]);
    } },
    { u: 0.72, at: 'harita', light: 'day', cam: [[[3, 22, -5], [3, 0, -9], 34], [[3, 18, -5], [3, 0, -9], 32]], W: (t) => ({ map: { labels: true, chain: true, haul: E.smooth(ramp(t, 0.1, 0.9)) } }) },
    { u: 0.87, at: 'sur', light: 'day', W: { breach: 0.4 }, cam: [[[40, 16, -12], [0, 11, 0], 44], [[34, 15, -10], [0, 11.5, 0], 40]], act: (c) => {
      c.P('bizansli', { expr: 'nervous', look: 0.4 }, [-2, 11, 0.3]); c.P('bizansli', { seed: 5, expr: 'nervous' }, [16, 11, 0.3]);
    } },
  ],
  lagim: [
    { u: 0, at: 'tunel', light: ROOMN, cam: [[[0, 1.4, 13], [0, 1.1, 0], 50], [[0, 1.35, 6], [0, 1.0, -8], 48]], act: (c) => {
      const sw = Math.sin(c.f * 0.25) > 0;
      c.P('lagimci', { expr: 'stern', L: sw ? 'up' : 'lift', R: sw ? 'up' : 'lift' }, [-0.6, 0, -9]); c.P('lagimci', { seed: 5, expr: 'squint', L: 'lift', R: 'lift' }, [0.8, 0, -6], { s: 0.92 });
    } },
    { u: 0.24, at: 'sur', light: NIGHT, cam: [[[-14, 1.2, -12], [-10, 0.8, -2.5], 42], [[-13, 1.0, -10], [-10, 0.6, -2.5], 36]], focus: [-10, 0.6, -3], act: (c) => {
      c.P('grant', { expr: c.t < 0.5 ? 'squint' : 'shock', L: 'cheek', R: 'hang', look: -0.4 }, [-10, -0.9, -3]); c.P('bizansli', { expr: 'nervous' }, [-12, 0, -4]);
    } },
    { u: 0.48, at: 'tunel', light: ROOMN, cam: [[[1.2, 1.5, 2], [0, 1.1, -10], 48], [[1.0, 1.4, 0], [0, 1.1, -10], 44]], act: (c) => {
      const k = E.smooth(c.t); c.P('bizansli', { expr: 'angry', L: 'point', R: 'up' }, [0, 0, lerp(12, -2, k)]); c.P('lagimci', { expr: 'shock', L: 'cheek', R: 'cheek' }, [0, 0, -9]);
    }, fx: (c) => { if (c.t > 0.5) for (let i = 0; i < 3; i++) { const k = q(((c.t - 0.5) * 3 + i / 3) % 1, 1); c.FX('pf' + i + k, (p) => c.T.fxPuff(p, k), [-0.5 + i * 0.5, 1.4, -6 + i], 2); } } },
    { u: 0.72, at: 'tunel', light: { ...ROOMN, hemi: 0.35 }, cam: [[[0, 1.4, 8], [0, 1.3, -4], 46], [[0, 1.3, 5], [0, 1.3, -4], 42]], fx: (c) => { for (let i = 0; i < 6; i++) { const k = q((c.t * 2 + i / 6) % 1, 1); c.FX('sm' + i + k, (p) => c.T.fxDust(p, k, '#8a8478'), [-1 + (i % 3), 1.6, -4 + i * 1.5], 2.4); } } },
    { u: 0.88, at: 'sur', light: NIGHT, cam: [[[30, 6, 40], [0, 8, 0], 44], [[24, 5, 34], [0, 8, 0], 42]] },
  ],
  kule: [
    { u: 0, at: 'sur', light: 'morning', W: { siege: 1, breach: 0.4 }, cam: [[[18.5, 13.2, -3.5], [25, 9, 19], 44], [[19, 13.2, -3.0], [26, 10, 19], 40]], act: (c) => {
      c.P('bizansli', { expr: 'shock', L: 'cheek', R: 'cheek' }, [21, 11, 0.8], { s: 1 });
    } },
    { u: 0.22, at: 'sur', light: 'morning', W: { siege: 1, breach: 0.4 }, cam: [[[46, 3, 40], [30, 5, 18], 44], [[44, 3, 38], [30, 6, 18], 42]], act: (c) => {
      for (let i = 0; i < 5; i++) c.P('yeniceri', { seed: i, expr: 'stern', L: 'lift', R: 'lift' }, [24 + i * 2.5, 0, 16 + (i % 2)]);
    } },
    { u: 0.4, at: 'sur', light: 'day', W: { siege: 1 }, cam: [[[20, 13.4, -7], [18, 12.3, 0], 40], [[19, 13.2, -5], [18, 12.3, 0], 36]], focus: [18, 12, 0.3], act: (c) => {
      c.P('ceneviz', { expr: 'angry', L: 'point', look: 0.6 }, [18, 11, 0.3]); c.P('bizansli', { expr: 'nervous' }, [15.8, 11, 0.2]);
    } },
    { u: 0.56, at: 'sur', light: NIGHT, W: { siege: 1 }, cam: [[[14, 2.6, 24], [25, 1.2, 15], 42], [[15, 2.4, 23], [26, 1.2, 15], 38]], act: (c) => {
      const k = E.smooth(c.t); for (let i = 0; i < 3; i++) { const x = lerp(18, 28, k) + i * 1.5; c.P('bizansli', { seed: i, expr: 'nervous', L: 'reach', R: 'reach' }, [x, 0, 14 + i * 0.6]); c.C('barrel', (p) => c.T.barrelCard(p), [x + 0.7, 0, 14.4 + i * 0.6], { s: 0.5 }); }
    } },
    { u: 0.7, at: 'sur', light: NIGHT, W: (t) => ({ siege: 1, siegeBurn: E.easeIn(ramp(t, 0.2, 0.9)) }), cam: [[[60, 6, 50], [30, 7, 19], 44], [[56, 5, 46], [30, 6, 19], 40]], kicks: [0.15], fx: (c) => {
      if (c.t > 0.12 && c.t < 0.35) c.FX('boom', (p) => c.T.fxBurst(p, q(ramp(c.t, 0.12, 0.35), 2), '#ffb24a', 12, 60, 260), [30, 4, 21], 12);
      for (let i = 0; i < 4; i++) c.FX('f' + i, (p) => c.T.fxFire(p, c.f / 30 + i, 0.5), [27 + i * 2, 0.5 + (1 - (c.W.siegeBurn || 0)) * 6 * (i % 2), 21], 4);
    } },
    { u: 0.86, at: 'sur', light: 'morning', W: { siege: 0 }, cam: [[[0, 6, 36], [0, 10, 0], 44], [[0, 5, 30], [0, 10, 0], 40]], act: (c) => {
      c.P('bizansli', { expr: 'stern' }, [-2, 11, 0.3]); army(c, 6, -10, 10, 24, 28, ['yeniceri'], { expr: 'stern' });
    } },
  ],
  isaretler: [
    { u: 0, at: 'sehir', light: NIGHT, cam: [[[0, 1.6, 0], [0, 15, -40], 46], [[0, 1.6, 2], [0, 16, -40], 40]], fx: (c) => { const k = q(E.smooth(ramp(c.t, 0.1, 0.9)), 2); c.FX('moon' + k, (p) => c.T.fxMoon(p, k), [0, 12, -40], 9); } },
    { u: 0.28, at: 'sehir', light: 'storm', cam: [[[-10, 2.0, 6], [0, 1.4, 0], 42], [[-6, 2.0, 5], [2, 1.4, 0], 40]], act: (c) => {
      const k = E.smooth(c.t), x = lerp(-6, 4, k);
      c.P('rahip', { expr: 'stern', L: 'up', R: 'up' }, [x, 0, 0]);
      const fall = E.easeIn(ramp(c.t, 0.55, 0.75));
      c.C('icon', (p) => c.T.iconCard(p), [x + 0.1 + fall * 0.4, 1.4 * (1 - fall), 0.2], { s: 0.6, roll: q(fall * 1.4, 1) });
      crowd(c, 6, -12, 2, -2, 2, 0, { expr: c.t > 0.6 ? 'shock' : 'nervous', dx: () => k * 8 });
    } },
    { u: 0.5, at: 'sehir', light: 'storm', cam: [[[10, 2, 6], [0, 1.6, 0], 42], [[8, 2, 5], [0, 1.6, 0], 38]], act: (c) => { crowd(c, 5, -3, 3, -1, 1, 0, { expr: 'nervous', L: 'up', R: 'up' }); }, fx: (c) => { c.FX('rain' + q(c.f % 20 / 20, 2), (p) => c.T.fxRain(p, q(c.f % 20 / 20, 2)), [4, 2.4, 3], 5, { order: 9, alpha: 0.7 }); } },
    { u: 0.72, at: 'sur', light: FOG, cam: [[[20, 14, -16], [0, 11, 0], 44], [[16, 13, -12], [0, 11, 0], 40]], act: (c) => { c.P('bizansli', { expr: 'nervous', look: 0.4 }, [2, 11, 0.3]); } },
    { u: 0.88, at: 'sehir', light: FOG, cam: [[[0, 1.6, 4], [0, 1.4, 0], 38], [[0, 1.6, 3], [0, 1.4, 0], 32]], focus: [0, 1.4, 0], act: (c) => { c.P('halk2', { expr: 'nervous' }, [-0.8, 0, 0]); c.P('halk', { expr: 'dazed' }, [0.8, 0, 0.2]); } },
  ],
  teklif: [
    { u: 0, at: 'saray', light: ROOM, cam: [[[1.8, 1.6, 2.2], [0, 1.3, -2], 40], [[1.2, 1.5, 1.4], [0, 1.3, -2], 36]], act: (c) => {
      c.P('sultan', { expr: 'stern', L: 'reach', R: 'hang' }, [-0.4, 0, -2.3]); c.P('vezir', { expr: 'neutral', L: 'reach' }, [1.5, 0, -2.0]);
    } },
    { u: 0.18, at: 'biz', light: ROOM, cam: [[[-2.4, 1.7, 2.6], [0, 1.5, -2], 42], [[-1.6, 1.6, 1.8], [0, 1.5, -2], 38]], act: (c) => {
      c.P('imparator', { expr: 'stern', L: 'hang' }, [0, 0, -2.1]); c.P('vezir', { expr: 'neutral', L: 'reach', look: 0.4 }, [-1.8, 0, -0.6]);
    } },
    { u: 0.4, at: 'biz', light: ROOM, cam: [[[0, 1.7, 1.6], [0, 1.7, -2.1], 32], [[0, 1.7, 0.8], [0, 1.75, -2.1], 26]], focus: [0, 1.7, -2.1], act: (c) => {
      c.P('imparator', { expr: c.t < 0.4 ? 'stern' : 'stubborn', L: c.t > 0.4 ? 'cross' : 'hang', R: c.t > 0.4 ? 'cross' : 'hang' }, [0, 0, -2.1]);
    } },
    { u: 0.58, at: 'sur', light: NIGHT, cam: [[[-110, 2.4, 84], [-110, 1.6, 70], 44], [[-106, 2.4, 80], [-110, 1.6, 68], 42]], act: (c) => {
      army(c, 12, -120, -100, 66, 74, ['yeniceri', 'yeniceri2'], { expr: 'stern', L: 'up', R: 'up' });
    }, fx: (c) => { for (let i = 0; i < 4; i++) c.FX('cf' + i, (p) => c.T.fxFire(p, c.f / 30 + i, 0.6), [-119 + i * 6, 0.3, 69], 1.0); } },
    { u: 0.75, at: 'sur', light: NIGHT, cam: [[[0, 13.6, -2.5], [0, 8, 60], 46], [[0, 13.6, -1.8], [0, 7, 60], 42]], act: (c) => {
      c.P('bizansli', { expr: 'nervous' }, [-1.6, 11, 0.4]); c.P('halk', { expr: 'shock' }, [1.8, 11, 0.4]);
    }, fx: (c) => { for (let i = 0; i < 40; i++) c.FX('tf' + i, (p) => c.T.fxFire(p, c.f / 30 + i), [-80 + rnd(i, 1) * 160, 0.3, 40 + rnd(i, 2) * 60], 0.8); } },
    { u: 0.9, at: 'sehir', light: NIGHT, W: { minare: false }, cam: [[[10, 14, -40], [40, 14, 36], 44], [[18, 11, -30], [40, 16, 36], 44]] },
  ],
  son: [
    { u: 0, at: 'sur', light: NIGHT, W: { breach: 0.6 }, cam: [[[60, 20, 80], [0, 4, 10], 44], [[40, 14, 60], [0, 4, 10], 44]], kicks: [0.1], act: (c) => {
      const k = (c.t * 1.5) % 1; army(c, 40, -60, 60, 16, 40, ['yeniceri', 'yeniceri2'], { expr: 'angry', L: 'up', dz: (i) => -k * 10 });
    } },
    { u: 0.12, at: 'sur', light: NIGHT, W: { breach: 0.6 }, cam: [[[0, 2.2, 40], [0, 4, 10], 44], [[0, 2.2, 36], [0, 4, 10], 42]], act: (c) => {
      const k = E.smooth(c.t); army(c, 16, -16, 16, 18, 24, ['yeniceri'], { expr: 'shock', L: 'cheek', R: 'cheek', dz: () => k * 12 });
    } },
    { u: 0.26, at: 'sur', light: blendLight(LIGHTS.night, LIGHTS.dusk, 0.5), W: { breach: 0.7 }, cam: [[[-30, 1.6, 30], [-36, 4, 4], 46], [[-34, 1.6, 22], [-36, 5, 4], 44]], act: (c) => {
      const k = E.smooth(c.t); army(c, 14, -44, -28, 14, 22, ['yeniceri', 'yeniceri2'], { expr: 'angry', L: 'up', R: 'point', dz: () => -k * 8 });
    } },
    { u: 0.4, at: 'sur', light: blendLight(LIGHTS.night, LIGHTS.dusk, 0.6), W: { breach: 0.7 }, cam: [[[-51, 13.2, -6], [-54, 12, 0], 40], [[-51.5, 13, -4.5], [-54, 12, 0], 34]], focus: [-54, 12, 0.3], act: (c) => {
      c.P('ceneviz', { expr: 'dazed', L: 'belly', R: 'hang' }, [-54, 11, 0.3]); c.P('bizansli', { expr: 'shock', L: 'reach', R: 'reach' }, [-55.8, 11, 0.4]);
    } },
    { u: 0.54, at: 'sur', light: 'dusk', W: { breach: 0.8 }, cam: [[[-44, 16, -20], [-54, 11, 0], 44], [[-42, 15, -16], [-54, 11, 0], 42]], act: (c) => {
      const k = E.smooth(c.t); for (let i = 0; i < 6; i++) c.P('bizansli', { seed: i, expr: 'shock', L: 'cheek', R: 'hang' }, [-58 + i * 1.6 + (i % 2 ? k : -k) * 6, 11, 0.4], { flip: i % 2 === 0 });
    } },
    { u: 0.66, at: 'sur', light: 'morning', W: (t) => ({ breach: 0.8, ottomanFlags: t > 0.55 ? 1 : 0 }), cam: [[[-14, 14, 14], [-9, 18, 1.2], 44], [[-13, 15, 11], [-9, 19, 1.2], 40]], act: (c) => {
      const up = E.back(ramp(c.t, 0.35, 0.55)); c.P('yeniceri', { expr: 'grin', L: 'up', R: 'hip' }, [-10.5, 16, 2]);
      c.C('flag' + q(c.f * 0.2 % 6.28, 1), (p) => c.T.flagCard(p, { ph: c.f * 0.2 }), [-9, 16 + up * 0.2 - (1 - up) * 2, 2.2], { s: 1.4 * Math.max(0.05, up) });
    } },
    { u: 0.78, at: 'sur', light: 'morning', W: { breach: 0.9, ottomanFlags: 2 }, cam: [[[70, 30, 90], [0, 10, 0], 44], [[50, 24, 70], [0, 10, 0], 44]] },
    { u: 0.88, at: 'sur', light: 'morning', W: { breach: 0.9, ottomanFlags: 2 }, cam: [[[3, 13.4, -6], [0, 12.3, 0], 38], [[2.4, 13.3, -4.5], [0, 12.3, 0], 32]], focus: [0, 12.2, 0.3], act: (c) => {
      const a = 1 - E.smooth(ramp(c.t, 0.5, 0.9)); if (a > 0.02) c.P('imparator', { expr: 'stern', L: 'up', R: 'hang' }, [0, 11, 0.3], { alpha: q(a, 2) });
    } },
  ],
  kerkoporta: [
    { u: 0, at: 'sur', light: 'dusk', W: { breach: 0.9 }, cam: [[[4, 1.6, 9], [0, 2.4, 2.05], 40], [[3, 1.6, 7], [0, 2.4, 2.05], 34]], focus: [0, 2.4, 2.05] },
    { u: 0.2, at: 'sur', light: 'dusk', W: { breach: 0.9 }, cam: [[[-5, 1.8, 12], [0, 1.6, 3], 42], [[-4, 1.8, 10], [0, 1.6, 3], 40]], act: (c) => {
      for (let i = 0; i < 4; i++) { const k = clamp(c.t * 1.6 - i * 0.15); c.P('yeniceri', { seed: i, expr: 'squint', L: 'reach' }, [0.4 * (i % 2) - 0.2, 0, lerp(9, 2.4, E.smooth(k))], { alpha: k > 0.95 ? 0 : 1 }); }
    } },
    { u: 0.4, at: 'sur', light: 'dusk', W: { breach: 0.9, ottomanFlags: 1 }, cam: [[[3, 13.4, -8], [0, 12, 0], 42], [[2.5, 13.2, -6], [0, 12, 0], 38]], act: (c) => {
      c.C('flag' + q(c.f * 0.2 % 6.28, 1), (p) => c.T.flagCard(p, { ph: c.f * 0.2 }), [-3.5, 11, 0.6], { s: 1.2 });
      c.P('bizansli', { expr: 'shock', L: 'cheek', R: 'cheek' }, [0.5, 11, 0.3]); c.P('bizansli', { seed: 4, expr: 'shock', L: 'point' }, [2.8, 11, 0.3]);
    } },
    { u: 0.56, at: 'biz', light: ROOMN, cam: [[[2.4, 1.6, 2.8], [0, 1.3, -1], 40], [[1.6, 1.5, 2.0], [0, 1.3, -1], 36]], focus: [0, 1.3, -1], act: (c) => {
      c.P('tarihci', { expr: c.t < 0.5 ? 'squint' : 'stubborn', L: 'temple', R: c.t > 0.5 ? 'hip' : 'hang' }, [0, 0, -1]);
    } },
    { u: 0.78, at: 'sur', light: 'morning', W: { breach: 0.9, ottomanFlags: 1 }, cam: [[[60, 18, 70], [0, 8, 0], 44], [[44, 14, 56], [0, 8, 0], 44]], fx: (c) => {
      for (let i = 0; i < 6; i++) { const a = (c.t * 2 + i / 6) % 1; c.FX('b' + i + q(a, 1), (p) => c.T.fxBurst(p, q(a, 1), '#ffd25a'), [-70 + i * 28, 8, 3], 4); }
    } },
  ],
  sonra: [
    { u: 0, at: 'sehir', light: 'morning', W: { minare: true }, cam: [[[-40, 2.2, 0], [0, 2, 0], 42], [[-30, 2.2, 0], [10, 2, 0], 42]] },
    { u: 0.18, at: 'sehir', light: 'morning', W: { minare: true }, cam: [[[2, 2.0, 5], [-14, 1.5, 0], 42], [[2, 2.0, 4.5], [-8, 1.5, 0], 40]], act: (c) => {
      const k = c.t; crowd(c, 10, -30, -10, -3, 3, 0, { kinds: ['halk', 'halk2', 'halk'], expr: 'grin', dx: (i) => k * 14 + i * 0.2 });
    } },
    { u: 0.4, at: 'saray', light: ROOM, cam: [[[0, 1.6, 2.8], [0, 1.4, -2], 42], [[0, 1.6, 2.0], [0, 1.4, -2], 38]], act: (c) => {
      c.P('sultan', { expr: 'grin', L: 'reach' }, [-0.9, 0, -2.0]); c.P('rahip', { expr: 'grin', L: 'reach' }, [0.9, 0, -1.9], { flip: true });
    } },
    { u: 0.58, at: 'sehir', light: 'day', W: { minare: true }, cam: [[[-8, 2.6, 5.5], [2, 1.4, -1], 44], [[0, 2.6, 5.5], [10, 1.4, -1], 44]], act: (c) => {
      crowd(c, 16, -16, 20, -4, 4, 0, { kinds: ['halk', 'halk2', 'rahip', 'vezir', 'yeniceri', 'grant'], expr: 'grin' });
    } },
    { u: 0.8, at: 'sehir', light: 'golden', W: { minare: true }, cam: [[[10, 12, -40], [40, 14, 36], 44], [[20, 9, -30], [40, 16, 36], 44]] },
  ],
  sonuc: [
    { u: 0, at: 'sehir', light: 'golden', W: { minare: false }, cam: [[[-20, 2.6, 7], [-10, 2, 0], 42], [[6, 2.6, 7], [16, 2, 0], 42]], act: (c) => {
      const x = lerp(-14, 12, c.t), ph = (c.f / 26) % 1;
      c.C('horse' + q(ph, 1), (p) => c.T.horseCard(p, { ph: q(ph, 1) }), [x, 0, 0], { s: 1.1, order: 2 });
      c.P('sultan', { expr: 'neutral', L: 'hang' }, [x - 0.1, 0.45, -0.1], { s: 0.8, order: 1 });
      crowd(c, 10, -16, 16, -6, -4, 0, { expr: 'grin', L: 'wave' });
    } },
    { u: 0.16, at: 'sehir', light: 'golden', W: { minare: false }, cam: [[[43, 1.9, 9], [40, 1.8, 15], 40], [[42.4, 1.8, 10.2], [40, 1.8, 15], 36]], focus: [40, 1.5, 15], act: (c) => {
      c.P('sultan', { expr: 'neutral', L: c.t > 0.3 ? 'up' : 'hang', R: 'hang', headTilt: 6 }, [40, 0, 15]);
    }, fx: (c) => { if (c.t > 0.35 && c.t < 0.7) { const k = q(ramp(c.t, 0.35, 0.7), 2); c.FX('soil' + k, (p) => c.T.fxDust(p, k, '#a88a5a'), [39.7, 1.3, 15.3], 0.5); } } },
    { u: 0.3, at: 'sehir', light: 'golden', cam: [[[40, 1.7, 12], [40, 1.75, 15], 36], [[40, 1.75, 13], [40, 1.8, 15], 28]], focus: [40, 1.75, 15], act: (c) => {
      c.P('sultan', { expr: 'grin', L: 'hip', R: 'hip' }, [40, 0, 15]);
    }, fx: (c) => { if (c.t > 0.4 && c.t < 0.8) c.FX('st', (p) => c.T.fxStars(p, q(ramp(c.t, 0.4, 0.8), 2)), [40.4, 2.6, 15.2], 0.8); } },
    { u: 0.44, at: 'harita', light: 'day', cam: [[[0, 46, 18], [0, 0, 0], 40], [[0, 52, 20], [0, 0, 0], 42]], W: (t) => ({ map: { labels: true, ottoman: true, arrow: [700, 1200, 1700, 1700, '#d9a845', E.smooth(ramp(t, 0.3, 0.9))] } }) },
    { u: 0.62, at: 'sur', light: 'golden', W: { breach: 0.9, ottomanFlags: 2 }, cam: [[[-50, 4, 64], [-36, 3, 44], 44], [[-46, 4, 60], [-36, 6, 30], 44]] },
    { u: 0.76, at: 'tepe', light: 'dusk', W: { haul: 0.5 }, cam: [[[-4, 21, 30], [2, 19, 0], 40], [[-2, 20.5, 26], [2, 19.5, 0], 36]], act: (c) => haulers(c) },
    { u: 0.88, at: 'saray', light: ROOM, cam: [[[0, 1.6, 2.4], [0, 1.5, -2.3], 40], [[0, 1.6, 1.6], [0, 1.55, -2.3], 36]], focus: [0, 1.5, -2.3], act: (c) => {
      c.P('sultan', { expr: 'grin', L: 'wave', wv: q(c.f * 0.35 % 6.283, 1), R: 'hip' }, [0, 0, -2.3]);
    } },
  ],
};

// tepe helpers (hill height along x, same formula as world.js)
function hy(dx) { const a = dx / (70 * 1.6), b = 10 / (70 * 0.9), k = 1 - a * a - b * b; return k > 0 ? -52 + 70 * Math.sqrt(k) : -1; }
function haulers(c) {
  const x = -50 + c.W.haul * 100, ph = (c.f / 30) % 1;
  for (let i = 0; i < 6; i++) { const ox = x + 10 + i * 3; c.C('ox' + (i % 3) + q((ph + i * 0.2) % 1, 1), (p) => c.T.oxCard(p, { ph: (ph + i * 0.2) % 1, seed: i }), [ox, Math.max(0.2, hy(ox)), 2.4 + (i % 2) * 1.6], { s: 0.75 }); }
  for (let i = 0; i < 6; i++) { const px = x + 8 + i * 2.6; c.P(i % 2 ? 'yeniceri' : 'yeniceri2', { seed: i, expr: 'stern', L: 'reach', R: 'reach' }, [px, Math.max(0.2, hy(px)), 4.6]); }
}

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
const base = (f) => ({
  hisar: f < SEC.hisar.a ? 0 : 1, minare: f >= SEC.sonra.a, relief: f < SEC.deniz.a ? 0 : 1, haul: f < SEC.gemiler.a ? 0 : 1,
  ottInHorn: f >= atU('gemiler', 0.56), breach: f < atU('top', 0.8) ? 0 : 0.4, ottomanFlags: 0, siege: 0, cannonRoad: 0, map: { labels: true },
});
export const worldAt = (f) => {
  const S = shotAt(f), t = tOf(S, f), W = base(f);
  const w = typeof S.W === 'function' ? S.W(t) : S.W; if (w) Object.assign(W, w);
  if (S.at === 'dokum' && !w) W.cannonRoad = 0;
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
// camera that rides beside the haul ship (h0..h1 haul progress over the shot)
function haulCam(h0, h1, close = 0) {
  return (_, t) => { const x = -50 + lerp(h0, h1, t) * 100, y = Math.max(0.2, hy(x)), o = LOC.tepe;
    return close ? { pos: [o[0] + x - 4, o[1] + y + 4.5, 13], look: [o[0] + x + 2, o[1] + y + 2.5, 0], fov: 44 } : { pos: [o[0] + x - 10, o[1] + y + 6, 30], look: [o[0] + x + 6, o[1] + y + 2, 0], fov: 44 }; };
}

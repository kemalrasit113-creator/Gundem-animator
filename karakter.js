// Gündem Animatör — kanalın sunucu karakteri "Deniz" (karizmatik mühendis), three.js ile.
// Ayrı, şeffaf bir tuvale çizilir; videonun sağ alt köşesinde her videoda aynı görünür.
import * as THREE from './lib/three.module.min.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = x => x * x * (3 - 2 * x);
const lerp = (a, b, k) => a + (b - a) * k;

export const ACTIONS = { bekle: 'rahat duruş', el_salla: 'el sallar (selam/veda)', goster: 'yapıyı eliyle gösterir', dusun: 'eli çenesinde düşünür',
  sasir: 'şaşırır (sorun var!)', basparmak: 'baş parmak + göz kırpma (başardık)', alkis: 'alkışlar', yuru: 'yürür' };

export function createPresenter(width = 480, height = 720, opt = {}) {
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setSize(width, height, false); renderer.setPixelRatio(1); renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, width / height, .1, 50);
  camera.position.set(.6, 1.15, 5.1); camera.lookAt(0, 1.0, 0);
  scene.add(new THREE.HemisphereLight(0xeaf2ff, 0x3a3328, 1.3));
  const key = new THREE.DirectionalLight(0xfff2e0, 2.6); key.position.set(2.5, 4, 3); key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -1.5, right: 1.5, top: 2.5, bottom: -.5, near: .5, far: 12 }); scene.add(key);
  const rim = new THREE.DirectionalLight(0x8fd8ff, 2.2); rim.position.set(-3, 2.5, -2.5); scene.add(rim);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(1.2, 40), new THREE.ShadowMaterial({ opacity: .35 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .6, ...o });
  const skin = M(opt.ten || '#e2ae8c', { roughness: .55 }), shirt = M('#2c4a6e'), vest = M(opt.renk || '#ff7a1a', { roughness: .5 }), stripe = M('#e9eef2', { emissive: 0x666666, roughness: .3 }),
    pants = M('#262b36'), boot = M('#3c2a1d', { roughness: .8 }), helmet = M('#ffb400', { roughness: .3, metalness: .1 }), hair = M(opt.sac || '#2a1b12', { roughness: .8 }),
    white = M('#ffffff', { roughness: .3 }), dark = M('#1b1410', { roughness: .3 }), lip = M('#b5534a', { roughness: .5 }), glass = M('#1a2330', { metalness: .6, roughness: .15 });
  const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; return o; };
  const cap = (r, l, m) => mesh(new THREE.CapsuleGeometry(r, l, 6, 14), m);
  const J = (x, y, z, parent) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };

  const root = new THREE.Group(); scene.add(root);
  const hips = J(0, .9, 0, root);
  // bacaklar
  const leg = s => { const hip = J(s * .09, 0, 0, hips), up = cap(.07, .3, pants); up.position.y = -.2; hip.add(up);
    const knee = J(0, -.42, 0, hip), lo = cap(.062, .3, pants); lo.position.y = -.19; knee.add(lo);
    const b = mesh(new THREE.BoxGeometry(.13, .1, .24), boot, 0, -.42, .04); knee.add(b); return { hip, knee }; };
  const LL = leg(1), RL = leg(-1);
  // gövde
  const torso = J(0, 0, 0, hips);
  const body = cap(.17, .26, shirt); body.position.y = .28; body.scale.set(1.08, 1, .72); torso.add(body);
  const v = cap(.178, .24, vest); v.position.y = .26; v.scale.set(1.1, 1, .76); torso.add(v);
  for (const y of [.17, .3]) { const s = mesh(new THREE.CylinderGeometry(.197, .197, .028, 28, 1, true), stripe, 0, y, 0); s.scale.set(1, 1, .76); torso.add(s); }
  torso.add(mesh(new THREE.BoxGeometry(.05, .3, .02), shirt, 0, .3, .135));
  const belt = mesh(new THREE.CylinderGeometry(.165, .165, .05, 24), M('#1d1d1d'), 0, .02, 0); belt.scale.set(1.08, 1, .74); torso.add(belt);
  // kafa
  const neck = J(0, .5, 0, torso); neck.add(mesh(new THREE.CylinderGeometry(.05, .055, .08, 12), skin, 0, .03, 0));
  const head = J(0, .2, 0, neck); head.scale.setScalar(1.18);
  const face = mesh(new THREE.SphereGeometry(.15, 32, 24), skin); face.scale.set(.95, 1.05, 1); head.add(face);
  const hr = mesh(new THREE.SphereGeometry(.157, 28, 20), hair, 0, .02, -.018); hr.scale.set(1, 1, 1); head.add(hr);
  const fringe = mesh(new THREE.SphereGeometry(.12, 20, 12, 0, Math.PI * 2, 0, Math.PI / 3), hair, .03, .06, .06); fringe.rotation.set(.9, 0, -.3); head.add(fringe);
  for (const s of [-1, 1]) head.add(mesh(new THREE.SphereGeometry(.032, 12, 10), skin, s * .145, -.01, 0));
  const hat = mesh(new THREE.SphereGeometry(.168, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), helmet, 0, .04, 0); head.add(hat);
  const brim = mesh(new THREE.CylinderGeometry(.2, .2, .015, 32), helmet, 0, .045, .03); brim.scale.set(1, 1, 1.15); head.add(brim);
  head.add(mesh(new THREE.BoxGeometry(.03, .05, .3), helmet, 0, .2, 0));
  const eyes = [], pupils = [], brows = [];
  for (const s of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(.03, 16, 12), white, s * .052, .0, .128); e.scale.set(1, 1.15, .55); head.add(e); eyes.push(e);
    const p = mesh(new THREE.SphereGeometry(.019, 12, 10), dark, s * .052, -.002, .143); p.scale.z = .6; head.add(p); pupils.push(p);
    const b = mesh(new THREE.BoxGeometry(.05, .011, .012), hair, s * .053, .047, .136); head.add(b); brows.push(b); }
  head.add(mesh(new THREE.SphereGeometry(.017, 10, 8), skin, 0, -.035, .148));
  const smile = mesh(new THREE.TorusGeometry(.036, .008, 6, 18, Math.PI), lip, 0, -.072, .133); smile.rotation.z = Math.PI; head.add(smile);
  const oMouth = mesh(new THREE.TorusGeometry(.017, .007, 6, 16), lip, 0, -.078, .136); oMouth.scale.y = 1.3; oMouth.visible = false; head.add(oMouth);
  // kollar
  const arm = s => { const sh = J(s * .215, .44, 0, torso), up = cap(.052, .2, shirt); up.position.y = -.14; sh.add(up);
    const pad = mesh(new THREE.SphereGeometry(.062, 14, 10), vest, 0, -.02, 0); sh.add(pad);
    const el = J(0, -.28, 0, sh), fo = cap(.046, .18, shirt); fo.position.y = -.12; el.add(fo);
    const hand = mesh(new THREE.SphereGeometry(.05, 14, 12), skin, 0, -.27, .005); hand.scale.set(.9, 1.1, .75); el.add(hand);
    const th = cap(.017, .04, skin); th.position.set(-s * .005, -.21, .045); th.visible = false; el.add(th); return { sh, el, th, s }; };
  const LA = arm(1), RA = arm(-1);
  // kalem (gösterirken elinde) — basit bir dürbün yerine şık bir tablet
  const tab = mesh(new THREE.BoxGeometry(.16, .22, .015), glass, 0, -.3, .06); tab.rotation.x = -.3; LA.el.add(tab); tab.visible = false;

  /* ---------- pozlar: [ileri, yana, dirsek, dirsekYan] ---------- */
  const base = { R: [.06, .14, .28, 0], L: [.06, .14, .28, 0], legs: [0, 0, 0, 0], yaw: -.3, hy: 0, hx: 0, hz: 0, lean: 0, hop: 0, brow: 0, mouth: 'smile', wink: 0, thumb: 0, look: [0, 0] };
  function pose(a, t) {
    const p = JSON.parse(JSON.stringify(base)), br = Math.sin(t * 2.2) * .015;
    p.lean = br; p.hz = Math.sin(t * 1.3) * .03; p.R[1] += Math.sin(t * 1.7) * .02; p.L[1] += Math.sin(t * 1.9 + 1) * .02;
    if (a === 'el_salla') { p.R = [.25, 2.55, .35, .55 * Math.sin(t * 11)]; p.hz = .08; p.hy = -.15; p.brow = .3; p.mouth = 'big'; }
    else if (a === 'goster') { p.R = [1.15, 1.05, .08, 0]; p.yaw = -.55; p.hy = -.5; p.hx = .05; p.brow = .15; p.look = [-.012, 0]; p.L = [.3, .2, 1.3, 0]; p.tab = 1; }
    else if (a === 'dusun') { p.R = [1.05, .2, 2.35, -.2]; p.L = [.35, -.15, 1.45, 0]; p.hz = .16 + Math.sin(t * 2) * .03; p.hx = -.08; p.brow = -.2; p.look = [.006, .012]; p.mouth = 'flat'; }
    else if (a === 'sasir') { p.R = [.75, .65, 1.95, 0]; p.L = [.75, .65, 1.95, 0]; p.lean = -.16; p.hx = -.12; p.hop = Math.max(0, Math.sin(clamp(t * 4) * Math.PI)) * .06; p.brow = .9; p.mouth = 'o'; p.eyesBig = 1; }
    else if (a === 'basparmak') { p.R = [1.05, .3, 1.5, 0]; p.thumb = 1; p.wink = clamp((t - .4) / .15) * clamp((1.2 - t) / .15); p.hz = -.1; p.hy = -.1; p.mouth = 'big'; p.brow = .2; }
    else if (a === 'alkis') { const k = Math.abs(Math.sin(t * 9)); p.R = [1.25, -.1 - k * .25, .7, 0]; p.L = [1.25, -.1 - k * .25, .7, 0]; p.mouth = 'big'; p.hop = Math.abs(Math.sin(t * 4.5)) * .02; p.brow = .3; }
    else if (a === 'yuru') { const w = Math.sin(t * 7); p.legs = [w * .5, Math.max(0, -w) * .7, -w * .5, Math.max(0, w) * .7]; p.R = [-w * .45, .1, .35, 0]; p.L = [w * .45, .1, .35, 0]; p.hop = Math.abs(Math.cos(t * 7)) * .025; p.yaw = -1.2; }
    return p;
  }
  const mixP = (A, B, k) => { const o = {}; for (const key in B) { const a = A[key], b = B[key]; o[key] = Array.isArray(b) ? b.map((x, i) => lerp(a?.[i] ?? x, x, k)) : typeof b === 'number' ? lerp(a ?? b, b, k) : (k < .5 ? a ?? b : b); } return o; };
  function applyArm(A, p) { const [f, sd, e, ez] = p; A.sh.rotation.set(-f, 0, A.s * sd); A.el.rotation.set(-e, 0, A.s * ez); }

  // zaman çizelgesi: [{start, act}]
  let tl = [{ start: 0, act: 'bekle' }], showFrom = 0, showTo = 1e9;
  function setTimeline(list, from = 0, to = 1e9) { tl = (list && list.length ? list : [{ start: 0, act: 'bekle' }]).slice().sort((a, b) => a.start - b.start); showFrom = from; showTo = to; }
  function render(t) {
    let i = 0; for (let j = 0; j < tl.length; j++) if (t >= tl[j].start) i = j;
    const cur = tl[i], prev = tl[i - 1], lt = t - cur.start, k = prev ? smooth(clamp(lt / .35)) : 1;
    const P = prev ? mixP(pose(prev.act, t - prev.start), pose(cur.act, lt), k) : pose(cur.act, lt);
    applyArm(RA, P.R); applyArm(LA, P.L);
    LL.hip.rotation.x = -P.legs[0]; LL.knee.rotation.x = P.legs[1]; RL.hip.rotation.x = -P.legs[2]; RL.knee.rotation.x = P.legs[3];
    root.rotation.y = P.yaw; torso.rotation.set(P.lean, 0, 0); head.rotation.set(P.hx, P.hy, P.hz); hips.position.y = .9 + P.hop;
    const blink = (t % 3.4) < .12 ? .1 : 1, big = (P.eyesBig || 0) * .35 + 1;
    eyes.forEach((e, j) => { const w = j === 0 ? 1 - P.wink * .92 : 1; e.scale.set(big, 1.15 * blink * w * big, .55); pupils[j].scale.set(big * .9, blink * w, .6); pupils[j].position.x = (j ? 1 : -1) * .052 + P.look[0]; pupils[j].position.y = -.002 + P.look[1]; });
    brows.forEach((b, j) => { b.position.y = .047 + P.brow * .022; b.rotation.z = (j ? 1 : -1) * P.brow * -.25; });
    smile.visible = P.mouth !== 'o'; oMouth.visible = P.mouth === 'o'; smile.scale.set(P.mouth === 'big' ? 1.25 : P.mouth === 'flat' ? .8 : 1, P.mouth === 'big' ? 1.5 : P.mouth === 'flat' ? .35 : 1, 1);
    RA.th.visible = P.thumb > .5; tab.visible = (P.tab || 0) > .5;
    // giriş (aşağıdan yükselir) ve çıkış
    const inK = smooth(clamp((t - showFrom) / .45)), outK = smooth(clamp((showTo - t) / .45)), s = Math.min(inK, outK);
    root.scale.setScalar(Math.max(.001, s)); root.position.y = (1 - s) * -.4;
    renderer.render(scene, camera); return canvas;
  }
  return { canvas, render, setTimeline };
}

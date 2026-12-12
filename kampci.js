// Gündem Animatör — doğada yaşayan, sığınak yapan kampçı kız "Yaprak", three.js ile.
// Telif yok: hiçbir hazır model, doku ya da çizim kullanılmaz; her parça bu dosyada kodla oluşturulur.
// Arayüz karakter.js (Deniz) ile aynıdır: createPresenter() -> { canvas, render(t), setTimeline(list, from, to) }.
import * as THREE from './lib/three.module.min.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = x => x * x * (3 - 2 * x);
const lerp = (a, b, k) => a + (b - a) * k;

export const NAME = 'Yaprak';
export const ACTIONS = { bekle: 'rahat duruş', el_salla: 'el sallar (selam/veda)', goster: 'sığınağı eliyle gösterir', dusun: 'eli çenesinde düşünür',
  sasir: 'şaşırır (sorun var!)', basparmak: 'kollar havada: başardık!', alkis: 'alkışlar', yuru: 'yürür' };

const C = { skin: '#f0c4a0', cheek: '#ff8f8f', hair: '#6b3a1e', hat: '#8a7a4a', band: '#5a4a2a', pants: '#56613a', boot: '#6a4127', sole: '#2b211b',
  scarf: '#e8a33a', pack: '#c8642e', packDark: '#8e4320', mat: '#2f8f87', rope: '#d9c391', eye: '#2a1a12', lip: '#b8565a' };

function plaidTex() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  g.fillStyle = '#b8332e'; g.fillRect(0, 0, 64, 64);
  g.fillStyle = 'rgba(30,20,25,.55)'; g.fillRect(0, 20, 64, 22); g.fillRect(20, 0, 22, 64);
  g.fillStyle = 'rgba(30,20,25,.35)'; g.fillRect(0, 26, 64, 10); g.fillRect(26, 0, 10, 64);
  g.fillStyle = 'rgba(255,215,140,.55)'; g.fillRect(0, 52, 64, 2); g.fillRect(52, 0, 2, 64);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export async function createPresenter(width = 480, height = 720) {
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setSize(width, height, false); renderer.setPixelRatio(1); renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(24, width / height, .1, 50);
  camera.position.set(.5, 1.1, 5.2); camera.lookAt(0, .9, 0);
  scene.add(new THREE.HemisphereLight(0xeaf2ff, 0x3a3328, 1.35));
  const key = new THREE.DirectionalLight(0xfff2e0, 2.7); key.position.set(2.5, 4, 3); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.normalBias = .02;
  Object.assign(key.shadow.camera, { left: -1.5, right: 1.5, top: 2.5, bottom: -.5, near: .5, far: 12 }); scene.add(key);
  const rim = new THREE.DirectionalLight(0xa8ffd0, 2.0); rim.position.set(-3, 2.5, -2.5); scene.add(rim);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(1.2, 40), new THREE.ShadowMaterial({ opacity: .35 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  // ---------- yardımcılar ----------
  const M = {}, mat = (c, o = {}) => M[c + JSON.stringify(o)] || (M[c + JSON.stringify(o)] = new THREE.MeshStandardMaterial({ color: c, roughness: .7, metalness: 0, ...o }));
  const plaid = new THREE.MeshStandardMaterial({ map: plaidTex(), roughness: .8 });
  function part(geo, m, x = 0, y = 0, z = 0, parent) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; if (parent) parent.add(o); return o; }
  const grp = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
  const cap = (r, len) => new THREE.CapsuleGeometry(r, Math.max(.001, len), 6, 14);
  const sph = (r, ws = 20, hs = 14) => new THREE.SphereGeometry(r, ws, hs);

  // ---------- iskelet ----------
  const root = new THREE.Group(); scene.add(root);
  const hips = grp(root, 0, .815, 0);
  part(cap(.135, .08), mat(C.pants), 0, .02, 0, hips).scale.set(1.15, 1, .85);
  part(new THREE.CylinderGeometry(.152, .152, .045, 24), mat('#3b2a1c'), 0, .1, 0, hips).scale.set(1.08, 1, .82);   // kemer
  part(new THREE.BoxGeometry(.05, .04, .02), mat('#c9a24a', { metalness: .7, roughness: .3 }), 0, .1, .127, hips);  // toka

  const leg = {};
  for (const s of [1, -1]) {   // 1 = karakterin solu (+x), -1 = sağı
    const L = grp(hips, s * .085, 0, 0);
    part(cap(.078, .2), mat(C.pants), 0, -.18, 0, L);
    part(new THREE.BoxGeometry(.05, .07, .03), mat('#4a5432'), s * .07, -.2, .02, L).rotation.y = s * .9;   // kargo cebi
    const K = grp(L, 0, -.36, 0);
    part(cap(.066, .2), mat(C.pants), 0, -.15, 0, K);
    part(sph(.072, 16, 12), mat(C.pants), 0, 0, 0, K);   // diz
    part(new THREE.CylinderGeometry(.07, .066, .1, 16), mat(C.boot), 0, -.33, 0, K);
    part(new THREE.CylinderGeometry(.074, .074, .025, 16), mat('#e8dcc0'), 0, -.28, 0, K);   // yün çorap kıvrımı
    part(new THREE.BoxGeometry(.12, .085, .21), mat(C.boot), 0, -.4, .035, K);
    part(new THREE.BoxGeometry(.128, .025, .22), mat(C.sole), 0, -.44, .035, K);
    leg[s] = { L, K };
  }

  const spine = grp(hips, 0, .08, 0);
  const torso = part(cap(.15, .2), plaid, 0, .2, 0, spine); torso.scale.set(1.12, 1, .82);
  part(new THREE.BoxGeometry(.012, .3, .01), mat('#7a1f1c'), 0, .2, .125, spine);    // düğme hattı
  for (let i = 0; i < 4; i++) part(sph(.01, 8, 6), mat('#efe6d2'), 0, .09 + i * .075, .13, spine);
  for (const s of [1, -1]) part(new THREE.BoxGeometry(.07, .06, .015), plaid, s * .075, .29, .118, spine);   // göğüs cepleri

  // sırt çantası + rulo mat + halat
  const pack = grp(spine, 0, .2, -.15);
  part(new THREE.BoxGeometry(.26, .32, .13), mat(C.pack), 0, 0, -.04, pack);
  part(new THREE.BoxGeometry(.2, .12, .04), mat(C.packDark), 0, -.07, -.12, pack);
  part(new THREE.BoxGeometry(.27, .07, .14), mat(C.packDark), 0, .14, -.04, pack);
  const roll = part(new THREE.CylinderGeometry(.06, .06, .36, 18), mat(C.mat), 0, .22, -.05, pack); roll.rotation.z = Math.PI / 2;
  for (const s of [1, -1]) { part(new THREE.TorusGeometry(.062, .008, 6, 18), mat('#3b2a1c'), s * .12, .22, -.05, pack).rotation.y = Math.PI / 2;
    part(new THREE.BoxGeometry(.035, .3, .02), mat(C.packDark), s * .1, .02, .085, pack); }   // askılar
  const rope = part(new THREE.TorusGeometry(.065, .018, 8, 22), mat(C.rope, { roughness: .95 }), -.15, -.04, -.04, pack); rope.rotation.y = Math.PI / 2;
  part(new THREE.TorusGeometry(.05, .014, 8, 22), mat(C.rope, { roughness: .95 }), -.155, -.04, -.04, pack).rotation.y = Math.PI / 2;

  const chest = grp(spine, 0, .36, 0);
  // boyun atkısı (fular)
  part(new THREE.TorusGeometry(.075, .028, 10, 22), mat(C.scarf), 0, .03, 0, chest).rotation.x = Math.PI / 2;
  const knot = part(new THREE.ConeGeometry(.055, .1, 4), mat(C.scarf), 0, -.03, .085, chest); knot.rotation.x = Math.PI; knot.rotation.y = Math.PI / 4;

  const arm = {};
  for (const s of [1, -1]) {
    const S = grp(chest, s * .19, 0, 0);
    part(sph(.062), plaid, 0, 0, 0, S);
    part(cap(.052, .17), plaid, 0, -.14, 0, S);
    const E = grp(S, 0, -.28, 0);
    part(new THREE.CylinderGeometry(.058, .055, .06, 16), plaid, 0, -.005, 0, E);   // kıvrılmış kol
    part(cap(.042, .16), mat(C.skin, { roughness: .55 }), 0, -.12, 0, E);
    part(new THREE.CylinderGeometry(.046, .046, .025, 14), mat('#3b2a1c'), 0, -.19, 0, E).visible = s === 1;   // sol bilekte deri bileklik
    const H = grp(E, 0, -.25, 0);
    const palm = part(sph(.048), mat(C.skin, { roughness: .55 }), 0, 0, 0, H); palm.scale.set(.9, 1.1, .7);
    const thumb = part(cap(.016, .03), mat(C.skin, { roughness: .55 }), -s * .04, .01, .02, H); thumb.rotation.z = s * .6;
    arm[s] = { S, E, H, thumb };
  }

  // ---------- baş ----------
  const neck = grp(chest, 0, .05, 0);
  part(new THREE.CylinderGeometry(.045, .05, .08, 14), mat(C.skin, { roughness: .55 }), 0, .02, 0, neck);
  const head = grp(neck, 0, .1, 0);
  const skinM = mat(C.skin, { roughness: .55 });
  const skull = part(sph(.155, 32, 24), skinM, 0, .06, 0, head); skull.scale.set(1, 1.02, .97);
  part(sph(.06, 18, 12), skinM, 0, .0, .045, head).scale.set(1.6, .9, 1.25);   // çene/yanak dolgunluğu
  for (const s of [1, -1]) part(sph(.03, 12, 10), skinM, s * .152, .05, 0, head).scale.set(.6, 1, .8);   // kulak
  part(sph(.018, 12, 10), mat('#e8b08c', { roughness: .55 }), 0, .03, .155, head);   // burun
  const eyes = [], brows = [];
  for (const s of [1, -1]) {
    const e = grp(head, s * .056, .08, .132);
    part(sph(.026, 16, 12), mat(C.eye, { roughness: .25 }), 0, 0, 0, e).scale.set(1, 1.25, .6);
    part(sph(.008, 8, 6), mat('#ffffff', { emissive: '#ffffff', emissiveIntensity: .6 }), s * -.007, .012, .014, e);
    eyes.push(e);
    const b = part(new THREE.BoxGeometry(.05, .011, .012), mat(C.hair), s * .058, .135, .138, head); b.rotation.z = s * -.12; brows.push(b);
    const ck = part(new THREE.CircleGeometry(.024, 16), mat(C.cheek, { transparent: true, opacity: .45, depthWrite: false }), s * .088, .022, .133, head); ck.rotation.y = s * .55; ck.castShadow = false;
    for (let i = 0; i < 3; i++) { const f = part(new THREE.CircleGeometry(.0045, 6), mat('#b77850'), s * (.07 + i * .014), .045 - (i % 2) * .01, .14 - i * .006, head); f.rotation.y = s * .5; f.castShadow = false; }   // çiller
  }
  const smile = part(new THREE.TorusGeometry(.032, .0065, 6, 16, Math.PI), mat(C.lip), 0, .0, .148, head); smile.rotation.z = Math.PI;
  const mouthO = part(sph(.022, 14, 10), mat('#5a1f24'), 0, -.005, .146, head); mouthO.scale.set(1, 1.2, .5); mouthO.visible = false;

  // saç: arka kubbe + kâkül + omuzdan öne düşen örgü
  const hairM = mat(C.hair, { roughness: .85 });
  part(new THREE.SphereGeometry(.168, 32, 20, 0, Math.PI * 2, 0, Math.PI * .58), hairM, 0, .065, -.012, head).rotation.x = -.35;
  for (let i = -2; i <= 2; i++) { const b = part(sph(.05, 12, 8), hairM, i * .045, .17 - Math.abs(i) * .012, .1, head); b.scale.set(1.1, .65, .7); }
  // yanlardan omuza inen saç
  for (const s of [1, -1]) { const sd = part(cap(.06, .14), hairM, s * .13, -.04, -.05, head); sd.scale.set(.7, 1, 1); sd.rotation.z = s * .12; }
  part(cap(.13, .1), hairM, 0, -.05, -.08, head).scale.set(1.05, 1, .6);
  const braid = grp(head, -.12, -.02, .0); braid.rotation.z = -.25; braid.rotation.x = -.75;
  for (let i = 0; i < 6; i++) part(sph(.04 - i * .003, 12, 8), hairM, Math.sin(i * 1.6) * .006, -.03 - i * .052, 0, braid).scale.set(1, 1.15, 1);
  part(new THREE.TorusGeometry(.022, .008, 6, 12), mat(C.scarf), 0, -.32, 0, braid).rotation.x = Math.PI / 2;   // saç lastiği
  part(sph(.03, 10, 8), hairM, 0, -.36, 0, braid).scale.set(.8, 1.4, .8);

  // geniş kenarlı kampçı şapkası
  const hat = grp(head, 0, .175, -.005); hat.rotation.x = -.12;
  part(new THREE.CylinderGeometry(.27, .275, .014, 40), mat(C.hat, { roughness: .9 }), 0, 0, 0, hat);
  part(new THREE.CylinderGeometry(.12, .16, .12, 32), mat(C.hat, { roughness: .9 }), 0, .065, 0, hat);
  part(new THREE.CylinderGeometry(.162, .165, .03, 32), mat(C.band), 0, .022, 0, hat);
  const leaf = part(new THREE.SphereGeometry(.04, 10, 6), mat('#4f9a3a'), .15, .05, .05, hat); leaf.scale.set(.35, 1, .12); leaf.rotation.z = -.5;   // bantta yaprak

  // ---------- pozlar ----------
  // her poz: kollar {f: öne, o: yana, b: dirsek}, bacaklar {f, k: diz}, gövde/baş açıları, yukarı zıplama
  const base = () => ({ lf: 0, lo: .12, lb: .15, rf: 0, ro: .12, rb: .15, lgL: 0, kL: 0, lgR: 0, kR: 0, sx: 0, sy: 0, sz: 0, hx: 0, hy: 0, hz: 0, up: 0, yaw: -.3, mouth: 0, brow: 0 });
  const POSE = {
    bekle(t) { const p = base(), b = Math.sin(t * 1.8); p.sx = b * .015; p.hz = Math.sin(t * .9) * .05; p.hy = Math.sin(t * .6) * .12; p.lo = .14 + b * .02; p.ro = .14 + b * .02; p.lgR = .06; p.kR = .1; p.sz = .03; return p; },
    el_salla(t) { const p = POSE.bekle(t); p.ro = 2.5; p.rf = .2; p.rb = .5 + Math.sin(t * 9) * .45; p.hz = -.12; p.hy = 0; p.yaw = -.2; return p; },
    goster(t) { const p = POSE.bekle(t); p.ro = 1.1; p.rf = .9; p.rb = .12; p.lo = .1; p.lf = .1; p.hy = -.5; p.hx = .05; p.sy = -.15; p.yaw = -.5; return p; },
    dusun(t) { const p = POSE.bekle(t); p.rf = 1.25; p.ro = -.65; p.rb = 2.45; p.lf = .55; p.lo = -.35; p.lb = 1.55; p.hz = .14 + Math.sin(t * 2) * .03; p.hx = -.1; p.hy = .15; p.brow = 1; return p; },
    sasir(t) { const p = base(), j = Math.max(0, Math.sin(clamp(t * 2.5) * Math.PI)); p.up = j * .07; p.lf = .9; p.lo = .5; p.lb = 2.1; p.rf = .9; p.ro = .5; p.rb = 2.1; p.sx = -.12; p.hx = -.12; p.mouth = 1; p.brow = -1; p.kL = j * .3; p.kR = j * .3; p.yaw = -.25; return p; },
    basparmak(t) { const p = base(), b = Math.abs(Math.sin(t * 5)); p.up = b * .06; p.lo = 2.6; p.lb = .25; p.ro = 2.6; p.rb = .25; p.lf = .15; p.rf = .15; p.hx = -.15; p.mouth = .6; p.kL = b * .25; p.kR = b * .25; p.yaw = -.2; return p; },
    alkis(t) { const p = base(), k = Math.abs(Math.sin(t * 8)); p.lf = 1.1; p.rf = 1.1; p.lb = 1.1; p.rb = 1.1; p.lo = -.2 + .35 * (1 - k); p.ro = -.2 + .35 * (1 - k); p.mouth = .6; p.up = Math.abs(Math.sin(t * 4)) * .015; p.yaw = -.2; return p; },
    yuru(t) { const p = base(), w = Math.sin(t * 7); p.lgL = w * .5; p.lgR = -w * .5; p.kL = Math.max(0, -w) * .7 + .05; p.kR = Math.max(0, w) * .7 + .05; p.lf = -w * .45; p.rf = w * .45; p.lb = .35; p.rb = .35; p.up = Math.abs(Math.cos(t * 7)) * .025; p.sy = w * .08; p.yaw = -1.15; return p; }
  };
  const mix = (a, b, k) => { const o = {}; for (const key in a) o[key] = lerp(a[key], b[key], k); return o; };
  function apply(p) {
    for (const s of [1, -1]) {
      const A = arm[s], f = s === 1 ? p.lf : p.rf, o = s === 1 ? p.lo : p.ro, b = s === 1 ? p.lb : p.rb;
      A.S.rotation.set(-f, 0, s * o); A.E.rotation.set(-b, 0, 0);
      const G = leg[s]; G.L.rotation.set(-(s === 1 ? p.lgL : p.lgR), 0, s * .03); G.K.rotation.set(s === 1 ? p.kL : p.kR, 0, 0);
    }
    spine.rotation.set(p.sx, p.sy, p.sz); head.rotation.set(p.hx, p.hy, p.hz);
    mouthO.visible = p.mouth > .5; smile.visible = !mouthO.visible; mouthO.scale.set(1, .9 + p.mouth * .5, .5);
    brows[0].position.y = brows[1].position.y = .135 + Math.max(0, -p.brow) * .015;
    brows[0].rotation.z = -.12 + p.brow * .18; brows[1].rotation.z = .12 - p.brow * .18 * .3;
  }

  let tl = [{ start: 0, act: 'bekle' }], showFrom = 0, showTo = 1e9;
  function setTimeline(list, from = 0, to = 1e9) { tl = (list && list.length ? list : [{ start: 0, act: 'bekle' }]).slice().sort((a, b) => a.start - b.start); showFrom = from; showTo = to; }
  function render(t) {
    let i = 0; for (let j = 0; j < tl.length; j++) if (t >= tl[j].start) i = j;
    const cur = tl[i], prev = tl[i - 1], lt = t - cur.start, k = prev ? smooth(clamp(lt / .4)) : 1;
    const P = a => (POSE[a] || POSE.bekle);
    const pc = P(cur.act)(lt), p = prev ? mix(P(prev.act)(t - prev.start), pc, k) : pc;
    apply(p);
    const blink = (t % 3.4) < .11 ? .12 : 1; for (const e of eyes) e.scale.y = blink * (p.mouth > .5 ? 1.25 : 1);
    const inK = smooth(clamp((t - showFrom) / .45)), outK = smooth(clamp((showTo - t) / .45)), s = Math.min(inK, outK);
    root.scale.setScalar(Math.max(.001, s)); root.position.y = (1 - s) * -.4 + p.up; root.rotation.y = p.yaw;
    renderer.render(scene, camera); return canvas;
  }
  return { canvas, render, setTimeline, name: NAME };
}

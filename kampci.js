// Gündem Animatör — doğada yaşayan, sığınak yapan kampçı kız "Yaprak", three.js ile.
// Görünüş: uzun dalgalı kızıl saç, lacivert ceket, beyaz gömlek, turuncu kravat, turkuaz ekose etek + koyu tayt, parlak siyah uzun bot.
// Telif yok: hiçbir hazır model, doku ya da çizim kullanılmaz; her parça bu dosyada kodla oluşturulur.
// Arayüz karakter.js (Deniz) ile aynıdır: createPresenter() -> { canvas, render(t), setTimeline(list, from, to) }.
import * as THREE from './lib/three.module.min.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = x => x * x * (3 - 2 * x);
const lerp = (a, b, k) => a + (b - a) * k;

export const NAME = 'Yaprak';
export const ACTIONS = { bekle: 'rahat duruş', el_salla: 'el sallar (selam/veda)', goster: 'sığınağı eliyle gösterir', dusun: 'eli çenesinde düşünür',
  sasir: 'şaşırır (sorun var!)', basparmak: 'kollar havada: başardık!', alkis: 'alkışlar', yuru: 'yürür' };

const C = { skin: '#f3c9a8', cheek: '#ff8f8f', hair: '#c8401c', hairHi: '#e8622e', jacket: '#2e3550', shirt: '#f2efe8', tie: '#ff6a2a',
  tights: '#26262e', boot: '#16161a', sole: '#0c0c0e', rope: '#d9c391', pouch: '#6a4127', eye: '#2b5a3a', lip: '#c4555a' };

function plaidTex() {   // turkuaz ekose (etek)
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  g.fillStyle = '#2f8a86'; g.fillRect(0, 0, 64, 64);
  g.fillStyle = 'rgba(20,30,60,.5)'; g.fillRect(0, 18, 64, 20); g.fillRect(18, 0, 20, 64);
  g.fillStyle = 'rgba(20,30,60,.3)'; g.fillRect(0, 24, 64, 8); g.fillRect(24, 0, 8, 64);
  g.fillStyle = 'rgba(255,170,90,.7)'; g.fillRect(0, 50, 64, 2); g.fillRect(50, 0, 2, 64);
  g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, 6, 64, 1); g.fillRect(6, 0, 1, 64);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 1.5); t.colorSpace = THREE.SRGBColorSpace; return t;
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
  part(cap(.13, .06), mat(C.tights), 0, .02, 0, hips).scale.set(1.15, 1, .85);
  // pileli turkuaz ekose etek (altında koyu tayt)
  const skirt = part(new THREE.CylinderGeometry(.152, .25, .25, 18, 1, true), new THREE.MeshStandardMaterial({ map: plaidTex(), roughness: .85, flatShading: true, side: THREE.DoubleSide }), 0, -.03, 0, hips);
  skirt.scale.set(1.05, 1, .85);
  part(new THREE.CylinderGeometry(.158, .158, .04, 24), mat('#1a1a1e', { roughness: .4 }), 0, .1, 0, hips).scale.set(1.06, 1, .84);   // kemer
  part(new THREE.BoxGeometry(.05, .035, .02), mat('#c9c9cf', { metalness: .8, roughness: .3 }), 0, .1, .135, hips);   // toka
  // belde kampçı takımı: halat ve alet çantası
  const rope = part(new THREE.TorusGeometry(.055, .016, 8, 22), mat(C.rope, { roughness: .95 }), -.16, .02, .04, hips); rope.rotation.y = Math.PI / 2 - .3;
  part(new THREE.TorusGeometry(.042, .013, 8, 22), mat(C.rope, { roughness: .95 }), -.165, .02, .04, hips).rotation.y = Math.PI / 2 - .3;
  part(new THREE.BoxGeometry(.07, .08, .05), mat(C.pouch), .15, .05, .06, hips).rotation.y = .5;

  const leg = {};
  for (const s of [1, -1]) {   // 1 = karakterin solu (+x), -1 = sağı
    const L = grp(hips, s * .085, 0, 0);
    part(cap(.072, .2), mat(C.tights, { roughness: .5 }), 0, -.18, 0, L);
    const K = grp(L, 0, -.36, 0);
    part(sph(.066, 16, 12), mat(C.tights, { roughness: .5 }), 0, 0, 0, K);   // diz
    const bootM = mat(C.boot, { roughness: .18, metalness: .1 });   // parlak, dize kadar bağcıklı bot
    part(cap(.066, .22), bootM, 0, -.17, 0, K);
    part(new THREE.CylinderGeometry(.074, .07, .05, 16), bootM, 0, -.04, 0, K);
    for (let i = 0; i < 5; i++) part(new THREE.BoxGeometry(.05, .006, .01), mat('#3a3a42'), 0, -.07 - i * .045, .066, K);   // bağcıklar
    part(new THREE.BoxGeometry(.03, .02, .02), mat('#c9c9cf', { metalness: .8, roughness: .3 }), s * .07, -.05, 0, K);   // toka
    part(new THREE.BoxGeometry(.12, .085, .21), bootM, 0, -.4, .035, K);
    part(new THREE.BoxGeometry(.128, .028, .22), mat(C.sole), 0, -.44, .035, K);
    leg[s] = { L, K };
  }

  const spine = grp(hips, 0, .08, 0);
  // ceket gövdesi + önde beyaz gömlek, kravat ve yakalar
  const torso = part(cap(.148, .2), mat(C.jacket, { roughness: .75 }), 0, .2, 0, spine); torso.scale.set(1.13, 1, .83);
  const shirtF = part(new THREE.CylinderGeometry(.075, .035, .27, 3), mat(C.shirt), 0, .245, .108, spine); shirtF.rotation.y = Math.PI; shirtF.scale.z = .25;   // ceketin açık önünden görünen gömlek (V)
  for (const s of [1, -1]) { const lp = part(new THREE.BoxGeometry(.035, .22, .015), mat('#252b42', { roughness: .7 }), s * .062, .27, .127, spine); lp.rotation.z = s * .3; lp.rotation.x = -.1; }
  for (let i = 0; i < 2; i++) part(sph(.011, 8, 6), mat('#d8b24a', { metalness: .8, roughness: .3 }), .09, .1 + i * .06, .118, spine);
  const tie = part(new THREE.BoxGeometry(.034, .19, .01), mat(C.tie), 0, .245, .132, spine); tie.rotation.z = .08;
  const tip = part(new THREE.ConeGeometry(.03, .05, 4), mat(C.tie), .008, .13, .132, spine); tip.rotation.z = Math.PI; tip.rotation.y = Math.PI / 4; tip.scale.z = .4;

  const chest = grp(spine, 0, .36, 0);
  part(new THREE.CylinderGeometry(.06, .07, .04, 16), mat(C.shirt), 0, .02, .005, chest);   // gömlek yakası
  part(sph(.022, 10, 8), mat(C.tie), 0, -.01, .07, chest).scale.set(1.2, 1, .6);   // kravat düğümü

  const arm = {};
  for (const s of [1, -1]) {
    const S = grp(chest, s * .19, 0, 0); S.rotation.order = 'XZY';
    const jm = mat(C.jacket, { roughness: .75 });
    part(sph(.064), jm, 0, 0, 0, S);
    part(cap(.052, .17), jm, 0, -.14, 0, S);
    const E = grp(S, 0, -.28, 0);
    part(sph(.05, 14, 10), jm, 0, 0, 0, E);
    part(cap(.047, .15), jm, 0, -.11, 0, E);
    part(new THREE.CylinderGeometry(.05, .052, .035, 16), mat(C.shirt), 0, -.2, 0, E);   // gömlek manşeti
    const H = grp(E, 0, -.25, 0);
    const palm = part(sph(.046), mat(C.skin, { roughness: .55 }), 0, 0, 0, H); palm.scale.set(.9, 1.1, .7);
    const thumb = part(cap(.015, .03), mat(C.skin, { roughness: .55 }), -s * .038, .01, .02, H); thumb.rotation.z = s * .6;
    arm[s] = { S, E, H, thumb };
  }

  // ---------- baş ----------
  const neck = grp(chest, 0, .05, 0);
  part(new THREE.CylinderGeometry(.042, .047, .08, 14), mat(C.skin, { roughness: .55 }), 0, .02, 0, neck);
  const head = grp(neck, 0, .1, 0);
  const skinM = mat(C.skin, { roughness: .55 });
  const skull = part(sph(.152, 32, 24), skinM, 0, .06, 0, head); skull.scale.set(.97, 1.04, .96);
  part(sph(.06, 18, 12), skinM, 0, .0, .045, head).scale.set(1.5, .9, 1.2);   // çene/yanak
  part(sph(.016, 12, 10), mat('#eab494', { roughness: .55 }), 0, .035, .152, head);   // burun
  const eyes = [], brows = [];
  for (const s of [1, -1]) {
    const e = grp(head, s * .055, .08, .13);
    part(sph(.03, 16, 12), mat('#ffffff', { roughness: .3 }), 0, 0, -.004, e).scale.set(1, 1.15, .5);
    part(sph(.021, 16, 12), mat(C.eye, { roughness: .2 }), 0, -.002, .006, e).scale.set(1, 1.2, .55);
    part(sph(.011, 10, 8), mat('#101010', { roughness: .2 }), 0, -.002, .014, e).scale.set(1, 1.2, .5);
    part(sph(.006, 8, 6), mat('#ffffff', { emissive: '#ffffff', emissiveIntensity: .7 }), s * -.008, .012, .018, e);
    const lash = part(new THREE.TorusGeometry(.03, .004, 4, 12, Math.PI * .8), mat('#1a0e0a'), 0, .002, .004, e); lash.rotation.z = Math.PI * .1; lash.scale.y = 1.15;   // kirpik
    eyes.push(e);
    const b = part(new THREE.BoxGeometry(.042, .007, .01), mat('#9a3a1a'), s * .058, .148, .134, head); b.rotation.z = s * -.1; brows.push(b);
    const ck = part(new THREE.CircleGeometry(.022, 16), mat(C.cheek, { transparent: true, opacity: .4, depthWrite: false }), s * .085, .025, .132, head); ck.rotation.y = s * .55; ck.castShadow = false;
  }
  const smile = part(new THREE.TorusGeometry(.028, .007, 6, 16, Math.PI), mat(C.lip), 0, .0, .146, head); smile.rotation.z = Math.PI;
  const mouthO = part(sph(.02, 14, 10), mat('#5a1f24'), 0, -.005, .145, head); mouthO.scale.set(1, 1.2, .5); mouthO.visible = false;

  // saç: uzun, dalgalı, hacimli kızıl saç (sırtın ortasına kadar)
  const hairM = mat(C.hair, { roughness: .6 }), hairH = mat(C.hairHi, { roughness: .6 });
  part(new THREE.SphereGeometry(.168, 32, 20, 0, Math.PI * 2, 0, Math.PI * .6), hairM, 0, .07, -.015, head).rotation.x = -.3;
  // yana taranmış kâkül
  for (let i = 0; i < 5; i++) { const b = part(sph(.055, 12, 8), i % 2 ? hairH : hairM, -.08 + i * .042, .175 - i * .012, .095 - Math.abs(i - 2) * .01, head); b.scale.set(1.1, .6, .7); b.rotation.z = -.4; }
  part(sph(.05, 12, 8), hairM, .12, .1, .09, head).scale.set(.6, 1.3, .6);
  // tek parça, dalgalı, aşağı doğru açılan saç perdesi (ön tarafı yüze açık)
  function curtain(th0, thL, top, bot, rTop, rBot, wave, ph, mtl) {
    const H = top - bot, g = new THREE.CylinderGeometry(rTop, rBot, H, 64, 28, true, th0, thL), P = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const k = (H / 2 - v.y) / H, th = Math.atan2(v.x, v.z), r = Math.hypot(v.x, v.z);
      const e = Math.min(Math.abs(th - th0), Math.abs(th - th0 - thL)) / .5;   // kenarlara yakınlık
      let R = r + wave * k * Math.sin(th * 7 + ph + k * 6) + .004 * Math.sin(th * 15 + ph);
      const y = v.y - (k > .8 ? .025 * (1 + Math.sin(th * 5 + ph)) * (k - .8) / .2 : 0);   // dalgalı uçlar
      v.set(Math.sin(th) * R, y + (top + bot) / 2, Math.cos(th) * R - k * .05 - (e < 1 ? 0 : 0)); P.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals();
    const m = part(g, new THREE.MeshStandardMaterial({ color: mtl.color, roughness: .55, side: THREE.DoubleSide }), 0, 0, -.01, head); return m;
  }
  curtain(1.05, Math.PI * 2 - 2.1, .14, -.5, .166, .27, .03, 0, hairM);           // arka ve yanlar, sırtın ortasına kadar
  curtain(1.3, Math.PI * 2 - 2.6, .1, -.42, .178, .29, .035, 1.7, hairH);          // üstte ikinci kat: hacim ve ton farkı
  for (const s of [1, -1]) { const f = curtain(s > 0 ? .8 : -.8 - .45, .45, .05, -.34, .172, .25, .02, s * 2, hairM); f.position.z = .01; }   // omuzlardan öne düşen tutamlar
  const clip = part(new THREE.SphereGeometry(.03, 10, 6), mat('#4f9a3a'), .13, .16, .06, head); clip.scale.set(.35, 1, .15); clip.rotation.z = -.9;   // saçta yaprak toka

  // ---------- pozlar ----------
  // her poz: kollar {f: öne, o: yana, b: dirsek}, bacaklar {f, k: diz}, gövde/baş açıları, yukarı zıplama
  const base = () => ({ lf: 0, lo: .12, lb: .15, lt: 0, rf: 0, ro: .12, rb: .15, rt: 0, lgL: 0, kL: 0, lgR: 0, kR: 0, sx: 0, sy: 0, sz: 0, hx: 0, hy: 0, hz: 0, up: 0, yaw: -.3, mouth: 0, brow: 0 });
  const POSE = {
    bekle(t) { const p = base(), b = Math.sin(t * 1.8); p.sx = b * .015; p.hz = .06 + Math.sin(t * .9) * .04; p.hy = Math.sin(t * .6) * .1; p.sz = .04; p.lgL = .04; p.kR = .12; p.lgR = -.05;
      p.lo = p.ro = .62 + b * .02; p.lb = p.rb = 1.75; p.lt = p.rt = 1.45; p.lf = p.rf = -.12; return p; },   // eller belde, kendinden emin
    el_salla(t) { const p = POSE.bekle(t); p.ro = 2.5; p.rf = .2; p.rt = 0; p.rb = .5 + Math.sin(t * 9) * .45; p.hz = -.12; p.hy = 0; p.yaw = -.2; return p; },
    goster(t) { const p = POSE.bekle(t); p.ro = 1.1; p.rf = .9; p.rb = .12; p.rt = 0; p.hy = -.5; p.hx = .05; p.sy = -.15; p.yaw = -.5; return p; },
    dusun(t) { const p = POSE.bekle(t); p.rf = 1.25; p.ro = -.65; p.rb = 2.45; p.rt = 0; p.lf = .55; p.lo = -.35; p.lb = 1.55; p.lt = 0; p.hz = .14 + Math.sin(t * 2) * .03; p.hx = -.1; p.hy = .15; p.brow = 1; return p; },
    sasir(t) { const p = base(), j = Math.max(0, Math.sin(clamp(t * 2.5) * Math.PI)); p.up = j * .07; p.lf = .9; p.lo = .5; p.lb = 2.1; p.rf = .9; p.ro = .5; p.rb = 2.1; p.sx = -.12; p.hx = -.12; p.mouth = 1; p.brow = -1; p.kL = j * .3; p.kR = j * .3; p.yaw = -.25; return p; },
    basparmak(t) { const p = base(), b = Math.abs(Math.sin(t * 5)); p.up = b * .06; p.lo = 2.6; p.lb = .25; p.ro = 2.6; p.rb = .25; p.lf = .15; p.rf = .15; p.hx = -.15; p.mouth = .6; p.kL = b * .25; p.kR = b * .25; p.yaw = -.2; return p; },
    alkis(t) { const p = base(), k = Math.abs(Math.sin(t * 8)); p.lf = 1.1; p.rf = 1.1; p.lb = 1.1; p.rb = 1.1; p.lo = -.2 + .35 * (1 - k); p.ro = -.2 + .35 * (1 - k); p.mouth = .6; p.up = Math.abs(Math.sin(t * 4)) * .015; p.yaw = -.2; return p; },
    yuru(t) { const p = base(), w = Math.sin(t * 7); p.lgL = w * .5; p.lgR = -w * .5; p.kL = Math.max(0, -w) * .7 + .05; p.kR = Math.max(0, w) * .7 + .05; p.lf = -w * .45; p.rf = w * .45; p.lb = .35; p.rb = .35; p.up = Math.abs(Math.cos(t * 7)) * .025; p.sy = w * .08; p.yaw = -1.15; return p; }
  };
  const mix = (a, b, k) => { const o = {}; for (const key in a) o[key] = lerp(a[key], b[key], k); return o; };
  function apply(p) {
    for (const s of [1, -1]) {
      const A = arm[s], f = s === 1 ? p.lf : p.rf, o = s === 1 ? p.lo : p.ro, b = s === 1 ? p.lb : p.rb;
      A.S.rotation.set(-f, -s * (s === 1 ? p.lt : p.rt), s * o); A.E.rotation.set(-b, 0, 0);
      const G = leg[s]; G.L.rotation.set(-(s === 1 ? p.lgL : p.lgR), 0, s * .03); G.K.rotation.set(s === 1 ? p.kL : p.kR, 0, 0);
    }
    spine.rotation.set(p.sx, p.sy, p.sz); head.rotation.set(p.hx, p.hy, p.hz);
    mouthO.visible = p.mouth > .5; smile.visible = !mouthO.visible; mouthO.scale.set(1, .9 + p.mouth * .5, .5);
    brows[0].position.y = brows[1].position.y = .148 + Math.max(0, -p.brow) * .015;
    brows[0].rotation.z = -.1 + p.brow * .18; brows[1].rotation.z = .1 - p.brow * .18 * .3;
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

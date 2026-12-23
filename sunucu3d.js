// Gündem Animatör — yeni sunucu karakter "Mühendis" (23 Aralık). Tamamen kodla kurulmuş, özgün 3D karakter (model dosyası yok, lisans sorunu yok).
// Uzun boylu, ince; sarı baret, yuvarlak gözlük, lacivert uzun palto, turuncu atkı; elinde rulo proje çizimi.
// Sabit durmaz: her sahnede ekranın başka bir noktasına yürür, sonra o sahnenin hareketini yapar (gösterir, düşünür, şaşırır...).
// karakter.js ile aynı arayüz: createPresenter(w, h) -> { canvas, render(t, sesSeviyesi), setTimeline(liste, başla, bitir) }
import * as THREE from './lib/three.module.min.js';

export const ACTIONS = { bekle: 'rahat duruş, konuşurken el hareketleri', el_salla: 'el sallar', goster: 'yapıyı eliyle gösterir', dusun: 'eli çenesinde düşünür',
  sasir: 'şaşırır (eller yukarı, zıplar)', basparmak: 'onay hareketi', alkis: 'alkışlar', yuru: 'yürür' };

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = x => x * x * (3 - 2 * x), lerp = (a, b, k) => a + (b - a) * k;

export async function createPresenter(width = 1080, height = 800) {
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  R.setSize(width, height, false); R.setPixelRatio(1); R.setClearColor(0, 0); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
  R.outputColorSpace = THREE.SRGBColorSpace; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, width / height, .1, 60);
  cam.position.set(0, 1.15, 6.4); cam.lookAt(0, 1.02, 0);
  const halfW = Math.tan(12 * Math.PI / 180) * 6.4 * width / height; // karakter düzleminde yarım genişlik (m)
  S.add(new THREE.HemisphereLight(0xf2f6ff, 0x5a4a38, 1.25));
  const key = new THREE.DirectionalLight(0xfff0dc, 2.6); key.position.set(2.5, 5, 4); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.normalBias = .02;
  Object.assign(key.shadow.camera, { left: -halfW - 1, right: halfW + 1, top: 3, bottom: -1, near: .5, far: 15 }); S.add(key);
  const rim = new THREE.DirectionalLight(0x9fd0ff, 1.8); rim.position.set(-3, 3, -3); S.add(rim);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 6), new THREE.ShadowMaterial({ opacity: .32 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; S.add(floor);

  const M = (c, r = .7, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  const mt = { palto: M('#2c3a52', .8), pantolon: M('#34363c', .85), ayakkabi: M('#1c1a18', .5), ten: M('#dfa982', .6), sac: M('#3a2618', .9), baret: M('#f2b705', .35),
    atki: M('#d2552d', .9), gozluk: M('#141414', .3, .6), beyaz: M('#f4f2ee', .6), siyah: M('#151515', .5), plan: M('#4f93c9', .6), agiz: M('#5a2320', .7) };
  const add = (p, g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; };
  const grp = (p, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
  const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 6, 14);

  const root = grp(S), hips = grp(root, 0, .98, 0), spine = grp(hips, 0, .02, 0);
  // bacaklar (uyluk palto altında kalır, baldır ve ayakkabı görünür)
  const leg = sx => { const h = grp(hips, sx * .1, 0, 0); add(h, cap(.085, .32), mt.pantolon, 0, -.22, 0); const k = grp(h, 0, -.46, 0);
    add(k, cap(.072, .32), mt.pantolon, 0, -.22, 0); add(k, new THREE.CapsuleGeometry(.065, .17, 4, 10), mt.ayakkabi, 0, -.47, .06).rotation.x = Math.PI / 2; return { h, k }; };
  const L = leg(1), Rl = leg(-1);
  // palto: göğüs + etek (dizlere kadar), yaka, düğmeler
  add(spine, new THREE.CylinderGeometry(.24, .19, .58, 24), mt.palto, 0, .3, 0);
  const etek = add(hips, new THREE.CylinderGeometry(.195, .27, .62, 24, 1, true), mt.palto, 0, -.27, 0); etek.material = mt.palto.clone(); etek.material.side = THREE.DoubleSide;
  add(spine, new THREE.SphereGeometry(.19, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), mt.palto, 0, .57, 0).scale.set(1.45, .45, 1.05);
  for (let i = 0; i < 3; i++) add(spine, new THREE.SphereGeometry(.016, 8, 6), mt.siyah, -.03, .42 - i * .13, .225 - i * .012);
  add(spine, new THREE.TorusGeometry(.085, .035, 10, 24), mt.atki, 0, .6, .01).rotation.x = Math.PI / 2;
  add(spine, new THREE.BoxGeometry(.08, .3, .03), mt.atki, .06, .43, .235).rotation.z = .1;
  // baş
  const neck = grp(spine, 0, .62, 0); add(neck, cap(.045, .06), mt.ten, 0, .03, 0);
  const head = grp(neck, 0, .19, 0); head.scale.setScalar(1.28); add(head, new THREE.SphereGeometry(.125, 28, 20), mt.ten).scale.set(.95, 1.1, 1);
  add(head, new THREE.SphereGeometry(.13, 24, 14, 0, Math.PI * 2, 0, Math.PI * .55), mt.sac, 0, .015, -.012).scale.set(1, 1.05, 1.02);
  add(head, new THREE.SphereGeometry(.142, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), mt.baret, 0, .055, 0).scale.set(1, .9, 1.05);
  add(head, new THREE.CylinderGeometry(.165, .165, .012, 32), mt.baret, 0, .055, .02);
  add(head, new THREE.SphereGeometry(.026, 12, 10), mt.ten, 0, -.008, .126).scale.set(.9, 1.1, 1.2);
  for (const sx of [-1, 1]) { add(head, new THREE.SphereGeometry(.014, 10, 8), mt.siyah, sx * .042, .022, .112);
    add(head, new THREE.TorusGeometry(.032, .006, 8, 20), mt.gozluk, sx * .042, .022, .124); add(head, new THREE.BoxGeometry(.05, .009, .01), mt.sac, sx * .042, .068, .116).rotation.z = sx * -.12;
    add(head, new THREE.SphereGeometry(.022, 10, 8), mt.ten, sx * .122, 0, 0).scale.set(.5, 1, .8); }
  add(head, new THREE.BoxGeometry(.022, .006, .006), mt.gozluk, 0, .024, .126);
  const agiz = add(head, new THREE.SphereGeometry(.026, 14, 8), mt.agiz, 0, -.058, .108); agiz.scale.set(1, .18, .45);
  // kollar
  const arm = sx => { const s = grp(spine, sx * .275, .5, 0); add(s, cap(.068, .26), mt.palto, 0, -.16, 0); const e = grp(s, 0, -.33, 0);
    add(e, cap(.06, .24), mt.palto, 0, -.14, 0); add(e, new THREE.SphereGeometry(.062, 14, 10), mt.ten, 0, -.32, .01); return { s, e }; };
  const AL = arm(1), AR = arm(-1);
  const plan = add(AL.e, new THREE.CylinderGeometry(.035, .035, .5, 16), mt.plan, 0, -.32, .05); plan.rotation.x = Math.PI / 2 - .3;
  root.traverse(o => { if (o.isMesh) o.frustumCulled = false; });

  // ---- pozlar (radyan). Karakter kameraya (+z) bakar. Kol/bacak x<0: ileri. Kol z: dışa açılma (sol kol +, sağ kol -)
  const P0 = { hL: 0, kL: 0, hR: 0, kR: 0, sLx: .08, sLz: .12, eL: -.25, sRx: .08, sRz: -.12, eR: -.15, spx: 0, spy: 0, hdx: 0, hdy: 0, y: 0 };
  function pose(a, t, lv) {
    const p = { ...P0 }, br = Math.sin(t * 1.7) * .02;
    p.spx = br; p.hdx = -br;
    if (a === 'yuru') { const w = t * Math.PI * 2 * 1.7, s = Math.sin(w);
      Object.assign(p, { hL: -.5 * s, hR: .5 * s, kL: .75 * Math.max(0, Math.sin(w + 1.2)), kR: .75 * Math.max(0, Math.sin(w + 1.2 + Math.PI)), sLx: .38 * s, sRx: -.38 * s, eR: -.35, y: .025 * Math.abs(Math.cos(w)), spx: .06 }); }
    else if (a === 'goster') { Object.assign(p, { sRx: -1.55, sRz: -.85, eR: -.12, spy: -.35, hdy: -.25, hdx: -.18 }); p.sRx += Math.sin(t * 2.4) * .05; }
    else if (a === 'dusun') { Object.assign(p, { sRx: -.55, sRz: .15, eR: -2.35, hdx: .12 + Math.sin(t * 1.6) * .03, hdy: .15, sLx: -.35, eL: -1.2 }); }
    else if (a === 'sasir') { const j = Math.max(0, Math.sin(clamp(t * 2.6) * Math.PI)); Object.assign(p, { sLz: 2.5, sRz: -2.5, eL: -.35, eR: -.35, hdx: -.2, y: .12 * j, kL: .3 * j, kR: .3 * j }); }
    else if (a === 'basparmak') { Object.assign(p, { sRx: -.75, sRz: -.25, eR: -1.6 + Math.sin(t * 5) * .06, hdy: -.1 }); }
    else if (a === 'el_salla') { Object.assign(p, { sRz: -2.6, sRx: -.2, eR: -.5 + Math.sin(t * 9) * .45 }); }
    else if (a === 'alkis') { const c = Math.abs(Math.sin(t * 7)); Object.assign(p, { sLx: -1.05, sRx: -1.05, sLz: .2 + .25 * c, sRz: -.2 - .25 * c, eL: -.7, eR: -.7 }); }
    else { const g = Math.sin(t * 3.1) * lv; Object.assign(p, { sRx: -.25 - .35 * lv, eR: -.9 - .5 * g, sRz: -.25, hdy: Math.sin(t * .9) * .12, hdx: Math.sin(t * 1.3) * .05 }); } // konuşurken el hareketi
    return p;
  }
  const apply = p => { L.h.rotation.x = p.hL; L.k.rotation.x = p.kL; Rl.h.rotation.x = p.hR; Rl.k.rotation.x = p.kR;
    AL.s.rotation.set(p.sLx, 0, p.sLz); AL.e.rotation.x = p.eL; AR.s.rotation.set(p.sRx, 0, p.sRz); AR.e.rotation.x = p.eR;
    spine.rotation.set(p.spx, p.spy, 0); head.rotation.set(p.hdx, p.hdy, 0); hips.position.y = .98 + p.y; };
  const mix = (a, b, k) => { const o = {}; for (const key of Object.keys(a)) o[key] = lerp(a[key], b[key], k); return o; };

  // ---- zaman çizelgesi: her girişte farklı bir noktaya yürür (yürüme 1 sn), sonra hareketi yapar
  const MARK = [.62, -.5, .2, -.7, .55, -.15, .75, -.45].map(m => m * (halfW - .45)), WALK = 1.05;
  let tl = [{ start: 0, act: 'bekle', x: MARK[0] }], from = 0, to = 1e9;
  function setTimeline(list, f = 0, e = 1e9) {
    let n = 0; tl = (list && list.length ? list : [{ start: 0, act: 'bekle' }]).slice().sort((a, b) => a.start - b.start)
      .map(x => ({ ...x, x: x.act === 'bekle' && n ? MARK[(n - 1) % MARK.length] : MARK[(n++) % MARK.length] }));
    from = f; to = e;
  }
  function render(t, lv = 0) {
    let i = 0; for (let j = 0; j < tl.length; j++) if (t >= tl[j].start) i = j;
    const cur = tl[i], prev = tl[i - 1], lt = t - cur.start;
    // giriş: ekranın solundan yürüyerek gelir
    const x0 = prev ? prev.x : -halfW - .8, dist = Math.abs(cur.x - x0), wd = prev ? (dist > .05 ? WALK : 0) : 1.4, tIn = prev ? lt : t - from;
    let x, p, yaw;
    if (tIn < wd) { const k = smooth(clamp(tIn / wd)); x = lerp(x0, cur.x, k); p = pose('yuru', t, 0); yaw = Math.sign(cur.x - x0) * 1.25; }
    else { x = cur.x; const k = smooth(clamp((tIn - wd) / .35)); p = mix(pose('bekle', t, lv), pose(cur.act, tIn - wd, lv), k);
      // yapıyı gösterirken yapıya (ekranın ortasına/üstüne) dönük
      const yy = cur.act === 'goster' ? (x > 0 ? .55 : -.55) : x > 0 ? -.25 : .25; yaw = lerp(Math.sign(cur.x - x0) * 1.25 * (wd ? 1 : 0), yy, smooth(clamp((tIn - wd) / .4))); }
    if (cur.act === 'goster' && tIn >= wd) { // sol taraftaysa sağ kolu yerine sol kol göstersin diye aynala
      if (x < 0) { const q = { ...p }; p.sLx = q.sRx; p.sLz = -q.sRz; p.eL = q.eR; p.sRx = P0.sRx; p.sRz = P0.sRz; p.eR = P0.eR; p.spy = -q.spy; p.hdy = -q.hdy; } }
    apply(p); root.position.x = x; root.rotation.y = yaw;
    agiz.scale.y = .18 + clamp(lv * 1.6) * .75;
    const vis = smooth(clamp((to - t) / .45)); root.visible = t >= from - .01 && vis > .02; root.position.y = (1 - vis) * -.3;
    R.render(S, cam); return canvas;
  }
  return { canvas, render, setTimeline };
}

// Mükemmel döngü 3D animasyonu (anlatımsız, 6-8 sn): son kare ilk kareye birebir bağlanır, Shorts otomatik tekrar oynatınca dikiş görünmez.
// Viral "satisfying loop" türünden ilham (dönen katmanlar, ters dönen karolar, dalgalanan sütunlar); şekil, renk ve hareket tamamen bize ait.
import * as THREE from '../lib/three.module.min.js';

import { PALET } from './secenek.js';

const eio = x => x < .5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2, cl = x => Math.max(0, Math.min(1, x));
// döngüsel adım: her P saniyede bir, D sürede 'step' kadar ilerler; t ile t+T aynı görünür
const adim = (t, start, P, D, step) => { const u = (t - start) / P, k = Math.floor(u); return step * (k + eio(cl((u - k) * P / D))); };

export function createDongu(cfg, canvas) {
  const pal = PALET[cfg.palet] || PALET.mor, T = +cfg.sure || 8, yon = cfg.yon || 'kose', sekil = cfg.sekil || 'kup';
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  R.setPixelRatio(1); R.setSize(canvas.width, canvas.height, false); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05; R.outputColorSpace = THREE.SRGBColorSpace;
  const S = new THREE.Scene(); S.background = new THREE.Color(pal.bg);
  const cam = new THREE.PerspectiveCamera(30, canvas.width / canvas.height, .1, 200);
  S.add(new THREE.HemisphereLight('#ffffff', pal.bg, 1.1));
  const sun = new THREE.DirectionalLight('#ffffff', 2.2); sun.position.set(6, 14, 8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 }); sun.shadow.radius = 4; S.add(sun);
  const rim = new THREE.DirectionalLight(pal.c[2], .8); rim.position.set(-8, 5, -6); S.add(rim);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ opacity: .28 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; S.add(floor);
  const M = c => new THREE.MeshStandardMaterial({ color: c, roughness: .32, metalness: .08 });
  const mats = pal.c.map(M), odd = M(sekil === 'karo' ? '#ffffff' : pal.c[2]);
  const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; S.add(o); return o; };
  const faz = (x, z, n) => yon === 'merkez' ? Math.hypot(x, z) / (n * .72) : yon === 'kenar' ? (x + n / 2) / n : (x + z + n) / (2 * n); // 0..1 dalga gecikmesi
  const items = []; let camR = 15, camY = 11, look = 0;

  if (sekil === 'kup') { // 3x3 kulecik, her biri 4 katman; katmanlar köşeden köşeye 90° döner
    const n = 3, g = new THREE.BoxGeometry(1, .42, 1);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let k = 0; k < 4; k++) {
      const x = (i - 1) * 1.7, z = (j - 1) * 1.7, s = 1.25 - k * .2, o = mesh(g, (i * n + j) === cfg.aksan % 9 && k === 3 ? odd : mats[(k + i + j) % 4], x, .21 + k * .44, z);
      o.scale.set(s, 1, s); items.push({ o, f: faz(i - 1, j - 1, n) * .62 + k * .09, ax: 'y', step: Math.PI / 2 }); }
    camR = 11; camY = 8.5; look = .8;
  } else if (sekil === 'altigen') { // iç içe altıgen katmanlardan piramitler, 60° döner
    const g = new THREE.CylinderGeometry(1, 1, .34, 6), pos = [[0, 0], [2.2, 0], [-2.2, 0], [1.1, 1.9], [-1.1, 1.9], [1.1, -1.9], [-1.1, -1.9]];
    pos.forEach(([x, z], p) => { for (let k = 0; k < 5; k++) { const s = 1.05 - k * .17, o = mesh(g, p === cfg.aksan % 7 && k === 4 ? odd : mats[(k + p) % 4], x, .17 + k * .36, z);
      o.scale.set(s, 1, s); items.push({ o, f: faz(x / 2.2, z / 2.2, 3) * .55 + k * .08, ax: 'y', step: Math.PI / 3 }); } });
    camR = 13; camY = 10; look = .6;
  } else if (sekil === 'karo') { // 7x7 karo, üstü bir renk altı başka renk; dalgayla iki kez ters dönüp başa gelir
    const n = 7, g = new THREE.BoxGeometry(.92, .22, .92);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const ust = (i + j) % 2 ? mats[0] : mats[1], alt = (i + j) % 2 ? mats[3] : mats[2], m = i * n + j === cfg.aksan % 49 ? [ust, ust, odd, odd, ust, ust] : [ust, ust, ust, alt, ust, ust];
      const o = mesh(g, m, (i - 3) * 1.02, .6, (j - 3) * 1.02); items.push({ o, f: faz(i - 3, j - 3, n), ax: yon === 'kenar' ? 'z' : 'x', step: Math.PI, P: T / 2 }); }
    camR = 12; camY = 12.5; look = 0;
  } else if (sekil === 'halka') { // iç içe halkalar sırayla 180° takla atar
    for (let k = 0; k < 6; k++) { const r = .7 + k * .62, o = mesh(new THREE.TorusGeometry(r, .2, 20, 96), k === cfg.aksan % 6 ? odd : mats[k % 4], 0, 3.2, 0);
      o.rotation.x = Math.PI / 2; items.push({ o, f: k / 6 * .7, ax: k % 2 ? 'z' : 'x', step: Math.PI, base: Math.PI / 2 }); }
    camR = 13; camY = 9; look = 2.6;
  } else { // kule: 6x6 sütun, dalga gibi yükselip alçalır
    const n = 6, g = new THREE.BoxGeometry(.86, 1, .86);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const o = mesh(g, i * n + j === cfg.aksan % 36 ? odd : mats[(i + j) % 4], (i - 2.5) * .95, .5, (j - 2.5) * .95);
      items.push({ o, f: faz(i - 2.5, j - 2.5, n), kule: 1 }); }
    camR = 12; camY = 9; look = .8;
  }
  // kamerayı yapıya sığdır: dikey videoda yatay görüş dar, yapının sınır küresi yatay açıya %12 payla sığar
  const box = new THREE.Box3(); items.forEach(it => box.expandByObject(it.o)); if (sekil === 'kule') box.max.y = 3.1;
  const sph = box.getBoundingSphere(new THREE.Sphere()), hf = Math.atan(Math.tan(cam.fov * Math.PI / 360) * cam.aspect), dist = sph.radius / Math.sin(hf) * 1.12;
  const yon3 = new THREE.Vector3(Math.cos(Math.PI / 4 + (cfg.aci || 0)) * camR, camY, Math.sin(Math.PI / 4 + (cfg.aci || 0)) * camR).normalize();
  // köşeleri ekrana yansıtıp mesafeyi ayarla: yapı genişliğin ~%84'ünü doldursun (dönen parçalar için pay)
  const kose = []; for (const it of items) { it.o.updateWorldMatrix(true, false); const pa = it.o.geometry.attributes.position, st = Math.max(1, Math.floor(pa.count / 200));
    for (let i = 0; i < pa.count; i += st) { const v = new THREE.Vector3().fromBufferAttribute(pa, i); if (it.kule) v.y = v.y > 0 ? 3.1 : 0; kose.push(v.applyMatrix4(it.o.matrixWorld)); } }
  let lo = dist * .3, hi = dist * 1.5;
  for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; cam.position.copy(sph.center).addScaledVector(yon3, m); cam.lookAt(sph.center); cam.updateMatrixWorld();
    const w = Math.max(...kose.map(p => Math.abs(p.clone().project(cam).x))); if (w > .86) lo = m; else hi = m; }
  cam.position.copy(sph.center).addScaledVector(yon3, hi); cam.lookAt(sph.center); void look;
  const D = sekil === 'karo' ? T * .16 : T * .22;
  function render(t) {
    for (const it of items) {
      if (it.kule) { const h = .6 + 2.4 * (.5 - .5 * Math.cos(2 * Math.PI * (t / T - it.f))); it.o.scale.y = h; it.o.position.y = h / 2; continue; }
      const P = it.P || T, a = adim(t, it.f * (P === T ? T * .72 : P * .7), P, D, it.step);
      if (it.ax === 'y') it.o.rotation.y = a; else if (it.base != null) { it.o.rotation.set(it.base, 0, 0); it.o.rotateOnWorldAxis(new THREE.Vector3(it.ax === 'x' ? 1 : 0, 0, it.ax === 'z' ? 1 : 0), a); }
      else it.o.rotation[it.ax] = a;
    }
    R.render(S, cam);
  }
  // ses olayları: her parçanın hareketi başladığında yumuşak bir nota (perde dalga sırasına göre)
  const olay = [];
  for (const it of items) { if (it.kule) continue; const P = it.P || T, st = it.f * (P === T ? T * .72 : P * .7); for (let k = 0; k * P < T; k++) olay.push([((st + k * P) % T + T) % T, it.f]); }
  if (sekil === 'kule') for (let i = 0; i < 8; i++) olay.push([i * T / 8, i / 8]);
  return { T, render, olay };
}

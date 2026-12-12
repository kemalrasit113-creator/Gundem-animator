// Gündem Animatör — kanalın sunucu karakteri "Deniz" (mühendis), three.js ile.
// Model: Quaternius "Worker" (CC0, lib/deniz.glb). Hazır animasyonlar + kod ile ayarlanan kol pozları.
// Ayrı, şeffaf bir tuvale çizilir; videonun köşesinde her videoda aynı görünür.
import * as THREE from './lib/three.module.min.js';
import { GLTFLoader } from './lib/jsm/GLTFLoader.js';
import { mergeVertices } from './lib/jsm/BufferGeometryUtils.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = x => x * x * (3 - 2 * x);

export const ACTIONS = { bekle: 'rahat duruş', el_salla: 'el sallar (selam/veda)', goster: 'yapıyı eliyle gösterir', dusun: 'eli çenesinde düşünür',
  sasir: 'şaşırır (sorun var!)', basparmak: 'kollar havada: başardık!', alkis: 'alkışlar', yuru: 'yürür' };

export async function createPresenter(width = 480, height = 720) {
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setSize(width, height, false); renderer.setPixelRatio(1); renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(24, width / height, .1, 50);
  camera.position.set(.5, 1.2, 5.6); camera.lookAt(0, 1.0, 0);
  scene.add(new THREE.HemisphereLight(0xeaf2ff, 0x3a3328, 1.35));
  const key = new THREE.DirectionalLight(0xfff2e0, 2.7); key.position.set(2.5, 4, 3); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.normalBias = .02;
  Object.assign(key.shadow.camera, { left: -1.5, right: 1.5, top: 2.5, bottom: -.5, near: .5, far: 12 }); scene.add(key);
  const rim = new THREE.DirectionalLight(0x8fd8ff, 2.2); rim.position.set(-3, 2.5, -2.5); scene.add(rim);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(1.2, 40), new THREE.ShadowMaterial({ opacity: .35 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  const gltf = await new GLTFLoader().loadAsync(new URL('./lib/deniz.glb', import.meta.url).href);
  const model = gltf.scene, root = new THREE.Group(); root.add(model); scene.add(root);
  model.traverse(n => { if (!n.isMesh) return; const g = n.geometry.clone(); for (const k of Object.keys(g.attributes)) if (!['position', 'skinIndex', 'skinWeight'].includes(k)) g.deleteAttribute(k);
    n.geometry = mergeVertices(g, 1e-4); n.geometry.computeVertexNormals(); n.material = n.material.clone(); n.material.flatShading = false; n.material.roughness = .62; n.material.metalness = 0; n.material.needsUpdate = true;
    n.castShadow = true; n.frustumCulled = false; });
  const bone = n => model.getObjectByName(n);
  const B = { uaR: bone('UpperArmR'), laR: bone('LowerArmR'), wrR: bone('WristR'), uaL: bone('UpperArmL'), laL: bone('LowerArmL'), wrL: bone('WristL'), head: bone('Head'), neck: bone('Neck') };
  const mixer = new THREE.AnimationMixer(model), acts = {};
  for (const c of gltf.animations) { const k = c.name.split('|').pop(), a = mixer.clipAction(c); a.play(); a.weight = 0; a.paused = true; acts[k] = a; }
  const CLIP = { bekle: 'Idle_Neutral', el_salla: 'Wave', goster: 'Idle_Neutral', dusun: 'Idle_Neutral', sasir: 'Idle_Neutral', basparmak: 'Idle_Neutral', alkis: 'Idle_Neutral', yuru: 'Walk' };
  const ONCE = { HitRecieve: 1 };

  // bir kemiği, karakterin kendi yönlerine göre verilen doğrultuya çevir (x: karakterin solu, y: yukarı, z: ileri)
  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), V = (x, y, z) => new THREE.Vector3(x, y, z);
  function aim(b, child, dir, w) { if (!b || !child || w <= 0) return; root.getWorldQuaternion(qa); const D = dir.clone().normalize().applyQuaternion(qa);
    b.parent.getWorldQuaternion(qb); D.applyQuaternion(qb.invert()); const target = new THREE.Quaternion().setFromUnitVectors(child.position.clone().normalize(), D);
    b.quaternion.slerp(target, w); b.updateMatrixWorld(true); }
  const yawQ = new THREE.Quaternion();
  function look(yaw, pitch, w) { if (!B.head || w <= 0) return; yawQ.setFromEuler(new THREE.Euler(pitch * w, yaw * w, 0)); B.head.quaternion.multiply(yawQ); B.head.updateMatrixWorld(true); }
  function over(a, t, w) {
    if (w <= 0) return;
    if (a === 'goster') { aim(B.uaR, B.laR, V(-.78, .22, .6), w); aim(B.laR, B.wrR, V(-.75, .3, .6), w); aim(B.uaL, B.laL, V(.25, -.95, .1), w * .6); look(-.45, .05, w); }
    else if (a === 'dusun') { aim(B.uaR, B.laR, V(-.3, -.72, .62), w); aim(B.laR, B.wrR, V(.32, .88, .3), w); aim(B.uaL, B.laL, V(.22, -.85, .45), w); aim(B.laL, B.wrL, V(-.8, .12, .58), w); look(.15, -.12 + Math.sin(t * 2) * .03, w); }
    else if (a === 'basparmak') { const b = Math.sin(t * 6) * .06; aim(B.uaR, B.laR, V(-.5, .85, .12), w); aim(B.laR, B.wrR, V(-.32 + b, .94, .05), w); aim(B.uaL, B.laL, V(.5, .85, .12), w); aim(B.laL, B.wrL, V(.32 - b, .94, .05), w); look(0, -.15, w); }
    else if (a === 'alkis') { const k = Math.abs(Math.sin(t * 8)); aim(B.uaR, B.laR, V(-.32, -.45, .83), w); aim(B.laR, B.wrR, V(.45 + .3 * (1 - k), .2, .85), w); aim(B.uaL, B.laL, V(.32, -.45, .83), w); aim(B.laL, B.wrL, V(-.45 - .3 * (1 - k), .2, .85), w); }
    else if (a === 'sasir') { const j = Math.max(0, Math.sin(clamp(t * 3) * Math.PI)) * .05; root.position.y += j * w; aim(B.uaR, B.laR, V(-.62, -.1, .78), w); aim(B.laR, B.wrR, V(.05, .97, .25), w); aim(B.uaL, B.laL, V(.62, -.1, .78), w); aim(B.laL, B.wrL, V(-.05, .97, .25), w); look(0, -.12, w); }
  }

  let tl = [{ start: 0, act: 'bekle' }], showFrom = 0, showTo = 1e9, yaw0 = -.32;
  function setTimeline(list, from = 0, to = 1e9) { tl = (list && list.length ? list : [{ start: 0, act: 'bekle' }]).slice().sort((a, b) => a.start - b.start); showFrom = from; showTo = to; }
  function render(t) {
    let i = 0; for (let j = 0; j < tl.length; j++) if (t >= tl[j].start) i = j;
    const cur = tl[i], prev = tl[i - 1], lt = t - cur.start, k = prev ? smooth(clamp(lt / .4)) : 1;
    for (const a of Object.values(acts)) a.weight = 0;
    const setClip = (act, local, w) => { const a = acts[CLIP[act]] || acts.Idle; if (!a) return; const d = a.getClip().duration; a.time = ONCE[CLIP[act]] ? Math.min(local, d * .9) : local % d; a.weight += w; };
    if (prev) setClip(prev.act, t - prev.start, 1 - k); setClip(cur.act, lt, k);
    const inK = smooth(clamp((t - showFrom) / .45)), outK = smooth(clamp((showTo - t) / .45)), s = Math.min(inK, outK);
    root.scale.setScalar(Math.max(.001, s)); root.position.y = (1 - s) * -.4;
    mixer.update(0); model.updateMatrixWorld(true);
    if (prev) over(prev.act, t - prev.start, 1 - k); over(cur.act, lt, k);
    const yw = a => a === 'yuru' ? -1.15 : a === 'goster' ? -.5 : yaw0; root.rotation.y = prev ? yw(prev.act) * (1 - k) + yw(cur.act) * k : yw(cur.act);
    renderer.render(scene, camera); return canvas;
  }
  return { canvas, render, setTimeline };
}

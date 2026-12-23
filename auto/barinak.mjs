// 2D suluboya barınak videosu: node auto/barinak.mjs <çıktı.mp4> '<cfg json>'
// Anlatım yok (esin aldığımız tarz gibi): telifsiz sentez lo-fi müzik + olay sesleri (kazma, balta, tahta, yağmur, ateş).
import { chromium } from 'playwright';
import http from 'http'; import fs from 'fs'; import path from 'path'; import { spawn } from 'child_process'; import { fileURLToPath } from 'url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUTF = path.resolve(process.argv[2] || path.join(ROOT, 'out/barinak.mp4')), CFG = JSON.parse(process.argv[3] || '{}');
const FPS = 30, SR = 44100, log = (...a) => console.log(`[${new Date().toISOString().slice(11, 19)}]`, ...a);
const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': f.endsWith('.js') ? 'text/javascript' : 'text/html' }); fs.createReadStream(f).pipe(r); }).listen(0);
const run = (cmd, args) => new Promise((ok, no) => { let e = ''; const p = spawn(cmd, args); p.stderr.on('data', d => e += d); p.on('close', c => c ? no(new Error(cmd + ' ' + c + ' ' + e.slice(-300))) : ok(e)); });

function rnd(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function synth(olay, T, tohum = 1) {
  const N = Math.ceil(T * SR), L = new Float32Array(N), Rr = new Float32Array(N), TAU = Math.PI * 2, r = rnd(tohum * 977 + 3);
  const add = (i, v, pan = 0) => { if (i >= 0 && i < N) { L[i] += v * (1 - Math.max(0, pan)); Rr[i] += v * (1 + Math.min(0, pan)); } };
  // lo-fi: 76 bpm, salınımlı vuruş, elektrik piyano akorları
  const bpm = 72 + (tohum % 4) * 3, beat = 60 / bpm, kok = [174.61, 196, 164.81, 185][tohum % 4];
  const AK = [[0, 4, 7, 11, 14], [-3, 0, 4, 7, 11], [2, 5, 9, 12, 16], [-5, -1, 2, 5, 9]];
  for (let bar = 0; bar * 4 * beat < T; bar++) { const ak = AK[bar % 4], t0 = bar * 4 * beat;
    for (const [j, st] of ak.entries()) { const f = kok * 2 ** (st / 12), i0 = Math.round((t0 + j * .018) * SR), n = Math.round(4 * beat * SR);
      for (let i = 0; i < n; i++) { const k = i / SR, e = Math.exp(-k / 2.2) * Math.min(1, i / 300), tr = 1 + .25 * Math.sin(TAU * 4.5 * k); add(i0 + i, .028 * e * tr * (Math.sin(TAU * f * k) + .18 * Math.sin(TAU * 2 * f * k + .4)), (j - 2) * .15); } }
    for (let b = 0; b < 4; b++) { const tb = t0 + b * beat, sw = b % 2 ? beat * .08 : 0;
      if (b === 0 || b === 2.5 || (b === 2 && bar % 2)) { const i0 = Math.round(tb * SR); for (let i = 0; i < SR * .25; i++) { const k = i / SR; add(i0 + i, .16 * Math.exp(-k / .07) * Math.sin(TAU * (48 + 90 * Math.exp(-k / .03)) * k)); } }
      if (b === 1 || b === 3) { const i0 = Math.round((tb + sw) * SR); for (let i = 0; i < SR * .18; i++) { const k = i / SR; add(i0 + i, .05 * Math.exp(-k / .05) * (r() * 2 - 1)); } }
      for (const h of [0, .5]) { const i0 = Math.round((tb + h * beat + (h ? sw : 0)) * SR); let lp = 0; for (let i = 0; i < SR * .04; i++) { const x = r() * 2 - 1; lp += (x - lp) * .9; add(i0 + i, .018 * Math.exp(-i / SR / .012) * (x - lp), .3); } } } }
  // bas
  for (let bar = 0; bar * 4 * beat < T; bar++) { const f = kok / 2 * 2 ** (AK[bar % 4][0] / 12), i0 = Math.round(bar * 4 * beat * SR); for (let i = 0; i < 4 * beat * SR; i++) { const k = i / SR; add(i0 + i, .05 * Math.exp(-k / 1.6) * Math.sin(TAU * f * k)); } }
  // plak cızırtısı
  for (let i = 0; i < N; i++) if (r() < .0009) { const a = (r() - .5) * .12; for (let j = 0; j < 30; j++) add(i + j, a * Math.exp(-j / 6)); }
  // olay sesleri
  const gurultu = (t, dur, amp, ton = .5, pan = 0) => { const i0 = Math.round(t * SR), n = Math.round(dur * SR); let lp = 0; for (let i = 0; i < n; i++) { const x = r() * 2 - 1; lp += (x - lp) * ton; add(i0 + i, amp * lp * Math.exp(-i / n * 3) * Math.min(1, i / 200), pan); } };
  const vurus = (t, f, dur, amp, pan = 0) => { const i0 = Math.round(t * SR), n = Math.round(dur * SR); for (let i = 0; i < n; i++) { const k = i / SR; add(i0 + i, amp * Math.exp(-k / (dur * .25)) * Math.sin(TAU * f * k * (1 + .4 * Math.exp(-k / .01))), pan); } };
  let geceT = Infinity;
  for (const [t, tip] of olay) {
    if (tip === 'kaz') { gurultu(t, .32, .5, .18); vurus(t, 120, .12, .12); }
    else if (tip === 'balta') { vurus(t, 900, .05, .25); vurus(t + .005, 160, .18, .35); gurultu(t, .08, .3, .6); }
    else if (tip === 'devril') { for (let i = 0; i < 18; i++) vurus(t - .9 + i * .045 + r() * .02, 300 + r() * 500, .05, .06); vurus(t + .1, 70, .5, .5); gurultu(t + .1, .6, .35, .12); }
    else if (tip === 'tak') vurus(t, 340 + r() * 60, .09, .32);
    else if (tip === 'hisirti') gurultu(t, .45, .22, .5, (r() - .5) * .6);
    else if (tip === 'tas') { vurus(t, 1400 + r() * 500, .04, .18); vurus(t, 260, .05, .12); }
    else if (tip === 'gece' || tip === 'gece_hook') { const t1 = tip === 'gece' ? T : t + 2.4; const i0 = Math.round(t * SR), i1 = Math.min(N, Math.round(t1 * SR)); let lp = 0;
      for (let i = i0; i < i1; i++) { const x = r() * 2 - 1; lp += (x - lp) * .35; const e = Math.min(1, (i - i0) / SR / 1.2) * Math.min(1, (i1 - i) / SR / .4); add(i, .08 * e * lp, (r() - .5) * .5); if (r() < .0006) { const a = .2 * e; for (let j = 0; j < 60; j++) add(i + j, a * (r() - .5) * Math.exp(-j / 12)); } } }
  }
  const out = Buffer.alloc(44 + N * 4);
  out.write('RIFF', 0); out.writeUInt32LE(36 + N * 4, 4); out.write('WAVEfmt ', 8); out.writeUInt32LE(16, 16); out.writeUInt16LE(1, 20); out.writeUInt16LE(2, 22); out.writeUInt32LE(SR, 24); out.writeUInt32LE(SR * 4, 28); out.writeUInt16LE(4, 32); out.writeUInt16LE(16, 34); out.write('data', 36); out.writeUInt32LE(N * 4, 40);
  for (let i = 0; i < N; i++) { const f = Math.min(1, (N - i) / SR / .8); out.writeInt16LE(Math.round(Math.tanh(L[i] * 2.3) * 24000 * f), 44 + i * 4); out.writeInt16LE(Math.round(Math.tanh(Rr[i] * 2.3) * 24000 * f), 46 + i * 4); }
  return out;
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 540, height: 960 } }); page.on('pageerror', e => log('SAYFA HATASI', e.message));
await page.goto(`http://127.0.0.1:${server.address().port}/barinak/barinak.html`); await page.waitForFunction(() => window.BARINAK);
const { T, olay } = await page.evaluate(c => BARINAK.init(c), CFG);
const tmp = OUTF + '.v.mp4', wav = OUTF + '.wav'; fs.mkdirSync(path.dirname(OUTF), { recursive: true });
const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p', tmp], { stdio: ['pipe', 'inherit', 'inherit'] });
const frames = Math.round(T * FPS);
for (let i = 0; i < frames; i++) { const d = await page.evaluate(t => BARINAK.frame(t), i / FPS); if (!ff.stdin.write(Buffer.from(d.slice(23), 'base64'))) await new Promise(r => ff.stdin.once('drain', r)); if (i % 150 === 0) log('barınak kare', i, '/', frames); }
ff.stdin.end(); await new Promise(r => ff.on('close', r));
fs.writeFileSync(wav, synth(olay, T, CFG.tohum || 1));
await run('ffmpeg', ['-y', '-loglevel', 'error', '-i', tmp, '-i', wav, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', OUTF]);
fs.rmSync(tmp); fs.rmSync(wav); await browser.close(); server.close();
fs.writeFileSync(OUTF + '.json', JSON.stringify({ mp4: OUTF, T, cfg: CFG })); log('Barınak hazır:', OUTF);

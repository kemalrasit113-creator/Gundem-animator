// Döngü videosu üretir: node auto/dongu.mjs <çıktı.mp4> <sekil:palet:yon:süre:aksan:açı>
// Anlatım yok; ses olaylardan sentezlenir (telifsiz) ve döngüye dikişsiz bağlanır.
import { chromium } from 'playwright';
import http from 'http'; import fs from 'fs'; import path from 'path'; import { spawn } from 'child_process'; import { fileURLToPath } from 'url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUTF = path.resolve(process.argv[2] || path.join(ROOT, 'out/dongu.mp4')), SPEC = process.argv[3] || 'kup:mor:kose:8:4:0';
const FPS = 30, SR = 44100, log = (...a) => console.log(`[${new Date().toISOString().slice(11, 19)}]`, ...a);
const MIME = { '.html': 'text/html', '.js': 'text/javascript' };
const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const port = server.address().port;
const run = (cmd, args) => new Promise((ok, no) => { let e = ''; const p = spawn(cmd, args); p.stderr.on('data', d => e += d); p.on('close', c => c ? no(new Error(cmd + ' ' + c + ' ' + e.slice(-300))) : ok(e)); });

function synth(olay, T, tohum) { // döngüsel: her ses dalgası sona taşarsa başa sarar
  const N = Math.round(T * SR), a = new Float32Array(N), TAU = Math.PI * 2, PENT = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21], kok = [196, 220, 174.61, 207.65][tohum % 4];
  const nota = (t0, f, amp, dur) => { const i0 = Math.round(t0 * SR), n = Math.round(dur * SR); for (let i = 0; i < n; i++) { const k = i / SR, e = Math.exp(-k / (dur * .22)) * Math.min(1, i / 60);
    a[(i0 + i) % N] += amp * e * (Math.sin(TAU * f * k) + .25 * Math.sin(TAU * 2 * f * k) + .08 * Math.sin(TAU * 3 * f * k)); } };
  const bins = new Map(); for (const [t, f] of olay.sort((x, y) => x[0] - y[0])) { const b = Math.round(t * 20); if (bins.has(b)) continue; bins.set(b, 1); nota(t, kok * 2 ** (PENT[Math.min(9, Math.floor(f * 10))] / 12), .11, .9); }
  for (let i = 0; i < N; i++) { const k = i / SR; a[i] += .045 * (Math.sin(TAU * kok / 2 * k) + .6 * Math.sin(TAU * kok * 3 / 4 * k)) * (.75 + .25 * Math.sin(TAU * k / T)); } // yumuşak yatak (T'de tam devir)
  const out = Buffer.alloc(44 + N * 2);
  out.write('RIFF', 0); out.writeUInt32LE(36 + N * 2, 4); out.write('WAVEfmt ', 8); out.writeUInt32LE(16, 16); out.writeUInt16LE(1, 20); out.writeUInt16LE(1, 22); out.writeUInt32LE(SR, 24); out.writeUInt32LE(SR * 2, 28); out.writeUInt16LE(2, 32); out.writeUInt16LE(16, 34); out.write('data', 36); out.writeUInt32LE(N * 2, 40);
  for (let i = 0; i < N; i++) out.writeInt16LE(Math.round(Math.tanh(a[i] * 1.3) * 26000), 44 + i * 2);
  return out;
}

const [sekil, palet, yon, sure, aksan, aci] = SPEC.split(':'), cfg = { sekil, palet, yon, sure: +sure || 8, aksan: +aksan || 0, aci: +aci || 0 };
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 540, height: 960 } }); page.on('pageerror', e => log('SAYFA HATASI', e.message));
await page.goto(`http://127.0.0.1:${port}/dongu/dongu.html`); await page.waitForFunction(() => window.DONGU);
const { T, olay } = await page.evaluate(c => DONGU.init(c), cfg);
const tmp = OUTF + '.v.mp4', wav = OUTF + '.wav'; fs.mkdirSync(path.dirname(OUTF), { recursive: true });
const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', tmp], { stdio: ['pipe', 'inherit', 'inherit'] });
const frames = Math.round(T * FPS);
for (let i = 0; i < frames; i++) { const d = await page.evaluate(t => DONGU.frame(t), i / FPS); if (!ff.stdin.write(Buffer.from(d.slice(23), 'base64'))) await new Promise(r => ff.stdin.once('drain', r)); if (i % 60 === 0) log('döngü kare', i, '/', frames); }
ff.stdin.end(); await new Promise(r => ff.on('close', r));
fs.writeFileSync(wav, synth(olay, T, cfg.aksan));
await run('ffmpeg', ['-y', '-loglevel', 'error', '-i', tmp, '-i', wav, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-shortest', OUTF]);
fs.rmSync(tmp); fs.rmSync(wav); await browser.close(); server.close();
fs.writeFileSync(OUTF + '.json', JSON.stringify({ mp4: OUTF, T, cfg })); log('Döngü hazır:', OUTF);

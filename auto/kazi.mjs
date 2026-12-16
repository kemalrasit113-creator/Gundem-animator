// "Evinin altını kazarsan" 3D kesit videosunu üretir (kazi.html tarayıcıda kare kare çizilir, ffmpeg ile MP4 yapılır).
//   node auto/kazi.mjs <plan.json> <çıktı.mp4>
//   plan.json: { sen, tohum, metinler[], ses, muzik }  ·  anlatım Gemini TTS ile (GEMINI_API_KEY), tek istekte seslendirilir
//   Sonuç: <çıktı.mp4>.json → { ses: true|false, total, sureler }
import { chromium } from 'playwright';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [planFile, outFile] = process.argv.slice(2);
if (!planFile || !outFile) { console.error('kullanım: node auto/kazi.mjs plan.json çıktı.mp4'); process.exit(2); }
const P = JSON.parse(fs.readFileSync(planFile, 'utf8')), env = process.env, FPS = 30;
const log = (...a) => console.log(`[${new Date().toISOString().slice(11, 19)}] kazi:`, ...a);
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.mp3': 'audio/mpeg' };
const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
await new Promise(r => server.listen(0, '127.0.0.1', r));
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let code = 0;
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 1000 } });
  page.on('pageerror', e => log('sayfa hatası:', e.message));
  page.on('console', m => { const t = m.text(); if (/Gemini|ses|⚠/.test(t) && !/GL Driver/.test(t)) log('sayfa:', t.slice(0, 200)); });
  await page.goto(`http://127.0.0.1:${server.address().port}/kazi.html?oto=1`);
  await page.waitForFunction(() => window.__kazi);
  const a = await page.evaluate(p => window.__kazi.ayarla(p), { sen: P.sen, tohum: P.tohum, mekan: P.mekan || "ev", metinler: P.metinler, ses: P.ses || 'Charon|onyx', muzik: P.muzik || 'gizem', anahtar: env.GEMINI_API_KEY || '' });
  log(`senaryo ${P.sen} · mekân ${P.mekan || "ev"} · ${a.N} adım`);
  let v = { tamam: false, total: a.total, sureler: [] };
  if (env.GEMINI_API_KEY) { log('anlatım seslendiriliyor (Gemini)…'); v = await page.evaluate(() => window.__kazi.seslendir()); log('seslendirme:', v.tamam ? 'tamam' : 'EKSİK', v.sureler.join(' ')); }
  else log('GEMINI_API_KEY yok: anlatımsız (altyazı + efekt + müzik)');
  const total = await page.evaluate(() => window.__kazi.total), n = Math.ceil(total * FPS);
  log(`süre ${total.toFixed(1)} sn · ${n} kare`);
  const wav = outFile + '.wav'; fs.writeFileSync(wav, Buffer.from(await page.evaluate(() => window.__kazi.mixWav()), 'base64'));
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-i', wav,
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p', '-r', String(FPS), '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', outFile], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((ok, no) => ff.on('close', c => c ? no(new Error('ffmpeg hata kodu ' + c)) : ok()));
  const t0 = Date.now();
  for (let i = 0; i < n; i++) {
    const d = await page.evaluate(t => window.__kazi.shot(t), i / FPS);
    if (!ff.stdin.write(Buffer.from(d.slice(d.indexOf(',') + 1), 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 300 === 0) log(`kare ${i}/${n} (${Math.round((Date.now() - t0) / 1000)} sn)`);
  }
  ff.stdin.end(); await done; fs.rmSync(wav, { force: true });
  fs.writeFileSync(outFile + '.json', JSON.stringify({ ses: !!v.tamam, total, sureler: v.sureler }));
  log(`video hazır: ${outFile} (${(fs.statSync(outFile).size / 1e6).toFixed(1)} MB, ${Math.round((Date.now() - t0) / 1000)} sn)`);
} catch (e) { console.error('kazi HATA:', e.message); code = 1; }
finally { await browser.close(); server.close(); }
process.exit(code);

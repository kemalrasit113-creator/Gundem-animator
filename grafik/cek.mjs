// grafik/cek.mjs — grafik/<sahne>/index.html sayfasını kare kare çizer -> grafik/<sahne>/kare/*.jpg
//   node grafik/cek.mjs <sahne>
import http from 'http'; import fs from 'fs'; import path from 'path'; import { chromium } from 'playwright';
const K = process.argv[2], R = process.cwd(), O = path.join(R, 'grafik', K, 'kare'); fs.mkdirSync(O, { recursive: true });
const T = { '.html': 'text/html', '.js': 'text/javascript' };
const srv = http.createServer((q, r) => { const f = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(R) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(8765);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
const p = await b.newPage(); p.on('pageerror', e => console.log('ERR', e.message));
await p.goto(`http://127.0.0.1:8765/grafik/${K}/index.html`); await p.waitForFunction(() => window.READY, null, { timeout: 180000 });
const N = await p.evaluate(() => window.TOTAL_FRAMES), t0 = Date.now();
for (let i = 0; i < N; i++) { const u = await p.evaluate(i => window.frame(i), i); fs.writeFileSync(path.join(O, String(i).padStart(4, '0') + '.jpg'), Buffer.from(u.split(',')[1], 'base64')); if ((i + 1) % 60 === 0) console.log(i + 1, '/', N, ((Date.now() - t0) / (i + 1) / 1000).toFixed(2) + ' sn/kare'); }
await b.close(); srv.close();

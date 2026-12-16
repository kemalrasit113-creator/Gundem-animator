// Render frames of web/index.html to JPEGs.
// usage: node render.mjs <outdir> <frames: "a-b" or "1,2,3" or "a-b,c"> [step] [quality]
// env:  RESUME=1 (skip existing)   CPU=1 (force SwiftShader software WebGL)   CHROME_PATH=... (browser)   HASH=#nd / #e (debug passes)
//       WEB=<dir> (default ./web)   PAGE=castsheet.html (character test sheet: frame 0 = all outfits, frame 1 = expressions, HASH=#who=king)
import http from 'http'; import fs from 'fs'; import path from 'path'; import { createRequire } from 'module';
const require = createRequire(import.meta.url);
let chromium;
for (const m of ['playwright-core', 'playwright']) { try { chromium = require(m).chromium; break; } catch {} }
if (!chromium) { console.error('playwright-core not found: run  npm i playwright-core  in the project folder (setup.py does this).'); process.exit(1); }
const [,, outdir, spec, step = '1', qual = '0.95'] = process.argv;
if (!outdir || !spec) { console.error('usage: node render.mjs <outdir> <frames> [step] [quality]'); process.exit(1); }
fs.mkdirSync(outdir, { recursive: true });
let frames = [];
for (const part of spec.split(',')) { if (part.includes('-')) { const [a, b] = part.split('-').map(Number); for (let f = a; f <= b; f += +step) frames.push(f); } else frames.push(+part); }
const root = process.env.WEB || path.resolve('web');
const types = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.ttf': 'font/ttf' };
const srv = http.createServer((q, s) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0].split('#')[0])); if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(s); }).listen(0, '127.0.0.1');
await new Promise(r => srv.on('listening', r));
const findChrome = () => {
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) return process.env.CHROME_PATH;
  const c = process.platform === 'win32'
    ? [[process.env['PROGRAMFILES'], 'Google', 'Chrome', 'Application', 'chrome.exe'], [process.env['PROGRAMFILES(X86)'], 'Google', 'Chrome', 'Application', 'chrome.exe'],
       [process.env.LOCALAPPDATA, 'Google', 'Chrome', 'Application', 'chrome.exe'], [process.env['PROGRAMFILES(X86)'], 'Microsoft', 'Edge', 'Application', 'msedge.exe']].filter((a) => a[0]).map((a) => path.join(...a))
    : process.platform === 'darwin' ? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium']
    : ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'];
  return c.find((x) => x && fs.existsSync(x)); // undefined -> Playwright's own Chromium (npx playwright install chromium)
};
const cpu = !!process.env.CPU;
const args = cpu ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : ['--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--use-gl=angle'];
const launch = async (exe) => chromium.launch({ executablePath: exe, args, headless: true });
let b; const exe = findChrome();
try { b = await launch(exe); } catch (e) { console.log('launch failed with', exe || 'bundled chromium', '-', e.message.split('\n')[0]); b = await launch(undefined); }
const pg = await b.newPage({ viewport: { width: 1920, height: 1080 } });
pg.on('console', m => { const t = m.text(); if (!/GPU stall|WebGL-|GroupMarker/.test(t)) console.log('PAGE', t); }); pg.on('pageerror', e => console.log('ERR', e.message));
await pg.goto(`http://127.0.0.1:${srv.address().port}/${process.env.PAGE || 'index.html'}${process.env.HASH || ''}`);
await pg.waitForFunction(() => window.ready || window.err, null, { timeout: 300000 });
if (await pg.evaluate(() => window.err)) { console.log('page error:', await pg.evaluate(() => window.err)); await b.close(); srv.close(); process.exit(1); }
const renderer = process.env.PAGE ? '2d' : await pg.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'); const d = g && g.getExtension('WEBGL_debug_renderer_info'); return d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : 'unknown'; });
console.log(`renderer: ${renderer}  browser: ${exe || 'bundled'}  frames: ${frames.length}`);
const t0 = Date.now(); let n = 0;
for (const f of frames) {
  const file = path.join(outdir, `f${String(f).padStart(5, '0')}.jpg`);
  if (process.env.RESUME && fs.existsSync(file)) continue;
  const d = await pg.evaluate(([f, q]) => { if (location.hash === '#nd') window.DEBUG_ND = 1; if (location.hash === '#e') window.DEBUG_E = 1; window.renderFrame(f); return document.getElementById('c').toDataURL('image/jpeg', q); }, [f, +qual]);
  fs.writeFileSync(file, Buffer.from(d.split(',')[1], 'base64'));
  if (++n % 30 === 0) console.log(`progress ${n}/${frames.length}  ${((Date.now() - t0) / n / 1000).toFixed(2)} s/frame`);
}
console.log(`done ${n} frames, ${n ? ((Date.now() - t0) / n / 1000).toFixed(2) : 0} s/frame`);
await b.close(); srv.close();

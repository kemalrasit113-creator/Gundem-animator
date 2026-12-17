// "Sıkıştır, çoğalsın" fizik videolarını üretir: node auto/sim.mjs <çıktı-klasörü> [--metin sim/metinler.json] [mekanizma:arena:palet:çarpan:tohum:süre ...]
// --metin verilirse her videoya sırayla bir duygusal/psikolojik anlatım eklenir: Gemini kadın sesiyle okur (GEMINI_API_KEY), cümleler altyazı olur.
import { chromium } from 'playwright';
import http from 'http'; import fs from 'fs'; import path from 'path'; import { spawn } from 'child_process'; import { fileURLToPath } from 'url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.resolve(process.argv[2] || path.join(ROOT, 'out'));
const ARGS = process.argv.slice(3), mi = ARGS.indexOf('--metin'), METIN = mi >= 0 ? JSON.parse(fs.readFileSync(path.resolve(ARGS[mi + 1]), 'utf8')) : null; if (mi >= 0) ARGS.splice(mi, 2);
const SPECS = ARGS.length ? ARGS : ['makas:altigen:neon:3:1:46', 'pres:daire:lav:2.3:2:46', 'disli:kare:zehir:2.5:17:46'];
const FPS = 30, SR = 44100, OFF = .8, env = process.env;
const log = (...a) => console.log(`[${new Date().toISOString().slice(11, 19)}]`, ...a);
const MIME = { '.html': 'text/html', '.js': 'text/javascript' };
const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const port = server.address().port;

// ---------- ses: olaylardan sentez (telifsiz) ----------
function synth(events, T) {
  const N = Math.ceil((T + .5) * SR), a = new Float32Array(N); let seed = 9; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const tone = (t0, f, amp, dur, type = 'sin', drop = 0) => { const i0 = Math.floor(t0 * SR), n = Math.floor(dur * SR); let ph = 0;
    for (let i = 0; i < n && i0 + i < N; i++) { const k = i / SR, env = Math.exp(-k / (dur * .28)) * Math.min(1, i / 40), ff = f * (1 - drop * Math.min(1, k / dur)); ph += TAU * ff / SR;
      const w = type === 'tri' ? 2 / Math.PI * Math.asin(Math.sin(ph)) : type === 'noise' ? rnd() * 2 - 1 : Math.sin(ph); a[i0 + i] += w * amp * env; } };
  const TAU = Math.PI * 2, bins = new Map();
  for (const [t, k, v, n] of events) {
    if (k === 'w' || k === 'p' || k === 'b') { const b = Math.floor(t * 50), c = bins.get(b) || 0; if (c >= 3) continue; bins.set(b, c + 1);
      const s = Math.min(1, v / 1100); tone(t, (k === 'w' ? 700 : k === 'p' ? 420 : 1300) + s * 700 + rnd() * 120, .05 + s * .13, .05, 'sin', .3); }
    else if (k === 'c') { const f = 260 * Math.pow(2, Math.min(n, 900) / 260); tone(t, Math.min(f, 2200), .17, .12, 'tri', .45); tone(t, 0, .045, .05, 'noise'); }
    else if (k === 'm') { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(t + i * .07, f, .14, .35, 'sin')); }
    else if (k === 'x') { tone(t, 80, .7, 1.4, 'sin', .6); tone(t, 0, .45, .9, 'noise'); [392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(t + .25 + i * .09, f, .2, .6, 'tri')); }
  }
  // hafif ritim yatağı: 120 bpm yumuşak tık + bas
  for (let t = .5; t < T - 4.3; t += .5) { tone(t, 55 + (Math.floor(t * 2) % 4 === 0 ? 0 : 0), .12, .25, 'sin', .2); }
  const out = Buffer.alloc(44 + N * 2);
  out.write('RIFF', 0); out.writeUInt32LE(36 + N * 2, 4); out.write('WAVEfmt ', 8); out.writeUInt32LE(16, 16); out.writeUInt16LE(1, 20); out.writeUInt16LE(1, 22); out.writeUInt32LE(SR, 24); out.writeUInt32LE(SR * 2, 28); out.writeUInt16LE(2, 32); out.writeUInt16LE(16, 34); out.write('data', 36); out.writeUInt32LE(N * 2, 40);
  for (let i = 0; i < N; i++) out.writeInt16LE(Math.round(Math.tanh(a[i] * 1.2) * 30000), 44 + i * 2);
  return out;
}

// ---------- anlatım: Gemini TTS (tek çağrı), cümle sınırları sessizliklerden bulunur ----------
const run = (cmd, args) => new Promise((ok, no) => { let e = ''; const p = spawn(cmd, args); p.stderr.on('data', d => e += d); p.on('close', c => c ? no(new Error(cmd + ' ' + c + ' ' + e.slice(-300))) : ok(e)); });
async function tts(text, wav) {
  const key = env.GEMINI_API_KEY; if (!key) return null;
  const models = [env.GEMINI_TTS || 'gemini-2.5-flash-preview-tts', 'gemini-2.5-pro-preview-tts'], voice = (env.VOICE || 'Aoede|').split('|')[0];
  for (const m of models) for (let tr = 0; tr < 3; tr++) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({ contents: [{ parts: [{ text: 'Canlı, enerjik ve merak uyandıran bir kadın sesiyle, izleyiciyle konuşur gibi, HIZLI ve akıcı tempoda Türkçe oku. Önemli kelimeleri vurgula, sesin tonunu iniş çıkışlı tut, monoton olma. Cümleler arasında neredeyse hiç durma, cümleleri birbirine bağla: \n\n' + text }] }],
          generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } } } }) });
      if (r.status === 429 || r.status >= 500) { log('TTS bekle', m, r.status); await new Promise(z => setTimeout(z, 25000)); continue; }
      if (!r.ok) { log('TTS hata', m, r.status, (await r.text()).slice(0, 200)); break; }
      const j = await r.json(), part = j.candidates[0].content.parts.find(p => p.inlineData), rate = +(/rate=(\d+)/.exec(part.inlineData.mimeType || '') || [0, 24000])[1];
      const raw = wav + '.pcm'; fs.writeFileSync(raw, Buffer.from(part.inlineData.data, 'base64'));
      await run('ffmpeg', ['-y', '-loglevel', 'error', '-f', 's16le', '-ar', String(rate), '-ac', '1', '-i', raw, '-af', 'atempo=' + (env.SES_HIZ || '1.15') + ',silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=stop_periods=-1:stop_duration=0.12:stop_threshold=-40dB:stop_silence=0.1', '-ar', String(SR), wav]);
      fs.rmSync(raw); return wav;
    } catch (e) { log('TTS', m, e.message); }
  }
  return null;
}
async function timing(sents, wav) { // her cümlenin [başlangıç, bitiş] saniyesi
  const chars = sents.map(x => x.length + 8), tot = chars.reduce((a, b) => a + b, 0);
  if (!wav) { let a = OFF; return sents.map((s, i) => { const d = chars[i] / 15; const r = { a, b: a + d, s }; a += d + .35; return r; }); }
  const dur = +(/Duration: (\d+):(\d+):([\d.]+)/.exec(await run('ffmpeg', ['-i', wav, '-f', 'null', '-'])) || []).slice(1).reduce((a, x) => a * 60 + +x, 0);
  const st = await run('ffmpeg', ['-i', wav, '-af', 'silencedetect=noise=-36dB:d=0.1', '-f', 'null', '-']), sil = [];
  for (const m of st.matchAll(/silence_end: ([\d.]+) \| silence_duration: ([\d.]+)/g)) sil.push({ e: +m[1], d: +m[2] });
  // beklenen sınırlara (karakter oranı) en yakın uzun sessizlikleri seç
  const bounds = []; let acc = 0;
  for (let i = 0; i < sents.length - 1; i++) { acc += chars[i]; const exp = dur * acc / tot; let best = null, bs = 1e9;
    for (const x of sil) { const mid = x.e - x.d / 2, sc = Math.abs(mid - exp) - x.d * 2; if (mid > (bounds.at(-1) || 0) + .4 && sc < bs) { bs = sc; best = mid; } }
    bounds.push(best && Math.abs(best - exp) < 3 ? best : exp); }
  const pts = [0, ...bounds, dur]; return { dur, caps: sents.map((s, i) => ({ a: OFF + pts[i], b: OFF + pts[i + 1] - (i < sents.length - 1 ? .05 : -.6), s })) };
}

// tohum seçimi: 999 topa videonun sonuna doğru (≈%70–85) ulaşan bir başlangıç bul (fizik tarayıcısız, hızlı)
async function bestSeed(cfg) {
  const { createSim } = await import('../sim/sikistirma.js'), T = cfg.sure; let best = 1, bd = 1e9;
  for (let seed = 1; seed <= 40; seed++) { const S = createSim({ ...cfg, seed }); let hit = null;
    for (let i = 0; i < 120 * (T - 4.3); i++) { S.step(1 / 120); if (S.n >= 999) { hit = S.t; break; } }
    const d = hit == null ? 1e6 - S.n : hit < .68 * T ? .68 * T - hit : hit > T - 7 ? hit - (T - 7) : 0;
    if (d < bd) { bd = d; best = seed; } if (d === 0) break; }
  log('tohum seçildi:', best, bd ? '(yaklaşık)' : ''); return best;
}

async function make(page, spec, metin) {
  const [mekanizma, arena, palet, mult, seed, sure] = spec.split(':');
  const cfg = { mekanizma, arena, palet, mult: +mult || 3, seed: seed === 'auto' || seed === '0' ? 0 : +seed || 7, sure: +sure || 48 };
  const name = `sim-${mekanizma}-${arena}-${palet}`, mp4 = path.join(OUT, name + '.mp4'), wav = path.join(OUT, name + '.wav');
  let voice = null;
  if (metin) { voice = await tts(metin.cumleler.join('\n'), path.join(OUT, name + '.ses.wav')); const tm = await timing(metin.cumleler, voice);
    if (Array.isArray(tm)) cfg.altyazi = tm; else { cfg.altyazi = tm.caps; cfg.sure = Math.max(cfg.sure, Math.ceil(OFF + tm.dur + 5)); }
    cfg.sure = Math.max(cfg.sure, Math.ceil(cfg.altyazi.at(-1).b + 4.5)); log(name, voice ? 'anlatım sesi hazır' : 'SES YOK (anahtar yok/hata): sadece altyazı', '· süre', cfg.sure); }
  if (!cfg.seed) cfg.seed = await bestSeed(cfg);
  const { T } = await page.evaluate(c => SIM.init(c), cfg);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', path.join(OUT, name + '.v.mp4')], { stdio: ['pipe', 'inherit', 'inherit'] });
  const frames = Math.round(T * FPS);
  for (let i = 0; i < frames; i++) {
    const d = await page.evaluate(() => SIM.frame());
    if (!ff.stdin.write(Buffer.from(d.slice(23), 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 300 === 0) log(name, `kare ${i}/${frames}`, 'top:', await page.evaluate(() => SIM.n));
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r));
  const events = await page.evaluate(() => SIM.events());
  fs.writeFileSync(wav, synth(events, T));
  const mix = voice ? ['-i', voice, '-filter_complex', `[1:a]volume=0.3[s];[2:a]adelay=${OFF * 1000}|${OFF * 1000},volume=1.6,asplit[v][k];[s][k]sidechaincompress=threshold=0.02:ratio=8:attack=15:release=350:makeup=1[sd];[sd][v]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95[a]`, '-map', '0:v', '-map', '[a]'] : [];
  await run('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(OUT, name + '.v.mp4'), '-i', wav, ...mix, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-shortest', mp4]);
  fs.rmSync(path.join(OUT, name + '.v.mp4')); fs.rmSync(wav); if (voice) fs.rmSync(voice);
  const maxN = events.filter(e => e[1] === 'c').reduce((m, e) => Math.max(m, e[3]), 1);
  log('Hazır:', mp4, '· en çok top:', maxN);
  return { mp4, maxN, cfg, baslik: metin?.baslik, ses: !!voice };
}

fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ args: ['--disable-gpu'] }); const page = await browser.newPage({ viewport: { width: 540, height: 960 } });
page.on('pageerror', e => log('SAYFA HATASI', e.message));
await page.goto(`http://127.0.0.1:${port}/sim/sim.html`); await page.waitForFunction(() => window.SIM);
const res = []; for (const [i, s] of SPECS.entries()) res.push(await make(page, s, METIN?.[i % METIN.length]));
fs.writeFileSync(path.join(OUT, 'sim-sonuc.json'), JSON.stringify(res, null, 1));
await browser.close(); server.close();

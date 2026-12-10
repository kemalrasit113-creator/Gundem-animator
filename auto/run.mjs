// Gündem Animatör — otomatik mod (GitHub Actions'ta çalışır)
//   node auto/run.mjs plan  → sabah: en viral magazin konusunu seç, senaryoyu yaz (auto/plan.json)
//   node auto/run.mjs make  → öğlen: videoyu oluştur, YouTube'a yükle (out/ klasörüne de kaydeder)
//   node auto/run.mjs all   → ikisi birden (elle deneme için)
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const PLAN = path.join(ROOT, 'auto/plan.json');
const HIST = path.join(ROOT, 'auto/gecmis.json');
const OUT = path.join(ROOT, 'out');
const env = process.env;
const mode = process.argv[2] || 'all';
const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Istanbul' }).format(new Date());
const HOOK_ORDER = ['merak', 'sok', 'sondakika', 'geri_sayim', 'sondan_basla', 'kim_hakli', 'soru', 'mit', 'sir', 'tepki'];
const HOOK_TODAY = HOOK_ORDER[Math.floor(Date.parse(today) / 864e5) % HOOK_ORDER.length];
const log = (...a) => console.log(`[${new Date().toISOString().slice(11, 19)}]`, ...a);
const readJSON = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };

if (!env.YT_API_KEY) { console.log('Kurulum bekleniyor: YT_API_KEY gizli anahtarı henüz eklenmemiş.'); process.exit(0); }

// index.html'i yerel bir sunucudan aç (tarayıcıdaki uygulamanın aynısı çalışır)
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '') || 'index.html');
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': p.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: 1200, height: 1400 } });
page.on('pageerror', e => log('sayfa hatası:', e.message));
await page.goto(`http://127.0.0.1:${server.address().port}/index.html`);
await page.waitForFunction(() => window.GA);
await page.evaluate(k => {
  GA.set('ytKey', k.yt); GA.set('hook', k.hook); GA.set('gmKey', k.gm); GA.set('region', k.region); GA.set('tone', k.tone);
  if (k.voice) GA.set('voiceName', k.voice);
}, { yt: env.YT_API_KEY, gm: env.GEMINI_API_KEY || '', region: env.REGION || 'TR', tone: env.TONE || 'komik ve esprili', hook: env.HOOK && env.HOOK !== 'rotate' ? env.HOOK : HOOK_TODAY, voice: env.VOICE || '' });

async function plan() {
  const hist = readJSON(HIST, []);
  const used = new Set(hist.map(h => h.sourceId));
  log('YouTube trendleri inceleniyor…');
  const list = await page.evaluate(() => GA.getTrends('mag'));
  log(`${list.length} viral video bulundu.`);
  const tr = v => /^tr/i.test(v.lang || '') || /[çğıöşüÇĞİÖŞÜ]/.test(v.title);
  const pick = list.find(v => !used.has(v.id) && tr(v)) || list.find(v => !used.has(v.id));
  if (!pick) throw new Error('Yeni viral konu bulunamadı.');
  log('Seçilen konu:', pick.title, `(${Math.round(pick.speed)} izlenme/saat)`);
  let story, err;
  for (let a = 0; a < 3 && !story; a++) {
    try { story = await page.evaluate(async v => GA.strip(GA.prepStory(await GA.writeScript(GA.topicOf(v)))), pick); }
    catch (e) { err = e; log('Senaryo denemesi başarısız:', e.message); await page.waitForTimeout(5000); }
  }
  if (!story) throw err;
  fs.writeFileSync(PLAN, JSON.stringify({ date: today, source: { id: pick.id, title: pick.title, speed: Math.round(pick.speed) }, story }, null, 1));
  log('Senaryo hazır:', story.title, '· kanca:', story.hookType, '→', story.hook);
}

async function token() {
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, refresh_token: env.YT_REFRESH_TOKEN, grant_type: 'refresh_token' })
  });
  const j = await r.json();
  if (!j.access_token) throw new Error('YouTube izni alınamadı: ' + (j.error_description || j.error));
  return j.access_token;
}
async function upload(buf, type, s) {
  const tags = (s.hashtags || []).map(h => String(h).replace(/^#/, '')).filter(Boolean).slice(0, 15);
  let title = String(s.yt_title || s.title).trim();
  if (!/#shorts/i.test(title)) title = (title.slice(0, 90) + ' #shorts');
  const description = `${s.yt_desc || s.hook}\n\n${(s.hashtags || []).join(' ')}\n\nBu animasyon yapay zekâ yardımıyla hazırlanmıştır; karakterler kurgusaldır.`;
  const meta = {
    snippet: { title: title.slice(0, 100), description: description.slice(0, 4900), tags, categoryId: '24', defaultLanguage: 'tr', defaultAudioLanguage: 'tr' },
    status: { privacyStatus: env.PRIVACY || 'public', selfDeclaredMadeForKids: false, containsSyntheticMedia: true }
  };
  const at = await token();
  const r = await fetch('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + at, 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': type, 'X-Upload-Content-Length': String(buf.length) },
    body: JSON.stringify(meta)
  });
  if (!r.ok) throw new Error('YouTube yükleme başlatılamadı: ' + (await r.text()).slice(0, 400));
  const r2 = await fetch(r.headers.get('location'), { method: 'PUT', headers: { 'Content-Type': type }, body: buf });
  const j = await r2.json();
  if (!j.id) throw new Error('YouTube yüklemesi başarısız: ' + JSON.stringify(j).slice(0, 400));
  return j;
}

async function make() {
  let p = readJSON(PLAN, null);
  if (!p || p.date !== today || readJSON(HIST, []).some(h => h.sourceId === p.source.id)) { log('Bugünün senaryosu yok, şimdi hazırlanıyor.'); await plan(); p = readJSON(PLAN, null); }
  log('Video hazırlanıyor:', p.story.title);
  await page.evaluate(s => GA.openStory(s), p.story);
  const hasVoice = await page.evaluate(() => !!GA.story.voice);
  log(hasVoice ? 'Seslendirme hazır.' : 'UYARI: seslendirme alınamadı, video müzikli ama anlatımsız.');
  log('Kayıt başlıyor (video süresi kadar sürer)…');
  const r = await page.evaluate(async () => {
    const v = await GA.recordVideo();
    const b64 = await new Promise(res => { const fr = new FileReader(); fr.onload = () => res(fr.result.split(',')[1]); fr.readAsDataURL(v.blob); });
    return { b64, ext: v.ext, type: v.type, meta: v.meta };
  });
  const buf = Buffer.from(r.b64, 'base64');
  fs.mkdirSync(OUT, { recursive: true });
  const file = path.join(OUT, `${today}.${r.ext}`);
  fs.writeFileSync(file, buf);
  fs.writeFileSync(path.join(OUT, 'aciklama.txt'), r.meta);
  log(`Video kaydedildi: ${file} (${(buf.length / 1e6).toFixed(1)} MB)`);

  const entry = { date: today, sourceId: p.source.id, source: p.source.title, title: p.story.title, hookType: p.story.hookType, hook: p.story.hook, voice: hasVoice };
  if (env.YT_REFRESH_TOKEN && env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) {
    log('YouTube\'a yükleniyor…');
    const j = await upload(buf, r.type, p.story);
    entry.youtube = `https://youtube.com/shorts/${j.id}`;
    entry.privacy = j.status?.privacyStatus;
    log('Yüklendi:', entry.youtube, '·', entry.privacy);
  } else log('YouTube izni (YT_REFRESH_TOKEN) eklenmemiş: video yüklenmedi, sadece kaydedildi.');
  const hist = readJSON(HIST, []); hist.unshift(entry);
  fs.writeFileSync(HIST, JSON.stringify(hist.slice(0, 400), null, 1));
  if (env.GITHUB_OUTPUT) fs.appendFileSync(env.GITHUB_OUTPUT, `video=${file}\n`);
}

try {
  if (mode === 'plan') await plan();
  else if (mode === 'make') await make();
  else { await plan(); await make(); }
} catch (e) { console.error('HATA:', e.message); process.exitCode = 1; }
finally { await browser.close(); server.close(); }

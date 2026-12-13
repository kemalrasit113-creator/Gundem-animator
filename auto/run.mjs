// Gündem Animatör — otomatik mod (GitHub Actions'ta çalışır)
//   node auto/run.mjs plan         → sabah: YouTube'u tara, öğlen videosunun senaryosunu yaz + kanal raporunu güncelle
//   node auto/run.mjs make ogle    → öğlen videosunu yap ve yükle (varsayılan: psikoloji / Düşünce Evi tarzı)
//   node auto/run.mjs make aksam   → akşam videosunu yap ve yükle (varsayılan: 3D adım adım yapım)
//   node auto/run.mjs stats        → sadece istatistik + rapor (auto/rapor.md)
//   node auto/run.mjs all          → plan + öğlen videosu (elle deneme için)
//   node auto/run.mjs onizleme ogle → yeni senaryo + video yap, YouTube'a YÜKLEME, geçmişe yazma (indirilebilir dosya olarak kalır)
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const HIST = path.join(ROOT, 'auto/gecmis.json');
const BANK = path.join(ROOT, 'auto/cumleler.json'); // kullanılan tüm cümleler (tekrar etmesin diye)
const REPORT = path.join(ROOT, 'auto/rapor.md');
const OUT = path.join(ROOT, 'out');
const env = process.env;
const mode = process.argv[2] || 'all';
const PREVIEW = mode === 'onizleme';
const SLOT = process.argv[3] === 'aksam' ? 'aksam' : 'ogle';
const PLAN = path.join(ROOT, PREVIEW ? `out/plan-onizleme.json` : `auto/plan-${SLOT}.json`);
const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Istanbul' }).format(new Date());
const HOOK_ORDER = ['merak', 'sok', 'sondakika', 'geri_sayim', 'sondan_basla', 'kim_hakli', 'soru', 'mit', 'sir', 'tepki'];
const log = (...a) => console.log(`[${new Date().toISOString().slice(11, 19)}]`, ...a);
const readJSON = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
// Uyarı: GitHub'da "issue" açılır → sahibine e-posta/bildirim gider
const alerts = [];
const alert = m => { alerts.push(m); log('⚠️ UYARI:', m); };
const flushAlerts = () => { if (alerts.length && env.GITHUB_OUTPUT) fs.appendFileSync(env.GITHUB_OUTPUT, `uyari<<EOF_UYARI\n${alerts.join('\n\n')}\nEOF_UYARI\n`); };
const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
const ageDays = d => (Date.parse(today) - Date.parse(d)) / 864e5;

/* ---- Kendi kendine öğrenme: izlenme verisine göre tarz ve kanca seçimi ---- */
function measured(days = 30) { return readJSON(HIST, []).filter(h => h.views != null && ageDays(h.date) <= days && ageDays(h.date) >= 1); }
function styleFor(slot) {
  if (['cizgi', '3d', 'psiko'].includes(env.STYLE)) return env.STYLE;
  return slot === 'ogle' ? 'psiko' : '3d'; // öğlen: duygusal / psikolojik (Düşünce Evi), akşam: 3D adım adım yapım
}
function hookFor() {
  if (env.HOOK && env.HOOK !== 'auto') return env.HOOK;
  const all = readJSON(HIST, []).filter(h => h.hookType), m = measured(45).filter(h => h.hookType);
  const untried = HOOK_ORDER.filter(k => !all.some(h => h.hookType === k));
  if (untried.length) return untried[0];
  const score = k => avg(m.filter(h => h.hookType === k).map(h => h.views));
  const best = [...HOOK_ORDER].sort((x, y) => score(y) - score(x));
  return Math.random() < .7 ? best[Math.floor(Math.random() * 3)] : HOOK_ORDER[Math.floor(Math.random() * HOOK_ORDER.length)];
}
const STYLE = styleFor(SLOT);
const VOICE = env.VOICE || (STYLE === 'psiko' ? 'Charon|onyx' : STYLE === '3d' ? 'Aoede|shimmer' : 'Kore|nova'); // kadın sesi (yapay zekâ sesi, telifsiz)

if (!env.YT_API_KEY) { console.log('Kurulum bekleniyor: YT_API_KEY gizli anahtarı henüz eklenmemiş.'); process.exit(0); }

// index.html'i yerel bir sunucudan aç (tarayıcıdaki uygulamanın aynısı çalışır)
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '') || 'index.html');
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': p.endsWith('.html') ? 'text/html; charset=utf-8' : p.endsWith('.js') ? 'text/javascript; charset=utf-8' : 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1200, height: 1400 } });
page.on('pageerror', e => log('sayfa hatası:', e.message));
page.on('console', m => { const t = m.text(); if (/Gemini|karakter|TTS/.test(t)) log('sayfa:', t.slice(0, 220)); });
await page.goto(`http://127.0.0.1:${server.address().port}/index.html`);
await page.waitForFunction(() => window.GA);
await page.evaluate(k => {
  GA.set('ytKey', k.yt); GA.set('gmKey', k.gm); GA.set('region', k.region); GA.set('tone', k.tone);
  if (k.voice) GA.set('voiceName', k.voice);
}, { yt: env.YT_API_KEY, gm: env.GEMINI_API_KEY || '', region: env.REGION || 'TR', tone: env.TONE || 'komik ve esprili', voice: VOICE });

async function plan() {
  if (STYLE === '3d') return plan3D();
  if (STYLE === 'psiko') return planPsiko();
  const hist = readJSON(HIST, []);
  const used = new Set(hist.map(h => h.sourceId));
  log('Viral radar: YouTube trendleri ve son 48 saatin Shorts\'ları taranıyor…');
  const list = await page.evaluate(() => GA.radar());
  const fresh = list.filter(v => !used.has(v.id) && !v.sensitive);
  log(`${list.length} video tarandı, ${fresh.length} uygun aday. İlk 5:`);
  fresh.slice(0, 5).forEach(v => log(`  · ${v.title.slice(0, 70)} (${Math.round(v.speed)}/sa${v.isShort ? ', Shorts' : ''})`));
  const tr = v => /^tr/i.test(v.lang || '') || /[çğıöşüÇĞİÖŞÜ]/.test(v.title);
  const cands = [...fresh.filter(tr).slice(0, 25), ...fresh.filter(v => !tr(v)).slice(0, 15)];
  if (!cands.length) throw new Error('Yeni viral konu bulunamadı.');
  const ch = await page.evaluate(([c, d]) => GA.chooseTopic(c, d).then(r => ({ ...r })), [cands, hist.slice(0, 15).map(h => h.source)]);
  const pick = ch.v;
  log('Seçilen konu:', pick.title, `(${Math.round(pick.speed)} izlenme/saat)`, ch.angle ? '· açımız: ' + ch.angle : '');
  const hook = hookFor(); log('Kanca:', hook);
  await page.evaluate(h => GA.set('hook', h), hook);
  let story, err;
  for (let a = 0; a < 3 && !story; a++) {
    try { story = await page.evaluate(async ([v, c]) => GA.strip(GA.prepStory(await GA.writeScript(GA.topicPlus(v, c)))), [pick, { angle: ch.angle, lessons: ch.lessons }]); }
    catch (e) { err = e; log('Senaryo denemesi başarısız:', e.message); await page.waitForTimeout(5000); }
  }
  if (!story) throw err;
  fs.writeFileSync(PLAN, JSON.stringify({ date: today, style: 'cizgi', source: { id: pick.id, title: pick.title, speed: Math.round(pick.speed) }, angle: ch.angle, lessons: ch.lessons, story }, null, 1));
  log('Senaryo hazır:', story.title, '· kanca:', story.hookType, '→', story.hook);
}

async function plan3D() {
  const hist = readJSON(HIST, []);
  const recent = hist.filter(h => h.theme).map(h => h.theme);
  let theme, src = null, dunya;
  try {
    log('YouTube\'da tutan "adım adım yapım" Shorts\'ları taranıyor…');
    const t = await page.evaluate(r => GA.trend3D(r), recent);
    theme = t.theme; src = t.src; dunya = t.dunya; log('Trend:', src ? `${src.title} (${src.views} izlenme)` : '-', '→', t.why);
  } catch (e) {
    log('Trend taraması olmadı, hazır listeden seçiliyor:', e.message);
    const themes = await page.evaluate(() => [...GA.THEMESGEN, ...GA.THEMES3D]);
    const last = th => { const i = hist.findIndex(h => h.theme === th); return i < 0 ? 1e9 : i; };
    theme = [...themes].sort((a, b) => last(b) - last(a))[0];
  }
  log('3D konu:', theme);
  let story, err;
  for (let a = 0; a < 3 && !story; a++) {
    try { story = await page.evaluate(async ([th, d]) => GA.strip(GA.prep3D(await GA.write3D(th, d))), [theme, dunya]); }
    catch (e) { err = e; log('Senaryo denemesi başarısız:', e.message); await page.waitForTimeout(5000); }
  }
  if (!story) throw err;
  fs.writeFileSync(PLAN, JSON.stringify({ date: today, style: '3d', source: { id: `3d-${today}-${SLOT}`, title: theme, trend: src }, theme, story }, null, 1));
  log('3D senaryo hazır:', story.title, '→', story.hook, '· dünya:', story.dunya, story.ortam ? '· ortam: ' + story.ortam : '', story.parcalar ? '· parça: ' + story.parcalar.length : '');
}

// Psikoloji videosu: yeni konu + daha önce hiç kullanılmamış cümleler + farklı bir arka plan çeşidi
async function planPsiko() {
  const P = await import(path.join(ROOT, 'psiko.js'));
  const hist = readJSON(HIST, []), bank = readJSON(BANK, []).map(b => b.c);
  const ps = hist.filter(h => h.style === 'psiko'), eskiKonular = [...new Set([...P.KANALDA_OLAN, ...ps.map(h => h.theme).filter(Boolean)])];
  const oneriler = P.KONULAR.filter(k => !eskiKonular.some(e => P.ayniKonu(e, k))).sort(() => Math.random() - .5).slice(0, 12);
  const yasak = bank.slice(0, 120); // en yeni cümleler isteğe eklenir; kontrol ise bankanın tamamıyla yapılır
  let story, ek = '', last;
  for (let a = 0; a < 5 && !story; a++) {
    try {
      const s = await page.evaluate(async o => GA.strip(await GA.prepPsiko(await GA.writePsiko(o))), { eskiKonular, yasak, oneriler, ek });
      const sorun = P.denetle(s, eskiKonular, bank);
      if (!sorun.length) { story = s; break; }
      last = sorun; log(`Deneme ${a + 1}: tekrar bulundu →`, sorun.map(x => `[${x.tur}] ${x.metin}`).join(' | '));
      const konu = sorun.find(x => x.tur === 'konu'), cs = sorun.filter(x => x.tur !== 'konu').map(x => x.metin);
      ek = [konu ? `"${konu.metin}" konusu daha önce işlendi, BAŞKA bir konu seç.` : '', cs.length ? `Şu cümleler tekrar ya da çok benzer, hiçbirini ve benzerini kullanma:\n- ${cs.join('\n- ')}` : ''].filter(Boolean).join('\n');
    } catch (e) { last = e.message; log('Senaryo denemesi başarısız:', e.message); await page.waitForTimeout(5000); }
  }
  if (!story) throw new Error('Tekrarsız psikoloji senaryosu yazılamadı: ' + JSON.stringify(last).slice(0, 300));
  story.sim = P.cesitSec(ps.slice(0, 8).map(h => h.sim), Date.now());
  fs.writeFileSync(PLAN, JSON.stringify({ date: today, style: 'psiko', source: { id: `psiko-${today}-${SLOT}`, title: story.konu }, theme: story.konu, story }, null, 1));
  log('Psikoloji senaryosu hazır:', story.konu, '→', story.hook, '· arka plan:', P.cesitAdi(story.sim));
}

// Videoyu kare kare çizip ffmpeg ile MP4 yap (yavaş bilgisayarda da akıcı 30 fps)
async function renderMp4(file) {
  const total = await page.evaluate(() => GA.total), fps = 30, n = Math.ceil(total * fps);
  const wav = path.join(OUT, 'ses.wav');
  fs.writeFileSync(wav, Buffer.from(await page.evaluate(() => GA.mixWav()), 'base64'));
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-i', wav,
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-r', String(fps), '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', file], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((res, rej) => ff.on('close', c => c ? rej(new Error('ffmpeg hata kodu ' + c)) : res()));
  const t0 = Date.now();
  for (let i = 0; i < n; i++) {
    const d = await page.evaluate(t => GA.shot(t), i / fps);
    if (!ff.stdin.write(Buffer.from(d.slice(d.indexOf(',') + 1), 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 150 === 0) log(`kare ${i}/${n} (${Math.round((Date.now() - t0) / 1000)} sn)`);
  }
  ff.stdin.end(); await done; await page.evaluate(() => GA.endShots()); fs.unlinkSync(wav);
}

/* ---- İstatistik ve kanal raporu (auto/rapor.md) ---- */
const fmtN = n => Math.round(n).toLocaleString('tr-TR');
const bar = p => '▓'.repeat(Math.round(Math.min(1, p) * 10)) + '░'.repeat(10 - Math.round(Math.min(1, p) * 10));
async function stats() {
  const hist = readJSON(HIST, []), vid = h => (/shorts\/([\w-]{6,})/.exec(h.youtube || '') || [])[1];
  const ids = hist.map(vid).filter(Boolean).slice(0, 200);
  let channelId = null, chs = null;
  for (let i = 0; i < ids.length; i += 50) {
    const j = await page.evaluate(q => GA.ytApi('videos', { part: 'statistics,snippet,status', id: q }), ids.slice(i, i + 50).join(','));
    for (const v of j.items || []) { const h = hist.find(x => vid(x) === v.id); if (!h) continue; channelId = channelId || v.snippet.channelId;
      Object.assign(h, { views: +v.statistics.viewCount || 0, likes: +v.statistics.likeCount || 0, comments: +v.statistics.commentCount || 0, privacy: v.status?.privacyStatus || h.privacy, statsAt: today }); }
  }
  for (const h of hist) { const id = vid(h); if (!id || h.statsAt === today) continue; if (ageDays(h.date) <= 2) { h.privacy = 'gizli/erişilemez';
      alert(`"${h.title}" (${h.date}) videosu dışarıdan görünmüyor, büyük ihtimalle GİZLİ: ${h.youtube}`); } }
  if (channelId) { try { const j = await page.evaluate(id => GA.ytApi('channels', { part: 'statistics', id }), channelId); chs = j.items?.[0]?.statistics; } catch { } }
  fs.writeFileSync(HIST, JSON.stringify(hist.slice(0, 400), null, 1));
  const up = hist.filter(h => h.youtube), d90 = up.filter(h => ageDays(h.date) <= 90), v90 = d90.reduce((x, h) => x + (h.views || 0), 0), subs = +(chs?.subscriberCount || 0);
  const m = measured(30), row = (name, arr) => `| ${name} | ${arr.length} | ${fmtN(avg(arr.map(h => h.views)))} | ${arr.length ? (100 * avg(arr.map(h => (h.likes || 0) / Math.max(1, h.views)))).toFixed(1) + '%' : '-'} |`;
  const priv = up.filter(h => h.privacy && h.privacy !== 'public').length;
  const L = [`# 📊 Kanal raporu — ${today}`, '', '## Para kazanma hedefi (YouTube Partner Programı)',
    `- Abone: **${fmtN(subs)} / 1.000** ${bar(subs / 1000)} %${(subs / 10).toFixed(1)}`,
    `- Son 90 günde bizim Shorts izlenmemiz (yaklaşık): **${fmtN(v90)} / 10.000.000** ${bar(v90 / 1e7)} %${(v90 / 1e5).toFixed(2)}`,
    `- Yüklenen video: ${up.length} (son 90 gün: ${d90.length})${priv ? ` · ⚠️ ${priv} video herkese açık değil` : ''}`,
    `- Not: YouTube yeni başvurularda eşiği yükseltebilir; güncel şartlar için YouTube Studio → Para kazanma sayfasına bak.`, '',
    '## Hangi tarz daha çok tutuyor? (son 30 gün)', '| Tarz | Video | Ortalama izlenme | Beğeni oranı |', '|---|---|---|---|',
    row('Psikoloji (Düşünce Evi)', m.filter(h => h.style === 'psiko')), row('3D adım adım', m.filter(h => h.style === '3d')), row('Çizgi film (gündem)', m.filter(h => (h.style || 'cizgi') === 'cizgi')), '',
    '## Hangi kanca daha çok tutuyor? (çizgi film, son 45 gün)', '| Kanca | Video | Ortalama izlenme | Beğeni oranı |', '|---|---|---|---|',
    ...HOOK_ORDER.map(k => row(k, measured(45).filter(h => h.hookType === k))), '',
    '## En çok izlenen 5 video', ...[...up].filter(h => h.views != null).sort((a, b) => b.views - a.views).slice(0, 5).map((h, i) => `${i + 1}. [${h.title}](${h.youtube}) — ${fmtN(h.views)} izlenme · ${h.style || 'cizgi'}${h.hookType ? ' · ' + h.hookType : ''}`), '',
    '## Sistemin yarınki kararı', `- Öğlen: **${styleFor('ogle')}** · Akşam: **${styleFor('aksam')}** · Sıradaki kanca: **${hookFor()}**`,
    '- Kural: bir tarz 6+ videoda diğerinin 2,5 katı izlenirse iki saatte de o tarz yapılır. Kancalar önce hepsi denenir, sonra en iyi 3 kanca ağırlıklı kullanılır.'];
  fs.writeFileSync(REPORT, L.join('\n') + '\n');
  log(`Rapor güncellendi: abone ${subs}, son 90 gün ${v90} izlenme.`);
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
  const is3d = s.kind === '3d', isPs = s.kind === 'psiko';
  const description = `${s.yt_desc || s.hook}\n\n${(s.hashtags || []).join(' ')}\n\n${isPs ? 'Bu video yapay zekâ yardımıyla hazırlanmıştır; seslendirme yapay zekâ sesidir, arka plandaki simülasyon kanalımıza aittir. Tıbbi ya da psikolojik tavsiye yerine geçmez.' : is3d ? 'Bu 3D animasyon yapay zekâ yardımıyla hazırlanmış temsili bir anlatımdır.' : 'Bu animasyon yapay zekâ yardımıyla hazırlanmıştır; karakterler kurgusaldır.'}`;
  const meta = {
    snippet: { title: title.slice(0, 100), description: description.slice(0, 4900), tags, categoryId: is3d || isPs ? '27' : '24', defaultLanguage: 'tr', defaultAudioLanguage: 'tr' },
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
  // REPLACE: yüklenmiş bir videoyu aynı senaryoyla, güncel sistemle yeniden yap (eskisini kullanıcı siler)
  const REPL = (/(?:shorts\/|v=|^)([\w-]{11})/.exec((env.REPLACE || '').trim()) || [])[1];
  const old = REPL ? readJSON(HIST, []).find(h => (h.youtube || '').includes(REPL)) : null;
  if (REPL && !old) throw new Error('Yenilenecek video geçmişte bulunamadı: ' + REPL);
  if (old) { const pp = readJSON(PLAN, null); if (!pp || pp.source.id !== old.sourceId) throw new Error('Bu videonun senaryosu artık kayıtlı değil, yenilenemiyor.'); log('Yenileniyor:', old.title, old.youtube); }
  if (!old && !PREVIEW && readJSON(HIST, []).some(h => h.date === today && h.slot === SLOT && h.youtube)) { log(`Bugünün ${SLOT} videosu zaten yüklendi, tekrar yapılmıyor.`); return; }
  let p = readJSON(PLAN, null);
  if (!old && (!p || p.date !== today || p.style !== STYLE || readJSON(HIST, []).some(h => h.sourceId === p.source.id))) { log('Bugünün senaryosu yok, şimdi hazırlanıyor.'); await plan(); p = readJSON(PLAN, null); }
  log('Video hazırlanıyor:', p.story.title, '· tarz:', p.style || 'cizgi');
  await page.evaluate(s => GA.openStory(s), p.story);
  const hasVoice = await page.evaluate(() => !!GA.story.voice);
  log(hasVoice ? 'Seslendirme hazır.' : 'UYARI: seslendirme alınamadı, video müzikli ama anlatımsız.');
  fs.mkdirSync(OUT, { recursive: true });
  const file = path.join(OUT, `${today}-${SLOT}.mp4`);
  log('Video kare kare çiziliyor…');
  await renderMp4(file);
  const buf = fs.readFileSync(file), r = { type: 'video/mp4' };
  const s0 = p.story;
  fs.writeFileSync(path.join(OUT, 'aciklama.txt'), `${s0.yt_title || s0.title}\n\n${s0.yt_desc || s0.hook}\n\n${(s0.hashtags || []).join(' ')}`);
  log(`Video kaydedildi: ${file} (${(buf.length / 1e6).toFixed(1)} MB)`);

  const entry = { date: today, slot: SLOT, style: p.style || 'cizgi', theme: p.theme, sourceId: p.source.id, source: p.source.title, title: p.story.title, hookType: p.story.hookType, hook: p.story.hook, voice: hasVoice, ...(p.style === 'psiko' ? { sim: p.story.sim } : {}) };
  if (PREVIEW) { log('Önizleme: YouTube\'a yüklenmedi, geçmişe yazılmadı. Video Actions sayfasında "video" dosyası olarak indirilebilir.'); if (env.GITHUB_OUTPUT) fs.appendFileSync(env.GITHUB_OUTPUT, `video=${file}\n`); return; }
  if (env.YT_REFRESH_TOKEN && env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) {
    log('YouTube\'a yükleniyor…');
    const j = await upload(buf, r.type, p.story);
    entry.youtube = `https://youtube.com/shorts/${j.id}`;
    entry.privacy = j.status?.privacyStatus;
    log('Yüklendi:', entry.youtube, '·', entry.privacy);
    // Yüklemeden sonra videonun gerçekten herkese açık olduğunu dışarıdan kontrol et (YouTube bazen sonradan gizliye çeker)
    let vis = 'bilinmiyor';
    for (let k = 0; k < 6; k++) {
      await page.waitForTimeout(60000);
      const it = await page.evaluate(id => GA.ytApi('videos', { part: 'status', id }).then(r => r.items?.[0] || null).catch(() => 'hata'), j.id);
      if (it === 'hata') continue;
      vis = it ? it.status.privacyStatus : 'gizli (dışarıdan görünmüyor)';
      if (vis === 'public' && k >= 2) break;
    }
    entry.check = vis; log('Görünürlük kontrolü:', vis);
    if (vis !== 'public') alert(`Bugünkü video "${p.story.title}" herkese açık DEĞİL (durum: ${vis}). Link: ${entry.youtube}`);
  } else log('YouTube izni (YT_REFRESH_TOKEN) eklenmemiş: video yüklenmedi, sadece kaydedildi.');
  let hist = readJSON(HIST, []);
  if (old && entry.youtube) { hist = hist.filter(h => h.youtube !== old.youtube); entry.replaces = old.youtube;
    const sil = readJSON(path.join(ROOT, 'auto/silinen.json'), []); sil.unshift({ ...old, replacedBy: entry.youtube, at: today }); fs.writeFileSync(path.join(ROOT, 'auto/silinen.json'), JSON.stringify(sil, null, 1));
    alert(`Yeni hızlı sürüm yüklendi: ${entry.youtube}\nŞimdi ESKİ videoyu YouTube Studio'dan sil: ${old.youtube}\n(İçerik → videonun üstüne gel → ⋮ → Kalıcı olarak sil)`); }
  hist.unshift(entry);
  fs.writeFileSync(HIST, JSON.stringify(hist.slice(0, 400), null, 1));
  if (p.style === 'psiko' && entry.youtube) { // kullanılan cümleleri bankaya ekle (bir daha asla aynısı ya da benzeri kullanılmaz)
    const P = await import(path.join(ROOT, 'psiko.js'));
    const yeni = P.metinler(p.story).flatMap(P.cumleler).map(c => ({ c, d: today, v: entry.youtube }));
    fs.writeFileSync(BANK, JSON.stringify([...yeni, ...readJSON(BANK, [])].slice(0, 5000), null, 1));
  }
  if (env.GITHUB_OUTPUT) fs.appendFileSync(env.GITHUB_OUTPUT, `video=${file}\n`);
}

try {
  log(`Mod: ${mode} · yuva: ${SLOT} · tarz: ${STYLE}`);
  if (mode === 'plan') { try { await stats(); } catch (e) { log('İstatistik alınamadı:', e.message); } await plan(); }
  else if (mode === 'make') await make();
  else if (mode === 'stats') await stats();
  else if (PREVIEW) { fs.mkdirSync(OUT, { recursive: true }); await plan(); await make(); }
  else { await plan(); await make(); }
} catch (e) { console.error('HATA:', e.message); process.exitCode = 1; alert(`Otomasyon hata verdi (${mode} ${SLOT}): ${e.message}`); }
finally { flushAlerts(); await browser.close(); server.close(); }

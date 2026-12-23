// Gündem Animatör — otomatik mod (GitHub Actions'ta çalışır)
//   node auto/run.mjs plan         → sabah: YouTube'u tara, öğlen videosunun senaryosunu yaz + kanal raporunu güncelle
//   node auto/run.mjs make ogle    → öğlen videosunu yap ve yükle (varsayılan: çizgi film, gündem)
//   node auto/run.mjs make aksam   → akşam videosunu yap ve yükle (varsayılan: 3D adım adım yapım)
//   node auto/run.mjs hazirla sabah → akşam: ertesi sabahın 3D kesit videosunu hazırla (TARIH=yarın), GitHub Release'te beklet
//   node auto/run.mjs make sabah   → sabah: hazırlanan videoyu YouTube'a yükle (hazır değilse şimdi yap ve yükle)
//   node auto/run.mjs stats        → sadece istatistik + rapor (auto/rapor.md)
//   node auto/run.mjs all          → plan + öğlen videosu (elle deneme için)
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const HIST = path.join(ROOT, 'auto/gecmis.json');
const REPORT = path.join(ROOT, 'auto/rapor.md');
const OUT = path.join(ROOT, 'out');
const env = process.env;
const mode = process.argv[2] || 'all';
const SLOT = ['aksam', 'sabah', 'dongu'].includes(process.argv[3]) ? process.argv[3] : 'ogle';
const PLAN = path.join(ROOT, `auto/plan-${SLOT}.json`);
const today = /^\d{4}-\d\d-\d\d$/.test(env.TARIH || '') ? env.TARIH : new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Istanbul' }).format(new Date()); // TARIH: ileri tarihli video önceden hazırlanıp onaya gönderilebilir
const HOOK_ORDER = ['merak', 'sok', 'sondakika', 'geri_sayim', 'sondan_basla', 'kim_hakli', 'soru', 'mit', 'sir', 'tepki'];
const log = (...a) => console.log(`[${new Date().toISOString().slice(11, 19)}]`, ...a);
const readJSON = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
// Uyarı: GitHub'da "issue" açılır → sahibine e-posta/bildirim gider
const alerts = [];
const alert = m => { alerts.push(m); log('⚠️ UYARI:', m); };
const flushAlerts = () => { if (alerts.length && env.GITHUB_OUTPUT) fs.appendFileSync(env.GITHUB_OUTPUT, `uyari<<EOF_UYARI\n${alerts.join('\n\n')}\nEOF_UYARI\n`); };
const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
// Tekrar kontrolü: iki başlık/konu aynı şeyden mi bahsediyor? (anlamlı kelimelerin yarısı ortaksa evet)
const kelimeler = t => new Set(String(t || '').toLocaleLowerCase('tr').replace(/[^a-zçğıöşü0-9 ]/g, ' ').split(/\s+/).filter(w => w.length > 3 && !['nasıl', 'neden', 'nedir', 'yapılır', 'olur', 'olsaydı', 'gerçekten', 'sıfırdan'].includes(w)).map(w => w.slice(0, 5)));
const benzer = (a, b) => { const x = kelimeler(a), y = kelimeler(b); if (!x.size || !y.size) return false; let o = 0; for (const w of x) if (y.has(w)) o++; return o / Math.min(x.size, y.size) >= 0.5; };
const yakinBasliklar = (gun = 36500) => readJSON(HIST, []).filter(h => h.date && ageDays(h.date) <= gun).flatMap(h => [h.title, h.theme]).filter(Boolean);
const ageDays = d => (Date.parse(today) - Date.parse(d)) / 864e5;

/* ---- Kendi kendine öğrenme: izlenme verisine göre tarz ve kanca seçimi ---- */
function measured(days = 30) { return readJSON(HIST, []).filter(h => h.views != null && ageDays(h.date) <= days && ageDays(h.date) >= 1); }
function styleFor(slot) {
  if (slot === 'dongu') return 'dongu'; // 23 Aralık: 6-8 sn anlatımsız mükemmel döngü 3D (viral satisfying türü), her akşam ayrı video
  if (slot === 'sabah') return 'kazi'; // kullanıcı isteği: sabahları "evinin altını kazarsan" 3D kesit videosu (akşamdan hazırlanır)
  if (['cizgi', '3d', 'sim'].includes(env.STYLE)) return env.STYLE;
  // 17 Aralık analizi: akşam sıkıştırma/psikoloji videoları en az izlenenlerdi (ortanca 267). Akşam artık 3D tür videosu (doğa, ne olur, kıyas, tarih).
  if (slot === 'aksam' && env.AKSAM_SIM) return 'sim';
  // 21 Aralık kullanıcı isteği: top sıkıştırma geri gelsin; akşam gün aşırı sıkıştırma ve 3D tür videosu (son akşam 3D ise bugün sıkıştırma).
  if (slot === 'aksam') { const son = readJSON(HIST, []).filter(h => h.slot === 'aksam' && h.date !== today).sort((a, b) => b.date < a.date ? -1 : 1)[0]; return son?.style === 'sim' ? '3d' : 'sim'; }
  return '3d'; // kullanıcı isteği: her iki video da 3D adım adım yapım tarzında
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
const VOICE = env.VOICE || (STYLE === '3d' ? 'Aoede|shimmer' : 'Kore|nova'); // kadın sesi (yapay zekâ sesi, telifsiz)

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
  if (STYLE === 'kazi') return planKazi();
  if (STYLE === 'sim') return planSim();
  if (STYLE === 'dongu') return planDongu();
  if (STYLE === '3d') return plan3D();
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
  // akşam videosu her gün farklı türde (en uzun süredir kullanılmayan tür); öğlen her zaman mühendislik
  if (SLOT === 'aksam' && !env.FORMAT_OFF) {
    const keys = await page.evaluate(() => GA.FMTKEYS), lastF = k => { const i = hist.findIndex(h => h.format === k); return i < 0 ? 1e9 : i; };
    const fk = env.FORMAT && keys.includes(env.FORMAT) ? env.FORMAT : [...keys.filter(k => k !== 'duygu')].sort((a, b) => lastF(b) - lastF(a))[0];
    const F = await page.evaluate(k => ({ ad: GA.FMT[k].ad, hazir: GA.FMT[k].hazir }), fk);
    log('Akşam türü:', F.ad);
    try { const t = await page.evaluate(([k, r]) => GA.trendFmt(k, r), [fk, recent]); theme = t.theme; src = t.src; log('Trend:', src ? `${src.title} (${src.views} izlenme)` : '-', '→', t.why); }
    catch (e) { log('Trend taraması olmadı, hazır listeden:', e.message); theme = F.hazir.find(x => !recent.includes(x)) || F.hazir[0]; }
    const eski = yakinBasliklar();
    if (eski.some(t => benzer(t, theme))) { const yeni = F.hazir.find(x => !eski.some(t => benzer(t, x))); log('Konu daha önce yapılana benziyor, değiştiriliyor:', theme, '→', yeni || '(hazır listede yeni konu yok)'); if (yeni) theme = yeni; }
    log('Konu:', theme);
    let story, err;
    for (let a = 0; a < 3 && !story; a++) {
      try { story = await page.evaluate(async ([th, k]) => { const s = GA.strip(GA.prep3D(await GA.write3D(th, 'genel', GA.FMT[k].ek))); s.fmt = k; return s; }, [theme, fk]);
        if (a < 2 && eski.some(t => benzer(t, story.yt_title || story.title))) { log('Başlık eski bir videoya benziyor, yeniden yazılıyor:', story.yt_title); story = null; continue; } }
      catch (e) { err = e; log('Senaryo denemesi başarısız:', e.message); await page.waitForTimeout(5000); }
    }
    if (!story) throw err;
    fs.writeFileSync(PLAN, JSON.stringify({ date: today, style: '3d', format: fk, source: { id: `3d-${today}-${SLOT}`, title: theme, trend: src }, theme, story }, null, 1));
    log('Senaryo hazır:', story.title, '→', story.hook, '· ortam:', story.ortam, '· parça:', (story.parcalar || []).length);
    return;
  }
  // öğlen: elle tasarlanmış inşaat şablonu (yapay zekâ sadece anlatımı yazar) — en uzun süredir kullanılmayan şablon
  if (!env.THEME && !env.SABLON_OFF) {
    // Eski kayıtlarda 'sablon' alanı yok: yapıyı konu başlığından tanı (tekrar kuralı onları da saysın)
    const TANI = { kopru: /asma köprü/i, egik_kopru: /eğik askılı/i, baraj: /baraj/i, gokdelen: /gökdelen/i, ruzgar: /rüzg[aâ]r (santrali|türbini)/i, viyaduk: /viyadü/i, roket: /roket/i, platform: /petrol platform/i, gunes: /güneş (kulesi|santrali)/i, fener: /deniz feneri/i };
    const sablonOf = h => h.sablon || (h.style === '3d' ? Object.keys(TANI).find(k => TANI[k].test(`${h.theme || ''} ${h.title || ''}`)) : undefined);
    const keys = await page.evaluate(() => GA.SABLONLAR()), lastS = k => { const i = hist.findIndex(h => sablonOf(h) === k); return i < 0 ? 1e9 : i; };
    // Tekrar kuralı (kesin): bir yapı, bütün yapılar en az bir kez kullanılmadan ASLA tekrar seçilmez.
    // Hepsi kullanıldıysa yeni tur başlar: en uzun süredir kullanılmayan seçilir (son 30 gündeki hiçbir yapı seçilmez).
    const kullanilan = new Set(hist.filter(h => h.date && h.date <= today).map(sablonOf).filter(Boolean));
    const sinir = new Date(Date.parse(today) - 30 * 864e5).toISOString().slice(0, 10);
    const yakin = keys.every(k => kullanilan.has(k)) ? new Set(hist.filter(h => h.date && h.date > sinir && h.date <= today).map(sablonOf).filter(Boolean)) : kullanilan;
    if (keys.every(k => kullanilan.has(k))) log('UYARI: bütün inşaat yapıları kullanıldı — yeni şablon eklenmeli (rapor.md)');
    const aday = keys.filter(k => !yakin.has(k));
    if (!env.SABLON) log('Kullanılmış yapılar:', [...yakin].join(', ') || '-', '· seçilebilir:', (aday.length ? aday : keys).join(', '));
    const key = env.SABLON ? env.SABLON : [...(aday.length ? aday : keys)].sort((a, b) => lastS(b) - lastS(a))[0], seed = Math.floor(Date.parse(today) / 864e5) + (SLOT === 'aksam' ? 7 : 0);
    log('İnşaat şablonu:', key, '· varyasyon', seed);
    let story, err;
    for (let a = 0; a < 3 && !story; a++) { try { story = await page.evaluate(([k, sd]) => GA.sablon3D(k, sd).then(x => GA.strip(x)), [key, seed]); } catch (e) { err = e; log('Şablon denemesi başarısız:', e.message); await page.waitForTimeout(5000); } }
    if (!story) throw err;
    fs.writeFileSync(PLAN, JSON.stringify({ date: today, style: '3d', format: 'muhendislik', sablon: key, source: { id: `3d-${today}-${SLOT}`, title: story.title }, theme: story.title, story }, null, 1));
    log('Şablonlu senaryo hazır:', story.title, '→', story.hook, '· sahne:', story.scenes.length, '· parça:', story.parcalar.length);
    return;
  }
  if (env.THEME) { theme = env.THEME; log('Konu elle verildi:', theme); } else try {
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
    try { story = await page.evaluate(async ([th, d]) => GA.strip(GA.prep3D(await GA.write3D(th, d))), [theme, 'genel']); }
    catch (e) { err = e; log('Senaryo denemesi başarısız:', e.message); await page.waitForTimeout(5000); }
  }
  if (!story) throw err;
  fs.writeFileSync(PLAN, JSON.stringify({ date: today, style: '3d', source: { id: `3d-${today}-${SLOT}`, title: theme, trend: src }, theme, story }, null, 1));
  log('3D senaryo hazır:', story.title, '→', story.hook, '· dünya:', story.dunya, story.ortam ? '· ortam: ' + story.ortam : '', story.parcalar ? '· parça: ' + story.parcalar.length : '');
}

/* ---- Akşam: "Sıkıştır, çoğalsın" fizik videosu + duygusal/psikolojik iç ses anlatımı ---- */
const SIM_MEK = { makas: 'makas', pres: 'hidrolik pres', disli: 'iki dişli çark' }, SIM_AREN = ['altigen', 'daire', 'kare'], SIM_PAL = ['neon', 'lav', 'zehir', 'pembe', 'buz'], SIM_MULT = { makas: 3, pres: 2.3, disli: 2.5 };
async function planSim() {
  const hist = readJSON(HIST, []), sims = hist.filter(h => h.style === 'sim'), n = sims.length, keys = Object.keys(SIM_MEK);
  const mek = keys[n % 3], arena = SIM_AREN[(n + Math.floor(n / 3)) % 3], palet = SIM_PAL[n % 5];
  const tur = 'psikolojik' /* 23 Aralık kullanıcı isteği: duygusal içerik yok */, recent = sims.slice(0, 40).map(h => h.title).filter(Boolean);
  log('Akşam sıkıştırma videosu:', mek, arena, palet, '· tür:', tur);
  const prompt = `YouTube Shorts için Türkçe, yumuşak bir kadın sesinin okuyacağı bir "iç ses" anlatımı yaz.
GÖRÜNTÜ: Karanlık, parlak çizgili bir arenada TEK bir top var. Ortadaki makine (${SIM_MEK[mek]}) topu sıkıştırdıkça top çoğalıyor; her sıkışmada daha çok top oluyor, sonunda yüzlerce top arenayı dolduruyor ve arena patlıyor. Görüntüde hiç yazı yok, sadece senin cümlelerin altyazı olarak görünecek.
ANLATIM görüntüden BAĞIMSIZ olsun: top, makine, arena, sıkıştırma, çoğalma, patlama gibi görüntüdeki şeylerden HİÇ bahsetme; "top", "makine", "arena" kelimelerini kullanma. Görüntü sadece arka planda dikkat çekmek için oynayacak. Sadece seçtiğin konuyu doğrudan izleyiciye ("sen" diye) anlat: güçlü bir ilk cümleyle başla, ortada konuyu açıkla ya da küçük bir hikâye anlat, son cümle izleyicinin içine dokunan bir ders ya da umut olsun.
TÜR: ${tur}. ${tur === 'duygusal' ? 'Sevgi, özlem, iyilik, aile, dostluk, yalnızlık, umut, affetmek gibi kalbe dokunan bir konu.' : 'Zihnin iyi bilinen bir özelliği: örneğin beyaz ayı etkisi, felaketleştirme, sosyal kıyaslama, erteleme, Zeigarnik etkisi, olumsuzluk yanlılığı, sahtekârlık sendromu, öğrenilmiş çaresizlik gibi.'}
KURALLAR: 8 ya da 9 kısa cümle, toplam 65-85 kelime. Her cümle en fazla 12 kelime. Bilgi verirsen sadece iyi bilinen ve doğru bilgiler. Tıbbi tavsiye, teşhis, ilaç, intihar ya da kendine zarar konusu YOK. Emoji yok, tırnak işareti yok.
Son videoların başlıkları (bunlardan FARKLI bir konu seç): ${recent.length ? recent.join(' | ') : '-'}
Sadece şu JSON'u döndür: {"baslik":"kısa konu başlığı","tur":"${tur}","cumleler":["...","..."],"yt_title":"merak uyandıran YouTube başlığı, en fazla 70 karakter","yt_desc":"2-3 cümlelik içten açıklama","hashtags":["#shorts","...","5-8 tane Türkçe etiket"]}`;
  let m = null, err;
  for (let a = 0; a < 3 && !m; a++) {
    try { const t = await page.evaluate(p => GA.gem(p), prompt), j = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));
      const c = (j.cumleler || []).map(x => String(x).trim()).filter(Boolean), w = c.join(' ').split(/\s+/).length;
      if (/\b(top|topu|topa|toplar\w*|toptan|makine\w*|arena\w*)\b/i.test(c.join(' '))) throw new Error('metin görüntüden (top/makine/arena) bahsediyor');
      if (c.length < 6 || c.length > 11 || w < 45 || w > 110) throw new Error(`metin uygun değil (${c.length} cümle, ${w} kelime)`);
      m = { ...j, cumleler: c, tur }; }
    catch (e) { err = e; log('Anlatım denemesi başarısız:', e.message); await page.waitForTimeout(5000); }
  }
  if (!m) { log('Gemini anlatım yazamadı, hazır metinlerden:', err?.message);
    const ready = readJSON(path.join(ROOT, 'sim/metinler.json'), []); const rp = ready.filter(x => x.tur !== 'duygusal'); m = rp.find(x => !recent.includes(x.baslik)) || rp[n % rp.length];
    m = { ...m, yt_title: m.baslik, yt_desc: m.cumleler.slice(0, 2).join(' '), hashtags: ['#shorts', '#psikoloji', '#zihin', '#motivasyon', '#simülasyon'] }; }
  const story = { kind: 'sim', title: m.baslik, hook: m.cumleler[0], yt_title: m.yt_title || m.baslik, yt_desc: m.yt_desc, hashtags: m.hashtags || ['#shorts'] };
  fs.writeFileSync(PLAN, JSON.stringify({ date: today, style: 'sim', format: 'sim', spec: `${mek}:${arena}:${palet}:${SIM_MULT[mek]}:auto:46`, mek, tur: m.tur || tur, source: { id: `sim-${today}-${SLOT}`, title: m.baslik }, theme: m.baslik, metin: { baslik: m.baslik, tur: m.tur || tur, cumleler: m.cumleler }, story }, null, 1));
  log('Anlatım hazır:', m.baslik, '·', m.cumleler.length, 'cümle');
}
async function renderSim(p, file) {
  const so = path.join(OUT, 'sim'), mj = path.join(OUT, 'metin.json'); fs.writeFileSync(mj, JSON.stringify([p.metin]));
  await new Promise((ok, no) => spawn(process.execPath, [path.join(ROOT, 'auto/sim.mjs'), so, '--metin', mj, p.spec], { cwd: ROOT, stdio: 'inherit', env }).on('close', c => c ? no(new Error('sim.mjs hata kodu ' + c)) : ok()));
  const r = readJSON(path.join(so, 'sim-sonuc.json'), [])[0]; if (!r) throw new Error('Sıkıştırma videosu üretilemedi');
  fs.renameSync(r.mp4, file); fs.rmSync(so, { recursive: true, force: true }); fs.rmSync(mj);
  log('Sıkıştırma videosu hazır · en çok top:', r.maxN, '· anlatım sesi:', r.ses ? 'var' : 'YOK'); return r.ses;
}

/* ---- Döngü: anlatımsız, dikişsiz tekrar eden 3D animasyon (dongu/). Tekrar kuralı: şekil son 2 döngüden, renk son 4 döngüden farklı; aynı şekil+renk+yön asla tekrar edilmez. ---- */
async function planDongu() {
  const { PALET, SEKIL, YON, SEKIL_AD, HAREKET, EMOJI } = await import('../dongu/secenek.js');
  const ds = readJSON(HIST, []).filter(h => h.style === 'dongu' && h.spec).sort((a, b) => b.date < a.date ? -1 : 1), used = new Set(ds.map(h => h.spec.split(':').slice(0, 3).join(':')));
  const sonS = ds.slice(0, 2).map(h => h.spec.split(':')[0]), sonP = ds.slice(0, 4).map(h => h.spec.split(':')[1]);
  const aday = []; for (const s of SEKIL) for (const p of Object.keys(PALET)) for (const y of YON) if (!used.has(`${s}:${p}:${y}`)) aday.push([s, p, y, (sonS.includes(s) ? 2 : 0) + (sonP.includes(p) ? 1 : 0)]);
  if (!aday.length) throw new Error('Döngü kombinasyonları bitti: dongu/secenek.js içine yeni şekil/renk ekle');
  const enIyi = Math.min(...aday.map(a => a[3])), sec = aday.filter(a => a[3] === enIyi), [sekil, palet, yon] = sec[Math.floor(Math.random() * sec.length)];
  const sure = [7, 8][ds.length % 2], aksan = Math.floor(Math.random() * 49), aci = +((Math.random() - .5) * .5).toFixed(2), spec = `${sekil}:${palet}:${yon}:${sure}:${aksan}:${aci}`;
  const baslik = `${PALET[palet].ad} ${SEKIL_AD[sekil]} ${HAREKET[sekil][yon]}`;
  const story = { kind: 'dongu', title: baslik, hook: baslik, yt_title: `${baslik} ${EMOJI[sekil]}`.slice(0, 90),
    yt_desc: 'Sonuna kadar izle: video başa döndüğünde fark edecek misin? Kaç kez izledin?', hashtags: ['#shorts', '#satisfying', '#döngü', '#3danimasyon', '#rahatlatıcı', '#oddlysatisfying', '#loop'] };
  log('Döngü videosu:', spec, '·', baslik);
  fs.writeFileSync(PLAN, JSON.stringify({ date: today, style: 'dongu', format: 'dongu', spec, source: { id: `dongu-${today}`, title: baslik }, theme: baslik, story }, null, 1));
}
async function renderDongu(p, file) {
  await new Promise((ok, no) => spawn(process.execPath, [path.join(ROOT, 'auto/dongu.mjs'), file, p.spec], { cwd: ROOT, stdio: 'inherit', env }).on('close', c => c ? no(new Error('dongu.mjs hata kodu ' + c)) : ok()));
  fs.rmSync(file + '.json', { force: true }); log('Döngü videosu hazır:', p.spec);
}

/* ---- Sabah: "Evinin altını kazarsan" 3D kesit videosu (kazi.html) ---- */
// En çok izlenmesi beklenenden aza (ilk tahmin). Hepsi denendikten sonra gerçek izlenmelere göre seçilir.
const KAZI_ONCELIK = ['havuz', 'maden', 'sera', 'kutuphane', 'kiler', 'sehir', 'siginak'];
function kaziSec(SEN, kh, pend) {
  const ids = [...KAZI_ONCELIK.filter(id => SEN.some(x => x.id === id)), ...SEN.map(x => x.id).filter(id => !KAZI_ONCELIK.includes(id))];
  // Tekrar kuralı (kesin): bir senaryo, bütün senaryolar yapılmadan ASLA tekrar seçilmez; hepsi yapıldıysa
  // son 30 günde yapılanlar seçilmez ve en uzun süredir yapılmayan seçilir (mekân da farklı olmak zorunda).
  const yapilan = new Set(kh.map(h => h.sen)), tumu = ids.every(id => yapilan.has(id));
  const sinir = new Date(Date.parse(today) - 30 * 864e5).toISOString().slice(0, 10);
  const yakin = tumu ? new Set(kh.filter(h => h.date && h.date > sinir).map(h => h.sen)) : yapilan;
  let cand = ids.filter(id => !yakin.has(id) && !pend.includes(id));
  if (!cand.length) cand = ids.filter(id => id !== kh[0]?.sen && !pend.includes(id));
  if (!cand.length) return [ids[0], 'varsayılan'];
  const untried = cand.filter(id => !kh.some(h => h.sen === id)); if (untried.length) return [untried[0], 'henüz denenmedi'];
  const last = id => (kh.find(h => h.sen === id) || { date: '0000' }).date;
  return [[...cand].sort((a, b) => last(a).localeCompare(last(b)))[0], 'çeşitlilik (en uzun süredir yapılmayan)'];
}
const KAZI_MUZIK = { sehir: 'gizem', siginak: 'epik', havuz: 'huzur', kiler: 'gizem', maden: 'epik', sera: 'huzur', kutuphane: 'gizem', metro: 'epik', hazine: 'gizem', sarnic: 'huzur' };
// Mekân seçimi: son 3 günde kullanılan mekân seçilmez; kalanlardan en uzun süredir kullanılmayan (eşitse rastgele)
function mekanSec(MEK, kh, senId) {
  const sinir = new Date(Date.parse(today) - 3 * 864e5).toISOString().slice(0, 10), mk = h => h.mekan || 'ev';
  // aynı senaryo + aynı mekân hiç tekrar edilmez
  const son = [...kh].filter(h => h.date).sort((x, y) => y.date.localeCompare(x.date)).slice(0, 2).map(mk); // son iki kazı videosunun mekânı asla tekrar edilmez
  const yakin = new Set([...son, ...kh.filter(h => h.date && h.date > sinir).map(mk), ...kh.filter(h => h.sen === senId).map(mk)]);
  log('Mekân tekrar kuralı: kullanılamaz →', [...yakin].join(', ') || '-', '· seçenekler:', MEK.map(m => m.id).join(', '));
  let cand = MEK.map(m => m.id).filter(id => !yakin.has(id)); if (!cand.length) cand = MEK.map(m => m.id).filter(id => id !== mk(kh[0] || {}));
  const last = id => (kh.find(h => mk(h) === id) || { date: '0000' }).date, en = cand.map(last).sort()[0];
  const eski = cand.filter(id => last(id) === en); return eski[Math.floor(Math.random() * eski.length)];
}
async function planKazi() {
  const kp = await browser.newPage(); await kp.goto(`http://127.0.0.1:${server.address().port}/kazi.html?oto=1`); await kp.waitForFunction(() => window.__kazi);
  const SEN = await kp.evaluate(() => window.__kazi.SENARYOLAR), MEK = await kp.evaluate(() => window.__kazi.MEKANLAR || [{ id: 'ev', ad: 'Bahçeli ev', yer: 'evinin bahçesinin', bilgi: '' }]); await kp.close();
  const hist = readJSON(HIST, []), kh = hist.filter(h => h.style === 'kazi');
  const pend = readJSON(BEK, []).filter(b => b.entry?.style === 'kazi').map(b => b.entry.sen);
  const [secId, neden] = env.KAZI_SEN ? [env.KAZI_SEN, 'elle seçildi'] : kaziSec(SEN, kh, pend), sen = SEN.find(x => x.id === secId) || SEN[0]; log('Senaryo seçimi:', sen.ad, '·', neden);
  let mek = MEK.find(m => m.id === (env.KAZI_MEKAN || mekanSec(MEK, kh, sen.id))) || MEK[0]; log('Mekân seçimi:', mek.ad);
  const N = sen.adim.length, recent = kh.slice(0, 20).map(h => h.title).filter(Boolean), tohum = 1 + Math.floor(Math.random() * 9999);
  log('Sabah 3D kesit videosu:', sen.ad, '·', mek.ad, '· tohum', tohum);
  const prompt = `Sen YouTube Shorts'ta milyonlarca izlenen "evinin altını kazarsan ne olur" tarzı 3D kesit animasyonlarının Türkçe anlatım yazarısın.
Konu: ${sen.konu}.
MEKÂN: ${mek.ad}. Her şey ${mek.yer} altında oluyor. Konudaki ve adımlardaki ev/bahçe ifadelerini bu mekâna uyarla (örnek: "${mek.yer} altına"); başlıkta da bu mekânı kullan.
Ekranda TAM OLARAK şu ${N} adım sırayla oluyor (görüntü değişmez, sen sadece anlatımı yazarsın). Buradaki cümleler sadece ekranda ne olduğunu anlatır; bunları KOPYALAMA, her adım için tamamen YENİ ve farklı kelimelerle cümle kur:
${sen.adim.map((m, i) => `${i + 1}. ${m}`).join('\n')}
Her adım için TEK kısa cümle yaz (6-10 kelime; hızlı tempo, kaydırılmasın). İzleyiciye "sen" diye seslen ("kazarsın", "koyarsın"). Merak ve gerilim olsun ("ama…", "fakat…", "ve sonunda…"). Sadece o adımda ekranda olanı anlat, sırayı bozma. İlk cümle güçlü bir kanca olsun. İzleyiciler 5.-12. saniyede kaçıyor: 2. ve 3. cümle bir sorun ya da sır açsın ("ama…", "kimse bilmiyor ki…"), merak sona kadar sürsün. Son cümle doğru bir bilgiyle bitip yorum yaptıran bir soru olsun.
Bilgiler DOĞRU olsun; sadece şu bilgileri kullan: ${sen.bilgi}${mek.bilgi ? ' Mekân hakkında (istersen bir cümlede kullan): ' + mek.bilgi : ''}
Emoji ve çift tırnak kullanma (kesme işareti serbest: Kapadokya'da).
Son videoların başlıkları (başlığın bunlardan farklı olsun): ${recent.length ? recent.join(' | ') : '-'}
Sadece şu JSON'u döndür: {"anlatim":["${N} cümle"],"baslik":"kısa konu başlığı (en fazla 5 kelime)","yt_title":"DÖNÜŞÜM kalıbında YouTube başlığı, en fazla 70 karakter: sıradan bir yerin şaşırtıcı bir şeye dönüşmesi (ör. Bahçendeki Çukur Nasıl Banka Kasasına Dönüşür? / Kulübenin Altı Nasıl Gizli Metroya Dönüşür?); dünyada bu kalıp milyonlarca izleniyor","yt_desc":"2 cümlelik açıklama, sonunda soru","hashtags":["#shorts","5-7 Türkçe etiket"]}`;
  let m = null, err;
  for (let a = 0; a < 3 && !m; a++) {
    try { const t = await page.evaluate(p => GA.gem(p), prompt), j = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));
      const c = (j.anlatim || []).map(x => String(x).replace(/["“”]/g, '').trim()).filter(Boolean), w = c.map(x => x.split(/\s+/).length);
      if (c.length !== N || w.some(x => x < 4 || x > 20)) throw new Error(`anlatım uygun değil (${c.length}/${N} cümle, kelime: ${w.join(',')})`);
      const ayni = c.filter((x, i) => x.toLocaleLowerCase('tr').replace(/[^a-zçğıöşü]/g, '') === sen.adim[i].toLocaleLowerCase('tr').replace(/[^a-zçğıöşü]/g, '')).length;
      if (ayni > N / 3) throw new Error(`anlatım hazır metnin kopyası (${ayni}/${N} cümle aynı)`);
      m = { ...j, anlatim: c }; }
    catch (e) { err = e; log('Anlatım denemesi başarısız:', e.message); await page.waitForTimeout(5000); }
  }
  if (!m) { log('Gemini anlatım yazamadı, varsayılan anlatım kullanılıyor:', err?.message); mek = MEK[0]; m = { anlatim: sen.adim, baslik: sen.varsayilan.title, ...sen.varsayilan }; }
  const tags = [...new Set(['#shorts', ...(m.hashtags || []).map(h => '#' + String(h).replace(/^#+/, '').replace(/\s+/g, '')).filter(h => h.length > 2)])].slice(0, 8);
  const story = { kind: 'kazi', title: m.baslik || sen.varsayilan.title, hook: m.anlatim[0], metinSon: m.anlatim[m.anlatim.length - 1], yt_title: m.yt_title || sen.varsayilan.yt_title, yt_desc: m.yt_desc || sen.varsayilan.yt_desc, hashtags: tags };
  fs.writeFileSync(PLAN, JSON.stringify({ date: today, style: 'kazi', format: 'kazi', source: { id: `kazi-${today}-${sen.id}`, title: `${sen.ad} · ${mek.ad}` }, theme: `${sen.konu} (${mek.ad})`,
    kazi: { sen: sen.id, mekan: mek.id, tohum, metinler: m.anlatim, ses: env.KAZI_SES || 'Charon|onyx', muzik: KAZI_MUZIK[sen.id] || 'gizem' }, story }, null, 1));
  log('Anlatım hazır:', story.title, '·', story.yt_title);
}
async function renderKazi(p, file) {
  const pj = path.join(OUT, 'kazi-plan.json'); fs.writeFileSync(pj, JSON.stringify(p.kazi));
  await new Promise((ok, no) => spawn(process.execPath, [path.join(ROOT, 'auto/kazi.mjs'), pj, file], { cwd: ROOT, stdio: 'inherit', env }).on('close', c => c ? no(new Error('kazi.mjs hata kodu ' + c)) : ok()));
  const r = readJSON(file + '.json', {}); fs.rmSync(pj, { force: true }); fs.rmSync(file + '.json', { force: true });
  log('3D kesit videosu hazır · süre', Math.round(r.total || 0), 'sn · anlatım sesi:', r.ses ? 'var' : 'YOK'); return !!r.ses;
}

// Videoyu kare kare çizip ffmpeg ile MP4 yap (yavaş bilgisayarda da akıcı 30 fps)
async function renderMp4(file) {
  const total = await page.evaluate(() => GA.total), fps = 30, n = Math.ceil(total * fps);
  const wav = path.join(OUT, 'ses.wav');
  fs.writeFileSync(wav, Buffer.from(await page.evaluate(() => GA.mixWav()), 'base64'));
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-i', wav,
    // 23 Aralık: boyalı film görünümü (yüzeyler yumuşar, kenarlar korunur, hafif gren ve vinyet): bilgisayar çizimi hissini azaltır. Kapatmak için GORUNUM=duz
    ...(env.GORUNUM === 'duz' ? [] : ['-vf', 'bilateral=sigmaS=5:sigmaR=0.07,eq=saturation=1.07:contrast=1.04:gamma=0.98,vignette=PI/5,noise=alls=5:allf=t']),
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
    row('Çizgi film (gündem)', m.filter(h => (h.style || 'cizgi') === 'cizgi')), row('3D adım adım', m.filter(h => h.style === '3d')), row('Sıkıştırma (akşam)', m.filter(h => h.style === 'sim')), row('Döngü (gece)', m.filter(h => h.style === 'dongu')), row('3D kesit (sabah)', m.filter(h => h.style === 'kazi')), '',
    '## Hangi kanca daha çok tutuyor? (çizgi film, son 45 gün)', '| Kanca | Video | Ortalama izlenme | Beğeni oranı |', '|---|---|---|---|',
    ...HOOK_ORDER.map(k => row(k, measured(45).filter(h => h.hookType === k))), '',
    '## Hangi 3D kesit senaryosu daha çok tutuyor? (sabah, son 30 gün)', '| Senaryo | Video | Ortalama izlenme | Beğeni oranı |', '|---|---|---|---|',
    ...KAZI_ONCELIK.map(k => row(k, m.filter(h => h.style === 'kazi' && h.sen === k))), '',
    '## En çok izlenen 5 video', ...[...up].filter(h => h.views != null).sort((a, b) => b.views - a.views).slice(0, 5).map((h, i) => `${i + 1}. [${h.title}](${h.youtube}) — ${fmtN(h.views)} izlenme · ${h.style || 'cizgi'}${h.hookType ? ' · ' + h.hookType : ''}`), '',
    '## Sistemin yarınki kararı', `- Sabah: **kazi (3D kesit)** · Öğlen: **${styleFor('ogle')}** · Akşam: **${styleFor('aksam')}** · Sıradaki kanca: **${hookFor()}**`,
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
  const is3d = s.kind === '3d' || s.kind === 'kazi', isSim = s.kind === 'sim', isDongu = s.kind === 'dongu';
  const soru = [s.outro, s.metinSon].find(x => x && /\?\s*$/.test(String(x).trim()));
  const description = `${soru ? soru + ' 👇 Yorumlara yaz!\n\n' : ''}${s.yt_desc || s.hook}\n\n🔔 Her gün yeni video için abone ol!\n\n${(s.hashtags || []).join(' ')}\n\n${isDongu ? 'Bu 3D döngü animasyonu kanalımıza özel olarak kodla üretilmiştir; anlatım yoktur.' : isSim ? 'Bu fizik simülasyonu kanalımıza özeldir; anlatım ve ses yapay zekâ yardımıyla hazırlanmıştır.' : is3d ? 'Bu 3D animasyon yapay zekâ yardımıyla hazırlanmış temsili bir anlatımdır.' : 'Bu animasyon yapay zekâ yardımıyla hazırlanmıştır; karakterler kurgusaldır.'}`;
  const meta = {
    snippet: { title: title.slice(0, 100), description: description.slice(0, 4900), tags, categoryId: is3d ? '27' : isSim ? '22' : '24', defaultLanguage: 'tr', defaultAudioLanguage: 'tr' },
    status: { privacyStatus: env.PRIVACY || 'public', selfDeclaredMadeForKids: false, containsSyntheticMedia: !isDongu }
  };
  // Yabancı izleyici: başlık ve açıklama YouTube'un en büyük pazarlarının dillerine çevrilir (izleyici kendi dilinde görür; ses Türkçe kalır)
  if (!env.CEVIRI_OFF) try {
    const t = await page.evaluate(q => GA.gem(q), `Bu YouTube Shorts başlığını ve açıklamasını şu dillere çevir: en (İngilizce), es (İspanyolca), pt (Portekizce), hi (Hintçe), id (Endonezce), ar (Arapça), de (Almanca), ru (Rusça). Başlıktaki #shorts etiketini koru, başlık en fazla 95 karakter. Açıklamadaki hashtag'leri o dile uyarla. Sadece JSON döndür: {"en":{"title":"","description":""},...}
BAŞLIK: ${title}
AÇIKLAMA: ${description.slice(0, 1500)}`);
    const j = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)), loc = {};
    for (const [k, v] of Object.entries(j)) if (/^[a-z]{2}$/.test(k) && k !== 'tr' && v?.title) loc[k] = { title: String(v.title).slice(0, 100), description: String(v.description || '').slice(0, 4900) };
    if (Object.keys(loc).length) { meta.localizations = loc; log('Başlık/açıklama çevirileri:', Object.keys(loc).join(', ')); }
  } catch (e) { log('Çeviri yapılamadı, sadece Türkçe yükleniyor:', e.message); }
  const at = await token();
  const start = m => fetch(`https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status${m.localizations ? ',localizations' : ''}`, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + at, 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': type, 'X-Upload-Content-Length': String(buf.length) },
    body: JSON.stringify(m)
  });
  let r = await start(meta);
  if (!r.ok && meta.localizations) { log('Çevirilerle yükleme reddedildi, çevirisiz deneniyor:', (await r.text()).slice(0, 200)); delete meta.localizations; r = await start(meta); }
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
  if (!old && readJSON(HIST, []).some(h => h.date === today && h.slot === SLOT && h.youtube)) { log(`Bugünün ${SLOT} videosu zaten yüklendi, tekrar yapılmıyor.`); return; }
  const pend = readJSON(BEK, []).find(b => b.date === today && b.slot === SLOT);
  const duzelt = !old && pend && pend.duzelt; // kullanıcı düzeltme istedi: plan dosyasındaki düzeltilmiş senaryoyla yeniden çiz (onay:true ise doğrudan yükle)
  if (duzelt) log('Düzeltilmiş senaryo yeniden çiziliyor:', pend.plan.story.title);
  else if (!old && pend && mode === 'hazirla') { log(`${today} ${SLOT} videosu zaten hazır, tekrar yapılmıyor.`); return; }
  else if (!old && pend && mode === 'make') { if (pend.onay) { log('Önceden hazırlanıp ONAYLANMIŞ video yükleniyor:', pend.plan.story.title); return yayinla(); } log(`Bugünün ${SLOT} videosu onay bekliyor, tekrar yapılmıyor.`); return; }
  let p = readJSON(PLAN, null);
  if (!old && (!p || p.date !== today || p.style !== STYLE || readJSON(HIST, []).some(h => h.sourceId === p.source.id))) { log('Bugünün senaryosu yok, şimdi hazırlanıyor.'); await plan(); p = readJSON(PLAN, null); }
  log('Video hazırlanıyor:', p.story.title, '· tarz:', p.style || 'cizgi');
  fs.mkdirSync(OUT, { recursive: true });
  const file = path.join(OUT, `${today}-${SLOT}.mp4`);
  let hasVoice;
  if (p.style === 'kazi') { hasVoice = await renderKazi(p, file);
    if (!hasVoice && mode === 'hazirla') throw new Error('Anlatım sesi alınamadı (Gemini); video sabah yeniden denenecek.');
    if (!hasVoice) alert(`Sabah videosunun anlatım sesi alınamadı (Gemini). Video altyazılı ama anlatımsız yüklendi: "${p.story.title}"`); }
  else if (p.style === 'dongu') { await renderDongu(p, file); hasVoice = false; }
  else if (p.style === 'sim') { hasVoice = await renderSim(p, file); if (!hasVoice) alert(`Akşam videosunun anlatım sesi alınamadı (Gemini). Video altyazılı ama anlatımsız hazırlandı: "${p.story.title}"`); }
  else {
    await page.evaluate(s => GA.openStory(s), p.story);
    hasVoice = await page.evaluate(() => !!GA.story.voice);
    log(hasVoice ? 'Seslendirme hazır.' : 'UYARI: seslendirme alınamadı, video müzikli ama anlatımsız.');
    log('Video kare kare çiziliyor…');
    await renderMp4(file);
  }
  const buf = fs.readFileSync(file), r = { type: 'video/mp4' };
  const s0 = p.story;
  fs.writeFileSync(path.join(OUT, 'aciklama.txt'), `${s0.yt_title || s0.title}\n\n${s0.yt_desc || s0.hook}\n\n${(s0.hashtags || []).join(' ')}`);
  log(`Video kaydedildi: ${file} (${(buf.length / 1e6).toFixed(1)} MB)`);

  const entry0 = { date: today, slot: SLOT, ...(p.sablon ? { sablon: p.sablon } : {}), ...(p.style === 'sim' ? { spec: p.spec, mek: p.mek, tur: p.tur } : {}), ...(p.style === 'dongu' ? { spec: p.spec } : {}), ...(p.style === 'kazi' ? { sen: p.kazi.sen, mekan: p.kazi.mekan || 'ev', tohum: p.kazi.tohum } : {}), style: p.style || 'cizgi', format: p.format || (p.style === '3d' ? 'muhendislik' : undefined), theme: p.theme, sourceId: p.source.id, source: p.source.title, title: p.story.title, hookType: p.story.hookType, hook: p.story.hook, voice: hasVoice };
  if ((ONAY || mode === 'hazirla') && !old && !(duzelt && pend.onay)) return review(file, p, entry0);
  await publish(file, p, entry0, old);
  if (duzelt) { fs.writeFileSync(BEK, JSON.stringify(readJSON(BEK, []).filter(x => !(x.date === pend.date && x.slot === pend.slot)), null, 1)); if (pend.onizleme) fs.rmSync(path.join(ROOT, pend.onizleme), { force: true });
    await sh('gh', ['release', 'delete', pend.tag, '-y', '--cleanup-tag']).catch(e => log('release silinemedi:', e.message)); }
}

/* ---- Onay: video YouTube'a gitmeden önce kullanıcıya gösterilir (pv/onay önizleme + tam video GitHub Release'te bekler) ---- */
const ONAY = env.ONAY !== '0', BEK = path.join(ROOT, 'auto/bekleyen.json'), ONAYDIR = path.join(ROOT, 'pv/onay');
const sh = (cmd, args) => new Promise((ok, no) => { let e = ''; const p = spawn(cmd, args, { cwd: ROOT, env }); p.stderr.on('data', d => e += d); p.stdout.on('data', d => e += d); p.on('close', c => c ? no(new Error(cmd + ' ' + c + ': ' + e.slice(-400))) : ok(e)); });
async function review(file, p, entry) {
  const tag = `onay-${today}-${SLOT}`, prev = path.join(ONAYDIR, `${today}-${SLOT}.mp4`), oto = mode === 'hazirla'; // oto: akşam hazırlanıp sabah kendiliğinden yüklenir (önizleme dosyası yok)
  fs.mkdirSync(ONAYDIR, { recursive: true });
  if (!oto) await sh('ffmpeg', ['-y', '-loglevel', 'error', '-i', file, '-vf', 'scale=720:-2', '-c:v', 'libx264', '-crf', '26', '-preset', 'veryfast', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', prev]);
  await sh('gh', ['release', 'delete', tag, '-y', '--cleanup-tag']).catch(() => {});
  await sh('gh', ['release', 'create', tag, file, '--title', `${oto ? 'Sabah yüklenecek' : 'Onay bekliyor'}: ${p.story.title}`, '--notes', oto ? `${today} sabahı YouTube'a otomatik yüklenecek video.` : 'YouTube\'a yüklenmeden önce onay bekleyen video (otomatik).', '--prerelease']);
  const bek = readJSON(BEK, []).filter(b => !(b.date === today && b.slot === SLOT));
  bek.unshift({ date: today, slot: SLOT, tag, onizleme: oto ? null : `pv/onay/${today}-${SLOT}.mp4`, ...(oto ? { onay: true } : {}), entry, plan: p });
  fs.writeFileSync(BEK, JSON.stringify(bek, null, 1));
  if (oto) log(`HAZIR: ${p.story.title} · ${today} sabahı yüklenecek (release ${tag}).`); else log(`ONAY BEKLİYOR: ${p.story.title} · önizleme ${prev} · tam video release ${tag}. Yüklemek için: mode=yayinla slot=${SLOT}`);
  if (env.GITHUB_OUTPUT) fs.appendFileSync(env.GITHUB_OUTPUT, `video=${file}\n`);
}
async function yayinla() {
  const bek = readJSON(BEK, []), b = bek.find(x => x.slot === SLOT && x.date === today) || (env.TARIH ? null : bek.find(x => x.slot === SLOT));
  if (!b) throw new Error(`Onay bekleyen ${SLOT} videosu yok`);
  fs.mkdirSync(OUT, { recursive: true }); const file = path.join(OUT, `${b.date}-${b.slot}.mp4`);
  await sh('gh', ['release', 'download', b.tag, '-p', '*.mp4', '-O', file, '--clobber']);
  log('Onaylandı, yükleniyor:', b.plan.story.title);
  await publish(file, b.plan, b.entry, null);
  fs.writeFileSync(BEK, JSON.stringify(bek.filter(x => x !== b && !(x.date === b.date && x.slot === b.slot)), null, 1));
  if (b.onizleme) fs.rmSync(path.join(ROOT, b.onizleme), { force: true });
  await sh('gh', ['release', 'delete', b.tag, '-y', '--cleanup-tag']).catch(e => log('release silinemedi:', e.message));
}

async function publish(file, p, entry, old) {
  const buf = fs.readFileSync(file), r = { type: 'video/mp4' };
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
  if (env.GITHUB_OUTPUT) fs.appendFileSync(env.GITHUB_OUTPUT, `video=${file}\n`);
}

try {
  log(`Mod: ${mode} · yuva: ${SLOT} · tarz: ${STYLE}`);
  if (mode === 'plan') { try { await stats(); } catch (e) { log('İstatistik alınamadı:', e.message); } await plan(); }
  else if (mode === 'make' || mode === 'hazirla') await make();
  else if (mode === 'stats') await stats();
  else if (mode === 'yayinla') await yayinla();
  else { await plan(); await make(); }
} catch (e) { console.error('HATA:', e.message); process.exitCode = 1; alert(`Otomasyon hata verdi (${mode} ${SLOT}): ${e.message}`); }
finally { flushAlerts(); await browser.close(); server.close(); }

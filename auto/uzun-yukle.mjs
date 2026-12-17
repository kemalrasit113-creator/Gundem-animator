// Uzun videoyu YouTube'a HERKESE AÇIK yükler (bilgi.json privacy ile değişir; izlenme saati için açık olmalı). Kapak (kapak.jpg) ve 8 dil başlık/açıklama (localizations) ekler. Bölüm zamanlarından açıklamaya "bölümler" ekler.
// kullanım: node auto/uzun-yukle.mjs uzun/fetih final.mp4      (bilgi.json: { title, description, tags, chapters: { id: "başlık" } })
import fs from 'node:fs'; import path from 'node:path';
const [, , dir, file] = process.argv, env = process.env;
const out = path.join(dir, 'youtube.json');
const eski = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, 'utf8')) : null, info0 = JSON.parse(fs.readFileSync(path.join(dir, 'bilgi.json'), 'utf8'));
// Gizli yüklenmiş eski video, bilgi.json'da yeniden:true varsa herkese açık olarak bir kez daha yüklenir
if (eski && !(info0.yeniden && eski.privacy === 'private')) { console.log('Zaten yüklenmiş:', JSON.stringify(eski)); process.exit(0); }
if (!env.YT_REFRESH_TOKEN) { console.log('YouTube izni yok, yükleme atlandı.'); process.exit(0); }
const info = JSON.parse(fs.readFileSync(path.join(dir, 'bilgi.json'), 'utf8'));
const tsrc = fs.readFileSync(path.join(dir, 'proje/web/timing.js'), 'utf8');
const secs = JSON.parse(/SECTIONS = (\[.*?\]);/s.exec(tsrc)[1]);
const mmss = (f) => { const s = Math.round(f / 30); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const chapters = secs.filter((s) => info.chapters?.[s.id]).map((s, i) => `${i ? mmss(s.a) : '0:00'} ${info.chapters[s.id]}`).join('\n');
const description = `${info.soru ? info.soru + ' 👇 Yorumlara yaz!\n\n' : ''}${info.description}\n\n🔔 Yeni tarih videoları için abone ol!\n\nBölümler:\n${chapters}\n\n${(info.tags || []).map((t) => '#' + t.replace(/\s+/g, '')).slice(0, 5).join(' ')}\n\nBu animasyon yapay zekâ yardımıyla hazırlanmıştır; anlatım tarihî kaynaklara dayanır, "rivayet" diye belirtilen kısımlar kesin değildir.`;
const tok = await (await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, refresh_token: env.YT_REFRESH_TOKEN, grant_type: 'refresh_token' }) })).json();
if (!tok.access_token) throw new Error('YouTube izni alınamadı: ' + (tok.error_description || tok.error));
const buf = fs.readFileSync(file);
const meta = { snippet: { title: info.title.slice(0, 100), description: description.slice(0, 4900), tags: info.tags || [], categoryId: '27', defaultLanguage: 'tr', defaultAudioLanguage: 'tr' },
  ...(info.localizations ? { localizations: info.localizations } : {}),
  status: { privacyStatus: env.UZUN_PRIVACY || info.privacy || 'public', selfDeclaredMadeForKids: false, containsSyntheticMedia: true } };
const r = await fetch('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status' + (info.localizations ? ',localizations' : ''), { method: 'POST',
  headers: { Authorization: 'Bearer ' + tok.access_token, 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': 'video/mp4', 'X-Upload-Content-Length': String(buf.length) }, body: JSON.stringify(meta) });
if (!r.ok) throw new Error('Yükleme başlatılamadı: ' + (await r.text()).slice(0, 400));
const j = await (await fetch(r.headers.get('location'), { method: 'PUT', headers: { 'Content-Type': 'video/mp4' }, body: buf })).json();
if (!j.id) throw new Error('Yükleme başarısız: ' + JSON.stringify(j).slice(0, 400));
const kapak = path.join(dir, 'kapak.jpg');
if (fs.existsSync(kapak)) {
  const t = await fetch(`https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId=${j.id}`, { method: 'POST', headers: { Authorization: 'Bearer ' + tok.access_token, 'Content-Type': 'image/jpeg' }, body: fs.readFileSync(kapak) });
  console.log('kapak:', t.ok ? 'yüklendi' : (await t.text()).slice(0, 200));
}
fs.writeFileSync(out, JSON.stringify({ ...(eski ? { onceki: eski } : {}), id: j.id, url: 'https://youtu.be/' + j.id, privacy: j.status?.privacyStatus, date: new Date().toISOString() }, null, 1));
console.log(`Yüklendi (${j.status?.privacyStatus}): https://youtu.be/` + j.id);

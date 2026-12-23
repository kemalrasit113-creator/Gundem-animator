// yumurta/uzun-yukle.mjs — uzun videoyu (herkese açık) ve içinden kesilen Short'ları (her gün birer tane, zamanlanmış) YouTube'a yükler.
//   node yumurta/uzun-yukle.mjs <hikaye> uzun <video.mp4>
//   node yumurta/uzun-yukle.mjs <hikaye> short <i> <video.mp4>
// bilgi.json: { title, description, tags, chapters:{ bolumId: "başlık" }, soru, shorts:[{ sec, title, description }], ilkShort: "2026-12-25T14:00:00Z" }
import fs from 'node:fs'; import path from 'node:path';
const [, , story, kind, a3, a4] = process.argv, env = process.env, dir = path.join('yumurta/stories', story);
const info = JSON.parse(fs.readFileSync(path.join(dir, 'bilgi.json'), 'utf8'));
const out = path.join(dir, 'youtube.json'), yt = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, 'utf8')) : {};
const key = kind === 'uzun' ? 'uzun' : 'short' + a3, file = kind === 'uzun' ? a3 : a4;
if (yt[key]) { console.log('Zaten yüklenmiş:', key, yt[key].url); process.exit(0); }
if (!env.YT_REFRESH_TOKEN) throw new Error('YouTube izni yok');
const tags = info.tags || [], hash = tags.slice(0, 6).map(t => '#' + t.replace(/[\s']+/g, '')).join(' ');
let meta;
if (kind === 'uzun') {
  const words = JSON.parse(fs.readFileSync(path.join(dir, 'voice/words.json'), 'utf8')).words, secs = JSON.parse(fs.readFileSync(path.join(dir, 'voice/sections.json'), 'utf8'));
  const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const ch = secs.filter(s => info.chapters?.[s.id]).map((s, i) => `${i ? mmss(words[s.word].start) : '0:00'} ${info.chapters[s.id]}`).join('\n');
  const description = `${info.soru ? info.soru + ' 👇 Yorumlara yaz!\n\n' : ''}${info.description}\n\nBölümler:\n${ch}\n\n🔔 Yeni tarih hikâyeleri için abone ol!\n\n${hash}`;
  meta = { snippet: { title: info.title.slice(0, 100), description: description.slice(0, 4900), tags, categoryId: '27', defaultLanguage: 'tr', defaultAudioLanguage: 'tr' },
    status: { privacyStatus: info.privacy || 'public', selfDeclaredMadeForKids: false, containsSyntheticMedia: false } };
} else {
  const s = info.shorts[+a3], first = new Date(info.ilkShort || Date.now() + 864e5), when = new Date(first.getTime() + (+a3) * 864e5);
  const link = yt.uzun ? `\n\n▶️ Hikâyenin tamamı: ${yt.uzun.url}` : '';
  const description = `${s.description}${link}\n\n#shorts ${hash}`;
  const pub = when > new Date(Date.now() + 36e5) ? { privacyStatus: 'private', publishAt: when.toISOString() } : { privacyStatus: 'public' };
  meta = { snippet: { title: s.title.slice(0, 100), description: description.slice(0, 4900), tags: ['shorts', ...tags], categoryId: '27', defaultLanguage: 'tr', defaultAudioLanguage: 'tr' },
    status: { ...pub, selfDeclaredMadeForKids: false, containsSyntheticMedia: false } };
}
const tok = await (await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, refresh_token: env.YT_REFRESH_TOKEN, grant_type: 'refresh_token' }) })).json();
if (!tok.access_token) throw new Error('YouTube izni alınamadı: ' + (tok.error_description || tok.error));
const buf = fs.readFileSync(file);
const r = await fetch('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status', { method: 'POST',
  headers: { Authorization: 'Bearer ' + tok.access_token, 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': 'video/mp4', 'X-Upload-Content-Length': String(buf.length) }, body: JSON.stringify(meta) });
if (!r.ok) throw new Error('Yükleme başlatılamadı: ' + (await r.text()).slice(0, 400));
const j = await (await fetch(r.headers.get('location'), { method: 'PUT', headers: { 'Content-Type': 'video/mp4' }, body: buf })).json();
if (!j.id) throw new Error('Yükleme başarısız: ' + JSON.stringify(j).slice(0, 400));
const kapak = path.join(path.dirname(file), 'kapak.jpg');
if (kind === 'uzun' && fs.existsSync(kapak)) {
  const t = await fetch(`https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId=${j.id}`, { method: 'POST', headers: { Authorization: 'Bearer ' + tok.access_token, 'Content-Type': 'image/jpeg' }, body: fs.readFileSync(kapak) });
  console.log('kapak:', t.ok ? 'yüklendi' : (await t.text()).slice(0, 200));
}
const yt2 = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, 'utf8')) : {};
yt2[key] = { id: j.id, url: (kind === 'uzun' ? 'https://youtu.be/' : 'https://youtube.com/shorts/') + j.id, privacy: j.status?.privacyStatus, publishAt: meta.status.publishAt, date: new Date().toISOString() };
fs.writeFileSync(out, JSON.stringify(yt2, null, 1));
console.log('Yüklendi:', key, yt2[key].url, meta.status.publishAt || '');

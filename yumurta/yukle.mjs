// yumurta/yukle.mjs — yumurta stili Short'u YouTube'a yükler. bilgi.json: { title, description, tags, privacy }
//   node yumurta/yukle.mjs <hikaye>   (video: yumurta/stories/<hikaye>/out/<hikaye>.mp4)
import fs from 'node:fs'; import path from 'node:path';
const story = process.argv[2], env = process.env, dir = path.join('yumurta/stories', story);
const out = path.join(dir, 'youtube.json');
if (fs.existsSync(out)) { console.log('Zaten yüklenmiş:', fs.readFileSync(out, 'utf8')); process.exit(0); }
if (!env.YT_REFRESH_TOKEN) throw new Error('YouTube izni yok');
const info = JSON.parse(fs.readFileSync(path.join(dir, 'bilgi.json'), 'utf8'));
const file = path.join(dir, 'out', story + '.mp4'), buf = fs.readFileSync(file);
const description = `${info.description}\n\n🔔 Yeni tarih videoları için abone ol!\n\n${(info.tags || []).map(t => '#' + t.replace(/\s+/g, '')).join(' ')}`;
const tok = await (await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, refresh_token: env.YT_REFRESH_TOKEN, grant_type: 'refresh_token' }) })).json();
if (!tok.access_token) throw new Error('YouTube izni alınamadı: ' + (tok.error_description || tok.error));
const meta = { snippet: { title: info.title.slice(0, 100), description: description.slice(0, 4900), tags: info.tags || [], categoryId: '27', defaultLanguage: 'tr', defaultAudioLanguage: 'tr' },
  status: { privacyStatus: info.privacy || 'public', selfDeclaredMadeForKids: false, containsSyntheticMedia: false } };
const r = await fetch('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status', { method: 'POST',
  headers: { Authorization: 'Bearer ' + tok.access_token, 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': 'video/mp4', 'X-Upload-Content-Length': String(buf.length) }, body: JSON.stringify(meta) });
if (!r.ok) throw new Error('Yükleme başlatılamadı: ' + (await r.text()).slice(0, 400));
const j = await (await fetch(r.headers.get('location'), { method: 'PUT', headers: { 'Content-Type': 'video/mp4' }, body: buf })).json();
if (!j.id) throw new Error('Yükleme başarısız: ' + JSON.stringify(j).slice(0, 400));
fs.writeFileSync(out, JSON.stringify({ id: j.id, url: 'https://youtube.com/shorts/' + j.id, privacy: j.status?.privacyStatus, date: new Date().toISOString() }, null, 1));
console.log(`Yüklendi (${j.status?.privacyStatus}): https://youtube.com/shorts/` + j.id);

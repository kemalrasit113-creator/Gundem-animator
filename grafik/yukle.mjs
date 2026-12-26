// grafik/yukle.mjs — grafik/<sahne>/final.mp4 dosyasını herkese açık Short olarak yükler, sonucu grafik/<sahne>/youtube.json'a yazar
import fs from 'node:fs';
const K = process.argv[2], env = process.env, d = `grafik/${K}`, info = JSON.parse(fs.readFileSync(`${d}/bilgi.json`, 'utf8'));
if (fs.existsSync(`${d}/youtube.json`)) { console.log('Zaten yüklenmiş'); process.exit(0); }
const tok = await (await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, refresh_token: env.YT_REFRESH_TOKEN, grant_type: 'refresh_token' }) })).json();
if (!tok.access_token) throw new Error('YouTube izni alınamadı: ' + (tok.error_description || tok.error));
const hash = info.tags.slice(0, 5).map(t => '#' + t.replace(/\s+/g, '')).join(' ');
const meta = { snippet: { title: info.title.slice(0, 100), description: `${info.description}\n\n#shorts ${hash}`, tags: ['shorts', ...info.tags], categoryId: '28', defaultLanguage: 'tr', defaultAudioLanguage: 'tr' },
  status: { privacyStatus: 'public', selfDeclaredMadeForKids: false, containsSyntheticMedia: false } };
const buf = fs.readFileSync(`${d}/final.mp4`);
const r = await fetch('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status', { method: 'POST',
  headers: { Authorization: 'Bearer ' + tok.access_token, 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': 'video/mp4', 'X-Upload-Content-Length': String(buf.length) }, body: JSON.stringify(meta) });
if (!r.ok) throw new Error('Yükleme başlatılamadı: ' + (await r.text()).slice(0, 400));
const j = await (await fetch(r.headers.get('location'), { method: 'PUT', headers: { 'Content-Type': 'video/mp4' }, body: buf })).json();
if (!j.id) throw new Error('Yükleme başarısız: ' + JSON.stringify(j).slice(0, 400));
fs.writeFileSync(`${d}/youtube.json`, JSON.stringify({ id: j.id, url: 'https://youtube.com/shorts/' + j.id, privacy: j.status?.privacyStatus, date: new Date().toISOString() }, null, 1));
console.log('Yüklendi:', 'https://youtube.com/shorts/' + j.id);

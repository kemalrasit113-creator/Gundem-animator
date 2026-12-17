// YouTube'da tek seferlik işlem: "sil <videoId>" veya "yayinla <videoId>" satırları.
// kullanım: node auto/yt-islem.mjs uzun/fetih/islem.istek   -> sonucu uzun/<konu>/islem.sonuc dosyasına yazar
import fs from 'node:fs'; import path from 'node:path';
const [, , file] = process.argv, env = process.env;
const lines = fs.readFileSync(file, 'utf8').split('\n').map((l) => l.trim().split(/\s+/)).filter((l) => l.length === 2 && /^[\w-]{11}$/.test(l[1]));
const tok = await (await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, refresh_token: env.YT_REFRESH_TOKEN, grant_type: 'refresh_token' }) })).json();
if (!tok.access_token) throw new Error('YouTube izni alınamadı: ' + (tok.error_description || tok.error));
const H = { Authorization: 'Bearer ' + tok.access_token, 'Content-Type': 'application/json' }, out = [];
for (const [op, id] of lines) {
  let r;
  if (op === 'sil') r = await fetch(`https://www.googleapis.com/youtube/v3/videos?id=${id}`, { method: 'DELETE', headers: H });
  else if (op === 'yayinla') r = await fetch('https://www.googleapis.com/youtube/v3/videos?part=status', { method: 'PUT', headers: H,
    body: JSON.stringify({ id, status: { privacyStatus: 'public', selfDeclaredMadeForKids: false, containsSyntheticMedia: true } }) });
  else { out.push(`${op} ${id}: bilinmeyen işlem`); continue; }
  out.push(`${op} ${id}: ${r.ok ? 'tamam' : 'HATA ' + r.status + ' ' + (await r.text()).slice(0, 200)}`);
}
fs.writeFileSync(path.join(path.dirname(file), 'islem.sonuc'), out.join('\n') + '\n'); console.log(out.join('\n'));
if (out.some((l) => l.includes('HATA'))) process.exit(1);

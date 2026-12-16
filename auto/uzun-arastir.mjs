// Uzun video konu araştırması: YouTube'da Türkçe tarih aramalarında en çok izlenen uzun videoları listeler.
// Kota: her arama 100 birim (8 arama = 800), istatistik 1 birim. Günlük 10.000 sınırının küçük bir kısmı.
import fs from 'node:fs';
const key = process.env.YT_API_KEY, B = 'https://www.googleapis.com/youtube/v3';
const Q = ['tarih belgeseli', 'tarihte yaşanmış ilginç olaylar', 'tarihin en garip olayları', 'tarihin gizemleri', 'osmanlı tarihi ilginç', 'animasyon tarih', 'tarihte bilinmeyen gerçekler', 'savaş tarihi belgesel'];
const ids = new Map();
for (const q of Q) {
  const j = await (await fetch(`${B}/search?part=snippet&type=video&maxResults=25&order=viewCount&videoDuration=long&relevanceLanguage=tr&regionCode=TR&q=${encodeURIComponent(q)}&key=${key}`)).json();
  if (j.error) { console.log('hata:', q, j.error.message); continue; }
  for (const it of j.items || []) if (!ids.has(it.id.videoId)) ids.set(it.id.videoId, q);
}
const all = [...ids.keys()], out = [];
for (let i = 0; i < all.length; i += 50) {
  const j = await (await fetch(`${B}/videos?part=snippet,statistics,contentDetails&id=${all.slice(i, i + 50).join(',')}&key=${key}`)).json();
  for (const v of j.items || []) out.push({ q: ids.get(v.id), title: v.snippet.title, ch: v.snippet.channelTitle, date: v.snippet.publishedAt.slice(0, 10), views: +v.statistics.viewCount || 0, dur: v.contentDetails.duration });
}
out.sort((a, b) => b.views - a.views);
fs.writeFileSync('uzun/arastirma.json', JSON.stringify(out, null, 1));
console.log(out.length, 'video'); out.slice(0, 40).forEach(v => console.log(v.views, '|', v.title, '|', v.ch, '|', v.dur));

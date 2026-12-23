// yumurta/plan.mjs — uzun videonun parçalarını ve içinden kesilecek Short'ları hesaplar (GitHub Actions matrisi için).
//   node yumurta/plan.mjs <hikaye> <parça sayısı>   -> stdout: {"parts":[{i,from,to}], "shorts":[{i,from,to,sec}], "dur"}
import fs from 'node:fs'; import path from 'node:path';
const [, , story, n = '16'] = process.argv, dir = path.join('yumurta/stories', story);
const words = JSON.parse(fs.readFileSync(path.join(dir, 'voice/words.json'), 'utf8')).words;
const secs = JSON.parse(fs.readFileSync(path.join(dir, 'voice/sections.json'), 'utf8'));
const info = JSON.parse(fs.readFileSync(path.join(dir, 'bilgi.json'), 'utf8'));
const FPS = 30, dur = Math.ceil((words[words.length - 1].end + 1.2) * FPS) / FPS, N = +n;
const fr = Math.round(dur * FPS), parts = [];
for (let i = 0; i < N; i++) { const a = Math.round(fr * i / N), b = Math.round(fr * (i + 1) / N); parts.push({ i, from: +(a / FPS).toFixed(4), to: +(b / FPS).toFixed(4) }); }
const start = id => { const k = secs.findIndex(s => s.id === id); return words[secs[k].word].start; };
const end = id => { const k = secs.findIndex(s => s.id === id); return k + 1 < secs.length ? words[secs[k + 1].word].start : dur; };
// a Short = one or more sections in a row ("savas" or "plan+savas"), at most 59 s; cut on the section's first word
const shorts = (info.shorts || []).map((s, i) => { const ids = s.sec.split('+'), a = Math.max(0, start(ids[0]) - .15), b = Math.min(end(ids[ids.length - 1]) - .1, a + 59); return { i, from: +a.toFixed(3), to: +b.toFixed(3), sec: s.sec }; });
// cover frame: a word of a section (+ seconds), e.g. "kapak": ["giris", "Hazırsan", 1.2]
const norm = w => w.toLocaleLowerCase('tr-TR').replace(/[^\p{L}\p{N}]/gu, '');
let kapak = info.kapakSaniye || 5;
if (info.kapak) { const [id, w, plus = 1] = info.kapak, k = secs.findIndex(s => s.id === id), b = k + 1 < secs.length ? secs[k + 1].word : words.length;
  for (let i = secs[k].word; i < b; i++) if (norm(words[i].word) === norm(w)) { kapak = +(words[i].start + plus).toFixed(2); break; } }
console.log(JSON.stringify({ dur, kapak, parts, shorts }));

// yumurta/ses.mjs — Gemini TTS: stories/<story>/voice/script.txt -> voice_raw.wav
//   GEMINI_API_KEY=... node yumurta/ses.mjs <story> [ses=Charon]
import fs from 'node:fs'; import path from 'node:path';
const [, , story, voice = 'Charon'] = process.argv, key = process.env.GEMINI_API_KEY;
if (!key) throw new Error('GEMINI_API_KEY yok');
const dir = path.join('yumurta/stories', story, 'voice'), raw = fs.readFileSync(path.join(dir, 'script.txt'), 'utf8').trim();
// "## id" lines split a long script into sections: each is spoken in its own call, then joined
const secs = raw.includes('## ') ? raw.split(/^## /m).filter(x => x.trim()).map(x => { const [h, ...b] = x.split('\n'); return { id: h.trim(), text: b.join(' ').replace(/\s+/g, ' ').trim() }; }) : [{ id: 'all', text: raw }];
if (secs.length > 1) {
  fs.writeFileSync(path.join(dir, 'script_plain.txt'), secs.map(x => x.text).join('\n'));
  let w = 0; fs.writeFileSync(path.join(dir, 'sections.json'), JSON.stringify(secs.map(x => { const o = { id: x.id, word: w }; w += x.text.split(/\s+/).length; return o; }), null, 1));
}
const B = 'https://generativelanguage.googleapis.com/v1beta';
const models = ['gemini-2.5-flash-preview-tts', 'gemini-2.5-pro-preview-tts'];
const STYLE = secs.length > 1 ? 'Merak uyandıran, sıcak ve canlı bir Türk tarih anlatıcısı gibi, akıcı ve biraz hızlı tempoda oku. Metni olduğu gibi oku, hiçbir şey ekleme:\n\n'
  : 'Merak uyandıran, enerjik ama doğal bir Türk hikâye anlatıcısı gibi, akıcı ve hızlı tempoda oku. İlk cümleyi vurgulu söyle. Tırnak içindeki sözü alaycı bir askerin ağzından söyler gibi oku. Metni olduğu gibi oku, hiçbir şey ekleme:\n\n';
// sections are grouped into chunks of ~300 words (fewer calls, the daily quota is small); each chunk is cached in voice/parca/
const chunks = []; { let cur = [], n = 0; for (const x of secs) { cur.push(x); n += x.text.split(/\s+/).length; if (n >= 280) { chunks.push(cur); cur = []; n = 0; } } if (cur.length) chunks.push(cur); }
const cache = path.join(dir, 'parca'); if (chunks.length > 1) fs.mkdirSync(cache, { recursive: true });
const parts = [];
for (const ch of chunks) {
  const id = ch.map(x => x.id).join('+'), text = ch.map(x => x.text).join('\n\n'), cf = path.join(cache, id + '.pcm');
  if (chunks.length > 1 && fs.existsSync(cf)) { parts.push(fs.readFileSync(cf), Buffer.alloc(24000 * 2 * .45)); console.log('önbellek:', id); continue; }
  let pcm, err;
  for (const m of models) { for (let a = 0; a < 3 && !pcm; a++) {
    const r = await fetch(`${B}/models/${m}:generateContent?key=${key}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({
      contents: [{ parts: [{ text: STYLE + text }] }],
      generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } } } }) });
    const j = await r.json(), d = j.candidates?.[0]?.content?.parts?.find(p => p.inlineData)?.inlineData?.data;
    if (d) { pcm = Buffer.from(d, 'base64'); console.log(id, 'model', m, (pcm.length / 48000).toFixed(1), 'sn'); }
    else { err = (j.error?.message || JSON.stringify(j)).slice(0, 300); console.log('deneme başarısız', id, m, err); if (/quota|exceeded|not found/i.test(err)) break; await new Promise(s => setTimeout(s, 15000)); }
  } if (pcm) break; }
  if (!pcm) throw new Error('ses yok: ' + id + ' ' + err);
  if (chunks.length > 1) fs.writeFileSync(cf, pcm);
  parts.push(pcm, Buffer.alloc(24000 * 2 * .45));
  if (chunks.length > 1) await new Promise(s => setTimeout(s, 8000));
}
const pcm = Buffer.concat(parts);
const h = Buffer.alloc(44), rate = 24000;
h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
fs.writeFileSync(path.join(dir, 'voice_raw.wav'), Buffer.concat([h, pcm])); console.log((pcm.length / rate / 2).toFixed(1), 'sn');

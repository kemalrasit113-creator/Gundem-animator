// Uzun video anlatımı: metin.txt'yi (## bölüm başlıklı) ~4 parçaya bölüp Gemini TTS ile okutur.
// Kotayı korumak için: parça sayısı az, her parça en fazla 3 deneme, parçalar arasında bekleme.
// kullanım: GEMINI_API_KEY=... node auto/uzun-ses.mjs uzun/fetih [ses=Charon]
import fs from 'node:fs'; import path from 'node:path';
const [, , dir, voice = 'Charon'] = process.argv, key = process.env.GEMINI_API_KEY;
if (!key) throw new Error('GEMINI_API_KEY yok');
const B = 'https://generativelanguage.googleapis.com/v1beta', MODEL = 'gemini-2.5-flash-preview-tts';
const secs = fs.readFileSync(path.join(dir, 'metin.txt'), 'utf8').split(/^## /m).filter(s => s.trim()).map(s => { const [h, ...b] = s.split('\n'); return { id: h.trim(), text: b.join(' ').replace(/\s+/g, ' ').trim() }; });
const total = secs.reduce((a, s) => a + s.text.split(' ').length, 0), per = total / Math.max(1, Math.round(total / 430));
const chunks = []; let cur = [];
for (const s of secs) { cur.push(s); if (cur.reduce((a, x) => a + x.text.split(' ').length, 0) >= per * 0.9) { chunks.push(cur); cur = []; } }
if (cur.length) chunks.push(cur);
console.log(total, 'kelime,', chunks.length, 'parça:', chunks.map(c => c.map(s => s.id).join('+')).join(' | '));
const out = path.join(dir, 'ses'); fs.mkdirSync(out, { recursive: true });
const man = [];
for (let i = 0; i < chunks.length; i++) {
  const file = path.join(out, `parca${i + 1}.wav`), text = chunks[i].map(s => s.text).join('\n\n');
  man.push({ file: path.basename(file), sections: chunks[i].map(s => s.id), text });
  if (fs.existsSync(file)) { console.log('var, atlandı:', file); continue; }
  let pcm, err;
  for (let a = 0; a < 3 && !pcm; a++) {
    const r = await fetch(`${B}/models/${MODEL}:generateContent?key=${key}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({
      contents: [{ parts: [{ text: 'Sıcak, sakin ve merak uyandıran bir Türk belgesel anlatıcısı gibi, doğal tempoda oku. Cümle sonlarında kısa, paragraf aralarında biraz daha uzun duraklar ver. Metni olduğu gibi oku, hiçbir şey ekleme:\n\n' + text }] }],
      generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } } } }) });
    const j = await r.json(), d = j.candidates?.[0]?.content?.parts?.find(p => p.inlineData)?.inlineData?.data;
    if (d) pcm = Buffer.from(d, 'base64'); else { err = (j.error?.message || JSON.stringify(j)).slice(0, 300); console.log('deneme başarısız', i + 1, err); if (/quota|exceeded/i.test(err)) break; await new Promise(s => setTimeout(s, 20000)); }
  }
  if (!pcm) { console.log('PARÇA ÜRETİLEMEDİ', i + 1, err); break; }
  const h = Buffer.alloc(44), rate = 24000;
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
  fs.writeFileSync(file, Buffer.concat([h, pcm])); console.log('parça', i + 1, (pcm.length / rate / 2).toFixed(1), 'sn');
  await new Promise(s => setTimeout(s, 25000));
}
fs.writeFileSync(path.join(out, 'parcalar.json'), JSON.stringify(man, null, 1));

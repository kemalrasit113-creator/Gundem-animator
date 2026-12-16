// Çizgi film denemesi için anlatım sesi: metni Gemini TTS ile okutur, WAV yazar.
// kullanım: GEMINI_API_KEY=... node auto/cizgi-ses.mjs <script.txt> <cikis.wav> [ses]
import fs from 'node:fs';
const [, , inp, out, voice = 'Charon'] = process.argv, key = process.env.GEMINI_API_KEY;
if (!key) throw new Error('GEMINI_API_KEY yok');
const B = 'https://generativelanguage.googleapis.com/v1beta';
const text = fs.readFileSync(inp, 'utf8').trim();
const list = (await (await fetch(`${B}/models?pageSize=1000&key=${key}`)).json()).models || [];
const tts = list.map(m => m.name.replace(/^models\//, '')).filter(n => /^gemini-.*tts/.test(n));
const pick = ['gemini-2.5-pro-preview-tts', 'gemini-2.5-flash-preview-tts'].filter(n => tts.includes(n)).concat(tts);
let pcm, err;
for (const model of [...new Set(pick)]) {
  for (let a = 0; a < 3 && !pcm; a++) {
    const r = await fetch(`${B}/models/${model}:generateContent?key=${key}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({
      contents: [{ parts: [{ text: 'Sıcak, merak uyandıran, hafif esprili bir belgesel anlatıcısı gibi, doğal tempoda Türkçe oku. Noktalarda kısa duraklar ver, üç noktada bir an bekle. Sadece metni oku:\n' + text }] }],
      generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } } } }) });
    const j = await r.json(), d = j.candidates?.[0]?.content?.parts?.find(p => p.inlineData)?.inlineData?.data;
    if (d) { pcm = Buffer.from(d, 'base64'); console.log('model:', model); } else { err = j.error?.message || JSON.stringify(j).slice(0, 300); console.log('deneme başarısız:', model, err); await new Promise(s => setTimeout(s, 4000)); }
  }
  if (pcm) break;
}
if (!pcm) throw new Error('TTS başarısız: ' + err);
const h = Buffer.alloc(44), rate = 24000;
h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
fs.writeFileSync(out, Buffer.concat([h, pcm]));
console.log('ses:', out, (pcm.length / rate / 2).toFixed(2), 'sn');

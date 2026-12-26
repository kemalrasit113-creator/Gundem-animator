// grafik/ses.mjs — Gemini TTS: grafik/<sahne>/metin.txt -> grafik/<sahne>/ses.wav
import fs from 'node:fs';
const K = process.argv[2], key = process.env.GEMINI_API_KEY, text = fs.readFileSync(`grafik/${K}/metin.txt`, 'utf8').trim();
if (!key) throw new Error('GEMINI_API_KEY yok');
const STYLE = 'Enerjik, şaşırtıcı bir şey gösteren genç bir Türk içerik üreticisi gibi, hızlı ve canlı tempoda oku. Son cümleyi soru gibi, merakla söyle. Metni olduğu gibi oku, hiçbir şey ekleme:\n\n';
let pcm, err;
for (const m of ['gemini-2.5-flash-preview-tts', 'gemini-2.5-pro-preview-tts']) { for (let a = 0; a < 3 && !pcm; a++) {
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent?key=${key}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({
    contents: [{ parts: [{ text: STYLE + text }] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Puck' } } } } }) });
  const j = await r.json(), d = j.candidates?.[0]?.content?.parts?.find(p => p.inlineData)?.inlineData?.data;
  if (d) pcm = Buffer.from(d, 'base64'); else { err = (j.error?.message || JSON.stringify(j)).slice(0, 300); console.log('deneme başarısız', m, err); if (/quota|exceeded|not found/i.test(err)) break; await new Promise(s => setTimeout(s, 15000)); }
} if (pcm) break; }
if (!pcm) throw new Error('ses yok: ' + err);
const h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
h.writeUInt32LE(24000, 24); h.writeUInt32LE(48000, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
fs.writeFileSync(`grafik/${K}/ses.wav`, Buffer.concat([h, pcm])); console.log('ses', (pcm.length / 48000).toFixed(1), 'sn');

// yumurta/ses.mjs — Gemini TTS: stories/<story>/voice/script.txt -> voice_raw.wav
//   GEMINI_API_KEY=... node yumurta/ses.mjs <story> [ses=Charon]
import fs from 'node:fs'; import path from 'node:path';
const [, , story, voice = 'Charon'] = process.argv, key = process.env.GEMINI_API_KEY;
if (!key) throw new Error('GEMINI_API_KEY yok');
const dir = path.join('yumurta/stories', story, 'voice'), text = fs.readFileSync(path.join(dir, 'script.txt'), 'utf8').trim();
const B = 'https://generativelanguage.googleapis.com/v1beta';
const models = ['gemini-2.5-pro-preview-tts', 'gemini-2.5-flash-preview-tts'];
let pcm, err;
for (const m of models) for (let a = 0; a < 3 && !pcm; a++) {
  const r = await fetch(`${B}/models/${m}:generateContent?key=${key}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({
    contents: [{ parts: [{ text: 'Merak uyandıran, enerjik ama doğal bir Türk hikâye anlatıcısı gibi, akıcı ve hızlı tempoda oku. İlk cümleyi vurgulu söyle. Tırnak içindeki sözü alaycı bir askerin ağzından söyler gibi oku. Metni olduğu gibi oku, hiçbir şey ekleme:\n\n' + text }] }],
    generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } } } }) });
  const j = await r.json(), d = j.candidates?.[0]?.content?.parts?.find(p => p.inlineData)?.inlineData?.data;
  if (d) { pcm = Buffer.from(d, 'base64'); console.log('model', m); }
  else { err = (j.error?.message || JSON.stringify(j)).slice(0, 300); console.log('deneme başarısız', m, err); if (/quota|exceeded|not found/i.test(err)) break; await new Promise(s => setTimeout(s, 15000)); }
}
if (!pcm) throw new Error('ses yok: ' + err);
const h = Buffer.alloc(44), rate = 24000;
h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
fs.writeFileSync(path.join(dir, 'voice_raw.wav'), Buffer.concat([h, pcm])); console.log((pcm.length / rate / 2).toFixed(1), 'sn');

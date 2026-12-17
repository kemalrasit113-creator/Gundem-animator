// Akşam videosu ses örneği: ornek-ses/istek.txt -> ornek-ses/ham.wav (sim.mjs ile aynı okuma talimatı)
import fs from 'node:fs';
const key = process.env.GEMINI_API_KEY, text = fs.readFileSync('ornek-ses/istek.txt', 'utf8');
const src = fs.readFileSync('auto/sim.mjs', 'utf8'), talimat = /text: '(Canlı[^']*)'/.exec(src)[1].replace(/\\n/g, '\n');
const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent', { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
  body: JSON.stringify({ contents: [{ parts: [{ text: talimat + text }] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Aoede' } } } } }) });
const j = await r.json(), d = j.candidates?.[0]?.content?.parts?.find(p => p.inlineData)?.inlineData?.data;
if (!d) throw new Error(JSON.stringify(j).slice(0, 300));
const pcm = Buffer.from(d, 'base64'), h = Buffer.alloc(44), rate = 24000;
h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
fs.writeFileSync('ornek-ses/ham.wav', Buffer.concat([h, pcm])); console.log('ok', (pcm.length / 48000).toFixed(1), 'sn');

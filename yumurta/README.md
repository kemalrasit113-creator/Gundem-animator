# yumurta/ — yumurta kafa stili Shorts

Motor: [kodlaciz/yumurta-stili](https://github.com/kodlaciz/yumurta-stili) (MIT, © 2026 Kodla Çiz, LICENSE dosyasına bak). Hikâyeler, karakterler ve ses bize ait.

- Ses: `yumurta/stories/<hikaye>/voice/istek.txt` (içinde ses adı) push edilince `yumurta-ses.yml` Gemini TTS + Whisper kelime saatlerini üretip geri commit eder.
- Render: `cd yumurta/engine && npm i && CHROME_PATH=... node render.mjs <hikaye>` ; ses+müzik: `python audio/mix.py ../stories/<hikaye>`.

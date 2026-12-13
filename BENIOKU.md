# Gündem Animatör

YouTube'da viral olan videoları bulur, yapay zekâ ile kısa bir çizgi film senaryosu yazar,
her sahneyi çizdirir ve 9:16 dikey (Shorts) animasyon videosu olarak indirmeni sağlar.

## Çalıştırma
    cd viral-animasyon
    python3 -m http.server 8000
Sonra tarayıcıda http://localhost:8000 adresini aç (Chrome veya Edge önerilir).

## Ücretsiz API'ler
| İş | Servis | Anahtar |
|---|---|---|
| Trendler | YouTube Data API v3 (`mostPopular`) | Gerekli, ücretsiz: console.cloud.google.com |
| Senaryo | Google Gemini (ücretsiz katman) | İsteğe bağlı: aistudio.google.com/apikey |
| Senaryo (yedek) | Pollinations.ai metin | Gerekmez |
| Görseller | Pollinations.ai (Flux) | Gerekmez |
| Ses | Tarayıcının kendi Türkçe sesi | Gerekmez |

Anahtarlar sadece senin tarayıcında (localStorage) saklanır.

## Video tarzları
- **Çizgi film · gündem**: YouTube'da o gün en hızlı yayılan magazin konusu, kod ile çizilen karakterlerle anlatılır.
- **3D adım adım yapım**: Bir vadide "dereye taş dizersen… baraj yaparsan… çark koyarsan…" diye ilerleyen 3D anlatım (three.js, tarayıcıda, ücretsiz). Konular `THEMES3D` listesinden seçilir.
- Otomasyon günleri sırayla değiştirir (bir gün çizgi film, bir gün 3D). Elle çalıştırırken `style` girişi ile seçilebilir.
- Otomasyonda video kare kare çizilip ffmpeg ile MP4 (H.264, 1080×1920, 30 fps) yapılır.

## Psikoloji tarzı (Düşünce Evi) — öğlen videosu
- Her gün 11:23'te bir psikoloji etkisini 2. tekil şahısla, duygusal ve içten anlatan 30-40 sn Shorts yapılır (kanca → etkinin adı → kısa bilimsel bilgi → rahatlatan bakış → duygusal kapanış → her seferinde farklı bir davet).
- Arka plan: `psiko.js` içindeki, tamamen kodla çizilen "çoğalan toplar" fizik simülasyonu. 8 şekil × 2 kural × 8 renk paleti; sistem son videolarda kullanılmayan çeşidi seçer.
- Altyazı: büyük, kelime kelime çıkan beyaz yazı; anahtar kelimeler sarı. Üstte kısa başlık. Ses: sakin erkek yapay zekâ sesi (Gemini TTS "Charon").
- Tekrar yok: işlenen konular (`auto/gecmis.json`) bir daha seçilmez; kullanılan her cümle `auto/cumleler.json` bankasına yazılır ve yeni senaryodaki her cümle bankanın tamamıyla karşılaştırılır. Aynı ya da çok benzer cümle varsa senaryo yeniden yazdırılır (en fazla 5 deneme).
- Kanalda elle yüklenmiş eski psikoloji videolarının konuları ve cümleleri de yasak listesindedir.
- Elle çalıştırma: Actions → Otomatik video → Run workflow → mode `make`, slot `ogle`, style `psiko`.

## Büyüme düzeni (günde 2 video)
- 07:07 (TR) **plan**: Viral radar (12 kategorinin trend listesi + son 48 saatin en çok izlenen Shorts'ları) taranır, trajedi/şiddet/siyaset gibi reklam dostu olmayan konular elenir, yapay zekâ en iyi konuyu ve bizim özgün açımızı seçer. Kanal raporu `auto/rapor.md` güncellenir.
- 11:23 (TR): **psikoloji (Düşünce Evi)** videosu. 17:41 (TR): **3D adım adım** (nasıl yapılır / nasıl çalışır). Sistem her seferinde YouTube'da son 30 günde en hızlı izlenen bu tarz Shorts'ları tarar ve tutma ihtimali en yüksek konuyu özgün olarak seçer: gökdelen, motor, roket, gemi, tünel, uçak, köprü, uzay… Yapay zekâ 3D sahneyi de kendisi tasarlar (uc2.js: 9 ortam, 60'a yakın parça tipi). Dere/köy konularında vadi sahnesi (uc.js) kullanılır.
- Sistem izlenmelere bakarak öğrenir: kancaları sırayla dener, sonra en iyi 3 kancayı ağırlıklı kullanır; bir tarz açıkça daha iyiyse iki saatte de o tarzı yapar.
- Telif: görüntü, müzik ve ses tamamen bizim tarafımızdan üretilir; senaryolarda gerçek kişi adı, marka, şarkı sözü ve başka videolardan cümle kullanılmaz.

## Videodan özgün animasyon
Sitedeki **🎬 Videodan özgün animasyon** bölümüne bir video yükle. Gemini videoyu izler, konusunu ve gerçek bilgilerini çıkarır. Sonra kendi cümleleriyle, yeni bir bakış açısıyla ve kendi 3D sahnesiyle yepyeni bir animasyon yazar. Orijinal videonun görüntüsü, sesi, müziği ve metni kullanılmaz. Anlatıcı kanalın sunucusudur (lib/sunucu.webp, karakter.js). Gemini API anahtarı gerekir (ücretsiz).


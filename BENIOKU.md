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

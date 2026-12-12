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

## Büyüme düzeni (günde 2 video)
- 07:07 (TR) **plan**: Viral radar (12 kategorinin trend listesi + son 48 saatin en çok izlenen Shorts'ları) taranır, trajedi/şiddet/siyaset gibi reklam dostu olmayan konular elenir, yapay zekâ en iyi konuyu ve bizim özgün açımızı seçer. Kanal raporu `auto/rapor.md` güncellenir.
- 11:23 ve 17:41 (TR): iki video da **3D adım adım** (nasıl yapılır / nasıl çalışır). Sistem her seferinde YouTube'da son 30 günde en hızlı izlenen bu tarz Shorts'ları tarar ve tutma ihtimali en yüksek konuyu özgün olarak seçer: gökdelen, motor, roket, gemi, tünel, uçak, köprü, uzay… Yapay zekâ 3D sahneyi de kendisi tasarlar (uc2.js: 9 ortam, 60'a yakın parça tipi). Dere/köy konularında vadi sahnesi (uc.js) kullanılır.
- Sistem izlenmelere bakarak öğrenir: kancaları sırayla dener, sonra en iyi 3 kancayı ağırlıklı kullanır; bir tarz açıkça daha iyiyse iki saatte de o tarzı yapar.
- Telif: görüntü, müzik ve ses tamamen bizim tarafımızdan üretilir; senaryolarda gerçek kişi adı, marka, şarkı sözü ve başka videolardan cümle kullanılmaz.

## Sunucu karakterler
- **Deniz** (`karakter.js`): mühendis; CC0 Quaternius modeli (`lib/deniz.glb`). Gökdelen, motor, roket gibi konularda köşede görünür.
- **Yaprak** (`kampci.js`): doğada yaşayan, sığınak yapan kampçı kız. Hiçbir hazır model ya da çizim kullanılmadan tamamen kodla (three.js temel şekilleriyle) oluşturuldu, telif riski yok: uzun dalgalı kızıl saç, lacivert ceket, beyaz gömlek, turuncu kravat, turkuaz ekose etek ve koyu tayt, dize kadar bağcıklı siyah bot; belinde halat ve alet çantası. Rahat duruşu "eller belde".
- Konu sığınak / kamp / çadır / kulübe / hayatta kalma içeriyorsa sunucu otomatik olarak Yaprak olur (`isKamp`); senaryo da ona göre orman ya da kar ortamı ve doğal malzemelerle yazılır.
- İkisi de aynı 8 hareketi yapar: bekle, el_salla, goster, dusun, sasir, basparmak, alkis, yuru.
- Önizleme: `kampci.html` (hareket düğmeleriyle).


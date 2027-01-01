# Gündem Animatör

YouTube'da viral olan videoları bulur, yapay zekâ ile kısa bir çizgi film senaryosu yazar,
her sahneyi çizdirir ve 9:16 dikey (Shorts) animasyon videosu olarak indirmeni sağlar.

## Çalıştırma
    cd viral-animasyon
    python3 -m http.server 8000
Sonra tarayıcıda http://localhost:8000 adresini aç (Chrome veya Edge önerilir).

## 🎬 Stüdyo: kendi gerçekçi animasyonun (studio.html)
Fikrini yaz → Gemini sahnelere böler (her sahnede aynı karakter tarifi) → her sahne gerçekçi çizilir → hareketlendirilir → Türkçe seslendirilir → müzik ve altyazıyla video olarak indirilir. Ana sayfadaki “🎬 Kendi gerçekçi animasyonunu yap” bağlantısından açılır.

| İş | Servis | Ücret |
|---|---|---|
| Gerçekçi görsel | FLUX.1 [schnell], Hugging Face Space (`black-forest-labs/FLUX.1-schnell`) | Ücretsiz (token ile kota artar) |
| Görsel yedek | gen.pollinations.ai (anahtar ile) | Günlük ücretsiz kredi |
| Gerçek AI video | Wan 2.2 ve LTX-Video (açık modeller), Hugging Face ZeroGPU Space'leri | Ücretsiz günlük GPU kotası |
| Sınırsız hareket | Sinema motoru: kamera hareketi, el kamerası, yağmur/kar/sis/ışık, film greni | Tarayıcıda, sınırsız |
| Seslendirme | Gemini TTS ya da mikrofonla kendi sesin | Ücretsiz |
| Müzik | Tarayıcıda üretilen telifsiz sinematik müzik | Ücretsiz |

- Space adları ⚙ ayarlardan değiştirilebilir; uygulama Space'in API'sini okuyup doğru uç noktayı ve parametreleri kendisi bulur.
- AI video kotası dolarsa sahne sinema motoruyla hareketlenir, video yine çıkar.
- Üretilen görsel, video ve sesler tarayıcıda (IndexedDB) saklanır; sayfa yenilense de kaybolmaz.

## ⛏ Evinin altını kazarsan: 3D kesit videoları (kazi.html)
Bahçeli bir evin altı önden kesilmiş toprak olarak görünür ve adım adım kazılır. Beş senaryo var: **yeraltı şehri** (kemerli odalar, kandiller, hava bacası, taş kapı), **gizli sığınak** (beton, çelik kapak, havalandırma, depo, jeneratör), **gizli havuz** (beton, fayans, su dolması, mavi ışıklar), **gizli kiler** (taş tonoz, raflar, kitaplığın arkasında gizli oda) ve **altın madeni** (kule, galeriler, çöküş, ahşap destekler, raylı vagon, kanarya, altın damarı). Tamamen tarayıcıda three.js ile çizilir; yapay zekâ kotası harcamaz. Ekranda kelime kelime büyük altyazı çıkar, ses efektleri ve müzik tarayıcıda üretilir, anlatım Gemini TTS ile **tek istekte** seslendirilip cümlelere bölünür. Senaryolar `kazi.js` içindeki `SENARYOLAR` listesinde tanımlıdır (oyuklar, eşyalar, adımlar, doğru bilgiler); yeni senaryo eklemek için bir nesne eklemek yeterli.

**Yapılar ve mekânlar (16 Aralık):** Yapılara **yeraltı serası** (pembe bitki lambaları, damla sulama) ve **gizli kütüphane** (iki katlı, mermer) eklendi; toplam 7 yapı. Aynı yapı 5 farklı **mekânda** oynayabilir: bahçeli ev, çöl (kerpiç ev, kum tepeleri, kaktüs), karlı dağ (kütük ev, çam, kardan adam), tropik ada (kazıklı kulübe, palmiye, deniz) ve orman (kütük kulübe, kamp ateşi). Mekânlar `kazi.js` içindeki `MEKANLAR` listesindedir; gökyüzü ve toprak rengi de mekâna göre değişir. **Tekrar kuralı:** son 4 günde yapılan yapı ve son 3 günde kullanılan mekân seçilmez. Gemini anlatımı seçilen mekâna göre yazar. Elle seçmek için `KAZI_SEN` ve `KAZI_MEKAN` ortam değişkenleri. Öğle videosunda da son 7 günde kullanılan inşaat şablonu seçilmez.

**Her sabah otomatik:** `otomatik.yml` her akşam ~21:17'de (TR) ertesi sabahın videosunu hazırlar (`node auto/run.mjs hazirla sabah`): sıradaki senaryoyu seçer (en uzun süredir kullanılmayan), Gemini yeni bir anlatım ve YouTube başlığı yazar, evin ve toprağın renkleri her gün değişir, video `auto/kazi.mjs` ile kare kare çizilir ve GitHub Release'te bekler. Sabah ~08:13'te (`make sabah`) YouTube'a yüklenir. Akşam hazırlanamadıysa sabah yapılıp yüklenir.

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

## Videodan özgün animasyon
Sitedeki **🎬 Videodan özgün animasyon** bölümüne bir video yükle. Gemini videoyu izler, konusunu ve gerçek bilgilerini çıkarır. Sonra kendi cümleleriyle, yeni bir bakış açısıyla ve kendi 3D sahnesiyle yepyeni bir animasyon yazar. Orijinal videonun görüntüsü, sesi, müziği ve metni kullanılmaz. Anlatıcı kanalın sunucusudur (lib/sunucu.webp, karakter.js). Gemini API anahtarı gerekir (ücretsiz).


## Akşam videosu: "Sıkıştır, çoğalsın" + iç ses anlatımı
Öğlen videosu hep inşaat/mühendislik (3D adım adım yapım). Akşam videosu her gün bir **sıkıştırma fizik videosu**: arenada tek top var, makine (makas / hidrolik pres / dişli çark) topu gerçekten sıkıştırınca çoğalır, sonunda arena patlar. Ekranda sayaç ya da başlık yok; Gemini her gün sırayla **duygusal** ya da **psikolojik** yeni bir anlatım yazar, kadın sesiyle okur, cümleler altyazı olur. Makine, arena şekli ve renk her gün değişir. Kod: `sim/sikistirma.js`, `auto/sim.mjs`. Deneme videoları için "Sıkıştırma önizleme" iş akışı (YouTube'a yüklemez). Eski akşam türlerine dönmek için depo değişkeni `AKSAM_3D=1`.

## İnşaat şablonları: kalite kuralları (yaşanan hatalardan)
Yeni şablon (`sablon.js`) eklerken veya değiştirirken her madde kontrol edilir, video karelerine bakılmadan kullanıcıya gönderilmez:
- **Mantıklı sıra:** Bir parça, onu taşıyan parçadan önce görünmez (kablolar kuleler bitmeden, tabliye askılar olmadan gelmez).
- **Her sahnede bir şey değişir:** Boş sahne yok. Yapı gözle görülür şekilde büyür (kuleler `yuksel`, tabliye `dus`).
- **Gerçekçi parçalar:** Kule su deposuna, vinç robota, kamyon başka bir şeye benzemez. Kablolar kalın ve görünür olur.
- **İş bitince araçlar gider:** Vinç ve duba son sahnede (kamyon geçerken) ortada kalmaz (`kaldir`).
- **Mekân mantıklı olur:** Köprü iki dağ arasındaki vadide, büyük derenin üstündedir (`vadi`). Dere ufka kadar uzanır, bir anda kesilmez. Su tepelerin içinden geçmez.
- **Kamera:** Kamera dağın veya yapının içine girmez, görüntüyü kapatan bir şey olmaz. Ölçek doğru olur: dev tepeler, küçük köprü gibi bir hata olmaz.
- **Yükleme:** Kullanıcı onayı kaldırdı (14 Aralık): videolar doğrudan yüklenir. Önizleme isteğe bağlıdır, repo değişkeni ONAY=1 yapılırsa açılır. Bu yüzden kalite kontrolü şablonda yapılır.

## Uzun tarih videoları: kalite kuralları (Fetih v1–v3 hatalarından)
Kullanıcı Fetih v3'ü onayladı (17 Aralık): yeni uzun videolar bu düzende yapılır. Her video yüklenmeden önce:
- **Yeşil titreme yok:** Çim zemini (`y: -0.08`) oda zeminleri (`0.03`) ve harita (`0.12`) altında kalır; kamera `near` 0.2; büyük zemin `PlaneGeometry` bölünmüş olur. Titreme taraması (64x36 gri, kare farkı) çalıştırılır.
- **Yer kaymaz:** Kamera sahne boyunca neredeyse sabit (`camAt`: oyunculu sahnede `m=0.12`), sadece hafif yaklaşma.
- **Karakterler canlı:** Kalabalık/ordu dolaşır ve yürür, ana karakterler konuşurken ağız oynatır, el kol hareketi yapar, vurguda zıplar. Hiçbir karakter heykel gibi durmaz.
- **Binalar gerçekçi:** Taş alt kat, sıvalı üst kat, ahşap kirişler, panjurlu pencereler, saçaklı çatı; saray ve odalar dönemine uygun eşyalı.
- **Kontrol:** Her bölümden 3 saniyelik kare şeritleri çıkarılıp bakılır (kamera sabit mi, karakterler hareketli mi).
- **Yükleme:** Gizli yüklenir, yayına alma ve eski sürümleri silme kullanıcıda (API izni sadece yükleme).

## İzlenme/etkileşim kuralları (17 Aralık analizinden)

- Akşam sıkıştırma/psikoloji (sim) videoları kaldırıldı: ortanca 267 izlenme, en düşük 4 video. Akşam artık 3D tür videosu (doğa, ne olur, kıyas, tarih; "duygu" yok). Gerekirse `AKSAM_SIM=1` ile geri açılır.
- Tekrar yasak: öğlen yapısı 10 gün içinde tekrar etmez; kazı senaryosu 6 gün içinde tekrar etmez, aynı senaryo+mekân hiç tekrar etmez; akşam konusu/başlığı son 60 günün başlıklarına benziyorsa değiştirilir.
- Her açıklama yorum sorusuyla başlar ve abone çağrısı içerir (uzun videolarda `bilgi.json` → `soru`).
- Yabancı izleyici: Shorts başlık ve açıklaması yüklemede en, es, pt, hi, id, ar, de, ru dillerine çevrilip `localizations` olarak eklenir (ses ve ekrandaki Türkçe altyazı aynı kalır). `CEVIRI_OFF=1` ile kapanır; YouTube reddederse çevirisiz yüklenir.

## 🚗 Ehliyet Soruları (ehliyet/)
Ücretsiz ehliyet sınavı hazırlık sayfası: 23 çıkmış MEB sınavı (2016–2018, 1148 soru), 50 soruluk deneme, konu testleri, trafik işaretleri, gösterge soruları, yanlışlarım ve kaydettiklerim. `ehliyet/index.html` doğrudan tarayıcıda açılır. `cikmis.js` ve `gorsel/` MEB ÖDSGM kitapçıklarından çıkarıldı; `alistirma.js` (100 soru), `cizim.js` (37 resimli soru, çizimler SVG) ve `alistirma2.js` (kısa soru tarzı) özgün, açıklamalı alıştırma sorularıdır. 2018 sonrası için MEB yalnızca e-Sınavda kullanılan soruların bir kısmını kendi ekranında yayımlar; `esinav.js` bu 3 setin bağlantısını ve resmî cevap anahtarını tutar (uygulamada cevap kâğıdı ve puanlama vardır).

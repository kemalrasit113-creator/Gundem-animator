---
name: youtube-buyume
description: Kanalın izlenme, abone ve para kazanma (YouTube Partner Programı) planı. Yeni video konusu seçerken, video formatını değiştirirken, yükleme ayarı yaparken veya izlenme analizi yaparken önce bunu oku.
---

# YouTube büyüme ve para kazanma kuralları

## Hedef (YPP)
- 1.000 abone + (12 ayda 4.000 saat uzun video izlenmesi VEYA 90 günde 10 milyon Shorts izlenmesi).
- Shorts günde ~2.000 izlenme alıyor: 10M Shorts yolu gerçekçi değil. **Ana yol: uzun tarih videoları + Shorts'tan abone.**
- 4.000 saat ≈ 12 dk'lık videoda ortalama 5 dk izlenmeyle ~48.000 uzun video izlenmesi.

## Kesin kurallar
1. Uzun videolar **herkese açık** yüklenir (gizli video izlenme saati saymaz). Her uzun videoda: `kapak.jpg` (auto/kapak.py, iki yüz + 2 satır büyük yazı), `soru`, 8 dil `localizations`, bölümler.
2. Tekrar KESİN yasak (kullanıcı kuralı): paylaşılmış bir videonun konusu, başlığı veya görsel tekniği bir daha kullanılmaz. Konu/başlık benzerliği tüm geçmişe bakar (run.mjs `benzer()`); öğlen inşaat yapısı ve sabah kazı senaryosu, hepsi bir kez kullanılmadan asla tekrar seçilmez (hepsi bitince yeni şablon/senaryo ekle, rapor.md uyarır); kazı senaryo+mekân hiç tekrar edilmez; akşam top-sıkıştırma (sim) kapalı. Uzun videolarda aynı tarih konusu ikinci kez yapılmaz (yeniden yükleme sadece gizli→açık düzeltmesi içindir).
3. Akşam psikoloji/sıkıştırma (sim) videosu yok (veri: ortanca 267 izlenme). Akşam: 3D tür (doğa, ne olur, kıyas, tarih).
4. Her video yorum sorusuyla biter; açıklama soruyla başlar, abone çağrısı içerir.
5. Telif: sadece kendi çizimimiz, kendi ürettiğimiz müzik/efekt, Gemini TTS sesi. Başkasının videosu, görseli, müziği, marka/karakteri YOK. `containsSyntheticMedia: true`.
6. YouTube kuralları: yanıltıcı başlık yok (başlıktaki iddia videoda olmalı), tarihte "kaynaklara göre/rivayet" dili, şiddet ve kan gösterilmez, çocuklara yönelik işaretlenmez.

## Konu seçimi (uzun video)
- Türkiye'de en çok aranan tarih konuları: savaş/fetih, padişah, "okulda anlatılmayan" detay. Başlık kalıbı: "<Olay> <yıl>: Okulda Anlatılmayan İnanılmaz Detaylar".
- Yapılanlar: Fetih 1453, Malazgirt 1071 (ova, hilal taktiği), Preveze 1538 (kadırgalar), Çanakkale 18 Mart 1915 (Nusret, mayın hattı, boğaz, sualtı). Sıradaki: Kanuni'nin Viyana kuşatması (yağmur, çamur, kale), Osman Bey ve kuruluş, Kurtuluş Savaşı/Sakarya, Mohaç 1526. Görsel tekrar yasağı: bir önceki videonun ana sahnesi/taktiği (ör. ovada hilal taktiği, kadırga güvertesi, mayın döşeme/boğaz) bir sonrakinde ana görsel olmaz; Mohaç'ta Malazgirt'ten farklı bir anlatı ekseni (top arabaları, bataklık, Tuna köprüsü) seç.
- 2–3 günde bir uzun video. TTS ancak günün 3 Short'u yüklendikten sonra.

## Ölçüm
- `auto/gecmis.json` views/likes: tür bazında ortanca izlenme haftada bir karşılaştırılır; en kötü tür bırakılır, en iyi tür artırılır.
- Beğeni oranı hedefi ≥ %2; altındaysa kanca (ilk cümle) ve kapanış sorusu değiştirilir.

## 21 Aralık izleyici analizi (vidIQ, 8-21 Aralık)
- Videolar ~1000 izlenmede takılıyor: izleyenlerin yalnızca %35-45'i kaydırmadan kalıyor (engagedViews/views), ortalama izlenme oranı %35-55. En iyi video (%73 izlenme oranı, %61 kalma) 4.469 izlendi.
- Yapılanlar: 3D videolarda açılış artık BİTMİŞ yapıyı gösterir (sonuç önce kancası), sonra sıfırdan kurulur; siyah açılış karesi kaldırıldı; adım cümleleri 5-8 kelime (video ~25 sn hedef).
- Bir sonraki ölçümde (3-4 gün sonra) bu üç değişikliğin kalma oranına etkisine bak; düşük kalırsa kanca metnini ve ilk 2 saniyenin hareketini değiştir.

## YPP eşiği değişiyor (23 Aralık kontrolü)
- 1 Şubat 2027'den itibaren yeni başvuru: 1.000 abone + 365 günde 8.000 saat izlenme ya da 90 günde 20 milyon Shorts izlenmesi. 31 Ocak 2027'ye kadar eski eşik geçerli: 4.000 saat ya da 10 milyon Shorts izlenmesi.
- Kanal (24 Eylül-22 Aralık): Shorts 37.925 izlenme, uzun video yaklaşık 6 saat izlenme süresi, 861 abone. 31 Ocak'a kadar eşiğe yetişmek gerçekçi değil.
- Strateji: Shorts tek başına 20 milyona yetişemez. İzlenme saatini uzun videolar getirir, bu yüzden uzun videoların izlenme süresi ve sıklığı öncelikli.

## 23 Aralık viral araştırması (vidIQ)
- Sabah kazı formatının İngilizce karşılığı dünyada patlıyor: "How a Hole in Your Yard Becomes a Bank Vault" (415 bin), "...a Reptile Zoo" (214 bin, 3,5 bin aboneli kanal), "How a Creek in Your Backyard Becomes a Secret Hideout" (1,4 milyon). Ortak nokta: DÖNÜŞÜM başlığı ve ~1 dk süre. Kazı başlıkları artık bu kalıpta.
- Türkçe Shorts'ta en hızlı yükselenler: komedi skeçleri, çocuk/aile anları, futbol, animasyonlu dini kıssalar (1 bin aboneli kanal 10 milyon), Roblox hikâyeleri. Kanalın nişine en yakın olanı animasyonlu tarih/kıssa hikâyesi.
- En büyük kaldıraç: İngilizce. Aynı videoların İngilizce sürümü ayrı bir kanalda (dilleri aynı kanalda karıştırmak algoritmayı bozar). Bunun için kullanıcının ikinci kanal açıp yetki vermesi gerekir.
- YouTube "inauthentic content" kuralı (Temmuz 2026 açıklaması): yapay zekâ serbest, ama şablonla seri üretilmiş, birbirinin neredeyse aynısı videolar kanal düzeyinde para kazanmadan çıkarılır. Her videoda farklı konu, farklı anlatım, gerçek bilgi şart. Gerçekçi (insan/olay sanılabilecek) yapay görüntülerde "değiştirilmiş içerik" etiketi işaretlenir; çizgi/3D animasyonda gerekmez.

## 23 Aralık kanal denetimi (vidIQ audit)
- Kimlik karmaşası: kanal adı "DÜŞÜNCE EVİ" ve eski videolar psikoloji/motivasyon; YouTube kanalı hâlâ o nişte sınıflandırıyor, ama yüklemeler 3D yapım/kazı. Algoritma doğru izleyiciyi bulamıyor, abonelik oranı ~0 (1.000 izlenmede 0-1 abone). Çözüm: kanal adı/açıklaması/banner 3D yapım-kazı nişine göre değişmeli (upload yetkisiyle yapılamaz, kullanıcı Studio'dan yapar) ve psikoloji (sim) videoları bu kimliği bulandırıyor (son sim: 90 izlenme, 0,2x).
- Tutma eğrisi (gökdelen): %10'da %98, %25'te %41, %50'de %24. Kayıp 5.-12. saniyede, kancadan hemen sonra. 2.-3. adımlarda merak boşluğu kuralı anlatım istemlerine eklendi.
- Trafik: Shorts akışı %96. Arama %2,5. İzleyici: 25-44 yaş %56, 13-17 %21.
- En iyi örnek: "Çöl Evinin Altına Gizli Sera" %73 izlenme oranı, 40 sn ortalama. Kazı formatı kanalın en güçlü formatı.

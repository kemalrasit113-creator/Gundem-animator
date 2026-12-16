# YouTube işleri: tüm sohbetlerin birleşik özeti (16 Aralık 2026)

Bu dosya YouTube'a video üretme/yükleme ile ilgili bütün sohbetleri tek yerde toplar.
Bundan sonra YouTube işleri için tek sohbet olarak **"Sohbetleri birleştirme"** kullanılabilir.

## Birleştirilen sohbetler
| Sohbet | Tarih | Ne yapıldı | Durum |
|---|---|---|---|
| **YouTube viral events animation app** | 10–16 Ara | Ana proje: Gündem Animatör sitesi, GitHub otomasyonu, günde 3 video, inşaat şablonları (köprü, baraj, rüzgâr türbini, fener, eğik köprü, petrol platformu, güneş kulesi, gökdelen…) | Aktif, zamanlanmış görevleri var |
| **Ücretsiz animasyon uygulaması** | 13–16 Ara | Sabah 3D kesit ("Evinin altını kazarsan") videolarının yükleme kontrolü; GitHub zamanlayıcı çalışmazsa yüklemeyi elle başlatma | Aktif, sabah 08:47 kontrolü var |
| **Yeni proje** | 13 Ara | Düşünce Evi kanalı için psikoloji videosu + "sıkıştır, çoğalsın" top mekaniği; 37 sn sesli önizleme | Fikir ana sistemde yeniden yapıldı (`sim/sikistirma.js`, her akşam 17:41); bu dal (`ccr-484079a2-q491s7`) eski kopya, gerekmiyor |
| **Karakter oluşturma** | 12–13 Ara | "Yaprak" kampçı karakteri denemesi; beğenilmedi, VRoid Studio (.vrm) önerildi | Arşivlendi; `ccr-cd09e0da-fumxq9` dalı GitHub'da kaldı (elle silinebilir) |

YouTube dışı sohbetler birleştirilmedi: Kitap analizi/sesli kanun okuma, "50 yazmış ne yazalım", Bilgisayar oyunu.

## Otomatik video sistemi (GitHub Actions: `otomatik.yml`)
| Saat (TR) | İş |
|---|---|
| 07:07 | Plan: viral radar taranır, konu seçilir, `auto/rapor.md` güncellenir |
| 08:13 | Sabah: akşamdan hazırlanan 3D kesit videosu yüklenir |
| 11:23 | Öğle: 3D adım adım inşaat videosu (`sablon.js` şablonları) |
| 17:41 | Akşam: sıkıştırma fizik videosu + duygusal/psikolojik anlatım (kadın sesi) |
| 21:17 | Ertesi sabahın 3D kesit videosu hazırlanır (yüklenmez, bekler) |

- 14 Aralık'tan beri **onay yok**: videolar doğrudan yüklenir. Önizleme için repo değişkeni `ONAY=1`.
- Kalite kuralları `BENIOKU.md` → "İnşaat şablonları: kalite kuralları".

## Kanal durumu (`auto/rapor.md`, 16 Ara)
- Abone **855 / 1.000** (%85,5) · 90 günlük Shorts izlenmesi ~4.740 / 10M
- En iyi tarz: 3D adım adım (ort. 675 izlenme). Sıkıştırma: 294, 3D kesit: 484.
- En çok izlenenler: Dereden Elektriğe (1.541), Asma Köprü Nasıl İnşa Edilir? (491), Evinin Altına Yeraltı Şehri (484)
- Son yüklenen: "Evinin Altına Gizli Havuz" https://youtube.com/shorts/cZ8t7hzgdBo

## Zamanlanmış görevler (YouTube ile ilgili)
| Görev | Saat | Bağlı olduğu sohbet |
|---|---|---|
| Her gün yeni inşaat şablonu | 16:17 TR | YouTube viral events animation app |
| Sabah videosu yükleme kontrolü | 10:13 TR | YouTube viral events animation app |
| Sabah videosu yükleme kontrolü (tekrar) | 08:47 TR | Ücretsiz animasyon uygulaması |
| Öğlen videosu yükleme kontrolü | 13:53 TR | YouTube viral events animation app |
| Akşam videosu yükleme kontrolü | 20:07 TR | YouTube viral events animation app |

Not: Sabah kontrolü iki ayrı sohbette iki kez çalışıyor (08:47 ve 10:13). Üç kontrol görevi eski klasör yolunu (`/home/user/viral-animasyon`) kullanıyor.

## Kapatılan görevler (16 Ara)
- "Nasıl İcat Edersin?" videoları (11, 16, 21 Ara) ve 27 Ara plan hatırlatması: bağlı oldukları eski sohbet silindiği için hiç çalışmadı; kapatıldı. vidIQ kredisi 2, 28 Aralık'ta 2.000'e yenileniyor.

## Açık konular
- `auto/plan-ogle.json`: yerel testin yazdığı değişiklik, bilerek gönderilmedi.
- Güneş santrali şablonu "deneme" durumunda: test videosu onaylanınca otomatiğe girer.
- 28 Aralık'ta vidIQ kredisi 2.000'e yenileniyor.

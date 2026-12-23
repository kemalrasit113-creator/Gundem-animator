---
name: 3d-shorts-teknikleri
description: YouTube'da milyonlarca izlenen 3D animasyon Shorts'larının teknikleri (vidIQ araştırması, 23 Aralık 2026). Yeni 3D şablon, kazı senaryosu, sim/döngü videosu tasarlarken, video süresi, kanca, başlık veya kamera kararı verirken önce bunu oku.
---

# Viral 3D Shorts teknikleri

Kaynak: vidIQ outliers, son 3 ay, en çok izlenen 3D Shorts (3D animation, 3D explainer/cutaway, satisfying Blender). Sadece fikir ve teknik alınır; görüntü, karakter, isim kopyalanmaz.

## Kanıtlanmış 4 tür
| Tür | Örnek (izlenme, kanal abonesi) | Süre | Bizdeki karşılığı |
|---|---|---|---|
| Kesit "nasıl çalışır" | Rüzgâr türbini 5,7M (9K abone); 2 zamanlı motor 708K (648 abone); hidroelektrik baraj 341K (275 abone); Zack D. Films gizli kitaplık kapısı 4,1M | 9-17 sn (Zack D. ~30 sn) | Öğle 3D yapı videoları |
| Dönüşüm hikâyesi | "How a Hole in Your Yard Becomes a Bank Vault" 415K; "...Reptile Zoo" 214K (3,5K abone); "Creek Becomes a Secret Hideout" 1,4M | 60-75 sn | Sabah kazı |
| Mükemmel döngü (satisfying) | Grid Loops dönen küp katmanları 6,7M ve 2,2M; Ask Tofu altıgen katmanlar 1M; "Tiles That Keep Splitting" 426K (1,8K abone) | 5-8 sn | Henüz yok (akşam sim yerine aday) |
| Yumuşak/sert test | "0% vs 100% Soft Capsule vs Gears" 29K | ~26 sn | Akşam top sıkıştırma; tür zayıf, tavanı düşük |

Karakter/oyun 3D'si (Roblox, Spiderman, Sakura School) en çok izlenen ama telif ve marka riski var: YAPMA.

## Kurallar
1. **Süre türe göre:** Mekanizma/yapı videosu ne kadar kısaysa o kadar iyi (hedef 15-30 sn). Bizim öğle videolarımız 35-53 sn ve izleyicinin yarısı ilk dörtte birde gidiyor. Dönüşüm hikâyesi ~1 dk kalabilir, çünkü her adım yeni bir şey gösteriyor.
2. **İlk kare sonucu gösterir:** Bitmiş yapı/iç mekân ya da hareket hâlindeki mekanizma ilk karede. Siyah veya boş açılış yok. (Uygulandı.)
3. **Kesit görünümü:** İçini göster (cutaway). Dışarıdan bakan sabit kamera yerine kesit ve yakın plan, parçalar renkle ayrılmış.
4. **Her 2-3 saniyede görsel değişim:** Yeni parça, yeni renk, kamera hareketi. Durağan an = kaydırma.
5. **Döngü:** Son kare ilk kareye bağlanırsa izleyici farkında olmadan tekrar izler; izlenme oranı %100'ü geçer ve algoritma videoyu iter. Döngü videolarında anlatım yok, sadece ritmik ses.
6. **Başlık kalıpları:** "How X Works 🤔" / "X Nasıl Çalışır?"; "How a [sıradan şey] Becomes [şaşırtıcı şey]" / "… Nasıl …'e Dönüşür?"; "Wait for the ending/last shape" yalnızca gerçekten sürpriz varsa.
7. **Emoji:** Başlıkta tek emoji (🤔 😳 ⚙️ 🏗️) yaygın; abartma.
8. **Seri ama farklı:** Viral kanallar aynı formatı her gün farklı nesneyle üretiyor. Bu YouTube'un "özgün olmayan içerik" sınırına yakın: her videoda konu, renk, kamera ve anlatım gerçekten farklı olmalı (kullanıcının tekrar yasağı da bunu istiyor).
9. **Küçük kanal da patlar:** 275-3.500 aboneli kanallar yüz binler alıyor; abone sayısı engel değil, ilk saniye ve tekrar izlenme belirleyici.

## Uygulananlar (23 Aralık)
- Öğle 3D: şablon adımları en fazla 6'ya birleştiriliyor (kaldırma/hareket içermeyen ardışık adımlar), anlatım 4-7 kelime, ses 1.18x hızlı. Test: köprü 30,8 sn (önceden 35-53 sn).
- Döngü formatı: `dongu/` (dongu.js motor, secenek.js şekil/renk/hareket listeleri), `auto/dongu.mjs` kaydedici, run.mjs `dongu` yuvası, her akşam ~20:53 (TR) 4. video. 7-8 sn, anlatımsız, son kare = ilk kare, ses de döngüsel.
- Döngü tekrar kuralı: şekil son 2 döngüden, renk son 4'ten farklı; şekil+renk+yön üçlüsü asla tekrar edilmez (5x8x3 = 120 kombinasyon). Bitince secenek.js'e yeni şekil/renk ekle.

## Sıradaki
- 25 Aralık ölçümü: döngü ve kısa öğle videolarının izlenme oranını eskilerle kıyasla.
- Mekanizma kesitleri (motor, saat, kilit, türbin) öğle şablonlarına ek tür olarak.

## Örnek analiz: konuşmasız "gündelik kahraman" Reel'i (Instagram DfHqbrotHC5, 46 sn)
- Yapı: 0-3 sn kanca (rögar kapağını tam zamanında kapatır) → 11 adet 2-4 sn'lik mini şaka, hepsi aynı yürüyüş ritminde → 42-46 sn ödül (ünlü kulübün kapısından geçer), sert kesme.
- Görsel: elle çizilmiş 2D, suluboya arka plan, gri şehir + sıcak vurgular (sarı taksi, kırmızı halı); yazı/altyazı yok.
- Karakter: uzun ince, gözlüklü, trençkotlu; elinde kahve + şemsiye, hiç acele etmez, kahveyi hiç dökmez. Yan karakterler abartılı şekiller.
- Ses: lo-fi ritim yürüyüş temposunu belirler, her şaka bir efekt sesine oturur; konuşma yok → dil engeli yok, dünya çapında izlenir.
- Neden tutuyor: tahmin edilebilir ritim + her vuruşta yeni sürpriz → "sıradaki ne?" merakı.
- Bizim için: aynı TEKNİK (ritmik şaka dizisi, konuşmasız, tek motif nesne) özgün karakter ve nesneyle yapılır; karakter tasarımı, şemsiye motifi ve şakalar KOPYALANMAZ.

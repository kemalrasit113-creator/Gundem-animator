// Gündem Animatör — elle tasarlanmış 3D inşaat şablonları.
// Yapay zekâ sahneyi uydurmaz: parçaların yeri, boyu ve kurulum sırası burada doğru olarak tanımlı.
// Yapay zekâ yalnızca anlatımı yazar (her adım için bir cümle). Birim metre, y yukarı, "poz" parçanın alt ortası.

const rng = seed => { let s = (Math.abs(Math.floor(seed)) % 2147483646) + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const r1 = x => Math.round(x * 10) / 10;

export const SABLON = {
  donme_dolap: {
    ad: 'Dev dönme dolap',
    konu: 'Şehrin ortasına dev bir dönme dolap nasıl kurulur: beton temeller, A şeklinde çelik ayaklar, tonlarca ağırlıktaki mil, dilim dilim kurulan çark, kabinler ve ilk tur',
    yap(seed = 1) {
      const r = rng(seed * 5309);
      const D = 80 + Math.round(r() * 2) * 20, R = D / 2, W = Math.round(D * .12), n = 24 + Math.round(r() * 2) * 4, P = [];
      const cr = Math.min(R * Math.PI / n * .55, W * .45), ch = cr * 2.4, PL = 2, hy = PL + R + ch * 1.4, top = Math.round(hy + R + 2); // uc2 'cark' ile aynı ölçü
      const k = (id, tip, poz, boy, malzeme, ek = {}) => { P.push({ id, tip, poz: poz.map(r1), boy: boy.map(r1), malzeme, ...ek }); return id; };
      // çevre: cadde ve uzak binalar (kadraja ve ölçeğe girmez)
      k('cevre_cadde', 'yol', [0, 0, 70], [600, .3, 14], 'beton');
      [[-150, -120, 26, 44], [-95, -140, 22, 30], [-30, -150, 30, 58], [40, -145, 24, 36], [105, -135, 28, 50], [160, -110, 22, 32], [-170, 20, 24, 40], [175, 30, 26, 46]]
        .forEach(([x, z, w0, hh], i) => k(`cevre_bina_${i + 1}`, 'bina', [x, 0, z], [w0, hh, w0], 'boya', { renk: ['#d8d2c6', '#c9cfd6', '#e3d5c0', '#bfc6c9'][i % 4] }));
      const saha = k('saha', 'zemin', [0, .02, 0], [D + 50, .1, 90], 'toprak', { renk: '#7a6248' });
      const kamyon = [k('kamyon_1', 'kamyon', [R + 18, 0, 30], [10, 4, 3.2], 'boya', { renk: '#e0a020' }), k('kamyon_2', 'kamyon', [-R - 14, 0, -28], [10, 4, 3.2], 'boya', { renk: '#d8d8d8' })];
      const isci = [k('isci_1', 'insan', [10, 0, 26], [1, 1.8, 1], 'boya', { renk: '#f2a516' }), k('isci_2', 'insan', [13, 0, 24], [1, 1.8, 1], 'boya', { renk: '#f2a516' }), k('isci_3', 'insan', [-12, 0, 27], [1, 1.8, 1], 'boya', { renk: '#f2a516' })];
      const L = R * .55, Z0 = W * 1.7, Z1 = W * 1.05, ust = hy - 1;
      const temel = [], ayak = [], capraz = [];
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        temel.push(k(`temel_${temel.length + 1}`, 'kutu', [sx * L, 0, sz * Z0], [9, 3, 9], 'beton', { renk: '#a9a499' }));
        ayak.push(k(`ayak_${ayak.length + 1}`, 'kablo', [sx * L, 2.5, sz * Z0], [1, 2.6, 1], 'boya', { son: [sx * 1.2, ust, sz * Z1], renk: '#ecebe6' }));
      }
      const yk = .42, lx = L + (1.2 - L) * yk, lz = Z0 + (Z1 - Z0) * yk, by = 2.5 + (ust - 2.5) * yk;
      for (const sz of [-1, 1]) capraz.push(k(`yatay_${capraz.length + 1}`, 'kablo', [-lx, by, sz * lz], [1, 1.7, 1], 'boya', { son: [lx, by, sz * lz], renk: '#ecebe6' }));
      for (const sx of [-1, 1]) capraz.push(k(`baglanti_${capraz.length + 1}`, 'kablo', [sx * lx, by, -lz], [1, 1.7, 1], 'boya', { son: [sx * lx, by, lz], renk: '#ecebe6' }));
      const vinc = k('vinc', 'vinc', [-R - 22, 0, -Z0 - 16], [R + 40, hy + 34, 4], 'celik', { renk: '#e2b23a' });
      const mil = k('mil', 'silindir', [0, hy, -Z1 - 2], [R * .07, Z1 * 2 + 4, R * .07], 'celik', { renk: '#8a939c', don: [90, 0, 0] });
      const cark = k('cark', 'cark', [0, PL, 0], [D, D, W], 'boya', { renk: '#f1f1ee', kabin: n, sadece: 'iskelet', giris: 'ciz' });
      const kabin = k('kabinler', 'cark', [0, PL, 0], [D, D, W], 'boya', { kabin: n, sadece: 'kabin', giris: 'ciz' });
      const platform = k('binis_platformu', 'kutu', [0, 0, 0], [cr * 9, PL, W * 1.5], 'beton', { renk: '#c9c4b8' });
      const merdiven = k('merdiven', 'merdiven', [0, 0, W * .75 + 2], [6, PL, 4], 'beton', { renk: '#b9b4aa', don: [0, 180, 0] });
      const gise = k('gise', 'bina', [R * .8, 0, 26], [12, 6, 8], 'boya', { renk: '#e8d8b8' });
      const plaza = k('plaza', 'zemin', [0, .03, 0], [D + 40, .1, 80], 'beton', { renk: '#b9b4aa' });
      const agac = []; for (const [x, z] of [[-R, 32], [-R * .5, 34], [R * .3, 34], [-R - 10, -20], [R + 10, -20], [R + 12, 12]]) agac.push(k(`agac_${agac.length + 1}`, 'agac', [x, 0, z], [5, 9, 5], 'bitki'));
      const lamba = []; for (const [x, z] of [[-18, 24], [18, 24], [-R * .9, 0], [R * .9, -8]]) lamba.push(k(`lamba_${lamba.length + 1}`, 'lamba', [x, 0, z], [1, 7, 1], 'metal'));
      const insan = []; for (let i = 0; i < 7; i++) insan.push(k(`ziyaretci_${i + 1}`, 'insan', [4 + i * 1.6, 0, W * .75 + 8 + (i % 2) * .8], [1, 1.75, 1], 'boya', { renk: ['#3a87c8', '#d64541', '#4caf7a', '#f2b134', '#9b59b6', '#2c3e50', '#ef7d32'][i] }));
      const tur = Math.round(Math.PI * D / .26 / 60);
      const adim = [
        { ekle: [saha, ...kamyon, ...isci], kamera: 'genis', odak: '*', etiket: 'ŞANTİYE', karakter: 'dusun', icerik: `şehrin ortasında ${D} metrelik bir dönme dolap için geniş bir saha hazırlanır`, varsayilan: `Şehrin ortasına ${D} metrelik çark nasıl kurulur? Önce saha hazırlanır.` },
        { ekle: [...temel], kamera: 'alcak', odak: '*', etiket: 'TEMEL', karakter: 'goster', icerik: 'ayakların basacağı dört noktaya derin ve kalın beton temeller dökülür', varsayilan: 'Ayakların basacağı dört noktaya kalın beton temeller dökülür.' },
        { ekle: [vinc, ...ayak], kamera: 'yan', odak: '*', etiket: 'AYAKLAR', karakter: 'goster', icerik: 'dev vinçle çelik ayaklar A harfi gibi birbirine yaslanarak dikilir', varsayilan: 'Çelik ayaklar A harfi gibi birbirine yaslanarak dikilir.' },
        { ekle: [...capraz, mil], kamera: 'yan', odak: '*', etiket: `${Math.round(hy)} M`, karakter: 'sasir', icerik: `ayaklar çaprazlarla bağlanır, tonlarca ağırlıktaki mil ${Math.round(hy)} metre yüksekliğe kaldırılır`, varsayilan: `Tonlarca ağırlıktaki mil ${Math.round(hy)} metreye kaldırılır.` },
        { ekle: [cark], kamera: 'yan', odak: '*', etiket: 'ÇARK', karakter: 'goster', icerik: 'çark milin etrafında dilim dilim kurulur, jantlar çelik kollarla göbeğe bağlanır', varsayilan: 'Çark milin etrafında dilim dilim, bir bisiklet tekerleği gibi kurulur.' },
        { ekle: [kabin], kamera: 'alcak', odak: '*', etiket: `${n} KABİN`, karakter: 'sasir', icerik: `${n} kabin tek tek jantlara asılır, her biri dönerken dik kalacak şekilde serbest sallanır`, varsayilan: `${n} kabin tek tek asılır; dönerken hep dik kalırlar.` },
        { ekle: [plaza, platform, merdiven, gise, ...agac, ...lamba], kaldir: [vinc, saha, ...kamyon, ...isci], kamera: 'genis', odak: '*', etiket: 'PLATFORM', karakter: 'goster', icerik: 'vinç sökülür, altına biniş platformu, gişe ve ağaçlı bir meydan yapılır', varsayilan: 'Vinç sökülür; biniş platformu, gişe ve meydan yapılır.' },
        { hareket: [{ id: cark, tip: 'don', eksen: 'z', hiz: .035 }, { id: kabin, tip: 'don', eksen: 'z', hiz: .035 }], kamera: 'yan', odak: '*', etiket: 'İLK TUR', karakter: 'dusun', icerik: `motorlar çalışır ve çark ilk kez döner, gerçek hızında bir tur yaklaşık ${tur} dakika sürer`, varsayilan: `Motorlar çalışır, çark ilk kez döner; bir tur ${tur} dakika sürer.` },
        { ekle: [...insan], kamera: 'yan', odak: '*', etiket: `${top} M`, karakter: 'basparmak', zaman: 'gece', isik: true, icerik: `gece ışıklar yanar, ziyaretçiler ${top} metre yükseklikten şehri izler`, varsayilan: `Gece ışıklar yanar, şehir ${top} metreden izlenir.` }
      ];
      return {
        ortam: 'sehir', parcalar: P, adim,
        olcu: { cap: D, yukseklik: top, kabin: n, tur_dk: tur },
        varsayilan: { title: 'Dev Dönme Dolap', hook: `${D} metrelik çark havada nasıl durur?`, outro: 'Sence en zor adım hangisiydi?', yt_title: 'Dev Dönme Dolap Adım Adım Nasıl Kurulur?', yt_desc: `Temelden ilk tura, ${D} metre çaplı ve ${n} kabinli bir dönme dolabın yapımı. Hangi adım seni şaşırttı?`, hashtags: ['#shorts', '#dönmedolap', '#mühendislik', '#inşaat', '#nasılyapılır', '#lunapark'] }
      };
    }
  },
  kopru: {
    ad: 'Asma köprü',
    konu: 'Dev bir asma köprü sıfırdan nasıl inşa edilir: kazıklar, kuleler, ankrajlar, ana kablolar, askı halatları ve tabliye',
    yap(seed = 1) {
      const r = rng(seed * 7919);
      const a = 100 + Math.round(r() * 4) * 10;          // kule ile orta arası (ana açıklık = 2a)
      const H = Math.round(a * .9 + 12);                  // kule yüksekliği
      const D = 24;                                       // tabliye üst kotu
      const A = Math.round(a * 1.9);                      // ankraj bloklarının merkezi
      const zL = 14, zC = 10.5, dw = 21;                  // kule ayakları / kablo düzlemi / tabliye genişliği
      const Hm = Math.round((H + 8) / 2), ortam = 'kirsal';
      const beton = '#b8b3a8', celik = '#7d858e', P = [];
      const k = (id, tip, poz, boy, malzeme, ek = {}) => { P.push({ id, tip, poz: poz.map(r1), boy: boy.map(r1), malzeme, ...ek }); return id; };
      const kablo = (id, p, q) => k(id, 'kablo', p, [1, .9, 1], 'celik', { son: q.map(r1), renk: '#3a3f46' });

      k('nehir', 'su', [0, -2.5, 0], [2 * (a + 34), 2.8, 2000], 'su'); // iki dağ arasındaki vadiden ufka kadar akan büyük dere
      const kazik = [], kesson = [], altAyak = [], ustAyak = [], kiris = [];
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) kazik.push(k(`kazik_${sx < 0 ? 'sol' : 'sag'}_${sz < 0 ? 'on' : 'arka'}`, 'silindir', [sx * a, -4, sz * zL], [7, 8, 7], 'beton', { renk: '#9c978d' }));
        kesson.push(k(`temel_${sx < 0 ? 'sol' : 'sag'}`, 'kutu', [sx * a, 4, 0], [16, 4, 2 * zL + 12], 'beton', { renk: beton }));
        for (const sz of [-1, 1]) {
          const ad = `${sx < 0 ? 'sol' : 'sag'}_${sz < 0 ? 'on' : 'arka'}`;
          altAyak.push(k(`kule_alt_${ad}`, 'kutu', [sx * a, 8, sz * zL], [6, Hm - 8, 6], 'beton', { renk: beton, giris: 'yuksel' }));
          ustAyak.push(k(`kule_ust_${ad}`, 'kutu', [sx * a, Hm, sz * zL], [5.4, H - Hm, 5.4], 'beton', { renk: beton, giris: 'yuksel' }));
        }
        kiris.push(k(`kiris_alt_${sx < 0 ? 'sol' : 'sag'}`, 'kutu', [sx * a, D - 7, 0], [7, 4, 2 * zL + 6], 'beton', { renk: beton }));
        kiris.push(k(`kiris_ust_${sx < 0 ? 'sol' : 'sag'}`, 'kutu', [sx * a, H - 6, 0], [7, 6, 2 * zL + 6], 'beton', { renk: beton }));
      }
      const vinc = k('vinc', 'vinc', [-a, 8, 0], [44, H + 14, 6], 'celik', { renk: '#e2b23a' });
      const ankraj = [k('ankraj_sol', 'kutu', [-A, 0, 0], [34, 16, 2 * zL + 20], 'beton', { renk: '#a9a499' }), k('ankraj_sag', 'kutu', [A, 0, 0], [34, 16, 2 * zL + 20], 'beton', { renk: '#a9a499' })];
      const isci = [k('isci_1', 'insan', [-A - 24, 0, 22], [1, 1.8, 1], 'boya', { renk: '#f2a516' }), k('isci_2', 'insan', [-A - 27, 0, 18], [1, 1.8, 1], 'boya', { renk: '#f2a516' })];

      // ana kablo: kule tepeleri arasında parabol (6 parça), yan açıklıklarda ankraja iner
      const yk = x => D + 8 + (H - 1 - (D + 8)) * (x / a) ** 2, kab = [];
      for (const sz of [-1, 1]) {
        const z = sz * zC, t = sz < 0 ? 'on' : 'arka';
        kab.push(kablo(`yan_kablo_sol_${t}`, [-A + 12, 15, z], [-a, H - 1, z]));
        for (let i = 0; i < 6; i++) { const x0 = -a + i * a / 3, x1 = x0 + a / 3; kab.push(kablo(`ana_kablo_${t}_${i + 1}`, [x0, yk(x0), z], [x1, yk(x1), z])); }
        kab.push(kablo(`yan_kablo_sag_${t}`, [a, H - 1, z], [A - 12, 15, z]));
      }
      const aski = [];
      for (const sz of [-1, 1]) for (const f of [-2, -1, 0, 1, 2]) { const x = f * a / 3; aski.push(kablo(`aski_${sz < 0 ? 'on' : 'arka'}_${f + 3}`, [x, yk(x), sz * zC], [x, D, sz * (dw / 2)])); }

      // tabliye: önce ana açıklık (6 parça, vinçle iner), sonra yan açıklıklar
      const ortaT = [], yanT = [];
      for (let i = 0; i < 6; i++) { const L = 2 * a / 6; ortaT.push(k(`tabliye_orta_${i + 1}`, 'kutu', [-a + L * (i + .5), D - 3, 0], [L - .4, 3, dw], 'celik', { renk: celik, giris: 'dus' })); }
      for (const sx of [-1, 1]) { const x0 = a + 3.5, x1 = A - 17, L = (x1 - x0) / 2; for (let i = 0; i < 2; i++) yanT.push(k(`tabliye_${sx < 0 ? 'sol' : 'sag'}_${i + 1}`, 'kutu', [sx * (x0 + L * (i + .5)), D - 3, 0], [L - .4, 3, dw], 'celik', { renk: celik, giris: 'dus' })); }
      const duba = k('duba', 'gemi', [0, -2.2, 46], [42, 7, 14], 'celik', { renk: '#c9472f' });
      const yol = k('asfalt', 'yol', [0, D, 0], [2 * A - 34, .3, dw - 4], 'beton');
      const lamba = []; for (const x of [-a * .5, a * .5]) for (const sz of [-1, 1]) lamba.push(k(`lamba_${lamba.length + 1}`, 'lamba', [x, D + .3, sz * (dw / 2 - 1)], [1, 9, 1], 'metal'));
      const kamyon = k('kamyon', 'kamyon', [-A + 22, D + .3, -3], [10, 4, 3.2], 'boya', { renk: '#d8d4cc' });

      const uzun = 2 * A - 34, adim = [
        { ekle: [...kazik, ...kesson], kamera: 'alcak', odak: 'temel_sol', etiket: 'TEMEL', karakter: 'goster', icerik: 'nehrin iki yanına dev beton kazıklar çakılır, üstlerine temel (kesson) dökülür', varsayilan: 'Önce nehrin iki yanına dev kazıklar çakar, üstüne temel dökersin.' },
        { ekle: [...altAyak, vinc], kamera: 'yan', odak: '*', etiket: `${Hm} M`, karakter: 'goster', icerik: `temelin üstünde dört kule ayağı kalıpla ${Hm} metreye yükselir, yanında kule vinci çalışır`, varsayilan: `Temelin üstünde kule ayakları ${Hm} metreye yükselir.` },
        { ekle: [...ustAyak, ...kiris], kamera: 'genis', odak: '*', etiket: `${H} M`, karakter: 'sasir', icerik: `kuleler ${H} metreye ulaşır, ayaklar enine kirişlerle birbirine bağlanır`, varsayilan: `Ama kuleler tek başına sallanır, kirişlerle birbirine bağlanır.` },
        { ekle: [...ankraj, ...isci], kamera: 'alcak', odak: 'ankraj_sol', etiket: 'ANKRAJ', karakter: 'dusun', icerik: 'iki kıyıya kabloları tutacak devasa beton ankraj blokları dökülür', varsayilan: 'Kabloları tutmak için kıyılara dev beton bloklar dökersin.' },
        { ekle: kab, kamera: 'genis', odak: '*', etiket: 'ANA KABLO', karakter: 'goster', icerik: 'ana kablolar ankrajdan kule tepelerine ve karşı kıyıya çekilir, binlerce çelik telden örülür', varsayilan: 'Binlerce çelik telden ana kablolar kulelerin tepesinden geçirilir.' },
        { ekle: aski, kamera: 'alcak', odak: '*', etiket: 'ASKI HALATI', karakter: 'goster', icerik: 'ana kablodan aşağı askı halatları sarkıtılır, tabliyeyi bunlar taşıyacak', varsayilan: 'Fakat yolu ne tutacak? Ana kablodan askı halatları sarkıtılır.' },
        { ekle: [duba, ...ortaT], kamera: 'genis', odak: '*', etiket: 'TABLİYE', karakter: 'goster', icerik: 'tabliye parçaları dubayla getirilip vinçle tek tek kaldırılır ve askılara asılır, köprü ortadan uzar', varsayilan: 'Tabliye parçaları dubayla gelir, vinçle tek tek askılara asılır.' },
        { ekle: [...yanT, yol], kaldir: [vinc, duba], kamera: 'dron', odak: '*', etiket: `${uzun} M`, karakter: 'sasir', icerik: `yan açıklıklar da tamamlanır, köprü ${uzun} metreyle iki kıyıyı birleştirir, asfalt dökülür`, varsayilan: `Yan parçalar da takılınca ${uzun} metrelik köprü iki kıyıyı birleştirir.` },
        { ekle: [...lamba, kamyon], hareket: [{ id: kamyon, tip: 'git', hedef: [A - 22, D + .3, -3] }], kamera: 'dron', odak: kamyon, etiket: 'TEST', karakter: 'basparmak', zaman: 'aksam', isik: true, icerik: 'lambalar yanar, ilk ağır kamyon geçerek köprüyü test eder', varsayilan: 'Lambalar yanar ve ilk kamyon geçer: köprü yükü taşıyor.' }
      ];
      return {
        ortam, parcalar: P, adim,
        vadi: { bant: A + 30, yuk: Math.round(H * 1.8), nehir: a + 34 },          // köprü iki dağın arasındaki vadide
        olcu: { acik: 2 * a, kule: H, uzun, tabliye: D },
        varsayilan: { title: 'Dev Asma Köprü', hook: `${uzun} metrelik boşluğu nasıl geçersin?`, outro: 'Sence en zor adım hangisiydi?', yt_title: 'Dev Asma Köprü Adım Adım Nasıl Yapılır?', yt_desc: `Kazıklardan kablolara, ${uzun} metrelik bir asma köprünün yapımı. Hangi adım seni şaşırttı?`, hashtags: ['#shorts', '#köprü', '#mühendislik', '#inşaat', '#asmaköprü', '#nasılyapılır'] }
      };
    }
  },
  baraj: {
    ad: 'Baraj',
    konu: 'İki dağ arasındaki nehre dev bir beton baraj nasıl yapılır: nehri yana çevirme, kuru temel, katman katman beton gövde, dolusavak, cebri boru, santral ve gölün dolması',
    yap(seed = 1) {
      const r = rng(seed * 104729);
      const H = 80 + Math.round(r() * 2) * 10;            // gövde yüksekliği
      const bant = 110, nh = 34;                           // vadi tabanının yarı genişliği / nehrin yarı genişliği
      const W = 2 * (bant + 100);                          // gövde boyu: uçlar dağ yamaçlarına gömülür
      const z0 = 6, Lk = 4, ortam = 'kirsal'; // karda her yer bembeyaz kalıyor, detay kayboluyor
      const beton = '#c9c4b8', P = [];
      const k = (id, tip, poz, boy, malzeme, ek = {}) => { P.push({ id, tip, poz: poz.map(r1), boy: boy.map(r1), malzeme, ...ek }); return id; };

      // nehir üç parça: yukarı (memba), baraj yeri (kurutulacak), aşağı (mansap)
      k('nehir_memba', 'su', [0, -2.5, 80 + 1000], [2 * nh, 2.8, 2000], 'su');
      const orta = k('nehir_orta', 'su', [0, -2.5, -5], [2 * nh, 2.8, 170], 'su');
      k('nehir_mansap', 'su', [0, -2.5, -90 - 1000], [2 * nh, 2.8, 2000], 'su');

      // 1) derivasyon: iki dev boru nehri sol kıyıdan geçirir, toprak seddeler (batardo) baraj yerini kapatır
      const boru = [k('derivasyon_1', 'boru', [-nh - 14, 0, -5], [176, 8, 8], 'beton', { don: [0, 90, 0], renk: '#8f8a80' }),
                    k('derivasyon_2', 'boru', [-nh - 25, 0, -5], [176, 8, 8], 'beton', { don: [0, 90, 0], renk: '#8f8a80' })];
      const batardo = [k('batardo_memba', 'kutu', [0, 0, 72], [2 * nh + 30, 9, 12], 'toprak', { renk: '#8a6a48', giris: 'yuksel' }),
                       k('batardo_mansap', 'kutu', [0, 0, -82], [2 * nh + 30, 7, 12], 'toprak', { renk: '#8a6a48', giris: 'yuksel' })];
      // 2) kuru tabanda temel + makineler
      const temel = k('temel', 'kutu', [0, -3, z0 - 34], [W, 5, 76], 'beton', { renk: '#a9a499' });
      const kamyon = [k('kamyon_1', 'kamyon', [-20, 2, -40], [10, 4, 3.2], 'boya', { renk: '#e0a020' }), k('kamyon_2', 'kamyon', [25, 2, -55], [10, 4, 3.2], 'boya', { renk: '#e0a020' })];
      const vinc = [k('vinc_sol', 'vinc', [-60, 2, -75], [70, H + 30, 6], 'celik', { renk: '#e2b23a' }), k('vinc_sag', 'vinc', [60, 2, 35], [70, H + 30, 6], 'celik', { renk: '#e2b23a' })];
      const isci = [k('isci_1', 'insan', [-8, 2, -50], [1, 1.8, 1], 'boya', { renk: '#f2a516' }), k('isci_2', 'insan', [-5, 2, -52], [1, 1.8, 1], 'boya', { renk: '#f2a516' })];
      // 3-4) gövde: katman katman, aşağıda kalın (ağırlık barajı), yukarıda ince; memba yüzü dik
      const kat = [];
      for (let i = 0; i < Lk; i++) { const y = i * H / Lk, th = 64 - i * 15; kat.push(k(`govde_${i + 1}`, 'kutu', [0, y, z0 - th / 2], [W, H / Lk, th], 'beton', { renk: i % 2 ? '#c2bdb1' : beton, giris: 'yuksel' })); }
      const kret = k('kret_yol', 'yol', [0, H, z0 - 9], [W - 20, .4, 12], 'beton');
      // 5) dolusavak: ortada kapaklar
      const kapak = []; for (const x of [-18, 0, 18]) kapak.push(k(`kapak_${kapak.length + 1}`, 'kutu', [x, H, z0 - 2], [12, 7, 3], 'celik', { renk: '#5d6670' }));
      // 6) cebri borular + santral binası (mansap tarafında)
      const sx = nh + 34, cebri = [];
      for (const dx of [-8, 8]) cebri.push(k(`cebri_boru_${dx < 0 ? 1 : 2}`, 'kablo', [sx + dx, H * .6, z0 - 34], [1, 3.4, 1], 'celik', { son: [sx + dx, 8, -95].map(r1), renk: '#4b5560' }));
      const santral = k('santral', 'bina', [sx, 0, -110], [44, 20, 30], 'beton', { renk: '#d8d2c6' });
      // 8) göl dolar
      const gol = k('baraj_golu', 'su', [0, 0, z0 + 2 + 1000], [W, H - 10, 2000], 'su', { giris: 'yuksel' });
      const geriAkis = k('nehir_mansap_yeni', 'su', [0, -2.5, -74], [2 * nh, 2.8, 34], 'su');
      const savak = []; for (let i = 0; i < Lk; i++) { const th = 64 - i * 15; savak.push(k(`savak_suyu_${i + 1}`, 'su', [0, (i + 1) * H / Lk + .2, z0 - th + 6], [44, 1.4, 12], 'su')); }
      // 9) enerji: direkler ve hat
      const direk = [k('direk_1', 'direk', [sx + 18, 0, -165], [1, 16, 1], 'metal'), k('direk_2', 'direk', [sx + 18, 0, -235], [1, 16, 1], 'metal')];
      const hat = [k('hat_1', 'kablo', [sx + 10, 20, -110], [1, .3, 1], 'celik', { son: [sx + 18, 15.5, -165], renk: '#222' }), k('hat_2', 'kablo', [sx + 18, 15.5, -165], [1, .3, 1], 'celik', { son: [sx + 18, 15.5, -235], renk: '#222' })];
      const lamba = []; for (const x of [-60, -20, 20, 60]) lamba.push(k(`lamba_${lamba.length + 1}`, 'lamba', [x, H + .4, z0 - 3.5], [1, 7, 1], 'metal'));

      const hacim = Math.round(W * H * 38 / 1e4) * 1e4, adim = [
        { ekle: [...boru, ...batardo], kaldir: [orta], kamera: 'genis', odak: '*', etiket: 'DERİVASYON', karakter: 'dusun', icerik: 'nehir dev borularla yana çevrilir, toprak seddelerle baraj yeri kurutulur', varsayilan: 'Önce nehri dev borularla yana çevirip baraj yerini kurutursun.' },
        { ekle: [temel, ...kamyon, ...isci], kamera: 'alcak', odak: 'temel', etiket: 'TEMEL', karakter: 'goster', icerik: 'kuru nehir tabanında kayaya oturan beton temel dökülür, kamyonlar beton taşır', varsayilan: 'Kuruyan tabanda sağlam kayaya beton temel dökülür.' },
        { ekle: [...vinc, kat[0], kat[1]], kamera: 'genis', odak: '*', etiket: `${Math.round(H / 2)} M`, karakter: 'goster', icerik: 'vinçlerle beton katman katman dökülür, gövde aşağıda çok kalın başlar', varsayilan: 'Beton katman katman dökülür, gövde altta çok kalındır.' },
        { ekle: [kat[2], kat[3], kret], kamera: 'yan', odak: '*', etiket: `${H} M`, karakter: 'sasir', icerik: `gövde ${H} metreye yükselir ve iki yandaki dağ yamaçlarına gömülür`, varsayilan: `Gövde ${H} metreye çıkar, uçları dağların içine gömülür.` },
        { ekle: kapak, kamera: 'alcak', odak: '*', etiket: 'DOLUSAVAK', karakter: 'dusun', icerik: 'tepeye taşkın suyunu güvenle geçirecek dolusavak kapakları takılır', varsayilan: 'Ama sel gelirse? Fazla su dolusavak kapaklarından geçer.' },
        { ekle: [...cebri, santral], kamera: 'genis', odak: '*', etiket: 'SANTRAL', karakter: 'goster', icerik: 'gövdeden aşağıdaki santrale dev cebri borular iner, suyun gücü türbinleri çevirecek', varsayilan: 'Dev cebri borular suyu aşağıdaki santralin türbinlerine indirir.' },
        { ekle: [], kaldir: [...vinc, ...kamyon, ...isci, ...boru, ...batardo], kamera: 'dron', odak: '*', etiket: 'HAZIR', karakter: 'goster', icerik: 'iş bitince vinçler sökülür, derivasyon boruları ve seddeler kaldırılır', varsayilan: 'İş bitince vinçler sökülür, geçici borular ve seddeler kaldırılır.' },
        { ekle: [gol, geriAkis, ...savak], kamera: 'genis', odak: '*', etiket: `${(hacim / 1e6).toFixed(1)} MİLYON M³`, karakter: 'sasir', icerik: 'nehir gövdenin arkasında birikir, vadi milyonlarca metreküp suyla dolar ve göl oluşur', varsayilan: 'Nehir gövdenin arkasında birikir ve vadi koca bir göle dönüşür.' },
        { ekle: [...direk, ...hat, ...lamba], kamera: 'alcak', odak: 'santral', etiket: 'ELEKTRİK', karakter: 'basparmak', zaman: 'aksam', isik: true, icerik: 'türbinler döner, santral ve baraj ışıkları yanar, elektrik hatlarla şehre gider', varsayilan: 'Türbinler döner, ışıklar yanar ve elektrik şehre akar.' }
      ];
      return {
        ortam, parcalar: P, adim,
        vadi: { bant, yuk: 260, nehir: nh, yon: -1 },          // kamera hep mansap (aşağı) tarafında: göl barajın arkasında görünsün
        olcu: { yukseklik: H, uzunluk: W, taban_kalinligi: 64, kret_kalinligi: 19 },
        varsayilan: { title: 'Dev Beton Baraj', hook: 'Bir nehri nasıl durdurursun?', outro: 'Sence en zor adım hangisiydi?', yt_title: 'Dev Baraj Adım Adım Nasıl Yapılır?', yt_desc: `Nehri yana çevirmekten gölün dolmasına, ${H} metrelik bir barajın yapımı. Hangi adım seni şaşırttı?`, hashtags: ['#shorts', '#baraj', '#mühendislik', '#inşaat', '#nasılyapılır', '#enerji'] }
      };
    }
  },
  gokdelen: {
    ad: 'Gökdelen',
    konu: 'Şehrin ortasında dev bir gökdelen sıfırdan nasıl yükselir: kazıklar, radye temel, beton çekirdek, çelik kolonlar, kat döşemeleri ve cam cephe',
    yap(seed = 1) {
      const r = rng(seed * 6007);
      const N = 40 + Math.round(r() * 4) * 5, fh = 4, H = N * fh;    // kat sayısı / kat yüksekliği / bina yüksekliği
      const w = 36, h2 = w / 2, P = [];
      const k = (id, tip, poz, boy, malzeme, ek = {}) => { P.push({ id, tip, poz: poz.map(r1), boy: boy.map(r1), malzeme, ...ek }); return id; };
      // çevre: cadde ve komşu binalar (baştan beri orada, şehir hissi verir)
      k('cevre_cadde', 'yol', [0, 0, -46], [420, .3, 14], 'beton');
      [[-80, -95, 22, 38], [-40, -100, 18, 26], [45, -98, 24, 48], [95, -92, 20, 30], [-95, 10, 24, 56], [-90, 60, 20, 34], [95, 15, 22, 44], [90, 70, 26, 28], [-30, 90, 30, 40], [35, 95, 24, 62]]
        .forEach(([x, z, w0, hh], i) => k(`cevre_bina_${i + 1}`, 'bina', [x, 0, z], [w0, hh, w0], 'boya', { renk: ['#d8d2c6', '#c9cfd6', '#e3d5c0', '#bfc6c9'][i % 4] }));
      const kazik = []; for (const x of [-15, -5, 5, 15]) for (const z of [-15, -5, 5, 15]) kazik.push(k(`kazik_${kazik.length + 1}`, 'silindir', [x, 0, z], [1.6, 2.2, 1.6], 'beton', { renk: '#8f8a80', giris: 'yuksel' }));
      const saha = k('temel_cukuru', 'zemin', [0, .02, 0], [56, .1, 56], 'toprak', { renk: '#6b5238' });
      const kamyon = [k('kamyon_1', 'kamyon', [-40, 0, 22], [10, 4, 3.2], 'boya', { renk: '#e0a020' }), k('kamyon_2', 'kamyon', [38, 0, -26], [10, 4, 3.2], 'boya', { renk: '#e0a020' })];
      const isci = [k('isci_1', 'insan', [-22, 0, 24], [1, 1.8, 1], 'boya', { renk: '#f2a516' }), k('isci_2', 'insan', [-24, 0, 21], [1, 1.8, 1], 'boya', { renk: '#f2a516' })];
      const radye = k('radye_temel', 'kutu', [0, 0, 0], [w + 8, 3, w + 8], 'beton', { renk: '#a9a499' });
      const cekirdek = k('beton_cekirdek', 'kutu', [0, 3, 0], [13, H - 3, 13], 'beton', { renk: '#bdb8ad', giris: 'yuksel' });
      const vinc = k('kule_vinc', 'vinc', [h2 + 7, 3, 0], [50, H + 22, 6], 'celik', { renk: '#e2b23a' });
      // çelik kolonlar (alt yarı / üst yarı) ve her 5 katta bir döşeme
      const Hy = Math.round(N / 2) * fh, kolA = [], kolU = [], dosA = [], dosU = [];
      const kp = [[-h2 + 1, -h2 + 1], [0, -h2 + 1], [h2 - 1, -h2 + 1], [h2 - 1, 0], [h2 - 1, h2 - 1], [0, h2 - 1], [-h2 + 1, h2 - 1], [-h2 + 1, 0]];
      kp.forEach(([x, z], i) => { kolA.push(k(`kolon_alt_${i + 1}`, 'kutu', [x, 3, z], [1.2, Hy - 3, 1.2], 'celik', { renk: '#6f7780', giris: 'yuksel' })); kolU.push(k(`kolon_ust_${i + 1}`, 'kutu', [x, Hy, z], [1.1, H - Hy, 1.1], 'celik', { renk: '#6f7780', giris: 'yuksel' })); });
      for (let f = 5; f <= N; f += 5) { const y = f * fh - .5; (y < Hy ? dosA : dosU).push(k(`doseme_${f}`, 'kutu', [0, y, 0], [w, .5, w], 'beton', { renk: '#c9c4b8', giris: 'dus' })); }
      const cephe = k('cam_cephe', 'gokdelen', [0, 3, 0], [w + .4, H - 3, w + .4], 'cam', { renk: '#5c86a8', giris: 'yuksel' });
      const anten = k('anten', 'silindir', [0, H + 3, 0], [1.2, 24, 1.2], 'metal', { renk: '#d7dde3', giris: 'yuksel' });
      const plaza = k('plaza', 'zemin', [0, .03, 0], [70, .1, 70], 'beton', { renk: '#b9b4aa' });
      const agac = []; for (const [x, z] of [[-30, -30], [30, -30], [-30, 30], [30, 30], [0, -32], [-32, 0]]) agac.push(k(`agac_${agac.length + 1}`, 'agac', [x, 0, z], [5, 9, 5], 'bitki'));
      const lamba = []; for (const [x, z] of [[-24, -33], [24, -33], [-33, 24], [33, 24]]) lamba.push(k(`lamba_${lamba.length + 1}`, 'lamba', [x, 0, z], [1, 7, 1], 'metal'));
      const araba = k('araba', 'araba', [-70, 0, -42], [4.3, 1.5, 1.9], 'boya', { renk: '#c0392b' });
      const adim = [
        { ekle: [saha, ...kazik, ...kamyon, ...isci], kamera: 'alcak', odak: '*', etiket: 'KAZIK', karakter: 'goster', icerik: 'arsada temel çukuru açılır, zemine onlarca metre derinliğe beton kazıklar çakılır', varsayilan: 'Önce zemine onlarca metre derinliğe beton kazıklar çakılır.' },
        { ekle: [radye], kamera: 'genis', odak: '*', etiket: 'RADYE TEMEL', karakter: 'goster', icerik: 'kazıkların üstüne binayı taşıyacak kalın tek parça beton radye temel dökülür', varsayilan: 'Kazıkların üstüne tek parça dev bir beton temel dökülür.' },
        { ekle: [vinc, cekirdek], kamera: 'yan', odak: '*', etiket: 'ÇEKİRDEK', karakter: 'sasir', icerik: `kule vinçle beton çekirdek ${H} metreye yükselir, asansörler ve merdivenler bunun içinde olacak`, varsayilan: 'Önce ortada asansörlerin geçeceği beton çekirdek yükselir.' },
        { ekle: [...kolA, ...dosA], kamera: 'genis', odak: '*', etiket: `${Math.round(N / 2)}. KAT`, karakter: 'goster', icerik: 'çekirdeğin etrafına çelik kolonlar dikilir, kat döşemeleri birer birer yerleşir', varsayilan: 'Etrafına çelik kolonlar dikilir, katlar birer birer yerleşir.' },
        { ekle: [...kolU, ...dosU], kamera: 'genis', odak: '*', etiket: `${H} M`, karakter: 'sasir', icerik: `katlar ${N}. kata, ${H} metreye ulaşır, rüzgârı çekirdek ve kolonlar birlikte karşılar`, varsayilan: `Katlar ${N}. kata çıkar, rüzgârı çekirdek ve kolonlar karşılar.` },
        { ekle: [cephe], kamera: 'alcak', odak: '*', etiket: 'CAM CEPHE', karakter: 'goster', icerik: 'dışı aşağıdan yukarıya cam panellerle kaplanır, bina parlamaya başlar', varsayilan: 'Dış yüzey aşağıdan yukarıya cam panellerle kaplanır.' },
        { ekle: [anten], kaldir: [vinc, ...kamyon, ...isci, saha], kamera: 'dron', odak: '*', etiket: `${H + 24} M`, karakter: 'goster', icerik: 'tepeye anten takılır, iş bitince kule vinç parça parça sökülür', varsayilan: 'Tepeye anten takılır, vinç parça parça sökülüp indirilir.' },
        { ekle: [plaza, ...agac, ...lamba], kamera: 'alcak', odak: 'plaza', etiket: 'MEYDAN', karakter: 'goster', icerik: 'binanın önüne ağaçlı bir meydan ve aydınlatma yapılır', varsayilan: 'Binanın önüne ağaçlı, aydınlatmalı bir meydan yapılır.' },
        { ekle: [araba], hareket: [{ id: araba, tip: 'git', hedef: [70, 0, -42] }], kamera: 'genis', odak: '*', etiket: 'HAZIR', karakter: 'basparmak', zaman: 'gece', isik: true, icerik: 'gece olur, binlerce pencerenin ışığı yanar, gökdelen şehrin yeni simgesi olur', varsayilan: 'Gece ışıklar yanar ve gökdelen şehrin yeni simgesi olur.' }
      ];
      return {
        ortam: 'sehir', parcalar: P, adim,
        olcu: { kat: N, yukseklik: H, anten_dahil: H + 24, taban: w },
        varsayilan: { title: 'Dev Gökdelen', hook: `${H} metrelik bina nasıl ayakta durur?`, outro: 'Sence en zor adım hangisiydi?', yt_title: 'Gökdelen Adım Adım Nasıl Yapılır?', yt_desc: `Kazıklardan cam cepheye, ${N} katlı bir gökdelenin yapımı. Hangi adım seni şaşırttı?`, hashtags: ['#shorts', '#gökdelen', '#mühendislik', '#inşaat', '#nasılyapılır', '#mimari'] }
      };
    }
  },
  ruzgar: {
    ad: 'Rüzgâr santrali',
    konu: 'Tepelere dev rüzgâr türbinleri nasıl kurulur: yol ve temel, kule parçaları, kanatların gelişi, göbeğe takılması ve elektriğin şebekeye verilmesi',
    yap(seed = 1) {
      const r = rng(seed * 3571);
      const H = 80 + Math.round(r() * 2) * 10, X = [-90, 0, 90], P = [];
      const k = (id, tip, poz, boy, malzeme, ek = {}) => { P.push({ id, tip, poz: poz.map(r1), boy: boy.map(r1), malzeme, ...ek }); return id; };
      const yol = k('servis_yolu', 'zemin', [0, .03, 22], [240, .1, 7], 'toprak', { renk: '#9b8466' });
      const temel = X.map((x, i) => k(`temel_${i + 1}`, 'silindir', [x, 0, 0], [20, 2.5, 20], 'beton', { renk: '#a9a499' }));
      const dd = [6.4, 5.2, 4.1], kule = X.map((x, i) => dd.map((d, j) => k(`kule_${i + 1}_${j + 1}`, 'silindir', [x, 2.5 + j * (H - 2.5) / 3, 0], [d, (H - 2.5) / 3, d], 'celik', { renk: '#eef0f1', giris: 'yuksel' })));
      const vinc = k('vinc', 'vinc', [X[0] + 22, 0, -6], [40, H + 25, 5], 'celik', { renk: '#e2b23a' });
      const kamyon = k('kamyon', 'kamyon', [-200, 0, 22], [14, 4, 3.2], 'boya', { renk: '#d8d4cc' });
      const L = Math.round(H * .45), kanat = [0, 1, 2].map(i => k(`yerdeki_kanat_${i + 1}`, 'kutu', [X[0] - 4, .3 + i * .9, 12 + i * 1.2], [L, .7, 3], 'boya', { renk: '#f4f5f6' }));
      const gondol = k('gondol', 'kutu', [X[0] + 12, 0, 10], [H * .12, H * .05, H * .06], 'boya', { renk: '#f4f5f6' });
      const turbin = X.map((x, i) => k(`turbin_${i + 1}`, 'turbin', [x, 0, 0], [H * .9, H, H * .9], 'boya', { giris: 'belir' }));
      const trafo = k('trafo', 'kutu', [140, 0, 30], [12, 6, 8], 'metal', { renk: '#7d858e' });
      const direk = [k('direk_1', 'direk', [160, 0, 40], [1, 14, 1], 'metal'), k('direk_2', 'direk', [200, 0, 60], [1, 14, 1], 'metal'), k('direk_3', 'direk', [240, 0, 80], [1, 14, 1], 'metal')];
      const hat = [k('hat_1', 'kablo', [146, 6, 30], [1, .3, 1], 'celik', { son: [160, 13.5, 40], renk: '#222' }), k('hat_2', 'kablo', [160, 13.5, 40], [1, .3, 1], 'celik', { son: [200, 13.5, 60], renk: '#222' }), k('hat_3', 'kablo', [200, 13.5, 60], [1, .3, 1], 'celik', { son: [240, 13.5, 80], renk: '#222' })];
      const isci = [k('isci_1', 'insan', [X[0] - 14, 0, 16], [1, 1.8, 1], 'boya', { renk: '#f2a516' }), k('isci_2', 'insan', [X[0] - 17, 0, 14], [1, 1.8, 1], 'boya', { renk: '#f2a516' })];
      const lamba = X.map((x, i) => k(`ikaz_lambasi_${i + 1}`, 'kure', [x, H + H * .03, -H * .02], [1.4, 1.4, 1.4], 'boya', { renk: '#ff2b2b', giris: 'belir' }));
      const adim = [
        { ekle: [yol, temel[0], ...isci], kamera: 'alcak', odak: 'temel_1', etiket: 'TEMEL', karakter: 'goster', icerik: 'tepeye servis yolu açılır, türbinin altına yüzlerce ton betonla dev yuvarlak temel dökülür', varsayilan: 'Önce tepeye yol açılır, dev yuvarlak bir temel dökülür.' },
        { ekle: [vinc, ...kule[0]], kamera: 'yan', odak: '*', etiket: `${H} M`, karakter: 'sasir', icerik: `dev vinç çelik kule parçalarını üst üste koyar, kule ${H} metreye yükselir`, varsayilan: `Vinç çelik kule parçalarını üst üste koyar, kule ${H} metreye çıkar.` },
        { ekle: [kamyon, ...kanat, gondol], hareket: [{ id: kamyon, tip: 'git', hedef: [X[0] - 30, 0, 22] }], kamera: 'alcak', odak: 'yerdeki_kanat_1', etiket: `${L} M KANAT`, karakter: 'dusun', icerik: `${L} metrelik kanatlar ve gondol özel kamyonlarla tepeye getirilir`, varsayilan: `Ama ${L} metrelik kanatlar tepeye nasıl çıkar? Özel kamyonlarla gelir.` },
        { ekle: [turbin[0]], kaldir: [...kanat, gondol], kamera: 'genis', odak: 'turbin_1', etiket: 'GÖBEK', karakter: 'goster', icerik: 'gondol kulenin tepesine kaldırılır, kanatlar göbeğe takılır ve türbin dönmeye başlar', varsayilan: 'Gondol tepeye çıkar, kanatlar takılır ve türbin dönmeye başlar.' },
        { ekle: [temel[1], temel[2], ...kule[1], ...kule[2]], kamera: 'genis', odak: '*', etiket: 'KULE 2-3', karakter: 'goster', icerik: 'aynı işlem yan tepelerde tekrarlanır, yeni kuleler yükselir', varsayilan: 'Aynı işlem yan tepelerde tekrarlanır, yeni kuleler yükselir.' },
        { ekle: [turbin[1], turbin[2]], kamera: 'dron', odak: '*', etiket: 'RÜZGÂR', karakter: 'sasir', icerik: 'tüm kanatlar takılır, rüzgâr esince üç türbin birden döner', varsayilan: 'Tüm kanatlar takılır, rüzgâr esince türbinler birlikte döner.' },
        { ekle: [trafo, ...direk, ...hat], kaldir: [vinc, kamyon, ...isci], kamera: 'genis', odak: '*', etiket: 'ŞEBEKE', karakter: 'goster', icerik: 'trafo merkezi kurulur, elektrik direklerle şehre taşınır, vinç ve kamyonlar gider', varsayilan: 'Trafo kurulur, elektrik direklerle şehre doğru yola çıkar.' },
        { ekle: [...lamba], kamera: 'alcak', odak: 'turbin_2', etiket: 'ELEKTRİK', karakter: 'basparmak', zaman: 'aksam', isik: true, icerik: 'akşam olur, kırmızı uçak ikaz lambaları yanar, türbinler binlerce eve elektrik verir', varsayilan: 'Akşam ikaz lambaları yanar, türbinler binlerce eve elektrik verir.' }
      ];
      return {
        ortam: 'kirsal', parcalar: P, adim,
        olcu: { kule: H, kanat: L, turbin_sayisi: 3 },
        varsayilan: { title: 'Dev Rüzgâr Türbini', hook: `${L} metrelik kanat oraya nasıl çıkar?`, outro: 'Sence en zor adım hangisiydi?', yt_title: 'Dev Rüzgâr Türbini Adım Adım Nasıl Kurulur?', yt_desc: `Temelden kanatlara, ${H} metrelik rüzgâr türbinlerinin kurulumu. Hangi adım seni şaşırttı?`, hashtags: ['#shorts', '#rüzgârtürbini', '#enerji', '#mühendislik', '#nasılyapılır', '#yenilenebilirenerji'] }
      };
    }
  },
  viyaduk: {
    ad: 'Tren viyadüğü',
    konu: 'İki dağ arasındaki derin vadiden tren geçirmek için dev bir demiryolu viyadüğü nasıl yapılır: ayaklar, tünel ağızları, itmeli tabliye, raylar ve ilk tren',
    yap(seed = 1) {
      const r = rng(seed * 2711);
      const bant = 34, yuk = 320, rampa = 360, nh = 26, D = 80 + Math.round(r() * 2) * 10, P = [];   // dar ve derin vadi: ayaklar yamaçlarda farklı boylarda
      const k = (id, tip, poz, boy, malzeme, ek = {}) => { P.push({ id, tip, poz: poz.map(r1), boy: boy.map(r1), malzeme, ...ek }); return id; };
      // uc2.js vadiH ile aynı yüzey (z=0): tabliyenin dağa girdiği yeri bul
      const sm = x => x * x * (3 - 2 * x), cl = x => Math.max(0, Math.min(1, x));
      const hz = x => { const e = Math.abs(x) - bant; if (e <= 0) return 0; const n = .72 + .22 * Math.sin(x > 0 ? 1.3 : 4.1) + .12 * Math.sin(x * .006) + .06 * Math.sin(-x * .03); return sm(cl(e / rampa)) * yuk * n + e * .04 * Math.sin(x * .015); };
      const ucu = s => { let x = bant; while (x < bant + rampa && hz(s * x) < D + 4) x += 2; return x; };
      const xL = -ucu(-1), xR = ucu(1), span = 40, ayakX = [];
      for (let x = Math.ceil((xL + 20) / span) * span; x <= xR - 20; x += span) ayakX.push(x);
      const zy = x => Math.max(0, hz(x) - 4); // ayak tabanı yamaçtaki zeminin biraz altında
      const pab = ayakX.map((x, i) => k(`ayak_temeli_${i + 1}`, 'kutu', [x, zy(x), 0], [12, 4, 16], 'beton', { renk: '#a9a499' }));
      const ayak = ayakX.map((x, i) => k(`ayak_${i + 1}`, 'kutu', [x, zy(x) + 4, 0], [6, D - 7 - zy(x), 9], 'beton', { renk: '#c9c4b8', giris: 'yuksel' }));
      const basl = ayakX.map((x, i) => k(`ayak_basligi_${i + 1}`, 'kutu', [x, D - 3, 0], [8, 1.2, 13], 'beton', { renk: '#b8b3a8' }));
      const yarim = Math.ceil(ayak.length / 2);
      const kamyon = [k('kamyon_1', 'kamyon', [-36, 0, 40], [10, 4, 3.2], 'boya', { renk: '#e0a020' }), k('kamyon_2', 'kamyon', [36, 0, -45], [10, 4, 3.2], 'boya', { renk: '#e0a020' })];
      const isci = [k('isci_1', 'insan', [-10, 0, 20], [1, 1.8, 1], 'boya', { renk: '#f2a516' }), k('isci_2', 'insan', [-13, 0, 18], [1, 1.8, 1], 'boya', { renk: '#f2a516' })];
      const vx = ayakX.reduce((b, x) => Math.abs(x) < Math.abs(b) ? x : b, 0) + span / 2;
      const vinc = k('vinc', 'vinc', [vx, zy(vx), 22], [40, D + 20 - zy(vx), 5], 'celik', { renk: '#e2b23a' });
      const portal = [k('tunel_agzi_bati', 'tunel', [xL - 6, D - 1.8, 0], [12, 12, 26], 'beton', { don: [0, 90, 0], renk: '#9c978d' }),
                      k('tunel_agzi_dogu', 'tunel', [xR + 6, D - 1.8, 0], [12, 12, 26], 'beton', { don: [0, 90, 0], renk: '#9c978d' })];
      const xs = [xL, ...ayakX, xR], tab = [];
      for (let i = 0; i < xs.length - 1; i++) tab.push(k(`tabliye_${i + 1}`, 'kutu', [(xs[i] + xs[i + 1]) / 2, D - 3, 0], [xs[i + 1] - xs[i] - .3, 3, 12], 'beton', { renk: '#bdb8ad', giris: 'kay' }));
      const yarimT = Math.ceil(tab.length / 2), Lr = xR - xL;
      const ray = [k('ray_1', 'ray', [(xL + xR) / 2, D, -2.5], [Lr, .3, 2], 'celik'), k('ray_2', 'ray', [(xL + xR) / 2, D, 2.5], [Lr, .3, 2], 'celik')];
      const dX = [xL + 10, ...ayakX, xR - 10], direk = dX.map((x, i) => k(`katener_direk_${i + 1}`, 'direk', [x, D, -5.5], [1, 8, 1], 'metal', { renk: '#6f7780' }));
      const tel = []; for (let i = 0; i < dX.length - 1; i++) tel.push(k(`katener_teli_${i + 1}`, 'kablo', [dX[i], D + 7.5, -4.6], [1, .15, 1], 'celik', { son: [dX[i + 1], D + 7.5, -4.6], renk: '#222' }));
      const vagon = [0, 1, 2, 3].map(i => k(i ? `vagon_${i}` : 'lokomotif', 'tren', [xL - 14 - i * 20.5, D + .3, -2.5], [20, 4, 3], 'boya', { renk: i ? '#d9d9d9' : '#c0392b', giris: 'belir' }));
      const adim = [
        { ekle: [...pab, ...kamyon, ...isci], kamera: 'genis', odak: '*', etiket: 'TEMEL', karakter: 'goster', icerik: 'vadinin dibine her ayak için kayaya oturan beton temeller dökülür', varsayilan: 'Önce vadinin dibine her ayak için beton temeller dökülür.' },
        { ekle: [vinc, ...ayak.slice(0, yarim), ...basl.slice(0, yarim)], kamera: 'alcak', odak: '*', etiket: `${D} M`, karakter: 'sasir', icerik: `kayar kalıpla beton ayaklar ${D} metreye yükselir`, varsayilan: `Kayar kalıpla beton ayaklar ${D} metreye kadar yükselir.` },
        { ekle: [...ayak.slice(yarim), ...basl.slice(yarim)], kamera: 'genis', odak: '*', etiket: `${ayak.length} AYAK`, karakter: 'goster', icerik: `vadinin karşı yakasına kadar ${ayak.length} ayak sırayla tamamlanır`, varsayilan: `Karşı yakaya kadar ${ayak.length} ayak sırayla tamamlanır.` },
        { ekle: portal, kamera: 'genis', odak: '*', etiket: 'TÜNEL', karakter: 'dusun', icerik: 'iki dağın yamacına raylar için tünel ağızları açılır', varsayilan: 'Fakat tren dağdan nasıl çıkacak? Yamaçlara tünel ağızları açılır.' },
        { ekle: tab.slice(0, yarimT), kamera: 'genis', odak: '*', etiket: 'İTMELİ TABLİYE', karakter: 'goster', icerik: 'tabliye kıyıda parça parça dökülüp hidrolik krikolarla ayakların üstünden ileri itilir', varsayilan: 'Tabliye kıyıda dökülür, krikolarla ayakların üstünden ileri itilir.' },
        { ekle: tab.slice(yarimT), kamera: 'yan', odak: '*', etiket: `${Math.round(Lr)} M`, karakter: 'sasir', icerik: `tabliye karşı tünele ulaşır, ${Math.round(Lr)} metrelik viyadük iki dağı birleştirir`, varsayilan: `Tabliye karşı tünele ulaşır, ${Math.round(Lr)} metrelik yol tamamlanır.` },
        { ekle: [...ray, ...direk, ...tel], kaldir: [vinc, ...kamyon, ...isci], kamera: 'alcak', odak: '*', etiket: 'RAY + KATENER', karakter: 'goster', icerik: 'tabliyeye çift hat ray döşenir, elektrikli tren için katener direkleri ve teller çekilir', varsayilan: 'Raylar döşenir, elektrikli tren için katener telleri çekilir.' },
        { ekle: vagon, hareket: vagon.map((id, i) => ({ id, tip: 'git', hedef: [xR + 30 - i * 20.5, D + .3, -2.5] })), kamera: 'alcak', odak: 'vagon_1', etiket: 'İLK TREN', karakter: 'basparmak', zaman: 'aksam', isik: true, icerik: 'ilk tren tünelden çıkar, vadinin üstünden geçip karşı dağa girer', varsayilan: 'İlk tren tünelden çıkar ve vadinin üstünden süzülerek geçer.' }
      ];
      return {
        ortam: 'kirsal', parcalar: P, adim,
        vadi: { bant, yuk, rampa, nehir: nh },
        olcu: { yukseklik: D, uzunluk: Math.round(Lr), ayak: ayak.length, aciklik: span },
        varsayilan: { title: 'Dev Tren Viyadüğü', hook: 'Tren bu vadiyi nasıl geçer?', outro: 'Sence en zor adım hangisiydi?', yt_title: 'Dev Tren Viyadüğü Adım Adım Nasıl Yapılır?', yt_desc: `Ayaklardan raylara, ${Math.round(Lr)} metrelik bir demiryolu viyadüğünün yapımı. Hangi adım seni şaşırttı?`, hashtags: ['#shorts', '#viyadük', '#tren', '#mühendislik', '#inşaat', '#nasılyapılır'] }
      };
    }
  },
  roket: {
    ad: 'Roket fırlatma rampası',
    konu: 'Dev bir roket fırlatmaya nasıl hazırlanır: alev çukurlu fırlatma platformu, servis kulesi, kademelerin üst üste dizilmesi, yakıt tankları ve fırlatma anı',
    yap(seed = 1) {
      const r = rng(seed * 4409);
      const H = 70 + Math.round(r() * 2) * 10, dr = 7, P = [];
      const k = (id, tip, poz, boy, malzeme, ek = {}) => { P.push({ id, tip, poz: poz.map(r1), boy: boy.map(r1), malzeme, ...ek }); return id; };
      const zemin = k('rampa_sahasi', 'zemin', [0, .03, 0], [120, .1, 120], 'beton', { renk: '#9c978d' });
      const platform = k('firlatma_platformu', 'kutu', [0, 0, 0], [40, 8, 40], 'beton', { renk: '#b8b3a8' });
      const kanal = k('alev_kanali', 'kutu', [0, 0, -34], [14, 4, 30], 'beton', { renk: '#6f6a61' });
      const kamyon = [k('kamyon_1', 'kamyon', [-50, 0, 30], [10, 4, 3.2], 'boya', { renk: '#e0a020' })];
      const isci = [k('isci_1', 'insan', [-26, 0, 24], [1, 1.8, 1], 'boya', { renk: '#f2f2f2' }), k('isci_2', 'insan', [-29, 0, 22], [1, 1.8, 1], 'boya', { renk: '#f2f2f2' })];
      const kule = k('servis_kulesi', 'kule', [-15, 8, 0], [10, H + 18, 10], 'celik', { renk: '#c9472f' });
      const vinc = k('vinc', 'vinc', [-15, H + 26, 0], [22, 8, 3], 'celik', { renk: '#e2b23a' });
      // kademeler: önce 1. kademe, sonra 2. kademe, sonra burun; hepsi tamamlanınca gerçek roket gövdesi görünür
      const k1 = k('birinci_kademe', 'silindir', [0, 8, 0], [dr, H * .5, dr], 'boya', { renk: '#f1f2f4', giris: 'yuksel' });
      const k2 = k('ikinci_kademe', 'silindir', [0, 8 + H * .5, 0], [dr, H * .3, dr], 'boya', { renk: '#e6e7ea', giris: 'dus' });
      const burun = k('burun_konisi', 'koni', [0, 8 + H * .8, 0], [dr, H * .2, dr], 'boya', { renk: '#2c2f36', giris: 'dus' });
      const roket = k('roket', 'roket', [0, 8, 0], [dr, H, dr], 'boya', { giris: 'belir' });
      const kol = k('erisim_kolu', 'kutu', [-9.5, 8 + H * .82, 0], [9, 2, 3], 'celik', { renk: '#7d858e' });
      const tank = [k('oksijen_tanki', 'kure', [42, 0, 32], [18, 18, 18], 'metal', { renk: '#eef0f1' }), k('yakit_tanki', 'kure', [42, 0, -32], [18, 18, 18], 'metal', { renk: '#eef0f1' })];
      const hat = [k('yakit_hatti_1', 'kablo', [33, 2, 30], [1, 1.6, 1], 'celik', { son: [-10, 9, 2], renk: '#6f7780' }), k('yakit_hatti_2', 'kablo', [33, 2, -30], [1, 1.6, 1], 'celik', { son: [-10, 9, -2], renk: '#6f7780' })];
      const paratoner = [k('paratoner_1', 'kule', [40, 0, 0], [4, H + 30, 4], 'celik', { renk: '#9aa3ab' }), k('paratoner_2', 'kule', [-40, 0, -40], [4, H + 30, 4], 'celik', { renk: '#9aa3ab' })];
      const ates = k('ates', 'ates', [0, 4, 0], [14, 14, 14], 'boya', { giris: 'buyu' }), duman = k('duman', 'duman', [0, 2, -40], [40, 40, 40], 'boya', { giris: 'buyu' });
      const yuk = 900, adim = [
        { ekle: [zemin, platform, kanal, ...kamyon, ...isci], kamera: 'alcak', odak: 'firlatma_platformu', etiket: 'PLATFORM', karakter: 'goster', icerik: 'kalın beton fırlatma platformu ve altına alevi dışarı atacak alev kanalı yapılır', varsayilan: 'Önce dev alevi dışarı atacak bir kanal ve beton platform yapılır.' },
        { ekle: [kule, vinc], kamera: 'yan', odak: '*', etiket: `${H + 18} M`, karakter: 'goster', icerik: `roketin yanına ${H + 18} metrelik çelik servis kulesi dikilir`, varsayilan: 'Yanına roketi tutacak çelik bir servis kulesi dikilir.' },
        { ekle: [k1], kamera: 'alcak', odak: '*', etiket: '1. KADEME', karakter: 'goster', icerik: 'birinci kademe dik konuma getirilip platforma oturtulur', varsayilan: 'Motorlu birinci kademe dikilip platforma oturtulur.' },
        { ekle: [k2, burun], kamera: 'genis', odak: '*', etiket: `${H} M`, karakter: 'sasir', icerik: 'vinçle ikinci kademe ve burun konisi üstüne yerleştirilir', varsayilan: 'Vinç ikinci kademeyi ve burun konisini üstüne yerleştirir.' },
        { ekle: [roket, kol], kaldir: [k1, k2, burun], kamera: 'alcak', odak: 'roket', etiket: 'ROKET', karakter: 'goster', icerik: 'kademeler birleşir, kuleden roketin tepesine erişim kolu uzanır', varsayilan: 'Kademeler birleşir, kuleden roketin tepesine erişim kolu uzanır.' },
        { ekle: [...tank, ...hat], kamera: 'genis', odak: '*', etiket: 'YAKIT', karakter: 'dusun', icerik: 'dev küresel tanklardan sıvı oksijen ve yakıt borularla rokete basılır', varsayilan: 'Fakat yakıt nereden gelir? Dev tanklardan borularla basılır.' },
        { ekle: paratoner, kaldir: [...kamyon, ...isci], kamera: 'dron', odak: '*', etiket: 'HAZIR', karakter: 'dusun', icerik: 'yıldırımdan korumak için paratoner kuleleri dikilir, ekip sahayı boşaltır', varsayilan: 'Yıldırıma karşı paratoner kuleleri dikilir, ekip sahayı boşaltır.' },
        { ekle: [ates, duman], kaldir: [kol], hareket: [{ id: roket, tip: 'git', hedef: [0, 8 + yuk, 0] }, { id: ates, tip: 'git', hedef: [0, 4 + yuk, 0] }], kamera: 'genis', odak: roket, etiket: 'ATEŞLEME', karakter: 'sasir', zaman: 'aksam', isik: true, icerik: 'geri sayım biter, motorlar ateşlenir ve roket gökyüzüne yükselir', varsayilan: 'Geri sayım biter, motorlar ateşlenir ve roket gökyüzüne yükselir.' }
      ];
      return {
        ortam: 'col', parcalar: P, adim,
        olcu: { roket: H, kule: H + 18, cap: dr },
        varsayilan: { title: 'Roket Fırlatma Rampası', hook: `${H} metrelik roket nasıl fırlatılır?`, outro: 'Sence en zor adım hangisiydi?', yt_title: 'Roket Fırlatmaya Adım Adım Nasıl Hazırlanır?', yt_desc: `Platformdan ateşlemeye, ${H} metrelik bir roketin fırlatma hazırlığı. Hangi adım seni şaşırttı?`, hashtags: ['#shorts', '#roket', '#uzay', '#mühendislik', '#nasılyapılır', '#bilim'] }
      };
    }
  },
  platform: {
    ad: 'Petrol platformu',
    konu: 'Açık denizin ortasına dev bir petrol platformu nasıl kurulur: deniz tabanına oturan çelik ayaklar, çapraz kirişler, güverte, sondaj kulesi, yaşam modülü ve helikopter pisti',
    yap(seed = 1) {
      const r = rng(seed * 8821);
      const dep = 60 + Math.round(r() * 2) * 10, G = 22, a = 18, P = [];   // deniz derinliği / güverte kotu / ayak yarı açıklığı
      const k = (id, tip, poz, boy, malzeme, ek = {}) => { P.push({ id, tip, poz: poz.map(r1), boy: boy.map(r1), malzeme, ...ek }); return id; };
      const pos = [[-a, -a], [a, -a], [a, a], [-a, a]];
      const ayak = pos.map(([x, z], i) => k(`ayak_${i + 1}`, 'silindir', [x, -dep, z], [4, dep + G - 4, 4], 'celik', { renk: '#e0a020', giris: 'yuksel' }));
      const kazik = pos.map(([x, z], i) => k(`kazik_${i + 1}`, 'silindir', [x, -dep - 2, z], [6, 3, 6], 'celik', { renk: '#6f7780' }));
      const capraz = []; const lv = [-dep + 10, -dep / 2, -3, G - 6]; // son sıra su üstünde: çapraz kirişler görünsün
      for (let j = 0; j < lv.length - 1; j++) for (let i = 0; i < 4; i++) { const [x0, z0] = pos[i], [x1, z1] = pos[(i + 1) % 4]; capraz.push(k(`capraz_${j + 1}_${i + 1}`, 'kablo', [x0, lv[j], z0], [1, 1.8, 1], 'celik', { son: [x1, lv[j + 1], z1], renk: '#c7911a' })); }
      const gemi = k('vinc_gemisi', 'gemi', [70, -1.5, 0], [70, 10, 18], 'celik', { renk: '#c9472f' });
      const guverte = k('guverte', 'kutu', [0, G - 4, 0], [2 * a + 14, 4, 2 * a + 14], 'celik', { renk: '#7d858e', giris: 'dus' });
      const ust = k('ust_guverte', 'kutu', [0, G + 6, 0], [2 * a + 10, 2, 2 * a + 10], 'celik', { renk: '#8e969e', giris: 'dus' });
      const kolon = pos.map(([x, z], i) => k(`guverte_kolonu_${i + 1}`, 'kutu', [x * .9, G, z * .9], [1.4, 6, 1.4], 'celik', { renk: '#5d6670' }));
      const sondaj = k('sondaj_kulesi', 'kule', [-8, G + 8, -6], [10, 46, 10], 'celik', { renk: '#d9d4cc' });
      const tank = [k('tank_1', 'tank', [12, G, -14], [6, 8, 6], 'metal'), k('tank_2', 'tank', [12, G, -5], [6, 8, 6], 'metal')];
      const yasam = k('yasam_modulu', 'bina', [12, G + 8, 12], [18, 12, 14], 'boya', { renk: '#e9e4da' });
      const pist = k('helikopter_pisti', 'silindir', [12, G + 20, 12], [20, .8, 20], 'boya', { renk: '#2f6b3a' });
      const baca = k('alev_bacasi', 'kablo', [-a - 4, G + 6, a], [1, 1.6, 1], 'celik', { son: [-a - 30, G + 34, a + 14], renk: '#9aa3ab' });
      const ates = k('alev', 'ates', [-a - 30, G + 34, a + 14], [6, 6, 6], 'boya', { giris: 'buyu' });
      const heli = k('helikopter', 'helikopter', [140, G + 60, 80], [14, 4, 3], 'boya', { renk: '#c4382c' });
      const adim = [
        { ekle: [...kazik], kamera: 'alcak', odak: '*', etiket: `${dep} M DERİNLİK`, karakter: 'dusun', icerik: `${dep} metre derinlikte deniz tabanına dev çelik kazıklar çakılır`, varsayilan: `Önce ${dep} metre derindeki deniz tabanına çelik kazıklar çakılır.` },
        { ekle: [...ayak, gemi], kamera: 'genis', odak: '*', etiket: 'AYAKLAR', karakter: 'goster', icerik: 'vinç gemisi dört dev çelik ayağı kazıkların üstüne oturtur, ayaklar denizden yükselir', varsayilan: 'Vinç gemisi dört dev çelik ayağı yerine oturtur.' },
        { ekle: capraz, kamera: 'genis', odak: '*', etiket: 'ÇAPRAZ KİRİŞ', karakter: 'dusun', icerik: 'dalgalara karşı ayaklar su altında çapraz kirişlerle birbirine bağlanır', varsayilan: 'Ama dev dalgalar ne olacak? Ayaklar çapraz kirişlerle bağlanır.' },
        { ekle: [guverte, ...kolon, ust], kamera: 'genis', odak: '*', etiket: 'GÜVERTE', karakter: 'goster', icerik: 'dalgaların ulaşamayacağı yüksekliğe iki katlı çelik güverte yerleştirilir', varsayilan: 'Dalgaların ulaşamayacağı yüksekliğe çelik güverte yerleştirilir.' },
        { ekle: [sondaj, ...tank], kamera: 'alcak', odak: 'sondaj_kulesi', etiket: 'SONDAJ', karakter: 'sasir', icerik: 'güverteye sondaj kulesi ve depolama tankları kurulur, matkap deniz tabanının altına iner', varsayilan: 'Güverteye sondaj kulesi kurulur, matkap tabanın altına iner.' },
        { ekle: [yasam, pist], kamera: 'genis', odak: '*', etiket: 'YAŞAM', karakter: 'goster', icerik: 'yüzlerce işçinin aylarca yaşayacağı yaşam modülü ve üstüne helikopter pisti eklenir', varsayilan: 'İşçilerin aylarca yaşayacağı modül ve helikopter pisti eklenir.' },
        { ekle: [baca, ates], kaldir: [gemi], kamera: 'dron', odak: '*', etiket: 'ALEV BACASI', karakter: 'goster', icerik: 'fazla gazı güvenle yakmak için uzun alev bacası takılır, vinç gemisi ayrılır', varsayilan: 'Fazla gazı yakmak için alev bacası takılır, vinç gemisi ayrılır.' },
        { ekle: [heli], hareket: [{ id: heli, tip: 'git', hedef: [12, G + 21, 12] }], kamera: 'genis', odak: '*', etiket: 'İLK EKİP', karakter: 'basparmak', zaman: 'aksam', isik: true, icerik: 'akşam ilk ekip helikopterle piste iner, platform çalışmaya başlar', varsayilan: 'Akşam ilk ekip helikopterle iner ve platform çalışmaya başlar.' }
      ];
      return {
        ortam: 'deniz', parcalar: P, adim,
        olcu: { derinlik: dep, guverte: G, toplam_yukseklik: dep + G + 46 },
        varsayilan: { title: 'Dev Petrol Platformu', hook: 'Denizin ortasında bu nasıl duruyor?', outro: 'Sence en zor adım hangisiydi?', yt_title: 'Petrol Platformu Adım Adım Nasıl Kurulur?', yt_desc: `Deniz tabanından helikopter pistine, ${dep} metre derinlikte bir platformun kurulumu. Hangi adım seni şaşırttı?`, hashtags: ['#shorts', '#petrolplatformu', '#deniz', '#mühendislik', '#nasılyapılır', '#inşaat'] }
      };
    }
  },
  egik_kopru: {
    ad: 'Eğik askılı köprü',
    konu: 'Denizin üstüne eğik askılı dev bir köprü nasıl yapılır: denizdeki temeller, A şeklindeki pilonlar, dengeli konsol yöntemiyle tabliye ve yelpaze gibi açılan askı kabloları',
    yap(seed = 1) {
      const r = rng(seed * 5153);
      const a = 110 + Math.round(r() * 3) * 10, H = Math.round(a * .9), D = 40, dw = 24, P = [];
      const k = (id, tip, poz, boy, malzeme, ek = {}) => { P.push({ id, tip, poz: poz.map(r1), boy: boy.map(r1), malzeme, ...ek }); return id; };
      const Lc = a - 2, uc = a + Lc;              // her pilondan iki yana uzanan konsol / köprü ucu
      const kara = [-1, 1].map(s => k(`cevre_kara_${s < 0 ? 'bati' : 'dogu'}`, 'kutu', [s * (uc + 150), -8, 0], [300, 12, 900], 'toprak', { renk: '#5f7f45' }));
      const temel = [-1, 1].map(s => k(`ada_temeli_${s < 0 ? 'bati' : 'dogu'}`, 'silindir', [s * a, -10, 0], [34, 13, 34], 'beton', { renk: '#a9a499' }));
      const ayak = [], kiris = [], tepe = [];
      for (const s of [-1, 1]) {
        const ad = s < 0 ? 'bati' : 'dogu';
        for (const z of [-1, 1]) ayak.push(k(`pilon_ayagi_${ad}_${z < 0 ? 'on' : 'arka'}`, 'kablo', [s * a, 2, z * 14], [1, 5, 1], 'beton', { son: [s * a, H, z * 2.2], renk: '#cfc9bd' }));
        kiris.push(k(`pilon_kirisi_${ad}`, 'kutu', [s * a, D - 6, 0], [6, 4, 2 * 12], 'beton', { renk: '#c2bdb1' }));
        tepe.push(k(`pilon_tepesi_${ad}`, 'kutu', [s * a, H - 1, 0], [5, 26, 7], 'beton', { renk: '#cfc9bd', giris: 'yuksel' }));
      }
      // tabliye: her pilondan iki yana simetrik 3 parça (dengeli konsol), sonra orta kilit parçası
      const L = Lc / 3, tab = [[], [], []], kab = [[], [], []];
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) for (const d of [-1, 1]) {
        const x0 = s * a + d * (i * L + 2), xm = x0 + d * L / 2, ad = `${s < 0 ? 'b' : 'd'}_${d < 0 ? 'sol' : 'sag'}_${i + 1}`;
        tab[i].push(k(`tabliye_${ad}`, 'kutu', [xm, D - 3, 0], [L - .4, 3, dw], 'celik', { renk: '#7d858e', giris: 'dus' }));
        const xt = x0 + d * L * .8, yt = H + 10 - i * 4;
        for (const z of [-1, 1]) kab[i].push(k(`kablo_${ad}_${z < 0 ? 'on' : 'arka'}`, 'kablo', [s * a, yt, z * 1.8], [1, .7, 1], 'celik', { son: [xt, D, z * (dw / 2 - .6)], renk: '#e8e8e8' }));
      }
      const yanaklar = [-1, 1].map(s => k(`yaklasim_${s < 0 ? 'bati' : 'dogu'}`, 'kutu', [s * (uc + 2), D - 3, 0], [4, 3, dw], 'celik', { renk: '#7d858e' }));
      const yanAyak = [-1, 1].map(s => k(`yaklasim_ayagi_${s < 0 ? 'bati' : 'dogu'}`, 'kutu', [s * (uc - 2), -6, 0], [6, D - 3 + 6, 10], 'beton', { renk: '#c9c4b8', giris: 'yuksel' }));
      const gemi = k('yuk_gemisi', 'gemi', [-260, -1.5, 160], [90, 16, 16], 'celik', { renk: '#2f5d8a' });
      const vinc = [-1, 1].map(s => k(`vinc_${s < 0 ? 'bati' : 'dogu'}`, 'vinc', [s * a + s * 16, 2, 18], [40, H + 20, 5], 'celik', { renk: '#e2b23a' }));
      const yol = k('asfalt', 'yol', [0, D, 0], [2 * uc, .3, dw - 4], 'beton');
      const lamba = []; for (const x of [-a * .5, 0, a * .5]) for (const z of [-1, 1]) lamba.push(k(`lamba_${lamba.length + 1}`, 'lamba', [x, D + .3, z * (dw / 2 - 1)], [1, 9, 1], 'metal'));
      const araba = [k('araba_1', 'araba', [-uc, D + .3, -4], [4.3, 1.5, 1.9], 'boya', { renk: '#c0392b' }), k('araba_2', 'araba', [uc, D + .3, 4], [4.3, 1.5, 1.9], 'boya', { renk: '#2b6cb0' })];
      const toplam = Math.round(2 * uc), adim = [
        { ekle: [...temel, ...yanAyak], kamera: 'genis', odak: '*', etiket: 'TEMEL', karakter: 'goster', icerik: 'denizin ortasında kazıklarla iki dev ada temeli ve kıyılara yaklaşım ayakları yapılır', varsayilan: 'Önce denizin ortasında kazıklarla iki dev ada temeli yapılır.' },
        { ekle: [...vinc, ...ayak, ...kiris], kamera: 'yan', odak: '*', etiket: `${H} M`, karakter: 'sasir', icerik: `pilon ayakları eğik olarak ${H} metreye yükselir ve tepede birleşerek A harfi oluşturur`, varsayilan: `Pilon ayakları eğik yükselir ve ${H} metrede A harfi gibi birleşir.` },
        { ekle: tepe, kamera: 'alcak', odak: 'pilon_tepesi_bati', etiket: 'PİLON', karakter: 'goster', icerik: 'pilonun tepesine kabloların bağlanacağı ankraj başlığı dökülür', varsayilan: 'Tepeye kabloların bağlanacağı ankraj başlığı dökülür.' },
        { ekle: [...tab[0], ...kab[0]], kamera: 'genis', odak: '*', etiket: 'DENGELİ KONSOL', karakter: 'dusun', icerik: 'tabliye pilonun iki yanına aynı anda birer parça eklenerek büyür, her parça hemen kabloya asılır', varsayilan: 'Tabliye iki yana aynı anda uzar ki pilon devrilmesin.' },
        { ekle: [...tab[1], ...kab[1]], kamera: 'genis', odak: '*', etiket: 'KABLO', karakter: 'goster', icerik: 'yeni parçalar eklendikçe askı kabloları yelpaze gibi açılır', varsayilan: 'Parçalar eklendikçe kablolar yelpaze gibi açılır.' },
        { ekle: [...tab[2], ...kab[2], ...yanaklar], kamera: 'dron', odak: '*', etiket: `${toplam} M`, karakter: 'sasir', icerik: `iki konsol ortada buluşur, ${toplam} metrelik köprü iki kıyıyı birleştirir`, varsayilan: `İki konsol ortada buluşur ve ${toplam} metrelik köprü tamamlanır.` },
        { ekle: [yol, gemi], kaldir: vinc, hareket: [{ id: gemi, tip: 'git', hedef: [260, -1.5, -160] }], kamera: 'genis', odak: '*', etiket: 'GEMİ GEÇİŞİ', karakter: 'goster', icerik: 'vinçler sökülür, asfalt dökülür, dev gemiler köprünün altından rahatça geçer', varsayilan: 'Vinçler sökülür, asfalt dökülür, gemiler altından rahatça geçer.' },
        { ekle: [...lamba, ...araba], hareket: [{ id: araba[0], tip: 'git', hedef: [uc, D + .3, -4] }, { id: araba[1], tip: 'git', hedef: [-uc, D + .3, 4] }], kamera: 'alcak', odak: '*', etiket: 'AÇILIŞ', karakter: 'basparmak', zaman: 'aksam', isik: true, icerik: 'akşam lambalar yanar ve ilk arabalar köprüden geçer', varsayilan: 'Akşam lambalar yanar ve ilk arabalar köprüden geçer.' }
      ];
      return {
        ortam: 'deniz', parcalar: P, adim,
        olcu: { ana_aciklik: 2 * a, pilon: H, uzunluk: toplam, tabliye: D },
        varsayilan: { title: 'Eğik Askılı Köprü', hook: `${toplam} metrelik köprü denizde nasıl durur?`, outro: 'Sence en zor adım hangisiydi?', yt_title: 'Eğik Askılı Köprü Adım Adım Nasıl Yapılır?', yt_desc: `Denizdeki temellerden yelpaze kablolara, ${toplam} metrelik bir köprünün yapımı. Hangi adım seni şaşırttı?`, hashtags: ['#shorts', '#köprü', '#mühendislik', '#inşaat', '#nasılyapılır', '#deniz'] }
      };
    }
  },
  gunes: {
    deneme: true, // test videosu kontrol edilene kadar otomatik seçilmez
    ad: 'Güneş kulesi santrali',
    konu: 'Çölün ortasında güneş kulesi santrali nasıl kurulur: beton kule, tepedeki ısı alıcısı, kuleye dönük binlerce ayna, erimiş tuz tankları ve şebekeye bağlantı',
    yap(seed = 1) {
      const r = rng(seed * 7703);
      const H = 160 + Math.round(r() * 2) * 20, T = 5, P = [];
      const k = (id, tip, poz, boy, malzeme, ek = {}) => { P.push({ id, tip, poz: poz.map(r1), boy: boy.map(r1), malzeme, ...ek }); return id; };
      const adet = (R0, R1) => { let n = 0; for (let q = R0; q <= R1; q += 13) n += Math.max(6, Math.floor(2 * Math.PI * q / 13)); return n; }; // uc2 'ayna' ile aynı dizilim
      const zemin = k('saha', 'zemin', [0, .03, 0], [620, .1, 620], 'beton', { renk: '#cdb68c' });
      const kamyon = [k('kamyon_1', 'kamyon', [60, 0, 40], [10, 4, 3.2], 'boya', { renk: '#e0a020' }), k('kamyon_2', 'kamyon', [-55, 0, -45], [10, 4, 3.2], 'boya', { renk: '#d8d8d8' })];
      const isci = [k('isci_1', 'insan', [22, 0, 20], [1, 1.8, 1], 'boya', { renk: '#f2a516' }), k('isci_2', 'insan', [25, 0, 18], [1, 1.8, 1], 'boya', { renk: '#f2a516' })];
      const temel = k('temel', 'silindir', [0, 0, 0], [36, T, 36], 'beton', { renk: '#a9a499' });
      const vinc = k('vinc', 'vinc', [-24, 0, 10], [32, H + 26, 3], 'celik', { renk: '#e2b23a' });
      const seg = []; const sh = H / 4;
      for (let i = 0; i < 4; i++) seg.push(k(`kule_${i + 1}`, 'silindir', [0, T + i * sh, 0], [26 - i * 2, sh, 26 - i * 2], 'beton', { renk: i % 2 ? '#d9d4ca' : '#cfc9be', giris: 'yuksel' }));
      const alici = k('alici', 'silindir', [0, T + H, 0], [19, 24, 19], 'metal', { renk: '#3b2c22' });
      const kapak = k('alici_kapagi', 'koni', [0, T + H + 24, 0], [19, 7, 19], 'metal', { renk: '#c9c4ba' });
      const alan = [[50, 110], [115, 190], [195, 270]].map(([a, b], i) => k(`ayna_alani_${i + 1}`, 'ayna', [0, 0, 0], [b * 2, 4, a * 2], 'metal', { giris: 'belir' }));
      const n1 = adet(50, 110), nT = n1 + adet(115, 190) + adet(195, 270);
      const sicak = k('sicak_tuz_tanki', 'tank', [30, 0, 24], [18, 13, 18], 'metal', { renk: '#b9a48a' });
      const soguk = k('soguk_tuz_tanki', 'tank', [30, 0, -24], [18, 13, 18], 'metal', { renk: '#d7dbdf' });
      const bina = k('turbin_binasi', 'bina', [-30, 0, -18], [22, 14, 16], 'boya', { renk: '#e4e0d6' });
      const boru = [k('tuz_borusu_1', 'kablo', [24, 12, 18], [1, 1.6, 1], 'celik', { son: [9, 14, 6], renk: '#8a929b' }), k('tuz_borusu_2', 'kablo', [24, 12, -18], [1, 1.6, 1], 'celik', { son: [9, 14, -6], renk: '#8a929b' }), k('buhar_borusu', 'kablo', [21, 6, -24], [1, 1.6, 1], 'celik', { son: [-19, 8, -18], renk: '#8a929b' })];
      const trafo = k('trafo', 'kutu', [-30, 0, 18], [10, 7, 8], 'metal', { renk: '#7b8690' });
      const pil = [-90, -170, -250, -330].map((x, i) => k(`enerji_kulesi_${i + 1}`, 'kule', [x, 0, 30], [7, 34, 7], 'celik', { renk: '#9aa3ab' }));
      const tel = [k('hat_1', 'kablo', [-30, 7, 18], [1, .4, 1], 'celik', { son: [-90, 33, 30], renk: '#30343a' })];
      for (let i = 0; i < 3; i++) tel.push(k(`hat_${i + 2}`, 'kablo', [-90 - i * 80, 33, 30], [1, .4, 1], 'celik', { son: [-170 - i * 80, 33, 30], renk: '#30343a' }));
      const isik = k('isik', 'yildiz', [0, T + H + 2, 0], [28, 28, 28], 'boya', { giris: 'buyu' });
      const adim = [
        { ekle: [zemin, ...kamyon, ...isci], kamera: 'genis', odak: '*', etiket: 'ÇÖL', karakter: 'dusun', icerik: 'güneşin en sert vurduğu çölün ortasında kilometrelerce düz bir saha hazırlanır', varsayilan: 'Çölün ortasına neden dev bir kule yapılır? Önce saha düzlenir.' },
        { ekle: [temel], kamera: 'alcak', odak: 'temel', etiket: 'TEMEL', karakter: 'goster', icerik: 'kumun altına inen kalın yuvarlak beton temel dökülür', varsayilan: 'Kumun altına inen kalın, yuvarlak bir beton temel dökülür.' },
        { ekle: [vinc, seg[0], seg[1]], kamera: 'yan', odak: '*', etiket: 'BETON KULE', karakter: 'goster', icerik: 'kayar kalıpla beton kule gece gündüz yukarı dökülür', varsayilan: 'Kayar kalıpla beton kule gece gündüz durmadan yukarı dökülür.' },
        { ekle: [seg[2], seg[3]], kamera: 'alcak', odak: '*', etiket: `${H} M`, karakter: 'sasir', icerik: `kule incelerek ${H} metreye ulaşır`, varsayilan: `Kule incelerek tam ${H} metreye ulaşır.` },
        { ekle: [alici, kapak], kamera: 'alcak', odak: 'alici', etiket: 'ALICI', karakter: 'goster', icerik: 'tepeye içinden tuz akan siyah borulardan oluşan ısı alıcısı yerleştirilir', varsayilan: 'Tepeye, içinden tuz akan siyah borulu bir ısı alıcısı takılır.' },
        { ekle: [alan[0]], kamera: 'genis', odak: '*', etiket: `${n1} AYNA`, karakter: 'goster', icerik: 'kulenin çevresine güneşi takip edip ışığı tepeye yansıtan aynalar dizilir', varsayilan: 'Kulenin çevresine güneşi takip eden aynalar halka halka dizilir.' },
        { ekle: [alan[1], alan[2]], kamera: 'dron', odak: '*', etiket: `${nT} AYNA`, karakter: 'sasir', icerik: `ayna tarlası büyür, toplam ${nT} ayna hepsi aynı noktaya bakar`, varsayilan: `Tarla büyür; ${nT} aynanın hepsi tek bir noktaya bakar.` },
        { ekle: [sicak, soguk, bina, ...boru], kaldir: [vinc, ...kamyon, ...isci], kamera: 'alcak', odak: 'sicak_tuz_tanki', etiket: 'ERİMİŞ TUZ', karakter: 'dusun', icerik: 'ısınan tuz dev tanklarda saklanır, buharı türbini döndürür; böylece gece de elektrik üretilir', varsayilan: 'Peki gece ne olur? Isı, erimiş tuz tanklarında saklanır.' },
        { ekle: [trafo, ...pil, ...tel], kamera: 'genis', odak: '*', etiket: 'ŞEBEKE', karakter: 'goster', icerik: 'trafo ve enerji hatlarıyla santral şehre bağlanır', varsayilan: 'Trafo ve enerji hatlarıyla santral şehirlere bağlanır.' },
        { ekle: [isik], kamera: 'yan', odak: '*', etiket: '565°C', karakter: 'basparmak', icerik: 'binlerce aynanın ışığı tepede toplanır, alıcı güneş gibi parlar ve tuz 565 dereceye ısınır', varsayilan: 'Işık tepede toplanır, alıcı ikinci bir güneş gibi parlar.' }
      ];
      return {
        ortam: 'col', parcalar: P, adim,
        olcu: { kule: H, ayna: nT },
        varsayilan: { title: 'Güneş Kulesi Santrali', hook: `${nT} ayna tek bir noktaya bakarsa ne olur?`, outro: 'Sence en zor adım hangisiydi?', yt_title: 'Güneş Kulesi Santrali Adım Adım Nasıl Kurulur?', yt_desc: `Çöl ortasında ${H} metrelik kule ve ${nT} aynalı güneş santralinin yapımı. Hangi adım seni şaşırttı?`, hashtags: ['#shorts', '#güneşenerjisi', '#enerji', '#mühendislik', '#nasılyapılır', '#inşaat'] }
      };
    }
  },
  stadyum: {
    ad: 'Dev futbol stadyumu',
    konu: 'Boş bir araziye dev bir futbol stadyumu nasıl yapılır: temeller, beton kolonlar, kat kat tribünler, cephe, asma çatı, çim saha, ışık kuleleri ve ilk maç gecesi',
    yap(seed = 1) {
      const r = rng(seed * 7187);
      const A0 = 68 + Math.round(r() * 2) * 3, B0 = 48 + Math.round(r() * 2) * 2, N = 24, T = 3, DR = 8, P = [];
      const k = (id, tip, poz, boy, malzeme, ek = {}) => { P.push({ id, tip, poz: poz.map(r1), boy: boy.map(r1), malzeme, ...ek }); return id; };
      const ring = (dA, fn) => { const out = []; for (let i = 0; i < N; i++) { const th = (i + .5) / N * Math.PI * 2, A = A0 + dA, B = B0 + dA, x = A * Math.cos(th), z = B * Math.sin(th);
        const tx = -A * Math.sin(th), tz = B * Math.cos(th), L = Math.hypot(tx, tz), seg = L * Math.PI * 2 / N * 1.06, ry = Math.atan2(-tz, tx) * 180 / Math.PI; out.push(fn(i, x, z, ry, seg)); } return out; };
      const renk = ['#c0392b', '#e8e6e1', '#c0392b'];
      k('cevre_cadde', 'yol', [0, 0, B0 + 70], [520, .3, 16], 'beton');
      [[-190, -130, 30, 46], [-120, -150, 26, 34], [-40, -165, 34, 60], [50, -160, 26, 40], [130, -145, 30, 52], [195, -110, 24, 36], [-210, 40, 26, 42], [215, 50, 28, 48]]
        .forEach(([x, z, w0, hh], i) => k(`cevre_bina_${i + 1}`, 'bina', [x, 0, z], [w0, hh, w0], 'boya', { renk: ['#d8d2c6', '#c9cfd6', '#e3d5c0', '#bfc6c9'][i % 4] }));
      const saha = k('saha', 'zemin', [0, .02, 0], [2 * (A0 + 40), .1, 2 * (B0 + 40)], 'toprak', { renk: '#7a6248' });
      const kamyon = [k('kamyon_1', 'kamyon', [A0 + 34, 0, 20], [10, 4, 3.2], 'boya', { renk: '#e0a020' }), k('kamyon_2', 'kamyon', [-A0 - 30, 0, -30], [10, 4, 3.2], 'boya', { renk: '#d8d8d8' }), k('kamyon_3', 'kamyon', [10, 0, B0 + 30], [10, 4, 3.2], 'boya', { renk: '#3a6ea8' })];
      const isci = [k('isci_1', 'insan', [6, 0, B0 + 26], [1, 1.8, 1], 'boya', { renk: '#f2a516' }), k('isci_2', 'insan', [9, 0, B0 + 24], [1, 1.8, 1], 'boya', { renk: '#f2a516' }), k('isci_3', 'insan', [-8, 0, B0 + 27], [1, 1.8, 1], 'boya', { renk: '#f2a516' })];
      const dis = T * DR + 2, H = 4 + 5 * T + 3;
      const temel = ring(dis, (i, x, z, ry) => k(`temel_${i + 1}`, 'kutu', [x, 0, z], [4, 1.4, 4], 'beton', { renk: '#a9a499', don: [0, ry, 0] }));
      const kolon = ring(dis, (i, x, z, ry) => k(`kolon_${i + 1}`, 'kutu', [x, 1.4, z], [1.6, H, 1.6], 'beton', { renk: '#bdb8ae', don: [0, ry, 0], giris: 'yuksel' }));
      const kat = []; for (let t = 0; t < T; t++) kat.push(ring(t * DR + DR / 2, (i, x, z, ry, seg) => k(`tribun_${t + 1}_${i + 1}`, 'kutu', [x, 0, z], [seg, 4 + 5 * t, DR], 'boya', { renk: renk[t], don: [0, ry, 0] })));
      const cephe = ring(dis + 1.4, (i, x, z, ry, seg) => k(`cephe_${i + 1}`, 'kutu', [x, 1.4, z], [seg, H - 2, .6], 'cam', { renk: '#bfe3ff', don: [0, ry, 0], giris: 'yuksel' }));
      const cati = ring(dis - 9, (i, x, z, ry, seg) => k(`cati_${i + 1}`, 'kutu', [x, H + 1.4, z], [seg * .9, .7, 20], 'boya', { renk: '#f4f4f2', don: [-8, ry, 0] }));
      const vinc = k('vinc', 'vinc', [-A0 - 44, 0, -B0 - 30], [A0 + 30, H + 30, 4], 'celik', { renk: '#e2b23a' });
      const cim = k('cim', 'zemin', [0, .05, 0], [2 * A0 - 4, .1, 2 * B0 - 4], 'bitki', { renk: '#3f9a3f' });
      const SX = Math.min(52, A0 - 12), SZ = Math.min(34, B0 - 10), cz = '#f4f4f2';
      const cizgi = [k('cizgi_orta', 'kutu', [0, .1, 0], [.5, .06, SZ * 2], 'boya', { renk: cz }), k('cizgi_ust', 'kutu', [0, .1, -SZ], [SX * 2, .06, .5], 'boya', { renk: cz }), k('cizgi_alt', 'kutu', [0, .1, SZ], [SX * 2, .06, .5], 'boya', { renk: cz }),
        k('cizgi_sol', 'kutu', [-SX, .1, 0], [.5, .06, SZ * 2], 'boya', { renk: cz }), k('cizgi_sag', 'kutu', [SX, .1, 0], [.5, .06, SZ * 2], 'boya', { renk: cz }), k('orta_yuvarlak', 'halka', [0, .05, 0], [18, .4, .4], 'boya', { renk: cz, don: [90, 0, 0] })];
      const kale = [k('kale_1', 'kutu', [-SX - 1, 0, 0], [2, 2.4, 7.3], 'metal', { renk: '#ffffff' }), k('kale_2', 'kutu', [SX + 1, 0, 0], [2, 2.4, 7.3], 'metal', { renk: '#ffffff' })];
      const skor = k('skorbord', 'ekran', [0, H - 6, -B0 - dis + 6], [22, 8, 1], 'karbon', { renk: '#41d3c9' });
      const isik = [], ekr = [];
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const x = sx * (A0 + dis - 2), z = sz * (B0 + dis - 2), ry = Math.atan2(-sz, -sx) * 0;
        isik.push(k(`isik_kulesi_${isik.length + 1}`, 'kule', [x, 0, z], [5, H + 26, 5], 'celik', { renk: '#9aa3ab' }));
        ekr.push(k(`projektor_${ekr.length + 1}`, 'ekran', [x - sx * 1.5, H + 25, z - sz * 1.5], [10, 6, 1], 'karbon', { renk: '#fff6d0', don: [20, sx * sz > 0 ? 45 + (sx < 0 ? 180 : 0) : -45 + (sx < 0 ? 180 : 0), 0] })); }
      const insan = []; const rc = ['#c0392b', '#e8e6e1', '#f2b134', '#3a87c8'];
      for (let i = 0; i < 36; i++) { const th = i / 36 * Math.PI * 2, t = i % T, A = A0 + t * DR + DR / 2, B = B0 + t * DR + DR / 2; insan.push(k(`taraftar_${i + 1}`, 'insan', [A * Math.cos(th), 4 + 5 * t, B * Math.sin(th)], [1.6, 2.6, 1.6], 'boya', { renk: rc[i % 4] })); }
      const kap = 40000 + Math.round(r() * 6) * 2000;
      const adim = [
        { ekle: [saha, ...kamyon, ...isci], kamera: 'genis', odak: '*', etiket: 'ŞANTİYE', karakter: 'dusun', icerik: `şehrin kenarındaki boş araziye ${kap} kişilik bir stadyum için saha açılır`, varsayilan: `${kap} kişilik stadyum nasıl yapılır? Önce dev bir saha açılır.` },
        { ekle: [...temel], kamera: 'ust', odak: '*', etiket: 'TEMEL', karakter: 'goster', icerik: 'oval bir çizgi boyunca kolonların basacağı beton temeller dökülür', varsayilan: 'Oval bir çizgi boyunca kolonların temelleri dökülür.' },
        { ekle: [vinc, ...kolon], kamera: 'dron', odak: '*', etiket: 'KOLONLAR', karakter: 'goster', icerik: 'vinçle dev beton kolonlar tek tek yükseltilir, stadyumun iskeleti belirir', varsayilan: 'Vinçle dev beton kolonlar tek tek yükseltilir.' },
        { ekle: [...kat[0], ...kat[1]], kamera: 'genis', odak: '*', etiket: 'TRİBÜN', karakter: 'sasir', icerik: 'tribünler basamak basamak, aşağıdan yukarı kat kat dökülür', varsayilan: 'Tribünler basamak basamak, kat kat dökülür.' },
        { ekle: [...kat[2], ...cephe], kamera: 'dron', odak: '*', etiket: `${kap / 1000} BİN KİŞİ`, karakter: 'sasir', icerik: `en üst tribün eklenir ve dış cephe camla kapatılır, stadyum artık ${kap} kişiyi alır`, varsayilan: `En üst tribün de biter; stadyum artık ${kap} kişiyi alır.` },
        { ekle: [...cati], kamera: 'dron', odak: '*', etiket: 'ÇATI', karakter: 'goster', icerik: 'tribünlerin üstüne seyirciyi yağmurdan koruyan asma çatı dilim dilim takılır', varsayilan: 'Tribünlerin üstüne asma çatı dilim dilim takılır.' },
        { ekle: [cim, ...cizgi, ...kale, skor], kaldir: [vinc, saha, ...kamyon, ...isci], kamera: 'ust', odak: '*', etiket: 'ÇİM', karakter: 'dusun', icerik: 'vinç sökülür, sahaya rulo rulo çim serilir, çizgiler çekilir ve kaleler konur', varsayilan: 'Vinç gider; sahaya rulo rulo çim serilir, kaleler konur.' },
        { ekle: [...isik, ...ekr], kamera: 'yan', odak: '*', etiket: 'IŞIK KULESİ', karakter: 'goster', icerik: 'dört köşeye gece maçları için dev ışık kuleleri dikilir', varsayilan: 'Dört köşeye gece maçları için dev ışık kuleleri dikilir.' },
        { ekle: [...insan], kamera: 'genis', odak: '*', etiket: 'MAÇ GÜNÜ', karakter: 'basparmak', zaman: 'gece', isik: true, icerik: `ilk maç gecesi ışıklar yanar ve ${kap} taraftar tribünleri doldurur`, varsayilan: `İlk maç gecesi ışıklar yanar, ${kap} taraftar tribünde.` }
      ];
      return {
        ortam: 'sehir', parcalar: P, adim,
        olcu: { kapasite: kap, uzunluk: 2 * (A0 + dis), yukseklik: H + 26 },
        varsayilan: { title: 'Dev Stadyum', hook: `${kap} kişilik stadyum nasıl yapılır?`, outro: 'Sence en zor adım hangisiydi?', yt_title: 'Dev Futbol Stadyumu Adım Adım Nasıl Yapılır?', yt_desc: `Boş araziden ilk maç gecesine, ${kap} kişilik bir stadyumun yapımı. Hangi adım seni şaşırttı?`, hashtags: ['#shorts', '#stadyum', '#futbol', '#mühendislik', '#inşaat', '#nasılyapılır'] }
      };
    }
  },
  sogutma: {
    ad: 'Santral soğutma kulesi',
    konu: 'Bir enerji santraline dev soğutma kulesi nasıl yapılır: halka temel, çapraz beton ayaklar, kum saati gibi daralıp genişleyen ince beton kabuk, santral binaları ve kuleden yükselen beyaz buhar',
    yap(seed = 1) {
      const r = rng(seed * 4421);
      const H = 110 + Math.round(r() * 2) * 10, Rb = Math.round(H * .38), Rt = Math.round(H * .23), Rm = Math.round(H * .21), yt = H * .78, y0 = 9, n = 16, P = [];
      const k = (id, tip, poz, boy, malzeme, ek = {}) => { P.push({ id, tip, poz: poz.map(r1), boy: boy.map(r1), malzeme, ...ek }); return id; };
      const rad = y => y < yt ? Rm + (Rb - Rm) * ((yt - y) / (yt - y0)) ** 2 : Rm + (Rt - Rm) * ((y - yt) / (H - yt)) ** 2;
      [[-260, -220, 70, 18], [-120, -260, 90, 22], [60, -270, 80, 16], [230, -230, 70, 20]].forEach(([x, z, w0, hh], i) => k(`cevre_tepe_${i + 1}`, 'kaya', [x, 0, z], [w0, hh, w0], 'tas', { renk: '#7f8a62' }));
      const saha = k('saha', 'zemin', [20, .02, 10], [Rb * 2 + 120, .1, Rb * 2 + 80], 'toprak', { renk: '#7a6248' });
      const kamyon = [k('kamyon_1', 'kamyon', [Rb + 22, 0, 26], [10, 4, 3.2], 'boya', { renk: '#e0a020' }), k('kamyon_2', 'kamyon', [-Rb - 16, 0, -24], [10, 4, 3.2], 'boya', { renk: '#d8d8d8' })];
      const isci = [k('isci_1', 'insan', [Rb + 8, 0, 20], [1, 1.8, 1], 'boya', { renk: '#f2a516' }), k('isci_2', 'insan', [Rb + 10, 0, 18], [1, 1.8, 1], 'boya', { renk: '#f2a516' }), k('isci_3', 'insan', [Rb + 6, 0, 23], [1, 1.8, 1], 'boya', { renk: '#f2a516' })];
      const temel = k('halka_temel', 'silindir', [0, 0, 0], [Rb * 2 + 8, 1.6, Rb * 2 + 8], 'beton', { renk: '#a9a499' });
      const havuz = k('su_havuzu', 'su', [0, 1.6, 0], [Rb * 1.2, .5, Rb * 1.2], 'su');
      const ayak = [], NA = 20;
      for (let i = 0; i < NA; i++) for (const d of [-1, 1]) { const a0 = i / NA * Math.PI * 2, a1 = a0 + d * Math.PI / NA, R0 = Rb + 2, R1 = rad(y0);
        ayak.push(k(`ayak_${ayak.length + 1}`, 'kablo', [R0 * Math.cos(a0), 1.6, R0 * Math.sin(a0)], [2.4, 2.4, 2.4], 'beton', { son: [R1 * Math.cos(a1), y0, R1 * Math.sin(a1)], renk: '#bdb8ae' })); }
      const kabuk = []; const sh = (H - y0) / n;
      for (let i = 0; i < n; i++) { const y = y0 + i * sh, d = 2 * rad(y + sh / 2); kabuk.push(k(`kabuk_${i + 1}`, 'silindir', [0, y, 0], [d, sh + .2, d], 'beton', { renk: i === n - 1 ? '#c94a3a' : i === n - 2 ? '#f2f0ea' : '#d9d5cc', giris: 'yuksel' })); }
      const vinc = k('vinc', 'vinc', [-Rb - 26, 0, -14], [Rb + 30, H + 26, 5], 'celik', { renk: '#e2b23a' });
      const X = Rb + 70;
      const reaktor = [k('reaktor', 'silindir', [X, 0, -10], [36, 34, 36], 'beton', { renk: '#e8e4da' }), k('reaktor_kubbe', 'kubbe', [X, 34, -10], [36, 16, 36], 'beton', { renk: '#e8e4da' }),
        k('turbin_binasi', 'kutu', [X + 2, 0, 34], [44, 22, 26], 'boya', { renk: '#7d97b3' }), k('baca', 'silindir', [X + 26, 0, 52], [5, 60, 5], 'boya', { renk: '#e9e6df' }),
        k('su_borusu_1', 'boru', [Rb / 2 + X / 2, 0, 6], [X - Rb - 4, 4, 4], 'celik', { renk: '#7d858e' }), k('su_borusu_2', 'boru', [Rb / 2 + X / 2, 0, 14], [X - Rb - 4, 4, 4], 'celik', { renk: '#7d858e' })];
      const buhar = [k('buhar_1', 'duman', [0, H, 0], [Rt * 1.4, Rt * 1.4, Rt * 1.4], 'boya', { renk: '#f4f6f8' }), k('buhar_2', 'duman', [4, H + Rt * .9, 3], [Rt * 1.8, Rt * 1.8, Rt * 1.8], 'boya', { renk: '#f4f6f8' }), k('buhar_3', 'duman', [10, H + Rt * 2, 6], [Rt * 2.2, Rt * 2.2, Rt * 2.2], 'boya', { renk: '#f4f6f8' })];
      const hat = [], dir = [];
      for (let i = 0; i < 3; i++) dir.push(k(`enerji_diregi_${i + 1}`, 'kule', [X + 30 + i * 40, 0, 50 + i * 22], [6, 34, 6], 'celik', { renk: '#9aa3ab' }));
      for (let i = 0; i < 2; i++) for (const dz of [-2.5, 2.5]) hat.push(k(`hat_${hat.length + 1}`, 'kablo', [X + 30 + i * 40, 33, 50 + i * 22 + dz], [.3, .3, .3], 'metal', { son: [X + 70 + i * 40, 33, 72 + i * 22 + dz], renk: '#2c2f36' }));
      const adim = [
        { ekle: [saha, ...kamyon, ...isci], kamera: 'genis', odak: '*', etiket: 'ŞANTİYE', karakter: 'dusun', icerik: `bir enerji santralinin yanına ${H} metrelik soğutma kulesi için dev bir saha açılır`, varsayilan: `${H} metrelik soğutma kulesi nasıl yapılır? Önce saha açılır.` },
        { ekle: [temel, havuz], kamera: 'ust', odak: '*', etiket: 'HALKA TEMEL', karakter: 'goster', icerik: `${Rb * 2} metre çapında halka bir temel dökülür, ortasına soğuyan suyun toplanacağı havuz yapılır`, varsayilan: `${Rb * 2} metre çapında halka temel dökülür, ortası su havuzu olur.` },
        { ekle: [vinc, ...ayak], kamera: 'yan', odak: '*', etiket: 'ÇAPRAZ AYAKLAR', karakter: 'goster', icerik: 'temelin üstüne çapraz beton ayaklar dikilir, alttan hava girebilsin diye arası açık kalır', varsayilan: 'Çapraz beton ayaklar dikilir; arası hava girsin diye açık kalır.' },
        { ekle: kabuk.slice(0, 8), kamera: 'yan', odak: '*', etiket: 'KABUK', karakter: 'sasir', icerik: 'ince beton kabuk halka halka dökülür ve yükseldikçe daralır', varsayilan: 'İnce beton kabuk halka halka dökülür, yükseldikçe daralır.' },
        { ekle: kabuk.slice(8), kamera: 'dron', odak: '*', etiket: `${H} M`, karakter: 'sasir', icerik: `kabuk en dar yerden sonra yeniden genişler ve kum saati şeklinde ${H} metreye ulaşır`, varsayilan: `Kabuk yeniden genişler; kum saati şeklinde ${H} metreye ulaşır.` },
        { ekle: [...reaktor], kamera: 'genis', odak: '*', etiket: 'SANTRAL', karakter: 'goster', icerik: 'yanına santral binaları kurulur, sıcak su kalın borularla kuleye taşınır', varsayilan: 'Santral binaları kurulur; sıcak su borularla kuleye gelir.' },
        { ekle: [...buhar], kaldir: [vinc, saha, ...kamyon, ...isci], kamera: 'yan', odak: '*', etiket: 'BUHAR', karakter: 'dusun', icerik: 'vinç sökülür, sıcak su kulede soğurken tepeden beyaz su buharı yükselir; bu duman değil, sadece su buharıdır', varsayilan: 'Tepeden çıkan beyaz bulut duman değil, sadece su buharıdır.' },
        { ekle: [...dir, ...hat], kamera: 'genis', odak: '*', etiket: 'ENERJİ', karakter: 'basparmak', zaman: 'aksam', isik: true, icerik: 'enerji hatları çekilir ve santralin ürettiği elektrik şehirlere akmaya başlar', varsayilan: 'Enerji hatları çekilir; elektrik şehirlere akmaya başlar.' }
      ];
      return {
        ortam: 'kirsal', parcalar: P, adim,
        olcu: { yukseklik: H, taban_cap: Rb * 2 },
        varsayilan: { title: 'Soğutma Kulesi', hook: `${H} metrelik kum saati kule nasıl yapılır?`, outro: 'Sence en zor adım hangisiydi?', yt_title: 'Dev Soğutma Kulesi Adım Adım Nasıl Yapılır?', yt_desc: `Halka temelden beyaz buhara, ${H} metrelik bir santral soğutma kulesinin yapımı. Hangi adım seni şaşırttı?`, hashtags: ['#shorts', '#soğutmakulesi', '#santral', '#mühendislik', '#inşaat', '#nasılyapılır'] }
      };
    }
  },
  piramit: {
    ad: 'Mısır piramidi',
    konu: 'Antik Mısır piramidi nasıl yapılmış olabilir: kumun düzlenmesi, dev taş blokların taşınması, rampa teorisi, kat kat yükselen basamaklar, beyaz kaplama taşları ve altın tepe taşı',
    yap(seed = 1) {
      const r = rng(seed * 6131);
      const B = 110 + Math.round(r() * 2) * 10, H = Math.round(B * .64), n = 12, h = H / n, P = [];
      const k = (id, tip, poz, boy, malzeme, ek = {}) => { P.push({ id, tip, poz: poz.map(r1), boy: boy.map(r1), malzeme, ...ek }); return id; };
      const nil = k('nil_nehri', 'su', [0, -1.5, B + 70], [2400, 1.6, 50], 'su');
      const saha = k('saha', 'zemin', [0, .02, 0], [B + 90, .1, B + 90], 'tas', { renk: '#e2c98f' });
      const isci = []; for (let i = 0; i < 8; i++) isci.push(k(`isci_${i + 1}`, 'insan', [B / 2 + 14 + (i % 4) * 3, 0, B / 2 + 8 + Math.floor(i / 4) * 3], [1, 1.8, 1], 'boya', { renk: '#f1ead8' }));
      const blok = []; for (let i = 0; i < 6; i++) blok.push(k(`tas_blok_${i + 1}`, 'kasa', [B / 2 + 20 + i * 4, 0, B / 2 + 18], [2.4, 1.6, 1.8], 'tas', { renk: '#c8a86a' }));
      const kat = []; for (let i = 0; i < n; i++) { const w = B * (1 - (i + .92) / n) + 2; kat.push(k(`kat_${i + 1}`, 'kutu', [0, i * h, 0], [w, h + .05, w], 'tas', { renk: i % 2 ? '#c9a86b' : '#bf9c5f', giris: 'yuksel' })); }
      const th = 22, L = (H * .62) / Math.sin(th * Math.PI / 180), run = L * Math.cos(th * Math.PI / 180), rx = B / 2 * (1 - .62) + run / 2;
      const rampa = k('rampa', 'kutu', [rx, H * .31, 0], [L, 3, 12], 'toprak', { renk: '#a8865a', don: [0, 0, th] });
      const kizak = k('kizakli_blok', 'kasa', [rx + run / 2 - 4, 1.6, 0], [3, 2, 2.4], 'tas', { renk: '#c8a86a' });
      const cekici = []; for (let i = 0; i < 6; i++) cekici.push(k(`cekici_${i + 1}`, 'insan', [rx + run / 2 - 8 - i * 1.6, 1.6, (i % 2 ? 1 : -1) * 2], [1, 1.8, 1], 'boya', { renk: '#efe6d0' }));
      const kaplama = k('beyaz_kaplama', 'piramit', [0, 0, 0], [B * 1.03, H * 1.03, B * 1.03], 'tas', { renk: '#fbf7ee', giris: 'belir' });
      const tepe = k('altin_tepe_tasi', 'piramit', [0, H * 1.03 - 4, 0], [5.6, 4.4, 5.6], 'metal', { renk: '#e8b923', giris: 'dus' });
      const tapinak = [k('tapinak', 'kutu', [B / 2 + 40, 0, 6], [26, 9, 20], 'tas', { renk: '#e3d3ad' }), k('yol', 'yol', [B / 2 + 40, .05, B / 2 + 30], [8, .2, 60], 'tas', { renk: '#d8c08c', don: [0, 90, 0] })];
      for (let i = 0; i < 5; i++) tapinak.push(k(`sutun_${i + 1}`, 'silindir', [B / 2 + 30 + i * 5, 0, 18], [2, 9, 2], 'tas', { renk: '#efe2c0' }));
      const palmiye = []; for (const [x, z] of [[-B / 2 - 20, B / 2 + 50], [-20, B / 2 + 56], [30, B / 2 + 52], [B / 2 + 70, B / 2 + 44], [B / 2 + 10, B / 2 + 58]]) palmiye.push(k(`palmiye_${palmiye.length + 1}`, 'agac', [x, 0, z], [5, 11, 5], 'bitki'));
      const adim = [
        { ekle: [saha, ...isci], kamera: 'genis', odak: '*', etiket: 'ÇÖL', karakter: 'dusun', icerik: 'Nil nehrinin yanında çöl kumu kaldırılır ve sağlam kaya zemin dümdüz edilir', varsayilan: 'Piramit nasıl yapılmış olabilir? Önce zemin dümdüz edilir.' },
        { ekle: [...blok, kat[0], kat[1]], kamera: 'yan', odak: '*', etiket: 'TAŞ BLOKLAR', karakter: 'goster', icerik: 'tonlarca ağırlıktaki taş bloklar kızaklarla çekilir ve ilk katlar yan yana dizilir', varsayilan: 'Tonlarca ağırlıktaki taşlar kızaklarla çekilip dizilir.' },
        { ekle: [rampa, kizak, ...cekici, kat[2], kat[3], kat[4]], kamera: 'yan', odak: '*', etiket: 'RAMPA', karakter: 'sasir', icerik: 'bir teoriye göre taşlar, piramidin yanına yapılan uzun bir rampadan yukarı çekildi', varsayilan: 'Bir teoriye göre taşlar uzun bir rampadan yukarı çekildi.' },
        { ekle: kat.slice(5, 9), hareket: [{ id: kizak, tip: 'git', hedef: [B / 2 * (1 - .62) + 6, H * .62, 0] }], kamera: 'dron', odak: '*', etiket: 'KAT KAT', karakter: 'goster', icerik: 'piramit her katta biraz daralarak basamak basamak yükselir', varsayilan: 'Piramit her katta biraz daralarak basamak basamak yükselir.' },
        { ekle: [...kat.slice(9)], kamera: 'yan', odak: '*', etiket: 'ZİRVE', karakter: 'sasir', icerik: 'en üst katlar en zor kısımdır, çünkü taşlar artık çok yükseğe taşınmalıdır', varsayilan: 'En üst katlar en zorudur; taşlar artık çok yükseğe çıkar.' },
        { ekle: [kaplama, tepe], kaldir: [rampa, kizak, ...cekici], kamera: 'genis', odak: '*', etiket: 'BEYAZ KAPLAMA', karakter: 'sasir', icerik: 'rampa sökülür, piramit parlatılmış beyaz kaplama taşlarıyla örtülür ve tepeye parlayan bir tepe taşı konur', varsayilan: 'Piramit parlak beyaz taşlarla kaplanır, tepeye parlayan taş konur.' },
        { ekle: [...tapinak, ...palmiye], kaldir: [saha, ...isci, ...blok], kamera: 'genis', odak: '*', etiket: 'TAPINAK', karakter: 'goster', icerik: 'piramidin yanına bir tapınak ve Nil kıyısına uzanan taş bir yol yapılır', varsayilan: 'Yanına bir tapınak ve Nil kıyısına uzanan bir yol yapılır.' },
        { kamera: 'yan', odak: '*', etiket: '4500 YIL', karakter: 'basparmak', zaman: 'aksam', icerik: 'gün batımında beyaz piramit kilometrelerce öteden parlar; Gize piramitleri yaklaşık dört bin beş yüz yıldır ayakta', varsayilan: 'Gize piramitleri yaklaşık dört bin beş yüz yıldır ayakta.' }
      ];
      return {
        ortam: 'col', parcalar: P, adim,
        olcu: { taban: B, yukseklik: H },
        varsayilan: { title: 'Mısır Piramidi', hook: 'Piramitler gerçekten nasıl yapıldı?', outro: 'Sence en zor adım hangisiydi?', yt_title: 'Mısır Piramidi Adım Adım Nasıl Yapıldı?', yt_desc: 'Düz zeminden altın tepe taşına, bir Mısır piramidinin nasıl yapılmış olabileceği. Hangi adım seni şaşırttı?', hashtags: ['#shorts', '#piramit', '#mısır', '#tarih', '#mühendislik', '#nasılyapılır'] }
      };
    }
  },
  fener: {
    ad: 'Deniz feneri',
    konu: 'Fırtınalı denizde kayalık bir adaya deniz feneri nasıl yapılır: kayaya oyulan temel, taş taş yükselen kule, balkon, fener odası ve dev mercek',
    yap(seed = 1) {
      const r = rng(seed * 9091);
      const H = 40 + Math.round(r() * 2) * 5, P = [];
      const k = (id, tip, poz, boy, malzeme, ek = {}) => { P.push({ id, tip, poz: poz.map(r1), boy: boy.map(r1), malzeme, ...ek }); return id; };
      const kaya = [k('ada', 'silindir', [0, -3, 0], [56, 6, 56], 'tas', { renk: '#6d6a64' }), k('ada_kenari', 'silindir', [0, -5, 0], [66, 3, 66], 'tas', { renk: '#5f5c57' })];
      for (const [x, z, s0] of [[22, 18, 9], [-24, -14, 8], [-20, 20, 6], [26, -16, 7], [0, -27, 6], [-28, 4, 5]]) kaya.push(k(`kaya_${kaya.length}`, 'kaya', [x, 0, z], [s0, s0 * .6, s0], 'tas', { renk: '#66625c' }));
      const temel = k('temel', 'silindir', [0, 3, 0], [16, 3, 16], 'beton', { renk: '#a9a499' });
      const seg = []; const n = 5, sh = (H - 6) / n;
      for (let i = 0; i < n; i++) seg.push(k(`kule_${i + 1}`, 'silindir', [0, 6 + i * sh, 0], [11 - i * .9, sh, 11 - i * .9], 'boya', { renk: i % 2 ? '#c0392b' : '#f4f2ee', giris: 'yuksel' }));
      const balkon = k('balkon', 'silindir', [0, H, 0], [10, .8, 10], 'metal', { renk: '#2c2f36' });
      const korkuluk = k('korkuluk', 'halka', [0, H + .8, 0], [10, 1.2, .2], 'metal', { renk: '#2c2f36', don: [90, 0, 0] });
      const oda = k('fener_odasi', 'silindir', [0, H + .8, 0], [6, 5, 6], 'cam', { renk: '#bfe3ff' });
      const mercek = k('mercek', 'lamba', [0, H + .8, 0], [1, 4.4, 1], 'metal');
      const kubbe = k('kubbe', 'kubbe', [0, H + 5.8, 0], [6.6, 3.3, 6.6], 'metal', { renk: '#2c2f36' });
      const ev = k('bekci_evi', 'ev', [12, 3, 10], [10, 7, 8], 'boya', { renk: '#e9dfcc' });
      const iskele = k('iskele', 'kutu', [30, -.5, -6], [18, 1.2, 5], 'ahsap', { renk: '#7a5c3e' });
      const tekne = k('malzeme_teknesi', 'gemi', [48, -1, -12], [22, 5, 7], 'boya', { renk: '#2f5d8a' });
      const vinc = k('vinc', 'vinc', [-9, 3, 6], [20, H + 14, 3], 'celik', { renk: '#e2b23a' });
      const isci = [k('isci_1', 'insan', [6, 3, -8], [1, 1.8, 1], 'boya', { renk: '#f2a516' }), k('isci_2', 'insan', [8, 3, -7], [1, 1.8, 1], 'boya', { renk: '#f2a516' })];
      const gemi = k('gemi', 'gemi', [-110, -1.5, 80], [60, 12, 12], 'celik', { renk: '#7d858e' });
      const adim = [
        { ekle: [iskele, tekne, ...isci], kamera: 'genis', odak: '*', etiket: 'ADA', karakter: 'dusun', icerik: 'denizin ortasındaki çıplak kayalık adaya malzeme teknelerle taşınır, önce bir iskele kurulur', varsayilan: 'Bu kayalığa nasıl fener yapılır? Önce tekneler için iskele kurulur.' },
        { ekle: [temel], kamera: 'alcak', odak: 'temel', etiket: 'TEMEL', karakter: 'goster', icerik: 'kaya oyulur ve fırtınaya dayanacak yuvarlak beton temel dökülür', varsayilan: 'Kaya oyulur, fırtınaya dayanacak yuvarlak bir temel dökülür.' },
        { ekle: [vinc, seg[0], seg[1]], kamera: 'yan', odak: '*', etiket: 'KULE', karakter: 'goster', icerik: 'kule aşağıda kalın başlar, halka halka yukarı örülür', varsayilan: 'Kule altta kalın başlar ve halka halka yukarı örülür.' },
        { ekle: [seg[2], seg[3], seg[4]], kamera: 'alcak', odak: '*', etiket: `${H} M`, karakter: 'sasir', icerik: `kule incelerek ${H} metreye çıkar, kırmızı beyaz şeritler gündüz uzaktan seçilir`, varsayilan: `Kule incelerek ${H} metreye çıkar, şeritleri gündüz uzaktan görünür.` },
        { ekle: [balkon, korkuluk, oda, kubbe], kamera: 'alcak', odak: 'fener_odasi', etiket: 'FENER ODASI', karakter: 'goster', icerik: 'tepeye balkon, cam fener odası ve metal kubbe takılır', varsayilan: 'Tepeye balkon, cam fener odası ve metal kubbe takılır.' },
        { ekle: [mercek, ev], kaldir: [vinc, tekne, ...isci], kamera: 'genis', odak: '*', etiket: 'MERCEK', karakter: 'dusun', icerik: 'odaya ışığı kilometrelerce uzağa yollayan dev mercek yerleştirilir, bekçi evi yapılır', varsayilan: 'Odaya ışığı kilometrelerce uzağa yollayan dev mercek konur.' },
        { ekle: [gemi], hareket: [{ id: gemi, tip: 'git', hedef: [110, -1.5, 95] }], kamera: 'genis', odak: '*', etiket: 'IŞIK', karakter: 'basparmak', zaman: 'aksam', isik: true, icerik: 'gece fener yanar ve kayalığa yaklaşan gemiye güvenli yolu gösterir', varsayilan: 'Gece fener yanar ve gemilere kayalıktan uzak durmayı söyler.' }
      ];
      return {
        ortam: 'deniz', parcalar: P, adim,
        olcu: { yukseklik: H + 9, kule: H },
        varsayilan: { title: 'Deniz Feneri', hook: 'Kayalığın ortasına fener nasıl yapılır?', outro: 'Sence en zor adım hangisiydi?', yt_title: 'Deniz Feneri Adım Adım Nasıl Yapılır?', yt_desc: `Kayalık adadan dev merceğe, ${H} metrelik bir deniz fenerinin yapımı. Hangi adım seni şaşırttı?`, hashtags: ['#shorts', '#denizfeneri', '#deniz', '#mühendislik', '#nasılyapılır', '#inşaat'] }
      };
    }
  },
  teleferik: {
    ad: 'Dağ teleferiği',
    konu: 'Karlı bir dağın zirvesine teleferik nasıl yapılır: alt istasyon, helikopterle taşınan çelik direkler, zirvedeki üst istasyon, kalın çelik halatlar ve havada süzülen kabinler',
    yap(seed = 1) {
      const r = rng(seed * 7717);
      const Hm = 120 + Math.round(r() * 2) * 10, xm = 150, rm = 100, P = [];
      const k = (id, tip, poz, boy, malzeme, ek = {}) => { P.push({ id, tip, poz: poz.map(r1), boy: boy.map(r1), malzeme, ...ek }); return id; };
      const gh = x => Math.max(0, Hm * (1 - Math.abs(x - xm) / rm));
      k('dag', 'dag', [xm, 0, 0], [rm * 2, Hm, rm * 2], 'tas', { renk: '#a3aeb9' });
      for (const [x, z] of [[-70, 34], [-82, 14], [-62, 52], [-88, 40]]) k(`dag_evi_${x}_${z}`, 'ev', [x, 0, z], [9, 7, 8], 'ahsap', { renk: '#8a5a3a' });
      const saha = k('saha', 'zemin', [-34, .02, 0], [56, .1, 44], 'toprak', { renk: '#8a7560' });
      const kamyon = [k('kamyon_1', 'kamyon', [-24, 0, 20], [10, 4, 3.2], 'boya', { renk: '#e0a020' }), k('kamyon_2', 'kamyon', [-50, 0, -16], [10, 4, 3.2], 'boya', { renk: '#d8d8d8' })];
      const isci = [k('isci_1', 'insan', [-20, 0, 12], [1, 1.8, 1], 'boya', { renk: '#f2a516' }), k('isci_2', 'insan', [-18, 0, 14], [1, 1.8, 1], 'boya', { renk: '#f2a516' }), k('isci_3', 'insan', [-22, 0, 15], [1, 1.8, 1], 'boya', { renk: '#f2a516' })];
      const alt = [k('alt_istasyon', 'kutu', [-44, 0, 0], [20, 9, 16], 'beton', { renk: '#cfd3d6' }), k('alt_cati', 'kutu', [-42, 9, 0], [25, 1.2, 20], 'boya', { renk: '#c0392b' }),
        k('alt_makara', 'silindir', [-33, 10.4, 0], [8, .8, 8], 'celik', { renk: '#5b6269' })];
      const D = [[10, 24], [75, 28], [115, 26]], dir = [], kol = [], tepe = [];
      D.forEach(([x, H], i) => { const b = gh(x) - 4, y = b + H; tepe.push([x, y]); dir.push(k(`direk_${i + 1}`, 'kule', [x, b, 0], [4.5, H, 4.5], 'celik', { renk: '#8e979f', giris: 'yuksel' })); kol.push(k(`direk_kolu_${i + 1}`, 'kutu', [x, y, 0], [2.4, 1.2, 9], 'celik', { renk: '#5b6269' })); });
      const ust = [k('ust_istasyon', 'kutu', [xm - 2, Hm - 10, 0], [18, 16, 16], 'beton', { renk: '#cfd3d6' }), k('ust_cati', 'kutu', [xm - 2, Hm + 6, 0], [22, 1.2, 20], 'boya', { renk: '#c0392b' }),
        k('seyir_terasi', 'kutu', [xm + 12, Hm + 1, 0], [10, .8, 16], 'ahsap', { renk: '#7a5c3e' })];
      const pts = [[-33, 11.2], [tepe[0][0], tepe[0][1] + .6], [tepe[1][0], tepe[1][1] + .6], [tepe[2][0], tepe[2][1] + .6], [xm - 11, Hm + 3]];
      const halat = [];
      for (const dz of [-3.6, 3.6]) for (let i = 0; i < pts.length - 1; i++) halat.push(k(`halat_${halat.length + 1}`, 'kablo', [pts[i][0], pts[i][1], dz], [.7, .7, .7], 'celik', { son: [pts[i + 1][0], pts[i + 1][1], dz], renk: '#2c2f36', giris: 'ciz' }));
      const on = (i, t) => [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t];
      const kabin = [], kmove = [];
      const kab = (n, i, t0, t1, dz, renk) => { const [x0, y0] = on(i, t0), [x1, y1] = on(i, t1);
        const a = k(`kabin_kolu_${n}`, 'kutu', [x0, y0 - 3.2, dz], [.35, 3.2, .35], 'celik', { renk: '#3a3f45' }), c = k(`kabin_${n}`, 'kasa', [x0, y0 - 6.6, dz], [4.2, 3.4, 3.2], 'boya', { renk });
        kabin.push(a, c); kmove.push({ id: a, tip: 'git', hedef: [x1, y1 - 3.2, dz] }, { id: c, tip: 'git', hedef: [x1, y1 - 6.6, dz] }); };
      kab(1, 3, .08, .72, 3.6, '#d93a2b'); kab(2, 1, .7, .2, -3.6, '#f2c230'); kab(3, 2, .25, .75, 3.6, '#2f6fd0');
      const heli = k('helikopter', 'helikopter', [tepe[1][0] - 6, tepe[1][1] + 18, 10], [12, 4, 3], 'boya', { renk: '#d65a1e' });
      const yuk = k('tasinan_direk', 'kule', [tepe[1][0] - 4, tepe[1][1] - 10, 10], [3.5, 20, 3.5], 'celik', { renk: '#8e979f' });
      const gezgin = []; for (let i = 0; i < 4; i++) gezgin.push(k(`gezgin_${i + 1}`, 'insan', [xm + 9 + i * 2, Hm + 1.8, -5 + i * 3], [1, 1.8, 1], 'boya', { renk: ['#2f6fd0', '#d93a2b', '#3a9b5c', '#f2c230'][i] }));
      const adim = [
        { ekle: [saha, ...kamyon, ...isci], kamera: 'genis', odak: '*', etiket: 'ŞANTİYE', karakter: 'dusun', icerik: `${Hm} metre yüksekliğindeki karlı bir dağın eteğinde teleferik için saha açılır`, varsayilan: 'Bu karlı zirveye teleferik nasıl yapılır? Önce dağın eteğinde saha açılır.' },
        { ekle: [...alt], kamera: 'yan', odak: 'alt_istasyon', etiket: 'ALT İSTASYON', karakter: 'goster', icerik: 'dağın eteğine alt istasyon yapılır; içine halatı çekecek dev motor ve makara konur', varsayilan: 'Alt istasyon yapılır; içine halatı çekecek dev makara konur.' },
        { ekle: [dir[0], kol[0], dir[1], kol[1], heli, yuk], kamera: 'yan', odak: '*', etiket: 'HELİKOPTER', karakter: 'sasir', icerik: 'yol olmayan yamaçlara çelik direkler parça parça helikopterle taşınır ve dikilir', varsayilan: 'Yol olmayan yamaçlara çelik direkler helikopterle taşınır.' },
        { ekle: [dir[2], kol[2]], hareket: [{ id: heli, tip: 'git', hedef: [tepe[2][0] - 6, tepe[2][1] + 18, 10] }, { id: yuk, tip: 'git', hedef: [tepe[2][0] - 4, tepe[2][1] - 10, 10] }], kamera: 'dron', odak: '*', etiket: 'DİREKLER', karakter: 'goster', icerik: 'her direk bir öncekinden daha yükseğe, dağın sarp yamacına dikilir', varsayilan: 'Her direk bir öncekinden daha yükseğe, sarp yamaca dikilir.' },
        { ekle: [...ust], kaldir: [heli, yuk], kamera: 'yan', odak: '*', etiket: 'ZİRVE İSTASYONU', karakter: 'sasir', icerik: `zirveye, ${Hm} metre yükseğe üst istasyon ve bir seyir terası yapılır`, varsayilan: 'Zirveye üst istasyon ve bir seyir terası yapılır.' },
        { ekle: [...halat], kamera: 'yan', odak: '*', etiket: 'ÇELİK HALAT', karakter: 'goster', icerik: 'iki istasyon arasına direklerin üstünden geçen kalın çelik halatlar çekilir', varsayilan: 'İstasyonlar arasına direklerin üstünden kalın çelik halatlar çekilir.' },
        { ekle: [...kabin], kaldir: [saha, ...kamyon, ...isci], kamera: 'yan', odak: '*', etiket: 'KABİNLER', karakter: 'goster', icerik: 'halatlara renkli kabinler asılır, iş makineleri sahadan çekilir', varsayilan: 'Halatlara renkli kabinler asılır, iş makineleri sahadan çekilir.' },
        { ekle: [...gezgin], hareket: kmove, kamera: 'yan', odak: '*', etiket: `${Hm} M`, karakter: 'basparmak', zaman: 'aksam', isik: true, icerik: 'kabinler havada süzülerek yolcuları birkaç dakikada zirveye taşır', varsayilan: 'Kabinler havada süzülür, yolcuları birkaç dakikada zirveye çıkarır.' }
      ];
      return {
        ortam: 'kar', parcalar: P, adim,
        olcu: { yukseklik: Hm, uzunluk: xm + 50 },
        varsayilan: { title: 'Dağ Teleferiği', hook: 'Bu zirveye teleferik nasıl yapılır?', outro: 'Sence en zor adım hangisiydi?', yt_title: 'Dağ Teleferiği Adım Adım Nasıl Yapılır?', yt_desc: `Dağ eteğinden ${Hm} metrelik zirveye, bir teleferiğin yapımı. Hangi adım seni şaşırttı?`, hashtags: ['#shorts', '#teleferik', '#dağ', '#mühendislik', '#inşaat', '#nasılyapılır'] }
      };
    }
  },
  havalimani: {
    ad: 'Havalimanı',
    konu: 'Boş bir araziye havalimanı nasıl yapılır: kilometrelerce düzlenen arazi, kalın katmanlı pist, cam terminal, kontrol kulesi, pist ışıkları ve ilk inen uçak',
    yap(seed = 1) {
      const r = rng(seed * 6343);
      const L = 240 + Math.round(r() * 2) * 20, W = 26, P = [];
      const k = (id, tip, poz, boy, malzeme, ek = {}) => { P.push({ id, tip, poz: poz.map(r1), boy: boy.map(r1), malzeme, ...ek }); return id; };
      const saha = k('saha', 'zemin', [0, .02, 40], [L + 20, .1, 110], 'toprak', { renk: '#8a7560' });
      const kamyon = [k('kamyon_1', 'kamyon', [-60, 0, 18], [10, 4, 3.2], 'boya', { renk: '#e0a020' }), k('kamyon_2', 'kamyon', [20, 0, -14], [10, 4, 3.2], 'boya', { renk: '#e0a020' }), k('silindir_araci', 'kamyon', [70, 0, 8], [8, 3.4, 3], 'boya', { renk: '#d8d8d8' })];
      const isci = [k('isci_1', 'insan', [-40, 0, 14], [1, 1.8, 1], 'boya', { renk: '#f2a516' }), k('isci_2', 'insan', [-37, 0, 16], [1, 1.8, 1], 'boya', { renk: '#f2a516' }), k('isci_3', 'insan', [40, 0, 60], [1, 1.8, 1], 'boya', { renk: '#f2a516' })];
      const altlik = k('pist_altligi', 'zemin', [0, .1, 0], [L, .1, W + 6], 'beton', { renk: '#b9b4a8' });
      const pist = k('pist', 'zemin', [0, .2, 0], [L, .1, W], 'boya', { renk: '#3a3d42' });
      const cizgi = []; for (let x = -L / 2 + 16; x < L / 2 - 10; x += 16) cizgi.push(k(`orta_cizgi_${cizgi.length + 1}`, 'kutu', [x, .27, 0], [8, .05, .8], 'boya', { renk: '#f4f2ee' }));
      for (const sx of [-1, 1]) for (let i = 0; i < 6; i++) cizgi.push(k(`esik_${sx}_${i}`, 'kutu', [sx * (L / 2 - 6), .27, -W / 2 + 3 + i * 4], [9, .05, 1.6], 'boya', { renk: '#f4f2ee' }));
      const taksi = k('taksi_yolu', 'zemin', [0, .15, 34], [L * .7, .1, 12], 'boya', { renk: '#4a4d52' }), apron = k('apron', 'zemin', [10, .15, 58], [90, .1, 28], 'beton', { renk: '#a9a499' });
      const term = [k('terminal', 'kutu', [10, 0, 82], [80, 12, 18], 'cam', { renk: '#8fc3e6' }), k('terminal_cati', 'kutu', [10, 12, 82], [86, 1.4, 24], 'metal', { renk: '#d8dde2' }),
        k('korukler_1', 'kutu', [-10, 4, 68], [3, 3, 12], 'metal', { renk: '#c9cdd2' }), k('korukler_2', 'kutu', [30, 4, 68], [3, 3, 12], 'metal', { renk: '#c9cdd2' })];
      const vinc = k('vinc', 'vinc', [50, 0, 94], [26, 40, 3], 'celik', { renk: '#e2b23a' });
      const kule = [k('kule_govdesi', 'silindir', [-70, 0, 74], [7, 34, 7], 'beton', { renk: '#e6e2da', giris: 'yuksel' }), k('kule_kabini', 'silindir', [-70, 34, 74], [13, 6, 13], 'cam', { renk: '#5aa0d8' }),
        k('kule_catisi', 'silindir', [-70, 40, 74], [14, 1, 14], 'metal', { renk: '#3a3f45' }), k('radar', 'silindir', [-70, 41, 74], [5, .6, 5], 'metal', { renk: '#d93a2b' })];
      const tank = [k('yakit_tanki_1', 'tank', [80, 0, 92], [10, 12, 10], 'metal', { renk: '#e8e8e8' }), k('yakit_tanki_2', 'tank', [94, 0, 92], [10, 12, 10], 'metal', { renk: '#e8e8e8' })];
      const lamba = []; for (let x = -L / 2 + 8; x <= L / 2 - 8; x += 24) for (const z of [-W / 2 - 1.5, W / 2 + 1.5]) lamba.push(k(`pist_lambasi_${lamba.length + 1}`, 'lamba', [x, 0, z], [.6, 1.2, .6], 'metal'));
      const park = [k('park_ucagi_1', 'ucak', [-10, .2, 56], [30, 8, 30], 'boya', { renk: '#f3f4f6', don: [0, 90, 0] }), k('park_ucagi_2', 'ucak', [30, .2, 56], [30, 8, 30], 'boya', { renk: '#f3f4f6', don: [0, 90, 0] })];
      const ucak = k('inen_ucak', 'ucak', [-L / 2 - 30, 26, 0], [34, 9, 34], 'boya', { renk: '#f3f4f6' });
      const adim = [
        { ekle: [saha, ...kamyon, ...isci], kamera: 'genis', odak: '*', etiket: 'ARAZİ', karakter: 'dusun', icerik: `boş arazide ${L} metrelik pist için toprak dümdüz edilir`, varsayilan: 'Bu boş araziye havalimanı nasıl yapılır? Önce toprak dümdüz edilir.' },
        { ekle: [altlik, pist], kamera: 'alcak', odak: 'pist', etiket: 'PİST', karakter: 'goster', icerik: 'onlarca tonluk uçağı taşıyacak kalın beton altlık ve üstüne asfalt pist serilir', varsayilan: 'Uçağın ağırlığını taşıyacak kalın katmanlı bir pist serilir.' },
        { ekle: [...cizgi, taksi], kamera: 'ust', odak: 'pist', etiket: 'ÇİZGİLER', karakter: 'goster', icerik: 'pilotun yerini bulması için orta çizgiler, eşik işaretleri ve taksi yolu çizilir', varsayilan: 'Pilot için orta çizgiler, eşik işaretleri ve taksi yolu çizilir.' },
        { ekle: [apron, vinc, ...term], kamera: 'yan', odak: 'terminal', etiket: 'TERMİNAL', karakter: 'sasir', icerik: 'yolcular için dev cam terminal, kavisli çatı ve uçağa uzanan körükler yapılır', varsayilan: 'Yolcular için dev cam terminal ve uçağa uzanan körükler yapılır.' },
        { ekle: [...kule, ...tank], kamera: 'alcak', odak: 'kule_kabini', etiket: 'KONTROL KULESİ', karakter: 'goster', icerik: 'her uçağı izleyen kontrol kulesi ve yakıt tankları yükselir', varsayilan: 'Her uçağı izleyen kontrol kulesi ve yakıt tankları yükselir.' },
        { ekle: [...lamba, ...park], kaldir: [vinc, ...kamyon, ...isci], kamera: 'yan', odak: 'apron', etiket: 'IŞIKLAR', karakter: 'dusun', icerik: 'pist kenarına ışıklar dizilir, makineler gider, ilk uçaklar apronda bekler', varsayilan: 'Pist ışıkları dizilir ve ilk uçaklar apronda bekler.' },
        { ekle: [ucak], hareket: [{ id: ucak, tip: 'git', hedef: [L / 2 - 40, .2, 0] }], kamera: 'alcak', odak: 'pist', etiket: 'İNİŞ', karakter: 'basparmak', zaman: 'aksam', isik: true, icerik: 'akşam pist ışıkları yanar ve ilk uçak piste süzülerek iner', varsayilan: 'Akşam ışıklar yanar ve ilk uçak piste süzülerek iner.' }
      ];
      return {
        ortam: 'kirsal', parcalar: P, adim,
        olcu: { pist: L, kule: 42 },
        varsayilan: { title: 'Havalimanı', hook: 'Boş araziye havalimanı nasıl yapılır?', outro: 'Sence en zor adım hangisi?', yt_title: 'Boş Arazi Nasıl Havalimanına Dönüşür? ✈️', yt_desc: `${L} metrelik pistten kontrol kulesine, bir havalimanının yapımı. Hangi adım seni şaşırttı?`, hashtags: ['#shorts', '#havalimanı', '#uçak', '#mühendislik', '#nasılyapılır', '#inşaat'] }
      };
    }
  },
  liman: {
    ad: 'Konteyner limanı',
    konu: 'Denizin kenarına dev bir konteyner limanı nasıl yapılır: denize çakılan beton kazıklar, üstüne dökülen rıhtım, raylar üstünde yürüyen dev gemi vinçleri, renk renk konteyner yığınları ve yüklenen ilk gemi',
    yap(seed = 1) {
      const r = rng(seed * 7121);
      const L = 140 + Math.round(r() * 2) * 20, H = 34, P = [];
      const k = (id, tip, poz, boy, malzeme, ek = {}) => { P.push({ id, tip, poz: poz.map(r1), boy: boy.map(r1), malzeme, ...ek }); return id; };
      const kazik = []; for (let x = -L / 2 + 8; x <= L / 2 - 8; x += 16) for (const z of [3, 14, 25, 36, 47]) kazik.push(k(`kazik_${kazik.length + 1}`, 'silindir', [x, -4, z], [3, 7, 3], 'beton', { renk: '#d6d1c4', giris: 'yuksel' }));
      const duba = k('malzeme_dubasi', 'gemi', [-L / 2 - 8, -1.5, -16], [34, 6, 11], 'boya', { renk: '#7d858e' });
      const rihtim = k('rihtim', 'kutu', [0, -1, 26], [L, 4, 52], 'beton', { renk: '#a9a499' });
      const kenar = k('rihtim_kenari', 'kutu', [0, 3, .8], [L, .3, 1.6], 'boya', { renk: '#e2b23a' });
      const baba = []; for (let x = -L / 2 + 10; x <= L / 2 - 10; x += 20) baba.push(k(`baba_${baba.length + 1}`, 'silindir', [x, 3, 2.4], [.9, 1, .9], 'metal', { renk: '#2c2f36' }));
      const kamyon = [k('kamyon_1', 'kamyon', [-30, 3, 24], [10, 4, 3.2], 'boya', { renk: '#e0a020' }), k('kamyon_2', 'kamyon', [25, 3, 30], [10, 4, 3.2], 'boya', { renk: '#d8d8d8', don: [0, 180, 0] })];
      const isci = [k('isci_1', 'insan', [-10, 3, 8], [1, 1.8, 1], 'boya', { renk: '#f2a516' }), k('isci_2', 'insan', [-7, 3, 9], [1, 1.8, 1], 'boya', { renk: '#f2a516' }), k('isci_3', 'insan', [12, 3, 10], [1, 1.8, 1], 'boya', { renk: '#f2a516' })];
      const ray = [k('ray_on', 'kutu', [0, 3, 5], [L, .25, .7], 'metal', { renk: '#5a6068' }), k('ray_arka', 'kutu', [0, 3, 21], [L, .25, .7], 'metal', { renk: '#5a6068' })];
      const yardim = k('kule_vinc', 'vinc', [L / 2 - 12, 3, 40], [30, H + 16, 3], 'celik', { renk: '#e2b23a' });
      const VX = L > 150 ? [-48, 0, 48] : [-36, 18], VR = ['#c9472f', '#2f6fb0', '#c9472f'];
      const ayak = [], kiris = [], bom = [], kabin = [], halat = [];
      VX.forEach((x, i) => {
        const c = VR[i];
        for (const dx of [-7, 7]) for (const z of [5, 21]) ayak.push(k(`vinc${i + 1}_ayak_${ayak.length % 4 + 1}`, 'kutu', [x + dx, 3.25, z], [1.8, H, 1.8], 'boya', { renk: c, giris: 'yuksel' }));
        for (const z of [5, 21]) ayak.push(k(`vinc${i + 1}_capraz_${z}`, 'kutu', [x, 14, z], [14, 1.2, 1.2], 'boya', { renk: c }));
        kiris.push(k(`vinc${i + 1}_kiris`, 'kutu', [x, H + 3.25, 13], [16, 2.4, 18.4], 'boya', { renk: c }));
        bom.push(k(`vinc${i + 1}_bom`, 'kutu', [x, H + 5.65, -8], [3, 2, 66], 'boya', { renk: c }));
        kabin.push(k(`vinc${i + 1}_makine`, 'kutu', [x, H + 7.65, 18], [6, 4, 8], 'boya', { renk: '#eef0f2' }));
        halat.push(k(`vinc${i + 1}_halat`, 'kablo', [x, H + 5.6, -12], [.4, .4, .4], 'celik', { son: [x, 12, -12], renk: '#2c2f36' }));
      });
      const RENK = ['#c9472f', '#2f6fb0', '#e0a020', '#3c8f5a', '#8a8f96', '#e07a2f', '#7a3f8f', '#2a9d9a'];
      const kont1 = [], kont2 = [], ust = [];
      const cols = []; for (let x = -L / 2 + 12; x <= L / 2 - 30; x += 14) cols.push(x);
      [31, 34, 37, 40, 44, 47].forEach((z, ri) => cols.forEach((x, ci) => {
        const n = 1 + Math.floor(r() * 3);
        for (let h = 0; h < n; h++) { const id = k(`konteyner_${ri + 1}_${ci + 1}_${h + 1}`, 'kutu', [x, 3 + h * 2.6, z], [12, 2.6, 2.5], 'boya', { renk: RENK[Math.floor(r() * RENK.length)] });
          (ri < 3 ? kont1 : kont2).push(id); if (ri === 0 && h === n - 1) ust.push([id, x, 3 + h * 2.6]); }
      }));
      const ofis = k('liman_ofisi', 'bina', [L / 2 - 10, 3, 46], [12, 9, 9], 'boya', { renk: '#e9dfcc' });
      const lamba = []; for (const x of [-L / 2 + 4, 0, L / 2 - 4]) lamba.push(k(`projektor_${lamba.length + 1}`, 'lamba', [x, 3, 28], [1, 20, 1], 'metal'));
      const gemi = k('konteyner_gemisi', 'gemi', [0, -1.5, -12], [110, 12, 18], 'celik', { renk: '#2f5d8a' });
      const gy = 12 * .795 - 12 * .28 + .05, hedef = [[-11, -16], [1.1, -12], [13.2, -8], [25.3, -14]];
      const yukle = ust.slice(0, 4).map(([id], i) => ({ id, tip: 'git', hedef: [hedef[i][0], r1(gy), hedef[i][1]] }));
      const adim = [
        { ekle: [...kazik, duba], kamera: 'alcak', odak: 'kazik_13', etiket: 'KAZIKLAR', karakter: 'dusun', icerik: 'deniz kenarında limanın yükünü taşıyacak yüzlerce beton kazık deniz dibine çakılır', varsayilan: 'Denize liman nasıl yapılır? Önce dibe beton kazıklar çakılır.' },
        { ekle: [rihtim, kenar, ...baba, ...kamyon, ...isci], kaldir: [duba], kamera: 'alcak', odak: 'rihtim', etiket: 'RIHTIM', karakter: 'goster', icerik: `kazıkların üstüne ${L} metre uzunluğunda kalın beton rıhtım dökülür, gemiler için babalar takılır`, varsayilan: `Kazıkların üstüne ${L} metrelik kalın beton rıhtım dökülür.` },
        { ekle: [...ray, yardim, ...ayak], kamera: 'yan', odak: '*', etiket: 'RAYLAR', karakter: 'goster', icerik: 'rıhtıma çelik raylar döşenir, dev gemi vinçlerinin ayakları rayların üstünde yükselir', varsayilan: 'Raylar döşenir, dev vinçlerin ayakları yükselir.' },
        { ekle: [...kiris, ...bom, ...kabin, ...halat], kamera: 'alcak', odak: bom[0], etiket: `${H + 8} M`, karakter: 'sasir', icerik: `ayakların üstüne kiriş, denize uzanan ${66} metrelik bom ve makine dairesi takılır, vinçler ${H + 8} metreye ulaşır`, varsayilan: `Denize uzanan bomlarla vinçler ${H + 8} metreye ulaşır.` },
        { ekle: [...kont1, ofis, ...lamba], kaldir: [yardim, ...isci], kamera: 'ust', odak: '*', etiket: 'KONTEYNERLER', karakter: 'goster', icerik: 'arka sahaya renk renk konteynerler üst üste dizilir, liman ofisi ve projektörler kurulur', varsayilan: 'Arka sahaya renk renk konteynerler üst üste dizilir.' },
        { ekle: [gemi, ...kont2], kamera: 'genis', odak: '*', etiket: 'GEMİ', karakter: 'sasir', icerik: 'saha konteynerlerle dolarken ilk dev konteyner gemisi rıhtıma yanaşır ve babalara bağlanır', varsayilan: 'İlk dev konteyner gemisi rıhtıma yanaşır.' },
        { hareket: [...yukle, { id: kamyon[0], tip: 'git', hedef: [L / 2 - 20, 3, 12] }], kamera: 'alcak', odak: 'konteyner_gemisi', etiket: 'YÜKLEME', karakter: 'basparmak', zaman: 'aksam', isik: true, icerik: 'akşam projektörler yanar, vinçler konteynerleri tek tek gemiye yükler', varsayilan: 'Akşam vinçler konteynerleri tek tek gemiye yükler.' }
      ];
      return {
        ortam: 'deniz', parcalar: P, adim,
        olcu: { rihtim: L, vinc: H + 8, konteyner: kont1.length + kont2.length },
        varsayilan: { title: 'Konteyner Limanı', hook: 'Denize liman nasıl yapılır?', outro: 'Sence en zor adım hangisi?', yt_title: 'Deniz Nasıl Dev Bir Limana Dönüşür? 🚢', yt_desc: `Denize çakılan kazıklardan dev gemi vinçlerine, ${L} metrelik bir konteyner limanının yapımı. Hangi adım seni şaşırttı?`, hashtags: ['#shorts', '#liman', '#gemi', '#mühendislik', '#nasılyapılır', '#inşaat'] }
      };
    }
  },
  su_kulesi: {
    ad: 'Su kulesi',
    konu: 'Bir kasabaya su kulesi nasıl yapılır: beton temeller, dört çelik ayak, çapraz bağlantılar, binlerce ton suyu taşıyan dev hazne ve evlere uzanan borular; su yerçekimiyle akar, pompa gerekmez',
    yap(seed = 1) {
      const r = rng(seed * 8317);
      const H = 28 + Math.round(r() * 2) * 4, D = 16, HZ = 10, ton = Math.round(Math.PI * (D / 2) ** 2 * HZ / 100) * 100, P = [];
      const k = (id, tip, poz, boy, malzeme, ek = {}) => { P.push({ id, tip, poz: poz.map(r1), boy: boy.map(r1), malzeme, ...ek }); return id; };
      const EV = [[-36, -8], [-34, 10], [-16, -34], [12, -36], [34, 8], [36, -14]];
      EV.forEach(([x, z], i) => k(`cevre_ev_${i + 1}`, 'ev', [x, 0, z], [9, 7, 8], 'boya', { renk: ['#e9dfcc', '#d9c2a5', '#f0e6d6', '#cfd8dc'][i % 4], don: [0, Math.round(Math.atan2(-x, -z) * 57.3), 0] }));
      const saha = k('saha', 'zemin', [0, .02, 0], [34, .1, 34], 'toprak', { renk: '#8a7158' });
      const kamyon = [k('beton_mikseri', 'kamyon', [16, 0, 8], [9, 4, 3], 'boya', { renk: '#e0a020' }), k('kamyon', 'kamyon', [-15, 0, -10], [9, 4, 3], 'boya', { renk: '#d8d8d8' })];
      const isci = [k('isci_1', 'insan', [4, 0, 12], [1, 1.8, 1], 'boya', { renk: '#f2a516' }), k('isci_2', 'insan', [6, 0, 13], [1, 1.8, 1], 'boya', { renk: '#f2a516' }), k('isci_3', 'insan', [-6, 0, 12], [1, 1.8, 1], 'boya', { renk: '#f2a516' })];
      const A = 8, B = 5, Y0 = 1.5, C = '#4a7fb5';
      const temel = [k('orta_temel', 'silindir', [0, 0, 0], [6, Y0, 6], 'beton', { renk: '#a9a499' })];
      const KO = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      KO.forEach(([sx, sz], i) => temel.push(k(`temel_${i + 1}`, 'kutu', [sx * A, 0, sz * A], [4, Y0, 4], 'beton', { renk: '#a9a499' })));
      const ayak = KO.map(([sx, sz], i) => k(`ayak_${i + 1}`, 'kablo', [sx * A, Y0, sz * A], [1.3, 1.3, 1.3], 'boya', { son: [sx * B, H, sz * B], renk: C }));
      const at = (sx, sz, y) => { const t = (y - Y0) / (H - Y0), w = A + (B - A) * t; return [sx * w, y, sz * w]; };
      const boru = k('yukselen_boru', 'silindir', [0, Y0, 0], [1.6, H - Y0, 1.6], 'metal', { renk: '#8a939c' });
      const vinc = k('vinc', 'vinc', [-20, 0, -20], [28, H + 22, 3], 'celik', { renk: '#e2b23a' });
      const capraz = [], L = [Y0 + (H - Y0) * .36, Y0 + (H - Y0) * .7];
      L.forEach((y, li) => KO.forEach(([sx, sz], i) => { const [tx, tz] = KO[(i + 1) % 4]; capraz.push(k(`kusak_${li + 1}_${i + 1}`, 'kablo', at(sx, sz, y), [.8, .8, .8], 'boya', { son: at(tx, tz, y), renk: C })); }));
      const ys = [Y0, ...L, H];
      for (let s = 0; s < 3; s++) KO.forEach(([sx, sz], i) => { const [tx, tz] = KO[(i + 1) % 4]; capraz.push(k(`capraz_${s + 1}_${i + 1}`, 'kablo', at(sx, sz, ys[s]), [.5, .5, .5], 'celik', { son: at(tx, tz, ys[s + 1]), renk: '#c9cdd2' })); });
      const merdiven = k('merdiven', 'kablo', [A + 1, 0, 0], [.4, .4, .4], 'metal', { son: [B + .8, H, 0], renk: '#2c2f36' });
      const taban = k('hazne_tabani', 'silindir', [0, H, 0], [D - 2, 1, D - 2], 'boya', { renk: '#e8ecef' });
      const hazne = k('hazne', 'silindir', [0, H + 1, 0], [D, HZ, D], 'boya', { renk: '#e8ecef', giris: 'yuksel' });
      const balkon = k('balkon', 'silindir', [0, H + .6, 0], [D + 3, .4, D + 3], 'metal', { renk: '#2c2f36' });
      const korkuluk = k('korkuluk', 'halka', [0, H + 1, 0], [D + 3, 1.2, .2], 'metal', { renk: '#2c2f36', don: [90, 0, 0] });
      const serit = k('serit', 'silindir', [0, H + 1 + HZ * .55, 0], [D + .3, 2, D + .3], 'boya', { renk: '#2f6fb0' });
      const kubbe = k('kubbe', 'kubbe', [0, H + 1 + HZ, 0], [D, D / 2, D], 'boya', { renk: '#e8ecef' });
      const isik = k('ikaz_lambasi', 'lamba', [0, H + 1 + HZ + D / 2, 0], [.6, 1.4, .6], 'metal');
      const hat = [k('ana_boru', 'boru', [0, 0, 0], [3, .9, .9], 'metal', { renk: '#5a6068' })];
      EV.forEach(([x, z], i) => { const m = Math.hypot(x, z); hat.push(k(`su_hatti_${i + 1}`, 'kablo', [0, .3, 0], [.6, .6, .6], 'metal', { son: [x * (m - 5) / m, .3, z * (m - 5) / m], renk: '#3a87c8' })); });
      const adim = [
        { ekle: [saha, ...kamyon, ...isci, ...temel], kamera: 'alcak', odak: '*', etiket: 'TEMEL', karakter: 'dusun', icerik: 'kasabanın en yüksek tepesine dört köşe ve ortada beton temel dökülür', varsayilan: 'Kasabaya su kulesi nasıl yapılır? Önce dört temel dökülür.' },
        { ekle: [vinc, ...ayak, boru], kamera: 'yan', odak: '*', etiket: 'AYAKLAR', karakter: 'goster', icerik: `dört çelik ayak içe doğru eğilerek ${H} metreye yükselir, ortadan su borusu çıkar`, varsayilan: `Dört çelik ayak içe eğilerek ${H} metreye yükselir.` },
        { ekle: [...capraz, merdiven], kamera: 'alcak', odak: '*', etiket: 'ÇAPRAZLAR', karakter: 'sasir', icerik: 'ayaklar rüzgâra karşı yatay kuşaklar ve çapraz çeliklerle birbirine bağlanır', varsayilan: 'Rüzgâra dayanması için ayaklar çaprazlarla bağlanır.' },
        { ekle: [taban, balkon, korkuluk, hazne], kamera: 'alcak', odak: 'hazne', etiket: `${ton} TON`, karakter: 'sasir', icerik: `tepeye ${ton} ton suyu taşıyacak dev çelik hazne ve bakım balkonu kurulur`, varsayilan: `Tepeye ${ton} ton su alan dev hazne kurulur.` },
        { ekle: [serit, kubbe, isik], kaldir: [vinc, ...kamyon, ...isci, saha], kamera: 'genis', odak: '*', etiket: 'KUBBE', karakter: 'goster', icerik: 'hazne yuvarlak kubbeyle kapanır, uçaklar için ikaz lambası takılır, vinç sökülür', varsayilan: 'Hazne kubbeyle kapanır, vinç sökülür.' },
        { ekle: hat, kamera: 'genis', odak: '*', etiket: 'POMPASIZ', karakter: 'basparmak', zaman: 'aksam', isik: true, icerik: 'borular evlere uzanır; su yüksekten aktığı için pompa olmadan her musluğa ulaşır', varsayilan: 'Su yüksekten akar, pompasız her eve ulaşır.' }
      ];
      return {
        ortam: 'kirsal', parcalar: P, adim,
        olcu: { yukseklik: H + 1 + HZ + D / 2, hazne_ton: ton },
        varsayilan: { title: 'Su Kulesi', hook: 'Su kuleleri neden bu kadar yüksek?', outro: 'Sence en zor adım hangisi?', yt_title: 'Su Kulesi Pompasız Nasıl Çalışır? 🤔', yt_desc: `Beton temelden ${ton} tonluk hazneye, bir su kulesinin yapımı ve suyun pompasız evlere akışı. Hangi adım seni şaşırttı?`, hashtags: ['#shorts', '#sukulesi', '#mühendislik', '#nasılyapılır', '#inşaat', '#su'] }
      };
    }
  },
  uzay_istasyonu: {
    ad: 'Uzay istasyonu',
    konu: 'Dünyanın 400 kilometre üstünde uzay istasyonu nasıl kurulur: roketlerle parça parça taşınan modüller, uzayda birleştirilen kafes, açılan dev güneş panelleri, robot kol, uzay yürüyüşü ve kenetlenen ikmal kapsülü',
    yap(seed = 1) {
      const r = rng(seed * 9173);
      const W = 64 + Math.round(r() * 2) * 8, Y = 6, P = [];
      const k = (id, tip, poz, boy, malzeme, ek = {}) => { P.push({ id, tip, poz: poz.map(r1), boy: boy.map(r1), malzeme, ...ek }); return id; };
      const D = 4.4, BEYAZ = '#eef0f2';
      const m1 = k('modul_1', 'kapsul', [-8, 0, 0], [12, D, D], 'metal', { renk: BEYAZ });
      const dug = k('dugum', 'silindir', [0, -.3, 0], [5.4, 5, 5.4], 'metal', { renk: '#d9dde2' });
      const m2 = k('modul_2', 'kapsul', [8, 0, 0], [12, D, D], 'metal', { renk: BEYAZ });
      const m3 = k('modul_3', 'kapsul', [20, 0, 0], [10, D * .9, D * .9], 'metal', { renk: '#e6e2da' });
      const lab = k('laboratuvar', 'silindir', [0, -9, 0], [4, 9, 4], 'metal', { renk: '#e6e2da' });
      const kubbe = k('gozlem_kubbesi', 'kubbe', [8, D - .2, 0], [2.4, 1.2, 2.4], 'cam', { renk: '#9fd0f5' });
      const ayak = [k('kafes_baglanti_1', 'kutu', [-4, D, 0], [1.2, Y - D, 1.2], 'metal', { renk: '#8a939c' }), k('kafes_baglanti_2', 'kutu', [4, D, 0], [1.2, Y - D, 1.2], 'metal', { renk: '#8a939c' })];
      const kafes = k('kafes', 'kutu', [0, Y, 0], [W, 1.6, 1.6], 'metal', { renk: '#a9b0b8' });
      const rad = [-1, 1].map(s => k(`radyator_${s > 0 ? 2 : 1}`, 'kutu', [s * 14, Y + 1.6, 0], [6, .12, 9], 'boya', { renk: '#f4f4f2' }));
      const panel = []; for (const x of [-W / 2 + 4, -W / 2 + 12, W / 2 - 12, W / 2 - 4]) for (const s of [-1, 1]) panel.push(k(`gunes_paneli_${panel.length + 1}`, 'kutu', [x, Y + .6, s * 10.5], [6.4, .15, 18], 'boya', { renk: '#3a6fc4', giris: 'buyu' }));
      const pdirek = []; for (const x of [-W / 2 + 4, -W / 2 + 12, W / 2 - 12, W / 2 - 4]) pdirek.push(k(`panel_mili_${pdirek.length + 1}`, 'kutu', [x, Y + .4, 0], [.5, .5, 39], 'metal', { renk: '#8a939c' }));
      const kol = [k('robot_kol_1', 'kablo', [12, Y + 1.6, 0], [.7, .7, .7], 'boya', { son: [16, Y + 8, 3], renk: BEYAZ }), k('robot_kol_2', 'kablo', [16, Y + 8, 3], [.6, .6, .6], 'boya', { son: [22, Y + 4, 5], renk: BEYAZ })];
      const ast = [k('astronot_1', 'insan', [21.5, Y + 3.2, 5], [1, 1.8, 1], 'boya', { renk: '#f4f4f2' }), k('astronot_2', 'insan', [-6, D, 1.4], [1, 1.8, 1], 'boya', { renk: '#f4f4f2' })];
      const kapsul = k('ikmal_kapsulu', 'kapsul', [-70, .4, 0], [6, 3.6, 3.6], 'metal', { renk: '#d9d2c2' });
      const adim = [
        { ekle: [m1, dug], kamera: 'yan', odak: '*', etiket: 'ÇEKİRDEK', karakter: 'dusun', icerik: 'roketle fırlatılan ilk modül ve bağlantı düğümü dünyanın 400 kilometre üstünde birleşir', varsayilan: 'Uzay istasyonu nasıl kurulur? İlk modül roketle gelir.' },
        { ekle: [m2, m3, lab, kubbe], kamera: 'alcak', odak: '*', etiket: 'MODÜLLER', karakter: 'goster', icerik: 'her biri ayrı roketle gelen yaşam, laboratuvar ve gözlem modülleri uç uca kenetlenir', varsayilan: 'Her modül ayrı roketle gelip uç uca kenetlenir.' },
        { ekle: [...ayak, kafes, ...rad], kamera: 'genis', odak: '*', etiket: `${W} M KAFES`, karakter: 'sasir', icerik: `modüllerin üstüne ${W} metrelik çelik kafes kurulur, ısıyı uzaya atan radyatörler takılır`, varsayilan: `Üstüne ${W} metrelik kafes ve radyatörler takılır.` },
        { ekle: [...pdirek, ...panel], kamera: 'genis', odak: '*', etiket: 'GÜNEŞ PANELLERİ', karakter: 'sasir', icerik: 'kafesin iki ucunda dev güneş panelleri akordeon gibi açılır, istasyonun tüm elektriği buradan gelir', varsayilan: 'Dev güneş panelleri akordeon gibi açılır.' },
        { ekle: [...kol, ...ast], kamera: 'alcak', odak: 'robot_kol_2', etiket: 'UZAY YÜRÜYÜŞÜ', karakter: 'goster', icerik: 'robot kol takılır, astronotlar dışarı çıkıp son bağlantıları elle yapar', varsayilan: 'Astronotlar dışarı çıkıp son bağlantıları yapar.' },
        { ekle: [kapsul], hareket: [{ id: kapsul, tip: 'git', hedef: [-17, .4, 0] }], kamera: 'yan', odak: '*', etiket: 'KENETLENME', karakter: 'basparmak', icerik: 'saatte 28 bin kilometre hızla dönen istasyona ikmal kapsülü yaklaşır ve kenetlenir', varsayilan: 'İkmal kapsülü yaklaşır ve istasyona kenetlenir.' }
      ];
      return {
        ortam: 'uzay', parcalar: P, adim,
        olcu: { kafes: W, yukseklik_km: 400 },
        varsayilan: { title: 'Uzay İstasyonu', hook: 'Uzayda bina nasıl kurulur?', outro: 'Sence en zor adım hangisi?', yt_title: 'Uzay İstasyonu Parça Parça Nasıl Kuruldu? 🚀', yt_desc: `Roketlerle taşınan modüllerden dev güneş panellerine, ${W} metrelik bir uzay istasyonunun kurulumu. Hangi adım seni şaşırttı?`, hashtags: ['#shorts', '#uzay', '#uzayistasyonu', '#mühendislik', '#nasılyapılır', '#bilim'] }
      };
    }
  },
  saat: {
    ad: 'Mekanik saat (nasıl çalışır)', deneme: true,
    konu: 'Pilsiz mekanik kol saati nasıl çalışır: saat parçalarına ayrılır, zemberek, dişliler ve denge çarkı tek tek gösterilir, sonra yeniden birleşip çalışır',
    yap(seed = 1) {
      const P = [], ex = [], back = [];
      const k = (id, tip, poz, boy, malzeme, ek = {}) => { P.push({ id, tip, poz: poz.map(r1), boy: boy.map(r1), malzeme, giris: 'belir', ...ek }); return id; };
      const ac = (id, poz, y2, x2) => { const p = P.find(q => q.id === id).poz; ex.push({ id, tip: 'git', hedef: [x2 ?? p[0], y2, p[2]] }); back.push({ id, tip: 'git', hedef: p }); };
      const kapak = k('kasa', 'silindir', [0, 0, 0], [10.6, 1.3, 10.6], 'celik', { renk: '#a9aeb5' });
      const plaka = k('ana_plaka', 'silindir', [0, 1.3, 0], [9, .3, 9], 'metal', { renk: '#d9b85c' }); ac(plaka, 0, 3.2);
      const zem = k('zemberek', 'silindir', [-2.2, .9, -.6], [3.2, .8, 3.2], 'metal', { renk: '#8d6e3c' }); ac(zem, 0, 5.4);
      // dişliler yatık durur (don 90): disli geometrisi merkezini r kadar kaydırır, z'den düzeltilir
      const G = [['disli_1', 3.4, -2.2, -.6, 7, '#d4af37', 1.1], ['disli_2', 2.2, 1, -2.2, 8, '#e0c060', -2.2], ['disli_3', 2.6, 1.7, 1.1, 9, '#d4af37', 1.6], ['disli_4', 1.4, -.6, 2.4, 10, '#e8cf7a', -3.4]];
      const dis = G.map(([id, d, x, z, y2, renk]) => { k(id, 'disli', [x, 1.5, z - d / 2], [d, d, .3], 'metal', { renk, don: [90, 0, 0] }); ac(id, 0, y2); return id; });
      const denge = k('denge_carki', 'halka', [2.6, 1.7, -.2], [2.4, 2.4, .18], 'metal', { renk: '#c0c4c8', don: [90, 0, 0] }); ac(denge, 0, 11.5);
      const kadran = k('kadran', 'silindir', [0, 1.9, 0], [9.2, .2, 9.2], 'boya', { renk: '#f4f1ea' }); ac(kadran, 0, 13.5);
      const isaret = []; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; isaret.push(k(`isaret_${i + 1}`, 'kutu', [Math.sin(a) * 3.9, 2.05, Math.cos(a) * 3.9], [.22, .08, i % 3 ? .5 : .9], 'boya', { renk: '#1b1b1f', don: [0, a * 180 / Math.PI, 0] })); ac(isaret[i], 0, 13.7); }
      const akrep = k('akrep', 'kutu', [0, 2.15, 0], [.32, .08, 4.2], 'boya', { renk: '#1b1b1f' }); ac(akrep, 0, 14.6);
      const yelkovan = k('yelkovan', 'kutu', [0, 2.25, 0], [.2, .08, 6.6], 'boya', { renk: '#b8322a' }); ac(yelkovan, 0, 15.4);
      const cam = k('cam', 'silindir', [0, 2.4, 0], [9.4, .3, 9.4], 'cam', { renk: '#cfe8ff' }); ac(cam, 0, 17);
      const kurma = k('kurma_kolu', 'silindir', [5.9, 1.2, 0], [.9, 1.2, .9], 'celik', { renk: '#9aa0a8', don: [0, 0, 90] }); ac(kurma, 0, 1.2, 9.5);
      const hepsi = P.map(p => p.id);
      // vitrin: anlatılan parça yığından öne (z=+9) çıkar, kamera tepeden yalnız ona bakar; sonra yığındaki yerine döner
      const VY = 8, VZ = 16, at = id => ex.find(m => m.id === id).hedef, git = (id, h) => ({ id, tip: 'git', hedef: h.map(r1) });
      const Gd = Object.fromEntries(G.map(g => [g[0], g[1]]));
      const gx = []; { let x = -3.2; G.forEach(([id, d], i) => { if (i) x += G[i - 1][1] / 2 + d / 2 - .18; gx.push([id, x]); }); }
      const disliVitrin = gx.map(([id, x]) => git(id, [x, VY, VZ - Gd[id] / 2])), disliDon = gx.map(([id], i) => ({ id, tip: 'calis', eksen: 'z', hiz: r1((i % 2 ? -1 : 1) * .9 / Gd[id]) }));
      const adim = [
        { ekle: hepsi, kamera: 'genis', odak: '*', etiket: 'SAAT', karakter: 'dusun', icerik: 'bileğindeki mekanik saat pil olmadan çalışıyor; nasıl?', varsayilan: 'Bu saat pilsiz nasıl çalışıyor? Hadi içine bakalım.' },
        { hareket: ex, kamera: 'genis', odak: '*', etiket: 'PARÇALAR', karakter: 'sasir', icerik: 'saat havada parçalarına ayrılır: kasa, cam, akrep, yelkovan, kadran, dişliler, zemberek, ana plaka', varsayilan: 'Saati parçalarına ayırınca içinden onlarca parça çıkar.' },
        { hareket: [git(zem, [-1.4, VY, VZ]), git(kurma, [2.2, VY + .4, VZ]), { id: zem, tip: 'calis', eksen: 'y', hiz: .25 }, { id: kurma, tip: 'calis', eksen: 'x', hiz: .6 }], kamera: 'ust', odak: 'zemberek', etiket: 'ZEMBEREK', karakter: 'goster', icerik: 'kurma kolu çevrilince zemberek denen sarmal yay sıkıca sarılır; saatin bütün enerjisi bu yayda saklanır', varsayilan: 'Kolu çevirince zemberek denen yay sarılır. Enerji burada saklanır.' },
        { hareket: [git(zem, at(zem)), git(kurma, at(kurma)), ...disliVitrin, ...disliDon], kamera: 'ust', odak: 'disli_2', etiket: 'DİŞLİLER', karakter: 'goster', icerik: 'yay gevşerken büyük dişliyi çevirir; her dişli bir sonrakini daha hızlı döndürür, böylece saniye, dakika ve saat ayrı hızlarda ilerler', varsayilan: 'Yay büyük dişliyi çevirir. Her dişli bir sonrakini daha hızlı döndürür.' },
        { hareket: [...gx.map(([id]) => git(id, at(id))), git(denge, [0, VY, VZ]), { id: denge, tip: 'calis', eksen: 'z', hiz: 1.6 }], kamera: 'ust', odak: 'denge_carki', etiket: 'DENGE ÇARKI', karakter: 'dusun', icerik: 'denge çarkı saniyede tam beş kez sağa sola salınır; her salınımda dişlilerin bir diş ilerlemesine izin verir, tik takı yapan budur', varsayilan: 'Denge çarkı saniyede beş kez salınır. Tik tak sesi bundan gelir.' },
        { hareket: [git(denge, at(denge)), ...back], kamera: 'genis', odak: '*', etiket: 'BİRLEŞİR', karakter: 'alkis', icerik: 'bütün parçalar geri yerine oturur', varsayilan: 'Bütün parçalar tek tek yerine oturur.' },
        { hareket: [{ id: yelkovan, tip: 'calis', eksen: 'y', hiz: .5 }, { id: akrep, tip: 'calis', eksen: 'y', hiz: .05 }], kamera: 'ust', odak: 'kadran', etiket: 'TİK TAK', karakter: 'basparmak', icerik: 've saat pilsiz, sadece yayın gücüyle çalışmaya başlar', varsayilan: 'Ve saat pilsiz, sadece bir yayın gücüyle çalışır.' }
      ];
      return { ortam: 'studyo', ayrintili: true, parcalar: P, adim, olcu: { cap: 10 },
        varsayilan: { title: 'Mekanik Saat', hook: 'Bu saat pilsiz nasıl çalışıyor?', outro: 'Sence en akıllıca parça hangisi?', yt_title: 'Pilsiz Saat Nasıl Çalışır? İçini Açtık ⚙️', yt_desc: 'Mekanik bir saati parçalarına ayırıp zemberek, dişliler ve denge çarkının nasıl çalıştığını gösterdik. Hangi parça seni şaşırttı?', hashtags: ['#shorts', '#nasılçalışır', '#saat', '#mekanik', '#mühendislik', '#3danimasyon'] } };
    }
  },
  agac_ev: {
    ad: 'Ormanda hayatta kalma ağaç evi', deneme: true,
    konu: 'Ormanda hayatta kalmak için dev bir ağacın tepesi kesilir, kalın gövdenin üstüne kirişler, çapraz destekler, döşeme, duvarlar ve çatı kurularak ağaç ev yapılır',
    yap(seed = 1) {
      const P = [];
      const k = (id, tip, poz, boy, malzeme, ek = {}) => { P.push({ id, tip, poz: poz.map(r1), boy: boy.map(r1), malzeme, ...ek }); return id; };
      const PY = 5, R = 1.1, AH = '#7d5a37', AC = '#a07a4e';
      for (const [x, z, h] of [[-18, -14, 17], [16, -16, 19], [-26, -4, 15], [25, -6, 14], [-12, -26, 18], [10, -28, 16], [28, -20, 15], [-30, -18, 17]]) // hepsi arkada: evin önünü/üstünü kapatmasın k(`cevre_agac_${x}_${z}`, 'agac', [x, 0, z], [4, h, 4], 'bitki', { renk: '#3d6b34', giris: 'belir' });
      for (const [x, z] of [[-5, 6], [6, 7], [-7, -3], [8, -5]]) k(`cevre_kaya_${x}`, 'kaya', [x, 0, z], [1.4, .8, 1.2], 'tas', { giris: 'belir' });
      const govde = k('govde', 'silindir', [0, 0, 0], [R * 2, PY, R * 2], 'ahsap', { renk: '#5a3d27', giris: 'belir' });
      const tepe = k('agac_tepesi', 'agac', [0, PY - 3.2, 0], [5, 17, 5], 'bitki', { renk: '#3f7a35', giris: 'belir' });
      const ins = k('kasif', 'insan', [5, 0, 5], [1, 1.8, 1], 'boya', { renk: '#6b7d3a' });
      const balta = k('balta', 'kutu', [5.6, 0, 4.6], [.12, 1.1, .12], 'ahsap', { renk: '#6a4a2c' });
      const kesik = k('kesik_yuzey', 'silindir', [0, PY, 0], [R * 2, .06, R * 2], 'ahsap', { renk: '#d9b07a' });
      // ana kirişler gövdenin iki yanına cıvatalanır; altta 45° çapraz destekler gövdeye bağlanır
      const kiris = [k('ana_kiris_on', 'kutu', [0, PY - .45, 1.25], [8, .45, .35], 'ahsap', { renk: AH }), k('ana_kiris_arka', 'kutu', [0, PY - .45, -1.25], [8, .45, .35], 'ahsap', { renk: AH })];
      const civata = [-1, 1].flatMap(z => [-.5, .5].map(x => k(`civata_${z}_${x}`, 'silindir', [x, PY - .3, z * 1.45], [.16, .16, .16], 'celik', { renk: '#888', don: [90, 0, 0] })));
      const destek = []; for (const z of [1.25, -1.25]) for (const sx of [1, -1]) destek.push(k(`destek_${sx}_${z}`, 'kutu', [sx * 2.35, PY - 1.8, z], [3.4, .3, .3], 'ahsap', { renk: AH, don: [0, 0, sx * 45], giris: 'belir' })); // alt uç gövdeye (x=R), üst uç kirişin altına (y=PY-.45) tam oturur
      const dos = []; for (let i = 0; i < 6; i++) dos.push(k(`dosem_kirisi_${i + 1}`, 'kutu', [-3.5 + i * 1.4, PY, 0], [.25, .3, 6.4], 'ahsap', { renk: AH, giris: 'dus' }));
      const tahta = k('doseme', 'kutu', [0, PY + .3, 0], [8, .18, 6.6], 'ahsap', { renk: AC });
      const W = '#8a6440', duvar = [k('duvar_arka', 'kutu', [0, PY + .48, -3], [7, 2.6, .22], 'ahsap', { renk: W, giris: 'yuksel' }), k('duvar_sol', 'kutu', [-3.5, PY + .48, 0], [.22, 2.6, 6], 'ahsap', { renk: W, giris: 'yuksel' }),
        k('duvar_sag', 'kutu', [3.5, PY + .48, 0], [.22, 2.6, 6], 'ahsap', { renk: W, giris: 'yuksel' }), k('duvar_on_sol', 'kutu', [-2.3, PY + .48, 3], [2.4, 2.6, .22], 'ahsap', { renk: W, giris: 'yuksel' }), k('duvar_on_sag', 'kutu', [2.3, PY + .48, 3], [2.4, 2.6, .22], 'ahsap', { renk: W, giris: 'yuksel' })];
      const balkon = k('balkon_korkuluk', 'cit', [0, PY + .48, 3.25], [8, .9, .1], 'ahsap', { renk: '#6a4a2c' });
      const merdiven = k('merdiven', 'merdiven', [2.4, 0, 4.4], [1.2, PY + .4, 2.6], 'ahsap', { renk: '#6a4a2c', don: [0, 180, 0] });
      const cati = [k('cati', 'piramit', [0, PY + 3.08, 0], [8.4, 2.6, 8.4], 'ahsap', { renk: '#5e4a2a' })]; // duvar üstü PY+3.08'e oturur; eski iki levha duvarların içine giriyordu
      const pencere = k('pencere', 'kutu', [3.62, PY + 1.6, 0], [.08, 1, 1.3], 'cam', { renk: '#ffd27a' });
      const fener = k('fener', 'lamba', [1.2, PY + .48, 3.2], [.3, 1.1, .3], 'metal');
      const ates = k('kamp_atesi', 'ates', [5, 0, 7], [1.1, 1.1, 1.1], 'boya'), tas = k('ates_taslari', 'halka', [5, .12, 7], [1.9, 1.9, .3], 'tas', { renk: '#77736c', don: [90, 0, 0] });
      const adim = [
        { ekle: [govde, tepe, ins, balta], kamera: 'genis', odak: '*', etiket: 'DEV AĞAÇ', karakter: 'dusun', icerik: 'ıssız ormanda tek başınasın; yerde vahşi hayvanlar var, güvenli yer yukarıda', varsayilan: 'Ormanda tek başınasın. Güvenli yer yukarıda.' },
        { hareket: [{ id: tepe, tip: 'git', hedef: [9, -6, 0] }], kaldir: [balta], ekle: [kesik], kamera: 'genis', odak: '*', etiket: 'KESİLİR', karakter: 'sasir', icerik: `kalın bir ağacın tepesi ${PY} metreden kesilir; geriye sapasağlam bir gövde kalır`, varsayilan: `Önce ağacın tepesi ${PY} metreden kesilir.` },
        { ekle: [...kiris, ...civata, ...destek], kaldir: [tepe], kamera: 'yakin', odak: 'ana_kiris_on', etiket: 'KİRİŞLER', karakter: 'goster', icerik: 'gövdenin iki yanına kalın kirişler cıvatalanır, altına çapraz destekler takılır', varsayilan: 'Gövdeye kirişler cıvatalanır, altına çapraz destek takılır.' },
        { ekle: [...dos, tahta], kamera: 'alcak', odak: 'doseme', etiket: 'DÖŞEME', karakter: 'goster', icerik: 'kirişlerin üstüne döşeme kirişleri dizilir, üstüne tahtalar çakılır', varsayilan: 'Üstüne döşeme kirişleri ve tahtalar çakılır.' },
        { ekle: [...duvar, balkon, merdiven], kamera: 'yan', odak: 'doseme', etiket: 'DUVARLAR', karakter: 'alkis', icerik: 'tahta duvarlar yükselir, önde küçük bir balkon ve yere inen merdiven yapılır', varsayilan: 'Duvarlar yükselir, merdiven ve balkon eklenir.' },
        { ekle: [...cati, pencere], kamera: 'alcak', odak: '*', etiket: 'ÇATI', karakter: 'goster', icerik: 'yağmuru akıtan eğimli çatı ve bir pencere eklenir', varsayilan: 'Yağmuru akıtan eğimli çatı kapanır.' },
        { ekle: [tas, ates, fener], kaldir: [ins], kamera: 'genis', odak: '*', etiket: 'GECE', karakter: 'basparmak', zaman: 'aksam', isik: true, icerik: 'akşam aşağıda kamp ateşi yanar, yukarıda fener yakılır; hayvanlardan uzakta güvendesin', varsayilan: 'Akşam ateş yanar. Yukarıda, hayvanlardan uzakta güvendesin.' }
      ];
      return { ortam: 'kirsal', ayrintili: true, parcalar: P, adim, olcu: { yukseklik: PY + 4.5 },
        varsayilan: { title: 'Hayatta Kalma Ağaç Evi', hook: 'Ormanda tek başına kalsan ne yapardın?', outro: 'Sen bu evde bir gece kalır mıydın?', yt_title: 'Ağacın Tepesini Kesip Üstüne Ev Yaptık 🌲', yt_desc: 'Issız bir ormanda hayatta kalmak için dev bir ağacın tepesini kesip gövdesinin üstüne ağaç ev yaptık. Sen bu evde bir gece kalır mıydın?', hashtags: ['#shorts', '#ağaçev', '#hayattakalma', '#doğa', '#bushcraft', '#nasılyapılır'] } };
    }
  },
  gozlemevi: {
    ad: 'Gözlemevi',
    konu: 'Karlı bir dağın tepesine gözlemevi nasıl yapılır: kayaya oturan beton temel, yuvarlak gövde, dev aynalı teleskop ve gece açılıp dönen gümüş kubbe',
    yap(seed = 1) {
      const r = rng(seed * 6151);
      const D = 20 + Math.round(r() * 2) * 2, HG = 11, AY = 4 + Math.round(r() * 2) * .5, P = [];
      const k = (id, tip, poz, boy, malzeme, ek = {}) => { P.push({ id, tip, poz: poz.map(r1), boy: boy.map(r1), malzeme, ...ek }); return id; };
      const saha = k('saha', 'zemin', [0, .02, 0], [40, .1, 40], 'toprak', { renk: '#7d7468' });
      const yol = k('cevre_yol', 'zemin', [34, .03, -6], [34, .1, 7], 'beton', { renk: '#3c3f44', don: [0, -25, 0] });
      const kamyon = [k('beton_mikseri', 'kamyon', [18, 0, 10], [9, 4, 3], 'boya', { renk: '#d9452b' }), k('kamyon', 'kamyon', [-17, 0, 12], [9, 4, 3], 'boya', { renk: '#e8e8e8' })];
      const isci = [k('isci_1', 'insan', [6, 0, 14], [1, 1.8, 1], 'boya', { renk: '#f2a516' }), k('isci_2', 'insan', [8, 0, 15], [1, 1.8, 1], 'boya', { renk: '#f2a516' }), k('isci_3', 'insan', [-8, 0, 15], [1, 1.8, 1], 'boya', { renk: '#f2a516' })];
      const vinc = k('vinc', 'vinc', [-20, 0, -18], [30, HG + 26, 3], 'celik', { renk: '#e2b23a' });
      const temel = k('temel', 'silindir', [0, 0, 0], [D + 3, 1.5, D + 3], 'beton', { renk: '#a7a39a' });
      const govde = k('govde', 'silindir', [0, 1.5, 0], [D, HG, D], 'boya', { renk: '#eef0f2', giris: 'yuksel' });
      const kapi = k('kapi', 'kutu', [0, 1.5, D / 2], [3, 4.2, .6], 'metal', { renk: '#30353c' });
      const pencere = [];
      for (let i = 0; i < 6; i++) { const a = (i * 60 + 30) * Math.PI / 180; pencere.push(k(`pencere_${i + 1}`, 'kutu', [Math.sin(a) * D / 2, 6.5, Math.cos(a) * D / 2], [1.6, 2.2, .5], 'boya', { renk: '#2d5f8a', don: [0, i * 60 + 30, 0] })); }
      const bina = k('kontrol_binasi', 'kutu', [D / 2 + 7, 0, -4], [12, 6, 10], 'boya', { renk: '#c9ced4' });
      const cati = k('kontrol_catisi', 'kutu', [D / 2 + 7, 6, -4], [13, .6, 11], 'metal', { renk: '#5a6068' });
      const Y = 1.5 + HG;
      const pier = k('teleskop_ayagi', 'silindir', [0, Y, 0], [3, 3, 3], 'beton', { renk: '#8d8f93' });
      const catal = k('catal', 'kutu', [0, Y + 3, 0], [4.5, 1, 2], 'metal', { renk: '#2b6cb0' });
      const tup = k('teleskop_tupu', 'silindir', [0, Y + 3.5, 0], [AY, 9, AY], 'boya', { renk: '#f2f2f2', don: [-40, 0, 0] });
      const ayna = k('ana_ayna', 'silindir', [0, Y + 3.3, 0], [AY + .6, .6, AY + .6], 'metal', { renk: '#c7ccd2', don: [-40, 0, 0] });
      const ray = k('kubbe_rayi', 'halka', [0, Y, 0], [D, .8, .3], 'metal', { renk: '#2c2f36', don: [90, 0, 0] });
      const kubbe = k('kubbe', 'kubbe', [0, Y, 0], [D, D / 2, D], 'metal', { renk: '#dfe3e8', giris: 'dus' });
      const yarik = k('kubbe_yarigi', 'halka', [0, Y - D / 2 - .3, 0], [D + .6, D + .6, 1.6], 'boya', { renk: '#1c1f24' });
      const kar = [k('cevre_kaya_1', 'kure', [-30, -2, -26], [16, 9, 14], 'tas', { renk: '#8b8680' }), k('cevre_kaya_2', 'kure', [32, -2, -30], [18, 10, 15], 'tas', { renk: '#918c86' })];
      const adim = [
        { ekle: [saha, yol, ...kar, ...kamyon, ...isci, temel], kamera: 'alcak', odak: '*', etiket: 'ZİRVE', karakter: 'dusun', icerik: 'şehir ışıklarından uzak karlı bir zirvede kayaya oturan yuvarlak beton temel dökülür', varsayilan: 'Gözlemevi nasıl yapılır? Önce zirveye temel dökülür.' },
        { ekle: [vinc, govde, kapi], kamera: 'yan', odak: '*', etiket: 'GÖVDE', karakter: 'goster', icerik: `${D} metre çapında yuvarlak beyaz gövde yükselir`, varsayilan: 'Yuvarlak beyaz gövde yükselir.' },
        { ekle: [...pencere, bina, cati], kamera: 'genis', odak: '*', etiket: 'KONTROL', karakter: 'sasir', icerik: 'pencereler takılır, yanına gökbilimcilerin çalışacağı kontrol binası kurulur', varsayilan: 'Yanına kontrol binası kurulur.' },
        { ekle: [pier, catal, tup, ayna], kamera: 'alcak', odak: 'teleskop_tupu', etiket: `${AY} M AYNA`, karakter: 'sasir', icerik: `üste titreşimsiz beton ayak ve ${AY} metrelik aynalı dev teleskop yerleştirilir`, varsayilan: `Tepeye ${AY} metrelik aynalı teleskop yerleşir.` },
        { ekle: [ray, kubbe, yarik], kaldir: [vinc, ...kamyon, ...isci, saha], kamera: 'genis', odak: '*', etiket: 'KUBBE', karakter: 'goster', icerik: 'teleskobun üstüne raylar üzerinde dönen gümüş kubbe oturtulur, vinç sökülür', varsayilan: 'Üstüne dönen gümüş kubbe oturur.' },
        { hareket: [{ id: kubbe, tip: 'don', eksen: 'y', hiz: .12 }, { id: yarik, tip: 'don', eksen: 'y', hiz: .12 }], kamera: 'genis', odak: '*', etiket: 'GECE', karakter: 'basparmak', zaman: 'gece', isik: true, icerik: 'gece olur, kubbe yarığını açıp yıldızlara döner', varsayilan: 'Gece kubbe yıldızlara döner.' }
      ];
      return {
        ortam: 'kar', parcalar: P, adim,
        olcu: { cap: D, ayna: AY },
        varsayilan: { title: 'Gözlemevi', hook: 'Gözlemevleri neden dağ tepesinde?', outro: 'Sence en zor adım hangisi?', yt_title: 'Dağın Tepesine Gözlemevi Nasıl Yapılır? 🔭', yt_desc: `Karlı zirveye temel, yuvarlak gövde, ${AY} metrelik teleskop ve dönen kubbe. Hangi adım seni şaşırttı?`, hashtags: ['#shorts', '#gözlemevi', '#uzay', '#nasılyapılır', '#inşaat', '#teleskop'] }
      };
    }
  },
  kanal_kilidi: {
    ad: 'Kanal Kilidi',
    konu: 'Gemileri yokuş yukarı taşıyan kanal kilidi nasıl yapılır: dev beton havuz, yükselen duvarlar, kalkan çelik kapaklar ve suyla birlikte yükselen gemi',
    yap(seed = 1) {
      const r = rng(seed * 7417);
      const L = 56 + Math.round(r() * 3) * 4, W = 14, HD = 9, DY = 5 + Math.round(r() * 2), P = [];
      const k = (id, tip, poz, boy, malzeme, ek = {}) => { P.push({ id, tip, poz: poz.map(r1), boy: boy.map(r1), malzeme, ...ek }); return id; };
      const saha = k('saha', 'zemin', [0, .02, 0], [L + 40, .1, W + 40], 'toprak', { renk: '#8a6a48' });
      const kamyon = [k('kamyon_1', 'kamyon', [-L / 2 + 6, 0, W / 2 + 12], [9, 4, 3], 'boya', { renk: '#e2b23a' }), k('beton_mikseri', 'kamyon', [L / 2 - 8, 0, W / 2 + 13], [9, 4, 3], 'boya', { renk: '#d9452b' })];
      const isci = [k('isci_1', 'insan', [-6, 0, W / 2 + 7], [1, 1.8, 1], 'boya', { renk: '#f2a516' }), k('isci_2', 'insan', [-3, 0, W / 2 + 8], [1, 1.8, 1], 'boya', { renk: '#f2a516' }), k('isci_3', 'insan', [8, 0, W / 2 + 7], [1, 1.8, 1], 'boya', { renk: '#f2a516' })];
      const vinc = k('vinc', 'vinc', [0, 0, -W / 2 - 14], [34, HD + 24, 3], 'celik', { renk: '#e2b23a' });
      const taban = k('beton_taban', 'kutu', [0, 0, 0], [L, .8, W + 6], 'beton', { renk: '#9c9890' });
      const duvar = [k('sol_duvar', 'kutu', [0, 0, -W / 2 - 1.5], [L, HD, 3], 'beton', { renk: '#b3afa6', giris: 'yuksel' }), k('sag_duvar', 'kutu', [0, 0, W / 2 + 1.5], [L, HD, 3], 'beton', { renk: '#b3afa6', giris: 'yuksel' })];
      const set = [k('ust_set_sol', 'kutu', [L / 2 + 30, 0, -W / 2 - 4], [60, HD - 1, 8], 'toprak', { renk: '#6f8a4a' }), k('ust_set_sag', 'kutu', [L / 2 + 30, 0, W / 2 + 4], [60, HD - 1, 8], 'toprak', { renk: '#6f8a4a' }),
        k('ust_taban', 'kutu', [L / 2 + 30, 0, 0], [60, DY - .5, W], 'toprak', { renk: '#7a6248' })];
      const altKapak = k('alt_kapak', 'kutu', [-L / 2 + 1, 0, 0], [1.6, HD, W], 'metal', { renk: '#2f5d8a' });
      const ustKapak = k('ust_kapak', 'kutu', [L / 2 - 1, 0, 0], [1.6, HD, W], 'metal', { renk: '#2f5d8a' });
      const kule = [k('alt_kapak_kulesi_sol', 'kutu', [-L / 2 + 1, HD, -W / 2 - 1.5], [3, 8, 3], 'beton', { renk: '#c9c5bc' }), k('alt_kapak_kulesi_sag', 'kutu', [-L / 2 + 1, HD, W / 2 + 1.5], [3, 8, 3], 'beton', { renk: '#c9c5bc' }),
        k('alt_kopru', 'kutu', [-L / 2 + 1, HD + 8, 0], [3, 1.2, W + 6], 'celik', { renk: '#d9452b' }),
        k('ust_kapak_kulesi_sol', 'kutu', [L / 2 - 1, HD, -W / 2 - 1.5], [3, 8, 3], 'beton', { renk: '#c9c5bc' }), k('ust_kapak_kulesi_sag', 'kutu', [L / 2 - 1, HD, W / 2 + 1.5], [3, 8, 3], 'beton', { renk: '#c9c5bc' }),
        k('ust_kopru', 'kutu', [L / 2 - 1, HD + 8, 0], [3, 1.2, W + 6], 'celik', { renk: '#d9452b' })];
      const kontrol = [k('kontrol_kulubesi', 'kutu', [-6, HD, W / 2 + 1.5], [6, 4, 3], 'boya', { renk: '#e8e4da' }), k('kontrol_catisi', 'kutu', [-6, HD + 4, W / 2 + 1.5], [7, .5, 4], 'metal', { renk: '#3b4652' })];
      const lamba = [-L / 4, 0, L / 4].map((x, i) => k(`lamba_${i + 1}`, 'lamba', [x, HD, -W / 2 - 1.5], [.6, 5, .6], 'metal', { renk: '#30353c' }));
      const altSu = k('alt_kanal', 'su', [-L / 2 - 60, -1.5, 0], [120, 3, W], 'su');
      const ustSu = k('ust_kanal', 'su', [L / 2 + 30, DY - .5, 0], [60, 1.6, W], 'su');
      const havuzSu = k('havuz_suyu', 'su', [0, .8, 0], [L - 3, .7, W - .2], 'su');
      const yukselen = k('yukselen_su', 'su', [0, .8, 0], [L - 3, DY + .2, W - .2], 'su', { giris: 'yuksel' });
      const gemi = k('mavna', 'gemi', [-L / 2 - 34, -.6, 0], [28, 6, 8], 'celik', { renk: '#c9472f' });
      const agac = [[-L / 2 - 8, -W / 2 - 16], [-L / 2 + 4, W / 2 + 18], [L / 2 + 10, -W / 2 - 18], [L / 2 + 22, W / 2 + 17]].map(([x, z], i) => k(`agac_${i + 1}`, 'agac', [x, 0, z], [5, 9, 5], 'boya', { renk: '#3f7a3a' }));
      const adim = [
        { ekle: [saha, ...kamyon, ...isci, taban], kamera: 'genis', odak: taban, etiket: 'KAZI', karakter: 'dusun', icerik: `${L} metre uzunluğunda dev bir çukur kazılır ve tabanına beton dökülür`, varsayilan: 'Gemiler yokuşu nasıl çıkar? Önce dev bir havuz kazılır.' },
        { ekle: [vinc, ...duvar, ...set], kamera: 'genis', odak: taban, etiket: `${HD} M DUVAR`, karakter: 'goster', icerik: `iki yanda ${HD} metrelik beton duvarlar yükselir, üst kanalın toprak setleri yapılır`, varsayilan: 'İki yanda kalın beton duvarlar yükselir.' },
        { ekle: [altKapak, ustKapak, ...kule, ...kontrol, ...lamba, ...agac], kamera: 'genis', odak: altKapak, etiket: 'KAPAKLAR', karakter: 'sasir', icerik: 'iki uca dev çelik kapaklar ve onları kaldıran kuleler takılır', varsayilan: 'İki uca dev çelik kapaklar takılır.' },
        { ekle: [altSu, ustSu, havuzSu, gemi], kaldir: [vinc, ...kamyon, ...isci, saha], hareket: [{ id: altKapak, tip: 'git', hedef: [-L / 2 + 1, HD + .2, 0] }, { id: gemi, tip: 'git', hedef: [0, -.6, 0] }], kamera: 'genis', odak: taban, etiket: 'GEMİ', karakter: 'goster', icerik: 'su verilir, alt kapak kalkar ve mavna havuzun içine girer', varsayilan: 'Su verilir, alt kapak kalkar, gemi içeri girer.' },
        { ekle: [yukselen], hareket: [{ id: altKapak, tip: 'git', hedef: [-L / 2 + 1, 0, 0] }, { id: gemi, tip: 'git', hedef: [0, DY - .6, 0] }], kamera: 'genis', odak: taban, etiket: `+${DY} M`, karakter: 'sasir', icerik: `kapak iner, havuz suyla dolar ve gemi ${DY} metre yukarı kalkar`, varsayilan: `Havuz dolar, gemi ${DY} metre yükselir!` },
        { hareket: [{ id: ustKapak, tip: 'git', hedef: [L / 2 - 1, HD + .2, 0] }, { id: gemi, tip: 'git', hedef: [L / 2 + 26, DY - .6, 0] }], kamera: 'genis', odak: taban, etiket: 'ÜST KANAL', karakter: 'basparmak', zaman: 'aksam', isik: true, icerik: 'üst kapak kalkar, gemi yüksek kanaldan yoluna devam eder', varsayilan: 'Üst kapak açılır, gemi yoluna devam eder.' }
      ];
      return {
        ortam: 'kirsal', parcalar: P, adim,
        olcu: { uzunluk: L, yukselme: DY },
        varsayilan: { title: 'Kanal Kilidi', hook: 'Gemiler yokuş yukarı nasıl çıkar?', outro: 'Sence en akıllıca adım hangisi?', yt_title: 'Gemiler Yokuş Yukarı Nasıl Çıkar? Kanal Kilidi 🚢', yt_desc: `Beton havuz, çelik kapaklar ve suyla ${DY} metre yükselen gemi. Hangi adım seni şaşırttı?`, hashtags: ['#shorts', '#kanal', '#gemi', '#nasılyapılır', '#inşaat', '#mühendislik'] }
      };
    }
  },
  maden_kulesi: {
    ad: 'Maden Kuyusu Kulesi',
    konu: 'Yer altındaki madene inen kuyu kulesi nasıl yapılır: dikey kuyu, çelik kule, dev makaralar, halatlarla inen kafes ve cevher taşıyan bant',
    yap(seed = 1) {
      const r = rng(seed * 8123);
      const HK = 28 + Math.round(r() * 3) * 2, D = 7, DM = 7 + Math.round(r() * 2), DER = 600 + Math.round(r() * 4) * 100, P = [];
      const k = (id, tip, poz, boy, malzeme, ek = {}) => { P.push({ id, tip, poz: poz.map(r1), boy: boy.map(r1), malzeme, ...ek }); return id; };
      const saha = k('saha', 'zemin', [0, .02, 0], [70, .1, 60], 'toprak', { renk: '#7a6248' });
      const kamyon = [k('ekskavator_kamyonu', 'kamyon', [-16, 0, 14], [9, 4, 3], 'boya', { renk: '#e2b23a' }), k('beton_mikseri', 'kamyon', [16, 0, 15], [9, 4, 3], 'boya', { renk: '#d9452b' })];
      const isci = [k('isci_1', 'insan', [-5, 0, 9], [1, 1.8, 1], 'boya', { renk: '#f2a516' }), k('isci_2', 'insan', [5, 0, 9], [1, 1.8, 1], 'boya', { renk: '#f2a516' }), k('isci_3', 'insan', [7, 0, 11], [1, 1.8, 1], 'boya', { renk: '#f2a516' })];
      const vinc = k('vinc', 'vinc', [-22, 0, -16], [30, HK + 20, 3], 'celik', { renk: '#e2b23a' });
      const yaka = k('kuyu_yakasi', 'silindir', [0, 0, 0], [D + 4, 1, D + 4], 'beton', { renk: '#a7a39a' });
      const agiz = k('kuyu_agzi', 'silindir', [0, .05, 0], [D, 1.05, D], 'boya', { renk: '#111214' });
      const ayak = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz], i) => k(`kule_ayagi_${i + 1}`, 'kablo', [sx * (D / 2 + 1.5), .9, sz * (D / 2 + 1.5)], [1.2, 1.2, 1.2], 'celik', { son: [sx * 1.6, HK, sz * 1.6], renk: '#c9472f' }));
      const capraz = [];
      for (const y of [HK * .3, HK * .6]) { const w = (D / 2 + 1.5) - (D / 2 - .1) * y / HK; for (const sz of [-1, 1]) capraz.push(k(`capraz_${capraz.length + 1}`, 'kablo', [-w, y, sz * w], [.6, .6, .6], 'celik', { son: [w, y, sz * w], renk: '#c9472f' })); }
      const payanda = [-1, 1].map((sz, i) => k(`payanda_${i + 1}`, 'kablo', [24, .9, sz * 3], [1.2, 1.2, 1.2], 'celik', { son: [2, HK - 2, sz * 1.6], renk: '#c9472f' }));
      const platform = k('makara_platformu', 'kutu', [0, HK, 0], [6, .8, 6], 'celik', { renk: '#3b4652' });
      const makara = [-1.4, 1.4].map((z, i) => k(`makara_${i + 1}`, 'halka', [0, HK + .8, z], [DM, DM, .6], 'metal', { renk: '#2b2e33' }));
      const bina = k('vinc_makinesi_binasi', 'kutu', [34, 0, 0], [14, 9, 12], 'boya', { renk: '#b8513a' });
      const cati = k('makine_catisi', 'kutu', [34, 9, 0], [15, .6, 13], 'metal', { renk: '#3b4652' });
      const halat = [-1.4, 1.4].map((z, i) => k(`halat_${i + 1}`, 'kablo', [27, 6, z], [.3, .3, .3], 'celik', { son: [DM / 2, HK + .8 + DM / 2, z], renk: '#1c1c1c' }));
      const inis = [-1.4, 1.4].map((z, i) => k(`dusey_halat_${i + 1}`, 'kablo', [-DM / 2, 3, z], [.3, .3, .3], 'celik', { son: [-DM / 2, HK + .8 + DM / 2, z], renk: '#1c1c1c' }));
      const kafes = k('kafes', 'kutu', [-DM / 2, 3, 0], [2.6, 3.4, 4], 'boya', { renk: '#f2c230' });
      const bant = k('cevher_bandi', 'kablo', [-5, 1, 0], [2.4, 1, 1.6], 'boya', { son: [-24, 11, 0], renk: '#4a4f56' });
      const silo = k('cevher_silosu', 'tank', [-28, 0, 0], [8, 12, 8], 'metal', { renk: '#c9c4ba' });
      const yigin = k('cevher_yigini', 'koni', [-28, 0, 14], [12, 6, 12], 'tas', { renk: '#5a5550' });
      const tasiyici = k('cevher_kamyonu', 'kamyon', [-28, 0, 24], [10, 4.4, 3.4], 'boya', { renk: '#e8e8e8' });
      const lamba = [[10, 12], [-12, -12], [26, -10]].map(([x, z], i) => k(`isik_diregi_${i + 1}`, 'lamba', [x, 0, z], [.6, 9, .6], 'metal', { renk: '#30353c' }));
      const adim = [
        { ekle: [saha, ...kamyon, ...isci, yaka, agiz], kamera: 'alcak', odak: yaka, etiket: `${DER} M`, karakter: 'dusun', icerik: `yerin ${DER} metre altına inen dikey bir kuyu açılır, ağzına beton yaka dökülür`, varsayilan: `Madene nasıl inilir? Önce ${DER} metrelik kuyu açılır.` },
        { ekle: [vinc, ...ayak, ...capraz, ...payanda, platform], kamera: 'genis', odak: yaka, etiket: `${HK} M KULE`, karakter: 'goster', icerik: `kuyunun üstüne ${HK} metrelik kırmızı çelik kule ve onu tutan eğik payandalar kurulur`, varsayilan: `Üstüne ${HK} metrelik çelik kule kurulur.` },
        { ekle: [...makara, bina, cati, ...halat], kamera: 'alcak', odak: platform, etiket: 'MAKARALAR', karakter: 'sasir', icerik: 'tepeye iki dev makara, yanına vinç makinesi binası yapılır ve halatlar çekilir', varsayilan: 'Tepeye dev makaralar, yanına makine binası.' },
        { ekle: [...inis, kafes], kaldir: [vinc, ...isci, ...kamyon], hareket: [...makara.map(id => ({ id, tip: 'don', eksen: 'z', hiz: .6 })), { id: kafes, tip: 'git', hedef: [-DM / 2, -14, 0] }], kamera: 'genis', odak: platform, etiket: 'KAFES', karakter: 'sasir', icerik: 'makaralar döner, madencileri taşıyan sarı kafes kuyunun dibine iner', varsayilan: 'Makaralar döner, kafes kuyuya iner!' },
        { ekle: [bant, silo, yigin, tasiyici], hareket: [{ id: tasiyici, tip: 'git', hedef: [-28, 0, 40] }], kamera: 'genis', odak: silo, etiket: 'CEVHER', karakter: 'goster', icerik: 'yukarı çıkan cevher eğik bantla siloya taşınır, kamyonlar yükü götürür', varsayilan: 'Cevher bantla siloya taşınır.' },
        { ekle: [...lamba], hareket: makara.map(id => ({ id, tip: 'don', eksen: 'z', hiz: .9 })), kamera: 'genis', odak: yaka, etiket: 'AKŞAM VARDİYASI', karakter: 'basparmak', zaman: 'aksam', isik: true, icerik: 'akşam olur, ışıklar yanar ve kule gece vardiyasında çalışmaya devam eder', varsayilan: 'Akşam da kule durmadan çalışır.' }
      ];
      return {
        ortam: 'kirsal', parcalar: P, adim,
        olcu: { kule: HK, derinlik: DER },
        varsayilan: { title: 'Maden Kuyusu Kulesi', hook: 'Madenciler yerin yüzlerce metre altına nasıl iner?', outro: 'Sence en zor adım hangisi?', yt_title: 'Madenciler Yerin Altına Nasıl İner? ⛏️', yt_desc: `${DER} metrelik kuyu, ${HK} metrelik çelik kule, dev makaralar ve inen kafes. Hangi adım seni şaşırttı?`, hashtags: ['#shorts', '#maden', '#nasılyapılır', '#inşaat', '#mühendislik', '#nasılçalışır'] }
      };
    }
  },
  tersane: {
    ad: 'Tersane',
    konu: 'Dev bir gemi tersanede nasıl yapılır: deniz kenarına havuz, raylı dev köprü vinç, blok blok yükselen gövde ve kapak açılınca denize çıkan gemi',
    yap(seed = 1) {
      const r = rng(seed * 9029);
      const LD = 104 + Math.round(r() * 2) * 8, WD = 22, HV = 40 + Math.round(r() * 2) * 4, GR = ['#c9472f', '#2f5d8a', '#2f7a5a'][Math.floor(r() * 3)], P = [];
      const k = (id, tip, poz, boy, malzeme, ek = {}) => { P.push({ id, tip, poz: poz.map(r1), boy: boy.map(r1), malzeme, ...ek }); return id; };
      const x0 = -LD / 2, x1 = LD / 2;
      const kara = [k('sol_rihtim', 'kutu', [-4, -1, -WD / 2 - 14], [LD + 16, 4, 28], 'beton', { renk: '#a9a499' }), k('sag_rihtim', 'kutu', [-4, -1, WD / 2 + 14], [LD + 16, 4, 28], 'beton', { renk: '#a9a499' }),
        k('arka_rihtim', 'kutu', [x0 - 18, -1, 0], [24, 4, WD + 56], 'beton', { renk: '#a9a499' })];
      const taban = k('havuz_tabani', 'kutu', [0, -1, 0], [LD, 1.5, WD], 'beton', { renk: '#8d8a82' });
      const kenar = [k('sol_kenar', 'kutu', [-4, 3, -WD / 2 - .6], [LD + 16, .3, 1.2], 'boya', { renk: '#e2b23a' }), k('sag_kenar', 'kutu', [-4, 3, WD / 2 + .6], [LD + 16, .3, 1.2], 'boya', { renk: '#e2b23a' })];
      const kamyon = [k('kamyon_1', 'kamyon', [-30, 3, WD / 2 + 12], [10, 4, 3.2], 'boya', { renk: '#e0a020' }), k('celik_kamyonu', 'kamyon', [10, 3, -WD / 2 - 12], [10, 4, 3.2], 'boya', { renk: '#d8d8d8' })];
      const isci = [k('isci_1', 'insan', [-12, 3, WD / 2 + 4], [1, 1.8, 1], 'boya', { renk: '#f2a516' }), k('isci_2', 'insan', [-9, 3, WD / 2 + 5], [1, 1.8, 1], 'boya', { renk: '#f2a516' }), k('isci_3', 'insan', [14, 3, -WD / 2 - 4], [1, 1.8, 1], 'boya', { renk: '#f2a516' })];
      const ray = [k('vinc_rayi_sol', 'kutu', [-4, 3, -WD / 2 - 8], [LD + 14, .25, .8], 'metal', { renk: '#5a6068' }), k('vinc_rayi_sag', 'kutu', [-4, 3, WD / 2 + 8], [LD + 14, .25, .8], 'metal', { renk: '#5a6068' })];
      const VXa = x0 + 14;
      const ayak = [-1, 1].map((s, i) => k(`vinc_ayagi_${i + 1}`, 'kutu', [VXa, 3, s * (WD / 2 + 8)], [3, HV, 3], 'boya', { renk: '#e2b23a', giris: 'yuksel' }));
      const kiris = k('kopru_kirisi', 'kutu', [VXa, 3 + HV, 0], [4.5, 4, WD + 22], 'boya', { renk: '#e2b23a' });
      const araba = k('vinc_arabasi', 'kutu', [VXa, 3 + HV - 2.5, -4], [4, 2.5, 4], 'boya', { renk: '#30353c' });
      const vinc = [...ayak, kiris, araba];
      const yv = 1.5;
      const omurga = []; for (let x = x0 + 12; x <= x1 - 16; x += 8) omurga.push(k(`kizak_blogu_${omurga.length + 1}`, 'kutu', [x, .5, 0], [2, 1, 6], 'ahsap', { renk: '#6a4a2a' }));
      const alt = [], ust = [];
      const BL = (LD - 30) / 5;
      for (let i = 0; i < 5; i++) { const x = x0 + 16 + BL * (i + .5); alt.push(k(`alt_blok_${i + 1}`, 'kutu', [x, yv, 0], [BL - .4, 4.5, 15], 'boya', { renk: GR, giris: 'dus' })); }
      for (let i = 0; i < 5; i++) { const x = x0 + 16 + BL * (i + .5); ust.push(k(`govde_blogu_${i + 1}`, 'kutu', [x, yv + 4.5, 0], [BL - .4, 4.5, 15], 'boya', { renk: '#2c2f36', giris: 'dus' })); }
      const pruva = k('pruva', 'koni', [x1 - 14 + 4, yv + 4.5, 0], [15, 8, 15], 'boya', { renk: '#2c2f36', don: [0, 0, -90], giris: 'dus' });
      const kopru = k('kaptan_kosku', 'kutu', [x0 + 22, yv + 9, 0], [10, 8, 12], 'boya', { renk: '#eef0f2', giris: 'dus' });
      const baca = k('baca', 'silindir', [x0 + 20, yv + 17, 0], [3, 5, 3], 'boya', { renk: '#c9472f', giris: 'dus' });
      const bloklar = [...omurga, ...alt, ...ust, pruva, kopru, baca];
      const kapak = k('havuz_kapagi', 'kutu', [x1 + 1, -3, 0], [2, 6.5, WD + 2], 'metal', { renk: '#2f6fb0' });
      const gemi = k('yeni_gemi', 'gemi', [0, -1.5, 0], [LD - 26, 12, 16], 'celik', { renk: GR });
      const ofis = k('tersane_ofisi', 'bina', [x0 - 14, 3, -WD / 2 - 18], [12, 10, 10], 'boya', { renk: '#e9dfcc' });
      const lamba = [x0 + 6, 0, x1 - 6].map((x, i) => k(`projektor_${i + 1}`, 'lamba', [x, 3, WD / 2 + 3], [1, 16, 1], 'metal'));
      const adim = [
        { ekle: [...kara, taban, ...kenar, ...kamyon, ...isci, kapak, ofis], kamera: 'genis', odak: taban, etiket: 'HAVUZ', karakter: 'dusun', icerik: `deniz kenarında ${LD} metre uzunluğunda beton bir gemi havuzu yapılır, ağzına çelik kapak takılır`, varsayilan: 'Dev gemiler nasıl yapılır? Önce deniz kenarına havuz kurulur.' },
        { ekle: [...ray, ...vinc], kamera: 'yan', odak: taban, etiket: `${HV} M VİNÇ`, karakter: 'goster', icerik: `havuzun iki yanına raylar döşenir, üstünde ${HV} metrelik dev köprü vinç yükselir`, varsayilan: `Üstüne ${HV} metrelik köprü vinç kurulur.` },
        { ekle: [...omurga, ...alt], hareket: [{ id: kiris, tip: 'git', hedef: [x1 - 20, 3 + HV, 0] }, { id: araba, tip: 'git', hedef: [x1 - 20, 3 + HV - 2.5, 0] }, ...ayak.map((id, i) => ({ id, tip: 'git', hedef: [x1 - 20, 3, (i ? 1 : -1) * (WD / 2 + 8)] }))], kamera: 'genis', odak: taban, etiket: 'ALT BLOKLAR', karakter: 'sasir', icerik: 'havuzun dibine kızak blokları dizilir, vinç geminin alt gövdesini blok blok yerine indirir', varsayilan: 'Gövde blok blok yerine indirilir.' },
        { ekle: [...ust, pruva], hareket: [{ id: kiris, tip: 'git', hedef: [x1 - 14, 3 + HV, 0] }, { id: araba, tip: 'git', hedef: [x1 - 14, 3 + HV - 2.5, 0] }, ...ayak.map((id, i) => ({ id, tip: 'git', hedef: [x1 - 14, 3, (i ? 1 : -1) * (WD / 2 + 8)] }))], kamera: 'yan', odak: taban, etiket: 'GÖVDE', karakter: 'goster', icerik: 'üst gövde blokları ve sivri pruva kaynakla birleştirilir', varsayilan: 'Üst gövde ve sivri pruva eklenir.' },
        { ekle: [kopru, baca], kaldir: [...kamyon, ...isci], kamera: 'alcak', odak: kopru, etiket: 'KAPTAN KÖŞKÜ', karakter: 'sasir', icerik: 'arkaya beyaz kaptan köşkü ve kırmızı baca oturtulur', varsayilan: 'Kaptan köşkü ve baca oturtulur.' },
        { ekle: [gemi, ...lamba], kaldir: [...bloklar, taban], hareket: [{ id: kapak, tip: 'git', hedef: [x1 + 1, -9.5, 0] }, { id: gemi, tip: 'git', hedef: [x1 + 70, -1.5, 0] }], kamera: 'genis', odak: taban, etiket: 'DENİZE', karakter: 'basparmak', zaman: 'aksam', isik: true, icerik: 'havuza su dolar, kapak iner ve yeni gemi denize çıkar', varsayilan: 'Kapak açılır, gemi denize çıkar!' }
      ];
      return {
        ortam: 'deniz', parcalar: P, adim,
        olcu: { uzunluk: LD, vinc: HV },
        varsayilan: { title: 'Tersane', hook: 'Dev gemiler nasıl yapılır?', outro: 'Sence en zor adım hangisi?', yt_title: 'Dev Bir Gemi Nasıl Yapılır? 🚢', yt_desc: `Beton havuz, ${HV} metrelik köprü vinç, blok blok gövde ve denize çıkan gemi. Hangi adım seni şaşırttı?`, hashtags: ['#shorts', '#gemi', '#tersane', '#nasılyapılır', '#mühendislik', '#inşaat'] }
      };
    }
  },
  cami: {
    ad: 'Cami',
    konu: 'Kubbeli büyük bir cami nasıl yapılır: taş temel, kalın duvarlar, kubbeyi taşıyan kasnak, dev ana kubbe, yarım kubbeler, iki ince minare, avlu ve şadırvan',
    yap(seed = 1) {
      const r = rng(seed * 4813);
      const D = 26 + Math.round(r() * 2) * 2, HW = 13, HM = 46 + Math.round(r() * 2) * 4, TAS = '#e6dccb', KUR = '#6f7c88', P = [];
      const k = (id, tip, poz, boy, malzeme, ek = {}) => { P.push({ id, tip, poz: poz.map(r1), boy: boy.map(r1), malzeme, ...ek }); return id; };
      const W = D + 8;
      const saha = k('santiye', 'zemin', [0, .02, 8], [W + 40, .1, W + 50], 'toprak', { renk: '#8a7a62' });
      const kamyon = [k('beton_mikseri', 'kamyon', [W / 2 + 10, 0, 14], [9, 4, 3], 'boya', { renk: '#d9452b' }), k('tas_kamyonu', 'kamyon', [-W / 2 - 10, 0, 18], [9, 4, 3], 'boya', { renk: '#e8e8e8', don: [0, 180, 0] })];
      const isci = [k('isci_1', 'insan', [4, 0, W / 2 + 5], [1, 1.8, 1], 'boya', { renk: '#f2a516' }), k('isci_2', 'insan', [7, 0, W / 2 + 6], [1, 1.8, 1], 'boya', { renk: '#f2a516' }), k('isci_3', 'insan', [-6, 0, W / 2 + 5], [1, 1.8, 1], 'boya', { renk: '#f2a516' })];
      const vinc = k('kule_vinc', 'vinc', [-W / 2 - 8, 0, -W / 2 - 6], [34, HW + D * .9, 3], 'celik', { renk: '#e2b23a' });
      const temel = k('tas_temel', 'kutu', [0, 0, 0], [W + 2, 1.2, W + 2], 'tas', { renk: '#b9ad98' });
      const duvar = k('ana_duvarlar', 'kutu', [0, 1.2, 0], [W, HW, W], 'tas', { renk: TAS, giris: 'yuksel' });
      const kapi = k('tac_kapi', 'kutu', [0, 1.2, W / 2 + .2], [5, 8, .8], 'tas', { renk: '#cbbfa8' });
      const pencere = [];
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = -W / 2 + 5 + i * (W - 10) / 3; pencere.push(k(`pencere_${pencere.length + 1}`, 'kutu', [x, 5, s * (W / 2 + .2)], [1.8, 3.6, .4], 'boya', { renk: '#2d5f8a' })); }
      const Y = 1.2 + HW;
      const kasnak = k('kubbe_kasnagi', 'silindir', [0, Y, 0], [D, 3.5, D], 'tas', { renk: TAS });
      const kpen = []; for (let i = 0; i < 12; i++) { const a = i * 30 * Math.PI / 180; kpen.push(k(`kasnak_penceresi_${i + 1}`, 'kutu', [Math.sin(a) * D / 2, Y + 1, Math.cos(a) * D / 2], [1.2, 1.6, .4], 'boya', { renk: '#2d5f8a', don: [0, i * 30, 0] })); }
      const yarim = [[0, W / 2 - D / 4], [0, -W / 2 + D / 4]].map(([x, z], i) => k(`yarim_kubbe_${i + 1}`, 'kubbe', [x, Y, z * 1.02], [D * .62, D * .31, D * .62], 'metal', { renk: KUR, giris: 'dus' }));
      const kose = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz], i) => k(`kose_kubbesi_${i + 1}`, 'kubbe', [sx * (W / 2 - 4), Y, sz * (W / 2 - 4)], [6, 3, 6], 'metal', { renk: KUR, giris: 'dus' }));
      const kubbe = k('ana_kubbe', 'kubbe', [0, Y + 3.5, 0], [D, D / 2, D], 'metal', { renk: KUR, giris: 'dus' });
      const alem = k('alem', 'koni', [0, Y + 3.5 + D / 2, 0], [.8, 3, .8], 'metal', { renk: '#e2b23a' });
      const MX = W / 2 + 4, MZ = -W / 2 + 2, min = [];
      for (const s of [-1, 1]) {
        const x = s * MX, n = min.length / 5 + 1;
        min.push(k(`minare_${n}_kaidesi`, 'kutu', [x, 0, MZ], [4.2, 6, 4.2], 'tas', { renk: '#d8cdb8' }));
        min.push(k(`minare_${n}_govdesi`, 'silindir', [x, 6, MZ], [2.6, HM - 10, 2.6], 'tas', { renk: TAS, giris: 'yuksel' }));
        min.push(k(`minare_${n}_serefesi`, 'halka', [x, HM - 12, MZ], [3.8, 3.8, .7], 'tas', { renk: '#cbbfa8', don: [90, 0, 0] }));
        min.push(k(`minare_${n}_kulahi`, 'koni', [x, HM - 4, MZ], [2.8, 7, 2.8], 'metal', { renk: KUR }));
        min.push(k(`minare_${n}_alemi`, 'koni', [x, HM + 3, MZ], [.5, 2, .5], 'metal', { renk: '#e2b23a' }));
      }
      const AZ = W / 2 + 16;
      const avlu = k('avlu', 'zemin', [0, .05, AZ], [W, .1, 26], 'tas', { renk: '#d4ccbe' });
      const revak = [[-W / 2 + 1, AZ], [W / 2 - 1, AZ]].map(([x, z], i) => k(`revak_${i + 1}`, 'kutu', [x, 0, z], [2, 5, 24], 'tas', { renk: TAS }));
      const revakK = [[-W / 2 + 1, AZ], [W / 2 - 1, AZ]].map(([x, z], i) => k(`revak_catisi_${i + 1}`, 'kutu', [x, 5, z], [3, .6, 25], 'metal', { renk: KUR }));
      const sad = k('sadirvan', 'silindir', [0, 0, AZ], [6, 2.4, 6], 'tas', { renk: '#cbbfa8' });
      const sadK = k('sadirvan_kubbesi', 'kubbe', [0, 3.6, AZ], [6.6, 3, 6.6], 'metal', { renk: KUR });
      const sadA = [[-2.4, -2.4], [2.4, -2.4], [2.4, 2.4], [-2.4, 2.4]].map(([x, z], i) => k(`sadirvan_ayagi_${i + 1}`, 'silindir', [x, 0, AZ + z], [.4, 3.6, .4], 'tas', { renk: TAS }));
      const agac = [[-W / 2 - 8, AZ + 6], [W / 2 + 8, AZ + 6], [-W / 2 - 8, AZ - 6], [W / 2 + 8, AZ - 6]].map(([x, z], i) => k(`servi_${i + 1}`, 'agac', [x, 0, z], [3, 10, 3], 'boya', { renk: '#2f5a3a' }));
      const lamba = [[-8, AZ + 12], [8, AZ + 12]].map(([x, z], i) => k(`fener_${i + 1}`, 'lamba', [x, 0, z], [1, 6, 1], 'metal'));
      const adim = [
        { ekle: [saha, ...kamyon, ...isci, temel], kamera: 'alcak', odak: temel, etiket: 'TEMEL', karakter: 'dusun', icerik: `${W} metrelik kare bir alana kalın taş temel atılır`, varsayilan: 'Dev bir cami nasıl yapılır? Önce taş temel atılır.' },
        { ekle: [vinc, duvar, kapi, ...pencere], kamera: 'yan', odak: duvar, etiket: 'DUVARLAR', karakter: 'goster', icerik: `taş duvarlar ${HW} metreye yükselir, taç kapı ve pencereler açılır`, varsayilan: 'Kalın taş duvarlar yükselir.' },
        { ekle: [kasnak, ...kpen, ...kose], kamera: 'genis', odak: duvar, etiket: 'KASNAK', karakter: 'sasir', icerik: 'kubbeyi taşıyacak pencereli yuvarlak kasnak ve köşe kubbeleri örülür', varsayilan: 'Kubbeyi taşıyacak kasnak örülür.' },
        { ekle: [...yarim, kubbe, alem], kamera: 'genis', odak: duvar, etiket: `${D} M KUBBE`, karakter: 'sasir', icerik: `${D} metre çapında dev ana kubbe ve onu destekleyen yarım kubbeler kapanır, tepesine alem takılır`, varsayilan: `${D} metrelik dev kubbe kapanır.` },
        { ekle: [...min], kaldir: [vinc], kamera: 'genis', odak: duvar, etiket: `${HM} M MİNARE`, karakter: 'goster', icerik: `iki yanda ${HM} metrelik ince minareler şerefe ve külahıyla yükselir, vinç sökülür`, varsayilan: `İki yanda ${HM} metrelik minareler yükselir.` },
        { ekle: [avlu, ...revak, ...revakK, sad, sadK, ...sadA, ...agac, ...lamba], kaldir: [...kamyon, ...isci, saha], kamera: 'genis', odak: sad, etiket: 'AVLU', karakter: 'basparmak', zaman: 'aksam', isik: true, icerik: 'önüne revaklı avlu ve kubbeli şadırvan yapılır, akşam ışıklar yanar', varsayilan: 'Avlu ve şadırvan da bitince cami hazır!' }
      ];
      return {
        ortam: 'sehir', parcalar: P, adim,
        olcu: { kubbe: D, minare: HM },
        varsayilan: { title: 'Cami', hook: 'Dev kubbeler nasıl yapılır?', outro: 'Sence en zor adım hangisi?', yt_title: 'Dev Kubbeli Bir Cami Nasıl Yapılır? 🕌', yt_desc: `Taş temel, kasnak, ${D} metrelik ana kubbe, ${HM} metrelik minareler ve şadırvan. Hangi adım seni şaşırttı?`, hashtags: ['#shorts', '#cami', '#mimari', '#nasılyapılır', '#mühendislik', '#inşaat'] }
      };
    }
  },
  kutup_ussu: {
    ad: 'Kutup araştırma üssü',
    konu: 'Antarktika buzunun üstüne araştırma üssü nasıl yapılır: buza çakılan çelik ayaklar, kar altında kalmasın diye yükseltilmiş platform, renkli yaşam modülleri, radar kubbesi, anten direği ve kutup gecesinde yanan ışıklar',
    yap(seed = 1) {
      const r = rng(seed * 5309);
      const N = 3 + Math.round(r()), MW = 12, HA = 5 + Math.round(r() * 2), HD = 24 + Math.round(r() * 2) * 4, P = [];
      const k = (id, tip, poz, boy, malzeme, ek = {}) => { P.push({ id, tip, poz: poz.map(r1), boy: boy.map(r1), malzeme, ...ek }); return id; };
      const L = N * MW, x0 = -L / 2;
      const saha = k('buz_sahasi', 'zemin', [0, .02, 0], [L + 50, .1, 70], 'kar', { renk: '#e8eef4' });
      const yol = k('kar_yolu', 'zemin', [0, .03, 24], [L + 50, .1, 6], 'kar', { renk: '#cfd8e2' });
      const arac = [k('kar_paleti', 'kamyon', [x0 - 10, 0, 24], [8, 3.4, 3], 'boya', { renk: '#d9452b' }), k('yakit_kizagi', 'kamyon', [x0 + L + 8, 0, 20], [9, 3.4, 3], 'boya', { renk: '#e0a020', don: [0, 180, 0] })];
      const isci = [k('isci_1', 'insan', [-6, 0, 12], [1, 1.8, 1], 'boya', { renk: '#d9452b' }), k('isci_2', 'insan', [-3, 0, 13], [1, 1.8, 1], 'boya', { renk: '#d9452b' }), k('isci_3', 'insan', [8, 0, 12], [1, 1.8, 1], 'boya', { renk: '#d9452b' })];
      const vinc = k('paletli_vinc', 'vinc', [x0 - 6, 0, -14], [24, HA + 18, 3], 'celik', { renk: '#e2b23a' });
      const ayak = [];
      for (let i = 0; i <= N; i++) for (const z of [-5, 5]) ayak.push(k(`celik_ayak_${ayak.length + 1}`, 'silindir', [x0 + i * MW, 0, z], [1, HA, 1], 'celik', { renk: '#5a6068', giris: 'yuksel' }));
      const kiris = [-5, 5].map((z, i) => k(`ana_kiris_${i + 1}`, 'kutu', [0, HA, z], [L + 1, 1, 1], 'celik', { renk: '#3c4248' }));
      const plat = k('platform', 'kutu', [0, HA + 1, 0], [L + 2, .5, 12], 'metal', { renk: '#8d939a' });
      const RENK = ['#2f6fb0', '#d9452b', '#e0a020', '#2f6fb0', '#3c8f5a'];
      const modul = [], pen = [];
      for (let i = 0; i < N; i++) { const x = x0 + MW * (i + .5); modul.push(k(`modul_${i + 1}`, 'kutu', [x, HA + 1.5, 0], [MW - 1.2, 6, 10], 'boya', { renk: RENK[i % RENK.length], giris: 'dus' }));
        for (const s of [-1, 1]) pen.push(k(`pencere_${pen.length + 1}`, 'kutu', [x, HA + 4.6, s * 5.05], [6, 1.4, .2], 'boya', { renk: '#1f3550' })); }
      const merdiven = k('merdiven', 'kutu', [x0 - 3, HA / 2 + .5, 0], [5, .5, 2.4], 'metal', { renk: '#5a6068', don: [0, 0, 40] });
      const radKaide = k('radar_kaidesi', 'silindir', [x0 + MW * .5, HA + 7.5, 0], [4, 1, 4], 'metal', { renk: '#8d939a' });
      const radar = k('radar_kubbesi', 'kubbe', [x0 + MW * .5, HA + 8.5, 0], [8, 4, 8], 'boya', { renk: '#f2f2f2', giris: 'dus' });
      const direk = k('anten_diregi', 'kablo', [x0 + L - 4, HA + 7.5, 0], [.5, .5, .5], 'celik', { son: [x0 + L - 4, HA + 7.5 + HD, 0], renk: '#c9472f' });
      const anten = k('anten_canagi', 'silindir', [x0 + L - 4, HA + 7.5 + HD * .6, 1.2], [3, .4, 3], 'metal', { renk: '#eef0f2', don: [70, 0, 0] });
      const turbin = [-1, 1].map((s, i) => k(`ruzgar_turbini_${i + 1}`, 'silindir', [s * (L / 2 + 7), 0, -12], [1, 14, 1], 'boya', { renk: '#eef0f2' }));
      const kanat = [-1, 1].map((s, i) => k(`turbin_kanadi_${i + 1}`, 'halka', [s * (L / 2 + 7), 14, -11.2], [6, 6, .4], 'boya', { renk: '#eef0f2' }));
      const depo = [k('yakit_tanki_1', 'silindir', [x0 + 6, 0, -15], [5, 4, 5], 'boya', { renk: '#e0a020' }), k('yakit_tanki_2', 'silindir', [x0 + 13, 0, -15], [5, 4, 5], 'boya', { renk: '#e0a020' })];
      const lamba = [x0 - 2, 0, x0 + L + 2].map((x, i) => k(`projektor_${i + 1}`, 'lamba', [x, 0, 10], [1, 10, 1], 'metal'));
      const adim = [
        { ekle: [saha, yol, ...arac, ...isci, ...ayak], kamera: 'alcak', odak: plat, etiket: 'AYAKLAR', karakter: 'dusun', icerik: `Antarktika buzuna ${(N + 1) * 2} çelik ayak çakılır`, varsayilan: 'Buzun üstüne üs nasıl yapılır? Önce çelik ayaklar çakılır.' },
        { ekle: [vinc, ...kiris, plat, merdiven], kamera: 'yan', odak: plat, etiket: `${HA} M YUKARI`, karakter: 'goster', icerik: `kar biriktikçe gömülmesin diye platform buzun ${HA} metre üstüne kurulur`, varsayilan: `Kar gömmesin diye platform ${HA} metre yükseğe kurulur.` },
        { ekle: [...modul, ...pen], kamera: 'alcak', odak: modul[1], etiket: 'MODÜLLER', karakter: 'sasir', icerik: 'rengârenk yaşam ve laboratuvar modülleri vinçle platforma indirilir', varsayilan: 'Renkli yaşam modülleri yerine iner.' },
        { ekle: [radKaide, radar, direk, anten], kamera: 'yan', odak: radar, etiket: 'RADAR', karakter: 'sasir', icerik: `çatıya beyaz radar kubbesi ve ${HD} metrelik kırmızı anten direği takılır`, varsayilan: `Çatıya radar kubbesi ve ${HD} metrelik anten takılır.` },
        { ekle: [...turbin, ...kanat, ...depo], kaldir: [vinc, ...isci], kamera: 'genis', odak: plat, etiket: 'ENERJİ', karakter: 'goster', icerik: 'yanına rüzgâr türbinleri ve yakıt tankları kurulur, vinç sökülür', varsayilan: 'Rüzgâr türbinleri ve yakıt tankları kurulur.' },
        { ekle: [...lamba], kaldir: [...arac], hareket: kanat.map(id => ({ id, tip: 'don', eksen: 'z', hiz: .6 })), kamera: 'genis', odak: plat, etiket: 'KUTUP GECESİ', karakter: 'basparmak', zaman: 'aksam', isik: true, icerik: 'kutup gecesi çöker, türbinler döner ve üsün ışıkları yanar', varsayilan: 'Kutup gecesinde üs ışıl ışıl!' }
      ];
      return {
        ortam: 'kar', parcalar: P, adim,
        olcu: { modul: N, anten: HD },
        varsayilan: { title: 'Kutup Üssü', hook: 'Buzun üstüne üs nasıl yapılır?', outro: 'Sence en zor adım hangisi?', yt_title: 'Antarktika Buzuna Araştırma Üssü Nasıl Yapılır? 🧊', yt_desc: `Çelik ayaklar, yükseltilmiş platform, renkli modüller, radar kubbesi ve ${HD} metrelik anten. Hangi adım seni şaşırttı?`, hashtags: ['#shorts', '#antarktika', '#kutup', '#nasılyapılır', '#mühendislik', '#inşaat'] }
      };
    }
  },
  kemer_kopru: {
    ad: 'Taş kemer köprü',
    konu: 'Bir nehrin üstüne tek kemerli taş köprü nasıl yapılır: nehir kıyısına taş ayaklar, ahşap kalıp iskelesi, taş taş örülen dev kemer, kalıbın sökülmesi, eğimli yol, korkuluklar ve iki uçta kuleler',
    yap(seed = 1) {
      const r = rng(seed * 3917);
      const SP = 32 + Math.round(r() * 2) * 4, HK = SP * .45, D = 7, TAS = ['#cdbf9e', '#bfae8a', '#d6c8a8'][Math.floor(r() * 3)], P = [];
      const k = (id, tip, poz, boy, malzeme, ek = {}) => { P.push({ id, tip, poz: poz.map(r1), boy: boy.map(r1), malzeme, ...ek }); return id; };
      const B = 0, UY = 5, T = B + HK, RX = SP / 2;
      const kiyi = [-1, 1].map((s, i) => k(`kiyi_${i + 1}`, 'kutu', [s * (RX + 30), 0, 0], [56, UY, 60], 'toprak', { renk: '#6f8a4a' }));
      const yatak = k('nehir_yatagi', 'zemin', [0, B + .02, 0], [SP + 8, .1, 60], 'kum', { renk: '#8a7a5a' });
      const su = k('nehir', 'su', [0, B, 0], [SP + 8, 2.4, 60], 'su', { renk: '#3f86b8', giris: 'yuksel' });
      const ayak = [-1, 1].map((s, i) => k(`kemer_ayagi_${i + 1}`, 'kutu', [s * (RX + 2.5), B, 0], [5, UY + 2, D + 1], 'tas', { renk: TAS, giris: 'yuksel' }));
      const kalip = k('ahsap_kalip', 'kemer', [0, B, 0], [SP - 1, HK - 1.5, D - 1], 'ahsap', { renk: '#9a6a3a' });
      const iskele = []; for (let i = -2; i <= 2; i++) iskele.push(k(`iskele_diregi_${i + 3}`, 'kutu', [i * SP / 6, B, 0], [.6, Math.max(1, (HK - 2) * Math.cos(i / 2.6 * Math.PI / 2)), D - 1.5], 'ahsap', { renk: '#7a5030' }));
      const kemer = k('tas_kemer', 'kemer', [0, B, 0], [SP, HK, D], 'tas', { renk: TAS, giris: 'dus' });
      const dolgu = [];
      for (const s of [-1, 1]) { dolgu.push(k(`dolgu_alt_${s > 0 ? 2 : 1}`, 'kutu', [s * (RX + 1), 0, 0], [6, Math.max(UY + 1, HK * .55), D], 'tas', { renk: TAS })); dolgu.push(k(`dolgu_ust_${s > 0 ? 2 : 1}`, 'kutu', [s * (RX * .6), HK * .55 + B, 0], [RX * .5, HK * .35, D], 'tas', { renk: TAS })); }
      const RI = T + 1.2 - UY, LY = Math.hypot(RX + 18, RI), AN = Math.atan2(RI, RX + 18) * 180 / Math.PI;
      const yol = [-1, 1].map((s, i) => k(`egimli_yol_${i + 1}`, 'kutu', [s * (RX + 18) / 2, UY + RI / 2 - .6, 0], [LY + .6, 1.2, D + .4], 'tas', { renk: '#b8ab92', don: [0, 0, -s * AN] }));
      const kor = []; for (const z of [-D / 2, D / 2]) for (const s of [-1, 1]) kor.push(k(`korkuluk_${kor.length + 1}`, 'kutu', [s * (RX + 18) / 2, UY + RI / 2 + .5, z], [LY + .6, 1, .5], 'tas', { renk: TAS, don: [0, 0, -s * AN] }));
      const kule = [], kulah = [];
      for (const s of [-1, 1]) { const x = s * (RX + 22); kule.push(k(`kule_${s > 0 ? 2 : 1}`, 'kutu', [x, UY, -D / 2 - 4], [6, 12, 6], 'tas', { renk: TAS })); kulah.push(k(`kule_catisi_${s > 0 ? 2 : 1}`, 'piramit', [x, UY + 12, -D / 2 - 4], [7, 4, 7], 'tugla', { renk: '#a8503a' })); }
      const kamyon = [k('tas_kamyonu', 'kamyon', [-(RX + 26), UY, 14], [9, 4, 3], 'boya', { renk: '#e0a020' }), k('kamyon_2', 'kamyon', [RX + 26, UY, 14], [9, 4, 3], 'boya', { renk: '#d8d8d8', don: [0, 180, 0] })];
      const isci = [k('isci_1', 'insan', [-(RX + 8), UY, 8], [1, 1.8, 1], 'boya', { renk: '#f2a516' }), k('isci_2', 'insan', [-(RX + 10), UY, 9], [1, 1.8, 1], 'boya', { renk: '#f2a516' }), k('isci_3', 'insan', [RX + 9, UY, 8], [1, 1.8, 1], 'boya', { renk: '#f2a516' })];
      const vinc = k('vinc', 'vinc', [RX + 14, UY, -14], [30, HK + 20, 3], 'celik', { renk: '#e2b23a' });
      const yaya = [k('yaya_1', 'insan', [-(RX + 10), UY, 0], [1, 1.8, 1], 'boya', { renk: '#c9472f' }), k('yaya_2', 'insan', [RX + 12, UY, 1], [1, 1.8, 1], 'boya', { renk: '#2f6fb0' })];
      const agac = [[-(RX + 14), -16], [RX + 16, -18], [-(RX + 34), 16], [RX + 36, 18]].map(([x, z], i) => k(`agac_${i + 1}`, 'agac', [x, UY, z], [4, 8, 4], 'boya', { renk: '#4f7a44' }));
      const lamba = [-1, 1].map((s, i) => k(`fener_${i + 1}`, 'lamba', [s * (RX + 20), UY, D / 2 + 2], [1, 6, 1], 'metal'));
      const adim = [
        { ekle: [...kiyi, yatak, su, ...kamyon, ...isci, ...agac, ...ayak], kamera: 'genis', odak: su, etiket: 'AYAKLAR', karakter: 'dusun', icerik: `${SP} metre genişliğinde bir nehrin iki kıyısına kalın taş ayaklar örülür`, varsayilan: 'Nehre taş köprü nasıl yapılır? Önce iki kıyıya ayak örülür.' },
        { ekle: [vinc, kalip, ...iskele], kamera: 'alcak', odak: kalip, etiket: 'KALIP', karakter: 'goster', icerik: 'iki ayağın arasına kemerin şeklinde ahşap kalıp ve direkleri kurulur', varsayilan: 'Araya ahşap bir kalıp kurulur.' },
        { ekle: [kemer], kamera: 'alcak', odak: kemer, etiket: `${SP} M KEMER`, karakter: 'sasir', icerik: `kalıbın üstüne taşlar tek tek dizilir, ${SP} metrelik dev kemer tepedeki kilit taşıyla kapanır`, varsayilan: `Kalıbın üstüne ${SP} metrelik taş kemer örülür.` },
        { kaldir: [kalip, ...iskele], ekle: [...dolgu], kamera: 'yan', odak: kemer, etiket: 'KALIP SÖKÜLÜR', karakter: 'sasir', icerik: 'kalıp sökülür, kemer kendi ağırlığıyla ayakta kalır, yanları taşla doldurulur', varsayilan: 'Kalıp sökülür, kemer kendi kendini taşır!' },
        { ekle: [...yol, ...kor], kaldir: [vinc], kamera: 'genis', odak: kemer, etiket: 'YOL', karakter: 'goster', icerik: 'üstüne eğimli taş yol ve iki yanına korkuluklar yapılır, vinç gider', varsayilan: 'Üstüne eğimli yol ve korkuluklar yapılır.' },
        { ekle: [...kule, ...kulah, ...lamba, ...yaya], kaldir: [...kamyon, ...isci], hareket: [{ id: yaya[0], tip: 'git', hedef: [RX + 10, UY, 0] }, { id: yaya[1], tip: 'git', hedef: [-(RX + 12), UY, 1] }], kamera: 'genis', odak: kemer, etiket: 'KÖPRÜ', karakter: 'basparmak', zaman: 'aksam', isik: true, icerik: 'iki uca kuleler dikilir, akşam fenerler yanar ve ilk yolcular karşıya geçer', varsayilan: 'Köprü hazır, ilk yolcular geçiyor!' }
      ];
      return {
        ortam: 'kirsal', parcalar: P, adim,
        olcu: { aciklik: SP },
        varsayilan: { title: 'Taş Kemer Köprü', hook: 'Taş köprüler nasıl ayakta kalır?', outro: 'Sence en zor adım hangisi?', yt_title: 'Tek Kemerli Taş Köprü Nasıl Yapılır? 🌉', yt_desc: `Taş ayaklar, ahşap kalıp, ${SP} metrelik kemer, kalıbın sökülmesi ve kuleler. Hangi adım seni şaşırttı?`, hashtags: ['#shorts', '#köprü', '#taşköprü', '#nasılyapılır', '#mühendislik', '#inşaat'] }
      };
    }
  },
  kale: {
    ad: 'Ortaçağ kalesi',
    konu: 'Ortaçağda taş bir kale nasıl yapılırdı: hendek, kalın surlar, köşe burçları, asma köprülü kapı, iç kale ve mazgallar',
    yap(seed = 1) {
      const r = rng(seed * 5309);
      const W = 56 + Math.round(r() * 2) * 4, Hs = 11, T = 3, Hb = 17, Rb = 8, P = [];
      const k = (id, tip, poz, boy, malzeme, ek = {}) => { P.push({ id, tip, poz: poz.map(r1), boy: boy.map(r1), malzeme, ...ek }); return id; };
      const tas = '#b9b0a0', tas2 = '#a89f8f', cati = '#8e3a2c', h = W / 2, M = 10;
      const saha = k('saha', 'zemin', [0, .02, 0], [W + 2 * M + 30, .1, W + 2 * M + 30], 'toprak', { renk: '#8c7556' });
      const hendek = [k('hendek_on', 'su', [0, -1.2, h + M / 2 + 2], [W + 2 * M + 8, 1.4, M], 'su'), k('hendek_arka', 'su', [0, -1.2, -h - M / 2 - 2], [W + 2 * M + 8, 1.4, M], 'su'),
        k('hendek_sol', 'su', [-h - M / 2 - 2, -1.2, 0], [M, 1.4, W + 4], 'su'), k('hendek_sag', 'su', [h + M / 2 + 2, -1.2, 0], [M, 1.4, W + 4], 'su')];
      const isci = []; for (let i = 0; i < 6; i++) isci.push(k(`isci_${i + 1}`, 'insan', [h + 22 + (i % 3) * 2.5, 0, 14 + Math.floor(i / 3) * 3], [1, 1.8, 1], 'boya', { renk: '#c9a46a' }));
      const blok = []; for (let i = 0; i < 6; i++) blok.push(k(`tas_blok_${i + 1}`, 'kasa', [h + 20 + (i % 3) * 3, 0, 24 + Math.floor(i / 3) * 2.6], [2.2, 1.2, 1.6], 'tas', { renk: tas }));
      const iskele = [k('iskele_1', 'kule', [-h + 10, 0, h + 3.5], [3, Hs + 6, 3], 'ahsap', { renk: '#7a5c3e', giris: 'yuksel' }), k('iskele_2', 'kule', [h - 6, 0, -h - 3.5], [3, Hs + 6, 3], 'ahsap', { renk: '#7a5c3e', giris: 'yuksel' })];
      const sur = [k('sur_on_sol', 'kutu', [-(h + 6) / 2 - 3, 0, h], [h - 6 - Rb / 2, Hs, T], 'tas', { renk: tas, giris: 'yuksel' }), k('sur_on_sag', 'kutu', [(h + 6) / 2 + 3, 0, h], [h - 6 - Rb / 2, Hs, T], 'tas', { renk: tas, giris: 'yuksel' }),
        k('sur_arka', 'kutu', [0, 0, -h], [W - Rb, Hs, T], 'tas', { renk: tas, giris: 'yuksel' }), k('sur_sol', 'kutu', [-h, 0, 0], [T, Hs, W - Rb], 'tas', { renk: tas, giris: 'yuksel' }), k('sur_sag', 'kutu', [h, 0, 0], [T, Hs, W - Rb], 'tas', { renk: tas, giris: 'yuksel' })];
      const burc = [], bcati = [];
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz], i) => { burc.push(k(`burc_${i + 1}`, 'silindir', [sx * h, 0, sz * h], [Rb, Hb, Rb], 'tas', { renk: tas2, giris: 'yuksel' })); bcati.push(k(`burc_cati_${i + 1}`, 'koni', [sx * h, Hb, sz * h], [Rb + 1.4, 7, Rb + 1.4], 'boya', { renk: cati, giris: 'dus' })); });
      const kapi = [k('kapi_kulesi', 'kutu', [0, 0, h], [12, Hs + 5, T + 3], 'tas', { renk: tas2, giris: 'yuksel' }), k('kapi_kemeri', 'kemer', [0, 0, h + T / 2 + 1.55], [6, 7, .4], 'tas', { renk: '#7d7466' }),
        k('kapi_kanadi', 'kutu', [0, 0, h + T / 2 + 1.4], [5, 6.4, .3], 'ahsap', { renk: '#4e3622' }), k('asma_kopru', 'kutu', [0, -.2, h + T / 2 + 1.5 + M / 2 + 1], [5, .6, M + 4], 'ahsap', { renk: '#7a5c3e', giris: 'dus' })];
      const ic = [k('ic_kale', 'kutu', [0, 0, -6], [18, 22, 16], 'tas', { renk: tas2, giris: 'yuksel' })], icCati = [];
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz], i) => { ic.push(k(`ic_kule_${i + 1}`, 'silindir', [sx * 9, 0, -6 + sz * 8], [4.4, 27, 4.4], 'tas', { renk: tas, giris: 'yuksel' })); icCati.push(k(`ic_kule_cati_${i + 1}`, 'koni', [sx * 9, 27, -6 + sz * 8], [5.6, 5, 5.6], 'boya', { renk: cati, giris: 'dus' })); });
      const mazgal = [], Lm = W - Rb, n = 7;
      for (let i = 0; i < n; i++) { const t = -Lm / 2 + (i + .5) * Lm / n;
        mazgal.push(k(`mazgal_a_${i}`, 'kutu', [t, Hs, -h], [2, 1.6, T], 'tas', { renk: tas }), k(`mazgal_s_${i}`, 'kutu', [-h, Hs, t], [T, 1.6, 2], 'tas', { renk: tas }), k(`mazgal_g_${i}`, 'kutu', [h, Hs, t], [T, 1.6, 2], 'tas', { renk: tas }));
        if (Math.abs(t) > 8) mazgal.push(k(`mazgal_o_${i}`, 'kutu', [t, Hs, h], [2, 1.6, T], 'tas', { renk: tas })); }
      const bayrak = [k('bayrak_diregi', 'silindir', [0, 22, -6], [.4, 9, .4], 'metal', { renk: '#3a3f45' }), k('bayrak', 'kutu', [2.1, 28, -6], [4, 2.4, .15], 'boya', { renk: '#c0392b' })];
      const koy = []; for (const [x, z] of [[-h - 28, h + 26], [-h - 38, h + 12], [-h - 20, h + 40], [h + 26, h + 34], [h + 38, h + 20]]) koy.push(k(`koy_evi_${koy.length + 1}`, 'ev', [x, 0, z], [8, 7, 7], 'boya', { renk: '#e6d8bd' }));
      const yol = k('yol', 'zemin', [0, .05, h + M + 30], [6, .1, 50], 'toprak', { renk: '#a88d66' });
      const adim = [
        { ekle: [saha, ...hendek, ...isci, ...blok], kamera: 'genis', odak: '*', etiket: 'HENDEK', karakter: 'dusun', icerik: 'önce kalenin çevresine derin bir hendek kazılır ve içine su doldurulur', varsayilan: 'Ortaçağda kale nasıl yapılırdı? Önce çevresine sulu bir hendek kazılır.' },
        { ekle: [...iskele, ...sur], kamera: 'yan', odak: '*', etiket: 'SURLAR', karakter: 'goster', icerik: `taş bloklarla ${T} metre kalınlığında, ${Hs} metre yüksekliğinde surlar örülür`, varsayilan: `Taş bloklarla ${T} metre kalınlığında surlar örülür.` },
        { ekle: [...burc], kamera: 'dron', odak: '*', etiket: 'BURÇLAR', karakter: 'sasir', icerik: 'köşelere yuvarlak burçlar dikilir; yuvarlak duvar gülleye köşeli duvardan daha iyi dayanır', varsayilan: 'Köşelere yuvarlak burçlar dikilir; yuvarlak duvar darbeye daha iyi dayanır.' },
        { ekle: [...kapi], kamera: 'alcak', odak: 'kapi_kulesi', etiket: 'ASMA KÖPRÜ', karakter: 'goster', icerik: 'tek giriş, hendeğin üstüne uzanan asma köprülü kalın bir kapı kulesidir', varsayilan: 'Tek giriş, hendeğin üstündeki asma köprülü kapı kulesidir.' },
        { ekle: [...ic], kamera: 'yan', odak: '*', etiket: 'İÇ KALE', karakter: 'goster', icerik: 'ortaya en yüksek ve en sağlam yapı olan iç kale yükselir; surlar düşerse son savunma burasıdır', varsayilan: 'Ortaya iç kale yükselir; surlar düşerse son savunma burasıdır.' },
        { ekle: [...mazgal, ...bcati, ...icCati], kamera: 'dron', odak: '*', etiket: 'MAZGALLAR', karakter: 'sasir', icerik: 'surların tepesine okçuların arkasına saklanacağı dişli mazgallar, kulelere sivri çatılar yapılır', varsayilan: 'Sur tepesine okçular için dişli mazgallar, kulelere sivri çatılar yapılır.' },
        { ekle: [...bayrak, ...koy, yol], kaldir: [...iskele, ...isci, ...blok, saha], kamera: 'yan', odak: '*', etiket: 'KÖY', karakter: 'goster', icerik: 'iskeleler sökülür, bayrak çekilir ve kalenin yanında bir köy kurulur', varsayilan: 'İskeleler sökülür, bayrak çekilir, kalenin yanında bir köy kurulur.' },
        { kamera: 'yan', odak: '*', etiket: 'YILLAR', karakter: 'basparmak', zaman: 'aksam', isik: true, icerik: 'böyle bir kalenin yapımı on yıl ya da daha uzun sürebilirdi; bazıları bugün hâlâ ayakta', varsayilan: 'Böyle bir kale on yılda yapılabilirdi; bazıları bugün hâlâ ayakta.' }
      ];
      return {
        ortam: 'kirsal', parcalar: P, adim,
        olcu: { sur_uzunlugu: W, sur_yuksekligi: Hs, ic_kale: 22 },
        varsayilan: { title: 'Ortaçağ Kalesi', hook: 'Bu dev kale nasıl yapıldı?', outro: 'Sen hangi kulede yaşardın?', yt_title: 'Ortaçağ Kalesi Adım Adım Nasıl Yapılırdı?', yt_desc: 'Hendekten mazgallara, taş bir ortaçağ kalesinin yapımı. Hangi adım seni şaşırttı?', hashtags: ['#shorts', '#kale', '#ortaçağ', '#tarih', '#mühendislik', '#nasılyapılır'] }
      };
    }
  }
};

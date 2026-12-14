// Gündem Animatör — elle tasarlanmış 3D inşaat şablonları.
// Yapay zekâ sahneyi uydurmaz: parçaların yeri, boyu ve kurulum sırası burada doğru olarak tanımlı.
// Yapay zekâ yalnızca anlatımı yazar (her adım için bir cümle). Birim metre, y yukarı, "poz" parçanın alt ortası.

const rng = seed => { let s = (Math.abs(Math.floor(seed)) % 2147483646) + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const r1 = x => Math.round(x * 10) / 10;

export const SABLON = {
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
  }
};

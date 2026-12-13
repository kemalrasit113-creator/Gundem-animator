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
      const Hm = Math.round((H + 8) / 2), ortam = r() < .25 ? 'kar' : 'kirsal';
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
        { ekle: [...lamba, kamyon], hareket: [{ id: kamyon, tip: 'git', hedef: [A - 22, D + .3, -3] }], kamera: 'alcak', odak: kamyon, etiket: 'TEST', karakter: 'basparmak', zaman: 'aksam', isik: true, icerik: 'lambalar yanar, ilk ağır kamyon geçerek köprüyü test eder', varsayilan: 'Lambalar yanar ve ilk kamyon geçer: köprü yükü taşıyor.' }
      ];
      return {
        ortam, parcalar: P, adim,
        vadi: { bant: A + 30, yuk: Math.round(H * 1.8), nehir: a + 34 },          // köprü iki dağın arasındaki vadide
        olcu: { acik: 2 * a, kule: H, uzun, tabliye: D },
        varsayilan: { title: 'Dev Asma Köprü', hook: `${uzun} metrelik boşluğu nasıl geçersin?`, outro: 'Sence en zor adım hangisiydi?', yt_title: 'Dev Asma Köprü Adım Adım Nasıl Yapılır?', yt_desc: `Kazıklardan kablolara, ${uzun} metrelik bir asma köprünün yapımı. Hangi adım seni şaşırttı?`, hashtags: ['#shorts', '#köprü', '#mühendislik', '#inşaat', '#asmaköprü', '#nasılyapılır'] }
      };
    }
  }
};

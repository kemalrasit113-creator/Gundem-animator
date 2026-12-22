// Gündem Animatör — "Evinin altını kazarsan" 3D kesit motoru (ücretsiz, tarayıcıda three.js).
// Toprak önden kesilmiş görünür (z=0 düzlemi); odalar bu yüzeyde adım adım oyulur.
// Oyuklar bir maske tuvaline çizilir (toprak yüzü alphaMap ile delinir), içleri ters yüzlü ekstrüzyonla görünür.
// Birden çok senaryo var (SENARYOLAR); her senaryo kendi oyuklarını, eşyalarını ve adımlarını tanımlar.
import * as THREE from './lib/three.module.min.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => 1 - (1 - x) ** 3;
const smooth = x => x * x * (3 - 2 * x);
const lerp = (a, b, k) => a + (b - a) * k;
const rng = seed => { let s = (Math.abs(Math.floor(seed)) % 2147483646) + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

const XW = 24, YD = 48, MW = 1024, MH = 1024; // toprak yüzü: x -24..24, y -48..0; maske çözünürlüğü

/* ================= MEKANLAR =================
   Aynı kazı senaryosu farklı yerlerde oynar: yüzey (yer, yapı, ağaçlar), gökyüzü ve toprak rengi değişir.
   yer: anlatımda kullanılacak ifade ("... altına") */
export const MEKANLAR = [
  { id: 'ev', ad: 'Bahçeli ev', yer: 'evinin bahçesinin', gok: ['#a9cdea', '#b5d6f0', '#9fc6e6', '#c3dcef'], toprak: ['#d9c2a6', '#d2b494', '#cdbba4', '#d8b99c'], serit: '#3f6d28' },
  { id: 'col', ad: 'Çöl', yer: 'çölün ortasındaki kerpiç evinin', gok: ['#f3dcae', '#eed3a0', '#f6e2bb'], toprak: ['#e3b97f', '#dcae72', '#e8c08a'], serit: '#d9b26a', ton: 10, acik: 22, bilgi: 'Çölde gündüz sıcaklık 40 derecenin üstüne çıkar ama birkaç metre derinde toprak serin kalır; bu yüzden Tunus\'un Matmata köyünde insanlar yüzyıllardır yerin altına oyulmuş evlerde yaşar.' },
  { id: 'kar', ad: 'Karlı dağ', yer: 'karlı dağdaki kütük evinin', gok: ['#cfdeec', '#d8e5f0', '#c4d7e8'], toprak: ['#a8978a', '#9e8e80', '#b09d8c'], serit: '#f4f7fa', ton: -6, acik: 2, bilgi: 'Kar iyi bir yalıtkandır; toprağın donmayan derinliği soğuk bölgelerde 1-2 metreye kadar iner, daha aşağısı kış boyunca donmaz.' },
  { id: 'ada', ad: 'Tropik ada', yer: 'ıssız bir adadaki kulübenin', gok: ['#8fd3f4', '#9bdaf6', '#86cdee'], toprak: ['#e8d3a6', '#e2c998', '#edd9b0'], serit: '#efe0b5', ton: 14, acik: 26, bilgi: 'Kumsala yakın kazılarda belli bir derinlikten sonra deniz suyu sızar; kıyıya yakın adalarda tatlı su, tuzlu suyun üstünde ince bir tabaka olarak durur.' },
  { id: 'orman', ad: 'Orman', yer: 'ormanın derinliklerindeki kulübenin', gok: ['#b8d6c6', '#c2dccd', '#aed0bd'], toprak: ['#b8946e', '#ad8a64', '#c09d78'], serit: '#2f5a24', ton: -3, acik: -3, bilgi: 'Orman toprağının üst katmanı çürümüş yapraklardan oluşan koyu humustur; ağaç kökleri birkaç metre derine ve çok geniş bir alana yayılır.' }
];

/* ================= SENARYOLAR =================
   oyuk: x0,x1,y0,y1 (metre), tip kare|kemer, d derinlik, buyu: asagi|yukari|yatay|sol|olcek
   esya: id → [tip, parametreler]
   adım: metin (varsayılan anlatım = ekranda olan), kaz, ekle, kaldir, kapla {oyuk: beton|karo|mermer|tas}, hareket, isik, gece, efekt, oklar, kam [x, y, uzaklık] */
const SEHIR = {
  id: 'sehir', ad: 'Yeraltı şehri', konu: 'Evinin altına Kapadokya tarzı bir yeraltı şehri kazmak',
  bilgi: 'Kapadokya yeraltı şehirleri (Derinkuyu, Kaymaklı) yumuşak volkanik tüfe oyuldu; kemerli tavanlar, hava bacaları, su kuyuları, ahırlar, şapeller ve geçitleri içeriden kapatan yuvarlak taş kapılar vardı. Derinkuyu yaklaşık 85 metre derine iner.',
  oyuk: {
    kuyuA: { x0: -8, x1: -6.6, y0: -6.6, y1: 0, tip: 'kare', d: 2.2, buyu: 'asagi' },
    tunA: { x0: -6.6, x1: -5.4, y0: -6.6, y1: -4.6, tip: 'kare', d: 2.2, buyu: 'yatay' },
    oda1k: { x0: -5.4, x1: -1.2, y0: -6.6, y1: -3.9, tip: 'kare', d: 3, buyu: 'yatay' },
    oda1: { x0: -5.4, x1: -1.2, y0: -6.6, y1: -3.2, tip: 'kemer', d: 3, buyu: 'olcek' },
    kapi12: { x0: -1.2, x1: .4, y0: -6.6, y1: -4.5, tip: 'kemer', d: 2.4, buyu: 'yatay' },
    oda2: { x0: .4, x1: 4.8, y0: -6.6, y1: -3.2, tip: 'kemer', d: 3, buyu: 'olcek' },
    tunV: { x0: 4.8, x1: 5.6, y0: -6.6, y1: -4.8, tip: 'kare', d: 1.6, buyu: 'yatay' },
    baca: { x0: 5.6, x1: 6.4, y0: -6.6, y1: 0, tip: 'kare', d: 1.2, buyu: 'yukari' },
    kuyuA2: { x0: -8, x1: -6.6, y0: -12.6, y1: -6.6, tip: 'kare', d: 2.2, buyu: 'asagi' },
    tunA2: { x0: -6.6, x1: -5.4, y0: -12.6, y1: -10.6, tip: 'kare', d: 2.2, buyu: 'yatay' },
    salon: { x0: -5.4, x1: .6, y0: -12.6, y1: -9, tip: 'kemer', d: 4, buyu: 'olcek' },
    tun23: { x0: .6, x1: 1.8, y0: -12.6, y1: -10.5, tip: 'kare', d: 2.4, buyu: 'yatay' },
    ahir: { x0: 1.8, x1: 6.8, y0: -12.6, y1: -9.3, tip: 'kemer', d: 3.5, buyu: 'olcek' },
    kuyuW: { x0: 3.8, x1: 4.6, y0: -20.6, y1: -12.6, tip: 'kare', d: 1, buyu: 'asagi' },
    kuyuA3: { x0: -8, x1: -6.6, y0: -18.6, y1: -12.6, tip: 'kare', d: 2.2, buyu: 'asagi' },
    tunA3: { x0: -6.6, x1: -5.4, y0: -18.6, y1: -16.6, tip: 'kare', d: 2.2, buyu: 'yatay' },
    sapel: { x0: -5.4, x1: 2.6, y0: -18.6, y1: -14.4, tip: 'kemer', d: 4.5, buyu: 'olcek' },
    tun3b: { x0: 2.6, x1: 3.8, y0: -18.6, y1: -16.7, tip: 'kare', d: 2, buyu: 'yatay' },
    oda3: { x0: 4.6, x1: 8.4, y0: -18.6, y1: -15.2, tip: 'kemer', d: 3, buyu: 'olcek' }
  },
  esya: {
    merdivenA: ['merdiven', { x: -7.3, y0: -6.6, y1: .6 }], merdivenA2: ['merdiven', { x: -7.3, y0: -12.6, y1: -6.6 }], merdivenA3: ['merdiven', { x: -7.3, y0: -18.6, y1: -12.6 }],
    agiz: ['agiz', { x: -7.3, z: -1.1 }], agizV: ['agiz', { x: 6, z: -.7 }],
    yigin: ['yigin', { x: -3.2, z: -5.5 }], moloz: ['moloz', { x0: -5, x1: -1.6, y: -6.6 }],
    k1: ['kandil', { x: -4.6, y: -4.9, z: -2.85 }], k2: ['kandil', { x: -2.1, y: -4.9, z: -2.85 }], k3: ['kandil', { x: 1.4, y: -4.9, z: -2.85 }], k4: ['kandil', { x: 3.9, y: -4.9, z: -2.85 }],
    k5: ['kandil', { x: -4, y: -10.6, z: -3.85 }], k6: ['kandil', { x: -.8, y: -10.6, z: -3.85, isik: false }], k7: ['kandil', { x: 5.6, y: -10.8, z: -3.35 }],
    k8: ['kandil', { x: -3.6, y: -16.4, z: -4.35 }], k9: ['kandil', { x: 1, y: -16.4, z: -4.35, isik: false }], k10: ['kandil', { x: 6.4, y: -16.8, z: -2.85 }],
    yatak: ['yatak', { x: 3.4, y: -6.6, z: -2, renk: '#a8452f' }], masa: ['masa', { x: 1.6, y: -6.6, z: -1.6 }],
    kupler: ['kupler', { xs: [-4.4, -3.5, -2.6, -1.5, -.6], y: -12.6 }],
    su: ['su', { y: -20.8 }], kova: ['kova', { x: 4.2, y: -19.6, ip: 7 }], saman: ['saman', { x: 4, y: -12.6 }],
    kapi: ['tasKapi', { x: -.35, y: -11.6, z: -.7, x1: 1.2, r: 1 }],
    sira: ['sira', { xs: [-3.8, -1.6, .6], y: -18.6, z: -2.4 }], yatak3: ['yatak', { x: 6.6, y: -18.6, z: -1.8, renk: '#3d6aa8' }],
    duman: ['duman', { x: 6, y0: -6, y1: 6, z: -.6 }]
  },
  adim: [
    { metin: 'Bahçende kimse görmeden dik bir kuyu kazarsan, işe aşağıdan başlarsın.', kaz: ['kuyuA'], ekle: ['merdivenA', 'agiz'], kam: [-3, -1, 30] },
    { metin: 'Çıkan toprağı gece taşırsın, komşuların hiçbir şey fark etmez.', kaz: ['tunA'], ekle: ['yigin'], kam: [-3.5, -2, 25] },
    { metin: 'Ama odayı kare oyarsan, tavan toprağın ağırlığına dayanamaz ve çöker.', kaz: ['oda1k'], ekle: ['moloz'], efekt: 'cokus', kam: [-3.4, -5, 15] },
    { metin: 'Bu yüzden tavanı kemer gibi oyar, aradaki kalın duvarı taşıyıcı bırakırsın.', kaldir: ['oda1k', 'moloz'], kaz: ['oda1', 'kapi12', 'oda2'], kam: [-.4, -5, 19] },
    { metin: 'Aşağısı zifiri karanlık; duvara oyduğun nişlere kandil yakarsın.', ekle: ['k1', 'k2', 'k3', 'k4', 'yatak', 'masa'], isik: 1, kam: [-.4, -5, 16] },
    { metin: 'Ama kandil havayı tüketir, duman birikir. Yüzeye bir hava bacası açarsın.', kaz: ['tunV', 'baca'], ekle: ['duman', 'agizV'], oklar: [[-7.3, -2.5, 'asagi'], [-3.2, -5.6, 'sag'], [2.6, -5.6, 'sag'], [6, -2.5, 'yukari']], kam: [-.6, -3.4, 25] },
    { metin: 'Daha derine inersin. Aşağısı yaz kış aynı serinlikte: burası kilerin olur.', kaz: ['kuyuA2', 'tunA2', 'salon'], ekle: ['merdivenA2', 'kupler', 'k5', 'k6'], kam: [-1.5, -9.8, 22] },
    { metin: 'Su için bir kuyuyu taban suyuna kadar indirirsin; dışarı çıkmana gerek kalmaz.', kaz: ['tun23', 'ahir', 'kuyuW'], ekle: ['su', 'kova', 'k7', 'saman'], kam: [2.4, -15, 25] },
    { metin: 'Tehlike gelirse dev yuvarlak taş kapıyı yuvarlar, geçidi içeriden kapatırsın.', ekle: ['kapi'], hareket: ['kapi'], kam: [.6, -11.3, 11] },
    { metin: 'Kat kat inersin: ahırlar, salonlar, yatak odaları. Artık bir şehrin var.', kaz: ['kuyuA3', 'tunA3', 'sapel', 'tun3b', 'oda3'], ekle: ['merdivenA3', 'k8', 'k9', 'k10', 'sira', 'yatak3'], kam: [0, -11, 40] },
    { metin: 'Kapadokya\'da Derinkuyu tam böyle; seksen metreden derine iner. Sen olsan ilk neyi kazardın?', gece: .75, isik: 1, kam: [0, -7.5, 50] }
  ],
  varsayilan: { title: 'Evinin Altına Şehir', yt_title: 'Evinin Altına Yeraltı Şehri Kazarsan Ne Olur?', yt_desc: 'Kemerli odalar, hava bacaları, kuyular ve yuvarlak taş kapılar: Kapadokya yeraltı şehirleri adım adım. Sen olsan ilk neyi kazardın?', hashtags: ['#shorts', '#yeraltışehri', '#kapadokya', '#derinkuyu', '#mühendislik', '#tarih'] }
};

const SIGINAK = {
  id: 'siginak', ad: 'Gizli sığınak', konu: 'Bahçenin altına gizli bir sığınak kazmak',
  bilgi: 'Sığınaklar demirli betonla kaplanır; girişte kalın çelik kapak olur; filtreli havalandırma borusu temiz hava sağlar; ranzalar, aylarca yetecek konserve ve su, su tankı ve jeneratör bulunur. İsviçre\'de neredeyse bütün nüfusa yetecek kadar sığınak yeri vardır.',
  oyuk: {
    kuyu: { x0: -6.2, x1: -5, y0: -5.4, y1: 0, tip: 'kare', d: 2, buyu: 'asagi' },
    oda: { x0: -5, x1: 4.6, y0: -5.4, y1: -2.4, tip: 'kare', d: 3.2, buyu: 'yatay' },
    baca: { x0: 3.4, x1: 4, y0: -2.4, y1: 0, tip: 'kare', d: 1, buyu: 'yukari' },
    kuyu2: { x0: 4.6, x1: 5.8, y0: -10, y1: -3, tip: 'kare', d: 2, buyu: 'asagi' },
    depo: { x0: -5, x1: 4.6, y0: -10, y1: -7.2, tip: 'kare', d: 3.2, buyu: 'sol' }
  },
  esya: {
    merdiven: ['merdiven', { x: -5.6, y0: -5.4, y1: .6, z: -.6 }], agiz: ['agiz', { x: -5.6, z: -1, kare: 1 }],
    yigin: ['yigin', { x: -1.5, z: -5.5 }], kapak: ['kapak', { x: -3.4, z: -1, x1: -5.6 }],
    boru: ['boru', { x: 3.7, y0: -2.6, y1: 1.4, z: -.5 }],
    L1: ['lamba', { x: -2.6, y: -2.4, z: -1.6 }], L2: ['lamba', { x: 1.9, y: -2.4, z: -1.6 }], L3: ['lamba', { x: -2.2, y: -7.2, z: -1.6 }], L4: ['lamba', { x: 2.4, y: -7.2, z: -1.6 }],
    ranza: ['ranza', { x: -3.6, y: -5.4, z: -2.5 }], ranza2: ['ranza', { x: -1.4, y: -5.4, z: -2.5, renk: '#4a6b3a' }], masa: ['masa', { x: 1.6, y: -5.4, z: -1.6 }],
    merdiven2: ['merdiven', { x: 5.2, y0: -10, y1: -5.2, z: -.6 }],
    kasa: ['kasa', { xs: [-4.3, -3.4, -2.5], y: -10, z: -2 }], raf: ['raf', { x: -.6, y: -10, z: -2.8, w: 2.2, h: 2.2, tur: 'konserve' }],
    tank: ['tank', { x: 1.8, y: -10, z: -1.9 }], jen: ['jenerator', { x: 3.6, y: -10, z: -1.6 }]
  },
  adim: [
    { metin: 'Bahçende kimseye söylemeden dar ve derin bir giriş kuyusu kazarsın.', kaz: ['kuyu'], ekle: ['merdiven', 'agiz'], kam: [-3, -1.5, 27] },
    { metin: 'Dibinden yana doğru, saklanacağın uzun bir oda oyarsın.', kaz: ['oda'], ekle: ['yigin'], kam: [-.4, -3.2, 25] },
    { metin: 'Ama toprak bir gün çöker. Her yeri demirli betonla kaplarsın.', kapla: { kuyu: 'beton', oda: 'beton' }, kam: [-.4, -3.9, 18] },
    { metin: 'Girişe kalın çelik bir kapak koyarsın; sadece içeriden açılır.', ekle: ['kapak'], hareket: ['kapak'], kam: [-4.6, .6, 11] },
    { metin: 'Ama içerideki hava biter. Filtreli bir havalandırma borusu açarsın.', kaz: ['baca'], ekle: ['boru'], oklar: [[3.7, 2.2, 'asagi'], [3.7, -1.2, 'asagi'], [1, -3.8, 'sol']], kam: [.4, -2.4, 21] },
    { metin: 'Elektrik çekersin, ranzaları kurarsın; burası artık yaşanabilir bir ev.', ekle: ['L1', 'L2', 'ranza', 'ranza2', 'masa'], isik: 1, kam: [-.4, -3.9, 17] },
    { metin: 'Bir kat aşağıya depo kazarsın: aylarca yetecek konserve ve erzak.', kaz: ['kuyu2', 'depo'], kapla: { kuyu2: 'beton', depo: 'beton' }, ekle: ['merdiven2', 'kasa', 'raf', 'L3'], kam: [0, -6.4, 25] },
    { metin: 'Su tankı ve jeneratör koyarsın; dışarıda elektrik kesilse de ışığın yanar.', ekle: ['tank', 'jen', 'L4'], kam: [1.6, -8.6, 13] },
    { metin: 'İsviçre\'de neredeyse herkese yetecek kadar sığınak var. Sen içine ilk neyi koyardın?', gece: .8, isik: 1, kam: [0, -4.4, 33] }
  ],
  varsayilan: { title: 'Bahçene Gizli Sığınak', yt_title: 'Bahçene Gizli Sığınak Kazarsan Ne Olur?', yt_desc: 'Beton duvarlar, çelik kapak, havalandırma, depo ve jeneratör: bahçenin altına sığınak adım adım. Sen içine ilk neyi koyardın?', hashtags: ['#shorts', '#sığınak', '#bunker', '#mühendislik', '#yeraltı', '#nasılyapılır'] }
};

const HAVUZ = {
  id: 'havuz', ad: 'Gizli havuz', konu: 'Evinin altına gizli bir yeraltı havuzu yapmak',
  bilgi: 'Yeraltı havuzunda su toprağa sızmasın diye her yer betonla ve su yalıtımıyla kaplanır; üstüne fayans döşenir. 8 metrelik bir havuz onlarca ton su alır. Kapalı havuzlarda nem çok yüksek olur; küf olmasın diye güçlü bir nem alma ve havalandırma şarttır. Su altı lambaları havuzu aydınlatır.',
  oyuk: {
    kuyu: { x0: -7.2, x1: -6, y0: -6, y1: 0, tip: 'kare', d: 2.2, buyu: 'asagi' },
    salon: { x0: -6, x1: 6, y0: -6, y1: -1.8, tip: 'kare', d: 4, buyu: 'yatay' },
    cukur: { x0: -4, x1: 4, y0: -8.2, y1: -6, tip: 'kare', d: 3.4, buyu: 'asagi' },
    baca: { x0: 5, x1: 5.6, y0: -1.8, y1: 0, tip: 'kare', d: 1, buyu: 'yukari' }
  },
  esya: {
    merdiven: ['merdiven', { x: -6.6, y0: -6, y1: .6 }], agiz: ['agiz', { x: -6.6, z: -1.1 }], yigin: ['yigin', { x: -2, z: -6 }],
    su: ['havuzSu', { x0: -4, x1: 4, y0: -8.2, y1: -6.25, d: 3.4 }],
    S1: ['lamba', { x: -2.4, y: -7.4, z: -3.32, renk: '#5fd3ff', duvar: 1 }], S2: ['lamba', { x: 0, y: -7.4, z: -3.32, renk: '#5fd3ff', duvar: 1 }], S3: ['lamba', { x: 2.4, y: -7.4, z: -3.32, renk: '#5fd3ff', duvar: 1 }],
    T1: ['lamba', { x: -3, y: -1.8, z: -2 }], T2: ['lamba', { x: 3, y: -1.8, z: -2 }],
    sez1: ['sezlong', { x: -5, y: -6, z: -1.9, renk: '#f4f4f4' }], sez2: ['sezlong', { x: 5, y: -6, z: -1.9, renk: '#ff7a59' }],
    bitki: ['bitki', { x: -5.3, y: -6, z: -3.4 }], bitki2: ['bitki', { x: 5.3, y: -6, z: -3.4, s: 1.2 }],
    boru: ['boru', { x: 5.3, y0: -2, y1: 1.4, z: -.5 }]
  },
  adim: [
    { metin: 'Evinin bahçesinden aşağıya, merdivenli gizli bir giriş kazarsın.', kaz: ['kuyu'], ekle: ['merdiven', 'agiz'], kam: [-4, -1.5, 28] },
    { metin: 'Altına kocaman bir salon oyarsın; toprağı gece gece taşırsın.', kaz: ['salon'], ekle: ['yigin'], kam: [0, -3.4, 28] },
    { metin: 'Salonun ortasında daha da derine, havuzun çukurunu kazarsın.', kaz: ['cukur'], kam: [0, -5.4, 24] },
    { metin: 'Ama su toprağa sızar. Her yeri betonla ve su yalıtımıyla kaplarsın.', kapla: { kuyu: 'beton', salon: 'beton', cukur: 'beton' }, kam: [0, -5, 22] },
    { metin: 'Üstüne parlak fayanslar döşersin; artık gerçek bir havuz gibi görünür.', kapla: { salon: 'mermer', cukur: 'karo' }, kam: [0, -5.6, 18] },
    { metin: 'Ve suyu doldurursun. Tonlarca su, tam evinin altında!', ekle: ['su'], kam: [0, -6.4, 15] },
    { metin: 'Su altına mavi ışıklar koyarsın; bütün salon bir anda parlar.', ekle: ['S1', 'S2', 'S3', 'T1', 'T2'], isik: 1, kam: [0, -5.2, 19] },
    { metin: 'Ama nem her yeri küflendirir. Güçlü bir nem alma bacası şart.', kaz: ['baca'], ekle: ['boru', 'sez1', 'sez2', 'bitki', 'bitki2'], oklar: [[5.3, -3.2, 'yukari'], [5.3, 2.2, 'yukari']], kam: [1, -3.4, 23] },
    { metin: 'Gece herkes uyurken, havuz sadece senin. Sen ilk kimi çağırırdın?', gece: .85, isik: 1, kam: [0, -4.2, 32] }
  ],
  varsayilan: { title: 'Evinin Altına Gizli Havuz', yt_title: 'Evinin Altına Gizli Havuz Yaparsan Ne Olur?', yt_desc: 'Kazı, beton, su yalıtımı, fayans, tonlarca su ve mavi ışıklar: evinin altına gizli havuz adım adım. Sen ilk kimi çağırırdın?', hashtags: ['#shorts', '#havuz', '#gizlihavuz', '#yeraltı', '#mühendislik', '#nasılyapılır'] }
};

const KILER = {
  id: 'kiler', ad: 'Gizli kiler', konu: 'Evinin altına kemerli bir kiler ve kitaplığın arkasına gizli bir oda kazmak',
  bilgi: 'Kemerli tavan üstteki toprağın ağırlığını yanlara dağıtır. Toprağın birkaç metre altında sıcaklık yıl boyu neredeyse sabit kalır; bu yüzden eskiden turşu, reçel ve peynir kilerde saklanırdı. Taş duvar toprağın dökülmesini önler. Eski evlerde kitaplığın arkasına gizlenmiş geçitler yapılırdı.',
  oyuk: {
    kuyu: { x0: -7, x1: -5.8, y0: -5.2, y1: 0, tip: 'kare', d: 2, buyu: 'asagi' },
    kiler: { x0: -5.8, x1: 2.4, y0: -5.2, y1: -1.6, tip: 'kemer', d: 3.2, buyu: 'olcek' },
    gecit: { x0: 2.4, x1: 3.4, y0: -5.2, y1: -3.1, tip: 'kare', d: 1.8, buyu: 'yatay' },
    gizli: { x0: 3.4, x1: 7.6, y0: -5.2, y1: -2, tip: 'kemer', d: 3, buyu: 'olcek' }
  },
  esya: {
    merdiven: ['merdiven', { x: -6.4, y0: -5.2, y1: .6 }], agiz: ['agiz', { x: -6.4, z: -1 }], yigin: ['yigin', { x: -2, z: -5.5 }],
    raf1: ['raf', { x: -3.9, y: -5.2, z: -2.75, w: 1.9, h: 2.1, tur: 'kavanoz' }], raf2: ['raf', { x: -1.7, y: -5.2, z: -2.75, w: 1.9, h: 2.1, tur: 'kavanoz' }],
    fici: ['fici', { xs: [.3, 1.4], y: -5.2, z: -1.5 }], kupler: ['kupler', { xs: [-5.1, -.4], y: -5.2, z: -1.2 }],
    k1: ['kandil', { x: -2.8, y: -2.9, z: -2.85 }], k2: ['kandil', { x: .9, y: -3.1, z: -2.85 }],
    rafKapi: ['raf', { x: 2.75, y: -5.2, z: -.95, w: .5, h: 2, tur: 'kitapYan', kayar: { x1: 1.85 } }],
    masa: ['masa', { x: 5, y: -5.2, z: -1.6 }], sandik: ['sandik', { x: 6.6, y: -5.2, z: -1.5 }],
    raf3: ['raf', { x: 4.4, y: -5.2, z: -2.6, w: 1.3, h: 1.8, tur: 'kitap' }], k3: ['kandil', { x: 5.7, y: -3.6, z: -2.65 }]
  },
  adim: [
    { metin: 'Mutfağının altından aşağıya, dik bir merdiven kazarsın.', kaz: ['kuyu'], ekle: ['merdiven', 'agiz'], kam: [-4.2, -1.5, 26] },
    { metin: 'Dibinde kemerli bir kiler oyarsın; kemer üstteki toprağın ağırlığını yanlara dağıtır.', kaz: ['kiler'], ekle: ['yigin'], kam: [-2, -3.3, 22] },
    { metin: 'Duvarları taşla örersin; toprak dökülmez, nem de azalır.', kapla: { kuyu: 'tas', kiler: 'tas' }, kam: [-1.8, -3.4, 17] },
    { metin: 'Raflara turşuları, reçelleri dizersin; fıçılara peynir basarsın.', ekle: ['raf1', 'raf2', 'fici', 'kupler'], kam: [-1.8, -3.6, 15] },
    { metin: 'Toprağın altında sıcaklık yıl boyu neredeyse aynı kalır; yiyecekler bozulmaz.', ekle: ['k1', 'k2'], isik: 1, kam: [-1.8, -3.4, 18] },
    { metin: 'Ama en arkaya, kimsenin bilmediği gizli bir oda kazarsın.', kaz: ['gecit', 'gizli'], kam: [2, -3.4, 21] },
    { metin: 'Girişini bir kitaplığın arkasına saklarsın; kitaplık kayınca geçit açılır.', ekle: ['rafKapi'], hareket: ['rafKapi'], kam: [2.7, -3.8, 10] },
    { metin: 'İçeri bir masa, eski kitaplar ve kilitli bir sandık koyarsın.', ekle: ['masa', 'sandik', 'raf3', 'k3'], kam: [5.4, -3.5, 13] },
    { metin: 'Misafirlerin kileri görür ama gizli odayı asla bulamaz. Sen orada ne saklardın?', gece: .8, isik: 1, kam: [0, -3, 29] }
  ],
  varsayilan: { title: 'Evinin Altına Gizli Kiler', yt_title: 'Evinin Altına Gizli Oda Kazarsan Ne Olur?', yt_desc: 'Kemerli kiler, taş duvarlar, turşular ve kitaplığın arkasında gizli bir oda: evinin altına kiler adım adım. Sen orada ne saklardın?', hashtags: ['#shorts', '#gizlioda', '#kiler', '#yeraltı', '#mühendislik', '#nasılyapılır'] }
};

const MADEN = {
  id: 'maden', ad: 'Altın madeni', konu: 'Bahçede altın bulmak için bir maden kuyusu ve galeriler kazmak',
  bilgi: 'Maden kuyusunun üstüne çıkrık ya da kule kurulur; yana açılan tünellere galeri denir; galerilerin tavanı ahşap desteklerle tutulur, yoksa çöker. Çıkan taş raylı vagonlarla taşınır. Eski madenciler zehirli gazı erken fark etmek için yanlarında kanarya taşırdı. Derine inildikçe su basar ve pompayla çıkarılır. Altın kayanın içinde damar halinde bulunur. Dünyanın en derin altın madenleri 3 kilometreden derine iner.',
  oyuk: {
    kuyu: { x0: -7, x1: -5.6, y0: -14, y1: 0, tip: 'kare', d: 2.2, buyu: 'asagi' },
    gal1: { x0: -5.6, x1: 6, y0: -6.8, y1: -4.6, tip: 'kare', d: 2.2, buyu: 'yatay' },
    gal2: { x0: -5.6, x1: 6, y0: -14, y1: -11.8, tip: 'kare', d: 2.2, buyu: 'yatay' },
    damar: { x0: 2.4, x1: 6.4, y0: -12, y1: -8.6, tip: 'kemer', d: 2.4, buyu: 'yukari' }
  },
  esya: {
    kule: ['kule', { x: -6.3, z: -1.1 }], merdiven: ['merdiven', { x: -6.75, y0: -14, y1: .6, z: -.5 }], kova: ['kova', { x: -5.95, y: -9, ip: 9, z: -1.4 }],
    yigin: ['yigin', { x: -3, z: -5.5 }], moloz: ['moloz', { x0: -4, x1: 1.5, y: -6.8 }],
    destek1: ['destek', { x0: -5, x1: 5.6, y0: -6.8, y1: -4.6, z: -2.05 }], destek2: ['destek', { x0: -5, x1: 5.6, y0: -14, y1: -11.8, z: -2.05 }],
    ray: ['ray', { x0: -5.6, x1: 6, y: -6.8, z: -1.1 }], vagon: ['vagon', { x: 4.2, y: -6.8, z: -1.1, x1: -4.4 }],
    L1: ['lamba', { x: -2, y: -4.6, z: -1.2, renk: '#ffd08a' }], L2: ['lamba', { x: 3, y: -4.6, z: -1.2, renk: '#ffd08a' }],
    L3: ['lamba', { x: -1.5, y: -11.8, z: -1.2, renk: '#ffd08a' }], L4: ['lamba', { x: 4.4, y: -8.8, z: -1.2, renk: '#ffd08a' }],
    kanarya: ['kanarya', { x: -4.3, y: -5.3, z: -1.4 }],
    su: ['havuzSu', { x0: -5.6, x1: 6, y0: -14, y1: -13.55, d: 2.2 }], boru: ['boru', { x: -6.15, y0: -13.8, y1: 1, z: -1.7, kapak: 0 }],
    altin: ['altin', { x0: 2.8, x1: 6, y0: -11.4, y1: -9, z: -2.33 }]
  },
  adim: [
    { metin: 'Bahçende altın aramak için dimdik, derin bir maden kuyusu kazarsın.', kaz: ['kuyu'], ekle: ['kule', 'merdiven'], kam: [-3, -6.4, 32] },
    { metin: 'Belli bir derinlikte yana doğru, galeri denen bir tünel açarsın.', kaz: ['gal1'], ekle: ['yigin', 'kova'], kam: [0, -4.4, 24] },
    { metin: 'Ama tavanı desteksiz bırakırsan, toprak bir anda üstüne çöker.', ekle: ['moloz'], efekt: 'cokus', kam: [-1.3, -5.6, 14] },
    { metin: 'Bu yüzden her birkaç adımda bir kalın ahşap destekler çakarsın.', kaldir: ['moloz'], ekle: ['destek1'], kam: [0, -5.6, 19] },
    { metin: 'Raylar döşersin; kazdığın taşı vagonla kuyuya taşırsın.', ekle: ['ray', 'vagon'], hareket: ['vagon'], kam: [0, -5.6, 17] },
    { metin: 'Aşağıda zehirli gaz birikebilir; eski madenciler yanlarında kanarya taşırdı.', ekle: ['L1', 'L2', 'kanarya'], isik: 1, kam: [-2.6, -5.6, 12] },
    { metin: 'Daha derine indikçe su basar; pompayla suyu yukarı atarsın.', kaz: ['gal2'], ekle: ['destek2', 'su', 'boru', 'L3'], kam: [0, -10.6, 26] },
    { metin: 'Ve sonunda kayanın içinde parlayan bir altın damarı bulursun!', kaz: ['damar'], ekle: ['altin', 'L4'], kam: [3.6, -10.8, 14] },
    { metin: 'Gerçek altın madenleri üç kilometreden derine iner. Sen ne kadar derine kazardın?', gece: .75, isik: 1, kam: [0, -7, 36] }
  ],
  varsayilan: { title: 'Bahçende Altın Madeni', yt_title: 'Bahçende Altın Madeni Kazarsan Ne Olur?', yt_desc: 'Maden kuyusu, galeriler, ahşap destekler, raylı vagon, kanarya ve altın damarı: bahçenin altına maden adım adım. Sen ne kadar derine kazardın?', hashtags: ['#shorts', '#altın', '#maden', '#yeraltı', '#mühendislik', '#nasılyapılır'] }
};

const SERA = {
  id: 'sera', ad: 'Yeraltı serası', konu: 'Yerin altına güneşsiz çalışan gizli bir sera kurmak',
  bilgi: 'Bitkiler fotosentez için ışığa ihtiyaç duyar; LED bitki lambaları ağırlıkla kırmızı ve mavi ışık verdiği için yeraltı seraları pembe-mor görünür. Yerin altında sıcaklık yıl boyu neredeyse sabittir. Londra\'da eski bir savaş sığınağında, yerin yaklaşık 33 metre altında salata ve yeşillik yetiştiren gerçek bir çiftlik vardır.',
  oyuk: {
    kuyu: { x0: -7, x1: -5.8, y0: -5.6, y1: 0, tip: 'kare', d: 2, buyu: 'asagi' },
    sera: { x0: -5.8, x1: 6.2, y0: -5.6, y1: -1.8, tip: 'kare', d: 3.4, buyu: 'yatay' },
    baca: { x0: 4.8, x1: 5.4, y0: -1.8, y1: 0, tip: 'kare', d: 1, buyu: 'yukari' }
  },
  esya: {
    merdiven: ['merdiven', { x: -6.4, y0: -5.6, y1: .6, z: -.6 }], agiz: ['agiz', { x: -6.4, z: -1, kare: 1 }], yigin: ['yigin', { x: -1, z: -5.5 }],
    L1: ['lamba', { x: -3.8, y: -1.8, z: -1.7, renk: '#ff7ae0' }], L2: ['lamba', { x: -1, y: -1.8, z: -1.7, renk: '#ff7ae0' }], L3: ['lamba', { x: 1.8, y: -1.8, z: -1.7, renk: '#ff7ae0' }], L4: ['lamba', { x: 4.4, y: -1.8, z: -1.7, renk: '#ff7ae0' }],
    b1: ['bitki', { x: -4.8, y: -5.6, z: -2.5, s: .8 }], b2: ['bitki', { x: -3.6, y: -5.6, z: -2.5, s: .9 }], b3: ['bitki', { x: -2.4, y: -5.6, z: -2.5, s: .8 }], b4: ['bitki', { x: -1.2, y: -5.6, z: -2.5, s: .95 }],
    b5: ['bitki', { x: 0, y: -5.6, z: -2.5, s: 1.25 }], b6: ['bitki', { x: 1.2, y: -5.6, z: -2.5, s: 1.35 }], b7: ['bitki', { x: 2.4, y: -5.6, z: -2.5, s: 1.2 }], b8: ['bitki', { x: 3.6, y: -5.6, z: -2.5, s: 1.3 }],
    tank: ['tank', { x: 5.2, y: -5.6, z: -1.9 }], boru: ['boru', { x: 5.1, y0: -2, y1: 1.4, z: -.5 }], masa: ['masa', { x: -3, y: -5.6, z: -.9 }]
  },
  adim: [
    { metin: 'Bahçende kimsenin görmediği bir köşeye dar bir kuyu kazarsın.', kaz: ['kuyu'], ekle: ['merdiven', 'agiz'], kam: [-4, -1.6, 26] },
    { metin: 'Dibinden yana doğru uzun, geniş bir oda oyarsın.', kaz: ['sera'], ekle: ['yigin'], kam: [0, -3.6, 26] },
    { metin: 'Duvarları betonla kaplarsın; toprak dökülmez, nem içeri sızmaz.', kapla: { kuyu: 'beton', sera: 'beton' }, kam: [0, -3.7, 20] },
    { metin: 'Ama aşağıda güneş yok; tavana pembe ışıklı bitki lambaları asarsın.', ekle: ['L1', 'L2', 'L3', 'L4'], isik: 1, kam: [0, -3.4, 19] },
    { metin: 'Toprak saksılara ilk fideleri dikersin.', ekle: ['b1', 'b2', 'b3', 'b4', 'masa'], isik: 1, kam: [-2.4, -4.2, 14] },
    { metin: 'Bir su deposu koyarsın; damla damla her fideye su gider.', ekle: ['tank'], isik: 1, kam: [3.6, -4.2, 13] },
    { metin: 'Ama bitkiler de nefes alır; yüzeye bir havalandırma borusu açarsın.', kaz: ['baca'], ekle: ['boru'], oklar: [[5.1, 2.2, 'asagi'], [5.1, -.8, 'asagi'], [2.4, -3.2, 'sol']], isik: 1, kam: [2.6, -2.6, 22] },
    { metin: 'Haftalar sonra sera yemyeşil olur; dışarıda kar yağsa da hasat bitmez.', ekle: ['b5', 'b6', 'b7', 'b8'], isik: 1, kam: [.4, -4, 17] },
    { metin: 'Londra\'da yerin 33 metre altında gerçekten böyle bir çiftlik var. Sen ilk ne yetiştirirdin?', gece: .8, isik: 1, kam: [0, -3.2, 30] }
  ],
  varsayilan: { title: 'Yerin Altına Gizli Sera', yt_title: 'Yerin Altına Gizli Sera Kurarsan Ne Olur?', yt_desc: 'Beton oda, pembe bitki lambaları, damla sulama ve havalandırma: güneşsiz bir sera adım adım. Sen ilk ne yetiştirirdin?', hashtags: ['#shorts', '#sera', '#yeraltı', '#tarım', '#mühendislik', '#nasılyapılır'] }
};

const KUTUPHANE = {
  id: 'kutuphane', ad: 'Gizli kütüphane', konu: 'Yerin altına iki katlı, mermer kaplı gizli bir kütüphane kazmak',
  bilgi: 'Kâğıt nemden, ışıktan ve sıcaktan zarar görür; değerli kitaplar serin, kuru ve loş odalarda saklanır. Kemerli tavan üstteki toprağın ağırlığını yanlara dağıtır. Antik İskenderiye Kütüphanesi\'nde yüz binlerce papirüs rulosu olduğu düşünülür.',
  oyuk: {
    kuyu: { x0: -7, x1: -5.8, y0: -5.4, y1: 0, tip: 'kare', d: 2, buyu: 'asagi' },
    salon: { x0: -5.8, x1: 6, y0: -5.4, y1: -1.2, tip: 'kemer', d: 3.6, buyu: 'olcek' },
    baca: { x0: 3.8, x1: 4.4, y0: -2.2, y1: 0, tip: 'kare', d: 1, buyu: 'yukari' },
    kuyu2: { x0: 6, x1: 7.2, y0: -11, y1: -5.4, tip: 'kare', d: 2, buyu: 'asagi' },
    okuma: { x0: -3, x1: 6, y0: -11, y1: -7.6, tip: 'kemer', d: 3, buyu: 'olcek' }
  },
  esya: {
    merdiven: ['merdiven', { x: -6.4, y0: -5.4, y1: .6 }], agiz: ['agiz', { x: -6.4, z: -1 }], yigin: ['yigin', { x: -1.2, z: -5.5 }],
    r1: ['raf', { x: -4.6, y: -5.4, z: -3.15, w: 2, h: 2.6, tur: 'kitap' }], r2: ['raf', { x: -2.4, y: -5.4, z: -3.15, w: 2, h: 2.6, tur: 'kitap' }],
    r3: ['raf', { x: -.2, y: -5.4, z: -3.15, w: 2, h: 2.6, tur: 'kitap' }], r4: ['raf', { x: 2, y: -5.4, z: -3.15, w: 2, h: 2.6, tur: 'kitap' }],
    k1: ['kandil', { x: -3.5, y: -2.3, z: -3.45 }], k2: ['kandil', { x: .9, y: -2.3, z: -3.45 }], k3: ['kandil', { x: 4.6, y: -3, z: -3.45 }],
    masa: ['masa', { x: 4.4, y: -5.4, z: -1.6 }], boru: ['boru', { x: 4.1, y0: -2.4, y1: 1.4, z: -.5 }],
    merdiven2: ['merdiven', { x: 6.6, y0: -11, y1: -4.8 }],
    r5: ['raf', { x: -1.6, y: -11, z: -2.6, w: 2, h: 2.2, tur: 'kitap' }], r6: ['raf', { x: .6, y: -11, z: -2.6, w: 2, h: 2.2, tur: 'kitap' }],
    masa2: ['masa', { x: 3, y: -11, z: -1.4 }], sandik: ['sandik', { x: 4.8, y: -11, z: -1.4 }], L1: ['lamba', { x: 1.6, y: -7.9, z: -1.5 }]
  },
  adim: [
    { metin: 'Kimse görmeden yerin altına inen dik bir kuyu kazarsın.', kaz: ['kuyu'], ekle: ['merdiven', 'agiz'], kam: [-4.2, -1.5, 26] },
    { metin: 'Dibinde kemerli, geniş bir salon oyarsın; kemer toprağın ağırlığını taşır.', kaz: ['salon'], ekle: ['yigin'], kam: [0, -3.2, 24] },
    { metin: 'Duvarları ve tavanı parlak mermerle kaplarsın.', kapla: { kuyu: 'mermer', salon: 'mermer' }, kam: [0, -3.3, 19] },
    { metin: 'Duvar boyunca tavana kadar uzanan kitap rafları kurarsın.', ekle: ['r1', 'r2', 'r3', 'r4'], kam: [-1.3, -3.8, 16] },
    { metin: 'Kandilleri yakarsın; salon sıcak, loş bir ışıkla dolar.', ekle: ['k1', 'k2', 'k3', 'masa'], isik: 1, kam: [0, -3.4, 18] },
    { metin: 'Ama nem kitapları çürütür; yüzeye bir havalandırma açarsın.', kaz: ['baca'], ekle: ['boru'], oklar: [[4.1, 2.2, 'asagi'], [4.1, -.6, 'asagi']], isik: 1, kam: [2.6, -2.2, 20] },
    { metin: 'Bir kat daha inersin: en değerli kitaplar için bir okuma odası.', kaz: ['kuyu2', 'okuma'], kapla: { kuyu2: 'mermer', okuma: 'mermer' }, ekle: ['merdiven2', 'r5', 'r6', 'L1'], isik: 1, kam: [2, -8, 24] },
    { metin: 'Çalışma masasının yanına kilitli bir sandık koyarsın.', ekle: ['masa2', 'sandik'], isik: 1, kam: [3.6, -9.6, 12] },
    { metin: 'Antik İskenderiye Kütüphanesi\'nde yüz binlerce rulo vardı. Senin ilk kitabın ne olurdu?', gece: .8, isik: 1, kam: [0, -5.4, 34] }
  ],
  varsayilan: { title: 'Yerin Altına Gizli Kütüphane', yt_title: 'Yerin Altına Gizli Kütüphane Kazarsan Ne Olur?', yt_desc: 'Kemerli salon, mermer duvarlar, tavana kadar raflar ve gizli bir okuma odası: yeraltı kütüphanesi adım adım. Senin ilk kitabın ne olurdu?', hashtags: ['#shorts', '#kütüphane', '#gizlioda', '#yeraltı', '#kitap', '#nasılyapılır'] }
};

const METRO = {
  id: 'metro', ad: 'Gizli metro', konu: 'Evinin altına kendi gizli metro istasyonunu ve tünelini kazmak',
  bilgi: 'Metro tünelleri kazılırken toprak çökmesin diye tavan çelik ya da ahşap kemerlerle desteklenir, sonra betonla kaplanır. Peronlar karo ile döşenir. Dünyanın ilk metrosu 1863\'te Londra\'da açıldı; İstanbul\'daki Tünel (1875) dünyanın en eski ikinci yeraltı hattıdır.',
  oyuk: {
    kuyu: { x0: -8, x1: -6.6, y0: -7, y1: 0, tip: 'kare', d: 2.2, buyu: 'asagi' },
    peron: { x0: -6.6, x1: 2, y0: -7, y1: -3.6, tip: 'kare', d: 3.4, buyu: 'yatay' },
    tunel: { x0: 2, x1: 12, y0: -7, y1: -3.8, tip: 'kemer', d: 3, buyu: 'yatay' },
    tunel2: { x0: -16, x1: -8, y0: -7, y1: -3.8, tip: 'kemer', d: 3, buyu: 'sol' },
    baca: { x0: -1.6, x1: -1, y0: -3.6, y1: 0, tip: 'kare', d: 1, buyu: 'yukari' }
  },
  esya: {
    merdiven: ['merdiven', { x: -7.3, y0: -7, y1: .6 }], agiz: ['agiz', { x: -7.3, z: -1.1, kare: 1 }], yigin: ['yigin', { x: -3, z: -5.5 }],
    moloz: ['moloz', { x0: 4, x1: 9, y: -7 }], destek: ['destek', { x0: 2.6, x1: 11.4, y0: -7, y1: -3.8, z: -2.8 }],
    ray: ['ray', { x0: -16, x1: 12, y: -7, z: -1.6 }], vagon: ['vagon', { x: 11, y: -7, z: -1.6, x1: -2.4 }],
    L1: ['lamba', { x: -4.8, y: -3.6, z: -1.7 }], L2: ['lamba', { x: -1.6, y: -3.6, z: -1.7 }], L3: ['lamba', { x: 1.2, y: -3.6, z: -1.7 }],
    L4: ['lamba', { x: 7, y: -5.2, z: -2.9, renk: '#ffd08a', duvar: 1 }], L5: ['lamba', { x: -12, y: -5.2, z: -2.9, renk: '#ffd08a', duvar: 1 }],
    sira: ['sira', { xs: [-5, -2.6], y: -7, z: -3 }], boru: ['boru', { x: -1.3, y0: -3.8, y1: 1.4, z: -.5 }]
  },
  adim: [
    { metin: 'Bahçende kimse görmeden dik bir giriş kuyusu kazarsın.', kaz: ['kuyu'], ekle: ['merdiven', 'agiz'], kam: [-4, -2, 30] },
    { metin: 'Dibinde uzun, geniş bir peron oyarsın.', kaz: ['peron'], ekle: ['yigin'], kam: [-2.4, -4.6, 24] },
    { metin: 'Peronun ucundan karanlığa doğru bir tünel açarsın; ama tavan çöker.', kaz: ['tunel'], ekle: ['moloz'], efekt: 'cokus', kam: [5.6, -5.4, 20] },
    { metin: 'Bu yüzden her iki metrede bir kalın kemer destekler koyarsın.', kaldir: ['moloz'], ekle: ['destek'], kam: [6.4, -5.4, 19] },
    { metin: 'Tüneli betonla, peronu parlak mermerle kaplarsın.', kapla: { kuyu: 'beton', peron: 'mermer', tunel: 'beton' }, kam: [1, -5.2, 25] },
    { metin: 'Öbür yöne de bir tünel kazar, baştan sona raylar döşersin.', kaz: ['tunel2'], kapla: { tunel2: 'beton' }, ekle: ['ray'], kam: [-2, -5, 36] },
    { metin: 'Lambaları yakar, banklar koyar, yüzeye bir hava bacası açarsın.', kaz: ['baca'], ekle: ['L1', 'L2', 'L3', 'L4', 'L5', 'sira', 'boru'], isik: 1, kam: [-2, -4.4, 26] },
    { metin: 'Ve karanlık tünelden ilk vagon gelir, tam evinin altında durur!', ekle: ['vagon'], hareket: ['vagon'], isik: 1, kam: [2, -5.4, 22] },
    { metin: 'Dünyanın ilk metrosu 1863\'te Londra\'da açıldı. Senin metron nereye giderdi?', gece: .8, isik: 1, kam: [-2, -4.4, 40] }
  ],
  varsayilan: { title: 'Evinin Altına Gizli Metro', yt_title: 'Evinin Altına Gizli Metro Kazarsan Ne Olur?', yt_desc: 'Giriş kuyusu, peron, kemer destekli tünel, raylar ve ilk vagon: evinin altına metro adım adım. Senin metron nereye giderdi?', hashtags: ['#shorts', '#metro', '#tünel', '#yeraltı', '#mühendislik', '#nasılyapılır'] }
};

const HAZINE = {
  id: 'hazine', ad: 'Hazine odası', konu: 'Yerin altına taş kapılı, iki katlı gizli bir hazine odası kazmak',
  bilgi: 'Eskiden değerli eşyalar yerin altındaki taş odalarda saklanırdı; girişler dar tutulur ve ağır taşlarla kapatılırdı. Kemerli tavan toprağın ağırlığını yanlara dağıtır. Altın paslanmaz ve kararmaz; binlerce yıl toprak altında kalsa da parlaklığını korur.',
  oyuk: {
    kuyu: { x0: -7.4, x1: -6.2, y0: -6, y1: 0, tip: 'kare', d: 2, buyu: 'asagi' },
    gecit: { x0: -6.2, x1: -1.4, y0: -6, y1: -4.1, tip: 'kare', d: 1.8, buyu: 'yatay' },
    oda: { x0: -1.4, x1: 6.6, y0: -6, y1: -1.8, tip: 'kemer', d: 3.4, buyu: 'olcek' },
    kuyu2: { x0: 5.4, x1: 6.6, y0: -12, y1: -6, tip: 'kare', d: 2, buyu: 'asagi' },
    kasa: { x0: -2.6, x1: 5.4, y0: -12, y1: -8.4, tip: 'kemer', d: 3, buyu: 'sol' }
  },
  esya: {
    merdiven: ['merdiven', { x: -6.8, y0: -6, y1: .6 }], agiz: ['agiz', { x: -6.8, z: -1 }], yigin: ['yigin', { x: -3, z: -5.5 }],
    kapi: ['tasKapi', { x: -3.6, y: -5, z: -.6, x1: -1.9, r: .95 }],
    k1: ['kandil', { x: .6, y: -3.6, z: -3.25 }], k2: ['kandil', { x: 4.6, y: -3.6, z: -3.25 }], k3: ['kandil', { x: -.4, y: -10, z: -2.85 }], k4: ['kandil', { x: 3.6, y: -10, z: -2.85 }],
    sandik: ['sandik', { x: 1.2, y: -6, z: -1.8 }], sandik2: ['sandik', { x: 3.8, y: -6, z: -2.4 }], kupler: ['kupler', { xs: [-.6, 5.4], y: -6, z: -1.2 }],
    merdiven2: ['merdiven', { x: 6, y0: -12, y1: -5.4 }], altin: ['altin', { x0: -2, x1: 4.8, y0: -11.6, y1: -9.2, z: -2.93 }], sandik3: ['sandik', { x: 2, y: -12, z: -1.5 }]
  },
  adim: [
    { metin: 'Bahçende kimsenin bilmediği bir köşeye dar bir kuyu kazarsın.', kaz: ['kuyu'], ekle: ['merdiven', 'agiz'], kam: [-4, -2, 28] },
    { metin: 'Dibinden yana, eğilerek geçilen dar bir geçit oyarsın.', kaz: ['gecit'], ekle: ['yigin'], kam: [-3.8, -4.6, 18] },
    { metin: 'Geçidin sonunda kemerli bir oda açarsın; kemer toprağı taşır.', kaz: ['oda'], kam: [1.8, -3.8, 22] },
    { metin: 'Duvarları kalın taşla örersin.', kapla: { kuyu: 'tas', gecit: 'tas', oda: 'tas' }, kam: [0, -3.8, 22] },
    { metin: 'Kandilleri yakar, sandıkları ve küpleri dizersin.', ekle: ['k1', 'k2', 'sandik', 'sandik2', 'kupler'], isik: 1, kam: [2.6, -4.2, 15] },
    { metin: 'Ama hırsız gelirse? Geçide yuvarlanan ağır bir taş kapı koyarsın.', ekle: ['kapi'], hareket: ['kapi'], isik: 1, kam: [-2.8, -4.8, 11] },
    { metin: 'En değerli şeyler için bir kat daha inersin: gizli kasa odası.', kaz: ['kuyu2', 'kasa'], kapla: { kuyu2: 'tas', kasa: 'tas' }, ekle: ['merdiven2', 'k3', 'k4'], isik: 1, kam: [2, -8.4, 26] },
    { metin: 'Ve duvarlar boyunca altın parıldar; altın binlerce yıl geçse de kararmaz.', ekle: ['altin', 'sandik3'], isik: 1, kam: [1.4, -10, 15] },
    { metin: 'Toprak altında bulunan hazineler hâlâ ilk günkü gibi parlıyor. Sen ne saklardın?', gece: .8, isik: 1, kam: [0, -6, 36] }
  ],
  varsayilan: { title: 'Yerin Altına Hazine Odası', yt_title: 'Yerin Altına Gizli Hazine Odası Kazarsan Ne Olur?', yt_desc: 'Dar geçit, taş duvarlar, yuvarlanan taş kapı ve altın dolu bir kasa odası: yeraltı hazine odası adım adım. Sen ne saklardın?', hashtags: ['#shorts', '#hazine', '#altın', '#gizlioda', '#yeraltı', '#nasılyapılır'] }
};

const SARNIC = {
  id: 'sarnic', ad: 'Sütunlu sarnıç', konu: 'Evinin altına Yerebatan gibi sütunlu bir su sarnıcı kazmak',
  bilgi: 'Sarnıç yağmur ve kaynak suyunu yerin altında saklayan dev bir su deposudur. Tek büyük tavan çökeceği için aralarda kalın sütunlar bırakılır, tavan kemerlerle örülür. İstanbul\'daki Yerebatan Sarnıcı 6. yüzyılda yapıldı; içinde 336 sütun vardır ve 80 bin metreküp su alabilir.',
  oyuk: {
    kuyu: { x0: -9, x1: -7.6, y0: -8, y1: 0, tip: 'kare', d: 2.2, buyu: 'asagi' },
    g1: { x0: -7.6, x1: -4.4, y0: -8, y1: -2.4, tip: 'kemer', d: 4, buyu: 'olcek' },
    g2: { x0: -3.6, x1: -.4, y0: -8, y1: -2.4, tip: 'kemer', d: 4, buyu: 'olcek' },
    g3: { x0: .4, x1: 3.6, y0: -8, y1: -2.4, tip: 'kemer', d: 4, buyu: 'olcek' },
    g4: { x0: 4.4, x1: 7.6, y0: -8, y1: -2.4, tip: 'kemer', d: 4, buyu: 'olcek' },
    taban: { x0: -7.6, x1: 7.6, y0: -8, y1: -6, tip: 'kare', d: 4, buyu: 'yatay' },
    baca: { x0: 6.4, x1: 7, y0: -2.6, y1: 0, tip: 'kare', d: 1, buyu: 'yukari' }
  },
  esya: {
    merdiven: ['merdiven', { x: -8.3, y0: -8, y1: .6 }], agiz: ['agiz', { x: -8.3, z: -1.1 }], yigin: ['yigin', { x: -4, z: -5.5 }],
    su: ['havuzSu', { x0: -7.6, x1: 7.6, y0: -8, y1: -6.6, d: 4 }],
    k1: ['kandil', { x: -6, y: -4.6, z: -3.85 }], k2: ['kandil', { x: -2, y: -4.6, z: -3.85 }], k3: ['kandil', { x: 2, y: -4.6, z: -3.85 }], k4: ['kandil', { x: 6, y: -4.6, z: -3.85 }],
    kova: ['kova', { x: -6.6, y: -5.6, ip: 3, z: -1.6 }], boru: ['boru', { x: 6.7, y0: -2.8, y1: 1.4, z: -.5 }]
  },
  adim: [
    { metin: 'Bahçende yerin derinlerine inen bir kuyu kazarsın.', kaz: ['kuyu'], ekle: ['merdiven', 'agiz'], kam: [-5, -2.4, 32] },
    { metin: 'Dibinde kemerli ilk bölmeyi oyarsın.', kaz: ['g1'], ekle: ['yigin'], kam: [-5, -5, 20] },
    { metin: 'Ama tek dev oda çöker; aralarda kalın sütunlar bırakarak yan yana kemerler oyarsın.', kaz: ['g2', 'g3', 'g4'], kam: [0, -5, 30] },
    { metin: 'Sütunların altını birbirine bağlayan derin bir havuz tabanı kazarsın.', kaz: ['taban'], kam: [0, -6, 28] },
    { metin: 'Her yeri su geçirmeyen taşla örersin.', kapla: { kuyu: 'tas', g1: 'tas', g2: 'tas', g3: 'tas', g4: 'tas', taban: 'tas' }, kam: [0, -5, 27] },
    { metin: 'Yağmur suyunu içeri yönlendirirsin; sarnıç yavaş yavaş dolar.', ekle: ['su'], kam: [0, -6.4, 24] },
    { metin: 'Sütunların arasına kandiller yakarsın; su ışıkta parlar.', ekle: ['k1', 'k2', 'k3', 'k4'], isik: 1, kam: [0, -5, 24] },
    { metin: 'Kovayla suyu çeker, nem birikmesin diye bir hava bacası açarsın.', kaz: ['baca'], ekle: ['kova', 'boru'], isik: 1, kam: [0, -4.4, 28] },
    { metin: 'İstanbul\'daki Yerebatan Sarnıcı\'nda tam 336 sütun var. Sen suyunu nerede saklardın?', gece: .8, isik: 1, kam: [0, -4.6, 36] }
  ],
  varsayilan: { title: 'Evinin Altına Sarnıç', yt_title: 'Evinin Altına Yerebatan Gibi Sarnıç Kazarsan Ne Olur?', yt_desc: 'Kemerler, kalın sütunlar, taş duvarlar ve dolan su: evinin altına sütunlu sarnıç adım adım. Sen suyunu nerede saklardın?', hashtags: ['#shorts', '#sarnıç', '#yerebatan', '#istanbul', '#yeraltı', '#tarih'] }
};

export const SENARYOLAR = [SEHIR, SIGINAK, HAVUZ, KILER, MADEN, SERA, KUTUPHANE, METRO, HAZINE, SARNIC];
export const SENARYO = SEHIR;

/* ---------------- dokular ---------------- */
function tex(w, h, draw, rep = [1, 1], srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function soilDraw(dark, hueOff = 0, seed = 0, lOff = 0) {
  return (g, w, h) => {
    const r = rng((dark ? 7 : 3) + seed * 31);
    let y = 0; while (y < h) { const bh = 20 + r() * 70, l = (dark ? 16 : 26) + lOff + r() * 10, hue = 24 + hueOff + r() * 8; g.fillStyle = `hsl(${hue},${38 + r() * 14}%,${l}%)`; g.fillRect(0, y, w, bh + 2); y += bh; }
    for (let i = 0; i < 26000; i++) { const x = r() * w, yy = r() * h, l = (dark ? 10 : 18) + lOff + r() * 26; g.fillStyle = `hsla(${26 + hueOff},35%,${l}%,${.25 + r() * .35})`; g.fillRect(x, yy, 1 + r() * 2.5, 1 + r() * 2.5); }
    g.lineCap = 'round';
    for (let i = 0; i < (dark ? 160 : 90); i++) { const x = r() * w, yy = r() * h, L = 10 + r() * (dark ? 30 : 60); g.strokeStyle = `hsla(25,40%,${dark ? 6 : 12}%,${.35 + r() * .3})`; g.lineWidth = 1 + r() * 2; g.beginPath(); g.moveTo(x, yy); g.lineTo(x + (r() - .5) * (dark ? 18 : 8), yy + L); g.stroke(); }
    for (let i = 0; i < 70; i++) { const x = r() * w, yy = r() * h, s = 3 + r() * 9, l = 30 + r() * 18; g.fillStyle = `hsl(30,18%,${l}%)`; g.beginPath(); g.ellipse(x, yy, s, s * (.6 + r() * .4), r() * 3, 0, 7); g.fill(); }
  };
}
const speckle = (g, w, h, n, col, r) => { for (let i = 0; i < n; i++) { g.fillStyle = col(r()); g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); } };
const MAT_DRAW = {
  beton: (g, w, h) => { const r = rng(21); g.fillStyle = '#9a9894'; g.fillRect(0, 0, w, h); speckle(g, w, h, 30000, v => `hsla(40,4%,${45 + v * 30}%,.35)`, r);
    g.strokeStyle = 'rgba(60,60,58,.55)'; g.lineWidth = 2; for (let x = 0; x <= w; x += w / 4) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y <= h; y += h / 2) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.fillStyle = 'rgba(50,50,50,.5)'; for (let x = w / 8; x < w; x += w / 4) for (let y = h / 8; y < h; y += h / 4) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); } },
  karo: (g, w, h) => { const r = rng(23), n = 20, s = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = `hsl(${192 + r() * 8},${55 + r() * 15}%,${52 + r() * 10}%)`; g.fillRect(i * s, j * s, s, s); }
    g.strokeStyle = 'rgba(235,245,250,.9)'; g.lineWidth = 2; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.stroke(); g.beginPath(); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke(); } },
  mermer: (g, w, h) => { const r = rng(25); g.fillStyle = '#ece8e1'; g.fillRect(0, 0, w, h); g.lineCap = 'round';
    for (let i = 0; i < 26; i++) { let x = r() * w, y = r() * h; g.strokeStyle = `hsla(30,8%,${55 + r() * 20}%,${.25 + r() * .3})`; g.lineWidth = .6 + r() * 1.6; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 14; k++) { x += (r() - .3) * 30; y += (r() - .5) * 22; g.lineTo(x, y); } g.stroke(); }
    g.strokeStyle = 'rgba(160,150,140,.5)'; g.lineWidth = 1.5; for (let x = 0; x <= w; x += w / 4) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); g.beginPath(); g.moveTo(0, x); g.lineTo(w, x); g.stroke(); } },
  tas: (g, w, h) => { const r = rng(27), rows = 10, bh = h / rows; g.fillStyle = '#5b5045'; g.fillRect(0, 0, w, h);
    for (let j = 0; j < rows; j++) { let x = -(j % 2) * 40; while (x < w) { const bw = 60 + r() * 50; g.fillStyle = `hsl(${30 + r() * 10},${18 + r() * 14}%,${48 + r() * 16}%)`; g.beginPath(); g.roundRect ? g.roundRect(x + 2, j * bh + 2, bw - 4, bh - 4, 6) : g.rect(x + 2, j * bh + 2, bw - 4, bh - 4); g.fill(); x += bw; } }
    speckle(g, w, h, 12000, v => `hsla(30,15%,${25 + v * 40}%,.3)`, r); }
};

/* ---------------- motor ---------------- */
export function createKazi(width, height, SEN = SEHIR, opt = {}) {
  const seed = opt.seed ?? 1, R0 = rng(seed * 977 + 13), pickR = a => a[Math.floor(R0() * a.length)];
  const OYUK = SEN.oyuk;
  const canvas = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(width, height, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, width / height, .1, 600);
  const MK0 = MEKANLAR.find(m => m.id === opt.mekan) || MEKANLAR[0], DAY = new THREE.Color(pickR(MK0.gok)), NIGHT = new THREE.Color('#0a1226'); scene.background = DAY.clone();
  const hemi = new THREE.HemisphereLight(0xdfeeff, 0x5a4630, 1.3); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1dc, 2.4); sun.position.set(14, 30, 26); sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -10, near: 1, far: 90 }); sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0005; scene.add(sun, sun.target);
  const ambUnder = new THREE.AmbientLight(0xffb070, 0); scene.add(ambUnder);

  const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .85, ...o });
  const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y + h / 2, z); b.castShadow = b.receiveShadow = true; return b; };
  const cyl = (rt, rb, h, m, x = 0, y = 0, z = 0, seg = 16) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m); c.position.set(x, y + h / 2, z); c.castShadow = true; return c; };

  /* yüzey: mekâna göre (ev bahçesi, çöl, karlı dağ, ada, orman); renkler tohuma göre değişir */
  const MK = MEKANLAR.find(m => m.id === opt.mekan) || MEKANLAR[0];
  const glassM = new THREE.MeshStandardMaterial({ color: '#1d2b3d', roughness: .15, metalness: .4, emissive: '#ffcf7a', emissiveIntensity: 0 });
  const trunkM = M('#5b4430');
  const house = new THREE.Group(); house.position.set((R0() - .5) * 3, 0, -15); scene.add(house);
  let duman = { x: 3.6, y: 10.6, z: -1.5 }; // ev bacası dumanı (house'a göre); null = duman yok
  const groundTex = (hue, sat, lig, spr = 20, cizgi = true) => tex(512, 512, (g, w, h) => { const r = rng(11 + seed); g.fillStyle = `hsl(${hue},${sat}%,${lig}%)`; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { g.fillStyle = `hsla(${hue + r() * spr},${sat + r() * 15}%,${lig - 10 + r() * 20}%,.55)`; g.fillRect(r() * w, r() * h, 1.5, cizgi ? 3 + r() * 4 : 1.5 + r() * 2); } }, [24, 24]);
  const ground = (t) => { const gm = new THREE.Mesh(new THREE.PlaneGeometry(160, 120), M('#ffffff', { map: t, roughness: 1 })); gm.rotation.x = -Math.PI / 2; gm.position.set(0, 0, -60); gm.receiveShadow = true; scene.add(gm); return gm; };
  const tside = R0() < .5 ? 1 : -1;
  const pencere = (grp, x, y, z, w = 1.2, h = 1.4, cer = M('#f4f2ee')) => { grp.add(box(w + .25, h + .25, .12, cer, x, y - .12, z), box(w, h, .14, glassM, x, y, z + .02)); };
  const kutuk = (r, L, m, x, y, z, eksen = 'x') => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 8), m); c.position.set(x, y, z); if (eksen === 'x') c.rotation.z = Math.PI / 2; else c.rotation.x = Math.PI / 2; c.castShadow = c.receiveShadow = true; return c; };
  const mesh = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
  const YAP = {
    ev: () => {
      const gh = 88 + R0() * 14; ground(groundTex(gh, 45, 42));
      const wallM = M(pickR(['#cfcbc3', '#e6dccb', '#d7c3a8', '#c9d2d6', '#efe9df', '#d9b9a0']), { roughness: .9 }), trimM = M('#f4f2ee'), roofM = M(pickR(['#8f3d2f', '#5b4a44', '#3f4f63', '#a2553a', '#6b3b2e']), { roughness: .75 }), shutM = M(pickR(['#24395e', '#2f5a3a', '#6a2b2b', '#3b3b3b', '#7a5a2b']));
      house.add(box(13, .5, 9, M('#8d8a83'), 0, 0, 0), box(12.4, 6.6, 8.4, wallM, 0, .5, 0));
      { const sh = new THREE.Shape(); sh.moveTo(-7, 0); sh.lineTo(7, 0); sh.lineTo(0, 3.4); sh.closePath(); const g = new THREE.ExtrudeGeometry(sh, { depth: 9.6, bevelEnabled: false }); g.translate(0, 0, -4.8);
        const roof = new THREE.Mesh(g, roofM); roof.position.y = 7.1; roof.castShadow = true; house.add(roof); house.add(box(1, 2.4, 1, M('#7a6a5c'), 3.6, 8.2, -1.5)); }
      const win = (x, y) => { const z = 4.21; house.add(box(1.5, 1.9, .12, trimM, x, y - .1, z)); house.add(box(1.25, 1.6, .14, glassM, x, y + .05, z + .02));
        house.add(box(.12, 1.6, .16, trimM, x, y + .05, z + .03), box(1.25, .1, .16, trimM, x, y + .8, z + .03)); house.add(box(.5, 1.8, .1, shutM, x - 1.05, y - .05, z), box(.5, 1.8, .1, shutM, x + 1.05, y - .05, z)); };
      [-4.6, -1.8, 1.8, 4.6].forEach(x => win(x, 4.6)); [-4.6, 4.6].forEach(x => win(x, 1.6));
      house.add(box(2.6, 2.6, .12, trimM, 0, .5, 4.21), box(2.2, 2.3, .16, glassM, 0, .55, 4.24));
      house.add(box(4.6, .2, 2.2, trimM, 0, 3.4, 5.2), box(.16, 2.9, .16, trimM, -2.1, .5, 6.1), box(.16, 2.9, .16, trimM, 2.1, .5, 6.1));
      const treeM = [M('#3d6e2c'), M('#4f8a34'), M('#2f5a24')];
      const tree = (x, z, s = 1) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.add(box(.45 * s, 2.6 * s, .45 * s, trunkM)); const r = rng(x * 13 + z * 7 + 99 + seed);
        for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry((1.3 + r() * .7) * s, 1), treeM[i % 3]); b.position.set((r() - .5) * 1.6 * s, (2.8 + r() * 1.6) * s, (r() - .5) * 1.6 * s); b.castShadow = true; g.add(b); } scene.add(g); };
      tree(-11 * tside, -9, 1.2); tree(10.5 * tside, -11, 1.4); tree(-15, -24, 1.6); tree(16, -26, 1.5); tree(4, -30, 1.8); tree(-6, -32, 1.7);
      const fenceM = M('#e8e4dc'); for (let x = -22; x <= 22; x += 1.2) scene.add(box(.12, 1.1, .12, fenceM, x, 0, -26)); scene.add(box(44, .1, .08, fenceM, 0, .9, -26), box(44, .1, .08, fenceM, 0, .5, -26));
      { const tx = 6.5 * tside; const t = box(1.4, .08, 1, M('#6d5640'), tx, .8, -6); scene.add(t, box(.1, .8, .1, trunkM, tx, 0, -6)); for (const dx of [-1, 1]) scene.add(box(.6, .5, .6, M('#6d5640'), tx + dx * 1.1, 0, -6)); }
    },
    col: () => {
      const sh = 36 + R0() * 6; ground(groundTex(sh, 55, 68, 8, false));
      const kumM = M(`hsl(${sh},50%,66%)`, { roughness: 1 });
      for (const [x, z, r, h] of [[-26, -40, 14, 5], [20, -46, 18, 7], [-4, -62, 22, 9], [36, -30, 10, 4], [-40, -28, 10, 3.5]]) { const d = mesh(new THREE.SphereGeometry(r, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), kumM, x, 0, z); d.scale.y = h / r; scene.add(d); }
      const kerM = M(pickR(['#c98f5a', '#b97a48', '#d4a06a', '#c2864f']), { roughness: 1 }), kapM = M('#5b3a22');
      house.add(box(11, 5.2, 8, kerM, 0, 0, 0), box(11.4, .5, 8.4, kerM, 0, 5.2, 0), box(4.6, 2.6, 4.6, kerM, -2.6, 5.7, -1));
      for (let x = -5; x <= 5; x += 1.25) house.add(kutuk(.12, .8, darkWood(), x, 4.6, 4.2, 'z'));
      house.add(box(1.9, 3, .14, kapM, 0, 0, 4.05)); [-3.6, 3.6].forEach(x => pencere(house, x, 2.6, 4.02, 1.1, 1.1, kerM)); pencere(house, -2.6, 6.9, 1.32, .9, .9, kerM);
      duman = null;
      const kaktusM = M('#4f8a3c');
      const kaktus = (x, z, s = 1) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.add(cyl(.45 * s, .5 * s, 4.2 * s, kaktusM, 0, 0, 0, 10));
        for (const [dx, y, h] of [[-.9, 1.6, 1.6], [.9, 2.2, 1.3]]) { g.add(kutuk(.3 * s, .9 * s, kaktusM, dx * .55 * s, y * s, 0)); g.add(cyl(.3 * s, .3 * s, h * s, kaktusM, dx * s, y * s, 0, 8)); } scene.add(g); };
      kaktus(-11 * tside, -8, 1); kaktus(12 * tside, -12, 1.2); kaktus(-17, -27, 1.4); kaktus(15, -30, 1.1); kaktus(6, -24, .8);
      const palm = (x, z, s) => palmiye(x, z, s); palm(-8 * tside, -26, 1.3); palm(-12 * tside, -30, 1.1);
      scene.add(box(1.4, .9, 1, M('#8a5b34'), 7 * tside, 0, -5), cyl(.5, .4, 1.3, M('#b5683d'), 8.6 * tside, 0, -6, 12));
    },
    kar: () => {
      ground(groundTex(205, 30, 93, 6, false));
      const karM = M('#f6f9fc', { roughness: .95 }), kayaM = M('#8c8f96', { roughness: 1 });
      for (const [x, z, r, h] of [[-36, -70, 26, 30], [10, -85, 34, 42], [46, -66, 24, 26], [-60, -90, 30, 34]]) { const d = mesh(new THREE.ConeGeometry(r, h, 7), kayaM, x, h / 2, z); scene.add(d); const c = mesh(new THREE.ConeGeometry(r * .42, h * .42, 7), karM, x, h - h * .21 + .2, z); scene.add(c); }
      const logM = M(pickR(['#7a4f2e', '#6b4428', '#8a5a34']), { roughness: .9 });
      house.add(box(11, .6, 8, kayaM, 0, 0, 0)); for (let y = .88; y < 6; y += .55) house.add(kutuk(.28, 11.2, logM, 0, y, 3.85), kutuk(.28, 8, logM, 5.35, y, 0, 'z'), kutuk(.28, 8, logM, -5.35, y, 0, 'z'));
      house.add(box(10.6, 5.4, 7.6, logM, 0, .6, 0));
      { const sh = new THREE.Shape(); sh.moveTo(-6.6, 0); sh.lineTo(6.6, 0); sh.lineTo(0, 4); sh.closePath(); const g = new THREE.ExtrudeGeometry(sh, { depth: 9.4, bevelEnabled: false }); g.translate(0, 0, -4.7);
        const roof = new THREE.Mesh(g, karM); roof.position.y = 6; roof.castShadow = true; house.add(roof); house.add(box(1, 2.6, 1, kayaM, 3.4, 7.4, -1.5)); }
      house.add(box(1.8, 3, .14, M('#4a2e1a'), 0, .6, 4.05)); [-3.4, 3.4].forEach(x => pencere(house, x, 3, 4.05, 1.2, 1.2, M('#e9e2d6')));
      duman = { x: 3.4, y: 10.2, z: -1.5 };
      const camM = [M('#24522f'), M('#2d6238')];
      const cam = (x, z, s = 1) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.add(box(.4 * s, 1.4 * s, .4 * s, trunkM));
        for (let i = 0; i < 3; i++) { g.add(mesh(new THREE.ConeGeometry((2 - i * .5) * s, 2.4 * s, 9), camM[i % 2], 0, (2 + i * 1.5) * s, 0)); g.add(mesh(new THREE.ConeGeometry((1.1 - i * .28) * s, .9 * s, 9), karM, 0, (2.9 + i * 1.5) * s, 0)); } scene.add(g); };
      cam(-11 * tside, -9, 1.2); cam(10 * tside, -11, 1.4); cam(-15, -25, 1.6); cam(16, -24, 1.5); cam(5, -31, 1.8); cam(-6, -33, 1.7); cam(-22, -18, 1.3); cam(23, -16, 1.2);
      { const g = new THREE.Group(); g.position.set(7 * tside, 0, -6); g.add(mesh(new THREE.SphereGeometry(1, 14, 10), karM, 0, .9, 0), mesh(new THREE.SphereGeometry(.7, 14, 10), karM, 0, 2.3, 0), mesh(new THREE.SphereGeometry(.48, 14, 10), karM, 0, 3.3, 0), mesh(new THREE.ConeGeometry(.1, .6, 8), M('#e07020'), 0, 3.3, .7).rotateX(Math.PI / 2)); scene.add(g); }
    },
    ada: () => {
      ground(groundTex(44, 55, 80, 6, false));
      const deniz = new THREE.Mesh(new THREE.PlaneGeometry(400, 200), new THREE.MeshStandardMaterial({ color: pickR(['#1f8fc4', '#1a9bb8', '#2a86c9']), roughness: .25, metalness: .1 })); deniz.rotation.x = -Math.PI / 2; deniz.position.set(0, .05, -160); scene.add(deniz);
      const sig = new THREE.Mesh(new THREE.PlaneGeometry(400, 14), new THREE.MeshStandardMaterial({ color: '#58c9d6', roughness: .3, transparent: true, opacity: .85 })); sig.rotation.x = -Math.PI / 2; sig.position.set(0, .06, -57); scene.add(sig);
      const sazM = M(pickR(['#c9a45a', '#b8934e', '#d4b06a']), { roughness: 1 }), tahM = M(pickR(['#8a6240', '#9a6c44', '#7a5636']));
      for (const x of [-4.6, 4.6]) for (const z of [-3.4, 3.4]) house.add(box(.4, 1.4, .4, tahM, x, 0, z));
      house.add(box(10, .3, 7.6, tahM, 0, 1.4, 0), box(9, 4.2, 6.6, tahM, 0, 1.7, 0));
      { const r = mesh(new THREE.ConeGeometry(7.4, 4.4, 4), sazM, 0, 8.1, 0); r.rotation.y = Math.PI / 4; r.scale.z = .85; house.add(r); }
      house.add(box(1.7, 2.8, .14, M('#5a3d26'), 0, 1.7, 3.35)); [-3, 3].forEach(x => pencere(house, x, 3.8, 3.35, 1.1, 1, tahM));
      house.add(box(3, .25, 1.8, tahM, 0, .9, 4.6));
      duman = null;
      palmiye(-11 * tside, -8, 1.3); palmiye(12 * tside, -12, 1.5); palmiye(-17, -27, 1.6); palmiye(16, -30, 1.4); palmiye(5, -36, 1.2); palmiye(-24, -14, 1.2);
      scene.add(box(.08, 2.2, .08, trunkM, 7 * tside, 0, -5)); { const s = mesh(new THREE.ConeGeometry(2, 1, 12), M(pickR(['#e8533f', '#f2b134', '#3e8fd1'])), 7 * tside, 2.5, -5); scene.add(s); }
      scene.add(box(.7, .3, 1.8, M('#efefef'), 9 * tside, 0, -6));
    },
    orman: () => {
      const gh = 100 + R0() * 12; ground(groundTex(gh, 40, 32));
      const logM = M(pickR(['#6b4428', '#7a4f2e', '#5e3b22']), { roughness: .9 }), catiM = M(pickR(['#3b4a3a', '#5b3a2a', '#4a4038']));
      house.add(box(10, .5, 7.5, M('#6f6a62'), 0, 0, 0)); for (let y = .77; y < 5.3; y += .55) house.add(kutuk(.27, 10.2, logM, 0, y, 3.55), kutuk(.27, 7.4, logM, 4.85, y, 0, 'z'), kutuk(.27, 7.4, logM, -4.85, y, 0, 'z'));
      house.add(box(9.6, 4.8, 7, logM, 0, .5, 0));
      { const sh = new THREE.Shape(); sh.moveTo(-6, 0); sh.lineTo(6, 0); sh.lineTo(0, 3.6); sh.closePath(); const g = new THREE.ExtrudeGeometry(sh, { depth: 8.6, bevelEnabled: false }); g.translate(0, 0, -4.3);
        const roof = new THREE.Mesh(g, catiM); roof.position.y = 5.3; roof.castShadow = true; house.add(roof); house.add(box(.9, 2.4, .9, M('#77716a'), 3, 6.4, -1.4)); }
      house.add(box(1.7, 2.8, .14, M('#3e2615'), 0, .5, 3.6)); [-3, 3].forEach(x => pencere(house, x, 2.8, 3.62, 1.1, 1.1, M('#d9cdb8')));
      duman = { x: 3, y: 8.8, z: -1.4 };
      const treeM = [M('#2c5a26'), M('#386b2c'), M('#24491f')], camM = [M('#1f4a28'), M('#28593a')];
      const tree = (x, z, s = 1) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.add(box(.5 * s, 3 * s, .5 * s, trunkM)); const r = rng(x * 13 + z * 7 + 99 + seed);
        for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry((1.4 + r() * .7) * s, 1), treeM[i % 3]); b.position.set((r() - .5) * 1.6 * s, (3.2 + r() * 1.6) * s, (r() - .5) * 1.6 * s); b.castShadow = true; g.add(b); } scene.add(g); };
      const cam = (x, z, s = 1) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.add(box(.4 * s, 1.6 * s, .4 * s, trunkM)); for (let i = 0; i < 3; i++) g.add(mesh(new THREE.ConeGeometry((2 - i * .5) * s, 2.6 * s, 9), camM[i % 2], 0, (2.2 + i * 1.6) * s, 0)); scene.add(g); };
      const rr = rng(seed * 31 + 7); for (let i = 0; i < 26; i++) { const x = (rr() - .5) * 70, z = -20 - rr() * 40; if (Math.abs(x) < 8 && z > -24) continue; (i % 2 ? tree : cam)(x, z, 1.2 + rr() * .9); }
      tree(-11 * tside, -9, 1.3); cam(10.5 * tside, -10, 1.5); tree(-16, -16, 1.5); cam(17, -17, 1.6);
      { const g = new THREE.Group(); g.position.set(7 * tside, 0, -5); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; g.add(mesh(new THREE.DodecahedronGeometry(.32, 0), M('#7d7a74'), Math.cos(a) * .9, .2, Math.sin(a) * .9)); }
        for (let i = 0; i < 3; i++) { const l = kutuk(.1, 1.4, trunkM, 0, .35, 0); l.rotation.set(0, i * 2.1, 1.2); g.add(l); } g.add(mesh(new THREE.ConeGeometry(.45, 1, 8), new THREE.MeshStandardMaterial({ color: '#ff9a2e', emissive: '#ff6a00', emissiveIntensity: 1.4 }), 0, .7, 0)); scene.add(g);
        for (const dx of [-1.9, 1.9]) scene.add(kutuk(.35, 1.6, logM, 7 * tside + dx, .35, -5, 'z')); }
    }
  };
  function darkWood() { return M('#4e3622'); }
  function palmiye(x, z, s = 1) { const g = new THREE.Group(); g.position.set(x, 0, z); const gm = M('#8a6a45'), ym = [M('#3d8a34'), M('#4f9e3c')]; let px = 0, py = 0;
    for (let i = 0; i < 7; i++) { const c = cyl(.28 * s - i * .015 * s, .32 * s - i * .015 * s, 1.1 * s, gm, px, py, 0, 8); c.rotation.z = -.05 * i; g.add(c); px += .12 * s * i * .25; py += 1.05 * s; }
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, y = new THREE.Mesh(new THREE.BoxGeometry(3.4 * s, .08, .7 * s), ym[i % 2]); y.position.set(px + Math.cos(a) * 1.5 * s, py - .2 * s, Math.sin(a) * 1.5 * s); y.rotation.y = -a; y.rotation.z = -.35; y.castShadow = true; g.add(y); }
    scene.add(g); }
  (YAP[MK.id] || YAP.ev)();

  /* toprak kesit yüzü */
  const hueOff = (R0() - .5) * 10 + (MK.ton || 0), lOff = MK.acik || 0;
  const maskC = document.createElement('canvas'); maskC.width = MW; maskC.height = MH; const mg = maskC.getContext('2d');
  const maskT = new THREE.CanvasTexture(maskC); maskT.colorSpace = THREE.NoColorSpace;
  const soilT = tex(1024, 1024, soilDraw(false, hueOff, seed, lOff), [3, 3]), soilB = tex(1024, 1024, soilDraw(false, hueOff, seed, lOff), [3, 3], false);
  const faceCol = new THREE.Color(pickR(MK.toprak));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(2 * XW, YD), new THREE.MeshStandardMaterial({ map: soilT, bumpMap: soilB, bumpScale: 2.2, alphaMap: maskT, alphaTest: .5, roughness: 1, color: faceCol }));
  face.position.set(0, -YD / 2, 0); face.receiveShadow = true; scene.add(face);
  scene.add(box(2 * XW, .18, .3, M(MK.serit), 0, -.12, -.12));
  const innerT = tex(512, 512, soilDraw(true, hueOff, seed, lOff), [1, 1]), innerB = tex(512, 512, soilDraw(true, hueOff, seed, lOff), [1, 1], false);
  const MATS = { toprak: new THREE.MeshStandardMaterial({ map: innerT, bumpMap: innerB, bumpScale: 3, color: '#c79a72', roughness: 1, side: THREE.BackSide, emissive: '#ff8a3a', emissiveIntensity: 0, emissiveMap: innerT }) };
  const matOf = k => { if (!MATS[k]) { const t = tex(512, 512, MAT_DRAW[k]); MATS[k] = new THREE.MeshStandardMaterial({ map: t, roughness: k === 'karo' ? .35 : k === 'mermer' ? .6 : .95, color: k === 'mermer' ? '#d8d3cb' : '#ffffff', side: THREE.BackSide, emissive: '#ffb070', emissiveIntensity: 0, emissiveMap: t }); } return MATS[k]; };

  const cav = {}; // id → {def, mesh, p}
  function shapePts(c, p) {
    let { x0, x1, y0, y1 } = c; const cx = (x0 + x1) / 2;
    if (c.buyu === 'asagi') y0 = y1 - (y1 - y0) * p; else if (c.buyu === 'yukari') y1 = y0 + (y1 - y0) * p;
    else if (c.buyu === 'yatay') x1 = x0 + (x1 - x0) * p; else if (c.buyu === 'sol') x0 = x1 - (x1 - x0) * p;
    else { const w = (x1 - x0) * p, h = (y1 - y0) * p; x0 = cx - w / 2; x1 = cx + w / 2; y1 = y0 + h; }
    if (x1 - x0 < .02 || y1 - y0 < .02) return null;
    if (c.tip !== 'kemer') return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    const r = Math.min((x1 - x0) / 2, y1 - y0), sp = y1 - r, mx = (x0 + x1) / 2, pts = [[x0, y0], [x1, y0], [x1, sp]];
    for (let i = 1; i < 18; i++) { const a = Math.PI * i / 18; pts.push([mx + Math.cos(a) * (x1 - x0) / 2, sp + Math.sin(a) * r]); }
    pts.push([x0, sp]); return pts;
  }
  for (const [id, def] of Object.entries(OYUK)) { const mesh = new THREE.Mesh(new THREE.BufferGeometry(), MATS.toprak); mesh.visible = false; mesh.receiveShadow = true; scene.add(mesh); cav[id] = { def, mesh, p: -1 }; }
  function setCav(id, p) {
    const c = cav[id]; p = Math.round(p * 60) / 60; if (c.p === p) return false; c.p = p;
    const pts = p > 0 ? shapePts(c.def, p) : null; c.pts = pts; c.mesh.visible = !!pts;
    if (pts) { const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))); const g = new THREE.ExtrudeGeometry(sh, { depth: c.def.d, bevelEnabled: false, curveSegments: 4 }); g.translate(0, 0, -c.def.d);
      const pos = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i); uv.setXY(i, (x + z * .7) / 6, (y + z * .3) / 6); }
      c.mesh.geometry.dispose(); c.mesh.geometry = g; }
    return true;
  }
  function drawMask() {
    mg.fillStyle = '#fff'; mg.fillRect(0, 0, MW, MH); mg.fillStyle = '#000';
    for (const c of Object.values(cav)) { if (!c.pts) continue; mg.beginPath(); c.pts.forEach(([x, y], i) => { const px = (x + XW) / (2 * XW) * MW, py = -y / YD * MH; i ? mg.lineTo(px, py) : mg.moveTo(px, py); }); mg.closePath(); mg.fill(); }
    maskT.needsUpdate = true;
  }

  /* eşyalar */
  const woodM = M('#7a5734'), darkWoodM = M('#4e3622'), clayM = M('#9a5b36', { roughness: .7 }), stoneM = M('#d6cbb8', { roughness: 1, map: tex(256, 256, soilDraw(false), [1, 1]) });
  const metalM = M('#7d8790', { roughness: .45, metalness: .7 }), darkMetalM = M('#3d4349', { roughness: .5, metalness: .6 });
  const BOOK = ['#8a2b2b', '#2b4f8a', '#2f6b3b', '#8a6a2b', '#5a2b6b'], bookM = BOOK.map(c => M(c));
  const lights = [];
  const G = (x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); return g; };
  const FAB = {
    merdiven: ({ x, y0, y1, z = -.7 }) => { const g = G(x, y0, z), L = y1 - y0; g.add(box(.08, L, .08, woodM, -.32, 0, 0), box(.08, L, .08, woodM, .32, 0, 0)); for (let y = .3; y < L; y += .38) g.add(box(.64, .06, .08, woodM, 0, y, 0)); return { obj: g, giris: 'belir', ses: 'tahta' }; },
    agiz: ({ x, z = -1.1, kare }) => { const g = G(x, 0, z), cm = M('#8c8a86');
      if (kare) g.add(box(1.6, .3, .2, cm, 0, 0, .7), box(1.6, .3, .2, cm, 0, 0, -.7), box(.2, .3, 1.6, cm, .7, 0, 0), box(.2, .3, 1.6, cm, -.7, 0, 0));
      else { const rm = stoneM.clone(); rm.side = THREE.DoubleSide; const ring = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.05, .35, 20, 1, true), rm); ring.position.y = .17; ring.castShadow = true; g.add(ring); }
      const hole = new THREE.Mesh(kare ? new THREE.PlaneGeometry(1.3, 1.3) : new THREE.CircleGeometry(.95, 20), new THREE.MeshBasicMaterial({ color: '#0d0905' })); hole.rotation.x = -Math.PI / 2; hole.position.y = .02; g.add(hole); return { obj: g, giris: 'belir', ses: 'tahta' }; },
    yigin: ({ x, z }) => { const g = G(x, 0, z); const c = new THREE.Mesh(new THREE.ConeGeometry(1.9, 1.5, 18), M('#6b4a2e', { map: soilT })); c.position.y = .75; c.castShadow = true; g.add(c); return { obj: g, giris: 'buyu', ses: 'toprak' }; },
    moloz: ({ x0, x1, y, z = -.5, dz = 2.2 }) => { const g = G(), r = rng(5); for (let i = 0; i < 16; i++) { const s = .25 + r() * .5, m = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), stoneM); m.position.set(x0 + r() * (x1 - x0), y + s * .6 + (i > 10 ? .4 : 0), z - r() * dz); m.rotation.set(r() * 3, r() * 3, r() * 3); m.userData.fall = 1.5 + r() * 1.2; g.add(m); } return { obj: g, giris: 'cokus', ses: 'cokus' }; },
    kandil: ({ x, y, z, isik = true }) => { const g = G(x, y, z);
      const nis = new THREE.Mesh(new THREE.BoxGeometry(.7, .6, .3), new THREE.MeshStandardMaterial({ color: '#2a1a10', roughness: 1 })); nis.position.set(0, .25, -.05); g.add(nis);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(.16, 12, 8), clayM); lamp.scale.y = .5; g.add(lamp);
      const fl = new THREE.Mesh(new THREE.ConeGeometry(.06, .22, 8), new THREE.MeshBasicMaterial({ color: '#ffcf6b' })); fl.position.y = .17; g.add(fl);
      let L = null; if (isik) { L = new THREE.PointLight(0xffa64d, 0, 9, 1.6); L.position.set(0, .4, .6); g.add(L); lights.push(L); }
      return { obj: g, giris: 'buyu', flame: fl, light: L, ses: 'kandil' }; },
    lamba: ({ x, y, z, renk = '#fff1d6', duvar }) => { const g = G(x, y, z), col = new THREE.Color(renk);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(duvar ? .16 : .13, 12, 8), new THREE.MeshBasicMaterial({ color: col.clone().lerp(new THREE.Color('#ffffff'), .5) }));
      if (duvar) { bulb.scale.z = .4; g.add(bulb); } else { g.add(box(.02, .5, .02, darkMetalM, 0, -.5, 0)); const sm = darkMetalM.clone(); sm.side = THREE.DoubleSide; const sh = new THREE.Mesh(new THREE.ConeGeometry(.28, .22, 14, 1, true), sm); sh.position.y = -.55; g.add(sh); bulb.position.y = -.66; g.add(bulb); }
      const L = new THREE.PointLight(col, 0, duvar ? 8 : 10, 1.5); L.position.set(0, duvar ? 0 : -.8, duvar ? .5 : 0); g.add(L); lights.push(L);
      return { obj: g, giris: 'belir', light: L, elektrik: 1, ses: 'elektrik' }; },
    yatak: ({ x, y, z, renk = '#a8452f' }) => { const g = G(x, y, z); g.add(box(1.9, .35, 1, woodM), box(1.8, .15, .95, M(renk), 0, .35, 0), box(.5, .12, .7, M('#efe8dc'), -.6, .5, 0)); return { obj: g, giris: 'dus', ses: 'koy' }; },
    ranza: ({ x, y, z, renk = '#7a4b2a' }) => { const g = G(x, y, z); for (const dx of [-.9, .9]) for (const dz of [-.45, .45]) g.add(box(.08, 2.2, .08, metalM, dx, 0, dz));
      for (const h of [.4, 1.5]) g.add(box(1.9, .1, .95, metalM, 0, h, 0), box(1.8, .16, .9, M(renk), 0, h + .1, 0), box(.45, .1, .6, M('#efe8dc'), -.6, h + .26, 0)); return { obj: g, giris: 'dus', ses: 'koy' }; },
    masa: ({ x, y, z }) => { const g = G(x, y, z); g.add(box(1, .08, .7, woodM, 0, .6, 0), box(.1, .6, .1, woodM, -.4, 0, -.25), box(.1, .6, .1, woodM, .4, 0, .25), box(.1, .6, .1, woodM, -.4, 0, .25), box(.1, .6, .1, woodM, .4, 0, -.25)); return { obj: g, giris: 'dus', ses: 'koy' }; },
    kupler: ({ xs, y, z = -1.4 }) => { const g = G(), prof = []; for (let i = 0; i <= 12; i++) { const t = i / 12; prof.push(new THREE.Vector2(.12 + Math.sin(t * Math.PI) * .38 - (t > .85 ? .1 : 0), t * 1.2)); }
      const geo = new THREE.LatheGeometry(prof, 16); xs.forEach((x, i) => { const m = new THREE.Mesh(geo, clayM); m.position.set(x, y, z - (i % 2) * 1.2); m.scale.setScalar(.9 + (i % 3) * .12); m.castShadow = true; g.add(m); }); return { obj: g, giris: 'dus', ses: 'koy' }; },
    su: ({ y, h = 1.6 }) => { const g = G(); const wm = new THREE.MeshStandardMaterial({ color: '#3a8fd6', transparent: true, opacity: .75, roughness: .2, emissive: '#0d3a66', emissiveIntensity: .4 });
      const band = new THREE.Mesh(new THREE.PlaneGeometry(2 * XW, h), wm); band.position.set(0, y, .03); g.add(band); return { obj: g, giris: 'buyu', ses: 'su' }; },
    havuzSu: ({ x0, x1, y0, y1, d }) => { const g = G((x0 + x1) / 2, y0, -d / 2 - .02); const wm = new THREE.MeshStandardMaterial({ color: '#2fa8e0', transparent: true, opacity: .62, roughness: .08, metalness: .1, emissive: '#0a5a8a', emissiveIntensity: .5 });
      const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0 - .04, 1, d - .06), wm); m.position.y = .5; g.add(m); g.userData.h = y1 - y0; return { obj: g, giris: 'dol', ses: 'dol' }; },
    kova: ({ x, y, ip = 7, z = -.5 }) => { const g = G(x, y, z); g.add(new THREE.Mesh(new THREE.CylinderGeometry(.2, .15, .35, 12), woodM));
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, 1, 4), M('#d9c39a')); rope.position.y = .5; g.add(rope); g.userData.rope = rope; return { obj: g, giris: 'belir', kova: ip, ses: 'kova' }; },
    saman: ({ x, y, z = -1.3 }) => { const g = G(), sm = M('#d8b55a'); [[-1.2, 0], [-.1, -.5], [1.9, -.2]].forEach(([dx, dz]) => g.add(box(1, .7, .7, sm, x + dx, y, z + dz))); g.add(box(.9, .6, .6, sm, x - .7, y + .7, z)); return { obj: g, giris: 'dus', ses: 'koy' }; },
    tasKapi: ({ x, y, z = -.7, x1, r = 1 }) => { const g = G(x, y, z); const d = new THREE.Mesh(new THREE.CylinderGeometry(r, r, .45, 28), stoneM); d.rotation.x = Math.PI / 2; d.castShadow = true;
      const h = new THREE.Mesh(new THREE.CylinderGeometry(.18, .18, .5, 12), new THREE.MeshStandardMaterial({ color: '#2a2018' })); h.rotation.x = Math.PI / 2; g.add(d, h); return { obj: g, giris: 'buyu', kayar: { x1, r }, ses: 'kapi' }; },
    sira: ({ xs, y, z }) => { const g = G(); xs.forEach(x => g.add(box(1.6, .45, .5, woodM, x, y, z))); return { obj: g, giris: 'dus', ses: 'koy' }; },
    duman: ({ x, y0, y1, z }) => { const smoke = mkSmoke(40, '#8a8580'); smoke.userData = { x, y0, y1, z }; return { obj: smoke, giris: 'belir', smoke: true, ses: 'ruzgar' }; },
    raf: ({ x, y, z, w = 2, h = 2, tur = 'kitap', kayar }) => { const g = G(x, y, z), side = tur === 'kitapYan', D = side ? 1.5 : .45, rows = 4, r = rng(Math.abs(x * 17) + 3);
      g.add(box(.06, h, D, darkWoodM, -w / 2, 0, 0), box(.06, h, D, darkWoodM, w / 2, 0, 0), box(w, .05, D, darkWoodM, 0, h - .05, 0));
      for (let i = 0; i < rows; i++) { const yy = i * (h / rows); g.add(box(w, .05, D, darkWoodM, 0, yy, 0));
        if (side) { for (let k = 0; k < 7; k++) g.add(box(w * .8, h / rows * (.6 + r() * .3), .16, bookM[Math.floor(r() * 5)], 0, yy + .05, -D / 2 + .15 + k * .19)); continue; }
        let px = -w / 2 + .12; while (px < w / 2 - .15) { if (tur === 'kitap') { const bw = .07 + r() * .06, bh = h / rows * (.6 + r() * .3); g.add(box(bw, bh, .3, bookM[Math.floor(r() * 5)], px, yy + .05, 0)); px += bw + .01; }
          else if (tur === 'konserve') { g.add(cyl(.09, .09, .22, M(['#b8bcc2', '#c9a24a', '#c24a3a'][Math.floor(r() * 3)], { metalness: .6, roughness: .35 }), px + .1, yy + .05, -.05, 10)); px += .22; }
          else { const jc = ['#c4512b', '#7a9a2b', '#d9a02b', '#8a2b4a', '#e0c070'][Math.floor(r() * 5)]; g.add(cyl(.11, .11, .26, M(jc, { roughness: .25 }), px + .12, yy + .05, 0, 12), cyl(.115, .115, .05, M('#c0a060', { metalness: .5 }), px + .12, yy + .31, 0, 12)); px += .27; } } }
      return { obj: g, giris: kayar ? 'belir' : 'dus', kayar, ses: kayar ? 'tahtaKay' : 'koy' }; },
    fici: ({ xs, y, z }) => { const g = G(); xs.forEach(x => { const b = new THREE.Mesh(new THREE.CylinderGeometry(.45, .45, 1, 18), woodM); b.rotation.x = Math.PI / 2; b.position.set(x, y + .62, z); b.castShadow = true; g.add(b);
      for (const dz of [-.3, .3]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(.47, .03, 6, 20), darkMetalM); ring.position.set(x, y + .62, z + dz); g.add(ring); } g.add(box(1, .18, .9, darkWoodM, x, y, z)); }); return { obj: g, giris: 'dus', ses: 'koy' }; },
    kasa: ({ xs, y, z }) => { const g = G(), a = M('#8a6d43'), b = M('#9c7c4c'); xs.forEach((x, i) => { for (let k = 0; k < (i % 2 ? 2 : 3); k++) { g.add(box(.8, .6, .7, k % 2 ? a : b, x, y + k * .62, z)); g.add(box(.82, .06, .72, darkWoodM, x, y + k * .62 + .27, z)); } }); return { obj: g, giris: 'dus', ses: 'koy' }; },
    tank: ({ x, y, z }) => { const g = G(x, y, z); g.add(cyl(.6, .6, 1.8, M('#3c6fa6', { roughness: .4, metalness: .3 }), 0, .1, 0, 20), cyl(.62, .62, .1, darkMetalM, 0, .1, 0, 20), cyl(.62, .62, .1, darkMetalM, 0, 1.8, 0, 20), box(.1, .5, .1, metalM, .7, .2, 0)); return { obj: g, giris: 'dus', ses: 'koy' }; },
    jenerator: ({ x, y, z }) => { const g = G(x, y, z); g.add(box(1.4, .9, .8, M('#c9a23a', { roughness: .5, metalness: .3 }), 0, .15, 0), box(1.5, .15, .9, darkMetalM, 0, 0, 0), box(.5, .4, .05, darkMetalM, -.3, .4, .42), cyl(.06, .06, 1.6, darkMetalM, .5, 1.05, -.2, 8));
      const led = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 6), new THREE.MeshBasicMaterial({ color: '#3dff7a' })); led.position.set(.3, .75, .42); g.add(led); return { obj: g, giris: 'dus', ses: 'motor' }; },
    boru: ({ x, y0, y1, z = -.5, kapak = 1 }) => { const g = G(x, y0, z); g.add(cyl(.14, .14, y1 - y0, metalM, 0, 0, 0, 12));
      if (kapak) { const cap = new THREE.Mesh(new THREE.SphereGeometry(.35, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), metalM); cap.position.y = y1 - y0; g.add(cap); } return { obj: g, giris: 'belir', ses: 'metal' }; },
    kapak: ({ x, z, x1 }) => { const g = G(x, .22, z); g.add(box(1.6, .14, 1.6, darkMetalM, 0, 0, 0), box(1.2, .06, .1, metalM, 0, .14, .4), box(1.2, .06, .1, metalM, 0, .14, -.4)); const wheel = new THREE.Mesh(new THREE.TorusGeometry(.3, .04, 6, 18), metalM); wheel.rotation.x = Math.PI / 2; wheel.position.y = .22; g.add(wheel);
      return { obj: g, giris: 'belir', kayar: { x1 }, ses: 'metal' }; },
    sezlong: ({ x, y, z, renk = '#ffffff' }) => { const g = G(x, y, z), cm = M(renk); g.add(box(.7, .3, 1.8, M('#d8d8d8', { metalness: .4, roughness: .4 }), 0, 0, 0), box(.66, .1, 1.2, cm, 0, .3, .25));
      const back = box(.66, .1, .8, cm, 0, 0, 0); back.position.set(0, .6, -.75); back.rotation.x = .9; g.add(back); return { obj: g, giris: 'dus', ses: 'koy' }; },
    bitki: ({ x, y, z, s = 1 }) => { const g = G(x, y, z); g.add(cyl(.3 * s, .22 * s, .5 * s, clayM, 0, 0, 0, 12)); const lm = M('#3f8a3a', { side: THREE.DoubleSide });
      for (let i = 0; i < 9; i++) { const l = new THREE.Mesh(new THREE.ConeGeometry(.12 * s, 1.3 * s, 4), lm); const a = i / 9 * Math.PI * 2; l.position.set(Math.cos(a) * .15 * s, .9 * s, Math.sin(a) * .15 * s); l.rotation.set(Math.sin(a) * .5, 0, -Math.cos(a) * .5); g.add(l); } return { obj: g, giris: 'buyu', ses: 'koy' }; },
    ray: ({ x0, x1, y, z }) => { const g = G(); const L = x1 - x0; for (const dz of [-.35, .35]) g.add(box(L, .08, .06, metalM, (x0 + x1) / 2, y + .1, z + dz)); for (let x = x0 + .3; x < x1; x += .6) g.add(box(.18, .08, 1, darkWoodM, x, y, z)); return { obj: g, giris: 'belir', ses: 'metal' }; },
    vagon: ({ x, y, z, x1 }) => { const g = G(x, y + .18, z), wheels = []; g.add(box(1.3, .7, .95, M('#6b4a2e', { metalness: .2 }), 0, .15, 0), box(1.36, .08, 1, darkMetalM, 0, .85, 0));
      const ore = new THREE.Mesh(new THREE.DodecahedronGeometry(.45, 0), stoneM); ore.scale.set(1.3, .5, 1); ore.position.y = .9; g.add(ore);
      for (const dx of [-.4, .4]) for (const dz of [-.38, .38]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.16, .16, .08, 12), darkMetalM); w.rotation.x = Math.PI / 2; w.position.set(dx, 0, dz); g.add(w); wheels.push(w); }
      g.userData.wheels = wheels; return { obj: g, giris: 'belir', kayar: { x1, r: .16 }, ses: 'ray' }; },
    destek: ({ x0, x1, y0, y1, z, adim = 2.1 }) => { const g = G(), h = y1 - y0; for (let x = x0; x <= x1 + .01; x += adim) { g.add(box(.22, h - .2, .22, woodM, x, y0, z), box(.26, .22, Math.abs(z) + .1, woodM, x, y1 - .22, z / 2)); }
      g.add(box(x1 - x0 + .3, .16, .2, darkWoodM, (x0 + x1) / 2, y1 - .38, z)); return { obj: g, giris: 'dus', ses: 'tahta' }; },
    altin: ({ x0, x1, y0, y1, z }) => { const g = G(), r = rng(41), gm = new THREE.MeshStandardMaterial({ color: '#ffd23f', emissive: '#ffb000', emissiveIntensity: .9, metalness: 1, roughness: .25 });
      for (let i = 0; i < 46; i++) { const t = r(), xx = x0 + t * (x1 - x0), yy = lerp(y0, y1, .5) + Math.sin(t * 7) * (y1 - y0) * .3 + (r() - .5) * .6; const m = new THREE.Mesh(new THREE.OctahedronGeometry(.07 + r() * .12, 0), gm); m.position.set(xx, yy, z + .05); m.rotation.set(r() * 3, r() * 3, 0); g.add(m); }
      const L = new THREE.PointLight(0xffc040, 0, 7, 1.6); L.position.set((x0 + x1) / 2, (y0 + y1) / 2, z + 1.4); g.add(L); lights.push(L); return { obj: g, giris: 'buyu', light: L, altin: 1, ses: 'altin' }; },
    kanarya: ({ x, y, z }) => { const g = G(x, y, z), gold = M('#c9a23a'); g.add(box(.01, .5, .01, darkMetalM, 0, .55, 0)); const cage = new THREE.Mesh(new THREE.CylinderGeometry(.25, .25, .5, 12, 1, true), new THREE.MeshStandardMaterial({ color: '#c9a23a', wireframe: true })); cage.position.y = .25; g.add(cage, cyl(.26, .26, .03, gold, 0, 0, 0, 12));
      const yel = M('#ffe03a'), bird = new THREE.Mesh(new THREE.SphereGeometry(.09, 10, 8), yel); bird.scale.set(1.4, 1, 1); bird.position.set(0, .16, 0); const head = new THREE.Mesh(new THREE.SphereGeometry(.06, 8, 6), yel); head.position.set(.1, .24, 0); g.add(bird, head); return { obj: g, giris: 'dus', ses: 'kus' }; },
    kule: ({ x, z }) => { const g = G(x, 0, z); for (const [dx, dz] of [[-1.2, .9], [1.2, .9], [0, -1.3]]) { const leg = box(.16, 4.4, .16, woodM, 0, 0, 0); leg.position.set(dx * .5, 2.1, dz * .5); leg.rotation.set(dz * .22, 0, -dx * .22); g.add(leg); }
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(.4, .06, 6, 18), darkMetalM); wheel.position.set(0, 4.2, 0); g.add(wheel); g.add(box(.02, 4, .02, M('#d9c39a'), .4, .2, 0)); return { obj: g, giris: 'dus', ses: 'tahta' }; },
    sandik: ({ x, y, z }) => { const g = G(x, y, z), gold = M('#c9a23a', { metalness: .8, roughness: .3 }); g.add(box(1.1, .6, .7, darkWoodM, 0, 0, 0), box(1.12, .06, .72, gold, 0, .25, 0)); const lid = new THREE.Mesh(new THREE.CylinderGeometry(.35, .35, 1.1, 14, 1, false, 0, Math.PI), darkWoodM); lid.rotation.z = Math.PI / 2; lid.position.y = .6; g.add(lid, box(.14, .16, .04, gold, 0, .5, .37)); return { obj: g, giris: 'dus', ses: 'koy' }; }
  };
  const smokeTex = tex(64, 64, (g, w) => { const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); });
  function mkSmoke(n, col) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); return new THREE.Points(g, new THREE.PointsMaterial({ map: smokeTex, color: col, size: 1.4, transparent: true, opacity: .55, depthWrite: false })); }
  const hSmoke = mkSmoke(30, '#d8d8d8'); scene.add(hSmoke);
  const props = {};
  for (const [id, [tip, prm]] of Object.entries(SEN.esya)) { const f = FAB[tip]; if (!f) { console.warn('bilinmeyen eşya', tip); continue; } const pr = f(prm); pr.obj.visible = false; scene.add(pr.obj); props[id] = { ...pr, tip, base: pr.obj.position.clone() }; }

  /* zaman çizelgesi */
  let plan = null, segs = [];
  function setPlan(adimlar, sg) {
    plan = adimlar; segs = sg;
    const ev = { cav: {}, prop: {}, kaldir: {}, kapla: [] };
    plan.forEach((a, i) => { const s = segs[i]; if (!s) return;
      const kaz = (a.kaz || []).filter(id => cav[id]);
      kaz.forEach((id, j) => { ev.cav[id] = { t: s.start + .3 + j * .9, dur: 1.5 }; });
      const t0 = kaz.length ? s.start + .3 + (kaz.length - 1) * .9 + 1.7 : s.start + .7;
      Object.entries(a.kapla || {}).forEach(([id, mat], j) => { if (cav[id]) ev.kapla.push({ id, mat, t: t0 + j * .35 }); });
      const kEnd = t0 + Object.keys(a.kapla || {}).length * .35 + .2;
      (a.ekle || []).forEach((id, j) => { if (props[id]) ev.prop[id] = { t: props[id].giris === 'cokus' ? s.start + 2.3 : (a.kapla ? kEnd : s.start + .5) + j * .22, step: i }; });
      (a.kaldir || []).forEach(id => { ev.kaldir[id] = s.start + .15; }); });
    plan.ev = ev;
  }
  const camCur = { x: 0, y: 0, d: 30 };
  function stepAt(t) { let i = segs.findIndex(s => t < s.start + s.dur); return i < 0 ? segs.length - 1 : i; }
  function level(key, t) {
    let v = 0; for (let i = 0; i < plan.length; i++) { const s = segs[i]; if (!s || t < s.start) break; const want = plan[i][key] ?? (i ? null : 0); if (want == null) continue; const k = smooth(clamp((t - s.start) / 1.8)); v = lerp(v, want, k); } return v;
  }
  const hareketT = id => { const i = plan.findIndex(a => (a.hareket || []).includes(id)); return segs[i] ? segs[i].start + 1.4 : null; };

  function render(t) {
    if (!plan) return canvas;
    const ev = plan.ev; let maskDirty = false;
    for (const id in cav) { const e = ev.cav[id], kal = ev.kaldir[id]; let p = e ? ease(clamp((t - e.t) / e.dur)) : 0; if (kal != null && t >= kal) p = 0; if (e && t < e.t) p = 0; maskDirty = setCav(id, p) || maskDirty;
      let mat = 'toprak'; for (const k of ev.kapla) if (k.id === id && t >= k.t) mat = k.mat; cav[id].mesh.material = matOf(mat); }
    if (maskDirty) drawMask();
    const isik = level('isik', t), gece = level('gece', t);
    for (const [id, pr] of Object.entries(props)) {
      const e = ev.prop[id], kal = ev.kaldir[id], o = pr.obj; const vis = e && t >= e.t && !(kal != null && t >= kal);
      o.visible = !!vis; if (!vis) { if (pr.light) pr.light.intensity = 0; continue; }
      const k = clamp((t - e.t) / .7), lt = t - e.t;
      o.position.copy(pr.base); o.scale.setScalar(1);
      if (pr.giris === 'buyu') o.scale.setScalar(Math.max(.001, ease(k)));
      else if (pr.giris === 'dus') o.position.y += (1 - ease(k)) * 2.5;
      else if (pr.giris === 'dol') o.scale.set(1, Math.max(.001, o.userData.h * smooth(clamp(lt / 3.2))), 1);
      else if (pr.giris === 'cokus') o.children.forEach(m => { const f = clamp(lt / .9); m.position.y = (m.userData.y0 ??= m.position.y) + (1 - f * f) * m.userData.fall * 1.6; m.visible = lt > m.userData.fall * .15; });
      if (pr.flame) { const fl = .85 + .15 * Math.sin(t * 17 + o.position.x * 5) + .08 * Math.sin(t * 31 + o.position.y); pr.flame.scale.set(1, fl, 1); if (pr.light) pr.light.intensity = (4 + 8 * isik + 10 * gece) * fl * ease(k); }
      else if (pr.elektrik) { const on = lt < .5 ? (Math.sin(lt * 60) > 0 ? .6 : .1) : 1; pr.light.intensity = (3.5 + 4 * isik + 7 * gece) * on; }
      else if (pr.altin) pr.light.intensity = (5 + 4 * Math.sin(t * 3)) * ease(k);
      if (pr.kova) { const yy = Math.sin(lt * .9) * .5 + .3; o.position.y = pr.base.y + yy; o.userData.rope.scale.y = pr.kova - yy; o.userData.rope.position.y = (pr.kova - yy) / 2; }
      if (pr.kayar) { const t0 = hareketT(id); if (t0 != null) { const q = smooth(clamp((t - t0) / 2.2)), x = lerp(pr.base.x, pr.kayar.x1, q); o.position.x = x;
        if (pr.tip === 'tasKapi') o.children[0].rotation.y = -(x - pr.base.x) / pr.kayar.r; if (o.userData.wheels) o.userData.wheels.forEach(w => { w.rotation.y = -(x - pr.base.x) / pr.kayar.r; }); } }
      if (pr.smoke) { const u = o.userData, a = o.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const ph = ((lt * .35 + i / a.count) % 1); a.setXYZ(i, u.x + Math.sin(i * 7.1 + lt) * .25 * ph * 3, u.y0 + ph * (u.y1 - u.y0), u.z + Math.cos(i * 3.3) * .3); } a.needsUpdate = true; o.material.opacity = .5 * ease(k); }
    }
    if (duman) { const a = hSmoke.geometry.attributes.position, hx = house.position.x; for (let i = 0; i < a.count; i++) { const ph = ((t * .12 + i / a.count) % 1); a.setXYZ(i, hx + duman.x + ph * 2.5 + Math.sin(i + t) * .3, duman.y + ph * 6, -15 + duman.z + Math.cos(i) * .3); } a.needsUpdate = true; } else hSmoke.visible = false;
    scene.background.copy(DAY).lerp(NIGHT, gece); hemi.intensity = lerp(1.3, .35, gece); sun.intensity = lerp(2.4, .3, gece); ambUnder.intensity = .25 * isik + .35 * gece;
    glassM.emissiveIntensity = 2.2 * gece; for (const [k, m] of Object.entries(MATS)) m.emissiveIntensity = (k === 'toprak' ? 1 : .35) * (.1 * isik + .22 * gece); face.material.color.copy(faceCol).multiplyScalar(lerp(1, .8, gece));
    const i = stepAt(t), s = segs[i], want = plan[i].kam || [0, -5, 30], prev = i ? (plan[i - 1].kam || want) : want, k = smooth(clamp((t - s.start) / 1.6));
    camCur.x = lerp(prev[0], want[0], k); camCur.y = lerp(prev[1], want[1], k); camCur.d = lerp(prev[2], want[2], k);
    let sx = 0, sy = 0; if (plan[i].efekt === 'cokus') { const lt = t - s.start - 2.3; if (lt > 0 && lt < 1.2) { const a = (1 - lt / 1.2) * .25; sx = Math.sin(lt * 61) * a; sy = Math.cos(lt * 47) * a; } }
    const drift = Math.sin(t * .25) * camCur.d * .012;
    camera.position.set(camCur.x + drift + sx, camCur.y + camCur.d * .09 + sy, camCur.d); camera.lookAt(camCur.x + drift * .5, camCur.y, -1.2);
    renderer.render(scene, camera); return canvas;
  }
  function project(x, y, z) { const v = new THREE.Vector3(x, y, z).project(camera); return { x: (v.x + 1) / 2 * width, y: (1 - v.y) / 2 * height, ok: v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05 }; }
  function resize(w, h) { width = w; height = h; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  // ses efektleri için olay listesi
  function events() {
    if (!plan) return []; const ev = plan.ev, out = [];
    for (const [id, e] of Object.entries(ev.cav)) out.push({ t: e.t, dur: e.dur, ne: OYUK[id].buyu === 'asagi' || OYUK[id].buyu === 'yukari' ? 'kazDik' : 'kaz', id });
    for (const k of ev.kapla) out.push({ t: k.t, ne: 'kapla', id: k.id });
    for (const [id, e] of Object.entries(ev.prop)) { const pr = props[id], x = { t: e.t, ne: pr.ses || 'koy', id };
      if (pr.kayar) { const t0 = hareketT(id); if (t0 != null) { out.push({ t: t0, dur: 2.2, ne: pr.ses, id }); x.ne = 'koy'; } }
      if (pr.giris === 'dus' && x.ne === 'koy') x.t += .5; out.push(x); }
    const gi = plan.findIndex(a => a.gece); if (gi >= 0 && segs[gi]) out.push({ t: segs[gi].start, ne: 'gece' });
    const yi = plan.findIndex((a, i) => i > 0 && (a.kaz || []).length); if (yi >= 0 && segs[yi]) out.push({ t: segs[yi].start, ne: 'yeralti' });
    return out.sort((a, b) => a.t - b.t);
  }
  function dispose() { try { renderer.dispose(); renderer.forceContextLoss(); } catch (e) { } }
  return { canvas, setPlan, render, project, resize, events, dispose, stepAt: t => stepAt(t) };
}

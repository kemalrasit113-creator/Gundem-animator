// Düşünce Evi — duygusal / psikolojik Shorts tarzı
// - Arka plan: tamamen kod ile çizilen, her videoda farklı "çoğalan toplar" fizik simülasyonu (telifsiz, bize ait)
// - Senaryo: bir psikoloji etkisini 2. tekil şahısla, duygusal ve içten anlatan 30-40 sn metin
// - Tekrar kontrolü: daha önce kullanılan konu ve cümlelerle benzerlik ölçülür (benzer olan reddedilir)

/* ---------------- Konu havuzu (Gemini'ye öneri olarak verilir; yeni konu da bulabilir) ---------------- */
export const KONULAR = [
  'Spot ışığı etkisi', 'Sosyal kanıt', 'Sıfır fiyat etkisi', 'Sosyal karşılaştırma', 'Batık maliyet yanılgısı', 'Zeigarnik etkisi',
  'Dunning-Kruger etkisi', 'Sahtekârlık sendromu', 'Doğrulama yanlılığı', 'Çapa etkisi', 'Kayıptan kaçınma', 'Seyirci etkisi',
  'Hale etkisi', 'Pygmalion etkisi', 'Öğrenilmiş çaresizlik', 'Bilişsel çelişki', 'Temel yükleme hatası', 'Yalnızca maruz kalma etkisi',
  'Ben Franklin etkisi', 'Tepe-son kuralı', 'Seçim paradoksu', 'Planlama yanılgısı', 'Hedonik adaptasyon', 'Kıtlık etkisi',
  'Karşılıklılık ilkesi', 'Kapı aralama tekniği', 'Şeffaflık yanılsaması', 'Hatırlama tümseği', 'Nostalji etkisi', 'Duygusal bulaşma',
  'Projeksiyon', 'Bağlanma stilleri', 'Kaçıngan bağlanma', 'Kaygılı bağlanma', 'Mükemmeliyetçilik tuzağı', 'Erteleme ve duygu düzenleme',
  'Gece ruminasyonu', 'Felaketleştirme', 'Zihin okuma hatası', 'Ya hep ya hiç düşüncesi', 'Kendini sabotaj', 'Onay bağımlılığı',
  'Hayır diyememe', 'Kişiselleştirme', 'Geriye dönük çarpıtma', 'Olumsuzluk yanlılığı', 'Ikea etkisi', 'Benzerlik çekimi',
  'Fizyolojik ayna etkisi', 'Pratfall etkisi', 'Varsayılan seçenek etkisi', 'Çerçeveleme etkisi', 'Ayna nöronlar', 'Yalnızlığın beyne etkisi',
  'Dopamin döngüsü ve kaydırma', 'Bildirim bağımlılığı', 'Sosyal medya kıskançlığı', 'FOMO', 'Karar yorgunluğu', 'Ego tükenmesi',
  'Kuyruk etkisi', 'Hayal kırıklığı ve beklenti', 'Affetmenin beyne etkisi', 'Minnettarlığın etkisi', 'Gülümseme geri bildirimi', 'Dokunmanın gücü',
  'Rüyalarda geçmiş insanlar', 'Sessiz muamele', 'Gaslighting', 'Travma bağı', 'Kurtarıcı sendromu', 'Kendini gerçekleştiren kehanet',
  'Kontrol yanılsaması', 'Kumarbaz yanılgısı', 'Sürü psikolojisi', 'Otorite etkisi', 'Tutarlılık ilkesi', 'Ayak kapıda tekniği',
  'Sosyal tembellik', 'Barnum etkisi', 'Placebo etkisi', 'Nocebo etkisi', 'Yeni yıl etkisi (taze başlangıç)', 'Pazar akşamı hüznü',
  'İlk izlenim', 'Son izlenim', 'Yakınlık etkisi', 'Duygusal hafıza', 'Kokunun hafızaya etkisi', 'Müziğin duygulara etkisi',
];

// Kanalda daha önce (elle) yayınlanmış psikoloji videolarının konuları: bunlar tekrar seçilmez
export const KANALDA_OLAN = ['Spot ışığı etkisi', 'Sosyal kanıt', 'Sıfır fiyat etkisi', 'Sosyal karşılaştırma'];

/* ---------------- Tekrar kontrolü ---------------- */
const tr = s => String(s || '').toLocaleLowerCase('tr').normalize('NFC');
export const norm = s => tr(s).replace(/[^a-zçğıöşü0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
export const cumleler = text => String(text || '').split(/(?<=[.!?…])\s+|\n+/).map(s => s.trim()).filter(s => norm(s).split(' ').filter(Boolean).length >= 2);
const bigram = s => { const w = norm(s).split(' ').filter(Boolean), o = new Set(); for (let i = 0; i < w.length - 1; i++) o.add(w[i] + ' ' + w[i + 1]); return o; };
// İki cümle aynı ya da çok benzer mi? (kelime çiftleri %50+ ortaksa benzer sayılır)
export function benzer(a, b) {
  const na = norm(a), nb = norm(b); if (!na || !nb) return false; if (na === nb) return true;
  const A = bigram(a), B = bigram(b); if (A.size < 3 || B.size < 3) return false;
  let k = 0; for (const x of A) if (B.has(x)) k++;
  return k / Math.min(A.size, B.size) >= 0.5;
}
export const ayniKonu = (a, b) => { const x = norm(a).replace(/ (etkisi|ilkesi|yanılgısı|sendromu|tekniği)$/, ''), y = norm(b).replace(/ (etkisi|ilkesi|yanılgısı|sendromu|tekniği)$/, ''); return !!x && (x === y || x.includes(y) || y.includes(x)); };
export const metinler = s => [s.ekran_baslik, s.hook, ...(s.scenes || []).map(x => x.narration), s.outro].filter(Boolean);
// Senaryoyu kontrol et: konu daha önce işlendi mi, cümlelerden biri eskilere ya da birbirine benziyor mu?
export function denetle(s, eskiKonular = [], banka = []) {
  const sorun = [];
  if (eskiKonular.some(k => ayniKonu(k, s.konu))) sorun.push({ tur: 'konu', metin: s.konu });
  const hepsi = metinler(s).flatMap(cumleler), gor = [];
  for (const c of hepsi) {
    if (gor.some(g => benzer(g, c))) sorun.push({ tur: 'ic', metin: c });
    else if (banka.some(b => benzer(b, c))) sorun.push({ tur: 'eski', metin: c });
    gor.push(c);
  }
  return sorun;
}

/* ---------------- Senaryo isteği ---------------- */
export function promptPsiko({ eskiKonular = [], yasak = [], oneriler = [], ek = '' } = {}) {
  return `Sen YouTube Shorts'ta "Düşünce Evi" adlı Türkçe psikoloji kanalının senaristisin. Videolar 30-40 saniye, dikey, arka planda rahatlatıcı bir fizik simülasyonu döner; ekranda büyük, kelime kelime çıkan altyazı ve sakin, duygulu bir erkek anlatıcı sesi vardır.

GÖREV: Bir psikoloji etkisini / insan davranışını anlatan YEPYENİ bir video senaryosu yaz.

TARZ (kanalın tutan videolarındaki yapı):
1. KANCA: İzleyiciye doğrudan "sen" diye seslen, herkesin yaşadığı tanıdık ve biraz acıtan bir anı anlat. Örnek yapı (bunu kopyalama): "Herkesin önünde tökezledin… Günlerce aklından çıkmadı, değil mi?"
2. Etkinin adını sade dille ver ("Buna … denir." gibi, ama her seferinde farklı kalıpla).
3. Kısa, gerçek ve doğrulanabilir bir bilimsel bulgu ya da gözlem (uydurma sayı, sahte araştırma, gerçek kişi adı YOK; emin değilsen genel ifade kullan).
4. Bakış açısını değiştiren bir gerçek: izleyiciyi rahatlatan, ona iyi gelen bir yorum.
5. DUYGUSAL KAPANIŞ: Akılda kalan, paylaşılası, içten bir cümle (alıntı değil, tamamen özgün).
6. OUTRO: Takip etmeye ya da yorum yazmaya davet eden kısa, sıcak bir cümle. Her videoda farklı olsun, kalıplaşmış "takip et yarın yenisi var" cümlesini AYNEN kullanma.

KURALLAR:
- Toplam 75-100 kelime. Cümleler kısa (en fazla 12 kelime), konuşma dilinde, samimi ve duygulu; ağdalı edebiyat yok.
- Hiçbir cümle, aşağıdaki "daha önce kullanılan cümleler" listesindekilere benzemesin. Aynı kalıbı, aynı açılışı, aynı kapanışı tekrar etme.
- Bu konular daha önce işlendi, SEÇME: ${eskiKonular.length ? eskiKonular.join(' · ') : '(henüz yok)'}
- İstersen şu önerilerden birini seç ya da daha az bilinen, merak uyandıran başka bir psikoloji konusu bul: ${oneriler.join(' · ')}
- Şarkı sözü, ünlü söz/alıntı, marka, gerçek kişi adı, başka videolardan cümle KULLANMA. Siyaset, şiddet, intihar, kendine zarar konuları YOK. Tıbbi tavsiye verme.
- Her bölüm için 1-2 "vurgu" kelimesi seç (ekranda sarı yazılacak). Vurgu kelimesi o cümlede AYNEN geçmeli.
${yasak.length ? `\nDAHA ÖNCE KULLANILAN CÜMLELER (bunlara benzemesin):\n- ${yasak.join('\n- ')}\n` : ''}${ek ? '\n' + ek + '\n' : ''}
SADECE şu JSON'u döndür:
{"konu":"etkinin adı","title":"kısa başlık (en fazla 6 kelime)","yt_title":"merak uyandıran YouTube başlığı, en fazla 70 karakter, sonuna konu adı (ör. '... | Spot Işığı Etkisi')","yt_desc":"2-3 cümlelik açıklama","hashtags":["#psikoloji","#shorts","..."],"ekran_baslik":"ekranın üstünde duracak 2-5 kelimelik çarpıcı başlık","hook":"kanca (1-2 kısa cümle)","scenes":[{"narration":"1-2 kısa cümle","vurgu":["kelime"]}],"outro":"kapanış daveti"}
scenes 5-7 bölüm olsun.`;
}

export function hazirla(s) {
  s.kind = 'psiko'; s.tone = 'duygusal belgesel';
  s.scenes = (s.scenes || []).filter(x => x && x.narration).map(x => ({ narration: String(x.narration).trim(), vurgu: (x.vurgu || []).slice(0, 2) }));
  if (!s.scenes.length) throw new Error('Senaryoda bölüm yok');
  s.hook = String(s.hook || '').trim(); s.outro = String(s.outro || '').trim();
  s.ekran_baslik = String(s.ekran_baslik || s.title || '').trim();
  s.hashtags = [...new Set(['#psikoloji', '#shorts', ...(s.hashtags || [])])].slice(0, 12);
  s.title = s.title || s.konu;
  return s;
}

/* ---------------- Arka plan çeşitleri ---------------- */
export const SEKILLER = ['sekiz', 'sonsuz', 'ikiC', 'ucgen', 'yildiz', 'yonca', 'kare', 'cember'];
export const KURALLAR = ['cogal', 'kacis'];
export const PALETLER = {
  gece: { bg: ['#1a0716', '#060207'], ring: '#ff4fa8', balls: ['#2e7bff', '#28c8f0', '#7fe9ff'], link: '#3a3340' },
  altin: { bg: ['#0b1430', '#03060f'], ring: '#ffc94a', balls: ['#ffb43b', '#ffe08a', '#ff8a3b'], link: '#2e3550' },
  mercan: { bg: ['#06221f', '#020b0a'], ring: '#3ff0c8', balls: ['#ff6f61', '#ffa38f', '#ffd3c4'], link: '#1d3b38' },
  lime: { bg: ['#1b0b30', '#07030e'], ring: '#b46bff', balls: ['#b8f53b', '#e6ff8a', '#7ddc2a'], link: '#33284a' },
  turuncu: { bg: ['#16171c', '#060608'], ring: '#ff7a1a', balls: ['#ff7a1a', '#ffb070', '#ffe2c4'], link: '#33343b' },
  nane: { bg: ['#0a1426', '#02050c'], ring: '#7dffcf', balls: ['#2ee6a6', '#a8ffe0', '#19b6c9'], link: '#22324a' },
  sarap: { bg: ['#2a0710', '#0c0205'], ring: '#ffb199', balls: ['#ff5e7e', '#ffc2b0', '#ff9a6b'], link: '#45222c' },
  mor: { bg: ['#14122a', '#05040d'], ring: '#8f8bff', balls: ['#6b5bff', '#b3a8ff', '#ff79d6'], link: '#2c2a48' },
};
// Son kullanılanlardan farklı bir şekil + kural + palet seç
export function cesitSec(son = [], seed = Date.now()) {
  let r = rng(seed >>> 0);
  const used = son.filter(Boolean), cnt = (k, v) => used.filter(u => u[k] === v).length;
  const az = (list, k) => { const m = Math.min(...list.map(v => cnt(k, v))); const c = list.filter(v => cnt(k, v) === m && !(used[0] && used[0][k] === v)); return (c.length ? c : list)[Math.floor(r() * (c.length || list.length))]; };
  const sekil = az(SEKILLER, 'sekil'), kural = az(KURALLAR, 'kural'), palet = az(Object.keys(PALETLER), 'palet');
  return { sekil, kural, palet, yon: r() < .5 ? 1 : -1, hiz: +(0.55 + r() * 0.5).toFixed(2), seed: Math.floor(r() * 1e9) };
}
export const cesitAdi = c => c ? `${c.sekil}-${c.kural}-${c.palet}` : '-';

function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// Şekli birim koordinatlarda (yaklaşık -1..1) çizgi parçaları olarak üret
function sekilYollari(ad) {
  const P = (f, n = 400, a = 0, b = Math.PI * 2) => { const o = []; for (let i = 0; i <= n; i++) { const u = a + (b - a) * i / n; o.push(f(u)); } return o; };
  const poly = (k, r, rot = -Math.PI / 2) => { const v = []; for (let i = 0; i <= k; i++) { const u = rot + i * Math.PI * 2 / k; v.push([r * Math.cos(u), r * Math.sin(u)]); } return v; };
  switch (ad) {
    case 'sekiz': return [P(u => [0.42 * Math.sin(2 * u), 0.78 * Math.sin(u)])];
    case 'sonsuz': return [P(u => [0.8 * Math.sin(u), 0.4 * Math.sin(2 * u)])];
    case 'ikiC': return [P(u => [-0.27 + 0.42 * Math.cos(u), 0.42 * Math.sin(u)], 200, Math.PI * 0.3, Math.PI * 1.7), P(u => [0.27 - 0.42 * Math.cos(u), 0.42 * Math.sin(u)], 200, Math.PI * 0.3, Math.PI * 1.7)];
    case 'ucgen': return [poly(3, 0.66)];
    case 'kare': return [poly(4, 0.62, Math.PI / 4)];
    case 'yildiz': return [P(u => { const r = 0.5 + 0.2 * Math.cos(5 * u); return [r * Math.cos(u), r * Math.sin(u)]; })];
    case 'yonca': return [P(u => { const r = 0.72 * Math.cos(3 * u); return [r * Math.cos(u), r * Math.sin(u)]; }, 600, 0, Math.PI)];
    default: return [P(u => [0.5 * Math.cos(u), 0.5 * Math.sin(u)], 300, 0.45, Math.PI * 2 - 0.45)];
  }
}
// Çizgi boyunca eşit aralıklı halkalar
function halkalar(yollar, R, ara) {
  const out = [];
  for (const y of yollar) {
    let acc = ara;
    for (let i = 1; i < y.length; i++) {
      const [x0, y0] = y[i - 1], [x1, y1] = y[i], d = Math.hypot((x1 - x0) * R, (y1 - y0) * R);
      acc += d;
      while (acc >= ara) { const f = 1 - (acc - ara) / d; out.push([(x0 + (x1 - x0) * f) * R, (y0 + (y1 - y0) * f) * R, Math.atan2(y1 - y0, x1 - x0)]); acc -= ara; }
    }
  }
  return out;
}

/* ---------------- Fizik simülasyonu ---------------- */
// Zaman deterministiktir: render(t) her çağrıldığında simülasyon t'ye kadar sabit adımla ilerler (geri gidilirse baştan kurulur).
export function createSim(width, height, c = cesitSec([], 1)) {
  const W = 720, K = width / W, CX = 360, CY = 540, R = 300, r = 8.5, LR = 6.5, MAX = c.kural === 'kacis' ? 820 : 960, DT = 1 / 60;
  const pal = PALETLER[c.palet] || PALETLER.gece;
  const canvas = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(width, height) : Object.assign(document.createElement('canvas'), { width, height });
  const g = canvas.getContext('2d');
  const links = halkalar(sekilYollari(c.sekil), c.kural === 'kacis' ? R * 0.72 : R, 15.5);
  // Top görüntüleri (her renk bir kez çizilir, sonra kopyalanır → hızlı)
  const spr = pal.balls.map(col => { const s = Math.ceil(r * 2 * K + 4), cv = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(s, s) : Object.assign(document.createElement('canvas'), { width: s, height: s }), x = cv.getContext('2d'), m = s / 2;
    const gr = x.createRadialGradient(m - r * K * .35, m - r * K * .35, r * K * .1, m, m, r * K); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.25, col); gr.addColorStop(1, shade(col, -.35));
    x.fillStyle = gr; x.beginPath(); x.arc(m, m, r * K, 0, 7); x.fill(); return cv; });
  let T = 35, t = 0, rand, balls, ang, gapAng, out, burst, lastN = 1;
  const reset = () => { rand = rng(c.seed || 7); t = 0; ang = 0; gapAng = -Math.PI / 2; out = []; burst = false;
    balls = [{ x: CX, y: CY - R * .55, vx: 140 * (rand() - .5), vy: 120, cd: 0, k: 0 }]; };
  reset();
  const target = tt => { const e = Math.max(0, (tt - 0.4) / Math.max(4, T - 2.2)); return Math.min(MAX, Math.floor(1 + (MAX - 1) * Math.pow(Math.min(1, e), 1.7))); };
  const spawn = (x, y, vx, vy, k) => { if (balls.length < MAX) balls.push({ x, y, vx, vy, cd: .45, k: k ?? Math.floor(rand() * pal.balls.length) }); };
  const w = () => c.yon * c.hiz * (1 + 0.25 * Math.sin(t * 0.35));

  function step() {
    t += DT; ang += w() * DT; gapAng += -c.yon * 0.9 * DT;
    const endBurst = t > T - 1.3;
    if (endBurst && !burst) { burst = true; lastN = balls.length; for (const b of balls) { const dx = b.x - CX, dy = b.y - CY, d = Math.hypot(dx, dy) || 1; b.vx += dx / d * (250 + rand() * 350); b.vy += dy / d * (250 + rand() * 350) - 150; } out.push(...balls); balls = []; }
    for (const b of out) { b.vy += 900 * DT; b.x += b.vx * DT; b.y += b.vy * DT; }
    if (out.length > 1500) out.splice(0, out.length - 1500);
    if (burst) return;
    const goal = target(t), ca = Math.cos(ang), sa = Math.sin(ang);
    // Izgara (yakın komşu araması)
    const cell = r * 2 + 2, grid = new Map(), key = (x, y) => ((x / cell) | 0) * 4096 + ((y / cell) | 0);
    balls.forEach((b, i) => { const k = key(b.x, b.y); let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(i); });
    const L = links.map(([x, y]) => [CX + x * ca - y * sa, CY + x * sa + y * ca]);
    const lgrid = new Map(); L.forEach((p, i) => { const k = key(p[0], p[1]); let a = lgrid.get(k); if (!a) lgrid.set(k, a = []); a.push(i); });
    const add = [];
    for (let i = 0; i < balls.length; i++) {
      const b = balls[i]; b.cd -= DT; b.x += b.vx * DT; b.y += b.vy * DT;
      const gx = (b.x / cell) | 0, gy = (b.y / cell) | 0;
      for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) {
        const k = (gx + ox) * 4096 + gy + oy;
        const ab = grid.get(k); if (ab) for (const j of ab) { if (j <= i) continue; const o = balls[j], dx = o.x - b.x, dy = o.y - b.y, d2 = dx * dx + dy * dy; if (d2 > 0 && d2 < 4 * r * r) { const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, p = (2 * r - d) / 2; b.x -= nx * p; b.y -= ny * p; o.x += nx * p; o.y += ny * p; const rv = (o.vx - b.vx) * nx + (o.vy - b.vy) * ny; if (rv < 0) { b.vx += rv * nx; b.vy += rv * ny; o.vx -= rv * nx; o.vy -= rv * ny; } } }
        const al = lgrid.get(k); if (al) for (const j of al) { const [lx, ly] = L[j], dx = b.x - lx, dy = b.y - ly, d2 = dx * dx + dy * dy; if (d2 < (r + LR) ** 2) { const d = Math.sqrt(d2) || 1, nx = dx / d, ny = dy / d; b.x = lx + nx * (r + LR); b.y = ly + ny * (r + LR);
          const lvx = -w() * (ly - CY), lvy = w() * (lx - CX), rvx = b.vx - lvx, rvy = b.vy - lvy, vn = rvx * nx + rvy * ny; if (vn < 0) { b.vx -= 2 * vn * nx; b.vy -= 2 * vn * ny; }
          if (c.kural === 'cogal' && b.cd <= 0 && balls.length + add.length < goal) { b.cd = .5; add.push([b.x + nx * 3, b.y + ny * 3, -b.vy * .9 + nx * 60, b.vx * .9 + ny * 60]); } } }
      }
      // Dış çember (kaçış kuralında dönen bir boşluk var)
      const dx = b.x - CX, dy = b.y - CY, d = Math.hypot(dx, dy);
      if (d > R - r) {
        let inGap = false;
        if (c.kural === 'kacis') { let da = Math.atan2(dy, dx) - gapAng; da = Math.atan2(Math.sin(da), Math.cos(da)); inGap = Math.abs(da) < 0.26; }
        if (inGap) { b.esc = true; continue; }
        const nx = dx / d, ny = dy / d; b.x = CX + nx * (R - r); b.y = CY + ny * (R - r); const vn = b.vx * nx + b.vy * ny; if (vn > 0) { b.vx -= 2 * vn * nx; b.vy -= 2 * vn * ny; }
      }
      const sp = Math.hypot(b.vx, b.vy); if (sp > 520) { b.vx *= 520 / sp; b.vy *= 520 / sp; } else if (sp < 120 && balls.length < 300) { b.vx *= 1.02; b.vy *= 1.02; }
    }
    if (c.kural === 'kacis') {
      const esc = balls.filter(b => b.esc); balls = balls.filter(b => !b.esc);
      for (const b of esc) { out.push(b); for (let q = 0; q < 2; q++) if (balls.length < goal) { const a = rand() * 7; spawn(CX + Math.cos(a) * 20, CY + Math.sin(a) * 20, Math.cos(a) * 260, Math.sin(a) * 260); } }
      if (balls.length < Math.min(goal, 3)) spawn(CX, CY, 200 * (rand() - .5), 200 * (rand() - .5));
      while (balls.length < goal * 0.6 && balls.length < MAX) { const a = rand() * 7; spawn(CX + Math.cos(a) * 30, CY + Math.sin(a) * 30, Math.cos(a) * 220, Math.sin(a) * 220); }
    }
    for (const a of add) spawn(...a);
  }

  function draw() {
    g.setTransform(1, 0, 0, 1, 0, 0);
    const bg = g.createRadialGradient(width / 2, CY * K, 50, width / 2, CY * K, height * .75); bg.addColorStop(0, pal.bg[0]); bg.addColorStop(1, pal.bg[1]);
    g.fillStyle = bg; g.fillRect(0, 0, width, height);
    g.setTransform(K, 0, 0, K, 0, 0);
    const fade = burst ? Math.max(0, 1 - (t - (T - 1.3)) / .5) : 1;
    // Neon çember
    if (fade > 0) {
      g.globalAlpha = fade; g.lineCap = 'round';
      const arc = (lw, col, al) => { g.globalAlpha = al * fade; g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); if (c.kural === 'kacis') g.arc(CX, CY, R + 4, gapAng + .3, gapAng - .3 + Math.PI * 2); else g.arc(CX, CY, R + 4, 0, Math.PI * 2); g.stroke(); };
      arc(22, pal.ring, .12); arc(12, pal.ring, .25); arc(4, pal.ring, 1); arc(1.5, '#ffffff', .8);
      g.globalAlpha = 1;
    }
    // Toplar
    const s = r * 2 * K + 4;
    g.setTransform(1, 0, 0, 1, 0, 0);
    for (const b of balls) g.drawImage(spr[b.k], b.x * K - s / 2, b.y * K - s / 2);
    for (const b of out) if (b.y < 1400) g.drawImage(spr[b.k], b.x * K - s / 2, b.y * K - s / 2);
    // Dönen zincir
    if (fade > 0) {
      g.setTransform(K, 0, 0, K, CX * K, CY * K); g.rotate(ang); g.globalAlpha = fade;
      for (const [x, y, a] of links) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = shade(pal.link, -.2); g.beginPath(); g.roundRect ? g.roundRect(-LR - 1.5, -LR + .5, LR * 2 + 3, LR * 2 - 1, 4) : g.rect(-LR, -LR, LR * 2, LR * 2); g.fill();
        g.strokeStyle = shade(pal.link, .45); g.lineWidth = 1.6; g.stroke(); g.fillStyle = shade(pal.link, .25); g.fillRect(-1.2, -LR + 2, 2.4, LR * 2 - 4); g.restore(); }
      g.fillStyle = shade(pal.link, .1); g.beginPath(); g.arc(0, 0, 12, 0, 7); g.fill(); g.strokeStyle = shade(pal.link, .6); g.lineWidth = 3; g.stroke();
      g.fillStyle = pal.ring; g.beginPath(); g.arc(0, 0, 4, 0, 7); g.fill();
      g.globalAlpha = 1;
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
  }

  return {
    canvas, cesit: c,
    setDuration(d) { if (Math.abs(d - T) > 1e-3) { T = d; reset(); } },
    get count() { return burst ? lastN : balls.length; },
    get peak() { return target(Math.min(t, T - 1.3)); },
    render(tt) { if (tt < t - 1e-6) reset(); let guard = 0; while (t + DT <= tt + 1e-9 && guard++ < 6000) step(); draw(); return canvas; },
  };
}

function shade(hex, p) { let c = String(hex).replace('#', ''); if (c.length === 3) c = c.split('').map(x => x + x).join(''); const n = parseInt(c, 16); let R = n >> 16, G = (n >> 8) & 255, B = n & 255;
  const f = v => Math.round(p < 0 ? v * (1 + p) : v + (255 - v) * p); return `rgb(${f(R)},${f(G)},${f(B)})`; }

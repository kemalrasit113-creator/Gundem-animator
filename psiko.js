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
// Mekanik: ortadaki göbeğe bağlı dişli kollar "halka" (lob) oluşturur. Halkalar makas gibi açılıp kapanır:
// açıkken uçtaki boşluktan top içeri girer, halka yassılaşıp kapanınca içerde SIKIŞAN top patlar ve 3 topa bölünüp dışarı fırlar.
export const LOBLAR = [2, 3, 4];
export const FAZLAR = ['birlikte', 'sirayla'];
export const PALETLER = {
  gece: { bg: ['#1a0716', '#060207'], ring: '#ff4fa8', balls: ['#2e7bff', '#28c8f0', '#7fe9ff'], link: '#55505c' },
  altin: { bg: ['#0b1430', '#03060f'], ring: '#ffc94a', balls: ['#ffb43b', '#ffe08a', '#ff8a3b'], link: '#4c5470' },
  mercan: { bg: ['#06221f', '#020b0a'], ring: '#3ff0c8', balls: ['#ff6f61', '#ffa38f', '#ffd3c4'], link: '#3f5c58' },
  lime: { bg: ['#1b0b30', '#07030e'], ring: '#b46bff', balls: ['#b8f53b', '#e6ff8a', '#7ddc2a'], link: '#564a6e' },
  turuncu: { bg: ['#16171c', '#060608'], ring: '#ff7a1a', balls: ['#ff7a1a', '#ffb070', '#ffe2c4'], link: '#55565e' },
  nane: { bg: ['#0a1426', '#02050c'], ring: '#7dffcf', balls: ['#2ee6a6', '#a8ffe0', '#19b6c9'], link: '#42546e' },
  sarap: { bg: ['#2a0710', '#0c0205'], ring: '#ffb199', balls: ['#ff5e7e', '#ffc2b0', '#ff9a6b'], link: '#65404a' },
  mor: { bg: ['#14122a', '#05040d'], ring: '#8f8bff', balls: ['#6b5bff', '#b3a8ff', '#ff79d6'], link: '#4c4a6e' },
};
// Son kullanılanlardan farklı bir lob sayısı + faz + palet seç
export function cesitSec(son = [], seed = Date.now()) {
  const r = rng(seed >>> 0), used = son.filter(Boolean), cnt = (k, v) => used.filter(u => u[k] === v).length;
  const az = (list, k) => { const m = Math.min(...list.map(v => cnt(k, v))); const c = list.filter(v => cnt(k, v) === m && !(used[0] && used[0][k] === v)); const l = c.length ? c : list; return l[Math.floor(r() * l.length)]; };
  return { lob: az(LOBLAR, 'lob'), faz: az(FAZLAR, 'faz'), palet: az(Object.keys(PALETLER), 'palet'), yon: r() < .5 ? 1 : -1, hiz: +(0.35 + r() * 0.35).toFixed(2), periyot: +(1.7 + r() * 0.5).toFixed(2), seed: Math.floor(r() * 1e9) };
}
export const cesitAdi = c => c ? `${c.lob}lob-${c.faz}-${c.palet}` : '-';

function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ---------------- Fizik simülasyonu ---------------- */
// Zaman deterministiktir: render(t) her çağrıldığında simülasyon t'ye kadar sabit adımla ilerler (geri gidilirse baştan kurulur).
export function createSim(width, height, c = cesitSec([], 1)) {
  if (!c.lob) c = { ...cesitSec([], c.seed || 1), palet: c.palet || 'gece' }; // eski kayıtlarla uyum
  const W = 720, K = width / W, CX = 360, CY = 540, R = 300, r = 8.5, BW = 4.5, HUB = 15, MAX = 1050, DT = 1 / 60;
  const n = c.lob, L = n === 2 ? 282 : n === 3 ? 255 : 228, P = c.periyot || 2.6;
  const pal = PALETLER[c.palet] || PALETLER.gece, band = pal.link;
  const mk = (w, h) => typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h });
  const canvas = mk(width, height), g = canvas.getContext('2d');
  const spr = pal.balls.map(col => { const s = Math.ceil(r * 2 * K + 4), cv = mk(s, s), x = cv.getContext('2d'), m = s / 2;
    const gr = x.createRadialGradient(m - r * K * .35, m - r * K * .35, r * K * .1, m, m, r * K); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.28, col); gr.addColorStop(1, shade(col, -.4));
    x.fillStyle = gr; x.beginPath(); x.arc(m, m, r * K, 0, 7); x.fill(); return cv; });
  let T = 35, t = 0, rand, balls, rot, pops, out, burst, lastN = 1;
  // Lob i'nin açıklığı (0 = yassı/kapalı, 1 = tam açık daire) ve yönü
  const open = (i, tt) => { const ph = c.faz === 'sirayla' ? i / n : 0, x = .5 + .5 * Math.cos(2 * Math.PI * (tt / P + ph)); return Math.min(1, Math.pow(x, .8) * 1.08); };
  const axis = i => rot + i * 2 * Math.PI / n;
  // Kolun geometrisi: göbek (0,0) ile uç (L,0) arasından geçen, ortada h kadar şişen çember yayı
  const geo = a => { const h = Math.max(.6, a * L / 2), Rc = ((L / 2) ** 2 + h * h) / (2 * h); return { h, Rc, cy: h - Rc, gap: a > .55 ? Math.min(1, (a - .55) / .4) * L * .45 : 0 }; };
  const halfW = (G, u) => { const d = G.Rc * G.Rc - (u - L / 2) ** 2; return d > 0 ? Math.max(0, G.cy + Math.sqrt(d)) : 0; };
  const reset = () => { rand = rng(c.seed || 7); t = 0; rot = 0.4; pops = []; out = []; burst = false; lastN = 1;
    const a0 = axis(0) + .02; balls = [{ x: CX + Math.cos(a0) * L * .55, y: CY + Math.sin(a0) * L * .55, vx: 40, vy: -30, k: 1, inn: -1 }]; };
  reset();
  const cap = tt => { const e = Math.max(0, (tt - .3) / Math.max(4, T - 2.5)); return Math.min(MAX, Math.floor(3 + (MAX - 3) * Math.pow(Math.min(1, e), 1.35))); };
  const w = () => c.yon * c.hiz;

  function step() {
    t += DT; rot += w() * DT;
    for (const p of pops) p.a += DT;
    if (pops.length && pops[0].a > .8) pops = pops.filter(p => p.a < .8);
    if (t > T - 1.2 && !burst) { burst = true; lastN = balls.length; for (const b of balls) { const dx = b.x - CX, dy = b.y - CY, d = Math.hypot(dx, dy) || 1, s = 260 + rand() * 380; b.vx += dx / d * s; b.vy += dy / d * s - 160; } out = balls; balls = []; }
    if (burst) { for (const b of out) { b.vy += 900 * DT; b.x += b.vx * DT; b.y += b.vy * DT; } return; }
    const G = [], ax = [];
    const grow = [];
    for (let i = 0; i < n; i++) { grow.push(open(i, t) > open(i, t - DT) + 1e-5); G.push(geo(open(i, t))); const A = axis(i); ax.push([Math.cos(A), Math.sin(A)]); }
    // Izgara ile top-top çarpışması
    const cell = 2 * r + 1, grid = new Map(), key = (x, y) => ((x / cell) | 0) * 4096 + ((y / cell) | 0);
    balls.forEach((b, i) => { b.x += b.vx * DT; b.y += b.vy * DT; const k = key(b.x, b.y); let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(i); });
    for (let i = 0; i < balls.length; i++) {
      const b = balls[i], gx = (b.x / cell) | 0, gy = (b.y / cell) | 0;
      for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) { const ab = grid.get((gx + ox) * 4096 + gy + oy); if (!ab) continue;
        for (const j of ab) { if (j <= i) continue; const o = balls[j], dx = o.x - b.x, dy = o.y - b.y, d2 = dx * dx + dy * dy; if (d2 > 0 && d2 < 4 * r * r) { const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, p = (2 * r - d) / 2; b.x -= nx * p; b.y -= ny * p; o.x += nx * p; o.y += ny * p; const rv = (o.vx - b.vx) * nx + (o.vy - b.vy) * ny; if (rv < 0) { b.vx += rv * nx; b.vy += rv * ny; o.vx -= rv * nx; o.vy -= rv * ny; } } } }
    }
    const crushed = [], room = cap(t) - balls.length;
    for (let bi = 0; bi < balls.length; bi++) {
      const b = balls[bi];
      // Göbek
      { const dx = b.x - CX, dy = b.y - CY, d = Math.hypot(dx, dy) || 1, m = HUB + r; if (d < m) { b.x = CX + dx / d * m; b.y = CY + dy / d * m; const vn = (b.vx * dx + b.vy * dy) / d; if (vn < 0) { b.vx -= 2 * vn * dx / d; b.vy -= 2 * vn * dy / d; } } }
      // Loblar: içerideki top içerde kalır (kapanırken sıkışır), dışarıdaki top kola çarpıp seker; sadece uçtaki boşluktan girip çıkılır
      let inn = -1;
      for (let i = 0; i < n; i++) {
        const [ca, sa] = ax[i], px = b.x - CX, py = b.y - CY, u = px * ca + py * sa, v = -px * sa + py * ca, Gi = G[i];
        if (u <= 0 || u >= L) { if (b.inn === i && u >= L) b.inn = -1; continue; }
        const f = halfW(Gi, u), av = Math.abs(v), sg = v < 0 ? -1 : 1, inGap = u > L - Gi.gap;
        if (b.inn === i) {
          if (f - r - BW < r * .3) { crushed.push([bi, i, u, sg]); inn = i; break; }
          if (av > f - r - BW) { if (inGap && !grow[i] && rand() < .25) { b.inn = -1; continue; } const nv = sg * (f - r - BW), dv = nv - v; b.x += -sa * dv; b.y += ca * dv; const vv = -b.vx * sa + b.vy * ca; if (vv * sg > 0) { b.vx += 2 * vv * sa * 1; b.vy -= 2 * vv * ca; } }
          inn = i;
        } else if (av < f + r + BW) {
          if (av < f && (inGap || grow[i])) { b.inn = i; inn = i; continue; } // açılan kol topun üzerinden geçip onu içine alır
          if (grow[i]) continue; // açılırken kol topu itmez, üzerinden geçer
          if (av < f - r - BW && f > 2 * r + BW) { b.inn = i; inn = i; continue; } // tam içerdeyse (ör. başlangıç)
          const nv = sg * (f + r + BW), dv = nv - v; b.x += -sa * dv; b.y += ca * dv; const vv = -b.vx * sa + b.vy * ca; if (vv * sg < 0) { b.vx += 2 * vv * sa; b.vy -= 2 * vv * ca; }
        }
      }
      if (inn < 0 && b.inn >= 0) { const i = b.inn, [ca, sa] = ax[i], u = (b.x - CX) * ca + (b.y - CY) * sa; if (u <= 0) b.inn = -1; }
      // Dış çember
      const dx = b.x - CX, dy = b.y - CY, d = Math.hypot(dx, dy);
      if (d > R - r) { const nx = dx / d, ny = dy / d; b.x = CX + nx * (R - r); b.y = CY + ny * (R - r); const vn = b.vx * nx + b.vy * ny; if (vn > 0) { b.vx -= 2 * vn * nx; b.vy -= 2 * vn * ny; } }
      const sp = Math.hypot(b.vx, b.vy); if (sp > 420) { b.vx *= 420 / sp; b.vy *= 420 / sp; } else if (sp < 150) { const k = 150 / (sp || 1); b.vx = (b.vx || rand() - .5) * k; b.vy = (b.vy || rand() - .5) * k; }
    }
    // Sıkışan toplar patlar → 3 top olarak lobun dışına fırlar (yer yoksa 1 top olarak çıkar)
    let left = room;
    const dead = new Set();
    for (const [bi, i, u, sg] of crushed) {
      const b = balls[bi], [ca, sa] = ax[i], nx = -sa * sg, ny = ca * sg, f = halfW(G[i], u), base = f + r + BW + 3;
      pops.push({ x: b.x, y: b.y, a: 0, k: b.k }); dead.add(bi);
      const m = left >= 2 ? 3 : 1; left -= m - 1;
      for (let q = 0; q < m; q++) { const off = (q - (m - 1) / 2) * (2 * r + 1), sx = CX + ca * (u + off) + nx * (base + (q === 1 ? r * 1.7 : 0)), sy = CY + sa * (u + off) + ny * (base + (q === 1 ? r * 1.7 : 0));
        const sp = 140 + rand() * 120, sp2 = (rand() - .5) * 120; balls.push({ x: sx, y: sy, vx: nx * sp + ca * sp2, vy: ny * sp + sa * sp2, k: Math.floor(rand() * pal.balls.length), inn: -1 }); }
    }
    if (dead.size) balls = balls.filter((_, i) => !dead.has(i));
  }

  // Dişli kol çizimi (yay + dış tarafta dişler + uçta topuz)
  function arm(G, sg) {
    const a0 = Math.atan2(0 - G.cy, 0 - L / 2), a1 = Math.atan2(0 - G.cy, L - L / 2);
    // u = gap'e kadar olan bölüm
    const uEnd = L - G.gap, pts = [], N = 70;
    for (let k = 0; k <= N; k++) { const u = uEnd * k / N; pts.push([u, sg * halfW(G, u)]); }
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = shade(band, -.45); g.lineWidth = BW * 2 + 3; g.beginPath(); pts.forEach(([x, y], k) => k ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke();
    g.strokeStyle = band; g.lineWidth = BW * 2; g.stroke();
    g.strokeStyle = shade(band, .35); g.lineWidth = 1.4; g.stroke();
    // dişler
    g.fillStyle = shade(band, -.1); let acc = 0;
    for (let k = 1; k < pts.length; k++) { const [x0, y0] = pts[k - 1], [x1, y1] = pts[k], d = Math.hypot(x1 - x0, y1 - y0); acc += d; if (acc < 9) continue; acc = 0;
      const tx = (x1 - x0) / d, ty = (y1 - y0) / d, nx = -ty * sg, ny = tx * sg, ox = nx * (BW + 2.2), oy = ny * (BW + 2.2);
      g.save(); g.translate(x1 + ox, y1 + oy * (sg > 0 ? 1 : 1)); g.rotate(Math.atan2(ty, tx)); g.fillRect(-2, -2.2, 4, 4.4); g.restore(); }
    const [ex, ey] = pts[pts.length - 1]; g.fillStyle = shade(band, .2); g.beginPath(); g.arc(ex, ey, BW + 1.5, 0, 7); g.fill(); g.strokeStyle = shade(band, -.45); g.lineWidth = 2; g.stroke();
    void a0; void a1;
  }
  function draw() {
    g.setTransform(1, 0, 0, 1, 0, 0);
    const bg = g.createRadialGradient(width / 2, CY * K, 50, width / 2, CY * K, height * .75); bg.addColorStop(0, pal.bg[0]); bg.addColorStop(1, pal.bg[1]);
    g.fillStyle = bg; g.fillRect(0, 0, width, height);
    g.setTransform(K, 0, 0, K, 0, 0);
    // hafif halkalar (derinlik)
    g.strokeStyle = 'rgba(255,255,255,.035)'; g.lineWidth = 1; for (let q = 1; q <= 5; q++) { g.beginPath(); g.arc(CX, CY, R * q / 6, 0, 7); g.stroke(); }
    const fade = burst ? Math.max(0, 1 - (t - (T - 1.2)) / .35) : 1;
    if (fade > 0) { // çift neon çember
      g.globalAlpha = fade; const ring = (rr, lw, col, al) => { g.globalAlpha = al * fade; g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.arc(CX, CY, rr, 0, 7); g.stroke(); };
      ring(R + 5, 16, pal.ring, .13); ring(R + 2, 3, pal.ring, 1); ring(R + 9, 3, pal.ring, .9); g.globalAlpha = 1;
    }
    // kabarcık patlamaları
    for (const p of pops) { const col = pal.balls[p.k] || '#fff', al = 1 - p.a / .8; g.strokeStyle = col; g.globalAlpha = al; g.lineWidth = 1.6;
      for (let q = 0; q < 6; q++) { const an = q * 1.9 + p.x * .01, dd = 4 + p.a * 38 * (0.5 + (q % 3) * .25); g.beginPath(); g.arc(p.x + Math.cos(an) * dd, p.y + Math.sin(an) * dd - p.a * 10, 2 + (q % 3) * 1.6 + p.a * 3, 0, 7); g.stroke(); } }
    g.globalAlpha = 1;
    // toplar
    const s = r * 2 * K + 4; g.setTransform(1, 0, 0, 1, 0, 0);
    for (const b of balls) g.drawImage(spr[b.k], b.x * K - s / 2, b.y * K - s / 2);
    for (const b of out) if (b.y < 1400) g.drawImage(spr[b.k], b.x * K - s / 2, b.y * K - s / 2);
    // kollar + göbek
    if (fade > 0) {
      g.globalAlpha = fade;
      for (let i = 0; i < n; i++) { const G = geo(open(i, t)), A = axis(i); g.setTransform(K * Math.cos(A), K * Math.sin(A), -K * Math.sin(A), K * Math.cos(A), CX * K, CY * K); arm(G, 1); arm(G, -1); }
      g.setTransform(K, 0, 0, K, CX * K, CY * K); g.rotate(rot * 2);
      g.fillStyle = shade(band, -.3); g.beginPath(); g.arc(0, 0, HUB + 2, 0, 7); g.fill();
      g.fillStyle = shade(band, .15); g.beginPath(); g.arc(0, 0, HUB - 1, 0, 7); g.fill();
      g.fillStyle = shade(band, -.5); for (let q = 0; q < 5; q++) { const an = q * 2 * Math.PI / 5; g.beginPath(); g.arc(Math.cos(an) * 8, Math.sin(an) * 8, 2.4, 0, 7); g.fill(); }
      g.beginPath(); g.arc(0, 0, 3.5, 0, 7); g.fill(); g.globalAlpha = 1;
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
  }

  return {
    canvas, cesit: c,
    setDuration(d) { if (Math.abs(d - T) > 1e-3) { T = d; reset(); } },
    get count() { return burst ? lastN : balls.length; },
    render(tt) { if (tt < t - 1e-6) reset(); let guard = 0; while (t + DT <= tt + 1e-9 && guard++ < 6000) step(); draw(); return canvas; },
  };
}

function shade(hex, p) { let c = String(hex).replace('#', ''); if (c.length === 3) c = c.split('').map(x => x + x).join(''); const n = parseInt(c, 16); let R = n >> 16, G = (n >> 8) & 255, B = n & 255;
  const f = v => Math.round(p < 0 ? v * (1 + p) : v + (255 - v) * p); return `rgb(${f(R)},${f(G)},${f(B)})`; }

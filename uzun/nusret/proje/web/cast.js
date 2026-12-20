FACE.angry = { eye: ["slit", "slit"], brow: [7, -5], mouth: "teeth" };
FACE.smug = { eye: ["lid", "lid"], brow: [-2, 2], mouth: "smirk" };
FACE.snore = { eye: ["dash", "dash"], brow: [0, -1], mouth: "o" };
FACE.stubborn = { eye: ["lid", "lid"], brow: [4, -3], mouth: "frown" };
FACE.squint = { eye: ["slit", "slit"], brow: [3, -2], mouth: "dash" };
FACE.sad = { eye: ["lid", "lid"], brow: [-4, 5], mouth: "frown" };

// ---------------- Cast (our own designs), built on the Pen / blob / face helpers of toon.ts ----------------
// This file is concatenated after toon.ts (types stripped) into web/toon.js, so it shares that module scope.
// personFront(p, outfitKeyOrObject, opts) draws one front-facing bean-head character on the 600x1000 design canvas.
// Outfit fields: tunic (body colour), skin, hair, cap, beard, brows, moustache, stout, cape, dress, apron, toga,
//   armor/helmet/spear/shield (Roman), suit (jacket over shirt), shirt, tie, coat (open lab/doctor coat), buttons,
//   belt (colour or false), glasses, hat: tophat | bowler | crown | chef | tricorn | hardhat | cowboy | sailor | beanie, hatCol.
// Add new outfits to OUTFITS (or pass an object). Render a test sheet before using a new design.
const STEEL = "#aeb6bf", BRASS = "#d9a845", LEATHER = "#7a4a2a";
export const OUTFITS = {
  sultan: { tunic: "#2f6a4a", cape: "#c0353a", skin: "#f5c9a0", hat: "turban", jewel: true, beard: "#4a3020", belt: "#d9a845" },
  vezir: { tunic: "#3f5a8a", cape: "#2a3a5a", skin: SKIN, hat: "turban", turbanTop: "#2f6a4a", beard: "#9a9a9a", stout: true },
  yeniceri: { tunic: "#3a5a9a", skin: "#ecd0b6", hat: "bork", moustache: "#3a2618", belt: "#c0353a" },
  yeniceri2: { tunic: "#a83a32", skin: "#f5c9a0", hat: "bork", moustache: "#2b211c", belt: "#3a5a9a" },
  orban: { tunic: "#6a4a32", apron: "#3a2a22", skin: "#ecd0b6", beard: "#8a5a3a", hair: "#8a5a3a", stout: true },
  imparator: { tunic: "#5a2a7a", cape: "#d9a845", skin: SKIN, hat: "crown", beard: "#5a3b2a" },
  bizansli: { tunic: "#a8322f", skin: SKIN, hat: "kask", armor: true },
  ceneviz: { tunic: "#c8c8cc", cape: "#2a4a8a", skin: "#f5c9a0", hat: "kask", plume: "#2a4a8a", beard: "#3a2618", armor: true },
  rahip: { tunic: "#2a2430", skin: "#f3d6bb", hat: "tophat", hatCol: "#2a2430", beard: "#d8d4cc" },
  halk: { tunic: "#8a6a48", skin: SKIN, hair: "#3b2a20" },
  grant: { tunic: "#4a5a4a", skin: SKIN, hair: "#a87a4a", beard: "#a87a4a", belt: "#5a4630" },
  tarihci: { tunic: "#5a4a6a", skin: "#f3d6bb", hair: "#d8d4cc", beard: "#d8d4cc", glasses: true },
  lagimci: { tunic: "#6a5a40", skin: "#ecd0b6", hat: "bork", hatCol: "#8a7a5a", moustache: "#3a2618", apron: "#4a3a28" },
  halk2: { tunic: "#5a7a9a", dress: "#5a7a9a", skin: "#f5c9a0", hair: "#5a3b2a" },
  legion: { tunic: "#b8322f", cape: "#8f2228", skin: SKIN, helmet: true, armor: true, spear: true, shield: true },
  old: { tunic: "#9c4a3c", cape: "#6e3330", skin: "#f3d6bb", helmet: "old", armor: true, spear: true, shield: false, beard: "#f4f1ea", brows: "#f4f1ea" },
  toga: { tunic: "#f1ead8", skin: "#f5c9a0", toga: "#6b3c8f", hair: "#3b2a20", stout: true },
  civA: { tunic: "#4f7fb8", skin: "#f5c9a0", hair: "#5a3b2a" },
  civB: { tunic: "#d9a441", skin: SKIN, hair: "#2b211c", dress: "#c25a7a" },
  civC: { tunic: "#5d8a3a", skin: "#c99067", hair: "#1e1714", stout: true },
  workA: { tunic: "#8a5d3b", skin: "#f5c9a0", cap: "#c2733a", apron: "#d8c9a6" },
  workB: { tunic: "#3f6a6f", skin: "#ecd0b6", cap: "#5b4a8a", moustache: "#4a3020" },
  // ---------------- Malazgirt (1071) ----------------
  // ---- Çanakkale 1915 ----
  hakki: { tunic: "#1e2a44", skin: "#ecc9a2", hat: "subay", moustache: "#2b1d14", belt: "#d9a845", buttons: "#d9a845" },
  nazmi: { tunic: "#22304e", skin: "#e2bf98", hat: "subay", beard: "#3a2618", belt: "#d9a845", buttons: "#d9a845", stout: true },
  cevat: { tunic: "#6a6a4a", cape: "#4a4a34", skin: "#ecc9a2", hat: "kalpak", hatCol: "#3a3a2a", moustache: "#9a9a9a", stout: true, belt: "#d9a845", buttons: "#d9a845" },
  seyit: { tunic: "#9a8a5a", skin: "#d8b08a", hat: "kabalak", moustache: "#1e1714", stout: true, belt: "#5a4630" },
  topcu: { tunic: "#8a7e52", skin: "#ecc9a2", hat: "kabalak", hatCol: "#a8986a", moustache: "#3a2618", belt: "#5a4630" },
  topcu2: { tunic: "#7a7048", skin: "#e2bf98", hat: "kabalak", hatCol: "#c0b080", moustache: "#2b211c", belt: "#5a4630" },
  denizci: { tunic: "#2a3a5a", skin: "#ecc9a2", hat: "fes", moustache: "#2b1d14", belt: "#f4f1ea" },
  denizci2: { tunic: "#f4f1ea", skin: "#e2bf98", hat: "fes", moustache: "#3a2618", belt: "#2a3a5a" },
  churchill: { tunic: "#2a2a33", suit: true, shirt: "#f4f1ea", tie: "#7a2a3a", skin: "#f8d8c0", hair: "#d8a070", stout: true },
  derobeck: { tunic: "#1a2238", skin: "#f5d6bb", hat: "subay", hatCol: "#f4f1ea", moustache: "#8a6a4a", buttons: "#d9a845", belt: "#d9a845" },
  ingiliz: { tunic: "#1e2a4a", skin: "#f5d6bb", hat: "sailor", shirt: "#f4f1ea" },
  ingiliz2: { tunic: "#24325a", skin: "#f3d6bb", hat: "sailor", moustache: "#8a5a3a" },
  fransiz: { tunic: "#1e2a5a", skin: "#f5d6bb", hat: "pompon", moustache: "#3a2618" },
  rehber: { tunic: "#4f7fb8", skin: "#f5c9a0", hair: "#5a3b2a" },
  heykel: { tunic: "#8a6a3a", skin: "#a8844e", hat: "kabalak", hatCol: "#8a6a3a", moustache: "#5a4020", stout: true, belt: "#6a4a28" },
  // ---- Preveze 1538 ----
  barbaros: { tunic: "#a8322f", cape: "#2f6a4a", skin: "#ecc9a2", hat: "kavukB", beard: "#c8502a", stout: true, belt: "#d9a845" },
  hizir: { tunic: "#3a5a8a", skin: "#ecc9a2", hat: "takke", hatCol: "#a8322f", beard: "#c8502a", belt: "#7a4a2a" },
  oruc: { tunic: "#6a4a32", cape: "#2a3a5a", skin: "#e2bf98", hat: "turban", turbanTop: "#2f6a4a", beard: "#c0482a", silverArm: true, belt: "#d9a845" },
  ishak: { tunic: "#4a6a4a", skin: "#ecc9a2", hat: "takke", hatCol: "#2f6a4a", beard: "#8a4a2a" },
  ilyas: { tunic: "#8a6a3a", skin: "#f3d6bb", hair: "#8a4a2a", moustache: "#8a4a2a" },
  yakup: { tunic: "#5a4a3a", cape: "#3a5a4a", skin: "#ecc9a2", hat: "turban", turbanTop: "#3a5a4a", beard: "#d8d4cc", stout: true },
  kanuni: { tunic: "#2f5a3a", cape: "#c8a050", skin: "#f3d6bb", hat: "kallavi", beard: "#5a3b2a", moustache: "#5a3b2a", belt: "#d9a845" },
  turgut: { tunic: "#2a4a6a", skin: "#d8b08a", hat: "turban", turbanTop: "#a8322f", beard: "#2b1d14", belt: "#c0353a" },
  salih: { tunic: "#6a2a3a", skin: "#ecc9a2", hat: "turban", turbanTop: "#2a4a6a", beard: "#4a3020" },
  seydi: { tunic: "#3a6a5a", skin: "#e2bf98", hat: "turban", turbanTop: "#d9a845", beard: "#9a9a9a", glasses: false },
  levent: { tunic: "#a8322f", skin: "#e2bf98", hat: "takke", hatCol: "#c0353a", moustache: "#2b1d14", belt: "#3a5a8a" },
  levent2: { tunic: "#3a5a8a", skin: "#ecc9a2", hat: "takke", hatCol: "#f4f1ea", moustache: "#3a2618", belt: "#a8322f" },
  doria: { tunic: "#2a2a33", cape: "#5a1a2a", skin: "#f3d6bb", hat: "bere", hatCol: "#1e1e24", beard: "#f4f1ea", brows: "#f4f1ea", belt: "#d9a845" },
  kondulmer: { tunic: "#8a2a2a", cape: "#d9a845", skin: "#f5d6bb", hat: "bere", hatCol: "#a8322f", beard: "#5a3b2a" },
  papa: { tunic: "#f4f1ea", cape: "#c8a050", skin: "#f3d6bb", hat: "tiara", beard: "#e8e4da", stout: true },
  sarlken: { tunic: "#1e1e24", cape: "#7a2a3a", skin: "#f5d6bb", hat: "crown", beard: "#7a5434", belt: "#d9a845" },
  ispanyol: { tunic: "#8a2a2a", skin: "#f5d6bb", hat: "morion", armor: true, spear: true, beard: "#3a2618" },
  venedik: { tunic: "#a8322f", skin: "#f3d6bb", hat: "morion", armor: true, moustache: "#5a3b2a" },
  endulus: { tunic: "#8a7a5a", skin: "#d8b08a", hair: "#2b211c", hat: "turban", turbanTop: "#8a7a5a", hatCol: "#e8e0cc" },
  endulus2: { tunic: "#5a6a8a", dress: "#5a6a8a", skin: "#e2bf98", hair: "#2b211c" },
  ulak: { tunic: "#c8a050", skin: "#ecc9a2", hat: "bork", hatCol: "#f4f1ea", moustache: "#2b1d14", belt: "#a8322f" },
  alparslan: { tunic: "#2f6a4a", cape: "#a8322f", skin: "#ecc9a2", hat: "selcuk", hatCol: "#a8322f", moustache: "#2b1d14", longStache: "#2b1d14", belt: "#d9a845" },
  alparslanB: { tunic: "#f4f1ea", cape: "#e8e4da", skin: "#ecc9a2", hat: "selcuk", hatCol: "#f4f1ea", moustache: "#2b1d14", longStache: "#2b1d14", belt: "#c8c0b0" },
  nizam: { tunic: "#3f5a8a", cape: "#2a3a5a", skin: "#f3d6bb", hat: "turban", turbanTop: "#2f6a4a", beard: "#9a9a9a", stout: true },
  selcuklu: { tunic: "#3a6a5a", skin: "#e2bf98", hat: "sivri", moustache: "#2b1d14", belt: "#7a4a2a", armor: true },
  selcuklu2: { tunic: "#8a3a2a", skin: "#ecc9a2", hat: "sivri", moustache: "#3a2618", belt: "#d9a845" },
  selcuklu3: { tunic: "#5a4a8a", skin: "#d8b08a", hat: "kalpak", hatCol: "#6a4a32", moustache: "#1e1714", belt: "#7a4a2a" },
  elci: { tunic: "#2f6a4a", cape: "#c8a050", skin: "#ecc9a2", hat: "turban", turbanTop: "#a8322f", beard: "#3a2618" },
  romanos: { tunic: "#5a2a7a", cape: "#d9a845", skin: SKIN, hat: "stemma", beard: "#5a3b2a" },
  romanosE: { tunic: "#7a6a5a", cape: "#5a2a7a", skin: SKIN, hat: "stemma", beard: "#5a3b2a" },
  evdokia: { tunic: "#6a2a8a", dress: "#6a2a8a", skin: "#f5d6bb", hat: "stemma", hair: "#3b2a20" },
  andronikos: { tunic: "#2a3a6a", cape: "#7a2a3a", skin: SKIN, hair: "#1e1714", beard: "#1e1714", belt: "#d9a845" },
  bizans: { tunic: "#8a2a2a", skin: SKIN, hat: "kask", armor: true, spear: true, shield: true },
  bizans2: { tunic: "#5a2a6a", skin: "#f3d6bb", hat: "kask", plume: "#d9a845", armor: true, beard: "#4a3020" },
  varank: { tunic: "#3a4a6a", skin: "#f5d6bb", hat: "kask", plume: "#3a4a6a", beard: "#d9b060", hair: "#d9b060", armor: true, stout: true },
  tugrul: { tunic: "#5a3a6a", cape: "#2f6a4a", skin: "#f3d6bb", hat: "selcuk", hatCol: "#2f6a4a", beard: "#d8d4cc", stout: true, belt: "#d9a845" },
  yusuf: { tunic: "#4a3a2a", skin: "#d8b08a", hat: "kalpak", hatCol: "#3a2a22", beard: "#1e1714" },
  // modern / general cast
  office: { tunic: "#3b4a6b", suit: true, shirt: "#f4f1ea", tie: "#c0353a", skin: SKIN, hair: "#2b211c" },
  boss: { tunic: "#2a2a33", suit: true, shirt: "#f4f1ea", tie: "#d9a441", skin: "#f5c9a0", hair: "#9a9a9a", stout: true, glasses: true },
  scientist: { tunic: "#5d8a9a", coat: "#f4f4f0", skin: SKIN, hair: "#e8e8e8", glasses: true },
  chef: { tunic: "#f4f1ea", apron: "#ffffff", skin: "#f5c9a0", hat: "chef", moustache: "#4a3020" },
  king: { tunic: "#6b3c8f", cape: "#b8282b", skin: SKIN, hat: "crown", beard: "#7a5434", stout: true },
  queen: { tunic: "#3f6a9a", dress: "#3f6a9a", skin: "#f5c9a0", hat: "crown", hair: "#d9a441" },
  pirate: { tunic: "#c0353a", skin: "#ecd0b6", hat: "tricorn", beard: "#2b211c" },
  sailor: { tunic: "#2d4a7a", skin: SKIN, hat: "sailor" },
  cowboy: { tunic: "#8a5d3b", skin: "#f5c9a0", hat: "cowboy", moustache: "#5a3b2a" },
  worker: { tunic: "#e08a2c", skin: "#c99067", hat: "hardhat", hatCol: "#f2c230" },
  gent: { tunic: "#3a3a3a", suit: true, shirt: "#f4f1ea", tie: "#2b211c", skin: SKIN, hat: "tophat", moustache: "#4a3020" },
  clerk: { tunic: "#6a7a5a", suit: true, shirt: "#f4f1ea", tie: "#3f6a9a", skin: "#f5c9a0", hat: "bowler", glasses: true },
  kid: { tunic: "#f08a2c", skin: SKIN, hair: "#5a3b2a", hat: "beanie", hatCol: "#e2453c" },
  farmer: { tunic: "#5d8a3a", apron: "#8a6a48", skin: "#ecd0b6", cap: "#c2733a", beard: "#9a7a5a" },
  lady: { tunic: "#c25a7a", dress: "#c25a7a", skin: SKIN, hair: "#3b2a20", glasses: false },
  digger: { tunic: "#9a8650", skin: "#f5c9a0", hat: "cowboy", hatCol: "#7a6a44", belt: "#5a4630", buttons: "#d9c27a" },
  sarge: { tunic: "#9a8650", skin: "#ecd0b6", hat: "cowboy", hatCol: "#6e5e3a", belt: "#5a4630", moustache: "#5a3b2a", stout: true },
  doctor: { tunic: "#3f8a8a", coat: "#f8f8f6", skin: "#c99067", hair: "#1e1714", glasses: true },
};

/** galea: iron bowl, brass brow band, cheek guards, transverse red crest */
const galea = (p, H, cx, hc, light, thick, ow, old, u) => {
  const crest = old ? "#8d4b3f" : "#d2372f", bowl = old ? "#8f8a7e" : STEEL;
  // crest (behind the bowl top)
  const cy0 = hc - H.b * 0.98;
  const cr = ellPts(cx, cy0, 0.66 * 2 * H.a, 0.42 * 2 * H.b, 180, 360, 0, 40);
  cr.push([cx + 0.66 * 2 * H.a * 0.98, cy0 + 4 * u], [cx - 0.66 * 2 * H.a * 0.98, cy0 + 4 * u]);
  const crP = [...ellPts(cx, cy0 + 2 * u, 0.62 * 2 * H.a, 0.36 * 2 * H.b, 180, 360, 0, 40)];
  p.shadedFill(crP, crest, mul(crest, [0.7, 0.62, 0.7]), light, 0.62 * 2 * H.a, 0.3);
  p.clip(crP, () => { for (let i = -9; i <= 9; i++) p.stroke([[cx + i * 7.4 * u, cy0], [cx + i * 9.4 * u, cy0 - 0.62 * H.b * Math.cos(i / 11)]], 1.4 * u, mul(crest, [0.62, 0.55, 0.62])); });
  if (old) p.clip(crP, () => { for (let i = 0; i < 6; i++) p.ell(cx + (i - 3) * 22 * u, cy0 - 18 * u - (i % 2) * 10 * u, 9 * u, 5 * u, "#6f6a5e", 0); });
  p.inkRing(crP, ow * 0.85, thick);
  p.poly(rrect(cx - 10 * u, cy0 - 6 * u, cx + 10 * u, cy0 + 6 * u, 3 * u), BRASS, 2 * u);
  // bowl: upper head cap
  const bandY = hc - H.b * 0.42;
  const bp = ellPts(cx, bandY, H.a * 1.05, H.b * 0.66, 180, 360, 0, 48);
  p.shadedFill(bp, bowl, mul(bowl, [0.62, 0.64, 0.72]), light, H.a, 0.4);
  p.clip(bp, () => {
    p.stroke(ellPts(cx - 20 * u, bandY - 0.3 * H.b, 0.25 * H.a, 0.18 * H.b, 200, 300, 0, 16), 4 * u, "#ffffff55");
    if (old) for (let i = 0; i < 9; i++) p.ell(cx + Math.sin(i * 2.3) * 0.8 * H.a, bandY - (0.08 + 0.5 * ((i * 0.37) % 1)) * H.b, (3 + (i % 3) * 2) * u, (2 + (i % 2)) * u, "#8a4b22", 0);
  });
  p.inkRing(bp, ow * 0.9, thick);
  p.band([[cx - H.a * 1.04, bandY], [cx + H.a * 1.04, bandY]], old ? "#a88a4a" : BRASS, 7 * u, 1.8 * u, "round");
  for (const s of [-1, 1]) p.dot(cx + s * 0.55 * H.a, bandY, 2.2 * u, "#fff3c4");
};
const cheeks = (p, H, cx, hc, light, ow, old, u) => {
  const bowl = old ? "#8f8a7e" : STEEL;
  for (const s of [-1, 1]) {
    const x0 = cx + s * 0.78 * H.a, x1 = cx + s * 1.07 * H.a, y0 = hc - H.b * 0.42, y1 = hc + H.b * 0.48;
    const pts = [[x0, y0], [x1, y0], [x1 - s * 0.04 * H.a, y1 - 0.1 * H.b], [x0 + s * 0.06 * H.a, y1], [x0 - s * 0.05 * H.a, (y0 + y1) / 2]];
    p.shadedFill(pts, bowl, mul(bowl, [0.62, 0.64, 0.72]), light, 0.2 * H.a, 0.3);
    p.poly(pts, null, ow * 0.8);
    p.dot((x0 + x1) / 2, (y0 + y1) / 2 - 0.05 * H.b, 2.2 * u, BRASS);
  }
};
const cobweb = (p, cx, cy, r, u) => {
  const g = p.g; g.save(); g.globalAlpha = 0.8;
  for (let i = 0; i < 7; i++) { const a = -Math.PI * (0.05 + 0.9 * i / 6); p.stroke([[cx, cy], [cx + Math.cos(a) * r, cy + Math.sin(a) * r]], 1.1 * u, "#f2f2f2"); }
  for (let k = 1; k <= 4; k++) { const rr = r * k / 4.3, pts = []; for (let i = 0; i < 7; i++) { const a = -Math.PI * (0.05 + 0.9 * i / 6); pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); } p.stroke(pts, 1 * u, "#f2f2f2"); }
  g.restore();
};

/** front-facing Roman-era character. opts: expr, blink, look, facing, seed, L/R arm poses, tilt, headTilt, bob, nohelmet, light */
export const romanFront = (p, key, opts = {}) => {
  const O = typeof key === "string" ? OUTFITS[key] : key;
  const { expr = "neutral", blink = 0, look = 0, facing = 0, seed = 3, L = "hang", R = O.spear ? "spear" : "hang", tilt = 0, headTilt = 0,
    bob = 0, nohelmet = false, light = rad(-120), web = false, step = 0 } = opts;
  const lid = lidOf(blink), skin = O.skin ?? SKIN;
  const H = headBlob(seed, 118, facing), W = 2 * H.a, HH = 2 * H.b, u = W / 100;
  const torsoL = O.stout ? 1.12 : 1.08, legsL = 1.38, sole = 975;
  const torsoBot = sole - legsL * HH - bob * HH, chin = torsoBot - torsoL * HH, hc = chin - H.b, hipY = torsoBot - 0.12 * HH;
  const thick = thickAngle(light), ow = 5 * u, cx = 300;
  const legCol = mix(O.tunic, INK, 0.62), armCol = mix(O.tunic, INK, 0.5);
  const helmet = !!O.helmet && !nohelmet, old = O.helmet === "old";
  p.rot = null;
  // ---- cape behind everything ----
  if (O.cape) {
    const cp = [[cx - 0.48 * W, chin + 0.08 * HH], [cx + 0.48 * W, chin + 0.08 * HH], [cx + 0.62 * W, sole - 0.55 * HH], [cx + 0.2 * W, sole - 0.45 * HH], [cx - 0.2 * W, sole - 0.5 * HH], [cx - 0.62 * W, sole - 0.55 * HH]];
    p.gradFill(cp, O.cape, mul(O.cape, [0.6, 0.6, 0.7]), light); p.inkRing(cp, ow * 0.8, thick);
  }
  // ---- legs ----
  const dress = !!O.dress;
  for (const side of [-1, 1]) {
    const up = Math.max(0, Math.sin(Math.PI * 2 * (step + (side > 0 ? 0.5 : 0)))) * 30 * (step ? 1 : 0);
    const hx = cx + side * 16 * u, fx = cx + side * 22 * u, fy = sole - 4 * u - up;
    p.stroke(curve([hx, hipY], [(hx + fx) / 2 + side * 2 * u, (hipY + fy) / 2], [fx, fy]), 5.8 * u, legCol);
    const sandal = O.helmet ? LEATHER : "#5a3b2a";
    p.stroke([[fx - side * 3 * u, fy], [fx + side * 13 * u, fy + 0.5 * u]], 7.5 * u + 3, INK);
    p.stroke([[fx - side * 3 * u, fy], [fx + side * 13 * u, fy + 0.5 * u]], 7.5 * u, sandal);
    if (O.helmet) for (let k = 1; k <= 3; k++) p.stroke([[fx - 4 * u, fy - k * 0.07 * HH], [fx + 4 * u, fy - k * 0.07 * HH - 2 * u]], 2 * u, LEATHER);
  }
  // ---- upper body ----
  p.rot = tilt ? [rad(tilt), cx, hipY] : null;
  const T = { a: (0.4 * W) / 1.06 * (O.stout ? 1.12 : 1), b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.6, egg: O.stout ? 0.17 : 0.12, asym: 0.04 * facing, rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = cx + 3 * u * facing, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const S = (side) => [tcx + side * 0.85 * T.a, chin + 0.12 * HH];
  const arm = (side, pose) => {
    const s = S(side), X = (k) => tcx + side * (T.a * 1.1 + k * u);
    switch (pose) {
      case "spear": return { pts: [s, [X(6), s[1] + 0.42 * HH], [X(10), s[1] + 0.2 * HH]], front: false };
      case "point": return { pts: [s, [X(28), s[1] - 0.02 * HH], [X(62), s[1] - 0.1 * HH]], front: false, finger: true };
      case "up": return { pts: [s, [X(14), s[1] - 0.3 * HH], [X(22), s[1] - 0.75 * HH]], front: false };
      case "wave": return { pts: [s, [X(16), s[1] - 0.2 * HH], [X(30 + 10 * Math.sin(opts.wv || 0)), s[1] - 0.62 * HH]], front: false };
      case "hip": return { pts: [s, [X(22), s[1] + 0.3 * HH], [tcx + side * T.a * 0.95, torsoBot - 0.3 * HH]], front: false };
      case "belly": return { pts: [s, [X(8), s[1] + 0.45 * HH], [tcx + side * 0.25 * T.a, torsoBot - 0.35 * HH]], front: true };
      case "temple": return { pts: [s, [X(26), s[1] + 0.05 * HH], [cx + side * (H.a + 16 * u), hc - 0.1 * HH]], front: false, swirl: true };
      case "lift": return { pts: [s, [X(20), s[1] - 0.25 * HH], [X(4), s[1] - 0.82 * HH]], front: false };
      case "shield": return { pts: [s, [X(4), s[1] + 0.4 * HH], [tcx + side * 0.6 * T.a, torsoBot - 0.1 * HH]], front: true };
      case "cross": return { pts: [s, [X(2), s[1] + 0.38 * HH], [tcx - side * 0.45 * T.a, s[1] + 0.32 * HH]], front: true };
      case "reach": { const lf = (opts.lift || 0) * 0.62 * HH; return { pts: [s, [X(42), s[1] - 0.12 * HH - lf * 0.6], [X(82), s[1] - 0.5 * HH - lf]], front: false }; }
      case "cheek": return { pts: [s, [X(16), s[1] + 0.05 * HH], [cx + side * (H.a + 2 * u), hc + 0.25 * H.b]], front: false };
      case "thumb": return { pts: [s, [X(20), s[1] + 0.12 * HH], [X(44), s[1] - 0.12 * HH]], front: false, thumb: true };
      default: return { pts: [s, [X(4), s[1] + 0.48 * HH], [X(3), chin + 1.04 * HH]], front: false };
    }
  };
  const arms = [arm(-1, L), arm(1, R)]; if (O.silverArm) arms[0].silver = true;
  if (opts.aw !== undefined) { // living arms: elbow + hand drift (gesturing / swinging)
    const A = opts.awA ?? 1;
    arms.forEach((a, i) => { const ph = opts.aw + i * 2.1, k = (i ? 1 : -1);
      a.pts = [a.pts[0], [a.pts[1][0] + k * Math.sin(ph) * 4 * u * A, a.pts[1][1] + Math.cos(ph * 1.3) * 3 * u * A],
        [a.pts[2][0] + k * Math.sin(ph) * 9 * u * A, a.pts[2][1] + Math.cos(ph * 1.1) * 7 * u * A]]; });
  }
  const drawArm = (a) => {
    p.stroke(curve(a.pts[0], a.pts[1], a.pts[2]), (a.silver ? 7.5 : 5.2) * u, a.silver ? '#c9ced6' : armCol);
    const [hx, hy] = a.pts[2];
    p.dot(hx, hy, (a.silver ? 7 : 5.5) * u, a.silver ? '#e4e8ee' : undefined);
    if (a.finger) { const dx = a.pts[2][0] - a.pts[1][0], dy = a.pts[2][1] - a.pts[1][1], l = Math.hypot(dx, dy); p.stroke([[hx, hy], [hx + dx / l * 14 * u, hy + dy / l * 14 * u]], 2.6 * u); }
    if (a.thumb) p.stroke([[hx, hy], [hx + Math.sign(hx - cx) * 6 * u, hy - 12 * u]], 2.6 * u);
  };
  // spear behind
  if (O.spear && R === "spear") {
    const [hx, hy] = arms[1].pts[2], s0 = [hx + 2 * u, sole - 2 * u], s1 = [hx - 3 * u, 70];
    p.band([s0, s1], old ? "#6d5236" : "#8a5a34", 4.2 * u, 1.4 * u, "round");
    const tip = [[s1[0] - 7 * u, s1[1] + 6 * u], [s1[0], s1[1] - 34 * u], [s1[0] + 7 * u, s1[1] + 6 * u], [s1[0], s1[1] + 14 * u]];
    p.poly(tip, old ? "#8b7c6a" : "#c9cfd6", 2 * u);
    if (web) cobweb(p, s1[0] - 2 * u, s1[1] + 60 * u, 70 * u, u);
  }
  for (const a of arms) if (!a.front) drawArm(a);
  // torso
  if (dress) {
    const D = { a: 0.5 * W * 0.98, b: 0.5 * ((sole - 0.35 * HH) - (chin - 0.2 * HH)), nTop: 2.0, nBot: 3.0, egg: 0.35, asym: 0, rot: 0, noise: 0.006, seed: seed + 9 };
    const dp = blobPts(cx, sole - 0.35 * HH - D.b, D);
    p.gradFill(dp, O.dress, mul(O.dress, SH_CLOTH), light); p.inkRing(dp, ow, thick);
  }
  // skirt / pteruges below the torso
  if (!dress) {
    const sk = [[tcx - 0.92 * T.a, torsoBot - 0.2 * HH], [tcx + 0.92 * T.a, torsoBot - 0.2 * HH], [tcx + 1.0 * T.a, torsoBot + 0.3 * HH], [tcx - 1.0 * T.a, torsoBot + 0.3 * HH]];
    p.gradFill(sk, O.tunic, mul(O.tunic, SH_CLOTH), light); p.poly(sk, null, ow * 0.8);
    if (O.armor) for (let i = -3; i <= 3; i++) { const x = tcx + i * 0.27 * T.a, st = [[x - 9 * u, torsoBot - 0.05 * HH], [x + 9 * u, torsoBot - 0.05 * HH], [x + 9 * u, torsoBot + 0.22 * HH], [x - 9 * u, torsoBot + 0.22 * HH]]; p.poly(st, old ? "#5e4632" : LEATHER, 1.6 * u); }
  }
  p.gradFill(tp, O.tunic, mul(O.tunic, SH_CLOTH), light);
  p.clip(tp, () => {
    if (O.armor) {
      const top = chin - 0.1 * HH, bot = torsoBot - 0.25 * HH, n = 5;
      for (let i = 0; i < n; i++) {
        const y0 = top + (bot - top) * i / n, y1 = top + (bot - top) * (i + 1) / n;
        const c = old ? (i % 2 ? "#8d8679" : "#9a9384") : (i % 2 ? "#a7b0ba" : "#bcc4cc");
        p.poly([[tcx - 1.5 * T.a, y0], [tcx + 1.5 * T.a, y0 + 3 * u], [tcx + 1.5 * T.a, y1 + 3 * u], [tcx - 1.5 * T.a, y1]], c, 1.8 * u);
      }
      p.band([[tcx - 1.4 * T.a, torsoBot - 0.2 * HH], [tcx + 1.4 * T.a, torsoBot - 0.2 * HH]], LEATHER, 0.08 * HH, 1.5 * u);
      for (let i = -2; i <= 2; i++) p.dot(tcx + i * 0.3 * T.a, torsoBot - 0.2 * HH, 2.4 * u, BRASS);
      if (old) for (let i = 0; i < 5; i++) p.ell(tcx + Math.sin(i * 1.7) * 0.7 * T.a, top + (bot - top) * ((i * 0.31) % 1), 6 * u, 3 * u, "#8a4b22", 0);
    } else {
      if (!O.suit && !O.coat && O.belt !== false) p.band([[tcx - 1.4 * T.a, torsoBot - 0.24 * HH], [tcx + 1.4 * T.a, torsoBot - 0.24 * HH]], O.belt || (O.apron ? "#5a3b2a" : "#e2c27a"), 0.05 * HH, 1.2 * u);
      if (O.toga) p.band([[tcx - 1.0 * T.a, chin - 0.1 * HH], [tcx + 1.1 * T.a, torsoBot - 0.1 * HH]], O.toga, 0.16 * HH, 1.6 * u);
      if (O.apron) p.poly([[tcx - 0.55 * T.a, torsoBot - 0.2 * HH], [tcx + 0.55 * T.a, torsoBot - 0.2 * HH], [tcx + 0.6 * T.a, torsoBot + 0.2 * HH], [tcx - 0.6 * T.a, torsoBot + 0.2 * HH]], O.apron, 1.6 * u);
      p.stroke([[tcx - 0.2 * T.a, chin + 0.02 * HH], [tcx, chin + 0.16 * HH], [tcx + 0.2 * T.a, chin + 0.02 * HH]], 2 * u);
    }
  });
  if (O.suit || O.tie || O.coat || O.buttons) p.clip(tp, () => {
    const vb = chin + 0.42 * HH;
    if (O.suit) { // shirt V + lapels
      p.poly([[tcx - 0.34 * T.a, chin - 0.05 * HH], [tcx + 0.34 * T.a, chin - 0.05 * HH], [tcx, vb]], O.shirt || "#f4f1ea", 1.8 * u);
      for (const sd of [-1, 1]) p.stroke([[tcx + sd * 0.34 * T.a, chin - 0.02 * HH], [tcx + sd * 0.2 * T.a, chin + 0.2 * HH], [tcx, vb]], 2.2 * u, mul(O.tunic, [0.6, 0.6, 0.7]));
    }
    if (O.coat) for (const sd of [-1, 1]) p.poly([[tcx + sd * 0.12 * T.a, chin - 0.1 * HH], [tcx + sd * 1.6 * T.a, chin - 0.1 * HH], [tcx + sd * 1.6 * T.a, torsoBot + 0.4 * HH], [tcx + sd * 0.22 * T.a, torsoBot + 0.4 * HH]], O.coat, 1.8 * u);
    if (O.tie) { const ty = O.suit ? chin + 0.02 * HH : chin + 0.06 * HH;
      p.poly([[tcx - 5 * u, ty], [tcx + 5 * u, ty], [tcx + 3 * u, ty + 5 * u], [tcx - 3 * u, ty + 5 * u]], O.tie, 1.4 * u);
      p.poly([[tcx - 3 * u, ty + 5 * u], [tcx + 3 * u, ty + 5 * u], [tcx + 7 * u, ty + 0.5 * HH], [tcx, ty + 0.58 * HH], [tcx - 7 * u, ty + 0.5 * HH]], O.tie, 1.4 * u); }
    if (O.buttons || O.suit) for (let i = 0; i < 2; i++) p.dot(tcx + 0.06 * T.a, vb + (0.12 + i * 0.16) * HH, 2.4 * u, O.buttons || mul(O.tunic, [0.5, 0.5, 0.55]));
  });
  p.inkRing(tp, ow, thick);
  if (O.armor) for (const s of [-1, 1]) { // shoulder plates
    const sp = ellPts(tcx + s * 0.72 * T.a, chin + 0.1 * HH, 0.42 * T.a, 0.13 * HH, 180, 360, s * 8, 20);
    p.poly(sp, old ? "#9a9384" : "#c5ccd3", 1.8 * u);
  }
  if (O.moss) {/* reserved */}
  for (const a of arms) if (a.front) drawArm(a);
  // shield in front, held by the left hand
  if (O.shield && L === "shield") {
    const sx = tcx - 0.55 * T.a, sy = torsoBot + 0.05 * HH, sw = 0.36 * W, sh = 0.78 * HH;
    const sp = rrect(sx - sw, sy - sh, sx + sw, sy + sh, 8 * u);
    p.gradFill(sp, "#c0302c", "#7d1d22", light);
    p.clip(sp, () => {
      p.band([[sx - sw, sy], [sx + sw, sy]], BRASS, 6 * u, 1.2 * u);
      p.band([[sx, sy - sh], [sx, sy + sh]], BRASS, 6 * u, 1.2 * u);
      for (const s of [-1, 1]) { p.stroke([[sx + s * 12 * u, sy - 14 * u], [sx + s * 34 * u, sy - 46 * u], [sx + s * 22 * u, sy - 44 * u], [sx + s * 46 * u, sy - 74 * u]], 3.5 * u, BRASS); p.stroke([[sx + s * 12 * u, sy + 14 * u], [sx + s * 34 * u, sy + 46 * u], [sx + s * 22 * u, sy + 44 * u], [sx + s * 46 * u, sy + 74 * u]], 3.5 * u, BRASS); }
      p.stroke(ellPts(sx - sw * 0.5, sy - sh * 0.7, sw * 0.3, sh * 0.1, 200, 320, 0, 10), 3 * u, "#ffffff44");
    });
    p.ell(sx, sy, 13 * u, 13 * u, "#e6c068", 2.2 * u);
    p.inkRing(sp, ow, thick);
  }
  // ---- head ----
  const [cpx, cpy] = rotAbout([cx, chin], rad(tilt), [cx, hipY]);
  const Ah = tilt + headTilt;
  p.rot = Ah ? [rad(Ah), cx, chin, cpx - cx, cpy - chin] : null;
  if (helmet) galea(p, H, cx, hc, light, thick, ow, old, u);
  const hp = blobPts(cx, hc, H);
  if (O.hair && !helmet) { const hb = blobPts(cx, hc - 0.03 * HH, { ...H, a: H.a * 1.04, b: H.b * 1.05 }); p.poly(hb, O.hair, 0); }
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);
  if (helmet) {
    const bandY = hc - H.b * 0.42, bp = ellPts(cx, bandY, H.a * 1.05, H.b * 0.66, 180, 360, 0, 48);
    p.shadedFill(bp, old ? "#8f8a7e" : STEEL, mul(old ? "#8f8a7e" : STEEL, [0.62, 0.64, 0.72]), light, H.a, 0.4);
    p.clip(bp, () => { p.stroke(ellPts(cx - 20 * u, bandY - 0.3 * H.b, 0.25 * H.a, 0.18 * H.b, 200, 300, 0, 16), 5 * u, "#ffffff66");
      if (old) for (let i = 0; i < 9; i++) p.ell(cx + Math.sin(i * 2.3) * 0.8 * H.a, bandY - (0.08 + 0.5 * ((i * 0.37) % 1)) * H.b, (4 + (i % 3) * 2) * u, (2.5 + (i % 2)) * u, "#8a4b22", 0); });
    p.poly(bp, null, ow * 0.9);
    p.band([[cx - H.a * 1.05, bandY], [cx + H.a * 1.05, bandY]], old ? "#a88a4a" : BRASS, 7 * u, 1.8 * u, "round");
    p.poly(rrect(cx - 4 * u, bandY - 0.55 * H.b, cx + 4 * u, bandY - 3 * u, 2 * u), old ? "#a88a4a" : BRASS, 1.5 * u);
    cheeks(p, H, cx, hc, light, ow, old, u);
  } else if (O.cap) hatOn(p, { hat: "cap", cap: O.cap, jacket: O.tunic }, hp, H, cx, hc, light, seed, facing, false);
  else if (O.hair) hatOn(p, { hat: "hair", hair: O.hair, jacket: O.tunic }, hp, H, cx, hc, light, seed, facing, false);
  else if (O.helmet && nohelmet) { // bald old head with white side tufts
    for (const s of [-1, 1]) p.ell(cx + s * 0.9 * H.a, hc - 0.1 * H.b, 0.22 * H.a, 0.3 * H.b, "#f4f1ea", 3 * u);
  }
  if (O.beard) {
    const bd = blobPts(cx + 6 * u * facing, hc + 0.85 * H.b, { a: 0.62 * H.a, b: 0.75 * H.b, nTop: 2.4, nBot: 1.6, egg: -0.35, asym: 0, rot: 0, noise: 0.02, seed: seed + 4 });
    p.shadedFill(bd, O.beard, mul(O.beard, [0.86, 0.86, 0.92]), light, 0.6 * H.a, 0.3);
    p.clip(bd, () => { for (let i = -3; i <= 3; i++) p.stroke([[cx + i * 9 * u, hc + 0.45 * H.b], [cx + i * 7 * u, hc + 1.35 * H.b]], 1.2 * u, "#c9c4bb"); });
    p.inkRing(bd, ow * 0.8, thick);
  }
  faceFront(p, cx, hc, W, opts.mouth && FACE[expr] ? { ...FACE[expr], mouth: opts.mouth } : expr, facing, look, lid, helmet, skin, O.beard ? O.beard : O.moustache, !!O.stout);
  if (O.brows) for (const s of [-1, 1]) p.ell(cx + 7 * u * facing + s * 14 * u, hc - 20 * u, 11 * u, 5 * u, O.brows, 2 * u);
  if (O.longStache) { const fx = cx + 8 * u * facing; for (const sd of [-1, 1]) p.stroke([[fx + sd * 4 * u, hc + 15 * u], [fx + sd * 20 * u, hc + 16 * u], [fx + sd * 32 * u, hc + 26 * u], [fx + sd * 36 * u, hc + 44 * u]], 7 * u, O.longStache); }
  if (O.glasses) { const fx = cx + 7 * u * facing; for (const sd of [-1, 1]) p.ell(fx + sd * 13 * u, hc, 10 * u, 9 * u, null, 2.6 * u); p.stroke([[fx - 3 * u, hc - u], [fx + 3 * u, hc - u]], 2.4 * u); }
  if (O.hat && !helmet) headwear(p, O, H, cx, hc, light, u, ow);
  if (O.beard) { // re-draw the mouth over the beard for open mouths
    if (expr === "shock" || expr === "snore") p.ell(cx + 8 * u * facing, hc + 22 * u, 6 * u, 7 * u, "#5a1e28", 2 * u);
  }
  p.rot = null;
  if (arms.some((a) => a.swirl)) { // cuckoo swirl next to the temple
    const a = arms.find((x) => x.swirl), [hx, hy] = a.pts[2], ph = opts.swirl || 0, pts = [];
    for (let i = 0; i < 40; i++) { const t = i / 40 * Math.PI * 4 + ph, r = (4 + i * 0.7) * u; pts.push([hx + Math.cos(t) * r, hy - 40 * u + Math.sin(t) * r]); }
    p.stroke(pts, 3 * u, "#ffffff"); p.stroke(pts, 1.4 * u, INK);
  }
};

/** hats drawn on top of the head (inside the head rotation) */
const headwear = (p, O, H, cx, hc, light, u, ow) => {
  const top = hc - H.b, c = O.hatCol;
  switch (O.hat) {
    case "turban": { const col = c || "#f6f1e4", top2 = top + 0.35 * H.b;
      p.ell(cx, top2 - 0.55 * H.b, 0.95 * H.a, 0.85 * H.b, col, ow * 0.8);
      for (let i = 0; i < 4; i++) p.stroke(ellPts(cx, top2 - 0.55 * H.b + (i - 1.5) * 0.28 * H.b, 0.9 * H.a, 0.2 * H.b, 200, 340, 0, 16), 2.4 * u, mul(col, [0.78, 0.76, 0.72]));
      p.ell(cx, top2 - 1.35 * H.b, 0.34 * H.a, 0.3 * H.b, O.turbanTop || "#c0353a", ow * 0.7);
      if (O.jewel) { p.dot(cx, top2 - 0.75 * H.b, 7 * u, "#2f9a5a"); p.stroke([[cx, top2 - 0.8 * H.b], [cx + 0.1 * H.a, top2 - 1.6 * H.b]], 4 * u, "#f4f1ea"); } break; }
    case "kavukB": { const col = "#f6f1e4"; // Barbaros: big round white turban wrapped around a red cap
      p.ell(cx, top - 0.75 * H.b, 0.48 * H.a, 0.62 * H.b, "#a8322f", ow * 0.7);
      p.ell(cx, top - 0.38 * H.b, 1.05 * H.a, 0.62 * H.b, col, ow * 0.8);
      for (let i = 0; i < 4; i++) p.stroke(ellPts(cx, top - 0.38 * H.b + (i - 1.5) * 0.24 * H.b, 1.0 * H.a, 0.16 * H.b, 200, 340, 0, 16), 2.4 * u, "#c8c0ae");
      p.dot(cx, top - 0.6 * H.b, 7 * u, "#d9a845"); break; }
    case "kallavi": { const top0 = hc - H.b; const col = "#f8f4ea", top = top0 + 0.2 * H.b; // Kanuni: tall onion-shaped turban with a gold diagonal band and a feather
      p.poly([[cx - 0.85 * H.a, top + 0.25 * H.b], [cx - 1.0 * H.a, top - 0.6 * H.b], [cx - 0.6 * H.a, top - 1.6 * H.b], [cx, top - 1.95 * H.b], [cx + 0.6 * H.a, top - 1.6 * H.b], [cx + 1.0 * H.a, top - 0.6 * H.b], [cx + 0.85 * H.a, top + 0.25 * H.b]], col, ow * 0.8);
      p.stroke([[cx - 0.9 * H.a, top - 0.1 * H.b], [cx + 0.85 * H.a, top - 1.3 * H.b]], 9 * u, "#d9a845");
      p.dot(cx + 0.15 * H.a, top - 0.9 * H.b, 8 * u, "#c0303a"); p.stroke([[cx + 0.15 * H.a, top - 1.0 * H.b], [cx + 0.35 * H.a, top - 2.3 * H.b]], 6 * u, "#2a2430"); break; }
    case "takke": { const col = c || "#a8322f"; p.ell(cx, top + 0.25 * H.b, 0.78 * H.a, 0.6 * H.b, col, ow * 0.8, 180, 360);
      p.band([[cx - 0.8 * H.a, top + 0.24 * H.b], [cx + 0.8 * H.a, top + 0.24 * H.b]], "#f4f1ea", 8 * u, 1.2 * u); break; }
    case "bere": { const col = c || "#1e1e24"; p.ell(cx + 0.15 * H.a, top + 0.05 * H.b, 1.05 * H.a, 0.4 * H.b, col, ow * 0.8); p.band([[cx - 0.75 * H.a, top + 0.28 * H.b], [cx + 0.75 * H.a, top + 0.28 * H.b]], mul(col, [1.4, 1.4, 1.4]), 7 * u, 1.2 * u); break; }
    case "tiara": { const col = "#f4f1ea"; // papal tiara: white beehive with three gold crowns
      p.poly([[cx - 0.6 * H.a, top + 0.3 * H.b], [cx - 0.55 * H.a, top - 0.9 * H.b], [cx - 0.3 * H.a, top - 1.55 * H.b], [cx, top - 1.7 * H.b], [cx + 0.3 * H.a, top - 1.55 * H.b], [cx + 0.55 * H.a, top - 0.9 * H.b], [cx + 0.6 * H.a, top + 0.3 * H.b]], col, ow * 0.8);
      for (const y of [0.15, -0.45, -1.05]) p.band([[cx - 0.62 * H.a, top + y * H.b], [cx + 0.62 * H.a, top + y * H.b]], "#d9a845", 10 * u, 1.2 * u);
      p.dot(cx, top - 1.82 * H.b, 7 * u, "#d9a845"); break; }
    case "morion": { const col = c || "#aeb6bf"; // Spanish morion: dome, crest and up-turned brim
      p.ell(cx, top + 0.15 * H.b, 0.75 * H.a, 0.75 * H.b, col, ow * 0.8, 180, 360);
      p.poly([[cx - 0.45 * H.a, top - 0.35 * H.b], [cx, top - 1.05 * H.b], [cx + 0.45 * H.a, top - 0.35 * H.b]], col, ow * 0.7);
      p.poly([[cx - 1.25 * H.a, top - 0.15 * H.b], [cx - 0.7 * H.a, top + 0.25 * H.b], [cx + 0.7 * H.a, top + 0.25 * H.b], [cx + 1.25 * H.a, top - 0.15 * H.b], [cx + 0.8 * H.a, top + 0.4 * H.b], [cx - 0.8 * H.a, top + 0.4 * H.b]], col, ow * 0.8); break; }
    case "bork": { const col = c || "#f6f1e4";
      p.poly([[cx - 0.62 * H.a, top + 0.32 * H.b], [cx - 0.5 * H.a, top - 0.95 * H.b], [cx + 0.15 * H.a, top - 1.05 * H.b], [cx + 0.62 * H.a, top + 0.32 * H.b]], col, ow * 0.8);
      p.poly([[cx + 0.1 * H.a, top - 0.95 * H.b], [cx + 0.9 * H.a, top - 0.5 * H.b], [cx + 1.15 * H.a, top + 0.35 * H.b], [cx + 0.7 * H.a, top + 0.3 * H.b], [cx + 0.3 * H.a, top - 0.55 * H.b]], col, ow * 0.7);
      p.band([[cx - 0.64 * H.a, top + 0.22 * H.b], [cx + 0.64 * H.a, top + 0.22 * H.b]], "#d9a845", 9 * u, 1.2 * u); p.dot(cx, top - 0.05 * H.b, 6 * u, "#d9a845"); break; }
    case "selcuk": { const col = c || "#a8322f", fur = "#5a3a24"; // Seljuk sultan: tall pointed cap with a fur rim and a plume
      p.poly([[cx - 0.66 * H.a, top + 0.05 * H.b], [cx - 0.3 * H.a, top - 1.25 * H.b], [cx, top - 1.55 * H.b], [cx + 0.3 * H.a, top - 1.25 * H.b], [cx + 0.66 * H.a, top + 0.05 * H.b]], col, ow * 0.8);
      p.band([[cx - 0.8 * H.a, top + 0.08 * H.b], [cx + 0.8 * H.a, top + 0.08 * H.b]], fur, 24 * u, 2 * u);
      p.dot(cx, top - 0.35 * H.b, 8 * u, "#d9a845"); p.stroke([[cx, top - 1.4 * H.b], [cx + 0.35 * H.a, top - 1.95 * H.b]], 5 * u, "#f4f1ea"); break; }
    case "sivri": { const col = c || "#aeb6bf"; // conical steel helmet with mail at the back
      p.poly([[cx - 0.82 * H.a, top + 0.32 * H.b], [cx, top - 1.2 * H.b], [cx + 0.82 * H.a, top + 0.32 * H.b]], col, ow * 0.8);
      p.band([[cx - 0.84 * H.a, top + 0.26 * H.b], [cx + 0.84 * H.a, top + 0.26 * H.b]], "#d9a845", 9 * u, 1.2 * u); p.dot(cx, top - 1.22 * H.b, 5 * u, "#d9a845"); break; }
    case "kalpak": { const col = c || "#6a4a32";
      p.poly(rrect(cx - 0.7 * H.a, top - 0.75 * H.b, cx + 0.7 * H.a, top + 0.3 * H.b, 10 * u), col, ow * 0.8);
      for (let i = -2; i <= 2; i++) p.stroke([[cx + i * 0.25 * H.a, top - 0.6 * H.b], [cx + i * 0.25 * H.a + 3 * u, top + 0.2 * H.b]], 2.2 * u, mul(col, [0.75, 0.75, 0.75])); break; }
    case "stemma": { const col = c || "#e8b83a", y0 = top + 0.3 * H.b; // Byzantine crown: domed band with hanging pearl strings
      p.ell(cx, top - 0.1 * H.b, 0.62 * H.a, 0.55 * H.b, "#6a2a8a", ow * 0.7, 180, 360);
      p.poly(rrect(cx - 0.72 * H.a, top - 0.2 * H.b, cx + 0.72 * H.a, y0, 4 * u), col, ow * 0.8);
      p.stroke([[cx, top - 0.65 * H.b], [cx, top - 0.95 * H.b]], 5 * u, col); p.stroke([[cx - 0.12 * H.a, top - 0.85 * H.b], [cx + 0.12 * H.a, top - 0.85 * H.b]], 5 * u, col);
      for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) p.dot(cx + sd * 0.76 * H.a, y0 + (i + 0.5) * 0.18 * H.b, 4.5 * u, "#f4f1ea");
      for (let i = -1; i <= 1; i++) p.dot(cx + i * 0.4 * H.a, top + 0.05 * H.b, 5 * u, i ? "#3f6ad0" : "#d0303a"); break; }
    case "kask": { const col = c || "#aeb6bf"; p.ell(cx, top + 0.3 * H.b, 0.9 * H.a, 0.8 * H.b, col, ow * 0.8, 180, 360); p.ell(cx, top + 0.32 * H.b, 1.0 * H.a, 0.12 * H.b, col, ow * 0.8);
      p.stroke([[cx, top - 0.48 * H.b], [cx, top - 0.85 * H.b]], 5 * u); p.ell(cx, top - 0.9 * H.b, 0.12 * H.a, 0.1 * H.b, O.plume || "#c0353a", ow * 0.5); break; }
    case "tophat": { const col = c || "#2a2430"; p.poly(rrect(cx - 0.62 * H.a, top - 0.95 * H.b, cx + 0.62 * H.a, top + 0.28 * H.b, 4 * u), col, ow * 0.8);
      p.band([[cx - 0.62 * H.a, top + 0.12 * H.b], [cx + 0.62 * H.a, top + 0.12 * H.b]], "#8a2a2a", 6 * u, 1.2 * u); p.ell(cx, top + 0.3 * H.b, 1.05 * H.a, 0.14 * H.b, col, ow * 0.8); break; }
    case "bowler": { const col = c || "#3a2e28"; p.ell(cx, top + 0.25 * H.b, 0.75 * H.a, 0.62 * H.b, col, ow * 0.8, 180, 360); p.ell(cx, top + 0.28 * H.b, 1.0 * H.a, 0.12 * H.b, col, ow * 0.8); break; }
    case "crown": { const col = c || "#e8b83a", y0 = top + 0.32 * H.b, y1 = top - 0.55 * H.b, pts = [[cx - 0.7 * H.a, y0]];
      for (let i = 0; i <= 4; i++) { const x = cx - 0.7 * H.a + i * 0.35 * H.a; pts.push([x, i % 2 ? y1 + 0.3 * H.b : y1]); } pts.push([cx + 0.7 * H.a, y0]);
      p.poly(pts, col, ow * 0.8); for (let i = -1; i <= 1; i++) p.dot(cx + i * 0.35 * H.a, y0 - 0.15 * H.b, 4 * u, i ? "#3f6ad0" : "#d0303a"); break; }
    case "chef": { const col = c || "#ffffff"; p.poly(rrect(cx - 0.6 * H.a, top - 0.35 * H.b, cx + 0.6 * H.a, top + 0.3 * H.b, 3 * u), col, ow * 0.8);
      for (const [dx, dy, r] of [[-0.45, -0.55, 0.42], [0.45, -0.55, 0.42], [0, -0.85, 0.5]]) p.ell(cx + dx * H.a, top + dy * H.b, r * H.a, r * 0.8 * H.b, col, ow * 0.8); break; }
    case "tricorn": { const col = c || "#2a2430"; p.poly([[cx - 1.05 * H.a, top + 0.15 * H.b], [cx, top - 0.75 * H.b], [cx + 1.05 * H.a, top + 0.15 * H.b], [cx, top + 0.35 * H.b]], col, ow * 0.8);
      p.stroke([[cx - 0.9 * H.a, top + 0.15 * H.b], [cx, top + 0.3 * H.b], [cx + 0.9 * H.a, top + 0.15 * H.b]], 3 * u, "#d9a441"); break; }
    case "hardhat": { const col = c || "#f2c230"; p.ell(cx, top + 0.3 * H.b, 0.85 * H.a, 0.72 * H.b, col, ow * 0.8, 180, 360); p.ell(cx, top + 0.32 * H.b, 1.05 * H.a, 0.1 * H.b, col, ow * 0.8); break; }
    case "cowboy": { const col = c || "#9a6a3a"; p.ell(cx, top + 0.3 * H.b, 1.35 * H.a, 0.2 * H.b, col, ow * 0.8); p.poly(rrect(cx - 0.6 * H.a, top - 0.55 * H.b, cx + 0.6 * H.a, top + 0.3 * H.b, 10 * u), col, ow * 0.8);
      p.band([[cx - 0.6 * H.a, top + 0.15 * H.b], [cx + 0.6 * H.a, top + 0.15 * H.b]], "#3a2618", 5 * u, 1 * u); break; }
    case "sailor": { const col = c || "#ffffff"; p.ell(cx, top + 0.25 * H.b, 0.85 * H.a, 0.42 * H.b, col, ow * 0.8, 180, 360); p.band([[cx - 0.85 * H.a, top + 0.25 * H.b], [cx + 0.85 * H.a, top + 0.25 * H.b]], "#2d4a7a", 7 * u, 1.2 * u); break; }
    case "beanie": { const col = c || "#e2453c"; p.ell(cx, top + 0.38 * H.b, 0.95 * H.a, 0.78 * H.b, col, ow * 0.8, 180, 360); p.band([[cx - 0.95 * H.a, top + 0.36 * H.b], [cx + 0.95 * H.a, top + 0.36 * H.b]], mul(col, [0.75, 0.75, 0.8]), 10 * u, 1.2 * u); p.ell(cx, top - 0.42 * H.b, 0.16 * H.a, 0.14 * H.b, "#f4f1ea", ow * 0.6); break; }
    case "subay": { const col = c || "#1e2a44", vis = "#14141a"; // peaked naval/army officer cap: crown, band, visor, badge
      p.ell(cx, top + 0.02 * H.b, 1.0 * H.a, 0.42 * H.b, col, ow * 0.8);
      p.poly(rrect(cx - 0.8 * H.a, top + 0.05 * H.b, cx + 0.8 * H.a, top + 0.36 * H.b, 3 * u), O.capBand || "#14141a", ow * 0.7);
      p.ell(cx, top + 0.4 * H.b, 0.85 * H.a, 0.13 * H.b, vis, ow * 0.6, 0, 180);
      p.dot(cx, top + 0.12 * H.b, 7 * u, "#d9a845"); break; }
    case "kabalak": { const col = c || "#b8a878"; // Ottoman WWI wrapped cloth helmet
      p.ell(cx, top - 0.05 * H.b, 0.95 * H.a, 0.62 * H.b, col, ow * 0.8);
      for (let i = 0; i < 4; i++) p.stroke(ellPts(cx, top - 0.05 * H.b + (i - 1.5) * 0.22 * H.b, 0.9 * H.a, 0.18 * H.b, 200, 340, 0, 16), 2.4 * u, mul(col, [0.8, 0.78, 0.72]));
      p.stroke(ellPts(cx, top + 0.2 * H.b, 0.92 * H.a, 0.3 * H.b, 190, 350, 0, 16), 3 * u, mul(col, [0.7, 0.68, 0.62])); break; }
    case "fes": { const col = c || "#b8282b"; // fez with a black tassel
      p.poly([[cx - 0.58 * H.a, top + 0.3 * H.b], [cx - 0.45 * H.a, top - 0.7 * H.b], [cx + 0.45 * H.a, top - 0.7 * H.b], [cx + 0.58 * H.a, top + 0.3 * H.b]], col, ow * 0.8);
      p.stroke([[cx, top - 0.7 * H.b], [cx + 0.55 * H.a, top - 0.35 * H.b], [cx + 0.6 * H.a, top + 0.05 * H.b]], 5 * u, "#1e1714"); break; }
    case "pompon": { const col = c || "#f4f1ea"; // French sailor cap with a red pompom
      p.ell(cx, top + 0.25 * H.b, 0.9 * H.a, 0.3 * H.b, col, ow * 0.8);
      p.band([[cx - 0.8 * H.a, top + 0.33 * H.b], [cx + 0.8 * H.a, top + 0.33 * H.b]], "#1e2a5a", 7 * u, 1.2 * u);
      p.dot(cx, top + 0.0 * H.b, 13 * u, "#d0303a"); break; }
  }
};
/** generic alias: works for every outfit, not only Roman ones */
export const personFront = (p, key, opts = {}) => romanFront(p, key, opts);

/** loose helmet prop card (lifted off the old soldier) */
export const helmetCard = (p) => {
  const H = headBlob(3, 118, 0), u = 2 * H.a / 100, hc = 560, light = rad(-120), thick = thickAngle(light), ow = 5 * u;
  galea(p, H, 300, hc, light, thick, ow, true, u);
  const bandY = hc - H.b * 0.42, bp = ellPts(300, bandY, H.a * 1.05, H.b * 0.66, 180, 360, 0, 48);
  // dark inside visible from below
  p.ell(300, bandY, H.a * 1.05, 0.12 * H.b, "#2a221e", 0);
  p.shadedFill(bp, "#8f8a7e", mul("#8f8a7e", [0.62, 0.64, 0.72]), light, H.a, 0.4);
  p.clip(bp, () => { for (let i = 0; i < 9; i++) p.ell(300 + Math.sin(i * 2.3) * 0.8 * H.a, bandY - (0.08 + 0.5 * ((i * 0.37) % 1)) * H.b, (4 + (i % 3) * 2) * u, (2.5 + (i % 2)) * u, "#8a4b22", 0); });
  p.poly(bp, null, ow * 0.9);
  p.band([[300 - H.a * 1.05, bandY], [300 + H.a * 1.05, bandY]], "#a88a4a", 7 * u, 1.8 * u, "round");
  cheeks(p, H, 300, hc, light, ow, true, u);
};

/** ZZZ for the sleeping guard */
export const fxZ = (p, t) => {
  const g = p.g; g.save(); g.font = "900 120px Arial Black, Arial"; g.lineJoin = "round";
  for (let i = 0; i < 3; i++) {
    const k = (t + i / 3) % 1, x = 220 + i * 70 + Math.sin(k * 6) * 20, y = 700 - k * 500, s = 0.5 + k * 0.7;
    g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = Math.min(1, (1 - k) * 2.5);
    g.lineWidth = 16; g.strokeStyle = INK; g.strokeText("Z", 0, 0); g.fillStyle = "#ffffff"; g.fillText("Z", 0, 0); g.restore();
  }
  g.restore();
};
/** falling leaf */
export const fxLeaf = (p, col) => { p.poly([[300, 380], [420, 470], [300, 620], [180, 470]], col, 14); p.stroke([[300, 400], [300, 600]], 8); };
/** dust cloud puff (k 0..1 growth) */
export const fxDust = (p, k, col = "#e8dcc4") => {
  const g = p.g; g.save(); g.globalAlpha = Math.max(0, 1 - k * k);
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, r = 90 + 150 * k; p.ell(300 + Math.cos(a) * r, 520 + Math.sin(a) * r * 0.6, 120 + 60 * k, 100 + 50 * k, col, 12); }
  p.ell(300, 520, 170 + 110 * k, 140 + 80 * k, col, 0);
  g.restore();
};
export const fxDrip = (p) => p.ell(300, 500, 40, 64, "#9fd4ff", 10);
export const fxWood = (p, seed) => { p.poly([[200, 420], [400, 400], [420, 560], [230, 600]], "#5b3d22", 14); p.stroke([[240, 450], [380, 440]], 6, "#3a2614"); p.ell(330, 520, 26, 18, "#4d7a32", 0); };

export const headCenter = (seed = 3) => { const H = headBlob(seed, 118, 0), HH = 2 * H.b; return 975 - 1.38 * HH - 1.08 * HH - H.b; };

/** Emu (our own cartoon design), side view facing right. o: ph 0..1 run cycle, run 0..1, peck 0..1, expr calm|smug|wide, hat (slouch hat on head), seed */
export const emuCard = (p, o = {}) => {
  const { ph = 0, run = 0, peck = 0, expr = "calm", hat = false, seed = 1 } = o, TAU = Math.PI * 2, r = (k) => Math.sin(seed * 12.9898 + k * 78.233) * 0.5 + 0.5;
  const bob = -Math.abs(Math.sin(ph * TAU)) * 26 * run, lean = run * 0.18;
  const bx = 250, by = 590 + bob, BODY = "#5b4430", DARK = "#3e2e22", LEG = "#8c7a62", NECK = "#7b879d";
  // legs (bird legs: thigh hidden in body, visible shank bends backwards)
  for (const side of [1, 0]) {
    const a = ph * TAU + side * Math.PI, hip = [bx + (side ? 18 : -12), by + 90];
    let foot, knee;
    if (run > 0.01) { foot = [bx + Math.sin(a) * 150 * run + 10, 975 - Math.max(0, Math.cos(a)) * 110 * run]; }
    else foot = [bx + (side ? 40 : -30), 975];
    knee = [(hip[0] + foot[0]) / 2 - 50 - 30 * run, (hip[1] + foot[1]) / 2 - 10];
    const col = side ? LEG : mul(LEG, [0.8, 0.8, 0.8]);
    p.line([hip, knee, foot], col, 26);
    for (const t of [-1, 0, 1]) p.line([foot, [foot[0] + 46 + t * 6, foot[1] + t * 12 - 4]], col, 12);
  }
  // shaggy body
  const pts = [], n = 46;
  for (let i = 0; i < n; i++) { const t = i / n * TAU, j = i % 2 ? 1 : 0.9 + 0.06 * r(i); pts.push([bx + Math.cos(t) * 205 * j, by + Math.sin(t) * 128 * j - Math.cos(t) * lean * 120]); }
  p.poly(pts, BODY, 13);
  for (let i = 0; i < 9; i++) { const x = bx - 140 + i * 32, y = by - 40 + (i % 3) * 30 - (x - bx) * lean * 0.6; p.stroke([[x, y], [x - 26, y + 50]], 7, DARK); }
  // neck + head
  const base = [bx + 150, by - 50 + (lean * 40)];
  let hx = 440 + run * 50, hy = 250 + run * 110;
  hx += (440 - hx) * peck; hy += (880 - hy) * peck;
  const mid = [(base[0] + hx) / 2 + 30 - peck * 40, (base[1] + hy) / 2 + 10];
  p.line([base, mid, [hx - 6, hy + 26]], NECK, 40);
  p.stroke([[base[0] - 5, base[1] - 10], [mid[0] - 8, mid[1]]], 6, mul(NECK, [0.7, 0.7, 0.8]));
  p.ell(hx, hy, 56, 46, "#8793aa", 12);
  p.ell(hx - 20, hy - 36, 34, 15, DARK, 0);
  // beak
  p.poly([[hx + 40, hy - 6], [hx + 104, hy + 10], [hx + 40, hy + 22]], "#3a3230", 9);
  p.stroke([[hx + 44, hy + 9], [hx + 94, hy + 10]], 4, "#1c1418");
  // eye
  const wide = expr === "wide" ? 1.35 : 1;
  p.ell(hx + 12, hy - 8, 22 * wide, 25 * wide, "#ffffff", 6);
  p.dot(hx + 18, hy - 5, 10);
  if (expr === "smug") { p.poly([[hx - 10, hy - 22], [hx + 30, hy - 18], [hx + 30, hy - 8], [hx - 10, hy - 12]], "#8793aa", 0); p.stroke([[hx - 12, hy - 14], [hx + 32, hy - 9]], 6); }
  if (expr === "angry") p.stroke([[hx - 8, hy - 32], [hx + 30, hy - 20]], 7);
  if (hat) { const c = "#7a6a44"; p.ell(hx, hy - 30, 78, 16, c, 9); p.poly([[hx - 38, hy - 30], [hx - 30, hy - 74], [hx + 30, hy - 74], [hx + 38, hy - 30]], c, 9); p.stroke([[hx - 36, hy - 40], [hx + 36, hy - 40]], 9, "#4a3a28"); }
};

// ---------------- Fetih extras (our own simple designs) ----------------
const legs4 = (p, xs, y0, ph, col, w = 26) => xs.forEach((x, i) => { const s = Math.sin(ph * Math.PI * 2 + i * 1.7) * 22; p.line([[x, y0], [x + s, 880], [x + s * 0.6, 965]], col, w); p.ell(x + s * 0.6, 966, 18, 9, "#2a1e18", 6); });
/** ox (side view, facing right). o: ph walk phase, seed */
export const oxCard = (p, o = {}) => {
  const { ph = 0, seed = 1 } = o, col = ["#8a5a3a", "#6e4a32", "#a07050"][seed % 3];
  legs4(p, [170, 220, 390, 440], 720, ph, col, 34);
  p.ell(300, 680, 200, 110, col, 14);
  p.ell(300, 720, 140, 50, shade(col, 1.15), 0);
  p.line([[110, 640], [70, 760]], col, 14);
  p.ell(510, 640, 70, 60, col, 14); p.ell(560, 670, 42, 34, "#e8c8a8", 10);
  p.line([[480, 590], [440, 540], [450, 520]], "#f4ecd8", 14); p.line([[530, 590], [570, 540], [580, 520]], "#f4ecd8", 14);
  p.dot(515, 625, 9); p.dot(570, 668, 5);
  p.stroke([[300, 575], [320, 470], [560, 470]], 6, "#5a4630"); // yoke rope
};
/** horse (side view, facing right). o: ph, col, walk 0/1 */
export const horseCard = (p, o = {}) => {
  const { ph = 0, col = "#f4f1ea", walk = 1 } = o;
  legs4(p, [180, 225, 390, 430], 700, walk ? ph : 0, col, 26);
  p.line([[120, 620], [70, 700], [80, 800]], "#d8d0c0", 26);
  p.ell(300, 660, 180, 90, col, 14);
  p.poly([[420, 640], [470, 470], [540, 450], [560, 500], [500, 560], [470, 680]], col, 14);
  p.poly([[500, 440], [600, 480], [600, 530], [520, 520]], col, 14);
  p.line([[460, 470], [430, 560], [430, 640]], "#d8d0c0", 22);
  p.dot(545, 475, 8);
  p.poly([[230, 590], [360, 590], [350, 640], [240, 640]], "#c0353a", 10); // saddle cloth
  p.stroke([[300, 640], [300, 740]], 6, "#d9a845");
};
/** moon with eclipse k 0..1 */
export const fxMoon = (p, k) => { p.ell(300, 400, 170, 170, "#fff4c8", 0); p.ell(300, 400, 150, 150, "#fff1b8", 8, 0, 360); p.ell(300 + 330 * (1 - k), 400, 156, 156, "#3a2a3a", 0); };
/** rain streaks */
export const fxRain = (p, t) => { for (let i = 0; i < 40; i++) { const x = (i * 97 + t * 900) % 620 - 10, y = (i * 173 + t * 2600) % 1100 - 80; p.stroke([[x, y], [x - 18, y + 70]], 5, "#c8dcf0"); } };
/** torch / camp fire flame */
export const fxFire = (p, t, big = 0) => {
  const w = 1 + big, j = Math.sin(t * 9) * 14;
  p.poly([[300 - 110 * w, 960], [300 + j, 960 - 380 * w], [300 + 110 * w, 960]], "#ff8a2a", 0);
  p.poly([[300 - 60 * w, 960], [300 - j, 960 - 240 * w], [300 + 60 * w, 960]], "#ffd25a", 0);
};
/** flag on a pole. o: col, wave phase */
export const flagCard = (p, o = {}) => {
  const { col = "#c0353a", ph = 0 } = o, y0 = 120, pts = [];
  for (let i = 0; i <= 6; i++) pts.push([310 + i * 45, y0 + Math.sin(ph + i * 0.8) * 16]);
  for (let i = 6; i >= 0; i--) pts.push([310 + i * 45, y0 + 200 + Math.sin(ph + i * 0.8) * 16]);
  p.poly(pts, col, 12); p.ell(420, y0 + 100, 34, 34, "#f4ecd8", 0); p.ell(436, y0 + 100, 30, 30, col, 0);
  p.line([[300, 90], [300, 975]], "#6a4a2a", 18);
};
/** icon (painted panel) */
export const iconCard = (p) => { p.poly([[200, 300], [400, 300], [400, 560], [200, 560]], "#d9a845", 14); p.poly([[230, 330], [370, 330], [370, 530], [230, 530]], "#6a2a8a", 8); p.ell(300, 400, 40, 40, "#f5c9a0", 6); p.ell(300, 400, 64, 64, null, 8); };
/** gunpowder barrel */
export const barrelCard = (p) => { p.ell(300, 700, 130, 170, "#7a5a3a", 14); p.stroke([[175, 620], [425, 620]], 10); p.stroke([[175, 780], [425, 780]], 10); p.ell(300, 540, 80, 22, "#5a4030", 8); };

/** mounted rider: side-view horse + the rider's front card sitting on it. o: who, ph, col, gallop, bow, pose opts */
export const riderCard = (p, o = {}) => {
  const { who = "selcuklu", ph = 0, col = "#8a5a3a", walk = 1, bow = false, ...po } = o;
  horseCard(p, { ph, col, walk });
  const g = p.g; g.save(); g.beginPath(); g.rect(0, 0, 600, 612); g.clip(); g.translate(114, 197); g.scale(0.62, 0.62);
  personFront(p, who, { L: bow ? "point" : "up", R: "hang", ...po }); g.restore();
  const OO = typeof who === "string" ? OUTFITS[who] : who; p.line([[296, 600], [306, 690], [334, 702]], OO.tunic, 22); p.ell(338, 704, 18, 9, "#2a1e18", 6);
  if (bow) { p.stroke(ellPts(170, 560, 40, 95, 110, 250, 0, 16), 7, "#6a3a1e"); p.stroke([[156, 471], [156, 649]], 2, "#f4f1ea"); }
};

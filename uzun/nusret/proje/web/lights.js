// Light / time-of-day presets. story.js picks one per shot (S.light) and may tweak fields in lightFor().
// Fields: az/el = sun (or moon) direction in degrees; sky/ground/hemi = hemisphere fill; sun/sunI = key light;
// fog/fogNear/fogFar (fog colour = horizon colour); skyTop/skyHor/sunDisc/sunSize/stars = sky dome;
// sat/gain/lift/vig = grade; water* = water shader colours; shadowExt = half-size of the shadow box (m);
// lamps = multiplier for point lights added with sets.lamp() (0 in daylight, 1 at night/indoors).
// Rule from the reference look: change the preset with the story beat, never wash a whole video in one colour.
export const LIGHTS = {
  day: { az: 140, el: 46, sky: '#c4d6f2', ground: '#8a8262', hemi: 1.15, sun: '#fff1dc', sunI: 2.5, fog: '#cadcf0', fogNear: 70, fogFar: 900,
    skyTop: '#3f80d4', skyHor: '#c3daf2', sat: 1.1, waterDeep: '#2c6c8c', waterShal: '#5aaec4', glint: '#effaff', vig: 0.2, shadowExt: 18, lamps: 0 },
  morning: { az: 70, el: 22, sky: '#cfe0f4', ground: '#8f8466', hemi: 1.1, sun: '#ffe7c8', sunI: 2.3, fog: '#e3e6ee', fogNear: 50, fogFar: 700,
    skyTop: '#5d93d8', skyHor: '#f2e2cf', sunDisc: '#fff6e0', sunSize: 0.0025, sat: 1.06, waterDeep: '#3a6f8a', waterShal: '#8ec0cc', glint: '#fff4e0', vig: 0.2, shadowExt: 18, lamps: 0 },
  golden: { az: 8, el: 9, sky: '#9a90c8', ground: '#6a4c40', hemi: 1.0, sun: '#ffb46c', sunI: 2.9, fog: '#f0b88c', fogNear: 60, fogFar: 760,
    skyTop: '#6f6eb0', skyHor: '#ffc27e', sunDisc: '#fff0c8', sunSize: 0.0035, sat: 1.12, gain: '#fff2e2', waterDeep: '#3d5a86', waterShal: '#d99a6e',
    glint: '#ffe2a8', vig: 0.26, shadowExt: 18, lamps: 0.3 },
  dusk: { az: 350, el: 4, sky: '#7a74b8', ground: '#4a3a48', hemi: 0.95, sun: '#ff9a7a', sunI: 1.6, fog: '#d48aa0', fogNear: 50, fogFar: 650,
    skyTop: '#3d3f8c', skyHor: '#f29a8a', sunDisc: '#ffd0b0', sunSize: 0.004, sat: 1.12, gain: '#f6eaff', waterDeep: '#2d3a70', waterShal: '#a8708a', glint: '#ffd0c0',
    vig: 0.28, shadowExt: 18, lamps: 0.7, stars: 0.2 },
  night: { az: 220, el: 38, sky: '#3a4a8a', ground: '#1a1a30', hemi: 0.55, sun: '#9ab4ff', sunI: 0.55, fog: '#2a3a72', fogNear: 40, fogFar: 520,
    skyTop: '#0f1a4a', skyHor: '#3a4f96', sunDisc: '#f4f6ff', sunSize: 0.0022, stars: 0.9, sat: 1.0, gain: '#b8c8f0', lift: '#04060e',
    waterDeep: '#122450', waterShal: '#2c4a86', glint: '#cfe0ff', vig: 0.34, shadowExt: 18, lamps: 1 },
  storm: { az: 200, el: 30, sky: '#7a8696', ground: '#3a3c40', hemi: 1.0, sun: '#d8e0ea', sunI: 0.9, fog: '#7d8894', fogNear: 25, fogFar: 300,
    skyTop: '#3e4652', skyHor: '#8a96a4', sat: 0.9, gain: '#e8eef6', waterDeep: '#1c3442', waterShal: '#4a6a78', glint: '#d0e4f0', vig: 0.32, shadowExt: 18, lamps: 0.6 },
  snow: { az: 150, el: 30, sky: '#dfe8f6', ground: '#c8cfe0', hemi: 1.25, sun: '#fff6ea', sunI: 2.0, fog: '#e6edf6', fogNear: 40, fogFar: 500,
    skyTop: '#7fa4d8', skyHor: '#e8eef8', sat: 1.0, waterDeep: '#3a5a7a', waterShal: '#9ab8cc', glint: '#ffffff', vig: 0.2, shadowExt: 18, lamps: 0.2 },
  desert: { az: 120, el: 55, sky: '#d8c8b0', ground: '#b07a4a', hemi: 1.15, sun: '#fff0d4', sunI: 2.8, fog: '#f0d6b4', fogNear: 80, fogFar: 900,
    skyTop: '#3b78d0', skyHor: '#f0dcc0', sat: 1.15, waterDeep: '#2c6c8c', waterShal: '#5aaec4', glint: '#effaff', vig: 0.22, shadowExt: 18, lamps: 0 },
  interior: { az: 120, el: 60, sky: '#f4e2c4', ground: '#6a5040', hemi: 1.05, sun: '#ffe8c8', sunI: 1.4, fog: '#3a3028', fogNear: 60, fogFar: 300,
    skyTop: '#c8a878', skyHor: '#e8d0a8', sat: 1.1, gain: '#fff4e4', vig: 0.3, shadowExt: 10, lamps: 1 },
  office: { az: 110, el: 70, sky: '#e8eef4', ground: '#6a6e74', hemi: 1.25, sun: '#ffffff', sunI: 1.2, fog: '#c8d2dc', fogNear: 60, fogFar: 300,
    skyTop: '#9ab8d8', skyHor: '#e0e8f0', sat: 1.08, vig: 0.22, shadowExt: 10, lamps: 0.6 },
};
/** blend two presets (for a sunset that falls during one shot): numbers lerp, colours mix */
export const blendLight = (A, B, t) => {
  const out = { ...A };
  const hex = (c) => parseInt(c.slice(1), 16), toHex = (n) => '#' + n.toString(16).padStart(6, '0');
  for (const k of new Set([...Object.keys(A), ...Object.keys(B)])) {
    const a = A[k], b = B[k];
    if (typeof a === 'number' && typeof b === 'number') out[k] = a + (b - a) * t;
    else if (typeof a === 'string' && typeof b === 'string' && a[0] === '#' && b[0] === '#') {
      const x = hex(a), y = hex(b), ch = (s) => Math.round(((x >> s) & 255) * (1 - t) + ((y >> s) & 255) * t);
      out[k] = toHex((ch(16) << 16) | (ch(8) << 8) | ch(0));
    } else out[k] = t < 0.5 ? (a ?? b) : (b ?? a);
  }
  return out;
};

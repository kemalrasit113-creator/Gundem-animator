// export the shot list (with frames) for cues.py:  node shots.mjs > shots.json
globalThis.document = { createElement: () => ({ getContext: () => null }) };
const m = await import('./web/story.js');
const out = m.SHOTS.map((s) => ({ id: s.id, sec: s.sec, at: s.at, a: s.a, b: s.b, light: typeof s.light === 'string' ? s.light : (s.light && s.light.sky === '#4a5a9a' ? 'night' : 'other'),
  kicks: (s.kicks || []).map((u) => s.a + Math.round(u * (s.b - s.a))) }));
console.log(JSON.stringify({ total: m.TOTAL, shots: out }));

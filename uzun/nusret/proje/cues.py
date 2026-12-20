"""Sound cues for the long video, built from shots.json (node shots.mjs > shots.json). Stems only: music.wav + sfx.wav."""
import json
from sfx import *

D = json.load(open("shots.json")); TOTAL = D["total"]; SH = D["shots"]
A = Stems(TOTAL / 30)
MOOD = {"giris": ("tension", 92), "bogaz": ("mystery", 86), "tabyalar": ("march", 92), "donanma": ("tension", 96), "subat": ("tension", 90),
        "nusret": ("playful", 96), "hakki": ("mystery", 84), "gece": ("mystery", 72), "mayinlar": ("mystery", 78), "sabah": ("march", 100),
        "saldiri": ("tension", 108), "bouvet": ("tension", 112), "panik": ("tension", 116), "seyit": ("march", 104), "mermi": ("march", 108),
        "cekilme": ("playful", 96), "sonra": ("mystery", 80), "sonuc": ("march", 96)}
secs = []
for s in SH:
    if not secs or secs[-1][0] != s["sec"]: secs.append([s["sec"], s["a"], s["b"]])
    else: secs[-1][2] = s["b"]
for sid, a, b in secs:
    style, bpm = MOOD.get(sid, ("mystery", 84))
    bed(A, style, F(a) + 0.3, F(b) - 0.2, bpm=bpm, gain=0.8)
    A.hit(whoosh(0.7), F(a), 0.5)
A.music_drone(F(secs[-1][2]) - 2, A.dur)

for s in SH:
    a, b, at, d, sec = s["a"], s["b"], s["at"], (s["b"] - s["a"]) / 30, s["sec"]
    for k in s["kicks"]:
        A.hit(thunk(50, 0.7), F(k), 1.0); A.hit(crash(1.8), F(k) + 0.05, 0.7); A.hit(rumble(2.0), F(k) + 0.1, 0.5)
    if at in ("bogaz", "nusret", "muze"): A.hit(water(min(d, 30)), F(a), 0.18)
    if at == "sualti": A.hit(wind(min(d, 20)), F(a), 0.1); A.hit(rumble(min(d, 6)), F(a), 0.08)
    if sec in ("sabah", "saldiri", "seyit", "panik", "subat") and at in ("bogaz", "mecidiye"):            # distant gunfire
        for t in range(int(d / 1.7)): A.hit(thunk(44 + (t % 3) * 8, 0.6), F(a) + 0.5 + t * 1.7, 0.45); A.hit(rumble(1.2), F(a) + 0.55 + t * 1.7, 0.25)
    if at == "nusret" and s["light"] != "night":
        for t in range(int(d / 2.2)): A.hit(knock(1, 0.2), F(a) + 0.6 + t * 2.2, 0.05)                    # slow engine
    if s["light"] == "night": A.hit(wind(min(d, 20)), F(a), 0.12)
    if sec == "mayinlar" and at == "nusret":
        for t in range(int(d / 1.1)): A.hit(splash(0.6), F(a) + 0.5 + t * 1.1, 0.25)                      # mines dropped
    if s["id"] in ("giris.0", "sabah.0", "sonuc.0", "bouvet.0", "seyit.5"): A.hit(sting(), F(a) + 0.4, 0.5)
A.write()

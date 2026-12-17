"""Sound cues for the long video, built from shots.json (node shots.mjs > shots.json). Stems only: music.wav + sfx.wav."""
import json
from sfx import *

D = json.load(open("shots.json")); TOTAL = D["total"]; SH = D["shots"]
A = Stems(TOTAL / 30)
MOOD = {"giris": ("mystery", 84), "sehir": ("mystery", 80), "padisah": ("playful", 100), "hisar": ("march", 96), "top": ("tension", 88),
        "kusatma": ("march", 100), "deniz": ("tension", 96), "zincir": ("mystery", 82), "gemiler": ("playful", 104), "lagim": ("mystery", 78),
        "kule": ("tension", 92), "isaretler": ("mystery", 72), "teklif": ("tension", 84), "son": ("march", 112), "kerkoporta": ("mystery", 80),
        "sonra": ("playful", 96), "sonuc": ("march", 92)}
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
    a, b, at, d = s["a"], s["b"], s["at"], (s["b"] - s["a"]) / 30
    for k in s["kicks"]:                              # cannon shots / explosions
        A.hit(thunk(55, 0.6), F(k), 0.9); A.hit(crash(1.6), F(k) + 0.05, 0.6); A.hit(rumble(2.0), F(k) + 0.1, 0.4)
    if at in ("halic", "hisar"): A.hit(water(min(d, 30)), F(a), 0.18)
    if at == "tunel":
        for t in range(int(d / 0.9)): A.hit(knock(1, 0.1), F(a) + 0.4 + t * 0.9, 0.22)
    if s["light"] == "night" and at in ("sur", "tepe"): A.hit(wind(min(d, 20)), F(a), 0.14)
    if s["light"] == "storm": A.hit(rain(min(d, 30)), F(a), 0.22)
    if s["id"] in ("son.0", "son.2", "kusatma.0", "sonra.3", "deniz.6", "sonuc.0"): A.hit(crowd(min(d, 8)), F(a) + 0.5, 0.18)
    if s["id"] == "kule.4": A.hit(crash(2.0), F(a) + d * 0.15, 0.9); A.hit(rumble(3.0), F(a) + d * 0.15, 0.6)
    if s["id"] == "son.5": A.hit(sting(), F(a) + d * 0.5, 0.6)
    if s["id"] == "isaretler.1": A.hit(thunk(120, 0.2), F(a) + d * 0.72, 0.6)    # the icon falls
    if s["id"] in ("zincir.3", "sonuc.2"): A.hit(ting(), F(a) + d * 0.62, 0.5)
A.write()

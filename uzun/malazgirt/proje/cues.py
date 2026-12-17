"""Sound cues for the long video, built from shots.json (node shots.mjs > shots.json). Stems only: music.wav + sfx.wav."""
import json
from sfx import *

D = json.load(open("shots.json")); TOTAL = D["total"]; SH = D["shots"]
A = Stems(TOTAL / 30)
MOOD = {"giris": ("mystery", 84), "alparslan": ("march", 96), "romanos": ("tension", 86), "ordu": ("march", 100), "halep": ("playful", 98),
        "atli": ("march", 108), "bolunme": ("tension", 90), "elci": ("mystery", 80), "kefen": ("mystery", 72), "hilal": ("march", 112),
        "donus": ("tension", 104), "esir": ("mystery", 78), "sohbet": ("mystery", 76), "anlasma": ("playful", 94), "ihanet": ("tension", 84),
        "alparslanson": ("mystery", 72), "sonra": ("march", 96), "sonuc": ("march", 92)}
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
        A.hit(thunk(55, 0.6), F(k), 0.9); A.hit(crash(1.6), F(k) + 0.05, 0.6)
    if at == "nehir": A.hit(water(min(d, 30)), F(a), 0.2)
    if at == "ova" and sec in ("atli", "hilal", "donus", "ordu"):
        for t in range(int(d / 0.16)): A.hit(thunk(70 + (t % 3) * 12, 0.08), F(a) + 0.2 + t * 0.16, 0.12)   # hooves
        A.hit(crowd(min(d, 8)), F(a) + 0.3, 0.14)
    if at == "ova" and sec in ("atli", "hilal"):
        for t in range(int(d / 1.4)): A.hit(whoosh(0.45), F(a) + 0.6 + t * 1.4, 0.3)                        # arrow volleys
    if s["light"] == "night": A.hit(wind(min(d, 20)), F(a), 0.12)
    if s["id"] in ("hilal.0", "sonuc.0", "sonra.2"): A.hit(sting(), F(a) + 0.4, 0.5)
A.write()

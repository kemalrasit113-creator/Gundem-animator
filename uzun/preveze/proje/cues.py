"""Sound cues for the long video, built from shots.json (node shots.mjs > shots.json). Stems only: music.wav + sfx.wav."""
import json
from sfx import *

D = json.load(open("shots.json")); TOTAL = D["total"]; SH = D["shots"]
A = Stems(TOTAL / 30)
MOOD = {"giris": ("tension", 92), "kardesler": ("playful", 96), "oruc": ("march", 100), "cezayir": ("mystery", 84), "kanuni": ("march", 92),
        "kaptan": ("playful", 98), "kadirga": ("playful", 104), "ittifak": ("tension", 86), "doria": ("playful", 94), "preveze": ("tension", 88),
        "aktion": ("march", 104), "sabah": ("tension", 96), "kalyon": ("march", 112), "ruzgar": ("tension", 100), "kacis": ("playful", 100),
        "mektup": ("mystery", 78), "sonra": ("march", 92), "sonuc": ("march", 96)}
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
    if at in ("deniz", "korfez", "guverte", "midilli", "cezayir", "tersane"): A.hit(water(min(d, 30)), F(a), 0.16 if at != "guverte" else 0.22)
    if at == "guverte":                                                                                       # oar strokes
        for t in range(int(d / 1.5)): A.hit(splash(0.5), F(a) + 0.4 + t * 1.5, 0.12); A.hit(creak(0.4), F(a) + 0.2 + t * 1.5, 0.08)
    if sec in ("aktion", "kalyon", "ruzgar", "sabah") and at in ("deniz", "guverte"):                          # cannon fire
        for t in range(int(d / 1.8)): A.hit(thunk(48 + (t % 3) * 8, 0.5), F(a) + 0.5 + t * 1.8, 0.5); A.hit(rumble(1.0), F(a) + 0.55 + t * 1.8, 0.25)
    if at == "tersane":
        for t in range(int(d / 0.9)): A.hit(knock(2, 0.15), F(a) + 0.3 + t * 0.9, 0.1)                     # shipyard hammers
    if s["light"] == "night": A.hit(wind(min(d, 20)), F(a), 0.12)
    if s["id"] in ("giris.0", "kalyon.0", "sonuc.0", "sonra.3"): A.hit(sting(), F(a) + 0.4, 0.5)
A.write()

#!/usr/bin/env python3
"""Uzun video: TTS parçalarından ses, bölüm zamanları, müzik/efekt ve karışım.
kullanım (proje klasöründe):  python3 zamanla.py ../ses
1. parcaN.wav'ları 0.8 sn arayla birleştirir -> voice.wav
2. her parçayı timing.py ile hizalar (sessizlik + hece), her bölümün ilk cümlesinin başlangıcını bulur
3. web/timing.js'i yazar (SECTIONS, TOTAL), shots.json + cues.py -> music.wav, sfx.wav
4. mix.py (müzik -16 dB, efekt -12 dB) + -14 LUFS -> mix.m4a ; ayrıca out/altyazi.srt
"""
import json, os, re, subprocess, sys
SES = sys.argv[1] if len(sys.argv) > 1 else "../ses"
GAP = 0.8
os.environ.setdefault("SIL_DB", "-26")   # this TTS voice barely pauses: -35 dB finds too few gaps
man = json.load(open(os.path.join(SES, "parcalar.json"), encoding="utf8"))
run = lambda c: subprocess.run(c, check=True, capture_output=True, text=True)
dur = lambda p: float(run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p]).stdout)
metin = open("../metin.txt", encoding="utf8").read()
secs = [(m.group(1), " ".join(m.group(2).split())) for m in re.finditer(r"^## (\w+)\n(.*?)(?=^## |\Z)", metin, re.S | re.M)]
norm = lambda t: re.sub(r"[^\wçğıöşü ]", "", t.lower()).split()
os.makedirs("work", exist_ok=True); os.makedirs("out", exist_ok=True)
t0, starts, words_all, lst = 0.6, {}, [], []
for i, ch in enumerate(man):
    wav = os.path.join(SES, ch["file"]); d = dur(wav)
    txt = os.path.join("work", f"p{i}.txt"); open(txt, "w", encoding="utf8").write(ch["text"])
    run([sys.executable, "timing.py", wav, txt, "--out", f"work/p{i}", "--lang", "tr", "--no-asr"])
    ph = json.load(open(f"work/p{i}/phrases.json", encoding="utf8"))["phrases"]
    nw = [len(dict(secs)[x].split()) for x in ch["sections"]]; last = -1
    for k, sid in enumerate(ch["sections"]):
        first = norm(dict(secs)[sid])[:2]
        hit = next((p for p in ph if norm(p["text"])[:2] == first and p["s"] > last), None)
        guess = d * sum(nw[:k]) / sum(nw)            # fallback: share of words
        ts = hit["s"] if hit and abs(hit["s"] - guess) < 25 else guess
        if k == 0: ts = 0
        last = ts; starts[sid] = t0 + max(0, ts - 0.4)
        print(sid, "bulundu" if hit and ts == hit["s"] else "tahmin", f"{t0 + ts:.1f}s")
    for w in json.load(open(f"work/p{i}/words.json", encoding="utf8")): words_all.append({"w": w["w"], "s": w["s"] + t0, "e": w["e"] + t0})
    lst.append((wav, t0)); t0 += d + GAP
end = t0 + 2.0
starts[secs[0][0]] = 0.0
ids = [s for s, _ in secs]; fr = [round(starts[s] * 30) for s in ids] + [round(end * 30)]
S = [{"id": s, "a": fr[k], "b": fr[k + 1] - 1} for k, s in enumerate(ids)]
open("web/timing.js", "w").write("// section frame ranges from the real voice (zamanla.py)\nexport const SECTIONS = " + json.dumps(S) + ";\nexport const TOTAL = " + str(fr[-1]) + ";\n")
print("bölümler:", ", ".join(f"{s['id']} {s['a']/30:.0f}s" for s in S), "| toplam", f"{end/60:.1f} dk")
# voice.wav: parts placed at their offsets
inp, flt = [], []
for k, (w, o) in enumerate(lst): inp += ["-i", w]; flt.append(f"[{k}:a]adelay={int(o*1000)}|{int(o*1000)},aresample=48000[a{k}]")
run(["ffmpeg", "-v", "error", "-y", *inp, "-filter_complex", ";".join(flt) + ";" + "".join(f"[a{k}]" for k in range(len(lst))) + f"amix=inputs={len(lst)}:normalize=0,apad=whole_dur={end}[o]", "-map", "[o]", "-ac", "1", "voice.wav"])
json.dump(words_all, open("work/words.json", "w", encoding="utf8"), ensure_ascii=False)
open("shots.json", "w").write(run(["node", "shots.mjs"]).stdout)
run([sys.executable, "cues.py"])
run([sys.executable, "mix.py", "voice.wav", "music.wav", "sfx.wav", "--out", "mix_raw.wav", "--music-db", "-16", "--sfx-db", "-12"])
run(["ffmpeg", "-v", "error", "-y", "-i", "mix_raw.wav", "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", "48000", "-ac", "2", "-c:a", "aac", "-b:a", "192k", "mix.m4a"])
subprocess.run([sys.executable, "captions.py", "--words", "work/words.json", "--style", "phrase"], capture_output=True)
print("hazır: web/timing.js, mix.m4a", "| süre", f"{dur('mix.m4a')/60:.1f} dk")

#!/usr/bin/env python3
"""Word timings for a voiceover -> words.json + phrases.json.

Usage:
  python timing.py voice.mp3 [script.txt] [--out work] [--lang en] [--no-asr]

1. If faster-whisper or openai-whisper is importable, transcribe with word timestamps (best).
2. Otherwise needs the script text: detects speech segments by silence (ffmpeg silencedetect),
   splits the script into phrases at punctuation, and aligns phrases to segments with a DP that
   matches phrase length (syllables) to segment duration. Words inside a phrase are spread by syllables.
Always eyeball phrases.json against the audio waveform; hand-fix if a phrase landed in the wrong gap.
"""
import json, re, subprocess, sys, os

def syll(w):
    w = re.sub(r"[^a-z]", "", w.lower())
    if not w: return 1
    if w.isdigit(): return 2
    v = re.findall(r"[aeiouy]+", w); n = len(v)
    if w.endswith("e") and n > 1 and not w.endswith("le"): n -= 1
    return max(1, n)

def num_words(text):  # "30" spoken as "thirty" -> 2 syllables handled by isdigit
    return text

def duration(path):
    return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path], capture_output=True, text=True).stdout)

def speech_segments(path, db=-35, mind=0.12):
    err = subprocess.run(["ffmpeg", "-i", path, "-af", f"silencedetect=n={db}dB:d={mind}", "-f", "null", "-"], capture_output=True, text=True).stderr
    starts = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", err)]
    ends = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", err)]
    D = duration(path); segs = []; cur = 0.0
    for s, e in zip(starts, ends + [D] * (len(starts) - len(ends))):
        if s - cur > 0.08: segs.append([cur, s])
        cur = e
    if D - cur > 0.08: segs.append([cur, D])
    # trim leading silence of first segment if file starts with silence
    return segs, D

LANG = None  # set from --lang (en default); non-English uses the multilingual model


def whisper_words(path):
    name = "base.en" if (LANG or "en") == "en" else "base"
    os.environ.setdefault("HF_HUB_DISABLE_SYMLINKS_WARNING", "1")
    try:
        import numpy as np
        from faster_whisper import WhisperModel
        # decode with ffmpeg ourselves (avoids PyAV version problems), 16 kHz mono float
        raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True).stdout
        m = WhisperModel(name, device="cpu", compute_type="int8")  # CPU: works everywhere, ~10 s for a 60 s voice
        segs, _ = m.transcribe(np.frombuffer(raw, np.float32), word_timestamps=True, language=LANG or "en")
        return [{"w": w.word.strip(), "s": round(w.start, 3), "e": round(w.end, 3)} for s in segs for w in s.words]
    except ImportError:
        pass
    except Exception as e:
        print("faster-whisper failed:", str(e).splitlines()[0][:160])
    try:
        import whisper
        r = whisper.load_model(name).transcribe(path, word_timestamps=True, language=LANG or "en")
        return [{"w": w["word"].strip(), "s": round(w["start"], 3), "e": round(w["end"], 3)} for s in r["segments"] for w in s["words"]]
    except Exception:
        return None

def script_onto_asr(script, asr):
    """keep the SCRIPT's words (exact spelling, punctuation) and take the times from ASR words (difflib match, gaps interpolated)"""
    import difflib
    norm = lambda w: re.sub(r"[^a-z0-9]", "", w.lower())
    sw = " ".join(script.split()).split()
    a, b = [norm(w) for w in sw], [norm(w["w"]) for w in asr]
    times = [None] * len(sw)
    for blk in difflib.SequenceMatcher(None, a, b, autojunk=False).get_matching_blocks():
        for k in range(blk.size): times[blk.a + k] = (asr[blk.b + k]["s"], asr[blk.b + k]["e"])
    i = 0
    while i < len(sw):  # fill unmatched runs between known neighbours, spread by syllables
        if times[i] is not None: i += 1; continue
        j = i
        while j < len(sw) and times[j] is None: j += 1
        t0 = times[i - 1][1] if i > 0 else (asr[0]["s"] if asr else 0.0)
        t1 = times[j][0] if j < len(sw) else (asr[-1]["e"] if asr else t0 + 0.3 * (j - i))
        sy = [syll(w) for w in sw[i:j]]; T = sum(sy) or 1; t = t0
        for k, s_ in zip(range(i, j), sy): d = (t1 - t0) * s_ / T; times[k] = (round(t, 3), round(t + d, 3)); t += d
        i = j
    matched = sum(1 for x in difflib.SequenceMatcher(None, a, b, autojunk=False).get_matching_blocks() for _ in range(x.size))
    return [{"w": w, "s": t[0], "e": t[1]} for w, t in zip(sw, times)], matched / max(1, len(sw))


def align(script, segs):
    # phrases: split after , . ; : ! ? and closing quotes
    raw = re.findall(r"[^,.;:!?]+[,.;:!?\"”']*", script.replace("\n", " "))
    phrases = [p.strip() for p in raw if p.strip()]
    P, S = len(phrases), len(segs)
    syl = [sum(syll(w) for w in p.split()) for p in phrases]
    tot_syl = sum(syl); tot_dur = sum(e - s for s, e in segs); rate = tot_syl / tot_dur
    import functools
    INF = 1e9
    # dp over (phrase i, segment j): segment j holds phrases [i..k); a phrase may also span several segments (merge)
    @functools.lru_cache(None)
    def best(i, j):
        if i == P and j == S: return (0.0, ())
        if i == P or j == S: return (INF, ())
        out = (INF, ())
        for k in range(i + 1, min(P, i + 4) + 1):          # 1-3 phrases into one segment
            for l in range(j + 1, min(S, j + 3) + 1):      # or one group across 1-2 segments
                if k - i > 1 and l - j > 1: continue
                d = segs[l - 1][1] - segs[j][0]; s_ = sum(syl[i:k]) / rate
                cost = (d - s_) ** 2 / max(d, 0.3)
                # a sentence end inside a segment is unlikely (speakers pause there); a long gap inside one phrase too
                cost += sum(0.35 for m in range(i, k - 1) if re.search(r"[.!?][\"”']?$", phrases[m]))
                cost += sum(1.5 * (segs[m + 1][0] - segs[m][1]) for m in range(j, l - 1))
                sub = best(k, l)
                if sub[0] + cost < out[0]: out = (sub[0] + cost, ((i, k, j, l),) + sub[1])
        return out
    cost, plan = best(0, 0)
    words, phr = [], []
    for i, k, j, l in plan:
        a, b = segs[j][0], segs[l - 1][1]
        text = " ".join(phrases[i:k]); ws = text.split(); sy = [syll(w) for w in ws]; T = sum(sy); t = a
        phr.append({"text": text, "s": round(a, 3), "e": round(b, 3)})
        for w, s_ in zip(ws, sy):
            d = (b - a) * s_ / T; words.append({"w": w, "s": round(t, 3), "e": round(t + d, 3)}); t += d
    return words, phr, cost

if __name__ == "__main__":
    vals = {sys.argv[i + 1] for i, a in enumerate(sys.argv[:-1]) if a in ("--out", "--lang")}
    args = [a for a in sys.argv[1:] if not a.startswith("--") and a not in vals]
    out = sys.argv[sys.argv.index("--out") + 1] if "--out" in sys.argv else "."
    LANG = sys.argv[sys.argv.index("--lang") + 1] if "--lang" in sys.argv else None
    force_align = "--no-asr" in sys.argv
    os.makedirs(out, exist_ok=True)
    audio = args[0]; script = open(args[1], encoding="utf8").read() if len(args) > 1 and os.path.exists(args[1]) else (args[1] if len(args) > 1 else None)
    words = None if force_align else whisper_words(audio)
    segs, D = speech_segments(audio)
    if words and script:
        words, ratio = script_onto_asr(script, words)
        print(f"script words on whisper times: {ratio:.0%} of script words matched")
    if words:
        phr = []; cur = []
        for w in words:
            cur.append(w)
            if re.search(r"[,.;:!?]$", w["w"]): phr.append({"text": " ".join(x["w"] for x in cur), "s": cur[0]["s"], "e": cur[-1]["e"]}); cur = []
        if cur: phr.append({"text": " ".join(x["w"] for x in cur), "s": cur[0]["s"], "e": cur[-1]["e"]})
        src = "whisper"
    elif script:
        words, phr, cost = align(script, segs); src = f"silence-align (cost {cost:.2f})"
    else:
        print("NO_ASR: no whisper available and no script given. Ask the user for the script text (or install faster-whisper)."); sys.exit(2)
    json.dump(words, open(os.path.join(out, "words.json"), "w", encoding="utf8"), indent=1, ensure_ascii=False)
    json.dump({"duration": D, "frames30": int(round(D * 30)), "source": src, "segments": segs, "phrases": phr}, open(os.path.join(out, "phrases.json"), "w", encoding="utf8"), indent=1, ensure_ascii=False)
    print(f"source={src} duration={D:.2f}s frames={int(round(D*30))}")
    for p in phr: print(f"{p['s']:6.2f}-{p['e']:6.2f}  f{int(p['s']*30):4d}-{int(p['e']*30):4d}  {p['text']}")

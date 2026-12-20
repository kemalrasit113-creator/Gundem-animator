#!/usr/bin/env python3
"""Captions from work/words.json (timing.py output).

usage:  python captions.py [--words work/words.json] [--style word|phrase] [--y 0.72] [--size 92]
writes: captions.ass  (burned in by finish.py only when the user wants captions)
        out/captions.srt (always: upload it to YouTube as the subtitle track)

Look (from the reference channel): one word at a time, bold white with a thick black outline and soft shadow,
lower-middle of the frame, a quick 100 % -> 112 % -> 100 % pop on each word. Numbers stay as spoken words.
"""
import json, os, re, sys


def ts_ass(t):
    t = max(0, t); h = int(t // 3600); m = int(t % 3600 // 60); s = t % 60
    return f"{h}:{m:02d}:{s:05.2f}"


def ts_srt(t):
    t = max(0, t); ms = int(round(t * 1000)); h, ms = divmod(ms, 3600000); m, ms = divmod(ms, 60000); s, ms = divmod(ms, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def main():
    opt = lambda k, d: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d
    words = json.load(open(opt("--words", "work/words.json"), encoding="utf8"))
    style, y, size = opt("--style", "word"), float(opt("--y", "0.72")), int(opt("--size", "92"))
    font = opt("--font", "Arial Black")
    os.makedirs("out", exist_ok=True)
    clean = lambda w: re.sub(r"^[\"'“”‘’(]+|[\"'“”‘’),;:]+$", "", w["w"]).strip()
    # ---- ASS (burn-in) ----
    head = f"""[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: W,{font},{size},&H00FFFFFF,&H00FFFFFF,&H00000000,&H64000000,-1,0,0,0,100,100,0,0,1,7,3,5,60,60,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    ev = []
    px, py = 960, int(1080 * y)
    if style == "word":
        for i, w in enumerate(words):
            s = w["s"]; e = words[i + 1]["s"] if i + 1 < len(words) and words[i + 1]["s"] - w["e"] < 0.5 else w["e"] + 0.15
            t = clean(w)
            if not t: continue
            ev.append(f"Dialogue: 0,{ts_ass(s)},{ts_ass(e)},W,,0,0,0,,{{\\pos({px},{py})\\fscx100\\fscy100\\t(0,60,\\fscx112\\fscy112)\\t(60,140,\\fscx100\\fscy100)}}{t}")
    else:
        chunk = []
        for i, w in enumerate(words):
            chunk.append(w)
            if len(chunk) == 3 or re.search(r"[.,!?;:]$", w["w"]) or i == len(words) - 1:
                ev.append(f"Dialogue: 0,{ts_ass(chunk[0]['s'])},{ts_ass(chunk[-1]['e'] + 0.1)},W,,0,0,0,,{{\\pos({px},{py})}}{' '.join(clean(x) for x in chunk)}"); chunk = []
    open("captions.ass", "w", encoding="utf8").write(head + "\n".join(ev) + "\n")
    # ---- SRT (upload track): sentence-ish lines of <= 7 words ----
    lines, cur = [], []
    for i, w in enumerate(words):
        cur.append(w)
        if len(cur) >= 7 or re.search(r"[.!?]$", w["w"]) or i == len(words) - 1:
            lines.append(cur); cur = []
    with open("out/captions.srt", "w", encoding="utf8") as f:
        for k, L in enumerate(lines, 1):
            f.write(f"{k}\n{ts_srt(L[0]['s'])} --> {ts_srt(L[-1]['e'])}\n{' '.join(x['w'] for x in L)}\n\n")
    print(f"captions.ass ({len(ev)} events, style={style})  out/captions.srt ({len(lines)} lines)")


if __name__ == "__main__":
    main()

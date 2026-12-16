#!/usr/bin/env python3
"""Encode frames + mix -> final MP4, then QA.   usage: python finish.py "Title Of Short" [--captions] [--audio mix_raw.wav]

1. Loudness: ONE linear gain to about -14 LUFS, then a -1 dBFS peak limiter (keeps the voice/music/SFX ratios).
2. Encode frames/f%04d.jpg at 30 fps + mix.wav: H.264 CRF 17, yuv420p, AAC 192k, faststart.
   --captions burns captions.ass (made by captions.py) into the picture.
3. QA: duration/size, frozen spans >= 0.4 s, black frames, integrated loudness, out/qa_sheet.jpg (2 fps contact sheet).
"""
import os, re, subprocess, sys


def run(cmd, **kw):
    return subprocess.run(cmd, capture_output=True, text=True, **kw)


def lufs(path):
    err = run(["ffmpeg", "-hide_banner", "-i", path, "-af", "ebur128", "-f", "null", "-"]).stderr
    m = re.findall(r"I:\s+(-?[\d.]+) LUFS", err)
    return float(m[-1]) if m else None


def main():
    a = [x for x in sys.argv[1:] if not x.startswith("--")]
    title = a[0] if a else "short"
    src = sys.argv[sys.argv.index("--audio") + 1] if "--audio" in sys.argv else "mix_raw.wav"
    slug = re.sub(r"[^A-Za-z0-9-]+", "-", title).strip("-") or "short"
    os.makedirs("out", exist_ok=True)
    out = os.path.join("out", slug + ".mp4")
    # 1. linear loudness gain + limiter
    L = lufs(src)
    if L is None:
        sys.exit(f"could not measure {src}")
    g = -14.0 - L
    r = run(["ffmpeg", "-v", "error", "-y", "-i", src, "-af", f"volume={g:.2f}dB,alimiter=limit=0.891:level=false:attack=3:release=60", "-ar", "48000", "-ac", "2", "mix.wav"])
    if r.returncode: sys.exit(r.stderr)
    print(f"loudness: {L:.1f} LUFS -> gain {g:+.2f} dB + limiter -1 dBFS")
    # 2. encode
    n_frames = len([f for f in os.listdir("frames") if re.match(r"f\d{4}\.jpg$", f)])
    vf = ["-vf", "subtitles=captions.ass"] if "--captions" in sys.argv and os.path.exists("captions.ass") else []
    cmd = ["ffmpeg", "-v", "error", "-y", "-framerate", "30", "-i", os.path.join("frames", "f%04d.jpg"), "-i", "mix.wav", "-map", "0:v:0", "-map", "1:a:0",
           *vf, "-c:v", "libx264", "-preset", "slow", "-crf", "17", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", out]
    r = run(cmd)
    if r.returncode: sys.exit(r.stderr)
    info = run(["ffprobe", "-v", "error", "-show_entries", "format=duration:stream=width,height,r_frame_rate", "-of", "compact", out]).stdout.strip()
    print(f"encoded {n_frames} frames{' + captions' if vf else ''}\n{info}")
    # 3. QA
    err = run(["ffmpeg", "-hide_banner", "-i", out, "-vf", "freezedetect=n=0.0005:d=0.4,blackdetect=d=0.05", "-an", "-f", "null", "-"]).stderr
    bad = [l.strip() for l in err.splitlines() if "freeze_start" in l or "black_start" in l]
    print("QA frozen/black spans:", "none" if not bad else "\n  " + "\n  ".join(bad))
    print(f"QA loudness: {lufs(out):.1f} LUFS (target about -14)")
    run(["ffmpeg", "-v", "error", "-y", "-i", out, "-vf", "fps=2,scale=180:-1,tile=10x4", "-frames:v", "1", os.path.join("out", "qa_sheet.jpg")])
    print("QA sheet: out/qa_sheet.jpg\nVIDEO:", os.path.abspath(out))


if __name__ == "__main__":
    main()

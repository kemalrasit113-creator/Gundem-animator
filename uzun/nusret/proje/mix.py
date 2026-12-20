#!/usr/bin/env python3
"""Level-locked mix: the voice is untouched, music and SFX sit at 50 % of the voice level.

usage:  python mix.py voice.mp3 music.wav sfx.wav [--out mix_raw.wav] [--music-db -6] [--sfx-db -6] [--sfx-peak 0.7]

Rules (do not mix any other way):
  * the voice samples are never edited, re-timed, compressed or EQ'd;
  * music gain is set so its gated RMS is exactly 50 % of the voice's gated RMS (-6.0 dB);
  * SFX gain is the smaller of (gated RMS at -6 dB vs voice) and (SFX peak <= 0.7 x voice peak);
  * no ducking, no compression. If the sum would clip, the WHOLE mix gets one linear gain (ratios stay).
Prints the measured levels; check that music shows -6.0 dB and SFX is at or below -6 dB.
"""
import subprocess, sys, wave
import numpy as np

SR = 48000


def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout
    if not raw:
        sys.exit(f"could not read {path}")
    return np.frombuffer(raw, np.float32).astype(np.float64)


def gated_rms(x, block=0.4, abs_gate_db=-50.0, rel_gate_db=-20.0):
    """RMS over 400 ms blocks, ignoring silent blocks (absolute gate) and blocks far below the active level (relative gate)."""
    n = int(block * SR); k = len(x) // n
    if k == 0:
        return float(np.sqrt(np.mean(x ** 2)) + 1e-12)
    b = np.sqrt(np.mean(x[: k * n].reshape(k, n) ** 2, axis=1)) + 1e-12
    act = b[20 * np.log10(b) > abs_gate_db]
    if len(act) == 0:
        return 1e-12
    ref = np.sqrt(np.mean(act ** 2))
    act = act[20 * np.log10(act / ref) > rel_gate_db]
    return float(np.sqrt(np.mean(act ** 2)))


def db(x): return 20 * np.log10(max(x, 1e-12))


def main():
    a = [x for x in sys.argv[1:] if not x.startswith("--")]
    opt = lambda k, d: float(sys.argv[sys.argv.index(k) + 1]) if k in sys.argv else d
    if len(a) < 3:
        print(__doc__); sys.exit(1)
    out = sys.argv[sys.argv.index("--out") + 1] if "--out" in sys.argv else "mix_raw.wav"
    voice, music, sfx = load(a[0]), load(a[1]), load(a[2])
    N = len(voice)
    fit = lambda s: np.pad(s, (0, max(0, N - len(s))))[:N]
    music, sfx = fit(music), fit(sfx)
    vr, vp = gated_rms(voice), float(np.abs(voice).max())
    m_db, s_db, s_peak = opt("--music-db", -6.0), opt("--sfx-db", -6.0), opt("--sfx-peak", 0.7)
    mr = gated_rms(music)
    gm = (vr * 10 ** (m_db / 20)) / mr if mr > 1e-9 else 0.0
    sr_, sp = gated_rms(sfx), float(np.abs(sfx).max())
    gs = 0.0
    if sp > 1e-9:
        gs = min((vr * 10 ** (s_db / 20)) / sr_, s_peak * vp / sp)
    mix = voice + music * gm + sfx * gs
    pk = float(np.abs(mix).max()); lin = 0.98 / pk if pk > 0.98 else 1.0
    mix *= lin
    st = np.stack([mix, mix], 1)
    pcm = (np.clip(st, -1, 1) * 32767).astype(np.int16)
    with wave.open(out, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
    print(f"voice   gated RMS {db(vr):6.1f} dBFS  peak {db(vp):6.1f} dBFS  (untouched)")
    print(f"music   {db(gated_rms(music * gm)) - db(vr):+5.1f} dB vs voice  (target {m_db:+.1f})" if gm else "music   none")
    if gs:
        print(f"sfx     {db(gated_rms(sfx * gs)) - db(vr):+5.1f} dB vs voice  peak {sp * gs / vp:.2f} x voice peak  (limits {s_db:+.1f} dB, {s_peak} x)")
    else:
        print("sfx     none")
    print(f"whole-mix linear gain {db(lin):+.2f} dB (ratios unchanged)  -> {out}  {N / SR:.2f}s")


if __name__ == "__main__":
    main()

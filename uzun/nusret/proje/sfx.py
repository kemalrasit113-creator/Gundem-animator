"""Synth library: music beds and sound effects made from numpy (no samples, no licences).

A project's cues.py does:
    from sfx import *
    A = Stems(duration_s)                     # two empty stems: A.music, A.sfx
    bed(A, 'march', 0, 14.15, bpm=104)        # music bed between t0 and t1 (s)
    A.music_drone(14.15, A.dur)               # low drone after the twist
    A.hit(whoosh(0.6), F(18), 0.5)            # SFX at frame 18 (F = frames/30)
    A.write()                                 # -> music.wav, sfx.wav (stems only; mix.py sets the levels)
Gains in cues.py are only relative balances inside a stem; mix.py locks the absolute levels to the voice.
"""
import numpy as np, wave

SR = 48000
rng = np.random.default_rng(7)
F = lambda f: f / 30
midi = lambda m: 440 * 2 ** ((m - 69) / 12)


def env(n, a=0.005, r=0.2):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / r)


def lp_fast(x, cutoff):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / (1 + (f / cutoff) ** 4); return np.fft.irfft(X, len(x)).astype(np.float32)


def hp_fast(x, cutoff):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 - 1 / (1 + (f / cutoff) ** 4); return np.fft.irfft(X, len(x)).astype(np.float32)


def noise(d): return rng.standard_normal(int(d * SR)).astype(np.float32)


class Stems:
    def __init__(self, dur):
        self.dur = dur; self.N = int(dur * SR)
        self.music = np.zeros(self.N, np.float32); self.sfx = np.zeros(self.N, np.float32)

    def _place(self, buf, sig, t0, gain):
        i = int(t0 * SR); j = min(self.N, i + len(sig))
        if 0 <= i < self.N and j > i: buf[i:j] += sig[: j - i] * gain

    def mus(self, sig, t0, gain=1.0): self._place(self.music, sig, t0, gain)
    def hit(self, sig, t0, gain=1.0): self._place(self.sfx, sig, t0, gain)

    def stop_music(self, t, fade=0.08):
        """music stops dead at t (the twist line): short fade, silence after"""
        i0 = int(max(0, t - fade) * SR); n = self.N - i0
        if n > 0: self.music[i0:] *= np.linspace(1, 0, n) ** 8 if fade > 0 else 0

    def music_drone(self, t0, t1, root=33, gain=0.09):
        dn = int((t1 - t0) * SR); td = np.arange(dn) / SR; f0 = midi(root)
        d = (np.sin(2 * np.pi * f0 * td) + 0.5 * np.sin(2 * np.pi * f0 * 1.498 * td) + 0.3 * np.sin(2 * np.pi * f0 * 2.005 * td)) * np.minimum(1, td / 1.2)
        self.mus(lp_fast(d.astype(np.float32), 600), t0, gain)

    def write(self, music="music.wav", sfx="sfx.wav"):
        for name, buf in ((music, self.music), (sfx, self.sfx)):
            pk = float(np.abs(buf).max()); buf = buf * (0.95 / pk) if pk > 0.95 else buf  # no clipping; mix.py sets the real level
            pcm = (np.clip(buf, -1, 1) * 32767).astype(np.int16)
            with wave.open(name, "wb") as w:
                w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
        print("stems written:", music, sfx, f"{self.dur:.2f}s")


# ---------------------------------------------------------------- instruments
def pluck(f, dur=0.35, bright=0.5):
    n = int(dur * SR); t = np.arange(n) / SR
    s = sum((bright ** k) * np.sin(2 * np.pi * f * (k + 1) * t) / (k + 1) for k in range(6))
    return (s * env(n, 0.003, dur * 0.35)).astype(np.float32)


def brass(fs, dur):
    n = int(dur * SR); t = np.arange(n) / SR; s = np.zeros(n)
    for f in fs:
        ph = 2 * np.pi * f * t + 0.003 * np.sin(2 * np.pi * 5 * t)
        s += sum(np.sin((k + 1) * ph) / (k + 1) ** 1.3 for k in range(8))
    a = np.minimum(1, t / 0.08) * np.minimum(1, (dur - t) / 0.15).clip(0)
    return lp_fast((s * a).astype(np.float32), 1800) / len(fs)


def bell_tone(f, dur=1.2):
    n = int(dur * SR); t = np.arange(n) / SR
    return (sum(np.sin(2 * np.pi * f * m * t) * np.exp(-t * k) for m, k in [(1, 3), (2.76, 5), (5.4, 8)]) * 0.4).astype(np.float32)


def drum(kind):
    if kind == "kick":
        n = int(0.35 * SR); t = np.arange(n) / SR; f = 50 + 90 * np.exp(-t * 30)
        return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9)).astype(np.float32)
    if kind == "hat":
        n = int(0.06 * SR); t = np.arange(n) / SR
        return hp_fast((noise(0.06) * np.exp(-t * 60)).astype(np.float32), 6000) * 0.5
    n = int(0.18 * SR); t = np.arange(n) / SR
    s = rng.standard_normal(n) * np.exp(-t * 28) * 0.6 + np.sin(2 * np.pi * 190 * t) * np.exp(-t * 20) * 0.5
    return hp_fast(s.astype(np.float32), 300)


PROGS = {  # (root, chord) per bar
    "minor": [(57, [57, 60, 64]), (53, [53, 57, 60]), (55, [55, 59, 62]), (52, [52, 56, 59])],   # Am F G E
    "major": [(60, [60, 64, 67]), (57, [57, 60, 64]), (53, [53, 57, 60]), (55, [55, 59, 62])],   # C Am F G
    "mystery": [(50, [50, 53, 57]), (46, [46, 50, 53]), (48, [48, 52, 55]), (45, [45, 49, 52])],  # Dm Bb C A
}


def bed(A, style, t0, t1, bpm=104, prog=None, gain=1.0):
    """music bed from t0 to t1. style: march (brass + drums, history), playful (plucks + hats, comedy),
    mystery (soft pizzicato + pad, secrets), tension (pulse + drone, danger). Stops cleanly at t1."""
    out = A; A = Stems(out.dur)  # build in a scratch stem, then add (so the hard stop never touches other music)
    beat = 60 / bpm; prog = PROGS[prog or {"march": "minor", "playful": "major", "mystery": "mystery", "tension": "mystery"}[style]]
    bar, tt = 0, t0
    while tt < t1:
        root, ch = prog[bar % 4]
        if style in ("march", "mystery"):
            A.mus(brass([midi(m) for m in ch], beat * 4 * 0.98), tt, (0.10 if style == "march" else 0.05) * gain)
        for b in range(4):
            tb = tt + b * beat
            if tb >= t1: break
            if style == "march":
                A.mus(drum("kick" if b % 2 == 0 else "snare"), tb, (0.55 if b % 2 == 0 else 0.32) * gain)
                A.mus(pluck(midi(root - 12), 0.4, 0.4), tb, 0.35 * gain)
                A.mus(pluck(midi(ch[(b + bar) % 3] + 12), 0.22, 0.6), tb + beat / 2, 0.13 * gain)
            elif style == "playful":
                A.mus(pluck(midi(root - 12), 0.3, 0.5), tb, 0.35 * gain)
                A.mus(pluck(midi(ch[(b * 2 + bar) % 3] + 12), 0.18, 0.7), tb + beat / 2, 0.2 * gain)
                A.mus(drum("hat"), tb + beat / 2, 0.5 * gain)
                if b in (0, 2): A.mus(drum("kick"), tb, 0.35 * gain)
            elif style == "mystery":
                A.mus(pluck(midi(ch[b % 3]), 0.25, 0.3), tb, 0.28 * gain)
                if b == 0: A.mus(pluck(midi(root - 12), 0.8, 0.3), tb, 0.3 * gain)
            elif style == "tension":
                A.mus(pluck(midi(root - 12), 0.2, 0.2), tb, 0.4 * gain); A.mus(pluck(midi(root - 12), 0.2, 0.2), tb + beat / 2, 0.25 * gain)
        if style == "march" and bar % 2 == 1:
            for k, m in enumerate(ch):
                A.mus(brass([midi(m + 12)], beat * 0.45), tt + 2 * beat + k * beat * 0.5, 0.07 * gain)
        bar += 1; tt += beat * 4
    if style == "tension": A.music_drone(t0, t1, root=prog[0][0] - 24, gain=0.07 * gain)
    i1 = int(t1 * SR)  # hard stop at t1 (tails cut with a short fade)
    fade = int(0.06 * SR); seg = A.music[max(0, i1 - fade):i1]
    if len(seg): A.music[max(0, i1 - fade):i1] = seg * np.linspace(1, 0, len(seg))
    A.music[i1:] = 0
    out.music += A.music


# ---------------------------------------------------------------- effects
def thunk(f0=90, d=0.3):
    n = int(d * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * f0 * t * (1 + 0.6 * np.exp(-t * 40))) * np.exp(-t * 14) + lp_fast(noise(d), 1200) * np.exp(-t * 30) * 0.5).astype(np.float32)


def rumble(d):
    n = int(d * SR); t = np.arange(n) / SR
    return (lp_fast(noise(d), 160) * 3 * np.minimum(1, t / 0.15) * np.exp(-t / (d * 0.45))).astype(np.float32)


def crash(d=1.2):
    n = int(d * SR); t = np.arange(n) / SR; s = np.zeros(n, np.float32)
    for _ in range(14):
        i = int(rng.uniform(0, d * 0.6) * SR); g = thunk(rng.uniform(60, 160), 0.35) * rng.uniform(0.3, 0.9); s[i:i + len(g)] += g[: n - i]
    return s + lp_fast(noise(d), 2500) * np.exp(-t * 3) * 0.25


def cuckoo():
    out = []
    for f, d in [(740, 0.16), (587, 0.24)]:
        n = int(d * SR); t = np.arange(n) / SR
        out.append(np.sin(2 * np.pi * f * t) * np.minimum(1, t / 0.01) * np.exp(-t * 6)); out.append(np.zeros(int(0.06 * SR)))
    return np.concatenate(out).astype(np.float32)


def scrape(d=0.8):
    n = int(d * SR); t = np.arange(n) / SR
    s = hp_fast(lp_fast(noise(d) * (0.5 + 0.5 * np.sin(2 * np.pi * 13 * t)) * np.sin(np.pi * t / d), 5000), 1500)
    return (s * 0.6 + np.sin(2 * np.pi * 1870 * t) * np.exp(-t * 3) * 0.2).astype(np.float32)


def ting():
    n = int(1.2 * SR); t = np.arange(n) / SR
    return (sum(np.sin(2 * np.pi * f * t) * np.exp(-t * k) for f, k in [(2093, 4), (3136, 6), (4186, 8)]) * 0.3).astype(np.float32)


def sting():
    """the twist hit: sub drop + noise thump + low brass stab"""
    n = int(2.0 * SR); t = np.arange(n) / SR
    s = np.sin(2 * np.pi * 41 * t) * np.exp(-t * 1.5) * 1.2 + lp_fast(noise(2.0), 900) * np.exp(-t * 6) * 0.8
    stab = brass([midi(45), midi(48), midi(51)], 1.4); s[: len(stab)] += stab * 2.2 * np.exp(-np.arange(len(stab)) / SR * 2)
    return s.astype(np.float32)


def creak(d=0.6, f0=140):
    n = int(d * SR); t = np.arange(n) / SR
    ph = np.cumsum(f0 * (1 + 0.35 * np.sin(2 * np.pi * 1.3 * t / d))) / SR; pulses = (np.mod(ph, 1) < 0.08).astype(np.float32)
    return hp_fast(lp_fast(pulses * (0.6 + 0.4 * rng.random(n).astype(np.float32)), 2200) * np.sin(np.pi * t / d), 200) * 2.5


def snap():
    d = 0.5; n = int(d * SR); t = np.arange(n) / SR
    return (hp_fast(noise(d), 800) * np.exp(-t * 18) * 1.4 + np.pad(thunk(120, 0.4), (0, n - int(0.4 * SR))) * 0.6).astype(np.float32)


def splash(d=1.0):
    n = int(d * SR); t = np.arange(n) / SR
    return (lp_fast(noise(d), 4000) * (np.exp(-t * 4) * np.minimum(1, t / 0.01)) + lp_fast(noise(d), 400) * np.exp(-t * 7) * 1.5).astype(np.float32)


def whoosh(d=0.5):
    n = int(d * SR); t = np.arange(n) / SR
    return (lp_fast(noise(d), 1500) * np.sin(np.pi * t / d) ** 2 * 0.6).astype(np.float32)


def pop():
    n = int(0.12 * SR); t = np.arange(n) / SR; f = 900 * np.exp(-t * 25) + 200
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 30)).astype(np.float32)


def boing(d=0.5):
    n = int(d * SR); t = np.arange(n) / SR; f = 180 + 120 * np.sin(2 * np.pi * 9 * t) * np.exp(-t * 4)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 5)).astype(np.float32)


def coin():
    a, b = pluck(988, 0.08, 0.2), pluck(1319, 0.35, 0.2)
    return np.concatenate([a, b]).astype(np.float32)


def knock(times=3, gap=0.18):
    out = np.zeros(int((times * gap + 0.3) * SR), np.float32)
    for k in range(times):
        s = thunk(170, 0.15); i = int(k * gap * SR); out[i:i + len(s)] += s
    return out


def snore(d=1.1):
    n = int(d * SR); t = np.arange(n) / SR
    buzz = (np.mod(np.cumsum(60 + 25 * np.sin(np.pi * t / d)) / SR, 1) < 0.3).astype(np.float32)
    return (lp_fast(buzz * 0.5 + noise(d) * 0.15, 700) * np.sin(np.pi * t / d) ** 2).astype(np.float32)


def leaves(d):
    n = int(d * SR); t = np.arange(n) / SR
    return (hp_fast(lp_fast(noise(d), 6000), 2500) * (0.3 + 0.3 * np.sin(2 * np.pi * 0.7 * t) ** 2) * np.minimum(1, t / 0.4) * np.minimum(1, (d - t) / 0.4)).astype(np.float32)


def water(d):
    n = int(d * SR); t = np.arange(n) / SR
    return (lp_fast(noise(d), 900) * 0.5 + hp_fast(lp_fast(noise(d), 3000), 1200) * 0.15 * (0.6 + 0.4 * np.sin(2 * np.pi * 0.4 * t))).astype(np.float32)


def wind(d):
    n = int(d * SR); t = np.arange(n) / SR
    return (lp_fast(noise(d), 700) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.23 * t + 1) ** 2) * np.minimum(1, t / 0.6) * np.minimum(1, (d - t) / 0.6) * 0.6).astype(np.float32)


def rain(d):
    n = int(d * SR); t = np.arange(n) / SR
    return (hp_fast(noise(d), 1800) * 0.25 * np.minimum(1, t / 0.5) * np.minimum(1, (d - t) / 0.5)).astype(np.float32)


def crowd(d):
    """murmur of a crowd / office (band-passed babble)"""
    n = int(d * SR); t = np.arange(n) / SR
    s = sum(lp_fast(noise(d), 900) * (0.5 + 0.5 * np.sin(2 * np.pi * rng.uniform(1, 4) * t + rng.uniform(0, 6))) for _ in range(4))
    return (hp_fast(s.astype(np.float32), 250) * 0.3 * np.minimum(1, t / 0.5) * np.minimum(1, (d - t) / 0.5)).astype(np.float32)


def bell_ring():
    return (bell_tone(523, 2.0) + 0.6 * np.pad(bell_tone(659, 1.6), (int(0.4 * SR), 0))[: int(2.0 * SR)]).astype(np.float32)


def clock_tick(d, bpm=60):
    out = np.zeros(int(d * SR), np.float32); s = hp_fast(thunk(1800, 0.04), 1000)
    for k in range(int(d * bpm / 60)):
        i = int(k * 60 / bpm * SR); out[i:i + len(s)] += s[: len(out) - i] * (1 if k % 2 else 0.7)
    return out

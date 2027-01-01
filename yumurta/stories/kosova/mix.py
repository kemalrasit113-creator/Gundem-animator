# mix.py — original score + sound effects synthesized with numpy, mixed under the voice.
#   python mix.py <story_dir>
# Reads <story>/voice/voice.wav and <story>/audio/cues.json (written by render.mjs), writes <story>/audio/mix.wav
# (+ music.wav / sfx.wav stems). No samples, no libraries beyond numpy + ffmpeg.
import sys, json, subprocess, pathlib
import numpy as np

SR = 48000
story = pathlib.Path(sys.argv[1])
cues = json.load(open(story / 'audio' / 'cues.json', encoding='utf-8'))
DUR = cues['DUR']
N = int(DUR * SR)
rng = np.random.default_rng(7)

def load(p):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(p), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()
def save(p, x):
    x = np.clip(x, -1, 1); st = np.stack([x, x], 1) if x.ndim == 1 else x
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', str(p)], input=st.astype(np.float32).tobytes(), check=True)
def band(x, lo, hi):            # FFT band-pass with soft edges
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    m = 1 / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4); return np.fft.irfft(X * m, len(x))
def env_ad(n, a, d):            # attack / exponential decay envelope (seconds)
    t = np.arange(n) / SR; return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / max(d, 1e-4))
def put(buf, t, x, g=1.0):
    i = int(t * SR); j = min(len(buf), i + len(x))
    if i < len(buf) and j > i: buf[i:j] += x[:j - i] * g

# ------------------------------------------------------------------ instruments
_PL = {}
def pluck(freq, dur=1.2, bright=.5):            # Karplus-Strong: an oud-like string (cached per note)
    key = (round(freq, 1), dur, bright)
    if key in _PL: return _PL[key]
    _PL[key] = _pluck(freq, dur, bright); return _PL[key]
def _pluck(freq, dur, bright):
    n = int(dur * SR); p = int(SR / freq)
    buf = rng.uniform(-1, 1, p) * 1.0; out = np.zeros(n)
    for i in range(n):
        out[i] = buf[i % p]
        buf[i % p] = .5 * (buf[i % p] + buf[(i + 1) % p]) * (.994 + bright * .004)
    return out * env_ad(n, .002, dur * .5)
def drum(kind='dum'):                            # frame drum: dum (low) / tek (slap)
    n = int(.4 * SR); t = np.arange(n) / SR
    if kind == 'dum': return np.sin(2 * np.pi * (70 + 60 * np.exp(-t * 30)) * t) * env_ad(n, .001, .16) * .9
    return band(rng.standard_normal(n), 1500, 6000) * env_ad(n, .0005, .03) * .5 + np.sin(2 * np.pi * 330 * t) * env_ad(n, .001, .04) * .2
def pad(freq, dur, amp=.08):                     # soft drone: detuned saws, low-passed
    n = int(dur * SR); t = np.arange(n) / SR
    x = sum(((t * freq * d) % 1 * 2 - 1) for d in (1, 1.004, .997, 2.002))
    x = band(x, 40, 900) * amp
    fade = np.minimum(1, np.minimum(t / .8, (dur - t) / .8)); return x * fade

# ------------------------------------------------------------------ score: one mood per section of the story
words = json.load(open(story / 'voice' / 'words.json', encoding='utf-8'))['words']
secs = json.load(open(story / 'voice' / 'sections.json', encoding='utf-8'))
S0 = {s['id']: words[s['word']]['start'] for s in secs}
order = [s['id'] for s in secs]
def sec_at(t):
    cur = order[0]
    for i in order:
        if S0[i] - .3 <= t: cur = i
    return cur
HZ = {'D2': 73.4, 'A2': 110.0, 'D3': 146.8, 'Eb3': 155.6, 'E3': 164.8, 'F3': 174.6, 'F#3': 185.0, 'G3': 196.0, 'A3': 220.0, 'Bb3': 233.1, 'B3': 246.9, 'C4': 261.6, 'C#4': 277.2, 'D4': 293.7, 'Eb4': 311.1, 'E4': 329.6, 'F4': 349.2, 'F#4': 370.0, 'G4': 392.0, 'A4': 440.0, 'Bb4': 466.2, 'C5': 523.3, 'D5': 587.3}
HICAZ = ['D4', 'Eb4', 'F#4', 'G4', 'A4', 'G4', 'F#4', 'Eb4', 'D4', 'C4', 'Bb3', 'C4']
RAST = ['D4', 'E4', 'F#4', 'G4', 'A4', 'B3', 'A4', 'G4', 'F#4', 'E4']
SAD = ['A3', 'C4', 'D4', 'F4', 'E4', 'D4', 'C4', 'A3']
MOOD = {   # bpm, melody, notes per beat (0 = none), drums (0 none, 1 soft, 2 march, 3 battle), pad root, level
  'giris': (96, HICAZ, .5, 2, 'D2', .26), 'murad': (84, RAST, .5, 1, 'D2', .24), 'lazar': (88, HICAZ, .5, 1, 'D2', .22), 'ova': (90, HICAZ, .5, 2, 'D2', .24), 'hucum': (120, HICAZ, 1, 3, 'D2', .26), 'bayezid': (124, HICAZ, 1, 3, 'D2', .26), 'suikast': (64, SAD, .25, 0, 'A2', .2),
  'plan': (92, HICAZ, .5, 1, 'D2', .22),
  'sonra': (72, SAD, .25, 0, 'A2', .2), 'final': (80, RAST, .5, 1, 'D2', .22)}
music = np.zeros(N)
t = 0.0; k = 0; prev = None
while t < DUR - 1:
    s = sec_at(t); bpm, mel, npb, dr, root, lv = MOOD.get(s, MOOD['plan']); beat = 60 / bpm
    if s != prev: put(music, S0.get(s, 0), pad(HZ[root], min(60, (S0[order[order.index(s) + 1]] if order.index(s) + 1 < len(order) else DUR) - S0.get(s, 0)) + .5, .07)); prev = s
    b = int(round(t / beat * 2))   # half-beats
    if npb and b % {1: 1, .5: 2, .25: 4}[npb] == 0:
        put(music, t, pluck(HZ[mel[k % len(mel)]], 1.1, .6), lv); k += 1
    if dr == 1 and b % 4 == 0: put(music, t, drum('dum'), .35)
    if dr == 2:
        if b % 4 == 0: put(music, t, drum('dum'), .55)
        if b % 4 == 2: put(music, t, drum('tek'), .3)
    if dr == 3:
        if b % 2 == 0: put(music, t, drum('dum'), .6)
        if b % 2 == 1: put(music, t, drum('tek'), .35)
    t += beat / 2
for f in ('D3', 'A3', 'D4', 'F#4'): put(music, DUR - 2.5, pluck(HZ[f], 2.0, .3), .32)
# rain: a soft noise bed while the story is on the wet field
rain = np.zeros(N)
for s in ():
    if s in S0:
        i0 = order.index(s); a = S0[s]; b = S0[order[i0 + 1]] if i0 + 1 < len(order) else DUR
        n = int((b - a) * SR); tt = np.arange(n) / SR
        put(rain, a, band(rng.standard_normal(n), 1500, 9000) * np.minimum(1, np.minimum(tt / 1.5, (b - a - tt) / 1.5)) * .05)

# ------------------------------------------------------------------ effects
sfx = np.zeros(N)
def noise(d): return rng.standard_normal(int(round(d * SR)))
def boom(t0, g=.6, f=48):
    nb = int(1.4 * SR); t2 = np.arange(nb) / SR
    x = np.sin(2 * np.pi * (f + 34 * np.exp(-t2 * 8)) * t2) * env_ad(nb, .003, .4) + band(noise(1.4), 60, 500) * env_ad(nb, .002, .15) * .5
    put(sfx, t0, x, g)
for c in cues['cues']:
    t0, ty, d = c['t'], c['type'], c.get('dur', 1.0)
    n = int(round(d * SR)); tt = np.arange(n) / SR
    if ty == 'whoosh':
        x = noise(.45); t2 = np.arange(len(x)) / SR; put(sfx, t0, band(x, 300, 3500) * np.sin(np.pi * t2 / .45) ** 2, .28)
    elif ty == 'boom': boom(t0, .7)
    elif ty == 'cannons':
        for i in range(9): boom(t0 + i * .06 + rng.uniform(0, .05), .5 - i * .03, 40 + rng.uniform(0, 20))
    elif ty == 'muskets':
        for i in range(30):
            nb = int(.12 * SR); put(sfx, t0 + rng.uniform(0, .5), band(noise(.12), 800, 6000)[:nb] * env_ad(nb, .0005, .02), .35)
    elif ty == 'gallop':
        for i in range(int(d * 7)):
            nb = int(.08 * SR); t2 = np.arange(nb) / SR
            x = np.sin(2 * np.pi * (120 + 60 * np.exp(-t2 * 40)) * t2) * env_ad(nb, .001, .03)
            put(sfx, t0 + i / 7 + rng.uniform(0, .03), x, .3 * min(1, i / 5 + .2))
        put(sfx, t0, band(noise(d), 60, 300) * np.minimum(1, tt / 1.0) * .4, .5)
    elif ty == 'crash':
        for i in range(6):
            nb = int(.3 * SR); t2 = np.arange(nb) / SR
            put(sfx, t0 + i * .12, band(noise(.3), 300, 3000)[:nb] * env_ad(nb, .001, .05) + np.sin(2 * np.pi * 110 * t2) * env_ad(nb, .002, .1) * .4, .45)
        put(sfx, t0 + .5, band(noise(1.5), 200, 4000) * env_ad(int(1.5 * SR), .05, .5), .3)
    elif ty == 'splash':
        nb = int(1.3 * SR); put(sfx, t0, band(noise(1.3), 300, 6000) * env_ad(nb, .01, .35), .5); boom(t0, .25, 70)
    elif ty == 'rain':
        put(sfx, t0, band(noise(d), 1500, 9000) * np.minimum(1, np.minimum(tt / 1.2, (d - tt) / 1.2)) * .06, 1.0)
    elif ty == 'title':
        boom(t0, .6, 44)
        nb = int(2.4 * SR); t2 = np.arange(nb) / SR
        put(sfx, t0 + .1, sum(np.sin(2 * np.pi * f * t2) * env_ad(nb, .02 + i * .05, 1.0) for i, f in enumerate([587.3, 740, 880, 1174.7])) / 4, .25)
for s in ():
    if s in S0:
        i0 = order.index(s); a = S0[s]; b = S0[order[i0 + 1]] if i0 + 1 < len(order) else DUR
        n = int((b - a) * SR); tt = np.arange(n) / SR
        put(rain, a, band(rng.standard_normal(n), 150, 900) * (.6 + .4 * np.sin(tt * .7)) * np.minimum(1, np.minimum(tt / 2, (b - a - tt) / 2)) * .05)
sfx += rain

# ------------------------------------------------------------------ mix: voice on top, music ducked under it
voice = load(story / 'voice' / 'voice.wav'); voice = np.pad(voice, (0, max(0, N - len(voice))))[:N]
def movavg(x, w):                 # moving average via cumulative sum (np.convolve is O(N*w): far too slow on minutes of audio)
    c = np.cumsum(np.concatenate([np.zeros(w // 2 + 1), x, np.zeros(w // 2 + 1)])); return ((c[w:] - c[:-w]) / w)[:len(x)]
win = int(.05 * SR); ve = np.sqrt(np.maximum(movavg(voice ** 2, win), 0))
active = movavg((ve > .02).astype(float), int(.25 * SR))
duck = 1 - .45 * np.clip(active, 0, 1)
def rms(x): return np.sqrt(np.mean(x[np.abs(x) > 1e-5] ** 2)) if np.any(np.abs(x) > 1e-5) else 1
vr = rms(voice)
music *= (vr / rms(music)) * 10 ** (-17 / 20)        # music ~17 dB under the voice (before ducking)
sfx *= (vr / max(rms(sfx), 1e-6)) * 10 ** (-16 / 20)  # effects ~11 dB under in LUFS terms
mix = voice + music * duck + sfx
fade = np.ones(N); fl = int(.3 * SR); fade[-fl:] = np.linspace(1, 0, fl); mix *= fade
out = story / 'audio'
save(out / 'music.wav', music * duck); save(out / 'sfx.wav', sfx)
save(out / 'premix.wav', mix / max(1e-6, np.abs(mix).max()) * .7)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(out / 'premix.wav'), '-af', 'loudnorm=I=-14:TP=-2.3:LRA=11,aresample=48000', str(out / 'mix.wav')], check=True)
print('OK mix.wav', round(DUR, 2), 's')

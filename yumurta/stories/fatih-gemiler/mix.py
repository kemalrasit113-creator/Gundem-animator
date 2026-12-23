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
def pluck(freq, dur=1.2, bright=.5):            # Karplus-Strong: an oud-like string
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

# ------------------------------------------------------------------ score (Hicaz on D, 112 bpm): night march, a light room, a bright dawn
HZ = {'D3': 146.8, 'Eb3': 155.6, 'F#3': 185.0, 'G3': 196.0, 'A3': 220.0, 'Bb3': 233.1, 'C4': 261.6, 'D4': 293.7, 'Eb4': 311.1, 'F#4': 370.0, 'G4': 392.0, 'A4': 440.0, 'A2': 110.0, 'D2': 73.4, 'E4': 329.6, 'B3': 246.9}
music = np.zeros(N)
beat = 60 / 112
ws = sorted(c['t'] for c in cues['cues'] if c['type'] == 'whoosh')
room = next((c['t'] for c in cues['cues'] if c['type'] == 'cut'), DUR * .6)
dawn = ws[2] if len(ws) > 2 else room + 3.4
night = ['D4', 'Eb4', 'F#4', 'G4', 'F#4', 'Eb4', 'D4', 'C4', 'Bb3', 'A3', 'Bb3', 'C4']
light = ['D4', 'E4', 'F#4', 'A4', 'F#4', 'E4']
day = ['A3', 'D4', 'F#4', 'A4', 'G4', 'F#4', 'Eb4', 'D4']
t = 0.0; k = 0
while t < DUR - .6:
    sec = 'night' if t < room else 'room' if t < dawn else 'dawn'
    b = int(round(t / beat))
    mel = night if sec == 'night' else light if sec == 'room' else day
    if b % 2 == 0: put(music, t, pluck(HZ[mel[k % len(mel)]], 1.0, .6), .3 if sec != 'room' else .22); k += 1
    if sec == 'room' and b % 2 == 1: put(music, t, pluck(HZ['A3'], .5, .9), .14)
    if sec != 'room':
        if b % 4 in (0, 1): put(music, t, drum('dum'), .55 if b % 4 == 0 else .35)
        if b % 4 == 2: put(music, t, drum('tek'), .35)
        if b % 4 == 3: put(music, t + beat / 2, drum('tek'), .22)
    t += beat
put(music, 0, pad(HZ['D2'], room + .3, .08))
put(music, dawn, pad(HZ['A2'], DUR - dawn, .07)); put(music, dawn, pad(HZ['D3'], DUR - dawn, .05))
for f in ('D3', 'A3', 'D4', 'F#4'): put(music, DUR - 1.5, pluck(HZ[f], 1.5, .3), .32)

# ------------------------------------------------------------------ effects
sfx = np.zeros(N)
def noise(d): return rng.standard_normal(int(round(d * SR)))
for c in cues['cues']:
    t0, ty, d = c['t'], c['type'], c.get('dur', 1.0)
    n = int(round(d * SR)); tt = np.arange(n) / SR
    if ty == 'whoosh':
        x = noise(.45); t2 = np.arange(len(x)) / SR
        x = band(x, 300, 3500) * np.sin(np.pi * t2 / .45) ** 2; put(sfx, t0, x, .35)
    elif ty == 'cut':
        put(sfx, t0, np.sin(2 * np.pi * 90 * np.arange(int(.3 * SR)) / SR) * env_ad(int(.3 * SR), .002, .08), .3)
    elif ty == 'boom':
        nb = int(1.2 * SR); t2 = np.arange(nb) / SR
        x = np.sin(2 * np.pi * (48 + 30 * np.exp(-t2 * 8)) * t2) * env_ad(nb, .003, .35) + band(noise(1.2), 60, 400) * env_ad(nb, .002, .12) * .4
        put(sfx, t0, x, .6)
    elif ty == 'chain':                          # iron links jerking taut: a clank and a ring
        nb = int(.9 * SR); t2 = np.arange(nb) / SR
        for i, dt in enumerate([0, .07, .16]):
            x = band(noise(.9), 900, 6000)[:nb] * env_ad(nb, .0005, .02) + sum(np.sin(2 * np.pi * f * t2) * env_ad(nb, .001, .18) * a for f, a in [(620, .5), (1310, .35), (2240, .2)])
            put(sfx, t0 + dt, x, .45 - i * .1)
        put(sfx, t0, band(noise(.5), 40, 300) * env_ad(int(.5 * SR), .002, .12), .5)
    elif ty == 'laugh':                          # a few short "ha"s: band noise bursts with a voiced pitch
        for i in range(int(d * 4.5)):
            nb = int(.13 * SR); t2 = np.arange(nb) / SR; f0 = 180 + 25 * np.sin(i)
            x = (np.sign(np.sin(2 * np.pi * f0 * t2)) * .3 + band(noise(.13), 600, 2600)[:nb]) * np.sin(np.pi * t2 / .13) ** 2
            put(sfx, t0 + i / 4.5, band(x, 200, 3000), .18)
    elif ty == 'thuds':                          # logs dropped one by one on the ground
        for i in range(int(d * 4)):
            nb = int(.25 * SR); t2 = np.arange(nb) / SR
            x = np.sin(2 * np.pi * (95 + 40 * np.exp(-t2 * 25)) * t2) * env_ad(nb, .001, .07) + band(noise(.25), 200, 1400)[:nb] * env_ad(nb, .001, .03) * .5
            put(sfx, t0 + i / 4 + rng.uniform(0, .05), x, .5)
    elif ty == 'pour':                           # oil glugging out of a bucket
        x = band(noise(d), 250, 1200) * .3
        for i in range(int(d * 9)):
            nb = int(.07 * SR); t2 = np.arange(nb) / SR; f = rng.uniform(220, 420)
            j = int(i / 9 * SR); x[j:j + nb] += (np.sin(2 * np.pi * np.linspace(f, f * 1.7, nb) * t2) * env_ad(nb, .003, .02))[:max(0, min(nb, n - j))]
        put(sfx, t0, x * np.minimum(1, np.minimum(tt / .1, (d - tt) / .2)), .35)
    elif ty == 'creak':                          # timber and rope under strain, the logs rolling
        x = band(noise(d), 80, 500) * (.6 + .4 * np.sin(2 * np.pi * 1.3 * tt))
        for i in range(int(d * 1.6)):
            nb = int(.35 * SR); t2 = np.arange(nb) / SR; f = rng.uniform(140, 260)
            cr = np.sign(np.sin(2 * np.pi * f * t2 * (1 + .3 * t2))) * (np.sin(2 * np.pi * 23 * t2) > .4) * np.sin(np.pi * t2 / .35)
            j = int(i / 1.6 * SR); x[j:j + nb] += band(cr, 200, 2000)[:max(0, min(nb, n - j))] * .5
        put(sfx, t0, x * np.minimum(1, np.minimum(tt / .3, (d - tt) / .3)), .3)
    elif ty == 'roll':
        x = band(noise(d), 60, 400) * (.7 + .3 * np.sin(2 * np.pi * 6 * tt)); put(sfx, t0, x * np.minimum(1, np.minimum(tt / .15, (d - tt) / .2)), .3)
    elif ty == 'gasp':
        nb = int(.5 * SR); t2 = np.arange(nb) / SR; x = band(noise(.5), 700, 4000)[:nb] * np.minimum(1, t2 / .03) * np.exp(-t2 * 9); put(sfx, t0, x, .3)
    elif ty == 'horn':                           # a low brass call at dawn (two notes)
        for f, dt, dl in [(146.8, 0, .55), (220.0, .5, 1.1)]:
            nb = int(dl * SR); t2 = np.arange(nb) / SR
            x = sum(np.sin(2 * np.pi * f * h * t2 + .3 * np.sin(2 * np.pi * 5 * t2)) / h ** 1.2 for h in range(1, 7)) * np.minimum(1, t2 / .06) * np.minimum(1, (dl - t2) / .15)
            put(sfx, t0 + dt, x, .14)
    elif ty == 'shimmer':
        nb = int(2.2 * SR); t2 = np.arange(nb) / SR
        x = sum(np.sin(2 * np.pi * f * t2) * env_ad(nb, .01 + i * .06, .9) for i, f in enumerate([1174.7, 1480, 1760, 2349.3])) / 4
        put(sfx, t0, x, .22)

# ------------------------------------------------------------------ mix: voice on top, music ducked under it
voice = load(story / 'voice' / 'voice.wav'); voice = np.pad(voice, (0, max(0, N - len(voice))))[:N]
win = int(.05 * SR); ve = np.sqrt(np.convolve(voice ** 2, np.ones(win) / win, mode='same'))
active = np.convolve((ve > .02).astype(float), np.ones(int(.25 * SR)) / int(.25 * SR), mode='same')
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

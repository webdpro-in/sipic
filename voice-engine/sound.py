"""Original music, sound effects and the final mix. Everything here is synthesised, so there is nothing to license.
usage: sound.py plan.json   -> writes plan.out (48 kHz stereo WAV) and prints a JSON report"""
import json, subprocess, sys
import numpy as np
from scipy import signal
from scipy.io import wavfile
SR = 48000
rng = np.random.default_rng(7)
db = lambda x: 10 ** (x / 20)

def load(path, ff):
    raw = subprocess.run([ff, '-v', 'error', '-i', path, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)
def env(n, a, d, s=0.0, r=0.0):
    t = np.arange(n) / SR
    e = np.minimum(1, t / max(a, 1e-4)) * (s + (1 - s) * np.exp(-np.maximum(0, t - a) / max(d, 1e-4)))
    if r > 0: k = min(n, int(r * SR)); e[-k:] *= np.linspace(1, 0, k) ** 1.5
    return e
def filt(x, kind, f, order=2):
    return signal.sosfilt(signal.butter(order, np.clip(np.asarray(f) / (SR / 2), 1e-4, .98), kind, output='sos'), x, axis=0)
def stereo(x, pan=0.0):
    a = (pan + 1) * np.pi / 4
    return np.stack([x * np.cos(a) * 1.414, x * np.sin(a) * 1.414], 1)
def ir(sec, bright=6000, seed=1):
    r = np.random.default_rng(seed); n = int(sec * SR); t = np.arange(n) / SR
    x = r.standard_normal((n, 2)) * np.exp(-6.2 * t / sec)[:, None]
    x = filt(x, 'low', bright); x = filt(x, 'high', 220); x[:int(.012 * SR)] *= np.linspace(0, 1, int(.012 * SR))[:, None]
    return x / np.sqrt((x ** 2).sum(0))
def reverb(x, sec=2.4, bright=6000): return np.stack([signal.fftconvolve(x[:, c], ir(sec, bright)[:, c])[:len(x)] for c in (0, 1)], 1)
def add(buf, x, t, g=1.0):
    i = int(round(t * SR)); j = max(0, -i); i = max(0, i); n = min(len(buf) - i, len(x) - j)
    if n > 0: buf[i:i + n] += x[j:j + n] * g
hz = lambda m: 440 * 2 ** ((m - 69) / 12)

# ---------- instruments ----------
def pad(m, dur, bright):
    n = int((dur + 1.6) * SR); t = np.arange(n) / SR; o = np.zeros((n, 2))
    for k, det in enumerate((-.09, -.03, .04, .1)):
        f = hz(m + det); ph = rng.random() * 6.28; x = np.zeros(n)
        for h in range(1, 9): x += np.sin(2 * np.pi * f * h * t + ph * h) / h ** 1.55
        o += stereo(x, (-.8, -.3, .35, .8)[k])
    o = filt(o, 'low', 500 + bright * 2600)
    return o * (env(n, min(.9, dur * .35), 99, 1, 1.5) * (1 + .06 * np.sin(2 * np.pi * .23 * t)))[:, None] * .1
def keys(m, dur, vel):
    n = int(min(5, dur + 2.2) * SR); t = np.arange(n) / SR; f = hz(m); x = np.zeros(n)
    for h, a in enumerate((1, .42, .2, .09, .05, .025), 1): x += a * np.sin(2 * np.pi * f * h * (1 + .00035 * h * h) * t) * np.exp(-t * (.9 + h * .75) * (f / 260) ** .4)
    ham = filt(rng.standard_normal(n), 'band', [900, 2600]) * np.exp(-t * 90) * .05
    return stereo((x + ham) * np.minimum(1, t / .006) * vel * .34, (m - 66) / 40)
def pluck(m, vel, pan):
    n = int(.9 * SR); t = np.arange(n) / SR; f = hz(m)
    x = np.sin(2 * np.pi * f * t + 1.7 * np.exp(-t * 16) * np.sin(2 * np.pi * f * 2 * t)) * np.exp(-t * 6.5) + .25 * np.sin(4 * np.pi * f * t) * np.exp(-t * 13)
    return stereo(x * np.minimum(1, t / .002) * vel * .26, pan)
def bass(m, dur, drive):
    n = int((dur + .08) * SR); t = np.arange(n) / SR; f = hz(m)
    x = np.sin(2 * np.pi * f * t) + .32 * np.sin(4 * np.pi * f * t) + drive * .2 * signal.sawtooth(2 * np.pi * f * t)
    return stereo(filt(np.tanh(x * 1.2), 'low', 420 + drive * 700) * env(n, .008, dur * .9, .35, .07) * .36)
def kick(soft):
    n = int(.42 * SR); t = np.arange(n) / SR; f = 46 + (90 if soft else 130) * np.exp(-t * 34)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 8.5)
    if not soft: x += filt(rng.standard_normal(n), 'high', 2500) * np.exp(-t * 260) * .2
    return stereo(np.tanh(x * 1.5) * .62)
def hat(open_=False):
    n = int((.22 if open_ else .06) * SR); t = np.arange(n) / SR
    return stereo(filt(rng.standard_normal(n), 'high', 7600, 4) * np.exp(-t * (16 if open_ else 75)) * .13, .25)
def clap():
    n = int(.3 * SR); t = np.arange(n) / SR; e = np.exp(-t * 20) * .7 + sum(np.exp(-np.maximum(0, t - d) * 190) * (t >= d) for d in (0, .011, .023)) * .5
    return stereo(filt(rng.standard_normal(n), 'band', [950, 5200]) * e * .24)
def rim(v=0):
    n = int(.12 * SR); t = np.arange(n) / SR; f = 1750 * (1 + .05 * v)
    return stereo((np.sin(2 * np.pi * f * t) * np.exp(-t * 95) + filt(rng.standard_normal(n), 'band', [1500, 7000]) * np.exp(-t * 120) * .7) * .2, .18)
def stomp():
    n = int(.5 * SR); t = np.arange(n) / SR; x = np.sin(2 * np.pi * np.cumsum(62 + 70 * np.exp(-t * 40)) / SR) * np.exp(-t * 13) + filt(rng.standard_normal(n), 'low', 700) * np.exp(-t * 30) * .5
    return stereo(np.tanh(x * 1.6) * .6)
def sub(m, dur):
    n = int((dur + .1) * SR); t = np.arange(n) / SR; f = hz(m); g = f * (1 - .06 * np.exp(-t * 22))
    return stereo(np.tanh(np.sin(2 * np.pi * np.cumsum(g) / SR) * 1.5) * env(n, .012, dur * 1.2, .5, .09) * .42)
def shaker():
    n = int(.09 * SR); t = np.arange(n) / SR
    return stereo(filt(rng.standard_normal(n), 'band', [4800, 11000]) * np.sin(np.pi * np.minimum(1, t / .09)) ** 2 * .09, -.3)

MOODS = {  # minor?, progression as (degree root, chord intervals), tone
    'calm':      dict(prog=[(0, (0, 4, 7, 11)), (9, (0, 3, 7, 10)), (5, (0, 4, 7, 11)), (7, (0, 5, 7, 12))], drums=0, arp=.35, keys=1, pad=1, bright=.35),
    'confident': dict(prog=[(0, (0, 4, 7, 14)), (7, (0, 4, 7, 12)), (9, (0, 3, 7, 10)), (5, (0, 4, 7, 14))], drums=1, arp=.8, keys=.7, pad=.8, bright=.6),
    'cinematic': dict(prog=[(0, (0, 3, 7, 14)), (8, (0, 4, 7, 11)), (3, (0, 4, 7, 12)), (10, (0, 4, 7, 14))], drums=.7, arp=.35, keys=.8, pad=1.2, bright=.45),
    'playful':   dict(prog=[(0, (0, 4, 7, 9)), (5, (0, 4, 7, 9)), (2, (0, 3, 7, 10)), (7, (0, 4, 7, 10))], drums=1, arp=1, keys=.4, pad=.4, bright=.8),
    'minimal':   dict(prog=[(0, (0, 7, 12, 14)), (0, (0, 5, 7, 12)), (9, (0, 7, 10, 15)), (5, (0, 7, 12, 16))], drums=.5, arp=.6, keys=.8, pad=.45, bright=.4),
    'driving':   dict(prog=[(0, (0, 3, 7, 12)), (0, (0, 3, 7, 10)), (8, (0, 4, 7, 12)), (10, (0, 4, 7, 12))], drums=1.2, arp=1, keys=.2, pad=.7, bright=.75),
    'tech':      dict(prog=[(0, (0, 3, 7, 14)), (8, (0, 4, 7, 11)), (10, (0, 4, 7, 14)), (5, (0, 3, 7, 10))], drums=1, arp=.75, keys=.45, pad=.9, bright=.5, groove='garage'),
    'stomp':     dict(prog=[(0, (0, 7, 12, 14)), (0, (0, 7, 12, 14)), (10, (0, 4, 7, 12)), (5, (0, 7, 12, 14))], drums=1.35, arp=.25, keys=.2, pad=.35, bright=.5, groove='stomp'),
    'warm':      dict(prog=[(5, (0, 4, 7, 11)), (7, (0, 4, 7, 10)), (4, (0, 3, 7, 10)), (9, (0, 3, 7, 10))], drums=.6, arp=.5, keys=1, pad=.8, bright=.45),
}
NOTE = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)
def music(m, dur, bpm):
    global rng
    rng = np.random.default_rng(m.get('seed', 11)); M = MOODS[m.get('mood', 'confident')]
    k = m.get('key', 'D'); root = NOTE.get(k[0].upper(), 2) + (1 if '#' in k else -1 if 'b' in k[1:] else 0)
    beat = 60 / bpm; bar = 4 * beat; n = int((dur + 3) * SR); L = {x: np.zeros((n, 2)) for x in ('pad', 'keys', 'arp', 'bass', 'drums')}
    pts = m.get('energy') or [[0, .5]]; ts = [p[0] for p in pts]; es = [p[1] for p in pts]
    E = lambda t: float(np.interp(t, ts, es)); bars = int(np.ceil(dur / bar)); last = max(0, bars - 1) if dur - (bars - 1) * bar > bar * .45 else max(0, bars - 2)
    kk, sk, hh, ho, cl, sh = kick(False), kick(True), hat(), hat(True), clap(), shaker(); rims = [rim(0), rim(3)]; st_ = stomp()
    for b in range(bars):
        t0 = b * bar; e = E(t0 + bar * .4); fin = b >= last
        deg, iv = (M['prog'][0] if fin else M['prog'][b % 4]); r = root + deg; r = r - 12 if r > 7 else r
        ch = [48 + r + i for i in iv]; ch = [c + 12 if c < 53 else c for c in ch]
        length = (dur - t0 + 1.5) if fin else bar
        if fin and b > last: break
        for c in ch: add(L['pad'], pad(c, length, M['bright'] * (.4 + e)), t0, M['pad'] * (.55 + .45 * e))
        for i, c in enumerate(sorted(ch)): add(L['keys'], keys(c + 12, length, .55 + .25 * rng.random()), t0 + i * .018 + rng.random() * .006, M['keys'] * .8)
        if not fin and M['keys'] > .5:
            for st in rng.choice([1.5, 2, 2.5, 3, 3.5], 2 if e > .3 else 1, replace=False): add(L['keys'], keys(int(rng.choice(ch)) + 24, beat, .3 + .2 * rng.random()), t0 + st * beat, M['keys'] * .75)
        if fin: add(L['bass'], bass(36 + (r % 12) - (12 if r % 12 > 7 else 0), min(length, 2.5), .1), t0, .8); add(L['drums'], sk, t0, .8 if e > .3 else 0); continue
        ga = np.clip((e - .25) / .35, 0, 1) * M['arp']
        if ga > .02:
            seq = [0, 2, 1, 3, 2, 1, 3, 2]; step = beat / 2 if e < .7 else beat / 4
            for i in range(int(round(bar / step))):
                if rng.random() < .9: add(L['arp'], pluck(ch[seq[i % 8] % len(ch)] + 12 + (12 if i % 8 == 6 else 0), (.75 if i % 4 == 0 else .5) * (.85 + .3 * rng.random()), .55 * np.sin(i * 1.3)), t0 + i * step, ga)
        gb = np.clip((e - .3) / .25, 0, 1); bn = 36 + (r % 12) - (12 if r % 12 > 7 else 0)
        if gb > .02:
            if M.get('groove') == 'garage':
                for q, ln, o in ((0, 1.1, 0), (1.5, .45, 0), (2.5, .7, 0), (3.33, .4, 7 if b % 2 else 12)): add(L['bass'], sub(bn + o, ln * beat), t0 + q * beat, gb * 1.05)
            else:
              for st, ln in (((0, 1.4), (1.5, .45), (2.5, 1.3)) if e < .7 else tuple((i * .5, .42) for i in range(8))): add(L['bass'], bass(bn, ln * beat, e * .6), t0 + st * beat, gb)
        gd = np.clip((e - .42) / .25, 0, 1) * M['drums']; groove = M.get('groove')
        if gd > .02 and groove == 'garage':   # two-step: the kick leaves room, the hats lean back, the bass answers
            for q, g in ((0, 1), (2.5, .85)) + (((1.75, .4),) if b % 2 else ()): add(L['drums'], kk if e > .55 else sk, t0 + q * beat, gd * g)
            for q in (1, 3): add(L['drums'], cl, t0 + q * beat, gd * .8); add(L['drums'], rims[q % 2], t0 + q * beat, gd * .7)
            if e > .6: add(L['drums'], rims[0], t0 + 3.67 * beat, gd * .35); add(L['drums'], ho, t0 + 1.5 * beat, gd * .55)
            for i in range(16): add(L['drums'], hh, t0 + (i + (.3 if i % 2 else 0)) * beat / 4, gd * (.85 if i % 4 == 2 else .42 if i % 2 else .3) * (.8 + .4 * rng.random()))
        elif gd > .02 and groove == 'stomp':
            for q, g in ((0, 1), (.75, .55), (2, 1), (2.75, .45)): add(L['drums'], st_, t0 + q * beat, gd * g)
            for q in (1, 3): add(L['drums'], cl, t0 + q * beat, gd); add(L['drums'], cl, t0 + q * beat + .013, gd * .5)
            for q in ((3.5, 3.75) if b % 2 else (1.5,)): add(L['drums'], rims[1], t0 + q * beat, gd * .8)
        elif gd > .02:
            for i in range(4):
                if e > .62 or i % 2 == 0: add(L['drums'], kk if e > .62 else sk, t0 + i * beat, gd)
                if e > .55 and i % 2 == 1: add(L['drums'], cl, t0 + i * beat, gd * .8)
                add(L['drums'], ho if e > .72 else hh, t0 + (i + .5) * beat, gd * .8)
            for i in range(16): add(L['drums'], sh, t0 + i * beat / 4 + (.012 if i % 2 else 0), gd * (.9 if i % 4 == 2 else .45) * np.clip((e - .5) * 3, 0, 1))
    # kick pumps the pads very slightly so the bed breathes with the beat
    a = np.abs(filt(L['drums'].mean(1), 'low', 110)); pump = 1 - .3 * np.clip(signal.lfilter([1], [1, -np.exp(-1 / (.11 * SR))], a) / 900, 0, 1)
    d = int(beat * .75 * SR); arp = L['arp']; e2 = np.zeros_like(arp)
    for q in range(1, 4): x = np.roll(arp, d * q, 0); x[:d * q] = 0; e2 += (x[:, ::-1] if q % 2 else x) * .36 ** q
    wet = reverb(L['pad'] * .5 + L['keys'] * .55 + (arp + e2) * .5 + L['drums'] * .05, 2.8, 5200)
    mx = (L['pad'] * .8 + L['bass']) * pump[:, None] + L['keys'] + arp + e2 * .7 + L['drums'] * .85 + wet * 1.5
    mx = filt(mx, 'high', 32)[:int(dur * SR)]; f = min(len(mx), int(min(1.8, dur * .2) * SR)); mx[-f:] *= (np.cos(np.linspace(0, np.pi, f)) * .5 + .5)[:, None]; g = int(.03 * SR); mx[:g] *= np.linspace(0, 1, g)[:, None]
    return mx

# ---------- effects ----------
def sweep(dur, f, bw, amp, seed=3):
    """Noise through a band that moves: f, bw and amp are functions of 0..1."""
    n = int(dur * SR); r = np.random.default_rng(seed); out = []
    for c in (0, 1):
        F, T, Z = signal.stft(r.standard_normal(n), SR, nperseg=2048, noverlap=1536); u = np.linspace(0, 1, Z.shape[1])
        Z *= np.exp(-.5 * ((np.log2(np.maximum(F, 20))[:, None] - np.log2(f(u))[None]) / bw(u)[None]) ** 2); x = signal.istft(Z, SR, nperseg=2048, noverlap=1536)[1][:n]; out.append(np.pad(x, (0, n - len(x))))
    o = np.stack(out, 1); o /= np.abs(o).max() + 1e-9; return o * amp(np.linspace(0, 1, n))[:, None]
bump = lambda c, w: (lambda u: np.exp(-.5 * ((u - c) / np.where(u < c, w, w * 1.3)) ** 2) * np.clip((1 - u) * 12, 0, 1) * np.clip(u * 40, 0, 1))
def sfx(kind, v=0):
    """returns (sound, peak offset): the cue time is where the sound should LAND."""
    t = lambda d: np.arange(int(d * SR)) / SR
    if kind == 'whoosh': return sweep(.95, lambda u: 260 * 2 ** (3.6 * np.exp(-((u - .48) / .3) ** 2)), lambda u: .75 + 0 * u, bump(.45, .15)) * .5, .42
    if kind == 'whoosh-soft': return sweep(1.2, lambda u: 300 * 2 ** (2.4 * np.exp(-((u - .5) / .34) ** 2)), lambda u: .9 + 0 * u, bump(.45, .19)) * .27, .5
    if kind == 'whoosh-low':
        s = sweep(1.5, lambda u: 90 * 2 ** (2.6 * np.exp(-((u - .5) / .3) ** 2)), lambda u: 1.0 + 0 * u, bump(.46, .17), 13) * .62; x = t(1.5); return s + stereo(np.sin(2 * np.pi * np.cumsum(38 + 26 * np.exp(-((x / 1.5 - .48) / .22) ** 2)) / SR) * bump(.48, .14)(x / 1.5) * .3), .7
    if kind == 'whip': return sweep(.42, lambda u: 700 * 2 ** (3.2 * np.exp(-((u - .5) / .26) ** 2)), lambda u: .6 + 0 * u, bump(.46, .11), 17) * .4, .2
    if kind == 'slide': return sweep(.5, lambda u: 900 * 2 ** (1.7 * u), lambda u: .5 + 0 * u, bump(.4, .18)) * .22, .15
    if kind == 'scroll': x = t(.03); f = 1500 * (1 + .05 * (v % 5)); return stereo((np.sin(2 * np.pi * f * x) * np.exp(-x * 260) + filt(np.random.default_rng(v).standard_normal(len(x)), 'high', 3000) * np.exp(-x * 420) * .5) * .17), 0
    if kind == 'tap': x = t(.12); return stereo((np.sin(2 * np.pi * np.cumsum(210 + 260 * np.exp(-x * 90)) / SR) * np.exp(-x * 52) + filt(np.random.default_rng(8).standard_normal(len(x)), 'band', [900, 3800]) * np.exp(-x * 300) * .6) * .34), 0
    if kind == 'glass':
        x = t(1.3); y = sum(a * np.sin(2 * np.pi * 1568 * k * x) * np.exp(-x * d) for k, a, d in ((1, 1, 7), (2.32, .5, 11), (4.25, .22, 18), (6.6, .1, 26))) * np.minimum(1, x / .001) * .13; z = stereo(y); return z + reverb(z, 1.4, 9000) * .6, 0
    if kind == 'tick': x = t(.05); k = 1 + .035 * (v % 6); return stereo((np.sin(2 * np.pi * 2900 * k * x) * np.exp(-x * 190) + .5 * np.sin(2 * np.pi * 5200 * x) * np.exp(-x * 320)) * .22), 0
    if kind == 'click': x = t(.09); y = filt(np.random.default_rng(5).standard_normal(len(x)), 'band', [1600, 6500]); return stereo((y * np.exp(-x * 420) + .7 * y * np.exp(-np.maximum(0, x - .045) * 520) * (x > .045) + np.sin(2 * np.pi * 420 * x) * np.exp(-x * 130) * .5) * .32), 0
    if kind == 'pop': x = t(.16); return stereo(np.sin(2 * np.pi * np.cumsum(340 + 520 * (1 - np.exp(-x * 45))) / SR) * np.exp(-x * 27) * np.minimum(1, x / .003) * .34), 0
    if kind == 'impact':
        x = t(2.4); y = np.sin(2 * np.pi * np.cumsum(38 + 95 * np.exp(-x * 19)) / SR) * np.exp(-x * 2.6); z = stereo(np.tanh(y * 1.7) * .75) + sweep(2.4, lambda u: 2600 * 2 ** (-3.2 * u), lambda u: 1.1 + 0 * u, lambda u: np.exp(-u * 13)) * .32; return z + reverb(z, 2.2, 3500) * .7, 0
    if kind == 'sub-drop': x = t(1.5); return stereo(np.sin(2 * np.pi * np.cumsum(34 + 60 * np.exp(-x * 3)) / SR) * env(len(x), .02, .5, 0, .3) * .75), 0
    if kind == 'riser': x = t(1.8); u = x / 1.8; s = sweep(1.8, lambda u: 400 * 2 ** (4 * u), lambda u: .7 + 0 * u, lambda u: u ** 2.4 * np.clip((1 - u) * 60, 0, 1)) * .34; return s + stereo(np.sin(2 * np.pi * np.cumsum(180 * 2 ** (2 * u)) / SR) * u ** 3 * np.clip((1 - u) * 60, 0, 1) * .07), 1.78
    if kind == 'swell': x = t(2.2); u = x / 2.2; y = sum(np.sin(2 * np.pi * hz(m) * x + m) for m in (50, 57, 62, 66)) * u ** 2 * np.clip((1 - u) * 14, 0, 1) * .08; return reverb(stereo(y), 1.6) + stereo(y), 2.05
    if kind == 'shimmer':
        o = np.zeros((int(2.2 * SR), 2)); r = np.random.default_rng(9)
        for i in range(16): x = t(1.1); add(o, stereo(np.sin(2 * np.pi * hz(86 + [0, 4, 7, 11, 14][i % 5] + 12 * (i // 9)) * x) * np.exp(-x * 5.5) * np.minimum(1, x / .004), r.uniform(-.8, .8)), i * .042, .05)
        return o + reverb(o, 2, 9000) * .9, 0
    if kind == 'type':  # a key goes down, meets the board, and comes back up; no two are the same
        x = t(.13); r = np.random.default_rng(40 + v % 9); y = r.standard_normal(len(x)); k = 1 + .22 * (r.random() - .5); up = .062 + .02 * r.random(); w = np.maximum(0, x - up)
        return stereo((filt(y, 'band', [1500 * k, 5200 * k]) * np.exp(-x * 330) + np.sin(2 * np.pi * 185 * k * x) * np.exp(-x * 75) * .55 + filt(y[::-1], 'band', [2200 * k, 6500]) * np.exp(-w * 420) * (x > up) * .38) * .3, .25 * (r.random() - .5)), .002
    if kind == 'chime':
        x = t(1.9); y = sum(a * np.sin(2 * np.pi * 880 * k * x) * np.exp(-x * d) for k, a, d in ((1, 1, 3), (2.76, .4, 6), (5.4, .15, 11))) * np.minimum(1, x / .002) * .17; z = stereo(y); add(z, stereo(y * .8), .11); return z + reverb(z, 2, 8000) * .5, 0
    raise SystemExit(f'unknown sound effect {kind}')

# ---------- loudness (ITU-R BS.1770) and limiting ----------
def kweight(x):
    b1, a1 = [1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, .73248077421585]; b2, a2 = [1, -2, 1], [1, -1.99004745483398, .99007225036621]
    return signal.lfilter(b2, a2, signal.lfilter(b1, a1, x, axis=0), axis=0)
def lufs(x):
    y = kweight(x) ** 2; w, h = int(.4 * SR), int(.1 * SR)
    if len(y) < w: y = np.pad(y, ((0, w - len(y)), (0, 0)))
    c = np.cumsum(np.vstack([np.zeros((1, 2)), y]), 0); i = np.arange(0, len(y) - w + 1, h); p = ((c[i + w] - c[i]) / w).sum(1); L = -.691 + 10 * np.log10(p + 1e-12); p1 = p[L > -70]
    if not len(p1): return -70.
    g = -.691 + 10 * np.log10(p1.mean()) - 10; p2 = p1[-.691 + 10 * np.log10(p1 + 1e-12) > g]; return float(-.691 + 10 * np.log10(p2.mean()))
truepeak = lambda x: float(np.abs(signal.resample_poly(x, 4, 1, axis=0)).max())
def limit(x, ceil):
    pk = np.abs(signal.resample_poly(x, 4, 1, axis=0)).max(1); pk = pk[:len(x) * 4].reshape(-1, 4).max(1); g = np.minimum(1, ceil / np.maximum(pk, 1e-9)); w = int(.005 * SR)
    from scipy.ndimage import minimum_filter1d
    g = minimum_filter1d(g, 2 * w + 1); r = np.empty_like(g); c = np.exp(-1 / (.09 * SR)); v = 1.
    for i in range(0, len(g), 32): s = g[i:i + 32].min(); v = s if s < v else s + (v - s) * c ** 32; r[i:i + 32] = v
    r = np.convolve(np.pad(np.minimum(r, g), (w, w), 'edge'), np.hanning(2 * w + 1) / np.hanning(2 * w + 1).sum(), 'valid'); return x * r[:, None]
def compress(x, thr, ratio, a=.006, r=.12):
    lv = np.sqrt(signal.lfilter([1 - np.exp(-1 / (.01 * SR))], [1, -np.exp(-1 / (.01 * SR))], (x ** 2).mean(1)) + 1e-12); over = np.maximum(0, 20 * np.log10(lv) - thr); g = over * (1 - 1 / ratio); g = signal.lfilter([1 - np.exp(-1 / (r * SR))], [1, -np.exp(-1 / (r * SR))], g); return x * db(-g)[:, None]

def main():
    p = json.load(open(sys.argv[1])); dur = p['duration']; n = int(round(dur * SR)); ff = p['ffmpeg']; mix = np.zeros((n, 2)); rep = {}
    vo = np.zeros((n, 2)); spans = []
    for v in p.get('voice', []): x = load(v['file'], ff); add(vo, x, v['at'], db(v.get('gain', 0))); spans.append((v['at'], v['at'] + len(x) / SR))
    has = len(spans) > 0
    if has:
        vo = filt(vo, 'high', 75); vo += filt(vo, 'band', [2600, 6200]) * .22; vo -= filt(vo, 'band', [180, 330]) * .12; vo = compress(vo, -24, 2.6); vo *= db(-16.5 - lufs(vo)); vo += reverb(vo, .5, 5000) * .035; mix += vo
    m = p.get('music') or {}
    if m.get('source', 'generated') != 'none':
        if m.get('source') == 'asset':
            x = load(m['file'], ff); reps = int(np.ceil(n / max(1, len(x)))); mu = np.tile(x, (reps, 1))[:n]; f = min(n, int(1.8 * SR)); mu[-f:] *= np.linspace(1, 0, f)[:, None] ** 1.5
        else: mu = music(m, dur, p['bpm'])
        for a, b in m.get('hush', []):  # half a breath of silence makes what follows land
            i, j, k = int(a * SR), min(int(b * SR), len(mu)), int(.09 * SR); q = np.ones(len(mu)); q[max(0, i):j] = 0; q = np.minimum(q, 1); r = np.convolve(q, np.hanning(k) / np.hanning(k).sum(), 'full')[:len(mu)]; mu = mu * np.where(np.arange(len(mu)) >= j, q, np.minimum(1, r))[:, None]
        mu = np.pad(mu, ((0, max(0, n - len(mu))), (0, 0)))[:n]; mu *= db((-23 if has else -17) - lufs(mu) + m.get('gain', 0))
        if has:
            a = np.zeros(n)
            for s, e in spans: a[max(0, int((s - .15) * SR)):min(n, int((e + .1) * SR))] = 1
            a = signal.lfilter([1 - np.exp(-1 / (.12 * SR))], [1, -np.exp(-1 / (.12 * SR))], a); rel = signal.lfilter([1 - np.exp(-1 / (.35 * SR))], [1, -np.exp(-1 / (.35 * SR))], a); duck = np.maximum(a, rel); mu = mu * db(-4.5 * duck)[:, None]; mu -= filt(mu, 'band', [900, 3800]) * (duck * .3)[:, None]; mu *= db(3)
        mix += mu
    fx = np.zeros((n, 2)); memo = {}
    for s in p.get('sfx', []):
        if s.get('file'): x, off = load(s['file'], ff), 0
        else:
            k = (s['type'], int(s.get('v') or 0) % 45)
            if k not in memo: memo[k] = sfx(*k)
            x, off = memo[k]
        if s.get('pan'): x = stereo(x.mean(1), s['pan'])
        add(fx, x, s['at'] - off, db(s.get('gain', 0)))
    mix += fx * (.62 if has else .8)
    tgt = p.get('loudness', -14); L = lufs(mix)
    if L > -69:
        for _ in range(4):
            y = limit(mix * db(tgt - L), db(-1.3)); got = lufs(y)
            if abs(got - tgt) < .3: break
            L += got - tgt
        mix = y
    rep = dict(lufs=round(lufs(mix), 2), truePeakDb=round(20 * np.log10(truepeak(mix) + 1e-9), 2), clipped=int((np.abs(mix) >= .9999).sum()), voiceSeconds=round(sum(e - s for s, e in spans), 2), duration=round(len(mix) / SR, 3))
    wavfile.write(p['out'], SR, (np.clip(mix, -1, 1) * 32767).astype(np.int16)); print(json.dumps(rep))
if __name__ == '__main__': main()

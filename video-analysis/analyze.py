"""Reference-video analysis. Everything is measured locally; nothing is sent anywhere.
usage: analyze.py <video> <outdir> <ffmpeg> <ffprobe> <vision>"""
import json, os, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor
import cv2
import numpy as np
from scipy import signal
from scipy.ndimage import gaussian_filter1d, median_filter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))  # -I leaves the script's own folder out
import beats as BT

VIDEO, OUT, FF, FP, VISION = sys.argv[1:6]
AW = 256
os.makedirs(OUT, exist_ok=True)
def say(p, s): print(f'@@{p:.2f} {s}', file=sys.stderr, flush=True)
r3 = lambda x: round(float(x), 3)

EASES = {'linear': (0, 0, 1, 1), 'ease-in': (.42, 0, 1, 1), 'ease-out': (0, 0, .58, 1), 'ease-in-out': (.42, 0, .58, 1), 'expo-out': (.16, 1, .3, 1), 'quart-out': (.25, 1, .5, 1), 'expo-in': (.7, 0, .84, 0), 'expo-in-out': (.87, 0, .13, 1), 'cubic-in-out': (.65, 0, .35, 1), 'cinematic': (.76, 0, .12, 1), 'glide': (.22, .8, .12, 1), 'soft-land': (.187, .677, .47, .96), 'snap-settle': (.167, .757, 0, .97), 'travel': (.49, .823, .828, 1), 'accelerate': (.697, 0, .823, .677), 'crash-out': (.662, .02, .667, 0)}
def bez(b, x):
    t = np.linspace(0, 1, 400); f = lambda a, c: 3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t ** 2 * c + t ** 3
    return np.interp(x, f(b[0], b[2]), f(b[1], b[3]))

def probe():
    j = json.loads(subprocess.run([FP, '-v', 'error', '-show_format', '-show_streams', '-of', 'json', VIDEO], capture_output=True, check=True, text=True).stdout)
    v = next((s for s in j['streams'] if s['codec_type'] == 'video' and not s.get('disposition', {}).get('attached_pic')), None)
    if not v: raise SystemExit('This file has no video stream')
    a = next((s for s in j['streams'] if s['codec_type'] == 'audio'), None); subs = [s for s in j['streams'] if s['codec_type'] == 'subtitle']
    n, d = map(int, (v.get('avg_frame_rate') if v.get('avg_frame_rate') not in (None, '0/0') else v['r_frame_rate']).split('/')); fps = n / d
    w, h = v['width'], v['height']; rot = next((abs(int(x.get('rotation', 0))) for x in v.get('side_data_list', []) if 'rotation' in x), 0)
    sar = v.get('sample_aspect_ratio', '1:1'); sn, sd = map(int, sar.split(':')) if sar not in ('N/A', '0:1') else (1, 1); w = int(round(w * sn / sd / 2)) * 2
    if rot in (90, 270): w, h = h, w
    dur = float(j['format'].get('duration') or v.get('duration') or 0)
    g = np.gcd(w, h); named = min(((abs(w / h - a_ / b_), f'{a_}:{b_}') for a_, b_ in ((16, 9), (9, 16), (1, 1), (4, 5), (4, 3), (21, 9), (3, 4), (2, 1))))
    return dict(duration=r3(dur), width=w, height=h, fps=r3(fps), aspect=named[1] if named[0] < .03 else f'{w // g}:{h // g}', videoCodec=v['codec_name'], bitrateKbps=round(int(j['format'].get('bit_rate', 0)) / 1000), audio=dict(codec=a['codec_name'], channels=a['channels'], sampleRate=int(a['sample_rate'])) if a else None, subtitleTracks=len(subs), colorSpace=v.get('color_space', 'unknown'))

M = probe(); W, H = M['width'], M['height']; AH = max(2, round(AW * H / W / 2) * 2)
CIN = 'in_color_matrix=bt709:' if M['colorSpace'] in ('unknown', 'unspecified') and M['videoCodec'] != 'vp8' and min(W, H) >= 720 else ''  # untagged HD is BT.709 by convention
SF = min(M['fps'], 30.0); SF = SF if M['duration'] <= 240 else 15.0 if M['duration'] <= 900 else 6.0
say(.03, 'Reading every frame')

# ---------- pass 1: every frame, small ----------
def frames():
    p = subprocess.Popen([FF, '-v', 'error', '-i', VIDEO, '-map', '0:v:0', '-vf', f'fps={SF},scale={AW}:{AH}:{CIN}flags=area,format=bgr24', '-f', 'rawvideo', '-'], stdout=subprocess.PIPE, bufsize=10 ** 7)
    while True:
        b = p.stdout.read(AW * AH * 3)
        if len(b) < AW * AH * 3: break
        yield np.frombuffer(b, np.uint8).reshape(AH, AW, 3)
    p.wait()
small, feat = [], []
dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_ULTRAFAST); yy, xx = np.mgrid[0:AH, 0:AW].astype(np.float32); cxx, cyy = xx - AW / 2, yy - AH / 2
pg = pl = None; exp = max(1, int(M['duration'] * SF))
for i, f in enumerate(frames()):
    g = cv2.cvtColor(f, cv2.COLOR_BGR2GRAY); lab = cv2.cvtColor(f, cv2.COLOR_BGR2LAB).astype(np.float32); small.append(f)
    hs = cv2.calcHist([cv2.cvtColor(f, cv2.COLOR_BGR2HSV)], [0, 2], None, [16, 16], [0, 180, 0, 256]).ravel(); hs /= hs.sum()
    e = dict(luma=g.mean() / 255, sharp=cv2.Laplacian(g, cv2.CV_32F).var(), std=g.std() / 255, h=hs)
    if pg is None: e.update(diff=0, mag=0, area=0, tx=0, ty=0, zoom=0, rot=0, coh=0)
    else:
        d = np.abs(lab - pl).mean(2); e['diff'] = d.mean() / 100
        if d.mean() < .08: e.update(mag=0, area=float((d > 6).mean()), tx=0, ty=0, zoom=0, rot=0, coh=0)
        else:
            fl = dis.calc(pg, g, None); m = np.hypot(fl[..., 0], fl[..., 1]); mv = (m > .35) & (cv2.GaussianBlur(np.abs(cv2.Laplacian(g, cv2.CV_32F)), (9, 9), 0) > 2); e['area'] = float((d > 6).mean()); e['mag'] = float(np.where(m > .35, m, 0).mean()) / AW
            if mv.sum() > 60:
                u, v, X, Y = fl[..., 0][mv], fl[..., 1][mv], cxx[mv], cyy[mv]; r2 = (X * X + Y * Y).mean() + 1; mu, mv_ = np.median(u), np.median(v)
                z = ((u - mu) * X + (v - mv_) * Y).mean() / r2; ro = ((v - mv_) * X - (u - mu) * Y).mean() / r2; ru, rv = u - mu - z * X + ro * Y, v - mv_ - z * Y - ro * X
                e.update(tx=mu / AW, ty=mv_ / AH, zoom=z, rot=np.degrees(ro), coh=float(np.clip(1 - np.hypot(ru, rv).mean() / (m[mv].mean() + 1e-6), 0, 1)) * min(1, mv.mean() * 4))
            else: e.update(tx=0, ty=0, zoom=0, rot=0, coh=0)
    feat.append(e); pg, pl = g, lab
    if i % 150 == 0: say(.03 + .42 * min(1, i / exp), 'Measuring motion in every frame')
N = len(small)
if N < 2: raise SystemExit('Could not decode this video')
S = np.stack(small); col = lambda k: np.array([f[k] for f in feat], float); diff, mag, area, luma, zoom, tx, ty, rot, coh, std = map(col, ('diff', 'mag', 'area', 'luma', 'zoom', 'tx', 'ty', 'rot', 'coh', 'std')); HS = np.stack([f['h'] for f in feat]); T = np.arange(N) / SF

# ---------- scene changes ----------
say(.47, 'Finding scene changes')
Lb = np.stack([cv2.resize(cv2.cvtColor(f, cv2.COLOR_BGR2LAB), (32, 18), interpolation=cv2.INTER_AREA).astype(np.float32) for f in small]); hd = lambda a, b: 1 - np.minimum(HS[a], HS[b]).sum(-1); ld = lambda a, b: np.abs(Lb[a] - Lb[b]).mean((1, 2, 3)) / 60
i1 = np.arange(N); cutsig = np.zeros(N); cutsig[1:] = .5 * hd(i1[1:], i1[:-1]) + ld(i1[1:], i1[:-1]) + .4 * diff[1:]
loc = median_filter(cutsig, max(3, int(SF * .7) | 1)); hard = [i for i in range(1, N) if cutsig[i] > .22 and cutsig[i] > 4.5 * loc[i] + .05 and cutsig[i] == cutsig[max(0, i - 3):i + 4].max() and hd(i, i - 1) + ld(np.array([i]), np.array([i - 1]))[0] > .22]
w3 = max(2, int(SF * .2)); hard = [i for i in hard if ld(np.array([i]), np.array([i - 1]))[0] > .3 * ld(np.array([max(0, i - w3)]), np.array([min(N - 1, i + w3)]))[0]]  # a real cut makes most of the change in one frame; a blend does not
k = max(2, int(SF * .45)); A, B = np.clip(i1 - k, 0, N - 1), np.clip(i1 + k, 0, N - 1); wide = gaussian_filter1d(.6 * hd(A, B) + ld(A, B), SF * .08)
pk, _ = signal.find_peaks(wide, height=max(.2, np.percentile(wide, 60) * 1.6), distance=int(SF * .7), prominence=.1)
soft = [p for p in pk if all(abs(p - h) > SF * .6 for h in hard)]
bounds = []
def dip(i):
    # a dip passes through a uniform frame whose colour belongs to neither side; a cut to an empty canvas does not
    a, b = max(0, i - int(SF * .6)), min(N - 1, i + int(SF * .6)); j = a + int(std[a:b + 1].argmin())
    if std[j] > .02: return None
    p0, p1 = max(0, j - int(SF * .8)), min(N - 1, j + int(SF * .8)); lab = lambda f: cv2.cvtColor(np.uint8([[np.median(np.concatenate([f[:6].reshape(-1, 3), f[-6:].reshape(-1, 3)]), 0)]]), cv2.COLOR_BGR2LAB)[0, 0].astype(float)
    c = lab(small[j])
    if min(np.linalg.norm(lab(small[p0]) - c), np.linalg.norm(lab(small[p1]) - c)) < 8 or min(std[p0], std[p1]) < .03: return None
    u = j; v = j
    while u > p0 and std[u] < std[p0] * .92: u -= 1
    while v < p1 and std[v] < std[p1] * .92: v += 1
    return 'dip to ' + ('black' if luma[j] < .12 else 'white' if luma[j] > .88 else 'colour'), u, v, None
def kind(i):
    d = dip(i)
    if d: return d
    if i in hard: return 'cut', i, i, None
    a = i; b = i; act = gaussian_filter1d(diff, SF * .05); th = max(act[max(0, i - k):i + k].max() * .22, .004)
    while a > max(0, i - int(SF * 1.2)) and act[a] > th: a -= 1
    while b < min(N - 1, i + int(SF * 1.2)) and act[b] > th: b += 1
    a, b = min(a, i - 1), max(b, i + 1); seg = slice(a, b + 1); lo = std[seg].min(); s0, s1 = Lb[a], Lb[b]; q = (b - a) // 2 + a
    if lo < .035 and min(std[a], std[b]) > .055: return ('dip to ' + ('black' if luma[seg][std[seg].argmin()] < .12 else 'white' if luma[seg][std[seg].argmin()] > .88 else 'colour')), a, b, None
    # dissolve: every in-between frame is a blend of the two ends
    den = ((s1 - s0) ** 2).sum() + 1e-6; al = [float(((Lb[j] - s0) * (s1 - s0)).sum() / den) for j in range(a, b + 1)]; res = np.mean([np.abs(Lb[j] - (s0 + np.clip(x, 0, 1) * (s1 - s0))).mean() for j, x in zip(range(a, b + 1), al)]) / (np.abs(s1 - s0).mean() + 1e-6)
    cx, cy, cz = tx[seg].sum(), ty[seg].sum(), zoom[seg].sum(); c = coh[seg].max()
    if max(abs(cx), abs(cy)) > .35 and c > .25: d = ('left' if cx < 0 else 'right') if abs(cx) > abs(cy) else ('up' if cy < 0 else 'down'); return 'push ' + d, a, b, 1
    if abs(cz) > .25 and c > .2: return 'zoom ' + ('in' if cz > 0 else 'out'), a, b, 1
    if res < .16: return 'dissolve', a, b, None
    ch = np.abs(Lb[a:b] - Lb[a + 1:b + 1]).mean(3); m = ch > 6; cs = [np.array(np.nonzero(x)).mean(1) for x in m if x.sum() > 6]
    if len(cs) > 3:
        cs = np.array(cs); dy, dx = cs[-1] - cs[0]; mono = max(abs(np.corrcoef(np.arange(len(cs)), cs[:, 1])[0, 1]) if cs[:, 1].std() > 0 else 0, abs(np.corrcoef(np.arange(len(cs)), cs[:, 0])[0, 1]) if cs[:, 0].std() > 0 else 0)
        if max(abs(dx) / 32, abs(dy) / 18) > .4 and mono > .8: return 'wipe ' + (('right' if dx > 0 else 'left') if abs(dx) / 32 > abs(dy) / 18 else ('down' if dy > 0 else 'up')), a, b, None
    return 'animated change', a, b, None
for i in sorted(set(hard + soft)):
    t, a, b, _ = kind(i)
    if t.startswith('dip'): i = a + int(std[a:b + 1].argmin())  # the scene changes at the emptiest frame
    bounds.append(dict(i=int(i), type=t, a=int(a), b=int(b)))
merged = []
for b in bounds:  # the way down and the way up of one dip are a single join
    q = merged[-1] if merged else None
    if q and b['type'].startswith('dip') and q['type'].startswith('dip') and b['a'] <= q['b']: q.update(a=min(q['a'], b['a']), b=max(q['b'], b['b']), i=(q['i'] + b['i']) // 2)
    else: merged.append(b)
bounds = merged
# merge boundaries that leave a scene shorter than 0.5 s unless both are hard cuts
m = []
for b in bounds:
    if m and (b['i'] - m[-1]['i']) / SF < .5 and not (b['type'] == 'cut' and m[-1]['type'] == 'cut'):
        if cutsig[b['i']] > cutsig[m[-1]['i']]: m[-1] = b
    else: m.append(b)
bounds = [b for b in m if b['i'] / SF > .3 and (N - b['i']) / SF > .3]
edges = [0] + [b['i'] for b in bounds] + [N]

# ---------- motion events and their curves ----------
say(.52, 'Reading motion curves')
en = gaussian_filter1d(diff + mag * 4, max(.6, SF * .03)); isb = np.zeros(N, bool)
for b in bounds: isb[max(0, b['a'] - 1):b['b'] + 2] = True
floor = np.percentile(en, 20); th = floor + max(.0025, (np.percentile(en, 95) - floor) * .12)
def fit(a, b):
    c = np.cumsum(np.maximum(0, en[a:b + 1] - floor)); 
    if len(c) < 5 or c[-1] <= 0: return None, None
    c = np.concatenate([[0], c / c[-1]]); x = np.linspace(0, 1, len(c)); er = {n: float(np.abs(bez(v, x) - c).mean()) for n, v in EASES.items()}; n = min(er, key=er.get); return n, er[n]
events = []; i = 0
while i < N:
    if en[i] > th and not isb[i]:
        a = i
        while i < N and en[i] > th and not isb[i]: i += 1
        b = i - 1; seg = en[a:b + 1]
        pks, _ = signal.find_peaks(seg, distance=max(2, int(SF * .22)), prominence=max(1e-6, seg.max() * .35)); vs = [a] + [a + int(p + np.argmin(seg[p:q])) for p, q in zip(pks[:-1], pks[1:])] + [b]
        for u, v in zip(vs[:-1], vs[1:]):
            if (v - u) / SF >= .1: n, er = fit(u, v); events.append(dict(start=r3(u / SF), end=r3(v / SF), duration=r3((v - u) / SF), peak=r3((u + int(np.argmax(en[u:v + 1]))) / SF), strength=r3(en[u:v + 1].max() * 100), curve=n, curveError=r3(er) if er is not None else None, area=r3(area[u:v + 1].max())))
    else: i += 1

# ---------- beats ----------
BP, BB, bc, be, bk, bm = BT.split(S, SF, bounds, en, events)

# ---------- colour ----------
def hexof(l): b, g, r = cv2.cvtColor(np.uint8([[np.clip(l, 0, 255)]]), cv2.COLOR_LAB2BGR)[0, 0]; return f'#{r:02x}{g:02x}{b:02x}'
def palette(imgs, kmax=7):
    px = np.concatenate([cv2.cvtColor(cv2.resize(x, (96, max(2, 96 * AH // AW)), interpolation=cv2.INTER_NEAREST), cv2.COLOR_BGR2LAB).reshape(-1, 3) for x in imgs]).astype(np.float32); cv2.setRNGSeed(3)
    _, lb, c = cv2.kmeans(px, kmax, None, (3, 30, .5), 3, cv2.KMEANS_PP_CENTERS); w = np.bincount(lb.ravel(), minlength=kmax) / len(lb); out = []
    for j in np.argsort(-w):
        hit = next((o for o in out if np.linalg.norm(o['lab'] - c[j]) < 13), None)
        if hit: hit['w'] += w[j]
        else: out.append(dict(lab=c[j], w=w[j]))
    res = [dict(hex=hexof(o['lab']), share=r3(o['w']), chroma=round(float(np.hypot(o['lab'][1] - 128, o['lab'][2] - 128)))) for o in out if o['w'] > .004]; return res
def background(f):
    b = np.concatenate([f[:6].reshape(-1, 3), f[-6:].reshape(-1, 3), f[:, :6].reshape(-1, 3), f[:, -6:].reshape(-1, 3)]); l = cv2.cvtColor(b[None], cv2.COLOR_BGR2LAB)[0].astype(np.float32); s = l.std(0); c = np.median(l, 0); g = cv2.cvtColor(f, cv2.COLOR_BGR2LAB).astype(np.float32); near = float((np.abs(g - c).sum(2) < 14).mean()); return dict(hex=hexof(c), type='flat' if s.max() < 4 else 'soft gradient or lighting' if s.max() < 24 else 'image, texture or full-bleed visual', coverage=r3(near))

# ---------- full-resolution frames ----------
say(.56, 'Extracting frames')
shots = []
for n, (a, b) in enumerate(zip(edges[:-1], edges[1:])):
    inn = next((x for x in bounds if x['i'] == a), None); nxt = next((x for x in bounds if x['i'] == b), None); s0 = min(b - 1, (inn['b'] if inn else a)); s1 = max(s0, (nxt['a'] if nxt else b) - 1); L = (b - a) / SF
    cand = np.arange(s0, s1 + 1); calm = cand[np.argmin(en[cand] + np.linspace(.004, 0, len(cand)))]; want = {s0, int(calm), max(a, s1 - 1)}
    cs = np.cumsum(en[a:b] + .0015); q = int(np.clip(round(L * 1.6), 4, 14)); want |= {a + int(np.searchsorted(cs, cs[-1] * j / q)) for j in range(1, q)}  # more samples where more is happening
    fr = []
    for x in sorted(min(b - 1, int(v)) for v in want):
        if not fr or x - fr[-1] >= max(2, SF * .12): fr.append(x)
    shots.append(dict(n=n + 1, a=a, b=b, key=int(calm), frames=fr, inn=inn))
trans = []
for j, b in enumerate(bounds):
    a0, b0 = (b['i'] - 3, b['i'] + 3) if b['type'] == 'cut' else (b['a'] - 1, b['b'] + 1); trans.append(sorted({int(np.clip(round(x), 0, N - 1)) for x in np.linspace(a0, b0, 8)}))
allf = sorted({x for s in shots for x in s['frames']} | {s['key'] for s in shots} | {x for t in trans for x in t} | set(bk)); FDIR = os.path.join(OUT, 'frames'); os.makedirs(FDIR, exist_ok=True)
for x in os.listdir(FDIR): os.remove(os.path.join(FDIR, x))
fname = lambda i: os.path.join(FDIR, f'f{i:06d}.jpg'); LW = min(W, 1920) if W >= H else min(W, 1080); LW -= LW % 2
def pull(group):
    sel = '+'.join(f'eq(n\\,{i})' for i in group); base = os.path.join(FDIR, f'tmp{group[0]}_%05d.jpg')
    t0 = max(0, group[0] / SF - 1.5); off = round(t0 * SF); t0 = off / SF; sel = '+'.join(f'eq(n\\,{i - off})' for i in group)
    subprocess.run([FF, '-v', 'error', '-ss', f'{t0:.5f}', '-i', VIDEO, '-map', '0:v:0', '-vf', f"fps={SF},select='{sel}',scale={LW}:-2:{CIN}out_color_matrix=bt601:out_range=full,format=yuvj420p", '-fps_mode', 'vfr', '-q:v', '3', '-frames:v', str(len(group)), base], check=True)
    for j, i in enumerate(group):
        s = base % (j + 1)
        if os.path.exists(s): os.replace(s, fname(i))
groups = [allf[i:i + 24] for i in range(0, len(allf), 24)]
with ThreadPoolExecutor(4) as ex: list(ex.map(pull, groups))
have = {i for i in allf if os.path.exists(fname(i))}

# ---------- text ----------
say(.7, 'Reading on-screen text')
ocr = {}
if os.path.exists(VISION) and have:
    r = subprocess.run([VISION, 'ocr', '-'], input='\n'.join(fname(i) for i in sorted(have)) + '\n', capture_output=True, text=True)
    if r.returncode == 0:
        for e in json.loads(r.stdout): ocr[int(os.path.basename(e['file'])[1:7])] = [l for l in e['lines'] if l['conf'] >= .45 and len(l['text'].strip()) > 1 and l['w'] * W > .28 * len(l['text']) * l['h'] * H and l['h'] < .45]  # the ratio drops rotated words read as tall ones
def typo(img, l):
    h, w = img.shape[:2]; x0, y0, x1, y1 = int(l['x'] * w), int(l['y'] * h), int((l['x'] + l['w']) * w), int((l['y'] + l['h']) * h); c = img[max(0, y0):y1, max(0, x0):x1]
    if c.shape[0] < 14 or c.shape[1] < 14: return None
    g = cv2.cvtColor(c, cv2.COLOR_BGR2GRAY); _, bw = cv2.threshold(g, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU); ink = bw > 0
    if ink.mean() > .5: ink = ~ink
    if ink.sum() < 30: return None
    dt = cv2.distanceTransform(ink.astype(np.uint8), cv2.DIST_L2, 5); rd = dt[(dt >= cv2.dilate(dt, np.ones((3, 3)))) & (dt > .8)]
    if len(rd) < 5: return None
    rows = np.nonzero(ink.any(1))[0]; hh = rows[-1] - rows[0] + 1; st = 2 * np.median(rd) / hh; lab = cv2.cvtColor(c, cv2.COLOR_BGR2LAB).astype(np.float32); core = dt > max(1, np.median(rd) * .6); fc, bc = np.median(lab[core], 0), np.median(lab[~cv2.dilate(ink.astype(np.uint8), np.ones((3, 3))).astype(bool)], 0) if (~ink).sum() > 20 else np.zeros(3)
    return dict(stroke=r3(st), weight='light' if st < .085 else 'regular' if st < .12 else 'medium' if st < .15 else 'bold' if st < .2 else 'heavy', contrast=r3(np.percentile(rd, 85) / max(.5, np.percentile(rd, 20))), color=hexof(fc), on=hexof(bc))
say(.78, 'Mapping the beats')
full = lambda i: cv2.imread(fname(i)) if i in have else small[i]
def heard(a, b):
    got = {}
    for i in sorted(ocr):
        if a <= i < b:
            for l in ocr[i]: got[l['text']] = max(got.get(l['text'], 0), l['h'])
    top = sorted(got, key=lambda t: -got[t]); return ' / '.join(t for n, t in enumerate(top) if not any(t != o and t.lower() in o.lower() for o in top))[:220]
MAP = BT.describe(S, SF, BP, BB, bc, be, bk, bm, bounds, en, zoom, tx, ty, rot, coh, isb, full, lambda i: ocr.get(i, []), heard)
al = lambda l: 'centre' if abs(l['x'] + l['w'] / 2 - .5) < .03 else 'left' if l['x'] < .4 else 'right'
scenes = []; specimens = []
say(.8, 'Measuring composition and type')
for s in shots:
    a, b = s['a'], s['b']; f = small[s['key']]; bg = background(f); lb = cv2.cvtColor(f, cv2.COLOR_BGR2LAB).astype(np.float32); bgc = cv2.cvtColor(np.uint8([[[int(bg['hex'][i:i + 2], 16) for i in (5, 3, 1)]]]), cv2.COLOR_BGR2LAB)[0, 0].astype(np.float32); sal = np.abs(lb - bgc).sum(2); fg = sal > 22; ink = float(fg.mean())
    if fg.sum() > 20: ys, xs = np.nonzero(fg); wt = sal[fg]; cen = [r3((xs * wt).sum() / wt.sum() / AW), r3((ys * wt).sum() / wt.sum() / AH)]; box = [r3(np.percentile(xs, 1) / AW), r3(np.percentile(ys, 1) / AH), r3(np.percentile(xs, 99) / AW), r3(np.percentile(ys, 99) / AH)]
    else: cen, box = [.5, .5], None
    g = cv2.cvtColor(f, cv2.COLOR_BGR2GRAY).astype(np.float32); sym = r3(np.corrcoef(g.ravel(), g[:, ::-1].ravel())[0, 1]) if g.std() > 1 else 1.0
    seen = {}
    for i in s['frames'] + [s['key']]:
        if any(x['type'] != 'cut' and x['a'] < i < x['b'] for x in bounds): continue  # two scenes are on screen at once
        for l in ocr.get(i, []):
            key = ''.join(ch for ch in l['text'].lower() if ch.isalnum()); old = next((q for q in seen if q == key or (len(q) > 5 and (q.startswith(key) or key.startswith(q)))), None)
            if old and len(key) > len(old): v = seen.pop(old); v.update(text=l['text'], l=l, frame=i); seen[key] = v; old = key
            if old: seen[old]['last'] = max(seen[old]['last'], i); seen[old]['first'] = min(seen[old]['first'], i)
            else: seen[key] = dict(text=l['text'], l=l, frame=i, first=i, last=i)
    im = {}; txt = []
    for v in sorted(seen.values(), key=lambda v: -v['l']['h'])[:14]:
        i = v['frame']; im.setdefault(i, cv2.imread(fname(i))); l = v['l']; ty_ = typo(im[i], l); tt = v['text']; letters = [ch for ch in tt if ch.isalpha()]; e = dict(text=tt, firstSeen=r3(v['first'] / SF), lastSeen=r3(v['last'] / SF), x=r3(l['x']), y=r3(l['y']), w=r3(l['w']), heightPct=r3(l['h'] * 100), align=al(l), case='upper' if letters and all(ch.isupper() for ch in letters) else 'title' if tt.istitle() else 'sentence', **(ty_ or {})); txt.append(e)
        if ty_ and l['h'] > .028: specimens.append((l['h'], i, l, e))
    ev = [e for e in events if a / SF <= e['start'] < b / SF]; zs, xs_, ys_ = zoom[a:b], tx[a:b], ty[a:b]; w = coh[a:b] > .45; w &= ~isb[a:b];  # movement inside a transition is not a camera move
    dur = (b - a) / SF; Z, X, Y = zs[w].sum(), xs_[w].sum(), ys_[w].sum(); cam = []
    if abs(Z) > .06: cam.append(('push in' if Z > 0 else 'pull out') + f' ({np.exp(abs(Z)):.2f}x)')
    if abs(X) > .12: cam.append(f'pan, picture moves {"left" if X < 0 else "right"} {abs(X):.2f} widths')
    if abs(Y) > .12: cam.append(f'tilt, picture moves {"up" if Y < 0 else "down"} {abs(Y):.2f} heights')
    if abs(rot[a:b][w].sum()) > 6: cam.append(f'rotation {rot[a:b][w].sum():.0f}°')
    inn = s['inn']; act = float((en[a:b] > th).mean()); sizes = [e['heightPct'] for e in txt]
    scenes.append(dict(n=s['n'], start=r3(a / SF), end=r3(b / SF), duration=r3(dur), arrives=inn['type'] if inn else 'opening', transitionSeconds=r3((inn['b'] - inn['a']) / SF) if inn else 0, background=bg, palette=palette([small[i] for i in s['frames']][:6], 6), composition=dict(centreOfMass=cen, contentBox=box, emptySpace=r3(1 - ink), mirrorSymmetry=sym), text=txt, textScaleRatio=r3(max(sizes) / max(.1, min(sizes))) if len(sizes) > 1 else None, camera=cam or ['locked'], motion=dict(activeShare=r3(act), events=len(ev), medianEventSeconds=r3(np.median([e['duration'] for e in ev])) if ev else None, curves=sorted({e['curve'] for e in ev if e['curve']}), peakStrength=max([e['strength'] for e in ev], default=0)), brightness=r3(luma[a:b].mean()), contrast=r3(std[a:b].mean()), keyFrame=s['key'], frames=[i for i in s['frames'] if i in have]))

# ---------- audio ----------
say(.86, 'Listening to the soundtrack')
aud = None
if M['audio']:
    SR = 22050; raw = subprocess.run([FF, '-v', 'error', '-i', VIDEO, '-map', '0:a:0', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout; x = np.frombuffer(raw, np.float32)
    if len(x) > SR:
        hop = 512; F, t, Zx = signal.stft(x, SR, nperseg=2048, noverlap=2048 - hop, padded=False); P = np.abs(Zx); LP = np.log1p(200 * P); fx = np.maximum(0, np.diff(LP, axis=1)); on = fx.mean(0); on = np.concatenate([[0], on]); on = np.maximum(0, on - gaussian_filter1d(on, 12)); fr = SR / hop
        ac = np.correlate(on - on.mean(), on - on.mean(), 'full')[len(on) - 1:]; lags = np.arange(int(fr * 60 / 180), min(len(ac) - 1, int(fr * 60 / 60))); tempo = conf = None; beats = []
        if len(lags) > 5:
            sc = np.array([ac[l] + .5 * ac[min(len(ac) - 1, 2 * l)] for l in lags]) * np.exp(-.5 * (np.log2(60 * fr / lags / 112) / .8) ** 2); L = lags[int(sc.argmax())]; y0, y1, y2 = ac[L - 1], ac[L], ac[L + 1]; Lf = L + .5 * (y0 - y2) / (y0 - 2 * y1 + y2 + 1e-9); conf = float(np.clip(ac[L] / (ac[0] + 1e-9), 0, 1)); tempo = 60 * fr / Lf
            ph = max(np.arange(0, Lf, 1), key=lambda p: on[np.clip(np.arange(p, len(on), Lf).round().astype(int), 0, len(on) - 1)].sum()); beats = np.arange(ph, len(on), Lf) / fr
        rms = np.sqrt(np.convolve(x ** 2, np.ones(SR // 4) / (SR // 4), 'same'))[::SR // 4]; dbs = 20 * np.log10(rms + 1e-6); on_, _ = signal.find_peaks(on, height=np.percentile(on, 97), distance=int(fr * .12)); ot = on_ / fr; ct = [b['i'] / SF for b in bounds]
        near = lambda c, arr, d: len(arr) and np.abs(np.asarray(arr) - c).min() < d
        pw = (P ** 2).mean(1); bands = dict(low=r3(pw[F < 150].sum() / pw.sum()), mid=r3(pw[(F >= 150) & (F < 2500)].sum() / pw.sum()), high=r3(pw[F >= 2500].sum() / pw.sum()))
        eb = subprocess.run([FF, '-hide_banner', '-nostats', '-i', VIDEO, '-map', '0:a:0', '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr; I = [l for l in eb.splitlines() if l.strip().startswith('I:')]; LR = [l for l in eb.splitlines() if l.strip().startswith('LRA:')]
        sil = dbs < -48; aud = dict(tempoBpm=r3(tempo) if tempo and conf > .08 else None, tempoConfidence=r3(conf) if conf else None, loudnessLufs=float(I[-1].split()[1]) if I else None, loudnessRange=float(LR[-1].split()[1]) if LR else None, silentShare=r3(sil.mean()), spectrum=bands, energyCurve=[[r3(i * .25), r3(d)] for i, d in enumerate(dbs) if i % 2 == 0][:400], accents=[r3(v) for v in ot][:200], sceneChangesOnAccent=r3(np.mean([bool(near(c, ot, .12)) for c in ct])) if ct else None, sceneChangesOnBeat=r3(np.mean([bool(near(c, beats, .09)) for c in ct])) if ct and len(beats) and conf > .08 else None)

# ---------- sheets for visual inspection ----------
say(.92, 'Building contact sheets')
SD = os.path.join(OUT, 'sheets'); os.makedirs(SD, exist_ok=True)
for x in os.listdir(SD): os.remove(os.path.join(SD, x))
def cell(i, cw, label):
    im = cv2.imread(fname(i)) if i in have else small[i]; ch = round(cw * im.shape[0] / im.shape[1]); im = cv2.resize(im, (cw, ch), interpolation=cv2.INTER_AREA); o = np.full((ch + 24, cw, 3), 18, np.uint8); o[24:] = im; cv2.putText(o, label, (5, 17), cv2.FONT_HERSHEY_SIMPLEX, .46, (235, 235, 235), 1, cv2.LINE_AA); return o
def sheet(cells, cols, path):
    ch, cw = cells[0].shape[:2]; rows = -(-len(cells) // cols); o = np.full((rows * (ch + 6) + 6, cols * (cw + 6) + 6, 3), 40, np.uint8)
    for j, c in enumerate(cells): y, x = 6 + (j // cols) * (ch + 6), 6 + (j % cols) * (cw + 6); o[y:y + ch, x:x + cw] = c
    cv2.imwrite(path, o, [cv2.IMWRITE_JPEG_QUALITY, 82])
tc = lambda i: f'{int(i / SF // 60):02d}:{i / SF % 60:05.2f}'; tall = H > W; ov = []
for pg_, j in enumerate(range(0, len(scenes), 20 if not tall else 18)):
    p = f'overview-{pg_ + 1}.jpg'; q = scenes[j:j + (20 if not tall else 18)]; sheet([cell(s['keyFrame'], 380 if not tall else 230, f"{s['n']}  {tc(s['keyFrame'])}  {s['duration']:.1f}s") for s in q], min(len(q), 4 if not tall else 6), os.path.join(SD, p)); ov.append(p)
for s in scenes: c = [cell(i, 380 if not tall else 230, f"scene {s['n']}  {tc(i)}") for i in s['frames'][:16]]; s['sheet'] = f"scene-{s['n']:03d}.jpg"; sheet(c, min(len(c), 4 if not tall else 6), os.path.join(SD, s['sheet']))
for j, (b, t) in enumerate(zip(bounds, trans)): scenes[j + 1]['transitionSheet'] = f'transition-{j + 2:03d}.jpg'; sheet([cell(i, 380 if not tall else 230, tc(i)) for i in t], 4, os.path.join(SD, scenes[j + 1]['transitionSheet']))
bs = []
for j in range(0, len(MAP), 20 if not tall else 24): q = MAP[j:j + (20 if not tall else 24)]; p = f'beats-{len(bs) + 1}.jpg'; sheet([cell(b['key'], 380 if not tall else 230, f"beat {b['n']}  {b['start']:.1f}s  {b['length']:.1f}s  > {b['join']}") for b in q], min(len(q), 4 if not tall else 6), os.path.join(SD, p)); bs.append(p)
specimens.sort(key=lambda s: -s[0]); sp = []; done = set()
for hgt, i, l, e in specimens:
    if e['text'].lower() in done or len(sp) >= 10: continue
    done.add(e['text'].lower()); im = cv2.imread(fname(i)); h, w = im.shape[:2]; py = l['h'] * .25; c = im[int(max(0, l['y'] - py) * h):int(min(1, l['y'] + l['h'] + py) * h), int(max(0, l['x'] - .01) * w):int(min(1, l['x'] + l['w'] + .01) * w)]; k_ = min(700 / c.shape[1], 130 / c.shape[0]); c = cv2.resize(c, None, fx=k_, fy=k_, interpolation=cv2.INTER_AREA if k_ < 1 else cv2.INTER_CUBIC); o = np.full((160, 712, 3), 60, np.uint8); o[24:24 + c.shape[0], 6:6 + c.shape[1]] = c; cv2.putText(o, f"{tc(i)}  height {e['heightPct']:.1f}%  {e.get('weight', '')}", (6, 17), cv2.FONT_HERSHEY_SIMPLEX, .46, (235, 235, 235), 1, cv2.LINE_AA); sp.append(o)
if sp: sheet(sp, 2, os.path.join(SD, 'type.jpg'))

# ---------- the film as a whole ----------
D = [s['duration'] for s in scenes]; tys = {}
for b in bounds: t = b['type'].split(' ')[0] if b['type'].startswith(('push', 'wipe', 'zoom')) else b['type']; tys[t] = tys.get(t, 0) + 1
cv_ = {}; allt = [t for s in scenes for t in s['text']]
for e in events:
    if e['curve'] and e['curveError'] < .06: cv_[e['curve']] = cv_.get(e['curve'], 0) + 1
wts = {}; als = {}
for t in allt: als[t['align']] = als.get(t['align'], 0) + 1; wts[t.get('weight', '?')] = wts.get(t.get('weight', '?'), 0) + 1
pal = palette([small[s['keyFrame']] for s in scenes][:40], 9); ed = [e['duration'] for e in events]
q = np.array_split(en, 12); tot = sum(v.mean() for v in q) or 1
summary = dict(sceneCount=len(scenes), beatCount=len(MAP), medianBeatSeconds=r3(np.median([b['length'] for b in MAP])), beatJoins={j: sum(b['join'] == j for b in MAP) for j in sorted({b['join'] for b in MAP})}, averageSceneSeconds=r3(np.mean(D)), medianSceneSeconds=r3(np.median(D)), shortestScene=r3(min(D)), longestScene=r3(max(D)), transitions=tys, palette=pal, accents=[c for c in pal if c['chroma'] > 28][:4], averageBrightness=r3(luma.mean()), averageEmptySpace=r3(np.mean([s['composition']['emptySpace'] for s in scenes])), textAlignment=als, textWeights=wts, largestTextPct=max([t['heightPct'] for t in allt], default=None), motion=dict(eventsPerSecond=r3(len(events) / M['duration']) if M['duration'] else None, medianEventSeconds=r3(np.median(ed)) if ed else None, activeShare=r3((en > th).mean()), curves=cv_, cameraScenes=sum(s['camera'] != ['locked'] for s in scenes)), pacingCurve=[r3(v.mean() / tot) for v in q])
def clean(x):
    """A silent or still video divides by nothing somewhere; the file must stay valid JSON."""
    if isinstance(x, dict): return {k: clean(v) for k, v in x.items()}
    if isinstance(x, (list, tuple)): return [clean(v) for v in x]
    return None if isinstance(x, float) and not np.isfinite(x) else x
json.dump(clean(dict(engine=2, sampledFps=r3(SF), technical=M, summary=summary, scenes=scenes, beats=MAP, events=events, audio=aud, sheets=dict(overview=ov, beats=bs, type='type.jpg' if sp else None), motionCurve=[[r3(T[i]), r3(en[i] * 100)] for i in range(0, N, max(1, N // 600))])), open(os.path.join(OUT, 'measurements.json'), 'w'), ensure_ascii=False)
say(1, 'Analysis complete')

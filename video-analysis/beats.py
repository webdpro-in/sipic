"""The beat map: splits a film into the moments a viewer feels, not only its cuts, and describes each one with numbers.
A beat ends when what is on screen has become something else: a cut, new words, a new object, or a move to a new place."""
import finish as FN
import cv2
import numpy as np
from scipy import signal
from scipy.ndimage import gaussian_filter, gaussian_filter1d

r3 = lambda x: round(float(x), 3)
TW = 96

def content(S):
    """What stands out from the background in every frame, as small soft maps, plus each frame's background colour."""
    out, bgs, th = [], [], max(2, round(TW * S.shape[1] / S.shape[2]))
    for f in S:
        l = cv2.cvtColor(f, cv2.COLOR_BGR2LAB).astype(np.float32); e = np.concatenate([l[:5].reshape(-1, 3), l[-5:].reshape(-1, 3), l[:, :5].reshape(-1, 3), l[:, -5:].reshape(-1, 3)]); b = np.median(e, 0)
        p = np.clip((np.abs(l - b).sum(2) - 12) / 36, 0, 1); out.append(cv2.resize(p, (TW, th), interpolation=cv2.INTER_AREA)); bgs.append(b)
    return np.stack(out), np.stack(bgs)

def differ(P, B, i, j):
    """0 when two moments show the same thing, 1 when nothing is shared."""
    a, b = gaussian_filter(P[i], 1.3), gaussian_filter(P[j], 1.3); u = np.maximum(a, b).sum()
    return max(float(np.abs(a - b).sum() / (u + .0025 * a.size)), min(1, float(np.linalg.norm(B[i] - B[j])) / 70))

def split(S, SF, bounds, en, events):
    N = len(S); P, B = content(S); G = np.stack([gaussian_filter(p, 1.3) for p in P]); k = max(1, int(round(SF * .28))); i1 = np.arange(N); lo, hi = np.clip(i1 - k, 0, N - 1), np.clip(i1 + k, 0, N - 1)
    u = np.maximum(G[lo], G[hi]).sum((1, 2)) + .0025 * G[0].size; c = np.maximum(np.abs(G[lo] - G[hi]).sum((1, 2)) / u, np.minimum(1, np.linalg.norm(B[lo] - B[hi], axis=1) / 70)); c = gaussian_filter1d(c, max(.8, SF * .05))
    cuts = [b['i'] for b in bounds]; pk, _ = signal.find_peaks(c, height=.34, prominence=.14, distance=max(2, int(SF * .4)))
    marks = [(int(p), False) for p in pk if all(abs(p - q) > SF * .45 for q in cuts) and SF * .35 < p < N - SF * .35] + [(q, True) for q in cuts]; marks.sort()
    def calm(a, b):  # the most settled frame, away from the joins
        m = max(1, int((b - a) * .2)); r = np.arange(a + m, max(a + m + 1, b - m)); r = r[r < N]; return int(r[np.argmin(en[r] + .002 * np.linspace(1, 0, len(r)))]) if len(r) else int(a)
    # A move that ends where it began, or a drift of the same picture, is not a new beat.
    while True:
        e = [0] + [m for m, _ in marks] + [N]; K = [calm(a, b) for a, b in zip(e[:-1], e[1:])]; bad = [(differ(P, B, K[j], K[j + 1]), j) for j, (m, cut) in enumerate(marks) if not cut]; bad = [x for x in bad if x[0] < .3 or (e[x[1] + 2] - e[x[1]]) / SF < .7]
        if not bad: break
        marks.pop(min(bad)[1])
    for j in range(len(marks) - 1, 0, -1):  # a flash of a few frames between two cuts is part of the join
        if (marks[j][0] - marks[j - 1][0]) / SF < .3: marks.pop(j - 1)
    e = [0] + [m for m, _ in marks] + [N]; K = [calm(a, b) for a, b in zip(e[:-1], e[1:])]
    return P, B, c, e, K, dict(marks)

def lines(img):
    """How far the long straight edges of the picture lean away from level and upright, in degrees: the 3D angle a viewer sees."""
    h, w = img.shape[:2]; k = 960 / max(h, w); g = cv2.cvtColor(cv2.resize(img, None, fx=k, fy=k, interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY); h, w = g.shape; seg = cv2.createLineSegmentDetector().detect(cv2.GaussianBlur(g, (3, 3), 0))[0]
    if seg is None: return 0., 0.
    s = seg.reshape(-1, 4); d = s[:, 2:] - s[:, :2]; n = np.hypot(d[:, 0], d[:, 1]); s, d, n = s[n > .11 * min(h, w)], d[n > .11 * min(h, w)], n[n > .11 * min(h, w)]
    if n.sum() < .5 * min(h, w): return 0., 0.
    a = np.degrees(np.arctan2(d[:, 1], d[:, 0])) % 180; dev = np.where((a > 45) & (a < 135), a - 90, np.where(a >= 135, a - 180, a)); o = np.argsort(np.abs(dev)); cs = np.cumsum(n[o]); med = float(np.abs(dev)[o][np.searchsorted(cs, cs[-1] * .5)]); mean = float((dev * n).sum() / n.sum()); return med, float(np.sqrt(((dev - mean) ** 2 * n).sum() / n.sum()))

def soft(img):
    """Share of the visible content that is out of focus, faded or glowing rather than sharp."""
    g = cv2.cvtColor(cv2.resize(img, (960, max(2, round(960 * img.shape[0] / img.shape[1]))), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY).astype(np.float32); q = 16; h, w = (g.shape[0] // q) * q, (g.shape[1] // q) * q; g = g[:h, :w]
    bl = lambda x: x.reshape(h // q, q, w // q, q).swapaxes(1, 2).reshape(h // q, w // q, -1); rng = np.ptp(bl(g), axis=2); gx = np.abs(cv2.Sobel(g, cv2.CV_32F, 1, 0, ksize=3)) + np.abs(cv2.Sobel(g, cv2.CV_32F, 0, 1, ksize=3)); st = bl(gx).max(2) / 4; on = rng > 7
    return float(((st < .42 * rng + 1) & on).sum() / max(1, on.sum())) if on.sum() > 6 else 0.

def describe(S, SF, P, B, c, e, K, marks, bounds, en, zoom, tx, ty, rot, coh, isb, read, words, heard):
    """read(i) gives the full-size frame, words(i) its lines of text, heard(a, b) every line read between two frames."""
    N = len(S); beats = []; bt = {b['i']: b for b in bounds}; ink = (P > .35).mean((1, 2)); sharp = np.array([cv2.Laplacian(cv2.cvtColor(f, cv2.COLOR_BGR2GRAY), cv2.CV_32F).std() for f in S]); yy, xx = np.mgrid[0:P.shape[1], 0:P.shape[2]]
    for n, (a, b, k) in enumerate(zip(e[:-1], e[1:], K)):
        p = P[k]; fg = p > .35; t = words(k); L = (b - a) / SF
        if fg.sum() > 3: ys, xs = np.nonzero(fg); w = p[fg]; cen = [r3((xs * w).sum() / w.sum() / P.shape[2]), r3((ys * w).sum() / w.sum() / P.shape[1])]; box = [r3(np.percentile(xs, 2) / P.shape[2]), r3(np.percentile(ys, 2) / P.shape[1]), r3((np.percentile(xs, 98) + 1) / P.shape[2]), r3((np.percentile(ys, 98) + 1) / P.shape[1])]
        else: cen, box = [.5, .5], None
        area = float(fg.mean()); m = np.zeros_like(fg)
        for l in t: m |= (xx / P.shape[2] > l['x'] - .02) & (xx / P.shape[2] < l['x'] + l['w'] + .02) & (yy / P.shape[1] > l['y'] - .03) & (yy / P.shape[1] < l['y'] + l['h'] + .03)
        ts = float((fg & m).sum() / max(1, fg.sum())); big = [l for l in t if l['h'] > .035]
        subject = 'empty' if area < .004 else 'interface' if len(t) >= 6 or (len(t) >= 4 and area > .25) else 'words' if ts > .6 else 'full picture' if box and (box[2] - box[0]) * (box[3] - box[1]) > .9 and area > .5 else 'words and object' if big else 'object'
        wide = box and box[2] - box[0] > .72; g = [float(fg[:, :P.shape[2] // 3].mean()), float(fg[:, P.shape[2] // 3:-(P.shape[2] // 3)].mean()), float(fg[:, -(P.shape[2] // 3):].mean())]
        layout = 'empty' if not box or area < .004 else 'full frame' if box[2] - box[0] > .9 and box[3] - box[1] > .85 else 'around the centre' if wide and g[1] < .5 * min(g[0], g[2]) else 'across' if wide else 'left' if cen[0] < .42 else 'right' if cen[0] > .58 else 'top' if cen[1] < .4 else 'bottom' if cen[1] > .62 else 'centred'
        # A cut or a join belongs to the join, so camera and motion are read from the beat's own body.
        body = np.arange(a, b); own = body[~isb[body]] if (~isb[body]).sum() > 3 else body; w = (coh[own] > .4); Z, X, Y, R = zoom[own][w].sum(), tx[own][w].sum(), ty[own][w].sum(), rot[own][w].sum(); cam = []
        if abs(Z) > .05: cam.append(('push in' if Z > 0 else 'pull out') + f' {np.exp(abs(Z)):.2f}x')
        if abs(X) > .1: cam.append(('left' if X < 0 else 'right') + f' {abs(X):.2f} widths')
        if abs(Y) > .1: cam.append(('up' if Y < 0 else 'down') + f' {abs(Y):.2f} heights')
        if abs(R) > 5: cam.append(f'turn {R:.0f}°')
        q = [int(x) for x in np.linspace(a + .3 * (b - a), a + .85 * (b - a), 3)] + [k]; im = [read(x) for x in sorted(set(q))]; ln = [lines(x) for x in im]; sf = [soft(x) for x in im]
        # how it enters: compare its first half second with where it settles
        s0, s1 = a, min(b - 1, a + max(2, int(SF * .55))); z0, x0, y0 = zoom[s0:s1 + 1].sum(), tx[s0:s1 + 1].sum(), ty[s0:s1 + 1].sum(); blr = sharp[s0:max(s0 + 1, s0 + int(SF * .2))].mean() < .55 * sharp[k] and ink[s0:s1 + 1].max() > .4 * ink[k]
        enters = 'opens' if n == 0 else 'at once' if a in bt and bt[a]['type'] == 'cut' and differ(P, B, min(N - 1, a + 1), s1) < .2 else 'grows' if z0 > .1 else 'shrinks into place' if z0 < -.1 else ('slides ' + ('left' if x0 < 0 else 'right')) if abs(x0) > .09 else ('rises' if y0 < 0 else 'drops') if abs(y0) > .09 else 'comes into focus' if blr else 'fades or builds in'
        beats.append(dict(finish=FN.average(im), n=n + 1, start=r3(a / SF), end=r3(b / SF), length=r3(L), at=r3(k / SF), subject=subject, words=heard(a, b), layout=layout, centre=cen, box=box, fill=r3(area), camera=cam or ['still'], zoom=r3(Z), pan=[r3(X), r3(Y)], angle=r3(np.median([x[0] for x in ln])), converge=r3(np.median([x[1] for x in ln])), soft=r3(np.median(sf)), motionShare=r3((c[a:b] > .15).mean()), change=r3(c[a:b].mean()), enters=enters, textSizePct=r3(max([l['h'] * 100 for l in t], default=0)), key=k))
    # how each beat becomes the next
    for n in range(len(beats) - 1):
        i = e[n + 1]; b = bt.get(i); w = max(2, int(SF * .4)); lo, hi = max(K[n], i - w), min(K[n + 1], i + w); seg = np.arange(lo, hi + 1); step = [differ(P, B, int(x), int(x) + 1) for x in seg[:-1]]; base = min(ink[lo], ink[hi]); keep = float(ink[seg].min() / max(1e-4, base)) if base > .003 else 0.; jump = max(step, default=0); mv = abs(tx[seg].sum()) + abs(ty[seg].sum()) + abs(zoom[seg].sum())
        if b and b['type'] == 'cut': j = 'cut'
        elif b and b['type'].startswith('dip') and np.linalg.norm(B[lo] - B[hi]) < 14: j = 'clears first'  # the page itself never changed colour
        elif b and b['type'].split(' ')[0] in ('dip', 'wipe', 'push'): j = b['type']
        elif keep > .6 and jump < .5 and not (b and b['type'] == 'dissolve'): j = 'carried object' if mv < .5 or not (b and b['type'].startswith('zoom')) else b['type']
        elif b and b['type'] in ('dissolve',): j = 'dissolve'
        elif b and b['type'].startswith('zoom'): j = b['type']
        elif keep < .3: j = 'clears first'
        elif mv > .3 and min(ink[lo], ink[hi]) > .05: j = 'camera move'
        else: j = 'swap'
        beats[n]['join'] = j; beats[n]['joinCarry'] = r3(min(1, keep) * (1 - min(1, jump)))
    beats[-1]['join'] = 'end'; beats[-1]['joinCarry'] = 0.
    return beats

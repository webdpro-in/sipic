#!/app/.venv/bin/python
# Linux counterpart of vision.swift with the same commands and output, using Tesseract and Hunspell.
import csv, io, json, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import os
import cv2
cv2.setNumThreads(1)
os.environ['OMP_THREAD_LIMIT'] = '1'
def ocr(f):
    img = cv2.imread(f, cv2.IMREAD_GRAYSCALE); lines = {}
    if img is None: return {'file': f, 'lines': []}
    H, W = img.shape
    # Small frames are enlarged: Tesseract needs letters about 30 px tall.
    k = max(1, min(3, round(2200 / W)))
    img = cv2.resize(img, None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC)
    # Tesseract expects dark text on light, so a frame is read both ways and the better reading of each area kept.
    for neg in (False, True):
        q = cv2.imencode('.png', 255 - img if neg else img)[1].tobytes()
        t = subprocess.run(['tesseract', '-', '-', '-l', 'eng+hin', '--psm', '11', 'tsv'], input=q, capture_output=True).stdout.decode('utf8', 'ignore')
        for r in csv.DictReader(io.StringIO(t), delimiter='\t', quoting=csv.QUOTE_NONE):
            if r['level'] != '5' or float(r['conf']) < 45 or not re.search(r'\w', r['text'] or ''): continue
            x, y, w, h = (int(r[c]) / k for c in ('left', 'top', 'width', 'height'))
            lines.setdefault((neg, r['block_num'], r['par_num'], r['line_num']), []).append((r['text'], float(r['conf']) / 100, x, y, w, h))
    got = []
    for ws in lines.values():
        x0, y0 = min(w[2] for w in ws), min(w[3] for w in ws); x1, y1 = max(w[2] + w[4] for w in ws), max(w[3] + w[5] for w in ws)
        got.append({'text': ' '.join(w[0] for w in ws), 'conf': sum(w[1] for w in ws) / len(ws), 'x': x0 / W, 'y': y0 / H, 'w': (x1 - x0) / W, 'h': (y1 - y0) / H})
    out = []
    for l in sorted(got, key=lambda l: -l['conf'] * len(l['text'])):
        def hit(o):
            ix = min(l['x'] + l['w'], o['x'] + o['w']) - max(l['x'], o['x']); iy = min(l['y'] + l['h'], o['y'] + o['h']) - max(l['y'], o['y'])
            return ix > 0 and iy > 0 and ix * iy > .3 * min(l['w'] * l['h'], o['w'] * o['h'])
        if not any(hit(o) for o in out): out.append(l)
    return {'file': f, 'lines': sorted(out, key=lambda l: (l['y'], l['x']))}
if sys.argv[1] == 'ocr':
    files = sys.argv[2:]
    if files == ['-']: files = [l.rstrip('\n') for l in sys.stdin if l.strip()]
    with ThreadPoolExecutor(max(1, (os.cpu_count() or 2) - 1)) as ex: print(json.dumps(list(ex.map(ocr, files))))
else:
    r = subprocess.run(['hunspell', '-a', '-d', 'en_US,en_GB', '-i', 'utf-8'], input=''.join('^' + l + '\n' for l in sys.stdin.read().replace('’', "'").splitlines()), capture_output=True, text=True).stdout
    out = []
    for l in r.splitlines():
        if l[:1] == '&': a, b = l.split(':', 1); out.append({'word': a.split()[1], 'guesses': [g.strip() for g in b.split(',')][:3]})
        elif l[:1] == '#': out.append({'word': l.split()[1], 'guesses': []})
    print(json.dumps(out))

"""How a finished film moves: where the picture rests too long, where the end card outstays its welcome, and how much of the
film is in motion. After cinetic's tempo review (MIT) and the frame counts published by motionmaxxing (Apache-2.0)."""
import json, subprocess, sys
import numpy as np

def main():
    ff, src, w, h = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]); k = 160 / max(w, h); W, H = max(2, round(w * k)), max(2, round(h * k)); R = 15
    raw = subprocess.run([ff, '-v', 'error', '-i', src, '-an', '-vf', f'fps={R},scale={W}:{H}:flags=area', '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-'], capture_output=True, check=True).stdout
    v = np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3).astype(np.int16); n = len(v); step = 3  # pictures a fifth of a second apart
    d = np.abs(v[step:] - v[:-step]).max(3); area = (d > 14).mean((1, 2)); soft = d.mean((1, 2)); t = (np.arange(len(area)) + step) / R; end = n / R
    # Almost nothing changes: under 1.2% of the picture, and no slow camera move either.
    calm = (area < .012) & (soft < .9); runs = []; i = 0
    while i < len(calm):
        if calm[i]:
            j = i
            while j + 1 < len(calm) and calm[j + 1]: j += 1
            a, b = i / R, t[j]
            if b - a >= .5: runs.append([round(float(a), 2), round(float(b), 2)])
            i = j
        i += 1
    tail = next((r for r in runs if r[1] > end - .35), None); moving = float((~calm).mean())
    print(json.dumps(dict(seconds=round(end, 2), moving=round(moving, 3), median=round(float(np.median(area)), 4), still=[r for r in runs if r is not tail], tail=round(end - tail[0], 2) if tail else 0,
                          curve=[[round(float(t[i]), 2), round(float(area[i]), 3)] for i in range(0, len(t), max(1, len(t) // 240))])))
main()

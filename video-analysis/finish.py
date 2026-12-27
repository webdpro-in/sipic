"""How rich a picture looks, whatever it shows: modelling by light, highlights, tonal range, fine surface and colour. Compared between a film and its reference."""
import cv2, numpy as np

def finish(img):
    h, w = img.shape[:2]; k = 640 / max(h, w); f = cv2.resize(img, None, fx=k, fy=k, interpolation=cv2.INTER_AREA).astype(np.float32) / 255; g = cv2.cvtColor(f, cv2.COLOR_BGR2GRAY)
    s = cv2.GaussianBlur(g, (0, 0), 2.2); d = np.hypot(cv2.Sobel(s, cv2.CV_32F, 1, 0, ksize=3), cv2.Sobel(s, cv2.CV_32F, 0, 1, ksize=3)) / 8
    lab = cv2.cvtColor(f, cv2.COLOR_BGR2LAB); c = np.hypot(lab[..., 1], lab[..., 2]); wide = cv2.GaussianBlur(g, (0, 0), 14); fine = g - cv2.GaussianBlur(g, (0, 0), 1.1); p = np.percentile(g, [3, 50, 97])
    return dict(shading=float(((d > .0012) & (d < .022)).mean()),       # light rolling over a surface; flat colour has none
                shine=float(((g - wide) > .16).mean()),                 # small bright places: highlights, rims, glows
                dark=float(p[0]), mid=float(p[1]), light=float(p[2]),   # tonal range
                detail=float(np.sqrt((fine ** 2).mean()) * 10),         # texture and small parts
                colour=float(np.percentile(c, 90) / 100),               # strength of the strongest colours
                spread=float(c.std() / 100))                            # colour set against calm
def average(images):
    r = [finish(x) for x in images]; return {k: round(float(np.mean([q[k] for q in r])), 4) for k in r[0]}

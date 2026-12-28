// Named motion curves. Everything is a cubic-bezier or a spring so a curve measured
// from a reference video can be used directly.
export type Bezier = [number, number, number, number];
export const EASES: Record<string, Bezier> = {
  linear: [0, 0, 1, 1],
  'ease-in': [0.42, 0, 1, 1],
  'ease-out': [0, 0, 0.58, 1],
  'ease-in-out': [0.42, 0, 0.58, 1],
  smooth: [0.4, 0, 0.2, 1],
  'quart-out': [0.25, 1, 0.5, 1],
  'expo-out': [0.16, 1, 0.3, 1],
  'expo-in': [0.7, 0, 0.84, 0],
  'expo-in-out': [0.87, 0, 0.13, 1],
  'quint-in-out': [0.83, 0, 0.17, 1],
  'cubic-in-out': [0.65, 0, 0.35, 1],
  cinematic: [0.76, 0, 0.12, 1],
  glide: [0.22, 0.8, 0.12, 1],
  anticipate: [0.5, -0.25, 0.1, 1],
  overshoot: [0.3, 1.45, 0.45, 1],
  // Fitted to moves measured frame by frame in professional launch films (motionmaxxing, Apache-2.0; see documentation/licences.md).
  'soft-land': [0.187, 0.677, 0.47, 0.96],
  'snap-settle': [0.167, 0.757, 0, 0.97],
  'whip-through': [0.162, 0.328, 0.338, 1],
  travel: [0.49, 0.823, 0.828, 1],
  accelerate: [0.697, 0, 0.823, 0.677],
  'crash-out': [0.662, 0.02, 0.667, 0],
};
export const SPRINGS: Record<string, { damping: number; freq: number }> = {
  spring: { damping: 0.62, freq: 1.6 },
  'spring-soft': { damping: 0.82, freq: 1.25 },
  'spring-snappy': { damping: 0.7, freq: 2.2 },
};
export const EASE_NAMES = [...Object.keys(EASES), ...Object.keys(SPRINGS), 'pop-over', 'hold'];
/** A late lean: 8% past the mark at 72% of the time, then home. */
const popOver = (x: number) => { if (x <= 0) return 0; if (x >= 1) return 1; const P = [[0, 0, 0.6], [0.1, 0.1, 1.9], [0.25, 0.46, 2.45], [0.5, 0.96, 1.15], [0.72, 1.08, 0], [1, 1, -0.05]], i = P.findIndex((p) => x <= p[0]), [a, y0, m0] = P[i - 1], [b, y1, m1] = P[i], h = b - a, t = (x - a) / h; return y0 * (1 + 2 * t) * (1 - t) ** 2 + h * m0 * t * (1 - t) ** 2 + y1 * t * t * (3 - 2 * t) + h * m1 * t * t * (t - 1); };

export function bezier([x1, y1, x2, y2]: Bezier) {
  const c = (a: number, b: number, t: number) => ((1 - 3 * b + 3 * a) * t + (3 * b - 6 * a)) * t * t + 3 * a * t;
  const d = (a: number, b: number, t: number) => 3 * (1 - 3 * b + 3 * a) * t * t + 2 * (3 * b - 6 * a) * t + 3 * a;
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    if (x1 === y1 && x2 === y2) return x;
    let t = x;
    for (let i = 0; i < 8; i++) {
      const e = c(x1, x2, t) - x;
      const s = d(x1, x2, t);
      if (Math.abs(e) < 1e-6) return c(y1, y2, t);
      if (Math.abs(s) < 1e-6) break;
      t -= e / s;
    }
    let lo = 0, hi = 1;
    t = x;
    for (let i = 0; i < 30; i++) {
      const v = c(x1, x2, t);
      if (Math.abs(v - x) < 1e-6) break;
      if (v < x) lo = t; else hi = t;
      t = (lo + hi) / 2;
    }
    return c(y1, y2, t);
  };
}
function springFn({ damping, freq }: { damping: number; freq: number }) {
  const w0 = freq * Math.PI * 2, wd = w0 * Math.sqrt(1 - damping * damping);
  const f = (x: number) => 1 - Math.exp(-damping * w0 * x) * (Math.cos(wd * x) + ((damping * w0) / wd) * Math.sin(wd * x));
  const end = f(1);
  return (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : f(x) / end);
}
const memo = new Map<string, (x: number) => number>();
export function ease(e: string | number[] | undefined, fallback = 'expo-out'): (x: number) => number {
  const k = e === undefined ? fallback : Array.isArray(e) ? e.join() : e;
  let f = memo.get(k);
  if (!f) {
    if (Array.isArray(e)) f = bezier(e as Bezier);
    else if (k === 'hold') f = (x) => (x >= 1 ? 1 : 0);
    else if (k === 'pop-over') f = popOver;
    else if (SPRINGS[k]) f = springFn(SPRINGS[k]);
    else f = bezier(EASES[k] ?? EASES['expo-out']);
    memo.set(k, f);
  }
  return f;
}

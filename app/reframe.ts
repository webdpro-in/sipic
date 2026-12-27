// Recompose a film for another shape. Artwork moves as one piece, type is refitted to the new width, and the two are stacked when
// they no longer fit side by side. It is a sound starting point that the director still looks at and improves.
import { getBoundingBox } from '@remotion/paths';
import type { FilmT } from './schema.ts';

type Box = { l: number; t: number; r: number; b: number };
const num = (v: any, full: number, d = 0) => (typeof v === 'string' ? (parseFloat(v) / 100) * full : (v ?? d));
const AX: Record<string, number> = { l: 0, c: 0.5, r: 1 }, side = (a = 'tl') => (/l$/.test(a) ? 'l' : /r$/.test(a) ? 'r' : 'c'), row = (a = 'tl') => (/^t/.test(a) ? 0 : /^b/.test(a) ? 1 : 0.5);
const join = (b: Box[]): Box | null => (b.length ? { l: Math.min(...b.map((x) => x.l)), t: Math.min(...b.map((x) => x.t)), r: Math.max(...b.map((x) => x.r)), b: Math.max(...b.map((x) => x.b)) } : null);
const isText = (l: any) => l.type === 'text' || l.type === 'number';
const longest = (l: any) => Math.max(...[l.text ?? `${l.prefix ?? ''}${(l.to ?? 0).toLocaleString()}${l.suffix ?? ''}`, ...(l.swap ?? []).map((x: any) => x.text)].flatMap((x: string) => x.split('\n').map((q) => q.length)));
const em = (l: any) => (l.role === 'label' || l.role === 'mono' ? 0.62 : 0.55), lines = (l: any) => (l.text ?? '').split('\n').length;

function boxOf(l: any, W: number, H: number): Box {
  let w: number, h: number, x = num(l.x, W), y = num(l.y, H);
  if (isText(l)) { const s = l.size ?? 64; w = longest(l) * s * em(l); h = lines(l) * s * 1.08; if (l.w !== undefined && w > num(l.w, W)) { h *= Math.ceil(w / num(l.w, W)); w = num(l.w, W); } }
  else if (l.type === 'path') { try { const b = getBoundingBox(l.d); return { l: x + b.x1, t: y + b.y1, r: x + b.x2, b: y + b.y2 }; } catch { w = num(l.w, W, W / 2); h = num(l.h, H, H / 2); } }
  else if (l.type === 'icon' || l.type === 'cursor') w = h = l.size ?? num(l.w, W, 96);
  else { w = num(l.w, W, l.type === 'group' ? W : 400); h = num(l.h, H, l.type === 'screen' || l.type === 'image' ? w * 0.625 : l.type === 'group' ? H : 300); }
  if (l.follow) try { const b = getBoundingBox(l.follow.d); return { l: x + b.x1 - w / 2, t: y + b.y1 - h / 2, r: x + b.x2 + w / 2, b: y + b.y2 + h / 2 }; } catch { /* keep the resting box */ }
  const a = AX[side(l.anchor)], b = row(l.anchor); return { l: x - w * a, t: y - h * b, r: x + w * (1 - a), b: y + h * (1 - b) };
}

function lay(layers: any[], W: number, H: number, w: number, h: number, captions: boolean, n: { i: number }): any[] {
  const m = Math.round(w * 0.07), top = Math.round(h * 0.07), floor = h * (captions ? 0.82 : 0.93), tall = w / h < W / H;
  const cover = (l: any) => !l.x && !l.y && (((l.w === undefined || num(l.w, W) >= W * 0.98) && ['image', 'video', 'shader', 'three'].includes(l.type)) || (l.type === 'shape' && num(l.w, W) >= W * 0.98 && num(l.h, H) >= H * 0.98));
  const stage = (l: any) => l.type === 'group' && !l.x && !l.y && l.w === undefined && l.h === undefined;
  const free = layers.filter((l) => !cover(l) && !stage(l)), art0 = free.filter((l) => !isText(l)), big = Math.max(0, ...free.filter(isText).map((l) => l.size ?? 64));
  const ab = join(art0.map((l) => boxOf(l, W, H)));
  // Small type that sits on or next to the artwork is a label of it and travels with it.
  const isLabel = (l: any) => { if (!isText(l) || !ab || (l.size ?? 64) >= big) return false; const b = boxOf(l, W, H), g = H * 0.08; return b.t < ab.b + g && b.b > ab.t - g && b.l < ab.r + W * 0.06 && b.r > ab.l - W * 0.06; };
  const art = free.filter((l) => !isText(l) || isLabel(l)), text = free.filter((l) => isText(l) && !isLabel(l)), a = join(art.map((l) => boxOf(l, W, H)));
  const vis = a && { l: Math.max(0, a.l), t: Math.max(0, a.t), r: Math.min(W, a.r), b: Math.min(H, a.b) }, tb = join(text.map((l) => boxOf(l, W, H)));
  const beside = tall && !!vis && !!tb && Math.min(tb.b, vis.b) - Math.max(tb.t, vis.t) > (tb.b - tb.t) * 0.3 && Math.min(tb.r, vis.r) - Math.max(tb.l, vis.l) < (tb.r - tb.l) * 0.45, apart = !!vis && !!tb && (beside || tb.t > vis.b - H * 0.03);
  let k = 1, gx = 0, gy = 0, artBox = null as Box | null, settle: (limit: number) => void = () => {};
  if (vis) {
    const vw = Math.max(1, vis.r - vis.l), vh = Math.max(1, vis.b - vis.t), bleeds = a!.r > W * 1.005, room = beside ? h * 0.44 : h * 0.62; k = Math.min((w - m - (bleeds ? 0 : m)) / vw, room / vh, 1.35);
    const put = (cy: number) => {
      const left = tall || (vis.l + vis.r) / 2 < W * 0.45 ? m : bleeds ? w - vw * k : (((vis.l + vis.r) / 2) / W) * w - (vw * k) / 2;
      gx = left - (W / 2 + (vis.l - W / 2) * k); gy = cy - (H / 2 + ((vis.t + vis.b) / 2 - H / 2) * k); artBox = { l: left, r: left + vw * k, t: cy - (vh * k) / 2, b: cy + (vh * k) / 2 };
    };
    put(beside ? h * 0.33 : Math.max(top + (vh * k) / 2, Math.min(floor - (vh * k) / 2, ((vis.t + vis.b) / 2 / H) * h)));
    settle = (limit) => { if (!artBox || artBox.b <= limit) return; const room = limit - top; if (vh * k > room) k = Math.max(0.12, room / vh); put(Math.max(top + (vh * k) / 2, limit - (vh * k) / 2)); };
  }
  // Type: fit, then stack in reading order.
  const placed = new Map<any, any>(), order = [...text].sort((p, q) => boxOf(p, W, H).t - boxOf(q, W, H).t), fitted = order.map((l) => { const s = l.size ?? 64, wrap = l.role !== 'display' && !l.swap && lines(l) === 1 && longest(l) > 18 ? 2 : 1, size = Math.round(Math.min(s * (tall ? 1 : Math.max(0.6, h / H)), ((w - 2 * m) * wrap) / (longest(l) * em(l)))); return { l, size, hh: lines(l) * wrap * size * 1.1, y0: (boxOf(l, W, H).t / H) * h }; });
  if (fitted.length) {
    const gap = h * 0.022, total = fitted.reduce((s, f) => s + f.hh, 0) + gap * (fitted.length - 1); let y = beside ? Math.max(artBox!.b + h * 0.05, h * 0.7 - total / 2) : apart ? Math.max(fitted[0].y0, artBox!.b + h * 0.04) : fitted[0].y0;
    fitted.forEach((f, i) => { const at = i === 0 ? y : beside ? y : Math.max(y, f.y0); (f as any).y = at; y = at + f.hh + gap; });
    const over = Math.max(0, y - gap - floor), first = (fitted[0] as any).y; if (over) { const lift = Math.min(over, first - top); fitted.forEach((f: any) => { f.y -= lift; }); }
    if (apart) settle((fitted[0] as any).y - h * 0.035);
    for (const f of fitted as any[]) { const sd = side(f.l.anchor), an = `${f.l.anchor ?? 'tl'}`, centred = sd === 'c' && Math.abs(num(f.l.x, W) / W - 0.5) < 0.08, keep = centred ? 'c' : tall ? 'l' : sd, r = row(an), wd = w - 2 * m, anchor = `${r === 0 ? 't' : r === 1 ? 'b' : ''}${keep === 'c' ? '' : keep}` || 'c'; placed.set(f.l, { ...f.l, size: f.size, anchor, x: keep === 'c' ? w / 2 : keep === 'r' ? w - m : tall ? m : Math.round((num(f.l.x, W) / W) * w), y: Math.round(f.y + f.hh * r), ...(f.l.marquee || f.l.type === 'number' ? {} : { w: tall || keep !== 'l' ? wd : Math.round(w - m - (num(f.l.x, W) / W) * w), align: keep === 'c' ? 'center' : keep === 'r' ? 'right' : (f.l.align ?? 'left') }) }); }
  }
  const out: any[] = []; let run: any[] = [];
  const flush = () => { if (run.length) out.push({ id: `art-${++n.i}`, type: 'group', x: Math.round(gx), y: Math.round(gy), w: W, h: H, scale: +k.toFixed(4), children: run }); run = []; };
  for (const l of layers) { if (art.includes(l)) { run.push(l); continue; } flush(); if (stage(l)) out.push({ ...l, children: lay(l.children, W, H, w, h, captions, n) }); else if (cover(l)) out.push(l.type === 'shape' ? { ...l, w, h } : l); else out.push(placed.get(l) ?? l); }
  flush(); return out;
}

export function reframe(film: FilmT, w: number, h: number, captions: boolean): FilmT {
  const { width: W, height: H } = film.format, n = { i: 0 };
  return { ...film, format: { ...film.format, width: w, height: h }, scenes: film.scenes.map((s) => ({ ...s, layers: lay(s.layers, W, H, w, h, captions, n) as any })), ...(film.overlays?.length ? { overlays: lay(film.overlays, W, H, w, h, captions, n) as any } : {}) };
}

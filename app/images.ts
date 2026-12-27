import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
sharp.cache(false);
export async function size(f: string) { const m = await sharp(f).metadata(); const r = (m.orientation ?? 1) >= 5; return { w: r ? m.height! : m.width!, h: r ? m.width! : m.height!, alpha: m.hasAlpha }; }
/** JPEG small enough for a chat message. */
export async function forChat(f: string, budget = 380_000, width = 1560): Promise<string> {
  let w = width, q = 80;
  for (;;) { const b = await sharp(f).rotate().flatten({ background: '#808080' }).resize({ width: w, height: 2000, fit: 'inside', withoutEnlargement: true }).jpeg({ quality: q, mozjpeg: true }).toBuffer(); if (b.length < budget || w < 500) return b.toString('base64'); q = q > 62 ? q - 10 : q; w = Math.round(w * 0.86); }
}
const esc = (s: string) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]!);
export async function sheet(cells: { file: string; label: string }[], out: string, o: { cols?: number; cell?: number } = {}) {
  const m = await size(cells[0].file), tall = m.h > m.w, cols = Math.min(cells.length, o.cols ?? (tall ? 6 : 3)), cw = o.cell ?? Math.floor(1560 / cols) - 8, ch = Math.round((cw * m.h) / m.w), L = 26, rows = Math.ceil(cells.length / cols);
  const parts = await Promise.all(cells.map(async (c, i) => ({ input: await sharp(c.file).flatten({ background: '#808080' }).resize(cw, ch, { fit: 'contain', background: '#282828' }).toBuffer(), left: 6 + (i % cols) * (cw + 8), top: 6 + Math.floor(i / cols) * (ch + L + 8) + L })));
  const W = cols * (cw + 8) + 4, H = rows * (ch + L + 8) + 4;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${cells.map((c, i) => `<text x="${8 + (i % cols) * (cw + 8)}" y="${6 + Math.floor(i / cols) * (ch + L + 8) + 18}" font-family="Helvetica" font-size="15" fill="#eee">${esc(c.label)}</text>`).join('')}</svg>`;
  fs.mkdirSync(path.dirname(out), { recursive: true });
  await sharp({ create: { width: W, height: H, channels: 3, background: '#1c1c1c' } }).composite([...parts, { input: Buffer.from(svg), left: 0, top: 0 }]).jpeg({ quality: 84 }).toFile(out);
  return out;
}
export type RGB = [number, number, number];
export const toHex = (c: number[]) => '#' + c.slice(0, 3).map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
export function parseColor(s: string): RGB | undefined {
  let m = /^#([0-9a-f]{3,8})$/i.exec(s.trim());
  if (m) { const h = m[1].length < 6 ? [...m[1]].map((c) => c + c).join('') : m[1]; return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB; }
  m = /^rgba?\(([^)]+)\)/i.exec(s); if (m) return m[1].split(/[\s,/]+/).slice(0, 3).map(Number) as RGB;
  m = /^color\(srgb ([^)]+)\)/i.exec(s); if (m) return m[1].split(/[\s/]+/).slice(0, 3).map((v) => Number(v) * 255) as RGB;
}
const lin = (v: number) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
export const luminance = (c: RGB) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
export function contrast(a: RGB, b: RGB) { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
export function lab(c: RGB): RGB { const [r, g, b] = c.map(lin); const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116); const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.9505), y = f(0.2126 * r + 0.7152 * g + 0.0722 * b), z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089); return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; }
export const deltaE = (a: RGB, b: RGB) => { const x = lab(a), y = lab(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
export async function palette(f: string, n = 6) {
  const { data, info } = await sharp(f).ensureAlpha().resize(72, 72, { fit: 'inside', kernel: 'nearest' }).raw().toBuffer({ resolveWithObject: true });
  const bins = new Map<number, { c: number[]; n: number }>(); let N = 0;
  for (let i = 0; i < data.length; i += info.channels) { if (data[i + 3] < 128) continue; N++; const k = ((data[i] >> 4) << 8) | ((data[i + 1] >> 4) << 4) | (data[i + 2] >> 4), b = bins.get(k) ?? { c: [0, 0, 0], n: 0 }; b.c[0] += data[i]; b.c[1] += data[i + 1]; b.c[2] += data[i + 2]; b.n++; bins.set(k, b); }
  const out: { rgb: RGB; n: number }[] = [];
  for (const b of [...bins.values()].sort((x, y) => y.n - x.n)) { const c = b.c.map((v) => v / b.n) as RGB, h = out.find((o) => deltaE(o.rgb, c) < 13); if (h) h.n += b.n; else out.push({ rgb: c, n: b.n }); }
  return out.sort((a, b) => b.n - a.n).slice(0, n).map((o) => { const [, a, b] = lab(o.rgb); return { hex: toHex(o.rgb), share: +(o.n / Math.max(1, N)).toFixed(3), chroma: Math.round(Math.hypot(a, b)) }; });
}
/** Contrast of a text colour against what is really behind it in the rendered frame. */
/** Contrast of the least readable stretch of a text box: measured in cells, so one word crossing onto a dark picture is not averaged away. */
export async function measuredContrast(file: string, box: number[], color: RGB, rows = 1) {
  const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const x0 = Math.max(0, Math.floor(box[0])), y0 = Math.max(0, Math.floor(box[1])), x1 = Math.min(info.width, Math.ceil(box[2])), y1 = Math.min(info.height, Math.ceil(box[3]));
  if (x1 - x0 < 6 || y1 - y0 < 4) return undefined;
  const cols = Math.max(1, Math.min(8, Math.round((x1 - x0) / 60))), step = Math.max(1, Math.round(Math.sqrt(((x1 - x0) * (y1 - y0)) / 9000))); let worst: number | undefined;
  for (let r = 0; r < rows; r++) {
    const cells: (number | undefined)[] = [];
    for (let c = 0; c < cols; c++) {
      const px: { p: RGB; d: number }[] = [], a = x0 + ((x1 - x0) * c) / cols, b = x0 + ((x1 - x0) * (c + 1)) / cols, t = y0 + ((y1 - y0) * r) / rows, e = y0 + ((y1 - y0) * (r + 1)) / rows;
      for (let y = Math.floor(t); y < e; y += step) for (let x = Math.floor(a); x < b; x += step) { const i = (y * info.width + x) * 3, p: RGB = [data[i], data[i + 1], data[i + 2]]; px.push({ p, d: deltaE(p, color) }); }
      if (px.length < 12 || !px.some((q) => q.d < 14)) { cells.push(undefined); continue; } // no letters in this cell
      const bg = px.sort((m, n) => n.d - m.d).slice(0, Math.max(6, Math.floor(px.length * 0.55))).map((q) => contrast(q.p, color)).sort((m, n) => m - n); cells.push(bg[Math.floor(bg.length * 0.35)]);
    }
    for (let c = 0; c < cells.length; c++) { const v = cells[c], n = cells[c + 1] ?? cells[c - 1]; if (v === undefined || (cells.length > 1 && n === undefined)) continue; const m = Math.max(v, n ?? v); if (worst === undefined || m < worst) worst = m; }
  }
  return worst === undefined ? undefined : +worst.toFixed(2);
}

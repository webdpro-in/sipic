// Checks on creative work. The connected AI makes the decisions; this module holds them to the evidence and to craft rules.
import { FONTS } from './fonts.ts';
import { contrast, deltaE, parseColor, type RGB } from './images.ts';
import type { FilmT, ThemeT } from './schema.ts';
import { walk } from './schema.ts';
import type { Project } from './store.ts';

export type Note = { level: 'error' | 'warning' | 'advice'; where: string; message: string };
const HYPE = /\b(revolutionary|game[- ]chang\w+|cutting[- ]edge|world[- ]class|next[- ]level|seamless(ly)?|unleash|supercharge|unlock the power|best[- ]in[- ]class|state[- ]of[- ]the[- ]art|disrupt\w*|effortless(ly)?|elevate your|one[- ]stop|the future of|like never before|say goodbye to|transform your|empower\w*)\b/gi;
export const words = (s: string) => s.replace(/\[pause[^\]]*\]/gi, ' ').split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
/** Everything the user actually supplied about the product, as one searchable text. */
export function evidence(p: Project): string {
  const w = p.product?.website;
  return [p.name, p.description, p.objective, p.audience, w?.title, w?.description, w?.bodyText, ...(w?.pages ?? []).map((x: any) => x.text), ...(w?.sections ?? []).flatMap((s: any) => [s.text, s.follows]), ...(p.product?.documents ?? []).map((d: any) => d.text), ...(p.product?.facts ?? []).map((f: any) => (typeof f === 'string' ? f : f.fact)), ...p.assets.flatMap((a) => [a.description, (a as any).text])].filter(Boolean).join('\n');
}
const nums = (s: string) => [...s.matchAll(/(?<![\w-])[₹$€£]?\d[\d,.]*\s?(%|x|k|m|bn|cr|crore|lakh|million|billion)?/gi)].map((m) => m[0].trim().replace(/[.,]$/, '')).filter((n) => /\d/.test(n));
export function scriptNotes(p: Project, s: any): Note[] {
  const n: Note[] = [], src = evidence(p).toLowerCase(), flat = src.replace(/[,\s]/g, ''), all = s.beats.map((b: any) => b.voiceover ?? '').join(' '), W = words(all), T = s.target_seconds ?? p.targetDuration;
  const roles = s.beats.map((b: any) => b.role);
  if (!roles.includes('hook')) n.push({ level: 'warning', where: 'script', message: 'No beat has the role "hook". The first three seconds decide whether anyone stays.' });
  if (!roles.includes('cta')) n.push({ level: 'warning', where: 'script', message: 'No beat has the role "cta".' });
  if (T && W) { const sec = W / 2.45; if (sec > T * 0.92) n.push({ level: 'warning', where: 'script', message: `${W} spoken words need about ${Math.round(sec)}s, too much for a ${T}s film. Aim for ${Math.round(T * 2)} words or fewer so pictures have room.` }); }
  for (const b of s.beats) {
    const t = `${b.voiceover ?? ''} ${b.on_screen ?? ''}`;
    for (const m of t.matchAll(HYPE)) n.push({ level: 'warning', where: `beat ${b.id}`, message: `"${m[0]}" is filler praise. Say what the product does.` });
    if (['feature', 'value', 'proof'].includes(b.role) && !b.evidence) n.push({ level: 'error', where: `beat ${b.id}`, message: 'This beat makes a product claim without evidence. Quote the source, for example the website line, screenshot or document that shows it.' });
    for (const x of nums(t)) if (!flat.includes(x.toLowerCase().replace(/[,\s]/g, '')) && Number(x.replace(/\D/g, '')) > 3) n.push({ level: 'error', where: `beat ${b.id}`, message: `The figure "${x}" does not appear in any product material. Remove it, or add its source with import_product_assets facts.` });
    const v = words(b.voiceover ?? ''); if (v > 28) n.push({ level: 'advice', where: `beat ${b.id}`, message: `${v} words in one beat. Shorter lines cut better.` });
  }
  return n;
}
export function themeNotes(p: Project, t: ThemeT): Note[] {
  const n: Note[] = [], c = (k: string) => parseColor(t.colors[k] as string), bg = c('background')!, bad = Object.entries(t.colors).filter(([, v]) => !parseColor(v as string));
  if (bad.length) return [{ level: 'error', where: 'theme.colors', message: `Use hex colours. Not understood: ${bad.map(([k]) => k).join(', ')}` }];
  const chk = (k: string, on: RGB, min: number, lv: Note['level'], w: string) => { const r = contrast(c(k)!, on); if (r < min) n.push({ level: lv, where: `theme.colors.${k}`, message: `${t.colors[k]} on ${w} has contrast ${r.toFixed(1)}; needs ${min}.` }); };
  chk('ink', bg, 7, 'error', 'background'); chk('ink', c('surface')!, 4.5, 'warning', 'surface'); chk('muted', bg, 4.5, 'warning', 'background'); chk('accent', bg, 2.2, 'warning', 'background');
  const known = new Set([...Object.keys(FONTS), ...p.assets.filter((a) => a.kind === 'font').map((a) => a.family)]);
  for (const [r, v] of Object.entries(t.type)) if (v && !known.has(v.font)) n.push({ level: 'error', where: `theme.type.${r}`, message: `"${v.font}" is not available. Bundled: ${Object.keys(FONTS).join(', ')}. Brand font files can be added with import_product_assets.` });
  const brand = (p.brand?.palette ?? []).map((x: any) => parseColor(x.hex)).filter(Boolean) as RGB[];
  if (brand.length && !brand.some((b) => deltaE(b, c('accent')!) < 14)) n.push({ level: 'warning', where: 'theme.colors.accent', message: `The accent ${t.colors.accent} is not a colour the brand uses (${p.brand.palette.slice(0, 6).map((x: any) => x.hex).join(', ')}).` });
  return n;
}
export function filmNotes(p: Project, f: FilmT): Note[] {
  const n: Note[] = [], enter: Record<string, number> = {}, tr: Record<string, number> = {}; let animated = 0;
  const ids = new Set(p.assets.map((a) => a.id)), min = Math.min(f.format.width, f.format.height), known = new Set([...Object.keys(FONTS), ...p.assets.filter((a) => a.kind === 'font').map((a) => a.family)]);
  const seen = new Set<string>();
  for (const s of f.scenes) {
    if (seen.has(s.id)) n.push({ level: 'error', where: `scene ${s.id}`, message: 'Two scenes share this id' }); seen.add(s.id);
    const L = new Set<string>(); let text = 0;
    if (s.transition && s.transition.type !== 'cut') tr[s.transition.type] = (tr[s.transition.type] ?? 0) + 1;
    walk(s.layers, (l) => {
      const w = `scene ${s.id}, layer ${l.id}`;
      if (L.has(l.id)) n.push({ level: 'error', where: w, message: 'Two layers in this scene share this id' }); L.add(l.id);
      for (const a of [l.asset, ...(l.objects ?? []).map((o: any) => o.material?.texture)]) if (a && !ids.has(a)) n.push({ level: 'error', where: w, message: `There is no asset "${a}" in the project` });
      if (l.font && !known.has(l.font)) n.push({ level: 'error', where: w, message: `Font "${l.font}" is not available` });
      if (l.type === 'svg' && !l.markup && !l.asset) n.push({ level: 'error', where: w, message: 'An svg layer needs markup or an asset' });
      if (l.type === 'svg') for (const q of l.parts ?? []) if (!/^[\w\s#.,>+~*:()[\]="'-]+$/.test(q.select)) n.push({ level: 'error', where: w, message: `Bad selector "${q.select}"` });
      if (l.enter?.type && l.enter.type !== 'none') { enter[l.enter.type] = (enter[l.enter.type] ?? 0) + 1; animated++; }
      if (l.type === 'text') { text += words(l.text); if ((l.size ?? 48) < min * 0.02 && !l.decorative) n.push({ level: 'warning', where: w, message: `${l.size}px text is too small to read on a phone; use at least ${Math.round(min * 0.024)}px or mark it decorative` }); }
      if (l.type === 'chart' && !l.illustrative) n.push({ level: 'warning', where: w, message: 'Chart values must come from product material. If they only illustrate an idea, set illustrative: true and do not caption them as results.' });
    });
    if (text > 9 + s.duration * 3.2) n.push({ level: 'warning', where: `scene ${s.id}`, message: `${text} words on screen in ${s.duration}s cannot be read. Cut words or split the scene.` });
    if (s.voiceover?.text && !s.sfx?.length) n.push({ level: 'advice', where: `scene ${s.id}`, message: 'No sound cues in this scene.' });
  }
  const top = Object.entries(enter).sort((a, b) => b[1] - a[1])[0];
  if (top && animated >= 10 && top[1] / animated > 0.6) n.push({ level: 'advice', where: 'film', message: `${Math.round((100 * top[1]) / animated)}% of entrances are "${top[0]}". Vary the idea, not just the timing, or the film will read as a template.` });
  const T = Object.entries(tr).sort((a, b) => b[1] - a[1])[0];
  if (T && f.scenes.length >= 6 && T[1] / (f.scenes.length - 1) > 0.7) n.push({ level: 'advice', where: 'film', message: `Nearly every scene arrives with "${T[0]}". Use cuts for rhythm and save the transition for changes of subject.` });
  const d = f.scenes.map((s) => s.duration); if (d.length >= 5 && Math.max(...d) - Math.min(...d) < 0.8) n.push({ level: 'advice', where: 'film', message: 'All scenes last about the same time. Contrast in length creates rhythm.' });
  return n;
}
export const fmt = (n: Note[]) => n.map((x) => `- ${x.level.toUpperCase()} ${x.where}: ${x.message}`).join('\n');

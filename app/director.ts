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
  if (f.scenes.length && f.audio?.voice?.provider !== 'none' && !f.scenes.some((s) => s.voiceover?.text?.trim())) n.push({ level: 'warning', where: 'film', message: 'There is no narrator. Write a voiceover for the scenes and run generate_voiceover. If the user asked for a film without a voice, set audio.voice.provider to "none".' });
  const d = f.scenes.map((s) => s.duration); if (d.length >= 5 && Math.max(...d) - Math.min(...d) < 0.8) n.push({ level: 'advice', where: 'film', message: 'All scenes last about the same time. Contrast in length creates rhythm.' });
  return n;
}
/** The finishing touches a reference can have, and how to tell whether a film uses them. */
export const EFFECTS: Record<string, { how: string; has: (l: any, s: any, f: FilmT) => boolean }> = {
  'gradient-text': { how: 'text fill:{type:"linear",stops:[...]} or emphasis.fill', has: (l, _s, f) => !!(l.fill && (l.type === 'text' || l.type === 'number')) || !!l.emphasis?.fill || !!(l.type === 'text' && /\*/.test(l.text) && f.theme.emphasis?.fill) },
  'light-sweep': { how: 'text shine:{at,duration}', has: (l) => !!l.shine },
  'edge-light': { how: 'edge:{colors,width} on cards, screens and pictures', has: (l) => !!l.edge },
  'soft-glow': { how: 'glow:{colors,blur,y,opacity} under cards and shapes', has: (l) => !!l.glow },
  'motion-blur': { how: 'theme.motion.motionBlur: 1, or motionBlur on fast layers', has: (l, _s, f) => !!(l.motionBlur ?? f.theme.motion?.motionBlur) },
  '3d-tilt': { how: 'rotateX and rotateY keys, or a group with space:true and z on its children', has: (l) => !!(l.space || l.rotateX || l.rotateY || l.keys?.rotateX || l.keys?.rotateY || l.type === 'three') },
  'pointer': { how: 'a cursor layer with clicks, or cursor on a screen', has: (l) => l.type === 'cursor' || !!l.cursor?.length },
  'blurred-words': { how: 'text split:"words" with enter:{type:"blur"}', has: (l) => l.type === 'text' && l.enter?.type === 'blur' },
  'shape-becomes-next': { how: 'path morph, or w, h and radius keys that turn one object into the next inside a scene', has: (l) => !!l.morph?.length || !!(l.keys?.w && l.keys?.h) || !!(l.keys?.w && l.keys?.radius) },
  'real-interface': { how: 'screen layers with focus moves', has: (l) => l.type === 'screen' },
};
const RANK: Record<string, number> = { light: 1, regular: 2, medium: 3, bold: 4, heavy: 5 }, med = (a: number[]) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0; };
/** What leads the eye in a measured film: its headlines, air, pace and colour. */
export function look(m: any) {
  const head = m.scenes.flatMap((s: any) => s.text.filter((t: any) => t.heightPct >= 4.5 && /[a-z]{3}/i.test(t.text)).slice(0, 4)), s = m.summary;
  return { height: med(head.map((t: any) => t.heightPct)), weight: med(head.map((t: any) => RANK[t.weight]).filter(Boolean)), empty: s.averageEmptySpace as number, brightness: s.averageBrightness as number, active: s.motion.activeShare as number, events: s.motion.eventsPerSecond as number, scene: s.medianSceneSeconds as number, tempo: (m.audio?.tempoBpm ?? 0) as number };
}
export type Match = { name: string; reference: string; film: string; ok: boolean; fix: string };
export function matchReference(ref: any, mine: any, film: FilmT, effects: string[]): Match[] {
  const a = look(ref), b = look(mine), out: Match[] = [], names = ['', 'light', 'regular', 'medium', 'bold', 'heavy'], pc = (n: number) => `${Math.round(n * 100)}%`;
  const add = (name: string, reference: string, f: string, ok: boolean, fix: string) => out.push({ name, reference, film: f, ok, fix: ok ? '' : fix }), ratio = (x: number, y: number) => y / Math.max(1e-3, x);
  if (a.height && b.height) { const r = ratio(a.height, b.height); add('Headline size', `${a.height.toFixed(1)}% of the height`, `${b.height.toFixed(1)}%`, r > 0.6 && r < 1.6, `Make the leading text about ${Math.round((100 * a.height) / b.height)}% of its present size.`); }
  if (a.weight && b.weight) add('Headline weight', names[a.weight], names[b.weight], Math.abs(a.weight - b.weight) < 1, `The type is ${b.weight > a.weight ? 'heavier' : 'lighter'} than the reference. Change the display weight with change_typography.`);
  add('Empty space', pc(a.empty), pc(b.empty), Math.abs(a.empty - b.empty) < 0.14, b.empty < a.empty ? 'The frames are fuller. Remove elements or make them smaller.' : 'The frames are emptier. Let the product fill more of them.');
  add('Brightness', pc(a.brightness), pc(b.brightness), Math.abs(a.brightness - b.brightness) < 0.18, `Bring the backgrounds closer to the reference (${ref.summary.palette[0]?.hex}) while keeping the brand colours.`);
  add('Time in motion', pc(a.active), pc(b.active), b.active > a.active - 0.16, 'Pictures stand still for longer than in the reference. Overlap the moves and keep a slow drift during holds.');
  add('Moves a second', a.events.toFixed(2), b.events.toFixed(2), ratio(a.events, b.events) > 0.6, 'Fewer things happen than in the reference. Shorten the holds and add beats.');
  add('Scene length', `${a.scene.toFixed(1)}s`, `${b.scene.toFixed(1)}s`, ratio(a.scene, b.scene) < 1.9 && ratio(a.scene, b.scene) > 0.45, 'Cut at the pace of the reference.');
  if (a.tempo && film.audio?.music?.source !== 'none') { const t = film.audio?.music?.bpm ?? 100, r = t / a.tempo; add('Music tempo', `${Math.round(a.tempo)} BPM`, `${t} BPM`, [0.5, 1, 2].some((k) => Math.abs(r / k - 1) < 0.1), `Set audio.music.bpm near ${Math.round(a.tempo)}.`); }
  for (const e of effects) { const x = EFFECTS[e]; if (!x) continue; let n = 0; for (const s of film.scenes) { let hit = false; walk(s.layers, (l) => { hit ||= x.has(l, s, film); }); if (hit) n++; } add(e.replace(/-/g, ' '), 'used', n ? `in ${n} of ${film.scenes.length} scenes` : 'missing', n > 0, `Use it: ${x.how}.`); }
  return out;
}
export const fmt = (n: Note[]) => n.map((x) => `- ${x.level.toUpperCase()} ${x.where}: ${x.message}`).join('\n');

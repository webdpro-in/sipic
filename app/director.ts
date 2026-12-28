// Checks on creative work. The connected AI makes the decisions; this module holds them to the evidence and to craft rules.
import { FONTS } from './fonts.ts';
import { contrast, deltaE, parseColor, type RGB } from './images.ts';
import type { FilmT, ThemeT } from './schema.ts';
import { walk } from './schema.ts';
import type { Project } from './store.ts';
import { copied, LONGEST, planDrift, SHORTEST } from './match.ts';

export type Note = { /** Stops the finished film, not the work on it. */ final?: boolean; level: 'error' | 'warning' | 'advice'; where: string; message: string };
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
  n.push(...voiceNotes(p, all, p.cuts?.[p.cut]?.film.audio?.voice, 'script'));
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
export const QUIET_WORDS = 20;
/** Every film speaks. A music-led reference gets a few short lines, unless the user asked for narration; only the user can ask for no voice. */
export function voiceNotes(p: Project, spoken: string, voice: any, where: string, seconds = 0): Note[] {
  const lead = p.reference?.lead, w = words(spoken), few = Math.max(QUIET_WORDS, Math.round(seconds));
  if (voice?.provider === 'none') return [];
  if (!w) return [{ level: 'error', final: true, where, message: `This film has no voice, and every film gets one. Write a voiceover${lead === 'music' || lead === 'silent' ? ` of up to ${few} words, because the reference is led by ${lead === 'music' ? 'music' : 'pictures'}` : ''}, then run generate_voiceover. Only if the user said they want no voice, set audio.voice.provider to "none".` }];
  if (voice?.asked) return [];
  if (lead === 'music' || lead === 'silent') return w > few ? [{ level: 'error', where, message: `The reference is led by ${lead === 'music' ? 'music' : 'pictures alone'}, so keep the spoken words to ${few} or fewer (there are ${w}). Only if the user asked for narration, set audio.voice.asked to true.` }] : [];
  return [];
}
/** 40 to 60 seconds, or what the user asked for. A cut made from another one keeps the length it was given. */
export function lengthNotes(p: Project, f: FilmT, from?: string): Note[] {
  const t = f.scenes.reduce((x, s) => x + s.duration, 0), ask = p.targetDuration; if (from || !f.scenes.length) return [];
  if (ask) return Math.abs(t - ask) > Math.max(2, ask * 0.15) ? [{ level: 'warning', where: 'film', message: `Runs ${t.toFixed(1)}s; the user asked for ${ask}s.` }] : [];
  if (t < SHORTEST - 0.5) return [{ level: 'error', final: true, where: 'film', message: `Runs ${t.toFixed(1)}s, and a film runs ${SHORTEST} to ${LONGEST}s. Add beats: one for each further feature, a closer look, a result. Do not stretch the ones there are. Only if the user named a shorter length, pass it as seconds to create_motion_graphics.` }];
  return t > LONGEST + 5 ? [{ level: 'warning', where: 'film', message: `Runs ${t.toFixed(1)}s; ${LONGEST}s is the most, unless the user asked for longer. Drop the weakest beat.` }] : [];
}
export function filmNotes(p: Project, f: FilmT): Note[] {
  const n: Note[] = [], enter: Record<string, number> = {}, tr: Record<string, number> = {}; let animated = 0;
  const ids = new Set(p.assets.map((a) => a.id)), min = Math.min(f.format.width, f.format.height), known = new Set([...Object.keys(FONTS), ...p.assets.filter((a) => a.kind === 'font').map((a) => a.family)]);
  const seen = new Set<string>();
  f.scenes.forEach((s, i) => { const said = s.voiceover?.text?.trim(), next = f.scenes[i + 1]?.voiceover?.text?.trim(); if (said && next && !/[.!?…:"'”’)]$/.test(said) && /^\p{Ll}/u.test(next)) n.push({ level: 'advice', where: `scene ${f.scenes[i + 1].id}`, message: 'The picture cuts in the middle of a spoken sentence. Let the sentence end first, or change the picture inside the scene' }); });
  for (const s of f.scenes) {
    if (seen.has(s.id)) n.push({ level: 'error', where: `scene ${s.id}`, message: 'Two scenes share this id' }); seen.add(s.id);
    if (s.transition?.type === 'morph') { const i = f.scenes.indexOf(s), top = (x: any, id: string) => x?.layers.some((l: any) => l.id === id), c = s.transition.carry ?? []; if (!i) n.push({ level: 'error', where: `scene ${s.id}`, message: 'The first scene has nothing before it to morph from' }); else if (!c.length) n.push({ level: 'error', where: `scene ${s.id}`, message: 'A morph needs carry: [{from: layer in the previous scene, to: layer in this scene}]' }); else for (const q of c) { if (!top(f.scenes[i - 1], q.from)) n.push({ level: 'error', where: `scene ${s.id}`, message: `morph: scene ${f.scenes[i - 1].id} has no top-level layer "${q.from}"` }); if (!top(s, q.to)) n.push({ level: 'error', where: `scene ${s.id}`, message: `morph: this scene has no top-level layer "${q.to}"` }); } }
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
  }
  const top = Object.entries(enter).sort((a, b) => b[1] - a[1])[0];
  if (top && animated >= 10 && top[1] / animated > 0.6) n.push({ level: 'advice', where: 'film', message: `${Math.round((100 * top[1]) / animated)}% of entrances are "${top[0]}". Vary the idea, not just the timing, or the film will read as a template.` });
  const T = Object.entries(tr).sort((a, b) => b[1] - a[1])[0];
  if (T && f.scenes.length >= 6 && T[1] / (f.scenes.length - 1) > 0.7) n.push({ level: 'advice', where: 'film', message: `Nearly every scene arrives with "${T[0]}". Use cuts for rhythm and save the transition for changes of subject.` });
  n.push(...voiceNotes(p, f.scenes.map((s) => s.voiceover?.text ?? '').join(' '), f.audio?.voice, 'film', f.scenes.reduce((t, s) => t + s.duration, 0)));
  const own = p.reference?.words ?? [], names = p.reference?.names ?? [];
  if (own.length) for (const s of f.scenes) walk(s.layers, (l) => { for (const t of [l.type === 'text' ? l.text : '', ...(l.swap ?? []).map((x: any) => x.text)]) { const c = t && copied(t, own, names); if (c) n.push({ level: 'error', where: `scene ${s.id}, layer ${l.id}`, message: `"${c}" comes from the reference. Write new words for this product.` }); } });
  if (p.beatPlan?.rows && f.scenes.length > 1) for (const m of planDrift(p.beatPlan.rows, f)) n.push({ level: 'warning', where: 'beat plan', message: `${m[0].toUpperCase()}${m.slice(1)}.` });
  const d = f.scenes.map((s) => s.duration); if (d.length >= 5 && Math.max(...d) - Math.min(...d) < 0.8) n.push({ level: 'advice', where: 'film', message: 'All scenes last about the same time. Contrast in length creates rhythm.' });
  return n;
}
const travels = (l: any) => { const q = (l.camera?.position ?? []).map((x: any) => x[1]); return q.some((a: number[]) => q.some((b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) > 3)); };
const most = (l: any, k: string) => Math.max(Math.abs(l[k] ?? 0), ...(l.keys?.[k] ?? []).map((q: any) => Math.abs(q[1])));
/** The finishing touches a reference can have, and how strongly (0 to 1) a layer or its scene shows them. */
export const EFFECTS: Record<string, { how: string; has: (l: any, s: any, f: FilmT) => boolean | number }> = {
  'gradient-text': { how: 'text fill:{type:"linear",stops:[...]} or emphasis.fill', has: (l, _s, f) => !!(l.fill && (l.type === 'text' || l.type === 'number')) || !!l.emphasis?.fill || !!(l.type === 'text' && /\*/.test(l.text) && f.theme.emphasis?.fill) },
  'light-sweep': { how: 'text shine:{at,duration}, or a 3D spot whose position moves', has: (l) => !!l.shine || (l.type === 'three' && (l.lights?.spots ?? []).some((q: any) => (q.position?.length ?? 0) > 1)) },
  'edge-light': { how: 'edge:{colors,width} on cards, screens and pictures, or lights.rim of 2 and more in 3D', has: (l) => !!l.edge || (l.type === 'three' && (l.lights?.rim ?? 0) >= 2) },
  'soft-glow': { how: 'glow:{colors,blur,y,opacity} under cards and shapes', has: (l) => (l.glow ? Math.min(1, (l.glow.opacity ?? 0.45) / 0.25) : 0) },
  'motion-blur': { how: 'theme.motion.motionBlur: 1, or motionBlur on fast layers', has: (l, _s, f) => !!(l.motionBlur ?? f.theme.motion?.motionBlur) },
  '3d-tilt': { how: 'rotateX and rotateY keys, or a group with space:true and z on its children', has: (l, s) => (l.type === 'three' ? 1 : Math.min(1, Math.max(most(l, 'rotateX'), most(l, 'rotateY'), ...['rotateX', 'rotateY'].map((k) => Math.max(0, ...(s.camera?.[k] ?? []).map((q: any) => Math.abs(q[1]))))) / 8)) },
  'pointer': { how: 'a cursor layer with clicks, or cursor on a screen', has: (l) => l.type === 'cursor' || !!l.cursor?.length },
  'blurred-words': { how: 'text split:"words" with enter:{type:"blur"}', has: (l) => l.type === 'text' && l.enter?.type === 'blur' },
  'shape-becomes-next': { how: 'transition {type:"morph", carry:[{from,to}]} into the next scene, or a path morph, or w, h and radius keys that turn one object into another', has: (l, s) => s.transition?.type === 'morph' || !!l.morph?.length || !!(l.keys?.w && l.keys?.h) || !!(l.keys?.w && l.keys?.radius) },
  'real-interface': { how: 'screen layers that show the real product, with focus moves, or its screens on a 3D phone, tablet, laptop or monitor', has: (l) => l.type === 'screen' || (l.type === 'three' && (l.objects ?? []).some((o: any) => (o.model ? /^(phone|tablet|laptop|monitor|watch)$/.test(o.model) : o.material?.type === 'screen') && (o.material?.texture || o.material?.swap?.length))) },
  'depth-of-field': { how: 'camera.focus and camera.aperture with z on the layers, or blur on near and far layers; camera.aperture in 3D', has: (l, s) => (l.type === 'three' && (l.camera?.aperture ?? 0) >= 0.8) || !!s.camera?.aperture || !!s.camera?.focus || (l.blur ?? 0) > 2 },
  'fly-through': { how: 'camera.z keys with z on the layers, transition "fly", or a 3D camera that travels a long way', has: (l, s) => !!s.camera?.z || s.transition?.type === 'fly' || (l.type === 'three' && travels(l)) },
};
const RANK: Record<string, number> = { light: 1, regular: 2, medium: 3, bold: 4, heavy: 5 }, med = (a: number[]) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0; };
/** What leads the eye in a measured film: its headlines, air, pace and colour. */
export function look(m: any) {
  const head = m.scenes.flatMap((s: any) => s.text.filter((t: any) => t.heightPct >= 4.5 && /[a-z]{3}/i.test(t.text)).slice(0, 4)), s = m.summary;
  return { height: med(head.map((t: any) => t.heightPct)), weight: med(head.map((t: any) => RANK[t.weight]).filter(Boolean)), empty: s.averageEmptySpace as number, brightness: s.averageBrightness as number, active: s.motion.activeShare as number, events: s.motion.eventsPerSecond as number, scene: s.medianSceneSeconds as number, tempo: (m.audio?.tempoBpm ?? 0) as number };
}
const ORDER = ['error', 'warning', 'advice'];
/** What blocks the film comes first. */
export const fmt = (n: Note[]) => [...n].sort((a, b) => ORDER.indexOf(a.level) - ORDER.indexOf(b.level)).map((x) => `- ${x.level.toUpperCase()} ${x.where}: ${x.message}`).join('\n');

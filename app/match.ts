// How close a film comes to its reference, judged beat by beat and by how often and how strongly things are used.
// Both videos are measured from their pixels by the same script, so neither side can claim something it does not show.
import { EFFECTS, look } from './director.ts';
import type { FilmT } from './schema.ts';
import { walk } from './schema.ts';
import { sha } from './store.ts';

export const PASS = 85, ROUNDS = 3;
export type BeatM = { n: number; start: number; end: number; length: number; subject: string; words: string; layout: string; centre: [number, number]; box: number[] | null; fill: number; camera: string[]; zoom: number; pan: [number, number]; angle: number; soft: number; motionShare: number; change: number; enters: string; join: string; joinCarry: number; finish?: Finish };
export type Finish = { shading: number; shine: number; dark: number; mid: number; light: number; detail: number; colour: number; spread: number };
export type Effect = string | { name: string; beats: number[] };
export type Diff = { lost: number; where: string; scene?: string; what: string; fix: string };
export type Report = { score: number; parts: { name: string; score: number; weight: number; detail: string }[]; beats: { ref: number; film: number | null; scene?: string; score: number; length: number; motion: number; layout: number; depth: number; join: number; refLine: string; filmLine: string }[]; extra: number[]; diffs: Diff[] };
const cl = (v: number) => Math.min(1, Math.max(0, v)), ratio = (a: number, b: number, floor: number) => { const x = Math.max(a, floor), y = Math.max(b, floor); return Math.min(x, y) / Math.max(x, y); }, r2 = (v: number) => Math.round(v * 100) / 100, pc = (v: number) => `${Math.round(v * 100)}%`;

/** What kind of join a viewer feels. */
export const joinKind = (j: string) => (/^carried|^morph/.test(j) ? 'carry' : /^(camera|push|zoom|fly|whip)/.test(j) ? 'travel' : /^cut/.test(j) ? 'cut' : /^(swap)/.test(j) ? 'swap' : j === 'end' ? 'end' : 'soft');
const JOIN: Record<string, Record<string, number>> = { carry: { travel: 0.55, swap: 0.4, soft: 0.2, cut: 0 }, travel: { carry: 0.8, swap: 0.4, soft: 0.35, cut: 0.15 }, cut: { swap: 0.5, travel: 0.4, soft: 0.25, carry: 0.4 }, swap: { carry: 0.9, soft: 0.6, travel: 0.6, cut: 0.4 }, soft: { swap: 0.7, carry: 0.7, travel: 0.6, cut: 0.25 } };
export function joinScore(a: string, b: string) { const x = joinKind(a), y = joinKind(b); return x === y || x === 'end' || y === 'end' ? 1 : JOIN[x]?.[y] ?? 0; }
const iou = (a: number[] | null, b: number[] | null) => { if (!a || !b) return a === b ? 1 : 0; const w = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), h = Math.min(a[3], b[3]) - Math.max(a[1], b[1]), i = Math.max(0, w) * Math.max(0, h), s = (q: number[]) => (q[2] - q[0]) * (q[3] - q[1]); return i / Math.max(1e-6, s(a) + s(b) - i); };
const deep = (b: BeatM) => b.angle > 2 || Math.abs(b.zoom) > 0.1 || b.soft > 0.12;
export function beatScore(a: BeatM, b: BeatM) {
  const length = cl((ratio(a.length, b.length, 0.2) - 0.5) / 0.38);
  const motion = 0.5 * cl(1 - (Math.abs(a.motionShare - b.motionShare) - 0.08) / 0.5) + 0.5 * cl((ratio(a.change, b.change, 0.06) - 0.3) / 0.4);
  const layout = 0.4 * cl(1 - (Math.hypot(a.centre[0] - b.centre[0], a.centre[1] - b.centre[1]) - 0.06) / 0.22) + 0.3 * cl((ratio(a.fill, b.fill, 0.012) - 0.2) / 0.4) + 0.3 * cl(iou(a.box, b.box) / 0.5);
  const an = (v: number) => Math.min(20, v), depth = 0.5 * cl(1 - (Math.abs(an(a.angle) - an(b.angle)) - 1.5) / 10) + 0.25 * cl(1 - (Math.abs(a.zoom - b.zoom) - 0.05) / 0.3) + 0.25 * cl(1 - (Math.abs(a.soft - b.soft) - 0.05) / 0.2);
  const join = joinScore(a.join, b.join), wd = deep(a) || deep(b) ? 0.2 : 0.08, k = (1 - wd) / 0.85;
  return { length, motion, layout, depth, join, score: k * (0.25 * length + 0.25 * motion + 0.2 * layout + 0.15 * join) + wd * depth };
}
/** How close two pictures come in richness: light on surfaces, highlights, tonal range, fine detail and colour strength. What they show and which hues they use does not count. */
export function finishScore(a: Finish, b: Finish) {
  const near = (x: number, y: number, floor: number) => cl((ratio(x, y, floor) - 0.35) / 0.45);
  const items: [string, number, string][] = [
    ['shading', near(a.shading, b.shading, 0.06), b.shading < a.shading ? 'surfaces are flat colour where the reference has light rolling over them: use a three layer with a look and real materials, or gradients, glow and edge light on 2D shapes' : 'use calmer, plainer backgrounds'],
    ['highlights', near(a.shine, b.shine, 0.012), b.shine < a.shine ? 'add bright small places: metal, gloss or glass, a stronger rim light, bloom' : 'lower rim, environment and bloom, or use fewer bright letters'],
    ['tonal range', cl(1 - (Math.max(Math.abs(a.dark - b.dark), Math.abs(a.mid - b.mid), Math.abs(a.light - b.light)) - 0.08) / 0.35), a.light - a.dark > b.light - b.dark ? 'raise contrast: deeper shadows and brighter lights' : 'bring the lights and darks to the reference (exposure, background, key and sky)'],
    ['fine detail', near(a.detail, b.detail, 0.05), b.detail < a.detail ? 'add small real parts and surface: grain, seams, keys, small interface text, scattered pieces' : 'remove small parts, or blur the ones behind with aperture'],
    ['colour strength', 0.5 * near(a.colour, b.colour, 0.08) + 0.5 * near(a.spread, b.spread, 0.05), b.colour < a.colour ? 'use stronger colour on the main object or a coloured light' : 'keep colour to one small place'],
  ];
  return { score: items.reduce((x, i) => x + i[1], 0) / items.length, items };
}
/** One unbroken move in the film may be measured as several beats. With no cut between them they can be read as one. The reference is never folded: a film that holds one picture over several of its beats is slow. */
export function merge(b: BeatM[]): BeatM {
  if (b.length === 1) return b[0]; const T = b.reduce((x, q) => x + q.length, 0), avg = (f: (q: BeatM) => number) => b.reduce((x, q) => x + f(q) * q.length, 0) / T, boxes = b.filter((q) => q.box), f = b[0], l = b.at(-1)!, big = [...b].sort((x, y) => y.length - x.length)[0];
  return { ...big, n: f.n, start: f.start, end: l.end, length: l.end - f.start, words: [...new Set(b.flatMap((q) => q.words.split(' / ')).filter(Boolean))].join(' / '), centre: [avg((q) => q.centre[0]), avg((q) => q.centre[1])], box: boxes.length ? [0, 1, 2, 3].map((i) => boxes.reduce((x, q) => x + q.box![i] * q.length, 0) / boxes.reduce((x, q) => x + q.length, 0)) : null, fill: avg((q) => q.fill), zoom: b.reduce((x, q) => x + q.zoom, 0), pan: [b.reduce((x, q) => x + q.pan[0], 0), b.reduce((x, q) => x + q.pan[1], 0)], angle: avg((q) => q.angle), soft: avg((q) => q.soft), motionShare: avg((q) => q.motionShare), change: avg((q) => q.change), enters: f.enters, join: l.join, joinCarry: l.joinCarry };
}
type Pair = { a: number[]; b: number[]; s: number };
const GROUP = 4, FOLD = 0.04;
/** Pairs the beats of two films in order, so that each reference beat meets the film beat that does its job. */
export function align(a: BeatM[], b: BeatM[]): Pair[] {
  const T = (x: BeatM[]) => Math.max(0.01, (x.at(-1)?.end ?? 1) - (x[0]?.start ?? 0)), ta = T(a), tb = T(b), n = a.length, m = b.length, flows = (x: BeatM[], i: number, k: number) => x.slice(i, i + k - 1).every((q) => !['cut', 'end'].includes(joinKind(q.join)));
  const sim = (x: BeatM, y: BeatM, folds: number) => { const pa = ((x.start + x.end) / 2 - a[0].start) / ta, pb = ((y.start + y.end) / 2 - b[0].start) / tb, s = Math.max(0, beatScore(x, y).score - FOLD * folds); return { s, v: 0.55 * cl(1 - Math.abs(pa - pb) / 0.12) + 0.45 * s }; };
  const S = Array.from({ length: n + 1 }, () => new Float64Array(m + 1)), from: (Pair | null)[][] = Array.from({ length: n + 1 }, () => Array(m + 1).fill(null)), span = (i: number, k: number) => Array.from({ length: k }, (_, q) => i - k + q);
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
    if (!i && !j) continue; let best = -1, p: Pair | null = null; const take = (v: number, q: Pair) => { if (v > best) { best = v; p = q; } };
    if (i && j) for (let l = 1; l <= Math.min(GROUP, j) && flows(b, j - l, l); l++) { const { s, v } = sim(a[i - 1], merge(b.slice(j - l, j)), l - 1); take(S[i - 1][j - l] + v, { a: [i - 1], b: span(j, l), s }); }
    if (i) take(S[i - 1][j], { a: [i - 1], b: [], s: 0 }); if (j) take(S[i][j - 1], { a: [], b: [j - 1], s: 0 });
    S[i][j] = best; from[i][j] = p;
  }
  const out: Pair[] = []; let i = n, j = m; while (i || j) { const p = from[i][j]!; out.push(p); i -= p.a.length; j -= p.b.length; } return out.reverse();
}
export type Move = { start: number; end: number; duration: number; strength: number; curve: string | null };
const family = (c: string | null) => (!c ? '' : /in-out|cinematic|smooth/.test(c) ? 'both' : /^(ease-in|expo-in|accelerate|crash-out)$/.test(c) ? 'leaves' : c === 'linear' ? 'even' : 'lands');
/** The moves that carry a beat: the strongest six, in order. */
const movesIn = (e: Move[], a: number, b: number) => e.filter((m) => m.start >= a - 0.05 && m.start < b - 0.05).sort((x, y) => y.strength - x.strength).slice(0, 6).sort((x, y) => x.start - y.start);
const line = (b: BeatM) => `${b.length.toFixed(1)}s, ${b.subject}, ${b.layout}, ${b.camera.join(' and ')}, ${b.angle > 2 ? `${Math.round(b.angle)}° angle, ` : ''}moving ${pc(b.motionShare)}, then ${b.join}`;
/** How much of a film uses a finishing touch: time on screen times strength. A join is counted per scene change instead. */
export function useOf(name: string, film: FilmT) {
  const e = EFFECTS[name]; if (!e) return 0; let got = 0, all = 0; const joins = name === 'shape-becomes-next';
  for (const s of film.scenes) { const w = joins ? 1 : s.duration; let k = 0; walk(s.layers, (l) => { k = Math.max(k, Number(e.has(l, s, film))); }); all += w; got += w * Math.min(1, k); }
  return all ? got / all : 0;
}
export function compareFilms(ref: any, mine: any, film: FilmT, o: { effects?: Effect[]; leftOut?: number[]; order?: string[]; seconds?: number } = {}): Report {
  const A: BeatM[] = (o.seconds ? goRound(ref.beats as BeatM[], o.seconds) : ref.beats).filter((b: BeatM) => !o.leftOut?.includes(b.n)), B: BeatM[] = mine.beats, diffs: Diff[] = [], parts: Report['parts'] = [];
  let t = 0; const spans = film.scenes.map((s) => ({ id: s.id, a: t, b: (t += s.duration) })), sceneAt = (b: BeatM) => { const m = (b.start + b.end) / 2; return spans.find((s) => m >= s.a && m < s.b)?.id ?? spans.at(-1)?.id; };
  /* beats */
  const w = (b: BeatM) => Math.sqrt(Math.max(0.3, b.length)), W = A.reduce((x, b) => x + w(b), 0), pairs = align(A, B), extra = pairs.filter((p) => !p.a.length).map((p) => B[p.b[0]]), beats: Report['beats'] = []; let got = 0;
  const WB = extra.length ? 0.35 * extra.reduce((x, b) => x + w(b), 0) : 0, den = W + WB, SW = 20, BW = 50;
  for (const p of pairs) {
    if (!p.a.length) continue; const a = A[p.a[0]], k = (BW * w(a)) / den, name = (o: BeatM[], q: number[]) => (q.length > 1 ? `beats ${o[q[0]].n} to ${o[q.at(-1)!].n}` : `beat ${o[q[0]].n}`), at = `reference ${name(A, p.a)} (${a.start.toFixed(1)}–${a.end.toFixed(1)}s)`;
    if (!p.b.length) { beats.push({ ref: a.n, film: null, score: 0, length: 0, motion: 0, layout: 0, depth: 0, join: 0, refLine: line(a), filmLine: 'nothing answers this beat' }); diffs.push({ lost: k, where: at, what: `Nothing in the film answers it: ${line(a)}.`, fix: `Add a beat of ${a.length.toFixed(1)}s here with its own idea for the product: ${a.subject}, ${a.layout}, ${a.camera.join(' and ')}.` }); continue; }
    const b = merge(p.b.map((i) => B[i])), s = { ...beatScore(a, b), score: p.s }, sc = sceneAt(b), wd = deep(a) || deep(b) ? 0.2 : 0.08, q = (1 - wd) / 0.85, fixes: [number, string, string][] = []; got += w(a) * s.score;
    beats.push({ ref: a.n, film: b.n, scene: sc, score: r2(s.score), length: r2(s.length), motion: r2(s.motion), layout: r2(s.layout), depth: r2(s.depth), join: r2(s.join), refLine: line(a), filmLine: line(b) });
    fixes.push([q * 0.25 * (1 - s.length), `it lasts ${b.length.toFixed(1)}s instead of ${a.length.toFixed(1)}s`, `make this beat ${a.length.toFixed(1)}s long (${b.length > a.length ? 'shorten the scene, or change what is on screen sooner' : 'hold it longer'})`]);
    fixes.push([q * 0.25 * (1 - s.motion), `it moves ${pc(b.motionShare)} of the time at strength ${b.change.toFixed(2)} instead of ${pc(a.motionShare)} at ${a.change.toFixed(2)}`, b.change < a.change ? 'overlap the moves, bring words in one after another, and keep the main object travelling or turning for the whole beat' : 'calm it: fewer things moving at once and a longer hold']);
    fixes.push([q * 0.2 * (1 - s.layout), `it is ${b.layout} filling ${pc(b.fill)} instead of ${a.layout} filling ${pc(a.fill)}`, `move and size the main content so it sits around ${Math.round(a.centre[0] * 100)}% across, ${Math.round(a.centre[1] * 100)}% down and covers about ${pc(a.fill)} of the frame`]);
    fixes.push([wd * (1 - s.depth), `depth differs: ${Math.round(b.angle)}° angle, zoom ${b.zoom.toFixed(2)}, softness ${pc(b.soft)} instead of ${Math.round(a.angle)}°, ${a.zoom.toFixed(2)}, ${pc(a.soft)}`, a.angle > b.angle + 2 ? `turn the main object in 3D (rotateX/rotateY near ${Math.round(Math.min(35, a.angle * 1.6))}°)` : Math.abs(a.zoom) > Math.abs(b.zoom) + 0.05 ? `add a camera ${a.zoom > 0 ? 'push in' : 'pull out'} of ${Math.exp(Math.abs(a.zoom)).toFixed(2)}x, with camera.scale or camera.z` : a.soft > b.soft ? 'add soft glow, edge light or camera.focus with aperture' : 'straighten the main object and use less blur']);
    fixes.push([q * 0.15 * (1 - s.join), `it leaves by "${b.join}" instead of "${a.join}"`, joinKind(a.join) === 'carry' ? 'give the next scene transition {type:"morph", carry:[{from,to}]}, or keep one object on screen and change it with w, h, radius and x keys' : joinKind(a.join) === 'travel' ? 'let the camera take the viewer there: transition "fly", "push" or "zoom", or camera keys' : joinKind(a.join) === 'cut' ? 'use a straight cut here' : joinKind(a.join) === 'swap' ? 'change the words or object in place, without an empty moment' : 'let the picture clear or soften before the next one']);
    fixes.sort((x, y) => y[0] - x[0]); const top = fixes.filter((f, n) => f[0] > 0.02 && n < 3); if (top.length) diffs.push({ lost: k * (1 - s.score), where: `film ${name(B, p.b)} (${b.start.toFixed(1)}–${b.end.toFixed(1)}s) against ${at}`, scene: sc, what: `${top.map((f) => f[1]).join('; ')}.`, fix: `${top.map((f) => f[2]).join('; ')}.` });
  }
  const lit: { a: BeatM; b: BeatM; r: ReturnType<typeof finishScore> }[] = pairs.filter((p) => p.a.length && p.b.length).map((p) => { const a = A[p.a[0]], b = p.b.map((i) => B[i]).sort((x, y) => y.length - x.length)[0]; return a.finish && b.finish ? { a, b, r: finishScore(a.finish, b.finish) } : null; }).filter((x) => x !== null);
  const bs = den ? got / den : 0; parts.push({ name: 'Beat by beat', score: bs, weight: BW, detail: `${A.length} reference beats, ${B.length} film beats, ${beats.filter((b) => b.film === null).length} unanswered, ${extra.length} extra` });
  if (extra.length) diffs.push({ lost: (BW * WB) / den, where: `film beats ${extra.map((b) => b.n).join(', ')}`, scene: sceneAt(extra[0]), what: `${extra.length} beat(s) have no partner in the reference.`, fix: 'Cut them, or fold them into their neighbours.' });
  /* move by move: when each one starts, how long it takes and how it lands */
  const E = ref.events as Move[] | undefined, F = mine.events as Move[] | undefined;
  if (E?.length && F) {
    let sum = 0, tot = 0, n = 0, close = 0; const late: Diff[] = [];
    for (const p of pairs) {
      if (!p.a.length || !p.b.length) continue; const a = (ref.beats as BeatM[])[(A[p.a[0]].n - 1) % ref.beats.length], b0 = B[p.b[0]], b1 = B[p.b.at(-1)!], r = movesIn(E, a.start, a.end), m = movesIn(F, b0.start, b1.end), used = new Set<number>(); let worst: [number, Move, Move | undefined] | undefined;
      for (const e of r) {
        const at = e.start - a.start, k = m.map((q, i) => [Math.abs(q.start - b0.start - at), i] as const).filter(([d, i]) => !used.has(i) && d < 0.6).sort((x, y) => x[0] - y[0])[0], q = k ? m[k[1]] : undefined; if (k) used.add(k[1]);
        const s = q ? 0.5 * cl(1 - (k[0] - 0.08) / 0.4) + 0.3 * cl(1 - (Math.abs(q.duration - e.duration) - 0.08) / Math.max(0.35, e.duration)) + 0.2 * (family(q.curve) === family(e.curve) ? 1 : 0.4) : 0, wt = Math.sqrt(e.strength); sum += s * wt; tot += wt; n++; if (q && k[0] <= 0.08) close++;
        if (!worst || (1 - s) * wt > worst[0]) worst = [(1 - s) * wt, e, q];
      }
      if (worst && worst[0] > 0.5) { const [lost, e, q] = worst, at = e.start - a.start, sc = sceneAt(b0), spot = b0.start + at - (spans.find((x) => x.id === sc)?.a ?? 0), how = `${e.duration.toFixed(2)}s with ease ${e.curve ?? 'soft-land'}`; late.push({ lost, where: `a move in reference beat ${a.n} (${e.start.toFixed(2)}s)`, scene: sc, what: q ? `The answering move starts ${Math.abs(q.start - b0.start - at).toFixed(2)}s ${q.start - b0.start > at ? 'late' : 'early'}, takes ${q.duration.toFixed(2)}s instead of ${e.duration.toFixed(2)}s, and runs on ${q.curve ?? 'another curve'} instead of ${e.curve ?? 'a soft landing'}.` : 'Nothing in the film answers this move.', fix: `Start a move at ${Math.max(0, spot).toFixed(2)}s in this scene, ${how}.` }); }
    }
    if (tot) { const MW = 8; parts.push({ name: 'Move by move', score: sum / tot, weight: MW, detail: `${n} reference moves, ${close} answered within 0.08s` }); const all = late.reduce((x, d) => x + d.lost, 0); for (const d of late) diffs.push({ ...d, lost: (MW * (1 - sum / tot) * d.lost) / all }); }
  }
  /* finishing touches: how much, not whether */
  const fx = o.effects ?? [], known = fx.filter((e) => EFFECTS[typeof e === 'string' ? e : e.name]), EW = known.length ? 14 : 0; let es = 0; const tot = A.reduce((x, b) => x + b.length, 0);
  for (const e of known) {
    const name = typeof e === 'string' ? e : e.name, bl = typeof e === 'string' ? null : e.beats, joins = name === 'shape-becomes-next', want = bl ? cl(joins ? bl.length / Math.max(1, A.length) : A.filter((b) => bl.includes(b.n)).reduce((x, b) => x + b.length, 0) / tot) : 0.5, use = useOf(name, film), s = cl(use / Math.max(0.08, want * 0.9)); es += s;
    if (s < 0.95) diffs.push({ lost: (EW / known.length) * (1 - s), where: name.replace(/-/g, ' '), what: `The film uses it for ${pc(use)} of its ${joins ? 'scenes' : 'time'}, the reference for ${pc(want)}.`, fix: `Use it in more scenes: ${EFFECTS[name].how}.` });
  }
  if (known.length) parts.push({ name: 'Finishing touches', score: es / known.length, weight: EW, detail: known.map((e) => { const n = typeof e === 'string' ? e : e.name; return `${n.replace(/-/g, ' ')} ${pc(useOf(n, film))}`; }).join(', ') });
  /* overall look and pace */
  const a = look(ref), b = look(mine), LW = 16, items: [string, number, string, string][] = [], names = ['', 'light', 'regular', 'medium', 'bold', 'heavy'];
  const spoken = A.some((q) => /words/.test(q.subject)); // letters engraved on a product are not a headline
  if (spoken && a.height && b.height) items.push(['Headline size', cl((ratio(a.height, b.height, 1) - 0.5) / 0.35), `${b.height.toFixed(1)}% of the height, reference ${a.height.toFixed(1)}%`, `Make the leading text about ${Math.round((100 * a.height) / b.height)}% of its present size.`]);
  if (spoken && a.weight && b.weight) items.push(['Headline weight', cl(1 - Math.abs(a.weight - b.weight) / 2), `${names[b.weight]}, reference ${names[a.weight]}`, `Use a ${names[a.weight]} display weight with change_typography.`]);
  items.push(['Empty space', cl(1 - (Math.abs(a.empty - b.empty) - 0.04) / 0.2), `${pc(b.empty)}, reference ${pc(a.empty)}`, b.empty < a.empty ? 'Remove elements or make them smaller.' : 'Let the product fill more of the frame.']);
  items.push(['Brightness', cl(1 - (Math.abs(a.brightness - b.brightness) - 0.05) / 0.25), `${pc(b.brightness)}, reference ${pc(a.brightness)}`, `Bring the backgrounds closer to ${ref.summary.palette?.[0]?.hex}.`]);
  const med = (x: BeatM[]) => { const s = x.map((q) => q.length).sort((p, q) => p - q); return s[Math.floor(s.length / 2)] ?? 0; }, ma = med(A), mb = med(B); items.push(['Pace', cl((ratio(ma, mb, 0.2) - 0.5) / 0.35), `a beat lasts ${mb.toFixed(1)}s, reference ${ma.toFixed(1)}s`, mb > ma ? `Shorten the beats to about ${ma.toFixed(1)}s.` : `Let the beats last about ${ma.toFixed(1)}s.`]);
  const la = A.reduce((x, q) => x + q.length, 0), lb = mine.technical.duration; items.push(['Running time', cl((ratio(la, lb, 1) - 0.6) / 0.32), `${lb.toFixed(1)}s, reference ${la.toFixed(1)}s`, `Bring the film to about ${la.toFixed(0)}s.`]);
  if (a.tempo && film.audio?.music?.source !== 'none') { const bpm = film.audio?.music?.bpm ?? 100, d = Math.min(...[0.5, 1, 2].map((k) => Math.abs(bpm / a.tempo / k - 1))); items.push(['Music tempo', cl(1 - (d - 0.05) / 0.15), `${bpm} BPM, reference ${Math.round(a.tempo)}`, `Set audio.music.bpm near ${Math.round(a.tempo)}.`]); }
  for (const [n, s, d, f] of items) if (s < 0.95) diffs.push({ lost: (LW / items.length) * (1 - s), where: n, what: `${d}.`, fix: f });
  parts.push({ name: 'Look and pace', score: items.reduce((x, i) => x + i[1], 0) / items.length, weight: LW, detail: items.map((i) => `${i[0].toLowerCase()} ${pc(i[1])}`).join(', ') });
  if (lit.length) {
    const T = lit.reduce((x, q) => x + w(q.a), 0), s = lit.reduce((x, q) => x + w(q.a) * q.r.score, 0) / T, mean = lit[0].r.items.map((i, n) => [i[0], lit.reduce((x, q) => x + w(q.a) * q.r.items[n][1], 0) / T] as const); parts.push({ name: 'Surface and light', score: s, weight: SW, detail: mean.map(([n, v]) => `${n} ${pc(v)}`).join(', ') });
    for (const q of lit) { const bad = q.r.items.filter((i) => i[1] < 0.6).sort((x, y) => x[1] - y[1]).slice(0, 2), sc = sceneAt(q.b); if (bad.length) diffs.push({ lost: (SW * w(q.a) * (1 - q.r.score)) / T, where: `the look of film beat ${q.b.n} (${q.b.start.toFixed(1)}s) against reference beat ${q.a.n}`, scene: sc, what: `${bad.map((i) => `${i[0]} ${pc(i[1])} alike`).join('; ')}.`, fix: `${bad.map((i) => i[2]).join('; ')}.` }); }
  }
  const TW = parts.reduce((x, p) => x + p.weight, 0), score = Math.floor((100 * parts.reduce((x, p) => x + p.score * p.weight, 0)) / TW + 1e-9);
  return { score, parts: parts.map((p) => ({ ...p, score: r2(p.score) })), beats, extra: extra.map((b) => b.n), diffs: diffs.map((d) => ({ ...d, lost: Math.round((d.lost * 1000) / TW) / 10 })).filter((d) => d.lost >= 0.1).sort((x, y) => y.lost - x.lost) };
}

/* ---------- the beat plan ---------- */
export type Row = { ref: number; scene: string; idea: string; subject: string; words?: string; layout: string; camera: string; angle?: number; enters: string; join: string; length: number; assets?: string[] };
const toks = (s: string): string[] => s.toLowerCase().normalize('NFKC').match(/[\p{L}\p{N}]+/gu) ?? [];
const COMMON = new Set('the a an and or to of in on for with your you we it is are be at by from this that all any just no not one more new now get how what done'.split(' '));
/** A line of the film that repeats what the reference says on screen or its name. */
export function copied(text: string, ref: string[], names: string[]): string | null {
  const t = toks(text.replace(/\*/g, '')); if (!t.length) return null;
  for (const n of names) { const q = toks(n).filter((x) => x.length > 3 && !COMMON.has(x)); const hit = q.find((x) => t.includes(x)); if (hit) return hit; }
  for (const r of ref) { const q = toks(r); if (q.length < 2) continue; if (q.join(' ') === t.join(' ') && q.some((x) => !COMMON.has(x) && x.length > 3 && !/^\d+$/.test(x))) return r; for (let i = 0; i + 3 <= q.length; i++) { const g = q.slice(i, i + 3); if (g.filter((x) => !COMMON.has(x)).length >= 2 && ` ${t.join(' ')} `.includes(` ${g.join(' ')} `)) return g.join(' '); } }
  return null;
}
/** Changes when anything that can be seen or heard in the film changes. */
export const filmKey = (c: { film: any; voice: any }) => sha(JSON.stringify([c.film, Object.values(c.voice ?? {}).map((v: any) => v.file)]));
/** A film runs 40 to 60 seconds, unless the user named another length. */
export const SHORTEST = 40, LONGEST = 60;
export const wantedLength = (asked: number | undefined, reference = 45) => asked ?? Math.min(LONGEST, Math.max(SHORTEST, reference));
/** A reference shorter than the film goes round again: its beats repeat, numbered on, until they fill the length. */
export function goRound<T extends { n: number; start: number; end: number; length: number; join: string }>(beats: T[], seconds: number): T[] {
  const total = beats.reduce((x, b) => x + b.length, 0), N = beats.length; if (!N || total <= 0 || total >= seconds - 1.5) return beats;
  const out: T[] = []; let t = 0; for (let i = 0; t < seconds - 0.5 && i < 400; i++) { const b = beats[i % N]; out.push({ ...b, n: b.n + N * Math.floor(i / N), start: t, end: t + b.length, join: b.join === 'end' ? 'cut' : b.join }); t += b.length; }
  out[out.length - 1].join = 'end'; return out;
}
export const refWords = (m: any): string[] => [...new Set<string>((m.beats ?? []).flatMap((b: any) => b.words.split(' / ')).map((x: string) => x.trim()).filter((x: string) => x.length > 3))];
export function planErrors(ref: BeatM[], rows: Row[], left: number[], o: { target?: number; words: string[]; names: string[] }): { errors: string[]; warnings: string[] } {
  const errors: string[] = [], warnings: string[] = [], need = ref.filter((b) => !left.includes(b.n)), got = new Map(rows.map((r) => [r.ref, r])), total = ref.reduce((x, b) => x + b.length, 0), cut = ref.filter((b) => left.includes(b.n)).reduce((x, b) => x + b.length, 0), target = wantedLength(o.target, total);
  if (cut > Math.max(0, total - target) + 1.5) errors.push(`left_out drops ${cut.toFixed(1)}s, but the film should run ${target.toFixed(0)}s of the reference's ${total.toFixed(0)}s. Map more beats.`);
  const miss = need.filter((b) => !got.has(b.n)); if (miss.length) errors.push(`No beat answers reference beat ${miss.map((b) => b.n).join(', ')}. Every beat needs a row.`);
  for (const r of rows) if (!ref.some((b) => b.n === r.ref)) errors.push(`There is no reference beat ${r.ref}.`);
  if (rows.some((r, i) => i && r.ref < rows[i - 1].ref)) errors.push('Rows must follow the order of the reference.');
  const seen: string[] = []; for (const r of rows) if (seen[seen.length - 1] !== r.scene) { if (seen.includes(r.scene)) errors.push(`Scene "${r.scene}" is used in two separate places.`); seen.push(r.scene); }
  for (const r of rows) {
    const b = ref.find((x) => x.n === r.ref); if (!b) continue; const w = `Beat ${r.ref}`;
    if (Math.abs(r.length - b.length) > Math.max(0.25, b.length * 0.15)) errors.push(`${w} lasts ${b.length.toFixed(1)}s in the reference; ${r.length}s is too ${r.length > b.length ? 'long' : 'short'}.`);
    if (joinScore(b.join, r.join) < 0.8) errors.push(`${w} becomes the next one by "${b.join}"; "${r.join}" is a different kind of join.`);
    if (b.angle > 4 && Math.abs(r.angle ?? 0) < 4) warnings.push(`${w} is seen at an angle of about ${Math.round(b.angle)}°; the plan is flat.`);
    if (b.camera[0] !== 'still' && /^(still|none|locked|static)/i.test(r.camera)) warnings.push(`${w} has a camera move (${b.camera.join(', ')}); the plan is still.`);
    const c = copied(`${r.words ?? ''}`, o.words, o.names); if (c) errors.push(`${w} uses the reference's own words ("${c}"). Write new ones for the product.`);
  }
  return { errors, warnings };
}
/** Whether the film that was built still follows its plan. */
export function planDrift(rows: Row[], film: FilmT): string[] {
  const out: string[] = [], by = new Map<string, Row[]>(); for (const r of rows) by.set(r.scene, [...(by.get(r.scene) ?? []), r]);
  for (const [id, rs] of by) { const i = film.scenes.findIndex((s) => s.id === id), s = film.scenes[i]; if (!s) { out.push(`scene ${id} from the beat plan is missing`); continue; } const want = rs.reduce((x, r) => x + r.length, 0); if (Math.abs(s.duration - want) > Math.max(0.3, want * 0.12)) out.push(`scene ${id} lasts ${s.duration}s; its beats add up to ${want.toFixed(1)}s`);
    const next = film.scenes[i + 1], j = rs.at(-1)!.join; if (next && joinKind(j) === 'carry' && next.transition?.type !== 'morph') out.push(`scene ${id} should hand an object to ${next.id}: give ${next.id} transition {type:"morph", carry:[{from,to}]}`); if (next && joinKind(j) === 'travel' && ['cut', 'fade', 'dip', undefined].includes(next.transition?.type)) out.push(`scene ${id} should travel into ${next.id}: use transition "fly", "push", "zoom" or "whip"`); }
  return out;
}

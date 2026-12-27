import { z } from 'zod';
import { EASE_NAMES } from './easing.ts';

/* ---------- primitives ---------- */
const id = z.string().regex(/^[a-zA-Z0-9][\w-]{0,60}$/, 'use letters, digits, - and _');
// Seconds from scene start, or an expression: "50%", "end-0.6", "vo:ledger", "vo:ledger#2+0.2", "beat:4"
export const Time = z.union([z.number(), z.string().regex(/^(\d+(\.\d+)?%|end|vo:[^+]+?|beat:\d+(\.\d+)?|start)([+-]\d+(\.\d+)?)?$|^-?\d+(\.\d+)?$/,
  'time must be seconds, "NN%", "end-0.5", "vo:word", "vo:word#2+0.2" or "beat:N"')]);
const Pos = z.union([z.number(), z.string().regex(/^-?\d+(\.\d+)?%$/, 'number in px or "NN%"')]);
const Color = z.string().min(1).max(80);
const Ease = z.union([z.enum(EASE_NAMES as [string, ...string[]]), z.array(z.number()).length(4)]);
const Key = z.union([
  z.tuple([Time, z.number()]), z.tuple([Time, z.number(), Ease]),
]);
const Keys = z.partialRecord(z.enum(['x', 'y', 'scale', 'scaleX', 'scaleY', 'rotate', 'rotateX', 'rotateY', 'opacity', 'blur', 'z', 'w', 'h', 'trimStart', 'trimEnd', 'radius', 'progress']), z.array(Key).min(1));
export const Fill = z.union([Color, z.strictObject({
  type: z.enum(['linear', 'radial']), angle: z.number().optional(), at: z.string().optional(),
  stops: z.array(z.tuple([Color, z.number()])).min(2).max(8),
})]);

export const ENTER = ['none', 'fade', 'rise', 'drop', 'slide-left', 'slide-right', 'scale', 'pop', 'blur', 'wipe-right', 'wipe-left', 'wipe-up', 'wipe-down', 'iris', 'mask-rise', 'mask-drop', 'type', 'track', 'flip', 'skew-rise', 'draw', 'zoom-out'] as const;
const Anim = z.strictObject({
  type: z.enum(ENTER), duration: z.number().min(0).max(20).optional(), ease: Ease.optional(),
  distance: z.number().optional(), stagger: z.number().min(0).max(2).optional(),
  order: z.enum(['forward', 'reverse', 'center', 'edges', 'random']).optional(),
  at: Time.optional().describe('exit only: when the exit starts; default finishes at the end of the layer'),
});

const base = {
  id,
  x: Pos.optional(), y: Pos.optional(), w: Pos.optional(), h: Pos.optional(),
  anchor: z.enum(['tl', 't', 'tr', 'l', 'c', 'r', 'bl', 'b', 'br']).optional().describe('which point of the layer sits on x,y; default tl'),
  at: Time.optional(), until: Time.optional(),
  enter: Anim.optional(), exit: Anim.optional(), keys: Keys.optional(),
  opacity: z.number().min(0).max(1).optional(), rotate: z.number().optional(), rotateX: z.number().optional(), rotateY: z.number().optional(),
  follow: z.strictObject({ d: z.string().max(4000), at: Time.optional(), duration: z.number().min(0.05).max(120).optional(), ease: Ease.optional(), from: z.number().min(0).max(1).optional(), to: z.number().min(0).max(1).optional(), orient: z.boolean().optional() }).optional().describe('travel along an SVG path; path coordinates are added to x,y'),
  scale: z.number().optional(), blur: z.number().min(0).max(200).optional(), perspective: z.number().optional(),
  depth: z.number().min(0).max(4).optional().describe('camera response: 0 pinned to frame, 1 normal, >1 foreground'),
  z: z.number().optional().describe('towards the camera, px; inside a group with space:true layers share one 3D room'),
  glow: z.strictObject({ colors: z.array(Color).min(1).max(3), blur: z.number().min(0).max(300).optional(), y: z.number().optional(), spread: z.number().optional(), opacity: z.number().min(0).max(1).optional() }).optional().describe('soft coloured light beneath the layer'),
  edge: z.strictObject({ colors: z.array(Color).min(1).max(4), width: z.number().min(0.5).max(40).optional(), angle: z.number().optional() }).optional().describe('gradient rim on shape, image, screen and video'),
  motionBlur: z.number().min(0).max(3).optional().describe('1 = natural camera shutter; follows the real speed of the layer'),
  blend: z.enum(['normal', 'multiply', 'screen', 'overlay', 'difference', 'soft-light', 'lighten', 'darken']).optional(),
  clip: z.strictObject({ shape: z.enum(['rect', 'circle', 'path']), radius: z.number().optional(), d: z.string().max(8000).optional() }).optional(),
  allowOverlap: z.boolean().optional().describe('QA: this text intentionally overlaps other text'),
  decorative: z.boolean().optional().describe('QA: not meant to be read, skip contrast and clipping checks'),
};
const textStyle = {
  role: z.enum(['display', 'heading', 'body', 'label', 'mono']).optional(),
  size: z.number().min(6).max(1600).optional(), weight: z.number().min(100).max(900).optional(), color: Color.optional(),
  font: z.string().optional(), tracking: z.number().min(-0.2).max(2).optional().describe('em'), leading: z.number().min(0.6).max(3).optional(),
  align: z.enum(['left', 'center', 'right']).optional(), italic: z.boolean().optional(), case: z.enum(['none', 'upper', 'lower']).optional(),
  fill: Fill.optional().describe('gradient letters; replaces color'), shine: z.strictObject({ at: Time.optional(), duration: z.number().min(0.1).max(10).optional(), color: Color.optional() }).optional().describe('a band of light that passes through the letters once'),
};
const Emphasis = z.strictObject({ color: Color.optional(), fill: Fill.optional(), font: z.string().optional(), italic: z.boolean().optional(), weight: z.number().optional(), mark: z.enum(['none', 'underline', 'highlight', 'strike', 'box']).optional(), markColor: Color.optional(), markAt: Time.optional() });

const Text = z.strictObject({
  type: z.literal('text'), ...base, ...textStyle, text: z.string().min(1).max(2000).describe('\\n breaks lines; *word* takes the emphasis style'),
  emphasis: Emphasis.optional(), split: z.enum(['none', 'lines', 'words', 'chars']).optional(),
  swap: z.array(z.strictObject({ at: Time, text: z.string() })).max(20).optional().describe('replace the whole line, slot-machine style'),
  outline: z.number().optional().describe('stroke only, px'), fit: z.boolean().optional().describe('shrink to stay inside w'),
  marquee: z.number().optional().describe('px per second, repeats the text as an endless band'),
});
const NumberL = z.strictObject({
  type: z.literal('number'), ...base, ...textStyle, from: z.number().optional(), to: z.number(), duration: z.number().optional(), ease: Ease.optional(),
  decimals: z.number().int().min(0).max(6).optional(), prefix: z.string().optional(), suffix: z.string().optional(), locale: z.string().optional().describe('en-IN gives lakh grouping'),
});
const Shape = z.strictObject({
  type: z.literal('shape'), ...base, kind: z.enum(['rect', 'ellipse', 'line', 'ring', 'polygon']), fill: Fill.optional(), stroke: Color.optional(),
  strokeWidth: z.number().optional(), radius: z.number().optional(), sides: z.number().int().min(3).max(24).optional(), dash: z.array(z.number()).optional(),
  trimStart: z.number().optional(), trimEnd: z.number().optional(), cap: z.enum(['butt', 'round', 'square']).optional(),
  shadow: z.string().max(200).optional(),
});
const Path = z.strictObject({
  type: z.literal('path'), ...base, d: z.string().min(2).max(20000), viewBox: z.string().optional().describe('default "0 0 w h"'), fill: Fill.optional(), stroke: Color.optional(),
  strokeWidth: z.number().optional(), dash: z.array(z.number()).optional(), cap: z.enum(['butt', 'round', 'square']).optional(),
  morph: z.array(z.strictObject({ at: Time, d: z.string(), duration: z.number().optional(), ease: Ease.optional() })).max(12).optional(),
  runners: z.strictObject({ count: z.number().int().min(1).max(40).optional(), size: z.number().optional(), color: Color.optional(), period: z.number().optional(), at: Time.optional() }).optional().describe('dots travelling along the path'),
});
const Part = z.strictObject({ select: z.string().max(120).describe('CSS selector inside the SVG, e.g. "#node-1" or ".bar"'), at: Time.optional(), enter: Anim.optional(), exit: Anim.optional(), keys: Keys.optional(), origin: z.string().max(40).optional() });
const Svg = z.strictObject({ type: z.literal('svg'), ...base, markup: z.string().max(120000).optional(), asset: id.optional(), parts: z.array(Part).max(200).optional() });
const Icon = z.strictObject({ type: z.literal('icon'), ...base, name: z.string(), size: z.number().optional(), color: Color.optional(), strokeWidth: z.number().optional() });
const Pan = z.strictObject({ scale: z.number().optional(), x: z.number().optional(), y: z.number().optional() });
const Image = z.strictObject({
  type: z.literal('image'), ...base, asset: id, fit: z.enum(['cover', 'contain']).optional(), position: z.string().max(40).optional(), radius: z.number().optional(), shadow: z.string().max(200).optional(),
  treatment: z.strictObject({ type: z.enum(['none', 'mono', 'duotone', 'tint']), dark: Color.optional(), light: Color.optional(), amount: z.number().optional() }).optional(),
  pan: z.strictObject({ from: Pan, to: Pan, ease: Ease.optional() }).optional(),
});
const Screen = z.strictObject({
  type: z.literal('screen'), ...base, asset: id, frame: z.enum(['none', 'window', 'browser', 'phone', 'tablet']).optional(), label: z.string().max(80).optional(),
  frameColor: Color.optional(), radius: z.number().optional(), shadow: z.union([z.boolean(), z.string().max(200)]).optional(),
  focus: z.array(z.strictObject({ at: Time, duration: z.number().optional(), x: z.number(), y: z.number(), scale: z.number(), ease: Ease.optional() })).max(20).optional().describe('camera inside the screenshot; x,y 0..1'),
  highlights: z.array(z.strictObject({ at: Time, until: Time.optional(), rect: z.tuple([z.number(), z.number(), z.number(), z.number()]), style: z.enum(['outline', 'spotlight', 'lift']).optional(), color: Color.optional(), scale: z.number().optional() })).max(20).optional(),
  cursor: z.array(z.strictObject({ at: Time, x: z.number(), y: z.number(), click: z.boolean().optional() })).max(30).optional(), cursorStyle: z.enum(['arrow', 'hand']).optional(),
});
const Cursor = z.strictObject({ type: z.literal('cursor'), ...base, kind: z.enum(['arrow', 'hand']).optional(), size: z.number().min(8).max(600).optional(), color: Color.optional(), clicks: z.array(z.strictObject({ at: Time })).max(20).optional() });
const Video = z.strictObject({ type: z.literal('video'), ...base, asset: id, start: z.number().optional(), rate: z.number().optional(), fit: z.enum(['cover', 'contain']).optional(), radius: z.number().optional() });
const Chart = z.strictObject({
  type: z.literal('chart'), ...base, kind: z.enum(['line', 'area', 'bar', 'hbar', 'donut']), data: z.array(z.strictObject({ label: z.string(), value: z.number(), color: Color.optional() })).min(1).max(120),
  color: Color.optional(), track: Color.optional(), labels: z.boolean().optional(), values: z.boolean().optional(), highlight: z.number().int().optional(), baseline: z.boolean().optional(), gap: z.number().optional(),
  strokeWidth: z.number().optional(), radius: z.number().optional(), max: z.number().optional(), min: z.number().optional(), format: z.strictObject({ prefix: z.string().optional(), suffix: z.string().optional(), decimals: z.number().optional(), locale: z.string().optional() }).optional(),
  labelSize: z.number().optional(), smooth: z.boolean().optional(), illustrative: z.boolean().optional().describe('true when the values are not real product data'),
});
const Shader = z.strictObject({ type: z.literal('shader'), ...base, preset: z.enum(['contour', 'halftone', 'flow', 'lines']).optional(), glsl: z.string().max(8000).optional().describe('body of vec4 shade(vec2 uv, vec2 px, float t); uniforms c0,c1,c2,c3 (vec3), res (vec2)'), colors: z.array(Color).max(4).optional(), speed: z.number().optional(), intensity: z.number().optional() });
const V3 = z.tuple([z.number(), z.number(), z.number()]);
const V3Key = z.union([z.tuple([Time, V3]), z.tuple([Time, V3, Ease])]);
const Three = z.strictObject({
  type: z.literal('three'), ...base,
  camera: z.strictObject({ fov: z.number().optional(), position: z.array(V3Key).min(1), lookAt: z.array(V3Key).optional() }),
  lights: z.strictObject({ ambient: z.number().optional(), key: z.number().optional(), rim: z.number().optional(), keyColor: Color.optional(), rimColor: Color.optional(), environment: z.number().optional() }).optional(),
  objects: z.array(z.strictObject({
    id: id.optional(), geometry: z.enum(['box', 'rounded-box', 'sphere', 'torus', 'cylinder', 'plane', 'icosahedron', 'extrude']), size: z.array(z.number()).max(6).optional(), d: z.string().max(8000).optional(),
    material: z.strictObject({ type: z.enum(['standard', 'glass', 'metal', 'flat', 'wire']).optional(), color: Color.optional(), roughness: z.number().optional(), metalness: z.number().optional(), opacity: z.number().optional(), texture: id.optional(), emissive: Color.optional() }).optional(),
    position: z.array(V3Key).optional(), rotation: z.array(V3Key).optional().describe('degrees'), scale: z.array(V3Key).optional(),
    repeat: z.strictObject({ count: z.tuple([z.number().int(), z.number().int(), z.number().int()]), gap: V3, stagger: z.number().optional() }).optional(),
  })).min(1).max(60),
});
export type AnyLayer = any;
const Group: z.ZodType<any> = z.strictObject({ type: z.literal('group'), ...base, space: z.boolean().optional().describe('children share one 3D room: use z, rotateX, rotateY on them and turn the group'), children: z.array(z.lazy(() => Layer)).min(1).max(80) });
const Cloner: z.ZodType<any> = z.strictObject({
  type: z.literal('cloner'), ...base, child: z.lazy(() => Layer), count: z.tuple([z.number().int().min(1).max(80), z.number().int().min(1).max(80)]), gap: z.tuple([z.number(), z.number()]),
  layout: z.enum(['grid', 'radial']).optional(), radiusPx: z.number().optional(), stagger: z.number().optional(), order: z.enum(['row', 'column', 'center', 'diagonal', 'random']).optional(),
  accent: z.strictObject({ indices: z.array(z.number().int()), patch: z.record(z.string(), z.any()) }).optional().describe('override some clones, e.g. {indices:[7],patch:{fill:"accent"}}'),
});
export const LAYERS: Record<string, any> = { text: Text, number: NumberL, shape: Shape, path: Path, svg: Svg, icon: Icon, image: Image, screen: Screen, video: Video, cursor: Cursor, chart: Chart, shader: Shader, three: Three, group: Group, cloner: Cloner };
export const Layer: z.ZodType<any> = z.any().superRefine((v, ctx) => {
  const s = v && typeof v === 'object' ? LAYERS[v.type] : undefined;
  if (!s) { ctx.addIssue({ code: 'custom', message: `unknown layer type "${v?.type}". Use one of: ${Object.keys(LAYERS).join(', ')}` }); return; }
  const r = s.safeParse(v);
  if (!r.success) for (const i of r.error.issues) ctx.addIssue({ ...(i as any), path: i.path, message: `[${v.type}${v.id ? ' ' + v.id : ''}] ${i.message}` });
});

export const Transition = z.strictObject({
  type: z.enum(['cut', 'fade', 'dip', 'push', 'cover', 'reveal', 'wipe', 'iris', 'zoom', 'whip', 'split', 'bars', 'blur']),
  duration: z.number().min(0).max(4).optional(), direction: z.enum(['left', 'right', 'up', 'down']).optional(), ease: Ease.optional(), color: Color.optional(),
  origin: z.tuple([z.number(), z.number()]).optional().describe('iris/zoom centre, 0..1'),
});
export const SFX = ['whoosh', 'whoosh-soft', 'slide', 'tick', 'click', 'pop', 'impact', 'sub-drop', 'riser', 'swell', 'shimmer', 'type', 'chime'] as const;
export const Sfx = z.strictObject({ at: Time, type: z.enum(SFX).optional(), asset: id.optional(), gain: z.number().min(-40).max(12).optional().describe('dB'), pan: z.number().min(-1).max(1).optional() });
export const Voiceover = z.strictObject({ text: z.string().max(3000), offset: z.number().min(0).max(30).optional().describe('seconds before the voice starts'), speed: z.number().min(0.6).max(1.6).optional() });
export const Scene = z.strictObject({
  id, title: z.string().max(120), purpose: z.string().max(400).describe('the creative reason this scene exists'),
  duration: z.number().min(0.3).max(120), background: Fill.optional(),
  transition: Transition.optional().describe('how this scene arrives; plays over the first seconds of this scene while the previous one continues underneath'),
  camera: z.partialRecord(z.enum(['x', 'y', 'scale', 'rotate']), z.array(Key).min(1)).optional(),
  layers: z.array(Layer).min(1).max(120), voiceover: Voiceover.optional(), sfx: z.array(Sfx).max(60).optional(), energy: z.number().min(0).max(1).optional().describe('music intensity in this scene'), notes: z.string().max(2000).optional(),
});
const TypeRole = z.strictObject({ font: z.string(), weight: z.number().optional(), tracking: z.number().optional(), leading: z.number().optional(), case: z.enum(['none', 'upper', 'lower']).optional(), italic: z.boolean().optional() });
export const Theme = z.strictObject({
  colors: z.object({ background: Color, surface: Color, ink: Color, muted: Color, accent: Color }).catchall(Color),
  type: z.strictObject({ display: TypeRole, heading: TypeRole.optional(), body: TypeRole, label: TypeRole.optional(), mono: TypeRole.optional() }),
  motion: z.strictObject({ ease: Ease.optional(), duration: z.number().optional(), stagger: z.number().optional(), exitEase: Ease.optional(), exitDuration: z.number().optional(), motionBlur: z.number().min(0).max(3).optional() }).optional(),
  emphasis: Emphasis.optional(), radius: z.number().optional(), grain: z.number().min(0).max(1).optional(), vignette: z.number().min(0).max(1).optional(),
});
export const Audio = z.strictObject({
  voice: z.strictObject({ provider: z.string().optional(), voice: z.string().optional(), speed: z.number().min(0.6).max(1.6).optional(), pronunciations: z.record(z.string(), z.string()).optional(), gain: z.number().optional() }).optional(),
  music: z.strictObject({ source: z.enum(['generated', 'asset', 'none']).optional(), asset: id.optional(), mood: z.enum(['calm', 'confident', 'cinematic', 'playful', 'minimal', 'driving', 'warm']).optional(), bpm: z.number().min(50).max(180).optional(), key: z.string().max(4).optional(), gain: z.number().optional(), seed: z.number().int().optional() }).optional(),
  subtitles: z.strictObject({ burn: z.boolean().optional(), size: z.number().optional(), color: Color.optional(), background: Color.optional(), y: Pos.optional() }).optional(),
  loudness: z.number().min(-30).max(-8).optional().describe('LUFS, default -14'),
});
export const Format = z.strictObject({ width: z.number().int().min(240).max(4096), height: z.number().int().min(240).max(4096), fps: z.union([z.literal(24), z.literal(25), z.literal(30), z.literal(50), z.literal(60)]) });
export const Film = z.strictObject({ format: Format, theme: Theme, scenes: z.array(Scene).max(80), overlays: z.array(Layer).max(20).optional().describe('layers above every scene; times are absolute film seconds'), audio: Audio.optional() });
export type FilmT = z.infer<typeof Film>;
export type SceneT = z.infer<typeof Scene>;
export type ThemeT = z.infer<typeof Theme>;

export function explain(e: z.ZodError, max = 14): string {
  const l = e.issues.slice(0, max).map((i) => `- ${i.path.join('.') || '(root)'}: ${i.message}`);
  if (e.issues.length > max) l.push(`…and ${e.issues.length - max} more`);
  return l.join('\n');
}
/** Walk every layer, including nested ones. */
export function walk(layers: any[], f: (l: any, parent?: any) => void, parent?: any) {
  for (const l of layers ?? []) { f(l, parent); if (l.type === 'group') walk(l.children, f, l); if (l.type === 'cloner') walk([l.child], f, l); }
}

import { LOOK_NAMES, MODEL_NAMES } from '../renderer/kit.ts';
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

export const ENTER = ['none', 'fade', 'rise', 'drop', 'slide-left', 'slide-right', 'scale', 'pop', 'blur', 'wipe-right', 'wipe-left', 'wipe-up', 'wipe-down', 'iris', 'mask-rise', 'mask-drop', 'type', 'track', 'flip', 'skew-rise', 'draw', 'zoom-out', 'light'] as const;
const Anim = z.strictObject({
  type: z.enum(ENTER), duration: z.number().min(0).max(20).optional(), ease: Ease.optional(),
  color: Color.optional().describe('light only: the colour letters glow in as they arrive'), distance: z.number().optional(), stagger: z.number().min(0).max(2).optional(),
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
  fadeOut: z.strictObject({ top: z.number().min(0).max(1).optional(), bottom: z.number().min(0).max(1).optional(), left: z.number().min(0).max(1).optional(), right: z.number().min(0).max(1).optional() }).optional().describe('the layer melts away towards these sides; 0.3 = over the last 30%'),
  edge: z.strictObject({ colors: z.array(Color).min(1).max(4), width: z.number().min(0.5).max(40).optional(), angle: z.number().optional() }).optional().describe('gradient rim on shape, image, screen and video'),
  motionBlur: z.number().min(0).max(3).optional().describe('1 = natural camera shutter; follows the real speed of the layer'),
  blend: z.enum(['normal', 'multiply', 'screen', 'overlay', 'difference', 'soft-light', 'lighten', 'darken']).optional(),
  clip: z.strictObject({ shape: z.enum(['rect', 'circle', 'path']), radius: z.number().optional(), d: z.string().max(8000).optional() }).optional(),
  allowOverlap: z.boolean().optional().describe('QA: this text intentionally overlaps other text'),
  react: z.strictObject({ to: z.enum(['beat', 'voice']), every: z.union([z.literal(1), z.literal(2), z.literal(4)]).optional().describe('beat only: 1 every beat, 4 once a bar'), scale: z.number().min(-0.5).max(0.5).optional(), y: z.number().min(-200).max(200).optional(), rotate: z.number().min(-30).max(30).optional(), rest: z.number().min(0).max(1).optional().describe('opacity between pulses'), decay: z.number().min(0.05).max(2).optional() }).optional().describe('the layer answers the music or the narrator: a small kick on every beat or spoken word'),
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
  chips: z.array(z.strictObject({ word: z.string().min(1).max(60).describe('a word of the text, or "word#2"'), at: Time.optional(), text: z.string().max(60).optional().describe('what the chip says instead'), icon: z.string().optional(), image: id.optional().describe('a picture takes the place of the word'), w: z.number().min(0.3).max(12).optional().describe('image width in em'), fill: Fill.optional(), color: Color.optional(), stroke: Color.optional(), radius: z.number().min(0).max(2).optional().describe('em'), press: Time.optional().describe('the chip is pushed like a button'), duration: z.number().min(0.1).max(3).optional() })).max(6).optional().describe('words that open into a button, tag or picture in the middle of the sentence; the other words make room'),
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
  shadow: z.string().max(200).optional(), glass: z.strictObject({ blur: z.number().min(0).max(80).optional(), tint: Color.optional(), light: Color.optional(), rim: Color.optional(), from: z.tuple([z.number(), z.number()]).optional() }).optional().describe('frosted glass: blurs what is behind, with light falling in from a corner'),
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
  cursor: z.array(z.strictObject({ at: Time, x: z.number(), y: z.number(), click: z.boolean().optional() })).max(30).optional(), cursorStyle: z.enum(['arrow', 'hand']).optional(), start: z.number().min(0).optional().describe('screen recordings: first second to show'), rate: z.number().min(0.1).max(8).optional().describe('screen recordings: playback speed'),
});
const Cursor = z.strictObject({ type: z.literal('cursor'), ...base, kind: z.enum(['arrow', 'hand']).optional(), size: z.number().min(8).max(600).optional(), color: Color.optional(), clicks: z.array(z.strictObject({ at: Time })).max(20).optional() });
const Video = z.strictObject({ type: z.literal('video'), ...base, asset: id, start: z.number().optional(), rate: z.number().optional(), fit: z.enum(['cover', 'contain']).optional(), radius: z.number().optional() });
const Chart = z.strictObject({
  type: z.literal('chart'), ...base, kind: z.enum(['line', 'area', 'bar', 'hbar', 'donut']), data: z.array(z.strictObject({ label: z.string(), value: z.number(), color: Color.optional() })).min(1).max(120),
  color: Color.optional(), track: Color.optional(), labels: z.boolean().optional(), values: z.boolean().optional(), highlight: z.number().int().optional(), baseline: z.boolean().optional(), gap: z.number().optional(),
  strokeWidth: z.number().optional(), radius: z.number().optional(), max: z.number().optional(), min: z.number().optional(), format: z.strictObject({ prefix: z.string().optional(), suffix: z.string().optional(), decimals: z.number().optional(), locale: z.string().optional() }).optional(),
  labelSize: z.number().optional(), smooth: z.boolean().optional(), illustrative: z.boolean().optional().describe('true when the values are not real product data'),
});
const Shader = z.strictObject({ type: z.literal('shader'), ...base, preset: z.enum(['contour', 'halftone', 'flow', 'lines', 'beam', 'horizon', 'crescent', 'dust', 'grid', 'mesh', 'silk']).optional(), glsl: z.string().max(8000).optional().describe('body of vec4 shade(vec2 uv, vec2 px, float t); uniforms c0,c1,c2,c3 (vec3), res (vec2)'), colors: z.array(Color).max(4).optional(), speed: z.number().optional(), intensity: z.number().optional(), params: z.array(z.union([z.number(), z.array(Key).min(1)])).max(4).optional().describe('numbers of the preset in its own order, fixed or keyed over time; in glsl read them with p4(index, default)') });
const V3 = z.tuple([z.number(), z.number(), z.number()]);
const V3Key = z.union([z.tuple([Time, V3]), z.tuple([Time, V3, Ease])]);
const Amount = z.union([z.number(), z.array(z.union([z.tuple([Time, z.number()]), z.tuple([Time, z.number(), Ease])])).min(1)]);
const Recolor = z.array(z.union([z.tuple([Time, Color]), z.tuple([Time, Color, z.number()])])).max(12);
const Three = z.strictObject({
  type: z.literal('three'), ...base, look: z.enum(LOOK_NAMES).optional().describe('a whole light set-up; own lights, stage and render values win over it'),
  camera: z.strictObject({ fov: z.number().optional(), position: z.array(V3Key).min(1), lookAt: z.array(V3Key).optional(), focus: z.array(V3Key).optional().describe('the point that stays sharp; default lookAt'), aperture: z.number().min(0).max(20).optional().describe('lens blur: 0 none, 1 gentle, 4 strong macro') }),
  lights: z.strictObject({ ambient: z.number().optional(), key: z.number().optional(), rim: z.number().optional(), keyColor: Color.optional(), rimColor: Color.optional(), environment: z.number().optional().describe('strength of reflections'), keyFrom: V3.optional().describe('where the main lamp stands'), rimFrom: V3.optional(), softness: z.number().min(0).max(2).optional().describe('size of the main lamp: 0.1 hard sun, 0.45 studio, 1.2 cloudy'), sky: z.number().optional().describe('soft light from all around, with real contact shadows'), skyColor: Color.optional(), room: Color.optional().describe('what dark parts of metal and glass reflect'), bounce: z.number().optional().describe('floor colour thrown back up onto objects'),
    spots: z.array(z.strictObject({ position: z.array(V3Key).min(1), to: z.array(V3Key).optional(), color: Color.optional(), power: z.union([z.number(), z.array(z.union([z.tuple([Time, z.number()]), z.tuple([Time, z.number(), Ease])])).min(1)]).optional().describe('5 faint, 20 clear, 80 strong; or keys'), angle: z.number().min(2).max(85).optional(), edge: z.number().min(0).max(1).optional(), size: z.number().optional(), shadow: z.boolean().optional() })).max(4).optional().describe('lamps inside the scene that light what they point at') }).optional(),
  stage: z.union([z.literal(false), z.strictObject({ mirror: z.number().min(0).max(1).optional().describe('how much the floor mirrors: 0.6 is dark glass'), mirrorBlur: z.number().min(0).max(2).optional(), color: Color.optional(), floor: z.number().optional().describe('height of the floor'), back: z.number().optional(), curve: z.number().positive().optional(), roughness: z.number().optional(), gloss: z.number().min(0).max(1).optional(), reflect: z.number().optional() })]).optional().describe('a seamless studio floor and wall that catches shadows; leave out for a transparent background'),
  labels: z.array(z.strictObject({ text: z.string().max(60), sub: z.string().max(80).optional(), at: Time.optional(), until: Time.optional(), object: id.optional().describe('the object it points at'), part: z.string().optional().describe('a named part of a model, e.g. "driver"'), point: V3.optional().describe('from the middle of the part, or in the room when there is no object'), side: z.enum(['left', 'right']).optional(), length: z.number().optional().describe('length of the line in px'), rise: z.number().optional().describe('px the words sit above the point'), size: z.number().optional(), weight: z.number().optional(), color: Color.optional(), dot: Color.optional() })).max(10).optional().describe('words with a thin line to a part; they follow it while the object turns or comes apart'),
  around: z.array(V3Key).optional().describe('centre of the lit area'), reach: z.number().positive().optional().describe('half size of the area with sharp shadows, default 6'),
  render: z.strictObject({ samples: z.number().int().min(1).max(160).optional(), shutter: z.number().min(0).max(1).optional(), exposure: z.number().optional(), contrast: z.number().optional(), saturation: z.number().optional(), bloom: z.number().min(0).max(3).optional(), bloomFrom: z.number().optional(), vignette: z.number().min(0).max(1).optional(), grain: z.number().min(0).max(0.2).optional(), tint: Color.optional(), film: z.number().min(0).max(1).optional().describe('0 exact brand colours, 1 film-like highlights') }).optional(),
  objects: z.array(z.strictObject({
    id: id.optional(), model: z.enum(MODEL_NAMES).optional().describe('a ready-made object that stands on its position; then geometry is not needed'), accent: Color.optional().describe('second colour of a model'), apart: Amount.optional().describe('model: 0 whole, 1 taken apart in layers. Key it to open the product and close it again'), form: Amount.optional().describe('model: 0 a cloud of grains, 1 the solid object. Key it from 0 to 1 and the product forms out of dust'), dust: z.strictObject({ count: z.number().int().min(500).max(40000).optional(), size: z.number().positive().optional(), spread: V3.optional().describe('half size of the cloud') }).optional(), reaccent: Recolor.optional(), geometry: z.enum(['box', 'rounded-box', 'sphere', 'torus', 'cylinder', 'plane', 'icosahedron', 'extrude', 'capsule', 'lathe', 'tube', 'slab', 'panel', 'leaf', 'loft']).optional(), size: z.array(z.number()).max(6).optional(), scatter: z.strictObject({ count: z.number().int().min(1).max(1500), area: V3.describe('half size of the cloud'), spread: z.array(z.union([z.tuple([Time, z.number()]), z.tuple([Time, z.number(), Ease])])).optional().describe('0 all at the centre, 1 the full area: key it from 0 to 1 for a burst'), drift: V3.optional().describe('units per second'), spin: z.number().optional().describe('degrees per second'), swirl: z.number().optional().describe('degrees per second around the centre'), sizes: z.tuple([z.number(), z.number()]).optional(), hollow: z.number().optional().describe('keep this radius around the centre free'), shell: z.number().min(0).max(1).optional().describe('1 puts everything on the outside of the ball: smoke, foam, crowns'), seed: z.number().optional() }).optional().describe('many copies floating in space'), points: z.array(z.array(z.number()).min(2).max(5)).min(2).max(60).optional().describe('lathe: [radius, height, corner radius?] from bottom to top; tube: [x, y, z?] along the bar; loft: [x, bottom, top, half width, squareness 2 to 6]'), closed: z.boolean().optional(), shadow: z.boolean().optional(), d: z.string().max(8000).optional(),
    material: z.strictObject({ type: z.enum(['standard', 'plastic', 'clay', 'gloss', 'metal', 'satin', 'brushed', 'leather', 'fabric', 'wood', 'ceramic', 'skin', 'glass', 'liquid', 'water', 'screen', 'flat', 'wire']).optional(), grain: z.enum(['brushed', 'leather', 'fabric', 'wood', 'speckle']).optional(), bump: z.number().optional(), repeat: z.tuple([z.number(), z.number()]).optional().describe('how often the surface pattern repeats'), turn: z.number().optional(), clearcoat: z.number().min(0).max(1).optional(), sheen: z.number().min(0).max(1).optional(), transmission: z.number().min(0).max(1).optional(), thickness: z.number().optional(), ior: z.number().optional(), depth: z.number().positive().optional().describe('glass: how deep before it takes full colour'), reflect: z.number().optional(), glow: z.number().optional().describe('strength of emissive; above 1 it blooms'), color: Color.optional(), roughness: z.number().optional(), metalness: z.number().optional(), opacity: z.number().optional(), alpha: z.boolean().optional().describe('the picture has see-through parts'), texture: id.optional(), recolor: Recolor.optional().describe('change the colour at these times: [[t, colour, seconds]]'), swap: z.array(z.tuple([Time, id])).max(24).optional().describe('change the picture at these times, e.g. app screens on a phone'), emissive: Color.optional() }).optional(),
    position: z.array(V3Key).optional(), rotation: z.array(V3Key).optional().describe('degrees'), scale: z.array(V3Key).optional(),
    repeat: z.strictObject({ count: z.tuple([z.number().int(), z.number().int(), z.number().int()]), gap: V3, stagger: z.number().optional() }).optional(),
  }).refine((o) => o.model || o.geometry, 'give every object a model or a geometry')).min(1).max(140),
});
/* An app screen, block by block. Icons are Lucide names, colours theme names or hex. */
const T60 = z.string().max(90), Ico = z.string().max(40), Reveal = { at: Time.optional().describe('when the block arrives; without it, it is simply there'), color: Color.optional(), title: T60.optional(), more: T60.optional(), grow: z.boolean().optional() }, B = (kind: string, o: any) => z.strictObject({ kind: z.literal(kind), ...Reveal, ...o });
const Row = z.strictObject({ icon: Ico.optional(), letter: z.string().max(3).optional(), image: id.optional(), round: z.boolean().optional(), solid: z.boolean().optional(), color: Color.optional(), title: T60, sub: T60.optional(), value: T60.optional(), note: T60.optional(), up: z.boolean().optional(), down: z.boolean().optional(), tag: T60.optional(), tagColor: Color.optional(), check: z.boolean().optional(), on: z.boolean().optional(), flip: Time.optional(), spark: z.array(z.number()).min(2).max(24).optional() });
const Num = z.array(z.number()).min(2).max(60);
export const UiBlock: z.ZodType<any> = z.lazy(() => z.discriminatedUnion('kind', [
  B('head', { sub: T60.optional(), avatar: z.string().max(3).optional(), image: id.optional(), icon: Ico.optional(), large: z.boolean().optional(), actions: z.array(Ico).max(3).optional() }),
  B('chips', { items: z.array(T60).min(1).max(8), active: z.number().int().optional() }), B('segment', { items: z.array(T60).min(2).max(5), active: z.number().int().optional(), to: z.number().int().optional(), press: Time.optional() }),
  B('figure', { label: T60.optional(), value: T60, delta: T60.optional(), note: T60.optional(), down: z.boolean().optional(), size: z.number().min(14).max(120).optional(), align: z.enum(['left', 'center', 'right']).optional(), duration: z.number().optional() }),
  B('line', { points: Num, h: z.number().optional(), w: z.number().optional(), card: z.boolean().optional(), grid: z.boolean().optional(), stroke: z.number().optional(), tag: T60.optional(), labels: z.array(T60).max(12).optional(), duration: z.number().optional() }), B('bars', { points: Num, h: z.number().optional(), active: z.number().int().optional(), labels: z.array(T60).max(24).optional() }),
  B('ring', { value: T60, label: T60.optional(), share: z.number().min(0).max(1).optional(), size: z.number().optional(), stats: z.array(z.strictObject({ label: T60, value: T60, share: z.number().min(0).max(1).optional(), color: Color.optional() })).max(4).optional(), duration: z.number().optional() }),
  B('list', { rows: z.array(Row).min(1).max(12), plain: z.boolean().optional(), dense: z.boolean().optional() }), B('tiles', { items: z.array(z.strictObject({ icon: Ico.optional(), letter: z.string().max(3).optional(), label: T60, value: T60.optional(), note: T60.optional(), down: z.boolean().optional(), color: Color.optional(), fill: Fill.optional(), ink: Color.optional() })).min(1).max(8), cols: z.number().int().min(1).max(4).optional(), h: z.number().optional(), duration: z.number().optional() }),
  B('button', { text: T60.optional(), icon: Ico.optional(), quiet: z.boolean().optional(), items: z.array(z.strictObject({ text: T60, icon: Ico.optional(), quiet: z.boolean().optional() })).max(3).optional(), press: Time.optional(), radius: z.number().optional() }),
  B('input', { text: z.string().max(240).optional(), placeholder: T60.optional(), typeAt: Time.optional(), pace: z.number().min(0.01).max(0.3).optional(), tall: z.boolean().optional(), tools: z.array(Ico).max(4).optional(), send: z.boolean().optional(), sendIcon: Ico.optional(), press: Time.optional() }),
  B('chat', { messages: z.array(z.strictObject({ me: z.boolean().optional(), text: z.string().max(240), at: Time.optional() })).min(1).max(10) }), B('media', { image: id.optional(), fill: Fill.optional(), h: z.number().optional(), sub: T60.optional(), tag: T60.optional() }), B('progress', { label: T60, value: T60.optional(), share: z.number().min(0).max(1).optional(), duration: z.number().optional() }),
  B('week', { first: z.number().int().optional(), active: z.number().int().optional(), done: z.array(z.number().int()).optional() }), B('map', { h: z.number().optional(), sub: T60.optional(), duration: z.number().optional() }), B('keypad', { h: z.number().optional() }), B('space', { h: z.number().optional() }),
  B('text', { text: z.string().max(400), size: z.number().optional(), quiet: z.boolean().optional(), weight: z.number().optional(), align: z.enum(['left', 'center', 'right']).optional() }),
  B('table', { columns: z.array(T60).min(2).max(7), widths: z.array(z.number()).optional(), rows: z.array(z.array(z.union([z.string().max(90), z.strictObject({ tag: T60, color: Color.optional() })]))).min(1).max(12) }), B('row', { cols: z.array(z.array(UiBlock).min(1).max(6)).min(2).max(4), widths: z.array(z.number()).optional(), gap: z.number().optional() }),
] as any));
const Ui = z.strictObject({
  type: z.literal('ui'), ...base, device: z.enum(['phone', 'tablet', 'desktop', 'card']).optional().describe('phone (default) 390 points wide, tablet 834, desktop 1280, card: one floating piece of an app'), mode: z.enum(['dark', 'light']).optional(), accent: Color.optional(), onAccent: Color.optional(), bg: Fill.optional(), wash: z.union([z.boolean(), z.number().min(0).max(100)]).optional().describe('the accent as light from above'),
  colors: z.partialRecord(z.enum(['bg', 'card', 'line', 'ink', 'sub', 'faint', 'up', 'down']), Color).optional(), font: z.string().optional(), radius: z.number().optional(), points: z.number().min(200).max(2000).optional(), gap: z.number().optional(), bezel: z.union([z.literal(false), z.enum(['black', 'silver'])]).optional().describe('false draws the bare screen, for a picture on a 3D device'), status: z.boolean().optional(), island: z.boolean().optional(), shadow: z.boolean().optional(), fillHeight: z.boolean().optional(),
  scroll: z.array(Key).optional().describe('points scrolled, as keys'), sidebar: z.strictObject({ brand: T60, icon: Ico.optional(), active: z.number().int().optional(), items: z.array(z.strictObject({ icon: Ico, text: T60, count: T60.optional() })).max(12) }).optional(), tabs: z.strictObject({ items: z.array(Ico).min(2).max(6), active: z.number().int().optional(), big: z.number().int().optional() }).optional(),
  blocks: z.array(UiBlock).min(1).max(16),
});
export type AnyLayer = any;
const Group: z.ZodType<any> = z.strictObject({ type: z.literal('group'), ...base, space: z.boolean().optional().describe('children share one 3D room: use z, rotateX, rotateY on them and turn the group'), children: z.array(z.lazy(() => Layer)).min(1).max(80) });
const Share = z.number().min(0).max(1);
const Editor: z.ZodType<any> = z.strictObject({
  type: z.literal('editor'), ...base, title: T60.optional(), accent: Color.optional(), stage: z.tuple([z.number().min(200).max(4000), z.number().min(200).max(4000)]).optional().describe('size of the film inside, default 1920x1080; the children use these coordinates'),
  children: z.array(z.lazy(() => Layer)).min(1).max(80).describe('the film being built; give each child an at that matches the clip that brings it'), side: z.boolean().optional().describe('false leaves out the side panels'), tracks: z.array(z.string().max(14)).min(2).max(8).optional(), length: z.number().min(5).max(600).optional().describe('seconds on the ruler'),
  shots: z.array(z.strictObject({ image: id.optional(), icon: Ico.optional(), fill: Fill.optional(), ink: Color.optional() })).max(12).optional().describe('the library'), colors: z.array(Color).max(6).optional(), file: z.string().max(30).optional(), code: z.array(z.string().max(60)).max(60).optional(),
  clips: z.array(z.strictObject({ at: Time.describe('when the cursor lets go'), track: z.number().int().min(0).max(7), from: Share, to: Share, who: z.string().max(14).optional().describe('the cursor that brings it'), label: z.string().max(24).optional(), color: Color.optional(), kind: z.enum(['clip', 'wave']).optional(), cuts: z.number().int().min(1).max(60).optional().describe('split into this many small clips'), over: z.number().min(0).max(6).optional().describe('seconds they take to fill in'), shot: z.number().int().min(0).max(11).optional().describe('library file it is taken from'), on: z.tuple([Share, Share]).optional().describe('dropped on the picture here instead of on the timeline') })).min(1).max(60),
  play: Time.optional().describe('when the cursors leave and the film plays'), open: z.array(Key).optional().describe('0 in the editor, 1 the film fills the layer'),
});
const Cloner: z.ZodType<any> = z.strictObject({
  type: z.literal('cloner'), ...base, child: z.lazy(() => Layer), count: z.tuple([z.number().int().min(1).max(80), z.number().int().min(1).max(80)]), gap: z.tuple([z.number(), z.number()]),
  layout: z.enum(['grid', 'radial']).optional(), radiusPx: z.number().optional(), stagger: z.number().optional(), order: z.enum(['row', 'column', 'center', 'diagonal', 'random']).optional(),
  accent: z.strictObject({ indices: z.array(z.number().int()), patch: z.record(z.string(), z.any()) }).optional().describe('override some clones, e.g. {indices:[7],patch:{fill:"accent"}}'),
});
export const LAYERS: Record<string, any> = { text: Text, number: NumberL, shape: Shape, path: Path, svg: Svg, icon: Icon, image: Image, screen: Screen, ui: Ui, editor: Editor, video: Video, cursor: Cursor, chart: Chart, shader: Shader, three: Three, group: Group, cloner: Cloner };
export const Layer: z.ZodType<any> = z.any().superRefine((v, ctx) => {
  const s = v && typeof v === 'object' ? LAYERS[v.type] : undefined;
  if (!s) { ctx.addIssue({ code: 'custom', message: `unknown layer type "${v?.type}". Use one of: ${Object.keys(LAYERS).join(', ')}` }); return; }
  const r = s.safeParse(v);
  if (!r.success) for (const i of r.error.issues) ctx.addIssue({ ...(i as any), path: i.path, message: `[${v.type}${v.id ? ' ' + v.id : ''}] ${i.message}` });
});

export const Transition = z.strictObject({
  type: z.enum(['cut', 'fade', 'dip', 'push', 'cover', 'reveal', 'wipe', 'iris', 'zoom', 'whip', 'split', 'bars', 'blur', 'morph', 'fly']),
  duration: z.number().min(0).max(4).optional(), direction: z.enum(['left', 'right', 'up', 'down']).optional(), ease: Ease.optional(), color: Color.optional(),
  origin: z.tuple([z.number(), z.number()]).optional().describe('iris/zoom/fly centre, 0..1'),
  carry: z.array(z.strictObject({ from: id.describe('layer id in the previous scene'), to: id.describe('layer id in this scene') })).min(1).max(8).optional().describe('morph only: objects that travel into this scene, changing position, size, radius, colour and 3D angle on the way'),
});
export const SFX = ['whoosh', 'whoosh-soft', 'whoosh-low', 'whip', 'slide', 'tick', 'scroll', 'click', 'tap', 'pop', 'glass', 'drop', 'impact', 'sub-drop', 'riser', 'swell', 'shimmer', 'type', 'chime'] as const;
export const Sfx = z.strictObject({ at: Time, type: z.enum(SFX).optional(), asset: id.optional(), gain: z.number().min(-40).max(12).optional().describe('dB'), pan: z.number().min(-1).max(1).optional() });
export const Voiceover = z.strictObject({ text: z.string().max(3000), offset: z.number().min(0).max(30).optional().describe('seconds before the voice starts'), speed: z.number().min(0.6).max(1.6).optional() });
export const Scene = z.strictObject({
  id, title: z.string().max(120), purpose: z.string().max(400).describe('the creative reason this scene exists'),
  duration: z.number().min(0.3).max(120), background: Fill.optional(),
  transition: Transition.optional().describe('how this scene arrives; plays over the first seconds of this scene while the previous one continues underneath'),
  camera: z.partialRecord(z.enum(['x', 'y', 'scale', 'rotate', 'z', 'rotateX', 'rotateY', 'focus', 'aperture']), z.array(Key).min(1)).optional().describe('z flies forward through layers that have their own z; focus is the z that is sharp, aperture how fast the rest blurs'),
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
  voice: z.strictObject({ asked: z.boolean().optional().describe('true only when the user asked for full narration in their own words'), provider: z.string().optional(), voice: z.string().optional(), speed: z.number().min(0.6).max(1.6).optional(), pronunciations: z.record(z.string(), z.string()).optional(), gain: z.number().optional() }).optional(),
  music: z.strictObject({ source: z.enum(['generated', 'asset', 'none']).optional(), asset: id.optional(), mood: z.enum(['calm', 'confident', 'cinematic', 'playful', 'minimal', 'driving', 'warm', 'tech', 'stomp']).optional(), bpm: z.number().min(50).max(180).optional(), key: z.string().max(4).optional(), gain: z.number().optional(), seed: z.number().int().optional() }).optional(),
  subtitles: z.strictObject({ burn: z.boolean().optional(), size: z.number().optional(), color: Color.optional(), background: Color.optional(), y: Pos.optional() }).optional(),
  effects: z.enum(['auto', 'written', 'none']).optional().describe('auto (default): presses, typing, cards, flights and the turn of the film get their sounds by themselves, and written cues win over them; written: only the cues in the scenes; none: no effects'),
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
  for (const l of layers ?? []) { f(l, parent); if (l.type === 'group' || l.type === 'editor') walk(l.children, f, l); if (l.type === 'cloner') walk([l.child], f, l); }
}

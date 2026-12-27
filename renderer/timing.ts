// Default transition lengths in seconds, shared by the renderer and the chunk cache.
const T: Record<string, number> = { cut: 0, fade: 0.5, dip: 0.8, push: 0.9, cover: 0.8, reveal: 0.8, wipe: 0.8, iris: 0.9, zoom: 0.8, whip: 0.5, split: 0.8, bars: 1, blur: 0.6, morph: 0.9, fly: 1 };
export const transitionSpan = (s: any, fps: number) => (s.transition?.type && s.transition.type !== 'cut' ? Math.min(s.frames, Math.round((s.transition.duration ?? T[s.transition.type]) * fps)) : 0);

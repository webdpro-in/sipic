// Fonts bundled with the studio. All are SIL Open Font License, served from node_modules, never from a CDN.
export type FontInfo = { css: string; pkg: string; kind: string; weights: [number, number]; italic: boolean; character: string };
const v = (pkg: string, css: string, kind: string, weights: [number, number], italic: boolean, character: string): FontInfo => ({ css, pkg: `@fontsource-variable/${pkg}`, kind, weights, italic, character });
const s = (pkg: string, css: string, kind: string, weights: [number, number], italic: boolean, character: string): FontInfo => ({ css, pkg: `@fontsource/${pkg}`, kind, weights, italic, character });
export const FONTS: Record<string, FontInfo> = {
  'Inter': v('inter', 'Inter Variable', 'grotesque', [100, 900], true, 'neutral interface voice; precise, quiet'),
  'Inter Tight': v('inter-tight', 'Inter Tight Variable', 'grotesque', [100, 900], true, 'Inter drawn for headlines; compact, confident'),
  'Geist': v('geist', 'Geist Variable', 'grotesque', [100, 900], false, 'engineered, developer-tool clarity'),
  'Geist Mono': v('geist-mono', 'Geist Mono Variable', 'mono', [100, 900], false, 'contemporary code voice'),
  'Hanken Grotesk': v('hanken-grotesk', 'Hanken Grotesk Variable', 'grotesque', [100, 900], true, 'warm Swiss; approachable'),
  'Instrument Sans': v('instrument-sans', 'Instrument Sans Variable', 'grotesque', [400, 700], true, 'crisp, slightly condensed, editorial tech'),
  'Archivo': v('archivo', 'Archivo Variable', 'grotesque', [100, 900], true, 'sturdy poster grotesque'),
  'Bricolage Grotesque': v('bricolage-grotesque', 'Bricolage Grotesque Variable', 'grotesque', [200, 800], false, 'quirky ink traps, characterful at size'),
  'Funnel Display': v('funnel-display', 'Funnel Display Variable', 'grotesque', [300, 800], false, 'open, geometric, optimistic'),
  'Space Grotesk': v('space-grotesk', 'Space Grotesk Variable', 'grotesque', [300, 700], false, 'technical and idiosyncratic'),
  'Manrope': v('manrope', 'Manrope Variable', 'geometric', [200, 800], false, 'rounded geometric; friendly fintech'),
  'Sora': v('sora', 'Sora Variable', 'geometric', [100, 800], false, 'wide geometric; futuristic'),
  'Outfit': v('outfit', 'Outfit Variable', 'geometric', [100, 900], false, 'pure geometric; brand-led'),
  'Plus Jakarta Sans': v('plus-jakarta-sans', 'Plus Jakarta Sans Variable', 'geometric', [200, 800], true, 'polished modern SaaS'),
  'DM Sans': v('dm-sans', 'DM Sans Variable', 'geometric', [100, 1000], true, 'low contrast, friendly, clear'),
  'Poppins': s('poppins', 'Poppins', 'geometric', [400, 700], false, 'round geometric; also covers Devanagari'),
  'Syne': v('syne', 'Syne Variable', 'display', [400, 800], false, 'extra-wide art-gallery voice'),
  'Anton': s('anton', 'Anton', 'condensed', [400, 400], false, 'single heavy condensed poster weight'),
  'Barlow Condensed': s('barlow-condensed', 'Barlow Condensed', 'condensed', [400, 700], false, 'highway-sign condensed; sport, industrial'),
  'IBM Plex Sans': s('ibm-plex-sans', 'IBM Plex Sans', 'grotesque', [400, 700], true, 'institutional engineering'),
  'IBM Plex Mono': s('ibm-plex-mono', 'IBM Plex Mono', 'mono', [400, 700], true, 'typewriter-engineer; annotations'),
  'JetBrains Mono': v('jetbrains-mono', 'JetBrains Mono Variable', 'mono', [100, 800], true, 'code'),
  'Fraunces': v('fraunces', 'Fraunces Variable', 'serif', [100, 900], true, 'soft old-style with personality'),
  'Newsreader': v('newsreader', 'Newsreader Variable', 'serif', [200, 800], true, 'editorial text serif; credible'),
  'Playfair Display': v('playfair-display', 'Playfair Display Variable', 'serif', [400, 900], true, 'high-contrast luxury'),
  'Instrument Serif': s('instrument-serif', 'Instrument Serif', 'serif', [400, 400], true, 'condensed display serif; elegant accent'),
  'DM Serif Display': s('dm-serif-display', 'DM Serif Display', 'serif', [400, 400], true, 'bold editorial headlines'),
  'Noto Sans Devanagari': v('noto-sans-devanagari', 'Noto Sans Devanagari Variable', 'grotesque', [100, 900], false, 'Hindi and Marathi'),
};
/** Fonts we can offer when a brand uses something we do not carry. */
export function nearest(name: string): string | undefined {
  const n = name.toLowerCase().replace(/ variable| var\b/g, '').trim();
  const hit = Object.keys(FONTS).find((f) => f.toLowerCase() === n);
  if (hit) return hit;
  if (/sf pro|helvetica|arial|-apple-system|system-ui|roboto|aeonik|suisse|neue|söhne|sohne/.test(n)) return 'Inter Tight';
  if (/mono|code|consol|menlo/.test(n)) return 'Geist Mono';
  if (/georgia|times|serif|tiempos|canela|garamond/.test(n) && !/sans/.test(n)) return 'Newsreader';
  if (/circular|gilroy|gotham|avenir|futura|montserrat|satoshi|euclid|cera/.test(n)) return 'Plus Jakarta Sans';
  return undefined;
}

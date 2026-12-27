// Licensed image search. Only the search words leave the machine. Every result carries its licence and source page.
import fs from 'node:fs';
import { checkUrl, UserError } from '../app/security.ts';
import { CLOUD, settings } from '../app/config.ts';
import { secret } from '../voice-engine/secrets.ts';

export type Found = { ref: string; provider: string; title: string; author?: string; license: string; licenseUrl?: string; page: string; url: string; preview?: string; w?: number; h?: number; attributionRequired: boolean; attribution: string };
type Q = { query: string; orientation?: 'landscape' | 'portrait' | 'square'; limit: number };
type Adapter = { id: string; key?: string; about: string; search: (q: Q, key?: string) => Promise<Found[]> };
const UA = { 'user-agent': 'local-asset-search/1.0' };
const j = async (u: string, h: Record<string, string> = {}) => { const r = await fetch(u, { headers: { ...UA, ...h }, signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(`status ${r.status}`); return r.json() as any; };
const strip = (s?: string) => (s ?? '').replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const OPEN = /^(cc0|pdm|public domain|cc by|cc by-sa|by|by-sa)\b/i; // no NC (commercial video), no ND (a video is an adaptation)
export const ADAPTERS: Adapter[] = [
  { id: 'openverse', about: 'Creative Commons and public domain; no key needed', search: async (q) => {
    const a = q.orientation === 'landscape' ? '&aspect_ratio=wide' : q.orientation === 'portrait' ? '&aspect_ratio=tall' : q.orientation === 'square' ? '&aspect_ratio=square' : '';
    const r = await j(`https://api.openverse.org/v1/images/?q=${encodeURIComponent(q.query)}&license=cc0,pdm,by,by-sa&license_type=commercial,modification&size=large&mature=false&page_size=${Math.min(20, q.limit)}${a}`);
    return r.results.map((x: any): Found => ({ ref: `openverse:${x.id}`, provider: 'openverse', title: x.title ?? 'Untitled', author: x.creator, license: `${x.license === 'pdm' ? 'Public Domain Mark' : 'CC ' + x.license.toUpperCase()} ${x.license_version ?? ''}`.trim(), licenseUrl: x.license_url, page: x.foreign_landing_url, url: x.url, preview: x.thumbnail, w: x.width, h: x.height, attributionRequired: !/^(cc0|pdm)$/.test(x.license), attribution: x.attribution ?? `${x.title} by ${x.creator}` }));
  } },
  { id: 'wikimedia', about: 'Wikimedia Commons; no key needed', search: async (q) => {
    const r = await j(`https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=${Math.min(30, q.limit * 2)}&gsrsearch=${encodeURIComponent(q.query + ' filetype:bitmap')}&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=640`);
    return Object.values(r.query?.pages ?? {}).map((p: any) => ({ p, i: p.imageinfo?.[0], m: p.imageinfo?.[0]?.extmetadata ?? {} })).filter(({ i, m }) => i && /jpeg|png|webp/.test(i.mime) && OPEN.test(strip(m.LicenseShortName?.value)) && !/-n[cd]/i.test(m.LicenseShortName?.value) && i.width >= 1200).map(({ p, i, m }): Found => { const l = strip(m.LicenseShortName?.value), a = strip(m.Artist?.value), t = p.title.replace(/^File:|\.\w+$/g, ''); return { ref: `wikimedia:${p.pageid}`, provider: 'wikimedia', title: t, author: a, license: l, licenseUrl: m.LicenseUrl?.value, page: i.descriptionurl, url: i.url, preview: i.thumburl, w: i.width, h: i.height, attributionRequired: !/cc0|public domain/i.test(l), attribution: `"${t}" by ${a || 'unknown'}, ${l}, via Wikimedia Commons` }; });
  } },
  { id: 'pexels', key: 'pexels', about: 'Pexels licence; needs a free API key', search: async (q, k) => { const r = await j(`https://api.pexels.com/v1/search?query=${encodeURIComponent(q.query)}&per_page=${q.limit}${q.orientation ? '&orientation=' + q.orientation : ''}`, { authorization: k! }); return r.photos.map((x: any): Found => ({ ref: `pexels:${x.id}`, provider: 'pexels', title: x.alt || 'Photo', author: x.photographer, license: 'Pexels License', licenseUrl: 'https://www.pexels.com/license/', page: x.url, url: x.src.original, preview: x.src.medium, w: x.width, h: x.height, attributionRequired: false, attribution: `Photo by ${x.photographer} on Pexels` })); } },
  { id: 'unsplash', key: 'unsplash', about: 'Unsplash licence; needs a free API key', search: async (q, k) => { const r = await j(`https://api.unsplash.com/search/photos?query=${encodeURIComponent(q.query)}&per_page=${q.limit}${q.orientation ? '&orientation=' + (q.orientation === 'square' ? 'squarish' : q.orientation) : ''}`, { authorization: `Client-ID ${k}` }); return r.results.map((x: any): Found => ({ ref: `unsplash:${x.id}`, provider: 'unsplash', title: x.alt_description ?? 'Photo', author: x.user.name, license: 'Unsplash License', licenseUrl: 'https://unsplash.com/license', page: x.links.html, url: x.urls.full, preview: x.urls.small, w: x.width, h: x.height, attributionRequired: false, attribution: `Photo by ${x.user.name} on Unsplash` })); } },
  { id: 'pixabay', key: 'pixabay', about: 'Pixabay licence; needs a free API key', search: async (q, k) => { const r = await j(`https://pixabay.com/api/?key=${k}&q=${encodeURIComponent(q.query)}&per_page=${Math.max(3, q.limit)}&safesearch=true${q.orientation && q.orientation !== 'square' ? '&orientation=' + (q.orientation === 'landscape' ? 'horizontal' : 'vertical') : ''}`); return r.hits.map((x: any): Found => ({ ref: `pixabay:${x.id}`, provider: 'pixabay', title: x.tags, author: x.user, license: 'Pixabay Content License', licenseUrl: 'https://pixabay.com/service/license-summary/', page: x.pageURL, url: x.largeImageURL, preview: x.webformatURL, w: x.imageWidth, h: x.imageHeight, attributionRequired: false, attribution: `Image by ${x.user} on Pixabay` })); } },
];
export async function searchAssets(q: Q, only?: string[]) {
  if (!settings().network.assetSearch) throw new UserError('Asset search is turned off in Settings, so nothing was sent.');
  const out: Found[] = [], notes: string[] = [];
  await Promise.all(ADAPTERS.filter((a) => !only?.length || only.includes(a.id)).map(async (a) => { const k = a.key ? await secret(a.key) : undefined; if (a.key && !k) { if (only?.length) if (!CLOUD) notes.push(`${a.id}: no API key. Add one with: npm run secret -- set ${a.id}`); return; } try { out.push(...(await a.search(q, k)).slice(0, q.limit)); } catch (e: any) { notes.push(`${a.id}: search failed (${e.message})`); } }));
  return { results: out, notes };
}
export async function fetchImage(u: string, dest: string) {
  const x = await checkUrl(u), r = await fetch(x, { headers: UA, signal: AbortSignal.timeout(60000) });
  await checkUrl(r.url);
  const e = ({ 'image/png': '.png', 'image/jpeg': '.jpg', 'image/webp': '.webp' } as any)[(r.headers.get('content-type') ?? '').split(';')[0]];
  if (!r.ok || !e) throw new UserError(`Download failed (${r.status} ${r.headers.get('content-type')})`);
  const b = Buffer.from(await r.arrayBuffer()); if (b.length > 60e6) throw new UserError('That image is over 60 MB');
  fs.writeFileSync(dest + e, b); return dest + e;
}

// The studio tools as the hosted service offers them: no paths on the user's computer, web links in place of file paths.
import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { INSTRUCTIONS } from '../app/guide.ts';
import * as st from '../app/store.ts';
import { tools as local, type Tool } from '../app/studio.ts';
import { tenant } from '../app/config.ts';
import { GUESTS, now, sign, signed, workspace } from './db.ts';

const here = (s: string) => s.replace(/ ?(?:that runs on|on|from) this computer( only)?/g, '').replace(/Creates a private folder\.?/, 'It is private to the account.').replace(/a private headless browser/, 'a private browser');
const drop = (o: any, ...k: string[]) => Object.fromEntries(Object.entries(o).filter(([x]) => !k.includes(x)));
export function cloudTools(base: string): Tool[] {
  const t = local.filter((x) => x.name !== 'open_dashboard').map((x): Tool => {
    const c = { ...x, description: here(x.description) };
    if (x.name === 'import_reference_video') { c.input = drop(x.input, 'path', 'source_url') as any; c.description = 'Fetch a reference video from a link (a YouTube, Vimeo, Instagram or similar page, or a direct video link) and start analysing it. Some sites refuse downloads; then use get_upload_link and let the user add the file.'; }
    if (x.name === 'import_product_assets') { c.input = drop(x.input, 'files') as any; c.description = 'Record facts the user states about the product, and add original SVG illustrations you draw. For the user\'s own files (logo, screenshots, documents, fonts, music) call get_upload_link; they appear in view_assets once added.'; }
    if (x.name === 'replace_visual_asset') c.input = drop(x.input, 'new_path') as any;
    if (x.name === 'inspect_product_website') c.input = drop(x.input, 'allow_local') as any;
    return c;
  });
  t.push({ name: 'get_upload_link', title: 'Get upload page', description: 'A private page where the user adds files from their computer to this project: the reference video, logo, screenshots, documents or fonts. Give them the link, wait until they say it is done, then call get_project.', read: true, input: { project: z.string() }, run: async (a) => { const p = st.load(a.project), url = `${base}/studio/${p.slug}${GUESTS ? `?key=${doorKey(tenant.getStore()!.id)}` : ''}`; return { text: `Ask the user to add the files here: ${url}\n${GUESTS ? 'The link is private and works for one day.' : 'They may need to sign in with their Sipic account.'} When they say it is done, call get_project to see what arrived.`, data: { url } }; } });
  return t;
}
export const cloudInstructions = here(INSTRUCTIONS).replace('(url for a link, path for a file)', '(a link) or get_upload_link (a file)')
  + '\n\nFinished films come back as web links. Always give the user both links to the final film: the one to watch and the ?download one. Links work for seven days; for new ones call ' + (GUESTS ? 'get_upload_link, which opens their films page.' : 'export_project, or they can open their Sipic page.');

/** Opens one person's own films page without a password, for a day. */
export const doorKey = (user: string) => { const e = now() + 86400; return `${user}.${e}.${sign(`door:${user}:${e}`)}`; };
export const doorOpen = (k: unknown) => { const [u, e, s] = String(k ?? '').split('.'); return /^[0-9a-f]{18}$/.test(u) && /^\d+$/.test(e ?? '') && Number(e) > now() && signed(`door:${u}:${e}`, s ?? '') ? u : undefined; };
const DAYS = 7;
export function link(base: string, user: string, slug: string, rel: string) { const e = now() + DAYS * 86400; return `${base}/v/${user}/${e}/${sign(`file:${user}:${e}:${slug}/${rel}`)}/${slug}/${rel.split('/').map(encodeURIComponent).join('/')}`; }
export const linkOk = (user: string, e: string, sig: string, p: string) => /^\d+$/.test(e) && Number(e) > now() && signed(`file:${user}:${e}:${p}`, sig);
/** Replaces server paths in anything sent to Claude: finished files become links, everything else becomes a project-relative name. */
export function publish(base: string, user: string) {
  const w = workspace(user), re = new RegExp(`${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(/[^\\s"'\\\\,;)]*)?`, 'g');
  const text = (s: string) => s.replace(re, (all, r = '') => { const rel = r.replace(/^\//, '').replace(/[.:]+$/, ''), [slug, ...q] = rel.split('/'), tail = r.slice(rel.length + 1); if (/^renders\/(final|previews)\/[^/]+$/.test(q.join('/')) && fs.existsSync(path.join(w, rel))) { const u = link(base, user, slug, q.join('/')); return (/\.mp4$/.test(rel) && all !== s ? `${u} (download: ${u}?download)` : u) + tail; } return (rel || 'your projects') + tail; });
  const deep = (x: any): any => (typeof x === 'string' ? text(x) : Array.isArray(x) ? x.map(deep) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, deep(v)])) : x);
  return deep;
}

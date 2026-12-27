import dns from 'node:dns/promises';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { CLOUD, settings } from './config.ts';

export class UserError extends Error {}
export const KINDS: Record<string, string[]> = {
  video: ['.mp4', '.mov', '.webm', '.mkv', '.m4v', '.avi', '.mpg', '.mpeg', '.ts', '.ogv', '.gif'],
  image: ['.png', '.jpg', '.jpeg', '.webp', '.avif'], svg: ['.svg'], audio: ['.wav', '.mp3', '.m4a', '.aac', '.flac', '.ogg', '.aiff'],
  font: ['.ttf', '.otf', '.woff', '.woff2'], doc: ['.pdf', '.md', '.txt', '.csv', '.json', '.html', '.docx', '.rtf'],
};
export const kindOf = (f: string) => Object.keys(KINDS).find((k) => KINDS[k].includes(path.extname(f).toLowerCase()));
const inside = (p: string, root: string) => { const r = path.relative(root, p); return r === '' || (!r.startsWith('..') && !path.isAbsolute(r)); };

/** A user-supplied path may be read only if it really lives in an authorised folder and is a media or document file. */
export function importPath(p: string, kinds?: string[]): { file: string; kind: string } {
  const s = settings();
  let q = p.trim().replace(/^file:\/\//, '').replace(/^(['"])(.*)\1$/, '$2');
  if (q.startsWith('~/')) q = path.join(process.env.HOME ?? '', q.slice(2));
  if (!path.isAbsolute(q)) throw new UserError(`Give the full path to the file. "${p}" is relative.`);
  const roots = [s.workspace, ...s.importRoots];
  // Check the location before touching the file, so a refusal never reveals whether something exists elsewhere.
  const clean = path.resolve(q);
  const refuse = () => new UserError(`Sipic can only read from these folders: ${roots.join(', ')}. Move the file into one of them, drop it into the dashboard, or add its folder in the extension settings.`);
  const real = (x: string) => { try { return fs.realpathSync(x); } catch { return undefined; } };
  const rr = roots.map((r) => real(r) ?? r);
  if (CLOUD) throw new UserError('Files on your computer cannot be read from here. Call get_upload_link and ask the user to add the file on that page.');
  if (![...roots, ...rr].some((r) => inside(clean, r))) throw refuse();
  const f = real(clean);
  if (!f) throw new UserError(`There is no file at ${clean}`);
  if (!rr.some((r) => inside(f, r))) throw refuse();
  if (path.relative(rr.find((r) => inside(f, r))!, f).split(path.sep).some((x) => x.startsWith('.'))) throw new UserError('Hidden files and folders cannot be imported.');
  if (!fs.statSync(f).isFile()) throw new UserError(`${clean} is not a file`);
  const kind = kindOf(f);
  if (!kind || (kinds && !kinds.includes(kind))) throw new UserError(`${path.basename(f)} is not a supported ${kinds?.join(' or ') ?? 'media'} file`);
  return { file: f, kind };
}
export function within(root: string, rel: string) {
  const p = path.resolve(root, rel);
  if (!inside(p, path.resolve(root))) throw new UserError('Path leaves the project folder');
  return p;
}
export function privateIp(ip: string): boolean {
  if (net.isIPv6(ip)) { const l = ip.toLowerCase(); const m = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(l); return m ? privateIp(m[1]) : l === '::1' || l === '::' || /^f[cd]/.test(l) || /^fe[89ab]/.test(l) || l.startsWith('::ffff:'); }
  const [a, b] = ip.split('.').map(Number);
  return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b < 32) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b < 128) || a >= 224;
}
/** Name lookups fail now and then on a busy network; a missing site fails every time. */
async function find(h: string) { for (let i = 0; ; i++) try { return await dns.lookup(h, { all: true }); } catch (e) { if (i > 2) throw e; await new Promise((r) => setTimeout(r, 400 * (i + 1))); } }
export async function checkUrl(u: string, allowLocal = false): Promise<URL> {
  let url: URL;
  try { url = new URL(/^[a-z]+:\/\//i.test(u) ? u : `https://${u}`); } catch { throw new UserError(`"${u}" is not a web address`); }
  if (!/^https?:$/.test(url.protocol)) throw new UserError('Only http and https addresses are supported');
  if (url.username || url.password) throw new UserError('Addresses with embedded credentials are not supported');
  if (!allowLocal || CLOUD) {
    const h = url.hostname.replace(/^\[|\]$/g, '');
    const ips = net.isIP(h) ? [h] : (await find(h).catch(() => { throw new UserError(`Could not find ${h}`); })).map((x) => x.address);
    if (ips.some(privateIp)) throw new UserError(CLOUD ? `${h} is not a public website` : `${h} is on your private network. Pass allow_local: true if you want Sipic to open your own local site.`);
  }
  return url;
}
/** SVG is rendered inside the film page, so it must not carry script or reach the network. */
export function cleanSvg(s: string): string {
  let x = s.replace(/<\?xml[\s\S]*?\?>|<!DOCTYPE[\s\S]*?>|<!--[\s\S]*?-->/gi, '');
  const i = x.search(/<svg[\s>]/i), j = x.toLowerCase().lastIndexOf('</svg>');
  if (i < 0 || j < 0) throw new UserError('That is not a complete <svg>…</svg> document');
  x = x.slice(i, j + 6);
  const bad = 'script|foreignObject|iframe|object|embed|audio|video|handler|listener|set|animate|animateMotion|animateTransform|a';
  for (let k = 0; k < 3; k++) x = x.replace(new RegExp(`<(${bad})\\b[^>]*?/>`, 'gi'), '').replace(new RegExp(`<(${bad})\\b[^>]*>[\\s\\S]*?</\\1\\s*>`, 'gi'), '').replace(new RegExp(`</?(${bad})\\b[^>]*>`, 'gi'), '');
  x = x.replace(/[\s/]on[\w:-]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, ' ')
    .replace(/\s((?:xlink:)?href|src)\s*=\s*("([^"]*)"|'([^']*)'|[^\s>]+)/gi, (m, _a, _q, d, s2) => (/^(#|data:image\/(png|jpeg|webp|gif);)/i.test((d ?? s2 ?? '').trim()) ? m : ''))
    .replace(/@import[^;]*;?/gi, '').replace(/url\(\s*(['"]?)(?!['"]?#)[^)]*\)/gi, 'none').replace(/javascript:/gi, '').replace(/expression\s*\(/gi, '');
  return x;
}

// The format library: one .md file for every kind of film, each with a recipe that is drawn and tested.
// Only Node's own modules here, because the public pages are built without installing packages.
import fs from 'node:fs';
import path from 'node:path';
export const FORMATS_DIR = path.join(import.meta.dirname, '../cloud/skill/formats');
export type Recipe = { format?: { width: number; height: number; fps: number }; theme: any; audio?: any; pictures?: any[]; scenes: any[] };
export type FormatDoc = { id: string; name: string; kind: string; about: string; say: string; text: string; recipe?: Recipe };
export function readFormat(id: string): FormatDoc {
  const s = fs.readFileSync(path.join(FORMATS_DIR, `${id}.md`), 'utf8'), head = /^---\n([\s\S]*?)\n---\n/.exec(s);
  if (!head) throw new Error(`${id}.md needs a header`);
  const h = Object.fromEntries(head[1].split('\n').map((l) => { const i = l.indexOf(':'); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; })), j = /```json\n([\s\S]*?)```/.exec(s);
  let recipe: Recipe | undefined; if (j) try { recipe = JSON.parse(j[1]); } catch (e: any) { throw new Error(`${id}.md: the recipe is not valid JSON. ${e.message}`); }
  return { id, name: h.name, kind: h.kind, about: h.about, say: h.say, text: s.slice(head[0].length).trim(), recipe };
}
/** In the order the library page lists them. */
export function formatIds(): string[] {
  const all = fs.readdirSync(FORMATS_DIR).filter((f) => f.endsWith('.md') && f !== 'README.md' && f !== 'new-format.md').map((f) => f.slice(0, -3)), page = fs.readFileSync(path.join(FORMATS_DIR, 'README.md'), 'utf8');
  return all.sort((a, b) => page.indexOf(`(${a}.md)`) - page.indexOf(`(${b}.md)`));
}
export const formats = () => formatIds().map(readFormat);
export const seconds = (r: Recipe) => r.scenes.reduce((n, s) => n + s.duration, 0);

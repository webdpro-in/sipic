// Writes the public pages as plain files, for a host such as Vercel that cannot run the studio itself.
// Usage: node cloud/static.ts [output folder]
import fs from 'node:fs';
import path from 'node:path';
import * as page from './pages.ts';
const here = import.meta.dirname, out = path.join(here, '..', process.argv[2] ?? 'cloud/out'), base = (process.env.SIPIC_URL ?? '').replace(/\/$/, '');
if (path.basename(out) !== 'out') throw new Error('The output folder must be called out, because it is emptied first');
if (!base) throw new Error('Set SIPIC_URL to the address of the site');
fs.rmSync(out, { recursive: true, force: true }); fs.cpSync(path.join(here, 'site'), out, { recursive: true });
const write = (name: string, body: string) => fs.writeFileSync(path.join(out, name), body);
write('index.html', page.home(base));
write('privacy.html', page.privacy(undefined, { gb: Number(process.env.SIPIC_GB_PER_ACCOUNT ?? 3) }));
write('terms.html', page.terms(undefined));
// Accounts and the Claude connection need the full server, so their addresses say so instead of failing.
write('soon.html', page.message('Accounts are not open yet', 'You will be able to create an account and connect Claude here.'));
write('404.html', page.message('Page not found', 'Check the address, or start from the home page.'));
write('robots.txt', 'User-agent: *\nAllow: /\n');
console.log(`Wrote the public pages for ${base}`);

// Downloads the render browser and local voice models, pinned to exact revisions and checked against known hashes.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { ensureBrowser } from '@remotion/renderer';
import { ROOT } from '../app/config.ts';
const base = path.join(ROOT, 'voice-engine/models'), list: { file: string; url: string; sha256: string; bytes: number }[] = JSON.parse(fs.readFileSync(path.join(ROOT, 'installation/models.json'), 'utf8'));
const hash = async (f: string) => { const h = crypto.createHash('sha256'); for await (const c of fs.createReadStream(f)) h.update(c); return h.digest('hex'); };
async function get(m: (typeof list)[0]) {
  const f = path.join(base, m.file); if (fs.existsSync(f) && fs.statSync(f).size === m.bytes && (await hash(f)) === m.sha256) return 0;
  fs.mkdirSync(path.dirname(f), { recursive: true }); const t = `${f}.part`, r = await fetch(m.url); if (!r.ok || !r.body) throw new Error(`Could not download ${m.file} (${r.status})`);
  const w = fs.createWriteStream(t); for await (const c of r.body as any) if (!w.write(c)) await new Promise((x) => w.once('drain', x)); await new Promise<void>((ok, no) => w.end((e: any) => (e ? no(e) : ok())));
  if ((await hash(t)) !== m.sha256) { fs.rmSync(t); throw new Error(`${m.file} did not match its expected checksum`); } fs.renameSync(t, f); console.log(`  ${m.file}`); return 1;
}
await ensureBrowser({ logLevel: 'error' }); console.log('Render browser ready');
const q = [...list]; let n = 0; await Promise.all(Array.from({ length: 4 }, async () => { for (let m = q.shift(); m; m = q.shift()) n += await get(m); })); console.log(n ? `${n} voice files downloaded and verified` : 'Voice files already present and verified');
process.exit(0);

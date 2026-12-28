// The file people add to Claude: the /sipic command and the connection to this server, together.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { ROOT } from '../app/config.ts';
function zip(files: [string, Buffer][]) {
  const parts: Buffer[] = [], dir: Buffer[] = []; let at = 0;
  for (const [name, data] of files) {
    const n = Buffer.from(name), z = zlib.deflateRawSync(data), crc = zlib.crc32(data), h = Buffer.alloc(30), c = Buffer.alloc(46);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(8, 8); h.writeUInt16LE(0x5a21, 12); h.writeUInt32LE(crc, 14); h.writeUInt32LE(z.length, 18); h.writeUInt32LE(data.length, 22); h.writeUInt16LE(n.length, 26);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(0x031e, 4); h.copy(c, 6, 4, 30); c.writeUInt32LE((0o100644 << 16) >>> 0, 38); c.writeUInt32LE(at, 42); parts.push(h, n, z); dir.push(c, n); at += 30 + n.length + z.length;
  }
  const d = Buffer.concat(dir), e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(files.length, 8); e.writeUInt16LE(files.length, 10); e.writeUInt32LE(d.length, 12); e.writeUInt32LE(at, 16); return Buffer.concat([...parts, d, e]);
}
/** SKILL.md first, then the rules, the guides and the format library. */
export const skillFiles = (): [string, Buffer][] => { const d = path.join(ROOT, 'cloud/skill'), md = (sub: string) => fs.readdirSync(path.join(d, sub)).filter((f) => f.endsWith('.md')).sort().map((f) => `${sub}/${f}`); return ['SKILL.md', 'rules.md', ...md('guides'), ...md('formats')].map((n) => [n, fs.readFileSync(path.join(d, n))]); };
const j = (x: any) => Buffer.from(`${JSON.stringify(x, null, 2)}\n`), made = new Map<string, Buffer>();
export function pluginZip(base: string) {
  if (!made.has(base)) made.set(base, zip([
    ['.claude-plugin/plugin.json', j({ name: 'sipic', displayName: 'Sipic', version: '2.1.0', description: 'Type /sipic with a video you like and your product, and get back a finished motion graphics video.', author: { name: 'Sipic' }, homepage: base, privacyPolicyUrl: `${base}/privacy` })],
    ['.mcp.json', j({ mcpServers: { sipic: { type: 'http', url: `${base}/mcp` } } })],
    ...skillFiles().map(([n, b]): [string, Buffer] => [`skills/sipic/${n}`, b])]));
  return made.get(base)!;
}

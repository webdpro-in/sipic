// Fetches a reference video from a link the user gave. Direct file links are downloaded here; video pages go through yt-dlp.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, runtime, settings } from '../app/config.ts';
import { KINDS, UserError, checkUrl } from '../app/security.ts';
import { run } from '../app/proc.ts';
const MAX = 1e9;
export async function fetchVideo(link: string, dir: string, on: (m: string) => void): Promise<{ file: string; name: string; title?: string; author?: string; url: string }> {
  if (!settings().network.websites) throw new UserError('Opening web addresses is turned off in the dashboard settings');
  let url = await checkUrl(link); fs.mkdirSync(dir, { recursive: true });
  if (KINDS.video.includes(path.extname(url.pathname).toLowerCase())) {
    on('Downloading the reference video'); let r: Response;
    for (let hop = 0; ; hop++) { r = await fetch(url, { redirect: 'manual', headers: { 'user-agent': 'Mozilla/5.0 (Macintosh) Sipic' }, signal: AbortSignal.timeout(600000) }); const to = r.headers.get('location'); if (r.status < 300 || r.status >= 400 || !to) break; if (hop > 5) throw new UserError('That link redirects too many times'); url = await checkUrl(new URL(to, url).href); }
    if (!r.ok || !r.body) throw new UserError(`The video could not be downloaded (${r.status})`); if (/text\/html/.test(r.headers.get('content-type') ?? '')) throw new UserError('That link opens a web page, not a video file');
    const name = path.basename(decodeURIComponent(url.pathname)).replace(/[^\p{L}\p{N}. _-]/gu, '_').slice(-90), file = path.join(dir, `ref${path.extname(url.pathname).toLowerCase()}`), w = fs.createWriteStream(file); let n = 0;
    for await (const c of r.body as any) { n += c.length; if (n > MAX) { w.destroy(); throw new UserError('That video is over 1 GB'); } if (!w.write(c)) await new Promise((x) => w.once('drain', x)); }
    await new Promise<void>((ok, no) => w.end((e: any) => (e ? no(e) : ok()))); return { file, name, url: link };
  }
  on('Getting the video from the page'); const bin = path.join(ROOT, '.venv/bin/yt-dlp'); if (!fs.existsSync(bin)) throw new UserError('The video link reader is not installed. Run installation/install.sh');
  const R = runtime(); let info: any;
  try {
    const { out } = await run(bin, ['--ignore-config', '--no-playlist', '--no-progress', '--ies', 'all,-generic', '--js-runtimes', `node:${R.node}`, '--ffmpeg-location', path.dirname(R.ffmpeg), '--match-filters', '!is_live & duration<=?900', '--max-filesize', '1G', '-f', 'bv*[height<=1080]+ba/b[height<=1080]/bv*+ba/b', '--merge-output-format', 'mp4/mkv', '--no-mtime', '-o', path.join(dir, 'ref.%(ext)s'), '--print', 'after_move:%(.{title,uploader,webpage_url,license})j', '--', url.href], { timeout: 900000 }); info = JSON.parse(out.trim().split('\n').pop() || 'null');
  } catch (e: any) { const m = String(e.message); throw new UserError(/Unsupported URL|No suitable/i.test(m) ? 'Sipic could not find a video at that link. Download the video and give the file instead.' : /private|log ?in|sign in|cookies/i.test(m) ? 'That video needs a sign-in, so Sipic cannot open it. Download it yourself and give the file instead.' : `The video could not be fetched: ${m.split('\n').filter((x) => /ERROR/.test(x)).pop()?.slice(0, 250) ?? 'unknown reason'}. You can give the file instead.`); }
  const f = fs.readdirSync(dir).find((x) => x.startsWith('ref.') && !x.endsWith('.part')); if (!info || !f) throw new UserError('That video is live, longer than 15 minutes or over 1 GB. Give a shorter clip.');
  return { file: path.join(dir, f), name: `${String(info.title ?? 'reference').replace(/[^\p{L}\p{N} _-]/gu, '').slice(0, 70) || 'reference'}${path.extname(f)}`, title: info.title, author: info.uploader, url: info.webpage_url ?? link };
}

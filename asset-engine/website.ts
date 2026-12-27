// Reads a product website the way a designer would: what it says, what it looks like, what is really shown.
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';
import { ensureBrowser } from '@remotion/renderer';
import dns from 'node:dns/promises';
import { CACHE } from '../app/config.ts';
import { checkUrl, UserError } from '../app/security.ts';

/** The hosted service opens websites in a separate container that holds no account data. It is wiped after every visit. */
async function remote(name: string) {
  for (let i = 0; ; i++) { try { return await puppeteer.connect({ browserURL: `http://${(await dns.lookup(name)).address}:9222`, protocolTimeout: 90000 }); } catch (e) { if (i > 60) throw e; await new Promise((r) => setTimeout(r, 500)); } }
}

/** That browser closes after each visit, so visits take turns. A turn left behind by a stopped job runs out. */
async function turn<T>(f: () => Promise<T>) {
  const lock = path.join(CACHE, 'browser-turn'), took = () => { try { fs.mkdirSync(lock); return true; } catch { try { if (Date.now() - fs.statSync(lock).mtimeMs > 180e3) fs.rmdirSync(lock); } catch { /* just released */ } return false; } };
  while (!took()) await new Promise((r) => setTimeout(r, 300)); try { return await f(); } finally { fs.rmSync(lock, { recursive: true, force: true }); }
}
type Look = { allowLocal?: boolean; pages?: number; log?: (p: number, s: string) => void };
export async function inspectSite(input: string, dir: string, o: Look = {}): Promise<any> {
  const go = () => (process.env.SIPIC_BROWSER ? turn(() => visit(input, dir, o)) : visit(input, dir, o));
  // A dropped connection is worth a second try; an answer from the site is not.
  try { return await go(); } catch (e: any) { if (!/net::ERR_|closed|detached|Protocol error|timeout/i.test(e.message)) throw e; await new Promise((r) => setTimeout(r, 1500)); return go(); }
}
async function visit(input: string, dir: string, o: { allowLocal?: boolean; pages?: number; log?: (p: number, s: string) => void } = {}) {
  const url = await checkUrl(input, o.allowLocal);
  const far = process.env.SIPIC_BROWSER, st: any = far ? undefined : await ensureBrowser();
  const b = far ? await remote(far) : await puppeteer.launch({ executablePath: st.path, headless: 'shell' as any, args: ['--disable-extensions', '--disable-background-networking', '--no-first-run', '--hide-scrollbars'] });
  fs.mkdirSync(dir, { recursive: true });
  const ok = new Map<string, Promise<boolean>>();
  try {
    const page = await b.newPage();
    await page.setRequestInterception(true);
    page.on('request', async (r) => {
      const u = r.url();
      if (/^(data|blob):/.test(u)) return void r.continue();
      let host = ''; try { host = new URL(u).host; } catch { return void r.abort(); }
      if (r.method() !== 'GET' && r.method() !== 'HEAD' && r.method() !== 'POST') return void r.abort();
      if (/google-analytics|googletagmanager|doubleclick|facebook\.net|hotjar|segment\.(io|com)|mixpanel|clarity\.ms|posthog|intercom|crisp\.chat|fullstory/.test(host)) return void r.abort();
      if (!ok.has(host)) ok.set(host, checkUrl(u, o.allowLocal).then(() => true, () => false));
      (await ok.get(host)) ? r.continue().catch(() => {}) : r.abort().catch(() => {});
    });
    page.on('dialog', (d) => d.dismiss().catch(() => {}));
    const open = async (u: string) => { const r = await page.goto(u, { waitUntil: 'domcontentloaded', timeout: 30000 }); await page.waitForNetworkIdle({ idleTime: 600, timeout: 7000 }).catch(() => {}); return r; };
    await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 2 });
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    o.log?.(0.1, `Opening ${url.host}`);
    const res = await open(url.href);
    if (!res || res.status() >= 400) throw new UserError(`${url.host} answered with status ${res?.status() ?? 'none'}`);
    // Trigger lazy content, then come back to the top.
    await page.evaluate(async () => { for (let y = 0; y < Math.min(document.body.scrollHeight, 14000); y += 700) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 90)); } scrollTo(0, 0); await new Promise((r) => setTimeout(r, 400)); });
    o.log?.(0.4, 'Reading content and design');
    const data = await page.evaluate(() => {
      const vis = (e: Element) => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 2 && r.height > 2 && c.visibility !== 'hidden' && c.display !== 'none' && Number(c.opacity) > 0.05; };
      const T = (e: Element | null) => (e?.textContent ?? '').replace(/\s+/g, ' ').trim();
      const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
      const hex = (c: string) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = '#000'; cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); const [r, g, b, a] = cv.getImageData(0, 0, 1, 1).data; return a < 40 ? null : '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join(''); };
      const meta = (n: string) => document.querySelector<HTMLMetaElement>(`meta[name="${n}"],meta[property="${n}"]`)?.content;
      const bg: Record<string, number> = {}, fg: Record<string, number> = {}, fonts: Record<string, any> = {}, btn: Record<string, number> = {};
      for (const e of Array.from(document.querySelectorAll('body, body *')).slice(0, 6000)) {
        if (!vis(e)) continue;
        const c = getComputedStyle(e), r = e.getBoundingClientRect(), B = hex(c.backgroundColor); if (B) bg[B] = (bg[B] ?? 0) + Math.min(r.width * r.height, 1440 * 900);
        const own = Array.from(e.childNodes).filter((n) => n.nodeType === 3).map((n) => n.textContent!.trim()).join('');
        if (own) { const F = hex(c.color); if (F) fg[F] = (fg[F] ?? 0) + own.length * parseFloat(c.fontSize); const fam = c.fontFamily.split(',')[0].replace(/["']/g, '').trim(), f = (fonts[fam] ??= { chars: 0, sizes: {}, weights: {} }); f.chars += own.length; f.sizes[Math.round(parseFloat(c.fontSize))] = 1; f.weights[c.fontWeight] = 1; }
        if ((e.matches('button,[role=button]') || (e.tagName === 'A' && parseFloat(c.paddingLeft) > 8)) && B) btn[B] = (btn[B] ?? 0) + 1;
      }
      const top = (o: Record<string, number>, n: number) => { const s = Object.values(o).reduce((a, b) => a + b, 0) || 1; return Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => ({ hex: k, share: +(v / s).toFixed(3) })); };
      const vars: Record<string, string> = {}; for (const s of Array.from(document.styleSheets)) try { for (const r of Array.from(s.cssRules) as any[]) if (/^(:root|html|body)/.test(r.selectorText ?? '')) for (const p of Array.from(r.style) as string[]) if (p.startsWith('--') && Object.keys(vars).length < 60) { const v = r.style.getPropertyValue(p).trim(); if (/^(#|rgb|hsl|oklch)/.test(v)) vars[p] = hex(v) ?? v; } } catch { /* cross-origin sheet */ }
      const h = document.querySelector('header') ?? document.querySelector('nav') ?? document.body;
      const logo = Array.from(h.querySelectorAll('a[href="/"] svg, a[href="/"] img, [class*=logo i] svg, [class*=logo i] img, img[alt*=logo i], svg[aria-label*=logo i], a svg, a img')).find(vis);
      let L: any = null; if (logo) { const r = logo.getBoundingClientRect(); const home = logo.closest('a') ?? logo.parentElement!; if (logo.tagName.toLowerCase() === 'svg') { const c = logo.cloneNode(true) as SVGElement; const S = Array.from(logo.querySelectorAll('*')), D = Array.from(c.querySelectorAll('*')); [logo, ...S].forEach((e, i) => { const q = getComputedStyle(e), t = [c, ...D][i] as SVGElement; if (q.fill && q.fill !== 'none') t.setAttribute('fill', q.fill); if (q.stroke !== 'none') t.setAttribute('stroke', q.stroke); t.removeAttribute('class'); }); c.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); if (!c.getAttribute('viewBox')) c.setAttribute('viewBox', `0 0 ${r.width} ${r.height}`); c.setAttribute('width', String(r.width)); c.setAttribute('height', String(r.height)); L = { svg: c.outerHTML }; } else L = { src: (logo as HTMLImageElement).currentSrc || (logo as HTMLImageElement).src }; const w = home.getBoundingClientRect(); L.box = { x: w.x, y: w.y, width: w.width, height: w.height }; }
      const sec = Array.from(document.querySelectorAll('h1,h2,h3')).filter(vis).slice(0, 40).map((e) => { const p: string[] = []; let n = e.nextElementSibling; for (let i = 0; n && i < 4 && !/^H[1-3]$/.test(n.tagName); i++, n = n.nextElementSibling) { const t = T(n); if (t && t.length < 420) p.push(t); } return { level: e.tagName.toLowerCase(), text: T(e).slice(0, 200), follows: p.join(' ').slice(0, 420), y: Math.round(e.getBoundingClientRect().top + scrollY), size: Math.round(parseFloat(getComputedStyle(e).fontSize)) }; });
      const imgs = Array.from(document.images).filter((i) => vis(i) && i.naturalWidth >= 600 && i.getBoundingClientRect().width > 300).slice(0, 14).map((i) => { const r = i.getBoundingClientRect(); return { src: i.currentSrc || i.src, alt: i.alt, w: i.naturalWidth, h: i.naturalHeight, box: { x: r.x, y: r.y + scrollY, width: r.width, height: r.height } }; });
      const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('a[href]')).filter((a) => a.host === location.host).map((a) => ({ t: T(a).slice(0, 60), u: a.href.split('#')[0] }));
      return { title: document.title, description: meta('description') ?? meta('og:description'), siteName: meta('og:site_name'), ogImage: meta('og:image'), themeColor: meta('theme-color'), lang: document.documentElement.lang, background: hex(getComputedStyle(document.body).backgroundColor) ?? hex(getComputedStyle(document.documentElement).backgroundColor) ?? '#ffffff', backgrounds: top(bg, 8), text: top(fg, 6), buttons: top(btn, 4), variables: vars, fonts: Object.entries(fonts).sort((a, b) => b[1].chars - a[1].chars).slice(0, 5).map(([name, f]) => ({ name, chars: f.chars, sizes: Object.keys(f.sizes).map(Number).sort((a, b) => b - a).slice(0, 8), weights: Object.keys(f.weights) })), logo: L, sections: sec, ctas: [...new Set(Array.from(document.querySelectorAll('a,button')).filter(vis).map(T).filter((t) => t && t.length < 32))].slice(0, 30), bodyText: document.body.innerText.replace(/\n{2,}/g, '\n').slice(0, 9000), images: imgs, links, height: document.documentElement.scrollHeight };
    });
    o.log?.(0.6, 'Taking screenshots');
    const files: { file: string; role: string; name: string }[] = [], shot = async (name: string, role: string, opt: any = {}) => { const f = path.join(dir, `${name}.png`); await page.screenshot({ path: f as any, ...opt }); files.push({ file: f, role, name: `${name}.png` }); };
    await shot('site-hero', 'website');
    const H = Math.min(data.height, 9000);
    for (let i = 1, y = 900; y < H - 300 && i <= 5; i++, y += Math.max(900, Math.floor(H / 6))) { await page.evaluate((v) => scrollTo(0, v), y); await new Promise((r) => setTimeout(r, 250)); await shot(`site-section-${i}`, 'website'); }
    await page.evaluate(() => scrollTo(0, 0));
    if (data.logo?.box?.width > 4) await page.screenshot({ path: path.join(dir, 'logo-crop.png') as any, clip: data.logo.box }).then(() => files.push({ file: path.join(dir, 'logo-crop.png'), role: 'logo-reference', name: 'logo-crop.png' })).catch(() => {});
    if (data.logo?.src || data.images.length) {
      const grab = async (u: string, name: string, role: string) => { try { const x = await checkUrl(u, o.allowLocal), r = await fetch(x, { signal: AbortSignal.timeout(15000), redirect: 'error' }); const t = r.headers.get('content-type') ?? '', e = ({ 'image/png': '.png', 'image/jpeg': '.jpg', 'image/webp': '.webp', 'image/avif': '.avif', 'image/svg+xml': '.svg' } as any)[t.split(';')[0]]; if (!r.ok || !e || Number(r.headers.get('content-length') ?? 0) > 25e6) return; const f = path.join(dir, name + e); fs.writeFileSync(f, Buffer.from(await r.arrayBuffer())); files.push({ file: f, role, name: name + e }); } catch { /* an image that cannot be fetched is simply not offered */ } };
      if (data.logo?.src) await grab(data.logo.src, 'logo', 'logo');
      for (const [i, im] of data.images.slice(0, 6).entries()) await grab(im.src, `site-image-${i + 1}`, 'website-image');
    }
    if (data.logo?.svg) { const f = path.join(dir, 'logo.svg'); fs.writeFileSync(f, data.logo.svg); files.push({ file: f, role: 'logo', name: 'logo.svg' }); }
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true }); await open(url.href).catch(() => {}); await shot('site-mobile', 'website-mobile');
    const extra: any[] = [], want = data.links.filter((l: any, i: number, a: any[]) => /feature|product|solution|pricing|how|about|platform|integrat/i.test(l.u + l.t) && a.findIndex((x) => x.u === l.u) === i && l.u !== url.href).slice(0, o.pages ?? 3);
    await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
    for (const l of want) { o.log?.(0.85, `Reading ${l.t || l.u}`); try { await open(l.u); extra.push({ url: l.u, title: await page.title(), text: await page.evaluate(() => (document.querySelector('main') ?? document.body).innerText.replace(/\n{2,}/g, '\n').slice(0, 3500)) }); } catch { /* skip pages that fail */ } }
    const { links: _l, logo, ...rest } = data;
    return { url: url.href, inspected: new Date().toISOString(), ...rest, hasVectorLogo: !!logo?.svg, pages: extra, files };
  } finally { await b.close(); }
}

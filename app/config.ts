import { AsyncLocalStorage } from 'node:async_hooks';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const CACHE = path.join(ROOT, 'cache');
const CONF = path.join(ROOT, 'config');
export type Settings = {
  workspace: string; importRoots: string[];
  /** assistant: tools may return frames and screenshots to the connected AI. local-only: numbers and text only. */
  privacy: 'assistant' | 'local-only';
  /** Which outbound connections the studio may make. All off means fully offline. */
  network: { websites: boolean; assetSearch: boolean; externalVoice: boolean };
  dashboardPort: number; mcpPort: number;
};
/** On the hosted service every request runs as one account: its own workspace, no computer folders, and its own limits. */
export type Tenant = { id: string; workspace: string; guard?: (kind: string) => void };
export const tenant = new AsyncLocalStorage<Tenant>();
export const CLOUD = process.env.SIPIC_CLOUD === '1';
const home = os.homedir();
export const DEFAULTS: Settings = {
  workspace: path.join(ROOT, 'projects'),
  importRoots: ['Downloads', 'Movies', 'Desktop', 'Pictures'].map((d) => path.join(home, d)),
  privacy: 'assistant', network: { websites: true, assetSearch: true, externalVoice: false }, dashboardPort: 4870, mcpPort: 4871,
};
const read = (f: string) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return {}; } };
export function settings(): Settings {
  const e = process.env;
  if (CLOUD) {
    // Never fall back to a shared folder: without an account there is nothing to read or write.
    const w = tenant.getStore()?.workspace ?? e.SIPIC_WORKSPACE; if (!w) throw new Error('No account is attached to this request');
    return { ...DEFAULTS, workspace: w, importRoots: [], network: { websites: true, assetSearch: true, externalVoice: false } };
  }
  const s = read(path.join(CONF, 'settings.json'));
  const roots = e.SIPIC_IMPORT_ROOTS?.split(path.delimiter).filter((p) => p && !p.startsWith('${'));
  return {
    ...DEFAULTS, ...s, network: { ...DEFAULTS.network, ...s.network },
    ...(e.SIPIC_WORKSPACE && !e.SIPIC_WORKSPACE.startsWith('${') ? { workspace: e.SIPIC_WORKSPACE } : {}),
    ...(roots?.length ? { importRoots: roots } : {}),
    ...(e.SIPIC_DASHBOARD_PORT ? { dashboardPort: Number(e.SIPIC_DASHBOARD_PORT) } : {}),
    ...(e.SIPIC_LOCAL_ONLY === 'true' ? { privacy: 'local-only' as const } : {}),
  };
}
export function saveSettings(p: Partial<Settings>) {
  const f = path.join(CONF, 'settings.json'), next = { ...read(f), ...p };
  fs.mkdirSync(CONF, { recursive: true });
  fs.writeFileSync(f, JSON.stringify(next, null, 2));
  return settings();
}
/** Absolute tool paths recorded at install time: apps started from the Dock do not inherit a shell PATH. */
export function runtime() {
  const r = read(path.join(CONF, 'runtime.json'));
  const find = (n: string) => ['/opt/homebrew/bin', '/usr/local/bin', path.join(home, '.local/bin'), '/usr/bin'].map((d) => path.join(d, n)).find((p) => fs.existsSync(p)) ?? n;
  return { node: r.node ?? process.execPath, ffmpeg: r.ffmpeg ?? find('ffmpeg'), ffprobe: r.ffprobe ?? find('ffprobe'), python: path.join(ROOT, '.venv/bin/python'), vision: path.join(ROOT, process.platform === 'darwin' ? 'video-analysis/bin/vision' : 'video-analysis/vision_linux.py') };
}

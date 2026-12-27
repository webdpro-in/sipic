import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
// Every test file works in its own throwaway workspace, never in the user's projects.
export const WS = fs.mkdtempSync(path.join(os.tmpdir(), 'sipic-test-'));
process.env.SIPIC_WORKSPACE = WS; process.env.SIPIC_IMPORT_ROOTS = path.join(WS, '_in'); fs.mkdirSync(path.join(WS, '_in'));
process.on('exit', () => fs.rmSync(WS, { recursive: true, force: true }));
export const THEME = { colors: { background: '#f3f1ea', ink: '#16181a', accent: '#ff5a36', muted: '#67655e', surface: '#e3dfd3' }, type: { display: { font: 'Geist', weight: 560 }, heading: { font: 'Geist', weight: 520 }, body: { font: 'Geist' }, label: { font: 'Geist Mono' }, mono: { font: 'Geist Mono' } } };

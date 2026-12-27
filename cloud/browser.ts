// Runs the browser that opens product websites. After each visit it closes, and a clean one starts.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import { ensureBrowser } from '@remotion/renderer';
const { path: exe } = (await ensureBrowser()) as any;
// Chrome only listens inside its own container, so this passes the app's connection on.
net.createServer((a) => { const b = net.connect(9223, '127.0.0.1'); a.pipe(b).pipe(a); a.on('error', () => b.destroy()); b.on('error', () => a.destroy()); a.on('close', () => b.destroy()); b.on('close', () => a.destroy()); }).listen(9222, '0.0.0.0');
for (;;) {
  const dir = fs.mkdtempSync('/tmp/visit-');
  await new Promise((ok) => spawn(exe, ['--no-sandbox', '--remote-debugging-port=9223', `--user-data-dir=${dir}`, '--disable-extensions', '--disable-background-networking', '--no-first-run', '--hide-scrollbars', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', 'about:blank'], { stdio: 'ignore' }).on('close', ok).on('error', ok));
  fs.rmSync(dir, { recursive: true, force: true }); await new Promise((r) => setTimeout(r, 300));
}

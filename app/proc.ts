import { spawn } from 'node:child_process';
export function run(cmd: string, args: string[], o: { input?: string; cwd?: string; onLine?: (s: string) => void; timeout?: number; env?: NodeJS.ProcessEnv } = {}): Promise<{ out: string; err: string }> {
  return new Promise((ok, no) => {
    const p = spawn(cmd, args, { cwd: o.cwd, env: o.env ?? process.env, stdio: ['pipe', 'pipe', 'pipe'] });
    const out: Buffer[] = []; let err = '', tail = '';
    const tm = o.timeout ? setTimeout(() => p.kill('SIGKILL'), o.timeout) : undefined;
    p.stdout.on('data', (d) => out.push(d));
    p.stderr.on('data', (d) => { err = (err + d).slice(-200000); if (o.onLine) { tail += d; const l = tail.split(/[\r\n]/); tail = l.pop()!; l.forEach(o.onLine); } });
    p.on('error', no);
    p.on('close', (c) => { clearTimeout(tm); c === 0 ? ok({ out: Buffer.concat(out).toString(), err }) : no(new Error(`${cmd.split('/').pop()} exited ${c}: ${err.trim().split('\n').slice(-6).join('\n')}`)); });
    p.stdin.on('error', () => {});
    p.stdin.end(o.input ?? '');
  });
}

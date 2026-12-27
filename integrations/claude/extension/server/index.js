// Thin launcher. Claude Desktop runs this file with its own Node; the studio itself needs the system Node it was
// installed with (native image, speech and rendering modules), so we start that and pass the protocol through.
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const root = (process.env.SIPIC_HOME || '').replace(/^~(?=\/)/, os.homedir());
const fail = (m) => { process.stderr.write(`[sipic] ${m}\n`); process.exit(1); };
const entry = path.join(root, 'mcp-server', 'stdio.ts');
if (!root || !fs.existsSync(entry)) fail(`The Sipic studio folder was not found at "${root}". Set it in Settings > Extensions > Sipic.`);
let rt = {};
try { rt = JSON.parse(fs.readFileSync(path.join(root, 'config', 'runtime.json'), 'utf8')); } catch { fail(`Sipic is not set up yet. In Terminal run: "${root}/installation/install.sh"`); }
if (!rt.node || !fs.existsSync(rt.node)) fail(`Node was not found at ${rt.node}. Run "${root}/installation/install.sh" again.`);
const env = { ...process.env }; delete env.ELECTRON_RUN_AS_NODE; delete env.NODE_OPTIONS;
const p = spawn(rt.node, [entry], { cwd: root, env, stdio: ['pipe', 'pipe', 'pipe'] });
process.stdin.pipe(p.stdin); p.stdout.pipe(process.stdout); p.stderr.pipe(process.stderr);
p.stdin.on('error', () => {});
p.on('error', (e) => fail(e.message)); p.on('exit', (c) => process.exit(c ?? 0));
process.stdin.on('end', () => p.stdin.end());
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { p.kill(s); });
process.on('exit', () => p.kill());

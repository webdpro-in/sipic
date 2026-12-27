// Connects ChatGPT through OpenAI's Secure MCP Tunnel. ChatGPT cannot start a program on this Mac, so OpenAI's tunnel-client keeps an
// outbound connection to OpenAI and passes tool calls to the same Sipic server Claude uses. Nothing listens on the internet.
import { spawnSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ROOT, runtime } from '../../app/config.ts';
import { secret } from '../../voice-engine/secrets.ts';
const PROFILE = 'sipic', here = path.join(ROOT, 'integrations/chatgpt'), stop = (m: string): never => { console.log(m); process.exit(1); };
const bin = [path.join(here, 'bin/tunnel-client'), '/opt/homebrew/bin/tunnel-client', '/usr/local/bin/tunnel-client', path.join(os.homedir(), '.local/bin/tunnel-client')].find((f) => fs.existsSync(f)) ?? stop(`OpenAI's tunnel-client is not installed.
1. Download the macOS arm64 build from the Tunnels page in your OpenAI Platform settings, or from github.com/openai/tunnel-client/releases
2. Put it at ${path.join(here, 'bin/tunnel-client')} and run: chmod +x "${path.join(here, 'bin/tunnel-client')}"
3. Run npm run chatgpt again. The full guide is documentation/chatgpt.md`);
const id = process.argv.find((a) => /^tunnel_/.test(a)) ?? (fs.existsSync(path.join(here, 'tunnel-id')) ? fs.readFileSync(path.join(here, 'tunnel-id'), 'utf8').trim() : stop('Create a tunnel in OpenAI Platform settings, then run: npm run chatgpt -- tunnel_yourid'));
fs.writeFileSync(path.join(here, 'tunnel-id'), id);
const key = (await secret('openai-tunnel')) ?? stop('Store the tunnel runtime key in the macOS Keychain first: npm run secret -- set openai-tunnel');
const env = { ...process.env, CONTROL_PLANE_API_KEY: key }, q = (s: string) => `'${s.replace(/'/g, `'\\''`)}'`, cmd = `${q(runtime().node)} ${q(path.join(ROOT, 'mcp-server/stdio.ts'))}`;
const go = (a: string[]) => { const r = spawnSync(bin, a, { env, stdio: 'inherit' }); if (r.status !== 0) stop(`tunnel-client ${a[0]} did not succeed. ChatGPT is not connected.`); };
go(['init', '--force', '--health-listen-addr', '127.0.0.1:0', '--sample', 'sample_mcp_stdio_local', '--profile', PROFILE, '--tunnel-id', id, '--mcp-command', cmd]); go(['doctor', '--profile', PROFILE, '--explain']);
console.log('\nKeep this window open while you use Sipic from ChatGPT. Press Control-C to disconnect.\n'); spawn(bin, ['run', '--profile', PROFILE], { env, stdio: 'inherit' }).on('exit', (c) => process.exit(c ?? 0));

// API keys live in the macOS Keychain, never in project files.
import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
const ex = promisify(execFile), SVC = 'sipic-studio';
export const PROVIDERS = ['elevenlabs', 'openai', 'pexels', 'unsplash', 'pixabay', 'openai-tunnel'];
export async function secret(name: string): Promise<string | undefined> { if (process.platform !== 'darwin') return process.env[`SIPIC_KEY_${name.toUpperCase().replace(/-/g, '_')}`] || undefined; try { return (await ex('/usr/bin/security', ['find-generic-password', '-s', SVC, '-a', name, '-w'])).stdout.trim() || undefined; } catch { return undefined; } }
export async function dropSecret(name: string) { await ex('/usr/bin/security', ['delete-generic-password', '-s', SVC, '-a', name]).catch(() => {}); }
if (import.meta.url === `file://${process.argv[1]}`) {
  const [, , cmd, name] = process.argv;
  if (!PROVIDERS.includes(name) || !['set', 'remove', 'check'].includes(cmd)) { console.error(`usage: npm run secret -- set|remove|check ${PROVIDERS.join('|')}`); process.exit(2); }
  if (cmd === 'remove') { await dropSecret(name); console.log('Removed.'); }
  else if (cmd === 'check') console.log((await secret(name)) ? 'Stored in Keychain.' : 'Not set.');
  // `security` itself prompts for the value, so the key never appears in shell history or process arguments.
  else spawn('/usr/bin/security', ['add-generic-password', '-U', '-s', SVC, '-a', name, '-w'], { stdio: 'inherit' }).on('close', (c) => process.exit(c ?? 1));
}

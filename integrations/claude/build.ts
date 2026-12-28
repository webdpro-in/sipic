// Writes the manifest from the live tool list and packs integrations/claude/sipic.mcpb
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { ROOT, runtime } from '../../app/config.ts';
import { run } from '../../app/proc.ts';
import { tools } from '../../app/studio.ts';
const dir = path.join(ROOT, 'integrations/claude/extension'), out = path.join(ROOT, 'integrations/claude/sipic.mcpb');
await sharp(path.join(ROOT, 'local-dashboard/mark.svg'), { density: 600 }).resize(512, 512).png().toFile(path.join(dir, 'icon.png'));
const dirs = (title: string, description: string, def: any, multiple = false) => ({ type: 'directory', title, description, required: false, ...(multiple ? { multiple: true } : {}), default: def });
fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify({
  manifest_version: '0.3', name: 'sipic', display_name: 'Sipic', version: '1.0.0', description: 'Private AI motion graphics studio. Studies a reference video and your product, then designs, voices, scores and renders an original film on this Mac.',
  long_description: 'Sipic runs on this computer. Claude directs; Sipic measures the reference video, inspects your product, renders the film, records the voice, composes the sound and checks the result.\n\n**What leaves your Mac:** frames and screenshots that Claude looks at are sent to Claude, like any picture in a chat. Turn on "Local-only analysis" to send measurements and text instead. Website inspection and licensed image search use the internet; both can be turned off in the Sipic dashboard. There is no telemetry.',
  author: { name: 'Sipic' }, icon: 'icon.png', license: 'UNLICENSED',
  server: { type: 'node', entry_point: 'server/index.js', mcp_config: { command: 'node', args: ['${__dirname}/server/index.js'], env: { SIPIC_HOME: '${user_config.studio}', SIPIC_WORKSPACE: '${user_config.workspace}', SIPIC_LOCAL_ONLY: '${user_config.local_only}' } } },
  user_config: { studio: dirs('Sipic studio folder', 'Where Sipic is installed', ROOT), workspace: dirs('Projects folder', 'Where projects and finished films are kept', path.join(ROOT, 'projects')), local_only: { type: 'boolean', title: 'Local-only analysis', description: 'Never send frames or screenshots to Claude; it works from measurements and text', default: false, required: false } },
  tools: tools.map((t) => ({ name: t.name, description: t.description.split('. ')[0] })), prompts: [], prompts_generated: true, compatibility: { claude_desktop: '>=0.10.0', platforms: ['darwin'], runtimes: { node: '>=18' } }, keywords: ['video', 'motion graphics'],
}, null, 2));
const cli = path.join(ROOT, 'node_modules/@anthropic-ai/mcpb/dist/cli/cli.js');
console.log((await run(runtime().node, [cli, 'validate', path.join(dir, 'manifest.json')])).out.trim());
console.log((await run(runtime().node, [cli, 'pack', dir, out])).out.trim().split('\n').slice(-6).join('\n'));
// The /sipic command, as a skill the Claude apps can upload.
// Its guides and formats are the ones the hosted service gives out.
for (const n of ['guides', 'formats', 'rules.md']) { const to = path.join(ROOT, 'integrations/claude/skill/sipic', n); fs.rmSync(to, { recursive: true, force: true }); fs.cpSync(path.join(ROOT, 'cloud/skill', n), to, { recursive: true }); }
const zip = path.join(ROOT, 'integrations/claude/sipic-skill.zip'); fs.rmSync(zip, { force: true }); await run('/usr/bin/zip', ['-r', '-q', '-X', zip, 'sipic', '-x', '*.DS_Store'], { cwd: path.join(ROOT, 'integrations/claude/skill') }); console.log(`Skill: ${zip}`);

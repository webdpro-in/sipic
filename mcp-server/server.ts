import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { INSTRUCTIONS } from '../app/guide.ts';
import { UserError } from '../app/security.ts';
import { settings } from '../app/config.ts';
import { imagesFor, tools as studio, type Tool } from '../app/studio.ts';

const output = { ok: z.boolean(), message: z.string(), data: z.record(z.string(), z.any()).optional().describe('Ids, version numbers, file paths, checks and notes, depending on the tool') };
export function createServer({ tools = studio, instructions = INSTRUCTIONS, clean = (x: any) => x, website }: { tools?: Tool[]; instructions?: string; clean?: (x: any) => any; website?: string } = {}) {
  const s = new McpServer({ name: 'sipic', title: 'Sipic', version: '1.0.0', ...(website ? { websiteUrl: website, icons: [{ src: `${website}/icon.png`, mimeType: 'image/png', sizes: ['512x512'] }] } : {}) }, { instructions });
  for (const t of tools) {
    s.registerTool(t.name, { title: t.title, description: t.description, inputSchema: t.input, outputSchema: output, annotations: { title: t.title, readOnlyHint: !!t.read, destructiveHint: !!t.destructive, idempotentHint: !!t.read, openWorldHint: !!t.open } }, async (a: any) => {
      try {
        const o = clean(await t.run(a ?? {}).then(async (x) => ({ ...x, shown: await imagesFor(x) }))), im = o.shown as Awaited<ReturnType<typeof imagesFor>>, failed = o.data?.state === 'failed';
        const held = o.images?.length && !im.length && settings().privacy === 'local-only' ? '\n\nLocal-only mode is on: pictures were kept on this computer and not sent to you. Work from the measurements.' : '';
        return { content: [{ type: 'text' as const, text: o.text + held }, ...im.flatMap((i: any) => [{ type: 'text' as const, text: i.caption }, { type: 'image' as const, data: i.data, mimeType: 'image/jpeg' }])], structuredContent: { ok: !failed, message: o.text.split('\n')[0].slice(0, 300), data: o.data }, isError: failed };
      } catch (e: any) {
        if (!(e instanceof UserError)) console.error(`[sipic] ${t.name}:`, e);
        const m = clean(e instanceof UserError ? e.message : website ? `Something went wrong in ${t.name}. Try again.` : `Unexpected problem in ${t.name}: ${e?.message ?? e}`);
        return { content: [{ type: 'text' as const, text: m }], structuredContent: { ok: false, message: m.slice(0, 300) }, isError: true };
      }
    });
  }
  s.registerPrompt('sipic', { title: 'Make a video with Sipic', description: 'Give a reference video and your product or idea, get a finished video', argsSchema: { reference: z.string().optional().describe('Reference video: link or file path'), product: z.string().optional().describe('Product link, or describe the video you want') } }, (a) => ({ messages: [{ role: 'user', content: { type: 'text', text: `Use Sipic to make a video.\nReference video: ${a.reference || 'ask me for one, or go without if I have none'}\nProduct or idea: ${a.product || 'ask me'}\nTake every creative decision yourself, review your own frames critically, and show me the finished, verified video.` } }] }));
  return s;
}

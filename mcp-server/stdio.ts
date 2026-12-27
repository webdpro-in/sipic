import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
console.log = console.info = console.debug = (...a) => console.error(...a); // stdout belongs to the protocol
const { createServer } = await import('./server.ts');
const s = createServer();
await s.connect(new StdioServerTransport());
process.stdin.on('close', () => process.exit(0));

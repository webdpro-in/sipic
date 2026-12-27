# Use Sipic from ChatGPT

ChatGPT cannot start a program on your Mac. OpenAI's Secure MCP Tunnel solves this: a small OpenAI program on your Mac keeps an outbound connection to OpenAI and passes tool calls to the same Sipic server Claude uses. No port is opened to the internet.

You need an OpenAI Platform organisation, and a ChatGPT workspace where custom MCP servers are allowed. Some accounts cannot link a tunnel to a workspace; if yours does not appear in ChatGPT, that is an OpenAI account setting, not a Sipic fault.

1. In [Platform tunnel settings](https://platform.openai.com/settings/organization/tunnels), create a tunnel, link it to your ChatGPT workspace, and copy its id.
2. Create a runtime API key that can read and use tunnels.
3. Download `tunnel-client` for macOS arm64 from [OpenAI's releases](https://github.com/openai/tunnel-client/releases). Unzip it and put `tunnel-client` in `integrations/chatgpt/bin/`.
4. Store the key in the Keychain: `npm run secret -- set openai-tunnel`
5. Connect: `npm run chatgpt -- tunnel_yourid`. Leave the window open. Next time, `npm run chatgpt` is enough.
6. In ChatGPT, add a custom MCP server and choose Tunnel as the connection.

If macOS blocks the program, allow it in System Settings, Privacy & Security. OpenAI's build is not notarised by Apple.

With ChatGPT connected, frames and text go to OpenAI instead of Anthropic. See [privacy](privacy.md).

OpenAI's own guide: [Secure MCP Tunnel](https://developers.openai.com/api/docs/guides/secure-mcp-tunnels).

## Other MCP clients on this Mac

- Clients that start a local program: run `node mcp-server/stdio.ts`.
- Clients that need an address: run `npm run mcp:http`, then use `http://127.0.0.1:4871/mcp` with the bearer token in `config/mcp-http-token`.

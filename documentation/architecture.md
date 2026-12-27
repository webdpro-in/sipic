# How it is built

```
Claude Desktop ── extension (.mcpb) ──┐
Claude Code ──────────────────────────┤ local process
ChatGPT ── OpenAI tunnel-client ──────┴─► mcp-server ─► app/studio.ts (all tools)
                                                              │
                      ┌──────────────┬──────────────┬─────────┴────┬──────────────┐
               video-analysis   asset-engine   voice-engine     renderer     local-dashboard
```

- **The assistant makes the creative decisions.** Tools give it evidence, accept its decisions as structured data, and check them. No model API key is needed.
- **`app/studio.ts`** defines every tool once. The transports only pass calls along.
- **A film is data:** scenes, layers, theme, audio. `app/schema.ts` validates it and `app/compile.ts` turns cues like `vo:rupee+0.2` or `beat:4` into exact times using the recorded voice.
- **Long work runs in separate processes** (`app/worker.ts`) with a job file each, so a chat can close without stopping a render. One render runs at a time.
- **Rendering is split at scenes and transitions.** Each part is stored under a fingerprint of everything that affects its pixels, so unchanged parts are reused.
- **Before a render,** `app/qa.ts` measures where every word really lands: outside the frame, overlapping, hidden, low contrast, misspelt.
- **After a render,** it decodes the file and checks length, size, frame rate, encoding, black or frozen frames, loudness, clipping, silence, and that picture and colours match the design. A file that fails is reported as failed.
- **Versions** are complete snapshots. Restoring creates a new version.

Code runs directly on Node without a build step. `tests/` covers each part, including films that are broken on purpose.

# Voices, music and optional services

Everything needed for a finished film is included and works offline.

- **Voices:** 15 local voices from Kokoro in American, British and Indian English. Hindi and a few extra voices use the ones built into macOS. Ask Claude for the list, or say what you want: "a calm Indian English woman".
- **Pronunciation:** say "pronounce Sipic as SIP-ik". It is kept for the project.
- **Clarity:** every line is transcribed after recording, and Claude is told if a word was unclear.
- **Music and effects:** composed for each film at its tempo, so there is nothing to license. You can import your own track instead.

The Indian English voices use Kokoro's Hindi speakers reading English. They are clear, but a paid voice will sound more natural.

## Optional services

These work only after you add your own key. They have not been tested with a real account.

| Service | For | Command |
| --- | --- | --- |
| ElevenLabs | Voices | `npm run secret -- set elevenlabs` |
| OpenAI | Voices | `npm run secret -- set openai` |
| Pexels, Unsplash, Pixabay | Stock photos | `npm run secret -- set pexels` |

For voices, also turn on External voice services in the dashboard settings. Your narration text is then sent to that company.

Openverse and Wikimedia Commons need no key. Sipic records the source, author and licence of every image it imports in the project report. Check the licence before you publish.

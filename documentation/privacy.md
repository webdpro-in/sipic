# What leaves this computer

Rendering, voices, music, video analysis, transcription, spelling and the dashboard all run here. There is no telemetry, account or server.

The assistant you talk to is a cloud service. Whatever a tool returns to it is sent to its provider, Anthropic or OpenAI, under your plan's terms. That is how it can see and judge a design.

| Sent to the assistant | When |
| --- | --- |
| Still frames and contact sheets from the reference video | Analysis |
| Product screenshots, logos and images you import | When it looks at them |
| Frames of your film | Reviews and previews |
| Script, transcript, website text, measurements | Throughout |

Never sent: the video files, the audio files, fonts, API keys, or files outside the project.

## Local-only analysis

Turn it on in the dashboard under Settings, or in the extension's settings in Claude. Sipic then returns no pictures at all. The assistant works from measurements: timings, colours, text positions, motion and contrast. Its judgement of a look is less precise, and text such as the script and transcript still reaches it.

## Connections Sipic itself makes

| Connection | Sends | Setting |
| --- | --- | --- |
| The product website you name | A normal page visit | Open links you give |
| The reference video link you give | A normal download from that site | Open links you give |
| Openverse, Wikimedia Commons, and Pexels, Unsplash or Pixabay if you add a key | Search words only | Search licensed images |
| ElevenLabs or OpenAI speech | Narration text | External voice services, off by default |

Turn all three off and Sipic makes no connections. Installation downloads packages, the render browser and voice models once.

## Limits on the tools

- Files are read only from the projects folder and the import folders. Links that point elsewhere are refused.
- Websites on your private network are refused unless you ask for a local address.
- The dashboard and the optional HTTP server listen only on 127.0.0.1 and need a random token.
- API keys are kept in the macOS Keychain and never shown to the assistant.

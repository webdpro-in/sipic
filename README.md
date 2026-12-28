# Sipic

A private motion graphics studio that runs on this Mac and is directed in conversation. Give Claude a reference video and your product; Sipic measures the reference, Claude chooses a direction and writes the film, and Sipic draws it, voices it, scores it and checks the finished file.

## Install

1. In Terminal, run `installation/install.sh`. It needs [Homebrew](https://brew.sh) versions of Node 22.18+, FFmpeg and Python 3.10+, plus Apple's command line tools, and tells you if one is missing.
2. Open `integrations/claude/sipic.mcpb`. Claude Desktop shows an install window; choose Install.
3. Start a new chat in Claude and ask for a film.

`npm run doctor` checks every part by using it.

## Two ways to run it

This page covers Sipic on this Mac. The website version, with accounts, is in [documentation/hosting.md](documentation/hosting.md).

## Make a film

Type `/sipic` in Claude with two things: a reference video, and your product or idea.

> /sipic Reference: https://www.youtube.com/watch?v=... Product: https://example.com

The reference can be a link (YouTube, Vimeo, Instagram and similar, or a direct video link) or a file. The product can be a website, files, or a description of the video you want. Use only references you are allowed to download.

## Formats

Every kind of film has a name and its own page in [cloud/skill/formats](cloud/skill/formats/README.md): launch film, app in a room, kinetic type, paper world and more. Name one after `/sipic`, or show a reference and Claude finds the closest one.

To add a format, follow [new-format.md](cloud/skill/formats/new-format.md), save it in that folder and list it in the folder's README. Then:

```
node cloud/formats.ts look my-format    # draws it, to check
node cloud/formats.ts clip my-format    # makes the clip for the website
```

The website, the guide and the Claude plugin pick it up from there.

- **Claude Code:** copy `integrations/claude/skill/sipic` to `~/.claude/skills/`.
- **Claude Desktop:** in Customize, Skills, upload `integrations/claude/sipic-skill.zip`. If `/sipic` is not listed, write "Use Sipic" instead.

Files must be in the projects folder, Downloads, Movies, Desktop or Pictures, or dropped into the dashboard.

Then talk to it:

- Make the opening slower.
- Use an Indian English voice.
- Change the accent to #0A7CFF everywhere.
- Lock the pricing scene, I like it.
- Go back to version 4.
- Make a vertical cut for Instagram with subtitles.
- Render the final.

Only the scenes you change are rendered again. Every version is kept.

## Dashboard

Ask Claude to open the dashboard, or run `npm run studio`. It plays the live film with its timeline, and shows the reference analysis, storyboard, assets, direction, versions and renders.

## Where things are

| Folder | Contents |
| --- | --- |
| `projects/<name>/renders/final` | Finished films and subtitles |
| `projects/<name>/project-report.md` | Direction, script, sources, licences and check results |
| `projects/<name>` | Everything else for that film: reference, assets, analysis, audio |

## Read next

- [What leaves this computer](documentation/privacy.md)
- [Voices, music and optional services](documentation/voices-and-services.md)
- [Use it from ChatGPT](documentation/chatgpt.md)
- [Tools](documentation/tools.md) and [scene format](documentation/scene-format.md)
- [How it is built](documentation/architecture.md)
- [Licences you should know about](documentation/licences.md)

## Commands

| Command | Does |
| --- | --- |
| `npm run doctor` | Checks the installation |
| `npm run studio` | Opens the dashboard |
| `npm test` | Runs all automated tests |
| `npm run secret -- set elevenlabs` | Stores an API key in the macOS Keychain |
| `npm run build:extension` | Rebuilds the Claude extension |
| `npm run chatgpt` | Connects ChatGPT |

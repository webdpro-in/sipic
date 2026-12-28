# Step 6. Sound and voice

Every film gets a voice, music and sound effects. Sipic makes all three itself.

## Voice

| The reference is led by | The voice |
|---|---|
| A narrator | A narrator, at a similar pace |
| Music, or no sound | Short lines, about one word for each second of film |

If the user asks for full narration, set `audio.voice.asked: true`. Leave the voice out only if the user says so: `audio.voice.provider: "none"`.

1. Write how people speak. Short sentences, one idea each.
2. `generate_voiceover`, then time the pictures with `vo:word` so each lands on its word.
3. Keep 3 to 7 words on screen beside a voice. The picture says what the voice does not.

## Music

| Film | Mood | Tempo |
|---|---|---|
| Software, AI | `tech` | 118 to 128 |
| Big words, lists, reels | `stomp` | 100 to 126 |
| Hardware, launches | `cinematic` | 80 to 112 |
| Food, beauty, stories | `warm` or `calm` | 70 to 100 |
| Friendly apps | `playful` | 100 to 116 |

Follow the measured tempo of the reference when it has a clear one. Shape the film with `energy`: 0.2 to 0.35 at the start, 0.75 or more from the moment the product appears, 0.5 on the last scene. Put changes of picture on the beat with times like `beat:4`.

## Sound effects

They arrive by themselves, on the right frame: clicks when a pointer presses, keys when words are typed, pops when cards appear, ticks when numbers run, air when the camera flies, and a low note under the last name. So show real actions. A pointer that presses is seen and heard.

Write a cue only to add or replace one. Yours always wins.

- `drop` is the turn of the film: a rise, half a breath of silence, then a low hit. Use it once, when the product appears.
- `glass` or `chime` for something that turns out well, `shimmer` for something that changes by itself.
- `whoosh` for fast moves, `whoosh-low` for big 3D moves, `whip` for flicks.
- Keep written cues between -14 and -4 dB. People should feel them more than hear them.

Next: [7-check-and-fix.md](7-check-and-fix.md)

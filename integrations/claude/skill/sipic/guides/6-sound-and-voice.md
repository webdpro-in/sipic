# Step 6. Sound and voice

Follow the reference.

| The reference is led by | The film gets |
|---|---|
| Music | Music and sound cues. At most 20 spoken words, or none |
| A narrator | A narrator, at a similar pace |
| No sound | Quiet music and a few cues, at most 20 spoken words |

If the user asks for narration, set `audio.voice.asked: true` and narrate. If they ask for no voice, use none.

## Music

Set `audio.music.bpm` close to the measured tempo, and the mood that fits. Put changes of picture on the beat with times like `beat:4`.

## Sound cues

Few and exact. A whoosh sits on the middle of a move. A click sits on the press. An impact sits on the frame where things meet. Keep them between -14 and -4 dB.

## Voice

1. Write how people speak. Short sentences, one idea each.
2. `generate_voiceover`, then time the pictures with `vo:word` so each lands on its word.
3. Keep 3 to 7 words on screen beside a voice. The picture says what the voice does not.

Next: [7-check-and-fix.md](7-check-and-fix.md)

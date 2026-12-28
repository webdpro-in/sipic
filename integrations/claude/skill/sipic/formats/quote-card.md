---
name: Customer quote
kind: Words and brand
about: One honest sentence, lit softly.
say: Make a video from this customer review
---
# Customer quote

**Use it for:** Reviews, press lines, a founder's sentence.

**How to recognise it:** Dark, quiet, a serif typeface, one sentence, one word in another tone.

## The beats

| When | What we see | How it moves |
|---|---|---|
| 0 to 0.5 s | An opening mark | Comes out of blur |
| 0.5 to 2.3 s | The sentence, word by word | At reading speed |
| last 3 s | Who said it | Then nothing moves but the light |

**Length:** 40 to 60 s. One quote for 6 to 9 s, then the product at work, then the next quote.

**Look:** Slow silk light on one side, plain dark under the words.

**Sound:** Low and warm. Leave space.

## If it comes out wrong

- A quote that was never said, or was improved. Use the exact words and a real name, with permission.
- More than 20 words. Choose one sentence.
- Five stars that nobody gave.

## Tested recipe

Change the words, colours, objects and screens to the product. Keep the timing and the light. It is the core of the film: repeat its middle beat until the film is long enough. Then send `scenes`, `theme` and `audio` to `create_motion_graphics`.

```json
{"theme":{"colors":{"background":"#12080f","surface":"#2a1524","ink":"#fff1f4","muted":"#d3aebb","accent":"#ff9db0"},"type":{"display":{"font":"Newsreader","weight":420,"tracking":-0.03,"leading":1.04},"body":{"font":"Geist","weight":440}},"motion":{"ease":"glide","duration":1}},
"audio":{"music":{"mood":"warm","bpm":76,"key":"Eb"}},
"scenes":[
{"id":"quote", "voiceover": { "text": "Let your customers say it, in their own words.", "offset": 0.8 },"title":"Their words","purpose":"Nothing competes with the sentence","duration":5.2,"background":"#12080f","camera":{"scale":[[0,1],["end",1.05,"linear"]]},"layers":[
  {"id":"silk","type":"shader","x":0,"y":0,"w":1920,"h":1080,"preset":"silk","depth":0,"colors":["#12080f","#5a1f3c","#c4506b","#ffb59c"],"speed":0.7,"intensity":0.75,"params":[1.1]},
  {"id":"shade","type":"shape","kind":"rect","x":0,"y":0,"w":1920,"h":1080,"depth":0,"fill":{"type":"linear","angle":90,"stops":[["#12080fee",0],["#12080fbb",0.55],["#12080f22",1]]}},
  {"id":"mark","type":"text","role":"display","text":"\u201c","x":140,"y":130,"size":420,"color":"#ff9db0","decorative":true,"enter":{"type":"blur","duration":1.2}},
  {"id":"q","type":"text","role":"display","text":"Put the customer's\nown words here.\n*Exactly* as they said it.","x":150,"y":560,"anchor":"l","size":150,"at":0.5,"split":"words","enter":{"type":"blur","duration":0.9,"stagger":0.13},"emphasis":{"italic":true,"color":"#ffb8c5"}},
  {"id":"line","type":"shape","kind":"rect","x":156,"y":872,"w":120,"h":4,"fill":"#ff9db0","at":2.3,"enter":{"type":"wipe-right"}},
  {"id":"who","type":"text","role":"body","text":"Their real name, and what they do","x":300,"y":874,"anchor":"l","size":42,"color":"#f3d3dc","at":2.5,"enter":{"type":"fade","duration":0.8}}],
 "sfx":[{"at":0.4,"type":"swell","gain":-16},{"at":2.4,"type":"shimmer","gain":-18}],"energy":0.3}]}
```

Back to [all formats](README.md)

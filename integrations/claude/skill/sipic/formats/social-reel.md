---
name: Social reel
kind: Social
about: Tall, fast, big words, made for a phone.
say: A tall reel for our new headphones
---
# Social reel

**Use it for:** Instagram Reels, TikTok, Shorts, Stories. People watch it without sound first.

**How to recognise it:** Tall frame, one object, a word or two at a time in the upper middle, changes every half second.

## The beats

| When | What we see | How it moves |
|---|---|---|
| 0 to 0.5 s | The object falls into frame with the first word | Lands on the beat |
| 0.5 to 2 s | A word on every beat | The camera changes side |
| 2 to 4 s | The line people remember | One full turn, then rest |

**Length:** 40 to 60 s. The first half second decides if they stay. Then a new angle or a new word every beat.

**Look:** One loud colour. Words at least 180 px tall on a 1080 wide frame.

**Sound:** 120 to 130 beats a minute. Cut on the beat.

## If it comes out wrong

- Words in the bottom fifth. The app covers it with buttons.
- A slow opening or a logo first.
- A wide film squeezed into a tall frame. Build it again.

## Tested recipe

Change the words, colours, objects and screens to the product. Keep the timing and the light. It is the core of the film: repeat its middle beat until the film is long enough. Then send `scenes`, `theme`, `format` and `audio` to `create_motion_graphics`.

```json
{"format":{"width":1080,"height":1920,"fps":30},
"theme":{"colors":{"background":"#0a45d0","surface":"#ffffff","ink":"#ffffff","muted":"#cfe0ff","accent":"#d7ff3e"},"type":{"display":{"font":"Archivo","weight":820,"tracking":-0.05,"leading":0.9},"body":{"font":"Archivo","weight":600}},"motion":{"ease":"expo-out","duration":0.35,"motionBlur":1}},
"audio":{"music":{"mood":"driving","bpm":128,"key":"F"}},
"scenes":[
{"id":"spin", "voiceover": { "text": "New pair, same ears, and a much louder Monday.", "offset": 0.3 },"title":"Spin","purpose":"The object does the talking, the words keep time","duration":3.75,"background":"#1c5bff","layers":[
  {"id":"set","type":"three","x":0,"y":0,"w":1080,"h":1920,"look":"candy","camera":{"fov":34,"position":[[0,[0.5,1.5,6.2]],[0.94,[2.4,2.2,9.4],"expo-out"],[1.88,[-2,1.2,8.6],"expo-in-out"],[2.8,[0,3.2,9],"expo-in-out"],["end",[0.2,2.4,8.6],"smooth"]],"lookAt":[[0,[0,2.5,0]]]},"lights":{"key":2.8,"rimColor":"#d7ff3e","rim":2.4},"stage":{"color":"#1c5bff","floor":0,"back":-6,"curve":2},"objects":[
    {"id":"disc","geometry":"cylinder","size":[2.2,2.2,0.24],"material":{"type":"gloss","color":"#0a3fd0"},"position":[[0,[0,0.12,0]]]},
    {"id":"phones","model":"headphones","material":{"type":"satin","color":"#d7ff3e"},"accent":"#0b1f66","position":[[0,[0,1.6,0]],[0.47,[0,0.24,0],"ease-in"],[0.62,[0,0.5,0],"ease-out"],[0.8,[0,0.24,0],"ease-in"],[1.88,[0,0.24,0]],[2.3,[0,1.1,0],"ease-out"],[2.8,[0,0.24,0],"ease-in"]],"scale":[[0,[0.8,0.8,0.8]]],"rotation":[[0,[0,-60,18]],[0.47,[0,-30,0],"ease-in"],[1.88,[0,20,0],"smooth"],[2.8,[0,380,0],"cubic-in-out"],["end",[0,395,0],"linear"]]}]},
  {"id":"cap","type":"text","role":"display","text":"NEW","x":540,"y":430,"anchor":"c","align":"center","size":300,"swap":[{"at":0.47,"text":"PAIR."},{"at":0.94,"text":"SAME"},{"at":1.41,"text":"EARS."}],"until":1.88,"enter":{"type":"scale","duration":0.25}},
  {"id":"cap2","type":"text","role":"display","text":"LOUDER\n*MONDAY.*","x":540,"y":470,"anchor":"c","align":"center","size":206,"at":2.0,"split":"words","enter":{"type":"rise","stagger":0.24,"duration":0.35},"emphasis":{"color":"#d7ff3e"}}],
 "sfx":[{"at":0.47,"type":"impact","gain":-5},{"at":0.94,"type":"tick","gain":-6},{"at":1.41,"type":"tick","gain":-6},{"at":2.2,"type":"whoosh","gain":-7},{"at":2.8,"type":"impact","gain":-4}],"energy":0.9}]}
```

Back to [all formats](README.md)

---
name: Into the screen
kind: App
about: One camera move from a real desk into the software.
say: Start on a desk at night, then fly into our app
---
# Into the screen

**Use it for:** Software people use for hours: writing, design, music, accounts.

**How to recognise it:** A real-looking desk with a lamp, one long camera move into the screen and out again.

## The beats

| When | What we see | How it moves |
|---|---|---|
| 0 to 1.5 s | The desk, the light, the mood | Slow drift |
| 1.5 to 3.3 s | Into the screen | One flight, no cut |
| 3.3 to 4.3 s | Read | Almost still |
| last 1.3 s | Back out | The room has not changed |

**Length:** 40 to 60 s. Fly in once for each feature, three or four times, and come back to the desk between them.

**Look:** Two lights: a warm lamp and a cool evening. Draw the screen at 2880 px or more so it stays sharp up close.

**Sound:** Quiet room music. A soft rush of air on each flight.

## If it comes out wrong

- A flight shorter than 1.2 s. It looks like a cut.
- Strong lens blur while people read.
- An empty desk. Three objects, each with a shadow.

## Tested recipe

Change the words, colours, objects and screens to the product. Keep the timing and the light. It is the core of the film: repeat its middle beat until the film is long enough. Draw `pictures` first with `draw_picture`, or use the user's real screens and labels with the same ids. Then send `scenes`, `theme` and `audio` to `create_motion_graphics`.

```json
{"theme":{"colors":{"background":"#1b2440","surface":"#ffffff","ink":"#fff3e0","muted":"#b9c2dd","accent":"#ffb05c"},"type":{"display":{"font":"Funnel Display","weight":560,"tracking":-0.04,"leading":0.98},"body":{"font":"Geist","weight":460}},"motion":{"ease":"glide","duration":0.8}},
"audio":{"music":{"mood":"calm","bpm":86,"key":"G"}},
"pictures":[{"id":"writer","width":2880,"height":1800,"role":"screenshot","description":"Example screen, drawn","background":"#fffaf1","layers":[
  {"id":"bar","type":"shape","kind":"rect","x":0,"y":0,"w":620,"h":1800,"fill":"#f3e8d5"},
  {"id":"l1","type":"text","role":"body","text":"Today","x":90,"y":150,"size":62,"color":"#2b2118"},{"id":"l2","type":"text","role":"body","text":"Letters","x":90,"y":270,"size":62,"color":"#7d6a54"},{"id":"l3","type":"text","role":"body","text":"Ideas","x":90,"y":390,"size":62,"color":"#7d6a54"},
  {"id":"h","type":"text","role":"display","text":"A quiet place\nto write.","x":800,"y":300,"size":240,"color":"#2b2118"},
  {"id":"p1","type":"shape","kind":"rect","x":810,"y":900,"w":1500,"h":26,"radius":13,"fill":"#dfd0b8"},{"id":"p2","type":"shape","kind":"rect","x":810,"y":980,"w":1380,"h":26,"radius":13,"fill":"#dfd0b8"},{"id":"p3","type":"shape","kind":"rect","x":810,"y":1060,"w":1560,"h":26,"radius":13,"fill":"#dfd0b8"},{"id":"p4","type":"shape","kind":"rect","x":810,"y":1140,"w":760,"h":26,"radius":13,"fill":"#dfd0b8"},
  {"id":"b","type":"shape","kind":"rect","x":810,"y":1300,"w":620,"h":170,"radius":85,"fill":"#ff8f3a"},{"id":"bt","type":"text","role":"display","text":"Keep writing","x":1120,"y":1385,"anchor":"c","size":76,"color":"#2b1100"}]}],
"scenes":[
{"id":"dive", "voiceover": { "text": "Everything you planned is already on your desk. Step inside.", "offset": 0.4 },"title":"One move","purpose":"From the room into the work, without a cut","duration":5.6,"background":{"type":"linear","angle":180,"stops":[["#141c36",0],["#3c4a7c",0.6],["#d98a5c",1]]},"layers":[
  {"id":"desk","type":"three","x":0,"y":0,"w":1920,"h":1080,"look":"dusk","reach":7,"stage":false,"camera":{"fov":30,"position":[[0,[-5.6,3.4,9.4]],[1.5,[-3.2,2.7,8.2],"ease-out"],[3.3,[0,1.72,2.15],"cubic-in-out"],[4.3,[0.12,1.6,2.05],"smooth"],["end",[0.4,2.3,5.6],"cubic-in-out"]],"lookAt":[[0,[0.3,0.9,0]],[1.5,[0.1,1.1,0],"ease-out"],[3.3,[0,1.5,-0.95],"cubic-in-out"],["end",[0,1.35,-0.6],"smooth"]],"aperture":0.5},"lights":{"key":1.1,"sky":0.8,"rim":1.6,"spots":[{"position":[[0,[2.7,2.35,-0.55]]],"to":[[0,[2.2,0,0.4]]],"color":"#ffb566","power":46,"angle":58,"edge":1},{"position":[[0,[0,1.6,-0.6]]],"to":[[0,[0,0,1.8]]],"color":"#ffe9cc","power":9,"angle":60,"edge":1}]},"objects":[
    {"id":"top","geometry":"rounded-box","size":[12,0.24,5,0.06],"material":{"type":"wood","color":"#7a4a2a","repeat":[3,1]},"position":[[0,[0,-0.12,0]]]},
    {"id":"mac","model":"laptop","material":{"type":"satin","color":"#c3c7cf","texture":"writer"},"position":[[0,[0,0,0]]]},
    {"id":"lamp","model":"lamp","material":{"type":"gloss","color":"#e0662e"},"accent":"#caa05c","position":[[0,[2.95,0,-0.7]]]},
    {"id":"cup","model":"mug","material":{"type":"ceramic","color":"#f1e6d4"},"accent":"#3b1d0d","position":[[0,[-2.75,0,0.7]]],"rotation":[[0,[0,-150,0]]],"scale":[[0,[0.72,0.72,0.72]]]},
    {"id":"bk","model":"book","material":{"type":"fabric","color":"#2f4a86"},"position":[[0,[-3.4,0,-0.8]]],"rotation":[[0,[0,24,0]]]},
    {"id":"bk2","model":"book","material":{"type":"fabric","color":"#b9442c"},"position":[[0,[-3.35,0.35,-0.8]]],"rotation":[[0,[0,12,0]]]},
    {"id":"leaf","model":"plant","material":{"type":"clay","color":"#d9c7ae"},"accent":"#3f7a55","position":[[0,[-3.35,0.7,-0.8]]],"scale":[[0,[0.5,0.5,0.5]]]}]}],
 "sfx":[{"at":2.4,"type":"whoosh-soft","gain":-10},{"at":5.0,"type":"whoosh-soft","gain":-13}],"energy":0.45}]}
```

Back to [all formats](README.md)

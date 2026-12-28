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
"pictures":[
{"id":"writer","width":2880,"height":1800,"role":"screenshot","description":"Example screen, drawn","background":"#fffaf1","layers":[
  {"id":"app","type":"ui","device":"desktop","mode":"light","x":0,"y":0,"w":2880,"h":1800,"radius":0,"shadow":false,"accent":"#e8792a","colors":{"bg":"#fffaf1","card":"#ffffff","ink":"#2b2118","sub":"#7d6a54","faint":"#b9a78e","line":"#2b211816"},"font":"Funnel Display","sidebar":{"brand":"Margin","icon":"feather","active":1,"items":[{"icon":"sun","text":"Today"},{"icon":"mail-open","text":"Letters","count":"14"},{"icon":"lightbulb","text":"Ideas","count":"32"},{"icon":"book-open","text":"Chapters","count":"6"},{"icon":"archive","text":"Finished"}]},"blocks":[{"kind":"row","widths":[2.5,1],"gap":26,"cols":[[{"kind":"text","text":"Letters, draft three","size":15,"quiet":true},{"kind":"text","text":"A quiet place to write.","size":58,"weight":600},{"kind":"text","size":20,"text":"The kettle is on and the street is still asleep. This is the hour when the first line comes easily, and the second one follows it."},{"kind":"text","size":20,"text":"So start with what you can see. The window, the cup, the light that moves across the desk while you decide what to say next."},{"kind":"text","size":20,"text":"Nobody is waiting for it to be good. They are waiting to hear from you."},{"kind":"button","items":[{"text":"Keep writing","icon":"feather"},{"text":"Read it aloud","icon":"volume-2","quiet":true}]}],[{"kind":"ring","value":"612","label":"words","share":0.61,"size":112},{"kind":"list","title":"Notes","dense":true,"rows":[{"title":"Open on the window","check":true},{"title":"Name the street","check":true},{"title":"End with the cup","check":false}]},{"kind":"bars","title":"This week","h":90,"points":[320,540,410,612,0.1,0.1,0.1],"active":3,"labels":["M","T","W","T","F","S","S"]}]]}],"points":1060}]}],
"scenes":[
{"id":"dive","voiceover":{"text":"Everything you planned is already on your desk. Step inside.","offset":0.4},"title":"One move","purpose":"From the room into the work, without a cut","duration":5.6,"background":{"type":"linear","angle":180,"stops":[["#141c36",0],["#3c4a7c",0.6],["#d98a5c",1]]},"sfx":[{"at":2.4,"type":"whoosh-soft","gain":-10},{"at":5,"type":"whoosh-soft","gain":-13}],"energy":0.45,"layers":[
  {"id":"desk","type":"three","x":0,"y":0,"w":1920,"h":1080,"look":"dusk","reach":7,"stage":false,"camera":{"fov":30,"position":[[0,[-5.6,3.4,9.4]],[1.5,[-3.2,2.7,8.2],"ease-out"],[3.3,[0,1.72,2.15],"cubic-in-out"],[4.3,[0.12,1.6,2.05],"smooth"],["end",[0.4,2.3,5.6],"cubic-in-out"]],"lookAt":[[0,[0.3,0.9,0]],[1.5,[0.1,1.1,0],"ease-out"],[3.3,[0,1.5,-0.95],"cubic-in-out"],["end",[0,1.35,-0.6],"smooth"]],"aperture":0.5},"lights":{"key":1.1,"sky":0.8,"rim":1.6,"spots":[{"position":[[0,[2.7,2.35,-0.55]]],"to":[[0,[2.2,0,0.4]]],"color":"#ffb566","power":46,"angle":58,"edge":1},{"position":[[0,[0,1.6,-0.6]]],"to":[[0,[0,0,1.8]]],"color":"#ffe9cc","power":9,"angle":60,"edge":1}]},"objects":[{"id":"top","geometry":"rounded-box","size":[12,0.24,5,0.06],"material":{"type":"wood","color":"#7a4a2a","repeat":[3,1]},"position":[[0,[0,-0.12,0]]]},{"id":"mac","model":"laptop","material":{"type":"satin","color":"#c3c7cf","texture":"writer"},"position":[[0,[0,0,0]]]},{"id":"lamp","model":"lamp","material":{"type":"gloss","color":"#e0662e"},"accent":"#caa05c","position":[[0,[2.95,0,-0.7]]]},{"id":"cup","model":"mug","material":{"type":"ceramic","color":"#f1e6d4"},"accent":"#3b1d0d","position":[[0,[-2.75,0,0.7]]],"rotation":[[0,[0,-150,0]]],"scale":[[0,[0.72,0.72,0.72]]]},{"id":"bk","model":"book","material":{"type":"fabric","color":"#2f4a86"},"position":[[0,[-3.4,0,-0.8]]],"rotation":[[0,[0,24,0]]]},{"id":"bk2","model":"book","material":{"type":"fabric","color":"#b9442c"},"position":[[0,[-3.35,0.35,-0.8]]],"rotation":[[0,[0,12,0]]]},{"id":"leaf","model":"plant","material":{"type":"clay","color":"#d9c7ae"},"accent":"#3f7a55","position":[[0,[-3.35,0.7,-0.8]]],"scale":[[0,[0.5,0.5,0.5]]]}]}]}]}
```

Back to [all formats](README.md)

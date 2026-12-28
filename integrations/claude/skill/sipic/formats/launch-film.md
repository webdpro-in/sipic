---
name: Launch film
kind: Product
about: A dark stage, one light, the product rising into it.
say: A launch film for my app, dark and calm
---
# Launch film

**Use it for:** Software or hardware that should feel calm, serious and new. The most common request.

**How to recognise it:** Near-black frames, one coloured light, large thin words, long slow moves and very few cuts.

## The beats

| When | What we see | How it moves |
|---|---|---|
| 0 to 2 s | A promise in light. No product yet | Letters glow in one by one |
| 2 to 5.5 s | The product rises, tilted, with a bright edge | Fast up, then a slow turn |
| last 1.5 s | One button | Grows out of a dot |

**Length:** 40 to 60 s. Repeat the middle beat once for each feature: a new angle, a new screen, three or four words.

**Look:** One light colour, taken from the brand. Everything else is black and warm white. Type weight 480 to 540.

**Sound:** Slow and deep. One low hit when the product stops. No busy percussion.

## If it comes out wrong

- Two light colours. It stops looking like a launch and starts looking like a game.
- The product in the middle and the words under it. Put them side by side.
- Showing the logo first. Show it on the last beat.

## Tested recipe

Change the words, colours, objects and screens to the product. Keep the timing and the light. It is the core of the film: repeat its middle beat until the film is long enough. Draw `pictures` first with `draw_picture`, or use the user's real screens and labels with the same ids. Then send `scenes`, `theme` and `audio` to `create_motion_graphics`.

```json
{"theme":{"colors":{"background":"#050406","surface":"#1b1719","ink":"#fff6ee","muted":"#b3a59c","accent":"#ff6a3d"},"type":{"display":{"font":"Geist","weight":520,"tracking":-0.045,"leading":1},"body":{"font":"Geist","weight":440}},"motion":{"ease":"expo-out","duration":0.8,"motionBlur":1}},
"audio":{"music":{"mood":"cinematic","bpm":96,"key":"D"}},
"pictures":[{"id":"day","width":900,"height":1950,"role":"screenshot","description":"Example screen, drawn","background":{"type":"linear","angle":180,"stops":[["#2a1712",0],["#0d0b0d",0.45],["#0b0a0c",1]]},"layers":[
  {"id":"d","type":"text","role":"display","text":"Thursday","x":70,"y":210,"size":128,"color":"#fff6ee"},
  {"id":"s","type":"text","role":"body","text":"Three things today","x":74,"y":356,"size":48,"color":"#cbb9ae"},
  {"id":"c1","type":"shape","kind":"rect","x":56,"y":500,"w":788,"h":300,"radius":56,"fill":{"type":"linear","angle":120,"stops":[["#ff8a4c",0],["#ff5a36",1]]}},
  {"id":"t1","type":"text","role":"display","text":"Design review","x":110,"y":568,"size":70,"color":"#1c0b05"},
  {"id":"u1","type":"text","role":"body","text":"10:00, with the whole team","x":112,"y":672,"size":44,"color":"#3a1409"},
  {"id":"c2","type":"shape","kind":"rect","x":56,"y":832,"w":788,"h":260,"radius":56,"fill":"#201b1d"},
  {"id":"t2","type":"text","role":"display","text":"Send the plan","x":110,"y":888,"size":62,"color":"#fff6ee"},
  {"id":"u2","type":"text","role":"body","text":"Before lunch","x":112,"y":980,"size":42,"color":"#b3a59c"},
  {"id":"c3","type":"shape","kind":"rect","x":56,"y":1124,"w":788,"h":260,"radius":56,"fill":"#201b1d"},
  {"id":"t3","type":"text","role":"display","text":"Walk, no phone","x":110,"y":1180,"size":62,"color":"#fff6ee"},
  {"id":"u3","type":"text","role":"body","text":"Half an hour","x":112,"y":1272,"size":42,"color":"#b3a59c"},
  {"id":"b","type":"shape","kind":"ellipse","x":450,"y":1680,"w":180,"h":180,"anchor":"c","fill":"#fff6ee"},
  {"id":"p","type":"icon","name":"plus","x":450,"y":1680,"anchor":"c","size":92,"color":"#1c0b05","strokeWidth":2.4}]}],
"scenes":[
{"id":"line", "voiceover": { "text": "One quiet place for it all.", "offset": 0.1 },"title":"One line","purpose":"A promise in the dark, before anything is shown","duration":2.1,"background":"#050406","camera":{"scale":[[0,1],["end",1.07,"linear"]]},"layers":[
  {"id":"glow","type":"shader","x":0,"y":0,"w":1920,"h":1080,"preset":"horizon","depth":0,"colors":["#ffe3cf","#ff7a3d","#7a1f12","#050406"],"params":[0.5,[[0,1.02],["end",0.8,"smooth"]],1.1,0.5]},
  {"id":"say","type":"text","role":"display","text":"Your whole day.\nOne quiet place.","x":"50%","y":440,"anchor":"c","align":"center","size":150,"split":"chars","enter":{"type":"light","color":"#ff9a5c","duration":0.6,"stagger":0.022}}],
 "sfx":[{"at":0.2,"type":"swell","gain":-12}],"energy":0.25},
{"id":"rise", "voiceover": { "text": "Nothing to chase, and nothing to miss.", "offset": 0.4 },"title":"It rises","purpose":"The product comes up into the light","duration":3.4,"background":"#050406","transition":{"type":"fly","duration":0.7},"layers":[
  {"id":"back","type":"shader","x":0,"y":0,"w":1920,"h":1080,"preset":"horizon","depth":0,"colors":["#ffd9bd","#ff6a3d","#6e1c14","#050406"],"params":[0.68,[[0,0.86],["end",0.74,"smooth"]],1.0,0.55]},
  {"id":"set","type":"three","x":0,"y":0,"w":1920,"h":1080,"look":"noir","camera":{"fov":30,"position":[[0,[-0.6,1.2,8.2]],["end",[0.5,1.5,6.1],"smooth"]],"lookAt":[[0,[-0.35,1.5,0]],["end",[-0.45,1.62,0],"smooth"]]},"lights":{"key":1.6,"keyFrom":[-5,5,6],"rim":6,"rimFrom":[5,2,-5],"rimColor":"#ff8a4c","environment":1.2,"room":"#1a0d09"},"stage":false,"objects":[
    {"id":"phone","model":"phone","material":{"type":"gloss","color":"#1a1718","texture":"day"},"accent":"#ff6a3d","position":[[0,[1.45,-3.2,0]],[1.3,[1.45,0.05,0],"expo-out"],["end",[1.45,0.14,0],"smooth"]],"rotation":[[0,[-26,-62,8]],[1.5,[-3,-26,3],"expo-out"],["end",[-2,-14,2],"linear"]]},
    {"id":"dust","geometry":"sphere","size":[0.012],"material":{"type":"flat","color":"#ffb48a","emissive":"#ffb48a","glow":2},"position":[[0,[0,1.4,-2.6]]],"scatter":{"count":80,"area":[5.6,3,1.6],"drift":[0.05,0.14,0],"sizes":[0.4,1.6]}}]},
  {"id":"w1","type":"text","role":"display","text":"Nothing\nto chase.","x":150,"y":"50%","anchor":"l","size":168,"at":0.7,"split":"lines","enter":{"type":"mask-rise","duration":0.8,"stagger":0.1},"fill":{"type":"linear","angle":180,"stops":[["#ffffff",0],["#ffc9ac",1]]}}],
 "sfx":[{"at":0.35,"type":"whoosh-soft","gain":-9},{"at":1.0,"type":"sub-drop","gain":-9}],"energy":0.6},
{"id":"end", "voiceover": { "text": "Start today.", "offset": 0.2 },"title":"The invitation","purpose":"One button, one next step","duration":1.7,"background":"#050406","transition":{"type":"blur","duration":0.4},"layers":[
  {"id":"g2","type":"shader","x":0,"y":0,"w":1920,"h":1080,"preset":"horizon","depth":0,"colors":["#fff0e4","#ff7a3d","#7a1f12","#050406"],"params":[0.5,[[0,0.72],["end",0.64,"smooth"]],1.2,0.6]},
  {"id":"pill","type":"shape","kind":"rect","x":"50%","y":"46%","anchor":"c","w":620,"h":170,"radius":85,"fill":"#fff6ee","glow":{"colors":["#ff7a3d"],"blur":110,"y":30,"opacity":0.8},"keys":{"w":[[0,170],[0.7,620,"expo-out"]],"scale":[[0,0.4],[0.5,1,"expo-out"]]}},
  {"id":"go","type":"text","role":"display","text":"Start today","x":"50%","y":"46%","anchor":"c","size":76,"color":"#1c0b05","at":0.35,"enter":{"type":"blur","duration":0.5}}],
 "sfx":[{"at":0.15,"type":"shimmer","gain":-14}],"energy":0.45}]}
```

Back to [all formats](README.md)

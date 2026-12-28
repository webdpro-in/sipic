---
name: Event countdown
kind: Social
about: Three, two, one, then the date.
say: A countdown teaser for our opening night
---
# Event countdown

**Use it for:** Openings, launches, concerts, webinars.

**How to recognise it:** Numbers on the beat, neon, a mirror floor, then the date in plain large words.

## The beats

| When | What we see | How it moves |
|---|---|---|
| beat 1, 2, 3 | One number each | The camera changes side on every beat |
| last 2.3 s | What, and when | Stays long enough to read twice |

**Length:** 40 to 60 s. Count down first, then who, what, where, and end on the date again.

**Look:** Two neon colours on black. A floor that reflects doubles everything for free.

**Sound:** 120 beats a minute, so one number lasts exactly two beats. A rise before the date.

## If it comes out wrong

- Numbers that drift off the beat.
- The date on screen for less than two seconds.
- A missing time zone when people join online.

## Tested recipe

Change the words, colours, objects and screens to the product. Keep the timing and the light. It is the core of the film: repeat its middle beat until the film is long enough. Then send `scenes`, `theme` and `audio` to `create_motion_graphics`.

```json
{"theme":{"colors":{"background":"#07060f","surface":"#17142e","ink":"#f6f3ff","muted":"#a9a2d6","accent":"#ff3df0"},"type":{"display":{"font":"Syne","weight":800,"tracking":-0.05,"leading":0.9},"body":{"font":"Space Grotesk","weight":500}},"motion":{"ease":"expo-out","duration":0.45,"motionBlur":1}},
"audio":{"music":{"mood":"driving","bpm":120,"key":"A"}},
"scenes":[
{"id":"count","title":"Three, two, one","purpose":"The beat is the message","duration":3,"background":"#07060f","layers":[
  {"id":"room","type":"three","x":0,"y":0,"w":1920,"h":1080,"look":"neon","camera":{"fov":34,"position":[[0,[2.4,1.2,8.6]],[0.98,[1.6,1.3,6.9],"expo-out"],[1,[-2.8,1.9,8.2],"hold"],[1.98,[-1.6,1.6,6.8],"expo-out"],[2,[0,0.7,8.8],"hold"],["end",[0,1.4,5.4],"ease-in"]],"lookAt":[[0,[0,1.65,0]]]},"stage":{"color":"#0a0820","floor":0,"mirror":0.75,"mirrorBlur":0.25,"back":-9},"render":{"bloom":1.1},"objects":[
    {"id":"n3a","geometry":"tube","points":[[-0.8,2.75],[-0.45,3.12],[0.15,3.2],[0.72,2.85],[0.7,2.2],[0.25,1.85],[-0.15,1.8]],"size":[0.11],"material":{"type":"flat","color":"#ffc9fa","emissive":"#ff62f2","glow":2.6},"position":[[0,[0,0.1,0]]],"scale":[[0,[1.25,1.25,1.25]],[0.35,[1,1,1],"expo-out"],[1,[0.001,0.001,0.001],"hold"]]},
    {"id":"n3b","geometry":"tube","points":[[-0.15,1.8],[0.45,1.72],[0.92,1.25],[0.8,0.62],[0.2,0.28],[-0.45,0.36],[-0.88,0.8]],"size":[0.11],"material":{"type":"flat","color":"#ffc9fa","emissive":"#ff62f2","glow":2.6},"position":[[0,[0,0.1,0]]],"scale":[[0,[1.25,1.25,1.25]],[0.35,[1,1,1],"expo-out"],[1,[0.001,0.001,0.001],"hold"]]},
    {"id":"n2a","geometry":"tube","points":[[-0.82,2.45],[-0.6,3],[0,3.2],[0.62,2.95],[0.75,2.35],[0.35,1.65],[-0.3,0.95],[-0.88,0.32]],"size":[0.11],"material":{"type":"flat","color":"#ffc9fa","emissive":"#ff62f2","glow":2.6},"position":[[0,[0,0.1,0]]],"scale":[[0,[0.001,0.001,0.001]],[1,[1.25,1.25,1.25],"hold"],[1.35,[1,1,1],"expo-out"],[2,[0.001,0.001,0.001],"hold"]]},
    {"id":"n2b","geometry":"tube","points":[[-0.88,0.32],[0.92,0.32]],"size":[0.11],"material":{"type":"flat","color":"#ffc9fa","emissive":"#ff62f2","glow":2.6},"position":[[0,[0,0.1,0]]],"scale":[[0,[0.001,0.001,0.001]],[1,[1.25,1.25,1.25],"hold"],[1.35,[1,1,1],"expo-out"],[2,[0.001,0.001,0.001],"hold"]]},
    {"id":"n1a","geometry":"tube","points":[[-0.62,2.55],[0.1,3.2]],"size":[0.11],"material":{"type":"flat","color":"#ffc9fa","emissive":"#ff62f2","glow":2.6},"position":[[0,[0,0.1,0]]],"scale":[[0,[0.001,0.001,0.001]],[2,[1.25,1.25,1.25],"hold"],[2.35,[1,1,1],"expo-out"]]},
    {"id":"n1b","geometry":"tube","points":[[0.1,3.2],[0.1,0.32]],"size":[0.11],"material":{"type":"flat","color":"#ffc9fa","emissive":"#ff62f2","glow":2.6},"position":[[0,[0,0.1,0]]],"scale":[[0,[0.001,0.001,0.001]],[2,[1.25,1.25,1.25],"hold"],[2.35,[1,1,1],"expo-out"]]},
    {"id":"r1","geometry":"torus","size":[2.15,0.035],"material":{"type":"flat","color":"#ff3df0","emissive":"#ff3df0","glow":3},"position":[[0,[0,1.9,-0.5]]],"rotation":[[0,[0,-30,0]],["end",[0,40,0],"smooth"]]},
    {"id":"r2","geometry":"torus","size":[2.6,0.025],"material":{"type":"flat","color":"#4d7bff","emissive":"#4d7bff","glow":3},"position":[[0,[0,1.9,-1.1]]],"rotation":[[0,[0,34,0]],["end",[0,-30,0],"smooth"]]},
    {"id":"bars","geometry":"capsule","size":[0.05,5],"material":{"type":"flat","color":"#7a4dff","emissive":"#7a4dff","glow":2},"position":[[0,[0,2.4,-6]]],"repeat":{"count":[16,1,1],"gap":[1.15,0,0]}}]}],
 "sfx":[{"at":0.03,"type":"impact","gain":-3},{"at":1,"type":"impact","gain":-3},{"at":2,"type":"impact","gain":-3},{"at":2.7,"type":"riser","gain":-8}],"energy":0.85},
{"id":"date", "voiceover": { "text": "Doors open Friday, at seven.", "offset": 0.2 },"title":"The date","purpose":"The only fact they need","duration":2.3,"background":"#07060f","transition":{"type":"zoom","duration":0.3},"layers":[
  {"id":"grid","type":"shader","x":0,"y":0,"w":1920,"h":1080,"preset":"mesh","depth":0,"colors":["#07060f","#3d1bb0","#ff3df0","#0a0820"],"speed":2,"intensity":0.8},
  {"id":"d","type":"text","role":"display","text":"Doors open","x":"50%","y":440,"anchor":"c","size":196,"split":"chars","enter":{"type":"rise","stagger":0.02}},
  {"id":"w","type":"text","role":"display","text":"Friday, 7 pm","x":"50%","y":670,"anchor":"c","size":112,"at":0.5,"enter":{"type":"track","duration":0.7}}],
 "sfx":[{"at":0.05,"type":"sub-drop","gain":-5},{"at":0.55,"type":"shimmer","gain":-12}],"energy":1}]}
```

Back to [all formats](README.md)

---
name: Studio product
kind: Product
about: A bottle, warm light, soft shadows.
say: A product film for my face serum, warm and expensive
---
# Studio product

**Use it for:** Beauty, perfume, food in jars, candles, anything people hold.

**How to recognise it:** One backdrop colour, a plinth, soft side light, petals or leaves, an elegant serif.

## The beats

| When | What we see | How it moves |
|---|---|---|
| 0 to 2 s | Very close: cap, neck, light in the glass | The camera slides, the object hardly turns |
| 2 to 5.5 s | The whole object and one line | Slow turn towards the viewer |

**Length:** 40 to 60 s. Add beats for what is inside, how it feels, how it is used and who it is for.

**Look:** The backdrop is a lighter version of the product colour. Lens blur in the close shot, none in the wide one.

**Sound:** Warm and slow. One shimmer on the first bright edge.

## If it comes out wrong

- A label that sinks into the glass. Put it just in front of the surface and turn both together.
- Too many petals. If one crosses the product, take it out.
- Pure white light. Warm it a little.

## Tested recipe

Change the words, colours, objects and screens to the product. Keep the timing and the light. It is the core of the film: repeat its middle beat until the film is long enough. Draw `pictures` first with `draw_picture`, or use the user's real screens and labels with the same ids. Then send `scenes`, `theme` and `audio` to `create_motion_graphics`.

```json
{"theme":{"colors":{"background":"#d9bd92","surface":"#fff6e6","ink":"#3a2413","muted":"#7d5f3f","accent":"#c9762b"},"type":{"display":{"font":"Instrument Serif","weight":400,"tracking":-0.025,"leading":0.95},"body":{"font":"Geist","weight":440}},"motion":{"ease":"glide","duration":1}},
"audio":{"music":{"mood":"warm","bpm":84,"key":"F"}},
"pictures":[{"id":"label","width":800,"height":900,"background":"transparent","layers":[
  {"id":"a","type":"text","role":"display","text":"Dew","x":"50%","y":330,"anchor":"c","size":300,"color":"#fff6e6"},
  {"id":"b","type":"text","role":"body","text":"Morning serum","x":"50%","y":560,"anchor":"c","size":70,"color":"#fff6e6"},
  {"id":"c","type":"shape","kind":"rect","x":"50%","y":680,"anchor":"c","w":90,"h":6,"fill":"#fff6e6"}]}],
"scenes":[
{"id":"close", "voiceover": { "text": "Good mornings", "offset": 0.7 },"title":"Close","purpose":"The glass before the bottle","duration":2.2,"layers":[
  {"id":"set","type":"three","x":0,"y":0,"w":1920,"h":1080,"look":"gold","render":{"exposure":1.12},"camera":{"fov":26,"position":[[0,[1.7,3.3,3.3]],["end",[-0.5,2.9,3.6],"smooth"]],"lookAt":[[0,[0.05,2.6,0]],["end",[0,2.35,0],"smooth"]],"focus":[[0,[0.1,2.7,0.4]]],"aperture":1.6},"lights":{"key":2.6,"keyFrom":[-5,6,4],"rim":2.6,"rimFrom":[5,4,-4],"rimColor":"#ffe1b0"},"stage":{"color":"#cfa978","floor":0},"objects":[
    {"id":"stone","model":"podium","material":{"type":"clay","color":"#ead6b6","grain":"speckle","bump":0.5},"position":[[0,[0,0,0]]]},
    {"id":"serum","model":"dropper","material":{"type":"glass","color":"#f3b862"},"accent":"#c79a5a","position":[[0,[0,1,0]]],"rotation":[[0,[0,-50,0]],["end",[0,-20,0],"smooth"]]},
    {"id":"petals","model":"petal","material":{"type":"skin","color":"#ffdccf"},"position":[[0,[0,3,0]]],"scatter":{"count":9,"area":[2.6,1.8,1.6],"drift":[0.05,-0.35,0.05],"spin":40,"hollow":0.9}}]}],
 "sfx":[{"at":0.3,"type":"shimmer","gain":-14}],"energy":0.3},
{"id":"whole", "voiceover": { "text": "start with something bright.", "offset": 0.2 },"title":"The bottle","purpose":"The product, whole, in the best light of the day","duration":3.4,"transition":{"type":"fade","duration":0.5},"layers":[
  {"id":"set2","type":"three","x":0,"y":0,"w":1920,"h":1080,"look":"gold","render":{"exposure":1.12},"camera":{"fov":28,"position":[[0,[-2.2,2.6,10.4]],["end",[0.4,2.3,9.2],"smooth"]],"lookAt":[[0,[-0.9,1.95,0]],["end",[-1.05,2,0],"smooth"]]},"lights":{"key":2.7,"keyFrom":[-6,6,4],"softness":0.4,"rim":2.4,"rimFrom":[6,4,-4],"rimColor":"#ffe1b0"},"stage":{"color":"#cfa978","floor":0,"back":-5},"objects":[
    {"id":"stone2","model":"podium","material":{"type":"clay","color":"#ead6b6","grain":"speckle","bump":0.5},"position":[[0,[1.1,0,0]]]},
    {"id":"arch","geometry":"torus","size":[2.1,0.32],"material":{"type":"clay","color":"#c98d52","grain":"speckle","bump":0.4},"position":[[0,[1.1,1.1,-1.9]]]},
    {"id":"serum2","model":"dropper","material":{"type":"glass","color":"#f3b862"},"accent":"#c79a5a","position":[[0,[1.1,1,0]]],"rotation":[[0,[0,-14,0]],["end",[0,8,0],"linear"]]},
    {"id":"print","geometry":"panel","size":[0.74,0.83,0.01],"material":{"type":"plastic","color":"#ffffff","texture":"label","alpha":true},"shadow":false,"position":[[0,[0.963,1.62,0.55]],["end",[1.179,1.62,0.562],"linear"]],"rotation":[[0,[0,-14,0]],["end",[0,8,0],"linear"]]},
    {"id":"fruit","geometry":"sphere","size":[0.42],"material":{"type":"skin","color":"#e8823a"},"position":[[0,[2.65,0.42,1.2]]]},
    {"id":"fall","model":"petal","material":{"type":"skin","color":"#ffdccf"},"position":[[0,[0.6,2.4,0]]],"scatter":{"count":26,"area":[4.6,2.6,2],"drift":[0.05,-0.4,0],"spin":34,"hollow":1.3}}]},
  {"id":"name","type":"text","role":"display","text":"Morning,\nbottled.","x":150,"y":"50%","anchor":"l","size":210,"at":0.5,"split":"lines","enter":{"type":"mask-rise","duration":1.1,"stagger":0.14}}],
 "sfx":[{"at":0.5,"type":"swell","gain":-15}],"energy":0.5}]}
```

Back to [all formats](README.md)

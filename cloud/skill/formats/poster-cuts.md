---
name: Poster cuts
kind: Social
about: A new poster on every other beat, three colours.
say: A tall film for our camera that looks like a set of posters
---
# Poster cuts

**Use it for:** Products with one strong shape, drops, exhibitions, magazines, fashion. Good when there is a photo but no film.

**How to recognise it:** Black, paper and one red. One object in grey, one circle or block, huge words cut by the edge of the frame. A new layout every two seconds.

## The beats

| When | What we see | How it moves |
|---|---|---|
| 0 to 2 s | A red circle, the object in front, the first words | The object slides in from the side |
| 2 to 4 s | Black page, a detail so close it fills half the frame | Zoom through the last poster |
| 4 to 6 s | A word larger than the frame | The page pushes sideways |
| 6 to 8.5 s | All red, the whole product and its name | Everything stops |

**Length:** 40 to 60 s: a new poster every two seconds, about twenty. Keep three colours and one typeface through all of them.

**Look:** Three flat colours, no gradients. The object is grey with strong contrast and a little grain, so it looks printed.

**Sound:** A cut on every second beat. Shutter clicks, paper, one low hit on the red page.

## If it comes out wrong

- A fourth colour. Take it out.
- Two posters with the same layout. Move the block, the word and the object each time.
- The object in full colour. Set `render.saturation` to 0.

## Tested recipe

Change the words, colours, objects and screens to the product. Keep the timing and the light. It is the core of the film: repeat its middle beat until the film is long enough. Then send `scenes`, `theme`, `format` and `audio` to `create_motion_graphics`.

```json
{"format":{"width":1080,"height":1920,"fps":30},
"theme":{"colors":{"background":"#e8e2d6","surface":"#ffffff","ink":"#0c0c0c","muted":"#5b5750","accent":"#d8261c"},"type":{"display":{"font":"Inter Tight","weight":780,"tracking":-0.055,"leading":0.9},"body":{"font":"Inter Tight","weight":480,"tracking":-0.03},"mono":{"font":"Geist Mono","weight":500}},"motion":{"ease":"expo-out","duration":0.45,"motionBlur":1}},
"audio":{"music":{"mood":"minimal","bpm":120,"key":"A"}},
"scenes":[
{"id":"one","title":"Look","purpose":"Red circle, grey object, first words","duration":2,"background":"#e8e2d6","voiceover":{"text":"Look at one thing.","offset":0.1},"sfx":[{"at":0.02,"type":"click","gain":-8}],"energy":0.6,"layers":[
  {"id":"sun","type":"shape","kind":"ellipse","x":500,"y":760,"anchor":"c","w":860,"h":860,"fill":"#d8261c","at":0,"enter":{"type":"pop","duration":0.5}},
  {"id":"say","type":"text","role":"body","text":"Look at","x":180,"y":520,"size":96,"color":"#ffffff","at":0.15,"enter":{"type":"rise"}},
  {"id":"say2","type":"text","role":"display","text":"one thing","x":174,"y":614,"size":158,"color":"#ffffff","at":0.3,"enter":{"type":"rise"}},
  {"id":"obj","type":"three","x":0,"y":0,"w":1080,"h":1920,"look":"white","stage":false,"render":{"saturation":0,"contrast":1.35,"grain":0.05},"camera":{"fov":30,"position":[[0,[0,1.8,13]],["end",[0,1.7,12.4],"linear"]],"lookAt":[[0,[0,1.9,0]]]},"lights":{"key":3,"softness":0.25,"sky":0.9,"rim":2},"objects":[{"id":"cam","model":"camera","material":{"type":"satin","color":"#d9d9d9"},"accent":"#8a8a8a","position":[[0,[5,0,0]],[0.5,[0.1,0,0],"expo-out"]],"rotation":[[0,[0,60,0]],[0.6,[4,-28,0],"expo-out"],["end",[4,-20,0],"linear"]]}]},
  {"id":"foot","type":"text","role":"mono","text":"35 mm, one lens","x":100,"y":1740,"size":30,"at":0.5,"enter":{"type":"type"}},
  {"id":"frame","type":"shape","kind":"rect","x":70,"y":110,"w":940,"h":1700,"stroke":"#0c0c0c/28","strokeWidth":2,"at":0,"enter":{"type":"draw","duration":0.6}},
  {"id":"no","type":"text","role":"mono","text":"No. 1","x":100,"y":140,"size":30,"color":"#0c0c0c","at":0.15,"enter":{"type":"type"}},
  {"id":"cross","type":"icon","name":"plus","x":958,"y":154,"anchor":"c","size":44,"color":"#0c0c0c","at":0.2,"enter":{"type":"pop"},"keys":{"rotate":[[0.2,-90],[0.8,0,"expo-out"]]}}]},
{"id":"two","title":"Closer","purpose":"A detail that fills the page","duration":2,"background":"#0c0c0c","transition":{"type":"zoom","duration":0.3},"voiceover":{"text":"Then go closer.","offset":0.15},"sfx":[{"at":0.05,"type":"click","gain":-8}],"energy":0.7,"layers":[
  {"id":"macro","type":"three","x":0,"y":0,"w":1080,"h":1920,"look":"noir","stage":false,"render":{"saturation":0,"contrast":1.25,"grain":0.05},"camera":{"fov":30,"position":[[0,[1.2,1.3,5.6]],["end",[0.7,1.15,4.9],"smooth"]],"lookAt":[[0,[0.1,1.75,0.7]]],"aperture":0.6},"lights":{"key":1.4,"sky":0.25,"rim":4.6,"environment":1.5},"objects":[{"id":"cam","model":"camera","material":{"type":"satin","color":"#d9d9d9"},"accent":"#8a8a8a","rotation":[[0,[0,-18,0]],["end",[0,-6,0],"linear"]]}]},
  {"id":"frame","type":"shape","kind":"rect","x":70,"y":110,"w":940,"h":1700,"stroke":"#ffffff/28","strokeWidth":2,"at":0,"enter":{"type":"draw","duration":0.6}},
  {"id":"no","type":"text","role":"mono","text":"No. 2","x":100,"y":140,"size":30,"color":"#ffffff","at":0.15,"enter":{"type":"type"}},
  {"id":"cross","type":"icon","name":"plus","x":958,"y":154,"anchor":"c","size":44,"color":"#ffffff","at":0.2,"enter":{"type":"pop"},"keys":{"rotate":[[0.2,-90],[0.8,0,"expo-out"]]}},
  {"id":"dot","type":"shape","kind":"ellipse","x":850,"y":470,"anchor":"c","w":120,"h":120,"fill":"#d8261c","at":0.25,"enter":{"type":"pop"}},
  {"id":"say","type":"text","role":"body","text":"then go","x":130,"y":330,"size":96,"color":"#ffffff","at":0.15,"enter":{"type":"blur"}},
  {"id":"say2","type":"text","role":"display","text":"closer","x":122,"y":470,"size":230,"color":"#ffffff","at":0.32,"enter":{"type":"blur"}}]},
{"id":"three","title":"Wait","purpose":"A word larger than the frame","duration":2,"background":"#e8e2d6","transition":{"type":"push","duration":0.35,"direction":"left"},"voiceover":{"text":"Wait for it.","offset":0.2},"sfx":[{"at":0.12,"type":"slide","gain":-6}],"energy":0.55,"layers":[
  {"id":"block","type":"shape","kind":"rect","x":300,"y":260,"w":710,"h":860,"fill":"#d8261c","at":0.05,"enter":{"type":"wipe-up","duration":0.45}},
  {"id":"huge","type":"text","role":"display","text":"WAIT","x":-40,"y":1500,"anchor":"l","size":560,"at":0.15,"color":"#0c0c0c","decorative":true,"enter":{"type":"slide-left","distance":500},"keys":{"x":[[0,0],["end",-70,"linear"]]}},
  {"id":"obj","type":"three","x":0,"y":0,"w":1080,"h":1920,"look":"white","stage":false,"render":{"saturation":0,"contrast":1.35,"grain":0.05},"camera":{"fov":30,"position":[[0,[0,2.4,14]]],"lookAt":[[0,[0,0.75,0]]]},"lights":{"key":3,"softness":0.25,"sky":0.9,"rim":2},"objects":[{"id":"cam","model":"camera","material":{"type":"satin","color":"#d9d9d9"},"accent":"#8a8a8a","position":[[0,[0.35,0.95,0]],["end",[0.35,1.05,0],"smooth"]],"rotation":[[0,[24,30,-8]],["end",[20,-2,-6],"smooth"]]}]},
  {"id":"frame","type":"shape","kind":"rect","x":70,"y":110,"w":940,"h":1700,"stroke":"#0c0c0c/28","strokeWidth":2,"at":0,"enter":{"type":"draw","duration":0.6}},
  {"id":"no","type":"text","role":"mono","text":"No. 3","x":100,"y":140,"size":30,"color":"#0c0c0c","at":0.15,"enter":{"type":"type"}},
  {"id":"cross","type":"icon","name":"plus","x":958,"y":154,"anchor":"c","size":44,"color":"#0c0c0c","at":0.2,"enter":{"type":"pop"},"keys":{"rotate":[[0.2,-90],[0.8,0,"expo-out"]]}}]},
{"id":"four","title":"Name","purpose":"All red, the whole product, its name","duration":2.7,"background":"#d8261c","transition":{"type":"cut"},"voiceover":{"text":"Pebble. One lens. One button.","offset":0.3},"sfx":[{"at":0.02,"type":"impact","gain":-6}],"energy":0.9,"layers":[
  {"id":"hole","type":"shape","kind":"ellipse","x":540,"y":1010,"anchor":"c","w":900,"h":900,"fill":"#0c0c0c","at":0,"enter":{"type":"pop","duration":0.45}},
  {"id":"obj","type":"three","x":0,"y":0,"w":1080,"h":1920,"look":"noir","stage":false,"render":{"saturation":0,"contrast":1.2,"grain":0.05},"camera":{"fov":30,"position":[[0,[0,1.5,12.6]],["end",[0,1.4,11.8],"smooth"]],"lookAt":[[0,[0,0.85,0]]]},"lights":{"key":2,"sky":0.7,"rim":4,"environment":1.3},"objects":[{"id":"cam","model":"camera","material":{"type":"satin","color":"#d9d9d9"},"accent":"#8a8a8a","rotation":[[0,[0,-50,0]],["end",[0,-14,0],"expo-out"]]}]},
  {"id":"name","type":"text","role":"display","text":"Pebble","x":540,"y":380,"anchor":"c","size":270,"color":"#ffffff","at":0.1,"enter":{"type":"mask-rise"}},
  {"id":"last","type":"text","role":"body","text":"One lens. One button.","x":540,"y":1600,"anchor":"c","size":64,"color":"#ffffff","at":0.55,"enter":{"type":"rise"}},
  {"id":"frame","type":"shape","kind":"rect","x":70,"y":110,"w":940,"h":1700,"stroke":"#ffffff/28","strokeWidth":2,"at":0,"enter":{"type":"draw","duration":0.6}},
  {"id":"no","type":"text","role":"mono","text":"No. 4","x":100,"y":140,"size":30,"color":"#ffffff","at":0.15,"enter":{"type":"type"}},
  {"id":"cross","type":"icon","name":"plus","x":958,"y":154,"anchor":"c","size":44,"color":"#ffffff","at":0.2,"enter":{"type":"pop"},"keys":{"rotate":[[0.2,-90],[0.8,0,"expo-out"]]}}]}]}
```

Back to [all formats](README.md)

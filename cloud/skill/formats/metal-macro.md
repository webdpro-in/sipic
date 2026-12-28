---
name: Metal macro
kind: Product
about: Hardware in the dark, light along the edge.
say: A teaser for our new watch, dark and close
---
# Metal macro

**Use it for:** Watches, audio, cameras, tools, vehicles: things with edges.

**How to recognise it:** Black, thin bright lines, very close shots where you guess the object, then the whole of it.

## The beats

| When | What we see | How it moves |
|---|---|---|
| 0 to 2 s | A detail. Light travels along the edge | The lamp moves, not the object |
| on the hit | Cut to the whole object | Turns in fast, then almost stops |
| next 2.5 s | One line of words | Comes out of blur |

**Length:** 40 to 60 s. Six to ten details before the whole object, then one line for each thing it does.

**Look:** Metal with roughness 0.2 to 0.4. One small coloured part and no other colour.

**Sound:** Build up, silence for a quarter of a second, then one hit on the cut.

## If it comes out wrong

- White metal with no detail left. Lower the lamp until you see the grain.
- Showing everything in the first shot.
- Grey blacks. The room must be nearly black.

## Tested recipe

Change the words, colours, objects and screens to the product. Keep the timing and the light. It is the core of the film: repeat its middle beat until the film is long enough. Then send `scenes`, `theme` and `audio` to `create_motion_graphics`.

```json
{"theme":{"colors":{"background":"#040506","surface":"#14171b","ink":"#f2f5f8","muted":"#97a0ab","accent":"#ff5a36"},"type":{"display":{"font":"Geist","weight":480,"tracking":-0.05,"leading":0.95},"body":{"font":"Geist","weight":420}},"motion":{"ease":"glide","duration":0.9}},
"audio":{"music":{"mood":"cinematic","bpm":88,"key":"C"}},
"scenes":[
{"id":"edge","title":"Edge","purpose":"Material before shape","duration":2.2,"background":"#040506","layers":[
  {"id":"macro","type":"three","x":0,"y":0,"w":1920,"h":1080,"look":"noir","camera":{"fov":26,"position":[[0,[1.9,2.5,2.4]],["end",[1.2,2.9,2.7],"smooth"]],"lookAt":[[0,[0.75,2.3,0]],["end",[0.35,2.35,0],"smooth"]],"focus":[[0,[0.8,2.4,0.2]]],"aperture":1.5},"lights":{"key":0.7,"rim":3.4,"rimFrom":[4,5,-5],"environment":1.35,"spots":[{"position":[[0,[-3,4,3]],["end",[4,4,3],"smooth"]],"to":[[0,[0.4,2.2,0]]],"color":"#eaf1ff","power":46,"angle":30,"edge":1}]},"objects":[
    {"id":"w","model":"watch","material":{"type":"brushed","color":"#aeb4bd"},"accent":"#0e1013","position":[[0,[0,0.3,0]]],"rotation":[[0,[0,-28,0]],["end",[0,-12,0],"smooth"]]}]}],
 "sfx":[{"at":0.5,"type":"swell","gain":-10}],"energy":0.25},
{"id":"face", "voiceover": { "text": "Built once. Made for the long run.", "offset": 0.4 },"title":"The face","purpose":"Now the whole object, and one line","duration":3.2,"background":"#040506","transition":{"type":"cut"},"layers":[
  {"id":"beam","type":"shader","x":0,"y":0,"w":1920,"h":1080,"preset":"beam","depth":0,"colors":["#cfd8e6","#33404f","#040506"],"params":[0.7,0.32,1.1,-0.12],"opacity":0.5},
  {"id":"whole","type":"three","x":0,"y":0,"w":1920,"h":1080,"look":"noir","camera":{"fov":28,"position":[[0,[0.2,2.4,11]],["end",[-0.4,2.4,9.6],"smooth"]],"lookAt":[[0,[-1.1,2.25,0]]]},"lights":{"key":1.5,"keyFrom":[-5,6,6],"rim":5,"rimFrom":[5,4,-6],"environment":1.4,"spots":[{"position":[[0,[-5,5,5]],["end",[5,5,5],"smooth"]],"to":[[0,[1.1,2.2,0]]],"color":"#f4f7ff","power":70,"angle":26,"edge":1}]},"objects":[
    {"id":"w2","model":"watch","material":{"type":"brushed","color":"#aeb4bd"},"accent":"#0e1013","position":[[0,[1.1,0.15,0]]],"rotation":[[0,[-4,42,0]],[1.4,[-4,-16,0],"expo-out"],["end",[-4,-24,0],"linear"]]}]},
  {"id":"l","type":"text","role":"display","text":"Made for\nthe long run.","x":150,"y":"50%","anchor":"l","size":150,"at":0.6,"split":"lines","enter":{"type":"blur","duration":0.9,"stagger":0.14},"fill":{"type":"linear","angle":180,"stops":[["#ffffff",0],["#8e98a5",1]]}}],
 "sfx":[{"at":0,"type":"impact","gain":-6},{"at":0.7,"type":"whoosh-soft","gain":-14}],"energy":0.6}]}
```

Back to [all formats](README.md)

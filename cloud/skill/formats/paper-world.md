---
name: Paper world
kind: Story
about: Cut-paper layers with real shadows.
say: A gentle paper-cut story for our travel brand
---
# Paper world

**Use it for:** Travel, books, children, charities, seasons.

**How to recognise it:** Layers of cut paper with real shadows between them, slow, warm, made by hand.

## The beats

| When | What we see | How it moves |
|---|---|---|
| 0 to 1.2 s | The world, one layer behind the other | Layers slide at different speeds |
| 1.2 to 5.5 s | The small hero crosses it | Rocks from side to side, words above |

**Length:** 40 to 60 s. One world, five or six places in it, one small hero who visits them all.

**Look:** Four tones of one colour from far to near, and one warm hero. Speckled matte material and one clear lamp, so each layer throws a shadow.

**Sound:** Calm. Soft paper sounds.

## If it comes out wrong

- Shiny paper. Keep it matte.
- Layers touching each other. Leave a gap so the shadow shows.
- The hero in the same colour as the world.

## Tested recipe

Change the words, colours, objects and screens to the product. Keep the timing and the light. It is the core of the film: repeat its middle beat until the film is long enough. Then send `scenes`, `theme` and `audio` to `create_motion_graphics`.

```json
{"theme":{"colors":{"background":"#142a4d","surface":"#fdf1da","ink":"#fdf1da","muted":"#b7c7de","accent":"#ff7a52"},"type":{"display":{"font":"DM Serif Display","weight":400,"tracking":-0.015,"leading":1},"body":{"font":"DM Sans","weight":500}},"motion":{"ease":"glide","duration":0.9}},
"audio":{"music":{"mood":"calm","bpm":80,"key":"F"}},
"scenes":[
{"id":"sea", "voiceover": { "text": "Some places are worth the long way round.", "offset": 1.2 },"title":"The crossing","purpose":"A small boat, a big evening","duration":5.6,"background":"#142a4d","camera":{"scale":[[0,1.12],["end",1,"smooth"]]},"layers":[
  {"id":"set","type":"three","x":0,"y":0,"w":1920,"h":1080,"look":"clay","reach":7,"camera":{"fov":30,"position":[[0,[0.9,0.5,8.4]],["end",[-0.5,0.2,7.6],"smooth"]],"lookAt":[[0,[0,0.1,0]]]},"lights":{"key":3.4,"keyFrom":[-4,6,6],"softness":0.35,"sky":0.9,"environment":0.2},"stage":false,"objects":[
    {"id":"sky","geometry":"box","size":[14,9,0.05],"material":{"type":"clay","color":"#1d3d6e","grain":"speckle","bump":0.5},"position":[[0,[0,0,-2.2]]]},
    {"id":"ring3","geometry":"cylinder","size":[2.5,2.5,0.06],"material":{"type":"clay","color":"#2a5188","grain":"speckle","bump":0.5},"position":[[0,[1.5,0.3,-2]]],"rotation":[[0,[90,0,0]]]},
    {"id":"ring2","geometry":"cylinder","size":[1.9,1.9,0.06],"material":{"type":"clay","color":"#e2784f","grain":"speckle","bump":0.5},"position":[[0,[1.5,0.3,-1.85]]],"rotation":[[0,[90,0,0]]]},
    {"id":"sun","geometry":"cylinder","size":[1.25,1.25,0.06],"material":{"type":"clay","color":"#ffc56b","grain":"speckle","bump":0.5},"position":[[0,[1.5,-0.9,-1.7]],[2.2,[1.5,0.3,-1.7],"smooth"]],"rotation":[[0,[90,0,0]]]},
    {"id":"cl1","geometry":"extrude","size":[1.9,6,1],"d":"M8 40C-4 40 -4 22 10 22C12 6 36 4 42 18C52 8 72 12 72 26C86 24 88 40 76 40Z","material":{"type":"clay","color":"#fdf1da","grain":"speckle","bump":0.4},"position":[[0,[0.35,1.5,-1.4]],["end",[0.8,1.5,-1.4],"linear"]]},
    {"id":"cl2","geometry":"extrude","size":[1.3,6,1],"d":"M8 40C-4 40 -4 22 10 22C12 6 36 4 42 18C52 8 72 12 72 26C86 24 88 40 76 40Z","material":{"type":"clay","color":"#f6d9c2","grain":"speckle","bump":0.4},"position":[[0,[3.4,1.2,-1.2]],["end",[2.9,1.2,-1.2],"linear"]]},
    {"id":"wv1","geometry":"extrude","size":[12,8,1],"d":"M0 60V14C12 0 28 0 40 14C52 0 68 0 80 14C92 0 108 0 120 14C132 0 148 0 160 14C172 0 188 0 200 14C212 0 228 0 240 14V60Z","material":{"type":"clay","color":"#2f6d9e","grain":"speckle","bump":0.5},"position":[[0,[0,-1.75,-1]],["end",[0.5,-1.75,-1],"smooth"]]},
    {"id":"hull","geometry":"extrude","size":[1.7,14,2],"d":"M0 0H100L80 30H20Z","material":{"type":"clay","color":"#ff7a52","grain":"speckle","bump":0.4},"position":[[0,[-3.4,-0.86,-0.5]],["end",[0.2,-0.86,-0.5],"smooth"]],"rotation":[[0,[0,0,-5]],[1.1,[0,0,5],"smooth"],[2.2,[0,0,-5],"smooth"],[3.3,[0,0,5],"smooth"],[4.4,[0,0,-4],"smooth"],["end",[0,0,3],"smooth"]]},
    {"id":"sail","geometry":"extrude","size":[1.25,6,1],"d":"M50 0V90H0C10 60 30 30 50 0ZM56 14C76 40 90 64 96 90H56Z","material":{"type":"clay","color":"#fdf1da","grain":"speckle","bump":0.4},"position":[[0,[-3.36,0.05,-0.5]],["end",[0.24,0.05,-0.5],"smooth"]],"rotation":[[0,[0,0,-5]],[1.1,[0,0,5],"smooth"],[2.2,[0,0,-5],"smooth"],[3.3,[0,0,5],"smooth"],[4.4,[0,0,-4],"smooth"],["end",[0,0,3],"smooth"]]},
    {"id":"wv2","geometry":"extrude","size":[13,8,1],"d":"M0 60V14C12 0 28 0 40 14C52 0 68 0 80 14C92 0 108 0 120 14C132 0 148 0 160 14C172 0 188 0 200 14C212 0 228 0 240 14V60Z","material":{"type":"clay","color":"#22557f","grain":"speckle","bump":0.5},"position":[[0,[0.4,-2.35,0]],["end",[-0.4,-2.35,0],"smooth"]]},
    {"id":"wv3","geometry":"extrude","size":[14,8,1],"d":"M0 60V14C12 0 28 0 40 14C52 0 68 0 80 14C92 0 108 0 120 14C132 0 148 0 160 14C172 0 188 0 200 14C212 0 228 0 240 14V60Z","material":{"type":"clay","color":"#173f63","grain":"speckle","bump":0.5},"position":[[0,[-0.3,-2.75,0.7]],["end",[0.6,-2.75,0.7],"smooth"]]}]},
  {"id":"t","type":"text","role":"display","text":"Go the\nlong way.","x":130,"y":225,"anchor":"l","size":132,"at":1.2,"depth":0,"split":"lines","enter":{"type":"mask-rise","stagger":0.16}}],
 "sfx":[{"at":0.6,"type":"swell","gain":-15},{"at":1.4,"type":"slide","gain":-16}],"energy":0.35}]}
```

Back to [all formats](README.md)

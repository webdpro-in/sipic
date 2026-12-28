---
name: Interface tour
kind: App
about: The real screen, tilted in light, one press.
say: Show how my dashboard works in fifteen seconds
---
# Interface tour

**Use it for:** Software where the screen itself is the argument.

**How to recognise it:** A real screen, tilted in soft light, a pointer, a button that lifts off the page.

## The beats

| When | What we see | How it moves |
|---|---|---|
| 0 to 1.2 s | The screen settles from a steep tilt | Fast, then very slow |
| 1.2 to 3 s | One button lifts off, the pointer presses it | The press is the turning point |
| 3 to 5.5 s | The button grows into the result | One object, two scenes |

**Length:** 40 to 60 s. One press for each feature, five to eight of them. Never show a feature without a press.

**Look:** Pale background with two soft tints. The screen carries the brand colour.

**Sound:** Light and steady. A real click on the press.

## If it comes out wrong

- A flat screenshot in the middle of the frame. Tilt it, light its edge, let it glow underneath.
- The pointer wandering about.
- Text too small to read. Zoom in on the part that matters.

## Tested recipe

Change the words, colours, objects and screens to the product. Keep the timing and the light. It is the core of the film: repeat its middle beat until the film is long enough. Draw `pictures` first with `draw_picture`, or use the user's real screens and labels with the same ids. Then send `scenes`, `theme` and `audio` to `create_motion_graphics`.

```json
{"theme":{"colors":{"background":"#e9ecff","surface":"#ffffff","ink":"#14163a","muted":"#5c6088","accent":"#4b3bff"},"type":{"display":{"font":"Hanken Grotesk","weight":640,"tracking":-0.042,"leading":0.98},"body":{"font":"Hanken Grotesk","weight":520}},"motion":{"ease":"expo-out","duration":0.7}},
"audio":{"music":{"mood":"confident","bpm":110,"key":"A"}},
"pictures":[{"id":"board","width":2000,"height":1250,"role":"screenshot","description":"Example screen, drawn","background":"#ffffff","layers":[
  {"id":"side","type":"shape","kind":"rect","x":0,"y":0,"w":380,"h":1250,"fill":"#f4f5ff"},
  {"id":"dot","type":"shape","kind":"ellipse","x":60,"y":60,"w":70,"h":70,"fill":"#4b3bff"},
  {"id":"n1","type":"shape","kind":"rect","x":36,"y":200,"w":308,"h":88,"radius":24,"fill":"#e2e0ff"},
  {"id":"m1","type":"text","role":"body","text":"Invoices","x":72,"y":222,"size":38,"color":"#14163a"},
  {"id":"m2","type":"text","role":"body","text":"Customers","x":72,"y":332,"size":38,"color":"#5c6088"},
  {"id":"m3","type":"text","role":"body","text":"Reports","x":72,"y":442,"size":38,"color":"#5c6088"},
  {"id":"h","type":"text","role":"display","text":"Invoices","x":450,"y":70,"size":92,"color":"#14163a"},
  {"id":"p","type":"shape","kind":"rect","x":450,"y":230,"w":1480,"h":430,"radius":36,"fill":{"type":"linear","angle":110,"stops":[["#4b3bff",0],["#8d7bff",1]]}},
  {"id":"pt","type":"text","role":"body","text":"Paid this month","x":510,"y":280,"size":40,"color":"#ffffff"},
  {"id":"ch","type":"chart","kind":"area","x":510,"y":370,"w":1360,"h":250,"color":"#ffffff","strokeWidth":8,"smooth":true,"illustrative":true,"labels":false,"data":[{"label":"a","value":3},{"label":"b","value":5},{"label":"c","value":4},{"label":"d","value":7},{"label":"e","value":6},{"label":"f","value":9},{"label":"g","value":12}]},
  {"id":"r1","type":"shape","kind":"rect","x":450,"y":710,"w":1480,"h":130,"radius":28,"fill":"#f4f5ff"},{"id":"x1","type":"text","role":"body","text":"Studio lights","x":500,"y":748,"size":42,"color":"#14163a"},{"id":"g1","type":"shape","kind":"rect","x":1690,"y":740,"w":190,"h":70,"radius":35,"fill":"#cdf3dc"},{"id":"s1","type":"text","role":"body","text":"Paid","x":1785,"y":775,"anchor":"c","size":34,"color":"#0d5b34"},
  {"id":"r2","type":"shape","kind":"rect","x":450,"y":866,"w":1480,"h":130,"radius":28,"fill":"#f4f5ff"},{"id":"x2","type":"text","role":"body","text":"Camera hire","x":500,"y":904,"size":42,"color":"#14163a"},{"id":"g2","type":"shape","kind":"rect","x":1690,"y":896,"w":190,"h":70,"radius":35,"fill":"#ffe2b8"},{"id":"s2","type":"text","role":"body","text":"Draft","x":1785,"y":931,"anchor":"c","size":34,"color":"#6b3d00"},
  {"id":"r3","type":"shape","kind":"rect","x":450,"y":1022,"w":1480,"h":130,"radius":28,"fill":"#f4f5ff"},{"id":"x3","type":"text","role":"body","text":"Room, two days","x":500,"y":1060,"size":42,"color":"#14163a"},{"id":"g3","type":"shape","kind":"rect","x":1690,"y":1052,"w":190,"h":70,"radius":35,"fill":"#cdf3dc"},{"id":"s3","type":"text","role":"body","text":"Paid","x":1785,"y":1087,"anchor":"c","size":34,"color":"#0d5b34"}]}],
"scenes":[
{"id":"tour", "voiceover": { "text": "Write it, check it, press send.", "offset": 0.3 },"title":"The screen","purpose":"The real product, held up to the light","duration":3.1,"background":{"type":"linear","angle":150,"stops":[["#f7f7ff",0],["#dfe2ff",0.6],["#ffd9ec",1]]},"camera":{"scale":[[0,1],["end",1.06,"linear"]]},"layers":[
  {"id":"screen","type":"image","asset":"board","x":1030,"y":560,"anchor":"c","w":1480,"h":925,"radius":40,"perspective":1700,"edge":{"colors":["#ffffff","#b9b0ff"],"width":3},"glow":{"colors":["#6a5bff","#ff9ed2"],"blur":130,"y":90,"opacity":0.55},"enter":{"type":"fade","duration":0.35},"keys":{"rotateX":[[0,48],[1.2,20,"expo-out"],["end",14,"linear"]],"rotateY":[[0,-34],[1.2,-20,"expo-out"],["end",-13,"linear"]],"rotate":[[0,10],[1.2,4,"expo-out"],["end",2,"linear"]],"y":[[0,300],[1.2,0,"expo-out"]],"scale":[[0,0.8],[1.2,1,"expo-out"]]}},
  {"id":"btn","type":"shape","kind":"rect","x":400,"y":890,"anchor":"c","w":520,"h":150,"radius":75,"fill":"#14163a","at":1.0,"glow":{"colors":["#14163a"],"blur":60,"y":40,"opacity":0.4},"keys":{"scale":[[1.0,0],[1.45,1,"spring-snappy"],[2.35,1],[2.45,0.93,"ease-out"],[2.7,1,"expo-out"]]}},
  {"id":"bt","type":"text","role":"display","text":"Send invoice","x":400,"y":890,"anchor":"c","size":64,"color":"#ffffff","at":1.2,"enter":{"type":"fade","duration":0.25}},
  {"id":"hand","type":"cursor","kind":"hand","x":490,"y":925,"size":110,"at":1.3,"clicks":[{"at":2.4}],"keys":{"x":[[1.3,900],[2.2,0,"glide"]],"y":[[1.3,380],[2.2,0,"glide"]]}}],
 "sfx":[{"at":0.35,"type":"whoosh-soft","gain":-10},{"at":1.15,"type":"pop","gain":-10},{"at":2.4,"type":"click","gain":-5}],"energy":0.5},
{"id":"sent", "voiceover": { "text": "And it is on its way.", "offset": 0.3 },"title":"Sent","purpose":"The press becomes the result","duration":2.4,"background":{"type":"linear","angle":150,"stops":[["#f7f7ff",0],["#dfe2ff",0.6],["#ffd9ec",1]]},"transition":{"type":"morph","duration":0.8,"carry":[{"from":"btn","to":"card"}]},"layers":[
  {"id":"card","type":"shape","kind":"rect","x":1390,"y":540,"anchor":"c","w":760,"h":760,"radius":70,"rotateY":-16,"rotateX":8,"fill":"#14163a","edge":{"colors":["#8d7bff","#ff9ed2"],"width":3},"glow":{"colors":["#6a5bff"],"blur":120,"y":70,"opacity":0.5},"keys":{"rotateY":[[0,0],["end",8,"smooth"]]}},
  {"id":"ring","type":"shape","kind":"ellipse","x":1390,"y":480,"anchor":"c","w":300,"h":300,"fill":"#5de39a","at":0.6,"enter":{"type":"scale","ease":"spring-snappy","duration":0.6}},
  {"id":"tick","type":"icon","name":"check","x":1390,"y":480,"anchor":"c","size":190,"color":"#14163a","strokeWidth":3,"at":0.8,"enter":{"type":"draw","duration":0.35}},
  {"id":"cap","type":"text","role":"body","text":"On its way","x":1390,"y":730,"anchor":"c","size":60,"color":"#ffffff","at":0.9,"enter":{"type":"rise","duration":0.5}},
  {"id":"say","type":"text","role":"display","text":"One press.\nIt's sent.","x":140,"y":"50%","anchor":"l","size":158,"at":0.45,"split":"words","enter":{"type":"blur","stagger":0.08}}],
 "sfx":[{"at":0.35,"type":"whoosh","gain":-10},{"at":0.85,"type":"chime","gain":-8}],"energy":0.7}]}
```

Back to [all formats](README.md)

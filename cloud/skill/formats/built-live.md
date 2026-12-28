---
name: Built live
kind: Product
about: Four cursors build your ad on the beat, then it plays.
say: A launch film for our speaker where the ad builds itself in front of you
---
# Built live

**Use it for:** Launches that should feel quick and clever, design tools, agencies, and any product with a strong single shot.

**How to recognise it:** A canvas on a dark dotted table. Cursors with name tags bring in the product, the colour, the words and the light, one on each bar. Then the canvas grows into the finished ad.

## The beats

| When | What we see | How it moves |
|---|---|---|
| 0 to 1.4 s | An empty canvas, the first cursor drops the product in | It lands on the beat |
| 1.4 to 5 s | Colour floods the canvas, the word types itself, the light goes on | One cursor for each change, blocks fill the timeline below |
| 5 to 5.8 s | The cursors let go, the canvas grows to the edges | The turn of the film |
| 5.8 to 8.5 s | The finished ad, with the product moving | Now it is a real film |

**Length:** 40 to 60 s. Build two or three ads for the same product, each faster than the last, then show them all together.

**Look:** Everything around the canvas is grey and small. Only the tags and the canvas have colour.

**Sound:** A click for every cursor, a pop, keys for the word, a switch for the light, a low hit when the canvas fills the frame.

## If it comes out wrong

- Two cursors change things at the same moment. The eye can follow one.
- The finished ad looks no better than the first step. Save the light and the movement for the end.
- Cursors that only fly around. Each one must cause something.

## Tested recipe

Change the words, colours, objects and screens to the product. Keep the timing and the light. It is the core of the film: repeat its middle beat until the film is long enough. Then send `scenes`, `theme` and `audio` to `create_motion_graphics`.

```json
{"theme":{"colors":{"background":"#0b0c0f","surface":"#15171c","ink":"#ffffff","muted":"#8b909c","accent":"#ff5a36"},"type":{"display":{"font":"Archivo","weight":860,"tracking":-0.05,"leading":0.9},"body":{"font":"Geist","weight":500},"mono":{"font":"Geist Mono","weight":500}},"motion":{"ease":"expo-out","duration":0.5}},
"audio":{"music":{"mood":"tech","bpm":120,"key":"F"}},
"scenes":[
{"id":"build","title":"Building it","purpose":"The viewer watches the ad come together","duration":8.6,"background":"#0b0c0f","voiceover":{"text":"Drop in the product. Give it a colour. Add one word. Turn on the light. And that is your ad.","offset":0.25},"sfx":[{"at":1,"type":"impact","gain":-9},{"at":1.52,"type":"slide","gain":-8},{"at":2.55,"type":"type","gain":-6},{"at":4.02,"type":"click","gain":-6},{"at":5.72,"type":"drop"}],"energy":0.8,"layers":[
  {"id":"dots","type":"shader","preset":"grid","x":0,"y":0,"w":1920,"h":1080,"colors":["#0b0c0f","#2a2e38"],"params":[44,1.4,0.5],"intensity":0.55,"speed":0.2},
  {"id":"canvas","type":"group","x":0,"y":0,"w":1920,"h":1080,"clip":{"shape":"rect","radius":30},"keys":{"scale":[[0,0.56],[0.4,0.6,"expo-out"],[5.1,0.61,"linear"],[5.75,1,"expo-in-out"]],"y":[[0,-20],[0.4,-56,"expo-out"],[5.1,-56],[5.75,0,"expo-in-out"]]},"enter":{"type":"scale","duration":0.4},"children":[{"id":"sheet","type":"shape","kind":"rect","x":0,"y":0,"w":1920,"h":1080,"fill":"#e9e9ea"},{"id":"flood","type":"shape","kind":"ellipse","x":1500,"y":900,"anchor":"c","w":4200,"h":4200,"fill":{"type":"radial","at":"50% 40%","stops":[["#ffb23e",0],["#ff6a2b",0.4],["#e2371a",1]]},"at":1.5,"keys":{"w":[[1.5,0],[2.15,4200,"expo-in-out"]],"h":[[1.5,0],[2.15,4200,"expo-in-out"]]}},{"id":"dim","type":"shape","kind":"rect","x":0,"y":0,"w":1920,"h":1080,"fill":{"type":"radial","at":"50% 45%","stops":[["#00000000",0],["#2a0602",0.95]]},"opacity":0.75,"at":4,"enter":{"type":"fade","duration":0.2}},{"id":"word","type":"text","role":"display","text":"BOOM","x":960,"y":460,"anchor":"c","size":570,"color":"#fff1e2","at":2.55,"split":"chars","enter":{"type":"rise","duration":0.45,"distance":300,"stagger":0.12},"decorative":true,"keys":{"scale":[[5.75,1],["end",1.06,"linear"]]}},{"id":"product","type":"three","x":0,"y":0,"w":1920,"h":1080,"look":"candy","stage":false,"camera":{"fov":28,"position":[[0,[0,2.1,9]],[5.1,[0,2.1,9]],["end",[0.7,2.5,7.9],"smooth"]],"lookAt":[[0,[0,1.25,0]],[5.1,[0,1.25,0]],["end",[0,1.15,0],"smooth"]]},"lights":{"key":1.7,"rim":1.4,"environment":0.85,"room":"#7a2410","spots":[{"position":[[0,[-3,5,3]]],"to":[[0,[0,1,0]]],"color":"#fff0d8","power":[[0,0],[4,0],[4.08,150,"linear"],[4.14,40,"linear"],[4.22,170,"linear"]],"angle":30,"edge":0.8,"size":0.4},{"position":[[0,[4,2.5,-3]]],"to":[[0,[0,1,0]]],"color":"#ffd23e","power":[[0,0],[4.2,0],[4.35,190,"expo-out"]],"angle":40,"edge":0.8,"shadow":false}]},"objects":[{"id":"orb","model":"speaker","material":{"type":"fabric","color":"#17181d"},"accent":"#ffd23e","position":[[0,[0,6.4,0]],[0.78,[0,6.4,0]],[1,[0,0,0],"ease-in"],[1.1,[0,0.22,0],"ease-out"],[1.22,[0,0,0],"ease-in"],[6,[0,0,0]],[6.12,[0,0.16,0],"ease-out"],[6.25,[0,0,0],"ease-in"],[6.5,[0,0,0]],[6.62,[0,0.16,0],"ease-out"],[6.75,[0,0,0],"ease-in"],[7,[0,0,0]],[7.12,[0,0.16,0],"ease-out"],[7.25,[0,0,0],"ease-in"]],"rotation":[[0,[0,-30,0]],[5.1,[0,-10,0],"linear"],["end",[0,60,0],"smooth"]],"scale":[[0,[1.15,1.15,1.15]]]}]},{"id":"buy","type":"text","role":"body","text":"Orb. One button. Whole room.","x":960,"y":985,"anchor":"c","size":58,"weight":620,"color":"#ffffff","at":6.1,"enter":{"type":"rise","duration":0.5}}]},
  {"id":"bar","type":"group","x":384,"y":872,"w":1152,"h":150,"at":0.2,"until":5.45,"enter":{"type":"rise","duration":0.5},"exit":{"type":"drop","duration":0.35},"children":[{"id":"track","type":"shape","kind":"rect","x":0,"y":0,"w":1152,"h":128,"radius":22,"fill":"#15171c"},{"id":"b0","type":"shape","kind":"rect","x":24,"y":26,"w":300,"h":76,"radius":14,"fill":"#ff5a36","at":0.98,"enter":{"type":"wipe-right","duration":0.4}},{"id":"n0","type":"text","role":"body","text":"Product","x":46,"y":64,"anchor":"l","size":29,"weight":640,"color":"#0b0c10","at":1.08,"enter":{"type":"fade","duration":0.2}},{"id":"b1","type":"shape","kind":"rect","x":336,"y":26,"w":240,"h":76,"radius":14,"fill":"#ffb23e","at":1.52,"enter":{"type":"wipe-right","duration":0.4}},{"id":"n1","type":"text","role":"body","text":"Colour","x":358,"y":64,"anchor":"l","size":29,"weight":640,"color":"#0b0c10","at":1.62,"enter":{"type":"fade","duration":0.2}},{"id":"b2","type":"shape","kind":"rect","x":588,"y":26,"w":250,"h":76,"radius":14,"fill":"#7ee0c0","at":2.55,"enter":{"type":"wipe-right","duration":0.4}},{"id":"n2","type":"text","role":"body","text":"Type","x":610,"y":64,"anchor":"l","size":29,"weight":640,"color":"#0b0c10","at":2.65,"enter":{"type":"fade","duration":0.2}},{"id":"b3","type":"shape","kind":"rect","x":850,"y":26,"w":276,"h":76,"radius":14,"fill":"#b69cff","at":4.02,"enter":{"type":"wipe-right","duration":0.4}},{"id":"n3","type":"text","role":"body","text":"Light","x":872,"y":64,"anchor":"l","size":29,"weight":640,"color":"#0b0c10","at":4.119999999999999,"enter":{"type":"fade","duration":0.2}},{"id":"needle","type":"shape","kind":"rect","x":24,"y":10,"w":4,"h":108,"radius":2,"fill":"#ffffff","keys":{"x":[[0.3,0],[5.1,1090,"linear"]]}}]},
  {"id":"t1","type":"group","x":960,"y":300,"w":320,"h":90,"at":0.35,"until":5.4,"enter":{"type":"fade","duration":0.15},"keys":{"x":[[0.35,560],[0.75,0,"expo-out"],[0.8,0],[1.5,-190,"expo-out"],[5,-230,"smooth"],[5.4,-1100,"ease-in"]],"y":[[0.35,-300],[0.75,-150,"expo-out"],[1,120,"ease-in"],[1.5,-30,"expo-out"],[5.4,-60]]},"children":[{"id":"t1c","type":"cursor","kind":"arrow","x":0,"y":0,"size":54,"color":"#ffffff","clicks":[{"at":1}]},{"id":"t1p","type":"shape","kind":"rect","x":38,"y":44,"w":165,"h":48,"radius":14,"fill":"#ff5a36"},{"id":"t1t","type":"text","role":"body","text":"Product","x":120.5,"y":68,"anchor":"c","size":29,"weight":640,"color":"#0b0c10","allowOverlap":true}]},
  {"id":"t2","type":"group","x":1284,"y":720,"w":320,"h":90,"at":1,"until":5.4,"enter":{"type":"fade","duration":0.15},"keys":{"x":[[1,420],[1.45,0,"expo-out"],[2.1,0],[2.6,220,"expo-out"],[5,240,"smooth"],[5.4,1000,"ease-in"]],"y":[[1,160],[1.45,0,"expo-out"],[2.6,-80,"expo-out"]]},"children":[{"id":"t2c","type":"cursor","kind":"arrow","x":0,"y":0,"size":54,"color":"#ffffff","clicks":[{"at":1.5}]},{"id":"t2p","type":"shape","kind":"rect","x":38,"y":44,"w":148,"h":48,"radius":14,"fill":"#ffb23e"},{"id":"t2t","type":"text","role":"body","text":"Colour","x":112,"y":68,"anchor":"c","size":29,"weight":640,"color":"#0b0c10","allowOverlap":true}]},
  {"id":"t3","type":"group","x":610,"y":250,"w":320,"h":90,"at":2,"until":5.4,"enter":{"type":"fade","duration":0.15},"keys":{"x":[[2,-420],[2.5,0,"expo-out"],[3.4,610,"smooth"],[3.9,700,"expo-out"],[5,720,"smooth"],[5.4,1200,"ease-in"]],"y":[[2,-160],[2.5,0,"expo-out"],[3.9,-70,"expo-out"],[5.4,-300,"ease-in"]]},"children":[{"id":"t3c","type":"cursor","kind":"arrow","x":0,"y":0,"size":54,"color":"#ffffff","clicks":[{"at":2.52}]},{"id":"t3p","type":"shape","kind":"rect","x":38,"y":44,"w":114,"h":48,"radius":14,"fill":"#7ee0c0"},{"id":"t3t","type":"text","role":"body","text":"Type","x":95,"y":68,"anchor":"c","size":29,"weight":640,"color":"#0b0c10","allowOverlap":true}]},
  {"id":"t4","type":"group","x":560,"y":560,"w":320,"h":90,"at":3.4,"until":5.4,"enter":{"type":"fade","duration":0.15},"keys":{"x":[[3.4,-420],[3.92,0,"expo-out"],[4.4,0],[4.9,-110,"expo-out"],[5.4,-900,"ease-in"]],"y":[[3.4,200],[3.92,0,"expo-out"]]},"children":[{"id":"t4c","type":"cursor","kind":"arrow","x":0,"y":0,"size":54,"color":"#ffffff","clicks":[{"at":4}]},{"id":"t4p","type":"shape","kind":"rect","x":38,"y":44,"w":131,"h":48,"radius":14,"fill":"#b69cff"},{"id":"t4t","type":"text","role":"body","text":"Light","x":103.5,"y":68,"anchor":"c","size":29,"weight":640,"color":"#0b0c10","allowOverlap":true}]}]}]}
```

Back to [all formats](README.md)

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
"pictures":[
{"id":"day","width":1170,"height":2535,"role":"screenshot","description":"Example screen, drawn","background":"#0b0909","layers":[
  {"id":"app","type":"ui","x":0,"y":0,"w":1170,"h":2535,"bezel":false,"radius":0,"shadow":false,"island":false,"accent":"#ff6a3d","onAccent":"#1c0b05","wash":38,"colors":{"bg":"#0b0909","card":"#1b1614","ink":"#fff6ee","sub":"#b3a59c","faint":"#7d706a","line":"#ffffff14"},"tabs":{"items":["sun","calendar","plus","list-checks","user"],"active":0,"big":2},"blocks":[{"kind":"head","large":true,"sub":"Three things today","title":"Thursday","actions":["search"]},{"kind":"week","first":9,"active":3,"done":[0,1,2]},{"kind":"tiles","cols":1,"items":[{"icon":"users","fill":{"type":"linear","angle":120,"stops":[["#ff9a5c",0],["#ff5a36",1]]},"ink":"#1c0b05","value":"Design review","label":"10:00, with the whole team","note":"in 20 min"}]},{"kind":"list","title":"Later","rows":[{"icon":"send","color":"#c9683f","title":"Send the plan","sub":"Before lunch","value":"11:30"},{"icon":"footprints","color":"#6d5a4f","title":"Walk, no phone","sub":"Half an hour","value":"17:00"}]},{"kind":"progress","label":"Your day","share":0.34,"value":"1 of 3"}]}]}],
"scenes":[
{"id":"line","voiceover":{"text":"One quiet place for it all.","offset":0.1},"title":"One line","purpose":"A promise in the dark, before anything is shown","duration":2.1,"background":"#050406","camera":{"scale":[[0,1],["end",1.07,"linear"]]},"sfx":[{"at":0.2,"type":"swell","gain":-12}],"energy":0.25,"layers":[
  {"id":"glow","type":"shader","x":0,"y":0,"w":1920,"h":1080,"preset":"horizon","depth":0,"colors":["#ffe3cf","#ff7a3d","#7a1f12","#050406"],"params":[0.5,[[0,1.02],["end",0.8,"smooth"]],1.1,0.5]},
  {"id":"say","type":"text","role":"display","text":"Your whole day.\nOne quiet place.","x":"50%","y":440,"anchor":"c","align":"center","size":150,"split":"chars","enter":{"type":"light","color":"#ff9a5c","duration":0.6,"stagger":0.022}}]},
{"id":"rise","voiceover":{"text":"Nothing to chase, and nothing to miss.","offset":0.4},"title":"It rises","purpose":"The product comes up into the light","duration":3.4,"background":"#050406","transition":{"type":"fly","duration":0.7},"sfx":[{"at":0.35,"type":"whoosh-soft","gain":-9},{"at":1,"type":"sub-drop","gain":-9}],"energy":0.6,"layers":[
  {"id":"back","type":"shader","x":0,"y":0,"w":1920,"h":1080,"preset":"horizon","depth":0,"colors":["#ffd9bd","#ff6a3d","#6e1c14","#050406"],"params":[0.68,[[0,0.86],["end",0.74,"smooth"]],1,0.55]},
  {"id":"set","type":"three","x":0,"y":0,"w":1920,"h":1080,"look":"noir","camera":{"fov":26,"position":[[0,[-0.9,1,8.2]],["end",[0.25,1.6,6.9],"smooth"]],"lookAt":[[0,[-0.2,1.5,0]],["end",[-0.3,1.55,0],"smooth"]]},"lights":{"key":1.6,"keyFrom":[-5,5,6],"rim":8,"rimFrom":[4,3,-4],"rimColor":"#ff8a4c","environment":1.35,"room":"#1a0d09"},"stage":false,"objects":[{"id":"phone","model":"phone","material":{"type":"gloss","color":"#1a1718","texture":"day"},"accent":"#ff6a3d","position":[[0,[1.2,-3.4,0]],[1.3,[1.2,0.02,0],"soft-land"],["end",[1.2,0.08,0],"smooth"]],"rotation":[[0,[-30,-70,10]],[1.5,[-6,-32,5],"soft-land"],["end",[-3,-20,3],"linear"]]},{"id":"dust","geometry":"sphere","size":[0.012],"material":{"type":"flat","color":"#ffb48a","emissive":"#ffb48a","glow":2},"position":[[0,[0,1.4,-2.6]]],"scatter":{"count":80,"area":[5.6,3,1.6],"drift":[0.05,0.14,0],"sizes":[0.4,1.6]}}]},
  {"id":"w1","type":"text","role":"display","text":"Nothing\nto chase.","x":150,"y":"50%","anchor":"l","size":168,"at":0.7,"split":"lines","enter":{"type":"mask-rise","duration":0.8,"stagger":0.1},"fill":{"type":"linear","angle":180,"stops":[["#ffffff",0],["#ffc9ac",1]]}}]},
{"id":"end","voiceover":{"text":"Start today.","offset":0.2},"title":"The invitation","purpose":"One button, one next step","duration":1.7,"background":"#050406","transition":{"type":"blur","duration":0.4},"sfx":[{"at":0.15,"type":"shimmer","gain":-14}],"energy":0.45,"layers":[
  {"id":"g2","type":"shader","x":0,"y":0,"w":1920,"h":1080,"preset":"horizon","depth":0,"colors":["#fff0e4","#ff7a3d","#7a1f12","#050406"],"params":[0.5,[[0,0.72],["end",0.64,"smooth"]],1.2,0.6]},
  {"id":"pill","type":"shape","kind":"rect","x":"50%","y":"46%","anchor":"c","w":620,"h":170,"radius":85,"fill":"#fff6ee","glow":{"colors":["#ff7a3d"],"blur":110,"y":30,"opacity":0.8},"keys":{"w":[[0,170],[0.7,620,"expo-out"]],"scale":[[0,0.4],[0.5,1,"expo-out"]]}},
  {"id":"go","type":"text","role":"display","text":"Start today","x":"50%","y":"46%","anchor":"c","size":76,"color":"#1c0b05","at":0.35,"enter":{"type":"blur","duration":0.5}}]}]}
```

Back to [all formats](README.md)

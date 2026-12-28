---
name: Product stage
kind: Product
about: Dust becomes the product, then it opens up.
say: A launch film for our running shoe that shows every layer
---
# Product stage

**Use it for:** A new physical product with something good inside: shoes, headphones, watches, speakers, cameras, phones.

**How to recognise it:** The product forms out of thousands of grains, changes colour on a white card, lands on a dark plinth in front of its own name, then comes apart in labelled layers.

## The beats

| When | What we see | How it moves |
|---|---|---|
| 0 to 3 s | Grains fly in and become the product | Fast at first, the last grains settle slowly |
| 3 to 6 s | A white card grows behind it, a hand picks a colour | The product changes colour on every press |
| 6 to 9.5 s | The card turns black and fills the frame, a plinth rises, the name stands behind the product | The turn of the film: half a breath of silence, then the low hit |
| 9.5 to 14 s | The product opens in layers, each with a name | One layer after the other, the labels follow |
| 14 to 17 s | It closes with a click, name and one line | Still |

**Length:** 40 to 60 s. Give every layer its own close shot, then show the product in use and in every colour before it closes.

**Look:** Pale and flat first, then black with one warm lamp above and a bright edge behind. The change is the show.

**Sound:** Air and grains, a press for every colour, silence, a low hit when it lands, a soft metal click for every layer.

## If it comes out wrong

- Labels for things the product does not have. Use the names from the product page.
- Everything comes apart at once and stays small. Move the camera back only as far as the top layer needs.
- A photo of the product is all you have. Put its cut-out on a `panel` with `material.alpha`, skip the dust and the layers, and keep the plinth, the light and the name behind.

## Tested recipe

Change the words, colours, objects and screens to the product. Keep the timing and the light. It is the core of the film: repeat its middle beat until the film is long enough. Then send `scenes`, `theme` and `audio` to `create_motion_graphics`.

```json
{"theme":{"colors":{"background":"#dfe5e3","surface":"#ffffff","ink":"#0f1214","muted":"#59636a","accent":"#e0452f"},"type":{"display":{"font":"Geist","weight":640,"tracking":-0.045,"leading":0.95},"body":{"font":"Geist","weight":460},"label":{"font":"Geist","weight":560}},"motion":{"ease":"glide","duration":0.7}},
"audio":{"music":{"mood":"tech","bpm":122,"key":"D"}},
"scenes":[
{"id":"dust","title":"Dust","purpose":"The product appears out of nothing","duration":3.1,"background":"#dfe5e3","voiceover":{"text":"It starts as dust.","offset":0.35},"sfx":[{"at":0.2,"type":"swell","gain":-12},{"at":2.2,"type":"shimmer","gain":-14}],"energy":0.25,"layers":[
  {"id":"grains","type":"three","x":0,"y":0,"w":1920,"h":1080,"look":"white","stage":false,"camera":{"fov":30,"position":[[0,[0,1.5,9.4]],["end",[0,1.45,8.3],"linear"]],"lookAt":[[0,[0,0.82,0]]]},"lights":{"key":2.5,"keyFrom":[-5,7,5],"softness":0.5,"sky":1.9,"rim":1,"environment":0.95,"ambient":0.1,"room":"#ffffff"},"objects":[{"id":"shoe","model":"shoe","material":{"type":"fabric","color":"#2f5bd8"},"accent":"#14161c","form":[[0,0.02],[2.3,1,"cubic-in-out"]],"dust":{"count":18000,"spread":[8,5,4]},"rotation":[[0,[0,-60,0]],[2.4,[0,-22,0],"expo-out"],["end",[0,-20,0],"linear"]]}]}]},
{"id":"colour","title":"Colour","purpose":"The viewer picks, the product answers","duration":3.4,"background":"#dfe5e3","voiceover":{"text":"Pick a colour. Any colour.","offset":0.3},"energy":0.45,"layers":[
  {"id":"card","type":"shape","kind":"rect","x":960,"y":540,"anchor":"c","w":980,"h":900,"radius":56,"fill":"#ffffff","shadow":"0 40px 120px #0f121426","keys":{"w":[[0,300],[0.55,980,"expo-out"]],"h":[[0,200],[0.55,900,"expo-out"]]},"enter":{"type":"fade","duration":0.12}},
  {"id":"night","type":"shape","kind":"rect","x":960,"y":540,"anchor":"c","w":980,"h":900,"radius":56,"fill":"#0a0b0e","at":2.72,"enter":{"type":"fade","duration":0.16},"keys":{"w":[[2.95,980],["end",2100,"expo-in"]],"h":[[2.95,900],["end",1300,"expo-in"]],"radius":[[2.95,56],["end",0,"expo-in"]]}},
  {"id":"mid","type":"three","x":0,"y":0,"w":1920,"h":1080,"look":"white","stage":false,"camera":{"fov":30,"position":[[0,[0,1.45,8.3]],["end",[0,1.45,8.9],"linear"]],"lookAt":[[0,[0,0.82,0]]]},"lights":{"key":2.5,"keyFrom":[-5,7,5],"softness":0.5,"sky":1.9,"rim":1,"environment":0.95,"ambient":0.1,"room":"#ffffff"},"objects":[{"id":"shoe","model":"shoe","material":{"type":"fabric","color":"#2f5bd8","recolor":[[1,"#1f7a55",0.18],[1.7,"#f2b134",0.18],[2.4,"#e0452f",0.18]]},"accent":"#14161c","rotation":[[0,[0,-20,0]],[1,[0,-20,0]],[1.35,[0,-12,0],"expo-out"],[1.7,[0,-12,0]],[2.05,[0,-24,0],"expo-out"],[2.4,[0,-24,0]],["end",[0,-16,0],"expo-out"]],"position":[[0,[0,0,0]],[1,[0,0,0]],[1.12,[0,0.16,0],"ease-out"],[1.3,[0,0,0],"ease-in"],[1.7,[0,0,0]],[1.82,[0,0.16,0],"ease-out"],[2,[0,0,0],"ease-in"],[2.4,[0,0,0]],[2.52,[0,0.16,0],"ease-out"],[2.7,[0,0,0],"ease-in"]]}]},
  {"id":"ask","type":"text","role":"display","text":"Pick your colour","x":960,"y":196,"anchor":"c","size":78,"at":0.4,"until":2.72,"enter":{"type":"blur","duration":0.5}},
  {"id":"dot1","type":"shape","kind":"ellipse","x":780,"y":884,"anchor":"c","w":58,"h":58,"fill":"#2f5bd8","at":0.35,"until":2.72,"enter":{"type":"pop"}},
  {"id":"dot2","type":"shape","kind":"ellipse","x":900,"y":884,"anchor":"c","w":58,"h":58,"fill":"#1f7a55","at":0.41,"until":2.72,"enter":{"type":"pop"}},
  {"id":"dot3","type":"shape","kind":"ellipse","x":1020,"y":884,"anchor":"c","w":58,"h":58,"fill":"#f2b134","at":0.47,"until":2.72,"enter":{"type":"pop"}},
  {"id":"dot4","type":"shape","kind":"ellipse","x":1140,"y":884,"anchor":"c","w":58,"h":58,"fill":"#e0452f","at":0.53,"until":2.72,"enter":{"type":"pop"}},
  {"id":"ring","type":"shape","kind":"ring","x":780,"y":884,"anchor":"c","w":86,"h":86,"stroke":"#0f1214","strokeWidth":4,"at":0.65,"until":2.72,"enter":{"type":"pop"},"keys":{"x":[[0.98,0],[1.12,120,"expo-out"],[1.68,120],[1.82,240,"expo-out"],[2.38,240],[2.52,360,"expo-out"]]}},
  {"id":"hand","type":"cursor","kind":"hand","x":900,"y":890,"size":62,"at":0.5,"until":2.8,"keys":{"x":[[0.5,420],[0.95,0,"expo-out"],[1.25,0],[1.62,120,"cubic-in-out"],[1.95,120],[2.32,240,"cubic-in-out"]],"y":[[0.5,160],[0.95,0,"expo-out"]]},"clicks":[{"at":1},{"at":1.7},{"at":2.4}]}]},
{"id":"stage","title":"The stage","purpose":"The product takes the stage in front of its own name","duration":3.5,"background":{"type":"radial","at":"50% 34%","stops":[["#1d1f26",0],["#0a0b0e",0.55],["#050506",1]]},"voiceover":{"text":"This is Rove.","offset":0.7},"sfx":[{"at":0.44,"type":"drop"}],"energy":0.95,"layers":[
  {"id":"name","type":"text","role":"display","text":"ROVE","x":960,"y":352,"anchor":"c","size":560,"weight":760,"tracking":-0.05,"at":0.42,"enter":{"type":"rise","duration":0.9,"distance":180},"fill":{"type":"linear","angle":180,"stops":[["#f4efe9",0],["#6d6a6c",0.75],["#2b2b30",1]]},"decorative":true,"keys":{"scale":[[0,1],["end",1.05,"linear"]]}},
  {"id":"set","type":"three","x":0,"y":0,"w":1920,"h":1080,"look":"noir","stage":false,"camera":{"fov":30,"position":[[0,[0,1.5,9.1]],[0.9,[0.2,1.55,7.4],"expo-out"],["end",[0.9,1.5,6.9],"linear"]],"lookAt":[[0,[0,0.82,0]],[0.9,[0,0.72,0],"expo-out"]]},"lights":{"key":1.1,"keyFrom":[-6,6,4],"keyColor":"#ffe7cf","softness":0.45,"sky":0.22,"rim":3.6,"rimFrom":[5,5,-5],"rimColor":"#ffd9c0","environment":1.05,"room":"#0b0c10","bounce":0,"ambient":0.02,"spots":[{"position":[[0,[-1.5,6,3.5]]],"to":[[0,[0,1,0]]],"color":"#fff0dc","power":110,"angle":24,"edge":0.9,"size":0.5}]},"objects":[{"id":"podium","geometry":"lathe","points":[[0,-6,0],[2.5,-6,0],[2.5,-0.07,0.07],[2.43,0,0.04],[0,0,0]],"material":{"type":"clay","color":"#5a5d66","roughness":0.6},"position":[[0,[0,-3.4,0]],[0.42,[0,0,0],"expo-out"]]},{"id":"shoe","model":"shoe","material":{"type":"fabric","color":"#e0452f"},"accent":"#14161c","position":[[0,[0,0.02,0]],[0.3,[0,0.3,0],"ease-out"],[0.46,[0,0.02,0],"ease-in"]],"rotation":[[0,[0,-16,0]],["end",[0,-34,0],"smooth"]]}]}]},
{"id":"layers","title":"Layers","purpose":"Nothing is hidden: every layer has a job","duration":5,"background":{"type":"radial","at":"50% 34%","stops":[["#1d1f26",0],["#0a0b0e",0.55],["#050506",1]]},"voiceover":{"text":"Grip. Foam. Cushion. And one piece of knit.","offset":0.75},"sfx":[{"at":0.2,"type":"glass","gain":-12},{"at":1.05,"type":"tap","gain":-10},{"at":1.6,"type":"tap","gain":-10},{"at":2.15,"type":"tap","gain":-10},{"at":2.7,"type":"tap","gain":-10},{"at":"end-0.08","type":"impact","gain":-10}],"energy":0.7,"layers":[
  {"id":"open","type":"three","x":0,"y":0,"w":1920,"h":1080,"look":"noir","stage":false,"camera":{"fov":30,"position":[[0,[0.9,1.5,6.9]],[1.1,[2.4,2.5,11.4],"cubic-in-out"],["end",[-0.6,2.5,10.6],"linear"]],"lookAt":[[0,[0,0.72,0]],[1.1,[0.7,1.65,0],"cubic-in-out"]]},"lights":{"key":1.1,"keyFrom":[-6,6,4],"keyColor":"#ffe7cf","softness":0.45,"sky":0.22,"rim":3.6,"rimFrom":[5,5,-5],"rimColor":"#ffd9c0","environment":1.05,"room":"#0b0c10","bounce":0,"ambient":0.02,"spots":[{"position":[[0,[-1.5,6,3.5]]],"to":[[0,[0,1,0]]],"color":"#fff0dc","power":110,"angle":24,"edge":0.9,"size":0.5}]},"labels":[{"text":"Grip","sub":"Rubber outsole","part":"sole","object":"shoe","point":[1.45,0,0.2],"at":1.05,"until":"end-0.55","length":150,"size":44,"color":"#ffffff"},{"text":"Foam","sub":"Soft on every step","part":"foam","object":"shoe","point":[1.45,0,0.2],"at":1.6,"until":"end-0.55","length":150,"size":44,"color":"#ffffff"},{"text":"Cushion","sub":"Lifts out to wash","part":"insole","object":"shoe","point":[1.45,0,0.2],"at":2.1500000000000004,"until":"end-0.55","length":150,"size":44,"color":"#ffffff"},{"text":"Knit upper","sub":"One piece, no seams","part":"upper","object":"shoe","point":[1.45,-0.1,0.2],"at":2.7,"until":"end-0.55","length":150,"size":44,"color":"#ffffff"}],"objects":[{"id":"podium","geometry":"lathe","points":[[0,-6,0],[2.5,-6,0],[2.5,-0.07,0.07],[2.43,0,0.04],[0,0,0]],"material":{"type":"clay","color":"#5a5d66","roughness":0.6},"position":[[0,[0,0,0]]]},{"id":"shoe","model":"shoe","material":{"type":"fabric","color":"#e0452f"},"accent":"#14161c","apart":[[0.15,0],[1.15,1,"expo-out"],["end-0.5",1.02,"linear"],["end-0.08",0,"expo-in"]],"position":[[0,[0,0.02,0]]],"rotation":[[0,[0,-34,0]],["end",[0,-14,0],"smooth"]]}]}]},
{"id":"close","title":"Rove","purpose":"The name and one line","duration":2.8,"background":{"type":"radial","at":"50% 34%","stops":[["#1d1f26",0],["#0a0b0e",0.55],["#050506",1]]},"voiceover":{"text":"Rove. Out now.","offset":0.35},"energy":0.5,"layers":[
  {"id":"rest","type":"three","x":0,"y":0,"w":1920,"h":1080,"look":"noir","stage":false,"camera":{"fov":30,"position":[[0,[-0.6,2.1,10.4]],["end",[0.3,2,8.9],"linear"]],"lookAt":[[0,[-1.55,0.75,0]]]},"lights":{"key":1.1,"keyFrom":[-6,6,4],"keyColor":"#ffe7cf","softness":0.45,"sky":0.22,"rim":3.6,"rimFrom":[5,5,-5],"rimColor":"#ffd9c0","environment":1.05,"room":"#0b0c10","bounce":0,"ambient":0.02,"spots":[{"position":[[0,[-1.5,6,3.5]]],"to":[[0,[0,1,0]]],"color":"#fff0dc","power":110,"angle":24,"edge":0.9,"size":0.5}]},"objects":[{"id":"podium","geometry":"lathe","points":[[0,-6,0],[2.5,-6,0],[2.5,-0.07,0.07],[2.43,0,0.04],[0,0,0]],"material":{"type":"clay","color":"#5a5d66","roughness":0.6},"position":[[0,[0,0,0]]]},{"id":"shoe","model":"shoe","material":{"type":"fabric","color":"#e0452f"},"accent":"#14161c","position":[[0,[0,0.02,0]]],"rotation":[[0,[0,-14,0]],["end",[0,-30,0],"smooth"]]}]},
  {"id":"word","type":"text","role":"display","text":"Rove","x":150,"y":480,"anchor":"l","size":250,"color":"#ffffff","at":0.25,"enter":{"type":"mask-rise","duration":0.8}},
  {"id":"line","type":"text","role":"body","text":"Four layers. Out now.","x":160,"y":650,"anchor":"l","size":48,"color":"#b9bcc4","at":0.65,"enter":{"type":"rise","duration":0.6}}]}]}
```

Back to [all formats](README.md)

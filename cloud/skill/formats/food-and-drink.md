---
name: Food and drink
kind: Product
about: Hard morning sun, a real cup, beans in the air.
say: A morning film for my coffee shop
---
# Food and drink

**Use it for:** Cafés, restaurants, snacks, drinks.

**How to recognise it:** Hard sun, long shadows, ingredients in the air, real cups and plates.

## The beats

| When | What we see | How it moves |
|---|---|---|
| 0 to 1.9 s | The ingredient falls | Camera comes down with it |
| 1.9 to 5 s | The finished thing lands | Cup touches the plate, words arrive |

**Length:** 40 to 60 s. One beat for each ingredient, one for how it is made, one for the finished thing.

**Look:** Backdrop in the colour of the food. Sun from the left, low.

**Sound:** Warm rhythm. Real sounds: beans, a cup on a plate.

## If it comes out wrong

- Soft light. Food needs a clear shadow.
- Food that looks like plastic. Use the user's photos when the food itself must look tasty.
- A plate with nothing touching it.

## Tested recipe

Change the words, colours, objects and screens to the product. Keep the timing and the light. It is the core of the film: repeat its middle beat until the film is long enough. Then send `scenes`, `theme` and `audio` to `create_motion_graphics`.

```json
{"theme":{"colors":{"background":"#f2c78d","surface":"#fff4e0","ink":"#33160a","muted":"#7a4a2c","accent":"#c4401c"},"type":{"display":{"font":"Fraunces","weight":620,"tracking":-0.035,"leading":0.96},"body":{"font":"Geist","weight":460}},"motion":{"ease":"expo-out","duration":0.8}},
"audio":{"music":{"mood":"warm","bpm":98,"key":"C"}},
"scenes":[
{"id":"pour", "voiceover": { "text": "Wait for it.", "offset": 0.5 },"title":"Beans","purpose":"The smell before the cup","duration":1.9,"background":"#f2c78d","layers":[
  {"id":"rain","type":"three","x":0,"y":0,"w":1920,"h":1080,"look":"sunlight","camera":{"fov":26,"position":[[0,[0,3.4,6.2]],["end",[0.5,2.4,5.4],"smooth"]],"lookAt":[[0,[0,1.5,0]],["end",[0,0.7,0],"smooth"]],"focus":[[0,[0,0.9,0.5]]],"aperture":1.2},"stage":{"color":"#efb978","floor":0},"objects":[
    {"id":"beans","model":"bean","material":{"type":"gloss","color":"#5a2a12"},"position":[[0,[0,4.4,0]],["end",[0,1.6,0],"ease-in"]],"scatter":{"count":46,"area":[2.8,1.9,1.5],"spin":190,"sizes":[0.8,1.3]}},
    {"id":"cup0","model":"mug","material":{"type":"ceramic","color":"#c4401c"},"accent":"#1c0903","position":[[0,[0,0,0]]],"rotation":[[0,[0,-30,0]]],"scale":[[0,[1.4,1.4,1.4]]]}]}],
 "sfx":[{"at":0.6,"type":"slide","gain":-9},{"at":1.4,"type":"tick","gain":-9}],"energy":0.4},
{"id":"cup", "voiceover": { "text": "The best one is always the first.", "offset": 0.5 },"title":"The cup","purpose":"Warm, whole, ready","duration":3.3,"background":"#f2c78d","transition":{"type":"whip","direction":"down","duration":0.35},"layers":[
  {"id":"table","type":"three","x":0,"y":0,"w":1920,"h":1080,"look":"sunlight","camera":{"fov":28,"position":[[0,[2.6,3,7.4]],["end",[0.9,2.4,7.2],"smooth"]],"lookAt":[[0,[-0.5,0.95,0]],["end",[-0.6,0.95,0],"smooth"]]},"stage":{"color":"#efb978","floor":0,"back":-4,"curve":1.2},"objects":[
    {"id":"plate","geometry":"lathe","points":[[0,0,0],[0.8,0,0.05],[1.35,0.14,0.05],[1.32,0.18,0.03],[0.8,0.07,0.05],[0,0.06,0]],"material":{"type":"ceramic","color":"#fff4e0"},"position":[[0,[1.05,0,0]]]},
    {"id":"cup1","model":"mug","material":{"type":"ceramic","color":"#c4401c"},"accent":"#1c0903","position":[[0,[1.05,2.4,0]],[0.45,[1.05,0.07,0],"ease-in"],[0.58,[1.05,0.2,0],"ease-out"],[0.7,[1.05,0.07,0],"ease-in"]],"rotation":[[0,[0,20,10]],[0.45,[0,-10,0],"ease-in"],["end",[0,-34,0],"smooth"]],"scale":[[0,[1.45,1.45,1.45]]]},
    {"id":"loose","model":"bean","material":{"type":"gloss","color":"#5a2a12"},"position":[[0,[1.2,0.13,1.2]]],"scatter":{"count":13,"area":[1.9,0.01,0.55],"sizes":[0.9,1.2],"seed":3}},
    {"id":"bag","model":"package","material":{"type":"clay","color":"#33160a"},"accent":"#f2c78d","position":[[0,[2.75,0,-1.3]]],"rotation":[[0,[0,-24,0]]]}]},
  {"id":"t","type":"text","role":"display","text":"First cup.\n*Best* cup.","x":140,"y":"47%","anchor":"l","size":196,"at":0.45,"split":"lines","enter":{"type":"mask-rise","stagger":0.16},"emphasis":{"color":"#a52f10","italic":true}}],
 "sfx":[{"at":0.1,"type":"whoosh","gain":-9},{"at":0.45,"type":"impact","gain":-8},{"at":0.7,"type":"tick","gain":-9}],"energy":0.6}]}
```

Back to [all formats](README.md)

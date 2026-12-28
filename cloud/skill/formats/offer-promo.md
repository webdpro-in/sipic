---
name: Offer promo
kind: Social
about: A gift, a burst and one price.
say: A weekend sale video for my shop
---
# Offer promo

**Use it for:** Sales, openings, gifts, seasonal offers.

**How to recognise it:** Glossy toy objects, a burst, one large price, warm saturated colours.

## The beats

| When | What we see | How it moves |
|---|---|---|
| 0 to 1.6 s | Something lands and gets ready to burst | Squash and stretch |
| on the hit | It bursts, the offer jumps out | Everything moves at once, only here |
| last 2 s | When, and what to do | A button pops in |

**Length:** 40 to 60 s. The burst first, then three or four products in the offer, then the end date.

**Look:** Two strong colours that clash a little, and one bright one for the button.

**Sound:** Happy and quick. A rise, a burst, a pop.

## If it comes out wrong

- Two offers in one film.
- Pieces of the burst behind the words. Keep that side of the frame clean.
- An end date that is not true.

## Tested recipe

Change the words, colours, objects and screens to the product. Keep the timing and the light. It is the core of the film: repeat its middle beat until the film is long enough. Then send `scenes`, `theme` and `audio` to `create_motion_graphics`.

```json
{"theme":{"colors":{"background":"#ff7fb0","surface":"#ffffff","ink":"#38001c","muted":"#8a2a55","accent":"#ffe14a"},"type":{"display":{"font":"Bricolage Grotesque","weight":780,"tracking":-0.05,"leading":0.88},"body":{"font":"Bricolage Grotesque","weight":600}},"motion":{"ease":"spring-snappy","duration":0.6}},
"audio":{"music":{"mood":"playful","bpm":120,"key":"C"}},
"scenes":[
{"id":"drop", "voiceover": { "text": "Ready?", "offset": 0.4 },"title":"It lands","purpose":"Something is coming","duration":1.6,"background":"#ff7fb0","camera":{"y":[[0.5,0],[0.56,16,"ease-out"],[0.8,0,"spring-snappy"]]},"layers":[
  {"id":"s","type":"three","x":0,"y":0,"w":1920,"h":1080,"look":"candy","camera":{"fov":30,"position":[[0,[1.4,2.6,8.4]],["end",[0.5,2.2,7],"smooth"]],"lookAt":[[0,[0,0.95,0]]]},"stage":{"color":"#ff7fb0","floor":0,"back":-4,"curve":1.4},"objects":[
    {"id":"g","model":"gift","material":{"type":"gloss","color":"#7a3cff"},"accent":"#ffe14a","position":[[0,[0,6,0]],[0.5,[0,0,0],"ease-in"]],"rotation":[[0,[14,-60,10]],[0.5,[0,-28,0],"ease-in"],["end",[0,-14,0],"smooth"]],"scale":[[0.5,[1,1,1]],[0.6,[1.18,0.74,1.18],"ease-out"],[0.95,[1,1,1],"spring-snappy"],[1.25,[1,1,1]],[1.52,[1.14,0.8,1.14],"ease-in"]]}]}],
 "sfx":[{"at":0.5,"type":"impact","gain":-4},{"at":1.1,"type":"riser","gain":-10}],"energy":0.5},
{"id":"burst", "voiceover": { "text": "Twenty percent off, this weekend only.", "offset": 0.4 },"title":"Burst","purpose":"The offer jumps out","duration":3.2,"background":"#ff7fb0","transition":{"type":"cut"},"layers":[
  {"id":"s2","type":"three","x":0,"y":0,"w":1920,"h":1080,"look":"candy","camera":{"fov":30,"position":[[0,[0.5,2.2,7]],[0.8,[-0.2,2.4,9.2],"expo-out"],["end",[-0.5,2.4,8.8],"linear"]],"lookAt":[[0,[0,0.95,0]],[0.8,[-0.9,1.7,0],"expo-out"]]},"stage":{"color":"#ff7fb0","floor":0,"back":-4,"curve":1.4},"objects":[
    {"id":"g2","model":"gift","material":{"type":"gloss","color":"#7a3cff"},"accent":"#ffe14a","position":[[0,[0,0,0]],[0.7,[1.7,0,0],"expo-out"]],"rotation":[[0,[0,-14,0]],[0.7,[0,-40,0],"expo-out"],["end",[0,-20,0],"smooth"]],"scale":[[0,[1.14,0.8,1.14]],[0.4,[1.3,1.3,1.3],"spring-snappy"]]},
    {"id":"st","model":"star","material":{"type":"gloss","color":"#ffe14a"},"position":[[0,[2,1.9,-0.2]]],"scatter":{"count":16,"area":[2.7,2.4,1.6],"spread":[[0,0],[0.9,1,"expo-out"]],"sizes":[0.14,0.34],"spin":60,"drift":[0,-0.25,0]}},
    {"id":"hb","model":"heart","material":{"type":"gloss","color":"#ff3d6e"},"position":[[0,[2,1.9,-0.2]]],"scatter":{"count":12,"area":[2.6,2.3,1.8],"spread":[[0,0],[1,1,"expo-out"]],"sizes":[0.12,0.3],"spin":50,"drift":[0,-0.25,0],"seed":4}},
    {"id":"p","geometry":"sphere","size":[0.14],"material":{"type":"gloss","color":"#58e0ff"},"position":[[0,[2,1.9,-0.2]]],"scatter":{"count":26,"area":[2.8,2.4,2],"spread":[[0,0],[0.9,1,"expo-out"]],"sizes":[0.5,1.3],"drift":[0,-0.3,0],"seed":9}}]},
  {"id":"pct","type":"text","role":"display","text":"20% off","x":110,"y":430,"anchor":"l","size":290,"color":"#38001c","at":0.18,"split":"chars","enter":{"type":"pop","stagger":0.035}},
  {"id":"w","type":"text","role":"display","text":"This weekend only","x":122,"y":640,"anchor":"l","size":98,"color":"#38001c","at":0.7,"enter":{"type":"mask-rise"}},
  {"id":"tag","type":"shape","kind":"rect","x":120,"y":760,"w":470,"h":130,"radius":65,"fill":"#ffe14a","at":1.1,"enter":{"type":"scale","ease":"spring-snappy"}},
  {"id":"tt","type":"text","role":"display","text":"Come and see","x":355,"y":825,"anchor":"c","size":58,"color":"#38001c","at":1.25,"enter":{"type":"fade","duration":0.2}}],
 "sfx":[{"at":0.05,"type":"impact","gain":-3},{"at":0.2,"type":"pop","gain":-6},{"at":0.75,"type":"whoosh-soft","gain":-10},{"at":1.15,"type":"pop","gain":-7}],"energy":1}]}
```

Back to [all formats](README.md)

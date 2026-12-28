---
name: Word behind
kind: Product
about: One huge word stands behind the product.
say: A bold launch film for our headphones with giant words behind them
---
# Word behind

**Use it for:** A product with a strong shape and three short things to say. Also people: put their cut-out where the product is.

**How to recognise it:** Huge letters half hidden by the product. Every sentence gets its own room, type and light.

## The beats

| When | What we see | How it moves |
|---|---|---|
| 0 to 2.6 s | The product drops in front of the first word | The word slams up behind it |
| 2.6 to 5.2 s | A whole new room, colour and letter | A whip of the camera, the product turns |
| 5.2 to 8 s | The brightest room and the name | A ribbon runs behind and in front |

**Length:** 40 to 60 s. One room for every reason to buy, each with its own colour and type, then the name.

**Look:** One loud colour for each room. The word is as wide as the frame. The product covers a third of it and stays readable.

**Sound:** A stomp for every word. A fast whip between rooms.

## If it comes out wrong

- The product hides the letter that makes the word readable. Move the product, not the word.
- The same type in every room. Change the font, the weight and the light together.
- Four words or more. One word stands behind, the rest is spoken.

## Tested recipe

Change the words, colours, objects and screens to the product. Keep the timing and the light. It is the core of the film: repeat its middle beat until the film is long enough. Then send `scenes`, `theme` and `audio` to `create_motion_graphics`.

```json
{"theme":{"colors":{"background":"#0c0d12","surface":"#ffffff","ink":"#ffffff","muted":"#c9cbd6","accent":"#ff5a36"},"type":{"display":{"font":"Archivo","weight":860,"tracking":-0.05,"leading":0.9},"body":{"font":"Geist","weight":520}},"motion":{"ease":"expo-out","duration":0.5,"motionBlur":1}},
"audio":{"music":{"mood":"stomp","bpm":124,"key":"E"}},
"scenes":[
{"id":"loud","title":"Loud","purpose":"The first word hits with the product","duration":2.7,"background":{"type":"radial","at":"50% 45%","stops":[["#ff7a3d",0],["#f0401f",0.55],["#a51c0c",1]]},"voiceover":{"text":"Loud, when you want it.","offset":0.4},"sfx":[{"at":0.42,"type":"impact","gain":-6}],"energy":0.8,"layers":[
  {"id":"big","type":"text","role":"display","text":"LOUD","x":960,"y":500,"anchor":"c","size":690,"at":0.12,"fill":{"type":"linear","angle":180,"stops":[["#fff3e6",0],["#ffd2b0",0.6],["#ff9a63",1]]},"enter":{"type":"rise","duration":0.55,"distance":420},"decorative":true,"keys":{"scale":[[0,1],["end",1.06,"linear"]]}},
  {"id":"one","type":"three","x":0,"y":0,"w":1920,"h":1080,"look":"candy","stage":false,"camera":{"fov":28,"position":[[0,[0,1.9,9.5]],["end",[0.5,1.8,8.7],"smooth"]],"lookAt":[[0,[0,1.55,0]]]},"lights":{"key":2.6,"rim":3.4,"rimColor":"#ffd0a0","room":"#5a1508","environment":1.15},"objects":[{"id":"cans","model":"headphones","material":{"type":"satin","color":"#17181d"},"accent":"#0b0c0f","position":[[0,[0,4.6,0]],[0.42,[0,-0.12,0],"ease-in"],[0.56,[0,0.1,0],"ease-out"],[0.74,[0,-0.05,0],"ease-in"]],"rotation":[[0,[0,-70,-14]],[0.5,[0,-26,0],"expo-out"],["end",[0,-44,0],"smooth"]]}]}]},
{"id":"quiet","title":"Quiet","purpose":"The same product in a calm room","duration":2.7,"background":{"type":"radial","at":"50% 30%","stops":[["#f3efe8",0],["#dfd8cc",0.6],["#b9b0a2",1]]},"transition":{"type":"whip","duration":0.4,"direction":"left"},"voiceover":{"text":"Silent, when you need it.","offset":0.35},"sfx":[{"at":0.3,"type":"swell","gain":-16}],"energy":0.35,"camera":{"scale":[[0,1],["end",1.09,"linear"]]},"layers":[
  {"id":"soft","type":"text","role":"display","font":"Instrument Serif","italic":true,"weight":400,"text":"silent","x":960,"y":470,"anchor":"c","size":800,"tracking":-0.05,"color":"#201d19","at":0.2,"enter":{"type":"blur","duration":0.9},"decorative":true},
  {"id":"two","type":"three","x":0,"y":0,"w":1920,"h":1080,"look":"white","stage":false,"camera":{"fov":28,"position":[[0,[-0.8,1.7,9.2]],["end",[0.2,1.8,8.8],"smooth"]],"lookAt":[[0,[0,1.55,0]]]},"lights":{"key":2.2,"softness":0.9,"rim":1.4,"room":"#d9d0c2"},"objects":[{"id":"cans","model":"headphones","material":{"type":"satin","color":"#e9e3d8"},"accent":"#b9a78c","position":[[0,[0,-0.1,0]],["end",[0,0.05,0],"smooth"]],"rotation":[[0,[0,60,6]],["end",[0,24,0],"expo-out"]]}]}]},
{"id":"yours","title":"Yours","purpose":"The name of the product and the last hit","duration":3.2,"background":{"type":"radial","at":"50% 40%","stops":[["#3d6bff",0],["#1636c9",0.6],["#091a70",1]]},"transition":{"type":"whip","duration":0.4,"direction":"left"},"voiceover":{"text":"Hush. The headphones that listen back.","offset":0.35},"sfx":[{"at":0.3,"type":"impact","gain":-6}],"energy":0.9,"layers":[
  {"id":"ribbon1","type":"path","x":0,"y":0,"w":1920,"h":1080,"d":"M-60 860 C 340 980 420 260 860 300 S 1300 960 1980 500","stroke":"#d7ff3e","strokeWidth":46,"cap":"round","at":0.25,"enter":{"type":"draw","duration":1.1}},
  {"id":"mine","type":"text","role":"display","text":"HUSH","x":960,"y":480,"anchor":"c","size":680,"color":"#ffffff","at":0.15,"enter":{"type":"rise","duration":0.55,"distance":420},"decorative":true,"keys":{"scale":[[0,1],["end",1.05,"linear"]]}},
  {"id":"three","type":"three","x":0,"y":0,"w":1920,"h":1080,"look":"candy","stage":false,"camera":{"fov":28,"position":[[0,[1.2,2.2,9.8]],["end",[-0.3,1.8,9],"smooth"]],"lookAt":[[0,[0,1.62,0]]]},"lights":{"key":2.6,"rim":3.6,"rimColor":"#d7ff3e","room":"#0a1a66","environment":1.15},"objects":[{"id":"cans","model":"headphones","material":{"type":"satin","color":"#d7ff3e"},"accent":"#0c1c66","position":[[0,[0,-0.1,0]]],"rotation":[[0,[0,-150,0]],[1,[0,-24,0],"expo-out"],["end",[0,-40,0],"smooth"]]}]},
  {"id":"tag","type":"text","role":"body","text":"Out now","x":960,"y":986,"anchor":"c","size":54,"weight":620,"at":1.4,"enter":{"type":"rise","duration":0.5}}]}]}
```

Back to [all formats](README.md)

---
name: Logo reveal
kind: Words and brand
about: The mark as a real object.
say: A five-second logo reveal, metal and light
---
# Logo reveal

**Use it for:** The opening or closing of any film, or a sting on its own.

**How to recognise it:** The mark as a solid object, a sliver of light before the whole shape, a name that lights up.

## The beats

| When | What we see | How it moves |
|---|---|---|
| 0 to 1.9 s | So close that nobody can name it | Light and camera travel along it |
| on the hit | The whole mark comes together | Parts meet in half a second |
| last 2 s | The name | Letter by letter, in light |

**Length:** On its own only when the user asks for a sting of 3 to 6 s. Otherwise it opens or closes another format.

**Look:** Trace the real logo: tube for lines, extrude for solid shapes. Keep its exact proportions and colours.

**Sound:** A swell, one hit, a long quiet tail.

## If it comes out wrong

- Changing the logo to make it look better. Never.
- Spinning it more than half a turn.
- A lens flare.

## Tested recipe

Change the words, colours, objects and screens to the product. Keep the timing and the light. Then send `scenes`, `theme` and `audio` to `create_motion_graphics`.

```json
{"theme":{"colors":{"background":"#070506","surface":"#191314","ink":"#fff4ec","muted":"#b5a49b","accent":"#ff5a36"},"type":{"display":{"font":"Geist","weight":560,"tracking":-0.05,"leading":1},"body":{"font":"Geist","weight":440}},"motion":{"ease":"glide","duration":0.9}},
"audio":{"music":{"mood":"cinematic","bpm":90,"key":"D"}},
"scenes":[
{"id":"skim","title":"Skim","purpose":"A shape you cannot name yet","duration":1.9,"background":"#070506","layers":[
  {"id":"m","type":"three","x":0,"y":0,"w":1920,"h":1080,"look":"noir","camera":{"fov":30,"position":[[0,[-2.6,-0.9,2.2]],["end",[0.2,0.5,2.6],"smooth"]],"lookAt":[[0,[-1,-0.5,0]],["end",[0.8,0.85,0],"smooth"]],"focus":[[0,[-0.8,-0.5,0.2]],["end",[0.8,1,0.2],"smooth"]],"aperture":1.8},"lights":{"key":0.6,"rim":5,"rimFrom":[2,5,-4],"rimColor":"#ffb089","environment":1.2,"room":"#120a08"},"objects":[
    {"id":"bar","geometry":"tube","points":[[-1.5,-1,0],[-1.27,-0.95,0],[-1,-0.69,0],[-0.67,0,0],[-0.33,0.69,0],[-0.06,0.95,0],[0.3,1,0],[1.5,1,0]],"size":[0.24],"material":{"type":"metal","color":"#efe6dd","roughness":0.24}},
    {"id":"a","geometry":"sphere","size":[0.56],"material":{"type":"gloss","color":"#ff5a36"},"position":[[0,[-1.5,-1,0]]]},
    {"id":"b","geometry":"sphere","size":[0.56],"material":{"type":"metal","color":"#efe6dd","roughness":0.12},"position":[[0,[1.5,1,0]]]}]}],
 "sfx":[{"at":0.8,"type":"swell","gain":-9}],"energy":0.2},
{"id":"mark", "voiceover": { "text": "Sipic. Films from a link.", "offset": 0.7 },"title":"The mark","purpose":"The whole sign, lit, with its name","duration":3.3,"background":"#070506","transition":{"type":"cut"},"layers":[
  {"id":"h","type":"shader","x":0,"y":0,"w":1920,"h":1080,"preset":"horizon","depth":0,"colors":["#ffe0cf","#ff5a36","#631a10","#070506"],"params":[0.5,[[0,1.05],[1.2,0.95,"expo-out"],["end",0.92,"linear"]],1.2,0.5]},
  {"id":"w","type":"three","x":0,"y":-60,"w":1920,"h":1080,"look":"noir","camera":{"fov":30,"position":[[0,[1.6,0.2,7]],["end",[-0.3,0.1,8.8],"glide"]],"lookAt":[[0,[0,0,0]],["end",[0,-0.35,0],"glide"]]},"lights":{"key":4.4,"keyFrom":[-4,6,6],"rim":6,"rimFrom":[3,-3,-5],"rimColor":"#ff8a5c","environment":1.35,"room":"#1b0f0b","sky":0.4},"objects":[
    {"id":"bar2","geometry":"tube","points":[[-1.5,-1,0],[-1.27,-0.95,0],[-1,-0.69,0],[-0.67,0,0],[-0.33,0.69,0],[-0.06,0.95,0],[0.3,1,0],[1.5,1,0]],"size":[0.24],"material":{"type":"ceramic","color":"#fff4ec"}},
    {"id":"a2","geometry":"sphere","size":[0.56],"material":{"type":"gloss","color":"#ff5a36"},"position":[[0,[-5,-1,1]],[0.5,[-1.5,-1,0],"expo-out"]]},
    {"id":"b2","geometry":"sphere","size":[0.56],"material":{"type":"ceramic","color":"#fff4ec"},"position":[[0,[5,1,1]],[0.55,[1.5,1,0],"expo-out"]]}]},
  {"id":"n","type":"text","role":"display","text":"Sipic","x":"50%","y":830,"anchor":"c","size":170,"at":0.9,"split":"chars","enter":{"type":"light","color":"#ff9a70","duration":0.7,"stagger":0.07}}],
 "sfx":[{"at":0.45,"type":"impact","gain":-4},{"at":1.0,"type":"shimmer","gain":-12}],"energy":0.6}]}
```

Back to [all formats](README.md)

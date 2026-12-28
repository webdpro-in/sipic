---
name: Number story
kind: Words and brand
about: A real figure you can walk past.
say: Turn our yearly results into a short film
---
# Number story

**Use it for:** Results, reports, growth, a year in review.

**How to recognise it:** A large counting number, bars or shapes that rise beside it, one bright accent.

## The beats

| When | What we see | How it moves |
|---|---|---|
| 0 to 1.3 s | The first small steps, seen from close | Each lands on a beat |
| 1.3 to 3 s | The big one rises, the number runs with it | Camera pulls back |
| last 1.5 s | Everything rests | A small object settles on top |

**Length:** 40 to 60 s. Three or four numbers, one for each scene, and what each one means.

**Look:** Dark tones of one colour for the past, one bright colour for now.

**Sound:** Four ticks that climb, then one clear bell.

## If it comes out wrong

- A number with no source. Leave it out.
- Three charts at once.
- A bar that starts above zero. It misleads people.

## Tested recipe

Change the words, colours, objects and screens to the product. Keep the timing and the light. It is the core of the film: repeat its middle beat until the film is long enough. Then send `scenes`, `theme` and `audio` to `create_motion_graphics`.

```json
{"theme":{"colors":{"background":"#04211a","surface":"#0a3a2d","ink":"#f0fff6","muted":"#9ccbb6","accent":"#c8ff4d"},"type":{"display":{"font":"Space Grotesk","weight":560,"tracking":-0.05,"leading":0.95},"body":{"font":"Space Grotesk","weight":480}},"motion":{"ease":"expo-out","duration":0.8}},
"audio":{"music":{"mood":"driving","bpm":108,"key":"B"}},
"scenes":[
{"id":"grow", "voiceover": { "text": "A small start. Then everyone told a friend.", "offset": 0.4 },"title":"It grows","purpose":"The bars rise as the number runs","duration":4.4,"background":"#04211a","layers":[
  {"id":"set","type":"three","x":0,"y":0,"w":1920,"h":1080,"look":"ink","reach":8,"camera":{"fov":32,"position":[[0,[-5.4,0.9,5.2]],[2.6,[-1.2,2.3,9.4],"cinematic"],["end",[-0.4,2.5,9],"smooth"]],"lookAt":[[0,[-1,1,0]],[2.6,[-0.6,1.75,0],"cinematic"],["end",[-0.75,1.8,0],"smooth"]]},"lights":{"key":2.6,"keyFrom":[-7,6,4],"rim":3,"rimColor":"#c8ff4d","rimFrom":[6,4,-5],"environment":0.9,"room":"#062a20","sky":0.6},"stage":{"color":"#07372a","floor":0,"mirror":0.4,"mirrorBlur":0.5},"objects":[
    {"id":"b1","geometry":"rounded-box","size":[0.72,0.8,0.72,0.08],"material":{"type":"satin","color":"#19715a"},"position":[[0.1,[-1.5,0.01,0]],[0.9,[-1.5,0.4,0],"expo-out"]],"scale":[[0.1,[1,0.02,1]],[0.9,[1,1,1],"expo-out"]]},
    {"id":"b2","geometry":"rounded-box","size":[0.72,1.2,0.72,0.08],"material":{"type":"satin","color":"#1d8267"},"position":[[0.35,[-0.6,0.01,0]],[1.2,[-0.6,0.6,0],"expo-out"]],"scale":[[0.35,[1,0.02,1]],[1.2,[1,1,1],"expo-out"]]},
    {"id":"b3","geometry":"rounded-box","size":[0.72,1.1,0.72,0.08],"material":{"type":"satin","color":"#229574"},"position":[[0.6,[0.3,0.01,0]],[1.45,[0.3,0.55,0],"expo-out"]],"scale":[[0.6,[1,0.02,1]],[1.45,[1,1,1],"expo-out"]]},
    {"id":"b4","geometry":"rounded-box","size":[0.72,1.9,0.72,0.08],"material":{"type":"satin","color":"#28aa84"},"position":[[0.85,[1.2,0.01,0]],[1.75,[1.2,0.95,0],"expo-out"]],"scale":[[0.85,[1,0.02,1]],[1.75,[1,1,1],"expo-out"]]},
    {"id":"b5","geometry":"rounded-box","size":[0.72,3.3,0.72,0.08],"material":{"type":"gloss","color":"#c8ff4d","emissive":"#9be000","glow":0.35},"position":[[1.3,[2.1,0.01,0]],[2.6,[2.1,1.65,0],"expo-out"]],"scale":[[1.3,[1,0.01,1]],[2.6,[1,1,1],"expo-out"]]},
    {"id":"ball","geometry":"sphere","size":[0.3],"material":{"type":"metal","color":"#f0fff6","roughness":0.1},"position":[[0,[-1.5,3.4,0]],[0.9,[-1.5,1.1,0],"ease-in"],[1.15,[-1.05,2,0],"ease-out"],[1.4,[-0.6,1.5,0],"ease-in"],[1.62,[-0.15,2.2,0],"ease-out"],[1.85,[0.3,1.4,0],"ease-in"],[2.1,[0.75,2.9,0],"ease-out"],[2.35,[1.2,2.2,0],"ease-in"],[2.7,[1.65,4.2,0],"ease-out"],[3.05,[2.1,3.6,0],"ease-in"],[3.25,[2.1,3.85,0],"ease-out"],[3.45,[2.1,3.6,0],"ease-in"]]}]},
  {"id":"n","type":"number","from":0,"to":312,"duration":1.7,"ease":"quart-out","at":1.3,"role":"display","x":120,"y":420,"anchor":"l","size":330,"color":"#c8ff4d","enter":{"type":"fade","duration":0.3}},
  {"id":"t","type":"text","role":"display","text":"orders a day","x":134,"y":640,"anchor":"l","size":96,"at":1.7,"enter":{"type":"mask-rise"}},
  {"id":"e","type":"text","role":"body","text":"Example figures","x":136,"y":985,"size":32,"color":"#9ccbb6","at":0.4,"enter":{"type":"fade"}}],
 "sfx":[{"at":0.9,"type":"tick","gain":-6},{"at":1.4,"type":"tick","gain":-5},{"at":1.85,"type":"tick","gain":-4},{"at":2.35,"type":"tick","gain":-3},{"at":3.05,"type":"chime","gain":-6}],"energy":0.75}]}
```

Back to [all formats](README.md)

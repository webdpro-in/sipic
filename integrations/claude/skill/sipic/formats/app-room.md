---
name: App in a room
kind: App
about: A phone standing in a small, friendly toy world.
say: Show my app on a phone in a soft, playful room
---
# App in a room

**Use it for:** Friendly apps for daily life: habits, food, plants, learning, family.

**How to recognise it:** Pastel walls, soft shadows, round toy-like objects, a phone standing up like a character.

## The beats

| When | What we see | How it moves |
|---|---|---|
| 0 to 1.4 s | The room builds itself, the phone drops in | Things land with a small bounce |
| 1.4 to 3 s | The question, beside the phone | Camera drifts closer |
| 3 to 5 s | The screen changes, the answer appears | The change is the event |

**Length:** 40 to 60 s. Keep the room and change the screen for each feature: four to six screens.

**Look:** One colour for wall and floor. One warm object, one cool object, one green one. Nothing else.

**Sound:** Playful, with real contact sounds: a thud, a tick, a pop.

## If it comes out wrong

- Five toys with no reason. Each object must help the story or go.
- A white phone screen in a white room. Give the screen its own colour.
- The phone still turning while people read. Slow it to almost nothing.

## Tested recipe

Change the words, colours, objects and screens to the product. Keep the timing and the light. It is the core of the film: repeat its middle beat until the film is long enough. Draw `pictures` first with `draw_picture`, or use the user's real screens and labels with the same ids. Then send `scenes`, `theme` and `audio` to `create_motion_graphics`.

```json
{"theme":{"colors":{"background":"#d8caff","surface":"#ffffff","ink":"#23124a","muted":"#6d5c98","accent":"#ff8a2a"},"type":{"display":{"font":"Bricolage Grotesque","weight":640,"tracking":-0.04,"leading":0.96},"body":{"font":"Geist","weight":480}},"motion":{"ease":"expo-out","duration":0.7}},
"audio":{"music":{"mood":"playful","bpm":112,"key":"G"}},
"pictures":[
 {"id":"garden","width":900,"height":1950,"role":"screenshot","description":"Example screen, drawn","background":"#fff8ec","layers":[
  {"id":"h","type":"text","role":"display","text":"My plants","x":70,"y":200,"size":124,"color":"#23124a"},
  {"id":"c1","type":"shape","kind":"rect","x":56,"y":420,"w":788,"h":620,"radius":70,"fill":"#ffb35c"},
  {"id":"pot","type":"svg","x":250,"y":480,"w":400,"h":400,"markup":"<svg viewBox='0 0 200 200'><path d='M100 120C70 110 40 90 44 40C80 44 100 74 100 120C104 60 130 36 166 34C166 84 140 112 100 120Z' fill='#2f8f5b'/><path d='M62 122H138L128 186H72Z' fill='#fff8ec'/></svg>"},
  {"id":"t1","type":"text","role":"display","text":"Water me today","x":"50%","y":950,"anchor":"c","size":66,"color":"#23124a"},
  {"id":"c2","type":"shape","kind":"rect","x":56,"y":1080,"w":378,"h":420,"radius":64,"fill":"#cdb9ff"},
  {"id":"c3","type":"shape","kind":"rect","x":466,"y":1080,"w":378,"h":420,"radius":64,"fill":"#bfe8cf"},
  {"id":"i2","type":"icon","name":"sun","x":245,"y":1240,"anchor":"c","size":150,"color":"#23124a","strokeWidth":2},
  {"id":"i3","type":"icon","name":"droplets","x":655,"y":1240,"anchor":"c","size":150,"color":"#23124a","strokeWidth":2},
  {"id":"l2","type":"text","role":"body","text":"Light","x":245,"y":1410,"anchor":"c","size":50,"color":"#23124a"},
  {"id":"l3","type":"text","role":"body","text":"Water","x":655,"y":1410,"anchor":"c","size":50,"color":"#23124a"},
  {"id":"b","type":"shape","kind":"rect","x":56,"y":1580,"w":788,"h":170,"radius":85,"fill":"#23124a"},
  {"id":"bt","type":"text","role":"display","text":"Done","x":"50%","y":1665,"anchor":"c","size":66,"color":"#fff8ec"}]},
 {"id":"thanks","width":900,"height":1950,"role":"screenshot","description":"Example screen, drawn","background":"#2f8f5b","layers":[
  {"id":"r","type":"shape","kind":"ellipse","x":450,"y":760,"w":520,"h":520,"anchor":"c","fill":"#fff8ec"},
  {"id":"i","type":"icon","name":"check","x":450,"y":760,"anchor":"c","size":330,"color":"#2f8f5b","strokeWidth":2.6},
  {"id":"t","type":"text","role":"display","text":"Happy plant","x":"50%","y":1230,"anchor":"c","size":124,"color":"#fff8ec"},
  {"id":"u","type":"text","role":"body","text":"Next water on Sunday","x":"50%","y":1370,"anchor":"c","size":54,"color":"#e2f6e9"}]}],
"scenes":[
{"id":"room", "voiceover": { "text": "Did you drink enough water today? One tap, and it counts.", "offset": 0.5 },"title":"The room","purpose":"The app lives somewhere friendly","duration":5.2,"background":"#d8caff","layers":[
  {"id":"set","type":"three","x":0,"y":0,"w":1920,"h":1080,"look":"studio","reach":7,"camera":{"fov":28,"position":[[0,[4.6,3,10.6]],[2.2,[1.3,2.2,9.6],"cinematic"],["end",[-0.4,2,8.8],"smooth"]],"lookAt":[[0,[0.4,1.35,0]],["end",[-0.75,1.6,0],"smooth"]]},"lights":{"key":2.7,"keyFrom":[-5,7,5],"softness":0.35,"sky":1.5},"stage":{"color":"#d3c4ff","floor":0,"back":-5,"curve":1.4,"roughness":0.85},"render":{"vignette":0.06,"saturation":1.22,"exposure":1.08},"objects":[
    {"id":"ribs","geometry":"capsule","size":[0.24,9],"material":{"type":"satin","color":"#cbb8ff"},"position":[[0,[6.6,2,-4.4]]],"repeat":{"count":[11,1,1],"gap":[0.52,0,0]}},
    {"id":"step","geometry":"lathe","points":[[0,0,0],[1.5,0,0.04],[1.5,0.34,0.1],[0,0.36,0]],"material":{"type":"clay","color":"#ffb35c","grain":"speckle","bump":0.4},"position":[[0,[0.9,0,0]]],"scale":[[0,[0.01,0.01,0.01]],[0.6,[1,1,1],"spring-soft"]]},
    {"id":"phone","model":"phone","material":{"type":"gloss","color":"#2a1740","swap":[[0,"garden"],[3.05,"thanks"]],"texture":"garden"},"accent":"#ff8a2a","position":[[0,[0.9,6,0]],[0.35,[0.9,6,0]],[1.05,[0.9,0.36,0],"ease-in"],[1.25,[0.9,0.52,0],"ease-out"],[1.42,[0.9,0.36,0],"ease-in"]],"rotation":[[0,[-8,60,0]],[1.4,[-5,-14,0],"smooth"],["end",[-5,6,0],"smooth"]]},
    {"id":"plant","model":"plant","material":{"type":"clay","color":"#ff8a2a"},"accent":"#2f8f5b","position":[[0,[3.3,0,-1.4]]],"rotation":[[0,[0,20,0]],["end",[0,44,0],"linear"]],"scale":[[0.2,[0.01,0.01,0.01]],[1,[1.05,1.05,1.05],"spring-soft"]]},
    {"id":"ball","geometry":"sphere","size":[0.62],"material":{"type":"gloss","color":"#7b4dff"},"position":[[0,[-6,0.62,1.4]],[1.7,[-1.42,0.62,0.9],"ease-out"],["end",[-1.34,0.62,0.9],"linear"]],"rotation":[[0,[0,0,360]],["end",[0,0,0],"ease-out"]]},
    {"id":"bead","geometry":"sphere","size":[0.24],"material":{"type":"ceramic","color":"#fff3df"},"position":[[0,[2.6,4,1.5]],[1.5,[2.6,0.24,1.5],"ease-in"],[1.75,[2.62,0.5,1.5],"ease-out"],[2,[2.64,0.24,1.5],"ease-in"]]}]},
  {"id":"w","type":"text","role":"display","text":"Water today?","x":130,"y":430,"anchor":"l","size":164,"color":"#23124a","at":1.5,"until":3.1,"split":"words","enter":{"type":"mask-rise","stagger":0.09},"exit":{"type":"mask-rise","duration":0.3}},
  {"id":"w2","type":"text","role":"display","text":"Done.","x":130,"y":430,"anchor":"l","size":210,"color":"#23124a","at":3.12,"enter":{"type":"scale","ease":"spring-snappy","duration":0.6}}],
 "sfx":[{"at":1.05,"type":"impact","gain":-10},{"at":1.42,"type":"tick","gain":-10},{"at":3.05,"type":"pop","gain":-6},{"at":3.2,"type":"chime","gain":-12}],"energy":0.6}]}
```

Back to [all formats](README.md)

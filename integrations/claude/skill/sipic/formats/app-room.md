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
{"id":"garden","width":1170,"height":2535,"role":"screenshot","description":"Example screen, drawn","background":"#fffaf1","layers":[
  {"id":"app","type":"ui","x":0,"y":0,"w":1170,"h":2535,"bezel":false,"radius":0,"shadow":false,"island":false,"mode":"light","accent":"#2f8f5b","colors":{"bg":"#fffaf1","card":"#ffffff","ink":"#23124a","sub":"#7a6b9c","faint":"#b3a8c9","line":"#23124a14"},"font":"Bricolage Grotesque","tabs":{"items":["sprout","calendar","plus","book-open","user"],"active":0,"big":2},"blocks":[{"kind":"head","large":true,"sub":"Tuesday morning","title":"My plants","actions":["bell"]},{"kind":"chips","items":["Today","This week","All"],"active":0},{"kind":"tiles","cols":1,"h":196,"items":[{"icon":"droplets","fill":{"type":"linear","angle":150,"stops":[["#ffc36b",0],["#ff8f3a",1]]},"ink":"#3a1804","value":"Fern is thirsty","label":"Last water 6 days ago","note":"200 ml"}]},{"kind":"tiles","items":[{"icon":"sun","color":"#e59a12","label":"Light","value":"4.2 h","note":"Good"},{"icon":"thermometer","color":"#7b4dff","label":"Room","value":"21°","note":"Good"}]},{"kind":"list","title":"Next up","more":"See all","rows":[{"icon":"leaf","color":"#2f8f5b","title":"Monstera","sub":"Living room","value":"Thu"},{"icon":"flower-2","color":"#e2598b","title":"Peace lily","sub":"Bedroom","value":"Sat"}]}]}]},
{"id":"thanks","width":1170,"height":2535,"role":"screenshot","description":"Example screen, drawn","background":"#2f8f5b","layers":[
  {"id":"app","type":"ui","x":0,"y":0,"w":1170,"h":2535,"bezel":false,"radius":0,"shadow":false,"island":false,"mode":"light","accent":"#ffffff","onAccent":"#1f7a4a","colors":{"bg":"#2f8f5b","card":"#ffffff24","ink":"#ffffff","sub":"#d9f3e4","faint":"#a9dcc0","line":"#ffffff22"},"font":"Bricolage Grotesque","blocks":[{"kind":"space","h":70},{"kind":"ring","value":"7 days","label":"in a row","share":1,"size":150,"stats":[{"label":"Fern","value":"Done","share":1,"color":"#ffffff"},{"label":"Monstera","value":"Thu","share":0.55,"color":"#ffd27a"},{"label":"Lily","value":"Sat","share":0.3,"color":"#ffd27a"}]},{"kind":"text","text":"Happy plant","size":46,"weight":680,"align":"center"},{"kind":"text","text":"Next water on Sunday","size":18,"quiet":true,"align":"center"},{"kind":"week","first":9,"active":1,"done":[0]},{"kind":"space","h":60},{"kind":"button","text":"Back to my plants"}]}]}],
"scenes":[
{"id":"room","voiceover":{"text":"Did you drink enough water today? One tap, and it counts.","offset":0.5},"title":"The room","purpose":"The app lives somewhere friendly","duration":5.2,"background":"#d8caff","sfx":[{"at":1.05,"type":"impact","gain":-10},{"at":1.42,"type":"tick","gain":-10},{"at":3.05,"type":"pop","gain":-6},{"at":3.2,"type":"chime","gain":-12}],"energy":0.6,"layers":[
  {"id":"set","type":"three","x":0,"y":0,"w":1920,"h":1080,"look":"studio","reach":7,"camera":{"fov":28,"position":[[0,[4.6,3,10.6]],[2.2,[1.5,2.2,8.6],"cinematic"],["end",[0,1.95,6.9],"smooth"]],"lookAt":[[0,[0.4,1.35,0]],["end",[-0.42,1.72,0],"smooth"]]},"lights":{"key":2.7,"keyFrom":[-5,7,5],"softness":0.35,"sky":1.5},"stage":{"color":"#d3c4ff","floor":0,"back":-5,"curve":1.4,"roughness":0.85},"render":{"vignette":0.06,"saturation":1.22,"exposure":1.08},"objects":[{"id":"ribs","geometry":"capsule","size":[0.24,9],"material":{"type":"satin","color":"#cbb8ff"},"position":[[0,[6.6,2,-4.4]]],"repeat":{"count":[11,1,1],"gap":[0.52,0,0]}},{"id":"step","geometry":"lathe","points":[[0,0,0],[1.5,0,0.04],[1.5,0.34,0.1],[0,0.36,0]],"material":{"type":"clay","color":"#ffb35c","grain":"speckle","bump":0.4},"position":[[0,[0.9,0,0]]],"scale":[[0,[0.01,0.01,0.01]],[0.6,[1,1,1],"spring-soft"]]},{"id":"phone","model":"phone","material":{"type":"gloss","color":"#2a1740","swap":[[0,"garden"],[3.05,"thanks"]],"texture":"garden"},"accent":"#ff8a2a","position":[[0,[0.9,6,0]],[0.35,[0.9,6,0]],[1.05,[0.9,0.36,0],"ease-in"],[1.25,[0.9,0.52,0],"ease-out"],[1.42,[0.9,0.36,0],"ease-in"]],"rotation":[[0,[-8,60,0]],[1.4,[-5,-14,0],"smooth"],["end",[-5,6,0],"smooth"]]},{"id":"plant","model":"plant","material":{"type":"clay","color":"#ff8a2a"},"accent":"#2f8f5b","position":[[0,[3.3,0,-1.4]]],"rotation":[[0,[0,20,0]],["end",[0,44,0],"linear"]],"scale":[[0.2,[0.01,0.01,0.01]],[1,[1.05,1.05,1.05],"spring-soft"]]},{"id":"ball","geometry":"sphere","size":[0.62],"material":{"type":"gloss","color":"#7b4dff"},"position":[[0,[-6,0.62,1.4]],[1.7,[-1.42,0.62,0.9],"ease-out"],["end",[-1.34,0.62,0.9],"linear"]],"rotation":[[0,[0,0,360]],["end",[0,0,0],"ease-out"]]},{"id":"bead","geometry":"sphere","size":[0.24],"material":{"type":"ceramic","color":"#fff3df"},"position":[[0,[2.6,4,1.5]],[1.5,[2.6,0.24,1.5],"ease-in"],[1.75,[2.62,0.5,1.5],"ease-out"],[2,[2.64,0.24,1.5],"ease-in"]]}]},
  {"id":"w","type":"text","role":"display","text":"Water today?","x":130,"y":430,"anchor":"l","size":164,"color":"#23124a","at":1.5,"until":3.1,"split":"words","enter":{"type":"mask-rise","stagger":0.09},"exit":{"type":"mask-rise","duration":0.3}},
  {"id":"w2","type":"text","role":"display","text":"Done.","x":130,"y":430,"anchor":"l","size":210,"color":"#23124a","at":3.12,"enter":{"type":"scale","ease":"spring-snappy","duration":0.6}}]}]}
```

Back to [all formats](README.md)

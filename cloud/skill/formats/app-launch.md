---
name: App launch
kind: App
about: One line, one phone close to the lens, one button pressed.
say: An app launch film with close-up phone shots and one clear action, for our app
---
# App launch

**Use it for:** A phone app: money, health, travel, food, learning. Best when one action explains the whole product.

**How to recognise it:** Soft colour fields. A sentence in which one word opens into a button. The phone very close and tilted, a bright edge along its side. One press, and the answer.

## The beats

| When | What we see | How it moves |
|---|---|---|
| 0 to 2.6 s | One line on a soft field, one word becomes a button | The word opens and pushes its neighbours aside |
| 2.6 to 5.8 s | The phone, close and tilted, on a deep field | The camera slides along it while light runs down the edge |
| 5.8 to 9 s | The same phone from the front, the action being done | The camera goes to the button, the button is pressed |
| 9 to 11.4 s | The answer, large | The pressed card grows into the result |

**Length:** 40 to 60 s. Open with the problem, give each of three actions its own phone shot and press, close on the name.

**Look:** White to pale colour, then one deep field in the same colour. One accent. The phone is lit from behind so its edge shines.

**Sound:** A pop when the word opens, a slow whoosh for the slide, one clear click, a chime for the answer.

## If it comes out wrong

- The screen looks empty. Real apps are full: fill `blocks` with the true content of one real case.
- The phone is small in the frame. Move the camera until part of it leaves the picture.
- More than one word opens in a line. Keep the one that is the action.
- Everything has a colour. One accent, the rest grey.

## Tested recipe

Change the words, colours, objects and screens to the product. Keep the timing and the light. It is the core of the film: repeat its middle beat until the film is long enough. Draw `pictures` first with `draw_picture`, or use the user's real screens and photos with the same ids. Then send `scenes`, `theme` and `audio` to `create_motion_graphics`.

```json
{"theme":{"colors":{"background":"#ece6ff","surface":"#ffffff","ink":"#160f33","muted":"#6d6690","accent":"#6c4dff"},"type":{"display":{"font":"Geist","weight":600,"tracking":-0.05,"leading":1.02},"body":{"font":"Geist","weight":460}},"motion":{"ease":"soft-land","duration":0.55}},
"audio":{"music":{"mood":"confident","bpm":112,"key":"D"}},
"pictures":[
{"id":"trip","width":1170,"height":2535,"role":"screenshot","description":"Example screen, drawn","background":"#0d0a1a","layers":[
  {"id":"app","type":"ui","x":0,"y":0,"w":1170,"h":2535,"bezel":false,"radius":0,"shadow":false,"island":false,"accent":"#a48bff","wash":34,"colors":{"bg":"#0d0a1a","card":"#191429"},"tabs":{"items":["house","users","plus","receipt","user"],"active":0,"big":2},"blocks":[{"kind":"head","sub":"Lisbon, four friends","title":"Trip total","icon":"palmtree","actions":["bell"]},{"kind":"figure","value":"$1,284.60","delta":"$48.00","note":"you are owed"},{"kind":"line","points":[12,18,17,26,31,30,42,47,58,64],"h":150,"tag":"$1,284"},{"kind":"segment","items":["Day","Trip","All"],"active":1},{"kind":"list","title":"Shared","more":"Add","rows":[{"icon":"utensils","color":"#ff7a59","title":"Dinner by the river","sub":"Paid by Ana","value":"$192.00","note":"4 people"},{"icon":"car-front","color":"#3f8cff","title":"Airport ride","sub":"Paid by you","value":"$36.00","note":"4 people"},{"icon":"bed-double","color":"#1fa968","title":"Two nights","sub":"Paid by Jo","value":"$640.00","note":"4 people"}]}]}]}],
"scenes":[
{"id":"line","title":"One line","purpose":"The problem, and the word that solves it","duration":2.6,"background":{"type":"linear","angle":115,"stops":[["#ffffff",0],["#ece6ff",0.45],["#cbbcff",1]]},"voiceover":{"text":"Four friends, one dinner. Just split it.","offset":0.15},"camera":{"scale":[[0,1],["end",1.06,"linear"]]},"energy":0.4,"sfx":[{"at":0.1,"type":"whoosh-soft","gain":-13},{"at":1.3,"type":"pop","gain":-7},{"at":2.05,"type":"click","gain":-6}],"layers":[
  {"id":"say","type":"text","role":"display","text":"Dinner for four? Just split it.","x":960,"y":540,"anchor":"c","size":114,"split":"words","enter":{"type":"mask-rise","stagger":0.055,"duration":0.42},"chips":[{"word":"split","at":1.3,"fill":{"type":"linear","angle":180,"stops":[["#8a70ff",0],["#6c4dff",1]]},"color":"#ffffff","icon":"users","press":2.05}]}]},
{"id":"close","title":"Close","purpose":"The app, near enough to touch","duration":3.2,"background":{"type":"radial","at":"68% 40%","stops":[["#6a48ff",0],["#2b1a80",0.42],["#0c0726",1]]},"transition":{"type":"push","direction":"up","duration":0.4},"voiceover":{"text":"Everyone sees the same total.","offset":0.4},"energy":0.6,"sfx":[{"at":0.1,"type":"whoosh-low","gain":-10}],"layers":[
  {"id":"set","type":"three","x":0,"y":0,"w":1920,"h":1080,"look":"noir","stage":false,"camera":{"fov":24,"position":[[0,[-2.9,3,4.3]],["end",[-1.9,1.9,5.3],"smooth"]],"lookAt":[[0,[-0.35,2.3,0]],["end",[-0.62,1.62,0],"smooth"]]},"lights":{"key":1.7,"keyFrom":[-5,5,7],"rim":9,"rimFrom":[5,3,-5],"rimColor":"#c9b8ff","environment":0.32,"room":"#24125e","ambient":0.12},"render":{"bloom":0.25,"vignette":0.05},"objects":[{"id":"phone","model":"phone","material":{"type":"metal","color":"#4a3f78","roughness":0.25,"texture":"trip"},"position":[[0,[0.35,0,0]]],"rotation":[[0,[-7,-18,14]],["end",[-4,0,9],"smooth"]]}]},
  {"id":"w","type":"text","role":"display","text":"One total.\nEveryone\nsees it.","x":130,"y":540,"anchor":"l","size":136,"color":"#ffffff","at":0.75,"split":"lines","enter":{"type":"mask-rise","stagger":0.08,"duration":0.5}}]},
{"id":"press","title":"The press","purpose":"The whole product in one action","duration":3.2,"background":{"type":"linear","angle":115,"stops":[["#ffffff",0],["#ece6ff",0.45],["#cbbcff",1]]},"transition":{"type":"zoom","duration":0.35},"voiceover":{"text":"Choose who was there, and press once.","offset":0.25},"energy":0.6,"camera":{"scale":[[0,1],[1.3,1.03,"linear"],[2.2,1.5,"travel"],["end",1.54,"linear"]],"x":[[1.3,0],[2.2,120,"travel"]],"y":[[1.3,0],[2.2,270,"travel"]]},"sfx":[{"at":0.15,"type":"whoosh-soft","gain":-12},{"at":2.55,"type":"click","gain":-5}],"layers":[
  {"id":"app","type":"ui","mode":"light","accent":"#6c4dff","bezel":"silver","x":1180,"y":560,"anchor":"c","w":470,"perspective":1800,"keys":{"y":[[0,560],[0.7,0,"soft-land"]],"rotateY":[[0,-26],["end",-7,"soft-land"]],"rotateX":[[0,14],["end",3,"soft-land"]],"rotate":[[0,6],["end",1.5,"soft-land"]]},"fillHeight":true,"blocks":[{"kind":"head","title":"Split dinner","icon":"utensils","actions":["x"]},{"kind":"figure","label":"Dinner by the river","value":"$192.00","size":58,"align":"center","at":0.3,"duration":0.7},{"kind":"segment","items":["Equally","By item","By share"],"active":0},{"kind":"list","title":"Who was there","more":"4 people","at":0.55,"rows":[{"letter":"A","round":true,"color":"#e2598b","title":"Ana","sub":"Paid the bill","value":"$48.00"},{"letter":"J","round":true,"color":"#0f8a7a","title":"Jo","sub":"@jo","value":"$48.00"},{"letter":"K","round":true,"color":"#e8870c","title":"Kit","sub":"@kit","value":"$48.00"},{"letter":"Y","round":true,"color":"#6c4dff","title":"You","sub":"Your part","value":"$48.00"}]},{"kind":"list","rows":[{"icon":"credit-card","color":"#4a4560","title":"Pay from","sub":"Everyday card","value":"•• 4021"},{"icon":"bell","color":"#4a4560","title":"Remind them","sub":"On Friday, once","on":true}]},{"kind":"space","grow":true},{"kind":"button","text":"Split four ways","icon":"users","press":2.55}]},
  {"id":"k","type":"text","role":"display","text":"Four names.\nOne press.","x":150,"y":500,"anchor":"l","size":128,"at":0.3,"until":1.75,"split":"lines","enter":{"type":"mask-rise","stagger":0.08},"exit":{"type":"mask-rise","duration":0.3}},
  {"id":"hand","type":"cursor","kind":"hand","x":1330,"y":990,"size":74,"at":1.3,"clicks":[{"at":2.55}],"keys":{"x":[[1.3,420],[2.25,0,"travel"]],"y":[[1.3,120],[2.25,0,"travel"]]}}]},
{"id":"even","title":"Even","purpose":"The answer, in two words","duration":2.4,"background":{"type":"radial","at":"68% 40%","stops":[["#6a48ff",0],["#2b1a80",0.42],["#0c0726",1]]},"transition":{"type":"iris","origin":[0.62,0.7],"duration":0.4},"voiceover":{"text":"Done. Everyone is even.","offset":0.2},"energy":0.7,"camera":{"scale":[[0,1],["end",1.06,"linear"]]},"sfx":[{"at":0.05,"type":"whoosh","gain":-11},{"at":0.95,"type":"pop","gain":-8},{"at":1.05,"type":"chime","gain":-8}],"layers":[
  {"id":"card","type":"ui","device":"card","accent":"#8f76ff","colors":{"bg":"#17112d","card":"#231b42"},"x":1390,"y":540,"anchor":"c","w":700,"h":560,"points":380,"perspective":1700,"keys":{"rotateY":[[0,-22],["end",-8,"soft-land"]],"y":[[0,240],[0.55,0,"soft-land"]]},"blocks":[{"kind":"space","h":2},{"kind":"ring","value":"4 of 4","label":"settled","share":1,"size":128,"at":0.2,"duration":0.8,"stats":[{"label":"Ana","value":"+$144","share":1,"color":"#3ddc84"},{"label":"Jo","value":"$48","share":1},{"label":"Kit","value":"$48","share":1}]},{"kind":"list","at":0.6,"rows":[{"icon":"check","color":"#1fa968","title":"Dinner by the river","sub":"Settled just now","value":"$192"}]}]},
  {"id":"e","type":"text","role":"display","text":"Everyone\nis even.","x":150,"y":540,"anchor":"l","size":180,"leading":1.12,"color":"#ffffff","at":0.2,"split":"words","enter":{"type":"mask-rise","stagger":0.06},"chips":[{"word":"even","at":0.95,"fill":"#ffffff","color":"#2b1a80","icon":"check"}]}]}]}
```

Back to [all formats](README.md)

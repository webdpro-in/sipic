---
name: Interface tour
kind: App
about: The real screen, tilted in light, one press.
say: Show how my dashboard works in fifteen seconds
---
# Interface tour

**Use it for:** Software where the screen itself is the argument.

**How to recognise it:** A real screen, tilted in soft light, a pointer, a card that lifts off the page.

## The beats

| When | What we see | How it moves |
|---|---|---|
| 0 to 1.2 s | The screen settles from a steep tilt | Fast, then very slow |
| 1.2 to 3 s | One card lifts off, the camera goes to its button, the pointer presses it | The press is the turning point |
| 3 to 5.8 s | The card becomes the result, one word opens into a button | One object, two scenes |

**Length:** 40 to 60 s. One press for each feature, five to eight of them. Never show a feature without a press.

**Look:** Pale background with two soft tints. The screen carries the brand colour.

**Sound:** Light and steady. A real click on the press.

## If it comes out wrong

- A flat screenshot in the middle of the frame. Tilt it, light its edge, let it glow underneath.
- The pointer wandering about.
- Text too small to read. Zoom in on the part that matters.

## Tested recipe

Change the words, colours, objects and screens to the product. Keep the timing and the light. It is the core of the film: repeat its middle beat until the film is long enough. The screen is a `ui` layer: fill its blocks with one true case from the product, or swap it for a `screen` layer with the user's own screenshot. Then send `scenes`, `theme` and `audio` to `create_motion_graphics`.

```json
{"theme":{"colors":{"background":"#e9ecff","surface":"#ffffff","ink":"#14163a","muted":"#5c6088","accent":"#4b3bff"},"type":{"display":{"font":"Hanken Grotesk","weight":640,"tracking":-0.042,"leading":0.98},"body":{"font":"Hanken Grotesk","weight":520}},"motion":{"ease":"expo-out","duration":0.7}},
"audio":{"music":{"mood":"confident","bpm":110,"key":"A"}},
"scenes":[
{"id":"tour","voiceover":{"text":"Write it, check it, press send.","offset":0.3},"title":"The screen","purpose":"The real product, held up to the light","duration":3.3,"background":{"type":"linear","angle":150,"stops":[["#f7f7ff",0],["#dfe2ff",0.6],["#ffd9ec",1]]},"camera":{"scale":[[0,1],[1.5,1.03,"linear"],[2.5,1.38,"travel"],["end",1.42,"linear"]],"x":[[1.5,0],[2.5,-300,"travel"]],"y":[[1.5,0],[2.5,150,"travel"]]},"sfx":[{"at":0.3,"type":"whoosh-soft","gain":-10},{"at":1.05,"type":"slide","gain":-12},{"at":2.75,"type":"click","gain":-5}],"energy":0.5,"layers":[
  {"id":"screen","type":"ui","device":"desktop","mode":"light","accent":"#4b3bff","x":1040,"y":570,"anchor":"c","w":1500,"h":940,"perspective":1900,"keys":{"rotateX":[[0,44],[1.2,17,"soft-land"],["end",9,"linear"]],"rotateY":[[0,-32],[1.2,-19,"soft-land"],["end",-10,"linear"]],"rotate":[[0,9],[1.2,3.4,"soft-land"],["end",1.4,"linear"]],"y":[[0,520],[1.1,0,"soft-land"]],"scale":[[0,0.84],[1.2,1,"soft-land"]]},"sidebar":{"brand":"Ledgerly","icon":"layers","active":1,"items":[{"icon":"house","text":"Home"},{"icon":"receipt","text":"Invoices","count":"4"},{"icon":"users","text":"Customers"},{"icon":"chart-line","text":"Reports"},{"icon":"settings","text":"Settings"}]},"blocks":[{"kind":"head","large":true,"sub":"June","title":"Invoices","actions":["search","calendar"]},{"kind":"row","widths":[1.75,1],"cols":[[{"kind":"line","card":true,"title":"Paid this month","more":"Export","points":[18,22,21,28,27,35,33,42,47,45,56,64],"h":186,"at":0.25,"duration":1.3,"tag":"$12,480","labels":["1","8","15","22","29"]}],[{"kind":"figure","label":"Waiting","value":"$3,120","delta":"2 open","note":"this week","at":0.35},{"kind":"progress","label":"Collected","share":0.8,"at":0.5}]]},{"kind":"table","at":0.55,"columns":["Customer","For","Status","Amount"],"widths":[1.3,1.3,1,0.8],"rows":[["Harbour Studio","Studio lights",{"tag":"Ready to send","color":"#4b3bff"},"$1,240.00"],["Fieldnote","Camera hire",{"tag":"Paid","color":"#12a150"},"$860.00"],["Oak & Tide","Room, two days",{"tag":"Paid","color":"#12a150"},"$540.00"],["Paper Lantern","Prints, set of six",{"tag":"Paid","color":"#12a150"},"$320.00"],["Juniper Row","Site photos",{"tag":"Draft","color":"#e8870c"},"$1,120.00"]]}]},
  {"id":"sheet","type":"ui","device":"card","mode":"light","accent":"#4b3bff","x":520,"y":715,"anchor":"c","w":560,"h":372,"points":360,"at":1,"depth":1.5,"keys":{"y":[[1,420],[1.5,0,"soft-land"]],"rotateY":[[1,-20],["end",-6,"soft-land"]]},"blocks":[{"kind":"list","plain":true,"rows":[{"letter":"H","color":"#0f766e","title":"Harbour Studio","sub":"Studio lights, two days","value":"$1,240"}]},{"kind":"text","size":15,"quiet":true,"text":"Due in 14 days. A reminder goes out on its own."},{"kind":"button","text":"Send invoice","icon":"send","press":2.75}]},
  {"id":"hand","type":"cursor","kind":"hand","x":640,"y":742,"size":84,"at":1.5,"clicks":[{"at":2.75}],"keys":{"x":[[1.5,760],[2.45,0,"travel"]],"y":[[1.5,260],[2.45,0,"travel"]]}}]},
{"id":"sent","voiceover":{"text":"And it is on its way.","offset":0.3},"title":"Sent","purpose":"The press becomes the result","duration":2.5,"background":{"type":"linear","angle":150,"stops":[["#f7f7ff",0],["#dfe2ff",0.6],["#ffd9ec",1]]},"transition":{"type":"morph","duration":0.6,"carry":[{"from":"sheet","to":"done"}]},"sfx":[{"at":0.2,"type":"whoosh","gain":-11},{"at":1.25,"type":"pop","gain":-8},{"at":1.35,"type":"chime","gain":-9}],"energy":0.7,"camera":{"scale":[[0,1],["end",1.05,"linear"]]},"layers":[
  {"id":"done","type":"ui","device":"card","mode":"light","accent":"#12a150","x":1370,"y":540,"anchor":"c","w":760,"h":640,"points":390,"perspective":1700,"keys":{"rotateY":[[0,-14],["end",-5,"smooth"]],"rotateX":[[0,6],["end",2,"smooth"]]},"blocks":[{"kind":"space","h":4},{"kind":"ring","value":"Sent","label":"just now","share":1,"size":124,"at":0.35,"duration":0.7,"stats":[{"label":"Delivered","value":"Yes","share":1,"color":"#12a150"},{"label":"Opened","value":"Yes","share":1,"color":"#12a150"},{"label":"Paid","value":"Soon","share":0.3,"color":"#4b3bff"}]},{"kind":"list","at":0.75,"rows":[{"icon":"check","color":"#12a150","title":"Harbour Studio","sub":"Studio lights, two days","value":"$1,240"}]}]},
  {"id":"say","type":"text","role":"display","text":"One press.\nIt's sent.","x":140,"y":"50%","anchor":"l","size":168,"at":0.35,"split":"words","enter":{"type":"mask-rise","stagger":0.07,"duration":0.5},"chips":[{"word":"sent","at":1.25,"fill":{"type":"linear","angle":180,"stops":[["#6a5bff",0],["#4b3bff",1]]},"color":"#ffffff","icon":"check"}],"leading":1.2}]}]}
```

Back to [all formats](README.md)

---
name: Drawn explainer
kind: Story
about: Flat drawings, one line that connects every step.
say: Explain how our delivery works in thirty seconds
---
# Drawn explainer

**Use it for:** A service with steps: how it works, what happens next, why it is safe.

**How to recognise it:** Flat drawings, few colours, a character or vehicle that carries the story from left to right.

## The beats

| When | What we see | How it moves |
|---|---|---|
| step 1 | Where it starts | The hero arrives, takes something |
| step 2 | The journey | The world moves, the hero stays in place |
| step 3 | Where it ends | Everything stops together |

**Length:** 40 to 60 s. Three steps, at most five, about ten seconds each, with a narrator.

**Look:** Four flat colours and one dark one. No outlines, or outlines everywhere.

**Sound:** A narrator leads. Change the words on screen as the voice says them.

## If it comes out wrong

- A new drawing style in each scene.
- Icons in place of a story. Draw the place, not a symbol of it.
- Things moving at different speeds along the same road.

## Tested recipe

Change the words, colours, objects and screens to the product. Keep the timing and the light. It is the core of the film: repeat its middle beat until the film is long enough. Then send `scenes`, `theme` and `audio` to `create_motion_graphics`.

```json
{"theme":{"colors":{"background":"#fdeecb","surface":"#ffffff","ink":"#16324a","muted":"#54697a","accent":"#ff5b3a"},"type":{"display":{"font":"Outfit","weight":640,"tracking":-0.035,"leading":1},"body":{"font":"Outfit","weight":500}},"motion":{"ease":"expo-out","duration":0.6}},
"audio":{"music":{"mood":"playful","bpm":104,"key":"D"}},
"scenes":[
{"id":"street", "voiceover": { "text": "You order. We cook it. And it arrives at your door, still hot.", "offset": 0.5 },"title":"The street","purpose":"Three steps in one ride","duration":6,"background":{"type":"linear","angle":180,"stops":[["#ffe1a6",0],["#fff3d6",0.75]]},"layers":[
  {"id":"sun","type":"shape","kind":"ellipse","x":1580,"y":420,"w":420,"h":420,"anchor":"c","fill":"#ff9d5c","keys":{"y":[[0,240],[1.6,0,"expo-out"],["end",-50,"linear"]]}},
  {"id":"far","type":"svg","x":0,"y":470,"w":4200,"h":400,"keys":{"x":[[0,0],["end",-700,[0.4,0,0.5,1]]]},"markup":"<svg viewBox='0 0 4200 400'><g fill='#ffcf92'><path d='M0 400V210H180V130H360V400Z'/><path d='M420 400V90H560V40H640V90H760V400Z'/><path d='M860 400V180H1160V400Z'/><path d='M1200 400V60H1420V400Z'/><path d='M1500 400V220L1620 120L1740 220V400Z'/><path d='M1820 400V100H2060V400Z'/><path d='M2120 400V200H2420V400Z'/><path d='M2480 400V50H2660V400Z'/><path d='M2740 400V170H3000V400Z'/><path d='M3080 400V110H3280V400Z'/><path d='M3360 400V210H3700V400Z'/><path d='M3760 400V80H4000V400Z'/></g></svg>"},
  {"id":"near","type":"svg","x":0,"y":330,"w":5200,"h":560,"keys":{"x":[[0,0],[1.5,0],[2.6,-1480,"cubic-in-out"],[3.3,-1700,"linear"],[4.5,-3180,"cubic-in-out"]]},"markup":"<svg viewBox='0 0 5200 560'><g><rect x='980' y='90' width='620' height='470' rx='14' fill='#1f7a74'/><path d='M940 90H1640V170C1640 200 1580 200 1580 170C1580 200 1500 200 1500 170C1500 200 1420 200 1420 170C1420 200 1340 200 1340 170C1340 200 1260 200 1260 170C1260 200 1180 200 1180 170C1180 200 1100 200 1100 170C1100 200 1020 200 1020 170C1020 200 940 200 940 170Z' fill='#ff5b3a'/><rect x='1040' y='240' width='300' height='200' rx='12' fill='#ffe9b8'/><path d='M1130 400H1250L1240 330H1140Z' fill='#ff5b3a'/><path d='M1165 310C1155 295 1175 290 1165 272M1210 310C1200 295 1220 290 1210 272' stroke='#1f7a74' stroke-width='8' fill='none' stroke-linecap='round'/><rect x='1390' y='240' width='150' height='320' rx='12' fill='#12524e'/><circle cx='1515' cy='410' r='10' fill='#ffe9b8'/></g><g><path d='M2000 560V380C1900 380 1890 250 1980 230C1980 130 2130 120 2150 220C2250 230 2250 370 2150 380H2060V560Z' fill='#4fa36b'/><path d='M2560 560V330C2450 330 2440 180 2540 160C2550 50 2710 50 2720 160C2820 180 2810 330 2710 330H2630V560Z' fill='#3b8a58'/><path d='M2330 560V440C2270 440 2265 370 2320 360C2325 300 2405 300 2410 360C2465 370 2460 440 2400 440H2365V560Z' fill='#6bbd82'/></g><g><path d='M4060 250L4420 20L4780 250V560H4060Z' fill='#fff8e6'/><path d='M4020 262L4420 4L4820 262' stroke='#ff5b3a' stroke-width='44' fill='none' stroke-linejoin='round' stroke-linecap='round'/><rect x='4160' y='300' width='180' height='150' rx='12' fill='#8fd0e8'/><path d='M4250 300V450M4160 375H4340' stroke='#fff8e6' stroke-width='10'/><rect x='4480' y='300' width='180' height='260' rx='12' fill='#16324a'/><circle cx='4630' cy='440' r='10' fill='#ffd166'/></g></svg>"},
  {"id":"road","type":"shape","kind":"rect","x":0,"y":888,"w":1920,"h":192,"fill":"#16324a"},
  {"id":"dash","type":"path","x":0,"y":984,"w":7000,"h":8,"d":"M0 4H7000","stroke":"#ffd166","strokeWidth":8,"dash":[90,70],"keys":{"x":[[0,0],[1.5,0],[2.6,-1480,"cubic-in-out"],[3.3,-1700,"linear"],[4.5,-3180,"cubic-in-out"]]}},
  {"id":"rider","type":"svg","x":330,"y":560,"w":520,"h":400,"keys":{"x":[[0,-900],[1.1,0,"expo-out"],[4.5,0],[5.1,160,"ease-out"]],"rotate":[[1.45,0],[1.7,-5,"ease-out"],[2.4,0,"smooth"],[4.0,0],[4.4,4,"ease-out"],[4.7,0,"spring-soft"]]},"parts":[{"select":"#w1","origin":"center","keys":{"rotate":[[0,-900],[1.1,0,"expo-out"],[1.5,0],[2.6,1100,"cubic-in-out"],[3.3,1260,"linear"],[4.5,2300,"cubic-in-out"]]}},{"select":"#w2","origin":"center","keys":{"rotate":[[0,-900],[1.1,0,"expo-out"],[1.5,0],[2.6,1100,"cubic-in-out"],[3.3,1260,"linear"],[4.5,2300,"cubic-in-out"]]}},{"select":"#food","at":1.35,"enter":{"type":"drop","distance":240,"duration":0.45,"ease":"ease-in"}}],"markup":"<svg viewBox='0 0 520 400'><path d='M120 320H330L372 180' stroke='#ff5b3a' stroke-width='30' fill='none' stroke-linecap='round' stroke-linejoin='round'/><path d='M352 128H408' stroke='#16324a' stroke-width='18' stroke-linecap='round'/><path d='M400 320L364 150' stroke='#ff5b3a' stroke-width='24' stroke-linecap='round'/><path d='M60 300C70 230 170 230 210 300Z' fill='#ff5b3a'/><path d='M130 236H236V212H120Z' fill='#16324a'/><path d='M196 214L250 268L262 322' stroke='#16324a' stroke-width='36' fill='none' stroke-linecap='round' stroke-linejoin='round'/><path d='M190 216L214 108' stroke='#1f7a74' stroke-width='62' stroke-linecap='round'/><path d='M224 122L300 158L366 134' stroke='#f2b48a' stroke-width='22' fill='none' stroke-linecap='round' stroke-linejoin='round'/><circle cx='232' cy='54' r='36' fill='#f2b48a'/><path d='M190 52C190 8 274 4 278 46L286 56H192Z' fill='#ffd166'/><g id='food'><rect x='54' y='120' width='112' height='104' rx='14' fill='#ffd166'/><path d='M54 158H166' stroke='#16324a' stroke-width='8'/><path d='M96 188H126' stroke='#16324a' stroke-width='10' stroke-linecap='round'/></g><g id='w1'><circle cx='110' cy='326' r='54' fill='#16324a'/><circle cx='110' cy='326' r='26' fill='#fdeecb'/><path d='M110 300V352M84 326H136' stroke='#16324a' stroke-width='8'/></g><g id='w2'><circle cx='410' cy='326' r='54' fill='#16324a'/><circle cx='410' cy='326' r='26' fill='#fdeecb'/><path d='M410 300V352M384 326H436' stroke='#16324a' stroke-width='8'/></g></svg>"},
  {"id":"say","type":"text","role":"display","text":"We cook it.","x":130,"y":190,"anchor":"l","size":170,"enter":{"type":"mask-rise"},"swap":[{"at":2.0,"text":"We ride it."},{"at":4.35,"text":"You eat it hot."}]}],
 "sfx":[{"at":0.5,"type":"slide","gain":-10},{"at":1.75,"type":"pop","gain":-6},{"at":2.1,"type":"whoosh-soft","gain":-9},{"at":3.9,"type":"whoosh-soft","gain":-10},{"at":4.6,"type":"chime","gain":-8}],"energy":0.6}]}
```

Back to [all formats](README.md)

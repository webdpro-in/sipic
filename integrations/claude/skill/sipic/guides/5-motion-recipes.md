# Step 5. Build the motion

First call `get_production_guide` with `layers`, then `craft`. Then build all scenes with `create_motion_graphics`.

Pick the recipe that fits what the reference does. Change the words, sizes, colours and times to your beat plan. Every recipe is for a 1920x1080 frame and is tested.

| The reference does this | Recipe |
|---|---|
| A thing becomes the next thing | A |
| The camera flies through layers | B |
| Focus moves from near to far | C |
| Words come in one by one, then change in place | D |
| A card floats and turns in light | E |
| A pointer presses a button and something happens | F |
| Many small things build one picture | G |
| A number counts, a bar fills | H |

## A. One object, two scenes: a button becomes a card

`carry` names the object in the last scene and the object it becomes. Place, size, corners, colour and angle travel together. Chain it: the card becomes a dot, the dot becomes the logo.

```json
[
  {"id":"press","title":"Press","purpose":"One button, one choice","duration":1.4,"layers":[
    {"id":"button","type":"shape","kind":"rect","x":"50%","y":"50%","anchor":"c","w":420,"h":130,"radius":65,"fill":"accent","enter":{"type":"scale","duration":0.5}},
    {"id":"word","type":"text","role":"heading","text":"Send","x":"50%","y":"50%","anchor":"c","size":52,"color":"surface","at":0.15,"enter":{"type":"fade"}}]},
  {"id":"card","title":"Card","purpose":"The answer opens from the button","duration":1.8,"transition":{"type":"morph","duration":0.9,"carry":[{"from":"button","to":"panel"}]},"layers":[
    {"id":"panel","type":"shape","kind":"rect","x":1260,"y":540,"anchor":"c","w":760,"h":620,"radius":36,"rotateY":-18,"rotateX":8,"fill":"surface","edge":{"colors":["accent","ink/20"],"width":2},"glow":{"colors":["accent"],"blur":90,"y":50,"opacity":0.35}},
    {"id":"line","type":"text","role":"display","text":"On its way.","x":130,"y":"50%","anchor":"l","size":130,"at":0.45,"split":"words","enter":{"type":"blur","stagger":0.08}}]}
]
```

## B. Fly through layers

Near layers rush past, far ones arrive. `z` is the distance towards the camera.

```json
[
  {"id":"start","title":"Start","purpose":"Where we begin","duration":1.2,"layers":[
    {"id":"a","type":"text","role":"display","text":"Every order","x":"50%","y":"50%","anchor":"c","size":170,"enter":{"type":"blur"}}]},
  {"id":"fly","title":"Fly","purpose":"Travel to the one that matters","duration":2.2,"transition":{"type":"fly","duration":0.9},"camera":{"z":[[0,0],["end",1100,"cinematic"]],"focus":[[0,-700]],"aperture":[[0,12]]},"layers":[
    {"id":"far","type":"text","role":"display","text":"Yours","x":"50%","y":"50%","anchor":"c","size":150,"z":-700},
    {"id":"left","type":"shape","kind":"rect","x":300,"y":320,"anchor":"c","w":300,"h":380,"radius":30,"fill":"accent","z":300},
    {"id":"right","type":"shape","kind":"rect","x":1640,"y":780,"anchor":"c","w":300,"h":380,"radius":30,"fill":"surface","z":500}]}
]
```

## C. Pull focus from near to far

```json
[
  {"id":"focus","title":"Focus","purpose":"First the detail, then the whole","duration":2.6,"camera":{"focus":[[0,300],[0.9,300],[1.7,-500,"cinematic"]],"aperture":[[0,16]],"scale":[[0,1],["end",1.05,"linear"]]},"layers":[
    {"id":"back","type":"shape","kind":"rect","x":1180,"y":520,"anchor":"c","w":980,"h":620,"radius":34,"fill":"surface","edge":{"colors":["accent","ink/15"]},"z":-500},
    {"id":"front","type":"text","role":"display","text":"Paid","x":420,"y":720,"anchor":"c","size":210,"z":300,"allowOverlap":true}]}
]
```

## D. Words arrive one by one, then change in place

```json
[
  {"id":"words","title":"Words","purpose":"Say it, then turn it","duration":2.4,"layers":[
    {"id":"say","type":"text","role":"display","text":"Late again?","x":140,"y":"50%","anchor":"l","size":180,"split":"words","enter":{"type":"blur","duration":0.6,"stagger":0.12},"swap":[{"at":1.2,"text":"Never late."}],"fill":{"type":"linear","angle":90,"stops":[["ink",0],["accent",1]]}}]}
]
```

## E. A lit card that settles from a tilt

Come in fast, then keep a slow turn. The slow turn keeps the hold alive.

```json
[
  {"id":"lit","title":"Lit card","purpose":"The product, held up to the light","duration":2.4,"camera":{"scale":[[0,1],["end",1.05,"linear"]]},"layers":[
    {"id":"card","type":"shape","kind":"rect","x":"50%","y":"50%","anchor":"c","w":900,"h":560,"radius":40,"fill":"surface","edge":{"colors":["accent","surface"],"width":2},"glow":{"colors":["accent"],"blur":120,"y":70,"opacity":0.4},"enter":{"type":"fade","duration":0.35},"keys":{"rotateX":[[0,34],[0.9,10,"expo-out"],["end",6,"linear"]],"rotateY":[[0,-26],[0.9,-12,"expo-out"],["end",-6,"linear"]],"scale":[[0,0.82],[0.9,1,"expo-out"]]}}]}
]
```

With a real screen, use `{"type":"screen","asset":"…","frame":"window"}` with the same `keys`, `edge` and `glow`.

## F. The pointer causes it

The press at 0.9 s starts everything after it. Never let a pointer wander without a result.

```json
[
  {"id":"cause","title":"Cause","purpose":"One press starts the rest","duration":2.4,"layers":[
    {"id":"key","type":"shape","kind":"rect","x":"50%","y":"50%","anchor":"c","w":460,"h":140,"radius":70,"fill":"accent","keys":{"scale":[[0.85,1],[0.95,0.94,"ease-out"],[1.2,1,"expo-out"]],"w":[[1.05,460],[1.7,1100,"expo-in-out"]]}},
    {"id":"ask","type":"text","role":"heading","text":"Book it","x":"50%","y":"50%","anchor":"c","size":56,"color":"surface","until":1.15,"exit":{"type":"fade","duration":0.2}},
    {"id":"done","type":"text","role":"heading","text":"Booked for Tuesday","x":"50%","y":"50%","anchor":"c","size":56,"color":"surface","at":1.45,"enter":{"type":"blur"}},
    {"id":"hand","type":"cursor","kind":"hand","x":1060,"y":590,"size":90,"clicks":[{"at":0.9}],"keys":{"x":[[0,420],[0.8,0,"glide"]],"y":[[0,300],[0.8,0,"glide"]]}}],
   "sfx":[{"at":0.9,"type":"click","gain":-8},{"at":1.4,"type":"whoosh-soft","gain":-12}]}
]
```

## G. Many small things build one picture

```json
[
  {"id":"many","title":"Many","purpose":"Scale you can feel","duration":2.2,"camera":{"scale":[[0,1.25],["end",1,"cinematic"]]},"layers":[
    {"id":"grid","type":"cloner","x":"50%","y":"50%","count":[9,5],"gap":[200,190],"order":"center","stagger":0.02,"accent":{"indices":[22],"patch":{"fill":"accent"}},"child":{"id":"tile","type":"shape","kind":"rect","w":150,"h":140,"radius":24,"fill":"surface","enter":{"type":"scale","duration":0.5}}}]}
]
```

## H. A number counts while a bar fills

Use only a number that the product's own material states.

```json
[
  {"id":"count","title":"Count","purpose":"Proof","duration":2.2,"layers":[
    {"id":"total","type":"number","from":0,"to":24,"duration":1.3,"suffix":" hours","role":"display","x":140,"y":470,"anchor":"l","size":220},
    {"id":"rail","type":"shape","kind":"rect","x":140,"y":700,"w":1640,"h":26,"radius":13,"fill":"ink/12"},
    {"id":"bar","type":"shape","kind":"rect","x":140,"y":700,"w":1640,"h":26,"radius":13,"fill":"accent","keys":{"w":[[0,26],[1.3,1640,"expo-out"]]}}]}
]
```

## Timing that feels professional

- Arrive in 0.5 to 0.9 s with `expo-out` or `glide`. Leave in 0.25 to 0.45 s. Camera moves take 1.2 to 2.5 s with `cinematic`.
- Start things 0.06 to 0.12 s apart. Never all at once.
- Match the curve. If the reference snaps, use `expo-out`. If it floats, use `glide`. If it bounces, use `spring`.
- Something new every beat. A slow push or turn fills the rest.
- Use the same length as the plan. Late words are the most common reason a film feels slow.

Next: [6-sound-and-voice.md](6-sound-and-voice.md)

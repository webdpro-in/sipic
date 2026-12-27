# Extra guide. Realistic light and objects

Open this in step 4 when the reference shows real things: a phone, a laptop, a bottle, metal, glass, a room, a desk. First call `get_production_guide` with `realism`. It lists every ready object, light set-up and material.

## Read the light before you build

Write down four things about each reference beat:

1. Where is the bright side, and how soft is the shadow?
2. What colour is the room? Shadows take that colour.
3. How blurred is the back?
4. Is there one small, very bright spot?

Then pick the nearest `look`, and change only what differs.

| The reference looks like this | Start from |
|---|---|
| Friendly, one soft colour, toy-like | `studio`, `clay` or `candy` |
| Hard sun, long shadows | `sunlight` |
| Black, thin bright edges, metal | `noir` |
| Warm, rich, beauty product | `gold` |
| Dark mirror floor, two coloured lights | `neon` |
| Clean shop picture | `white` |
| Evening with lamps | `dusk` |
| One deep colour, side light | `ink` |

## Screens on real devices

1. Use the user's real screenshots when there are any.
2. If not, draw the screen with `draw_picture`. Say that its data is only an example.
3. Put it on a `phone`, `tablet`, `laptop` or `monitor` with `material.texture`. Change it during the shot with `material.swap`.

Lettering on a product: `draw_picture` with `background: "transparent"`, then `material.alpha: true`.

## I. A bottle in a warm studio

```json
[
  {"id":"bottle","title":"Bottle","purpose":"The product in good light","duration":2.6,"layers":[
    {"id":"set","type":"three","x":0,"y":0,"w":1920,"h":1080,"look":"gold","camera":{"fov":30,"position":[[0,[-1.6,2,8.4]],["end",[1.2,1.8,7.6],"smooth"]],"lookAt":[[0,[0,1.4,0]]]},"objects":[
      {"id":"stone","model":"podium","material":{"type":"clay","color":"#d8c3a5"},"position":[[0,[0,-1.6,0]]]},
      {"id":"serum","model":"dropper","material":{"type":"glass","color":"#e0a24a"},"accent":"#2b2320","position":[[0,[0,-0.6,0]]],"rotation":[[0,[0,-24,0]],["end",[0,16,0],"smooth"]]},
      {"id":"petals","model":"petal","material":{"type":"skin","color":"#f3b9a6"},"position":[[0,[0,1.4,0]]],"scatter":{"count":26,"area":[4,2.4,2],"drift":[0,-0.25,0],"spin":30,"hollow":1.3}}]}]}
]
```

## J. Metal, very close, with light running along the edge

The spot moves. The object hardly does. `aperture` blurs the far side.

```json
[
  {"id":"edge","title":"Edge","purpose":"Material before shape","duration":1.6,"background":"#000000","layers":[
    {"id":"macro","type":"three","x":0,"y":0,"w":1920,"h":1080,"stage":false,"camera":{"fov":30,"position":[[0,[2.9,1.5,2.9]],["end",[2.7,1.35,3.1],"smooth"]],"lookAt":[[0,[1.1,0,0.8]]],"focus":[[0,[1.3,0,1]]],"aperture":2},"lights":{"key":1.7,"keyFrom":[-4,6,2],"softness":0.9,"sky":0.35,"rim":3.2,"rimFrom":[5,3,-6],"environment":1.5,"room":"#0b0d13","ambient":0.02,"spots":[{"position":[[0,[-1,3,5]],["end",[5,3,3],"smooth"]],"to":[[0,[1.2,0,0.8]]],"color":"#eef3ff","power":140,"angle":34,"edge":1}]},"objects":[
      {"id":"lower","geometry":"slab","size":[3,2.2,0.47,0.3,0.05],"material":{"type":"metal","color":"#8f95a1","roughness":0.4},"position":[[0,[0,-0.25,0]]],"rotation":[[0,[-90,0,0]]]},
      {"id":"upper","geometry":"slab","size":[3,2.2,0.47,0.3,0.05],"material":{"type":"metal","color":"#8f95a1","roughness":0.4},"position":[[0,[0,0.25,0]]],"rotation":[[0,[-90,0,0]]]},
      {"id":"lamp","geometry":"sphere","size":[0.06],"material":{"type":"gloss","color":"#ff6a1f","emissive":"#ff6a1f","glow":0.6},"position":[[0,[1.1,-0.25,1.12]]]}]}]}
]
```

## K. A toy room around a phone

Use `material.texture` on the phone with your own screen. One colour family for the room, one object that breaks it.

```json
[
  {"id":"room","title":"Room","purpose":"The app at home","duration":2,"background":"#d9c6ff","layers":[
    {"id":"set","type":"three","x":0,"y":0,"w":1920,"h":1080,"look":"studio","camera":{"fov":30,"position":[[0,[2.3,2.2,9.6]],["end",[0.8,2,8.9],"ease-out"]],"lookAt":[[0,[0,1.5,0]]]},"stage":{"color":"#d9c6ff","floor":0,"back":-6,"curve":1.2,"roughness":0.85},"objects":[
      {"id":"ribs","geometry":"capsule","size":[0.23,9],"material":{"type":"satin","color":"#d9c9ff"},"position":[[0,[5,2,-5.2]]],"repeat":{"count":[12,1,1],"gap":[0.5,0,0]}},
      {"id":"stand","geometry":"slab","size":[2.1,3.3,0.1,0.2,0.03],"material":{"type":"glass","color":"#c4b6ff","depth":9,"roughness":0.1},"position":[[0,[0,1.62,-0.32]]],"rotation":[[0,[-9,0,0]]]},
      {"id":"phone","model":"phone","material":{"type":"gloss","color":"#2a1740"},"accent":"#ffb02e","position":[[0,[0,0.12,0]]],"rotation":[[0,[-9,0,0]]]},
      {"id":"ball","geometry":"sphere","size":[0.8],"material":{"type":"clay","color":"#ff9a2e","grain":"speckle","bump":0.6},"position":[[0,[-2.7,0.8,0.3]]]},
      {"id":"small","geometry":"sphere","size":[0.3],"material":{"type":"gloss","color":"#b7a2ff"},"position":[[0,[2.7,0.3,0.6]]]}]}]}
]
```

## L. Letters that glow into place, over light from below

```json
[
  {"id":"glow","title":"Glow","purpose":"A name in the dark","duration":2.4,"background":"#04060f","layers":[
    {"id":"rise","type":"shader","x":0,"y":0,"w":1920,"h":1080,"preset":"horizon","depth":0,"colors":["#d9f1ff","#2f8dff","#4327ff","#04060f"],"params":[0.5,[[0,0.9],["end",0.7,"smooth"]],1.1,0.5]},
    {"id":"name","type":"text","role":"display","text":"Good night","x":"50%","y":430,"anchor":"c","size":150,"color":"#ffffff","split":"chars","enter":{"type":"light","color":"#5fa8ff","duration":0.6,"stagger":0.03}}]}
]
```

## Flying into a laptop

Use one scene and one camera move. Show the desk, travel to about 1.7 units from the part that matters, drift down the page, travel back. Take 1.2 s or more for each flight, with `cubic-in-out`. A faster flight feels like a cut. Keep `aperture` under 1 while people read.

## Signs that it is not real yet

- The object floats: no shadow touches it.
- Everything is equally sharp.
- The darkest part is grey, or there is no small highlight.
- One plain colour covers a large area without any change of light.

Fix the light first. Add objects last.

Sipic does not draw people, live footage, smoke or water that flows. If the reference has them, use the user's own clips, or answer the beat with an object that has the same size, light and movement.

Back to [5-motion-recipes.md](5-motion-recipes.md)

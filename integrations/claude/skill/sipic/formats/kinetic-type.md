---
name: Kinetic type
kind: Words and brand
about: Big words that hit on the beat.
say: Turn my message into big moving words
---
# Kinetic type

**Use it for:** A message with no product to show: an opinion, a campaign, a job advert.

**How to recognise it:** Huge heavy letters, flat colours that change on the beat, one to three words at a time.

## The beats

| When | What we see | How it moves |
|---|---|---|
| each beat | One word or a short pair | It does what it means: a wall of scrolling words, a word that jumps |
| last 2 s | The word that matters | Bends, then gets underlined |

**Length:** 40 to 60 s. One idea every 0.5 to 1.5 s, in four or five groups with a new colour for each.

**Look:** Three flat colours and black. One very heavy typeface, letters close together.

**Sound:** Set the tempo first, 120 or more. Every change lands on a beat.

## If it comes out wrong

- All words arriving in the same way. Each one needs its own move.
- Sentences. If it needs a comma, split it.
- Letters cut off at the edge by mistake. Cut boldly or not at all.

## Tested recipe

Change the words, colours, objects and screens to the product. Keep the timing and the light. It is the core of the film: repeat its middle beat until the film is long enough. Then send `scenes`, `theme` and `audio` to `create_motion_graphics`.

```json
{"theme":{"colors":{"background":"#ffde3d","surface":"#ffffff","ink":"#101010","muted":"#4c4720","accent":"#ff3d2e"},"type":{"display":{"font":"Archivo","weight":860,"tracking":-0.055,"leading":0.86},"body":{"font":"Archivo","weight":600}},"motion":{"ease":"expo-out","duration":0.4,"motionBlur":1}},
"audio":{"music":{"mood":"driving","bpm":124,"key":"E"}},
"scenes":[
{"id":"one","voiceover":{"text":"Stop.","offset":0.05},"title":"Stop","purpose":"One word fills the frame","duration":0.97,"background":"#ffde3d","sfx":[{"at":0.05,"type":"impact","gain":-5}],"energy":0.8,"layers":[
  {"id":"a","type":"text","role":"display","text":"STOP","x":"50%","y":"50%","anchor":"c","size":600,"keys":{"scale":[[0,1.7],[0.28,1,"expo-out"],["end",0.94,"linear"]]}}]},
{"id":"two","title":"Scrolling","purpose":"The words do what they say","duration":1.45,"background":"#101010","transition":{"type":"push","direction":"up","duration":0.22},"sfx":[{"at":0.2,"type":"whoosh","gain":-8},{"at":1.05,"type":"tick","gain":-6}],"energy":0.85,"layers":[
  {"id":"col","type":"cloner","x":"50%","y":"50%","count":[1,7],"gap":[0,250],"allowOverlap":true,"keys":{"y":[[0,700],["end",-560,[0.3,0,0.2,1]]]},"stagger":0,"accent":{"indices":[4],"patch":{"color":"#ffde3d","outline":0}},"child":{"id":"r","type":"text","role":"display","text":"SCROLLING","size":290,"color":"#ffffff","outline":3,"decorative":true}}]},
{"id":"three","voiceover":{"text":"Your idea","offset":0.1},"title":"Your idea","purpose":"Turn to the viewer","duration":1.45,"background":"#ff3d2e","transition":{"type":"wipe","direction":"right","duration":0.24},"sfx":[{"at":0.05,"type":"impact","gain":-8},{"at":0.25,"type":"impact","gain":-7},{"at":0.5,"type":"pop","gain":-4}],"energy":0.9,"camera":{"scale":[[0,1],["end",1.1,"linear"]],"rotate":[[0,1.5],["end",-1.5,"linear"]]},"layers":[
  {"id":"y","type":"text","role":"display","text":"YOUR","x":90,"y":60,"size":430,"color":"#101010","enter":{"type":"slide-left","distance":900,"duration":0.45}},
  {"id":"i","type":"text","role":"display","text":"IDEA","x":1830,"y":560,"anchor":"tr","size":430,"color":"#ffde3d","at":0.2,"enter":{"type":"slide-right","distance":900,"duration":0.45}},
  {"id":"dot","type":"shape","kind":"ellipse","x":1560,"y":270,"w":290,"h":290,"anchor":"c","fill":"#ffffff","at":0.48,"enter":{"type":"scale","ease":"spring-snappy","duration":0.5}}]},
{"id":"four","voiceover":{"text":"moves.","offset":0.9},"title":"Moves","purpose":"The last word proves it","duration":2.1,"background":"#ffde3d","transition":{"type":"iris","origin":[0.8125,0.25],"duration":0.4,"color":"#ffffff"},"camera":{"rotate":[[0,-5],["end",2,"smooth"]],"scale":[[0,1.12],["end",1,"expo-out"]]},"sfx":[{"at":0.12,"type":"riser","gain":-14},{"at":1.05,"type":"impact","gain":-4}],"energy":1,"layers":[
  {"id":"m","type":"text","role":"display","text":"MOVES","x":"50%","y":"50%","anchor":"c","size":470,"split":"chars","enter":{"type":"flip","duration":0.6,"stagger":0.06},"keys":{"scaleY":[[0.9,1],[1.12,1.35,"expo-out"],[1.4,1,"spring-snappy"]]}},
  {"id":"u","type":"shape","kind":"rect","x":190,"y":850,"w":1540,"h":56,"fill":"#ff3d2e","at":0.95,"enter":{"type":"wipe-right","duration":0.35}}]}]}
```

Back to [all formats](README.md)

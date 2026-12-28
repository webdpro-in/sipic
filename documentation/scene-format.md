# Scene format

This is the reference the assistant reads before building scenes.

```text
# Film format
Coordinates are pixels in the film's own frame (1920x1080 for a landscape film), origin top left. Numbers or "50%".
Scene: {id,title,purpose,duration,background?,transition?,camera?,layers[],voiceover?:{text,offset?,speed?},sfx?:[{at,type,gain?,pan?}],energy?:0..1}
Times are seconds from the scene start, or: "50%", "end-0.6", "vo:word", "vo:word#2+0.2" (the moment the narrator says it), "beat:4" (music grid). Prefer vo: cues so pictures land on the words.
Colours: theme names ("ink","accent"), "accent/40" for 40% alpha, or hex. Fill can be {type:"linear"|"radial",angle?,at?,stops:[[colour,0..1],...]}.
transition describes how THIS scene arrives and plays over its first moments while the previous scene continues beneath: {type: cut|fade|dip|push|cover|reveal|wipe|iris|zoom|whip|split|bars|blur|morph|fly, duration?, direction?: left|right|up|down, ease?, color?, origin?:[x,y], carry?}
morph: {type:"morph",duration:0.9,carry:[{from:"layer in the previous scene",to:"layer in this scene"}]} takes one object from its place in the last scene to its place in this one: position, size, radius, colour, 3D angle and turn all travel together while everything else clears. Both must be top-level layers. Best between shape, image, screen and video (a button becomes a card, a card becomes a phone, a dot becomes a logo); text, icons and groups are scaled. The carried layer needs no enter in this scene and no exit in the last. This is how a film flows without cuts: chain it through several scenes.
fly: the camera dives through the last scene into this one; near layers rush past and blur.
camera: {x?,y?,scale?,rotate?,z?,rotateX?,rotateY?,focus?,aperture?} each a keyframe list; moves the whole stage. A layer's depth (0 fixed, 1 normal, >1 nearer) gives parallax.
Fly-through and depth of field: give layers a z (px towards the camera, e.g. -900 far, 0, 600 near) and move camera.z (e.g. [[0,0],["end",1400,"cinematic"]]): near layers grow, pass the lens and are gone while far ones arrive. camera.focus is the z that is sharp and camera.aperture (6 to 20) how fast everything else blurs; key focus to pull it from one layer to the next. Keep camera.rotateX and rotateY at 0 when a morph starts or ends.

Every layer: {id,type,x,y,w?,h?,anchor?: tl|t|tr|l|c|r|bl|b|br, at?,until?,enter?,exit?,keys?,opacity?,rotate?,rotateX?,rotateY?,scale?,blur?,depth?,blend?,clip?:{shape:rect|circle|path,radius?,d?}}
enter/exit: {type: none|fade|rise|drop|slide-left|slide-right|scale|pop|blur|wipe-right|wipe-left|wipe-up|wipe-down|iris|mask-rise|mask-drop|type|track|flip|skew-rise|draw|zoom-out, duration?, ease?, distance?, stagger?, order?: forward|reverse|center|edges|random}
glow: {colors:[1-3],blur,y,spread,opacity} soft coloured light under any layer. edge: {colors:[1-4],width,angle} gradient rim on shape, image, screen, video. Together they turn a flat white card into a lit object.
motionBlur: 1 follows the layer's real speed like a camera shutter. Set theme.motion.motionBlur: 1 to give it to everything.
z and keys.z: distance towards the camera in px.
keys: {x,y,z,scale,scaleX,scaleY,rotate,rotateX,rotateY,opacity,blur,w,h,trimStart,trimEnd,radius: [[time,value,ease?],...]}. x and y keys are offsets from the layer's own position; the ease describes the move into that key.
follow: {d,at,duration,ease,from,to,orient}: the layer travels along an SVG path (path coordinates are added to x,y; use anchor c). With the same at, duration and ease as a path layer's draw, it rides the drawing tip.
ease: linear|ease-in|ease-out|ease-in-out|smooth|quart-out|expo-out|expo-in|expo-in-out|quint-in-out|cubic-in-out|cinematic|glide|anticipate|overshoot|spring|spring-soft|spring-snappy|hold or [x1,y1,x2,y2]. "hold" jumps.

text: text ("\n" breaks, *word* = emphasis), role: display|heading|body|label|mono, size,weight,color,align,tracking,leading,case,italic,font, split: none|lines|words|chars (with enter), emphasis:{color,font,italic,weight,mark:underline|highlight|strike|box,markColor,markAt}, fill:{type:"linear",angle,stops} for gradient letters (also emphasis.fill and theme.emphasis.fill), shine:{at,duration,color} for light passing through the letters once, swap:[{at,text}] to replace a line in place, fit:true, outline, marquee: px/s.
number: from,to,duration,decimals,prefix,suffix,locale ("en-IN" groups in lakhs) + text style.
shape: kind rect|ellipse|line|ring|polygon, fill,stroke,strokeWidth,radius,sides,dash,trimStart,trimEnd,shadow. A line runs from 0,0 to w,h.
path: d (coordinates 0..w,0..h or set viewBox), stroke,strokeWidth,fill,dash, morph:[{at,d,duration}], runners:{count,size,color,period} for dots travelling along it. enter "draw" draws it on.
svg: markup or asset. Your own illustration. parts:[{select:"#id"|".class",at,enter,exit,keys,origin}] animates pieces independently. Use var(--accent), var(--ink), var(--muted)... for theme colours. This is the strongest tool for original diagrams and illustration.
icon: name (Lucide, e.g. "scan-line"), size,color,strokeWidth; enter "draw" works well.
image: asset, fit, radius, treatment:{type:mono|duotone|tint,dark,light,amount}, pan:{from:{scale,x,y},to:{...}}.
screen: a real product screenshot or screen recording (for a recording: start, rate). asset, frame: none|window|browser|phone|tablet, label, w (h follows the picture unless set), focus:[{at,duration,x,y,scale}] flies a camera into the picture (x,y 0..1 are the point to centre), highlights:[{at,until,rect:[x,y,w,h] 0..1,style:outline|spotlight|lift,scale?}], cursor:[{at,x,y,click}], cursorStyle:arrow|hand. rotateX/rotateY tilt it in space.
video: asset,start,rate,fit,radius.
chart: kind line|area|bar|hbar|donut, data:[{label,value,color?}], values,labels,highlight,format:{prefix,suffix,decimals,locale}; set illustrative:true if not real product data.
shader: preset contour|halftone|flow|lines|beam|horizon|crescent|dust|grid|mesh|silk (params: up to 4 numbers or keyframe lists: beam [x,width,length,tilt], horizon [x,top,radius,glow], crescent [x,y,radius,thickness], dust [cell,size,rise], grid [cell,line,fade], mesh [softness], silk [zoom]) or glsl (body of vec4 shade(vec2 uv, vec2 px, float t), uniforms c0..c3,res,k; fbm() and vnoise() exist), colors,speed,intensity.
three: a real 3D studio with soft shadows, reflections, lens blur, bloom and motion blur. {camera:{fov,position:[[t,[x,y,z],ease]],lookAt,focus (the point that is sharp),aperture 0..8}, look:studio|clay|sunlight|noir|gold|neon|white|dusk|candy|ink, lights:{key,keyFrom:[x,y,z],keyColor,softness 0..1,sky,skyColor,rim,rimFrom,rimColor,environment,room,bounce,ambient,spots:[{position,to,color,power,angle,edge}]}, stage:false | {color,floor,back,curve,roughness,gloss,mirror}, render:{samples,bloom,film,contrast,saturation,vignette,grain}, objects:[...], labels:[{text,sub,at,until,object,part,side}]}. A ready object can form out of dust (form 0 to 1), come apart in layers (apart 0 to 1) and change colour during a shot (material.recolor, reaccent); labels point at its named parts. Ready objects, materials and recipes: topic "realism".
cursor: a pointer whose tip is at x,y: kind hand|arrow, size, clicks:[{at}]. Move it with keys; let it cause what happens next.
group: children (coordinates relative to the group). space:true makes one 3D room: give the children z, rotateX and rotateY, then turn the whole group with its own rotateX/rotateY keys. cloner: child,count:[cols,rows],gap:[x,y],layout:grid|radial,radiusPx,stagger,order: row|column|center|diagonal|random,accent:{indices,patch}. x,y is the centre of the array.

Sound cue types: whoosh, whoosh-soft, whoosh-low, whip, slide, tick, scroll, click, tap, pop, glass, drop, impact, sub-drop, riser, swell, shimmer, type, chime. The cue time is where the sound lands, so give a whoosh the middle of the move and an impact the frame of contact.
Sounds arrive by themselves (audio.effects "auto"): cursor clicks, text with enter type, cards that pop, numbers that run, joins, fast 3D camera moves and the end mark. Write a cue only to add or replace one; yours wins. "drop" is the turn of the film: a rise, half a breath of silence, then a low hit. Use it once, on the first frame of the product.
Music: tech (118 to 128 bpm) for software and AI, stomp for words and lists, cinematic for hardware, warm for food and beauty. Set energy low at the start, high from the turn, lower on the last scene, and cut on the beat with beat:N.
audio: {voice:{asked,voice,speed,pronunciations:{"Sipic":"sippick"}}, music:{mood: calm|confident|cinematic|playful|minimal|driving|warm|tech|stomp, bpm, key}, effects: auto|written|none, subtitles:{burn}, loudness}
QA flags on text: allowOverlap, decorative.

Example scene:
{"id":"problem","title":"The pile","purpose":"Let the viewer feel the mess before the product removes it","duration":4.2,"background":"background","transition":{"type":"cut"},
"camera":{"scale":[[0,1],["end",1.06,"linear"]]},
"layers":[
{"id":"rows","type":"cloner","x":"50%","y":"50%","count":[9,7],"gap":[210,130],"order":"random","stagger":0.02,"depth":0.6,"child":{"id":"r","type":"shape","kind":"rect","w":180,"h":96,"radius":6,"stroke":"ink/18","strokeWidth":2,"enter":{"type":"draw","duration":0.9}}},
{"id":"line","type":"text","role":"display","text":"Every month,\nthe same *mess*.","x":140,"y":"50%","anchor":"l","size":150,"enter":{"type":"mask-rise","stagger":0.12},"emphasis":{"mark":"strike","markAt":"vo:mess+0.3"}}],
"voiceover":{"text":"Every month, the same mess.","offset":0.4},"sfx":[{"at":0.2,"type":"slide","gain":-6},{"at":"vo:mess+0.4","type":"impact","gain":-8}],"energy":0.25}
```

# Make a new format from any video

Use this when the reference looks like none of [the formats](README.md). You are writing down how it is made, so that any product can use it.

## 1. Measure

`inspect_reference_video`, then `get_reference_timeline` for every scene. For quick moments, ask for `times` about 0.1 s apart.

## 2. Fill this in

```
name:            two or three plain words
use it for:      what kind of product or message
recognise it by: three things you see in the first two seconds
beats:           when, what we see, how it moves (3 to 6 rows)
length:          seconds, and which beat repeats
light:           where it comes from, how hard, what colour the dark is
material:        metal, glass, paper, flat colour, real screen
type:            serif or sans, weight, how many words at once
colour:          background, main, one accent
moves:           fast then slow, bounce, or steady
joins:           cut on the beat, one object becomes the next, or a flight
sound:           tempo, mood, which moments get a sound
wrong when:      three mistakes that would break it
```

Describe the method, never the content. "A phone rises from below, tilted 20 degrees" is a method. The reference's logo, words, characters and exact pictures are not yours to use.

## 3. Draw one beat first

Take the beat that says most about the style. Build only that scene with `create_motion_graphics`, look at it with `view_frames`, and put it next to the same moment of the reference. Fix the light, then the size, then the speed. Go on to the other beats only when this one is right.

## 4. Keep it

Show the user the name and the filled-in list in one short message, and say they can paste it into any new chat to get the same style again. In Claude Code, also offer to save it as a file next to this one.

Back to [all formats](README.md)

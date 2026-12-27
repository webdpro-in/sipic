# Step 7. Check and fix

## Look first

`view_frames` for every scene: the start, the middle and the end, and 4 to 6 frames across each join. Fix with `revise_video_scene`. Look for:

- words cut off, overlapping or hard to read
- objects that jump where they should flow
- an empty or frozen moment
- a frame that could belong to any company

## Then compare, up to 3 rounds

1. `create_video_preview`.
2. `compare_with_reference`. It gives a score out of 100 and the five biggest differences, each with its cost and a fix.
3. Fix all five, from the top. Then start again at 1.

Do not ask the user between rounds. Say the score in one short sentence.

| Difference | What usually fixes it |
|---|---|
| Length | Shorten the scene to the length in the plan. Bring words in earlier |
| Motion | Split or swap the words, keep a slow turn or push, overlap the moves |
| Layout | Move and resize the main thing to where the reference has its weight |
| Depth | Add `rotateX`, `rotateY`, `z`, `camera.z` or `focus` |
| Join | Replace the cut with `morph`, recipe A in [5-motion-recipes.md](5-motion-recipes.md) |
| Finishing touch | Use it in as many beats as the reference does, not once |

## The final

`render_final_video` needs 85 or more. If three rounds were not enough, tell the user the score and what still differs, and ask whether to render it as it is or go on. Only after they say yes, use `accept_score: true`.

Next: [8-deliver-and-change.md](8-deliver-and-change.md)

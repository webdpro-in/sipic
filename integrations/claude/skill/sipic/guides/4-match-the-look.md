# Step 4. Match the look

Read the measured facts, then set them in the theme. Do not guess.

| Reference shows | Set in the film |
|---|---|
| Pale background, 85% empty | `background` in the same tone, one subject per frame, wide margins |
| Dark background with light from one side | Dark `background`, `glow` and `edge` on objects, no grey boxes |
| Large, light words | `weight` 450 to 600, `tracking` -0.03, size 120 to 260 |
| Heavy, tight words | `weight` 700 to 900, `tracking` -0.045, `leading` 0.95 |
| Words with colour running through them | `fill: {type:"linear", stops:[…]}` on text |
| Frosted panes over light | `glass` on a shape, `fadeOut` where an edge should melt |
| Letters that light up one by one | `split:"chars"` with `enter: {type:"light"}` |
| Cards that seem lit | `edge` with 2 colours, `glow` below the card |
| Objects turned in space | `rotateX`, `rotateY` keys that settle slowly |
| Soft foreground, sharp middle | `z` on the layers, `camera.focus` and `camera.aperture` |
| Fast moves that smear | `theme.motion.motionBlur: 1` |

## Whose colours?

The reference gives the tone: light or dark, calm or loud, how much colour. The product gives the accent colours and logo. If the user asks for the reference's colours, use them. If they ask for brand colours only, use those.

## Type

Pick the font closest in feel from the ones Sipic offers. Match the size on screen: when the largest line in the reference is 9% of the frame height, start from about 9% too.

## Three signs that it is not there yet

- Plain white boxes with grey shadows.
- Every line centred, every card the same size.
- Words that stand still and alone for more than 1.5 s.

If the reference shows real objects, devices, metal, glass or rooms, open [9-realistic-light-and-objects.md](9-realistic-light-and-objects.md) now.

Next: [5-motion-recipes.md](5-motion-recipes.md)

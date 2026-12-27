# Step 1. Study the reference

1. `create_project` with a short name and the goal of the film.
2. Bring in the video. For a link: `import_reference_video`. Public YouTube and Instagram links work. For a file, or when a site refuses the link: call `get_upload_link`, give the user that page and wait until they say it is done. A video attached to the chat cannot reach Sipic by itself.
3. `inspect_reference_video`. Read the beat list. A beat is one idea on screen: it ends when the picture, the words or the main object changes, even without a cut.
4. `get_reference_timeline` for every scene, up to four at a time, with `transitions: true` where a join is not a plain cut. Look at the frames.
5. For fast or unclear moments use `times` with 6 to 12 exact moments, about 0.1 s apart. This shows how a move starts, peaks and settles.

## Write down, for each beat

| Question | Example |
|---|---|
| How long is it? | 1.4 s |
| What is the main thing? | One card, about 30% of the frame, right of centre |
| How does it come in? | Grows from the button of the last beat |
| What does it do while it stays? | Turns slowly from 20° to 6° |
| What does the camera do? | Pushes in, 1.0 to 1.08 |
| How is it lit, and what is it made of? | Soft light from the left, brushed metal, one bright edge |
| How sharp is it? | Card sharp, background soft |
| How does it leave? | Shrinks into a dot, which starts the next beat |

## Then save it

Call `get_reference_design_profile` with `observations`:

- `names`: every brand, product and person seen or heard. The film may never use them.
- `effects`: each finishing touch with the beats that show it. `{"name":"soft-glow","beats":[3,4,5]}`. The score counts how much of the film uses each one, so list the beats exactly.
- `do_not_copy`: pictures and phrases that belong to the reference.

Next: [2-learn-the-product.md](2-learn-the-product.md)

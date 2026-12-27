# Step 8. Deliver, and make changes

## Deliver

When the tool reports the film verified, give the user:

1. the link to watch it
2. the download link (the same link with `?download`)
3. the score, in one short sentence

Links work for seven days. `get_upload_link` opens the user's films page and gives new ones.

Then offer changes with two or three real examples: "slower opening", "a tall version for Reels", "another voice".

## Changes

- Change only the scenes the user mentions, with `revise_video_scene`. The rest is not made again.
- Another shape: `create_format_variant`. Then look at the frames; tall films need larger words.
- Colours: `change_brand_colors`. Letters: `change_typography`. Voice: `update_voiceover`. A new logo or screen: `replace_visual_asset`.
- "Go back": `list_versions`, then `restore_version`.
- After a change of timing or motion, preview and compare again before the final.

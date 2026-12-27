---
name: sipic
description: Make a finished motion graphics video with the Sipic studio from a reference video (link or file) and a product link or idea. Use when the user types /sipic, mentions Sipic, or asks for a product video, launch film or motion graphics video based on a reference.
---

# Make a video with Sipic

The Sipic tools do the work. If they are not available, tell the user to switch on the Sipic extension in Claude's settings, then stop.

1. Find two things in the user's message: a **reference video** (link or file path) and a **product** (website link, files, or a description of the video). If either is missing, ask for both in one short message. A reference is optional if the user has none.
2. Create a project with `create_project`.
3. Bring in the reference with `import_reference_video`: `url` for a link, `path` for a file. Study every scene before deciding anything.
4. For a product link use `inspect_product_website`. For files use `import_product_assets`. For an idea, use the user's words as the facts.
5. Follow the order in the Sipic instructions: brand, direction, script, storyboard, scenes, voice. Take the creative decisions yourself. Do not copy the reference's shots, words or marks.
6. Look at your own frames, fix what is weak, then render the final with `render_final_video`.
7. Show the user where the finished video is, in one or two sentences, and offer changes. For a change, revise only the scenes it touches.

Keep the user informed in short, plain sentences. Never say a video is finished unless the tool reports it verified.

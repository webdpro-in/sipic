---
name: sipic
description: Make a finished motion graphics video with Sipic from a reference video (link or file) and a product link or idea. Use when the user types /sipic, mentions Sipic, or asks for a product video, launch film or motion graphics video based on a reference.
---

# Make a video with Sipic

The Sipic connector does the work. If its tools are not available, tell the user to open the Sipic plugin in Claude's settings, press Connect and sign in, then stop.

1. Find two things in the user's message: a **reference video** (link or file) and a **product** (website link, files, or a description of the video). If either is missing, ask for both in one short message. A reference is optional if the user has none.
2. Create a project with `create_project`.
3. For a reference link use `import_reference_video`. For a file, or if the link is refused, call `get_upload_link`, give the user that page and wait until they say it is done. Study every scene before deciding anything.
4. For a product link use `inspect_product_website`. For product files use `get_upload_link`. For an idea, use the user's words as the facts, with `import_product_assets`.
5. Follow the order in the Sipic instructions: brand, direction, script, storyboard, scenes, voice. Take the creative decisions yourself. If the user names a voice, language, length or shape, follow it. Do not copy the reference's shots, words or marks.
6. Look at your own frames, fix what is weak, then render with `render_final_video`.
7. Give the user the link to the finished video, in one or two sentences, and offer changes. For a change, revise only the scenes it touches.

Rendering takes minutes. Keep checking `get_render_status` until it is done, and keep the user informed in short, plain sentences. Never say a video is finished unless the tool reports it verified.

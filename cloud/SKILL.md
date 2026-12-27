---
name: sipic
description: Make a finished motion graphics video with Sipic from a reference video (link or file) and a product link or idea. Use when the user types /sipic, mentions Sipic, or asks for a product video, launch film or motion graphics video based on a reference.
---

# Make a video with Sipic

The Sipic connector does the work. If its tools are not available, tell the user to open the Sipic plugin in Claude's settings, press Connect and sign in, then stop.

1. Find three things in the user's message: a **reference video** (link or uploaded file), a **product** (website link, files, or a description) and any **wishes** (message, length, voice, language, shape). For example: `/sipic https://youtube.com/watch?v=… https://myproduct.com 30 seconds, for shop owners`. Wishes are optional. If either is missing, ask for both in one short message. A reference is optional if the user has none.
2. Create a project with `create_project`.
3. For a reference link use `import_reference_video`. For a file (a video attached to the chat cannot reach Sipic by itself), or if the link is refused, call `get_upload_link`, give the user that page and wait until they say it is done. Study every scene before deciding anything, and list its finishing touches in the design profile.
4. For a product link use `inspect_product_website`. For product files use `get_upload_link`. For an idea, use the user's words as the facts, with `import_product_assets`.
5. Follow the order in the Sipic instructions: brand, direction, script, storyboard, scenes, voice. Take the creative decisions yourself. If the user names a voice, language, length or shape, follow it. Give the film a narrator unless the user asks for none.
6. Make the film look like it came from the same studio as the reference: its background tone, colour treatment, type style and weight, light, depth, pace and motion. The product brings its own logo, accent colours, screens, words and facts. If the user asks for the reference's colours or for brand colours only, follow that. Never reuse the reference's footage, words, logo or exact shots.
7. Look at your own frames and fix what is weak. Make a preview, call `compare_with_reference`, fix what is off, and only then use `render_final_video`.
8. Give the user the link to the finished video, in one or two sentences, and offer changes. For a change, revise only the scenes it touches.

Rendering takes minutes. Keep checking `get_render_status` until it is done, and keep the user informed in short, plain sentences. Never say a video is finished unless the tool reports it verified.

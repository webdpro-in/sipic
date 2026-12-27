---
name: sipic
description: Make a finished motion graphics video with the Sipic studio from a reference video (link or file) and a product link or idea. Use when the user types /sipic, mentions Sipic, or asks for a product video, launch film or motion graphics video based on a reference.
---

# Make a video with Sipic

The Sipic tools do the work. If they are not available, tell the user to switch on the Sipic extension in Claude's settings, then stop.

1. Find two things in the user's message: a **reference video** (link or file path) and a **product** (website link, files, or a description of the video). If either is missing, ask for both in one short message. A reference is optional if the user has none.
2. Create a project with `create_project`.
3. Bring in the reference with `import_reference_video`: `url` for a link, `path` for a file. Study every scene before deciding anything, and list its finishing touches in the design profile.
4. For a product link use `inspect_product_website`. For files use `import_product_assets`. For an idea, use the user's words as the facts.
5. Follow the order in the Sipic instructions: brand, direction, script, storyboard, scenes, voice. Take the creative decisions yourself. Give the film a narrator unless the user asks for none.
6. Make the film look like it came from the same studio as the reference: its background tone, colour treatment, type style and weight, light, depth, pace and motion. The product brings its own logo, accent colours, screens, words and facts. If the user asks for the reference's colours or for brand colours only, follow that. Never reuse the reference's footage, words, logo or exact shots.
7. Look at your own frames and fix what is weak. Make a preview, call `compare_with_reference`, fix what is off, and only then use `render_final_video`.
8. Show the user where the finished video is, in one or two sentences, and offer changes. For a change, revise only the scenes it touches.

Keep the user informed in short, plain sentences. Never say a video is finished unless the tool reports it verified.

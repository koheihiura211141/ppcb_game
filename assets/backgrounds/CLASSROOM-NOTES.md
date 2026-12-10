# Shared classroom background

`bg-classroom.png` is the common normal, clap, victory and defeat backdrop for all opponents. Combat backgrounds still use the shared guard, charge, attack, strong-attack, special and damage WebPs. Original beginner-boy cels retain their authored classroom pixels; the new empty classroom reconstructs that same scene for transparent characters. Character assets, transforms, animation timing, rules and audio are unchanged.

Built-in image_gen edit, reference `assets/characters/boy/aligned/clap.png`. Selected source: `exec-78c84a13-657d-4085-898c-e657177ccb5f.png` in the image generation library. The game loads the workspace copy, preloaded by `js/animation.js`.

Exact prompt:

Reference is a 3-column 2-row animation atlas of the SAME classroom repeated with a boy. Create ONE clean empty background matching the FIRST top-left cell exactly, 4:3 landscape. Remove the boy completely and reconstruct only the classroom behind him. Keep the same framing: large dark teal green chalkboard, pale blue window narrow strip at far left, beige/peach wall, silver chalkboard ledge at about 67% height, small teacher desk bottom left. Match original simple Heisei anime game style and colors precisely. Single seamless full-bleed classroom background, no people, no text, no chalk writing, no grid, no multiple panels, no extra objects. Output 1024x768 if possible.

Verification: `tests/shared-backgrounds.html`, all seven opponents, normal/result/clap and all eight combat poses, stable layout, desktop and mobile.

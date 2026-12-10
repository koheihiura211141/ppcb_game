# Jaw, ear, and elbow repair — 2026-12-10

Tool: built-in `image_gen.imagegen`, edit mode, transparent background.

Final assets:
- `glasses/clap_01-jaw-v2.png`, `glasses/clap_02-jaw-v2.png`, `glasses/clap_03-jaw-v2.png`
- `bully/heavy-attack-repaired-v2.png`

The affected cels use complete edited images to retain continuous outlines. These are image reconstructions, not pixel-identical edits outside a small region. Identity, expression, clothing, pose and 4:3 registration follow the originals. All other action cels and the earlier repairs remain in place. The third glasses cel has a +12px horizontal, +2px vertical registration correction before the existing CSS transform. Originals remain available.

The glasses upper/lower clap-layer split is 61% instead of 62%, placing the join above the repaired chin. The upper face remains a single fixed layer, with the original clap frame order and timings. No JavaScript, AI/rules, background, audio, or page layout changes.

`data/character-assets.json` points only the three glasses clap sheets and the bully heavy-attack frame at these new assets. The bully frame uses a standalone sheet; its original atlas and GIF clap sheet are untouched.

Integration: `scripts/integrate-jaw-elbow-repairs.ps1 -GeneratedDirectory <directory containing bullyHeavy.png, glassesClap01.png, glassesClap02.png, glassesClap03.png>`. It normalizes each complete generated image to 1024×768, applies the registration correction, and saves the four final assets.

Validation: `tests/jaw-elbow-repairs.html` passes 17 checks on desktop and 390px mobile. Visually reviewed all three composited clap states and heavy-attack with its original background. Existing seven-character preload/pose/two-clap-cycle test and turn-order tests for AI 3 and AI 5 pass. Screenshots: `tests/jaw-elbow-desktop.png`, `tests/jaw-elbow-mobile.png`.

## Exact prompts and generated source paths

### bullyHeavy

Generated images are saved to C:\Users\academia\.codex\generated_images\01a25e3c-856f-7241-963c-b88afb51b3bf as C:\Users\academia\.codex\generated_images\01a25e3c-856f-7241-963c-b88afb51b3bf\exec-f47e9f2c-44d3-463f-a41a-a01b669225a5.png by default.

```text
Use case: precise-object-edit. Edit target is the provided transparent 1024x768 game sprite of the spiky-haired muscular boy in a red lightning tank top, black fingerless gloves, both hands raised making V signs near his eyes. Repair BOTH cut-off outer elbows/forearms: the left arm ends in an unnatural vertical crop around x176 and the right around x880. Reconstruct natural bent elbow anatomy and continuous rounded outer arm contours, also complete any cropped glove outer edges, staying fully within the existing canvas with transparent side margins. Keep the original strong-attack pose: both V-sign hands at exactly their original positions beside his eyes, elbows bent and arms raised. Preserve face, hair, grin, eyes, tank-top lightning emblem, finger poses, muscle volume, scale and registration. Do not shrink, move or redesign the character. Change only missing arm/elbow contours; match original anime ink and cel shading. Transparent background, exact same 4:3 framing, no text or additional objects.
```

### glassesClap01

Generated images are saved to C:\Users\academia\.codex\generated_images\01a25e3c-856f-7241-963c-b88afb51b3bf as C:\Users\academia\.codex\generated_images\01a25e3c-856f-7241-963c-b88afb51b3bf\exec-9954a28f-093d-4027-9b6f-d58ff5a768db.png by default.

```text
Use case: precise-object-edit. Edit target is this exact transparent 1024x768 clap animation cel of the nervous glasses boy, olive shirt, blue shoulder strap. Correct ONLY the broken anatomy and cutout seams around his chin/jaw/neck and ears. His viewer-right ear outline is broken near its outer lower edge around x660,y400: restore a smooth complete natural ear outline, transparent outside it. The chin near x480-545,y475-505 has a pasted-on pointed extra jaw and abrupt rectangular seams: replace these with ONE smooth natural continuous rounded jawline joining both cheeks to the chin and neck, with no doubled chin, no rectangular seams or transparent gaps. Let the hands naturally meet or frame the chin in THIS frame's existing pose; do not move fingers or hands. Preserve exact same face, tightly closed eyes behind round glasses, worried mouth, sweat drop, hair, clothing, hand gesture, scale and coordinates. Match original simple anime line weight and skin colors. Keep all original pixels outside the localized ear/jaw/neck repairs as closely as possible. Same 4:3 transparent canvas, no background, no text, no added effects.
```

### glassesClap02

Generated images are saved to C:\Users\academia\.codex\generated_images\01a25e3c-856f-7241-963c-b88afb51b3bf as C:\Users\academia\.codex\generated_images\01a25e3c-856f-7241-963c-b88afb51b3bf\exec-4ec5148d-5ada-451a-94d8-3b8c3cdbd7a7.png by default.

```text
Use case: precise-object-edit. Edit target is this exact transparent 1024x768 clap animation cel of the nervous glasses boy, olive shirt, blue shoulder strap. Correct ONLY the broken anatomy and cutout seams around his chin/jaw/neck and ears. His viewer-right ear outline is broken near its outer lower edge around x660,y400: restore a smooth complete natural ear outline, transparent outside it. The chin near x480-545,y475-505 has a pasted-on pointed extra jaw and abrupt rectangular seams: replace these with ONE smooth natural continuous rounded jawline joining both cheeks to the chin and neck, with no doubled chin, no rectangular seams or transparent gaps. Let the hands naturally meet or frame the chin in THIS frame's existing pose; do not move fingers or hands. Preserve exact same face, tightly closed eyes behind round glasses, worried mouth, sweat drop, hair, clothing, hand gesture, scale and coordinates. Match original simple anime line weight and skin colors. Keep all original pixels outside the localized ear/jaw/neck repairs as closely as possible. Same 4:3 transparent canvas, no background, no text, no added effects.
```

### glassesClap03

Generated images are saved to C:\Users\academia\.codex\generated_images\01a25e3c-856f-7241-963c-b88afb51b3bf as C:\Users\academia\.codex\generated_images\01a25e3c-856f-7241-963c-b88afb51b3bf\exec-de2013bd-1ae4-42fc-b819-71e72259d577.png by default.

```text
Use case: precise-object-edit. Edit target is this exact transparent 1024x768 clap animation cel of the nervous glasses boy, olive shirt, blue shoulder strap. Correct ONLY the broken anatomy and cutout seams around his chin/jaw/neck and ears. His viewer-right ear outline is broken near its outer lower edge around x660,y400: restore a smooth complete natural ear outline, transparent outside it. The chin near x480-545,y475-505 has a pasted-on pointed extra jaw and abrupt rectangular seams: replace these with ONE smooth natural continuous rounded jawline joining both cheeks to the chin and neck, with no doubled chin, no rectangular seams or transparent gaps. Let the hands naturally meet or frame the chin in THIS frame's existing pose; do not move fingers or hands. Preserve exact same face, tightly closed eyes behind round glasses, worried mouth, sweat drop, hair, clothing, hand gesture, scale and coordinates. Match original simple anime line weight and skin colors. Keep all original pixels outside the localized ear/jaw/neck repairs as closely as possible. Same 4:3 transparent canvas, no background, no text, no added effects.
```


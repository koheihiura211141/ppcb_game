# Targeted sprite repairs — 2026-12-10

Tool: built-in `image_gen.imagegen`, edit mode, transparent background. Original images remain available; only four image references changed in `data/character-assets.json`. No animation sequence, transform, duration, rules, sound, layout, or background code changed.

Final assets:
- `glasses/poses-repaired-v2.png`: original 4096×2304 atlas, with only the critical-damage left arm region and defeat right-edge fragments changed. Other ten cells are pixel-identical.
- `sporty/clap_01-lines-v2.png`, `clap_02-lines-v2.png`, `clap_03-lines-v2.png`: original 1024×768 frames with generated hand repairs composited locally. Original face, hair and body outside the hand regions are pixel-identical. The existing six-frame playback still reuses these same three cels in the same order.

Generation source files remain in `C:/Users/academia/.codex/generated_images/01a25e3c-856f-7241-963c-b88afb51b3bf/`:
- critical: `exec-92c0312a-0b86-4963-afd2-04513a60376f.png`
- defeat: `exec-509835af-67f2-4140-a463-513638b0e4e7.png`
- clap 01: `exec-e330d356-8c90-4219-8ae5-f07f9fa39066.png`
- clap 02: `exec-1dc87e7d-2803-4e4b-aaba-6c50bde7e906.png`
- clap 03: `exec-637a2447-f767-4bd6-9a9c-3ce6df3271a9.png`

`scripts/integrate-sprite-repairs.ps1` normalizes the generated edits to the original frame dimensions and composites only the relevant regions. Pass a directory containing the above generated files renamed `critical.png`, `defeat.png`, `clap01.png`, `clap02.png`, `clap03.png`.

Validation: `tests/sprite-repairs.html` passes 13 checks on desktop and 390px mobile, including pixel preservation, restored arm pixels, empty defeat fragment region, and actual clap playback. Existing seven-character preload/pose/clap tests and AI 3 turn-order test also pass. Screenshots: `tests/sprite-repairs-desktop.png`, `tests/sprite-repairs-mobile.png`.

## Final prompts

Critical-damage edit target: the 1024×768 crop of glasses atlas cell 11.

```text
Use case: precise-object-edit. Edit target: the provided transparent 1024x768 game sprite of the frightened glasses boy. Fix ONLY the missing viewer-left arm and hand: the forearm abruptly ends at x~236 inside canvas. Extend it naturally leftward to a complete open five-finger hand, with ALL fingertips inside the canvas and a transparent margin. Preserve the exact existing boy, spiral glasses, distressed expression, hair, olive shirt, blue strap, leaning pose, right arm and hand, scale and registration. Do not shrink, reposition, redesign, or redraw the rest of the character. Clean red/yellow extraction speckles along silhouette. True transparent background, same 4:3 canvas, torso bottom remains at same position. No extra objects or characters, no text.
```

Other edits use this prefix and suffix with the task below, one tool call per asset:

```text
Use case: precise-object-edit. Edit target is the provided 1024x768 transparent game sprite. [TASK] Output same 4:3 transparent canvas; no background, no text, no extra objects. Minimal localized repair, not a redesigned character.
```

Defeat task (edit target: atlas cell 8):

```text
Remove ONLY the unwanted fragments of an adjacent character at the far right: detached hair near x~775,y~200 and partial hand at x~780,y~570. Preserve the main bowing glasses boy and blue vertical depression lines exactly, including every original character pixel, expression, clothing, scale and registration. Transparent wherever stray fragments were.
```

Identical clap task for three separate edit targets `sporty/clap_01.png`, `sporty/clap_02.png`, `sporty/clap_03.png`:

```text
Clarify ONLY the outlines of the hands and fingers near the chest below the chin. Reinforce blurred/faint hand contours and finger separation with clean continuous dark brown anime ink matching existing line weight (about 3px at 1024 width), with natural five-finger anatomy and exactly the same current hand pose and hand location. Preserve exact original face, hair, smile, torso, shirt soccer ball, wristbands, arms, scale and registration. No new movement, no repositioning, no altered hand separation, no additional marks.
```

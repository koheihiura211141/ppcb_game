# Shorter crossed fingers — 2026-12-10

Final asset: `assets/characters/theorist/heavy-attack-fingers-v6.png` (1446×1087 RGBA). The theorist heavy-attack sheet now references this file; v5 is retained as the original of this revision.

Tool: built-in `image_gen.imagegen`, edit mode, transparent background. All four extended fingers were shortened by roughly one fifth, retaining index+middle on each hand, four visible fingertip ends and the crossed-pair gesture. The uppermost fingertip moved 42 pixels toward the knuckles.

To keep the rest of the sprite exact, the generated image (1446×1088) was normalized to the original canvas and only the rectangle x=610..879, y=0..224 was composited onto v5 using source-copy alpha. The patch includes the extended fingers, their roots, and the crossing. A pixel comparison confirmed that every pixel outside this region is unchanged, including face, hair, watch, arms and clothing. Canvas, registration and bottom edge are unchanged.

Only the asset reference and the existing focused test's expected filename changed. Game rules, AI, backgrounds, audio, layout, clap and the bully alignment were preserved.

Verification: desktop and 390px mobile each pass the existing 24 focused checks; visual review confirmed four shorter tips and continuous hand outlines. Pixel check: `tests/shorter-fingers-pixel-check.txt`. Screenshots: `tests/shorter-fingers-desktop.png`, `tests/shorter-fingers-mobile.png`.

Generated source: Generated images are saved to C:\Users\academia\.codex\generated_images\01a25e3c-856f-7241-963c-b88afb51b3bf as C:\Users\academia\.codex\generated_images\01a25e3c-856f-7241-963c-b88afb51b3bf\exec-99fe1fcf-87c2-440f-8d9c-315991919b66.png by default.

Exact prompt:

```text
Use case: precise-object-edit. Edit THIS exact transparent game sprite. Shorten ALL FOUR extended fingers of the overhead crossed-hand gesture by about 20 percent, making their proportions natural relative to the palms. Keep TWO extended fingers per hand (index and middle): four clearly visible rounded fingertip ends total, two upper-left and two upper-right. Preserve the same two-pairs-crossing X gesture and overlap order. Pull the fingertip ends toward their own knuckles and make the crossed finger shafts less elongated; slightly adjust only the finger crossing if needed to keep the X connected. Do not shrink whole hands, fists, palms, wrists or arms. Do not hide a fingertip behind another: all four tips must remain readable. Keep the exact girl identity, face, lavender hair, purple eyes, neutral mouth, white lab coat, purple wristwatch, skin colors, fists and forearm positions, framing, canvas dimensions and transparency unchanged. Only the four extended fingers and their immediate crossing should change. No new fingers, no extra hands, no backgrounds, no text or effects. Same transparent 4:3 game sprite, no recentering or rescaling.
```


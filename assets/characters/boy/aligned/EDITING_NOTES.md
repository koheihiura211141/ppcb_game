# Image editing record — v1.3.1

## v1.3.2 — smiling eyes during clap only

The built-in image-generation tool edited `clap.png` into `clap-smile.png`. The renderer uses only the eye region from cell 0 as a fixed overlay during clapping; the idle face, hair, cap, background and hands remain from the previous assets. Returning to idle or an action pose hides this eye overlay. Saved asset: `assets/characters/boy/aligned/clap-smile.png`.

Exact edit prompt:

```text
Edit the supplied sprite atlas. Keep the exact 3-column by 2-row grid, overall 2:1 aspect ratio, framing, size, character positions, classroom backgrounds, all hand poses and all other details unchanged. Change ONLY the boy's eyes in all six tiles: replace the wide open eyes with cheerful closed smiling eyes, drawn as two simple upward-arched curved black anime eyelid lines like happy inverted U shapes. The boy should look happily smiling during a clap. Preserve the existing open smiling mouth, facial outline, skin color, blush, hair, cap, shirt, line weight, lighting and texture. Do not move or resize the head, face or body. No extra decorations, no tears, no text or labels, no borders or gutters. This is a precise eye-expression-only edit of the same existing boy, not a new character or style.
```

The user requested removal of the numbered Japanese labels, a consistent classroom background, and a seamless visual match between idle and clapping. The built-in `image_gen.imagegen` tool was used to edit existing artwork. Original images remain under `reference-package/` and the original WebP assets remain unchanged.

Outputs used by the game:

- `poses.png`: 3 columns × 4 rows, twelve 4:3 pose cells.
- `clap.png`: 3 columns × 2 rows, six 4:3 clap cells.

Idle uses clap cell 0. During clapping the renderer keeps that cell as the fixed head/background layer and overlays only the hands/forearms region from the selected cell. Sequence: 0, 1, 2, 3, 4, 0. Contact sound: frame 5. This also makes the first and final frame exactly match idle. The renderer crops with CSS; the generated source images are not destructively sliced or altered.

## Pose atlas prompt

Inputs, in order: original twelve-pose sheet, original idle, original clap frame 1.

```text
Edit the supplied existing game character art; do not invent a new character. Deliver ONE production sprite atlas, exactly 1536 x 1536 pixels, EXACTLY 3 columns and 4 rows, 12 equal edge-to-edge tiles (each tile 512 wide x 384 high), no gutters, no borders, no text, no numbers, no labels anywhere. Preserve the original 1990s anime red-backward-cap boy, hair, face, navy and cream raglan shirt, line art and warm cel color style. Image1 supplies the 12 exact poses, in reading order; preserve each corresponding pose and expression. Image2 is the camera/framing and scale reference: all tiles must share its waist-up composition, same head size and camera distance. Image3 supplies a clean line-quality reference, but NOT its zoomed square framing. Remove every numbered Japanese label and reconstruct only the small area hidden by those labels. Restore clean consistent crisp anime linework throughout, no blur, no new design. Crucial: EVERY tile must have the SAME classroom backdrop from image2 (dark teal chalkboard, left window, desk, beige wall). Replace action speedline-only backgrounds with that SAME classroom backdrop. Do not change background layout, camera, horizon, chalkboard bottom or desk position from tile to tile; no zooming. Every tile is 4:3. Character head size and torso scale must be consistent (idle's head, including hair and cap, roughly 270px wide in a 512px wide tile). Arms may move but body proportions and framing must not jump. Row1: idle palms together eyes open, clap palms together smiling eyes closed, charge hands clasped. Row2: crossed-arm guard, normal palm attack, strong attack raised hands. Row3: special attack exact source gesture, victory fist raised, defeat head lowered. Row4: small damage wincing, large damage leaning, critical damage leaning backward. Maintain clean complete character silhouettes within each tile. This is a cleanup and consistency edit of the attached art, not a style redesign. No written material even tiny. Ensure strict equal grid so CSS can show one tile at a time.
```

## Clap atlas prompt

Inputs, in order: edited pose atlas, original idle, original clap frame 1.

```text
Production edit of existing anime game art. Output ONE animation sprite atlas, landscape 2:1 aspect ratio, 1536 x 768 px, exactly 3 columns x 2 rows of identical-size 512x384 tiles, no gutters/borders. IMPORTANT reference image1's TOP-LEFT TILE is the MASTER IDLE IMAGE. Each of the 6 tiles must match that master tile's camera, character scale and position, open eyes, mouth, face, red backward cap, hairstyle, torso, shirt, classroom backdrop, color and crisp line quality precisely. The cap is at the very top with almost no headroom; the face is approximately at 50% horizontal and 35% vertical of each tile. Boy is waist-up. This is NOT six newly drawn different viewpoints: it is the same locked animation cel, ONLY hands and forearms move to clap. Keep the boy's head, hair, cap, facial expression and all background landmarks stationary and at precisely the same pixel coordinates in all six frames. Copy the clean classroom background from the master: teal chalkboard lower rim about 67% down each tile, window and desk at left. Never zoom, never square-crop the individual tiles. Image2 corroborates the same character, image3 is only hand-separation reference (do NOT use its enlarged square framing or closed-eye face). Six frames in reading order: 1 palms touching at chest exactly as master idle, 2 palms slightly apart, 3 palms farther apart at chest (wrists fixed near chest, elbows barely move), 4 palms move halfway toward each other, 5 palms touch to clap, 6 palms touching exactly the master idle again. No clap rays or motion lines; animate hands only. All face/head/background details unchanged throughout. No captions, NO text, NO labels or numbers anywhere. Keep exact original character identity and 1990s anime rendering; do not redesign. Equal 4:3 tiles on a single 2:1 atlas.
```

Actual output dimensions may differ from requested dimensions; the CSS renderer uses grid proportions instead of hardcoded pixel crop coordinates. Both atlases have the required grid and 4:3 cell aspect ratio. Background and character detail are edited reconstructions, not a pixel-identical restoration of the original art.

## Action cutout repair v2 (2026-12-09)

Tool: built-in `image_gen.imagegen`, edit mode, `transparent_background: true`.
Input/edit target: `assets/characters/boy/aligned/poses.png`.
Saved output: `assets/characters/boy/aligned/poses-cutout-v2.png` (1254 x 1254 RGBA, identical 3-column / 4-row registration).

The game uses ONLY this output's alpha via CSS `mask-image` with `mask-mode: alpha`. The displayed RGB and line art still come from the unchanged `poses.png`. No runtime chroma key or hand-traced polygon remains. Every action uses the same sprite cell coordinates for image and mask; idle/clap and classroom-only poses retain their original rendering. The detached original action symbols are excluded from the matte.

The previous approximate polygon trace script was removed. Regression coverage in `tests/cutouts.html` checks normal-attack fingertips, hair, clothes, tears, negative space, matching atlas dimensions, the actual CSS URL, and idle cleanup. Six combat poses were inspected on the actual action backgrounds, white, dark navy, and checkerboard; mobile normal attack was inspected too.

Exact prompt:

```text
Edit target: attached existing sprite atlas. Precise background removal only, NOT a redraw or redesign. Remove ALL classroom scenery (teal chalkboard, window, desk, beige walls, rails) from every cell, and remove detached yellow lightning/blue motion marks. Keep ONLY the exact original boy in every one of the twelve cells on genuine transparent alpha. Preserve every original character pixel, face, pose, expression, colors, outline and shading as closely as possible. Critical: retain all fingers, hands, hair tips, cap, skin, tears, clothes, trousers. Do not erase highlights or tears. Clean natural antialiased opaque character edges without matte halos. Transparent negative spaces between fingers, between arms and head, and between arms and body must be meticulously removed. No transparent holes inside the character. Keep exact atlas registration, square canvas, 3 equal columns x 4 equal rows, every cell 4:3. Do not recenter, zoom, shrink, shift, reshape or rearrange any character. Head, arms and torso must remain at precisely their original relative cell coordinates. Keep all twelve distinct poses exactly in original order. Rows: idle/clap/charge; guard/normal attack/strong attack; special/victory/defeat; small damage/large damage/critical damage. Final product is a production-ready transparent sprite atlas matching source framing, no background, no grid lines, no new details.
```

## Approved strong-attack finger correction integrated (2026-12-09)

The user approved `previews/strong-attack-fingers-v2.png`. Its byte-identical copy is `assets/characters/boy/aligned/strong-attack-v2.png`. Only `heavy-attack` now uses the standalone `strongAttack` sheet; the source atlases and other poses are unchanged. This RGBA asset is rendered directly, without applying the old atlas matte a second time. It is included in the existing preload flow. The sheet's scale/position compensate for its transparent canvas margin and align the elbows and torso bottom to the previous cell, without moving the character element or HUD. Preview generation prompts are in `previews/strong-attack-fingers-v1-prompt.txt` and `previews/strong-attack-fingers-v2-prompt.txt`.

Validated: 75 cutout/detail checks (including the restored viewer-right index fingertip), all 12 poses and background transitions on desktop/mobile, clap sequence, and turn order. Screenshot: `tests/strong-attack-integrated.png`.

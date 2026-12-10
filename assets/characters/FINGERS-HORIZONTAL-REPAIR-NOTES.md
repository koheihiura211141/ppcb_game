# Crossed-finger repair and bully horizontal registration — 2026-12-10

## Final changes

- Built-in `image_gen.imagegen` edit mode, transparent background, was used to repair the theorist girl's heavy-attack sprite using the user's `C:/Users/academia/Downloads/boy_06_strong_attack_final.png` as the hand-pose reference.
- Final asset: `assets/characters/theorist/heavy-attack-fingers-v5.png`. The original atlas is untouched, and only the theorist heavy-attack pose references the standalone `heavyAttackFingers` sheet. The final image has index and middle fingers extended on EACH hand, four visible fingertip ends total. Ring/little fingers curl into each fist; the thumbs rest in front. The pale skin, purple watch, lavender hair, lab coat, and neutral expression follow the original character. This is a generated reconstruction, not a pixel-identical edit outside the hands.
- The bully's charge/guard source images and clap GIF are unchanged. Their white-eye bounding-box centers on a normalized 1024×768 cel were measured as 526.5px (clap idle), 486.5px (charge), and 448.5px (guard).
- Only charge and guard receive `offsetX`: +40px (3.90625%) and +78px (7.6171875%), respectively. Both now share the clap face center at 526.5px. Existing bottom offsets, scale, vertical position, container and HUD layout remain intact.
- `js/animation.js` composes per-frame/per-sheet `offsetX` with the existing percentage transforms, alongside `offsetY`. Existing sprites with no horizontal offset retain their previous horizontal placement.
- A manifest comparison against the task-start snapshot confirmed that only the theorist heavy-attack sheet/frame and those two bully horizontal offsets changed during this task.

## Verification

- `tests/fingers-horizontal-repairs.html`: 24 checks on desktop and 390px mobile, measuring eye anchors, actual rendered CSS translation, fixed character bounds, unchanged vertical placement, fingertip margin, and unchanged background selection. Four extended fingertip ends were also visually checked against the user's reference.
- Existing theorist test: 7 AI mappings, all 12 poses, high resolution, 12 clap frames, fixed head, neutral expression, idle restoration. Its instant-speed assertion now verifies the current background-cleanup behavior while asserting that the cel does not animate.
- Existing seven-character pose/preload/two-clap-cycle test passes.
- Existing background test: 96 checks pass.
- Existing bottom-alignment audit: 108 states, zero bottom gaps over two normalized pixels.
- Bully turn-order/input-lock test passes; mobile UI completed all seven AI matches/replays (827 assertions in the recorded run).
- The new focused check is included in `scripts/test.mjs`.

Screenshots: `tests/fingers-horizontal-desktop.png`, `tests/fingers-horizontal-mobile.png`. The guide in the preview is test-only and is not part of the game UI. `?hands=1` puts the corrected girl first for mobile inspection.

## Exact final prompt set (built-in tool)

First stage (original girl plus full boy hand reference):

```text
Use case: precise-object-edit. Image 1 is the EDIT TARGET: the existing transparent game sprite of a lavender-haired, purple-eyed girl in a white lab coat and purple wristwatch, both hands raised overhead. Image 2 is a HAND-POSE REFERENCE ONLY: the red-capped boy. Repair the girl's hands to faithfully match the EXACT raised finger arrangement in Image 2. Each hand must extend TWO fingers together: its INDEX and MIDDLE fingers. The other TWO fingers (ring and little) curl into the fist, with the thumb resting naturally in front. Thus there are FOUR extended fingers total, two diagonally parallel fingers from each hand crossing the other pair in an X, with exactly FOUR clearly readable fingertip ends total: two on each side of the X. Copy or closely trace the reference hand silhouettes and the overlap order, recolor the hands to the girl's lighter skin and match her original line weight; retain her purple wristwatch. No third extended finger on either hand, no fifth fingertip, no extra thumb at the crossing, no single-finger X. Preserve the girl's original head, purple eyes, neutral expression, lavender hairstyle, lab coat, raised forearm angles, identity, scale, position and 4:3 framing. Do not introduce the boy's face, hat, clothes, yellow burst background, caption or any text. Genuine transparent background, no detached extraction specks, no new effects. The four fingertip ends must all fit entirely inside the canvas with a small clear margin. The ONLY intended change is anatomically clear raised hands with TWO extended fingers per hand, matching Image 2.
```

Generated images are saved to C:\Users\academia\.codex\generated_images\01a25e3c-856f-7241-963c-b88afb51b3bf as C:\Users\academia\.codex\generated_images\01a25e3c-856f-7241-963c-b88afb51b3bf\exec-0d22b3db-695e-4db8-b9ff-a11816e88f0f.png by default.

Final localized correction (first-stage output plus cropped hand reference):

```text
Precise localized anatomy correction. Image 1 is the EDIT TARGET (lavender-haired girl with crossed fingers); Image 2 is a close-up reference of the exact intended hand arrangement. The target currently has THREE visible extended fingertip ends: two upper-right but only ONE upper-left. Fix this by restoring the MISSING SECOND upper-left fingertip of the REAR hand. In the target's 1447x1087 canvas, retain the existing rounded upper-left fingertip near x700,y30; add a second distinct rounded fingertip just below and left of it, near x661,y62, connected naturally to a second parallel finger coming from the viewer-right fist, partially occluded by the front two fingers. Match the reference silhouette EXACTLY: TWO rounded fingertip ends upper-left and TWO upper-right, FOUR visible extended fingertip ends total. Each hand has index+middle extended together; ring+little curled and thumb tucked. Do NOT add any other finger or hand. Keep the existing two upper-right fingers and both fists, all forearms, wristwatch, face, hair, coat, neutral expression, scale and registration unchanged. Change only the tiny missing rear fingertip and its correct continuous finger outline. No text, effects or backgrounds; preserve genuine transparent alpha and the existing wide 4:3 framing. The thumbnail silhouette MUST clearly show FOUR tips like Image 2, not three.
```

Generated images are saved to C:\Users\academia\.codex\generated_images\01a25e3c-856f-7241-963c-b88afb51b3bf as C:\Users\academia\.codex\generated_images\01a25e3c-856f-7241-963c-b88afb51b3bf\exec-dba0d581-99ea-4081-acb8-2440b0e9f420.png by default.

The final project asset is a byte-identical copy of the last generated source. Earlier draft assets are not referenced by the project.


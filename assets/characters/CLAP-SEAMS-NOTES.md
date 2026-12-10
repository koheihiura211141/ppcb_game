# Clap seam repair — 2026-12-10

## Cause and correction

Sporty/glasses claps previously combined a fixed upper base with clipped moving lower cels. The horizontal join crossed the jaw/neck. The theorist used complementary polygon cuts to replace the resting hands with moving hands; those cuts crossed the chest. Fractional scaling exposed the different outlines, colors and antialiased clip boundaries as lines or gaps during playback.

The three characters now use the existing persistent complete-cel renderer (`lockedLayers: true`, `fullFrames: true`). One complete cel is visible per frame, the underlying base is hidden during clap, and the hand-overlay element remains hidden. This removes joins through the character. Idle restores the normal base. Six-frame ordering, two repetitions, contact frame, sound calls and speed timing are retained.

Changes:
- `data/character-assets.json`: enable complete cels for sporty, glasses and theorist; remove the theorist's old `handsOnly` metadata from clap frames and the named clap pose.
- `css/game.css`: restrict base clipping to the remaining split-mode character; remove the unused glasses split and theorist polygon-cut rules.
- The sporty hand-outline repair had also left partial-composite edges inside its PNGs. Its three active sheets now use coherent full-image outputs from that existing repair: `sporty/clap_01-full-v3.png`, `clap_02-full-v3.png`, `clap_03-full-v3.png` (1024×768 RGBA). The existing transforms remain the same. Original partial composites are retained.
- Glasses and theorist reuse their existing complete sprites/atlas unchanged.

The complete sporty source outputs come from `C:/Users/academia/.codex/generated_images/01a25e3c-856f-7241-963c-b88afb51b3bf/`:
- frame 01: `exec-e330d356-8c90-4219-8ae5-f07f9fa39066.png`
- frame 02: `exec-1dc87e7d-2803-4e4b-aaba-6c50bde7e906.png`
- frame 03: `exec-637a2447-f767-4bd6-9a9c-3ce6df3271a9.png`

These were resized to the existing 1024×768 cell dimensions. Their original built-in imagegen prompts are recorded in `SPRITE-REPAIR-NOTES.md`. This repair reuses the previously generated complete outputs.

A metadata comparison against the task-start snapshot verified that only these three clap modes, theorist clap `handsOnly` fields, and the three sporty clap image references changed. Attack poses, finger repairs, bottom/horizontal registration, other characters, rules, AI and animation configuration remain as before.

## Verification

`tests/clap-seams.html` observes actual `clap()` playback for all three characters at normal and fast speeds. Its 105 checks verify that every tick has exactly one complete cel, no visible base behind it, no hand overlay, no clip path across the cel, unchanged container dimensions, the correct twelve-frame sequence and two clap contacts, and correct idle/background cleanup.

Desktop and 390px mobile screenshots were visually reviewed for all three characters. Mobile routes `?ai=2`, `?ai=3`, `?ai=6` show each character's open/intermediate/contact states.

Other checks passed:
- Seven-character preload/12-pose/two-clap-cycle regression.
- Theorist neutral-expression/playback/high-resolution regression.
- Bottom audit: 108 states, zero gaps over two normalized pixels.
- Boy clap animation regression: twelve frames and two clap contacts.
- Jaw/elbow regression.
- Mobile UI: seven AI matches/replays/input locking, 823 assertions in the recorded run.
- `git diff --check`.

The focused check is included in `scripts/test.mjs`. Existing manual previews and UI expected filenames were updated to the complete-cel rendering and new sporty sheet names.

Representative screenshot: `tests/clap-seams-desktop.png`. Mobile screenshots: `tests/clap-seams-mobile-sporty.png`, `tests/clap-seams-mobile-glasses.png`, `tests/clap-seams-mobile-theorist.png`.

# Character bottom alignment — 2026-12-10

The imported transparent sprites contained uneven margins below the visible character. This left the torso or feet visibly floating above the battle/result frame, notably for the sporty girl's guard, normal attack, and defeat poses.

Audited all 108 states across the six distinct character asset sets: 12 named poses and six clap states per set. The beginner and strongest AI share the boy assets. Before correction, 48 states had a visible-body bottom gap greater than two pixels on a normalized 1024×768 stage.

## Implementation

- `data/character-assets.json` adds `offsetY`, a percentage of the character layer height. Named poses can set it individually; an entire sheet can share it.
- `js/animation.js` composes the offset with the existing sheet transform. The character container, background, HUD, command buttons, scale, and horizontal registration are unchanged.
- Static poses use their measured gap plus one pixel of bottom overscan to cover antialiased edges. The maximum static correction is 53 normalized pixels (the glasses boy's attack poses).
- The bully GIF clap sheet uses one 27px correction for every cel, including idle. The theorist clap sheet similarly uses one 16px correction for every cel, including its hands-only layers. These shared offsets avoid introducing frame-to-frame bobbing or changing the hand/head joins.
- No image pixels, source files, image references, animation order, timing, rules, AI, effects, backgrounds, or sound were changed in this alignment pass. A comparison with the pre-alignment manifest confirmed that only `offsetY` metadata differs.

The 34 metadata corrections are listed in `tests/sprite-bottom-corrections.txt` (32 named poses and two shared clap sheets). The complete baseline report is `tests/sprite-bottom-sporty-before-result.txt`.

## Verification

`tests/sprite-bottom-alignment.html` identifies the largest connected opaque component and measures its broad lower edge, so detached extraction specks and fragments from adjacent atlas cells do not incorrectly hide a gap. Boy alpha mattes are applied only to poses that actually use them. The audit respects existing atlas positioning, scale, transforms and the new offset.

After correction: all 108 states are within two normalized pixels of the lower edge. Screenshots were visually reviewed for the sporty girl, glasses boy, bully and theorist, including the actual result-screen markup and the two affected clap styles.

Useful preview routes:
- Default: all sporty girl poses, with the audit result.
- `?ai=3`, `?ai=5`, `?ai=6`: other character galleries.
- `?result=1`: the actual victory/defeat character frame styles.
- `?ai=5&claps=1` / `?ai=6&claps=1`: actual clap layer composition.
- `?before=1&audit=1`: reproduce the pre-correction placement without reverting any assets.

Checks passed:
- Bottom audit at desktop and 390px mobile: 108 states, zero gaps over two normalized pixels.
- Existing seven-character preload / 12 poses / two clap cycles test.
- Existing background test: 96 checks, stable character bounds and unchanged background transitions.
- Existing sporty-girl turn-order/input-lock test.
- Existing seven-AI match/replay/UI tests: desktop 766 assertions, mobile 739 assertions in the recorded runs.
- `git diff --check`.

The audit is included in `scripts/test.mjs`. UI test expectations were updated to the already-installed repaired sporty/glasses idle filenames; they had still referenced the original clap filenames.

Representative screenshots: `tests/sprite-bottom-after.png`, `tests/sprite-bottom-results.png`, `tests/sprite-bottom-mobile.png`.

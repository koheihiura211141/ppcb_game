Imported from the user-provided キャラクター差分図.zip on 2026-12-10.

Bully clap replaced with the user's `少年キャラの元気な拍手アニメーション.gif`. `scripts/import-bully-clap.ps1` extracts source frames 0,1,2,2,4,0 into `bully/clap-from-gif.png` without image generation, retaining transparency and a shared fixed scale of 1.9 on 1024×768 bottom-centered cells. The original boy's 90 ms slots, contact slot 5, two repetitions and 1080 ms total remain unchanged. Idle shares the opening cel. Complete persistent cels are used for this GIF instead of cutting through the authored hands; static poses reset that display mode. Charge and guard artwork are unchanged.

AI mapping: 2 sporty, 3 glasses, 4 specialist, 5 bully. AI 1/7 retain boy, AI 6 retains theorist.
Each cel is fitted without distortion to a transparent 1024×768 stage, centered horizontally and aligned to the bottom. Glasses uses a 4×3 source atlas; sporty uses 3×4. Specialist uses the supplied individual PNG poses.

The archive's implementation text is reference material. The existing game timing, two clap cycles and input locking are retained.

Clap correction: imported characters use one contact at frame 5 of each six-frame cycle, returning to the opening cel on frame 6. With the original 90 ms per frame and two repetitions, contacts remain at 360/900 ms and total time remains 1080 ms at normal speed. Head and upper body stay on the opening cel. Persistent, clipped hand layers switch visibility instead of replacing background images during playback, avoiding image-swap flicker. Idle uses the same opening cel to avoid a jump when entering or leaving clap.

Built-in image_gen was used for missing animation assets, with these production prompts:

- Bully (`bully/poses.png`): reproduce the reference's twelve poses without checkerboard or labels, preserve spiky hair, cheek bandage, red lightning tank top and black gloves. Add six clap cels (apart, approaching, contact, separating, contact, apart). Transparent 4×5 atlas, equal cells, final two empty. Lock head, body, scale and alignment; move forearms and hands.
- Specialist (`specialist/clap.png`): six-frame clap atlas of the supplied blonde twin-tail sailor-uniform girl, 3×2 equal cells. Hands apart, approaching, contact, separating, contact, apart. Preserve purple bows, uniform, bare hands, smiling closed eyes and alignment. Transparent background. A second background-extraction pass removed the generated brown background while preserving the character and grid.

Generated originals remain in the image generation library; the game consumes only workspace assets. Verify registration and animation using `tests/characters.html`.

Alignment correction: clap sheets now carry a display-only transform shared by idle and all clap cels. Sporty uses scale 1.09 with translation (-4.5%, -3.9%); glasses uses 1.12 with (-5.5%, -6.7%); specialist uses 1.12 with (-6%, -0.5%). Bully already shares the pose atlas camera. Source PNGs and animation timing are unchanged.

Approved and applied: `previews/specialist-special-five-fingers-review.png` is a correction of the open left hand in `specialist/07_special.png`. Built-in image_gen prompt: add only the missing finger to make one thumb and four fingers; preserve all other character details, pose, canvas and transparency. The generated hand was composited only inside a bounded hand polygon onto the exact original image; pixel comparison reports zero changes outside that polygon. The user approved this preview and it has been copied to the live special pose at specialist/07_special.png. File hashes match the approved preview.

# The truce in print

[Review](review.md) · [Game handoff](../../brochure.md#what-the-game-must-supply)

## Existing photographs

I ran the eight packet batches in order on isolated copies of the worktree, one 960 × 540 software browser at a time. Before editing, `node tools/diff-look.ts` matched all 161 tracked plates at `63c3686`. The extra `brochure/breach-center-480.png` control exists only in generated output. I retained it on both sides of the second comparison.

**9 of 162 frames changed** between the original assets and the finished rigs. The table counts decoded output pixels, including the 3× enlargement. I inspected each pair. The 480 × 540 builder half of the changed split is identical byte for byte in RGBA. No builder frame changed. There are no missing, resized or additional frames.

| Plate | Changed pixels | Visible difference |
|---|---:|---|
| [fx/fx.dust-breach](../fx/fx.dust-breach.png) | 33,840 | Grey triceratops frill and legs in the charging dust shot |
| [herd/animal.diplodocus-breach](../herd/animal.diplodocus-breach.png) | 124,587 | Scale light across the walking trunk, ankles and toenails |
| [herd/animal.gallimimus-breach](../herd/animal.gallimimus-breach.png) | 87,552 | Running flock visible beyond the lamp, grey necks and legs |
| [herd/animal.stegosaurus-breach](../herd/animal.stegosaurus-breach.png) | 52,794 | Flank and underside of the swinging tail separate from the ground |
| [herd/animal.triceratops-breach](../herd/animal.triceratops-breach.png) | 50,634 | Face, frill and legs of the roaring triceratops |
| [herd/set-pair](../herd/set-pair.png) | 29,205 | Charging triceratops on the right only |
| [herd/triceratops-charge](../herd/triceratops-charge.png) | 19,008 | Grey resting colour of the frill band, lit face and legs |
| [pack/animal.compy-breach](../pack/animal.compy-breach.png) | 49,977 | Grey polls, brighter breasts and white tail ends on the twenty compys |
| [pack/person.keeper-breach](../pack/person.keeper-breach.png) | 4,410 | The feeding and idle compys beside the keeper |

These scenes don't request `warn`. Their changes come from replacing the scenery grain on dark animals with the scale key, removing red from quiet tissue and separating pale tips and bellies from the paving. The first trial lost almost the entire stegosaurus at 30 m. Scales and bone gain contrast in deep fog before the common fog mix. Flushed tissue gets more of that key so the signal survives the last RGB555 steps. The game lighting, lamps, sky, print, sight blur and 34 m cutoff are unchanged.

## Cost and pose checks

The [packet counts](../../brochure.md#measured-limits) still match all eight animals in both forms. The cost run used `LOOK_COSTS=1 pnpm exec vitest run tools/look-cost.test.ts --reporter=verbose --silent=false`. Twenty compys are 7,280 night triangles in seven draws. A raptor is 2,201 in seven. There are no new textures or light slots. A packed jaw and throat use the existing instance colour channel to distinguish warning animals from their neighbours.

I also compared SHA-256 digests for every existing builder animal clip at 0, 0.25, 0.48, 0.6, 1.14, 2.3 and 7 s. The inputs were clip duration, world matrices, visibility, geometry attributes and limb instance matrices. All 68 original clips matched. Only the five new warnings were added. [Regression tests](../../../../../src/assets/looks/brochure/truce.test.ts) cover reverse seeks, mixed packs, warning carriage, foot contact under travel and all 19 samples including the landing of the 18-tick stamp.

## New plates

For the baseline use the assets and contract at `63c3686` with the proof page and `src/lookspage/truce` from `5608f54`. Run `node src/lookspage/truce/shots.ts` on each build. The script writes full 320 × 180 prints and joins them without resizing, using one-pixel gutters. The lab uses the centre sample of each 3 × 3 display block. The old stamp shows what the old clip did with the requested **elapsed** input. The closing study compares the view's walk/idle choice and the new distance-driven warning on the same current rig.

As a check on the smallest marks I counted pixels with red at least 48 byte values above both other channels on the isolated warning frames. The compys at 8, 10 and 12 m give 29, 14 and 12 pixels across the pack. At 30 m the plate row, frill and lower lip give 39, 43 and 6 respectively. The 18 m raptor goes from 18 red pixels over six rows to 20 over eight rows. Its greater height, wrists and diagonal tail carry most of the difference. There are no game glints in these counts.

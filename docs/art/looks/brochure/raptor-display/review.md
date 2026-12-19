# A raptor's warning

[Compare or shuffle the prints](../../../../../look-raptor-display.html) · [Game handoff](../../brochure.md#a-raptors-warning) · [Original raptor](old-velociraptor.png) · [Revised raptor](final-velociraptor.png) · [Revised dilophosaurus](final-dilophosaurus.png)

## What reached the eye

Each entry gives **red pixels on the animal / red pixels on the head display**, then **visible display / whole outline** in pixels, width × height. The display includes the dilophosaur's raised sail rims. It excludes the tongue, throat, eyes and tail.

| View | Original velociraptor | Revised velociraptor | Revised dilophosaurus |
|---|---|---|---|
| 7 m front | 151 / 95 · 38×6 / 42×57 | 231 / 150 · 10×21 / 37×74 | 3107 / 2756 · 96×78 / 96×101 |
| 15 m front | 34 / 24 · 18×3 / 21×26 | **48 / 30 · 4×9 / 17×33** | 556 / 510 · 42×30 / 42×40 |
| 24 m front | 0 / 0 · 8×2 / 11×16 | 0 / 0 · 2×5 / 10×20 | 0 / 0 · 26×17 / 26×24 |
| 15 m three-quarters | 30 / 19 · 12×3 / 25×26 | 66 / 43 · 10×10 / 26×33 | 422 / 370 · 34×28 / 53×39 |
| 15 m side | 10 / 10 · 5×3 / 22×26 | 65 / 56 · 13×10 / 27×33 | 125 / 117 · 20×26 / 68×38 |

The page and adjacent JSON files give all angles at every distance. At 15 m, across the three stances at 0, .46 and 1.1 seconds, I counted 23–34 red pixels before and 42–52 after. With the lamp off neither cleared the threshold. At 24 m the far material removes all red even under the lamp. The two-pixel width of the raptor's crest there is my weakest read.

## Captions covered

I shuffled all 27 black silhouettes, including the original raptor. This was my own read, with prior knowledge of the rigs. No outside player took part.

* In the [first raptor](first-velociraptor.png) I saw a post head-on. I staggered the four points inside the brow line, tapered the upper bands and lowered the tail. Its red fork now repeats the quills away from the face and moves with the pre-strike lash.
* The [old dilophosaur](old-dilophosaurus.png) gave me two upright blades. The [first collar](first-dilophosaurus.png) read as two balls. At three-quarters I lost the tail behind the hip, and in profile I guessed tyrannosaur at 15 and 24 m. I pleated the rim, dropped its lower points and straightened the tail. After another slow side read I separated the sail tops fore and aft and photographed again.
* On the last shuffle I read the revised raptor and dilophosaurus correctly at each angle and distance. The original raptor still suggested dilophosaurus in all three frontal prints. The revised raptor's far side view needs the high head and tail together once the individual quills merge.

[Other poses at 15 m](beats/at-15m.png) show the original and revised raptor and revised dilophosaur, left to right. Rows show `rise` at .333 s, `mourn` at .99 s and `attack` with 1 s remaining, then their outlines. The root stays on the mark while the animal turns to cry. In the crouch I counted 29 red pixels on the original raptor and 47 on the revision.

## How I counted

[Camera](../../../../../src/lookspage/raptor-display/photo.ts) at 1.65 m, level, 52° vertical field, 320 × 180, yaw 0°, 45°, 90° on the animal. Distances run along level ground to the root. Scale 1, plain stance 0, no seed offset, `warn(0)`, one path lamp at X −4.3, Z 3.6. The game night print includes the eyes, distance treatment and softening. I left out hands and HUD to isolate the animal. A red pixel has R ≥ 49/255 (six RGB555 steps) and R at least twice both G and B, keeping dim grey and amber eyes out. A depth-tested mask picks out the visible skull display and the whole silhouette before softening.

The [test](../../../../../src/assets/looks/brochure/raptor-display.test.ts) rasterises the raised head surfaces at print resolution across three stances and four times at 7, 15, 24 and 36 m. It checks the aspect of that patch because even the original fan passed a whole-body height test. It also checks the quills never move sideways, the other clips use the same cuts and a seek folds them away.

Run `node src/lookspage/raptor-display/shots.ts final` for fresh warning sheets, one exposure at a time. The original and first-pass captures are preserved at `c62e3ab6` and `096101bf` respectively.

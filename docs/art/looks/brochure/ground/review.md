# Fields and headlands

Open [look-ground.html](../../../../../look-ground.html) through Vite. Drag the split, press B to flip, or step with ← and →. The [placement instructions](../../brochure.md#the-island) cover the game changes. The [proof](../../../../../src/lookspage/ground/placement.ts) applies them to a still scene without changing game or rules code.

## What changed

* **Ground.** One sharp green filled the space between pens. Seed gold, blue-green scrub and apricot meadow now cross several cells. The nearest woods, river and ridge pull those colours towards fern, shell and stone. Flat paint leaves room for construction. The low flower and scrub patches step aside on occupied cells. The open field east of the walks is still spacious.
* **Coast.** A hedge traced the rectangle inside an even shelf. Only the two gate aprons remain by day. Fields continue onto points and coves, shell bars widen the beaches and scrub reaches inland. The lagoon, wave dashes, river and shadow direction survive. Some bends still show short angular chords. The first frame keeps the beach wide enough for the turnaround.
* **Ridges.** The straight slab across the visitor walk now has worn ends, three broken profiles, light strata, ferns and scree. A level cutting keeps the real walk and walkers continuous. A coastal spur carries the stone to the water. The long eastern crest still betrays the straight run of cells. Only the two perimeter runs needed by the generator are encoded.
* **Woods and plants.** Dark stains and faceted crowns gave way to sunlit litter, fern fans and illustrated leaf masses over trunks. The drawings share the day sheet to save geometry. The three crown silhouettes can repeat in dense groups. Pen interiors, floor markings, paving inlays, pads and the purple overlay retain their control art.
* **Night.** Only the park printed in the hands changes, so the island can still be recognised. The gate and loop controls without paper are byte-identical. On the two paper frames the differences stay on the picture, within 945 × 570 pixels at (250,250) for the reserve and 960 × 570 at (240,250) for the miniature. Fine ground detail nearly disappears at that size.

## Second pass

The [large study](reserve-wide-study.png) still had long beaches and too much uninterrupted turf. The [small study](small-wide-study.png) had pointed tips. I varied the shelf at each island's scale, added short shell bars on the long reaches, carried flowering scrub inland and broke up the pale ridge caps. I widened the gate cove around the last roadside trees.

| Widest 1440 × 900 | Dominant green | Flat green | Straight shore |
|---|---:|---:|---:|
| Reserve before → study → final | 22.9 → 6.4 → 5.8% | 15.6 → 3.3 → 2.2% | 34.9 → 28.9 → 2.3% |
| Small before → study → final | 3.5 → 1.4 → 1.3% | 1.59 → 0.60 → 0.54% | 5.2 → 0 → 0% |

[Measure](../../../../../src/lookspage/ground/measure.ts) finds the most common green among quiet 12 × 12 blocks (RGB variation below 14). Dominant counts all pixels within 20 RGB units of that colour. Flat counts only matching quiet blocks. Both use the whole frame. Shore counts the share of visible one-metre samples along the four survey sides where the waterline stays within 3 m of a 48 m chord. The final reserve has 51 of 2,246, the miniature 0 of 951. These estimates exclude corner fans and missing water readings. The old straight inner hedge is separate. All 507 river-centre samples stayed clear of grass in both reserve frames.

## Photographs and submissions

Each link opens a PNG. Counts are renderer triangles / calls including projected shadows, with the paper's one-off exposure excluded from the eye frame. The cutting adds two scrub draws in that crop. The coast alone at gate 10 fell from 61,619 to 39,895 triangles in one draw. GPU time was not measured.

| Camera | Before | After |
|---|---:|---:|
| Small entrance | [108,392 / 68](small-first-before.png) | [88,792 / 60](small-first-after.png) |
| Small middle | [145,999 / 332](small-middle-before.png) | [126,699 / 295](small-middle-after.png) |
| Small widest | [146,449 / 333](small-wide-before.png) | [127,149 / 296](small-wide-after.png) |
| Reserve entrance | [280,697 / 77](reserve-first-before.png) | [253,669 / 73](reserve-first-after.png) |
| Reserve middle | [468,634 / 313](reserve-middle-before.png) | [396,054 / 297](reserve-middle-after.png) |
| Reserve widest | [478,214 / 429](reserve-wide-before.png) | [404,250 / 331](reserve-wide-after.png) |
| First morning | [239,035 / 47](seed-first-before.png) | [198,029 / 43](seed-first-after.png) |
| Visitor walk | [327,988 / 94](cutting-before.png) | [285,730 / 96](cutting-after.png) |
| East headland study | [106,743 / 24](point-before.png) | [84,650 / 12](point-after.png) |
| Loop on foot | [8,141 / 24](small-night-before.png) | [8,141 / 24](small-night-after.png) |
| Gate on foot | [13,101 / 26](reserve-night-before.png) | [13,101 / 26](reserve-night-after.png) |
| Map at loop | [8,763 / 26](small-paper-night-before.png) | [8,763 / 26](small-paper-night-after.png) |
| Map at gate | [13,723 / 28](reserve-paper-night-before.png) | [13,723 / 28](reserve-paper-night-after.png) |

The 12 × 8 packet miniature has three pens, 30 trees and 40 walkers. The 30 × 20 reserve uses seed 1, thrillSeeker day two at tick 60, with a separate seed opening. The plan uses steps 3, 6 and 8 at 1.14 s. Only the step-4 headland study moves the east ridge three cells to the sea and omits meadow scatter, since both real ridges end inland. Eye studies isolate the approach at 1.65 m, 52°, 288 × 180 enlarged fivefold. The held map uses the real face and a full-site crop with a player marker and no route for comparison.

Run `node src/lookspage/ground/shots.ts --publish` for one exposure per view, then `node src/lookspage/ground/measure.ts docs/art/looks/brochure/ground/{reserve,small}-wide-{before,study,after}.png` with ImageMagick. To reproduce controls use a separate copy of `e22c155` with the current proof folder and an empty `export function placeGround() {}` in its `placement.ts`. Add `--control` to that copy's publish command. The studies are from `bdff371`.

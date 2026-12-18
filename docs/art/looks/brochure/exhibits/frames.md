# Inside the fence · exposure record

[Paired photographs](review.md) · [Kit calls](../../brochure.md#inside-the-fence) · [Photographer](../../../../../src/lookspage/exhibits/photo.ts) · [Catalogue comparison](../../../../../src/lookspage/exhibits/negatives.ts)

**Widest six-pen view** · 364,332 triangles and 577 calls before, 398,115 triangles and 572 calls after. The increase is 33,783 triangles (9.3%). Five fewer submissions come from replacing individual tree instances with the combined exhibit meshes, allowing for the additional court. The figure includes the walks, guests, animals, entrance, water, island and shadows submitted by the day scene. It measures the [same staged park](wide-before.png) at step 8, with the UI hidden.

## Matched photographs

Each row compares 1440 × 900 PNGs at 1.14 seconds. Counts come from `renderer.info.render` after a single draw. The pixel column counts positions with any changed channel, using ImageMagick `compare -metric AE` on the decoded images. The 288 × 180 night print is enlarged 5× with nearest sampling. One native pixel accounts for 25 positions in the saved photograph. The gallery page itself draws no WebGL until the separate render link opens.

| View | Changed pixels | Triangles before | Triangles after | Calls before | Calls after |
|---|---:|---:|---:|---:|---:|
| [middle](middle-after.png) | 287,901 | 334,684 | 367,021 | 411 | 405 |
| [wide](wide-after.png) | 73,041 | 364,332 | 398,115 | 577 | 572 |
| [neighbours](neighbours-after.png) | 512,994 | 258,080 | 282,081 | 165 | 157 |
| [gallimimus](gallimimus-after.png) | 674,100 | 121,401 | 124,462 | 68 | 65 |
| [stegosaurus](stegosaurus-after.png) | 560,094 | 127,305 | 133,708 | 83 | 80 |
| [triceratops](triceratops-after.png) | 559,464 | 127,151 | 132,146 | 83 | 80 |
| [diplodocus](diplodocus-after.png) | 826,338 | 128,339 | 134,739 | 75 | 72 |
| [dilophosaurus](dilophosaurus-after.png) | 637,731 | 126,434 | 132,554 | 70 | 67 |
| [velociraptor](velociraptor-after.png) | 674,490 | 123,349 | 127,392 | 68 | 65 |
| [tyrannosaurus](tyrannosaurus-after.png) | 773,160 | 131,557 | 139,342 | 75 | 72 |
| [compy](compy-after.png) | 674,776 | 120,837 | 126,002 | 68 | 65 |
| [plaza](plaza-after.png) | 3,074 | 206,815 | 206,783 | 43 | 43 |
| [command](command-after.png) | 548,145 | 108,899 | 108,921 | 107 | 108 |
| [reach](reach-after.png) | 248,782 | 112,275 | 112,601 | 145 | 147 |
| [night-gate](night-gate-after.png) | 36,350 | 1,130 | 6,542 | 8 | 8 |
| [night-gallimimus](night-gallimimus-after.png) | 503,200 | 575 | 5,047 | 6 | 6 |
| [night-stegosaurus](night-stegosaurus-after.png) | 369,250 | 575 | 8,228 | 6 | 6 |
| [night-triceratops](night-triceratops-after.png) | 369,550 | 575 | 6,897 | 6 | 6 |
| [night-diplodocus](night-diplodocus-after.png) | 324,450 | 1,065 | 8,687 | 8 | 8 |
| [night-dilophosaurus](night-dilophosaurus-after.png) | 565,925 | 575 | 7,994 | 6 | 6 |
| [night-velociraptor](night-velociraptor-after.png) | 366,125 | 575 | 5,987 | 6 | 6 |
| [night-tyrannosaurus](night-tyrannosaurus-after.png) | 397,375 | 1,065 | 10,051 | 8 | 8 |
| [night-compy](night-compy-after.png) | 482,075 | 575 | 7,095 | 6 | 6 |
| [night-plaza](night-plaza-after.png) | 389,750 | 9,142 | 9,110 | 10 | 10 |
| [night-command](night-command-after.png) | 95,725 | 2,471 | 2,489 | 5 | 6 |

**Set.** Run `node src/lookspage/exhibits/shots.ts --control --publish` at `91045b0` for the original, and `node src/lookspage/exhibits/shots.ts --publish` at the revised checkout for the new pictures. Use separate trees. The six pens share the same camera target for steps 6 and 8. The neighbour camera uses step 4. Close exposures use step 2 for 72 m pens and 3 for 96–120 m pens. This keeps both the fence and the animal in the shot. The plaza uses the opening camera with the seed-one hall. Command uses step 5 and reach uses step 6 to include the river and walk. The proof swaps the old overlay for the kit helpers. The two other integration calls are the exhibit floor and joined service paving. Terrain outside the fences uses this branch's original stock.

**Controls.** Each day control pen uses the former floor with three sample trees. The new mesh replaces those trees. Fixture numbers equal the staged ids so 03 and 04 can be compared directly across both versions. Live gates keep the builder's original one-based label. The compy borrows a three-cell runner's plan metadata only to drive the existing movement code. The controls isolate the art changes and do not simulate a purchase. The same lamp, gate position, species seed, camera and scenery are used across each night pair. The dome control shows the original service strip on approach. The revision places the court too. A real level already has a walk square there to replace.

**Night.** Eye height is 1.65 m with a 52° lens, stock fog out to 34 m and the kit light fixtures. For each of the eight empty pens the eye stands one metre inside the open north gate. The changes are the unmarked floor and bank, with these nearby landmarks.

| Print | Visible change |
|---|---|
| Gallimimus | Low hay rack next to split sandstone |
| Stegosaurus | Conifer group and short flowering plants |
| Triceratops | Stripped trunk against flat shade crowns |
| Diplodocus | Raised leafy feeder with fan palms beyond |
| Dilophosaurus | Fern crown beside a shelf of stone |
| Velociraptor | Ribs, palms and broken stone |
| Tyrannosaurus | Larger bones backed by pointed conifers |
| Compy | Small bones in a round-crowned orchard |
| Gate | From outside, the new floor and bank show through the opening. The two post signs, red lamps and escape scratches stay. |
| Plaza | Both forecourt medallions take the same facets as the hall, with white and signal red in the print. |
| Command | New shoulder, tyre traces and court at the steps. The breached roof retains its original red light. There is no occupancy overlay. |

**Asset costs.** `LOOK_COSTS=1 pnpm exec vitest run tools/look-cost.test.ts src/assets/looks/brochure/exhibits.test.ts --reporter=verbose --silent=false` includes all 48 native-size orientations at ids 0–5. The largest sampled exhibit uses 9,008 triangles in either look. The largest stencil uses 420. The tests check the same vertex positions in both looks, low foreground, water limits, distinct tall landmarks, and the hand-feeding and tunnel reservations. Each exhibit uses one opaque call and the existing shared textures. The occupied ring uses one transparent call, two triangles and no image. Each reach mesh costs one call while visible.

## Earlier night pictures

**72 of 90 controls matched pixel for pixel.** These are selected older night views that share the affected scenery. I compared fresh renders against `9fb17683` on the same software renderer. The initial plain fallback altered 40 of them. Preserving the old night floor tones behind catalogue subjects brought that down to 18 while still removing the old brush marks, numbers and tracks. The new exhibit never samples that night backdrop.

To reproduce, place `src/lookspage/exhibits/negatives.ts` at the same path in the starting tree and run `node src/lookspage/exhibits/negatives.ts` in each tree in turn. Compare `shots/exhibit-negatives` with the same pixel metric. On the revised tree `--gallery` also checks the arrow keys, B and the dimensions and loading of every pair. Controls use the night half of pairs, the lower half of the six-person study, native door and visitor prints, 1440 × 900 for the crowd and 960 × 540 for the remaining full views. The 270-row hall control uses a 480 × 270 internal print. The comparison covers 12 gate, 3 visitor, 5 brochure, 12 pen, 8 building, 14 world, 12 effects, 8 pack, 6 herd, 4 crowd and 6 arrival views. The historical files stay in place.

| Changed night control | Pixels | Cause |
|---|---:|---|
| `arrival-forecourt` | 387 | Mosaic seen through the gate |
| `arrival-kerb` | 13,869 | Inlay on the near paving |
| `arrival-stop` | 9,252 | Lower edge of the forecourt fan |
| `arrival-walk` | 1,863 | Fan behind the entrance |
| `arrival-west` | 810 | Oblique slice of the forecourt |
| `brochure-breach-center` | 7,848 | Hall medallion |
| `brochure-breach-center&rows=270` | 7,932 | Same medallion at 270 rows |
| `brochure-pair` | 2,682 | Hall medallion in the night half |
| `doors-gate-overlap-10` | 28 | Floor paint removed beside the right post |
| `doors-gate-overlap-4` | 112 | Same ground closer in |
| `fx-fx.blood-breach` | 9 | One native pixel of the old marked floor behind the effect |
| `herd-animal.triceratops-breach` | 54 | Sliver of marked ground at right |
| `night-visitor-40` | 1 | Distant hall inlay |
| `pens-fence.wire-breach` | 5,751 | Former number and track area visible through the wire |
| `world-ground.service-road-breach` | 22,977 | Service paving and shoulders |
| `world-prop.crate-breach` | 3,843 | Service paving around the crate |
| `world-prop.jeep-breach` | 4,599 | Service paving under the jeep |
| `world-set-pair` | 1,026 | Joined view of service paving at right |

No changes to the night camera, fog distances, lamps, actors, door motion, wayfinding signs or outside landscape were needed.

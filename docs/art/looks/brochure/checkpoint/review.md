# The guard desk at the tunnel

[Proof page](../../../../../look-checkpoint.html) · [Placement, clocks and pencil](../../brochure.md#the-checkpoint-and-the-fixed-map) · [Every exposure and its cost](costs.csv)

I read the uncaptioned strips at 320 × 180, then changed the cuts and photographed them again. This is my own review of staged scenes through the game's night print, held depth pass and day camera. The live night is unchanged. Use **First print** to compare the two, **Strip** to isolate a frame and **Play** to step through the samples. The pickup strips sample the grips more often than the holds.

| Piece | What I saw and changed | What still strains |
|---|---|---|
| [Pistol](pistol.png) | The [first empty gun](pistol-first.png) looked like another carry. I rolled it towards the eye, opened the gap between the rails and exposed the pale barrel. Four brass seats then three, all hollow at lock. The raised front bead now sits just below centre. | The empty pose tells more than the slide travel alone. Keep it up on the last shot. |
| [Paper](paper.png) | On the [first sheet](paper-first.png) the tight fan vanished in the paths. Blue hatching and a pale edge separate the bearing from graphite places. The fan now opens upwards, upper right, then lower right across the three examples. The dark patch beside M in the first pistol frame with seven rounds became three paper folds. | The 3 m ring is smaller than a pencil stroke at whole-park scale. Its open centre needs a minimum nib. Crowded racks can still cover a path. |
| [Desk](desk.png) | The [close crop](desk-first.png) lost the badge and the [first gun](takePistol-first.png) balanced on the grip. I kept the badge over the lamp, added a muzzle rest and delayed holstering so the [left thumb](takeMap.png) arrives before the gun disappears. The [day shield](deskDay.png) repeats on the roof. | At 20 m I can pick out the booth and sign. The wall chart only makes sense near the counter. |
| [Wrecks](wrecks.png) | The [first cabins](wrecks-first.png) could have been machines parked in grass. I opened the ribs, put a snapped boom on each outer edge and brought the painted pads and folded blades out of the dark. At 30 m neither sits level. At 8 m the broken tail rotors and skids identify them. | The rolled cabin loses its windscreen sooner than the nose-down one. Keep both broadside to the approach. |
| [Barrier](barrier.png) | In the [first pair](barrier-first.png) I could see stripes floating in a black gap. Sky reflection now holds the braces and seam through the fog. The caution bar shrinks to a clear turquoise square and the road continues between the piers. The [day road](gateDay.png) reaches the shuttle loop. | At 30 m the open glass is only a few pixels. The gap carries the answer. |

## Reading the strips

* [Five grounds](surfaces.png) and [forest and road](edges.png) hold heading fixed. Columns use 60 m ±90°, 12 m ±30° and 3 m ±8°. [Actual park](ground.png) starts clean and cycles the bearing, ring, cross and two rounds over meadow, walk, water, pen and hall. The [ordinary lift](raise.png) keeps a thumb or weapon in frame through the gap in the [first lift](raise-first.png).
* The desk is 4, 8 and 20 m from the canopy. [Under the desk](takePistol.png) ends where [the wall pickup](takeMap.png) starts. The [first wall strip](takeMap-first.png) lost the gun early and already showed a completed job. The final one gives two new places. The paired wrecks are 30 and 20 m down the approach, then each at 8 m. Barrier rows run 30, 20 and 8 m from the leaves, closed on the left.
* Day frames are 1280 × 800. The [distance crops](surveyDay.png) keep native pixels at 135 and 273 m half-height. The [original](surveyDay-first.png) spent 1,724 triangles including shadows for a desk and closed gate. Variant 81 spends 310 in the same two opaque calls plus the shared shadow pass. That fits the 400 left in the earlier staffed survey. This is a component comparison, and the integrated park still needs measuring.

## Reprint

Run `pnpm dev` and open `/look-checkpoint.html` for saved prints or add `?live` to draw each selected strip and inspect single-frame costs. Run `node src/lookspage/checkpoint/shots.ts final` to replace final PNGs and the ledger sequentially. The [early ledger](costs-first.csv) covers the first pistol and paper sitting only. Night figures exclude the final one-triangle screen pass and canvas strokes. Run `LOOK_COSTS=1 pnpm vitest run src/assets/looks/brochure/checkpoint.test.ts tools/look-cost.test.ts --silent=false` for the component counts.

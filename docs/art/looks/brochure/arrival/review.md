# Caldera Reserve · The way in

[First frame](first.png) · [From the hall](forecourt.png) · [Placement, timing and camera](../../brochure.md#the-way-in) · [Proof page](../../../../../look-arrival.html)

**1 · Entrance.** At the [default zoom](default-before.png) the paving ended in an empty half circle. [Now](default-after.png) two flagpoles frame a low, straight sign so the tall arch still belongs to the visitor center. [Up close](court.png), the hall's gold strips, striped awnings, Pip and the footprint in the floor repeat at the four lanes. The 22 m opening fits. At site scale the lettering disappears and the road, pale fan and gate line have to do the work.

**2 · Approach.** [Before](far-before.png) the field had no connection to the park. [After](far-after.png) a bending road runs to a planted loop, six bays, three cars and one shuttle. Small groups get down beside a two-sided welcome board. I kept the almond clumps to the road edge so the lawn still ends at the hedge. The bus stays parked, and the same fourteen walkers repeat. They supply scale before the first paying guest.

**3 · Closing time.** The old opening had nothing to catch the rush. The grille dropped. Rails wedged into it, one end of the sign came away and Pip kept smiling. At 30 m the [last path cell](walk.png) sees a souvenir trapped in the only missing pane. [From the west lawn](west.png) the fallen sign barely clears the fog. This is the weakest view. The hall hides most of the gate from the walk, and another light would compete with the strongpoint. The [forecourt](forecourt.png), [kerb](kerb.png), [shuttle step](stop.png) and [parking bays](bays.png) show the trail farther out. These four camera positions are outside the playable route. No change to collision or the escape.

**4 · Opening shot.** The old fit gave the first pen plenty of lawn and put both labels across the roofs. [Step 3](first.png) centres the crossing between gate and hall, with the flask still in sight for the advisor's first instruction. It costs building room. Return to the normal fit as soon as the player starts a pen.

## Exposures

Run `node src/lookspage/arrival/shots.ts` for all plates or append view names. Open `look-arrival.html?view=first`, use left and right to change plates, or add `&t=3` to sample another second. One still per load at 960 × 540. The game screens draw seed 1 at the start (step 5), the built linear park (step 8), and its breach at the bunker door with the camera relocated. The close cut uses step 1. Night uses the game's 320 × 180 print at 3×. Both 30 m lenses measure to the gate centre on the ground and clear the player radius against the saved level colliders. Only the proof adds these pieces. The game lanes still need to place them.

## Frame checks

* The eight art batches at `1cdb7f7` already differed from the archive in 38 places. Every name and changed pixel count matches the [previous night record](../night/frames.md), omitting its generated-only 480 control. New exposures before and after this work gave **0 changed of 162** with `node tools/diff-look.ts`, including that control.
* `pnpm proof:shapes 1` matched in 15 of 16 frames. In `linear/07-mid-route.png`, 438,689 pixels changed with the warning pulse. I replayed the same save on both builds, paused the existing `.fp-hud .near` animation at 0 and 550 ms and also hid that layer. **0 changed of 3** in those comparisons. The animation runs on browser time even when game time is stopped.

# The daytime siren

[Gallery](../../../../../look-day-loose.html) · [Game handoff](../../brochure.md#the-daytime-siren) · [Still camera](../../../../../src/lookspage/day-loose/photo.ts) · [Checks](../../../../../src/assets/looks/brochure/day-loose.test.ts)

Open `look-day-loose.html` in the running site. Arrows step, **B** flips, clicking opens the 1440 × 900 photograph. These are staged console comparisons. The same seed-1 plan renderer draws six enclosures, 98 walkers, arrivals, the dressed walk and the island on both sides. The controls reproduce the alarm entities, labels and marks at 923827a without the side cards. The compys use a demonstration enclosure because they have no purchase in the builder.

## Outside pen 03

At 1.14 s the old tag and red square hid a life-size idle animal among walkers. The alarm now stays above the [open gate](gate-after.jpg) or [broken bay](bay-after.jpg). Footprints and a toppled board lead to a striped ring with clear ground inside. The animals dash, stop to look and turn. Separate strides and five compys or three larger runners make a flock visible without changing occupancy. Large residents run alone.

| Animal | Opening · 40 m | One step out · 60 m |
|---|---|---|
| Compy | [Before](compy-40-before.jpg) · [After](compy-40-after.jpg) | [Before](compy-60-before.jpg) · [After](compy-60-after.jpg) |
| Dilophosaurus | [Before](dilophosaurus-40-before.jpg) · [After](dilophosaurus-40-after.jpg) | [Before](dilophosaurus-60-before.jpg) · [After](dilophosaurus-60-after.jpg) |
| Diplodocus | [Before](diplodocus-40-before.jpg) · [After](diplodocus-40-after.jpg) | [Before](diplodocus-60-before.jpg) · [After](diplodocus-60-after.jpg) |
| Gallimimus | [Before](gallimimus-40-before.jpg) · [After](gallimimus-40-after.jpg) | [Before](gallimimus-60-before.jpg) · [After](gallimimus-60-after.jpg) |
| Stegosaurus | [Before](stegosaurus-40-before.jpg) · [After](stegosaurus-40-after.jpg) | [Before](stegosaurus-60-before.jpg) · [After](stegosaurus-60-after.jpg) |
| Triceratops | [Before](triceratops-40-before.jpg) · [After](triceratops-40-after.jpg) | [Before](triceratops-60-before.jpg) · [After](triceratops-60-after.jpg) |
| Tyrannosaurus | [Before](tyrannosaurus-40-before.jpg) · [After](tyrannosaurus-40-after.jpg) | [Before](tyrannosaurus-60-before.jpg) · [After](tyrannosaurus-60-after.jpg) |
| Velociraptor | [Before](velociraptor-40-before.jpg) · [After](velociraptor-40-after.jpg) | [Before](velociraptor-60-before.jpg) · [After](velociraptor-60-after.jpg) |

[First pass at 25%](first-quarters.jpg) · [Second pass at 25%](final-quarters.jpg). At 360 × 225 my eye went to the red rim first. Dust took the fifth compy and the nearest people still looked like walkers. I thinned the rim, spread the runners, moved dust back and enlarged the fleeing pose. In all eight revisions I find the animal on the walk below 03 and see people part to both sides. Compys are still the hardest to identify at this size. Raptors bunch on the turn.

## The rest of the walk

| Subject | Before | Revision and remaining limit |
|---|---|---|
| [Guests](scatter-after.jpg) | The walk stayed full. | The nearest guests clutch their hats and break into a run. Distant visitors continue their stroll so the alarm has a visible edge. At survey scale the crowd still bunches beside the jeep. |
| [Departure](leaving-after.jpg) · [Crossing](crossing-after.jpg) · [Arrival](arriving-after.jpg) | A floating shield travelled while the jeep stayed parked. | Reyes's face follows the jeep off the apron. [Stun](stun-after.jpg) turns the ring green for the [return](home-after.jpg). [Injury](injured-after.jpg) puts Reyes on a cot with a medical badge. [Lethal](lethal-after.jpg) leaves a dark X and a vacant pen after the fall. The trolley shrinks the load to fit the gate. The jeep follows supplied points and has no collision solver. |
| [Outside](unwatched-after.jpg) · [Inside](watched-after.jpg) | The earlier start was easy to miss. | At 0.43 s the same watched dispatch is three cells ahead. Chevrons connect the existing purple light with its station. From outside reach the roof still partly hides the departing jeep. |
| [Old depth](river-legacy-before.jpg) · [Current depth](river-legacy-after.jpg) | At 273 m the old lawn cut pale wedges into the channel. | The checkout already recesses the lawn by .19 m in view depth. I restored only ac17c7b's old depth expression in the control to isolate the cause. Dry samples fell from 26 to 0 of 351 across 39 cells. This tests the channel interior on one survey. No stock shader edit was needed. |

## Widest day frame

Follow the same raptors out through [90 m](velociraptor-90-after.jpg), [135 m](velociraptor-135-after.jpg) and [200 m](velociraptor-200-after.jpg). The gallery includes their matched controls.

The 30 × 20 survey at 273 m shows the raptor alarm four cells into dispatch. The [control](river-273-before.jpg) took **293,718 triangles and 395 calls**. The [revision](river-273-after.jpg) took **301,500 and 415**. The increase of 7,782 triangles and 20 calls includes the moving stencil. Both use the current river. No new textures or tile ids.

Run `node src/lookspage/day-loose/shots.ts river-273 river-legacy` to repeat the water check. Add `--control` for the old exposures. Omit view names for the full set. Each photograph gets one render on a single browser page. Output defaults to `shots/day-loose` and `--publish` writes here.

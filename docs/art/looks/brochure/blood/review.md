# Bloodshot

[Proof page](../../../../../look-blood.html) · [250 ms without labels](../../../../../look-blood.html?glance) · [Look handoff](../../brochure.md#bloodshot) · [Drawing](../../../../../src/assets/looks/brochure/blood-lines.ts)

A hit wets all four edges at once. Three hanging runs catch the light over the view and the side vessels fork back into dark clots. The shape persists until the mend. I left out direction because that would invite a reading of something approaching from one side.

## Prints

Each sheet has three matched 320 × 180 columns. Read left to right for unhurt, the old dry rim and hurt at 1.50 s. Rows give colour, linear-luminance grey, protanopia and deuteranopia. The latter two use the full-severity [Machado, Oliveira and Fernandes matrices](https://www.inf.ufrgs.br/~oliveira/pubs_files/CVD_Simulation/CVD_Simulation.html) on the entire image in linear sRGB.

| Exposure | First | Second | My read with captions covered |
|---|---|---|---|
| Open ground | [1](first/ground.png) | [2](final/ground.png) | The wet drop over the trees and the forks on both sides survive black. No bearing to follow. |
| Station | [1](first/room.png) | [2](final/room.png) | The dark outline separates the blood from the lamp pool. The rack and its key remain clear. |
| Pen | [1](first/fence.png) | [2](final/fence.png) | The straight rails pass behind the curves. The left edge is busy against the broken bay. |
| Raptor at 8 m | [1](first/raptor.png) | [2](final/raptor.png) | The eye goes from the hanging blood to the animal between the ticks. The banner still competes with a few branches. |
| Raised paper | [1](first/map.png) | [2](final/map.png) | The glove takes a few tips. All the paper marks survive. |
| Shot | [1](first/flash.png) | [2](final/flash.png) | The white hand and grass flare up. The dark red edges stay in place, away from the flash. |

[First hit](final/arrival.png) · [Mend](final/leaving.png) · [Second hit](final/last.png) · [First attempts at arrival](first/arrival.png), [mend](first/leaving.png) and [death](first/last.png)

**Second pass.** Thin bright outlines looked electric and the first mend left isolated specks. I shaded one side of the vessels, drew smaller branches that join back up, hung heavier drops with paper glints and moved the most visible right drop off the banner. The whole network now pulls out intact. I narrowed the sides on short margins and reopened a break that closed at 270 rows. The final live mask leaves 44,403 of 57,600 pixels untouched (77.1%). Its clear middle includes the 208 × 128 rectangle from (56,40) through (263,167) for the sight and lifted map.

**Unresolved.** I would call it blood in colour and expect a stranger to recognise the dripping injury in grey. In protanopia, especially in the station, the smallest forks go brown against the walls. The drops still look wet but could be sap. The old band looks like a warning in all three simulations. No stranger took the timed test. The first-hit line and heartbeat still matter for the one-hit rule.

[Capture](../../../../../src/lookspage/blood/photo.ts) uses the seed-1 night turn, game camera, print, held items and HUD. I staged the eye, moved one real raptor under a lamp and fired on cue. Rain is off. One exposure per scene keeps the hands identical in every column. The HUD from 960 × 540 is reduced onto the 320 × 180 world above each rim. [Today's rim](rim.png) freezes `hurtSvg(320,180,1.2)` at `a97a14d2`. Run `node src/lookspage/blood/shots.ts` for the second prints and timings. Append `--night` to recapture the six backgrounds sequentially. The [first prints](first/) are archived at `ddb40992`.

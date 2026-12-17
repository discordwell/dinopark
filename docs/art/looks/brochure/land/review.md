# Caldera Reserve · The island

[Game handoff](../../brochure.md#the-island) · [Frame comparison](frames.md) · [Photographer](../../../../../src/lookspage/land/photo.ts)

Open `look-land.html` and drag across a photograph, or press **B** to flip it. The arrows step between cameras. **Render still** draws one fresh exposure. The comparison uses unretouched 1440 × 900 frames without interface panels.

| Subject | What changed and why | What still shows |
|---|---|---|
| Surround | The old green plain had a scattering of trees and no landmarks. The road now crosses a lagoon to a flowering volcanic island. Cream surf, rocky keys and a dark hedge separate the usable rectangle from the beach. The causeway follows the existing four road bends. | The coast is a single mesh. The close lens still submits the offshore triangles. |
| Meadow | Replaced dark patches and mowing lines with a gentle green to straw shift, poppies, daisies, buttercups and occasional sandy stones. Small groups leave room to see a placement. | Pale flowers lose their individual heads at step 8. The largest blank spaces are still on the far bank. |
| Water | The lawn broke through the triangle fans at distance. The plan now recesses lawn depth by .19 m along the view, preserving its screen position. A whole curved reach carries the sand, foam and shallows. A shared clock moves the highlights on the river, lagoon and moat. | Several close bends still give away where the river changes row. The rule still claims the entire cell. |
| Forest and ridge | The dark forest squares now fade into grass. Exposed sides lose some of their outer trees, leaving at least one per wooded cell. Three cliff profiles vary the width and fractures between fixed joins. The summits sample the same grass as the field. | Long straight cliff runs still follow the survey. |
| Night | The new clumps fold low and lose their colour. Black water catches the lamps across the same bend. The moat keeps its built lip and gains moving highlights. | Away from a lamp the black river is easiest to locate by its pale bank. |

**Second pass.** In the [first wide study](reserve-wide-study.png) I judged roughly a quarter of the frame repetitive. The sea had a grid of scratches, bare rocks buried the island trees, and the little grass clouds still mottled the open north. I broke the glints into shorter groups, gave the keys different heights, planted the tops, widened the beach by the gate and quieted the grass. Close-ups exposed the sea ink on the outer leaves. I confined it to the water and added a regression check. Pentagonal crowns with folded tips save geometry. I still see about a tenth of the [finished wide view](reserve-wide-after.png) as quiet, mostly the north meadow and open channels. Those gaps leave room for buildings and make the keys easier to pick out.

## Day

Each cost is triangles / calls for the entire photograph, including stencil, instances and moving actors. Counts come from the software WebGL renderer at the game's 45° yaw, 30° pitch and 1–6000 m range. Steps 3, 7 and 8 have half-heights 40, 200 and 273 m.

| Camera | Before | After |
|---|---:|---:|
| Day two · step 8 | [587,333 / 441](reserve-wide-before.png) | [482,536 / 421](reserve-wide-after.png) |
| Day two · step 7 | [579,369 / 401](reserve-middle-before.png) | [480,748 / 386](reserve-middle-after.png) |
| Day two · step 3 | [301,480 / 79](reserve-first-before.png) | [278,919 / 71](reserve-first-after.png) |
| First morning · step 3 | [287,422 / 58](seed-first-before.png) | [269,085 / 51](seed-first-after.png) |
| Small park · step 3 | [76,900 / 69](small-first-before.png) | [106,894 / 66](small-first-after.png) |
| Small park · step 7 | [142,359 / 341](small-middle-before.png) | [145,399 / 333](small-middle-after.png) |
| Small park · step 8 | [142,359 / 341](small-wide-before.png) | [145,399 / 333](small-wide-after.png) |

The small park adapts the packet's 12 × 8 loop, three pens, 40 walkers and 30 tree positions. Both versions turn the hall south to meet the current loop, move two trees off the door and use the present plan scales. I scaled the old outer planting to fit that shorter boundary in the control. The 30 × 20 park uses the seed-1 thrill seeker at tick 60 of day two. The first morning shows the seed before any purchases. All day views use the real plan renderer with fixed actors at 1.14 s. The proof places the new assets without editing game code. Its empty-cell test uses drawn footprints as a proxy for the game's occupancy mask.

The [channel check](../../../../../src/lookspage/land/channel.ts) projects 13 samples within 2 m of each of the 39 cell centres. **46 of 507** samples showed grass before and **0 of 507** after. The five-cell river fixture uses 616 triangles in three draws in each look. With a 30 × 20 survey and the hall in column 10, the coast costs 61,619 triangles and one draw, down from 158,462 triangles and 24 draws for 342 trees and the old field. The exposed edges inside the hedge shed 43 trees in the day-two park. Neither new asset adds texture bytes or stencil triangles.

## On foot

These paired studies isolate the three changed night surfaces. The eye stands 1.65 m above grade. The 52° print uses 180 rows and 288 columns at 16:10, enlarged five times. The two right columns hold the camera fixed 1.5 seconds apart. The last row shows the same effect from the plan camera.

| Subject | Before | At 1.14 s | At 2.64 s |
|---|---|---|---|
| Flowers | [Before](meadow-before.png) | [Grey flowers](meadow-after.png) | Still |
| Bend | [Before](river-before.png) | [Lamp reflections](river-after.png) | [Later](river-later.png) |
| Moat | [Before](moat-before.png) | [Wall markers](moat-after.png) | [Later](moat-later.png) |
| Day bend | [Before](river-bend-before.png) | [Running light](river-bend-after.png) | [Later](river-bend-later.png) |

For controls, put `look-land.html`, `src/lookspage/land/` and the placement helper `src/assets/looks/brochure/land.ts` into a clean copy of `598ecee`. Run `node src/lookspage/land/shots.ts --control` there and copy the resulting `shots/land/*-before.png` here. Control mode skips all new placements. The control uses the original assets in that copy. Run `node src/lookspage/land/shots.ts --publish` on the revised tree. Each invocation uses a single browser and draws on demand.

# Frame comparison in play

[Review](review.md) · [Kit and measurements](../../brochure.md#measured-limits)

Each number counts changed output pixels, including depth of field and the 3× enlargement of the night image. All exposures used one software browser at a time, 960 × 540. No dimensions or file sets changed between the two runs of a comparison.

## Game and additional photographs

`node tools/diff-look.ts before after` compared the two shapes, the opening and the 23 additional views. **45 of 48 changed**. The cut at 0.2 s and both generated level diagrams match pixel for pixel. The maps are live plans in the player's hands. The two strongpoint captures also include a real-time CSS pulse around the edges (`fp-pulse` in `src/game/fp/hud.ts`). Its phase varies with capture time even at a fixed simulation tick. The large count there cannot be attributed to the building.

| Pair | Pixels | What changed |
|---|---:|---|
| [ingame/apex-12-eat](apex.png) | 74,079 | Grey scales, teeth and lowered feeding head |
| [ingame/apex-12-warn](apex.png) | 39,006 | Grey scales, raised head and flushed display |
| [ingame/apex-18-eat](apex.png) | 27,693 | Grey scales, teeth and lowered feeding head |
| [ingame/apex-18-warn](apex.png) | 14,085 | Grey scales, raised head and flushed display |
| [ingame/arrival](arrival.png) | 203,520 | Staged arch, hatchery, hedge and unit trees |
| [ingame/dilophosaurus-12-eat](dilophosaurus.png) | 14,994 | Grey scales, teeth and lowered feeding head |
| [ingame/dilophosaurus-12-warn](dilophosaurus.png) | 11,151 | Grey scales, raised head and flushed display |
| [ingame/dilophosaurus-18-eat](dilophosaurus.png) | 5,724 | Grey scales, teeth and lowered feeding head |
| [ingame/dilophosaurus-18-warn](dilophosaurus.png) | 4,041 | Grey scales, raised head and flushed display |
| [ingame/front](front.png) | 213,219 | Intact wall below the roof tear |
| [ingame/ignore](ignore.png) | 6,525 | Live feeding pack, new hide and lower heads |
| [ingame/mouth](mouth.png) | 45,981 | Lit jambs, ribs and floor |
| [ingame/pack-ignore](pack-ignore.png) | 11,466 | Same feed with broadside headings staged |
| [ingame/pack-watch](pack-watch.png) | 6,399 | Same warning with raised crests staged |
| [ingame/scale](scale.png) | 24,344 | Unit crowns and their shadows |
| [ingame/seed](seed.png) | 75,007 | Live arch, flask, last mower pass and forest |
| [ingame/site](site.png) | 375,690 | Staged meadow, darker field, ring, approach and unit trees |
| [ingame/velociraptor-12-eat](velociraptor.png) | 6,552 | Grey scales, teeth and lowered feeding head |
| [ingame/velociraptor-12-warn](velociraptor.png) | 6,534 | Grey scales, raised head and flushed display |
| [ingame/velociraptor-18-eat](velociraptor.png) | 2,268 | Grey scales, teeth and lowered feeding head |
| [ingame/velociraptor-18-warn](velociraptor.png) | 2,313 | Grey scales, raised head and flushed display |
| [ingame/watch](watch.png) | 4,347 | Live stalk, new hide and teeth, still using walk |
| [ingame/works](works.png) | 38,909 | Empty mint pad, windsock and warm paving |
| [opening/02-claw](opening-02-claw.png) | 36,378 | Sill behind the claw |
| [opening/03-tunnel](opening-03-tunnel.png) | 8,028 | Recessed light strips and threshold spill |
| [opening/04-raptor](opening-04-raptor.png) | 8,667 | Back view of the tunnel and hunter |
| [opening/05-door](opening-05-door.png) | 4,638 | Lit ribs visible through the closing door |
| [opening/06-outside](opening-06-outside.png) | 66,762 | Apex and runner, scales and teeth |
| [opening/07-map](opening-07-map.png) | 24,201 | Updated plan on the held face |
| [opening/still-1-caught](opening-still-1-caught.png) | 45,595 | Brighter mouth through the red wash |
| [opening/still-2-restart](opening-still-2-restart.png) | 49,835 | Floor and jambs leading into the tunnel |
| [shapes/linear/01-builder](linear-01-builder.png) | 51,848 | New yard, trees, entrance and meadow edge |
| [shapes/linear/02-builder-clear](linear-02-builder-clear.png) | 39,808 | Wider view of the same park and perimeter |
| [shapes/linear/04-map](linear-04-map.png) | 28,899 | Updated park on paper and foliage behind it |
| [shapes/linear/05-door](linear-05-door.png) | 23,139 | Near planting and opening beyond the door |
| [shapes/linear/06-first-relay](linear-06-first-relay.png) | 21,654 | Planting around the walk and platform |
| [shapes/linear/07-mid-route](linear-07-mid-route.png) | 1,971 | Distant fronds and verge |
| [shapes/linear/08-strongpoint](linear-08-strongpoint.png) | 353,783 | Near planting and the phase of the red pulse |
| [shapes/sprawling/01-builder](sprawling-01-builder.png) | 38,513 | New yard, trees, entrance and meadow edge |
| [shapes/sprawling/02-builder-clear](sprawling-02-builder-clear.png) | 41,121 | Wider view of the same park and perimeter |
| [shapes/sprawling/04-map](sprawling-04-map.png) | 182,115 | Updated plan and heliconia clear of the paper |
| [shapes/sprawling/05-door](sprawling-05-door.png) | 407,070 | Heliconia folds clear of the eye |
| [shapes/sprawling/06-first-relay](sprawling-06-first-relay.png) | 33,494 | Planting around the walk and platform |
| [shapes/sprawling/07-mid-route](sprawling-07-mid-route.png) | 6,660 | Distant fronds and verge |
| [shapes/sprawling/08-strongpoint](sprawling-08-strongpoint.png) | 218,007 | Near planting and the phase of the red pulse |

## Catalogue

The baseline was a fresh shoot of `a3bfbc0`. Running the retained `tools/diff-look.ts` against the saved copy before edits gave zero differences. After edits **150 of 169 changed**, including two of the seven UI views. The other 162 are the eight batches in the [original comparison](../verification.md). The 480 control stays in `shots/look/brochure`. The last quill adjustment is specific to `warn`, which only the new page selects.

The middle column headed **Prior** separates existing drift in 16 committed PNGs from the work here. It compares the old packet with the fresh baseline. **Pass** compares the fresh baseline with this pass. The three rows with zero in Pass only refresh a previously stale photograph. No old count is added to a new count. The pictures include their surroundings. For example, a changed view of a bench can show the same bench against a new tree. The frame counts include the shadows of the new crowns, and distant culling follows the new bounds.

| Plate | Prior | Pass | Source of this pass |
|---|---:|---:|---|
| [brochure/breach-center](../breach-center.png) | 0 | 40,320 | Hall frontage and queue |
| brochure/breach-center-480 | 0 | 37,204 | Hall frontage and queue |
| [brochure/breach-gate](../breach-gate.png) | 0 | 33,183 | Grey apex and teeth at gate |
| [brochure/breach-path](../breach-path.png) | 0 | 10,377 | Walk planting |
| [brochure/builder](../builder.png) | 0 | 105,646 | Hall, trees and shadows |
| [brochure/builder-far](../builder-far.png) | 0 | 46,693 | Hall, trees and shadows |
| [brochure/builder-near](../builder-near.png) | 0 | 119,610 | Hall, trees and shadows |
| [brochure/builder-park](../builder-park.png) | 0 | 18,537 | Hall, trees and shadows |
| [brochure/pair](../pair.png) | 0 | 91,208 | Hall, trees and shadows |
| [buildings/building.bunker-breach](../buildings/building.bunker-breach.png) | 0 | 1,404 | Planting around the building |
| [buildings/building.bunker-builder](../buildings/building.bunker-builder.png) | 0 | 70,745 | Planting around the building |
| [buildings/building.lab-breach](../buildings/building.lab-breach.png) | 0 | 32,859 | Flask, hatchery and planting |
| [buildings/building.lab-builder](../buildings/building.lab-builder.png) | 0 | 88,251 | Flask, hatchery and planting |
| [buildings/building.strongpoint-breach](../buildings/building.strongpoint-breach.png) | 0 | 8,415 | Yard surroundings, night pad unchanged |
| [buildings/building.strongpoint-builder](../buildings/building.strongpoint-builder.png) | 0 | 94,673 | Pad, windsock and planting |
| [buildings/platform.deck-builder](../buildings/platform.deck-builder.png) | 0 | 50,377 | Planting around the building |
| [buildings/platform.viewing-builder](../buildings/platform.viewing-builder.png) | 0 | 50,377 | Planting around the building |
| [buildings/set-builder](../buildings/set-builder.png) | 0 | 62,738 | Hall, lab, empty pad, road and planting |
| [buildings/set-pair](../buildings/set-pair.png) | 0 | 55,420 | Planting around the building |
| [buildings/station.security-breach](../buildings/station.security-breach.png) | 0 | 1,323 | Planting around the building |
| [buildings/station.security-builder](../buildings/station.security-builder.png) | 0 | 69,915 | Planting around the building |
| [buildings/vehicle.helicopter-breach](../buildings/vehicle.helicopter-breach.png) | 0 | 45 | Planting around the building |
| [buildings/vehicle.helicopter-builder](../buildings/vehicle.helicopter-builder.png) | 0 | 93,289 | Pad, windsock and planting |
| [fx/console-day](../fx/console-day.png) | 0 | 74,344 | Park, hall and tree shadows behind effects |
| [fx/fx-night](../fx/fx-night.png) | 0 | 137,241 | Animal surfaces and park background |
| [fx/fx.blood-breach](../fx/fx.blood-breach.png) | 0 | 11,970 | Animal surfaces and park background |
| [fx/fx.blood-builder](../fx/fx.blood-builder.png) | 0 | 94,267 | Park, hall and tree shadows behind effects |
| [fx/fx.dust-breach](../fx/fx.dust-breach.png) | 0 | 34,335 | Animal surfaces and park background |
| [fx/fx.dust-builder](../fx/fx.dust-builder.png) | 0 | 127,453 | Park, hall and tree shadows behind effects |
| [fx/fx.flare-glow-breach](../fx/fx.flare-glow-breach.png) | 0 | 33,030 | Animal surfaces and park background |
| [fx/fx.flare-glow-builder](../fx/fx.flare-glow-builder.png) | 0 | 94,545 | Park, hall and tree shadows behind effects |
| [fx/fx.muzzle-breach](../fx/fx.muzzle-breach.png) | 0 | 54,828 | Animal surfaces and park background |
| [fx/fx.muzzle-builder](../fx/fx.muzzle-builder.png) | 0 | 81,723 | Park, hall and tree shadows behind effects |
| [fx/fx.spark-breach](../fx/fx.spark-breach.png) | 0 | 24,228 | Animal surfaces and park background |
| [fx/fx.spark-builder](../fx/fx.spark-builder.png) | 0 | 111,988 | Park, hall and tree shadows behind effects |
| [fx/fx.stun-breach](../fx/fx.stun-breach.png) | 0 | 29,322 | Animal surfaces and park background |
| [fx/fx.stun-builder](../fx/fx.stun-builder.png) | 0 | 127,451 | Park, hall and tree shadows behind effects |
| [fx/fx.tracer-breach](../fx/fx.tracer-breach.png) | 0 | 55,791 | Animal surfaces and park background |
| [fx/fx.tracer-builder](../fx/fx.tracer-builder.png) | 0 | 87,558 | Park, hall and tree shadows behind effects |
| [fx/marker.incident-breach](../fx/marker.incident-breach.png) | 0 | 8,208 | Planting behind marker |
| [fx/marker.incident-builder](../fx/marker.incident-builder.png) | 0 | 127,486 | Park, hall and tree shadows behind effects |
| [fx/marker.relay-breach](../fx/marker.relay-breach.png) | 0 | 6,912 | Planting behind marker |
| [fx/marker.relay-builder](../fx/marker.relay-builder.png) | 0 | 118,607 | Park, hall and tree shadows behind effects |
| [fx/marker.team-breach](../fx/marker.team-breach.png) | 0 | 5,535 | Planting behind marker |
| [fx/marker.team-builder](../fx/marker.team-builder.png) | 0 | 121,639 | Park, hall and tree shadows behind effects |
| [fx/set-builder](../fx/set-builder.png) | 0 | 74,229 | Park, hall and tree shadows behind effects |
| [fx/set-pair](../fx/set-pair.png) | 0 | 53,425 | Animal surfaces and park background |
| [herd/animal.diplodocus-breach](../herd/animal.diplodocus-breach.png) | 0 | 69,795 | Herd scale material and planting |
| [herd/animal.diplodocus-builder](../herd/animal.diplodocus-builder.png) | 0 | 34,358 | Trees, forest floor and shadows around pens |
| [herd/animal.gallimimus-breach](../herd/animal.gallimimus-breach.png) | 0 | 23,112 | Herd scale material and planting |
| [herd/animal.gallimimus-builder](../herd/animal.gallimimus-builder.png) | 0 | 34,878 | Trees, forest floor and shadows around pens |
| [herd/animal.stegosaurus-breach](../herd/animal.stegosaurus-breach.png) | 0 | 43,920 | Herd scale material and planting |
| [herd/animal.stegosaurus-builder](../herd/animal.stegosaurus-builder.png) | 0 | 35,110 | Trees, forest floor and shadows around pens |
| [herd/animal.triceratops-breach](../herd/animal.triceratops-breach.png) | 0 | 28,593 | Herd scale material and planting |
| [herd/animal.triceratops-builder](../herd/animal.triceratops-builder.png) | 0 | 35,110 | Trees, forest floor and shadows around pens |
| [herd/diplodocus-builder](../herd/diplodocus-builder.png) | 0 | 38,584 | Trees, forest floor and shadows around pens |
| [herd/diplodocus-feeding](../herd/diplodocus-feeding.png) | 193,182 | 31,618 | Trees, forest floor and shadows around pens |
| [herd/gallimimus-builder](../herd/gallimimus-builder.png) | 0 | 40,319 | Trees, forest floor and shadows around pens |
| [herd/herd-far](../herd/herd-far.png) | 0 | 19,336 | Trees, forest floor and shadows around pens |
| [herd/set-builder](../herd/set-builder.png) | 0 | 21,037 | Trees, forest floor and shadows around pens |
| [herd/set-overview](../herd/set-overview.png) | 0 | 20,101 | Trees, forest floor and shadows around pens |
| [herd/set-pair](../herd/set-pair.png) | 0 | 45,283 | Herd scale material and planting |
| [herd/stegosaurus-builder](../herd/stegosaurus-builder.png) | 0 | 40,297 | Trees, forest floor and shadows around pens |
| [herd/triceratops-builder](../herd/triceratops-builder.png) | 0 | 40,319 | Trees, forest floor and shadows around pens |
| [herd/triceratops-charge](../herd/triceratops-charge.png) | 0 | 20,124 | Herd scale material and planting |
| [opening/fp.flare-breach](../opening/fp.flare-breach.png) | 900 | 38,313 | Park background beyond equipment |
| [opening/fp.flare-builder](../opening/fp.flare-builder.png) | 0 | 103,428 | Park planting and opening set |
| [opening/fp.hands-breach](../opening/fp.hands-breach.png) | 90 | 3,087 | Threshold, ribs and tunnel lighting |
| [opening/fp.hands-builder](../opening/fp.hands-builder.png) | 0 | 103,428 | Park planting and opening set |
| [opening/fp.map-breach](../opening/fp.map-breach.png) | 0 | 34,479 | Park background beyond equipment |
| [opening/fp.map-builder](../opening/fp.map-builder.png) | 0 | 103,428 | Park planting and opening set |
| [opening/fp.rifle-breach](../opening/fp.rifle-breach.png) | 900 | 37,053 | Park background beyond equipment |
| [opening/fp.rifle-builder](../opening/fp.rifle-builder.png) | 0 | 103,428 | Park planting and opening set |
| [opening/opening.claw-breach](../opening/opening.claw-breach.png) | 103,320 | 30,105 | Tear, sill and dome lighting |
| [opening/opening.claw-builder](../opening/opening.claw-builder.png) | 0 | 112,170 | Park planting and opening set |
| [opening/opening.dome-breach](../opening/opening.dome-breach.png) | 28,809 | 639 | Threshold, ribs and tunnel lighting |
| [opening/opening.dome-builder](../opening/opening.dome-builder.png) | 12,713 | 83,776 | Park planting and opening set |
| [opening/opening.door-breach](../opening/opening.door-breach.png) | 207 | 1,125 | Threshold, ribs and tunnel lighting |
| [opening/opening.door-builder](../opening/opening.door-builder.png) | 0 | 106,217 | Park planting and opening set |
| [opening/opening.map-breach](../opening/opening.map-breach.png) | 8,361 | 0 | Earlier drift only |
| [opening/opening.map-builder](../opening/opening.map-builder.png) | 0 | 103,428 | Park planting and opening set |
| [opening/opening.tunnel-breach](../opening/opening.tunnel-breach.png) | 0 | 145,944 | Threshold, ribs and tunnel lighting |
| [opening/opening.tunnel-builder](../opening/opening.tunnel-builder.png) | 0 | 109,085 | Park planting and opening set |
| [opening/scene-cut](../opening/scene-cut.png) | 120,177 | 0 | Earlier drift only |
| [opening/scene-grab](../opening/scene-grab.png) | 109,269 | 24,840 | Tear, sill and dome lighting |
| [opening/scene-map](../opening/scene-map.png) | 3,375 | 0 | Earlier drift only |
| [opening/scene-run](../opening/scene-run.png) | 4,743 | 23,292 | Threshold, ribs and tunnel lighting |
| [opening/scene-tear](../opening/scene-tear.png) | 56,232 | 34,272 | Tear, sill and dome lighting |
| [opening/scene-tunnel](../opening/scene-tunnel.png) | 0 | 57,501 | Threshold, ribs and tunnel lighting |
| [opening/set-builder](../opening/set-builder.png) | 0 | 67,178 | Park planting and opening set |
| [opening/set-pair](../opening/set-pair.png) | 56,142 | 44,818 | Tear, sill and dome lighting |
| [pack/animal.compy-breach](../pack/animal.compy-breach.png) | 0 | 162 | Background planting |
| [pack/animal.compy-builder](../pack/animal.compy-builder.png) | 0 | 66,775 | Park, hall and planting |
| [pack/animal.dilophosaurus-breach](../pack/animal.dilophosaurus-breach.png) | 0 | 98,901 | Runner pose, hide, teeth or planting behind the pack |
| [pack/animal.dilophosaurus-builder](../pack/animal.dilophosaurus-builder.png) | 0 | 106,290 | Park, hall and planting |
| [pack/animal.velociraptor-breach](../pack/animal.velociraptor-breach.png) | 0 | 34,695 | Runner pose, hide, teeth or planting behind the pack |
| [pack/animal.velociraptor-builder](../pack/animal.velociraptor-builder.png) | 0 | 106,581 | Park, hall and planting |
| [pack/detail-six](../pack/detail-six.png) | 0 | 180 | Background planting |
| [pack/pack-truce](../pack/pack-truce.png) | 0 | 38,592 | Runner pose, hide, teeth or planting behind the pack |
| [pack/person.detail-breach](../pack/person.detail-breach.png) | 0 | 13,509 | Runner pose, hide, teeth or planting behind the pack |
| [pack/person.detail-builder](../pack/person.detail-builder.png) | 0 | 86,938 | Park, hall and planting |
| [pack/person.keeper-builder](../pack/person.keeper-builder.png) | 0 | 89,668 | Park, hall and planting |
| [pack/set-builder](../pack/set-builder.png) | 0 | 76,480 | Park, hall and planting |
| [pack/set-pair](../pack/set-pair.png) | 0 | 93,231 | Runner pose, hide, teeth or planting behind the pack |
| [pack/velociraptor-tunnel](../pack/velociraptor-tunnel.png) | 0 | 5,049 | Runner pose, hide, teeth or planting behind the pack |
| [pens/fence.broken-breach](../pens/fence.broken-breach.png) | 0 | 3,069 | Planting seen past the fixture |
| [pens/fence.broken-builder](../pens/fence.broken-builder.png) | 0 | 91,922 | Planting, shadows and surrounding park |
| [pens/fence.heavy-builder](../pens/fence.heavy-builder.png) | 0 | 94,601 | Planting, shadows and surrounding park |
| [pens/fence.light-breach](../pens/fence.light-breach.png) | 0 | 612 | Planting seen past the fixture |
| [pens/fence.light-builder](../pens/fence.light-builder.png) | 0 | 89,011 | Planting, shadows and surrounding park |
| [pens/fence.wire-breach](../pens/fence.wire-breach.png) | 0 | 26,469 | Grey apex beyond enclosure and planting |
| [pens/fence.wire-builder](../pens/fence.wire-builder.png) | 0 | 97,661 | Planting, shadows and surrounding park |
| [pens/ground.moat-breach](../pens/ground.moat-breach.png) | 0 | 972 | Planting seen past the fixture |
| [pens/ground.moat-builder](../pens/ground.moat-builder.png) | 0 | 81,430 | Planting, shadows and surrounding park |
| [pens/prop.sign.exhibit-breach](../pens/prop.sign.exhibit-breach.png) | 0 | 3,978 | Planting seen past the fixture |
| [pens/prop.sign.exhibit-builder](../pens/prop.sign.exhibit-builder.png) | 0 | 87,353 | Planting, shadows and surrounding park |
| [pens/prop.sign.regulation-breach](../pens/prop.sign.regulation-breach.png) | 0 | 639 | Planting seen past the fixture |
| [pens/prop.sign.regulation-builder](../pens/prop.sign.regulation-builder.png) | 0 | 77,226 | Planting, shadows and surrounding park |
| [pens/relay.box-20m](../pens/relay.box-20m.png) | 0 | 2,016 | Planting seen past the fixture |
| [pens/relay.box-breach](../pens/relay.box-breach.png) | 0 | 1,701 | Planting seen past the fixture |
| [pens/relay.box-builder](../pens/relay.box-builder.png) | 0 | 84,001 | Planting, shadows and surrounding park |
| [pens/set-builder](../pens/set-builder.png) | 0 | 49,719 | Planting, shadows and surrounding park |
| [pens/set-pair](../pens/set-pair.png) | 0 | 57,282 | Grey apex beyond enclosure and planting |
| [pens/tunnel.glass-breach](../pens/tunnel.glass-breach.png) | 0 | 49,869 | Grey apex beyond enclosure and planting |
| [pens/tunnel.glass-builder](../pens/tunnel.glass-builder.png) | 0 | 95,679 | Planting, shadows and surrounding park |
| [pens/tunnel.keeper.hatch-breach](../pens/tunnel.keeper.hatch-breach.png) | 0 | 53,685 | Grey apex beyond enclosure and planting |
| [pens/tunnel.keeper.hatch-builder](../pens/tunnel.keeper.hatch-builder.png) | 0 | 92,659 | Planting, shadows and surrounding park |
| [ui/icons](../ui/icons.png) | 0 | 4,665 | Windsock in the palette |
| [ui/in-place](../ui/in-place.png) | 47,319 | 67,714 | Plan behind the interface |
| [world/ground.forest-breach](../world/ground.forest-breach.png) | 0 | 17,010 | Forest floor and slimmer crowns |
| [world/ground.forest-builder](../world/ground.forest-builder.png) | 0 | 111,299 | Forest floor and slimmer crowns |
| [world/ground.ridge-builder](../world/ground.ridge-builder.png) | 0 | 43,553 | Planting around scenery |
| [world/ground.service-road-breach](../world/ground.service-road-breach.png) | 0 | 5,913 | Night vegetation behind the prop or terrain |
| [world/ground.service-road-builder](../world/ground.service-road-builder.png) | 0 | 76,760 | Warm paving and planting |
| [world/ground.water-breach](../world/ground.water-breach.png) | 0 | 15,183 | Night vegetation behind the prop or terrain |
| [world/ground.water-builder](../world/ground.water-builder.png) | 0 | 45,642 | Planting around scenery |
| [world/prop.bench-breach](../world/prop.bench-breach.png) | 0 | 234 | Night vegetation behind the prop or terrain |
| [world/prop.bench-builder](../world/prop.bench-builder.png) | 0 | 46,349 | Planting around scenery |
| [world/prop.carcass-breach](../world/prop.carcass-breach.png) | 0 | 900 | Night vegetation behind the prop or terrain |
| [world/prop.carcass-builder](../world/prop.carcass-builder.png) | 0 | 45,951 | Planting around scenery |
| [world/prop.crate-breach](../world/prop.crate-breach.png) | 0 | 10,521 | Night vegetation behind the prop or terrain |
| [world/prop.crate-builder](../world/prop.crate-builder.png) | 0 | 87,285 | Planting around scenery |
| [world/prop.debris-builder](../world/prop.debris-builder.png) | 0 | 47,897 | Planting around scenery |
| [world/prop.flare-builder](../world/prop.flare-builder.png) | 0 | 46,349 | Planting around scenery |
| [world/prop.jeep-breach](../world/prop.jeep-breach.png) | 0 | 10,296 | Night vegetation behind the prop or terrain |
| [world/prop.jeep-builder](../world/prop.jeep-builder.png) | 0 | 76,539 | Planting around scenery |
| [world/prop.radio-builder](../world/prop.radio-builder.png) | 0 | 48,493 | Planting around scenery |
| [world/river-far](../world/river-far.png) | 0 | 44,462 | Planting around scenery |
| [world/river-night](../world/river-night.png) | 0 | 17,235 | Night vegetation behind the prop or terrain |
| [world/set-builder](../world/set-builder.png) | 0 | 89,290 | Adjacent buildings and planting |
| [world/set-pair](../world/set-pair.png) | 0 | 72,202 | Adjacent buildings and planting |
| [world/station.ammo-builder](../world/station.ammo-builder.png) | 0 | 89,272 | Planting around scenery |
| [world/tunnel.keeper-builder](../world/tunnel.keeper-builder.png) | 0 | 64,946 | Adjacent buildings and planting |

## Portraits and cost

The separate `pnpm shots:look:faces` command reads the published station and grab PNGs. Against the five checked-in portraits only the two backgrounds changed. [Day](../faces/in-place-day.png) moves 62,236 pixels and [night](../faces/in-place-night.png) 131,103. The sheets of faces and the 3D lineup match. The two pavement diagnostics are outside the batches.

The counts below are maximum submitted triangles by day and night. Per-asset draw counts and texture bytes stay fixed. The hall drops from 178 to 166 stencil triangles. Every other existing stencil count holds. The verge is one opaque draw per variant when batched and casts no extra shadow. The hunters reuse the meshes and texture stock even with the new clips.

| Asset | Before | After |
|---|---:|---:|
| Hall | 6,088 / 6,030 | 5,724 / 6,030 |
| Lab | 4,204 / 4,141 | 2,958 / 2,975 |
| Strongpoint | 3,124 / 2,836 | 2,856 / 2,836 |
| Dome | 4,078 / 3,830 | 4,063 / 3,815 |
| Tunnel | 3,072 / 2,737 | 3,068 / 2,733 |
| Verge | New | 82 / 82 |

## Checks

`pnpm typecheck`, `pnpm build`, `pnpm proof:shapes 1` and `pnpm check:opening` passed. The opening reached the map in 14.9 s with no catch on the moving run. Standing still produced a catch and a restart facing the tunnel. `pnpm test --maxWorkers=3 --reporter=verbose` passed 817 tests across 79 files. A separate run of the five in-game art tests also checked the restored vertex positions, normals and paint after a warning.

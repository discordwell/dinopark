# Frame and cost checks

[Review](review.md) · [Packet limits](../../brochure.md#measured-limits)

I ran the eight packet batches in order in separate copies of `5a73477` and `3f38289`. One software browser at 960 × 540. The baseline run of `node tools/diff-look.ts tracked shots/look` matched all 161 tracked PNGs. The comparison file named `breach-center-480` is a 480 × 270 rendering, generated only. I kept the same extra control on both sides of the second run.

**39 changed of 162** with `node tools/diff-look.ts <before>/shots/look <after>/shots/look`. No lost, added or resized frames. I inspected the pairs and difference images. The left 480 × 540 crops of all eight split plates also matched in decoded RGBA. Every builder frame is unchanged. Existing packet photos stay as the reference for that comparison. The [new photos](review.md) show the revised art.

Counts below include the display enlargement. Lamp changes on unrelated subjects come from making the metal rim and cap catch enough light to trace an unpowered circuit. The animal folds fade from 2 to 4 m. The old distant herd plates mostly show the lamps changing.

| Plate in shots/look | Changed pixels | Where the difference falls |
|---|---:|---|
| `brochure/breach-center-480` | 1,716 | Foreground lamp on the left of the visitor hall, larger resolution |
| `brochure/breach-center` | 1,791 | Same lamp on the 320 × 180 print |
| `brochure/breach-path` | 477 | Post beside the path and far rim |
| `brochure/pair` | 594 | Night half, foreground lamp |
| `buildings/building.bunker-breach` | 53,649 | Ripped arch, redistributed rubble and roof spill on the paving |
| `buildings/building.strongpoint-breach` | 3,681 | H and upward chevrons, white sill lights, lit stair edges and nearby lamp |
| `buildings/platform.deck-breach` | 9 | One print pixel at the left edge of the crane scene |
| `buildings/set-pair` | 42,273 | Night half, roof and debris of the command centre |
| `buildings/station.security-breach` | 240,705 | Default empty shift, shutters, lamp and loss of window spill |
| `buildings/vehicle.helicopter-breach` | 43,308 | Cabin glazing and pale fuselage stripe |
| `fx/fx.dust-breach` | 396 | Lamp above the frill |
| `fx/fx.spark-breach` | 104,364 | Breaker, collars and seated handle under the reset spark |
| `fx/marker.relay-breach` | 9,117 | Beacon and dark breaker face |
| `fx/set-pair` | 10,278 | Night half, beacon and breaker |
| `herd/animal.diplodocus-breach` | 891 | Lamp lip beyond the tail |
| `herd/animal.gallimimus-breach` | 990 | Lamp behind the running flock |
| `herd/animal.stegosaurus-breach` | 954 | Lamp right of the plates |
| `opening/fp.flare-breach` | 1,287 | Common lamp above the flare |
| `opening/fp.map-breach` | 1,287 | Same lamp above the map |
| `opening/fp.rifle-breach` | 1,287 | Same lamp above the rifle |
| `pack/pack-truce` | 1,854 | Two lamps above the walk |
| `pack/velociraptor-tunnel` | 57,546 | Clamps on the gate posts at both edges |
| `pens/fence.broken-breach` | 333 | Lamp high on the right of the broken span |
| `pens/fence.heavy-breach` | 18 | Two print pixels by the distant lamp |
| `pens/fence.light-breach` | 20,268 | Fittings on the rail and nearby post |
| `pens/fence.wire-breach` | 1,314 | Bent stakes and distant lamp |
| `pens/prop.sign.regulation-breach` | 423 | Lamp behind the board, lettering unchanged |
| `pens/relay.box-20m` | 11,664 | Loss of the dead box light on the path, distant switch and lamp |
| `pens/relay.box-breach` | 255,150 | Dark lens, exposed switch, case and loss of red spill |
| `world/ground.service-road-breach` | 7,686 | Shuttered station at the end of the road and lamp rim |
| `world/ground.water-breach` | 666 | Lamps over the water |
| `world/prop.carcass-breach` | 153 | Post beyond the feeding tray |
| `world/prop.crate-breach` | 131,598 | Unstaffed background kiosk and darker paving behind crates |
| `world/prop.debris-breach` | 124,875 | Fewer loose pieces at the command sill, changed roof spill |
| `world/prop.jeep-breach` | 5,247 | Empty shift in the background at right |
| `world/prop.radio-breach` | 208,692 | Command sill and reflected red below the radio |
| `world/river-night` | 450 | Lamp rims across the river |
| `world/set-pair` | 522 | Night half, station behind jeep |
| `world/station.ammo-breach` | 503,046 | Legacy open ammo display in the now empty shell, bench and lower exposure |

The old world proof places ammo in a kiosk without selecting a shift. In play only a staffed kiosk should get an offered rifle. The new station plates use explicit clips.

I measured maxima with `LOOK_COSTS=1 pnpm exec vitest run tools/look-cost.test.ts --reporter=verbose --silent=false`. The only triangle changes are bunker 2,094 → 2,090, strongpoint 2,836 → 2,654, mast 594 → 590, breaker 336 → 280 and station 1,096 → 860. I traded three loose pieces for the split ribs, flattened the pad dashes, reduced lantern sectors and cut the new counter and guns as part of the room. The three-dimensional switch fits within the old box. No draw, stencil, texture or light-slot budget grew. The point proof adds one overlay batch in place of the original points.

The 125 matched exposures per build on the new proof page include 66 surface studies. I checked B against the raw control files at turn 3, the apex leg at 1 m, the staffed counter and the relay hold. The crops matched in decoded RGBA. All 250 originals are 320 × 180. The walk lamp at 40 m is intentionally identical in both prints. The other 124 pairs differ.

`pnpm typecheck` passed and `pnpm test` passed 871 tests in 83 files, including the [bearing tests](../../../../../src/assets/looks/brochure/signals.test.ts).

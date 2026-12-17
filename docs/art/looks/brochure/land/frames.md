# Which photographs changed

[Island review](review.md) · [Placement](../../brochure.md#the-island) · [Comparison tool](../../../../../tools/diff-look.ts)

**341 of 441 files matched pixel for pixel.** The changes are 97 day photographs or day panels and three night photographs. Every changed day view shows ground, including the floor under the catalogue objects. No pictures were added, removed or resized in the comparison. The [new photographs](review.md) show the coast, flowers and full placement together. The older pages only draw the pieces they already placed.

| Before | After |
|---|---|
| ![Builder before](packet-builder-before.png) | ![Builder meadow](packet-builder-after.png) |
| ![Far river before](packet-river-far-before.png) | ![Far river with swept banks](packet-river-far-after.png) |
| ![Breach water before](packet-ground.water-breach-before.png) | ![Black river, sand and glints](packet-ground.water-breach-after.png) |

## Night

* `pens/ground.moat-breach.png` changed by 171 pixels. Small wave highlights move under the existing wall markers. The wall and coping keep their shape.
* `world/ground.water-breach.png` changed by 151,245 pixels. The near bank shares the day shoreline and sand, and the moving surface goes black between reflections.
* `world/river-night.png` changed by 112,923 pixels. The same changes carry across joined cells under the lamps.

The 153 night files, 98 door files and six night arrival files matched exactly. I also checked the night half of each of the eight pairs and the rightmost 320 px of each of the 16 `left` sheets separately. All matched. None of these earlier plates places the new meadow clumps. The [eye-height meadow](meadow-after.png) shows the added grey flowers.

## Method

I took fresh controls from `598ecee` and fresh revised shots on the same software renderer, one browser at a time. Run `node src/lookspage/<batch>/shots.ts` for brochure, world, pens, buildings, herd, fx, pack and opening. Add the outputs of night (`shots/night/after`), doors, arrival and left in their own folders under `shots/look`. Run `node tools/diff-look.ts before/shots/look after/shots/look`. It reports differing RGBA pixels and exits with status 1 for these intentional differences.

In both temporary copies I guarded the visitor and lab label translations in `src/lookspage/arrival/main.ts` with `if (visitor)` and `if (lab)` as in the [previous comparison](../left/frames.md). The UI no longer supplies those labels. The repository's arrival page is unchanged. Subsequent adjustments to the coast, sandy meadow clumps, tree placement helper and no-hall verge affect no placement in these 441 files.

## All differences

| File | Changed pixels |
|---|---:|
| `arrival/court.png` | 176,554 |
| `arrival/default-after.png` | 145,487 |
| `arrival/default-before.png` | 145,487 |
| `arrival/far-after.png` | 149,833 |
| `arrival/far-before.png` | 149,833 |
| `arrival/first.png` | 145,644 |
| `brochure/builder-far.png` | 418,384 |
| `brochure/builder-near.png` | 198,687 |
| `brochure/builder-park.png` | 441,266 |
| `brochure/builder.png` | 241,847 |
| `brochure/pair.png` | 105,138 |
| `buildings/building.bunker-builder.png` | 346,252 |
| `buildings/building.lab-builder.png` | 309,014 |
| `buildings/building.strongpoint-builder.png` | 341,869 |
| `buildings/platform.deck-builder.png` | 302,128 |
| `buildings/platform.viewing-builder.png` | 301,784 |
| `buildings/set-builder.png` | 321,169 |
| `buildings/set-pair.png` | 103,988 |
| `buildings/station.security-builder.png` | 348,349 |
| `buildings/vehicle.helicopter-builder.png` | 341,996 |
| `fx/console-day.png` | 384,176 |
| `fx/fx.blood-builder.png` | 291,701 |
| `fx/fx.dust-builder.png` | 209,970 |
| `fx/fx.flare-glow-builder.png` | 293,372 |
| `fx/fx.muzzle-builder.png` | 344,443 |
| `fx/fx.spark-builder.png` | 247,969 |
| `fx/fx.stun-builder.png` | 209,970 |
| `fx/fx.tracer-builder.png` | 314,714 |
| `fx/marker.incident-builder.png` | 209,970 |
| `fx/marker.relay-builder.png` | 234,872 |
| `fx/marker.team-builder.png` | 251,334 |
| `fx/set-builder.png` | 383,900 |
| `fx/set-pair.png` | 108,268 |
| `herd/animal.diplodocus-builder.png` | 493,501 |
| `herd/animal.gallimimus-builder.png` | 490,011 |
| `herd/animal.stegosaurus-builder.png` | 485,608 |
| `herd/animal.triceratops-builder.png` | 485,608 |
| `herd/diplodocus-builder.png` | 271,125 |
| `herd/diplodocus-feeding.png` | 78,194 |
| `herd/gallimimus-builder.png` | 271,013 |
| `herd/herd-far.png` | 490,342 |
| `herd/set-builder.png` | 270,263 |
| `herd/set-overview.png` | 488,897 |
| `herd/set-pair.png` | 49,728 |
| `herd/stegosaurus-builder.png` | 271,013 |
| `herd/triceratops-builder.png` | 271,013 |
| `left/balloons.png` | 112,493 |
| `left/exhibit.png` | 7,396 |
| `left/parcel.png` | 112,493 |
| `left/station.png` | 78,576 |
| `left/welcome.png` | 85,785 |
| `opening/fp.flare-builder.png` | 188,233 |
| `opening/fp.hands-builder.png` | 188,233 |
| `opening/fp.map-builder.png` | 188,233 |
| `opening/fp.rifle-builder.png` | 188,233 |
| `opening/opening.claw-builder.png` | 189,311 |
| `opening/opening.dome-builder.png` | 198,662 |
| `opening/opening.door-builder.png` | 189,761 |
| `opening/opening.map-builder.png` | 188,233 |
| `opening/opening.tunnel-builder.png` | 172,465 |
| `opening/set-builder.png` | 380,546 |
| `opening/set-pair.png` | 35,414 |
| `pack/animal.compy-builder.png` | 287,244 |
| `pack/animal.dilophosaurus-builder.png` | 231,021 |
| `pack/animal.velociraptor-builder.png` | 231,021 |
| `pack/person.detail-builder.png` | 288,904 |
| `pack/person.keeper-builder.png` | 240,898 |
| `pack/set-builder.png` | 353,302 |
| `pack/set-pair.png` | 50,297 |
| `pens/fence.broken-builder.png` | 269,097 |
| `pens/fence.heavy-builder.png` | 250,814 |
| `pens/fence.light-builder.png` | 272,104 |
| `pens/fence.wire-builder.png` | 267,712 |
| `pens/ground.moat-breach.png` | 171 |
| `pens/ground.moat-builder.png` | 277,195 |
| `pens/prop.sign.exhibit-builder.png` | 269,352 |
| `pens/prop.sign.regulation-builder.png` | 303,910 |
| `pens/relay.box-builder.png` | 283,378 |
| `pens/set-builder.png` | 389,047 |
| `pens/set-pair.png` | 46,498 |
| `pens/tunnel.glass-builder.png` | 252,332 |
| `pens/tunnel.keeper.hatch-builder.png` | 250,799 |
| `world/ground.forest-builder.png` | 396,812 |
| `world/ground.ridge-builder.png` | 383,308 |
| `world/ground.service-road-builder.png` | 384,306 |
| `world/ground.water-breach.png` | 151,245 |
| `world/ground.water-builder.png` | 408,974 |
| `world/prop.bench-builder.png` | 376,606 |
| `world/prop.carcass-builder.png` | 361,062 |
| `world/prop.crate-builder.png` | 333,521 |
| `world/prop.debris-builder.png` | 382,476 |
| `world/prop.flare-builder.png` | 366,088 |
| `world/prop.jeep-builder.png` | 342,215 |
| `world/prop.radio-builder.png` | 382,357 |
| `world/river-far.png` | 458,467 |
| `world/river-night.png` | 112,923 |
| `world/set-builder.png` | 366,242 |
| `world/set-pair.png` | 106,918 |
| `world/station.ammo-builder.png` | 336,437 |
| `world/tunnel.keeper-builder.png` | 351,639 |

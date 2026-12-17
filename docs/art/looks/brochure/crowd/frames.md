# The ice cream walk in existing photographs

[Review](review.md) · [Game handoff](../../brochure.md#the-ice-cream-walk) · [Test coverage](../../../../../src/assets/looks/brochure/crowd.test.ts)

**342 of 445 files matched exactly.** The other 103 are listed below. There were no additions, removals or resizes in the comparison. All 153 night studies matched. At the doors, only two views through the gate and their sheet changed. Frames without guests, fences or walks stayed unchanged.

## Submission and timing

The coordinator reports about 3.5 ms for 122 guests in the game. This checkout measures the crowd separately. To isolate the change I used the same Chromium driver and [bounded CPU sample](../../../../../src/lookspage/crowd/measure.ts) on both registries. This measures the game’s `createCrowd.draw` and moving `shadowPass.update`, with 122 walkers, changing poses and a fixed membership. Each sample averages ten updates. I discarded ten warm-up samples, then took the median and 90th percentile of 31 samples. There is no rendering loop or GPU timing. The shared host makes small differences noisy.

| At 122 walkers | Original | Revision |
|---|---:|---:|
| Outfits | 4 | 12 |
| Widest guest scale | 3.2 | 4.6 |
| Opaque triangles | 31,828 | 31,708 |
| Opaque submissions | 6 | 6 |
| Day stencil triangles in one draw | 3,904 | 3,904 |
| CPU median, ms per update | 0.39 | 0.37 |
| CPU 90th percentile, ms per update | 0.42 | 0.58 |

These paired readings came from the second photographic pass. The late hair adjustment moved vertices only. I would budget the original game time until integration. One RGB float triple per torso adds 1,464 bytes to the static instance data for this crowd. The kit uploads that ink on batch creation. The rig, per-frame pose work, matrix count and shadow work stay fixed. Larger silhouettes shade more pixels.

The 40-person proof at step 7 includes the extra scenery. It goes from **75,185 triangles in 84 calls** to **80,829 triangles in 91 calls**, including the stencil. Five still prop batches and two flag parts account for those seven draws. A game using multiple scenery patches submits the still batches per visible patch. No new texture allocation or fixture. The [packet table](../../brochure.md#measured-limits) gives per-piece counts. The brush undercoat adds one sample of the existing digit sheet inside the number rectangle. Pen floors remain two triangles each.

## How I compared

I used two temporary copies of the same tree, one with the original assets at `598ecee`, and one with the revised assets. I ran the eight packet scripts, then arrival, left, the four staged day views of ingame, night and doors in sequence using one software browser at a time. The original arrival proof still tries to translate two absent overlay nodes. I guarded those two style assignments in **both temporary copies**. The checked-in arrival page and game code stayed unchanged. I put the extra batches beside the packet output, using `shots/night/after` for night in both trees. `node tools/diff-look.ts` checked file identity and compared decoded RGBA when needed.

The names refer to existing proof cameras. A subject such as a river, rifle or helicopter often has visitors or a numbered pen in the background. The day station roof is opt-in variant 12, keeping the isolated catalogue study intact. The new [photographs](review.md) are separate from the comparison.

## Changed exposures


| File | Changed pixels | Reason |
|---|---:|---|
| `arrival/court.png` | 354 | Shuttle passengers wear the new first four outfits. |
| `arrival/default-after.png` | 354 | Shuttle passengers wear the new first four outfits. |
| `arrival/far-after.png` | 3,483 | The built park includes walkers, rails and numbered pens. |
| `arrival/far-before.png` | 3,483 | The built park includes walkers, rails and numbered pens. |
| `arrival/first.png` | 354 | Shuttle passengers wear the new first four outfits. |
| `brochure/breach-path.png` | 495 | The fallen visitor on the walk has the new clothes. |
| `brochure/builder-far.png` | 8,386 | Walkers, gold electric coping and stencilled numbers in the plan. |
| `brochure/builder-near.png` | 15,525 | Walkers, gold electric coping and stencilled numbers in the plan. |
| `brochure/builder-park.png` | 9,753 | Walkers, gold electric coping and stencilled numbers in the plan. |
| `brochure/builder.png` | 22,442 | Walkers, gold electric coping and stencilled numbers in the plan. |
| `brochure/pair.png` | 5,346 | Walkers, gold electric coping and stencilled numbers in the plan. |
| `buildings/building.bunker-builder.png` | 13,609 | Guests on the approach and service walks. |
| `buildings/building.lab-builder.png` | 8,073 | Guests on the approach and service walks. |
| `buildings/building.strongpoint-builder.png` | 13,605 | Guests on the approach and service walks. |
| `buildings/platform.deck-breach.png` | 1,989 | The fallen visitor beside the platform wears outfit 2. |
| `buildings/platform.deck-builder.png` | 25,637 | Visitors and numbered enclosure beside the shaded feed pails. |
| `buildings/platform.viewing-breach.png` | 1,548 | The fallen visitor beside the platform wears outfit 2. |
| `buildings/platform.viewing-builder.png` | 23,282 | Guests on the striped platform and the electric pen behind it. |
| `buildings/set-builder.png` | 14,091 | Visitors and numbered enclosure beside the shaded feed pails. |
| `buildings/set-pair.png` | 6,322 | Visitors and numbered enclosure beside the shaded feed pails. |
| `buildings/station.security-builder.png` | 14,055 | Guests on the approach and service walks. |
| `buildings/vehicle.helicopter-builder.png` | 13,809 | Guests on the approach and service walks. |
| `doors/gate-after.png` | 248 | The two gate overlap photos on the contact sheet. |
| `doors/gate-overlap-10-after.png` | 45 | Repainted floor inside the pen. |
| `doors/gate-overlap-4-after.png` | 203 | Repainted floor inside the pen. |
| `fx/console-day.png` | 9,922 | Plan visitors, gold electric rail and new paint in pen 07. |
| `fx/fx.blood-breach.png` | 9 | Paddock floor through gate 07 behind the detail. |
| `fx/fx.blood-builder.png` | 17,579 | Plan visitors, gold electric rail and new paint in pen 07. |
| `fx/fx.dust-builder.png` | 22,951 | Plan visitors, gold electric rail and new paint in pen 07. |
| `fx/fx.flare-glow-builder.png` | 16,680 | Plan visitors, gold electric rail and new paint in pen 07. |
| `fx/fx.muzzle-builder.png` | 11,518 | Plan visitors, gold electric rail and new paint in pen 07. |
| `fx/fx.spark-builder.png` | 19,105 | Plan visitors, gold electric rail and new paint in pen 07. |
| `fx/fx.stun-builder.png` | 22,951 | Plan visitors, gold electric rail and new paint in pen 07. |
| `fx/fx.tracer-builder.png` | 15,339 | Plan visitors, gold electric rail and new paint in pen 07. |
| `fx/marker.incident-builder.png` | 22,951 | Plan visitors, gold electric rail and new paint in pen 07. |
| `fx/marker.relay-builder.png` | 19,215 | Plan visitors, gold electric rail and new paint in pen 07. |
| `fx/marker.team-builder.png` | 16,710 | Plan visitors, gold electric rail and new paint in pen 07. |
| `fx/set-builder.png` | 9,782 | Plan visitors, gold electric rail and new paint in pen 07. |
| `fx/set-pair.png` | 9,410 | Plan visitors, gold electric rail and new paint in pen 07. |
| `herd/animal.diplodocus-builder.png` | 1,404 | Visitors and electric paddocks on the herd walk. |
| `herd/animal.gallimimus-builder.png` | 2,001 | Visitors and electric paddocks on the herd walk. |
| `herd/animal.stegosaurus-builder.png` | 2,773 | Visitors and electric paddocks on the herd walk. |
| `herd/animal.triceratops-breach.png` | 54 | A sliver of the repainted floor through gate 07. |
| `herd/animal.triceratops-builder.png` | 2,773 | Visitors and electric paddocks on the herd walk. |
| `herd/diplodocus-builder.png` | 26,725 | Visitors and electric paddocks on the herd walk. |
| `herd/diplodocus-feeding.png` | 49,162 | Visitors and electric paddocks on the herd walk. |
| `herd/gallimimus-builder.png` | 26,682 | Visitors and electric paddocks on the herd walk. |
| `herd/herd-far.png` | 4,864 | Visitors and electric paddocks on the herd walk. |
| `herd/set-builder.png` | 41,569 | Visitors and electric paddocks on the herd walk. |
| `herd/set-overview.png` | 4,864 | Visitors and electric paddocks on the herd walk. |
| `herd/set-pair.png` | 26,274 | Visitors and electric paddocks on the herd walk. |
| `herd/stegosaurus-builder.png` | 26,682 | Visitors and electric paddocks on the herd walk. |
| `herd/triceratops-builder.png` | 26,682 | Visitors and electric paddocks on the herd walk. |
| `ingame/scale.png` | 5,434 | Teal wire rail and two scale guests. |
| `left/balloons.png` | 33,547 | The balloon tie stands on the red guest rail in the day panel. |
| `left/parcel.png` | 33,547 | The balloon tie stands on the red guest rail in the day panel. |
| `opening/fp.flare-builder.png` | 13,243 | Surface crowd on the crossing walks and electric paddocks beside the hall. |
| `opening/fp.hands-builder.png` | 13,243 | Surface crowd on the crossing walks and electric paddocks beside the hall. |
| `opening/fp.map-builder.png` | 13,243 | Surface crowd on the crossing walks and electric paddocks beside the hall. |
| `opening/fp.rifle-builder.png` | 13,243 | Surface crowd on the crossing walks and electric paddocks beside the hall. |
| `opening/opening.claw-builder.png` | 15,604 | Surface crowd on the crossing walks and electric paddocks beside the hall. |
| `opening/opening.dome-builder.png` | 20,878 | Surface crowd on the crossing walks and electric paddocks beside the hall. |
| `opening/opening.door-builder.png` | 13,534 | Surface crowd on the crossing walks and electric paddocks beside the hall. |
| `opening/opening.map-builder.png` | 13,243 | Surface crowd on the crossing walks and electric paddocks beside the hall. |
| `opening/opening.tunnel-builder.png` | 18,943 | Surface crowd on the crossing walks and electric paddocks beside the hall. |
| `opening/set-builder.png` | 10,205 | Surface crowd on the crossing walks and electric paddocks beside the hall. |
| `opening/set-pair.png` | 7,893 | Surface crowd on the crossing walks and electric paddocks beside the hall. |
| `pack/animal.compy-builder.png` | 17,983 | Guest outfits on the walk and the electric boundaries behind the pack. |
| `pack/animal.dilophosaurus-builder.png` | 24,639 | Guest outfits on the walk and the electric boundaries behind the pack. |
| `pack/animal.velociraptor-builder.png` | 24,639 | Guest outfits on the walk and the electric boundaries behind the pack. |
| `pack/person.detail-builder.png` | 18,387 | Guest outfits on the walk and the electric boundaries behind the pack. |
| `pack/person.keeper-builder.png` | 24,206 | Guest outfits on the walk and the electric boundaries behind the pack. |
| `pack/set-builder.png` | 16,405 | Guest outfits on the walk and the electric boundaries behind the pack. |
| `pack/set-pair.png` | 27,689 | Guest outfits on the walk and the electric boundaries behind the pack. |
| `pens/fence.broken-builder.png` | 24,549 | Guests and electric pen on the shared walk set. |
| `pens/fence.heavy-builder.png` | 11,307 | Paint inside the wall and walkers outside. Wall and moat are unchanged. |
| `pens/fence.light-builder.png` | 26,348 | Red rail and guests on the walk past the electric pen. |
| `pens/fence.wire-breach.png` | 7,965 | The stencilled ground beyond the fallen wire. Night wire geometry is unchanged. |
| `pens/fence.wire-builder.png` | 25,694 | Teal coping, white poles and paint inside the wire pen, plus guests. |
| `pens/ground.moat-builder.png` | 9,354 | Paint inside the wall and walkers outside. Wall and moat are unchanged. |
| `pens/prop.sign.exhibit-builder.png` | 25,388 | Guests and electric pen on the shared walk set. |
| `pens/prop.sign.regulation-builder.png` | 23,467 | Guests and electric pen on the shared walk set. |
| `pens/relay.box-builder.png` | 25,579 | Guests and electric pen on the shared walk set. |
| `pens/set-builder.png` | 13,518 | All three pens and the guest rail in the park. |
| `pens/set-pair.png` | 17,991 | Guests and electric pen on the shared walk set. |
| `pens/tunnel.glass-builder.png` | 21,183 | Guests and electric pen on the shared walk set. |
| `pens/tunnel.keeper.hatch-builder.png` | 26,231 | Guests and electric pen on the shared walk set. |
| `world/ground.forest-builder.png` | 2,751 | Visitors on the adjacent walk. |
| `world/ground.ridge-builder.png` | 11,799 | Visitors and the neighbouring pen on the day set. |
| `world/ground.service-road-builder.png` | 2,668 | Visitors on the adjacent walk. |
| `world/ground.water-builder.png` | 11,671 | Visitors and the neighbouring pen on the day set. |
| `world/prop.bench-builder.png` | 15,411 | Visitors beside the deck and electric pens. |
| `world/prop.carcass-builder.png` | 16,279 | Visitors beside the deck and electric pens. |
| `world/prop.crate-builder.png` | 10,305 | Visitors and the neighbouring pen on the day set. |
| `world/prop.debris-builder.png` | 2,872 | Visitors and the neighbouring pen on the day set. |
| `world/prop.flare-builder.png` | 15,411 | Visitors beside the deck and electric pens. |
| `world/prop.jeep-builder.png` | 10,376 | Visitors and the neighbouring pen on the day set. |
| `world/prop.radio-builder.png` | 2,885 | Visitors and the neighbouring pen on the day set. |
| `world/river-far.png` | 3,378 | Guests and electric paddock in the park view. River and terrain are unchanged. |
| `world/set-builder.png` | 8,580 | Guests and electric paddock in the park view. River and terrain are unchanged. |
| `world/set-pair.png` | 7,958 | Guests and electric paddock in the park view. River and terrain are unchanged. |
| `world/station.ammo-builder.png` | 10,305 | Visitors and the neighbouring pen on the day set. |
| `world/tunnel.keeper-builder.png` | 2,986 | Visitors on the adjacent walk. |

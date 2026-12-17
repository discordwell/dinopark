# Brochure comparison at 960 × 540

[Scene and kit guide](../brochure.md)

The baseline is a clean reshoot of `365ed2f` before refactoring. Each run used one software browser at a time and a single exposure per view. There are 162 PNGs, including the 480 × 270 internal resolution comparison which only lives in `shots/look`. The [lit](strip.png) and [unlit](strip-dark.png) walk diagnostics are additional stills.

Every step passed `pnpm typecheck` and `pnpm test`. The last two columns count changed photographs.

| Run | Passing tests | Different from fresh baseline | Different from previous run |
|---|---:|---:|---:|
| `599c677` Shared helpers | 689 | 0 | 0 |
| `14c8538` Asset fixtures | 692 | 0 | 0 |
| `60b4b5e` Shared adjustable lighting | 693 | 0 | 0 |
| `b995a19` Sign backs and walk | 695 | 51 | 51 |
| `1ab184c` Packet and measurement tools | 696 | 51 | 0 |
| Final repeat | 696 | 51 | 0 |

To repeat the comparison, save `shots/look` after the first run and run the same eight commands in the same window size on the revision under test.

```sh
for batch in brochure buildings fx herd opening pack pens world
do
  pnpm "shots:look:$batch" || exit 1
done
node tools/diff-look.ts "$saved" shots/look
```

## Changed plates

I inspected every changed plate. An intermediate shoot with just two-sided labels isolates the cause. Two changed only on the reverse print, 39 only on the walk and 10 on both. The two middle counts compare successive renders and the last compares the final render with the baseline, in output pixels. A single internal pixel normally covers nine output pixels. All standalone day plates and the day side of each split are unchanged.

* **Rear print** means the U coordinate runs in reading order behind a hanging sign. Front faces and directional artwork keep their original coordinates.
* **Walk** means an existing edge course returns more eye light, or a full square or strip separates from the lawn by a step in grey at walking angles. The latter also appears beneath actors and in the background, including the floor of the pack tunnel. Testing a lift at all angles overexposed the flare close-up and changed the pack tunnel walls. The final version limits the lift to upward faces seen at a shallow angle. The game kerb is absent in the proofs.

Nine checked-in photographs already differed on the unmodified checkout. The herd feeding view had an older lookout, and eight opening views predated the current actors or lighting. I kept those historical images wherever this change had no effect. The refreshed `opening/opening.door-breach` also picks up that earlier drift. Only 27 pixels in it differ between fresh renders.

| Plate | Cause | Rear print pass | Additional paving pass | Total |
|---|---|---:|---:|---:|
| `brochure/breach-center-480` | Walk | 0 | 1028 | 1028 |
| [brochure/breach-center](breach-center.png) | Walk | 0 | 1089 | 1089 |
| [brochure/breach-gate](breach-gate.png) | Walk | 0 | 2763 | 2763 |
| [brochure/breach-path](breach-path.png) | Rear print and walk | 927 | 9477 | 10404 |
| [brochure/pair](pair.png) | Walk | 0 | 7470 | 7470 |
| [buildings/building.bunker-breach](buildings/building.bunker-breach.png) | Rear print and walk | 9 | 26559 | 26568 |
| [buildings/building.lab-breach](buildings/building.lab-breach.png) | Walk | 0 | 41697 | 41697 |
| [buildings/building.strongpoint-breach](buildings/building.strongpoint-breach.png) | Rear print and walk | 216 | 15327 | 15543 |
| [buildings/platform.deck-breach](buildings/platform.deck-breach.png) | Rear print and walk | 27 | 8172 | 8199 |
| [buildings/platform.viewing-breach](buildings/platform.viewing-breach.png) | Walk | 0 | 4095 | 4095 |
| [buildings/set-pair](buildings/set-pair.png) | Walk | 0 | 15381 | 15381 |
| [fx/fx-night](fx/fx-night.png) | Walk | 0 | 1485 | 1485 |
| [fx/fx.blood-breach](fx/fx.blood-breach.png) | Walk | 0 | 6237 | 6237 |
| [fx/fx.dust-breach](fx/fx.dust-breach.png) | Walk | 0 | 18126 | 18126 |
| [fx/fx.flare-glow-breach](fx/fx.flare-glow-breach.png) | Walk | 0 | 4743 | 4743 |
| [fx/fx.spark-breach](fx/fx.spark-breach.png) | Walk | 0 | 81 | 81 |
| [fx/fx.stun-breach](fx/fx.stun-breach.png) | Walk | 0 | 3717 | 3717 |
| [fx/fx.tracer-breach](fx/fx.tracer-breach.png) | Walk | 0 | 36 | 36 |
| [fx/marker.incident-breach](fx/marker.incident-breach.png) | Walk | 0 | 3357 | 3357 |
| [fx/marker.relay-breach](fx/marker.relay-breach.png) | Walk | 0 | 2889 | 2889 |
| [fx/marker.team-breach](fx/marker.team-breach.png) | Walk | 0 | 4158 | 4158 |
| [fx/set-pair](fx/set-pair.png) | Walk | 0 | 1458 | 1458 |
| [herd/animal.stegosaurus-breach](herd/animal.stegosaurus-breach.png) | Walk | 0 | 2907 | 2907 |
| [herd/triceratops-charge](herd/triceratops-charge.png) | Walk | 0 | 16704 | 16704 |
| [opening/fp.flare-breach](opening/fp.flare-breach.png) | Rear print and walk | 3771 | 18 | 3789 |
| [opening/fp.hands-breach](opening/fp.hands-breach.png) | Walk | 0 | 54 | 54 |
| [opening/fp.map-breach](opening/fp.map-breach.png) | Rear print | 3771 | 0 | 3771 |
| [opening/fp.rifle-breach](opening/fp.rifle-breach.png) | Rear print and walk | 3771 | 18 | 3789 |
| [opening/opening.door-breach](opening/opening.door-breach.png) | Walk | 0 | 27 | 27 |
| [opening/scene-map](opening/scene-map.png) | Walk | 0 | 9198 | 9198 |
| [pack/animal.compy-breach](pack/animal.compy-breach.png) | Walk | 0 | 8757 | 8757 |
| [pack/animal.dilophosaurus-breach](pack/animal.dilophosaurus-breach.png) | Walk | 0 | 2628 | 2628 |
| [pack/animal.velociraptor-breach](pack/animal.velociraptor-breach.png) | Walk | 0 | 5940 | 5940 |
| [pack/detail-six](pack/detail-six.png) | Walk | 0 | 95085 | 95085 |
| [pack/pack-truce](pack/pack-truce.png) | Walk | 0 | 5112 | 5112 |
| [pack/person.detail-breach](pack/person.detail-breach.png) | Walk | 0 | 6507 | 6507 |
| [pack/person.keeper-breach](pack/person.keeper-breach.png) | Walk | 0 | 9855 | 9855 |
| [pack/set-pair](pack/set-pair.png) | Walk | 0 | 1719 | 1719 |
| [pack/velociraptor-tunnel](pack/velociraptor-tunnel.png) | Walk | 0 | 46584 | 46584 |
| [pens/fence.broken-breach](pens/fence.broken-breach.png) | Rear print | 9 | 0 | 9 |
| [pens/fence.light-breach](pens/fence.light-breach.png) | Rear print and walk | 2079 | 24201 | 26280 |
| [pens/fence.wire-breach](pens/fence.wire-breach.png) | Rear print and walk | 144 | 4491 | 4635 |
| [pens/prop.sign.exhibit-breach](pens/prop.sign.exhibit-breach.png) | Rear print and walk | 1242 | 1836 | 3078 |
| [pens/prop.sign.regulation-breach](pens/prop.sign.regulation-breach.png) | Walk | 0 | 666 | 666 |
| [pens/relay.box-20m](pens/relay.box-20m.png) | Rear print and walk | 2700 | 6678 | 9378 |
| [pens/relay.box-breach](pens/relay.box-breach.png) | Walk | 0 | 4572 | 4572 |
| [world/ground.ridge-breach](world/ground.ridge-breach.png) | Walk | 0 | 45486 | 45486 |
| [world/prop.bench-breach](world/prop.bench-breach.png) | Walk | 0 | 18432 | 18432 |
| [world/prop.carcass-breach](world/prop.carcass-breach.png) | Walk | 0 | 94500 | 94500 |
| [world/prop.debris-breach](world/prop.debris-breach.png) | Walk | 0 | 99153 | 99153 |
| [world/prop.radio-breach](world/prop.radio-breach.png) | Walk | 0 | 92799 | 92799 |

## Submission counts

Run `pnpm exec vitest run tools/look-cost.test.ts --reporter=verbose --silent=false`. The same probe on the original checkout used the former pack entry point. Each cell gives visible opaque triangles / draws, with instance counts expanded, before culling and the separate day stencil. The twenty compys walk out of phase and the five water tiles share three masks.

| Subject | Builder before | Builder after | Breach before | Breach after |
|---|---:|---:|---:|---:|
| Lab | 4204 / 1 | 4204 / 1 | 4141 / 1 | 4141 / 1 |
| Walking velociraptor | 2236 / 7 | 2236 / 7 | 2201 / 7 | 2201 / 7 |
| 20 compys | 7920 / 7 | 7920 / 7 | 7280 / 7 | 7280 / 7 |
| Five river cells | 1386 / 3 | 1386 / 3 | 946 / 3 | 946 / 3 |

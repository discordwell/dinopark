# Caldera Reserve · Wish you were here

[Game handoff](#what-the-game-must-supply) · [Scene](#using-the-look-in-a-scene) · [Fixtures](#fixtures) · [Controls](#night-controls) · [Placement](#grid-and-placement) · [Authoring](#making-another-asset) · [Costs](#measured-limits) · [Proof](#photographs)

[The cut](brochure/pair.png) · [Map](brochure/builder.png) · [Entrance](brochure/builder-near.png) · [Field](brochure/builder-far.png) · [Park](brochure/builder-park.png) · [Gate](brochure/breach-gate.png) · [Hall](brochure/breach-center.png) · [Walk](brochure/breach-path.png)

## What survives the cut

Pip still smiles over the ticket windows. The grin is shallower, the eye smaller and CALDERA stands upright, like a destination on a luggage label. Keep the smile exactly the same after closing. Give the eye a pin of reflected light. The two curved roofs reach farther sideways and the teal caps rise above them so a visitor looking up from the paving can recognise the whole building. At night the caps catch white light, the roofs red.

Give the map a clear hierarchy. The largest signs belong to attractions, the next to pens, the smallest to people following the walk. Repeat the gold, cream and red on parasols, lamp banners, flower beds and fence pennants. Pale uprights and sea-green rails keep the animal visible. Put the two-digit number on the floor and on both faces of both gate posts. The leaves can swing away without taking the number with them.

The 52 walkers in the close park wear four combinations of hat, hair, skin, pack and shirt. The older plates use 1.43× at map scale and 1.9× at park distance. The game draws them at life size close in and on foot. Compare proportions at scale 1. Separate walkers by lane, phase and direction. Mix slender arecas, tiered dark almonds, tall lime crowns and low copper crowns. Leave gaps between stands. Broad mowing stripes cross the field and disappear into a darker verge. The paddock's pool, stone bank and sand share a single painted tile so their edges stay stable at a distance.

Give the tyrant a short crest, wide dark bars, an ochre flank and a pale throat. At night use grey scales and teeth. Give the warning mouth a flush of signal red so a change of state reads across the pack. Keep the body's bulk behind the hanging leaf. The lit brow, quiet jaw texture, uneven teeth and one eye pin carry the threat. A red cap barely catches light at the right edge of the walk, about 24 m away. The dropped maps turn, fold and overlap at different sizes.

## What the game must supply

[In-game review and paired photographs](brochure/ingame/review.md) · [Frame comparison](brochure/ingame/frames.md) · [Placement and clip examples](../../../src/lookspage/ingame/main.ts)

* **Arrival and yard.** Keep the hall against the south edge with +Z out, its red arch on the walk side and the adjacent lab shuttered. Keep the hover names for the far zoom. The hall, lab, service road and windsock already select their day form. Keep `vehicle.helicopter` off the builder, its thumbnails and held plan. This checkout already omits it in `src/core/view/builderView.ts`. On foot keep the separate helicopter on the lit pad at Y 8.01 when the relays are on.
* **Site.** In `src/game/builder/topDownScene.ts` replace the four tan strips with the outside ring below. Set `PLAN_COLOUR.surround` in `src/core/data/planLook.ts` to `#58965c` so the outer tile disappears into the surrounding field. Leave `ground.park` stretched to the surveyed rectangle. Its last mower pass stays inside. Use the same ring on any plan that shows the field beyond the site. The gravel starts exactly at the limit, and the hedge stays outside every buildable cell. It needs no hit test or collision.
* **Trees.** Set `PLAN_LOOK.forestTreeScale` (pens too), `surround.scale` and `walkDressing.treeScale` to `[1, 1]` in `src/core/data/planLook.ts`. Do the same for `DRESSING.treeScale` and `palmScale` in `src/core/data/look.ts` for `src/core/view/dressing.ts`. Keep the seeded draws so the next tree stays put. Leave the understorey separate. If a grove is sparse, add stems. At 2.5× a single palm stood over 20 m high.
* **Truce rules.** [Eye-height review and photographs](brochure/truce/review.md) · [Frame comparison](brochure/truce/frames.md). At `63c3686`, `COMPANION.watchers` omits stegosaurus, triceratops and diplodocus. Let those three **respond** to a companion warning they see. Keep the clock starters a separate decision under R62. In `step.ts`, route the warned flock and gentle giant through shadow movement before fleeing or wandering. Keep the giant's 6 m stamp and its immunity to hunting. Keep noise and scatter separate from companion attention under R72–73. Separate packs sharing a feed around the ring in `spawn.ts`. Lab actors 2/5, 3/6 and 4/7 occupy identical coordinates even after the approach.
* **First-person view.** In `src/core/view/firstPersonView.ts` face +Z at the player and select `warn` for all eight species throughout warning, including moving stalk and wander, feeding, alert and rest. Leave actual attacks, charge, leap, stagger and death alone. A hunter merely looking up still uses idle. Use continuous elapsed seconds since warning began, including for the companion. Its attention timer reads zero and the companion clock can run backwards. Keep the display up through the stop. Give an unalerted feed a steady broadside heading chosen at the start of feeding, including compys.
* **Feet.** In the renderer use `poseShadow(instance, seconds, metres, lift)` from the brochure kit for moving warnings. Accumulate signed travel along local +Z in metres per actor from actual displacement. For a stop, freeze metres, ease lift from 1 to 0 over 0.12 s and stay on that sample while seconds continue. This leaves the supporting foot planted even if a collision stops the actor early. Resume from the same metres. For an animal standing throughout, `setPose('warn', seconds)` suffices. Pose before updating the pack. Only the legs differ between these calls.
* **Eyes.** The old `EYES.watch` anchors miss the raised skull. Use [the warning positions below](#warning-eyes) for the marked glints. Keep the existing idle and walking anchors for other states. The stock does not add extra point sprites or lights.
* **Stamp.** The breach diplodocus takes **elapsed** `attack` seconds, 0–0.6 inclusive. At this checkout `actorEntity` passes `abs(a.timer)` and swing counts down. Supply `0.6 * (1 - remaining / duration)` for this animal alone. Show 0.6 on the contact tick even when the rules change mode. Keep stegosaurus on its countdown. I recommend 1.2 s for the diplodocus alone (36 ticks). A roughly 1.8 m fall from rest needs about 0.6 s under gravity. [Current](brochure/truce/stamp.png) and [longer](brochure/truce/slow.png) use the same asset.
* **Opening.** Keep the existing R71 collision, restart facing and stage lamps. The sill is solid through 2.05 m and the opening is overhead. White ribs and the shared pool across the threshold are part of the two meshes and stock shader. They cost no additional light slot.

### Warning eyes

Approximate centres and half separation in the actor's local metres, before scene scale. The extra X offset matters on the stegosaurus, which turns its body sideways inside the rig. For a precise moving glint, follow the posed `tile.pin` vertices on `head` or `skull` as in [the pose tests](../../../src/assets/looks/brochure/truce.test.ts). In particular the diplodocus brings the eyes down from about 3.43 m and across from the left during the first 0.85 s. Delay a fixed anchor until it settles.

| Species | Centre X | Height | Ahead | Half separation |
|---|---:|---:|---:|---:|
| Compy | 0 | 0.63 | 0.06 | 0.05 |
| Gallimimus | 0 | 3.38 | 0.74 | 0.22 |
| Stegosaurus | 1.93 | 1.44 | 2.21 | 0.39 |
| Triceratops | 0 | 1.33 | 2.69 | 0.70 |
| Diplodocus, settled | −0.04 | 1.65 | 6.27 | 0.54 |
| Velociraptor | 0 | 1.98 | 0.34 | 0.19 |
| Dilophosaurus | 0 | 2.62 | 1.64 | 0.31 |
| Apex | 0 | 4.58 | 3.48 | 0.92 |

### Outside ring

Import `vergeTiles` from `src/assets/looks/brochure/index.ts` on the renderer side. In `plan()` on the proof page, `gate` is `cellX(park.visitorCenter)`, the western column of the two-cell-wide hall. Each of the 104 returned tiles sits at grade, centred at `[(i + 0.5) * 24, 0, (j + 0.5) * 24]`, with the returned yaw and variant. Batch by variant. Use 0 for a straight, 1 for a mitred corner, 2 and 3 for the western and eastern halves of the opening. Local +Z faces the park. The two halves make a single 22 m approach. Join that to the hall's paving with a full `ground.path` (mask 0), width 22 and depth `gap = 24 - 15 * hall.scale`, centred at `[hall.at.x, 0.025, SITE.height * 24 - gap / 2]`. Keep surround trunks off that approach.

### Native sizes and poses

Measured unrotated bounds in metres at scale 1, across variants. The existing contract envelopes and pivots stay fixed. Lifting the almond's branches and drawing its crown in clears the animal's back. The areca keeps its height and sheds lateral reach. Shorter leaves keep the heliconia within its own clump.

| Plant | Width | Height | Depth |
|---|---:|---:|---:|
| Sea almond | 5.89 | 6.57–7.47 by day, 6.42–7.33 without sunlit leaf tips at night | 5.82 |
| Areca | 4.92–5.34 | 8.33 | 5.04–5.54 |
| Heliconia | 4.38–4.68 | 4.07 | 3.95–4.07 |

`warn` starts on the first tick. Breathing periods in seconds are 1.2 for compy, 2.4 for gallimimus, 3.2 for stegosaurus, 3.6 for triceratops, 4.2 for diplodocus, 1.8 for velociraptor, 2.4 for dilophosaurus and 2.8 for apex. The apex also has a 2.7 s `eat`. Keep warning time continuous past a full breath so the long neck stays down. Rearing, turning and opening the arms extend the posed outline beyond the resting dimensions. Keep scale 1. Compys and gallimimus can share a species batch. The stock reads each individual's flush through instance colour. Keep deforming necks, quills and forearms out of shared batches.

## Ink and light

Use navy `#123849`, sea `#136372`, glass `#107e96`, teal `#2ec4c7`, roof red `#ed4034`, gold `#ffb928`, paper `#fff5d5`, grass `#addb5b`, paving `#ffe2ad`, hide `#f27526` and bars `#3f293d`. Use paper, navy, gold selection and red alerts for interface work. Keep the pictures free of captions that might reveal the cut.

**Keep 320 × 180.** At 480 × 270 the small WELCOME lettering is crisper, but the eye, cracked doors and window bars resolve together. At 320 the eye hangs over a much less certain doorway. Both CALDERA and RESERVE remain readable. The comparison uses the same camera, lamps and second of the clip. The larger test stays in `shots/look/brochure/breach-center-480.png`.

## Using the look in a scene

Import `getAsset` and `assetLights` from `src/assets/registry.ts`. Import `lookStock`, `worldLights`, `batchCopies`, `batchPack`, `shadowPass` and the `Light` type from `src/assets/looks/brochure/index.ts`. Call `getAsset(name, assetSpec(name).size, variant, look)`. Add the returned root or batch it. Place in metres, Y up, +Z forward. Call `setPose(clip, seconds)` at absolute time, with the countdown and fraction exceptions below.

`lookStock(look)` returns one application-wide set of `maps`, opaque `stock`, optional `shadow`, texture `bytes` and lighting controls. Update it immediately before each camera render. Omitted fields retain their values. By default the ink shaders output display RGB directly. Use no tone mapping, extra colour conversion, Three fog or shadow maps for these materials.

**Builder.** Use a 45° azimuth, 30° elevation orthographic camera, clips 1–720 m. The page shows widths 46, 103, 184 and 320 m, split width 38 m. Render to the canvas at display size with MSAA, stencil and pixel ratio capped at 1.5. Call `lookStock('builder').setLights({ sun: [-0.49, 0.55, 0.71] })`. Sun points towards the light. Tops keep full colour, sides use two values.

Clear stencil to zero every frame. Add `shadowPass(stillRoots).mesh` once per static patch and keep a separate pass for moving roots. Call the moving pass's `update()` after posing and updating batches. Use world-space roots and add passes directly to the scene. The transparent material projects silhouettes onto Y 0.074, passes stencil equal to zero and increments on depth pass. Overlaps receive one 34% impression. Rebuild when membership changes.

**Breach.** Use perspective, Y 1.65 m in play (1.64 m on the older plates), vertical FOV 52° (68° split), clips 0.09–34 m. Disable MSAA and stencil. Use pixel ratio 1 and 180 drawing-buffer rows, width rounded to match aspect (160 on the split side). Enlarge with nearest sampling or CSS `image-rendering: pixelated`. Clear black. Add `shop.atmosphere()` once for the low mist and black zenith.

```ts
const shop = lookStock('breach')
shop.setLights({ lamps, fog: [10, 34], eye: 0.72, time: seconds, viewport: [width, height] })
```

Pass physical buffer dimensions and time in seconds. Use `lamps: []` to clear every slot. Reject objects or patches whose nearest world bounding-box point lies beyond 34 m before instancing. Update the set as the eye moves. The far plane and per-fragment radial fog finish the cut. The night shader snaps distant detail to quarter pixels, mixes 32% affine label coordinates with perspective and steps the result to RGB555 with a 4 × 4 Bayer threshold. The sky uses the same quantiser.

### Fixtures

A lit breach instance carries `root.userData.lights`, an array of [x, y, z, power] tuples in its own frame, in metres with +Z front and negative power for red. Read it again after posing. Dark states have no active spill. For an unlit asset use `?? []`. No Three light objects are added. Visible paint such as a catchlight, a reflective warning, a tracer or a glint does not by itself cast light.

```ts
asset.setPose(clip, seconds)
const lamps = worldLights(asset.root)
```

`worldLights` updates the ancestor chain and transforms position, leaving power alone. Read the original sources before batching. For a game view with no retained mesh, `assetLights(name, clip, seconds)` from the registry calls the same resolver. There is no second coordinate table. Pose a placement object like the asset and transform once.

```ts
const local = assetLights(entity.asset, entity.clip, entity.clipTime)
const lamps = worldLights(placement, local)
```

A third argument to `define` supplies that resolver. `withLights` adapts a legacy definition such as the screen desk using exactly the same wrapper. A `light` panel draws luminous paint, so also declare the spill in the resolver. `walkLamp`, `relayLens`, `eventPower`, `muzzleLight` and `resetSeconds` share the view's diffuser, beacon and brief event settings.

```ts
const lamp = withLights(existing, clip => clip === 'dead' ? [] : [[...walkLamp]])
const flash = withLights(flashDef, (_, seconds) => muzzleLight(seconds))
```

The game reserves slots for brief events, then takes the nearest remaining lamps in plan distance. Give each source one owner. The opening view already supplies the stage lamps, the view schedules the walk and station posts, and `brief.ts` handles flicker, muzzle, relay reset, beacon blink and the nearest broken bay. Skip corresponding duplicates. Cache still fixtures until pose or placement changes. Repeat fixtures for every stretched bay. Refresh the helicopter even within a clip. Far points are separate visibility cues beyond the fog, controlled by the game. Core must remain renderer-independent, so the kit reads event timing and placement constants from core. Small pilot lights get little spill to preserve the dark and the relay uses the same magnitude in both colours.

### Night controls

`illumination.ts` owns `nightDefaults`. `src/core/data/look.ts` supplies optional overrides in `NIGHT_PRINT.lighting` via `night.ts`. `setLights` patches only the fields supplied, including within each group. For a second camera reset with `{ ...nightDefaults, print: true, lamps: [] }`, then set its own time and size. Use positive reach, nonzero direction and increasing fade distances.

| Control | Default and meaning |
|---|---|
| `ambient`, `lambert`, `toward` | 0.036 plus 0.081 times the positive normal dot product toward [0.5, 0.8, −0.3], normalised |
| `lamp` | reach 9 m, spread 0.14, cap 2.2, wrap 0.08. Cap the absolute power times max(0, 1 − r/reach)² / (1 + spread × r²), then multiply by wrap + (1 − wrap) × positive cosine |
| `fog` | radial smoothstep from near 10 to far 34 m into colour [0, 0, 0] in display RGB. Horizon bank 0.078, sharpness 13, centred at ray Y 0.019 (`at`). The tuple [near, far] still works |
| `eye` | power 0.72, spread 7, fades from 2 to 16 m (`from`, `by`). A number sets power alone |
| `glow` | strength 0.055 per power, white 1.85 and red 2.9 attenuation, fades from 8 to 32 m |
| `wet` | exponent 63, strength 0.41, within 14 m on wet ground |
| `mist`, `feet` | stock mist height 0.85, sharpness 0.65, fades from 6 to 20 m, strength 0.065. Feet fill 0, fading over 4 m |
| `print` | true. Stock applies the paper curve, vignette and RGB555. False skips these three steps for a separate print pass and writes linear colour through Three's colour-space chunk |

```ts
shop.setLights({ fog: { near: 4, far: 30, colour: [3/255, 5/255, 5/255] }, eye: { power: 0.6 } })
shop.setLights({ ambient: 0.04, lamp: { reach: 8, wrap: 0.1 }, feet: 0.03 })
```

The stock and game-lit surfaces use the same `lightGLSL` and `shop.lightUniforms` objects, including `dp`, `lamps` (16 vec4 slots), `time` and `viewport`. Share references when patching a material. `fogGLSL` alone serves an already-lit effect. Changing lights never recompiles the program. The game currently keeps stock printing on because its final pass softens sight and re-steps blurred pixels. It expects display values.

```ts
Object.assign(shader.uniforms, shop.lightUniforms)
shader.fragmentShader = lightGLSL + shader.fragmentShader
```

### Batching and shadows

```ts
const tiles = batchCopies(floors.map(asset => ({ key: 'ground.path/5', asset })))
const pack = batchPack(compys)

const silhouettes = shadowPass([tiles.root, pack.root])
silhouettes.update()
```

Pass detached roots in world space, add the batch root once and keep the sources off scene. For guests use exactly `person.guest` across outfits. Otherwise each key must distinguish name, variant and visible topology, including the pose where it changes visibility. The example assumes all floors use mask 5. `batchPack` supplies a common key for a single species and geometry. It uses the same visible traversal as `batchCopies`, so paired limbs flatten correctly and hidden shells stay out. Guest torsos share per outfit and limbs by name. Call `update()` after posing sources, before the shadow update. Rebuild on membership or visibility changes. The old `compyPack` import remains an alias for the first-person reader. Dispose passes and batches, then source instances. Leave shared stock and maps alive.

## Grid and placement

The game supplies placement, masks, floor heights, clip and seconds. Use zero variant unless listed. Y is up. Site north is −Z. A base sits on the floor at its footprint centre. A tile is centred at grade, a span at the middle of its local X run. Faces turn from +Z towards +X for a positive quarter turn. A centre pivot belongs at an event's centre. An eye pivot looks down the camera's −Z.

### Cells and strips

Use 24 m cells over `ground.park` (640 m square). Keep ordinary cells axis-aligned. For `ground.path`, `ground.water` and `ground.ridge`, sum connected sides in the low four variant bits. Set both sides of a shared join. Zero means isolated. Its path geometry is a full square, so it doubles as the floor of a plaza or a stretchable strip.

| Neighbour | North −Z | East +X | South +Z | West −X |
|---|---:|---:|---:|---:|
| Bit | 1 | 2 | 4 | 8 |

```ts
const mask = (north ? 1 : 0) | (east ? 2 : 0) | (south ? 4 : 0) | (west ? 8 : 0)
const river = getAsset('ground.water', assetSpec('ground.water').size, mask | (seed << 4), look)
```

* Water and ridge use same-terrain neighbours. An omitted mask yields separate ponds or outcrops. For example, 10 runs east–west and 6 bends east–south. Higher bits vary foam or fractures while keeping borders fixed. Keep the full variant in batch keys. Put both at Y 0 and lift anything on the bluff by 6 m.
* A nonzero walk mask opens 8 m branches. Add 16 for six dropped night maps. The pavers use world XZ and repeat every 6 m. The proofs lift paths to 0.021 m and pen floors to 0.017 m. The meadow depth bias also supports game walks at grade. For a full tile use scale [width/24, 1, run/24] and yaw π/2 to run east. `ground.service-road` uses a square apron or the same local Z stretch, normally 6 m across. It has its own painted shoulders.
* `ground.forest` is the floor beneath trees. Supply a stable cell seed for leaf scatter. `plant.areca`, `plant.sea-almond` and `plant.heliconia` cycle through three variants. `plant.rosette` has four. Rotate and space them independently.

### Pens and passages

* Scale `ground.pen` by [width/40, 1, depth/32]. Give it and `gate.pen` the same positive variant from 1–99. Zero defaults to 07. The floor and both faces of each post keep the number when the gate opens. The queue parasols, pennants and dropped maps remain part of their parent assets.
* Three 8 m bays fill one cell edge. Point +Z out. Replace one with an 8.12 m gate, overlapping each neighbour by 6 cm. Set the gate open or closed and electric wire on or dead. Use `fence.wire` for the thin survey line and `fence.broken` for a failed bay. `ground.moat` shares the heavy wall's pivot and occupies local Z −3.84 to −0.84 on the pen side. The opaque meadow covers a true excavation, so narrowing courses suggest the 2.5 m drop.
* Variant 1 leaves `fence.heavy` unscored and `tunnel.glass` intact. Use it on just one `fence.light` to show a lost scarf. The ordinary rail buckles at night. Repeat glass and keeper spans along X, three per cell. The keeper variant changes dust. Bury its first metre on the plan. Place `tunnel.keeper.hatch` on dry ground and drive open/closed independently.
* Put `prop.sign.regulation` and `prop.sign.exhibit` clear of moving guests. The regulation comes from game data. The two-faced exhibit takes the one-based index in `SPECIES_IDS`, with zero for Tyrannosaurus. The type is sized to read on foot.

### Buildings, props and actors

* On the map fill 86% of the footprint. Give the hall and lab two cells per side, other buildings one. Security takes another 0.8 scale and a 1.44 m X shift to leave room for the jeep. Use contract metres on foot. Keep the domed `building.bunker` and its ripped roof on the same pivot, with the rear facing −Z. Change closed to breached at the tear. The lab's two roof eggs also appear on the trolley.
* Put `station.ammo` on the 0.29 m security floor indoors. Switch it between open and closed. Put the independent `prop.jeep` on the apron and select idle or wreck. Leave space for its dropped door. The striped viewing platform and open feeding deck accept guests at local Y 2.83 and 2.69 respectively. The clear space below accepts a relay. Use `relay.box` and `marker.relay` together, dead red or on white. Their lens heights differ. The high one is at 9.76 m.
* At night put the helicopter's skids and the eye's floor on the strongpoint pad at Y 8.01. Drive the vault closed/open separately from aircraft idle/takeoff. At takeoff, the child named `tail light` and its spill move together. Scale the eye height only by moving the floor beneath it.
* Benches, crates, debris, radio, carcass and road flare use ordinary base placement. Leave room for the tray at the feeding site. Mount the radio beside the ruined door. The ground flare uses burn. Pose each `prop.lamp` on/dead. Place posts 1.4 m beyond the walk if using the game spacing.
* `person.guest` uses outfit modulo four. `person.detail` takes the six roster indices, preserving hat, build and kit. `person.keeper` uses its own uniform. Vary phase and direction. Set world motion outside the rig, including lunges and the horizontal part of a leap. Use elapsed seconds for normal cycles. For velociraptor, dilophosaurus and compy use **seconds remaining** on attack, leap and death, with death held at zero. Also count down stegosaurus attack and herd charge (triceratops and diplodocus). Herd death and the breach diplodocus stamp use elapsed time.

### Opening, hands and effects

* Use `OPENING_PLAN` and `SET` in the game's local frame [u, Y, −v]. Position dome and tunnel at their respective centres and door at the origin. Use idle then breached on the dome. Drive the claw's attack by sweep fraction 0–1, move its root from the tear to the member and back, and carry the member on the return. Drive closed on the door with fraction 0–1, then continue past 1 for the impact shake. Place the loose map at its pickup mark and the existing `bunker.console` at its desk mark. Its browser canvas and materials stay separate, with a screen lamp only in idle. The older `bunker.interior` is a different room. It reuses the two wall fixtures and five ceiling tubes from its catalogue illumination, plus the embedded desk in idle. The game shader disables the catalogue pools to avoid a second exposure.
* Attach `fp.hands`, `fp.rifle`, `fp.flare` and `fp.map` directly to the camera at identity. Run the matching hand and equipment clips in sync. The left grip remains free during aim. Use the rifle's `muzzle` node for the flash. The map includes its own hands. Supply the live map material on its mesh named `face`. The visible map slides into place during the first half second.
* Put `fx.muzzle` 0.9 m forward at Y 1.4 for a freestanding shot. Put `fx.tracer` at the shot midpoint, yaw +Z toward the hit and scale uniformly by range/6. Put blood at the hit, dust 1 m above the charge, flare glow 3 m above grade and a spark at the reset. A burning flare body and its glow describe one light pool at Y 1. Only submit it once. The rifle spill starts at the shooter's eye. A reset flash sits at 2.5 m. Show the opening pose even for a one-tick event.
* Keep the tracer and the three plan faces out of static batches. Team, incident and stun have minimum widths of 23, 30 and 28 CSS pixels at the plan camera. Night photographs use the two map markers as fallen plates. The small flare, radio and sign text need a closer camera for detail.

### Walk at eye height

[Lanterns on](brochure/strip.png) · [Lanterns dead](brochure/strip-dark.png) · [Masked bend](brochure/breach-path.png)

Run `node tools/walk-proof.ts` for the first two stills. The camera is 1.64 m above two overlapping 8 m strips, with no scene kerb. The left lantern faces away and the right faces the camera. Both read CALDERA. Loose labels use the last `Cut.label` argument to reflect U around their own sheet centre on the back. This keeps the original front and costs no geometry.

The masked walk returns the eye light from the existing half-metre row. A full tile lifts its grey value and returns a smaller share of eye light across the upward surface at walking angles. The lift fades out when looking straight down. Overlapping junctions keep an unbroken exit. The game can omit its extra kerb for walks. Check the separate service road before retiring the entire scene pass. It also covers those roads.

## Making another asset

Read the name, pivot, dimensions and ordered clips in `src/contract/asset-names.ts`. For an existing contract name the only new file is `src/assets/looks/brochure/assets/<name>.ts`. Import from `../kit.ts` inside that file so it never imports its own registry glob. Default-export a definition. The eager glob in `index.ts` registers it over any predecessor. This example sketches the structure of a fixed lamp using an existing name.

```ts
import { Cut, define, instance, light, walkLamp } from '../kit.ts'
export default define('prop.lamp', press => {
  const m = new Cut(press)
  light(m, [0, walkLamp[1], 0], 0.8, 0.87)
  const bulb = m.finish(false)
  return instance(bulb, { dead: 1, on: 1 }, clip => { bulb.visible = clip === 'on' })
}, clip => clip === 'dead' ? [] : [[...walkLamp]])
```

Build once, then pose by absolute time. Restore all changed transforms and visibility on every seek. Use the same silhouette in both forms and branch on `press.night` for wear, damage and legibility. Verify the asset through the registry in both looks, including seeking backwards and the most expensive visible pose.

### Drawing with the kit

Each pair of lines is a separate example. Assume `m = new Cut(press)`, a variant, the indicated rig parts and Three imported as `T`. Dimensions are metres, angles radians, colours display hex. A cut collects non-indexed triangles for one rigid part. Restore `m.surface` after using a special `tile`. `at` scopes position, yaw, scale, roll and pitch, in that argument order.

```ts
m.at([0, 2, 0], PI / 4, () => m.box(sea, 0, 0, 0, 2, 1, 1))
m.beam(gold, [0, 0, 0], [1, 2, 0], 0.08)

m.shadowShape(c => c.panel(ink, 0, 1, 0, 2, 2))
return instance(m.finish())

const corners = ring(8, (s, c) => [s, 1, c])
m.tri(paper, [0, 1, 0], corners[0]!, corners[1]!)

m.lathe(sea, [[0, 2, 1], [1, 1, 0.6]], 10)
loft(m, [[-2, 1, 0.6, 1], [1, 1.5, 0.4, 0.5, 0.1]], gold, 10)

course(m, sea, 0, 0.4, 8, 6, 0.32)
planks(m, 8, 6, 0.42)

rail(m, 0, 0.42, 3, 8, 4)
pennant(m, 4, 1.5, 3)

rim(m, 0.9, 0.12, 0.05, gold)
rose(m, [0, 0, 0.06], 0.7)

const scatter = random(variant + 41)
fronds(m, scatter(), 0, 0, variant)

cap(m, 0.4, 0, 0.1, PI)
if (m.night) spill(m, 0, 0.01, 1, PI, 0.7)
```

Use `finish(false)` for a floor. `endShadow()` limits the caster to vertices already drawn. The ring join keeps the same diagonal on each facet, reversing winding for longitudinal cuts. `lathe` takes bottom-up [Y, X radius, Z radius, X?, Z?] and a colour or (sector, row) callback. `loft` uses the opening's offset sections [Z, Y, X radius, Y radius, X?] with (row, sector) colour. They fit a claw and a torso equally well. Keep 10 or 12 sectors where a large silhouette needs them. `course` clips all four corners. `rim` and the compass `rose` face +Z.

### Signs, terrain and changes of state

The single sheet uses 1024-unit rectangles in either look. `typeset` draws the regulation and catalogue alphabet once into the spare 224 × 144 corner, with room for 32 characters. Check the character set before adding copy. `lettering` builds solid strokes for a lintel that can lose power. Use supported capitals from `lettering.ts`. Leave directional arrows alone when reversing a hanging sign.

```ts
m.label(banner, 0, 2.2, 0, 1.6, 2.4, false, true)
lettering(m, 'LAB', 0, 4, 0, 2, 0.6)

typeset(m, [speciesLabel(variant)], 0, 1, 0.1, 2, 0.45)
typeset(m, notice, 0, 2, 0.1, 1.5, 1.2)

const id = penNumber(variant)
numberPlate(m, id, 1.4, 0.8)

flat(m, sea, 0, 0, 0, 24, 24)
contour(m, variant & 15, section => fill(m, section(0.2, 0.03), gold))

m.surface = tile.water
contour(m, variant & 15, section => fill(m, section(0.6, 0), blue))

const shell = (open: boolean) => drawDoors(press, open)
return switchPose('closed', 'open', shell, { root: chassis, seconds: 2 })
```

`contour` rotates a quadrant into each corner. Sample its section at successive insets and heights for shoulders, using `tile.bank` at a river edge. `fill` closes a section to the centre including its run to the cell boundary. The shared shader includes the river from the first draw. It offsets depth and skips vertex snap at grazing angles. A ripple distorts reflections of actual lamps out to 32 m. This removes the old load-order dependency. `switchPose` bakes two cuts, optionally on one chassis, and switches visibility reversibly. Rebuild batches when the visible set changes.

### Motion and tools

```ts
const { forward, lift } = step(phase, 0.62)
knee(thigh, shin, foot, 0.55, 0.5, forward * 0.3, 0.95 - lift * 0.2, 0)

const pole = new T.Vector3(0, 0, 1)
solveJoint(elbow, shoulder, wrist, 0.32, 0.29, pole, new T.Vector3())

const posePair = twins(press, pelvis, [thighCut, shinCut, footCut])
posePair((side, parts) => poseLeg(parts, phase + (side > 0 ? 0.5 : 0)))

rig.rotation.z = ease(clamp(seconds / duration)) * PI / 2
restOnFloor(rig)

const face = hide(press, true)
eyes(face, [0.3, 0.2, 0.5], 0.08)

const grazer = animal(press, herdSpec)
const hunter = runner(press, runnerSpec)

const keeper = staff(press, uniform)
keeper.setPose('walk', seconds)

thumb(m, -1)
flareGrip(tube, seconds)

const pose = (clip: string, t: number) => carry(gun, clip, t)
return equipment(gun, durations, pose)
```

The pack's clamped planar `knee` supports the apex's offset links and keeps foot pitch independent of the hip. Use `step` for a planted stance and smooth swing. The herd's 3D `solveJoint` projects a bend pole for a leg or an arm. It overwrites pole and direction, so reset scratch vectors each tick. `twins` instances paired chains into one draw per link. The staff's `restOnFloor` measures the lowest vertex including nested instances in rig space, independent of world placement. Apply it to a posed child, never to the scene root.

Use the existing species and uniform files as typed examples for `animal` (herd), `runner` (pack) and `staff` (keeper or armed detail). `hide(press, true)` uses the grain of the scenery for herd surfaces at night. The animals now use the default fine scales and grey rim at any elevation. In deep fog the stock reinforces scale and bone contrast before applying the common fog curve, with a stronger key on flushed tissue to survive the last RGB555 steps. `equipment` centres the catalogue object on the floor and removes that display transform on attachment. Use the shared hand and magazine timing from `src/assets/firstperson/pose.ts`.

### Effects and camera-dependent faces

```ts
kite(m, paper, gold)
const sparks = flecks(m, 8, (part, i, u) => part.position.set(i / 10, u, 0))

const parts = [sparks.mesh]
return effect(parts, 'on', 0.61, sparks.pose)

stamp(m, [[0, 1], [1, 0], [0, -1], [-1, 0]], red, 1, 0.1, 0)
const pin = mapFace(m, 2, 30)

const ray = m.finish(false)
atDraw(ray, tracerDraw())
```

`effect` shows the first pose immediately, supplies the cycle fraction and hides spent events. Only `burn` loops. `flecks` reuses one scratch transform for every particle, so assign all changing fields absolutely. `stamp` fans from the origin. `atDraw` restores the world matrix after one camera draw so zoom compensation and near-eye tracer trimming leave bounds, shadows and game transforms intact.

## Measured limits

Run `LOOK_COSTS=1 pnpm exec vitest run tools/look-cost.test.ts --reporter=verbose --silent=false`. These are measured maxima per column across each kit asset's clips at time zero, both forms, all 32 path variants, all 16 terrain masks, all outfits and representative scatter seeds. Counts include nested instances and exclude frustum culling. An opaque draw is one visible stock mesh. The last column counts extra day geometry in the shared stencil pass. Each source adds zero texture bytes. The independent console and bunker interior use their own materials and fall outside these stock budgets.

| Asset | Builder triangles | Breach triangles | Draws day/night | Extra day stencil |
|---|---:|---:|---:|---:|
| `animal.apex` | 2396 | 2348 | 7/7 | 1252 |
| `animal.compy` | 396 | 364 | 7/7 | 264 |
| `animal.dilophosaurus` | 2288 | 2253 | 7/7 | 1064 |
| `animal.diplodocus` | 2008 | 1970 | 7/7 | 900 |
| `animal.gallimimus` | 868 | 836 | 7/7 | 356 |
| `animal.stegosaurus` | 1956 | 1938 | 7/7 | 1028 |
| `animal.triceratops` | 1878 | 1843 | 7/7 | 952 |
| `animal.velociraptor` | 2236 | 2201 | 7/7 | 936 |
| `building.bunker` | 2586 | 2094 | 1/1 | 72 |
| `building.lab` | 2958 | 2975 | 1/1 | 192 |
| `building.strongpoint` | 2856 | 2836 | 1/1 | 60 |
| `building.visitor-center` | 5724 | 6030 | 1/1 | 166 |
| `fence.broken` | 252 | 255 | 1/1 | 10 |
| `fence.electric` | 261 | 261 | 2/2 | 14 |
| `fence.heavy` | 222 | 231 | 1/1 | 12 |
| `fence.light` | 180 | 198 | 1/1 | 8 |
| `fence.wire` | 188 | 152 | 1/1 | 6 |
| `fp.flare` | 317 | 317 | 2/2 | 0 |
| `fp.hands` | 1618 | 1618 | 4/4 | 0 |
| `fp.map` | 622 | 622 | 2/2 | 0 |
| `fp.rifle` | 872 | 872 | 2/2 | 0 |
| `fx.blood` | 56 | 56 | 1/1 | 0 |
| `fx.dust` | 528 | 528 | 2/2 | 0 |
| `fx.flare-glow` | 152 | 152 | 3/3 | 0 |
| `fx.muzzle` | 48 | 48 | 1/1 | 0 |
| `fx.spark` | 88 | 88 | 1/1 | 0 |
| `fx.stun` | 56 | 24 | 1/1 | 0 |
| `fx.tracer` | 36 | 36 | 1/1 | 0 |
| `gate.pen` | 576 | 576 | 3/3 | 576 |
| `ground.forest` | 245 | 279 | 1/1 | 0 |
| `ground.moat` | 198 | 222 | 1/1 | 0 |
| `ground.park` | 2 | 2 | 1/1 | 0 |
| `ground.path` | 162 | 270 | 1/1 | 0 |
| `ground.pen` | 2 | 2 | 1/1 | 0 |
| `ground.ridge` | 216 | 164 | 1/1 | 20 |
| `ground.service-road` | 62 | 68 | 1/1 | 0 |
| `ground.verge` | 82 | 82 | 1/1 | 0 |
| `ground.water` | 278 | 190 | 1/1 | 0 |
| `marker.incident` | 336 | 342 | 1/1 | 0 |
| `marker.relay` | 702 | 594 | 2/2 | 18 |
| `marker.team` | 112 | 115 | 1/1 | 0 |
| `opening.claw` | 1671 | 1671 | 7/7 | 84 |
| `opening.dome` | 4063 | 3815 | 1/1 | 124 |
| `opening.door` | 1532 | 1472 | 1/1 | 12 |
| `opening.map` | 80 | 82 | 1/1 | 0 |
| `opening.tunnel` | 3068 | 2733 | 1/1 | 12 |
| `person.detail` | 1354 | 1356 | 8/8 | 76 |
| `person.guest` | 268 | 268 | 5/5 | 32 |
| `person.keeper` | 1178 | 1180 | 7/7 | 64 |
| `plant.areca` | 426 | 426 | 1/1 | 426 |
| `plant.heliconia` | 466 | 466 | 1/1 | 466 |
| `plant.rosette` | 80 | 80 | 1/1 | 8 |
| `plant.sea-almond` | 482 | 476 | 1/1 | 26 |
| `platform.deck` | 2448 | 2008 | 1/1 | 144 |
| `platform.viewing` | 3118 | 2815 | 1/1 | 144 |
| `prop.bench` | 210 | 284 | 1/1 | 14 |
| `prop.carcass` | 532 | 555 | 1/1 | 12 |
| `prop.crate` | 190 | 202 | 1/1 | 12 |
| `prop.debris` | 434 | 443 | 1/1 | 24 |
| `prop.flare` | 192 | 192 | 2/2 | 0 |
| `prop.jeep` | 1870 | 1870 | 1/1 | 24 |
| `prop.lamp` | 338 | 338 | 2/2 | 22 |
| `prop.radio` | 158 | 171 | 1/1 | 12 |
| `prop.sign.exhibit` | 218 | 228 | 1/1 | 6 |
| `prop.sign.regulation` | 290 | 296 | 1/1 | 6 |
| `relay.box` | 336 | 336 | 2/2 | 14 |
| `station.ammo` | 914 | 914 | 1/1 | 12 |
| `station.security` | 1234 | 1096 | 1/1 | 24 |
| `tunnel.glass` | 518 | 506 | 1/1 | 36 |
| `tunnel.keeper` | 726 | 696 | 1/1 | 12 |
| `tunnel.keeper.hatch` | 1096 | 1096 | 3/3 | 18 |
| `vehicle.helicopter` | 1536 | 1484 | 3/3 | 88 |

The 100-guest test caps the shared crowd at 28,000 triangles, six draws and 3,200 stencil triangles. One lab, a walking velociraptor, twenty phased compys and five joined river cells (2, 10, 10, 10, 8) also have regression ceilings. The river groups the three masks into three draws.

## Photographs

Run `pnpm shots:look:<batch>` with each of `brochure`, `buildings`, `fx`, `herd`, `opening`, `pack`, `pens` and `world` in sequence. Use `look-<batch>.html?view=<name>` to inspect a plate. Left and right step the pose. Effects step 20 ms and accept `zoom=start` or `zoom=site`. The world sheet includes closer crops for props that occupy less than a pixel at the starting zoom. A proof may isolate a source or reduce power for a close-up, such as 48% station light inside the locker shot or just the seven stage lamps in the opening. These choices belong to the photograph. Use asset fixtures for the game.

Save the whole `shots/look` directory before an edit. After reshooting, `node tools/diff-look.ts <saved-directory> [shots/look]` checks PNG bytes and, where necessary, compares decoded RGBA with ImageMagick. A difference returns nonzero. The [consolidation record](brochure/verification.md) covers the first comparison. The [in-game record](brochure/ingame/frames.md) lists subsequent changes and costs.

The overview uses a two-cell-square hall and a 48 m pen. The 12 × 8 park shows a closed loop, three pens of one, two and three cells per side, forty guests and thirty trees. `pnpm shots:look:brochure` records one 960 × 540 frame at 1.14 s per view. Arrow keys step by 0.1 s. Counts include instances and passes. Pair sums both canvases. Shared RGBA8 textures including mip levels occupy 7,689,552 bytes by day and 1,376,256 at night, excluding framebuffers.

| View | Triangles | Calls |
|---|---:|---:|
| builder | 89,335 | 42 |
| builder-near | 86,579 | 32 |
| builder-far | 89,429 | 43 |
| builder-park | 92,423 | 65 |
| breach-gate | 17,793 | 25 |
| breach-center | 22,425 | 19 |
| breach-path | 21,131 | 32 |
| pair | 108,122 | 48 |

# Caldera Reserve · Wish you were here

[Game handoff](#what-the-game-must-supply) · [Rooms and hatches](#rooms-and-hatches) · [The second screen](#the-second-screen) · [At the post](#the-post-and-the-struggle) · [Checkpoint](#the-checkpoint-and-the-fixed-map) · [Night reads](#night-reads) · [Night turns](#night-turns) · [Night bodies](#night-bodies) · [Island by day](#the-island) · [Island at night](#the-island-in-the-dark) · [Scene](#using-the-look-in-a-scene) · [Fixtures](#fixtures) · [Controls](#night-controls) · [Placement](#grid-and-placement) · [Authoring](#making-another-asset) · [Costs](#measured-limits) · [Proof](#photographs)

[The cut](brochure/pair.png) · [Map](brochure/builder.png) · [Entrance](brochure/builder-near.png) · [Field](brochure/builder-far.png) · [Park](brochure/builder-park.png) · [Gate](brochure/breach-gate.png) · [Hall](brochure/breach-center.png) · [Walk](brochure/breach-path.png)

## What survives the cut

Pip still smiles over the ticket windows. The grin is shallower, the eye smaller and CALDERA stands upright, like a destination on a luggage label. Keep the smile exactly the same after closing. Give the eye a pin of reflected light. The two curved roofs reach farther sideways and the teal caps rise above them so a visitor looking up from the paving can recognise the whole building. At night the caps catch white light, the roofs red.

Give the map a clear hierarchy. The largest signs belong to attractions, the next to pens, the smallest to people following the walk. Repeat the gold, cream and red on parasols, lamp banners, flower beds and fence pennants. Pale uprights and sea-green rails keep the animal visible. Give each gate an upright two-digit sign on the plan and the pen's animal on both faces of both posts on foot. The leaves can swing away without taking the portrait with them.

The 52 walkers in the close park wear twelve outfits across four combinations of hat, hair, skin and pack. The older plates use 1.43× at map scale and 1.9× at park distance. The game draws them at life size close in and on foot. Compare proportions at scale 1. Separate walkers by lane, phase and direction. Mix slender arecas, tiered dark almonds, tall lime crowns and low copper crowns. Leave gaps between stands. Five sheets of colour meet along cut edges, from the meadow to the shell beach. Inside the fence, cut the turquoise water, stone shelves and worn earth as shapes so their edges stay sharp close in.


Give the tyrant a short crest, wide dark bars, an ochre flank and a pale throat. At night let a lamp pull the same ochre bars and chipped teeth out of the dark. Give the warning mouth a flush of signal red so a change of state reads across the pack. Keep the body's bulk behind the hanging leaf. The lit brow, quiet jaw texture, uneven teeth and one eye pin carry the threat. A red cap barely catches light at the right edge of the walk, about 24 m away. The dropped maps turn, fold and overlap at different sizes.

## What the game must supply

### Rooms and hatches

[Compare both prints](../../../look-rooms.html) · [Review](brochure/rooms/review.md) · [Exact staging](../../../src/lookspage/rooms/photo.ts) · [Kit](../../../src/assets/looks/brochure/index.ts) · [Cost and motion checks](../../../src/assets/looks/brochure/rooms.test.ts)

For [09, one zone at night](../../design/09-zones-and-screens.md). This batch leaves the playable night unchanged. The lane owns collision, clocks, inventory, the map, lighting selection, sound and the cut from one space to the other. The room is safe even during a watch. Keep the front door locked and pen gates usable from inside.

#### Placement

Use the registry in breach, metres, scale 1, Y up. Sizes below are X × Y × Z allowances including movement. A base is at grade under the centre of the piece unless specified. A span runs along X from its midpoint. Local +Z faces the player. Rotate the given offsets with their parent. Static pieces have no clip. Unlisted variants are 0. Use the same pen identity on the way in and out.

| Name | Size and origin | Variants and clearances |
|---|---|---|
| `zone.hatch` | 4 × 3.6 × 3.6, base under the wheel assembly on the shaft axis | 0 outside includes the low concrete block, the illuminated look down and the well. Put the block towards −Z, face +Z into the pen. Centre the 2 m lid at [0,.8,0]. Reserve its upswing. From below use 1 grass and rain, 2 velociraptor, 3 dilophosaurus, 4 tyrannosaurus. |
| `gate.wicket` | 8 × 3.5 × 6, span, +Z **out** of the pen | Replace one whole 8 m fence bay. Clear opening about 1.65 × 2.4. Both push bars are at Y 1.21. Keep the raised step and 3 m of worn ground clear on each side. The painted double posts, striped heads and portrait sit below a big gate's lintel. Use `penPlateVariant(species)` here and on the mouth. |
| `zone.floor` | 24 × 5 × 20, base at crossing centre | One pour and ceiling, nine fittings. At PLAYER.walk = 3 m/s the two axes take 8 and 6.67 s before clearances. |
| `zone.wall` | 4 × 5 × .4, span | Face the skirting towards the room. Butt to the next span on 4 m centres. |
| `zone.panel` | 3 × 4 × 1.84, base below cabinet centreline | Back at Z −.70. Grip pivot [0,1.41,.095], grip .716 forward of that before rotation. Leave through Z +.92 free. |
| `zone.rack` | 3 × 2.8 × 1, base | 0 full. For changed stock use `1 + darts + 8*gunTaken + 16*leftFlareTaken + 32*rightFlareTaken`, 0–6 darts, flags 0/1. Rebuild on pickup. Meet the gun near [−.68,1.97,.16]. |
| `zone.bay` | 12 × 5 × 6, base in treatment area | Glass at +3 replaces three walls. Block it. Includes the table, saline stands and one .83 scale triceratops resting on its hip. Keep the patient out of the actors list. |
| `zone.mouth` | 4 × 5 × 6, base in passage | +3 flush with the room edge. Passage clear between X ±1.34. 200 gallimimus, 201 stegosaurus, 202 triceratops, 203 diplodocus, 204 dilophosaurus, 205 velociraptor, 206 tyrannosaurus. These are the gate portraits. |
| `zone.ladder` | 1.3 × 5 × .5, base between rails | Add at [0,0,−2.56] in each mouth, same yaw. Rungs every .316 m, first Y .29. Approach from +Z. |
| `prop.mast` | 4 × 28 × 4, base under shaft | 0 on foot or detailed day. For builder half-height ≥135 m and island close use 81. For island half-height >500 m use 82. Keep the white head at Y 26.67 in the night model. Place once over every room and at every weapon station, including day and paper, clear of the roof edge. |
| `fp.dart` | .23 × .32 × .82, eye facing −Z | 0 usual, 1 last discharge. No muzzle flare. |
| `fp.hands` | .80 × .40 × 1.15, eye | 8 with gun 0, 9 with gun 1. Both roots identity on the same held parent. Use the ordinary held depth pass and match clip and time. |

The [photographed room](brochure/rooms/final/room.png) has the floor at zero. Place the following in its XZ plane, with yaw in radians and Y zero. It takes sixteen wall spans.

| Edge | Placement |
|---|---|
| −Z | Six walls at Z −10, X −10 through 10 by 4, yaw 0. Panel [1,−9.18], rack [−4,−9.32], yaw 0. |
| +Z | At X −10, −2, 6 put walls at Z 10. At X −6, 2, 10 put mouths at Z 13, ladders at Z 15.56. All yaw π. Replace an unused mouth with a wall. |
| −X | Five walls at X −12, Z −8 through 8 by 4, yaw π/2. |
| +X | Bay [15,0], walls [12,±8], yaw −π/2. |

I used separate spaces linked by pen ID. That keeps the floor safe under any park layout and leaves the existing ground tiles intact. Each six-metre passage suggests the connection. The well, glass pictures and look down at the rack are shallow, drawn views. Do the transfer at the ladder, without looking through the ground or simulating a projectile through the slot. For the view up, replace the crossing with the chosen underside variant of the hatch, closed. Omit the terrain, sky rain, hands, other pen meshes and eye-pair submission. Use **the actual watched state** to select the picture even when the watcher is off camera. Grass means no watcher, never unknown. Do not infer safety from an unloaded model. Keep the watcher's rumble at the correct exit.

```ts
// For a hatch rooted at identity, or in a parent matching its pose.
camera.position.set(...hatchSight.eye)
camera.up.set(...hatchSight.up)
camera.lookAt(...hatchSight.target)
hatch.setPose('turn', 0)
```

The lens is .84 m below the glass along its normal. Restore world up on leaving. Keep the normal 52° FOV, 320 × 180, .09–34 m planes. Both sides share the physical steel rim. Rain streaks are printed in the port. The mist on an occupied port swells on the stock seconds clock every 2.5 s, thickest near frame 19 of 75. The eye has a dark iris surround and no emitted light. The sloping lid gives the window height from 30 m. Keep the last stretch of sightline free of shrubs.

#### Clocks and first use

Use `setPose(clip, value)` after placement. Zero-based frames below use 30 Hz. Elapsed seconds unless marked **share**, in which case clipLength is 1 and value is 0–1. All single actions clamp and all held poses are non-looping. Seek from saved state. The kit never accumulates hold progress.

| Piece and clips | Time and beat |
|---|---|
| Hatch `turn` | Share, once over 3 s of E. Start at 0, ratchet while moving, wheel half and audible reaction at frame 45 if heard, unlocked at 90. Persist the fraction on release, including when looking away. The pale spinner travels 270° so start, half and end all differ. |
| Hatch `open` | Share, once. Wheel stays at its stop. For a listen, go to `hatchSight.listen` (.03, about 11.4 cm at the edge) by frame 6 and hold. On commitment go to 1 over 18 frames. From below skip the ratchet, allow an immediate opening or the same pause to listen. Switch to the outside view as the lid clears. Reverse to close. The two travel times are staging choices. |
| Wicket `closed`, `bent` | 1 s each, hold frame 0. Bent always projects outside, with prints heading out. Leave a route through, slightly right of centre at local X +.3. The gate and flanking fence stay present. |
| Wicket `open` | .6 s once. Set `root.userData.swing` before posing, +1 default for a push from inside to +Z, −1 for a push from outside. Latch that side until closed. Clack at 0, fully clear by 18. Reverse for closing, checking occupancy. |
| Panel `on`, `dead`, `hold` | Hold the 1 s static poses at 0 for up and lit or down and dark. Drive hold by share once over 3 s. Grip level at 45. Cut the alarm hum, clunk, kill the lamp and cross the map at 90. Switch to dead on the same tick. Re-read fixtures when the state changes. |
| Bay `idle` | 2.5 s loop in place. Inhale peaks about 30, rest at 75. Keep machine noise steady here. |
| Dart pair `idle`, `raise` | 3.4 s carry loop, centred at 0. Raise .5 s once from low to idle at 15. Grant the gun and its supply on pickup. |
| Dart pair `fire` | 2 s once. Quiet air pop, debit and launch at 0, kick peaks at 2. Roll tray open by 19. Left hand lifts one dart to the top at 30, lowers to trough at 42, seats at 50, ready again at 60. With the last round select 1/9 **before** firing. Keep that tray empty and skip the refill hand. |
| Dart pair `empty` | 1 s, hold frame 0 until refilled. Go back to 0/8 on refill. |

For the first use only draw `keyRing(ctx, x, y, 'E', share)` at integer **centre** coordinates on the native plate, 29 × 29 pixels. Place beside the wheel, gun or grip within reach, following the projected object. A tap pickup can go straight to full. Persist three independent lesson flags. Use `'M'` with the existing map lesson, once, at [width − 25,24]. Gold runs clockwise from noon. The two glyphs use the folded paper's stroke and dropped edge. Add no label to the room or gate.

#### Hunters and darts

[Five bodies](brochure/rooms/final/holders.png) · [Dart beside death](brochure/rooms/final/sleep.png) · [Large stumble](brochure/rooms/final/stumble.png)

The five observations are unaware, curious, coming, lost and watching the exit. Held, out and den describe a pen, independently. Keep `walk` on the fence and `eat` over a den kill. Use the existing corner call, `turnCall` (2 s once, vowel 11, feet 12), pursuit and `wait` / `circleCall` for the other hunter as in [Night reads](#night-reads). The old `watch` can feint, so the quiet inspection needs its own pose. Use the following on velociraptor, dilophosaurus and apex. All three new observations have fixed roots, +Z towards the sound, last sensed point or closed hatch. Bypass tracking, shadow stride, gait substitution and extra aim on these clips. Keep the usual positional calls and the turn before pursuit.

| Clip | Clock and sound |
|---|---|
| `listen` | 1.4 s once. Head and chuff at 11, settle by 42. Continue the round if no sighting. |
| `sniff` | 2 s loop. Low sweep left and right, extremes 15 and 45. Sniff there, walk to the next search sample, call low on leaving. Use the actual last observation. |
| `guardHatch` | 2.5 s loop. Low on the breast from 0, small shift at 19, back at 75. Place beside the steel, keep the mate outside too. Use the corresponding port picture below. |
| Pack `dartFall` | 4 s once from impact. Continue the approach, first sway at 51, slow from 75, slurred call around 90, fold at 95, stopped at 105, asleep at 120. `dartAdvance(name,t)` returns cumulative metres at scale 1 for a clear run, 21 / 18 m total. Use deltas on the actual path, respect obstructions and keep the rules in charge of attacks. |
| Pack `sleep` | 2.5 s loop, frame 0 matches the fall end. Chin tucked, inhalation around 30, down at 75. Keep for the rule's sleep interval, about 180 s. Suppress eye pairs and the blood effect. Existing pack `death` holds at countdown zero. |
| Large `stumble` | On the third dose move along +Z at 1.5 m/s after the charge. Stegosaurus / triceratops / diplodocus / apex loop 1.764 / 1.716 / 2.82 / 1.98 s. Buckle around 12%, hitch around 57%, frames 6 and 30 / 6 and 29 / 10 and 48 / 7 and 34. Slur at the first buckle. Keep moving for the slow interval, about a minute. |

On hit call `flankDarts(instance, name, count, side)` before pose and material selection. Use the full animal key and 0–3 embedded darts. Capture the first shooter's local X sign, −1 or +1, and keep it through the dose. This sets `root.userData.dartSide` for the sleeping roll, default −1. Pass count 0 to clear on recovery or reassignment. The needles ride the ribs and the exaggerated yellow tails keep a few pixels at 12 m. Rebuild any pack batch on a count change, separating darted members by topology. Use `farShapes().place(..., true)` with these moving bodies. Suppress gaze on a tucked sleeper. No lamp, red wound or eye marker carries sedation.

#### Submission and cost

Collect `worldLights` from posed sources once. Use `interior:true` for the crossing and port. Switch outdoor lamps and rain out completely. The full room takes all sixteen slots including the alarm. Back outside keep the ordinary night print. Allow the individual wicket roots through 56 m and mast roots through 245 m before the usual scenery cull. Keep their kit frustum flags or disable frustum culling on the corresponding batches. The stock retains perspective, tests nearer depth and fades the paint at 43–56 m, mast at 215–245 m. Both have **zero** signal marks and spill lamps. The mast has one physical white diffuser, with a minimum shaft width at distance. Do not flash or double it with a far point. Retain matching day masts on the fixed park picture.

These are added opaque submissions before frustum savings, excluding existing scenery, rain, postprocess and HUD. No texture bytes. Reproduce with `LOOK_COSTS=1 pnpm vitest run src/assets/looks/brochure/rooms.test.ts --silent=false`.

| Contents | Triangles | Draws | Lamp slots |
|---|---:|---:|---:|
| Crossing, 16 walls, three distinct mouths and ladders, live panel, full rack, occupied bay | 8,730 | 35 or 18 batching walls and ladders with `batchCopies` | 16 |
| Same, alarm off | 8,716 | 34 or 17 | 15 |
| Exterior hatch, one wicket including either leaf, one mast | 1,504 + 511 + 284 = 2,299 | 3 + 2 + 1 = 6 | 1 |
| Ladder picture alone, variants 1–4 | 1,779 / 1,781 / 1,788 / 1,760 | 3 | 1 |
| Loaded gun and both hands in place of the previous weapon | 429 + 1,618 = 2,047 | 2 + 4 = 6 | 0 |
| Embedded darts per animal | 56 each | 1 total for 1–3 | 0 |

The crossing costs 1,344 for the floor, 108 per wall, 266 per mouth, 324 per ladder, 406 for the live panel, 1,109 for the rack and 2,373 for the bay including patient. A day mast costs 284 triangles close, 12 for 81 or 82 and two extra stencil triangles in every case. Group survey masts by variant into the existing patches. The earlier 419,600-triangle builder example has room for 28 survey masts at 14 triangles each before its 420,000 ceiling. I measured these additions in isolation. Recheck the full park when its population is known.

### The second screen

[Proof page](../../../look-response.html) · [Two passes](brochure/response/review.md) · [Screen placement](../../../src/lookspage/response/zone.ts) · [Controls](../../../src/lookspage/response/dress.ts) · [Frame costs](brochure/response/final/cost.csv) · [Checks](../../../src/assets/looks/brochure/response.test.ts)

For [09 §7](../../design/09-zones-and-screens.md#7-the-response-screen). Import the files below directly from `src/assets/looks/brochure/response/`. Only `ResponsePiece` was added to the contract, erased at runtime like `IslandPiece`. Keep the kit outside the registry, viewer and barrel. The founding gate and placeable buildings can load with the island. Keep the last pull separate. All times below are seconds. The proof stages the same two raptors at six different sites to check the ground colours. The rules supply real actors, costs, permissions, route points, gates and times.

#### Two pictures

Use [transfer.ts](../../../src/assets/looks/brochure/response/transfer.ts). At the alarm, freeze the builder exactly where it stands. Prepare a second, equally sized picture including the bar and plates. A full-viewport absolutely positioned wrapper containing a still canvas and its inert UI works. Copy a WebGL canvas immediately after drawing if the next render reuses its buffer. No per-frame capture. The proof uses a detached 2D canvas for each still.

```ts
const pair = transferPair(dayStill, responseStill)
overlay.append(pair.root)
pair.seek(Math.min(1, elapsed / transferSeconds), back)
```

Construct once per change. The two arguments are HTMLElements in left-to-right order, even on return. The helper **reparents** both. Give the overlay a positioned, clipped viewport. Keep game input off the pictures, which are decorative. At completion remove the root, restore the live destination and discard the stills. For the way back capture the settled response and **updated** day with the returned animals, settled guests and cash. No replay of the alarm. Use the same 0–1 clock with `back=true`, which reflects time, leaving type upright.

`transferSeconds = 2`. At 0–.3 hold the plan, roll scan lines and lose sharpness. At .3–.8 pull down to 46% inside the dark lip. At .8–1.4 traverse 1.18 picture widths at that scale. Place the castor sound and creak here. At 1.4–2 fill the viewport. The two pools take their amber and cyan from the pictures. Their edges disappear into a flat dark surround. The change in colour survives when neither picture can be read. Keep this flat and centred, with no horizon, extra shape, voice or camera motion. The return uses the same beats in reverse at 0, .6, 1.2, 1.7 and 2.

For another compositor `transferPose(progress, back=false)` returns `size` .46–1, `centre` 0–1 from left centre to right, `y` 0 percent of height, `defocus`, `glass` and `fuzz` 0–1, and `roll` 0–9758 CSS px of repeating interference. Translate pane i horizontally by (i − centre) × 118 × size percent, then scale around its centre. Both panes blur up to 51 local px. Fuzz affects just the builder. `pair.paint(pose, brightness=1)` applies all channels, with brightness .42–1 for the last cut.

#### Above the park

Keep yaw 45°, pitch 30°, the plan stock, sun [−.49,.55,.71] and existing projection. Put CSS `filter: hue-rotate(18deg) saturate(.83) brightness(.98)` (`coolGrade`) on the world canvas only. [Same crop twice](brochure/response/final/grade.jpg). Hue rotation cools greens while keeping guest shirts distinct. Keep the paper inks unfiltered. At 1280 × 800, fit the 360 × 240 m zone with `isoPictureCamera` margin .30, about 2.32 px/m. The 2880 × 1440 map at .16 gives .361 px/m. For the suburban site keep the builder camera, using a comparable half-height for deployment. Project overlays again after pan, zoom and resize. Supply ground metres to the simulation regardless of display size.

[World kit](../../../src/assets/looks/brochure/response/index.ts) · [Crews](../../../src/assets/looks/brochure/response/crews.ts) · [Places](../../../src/assets/looks/brochure/response/places.ts)

`responsePiece(name, variant = {})` returns an `AssetInstance`. Preserve the supplied root scale. Place the centre of its base at local ground, +Z forward, yaw in radians towards +X. Use .24 m lift on the plan for road actors, .34 m on pens, pad height + .1 for parked aircraft. Use one instance per group. No internal travel along the ground. Call `setPose(clip, absoluteClipSeconds)`, wrapping loops at their length and holding or removing one-shots as indicated. Leave static pieces alone. Flags default false. `count` is 2 or 4, default 4. `outfit` is an integer 0–11, default 0. `far` selects simplified buildings above 500 m half-height. `torn` overrides far on the cage. No other variant inputs.

Dimensions are sampled maximum visible X × Y × Z spans in metres at native display scale, including moving equipment, rounded up to .1. They describe the drawing. Use the rules' footprints for picks. Costs are peak source triangles / visible meshes / additional stencil triangles before batching, sampled at 25 points per clip. [Unit sheet](brochure/response/final/units.jpg).

| Name | Metres | Clips and beats | Cost |
|---|---|---|---|
| `keepers` | 23.2 × 10.5 × 60.1 | Two out of the local building. Pole and empty crate on castors. Static `idle` 1, loop `walk`, `carry` or `lead` .92, `dart` .72 once. For occupied returns use the assembly below | 960 / 12 / 936 |
| `truck` | 17.7 × 15.5 × 27.7 | `ride` shows count helmets, `parked` removes them. Both static 1. At the stop switch to parked and start `team` alongside | 964 or 708 / 2 / 12 |
| `team` | 18.9 × 10.5 × 54.3 full, 18.9 × 10.3 × 40.3 half | Same count. Static `idle` 1, `walk` .92 loop, `dart` .72 or `shoot` .54 once facing target | 1136 / 24 / 1136 or 568 / 12 / 568 |
| `helicopter` | 67.2 × 48.9 × 69.4 with attackers | Static `parked` 1. Loop `fly` 1.2 with forward pitch or `hover` 2.4, 42 m above root ±1.8. The open door and short mount face +X. `fall` 1.6 once, wings cross until 1.184, machine rolls and shrinks to .44 by 1.312, drops with elapsed time squared and vanishes at 1.6 | 548 / 4 / 34 |
| `helicopter` with `storm:true` | 41.3 × 16.8 × 58.7 | Grey and still on the pad throughout, use parked and disable its card | 468 / 3 / 34 |
| `guest` | 9.1 × 8.4 × 11.1 | Match outfit. Loop `walk` .92. On Evacuate keep phase, face along the exit route and walk to the edge. `fall` .7 pitches forward, arms spread, display scale 4.5 to 6.6. Hold .7 until picked up | 250–268 / 5 / 32 |
| `van` | 17.7 × 13.4 × 27.7 | Static, white body and broad red roof cross. Drive beside the fallen guest, clear the guest on collection and drive away | 464 / 1 / 12 |
| `tracks` | 15.5 × 6.9 × 38 | Static, replaces an 8 m gate. Two twisted leaves and seven prints along +Z. Keep 31 m clear beyond the exit. Use at the actual gate on a builder pen | 207 / 1 / 0 |
| `gates` | 24 × 8 × 7.3 | Hold `open` or `shut` at 0, length 1. `close` and `reopen` each 1.2 once, 45° at .6 | 396 / 4 / 384 |
| `helipad` | 52 × 3 × 52, far 1.4 high | Static, landing surface 1.38 m high. Keep the gold perimeter clear | 582 or 134 / 1 / 0 |
| `aviary` | 79.4 × 43 × 63.7 | Static, front vestibule on +Z, high perches and bright roof net | 2041 or 837 / 1 / 12 |
| `hatchery` | 60 × 27 × 40 | Static. Warm lamp strip and three eggs high enough to read above the low roof | 708 or 300 / 1 / 12 |
| `aviary` with `torn:true` | 37.4 × 20.1 × 28.8 | Static, ground stock, built-in .47 scale. Hang the two ripped bays on +Z. Proof at [1.5,1.65,2] looking at [0,10,11] with ordinary illumination | 3192 / 1 / 0 |

Order a walk from the room or station along the actual route. A stride takes .92, with opposite strides .46 apart, phases offset within each team. Each firing sequence staggers members by .055 × zero-based index. Recoil .10–.28, cyan dart .10–.40 out to 34.5 m or yellow flash .10–.22. These are short local effects. The game owns aim, hits, ammunition and the delay to sleep. No directional reaction mark. In the proof the truck stops first, Sorrel turns, the team fires at 17, she falls by 21, and the van approaches the guest.

Use `openPen(species, terrain, coat?)` instead of the close island pen while open. Same transform as the pen it replaces. It keeps its rail, arcade and ground. It includes `tracks` once. The grass raptor example measures 72.4 × 11.8 × 102.5, 9237 / 5 / 474. Use any of the seven `SpeciesId` values and the five island terrains. Use the individual's coat string or null, with the same six tins and fallback as `islandPiece`. For the wide island use the existing far pen with a head above it. At the original .42 island slot scale the prints are tiny. For this exercise I laid out a larger .88 home pen with clear approaches and used full-size loose animals. Keep the original pen position and size consistent on both screens. Reserve space before enlarging any pen.

For the running raptors use the close `islandPiece('animal', {species,coat})` in profile. Seek their existing `death` pose from .84 down to 0 as they fold. Hold at .09 for sleep with the coloured crescent plate, 0 with the grey crossed plate for a confirmed kill. A slowed large animal stays upright. At pickup replace both keepers and resident with one `homeward(species, 'carry' | 'lead', coat?)`. Set the matching clip on its .92 s loop. The sleeping runner is fitted once into the crate on the 4.36 m deck. A slowed animal follows the slack line behind the pair at .74 of its usual display size. The loaded raptor measures 23.2 × 10.5 × 45.4 and costs 3160 / 19 / 1872. The led triceratops measures 23.2 × 16 × 66.2 and costs 2410 / 19 / 1448. Release the assembly at the gate, restore the resident once inside and walk the empty pair back to the building.

Keep the game clock and poses on the original instances. Use `batchCopies` for repeated items with identical geometry and visibility. Include species, coat, count, variants and pose visibility in the key. Use `person.guest` for the guest copies. After posing call `batch.update()` then the moving `shadowPass.update()`. Direct roots are simpler for one-off effects such as the staggered darts, flash and fall. Rebuild any dependent batch and stencil on visibility changes. Dispose the batch, stencil and sources on replacement. Keep the shared stock.

#### Paper and input

[Paper](../../../src/assets/looks/brochure/response/paper.ts) · [Both settings](brochure/response/final/controls.jpg) · [Three orders](brochure/response/final/orders.jpg) · [Outcomes](brochure/response/final/targets.jpg)

All calls return decorative inline SVG strings except the input helper. Give the SVG its entire slot. Put text in the game's own labelled controls as text nodes. The [layout sample](../../../src/lookspage/response/dress.ts) supplies CSS pixels and ink. Proof panel at (22,664), 1236 × 124, navy, 22 px corners. At the blow use y=652 to leave movement room.

* At (14 + 202i,15) put `unitCard(unit,count=4,down=false,disabled=false)` at 196 × 68. The order is `keepers`, `station`, `helicopter`. Overlay Keepers, Station or Helicopter, bold 19 at x=72 in 118 × 65, 4 px lower while held. Each `unitPicture(unit,count)` alone is 72 × 56. For an unavailable unit use the grey card, grey type and disable dragging. A cut station with two has two helmets. A shut one cannot receive an order.
* At (649,15) put `switchPlate('stun'|'lethal')` at 246 × 68. Start on Stun. Overlay both 19 px labels in 100 × 64 slots at x=20 and 124. Selected Stun is dark on mint, selected Lethal white on red. The grip moves sides. Capture a dedicated pointer. Pass local down and up points to `switchRelease(mode,start,end)` in these unscaled pixels. The grip half must be the origin and the far detent the release, at least 64 px apart. A tap, a cancelled drag or a unit dropped here leaves the setting alone. For keyboard use an explicit left or right choice while focused. Sample the mode on the next unit drag.
* At (950,15) put `evacuation(pressed=false)` at 248 × 68 with Evacuate at x=62 in 142 × 65, bold 22. One press. Drop the text 5 px and change to white while latched. Keep 330 × 34 clear at (906,84) for the owner's nine words on two lines at 15 px from 12 s of the break only. On the ordinary screen leave that space empty. The proof adds the all-clear choice and its line only at the 45 s cue.
* `orders(width,height,list)` fills the viewport. Pass positive CSS dimensions and up to three `{unit,from:{x,y},to:{x,y}}` projected points, one order per active unit. Draw below the plates, pointer events off. Use the moving origin and the actual ground drop or animal edge. Update only as the projected points change. Lines under 12 px disappear. Fixed opposing bends, three matching trims, a pale outer stroke at crossings and a terminal arrow separate the routes. Clear on arrival or cancellation.
* `plate(width,state)` is 74–224 × 38, width clamped. Use `loose`, `asleep` or `dead`. Centre the tip over the animal, 32 px above its projected feet for a running raptor, 22 px for a sleeper, 35 px over the trolley. Use the projected top for larger animals. Leave a 21 px left inset and 5 right. Fit the player's name or fallback kind in 16 px bold, preserve the full accessible value, and raise colliding plates. Keep the crescent with the sleeping animal while carried. Lose the plates when home, and on the whole-island pull at 6 s. There use one `penHead(species, coat?)`, 44 × 51, per breaking pen, lower tip at the pen. Keep each new mark with its pen as the view moves. No general legend or summary.

#### Main road and last pull

[Day](brochure/response/final/road.jpg) · [Zone](brochure/response/final/gates.jpg) · [Island](brochure/response/final/survey.jpg) · [30 m](brochure/response/final/far.jpg) · [8 m](brochure/response/final/near.jpg)

Place the main gates at founding at the intersection of the town road and perimeter. +Z points back into the park. For the east road in the proof that means local (180,0) at yaw −π/2. Use scale 1 on the builder, 1.76 on the zone road, 3.8 on the map so the lintel survives. The display scale does not alter the barrier. Leave 5.6 local metres townward for the leaves. Reserve a 154 × 32 paper slip beside the projection for Main gates shut once closed. Remove it on reopening. On the sample close at 5, reopen at 143, then rise the signed cost from the zone to cash over the island's 1.4 s price beat before the return. Draw the cost once. At the break close once on the press or at 40 if still open.

This is the **same crossing** as [the checkpoint](#the-checkpoint-and-the-fixed-map). Keep `gate.containment` variant 0, native 24 × 8 × 4, on the ground, including its open and closed static clips. Its steel slides into the piers. The plan cut hinges through 90° so the player sees motion at a distance. It shares the twin braces, stripe, lintel and piers. Change collision with game state, independently of the drawing.

Apply `pictureShake(t - 40)` from transfer.ts as the CSS transform of the entire clipped picture including paper. The .6 s kick damps quadratically with up to 1.25% horizontal and 1.6% vertical movement and 3.5% overscan. Outside the clip it returns `none`. Keep orders live.

Only at 60 freeze the island views and load [last.ts](../../../src/assets/looks/brochure/response/last.ts). Follow [the example](../../../src/lookspage/response/main.ts) and [ground rendering](../../../src/lookspage/response/world.ts). Use `p = lastPose(progress)`, progress 0–1 over `lastSeconds = 1.693`. Put the wall canvas first inside a fresh pair root, absolute inset 0, full size. Apply `pair.paint(p.pair,p.dim)`. Set canvas opacity from `p.opacity` 0–1 and CSS blur from `p.blur` 18–0 px. The pull starts like the return. At .60 it keeps going past the inward turn, settling between the pictures. The pair finishes at .318 scale, centre .5, 41% below centre. Wall fades in .75–1.08, focus .77–1.18. No wall in either ordinary move.

Use one `lastWall(aspect = 1.6)` with positive viewport ratio. Add its root at identity to an isolated scene with the stock atmosphere and its returned lamps. Use its camera, the normal 180-row print and `setPose('pull', progress * lastSeconds)`. The assembly spans 16 × 8.2 × 17.6 m in opening coordinates. At 1.30 the shutter gives, fragments tumble, and the three hooks sweep through. At **61.693 s** hand to [opening scene-tear](brochure/opening/scene-tear.png), opening elapsed **1.393 s**, sweep .3275. Continue the existing cubic reach and claw animation from that point. Skip the already shown blow and intact wall. The proof aims .234 m higher at the wall to separate the tips from the bezels. Let the live camera take over at the cut. Remove both stills, the extra scene and its instance. The proof ends before the opening brings anyone into view.

#### Response cost

A settled starter comparison with the same gate, two residents and sixteen guests is [167,755 triangles / 82 calls](brochure/response/final/baseline.jpg). The [zoo rescue](brochure/response/final/zoo-21.jpg) is **171,808 / 110**, adding **4,053 / 28**. The loaded return peaks at 115 calls, 33 above baseline. The heaviest zone is 172,176 triangles. The staged island with 21 occupied zones is 272,742 / 104, including the gates. Both clear 420,000 / 313. These figures include the shared day stencil. The last wall reaches 5,615 / 25 before the print pass. No extra stock texture or world light. For the crossing the two prepared pictures need no further WebGL submission. Two 1280 × 800 RGBA8 snapshots take 7.81 MiB before browser layers, filters and UI. CSS/SVG paint and input latency need checking on the live screen. Run `RESPONSE_MEASURE=1 pnpm vitest run src/assets/looks/brochure/response.test.ts --silent=false` to repeat piece measurements.

### The post and the struggle

[Both passes and review](brochure/post-scene/review.md) · [Photographs and playback](../../../look-post-scene.html) · [Staging from the eye](../../../src/lookspage/post-scene/photo.ts) · [Projection and lesson](../../../src/lookspage/post-scene/paper.ts) · [Checks](../../../src/assets/looks/brochure/post-scene.test.ts)

These additions take precedence for a held `meet` and for the map night's post, shelter, paper and island gates. Five new clip names, no new assets. The photographs stage the requested clocks. At `4c75190b` the game has the three-second pickup clock and no `Hit.seenAt` handoff in `playSave`. The actors and look lanes own that integration.

#### Actors · when the guard is first seen

Use `person.detail` variant **12 + roster index** (0–5) with the same hunter, ground mark, yaw, mirror, scale and stain throughout. The first three rows work on both `animal.velociraptor` and `animal.dilophosaurus`. The last pairs with `animal.apex`. Use only on these paired saves. Leave `stageStun`, thrown or trampled men and their recovery clocks alone.

| Original clip into and out of contact | Both rigs while held | Meet / down in seconds from shot | Original frames from hit at 30 Hz |
|---|---|---|---|
| `saveSide` | `struggleSide` | 1.06 / 2.25 | 46.8 / 82.5 |
| `saveShoulder` | `struggleShoulder` | .92 / 2.10 | 42.6 / 78 |
| `saveAhead` | `struggleAhead` | 1.62 / 2.85 | 63.6 / 100.5 |
| `saveApex` | `struggleApex` | 1.36 / 2.65 | 55.8 / 94.5 |

All four loop for **1.20 s with zero root motion**. Zero-based frames **0 and 36** are the original meet pose. The jaw sets at 4. Knees give at 5 and 22, the free arm pushes at 10 and 27, the man heaves at 13 and 30. The second effort is weaker. The tail follows the twist. Nobody steps toward the witness. Keep sight tracking and gaze marks off the pair. Keep `farShapes().place(..., true)` on the hunter so the 9 m material still reads.

* `stageSave` takes seconds from the **shot**. From a hit clock subtract `GUARD_SCENE.windUp` (.50 s) once. At `saveBeats[clip].meet` stop this clock only if unseen. Preserve the lifted feet and the mirrored roots. Keep the stain hidden. The loop has no shot or audio trigger.
* For a single pose call per actor set **both** `root.userData.struggleSeconds` to elapsed seconds held, ≥0, before the ordinary `stageSave(..., clip, mark, yaw, meet, mirror, stain)`. It wraps internally. Absent or zero gives the original pose. The field drives both bodies, limbs, gun, head, jaw and tail. For a clip player the equivalent is to stage the meet once, then `setPose(loopName, elapsedHeldSeconds)` on each rig at those roots. Use one method.
* On the first sight of the man latch elapsed held time on **both** roots. Immediately play the same save at `meet + secondsSinceSeen`. Keep the latched fields unchanged for .15 s (4½ frames) while the kit eases the remaining effort into the fall. Clear them after that, on reuse or on seeking before contact. Reconstruct from the same held interval on restore. A visible meet needs no fields. Keep the original down, stain and any rise cues on resumed scene time.

#### Actors · from the door to the map

Play `fp.hands` **4** at identity under the eye on `approach`, **2.00 s once, zero root motion**, before the existing three seconds of `CHECKPOINT`. The eye owns the roughly 4 m walk and half turn. The hands are empty. Leave the pistol on the shelf and map on its pins at the [pickup roots](#one-eye-through-both-pickups). Alternate wrists around frames 4, 18, 32 and a fading 46. Begin to crouch around 41. Open the grip below the frame at 46, clear the left cuff by 53 and finish the right reach at **60**, exactly `takePistol(0)`. Finish the eye at [.26, .845, 1.38] relative to the booth with zero local yaw and pitch.

From the start of the walk, run `takePistol` from 2 to 3.50 s (issue at 2.50, clip frame 15) then `takeMap` to 5 s (grip at 4.10, frame 18). Reparent each prop once, resetting its eye transform. The pistol and hand already play `lower` within `takeMap` at 3.73–4.03 s. Alternatively seek `lower` on both directly for those .30 s, once, frames 0–9, as in the strip. Retire them when clear. These eye clips have no root travel. Reveal ink from 4.68 and hand the paper to `idle(.50)` at 5. Keep the two grant offsets relative to the pickup clock if the approach already runs during the opening.

#### Look · map night

* **Shelter.** Pass `mapShelter` (**1025**) from the [kit](../../../src/assets/looks/brochure/index.ts) as the breach `building.strongpoint` variant whenever `way` selects the map night, including on restore. It encodes the leading 1 and zero place digits above the 1024 bias, outside the legacy lamp masks. This also skips the old `doorLamps` overlay. Keep the +Z entrance, `closed` or `open`, frontage hooks and reach. One helicopter identifies the airfield at either distance. No jamb plate or sockets. Zero remains the two-lamp fallback for other nights.
* **Pencil.** In `mapFace.ts` keep the bearing under the rings. Pass the actual radius and angle to the kit. It now sizes its own minimum opening. Include bounded ring progress in `pencilKey` so the face redraws only until the stroke finishes. See [pressure, progress and units](#pencil-on-the-day-picture).
* **Lesson.** Replace the drawings in `lesson.ts` with `pencilMargin('circle', size)` and `pencilMargin('fan', size)`, wordless inline SVG. For the held pose use **22 × 22** at top left **(80,50)** and **(218,50)** on the 320 × 180 print. In the HUD scale size and offsets by client height / 180, with X measured from screen centre at −80 and +58. They sit on the top edge, clear of the park below row 72. Keep the existing two labels between them and the owner's line above. The sheet carries no type.
* **Pens.** Pass `islandNight('pen', {species, pen: state, job, gate})` or `pen(species, state, job, gate)` and use `gateOf(species, gate)` for the matching local [X,0,h]. Transform the level gap into pen space first. `gate` is its X in metres along the +Z front, increasing toward +X. For half-side h = 36, 48 or 60 use **−h + 4 + 8k**, integer k from 0 to h/4 − 1. Omit for 0, −4, 0 respectively. Off-bay values throw beyond rotation round-off (absolute error must be below 0.000001 m). The wire gap, hinges, break, tracks and lights follow. The job sits 5.71 m left of the gate, flipped right if outside. The deck centre is at X + 18, Z = h + 5, yaw π. Use X − 18 when its 7.95 m half-width would run off the front. Rotate the assembly with the pen. Keep collision and passage in the level.

#### Added cost

Over `4c75190b`, the guard and hunters (`save`, `staff`, `runners`, `animal.apex`) add **3,214 source bytes / 1,055 gzip**, `fp.hands` **1,120 / 346**. Distant wet cloth in `press` adds **576 / 191**. Far animal geometry and code are unchanged. Together these five rig files and the press add **4,910 / 1,598**. All changed runtime files including contract, pencil, variants and exports add **7,607 / 2,729**. For each group concatenate in path order before subtracting sizes, Python gzip level 9 with mtime 0. No stored tracks, new rig geometry, texture bytes, lamps or higher rig draw maxima. Two visible walking hands can use 1,618 triangles in four calls against 809 in two for one. The closed map shelter saves 28 triangles near, 26 open. Distant cost is unchanged. [Full frame counts](brochure/post-scene/review.md) include scenery and print.

### The checkpoint and the fixed map

[Both prints and review](brochure/checkpoint/review.md) · [Proof page](../../../look-checkpoint.html) · [Frame costs](brochure/checkpoint/costs.csv) · [Kit exports](../../../src/assets/looks/brochure/index.ts) · [Posed examples](../../../src/lookspage/checkpoint/photo.ts)

Use this section for **R173–175, `way=map`**. Keep the live night on its current assets and timing. The new night starts with automatic issue. Leave out the old door rifle, loose pickups, objective lights, floating targets, route, arrow, job counter and incoming helicopter. Keep the world running, including sound and the directional hurt or animal warning, while the player reads. The four new asset names and the three added clip names are in [the catalogue](../../../src/contract/asset-names.ts).

#### Placement and ownership

Metres, width × height × depth, scale 1, Y up. All world pivots are base centres. Rotate the offsets, eye path and heading together with the parent. Attach eye pivots at identity under the camera, looking along −Z, with no extra drop, arming lift or map offset. Use the normal held depth pass there. World props use ordinary depth.

| Asset | Size | Where to put it |
|---|---|---|
| `fp.pistol` | .08 × .23 × .35 | Eye. 0 normally. Use 1 from the last shot until replenished to keep the slide open. |
| `fp.hands` | .80 × .40 × 1.15 | Eye. 4 pistol, 6 hurt pistol. Match gun clip and time. The free left hand can still work a lever. For a hit apply `flinchHeld` to their **common parent**. |
| `fp.map` | .56 × .40 × .70 | Eye. Use **1** throughout this night. The two grips are part of the sheet. Fit the live material to `face` even on the wall. |
| `station.checkpoint` | 4.8 × 4.6 × 3.1 | Fixed, no clip. Place automatically at each tunnel door's base centre + [4, 0, 1.5], aligned with its +Z exit. The offset keeps the doorway usable. Leave the counter approach clear. Include the shield roof on paper. |
| `vehicle.helicopter-wreck` | 14 × 5.6 × 14 each | Fixed, night only, includes the pad and fallen tail. Nose +Z. On a level apron facing the arriving player along +Z, place 0 rolled at [−7.5, 0, 0] yaw +1.09 and 1 nose down at [7.5, 0, 0] yaw −1.19 radians. Reserve 29 × 14 m for the pair. |
| `gate.containment` | 24 × 8 × 4 | Centre across the road with +Z into the park. Join the perimeter at local X ±12. At the south exit rotate by π. The proof puts the pedestrian `gate.site` 59.5 m inboard. Keep a clear through road. |

The guard lamp, lettering and badge make a single landmark even when the counter disappears. Take the one `staffed` fixture [0, 2.68, 1.24, 4] via `worldLights` once. Keep the normal nearest 16 including brief events. The wrecks share the [original fuselage sections](../../../src/assets/looks/brochure/airframe.ts). Put their opposite lists, torn booms and grounded blades broadside to the approach. No flight hooks, flame, rescue lights or marks on the day picture. Keep a clear **day** view of the airfield and road on the held map.

The barrier has two static clips, `closed` and `open`, 1 s each, no loop. Select and hold frame 0, including on restore. Default closed on foot. Block the full width up to the perimeter until the all-clear. Change collision and pose together. Each leaf withdraws 5.5 m and leaves 10.5 m across by 6.3 m high through the centre. The one park-side glass goes from a wide amber bar to a small turquoise square. Amber repeats the caution bands, turquoise reads as clear, and the change in shape survives poor colour vision. Red stays with danger. No extra pool. Use open by day and on the pristine paper. Rebuild the day stencil when the state changes. Use variant 0 for both structures up close and at night, **81** in the builder at half-height ≥135 m and for the small printed park.

#### One eye through both pickups

The counter contains a shelf and cradle and a bare pinboard. Before the scene, parent **just** the pistol at `takePistol(0)` and the unmarked map at `takeMap(0)` to the booth. Set their roots respectively to `checkpointEye('takePistol', 0)` = [.26, .845, 1.38] and `checkpointEye('takeMap', 0)` = [−.34, 1.65, 1.45]. No separate prop copies. Walk out, turn back towards the counter and crouch to that first eye, local yaw and pitch zero. Ease the player's camera into place before starting the clock. Keep the same camera. Apply the kit's `checkpointEye(clip, seconds)` to that eye throughout. It backs off the shelf and rises only once the gun clears. The second eye equals the first clip's end.

Use absolute seconds, clamp one-shots, zero-based frames at 30 Hz below. Reparent at the start of each clip with the held root reset to identity. Apply the map material before pressing the held group. The actions seek both ways. Save the two grants and scene time so a restore never grants the same item twice.

| Clip | Seconds and repeat | Beat and handoff |
|---|---|---|
| `takePistol` | 1.50 once | Pistol and hands together. Leave the paper on the wall. The fingers close at **15** (.50 s, `pistolGrip`), issue seven rounds. The hand draws back by 25. At **45** both match `idle(0)`. |
| `takeMap` | 1.50 once | Run hands, pistol and paper together. The pistol starts at idle, drops from .23 to .53 s, frames 7–16. Left thumb takes the fold at **18** (.60 s, `paperGrip`), grant map. Right hand joins at 1.05 s, between 31 and 32. Show the two rings and tight bearing from 1.18 s. Frame **45** hands off to map `idle(.50)`, pistol and its hand down. Show the owner's R175 lesson once. |
| Pistol `idle`, `walk`, `run` | 3.40, 1.08, .66 loop | Carry starts at frame 0 and returns there every cycle. Use elapsed gait time. No discrete event. |
| `aim` | 1.70 held | Raised on frame 0. Hold until discharge or release to carry. |
| `fire` | .37 once | Spend a round at **0**. Explicitly draw time zero for exactly one displayed frame, then seek positive elapsed time. Flash and eye spill are built in. Skip `fx.muzzle` and duplicate brief light. The slide is 66 mm back, runs forward from .055 to .135 s, and the gun settles to aim by .32 s. Variant 1 keeps the slide back. Hand off to `aim` or `empty` after .37 s. |
| `empty` | 1 held | Frame 0 rolls the open chamber into view. Keep until replenished or lowered. Return to 0 variant and ordinary carry on refill. |
| `lower` | .30 once | Both pistol and hand, from idle to clear at **9**. On subsequent opens start paper immediately and play `lower(clamp(t − .10, 0, .30))` in parallel. Retire the pair after .40 s. |
| Paper `idle` | 3, no loop | Lift 0–.50 s then hold at frame **15**. The left thumb leads until the right hand is free. On close remove paper and resume the weapon immediately. |

While raised, hide brass, disable fire and running, allow walking. Use `brassPlaces(7)` and `pistolRound(ctx, x, y, i < rounds)` at each integer top left on the ordinary plate when down. Four short brass rounds then three, hollow cases for spent seats, 5 × 13 print pixels each. On new or changed objectives only, draw `foldedMap(ctx, width − 42, 5)` at native print size. This is a 37 × 20 leaflet and M key. Clear on opening. No count, bearing or destination in the prompt.

#### Pencil on the day picture

Use `parkPicture` with the builder's fixed projection. Omit night damage, bodies, animals and loose equipment. Preserve the unlit sRGB face, rounded crop edges, 512 × 325 layout and unsmoothed copy to the 192 × 122 nearest-filtered sheet. On each dirty redraw copy clean paper first, then draw directly on **that sheet** before upload. Keep the crop fixed as the player turns. Use the same crop for placement and ink. Given source origin `sx,sy` and size `cw,ch` in picture pixels, use a function of **world metres** as in the [proof](../../../src/lookspage/checkpoint/photo.ts).

```ts
const at: Projection = (x, z) => {
  const {u, v} = picture.toPicture(x, z)
  return [
    (12 + (u * 976 - sx) * 488 / cw) * 192 / 512,
    (12 + (v * 602 - sy) * 301 / ch) * 122 / 325,
  ]
}
pencilBearing(ctx, at, { x, z, yaw, radius, halfAngle })
const drawn = Math.min(1, ring.since / .55)
pencilPlace(ctx, ...at(placeX, placeZ), ring.crossed ? 'done' : 'go', 16, drawn)
if (showRacks) pencilPlace(ctx, ...at(rackX, rackZ), 'ammo', 21)
```

`go` and `done` use a 16 px nominal mark centred on the place. Leave 10 px to a fold, 11 for the paired cartridges. Start with two rings around the airfield and the road gate. At either reveal, ring all jobs at once and cross each off individually. Show actual racks only on request. Check overlaps on dense parks at layout time. The symbols carry no route or sorting.

Supply **estimates** in XZ and radians (zero along −Z, forward = [−sin yaw, −cos yaw]). Use the seeded estimates from the game throughout. Multiply site coordinates and map.circle.radius by metres per cell, and convert night.fan.halfAngle from radians to degrees. Keep the raw ground radius for pressure. The rules own settling (5 s under a lamp, 10 s in the dark), sign fixes and drift. The starting pairs in 08 are 60/90, 12/30 walking and 3/8 standing.

`pencilBearing(ctx, at, {x,z,yaw,radius,halfAngle,sure?})` clamps optional `sure` to 0–1. It defaults to `1 − max((radius − 3)/57, (halfAngle − 8)/82)` clamped to the same range. The less certain estimate controls pressure. If the view still enlarges the radius, pass explicit pressure from the original estimates and include it in `pencilKey`. Two faint broken strokes give way to one firm line. Both fan sides stop about 3.4 sheet pixels short of the rim. No fill, centre dot or heading spoke. The arc extends 26 more sheet pixels at horizontal ground scale. The displayed circle has at least 4 px radius on each sheet axis so the paper shows through. At that scale the opening is qualitative. [bearingLines](../../../src/assets/looks/brochure/pencil.ts) returns the raw projection.

`pencilPlace(ctx, x, y, mark, size = 16, drawn = 1)` clamps progress to 0–1. Zero leaves the paper untouched. `go` traces a full lap with a short overrun, `done` two crossing strokes and `ammo` appears whole. I used .55 s per mark to make the stroke legible in one glance. For a new cross over an existing ring, draw the complete ring first until the cross finishes. Use the same clamped progress in the ring's cache entry alongside `crossed`.

**Cost.** The matching rifle frame uses 6,453 triangles in 24 calls. The pistol at rest uses 5,398 in 22, firing 5,422 in 23. The held map uses 4,435 in 20 on that same walk. Gun alone 626 in two, flash adds 24 in one. One pistol hand up to 809 in two. The two paper grips share the border draw, so paper remains 472 in two. Pencil, prompt and brass add no WebGL calls or texture storage. The desk adds one steady spill and the shot one transient. At 135 m and beyond the two structures together add at most 310 triangles including stencil, two opaque calls into existing patches. See [component counts](#measured-limits) and [the full ledger](brochure/checkpoint/costs.csv).

### The zoo and the move

[Proof](../../../look-zoo.html) · [Two passes and costs](brochure/zoo/review.md) · [Builder example](../../../src/lookspage/zoo/photo.ts) · [Print layout](../../../src/lookspage/zoo/paper.ts) · [Checks](../../../src/assets/looks/brochure/zoo.test.ts)

For the suburban day use the [owner's sequence](../../owner-notes.md#zoo-then-island-2026-12-19) in place of the old scene banners and coast. The game chooses eligibility, purchases, income and event times. The examples stage all marks together so they can be compared. Import the world helpers from [brochure/index.ts](../../../src/assets/looks/brochure/index.ts). Sizes below are local width × height × depth in metres. Each new world piece uses the **base** pivot at the footprint centre, null length, no tint and an invisible pivot in breach. No extra lights, texture uploads, tile IDs or collision.

#### Viewing spots

Keep `platform.viewing` variant 0, 15.9 × 7.94 × 4.85, clip null, until the player upgrades. Then **replace** that entity with `platform.tower`, 15.9 × 18 × 4.85 maximum. Keep the viewing spot key, walk cell centre, Y 0.04, scale 1.46 and yaw of the platform from `penEnds` (+Z towards the view). The lift bays leave the walk through the middle open. Leave `platform.deck` for feeding. Omit `prop.sign.scene` here, including while the view is filling.

Use [`towerVariant(mark, tier, shared = false)`](../../../src/assets/looks/brochure/tower.ts). One assigned mark per tower, one tower per qualifying pack of three. The same ruler appears on both size marks so the larger print clears its top tick. A colossal animal qualifies as large too. There is no small mark. Use `towerMarks` in this order and name the mark in inspection, especially the two periods.

| Mark | Roof enamel | Three | Five | Three earning less | Five earning less |
|---|---|---:|---:|---:|---:|
| `hunter` | Peach, fangs | 0 | 6 | 12 | 18 |
| `grazer` | Lime, leaf | 1 | 7 | 13 | 19 |
| `large` | Cyan, short print | 2 | 8 | 14 | 20 |
| `colossal` | Violet, tall print | 3 | 9 | 15 | 21 |
| `jurassic` | Gold, ammonite | 4 | 10 | 16 | 22 |
| `cretaceous` | Pink, flower | 5 | 11 | 17 | 23 |

Tier 3 has a red canopy and a round badge. Tier 5 adds a second gallery, gold canopy, ribbons and a five-point crown. Show it once the player accepts the five-of-a-kind upgrade. Set `shared` on each tower whose bonus is reduced, clearing it when full earnings return. In the owner's example two essential animals in common out of three leave each with three quarters of its bonus. The little dollar coin and falling arrow indicate lower takings without suggesting danger or promising a fixed percentage.

**Mounts.** Give both `platform.tower` and `prop.sign.sale` the clip `idle` at time 0. Keep individual moving roots so cloning or batching cannot lose their draw hooks. In `topDownScene.ts` add both names to the existing gate and scene filter. After placement call `spaceSigns(roots, halfHeight(step), canvas.clientHeight)` with all signs together, including after a change of membership, variant, zoom, canvas size or restore. Pass the tower root once. The helper finds the roof badge, turns its face to the camera and extends its mounting foot to clear other signs. The body stays fixed and uses the normal shadow pass. Pick the underlying spot or plot.

#### Day strip and plots

Import [ui/zoo.ts](../../../src/assets/looks/brochure/ui/zoo.ts) directly. The inline SVG strings here and below use a top-left origin and a viewBox. Set the SVG to block, filling its slot, and label the enclosing control or value for accessibility. **`threatMeter(value)`** takes a reading from 0 to 1, clamped. Centre a 150 × 56 px slot vertically beside the right end of the 586 × 52 strip (24 px gap in the proof). Minimum 75 × 28. Change only on a new reading. The fanged shield, enamel scale and end stops stay fixed. No time input, alarm, pulse, urgency state or link to the month counter.

For each of the two plots call [`salePieces(i, j, w, d, state)`](../../../src/assets/looks/brochure/parcels.ts). Use the zero-based north-west corner in the full survey, width 3–6 cells, depth 1–63 cells equal to the site's depth. Both pieces use X = 24i + 12w, Z = 24j + 12d, yaw 0 and scale 1. Keep `ground.park` underneath. Exclude the locked rectangle from terrain, scatter, ordinary picks and building. Offer the whole field as one target with the **`saleIcon`** string at 36 × 36 px on the buy control. The old `prop.plot` and `icons.plot` belong to the mammoth.

| State | What to lay |
|---|---|
| `field` | `ground.field` alone at Y 0, clip null. A single mesh repeats hay over 24 m cells with one hedge and wire perimeter. Size 24w × 2.6 × 24d, maximum 144 × 2.6 × 1512. `fieldVariant(w,d)` gives 4d + w − 3. Catalogue variants 0–3 default to depth 8. |
| `sale` | Keep the field and add `prop.sign.sale` variant 0, 10 × 7 × 0.7, Y 0.07. Red SALE board on a white post. |
| `bought` | Clear the field and show just board variant 1, green with a gold slash, in the same place for the purchase confirmation. Omit both pieces when play resumes so the newly usable ground is clear. |

#### Beyond the fence

In the zoo's `dayPlanner` replace the automatic `ground.coast` from `wayIn` with **one** `suburbPiece(width, depth, gate)` for `ground.suburb`. Keep both gate aprons, the join to the hall and one copy of `arrivalPieces` including the loop and drive. The shelter sits beside it. Use the **full** width including both plots throughout play so the houses stay put when land changes hands. Width 2–63 and depth 1–63 in cells. Gate is the west column of the two-cell south entrance, `Math.round(hall.at.x / 24) - 1`, in 0…width−2. The variant packs `(width << 12) | (depth << 6) | (gate + 1)`. Catalogue variant 0 is a centred 12 × 8 example.

Place at (12 × width, 0, 12 × depth), yaw 0, scale 1, clip null, size 4096 × 12 × 4096. The centre is open over the entire survey. Keep picks, building and terrain inside that survey. Reuse the static mesh with its printed contact shadows. Muted roofs and gardens separate the street from playable land. The highest point is the tank at 11.96 m, below the visitor centre. Only the tower bodies cast among the four new pieces.

#### The letters

**Keep the move closed until the owner opens it.** The existing eager registry glob loads definitions from `assets/*.ts` and the asset viewer can list those four world names. It builds geometry on request. Keep the letter prints out of that glob, the kit barrel, current cards, tooltips, icon tables and preload lists. Vite builds every `look-*.html` as a separate entry. Keep this proof unlinked from the game. The production game dependency graph currently reaches neither the proof nor either new UI module.

Once authorised, dynamically import [ui/move.ts](../../../src/assets/looks/brochure/ui/move.ts) **when the first letter arrives**. Use `movePicture(key, elapsedMonths = 0)` for one 216 × 136 px illustration at a time. On 352 × 174 stationery its upper left is (96,17), with the existing 62 px seal at (13,9). Use a separate area for the builder's wording. The senders on the proof are colour samples. Keep future pictures and names out of the DOM.

| Key | Picture and cue |
|---|---|
| `first` | Number one on a globe, trophy and laurels for the world ranking |
| `shut` | Chained gates and padlock for the unnamed rival's closure |
| `notice` | Stamped order and the live twelve-month calendar at (76,17) within the print |
| `lobby` | Two representatives at the ministry. Put the matching `lobbyIcon` briefcase and coin at 36 × 36 px beside the payment action |
| `lease` | Distant palm on a sea chart with ribbon and seal, only on receipt of the lease |
| `resort` | Hotel across the water for the assistant's last line |

For the persistent timer use `calendar(elapsedMonths)` at 132 × 108 px beside the shutdown date. Say **months** in the accompanying words. Both forms floor whole months elapsed since notice and clamp to 0–12. On receipt all squares are clear and 1 is gold. After k months the first k are struck and the next is gold. At 12 all are struck. Redraw on the month boundary and on restore. Paying lobbyists changes when the move becomes available behind the scenes. Keep the public year intact so the calendar gives nothing away.

#### Day cost

At 1280 × 800 and 273 m half-height the [matched five-pen frames](brochure/zoo/final.csv) go from **154,689 triangles in 142 calls** with eight plain platforms to **171,554 in 154** with seven upgraded, both fields on offer and the suburb. The suburb alone adds **23,140 in one call** on this 26 × 16 survey. Both bought with the two crossed boards visible costs **165,494 in 152**. All omit the stock coast. Keep distant wire, joined ways and both stencil passes. These figures apply to the photographed zoo. Recheck the full site when its population is set against the [limits](#measured-limits) of 420,000 triangles and 313 calls.

### The island

[Month 0](brochure/island/arrival-final.png) · [Twelve zones](brochure/island/settled-final.png) · [Compare the prints](../../../look-island.html) · [Review](brochure/island/review.md) · [Kit](../../../src/assets/looks/brochure/island/index.ts) · [Camera and batches](../../../src/lookspage/island/scene.ts) · [Placement](../../../src/lookspage/island/photo.ts) · [Paper](../../../src/lookspage/island/paper.ts) · [Checks](../../../src/assets/looks/brochure/island.test.ts)

This is the leased island by day, following [the owner's sequence](../../owner-notes.md#zoo-then-island-2026-12-19). For the earlier ground proofs and `landForms` see [the earlier site coast](#the-earlier-site-coast). The art branch predates the rules files. I checked the names and layouts against the rules lane's `src/core/island/{state,map,herd,rating}.ts` and `src/core/data/island.ts`. The photographs use a fixed copy of the terrain letters from `islandGround(2)`, landing 33, town 23. Occupants, numbers, sample letter, prices, seals and building positions are staged to exercise the art. Take all game values and conditions from the live state.

**Keep the island closed until the replacement screen opens.** At that point dynamically import `src/assets/looks/brochure/island/index.ts` from the island screen. Call `islandPiece(name, variant)` directly for an `AssetInstance`. The [contract](../../../src/contract/asset-names.ts) adds only the erased types `IslandPiece` and `IslandMark`. Putting these names in `ASSETS` would list them in the asset viewer. Putting the definitions under the eager `assets/*.ts` glob or exporting them from the usual brochure barrel would load them early. Leave them out of both, along with preload lists, tooltips and current icon tables. Vite makes separate entries for all `look-*.html`. Keep this one unlinked. The older `ground.coast` and the lease and hotel prints in `ui/move.ts` already depict islands. Keep the suburban ground in the zoo and the prints behind their existing move gate.

#### Frame and survey

Use the game's [dimetric rig](../../../src/gfx/rigs/iso.ts), yaw 45°, pitch 30°, builder MSAA, stencil and builder stock with sun [−0.49, 0.55, 0.71]. At 1280 × 800, allow about 72 px at each edge for the top and bottom bars. The suburban zoom steps stop at 273 m. For the wider frame use `isoPictureCamera(bounds, 1.6, 0)` with square bounds about the target extending `H * 1.6 / Math.SQRT2` each way in X and Z. Use H = 1000 m for the map about (1440,720) and 200 m about a chosen zone. This gives 0.4 and 2 CSS px per metre in the picture plane. A logical 360 × 240 m zone projects to 170 × 85 and 849 × 424 px, with the top corner left of centre. The hotel, crate opening and stalls also have detail photos at H = 118. Use `far: H > 500` and cull whole offscreen zones before batching at close range.

Use the 2880 × 1440 m survey from (0,0). For each row-major index `i = 8*y + x` call `zoneCentre(x,y)` for (360x + 180, 240y + 120). All positions below are **local (X,Z) metres** added to that centre, except the sea. Use base pivots, Y = 0.036, +Z front, positive yaw towards +X, yaw zero unless indicated. Preserve the returned root scale. There is no length or tint input. Use static poses except where specified. Options default to false, `zone` and `outfit` to 0, `terrain` to `grass`, `species` to `gallimimus`, `clear` empty and `name` blank.

Tables give **X × Y × Z metres** of visible art, then **width × height pixels** at each zoom. F → C gives differing map and close envelopes. Sizes include baked display scales, foliage, flags and overhangs. Pixel counts round projected vertex spans up, with moving pieces at rest. These are visual bounds only. Pick at grade with `isoGroundAt`, reject outside the survey, then floor X/360 and Z/240. Keep scenery out of picking.

| Piece and options | Metres | Map | Close | Pivot and use |
|---|---|---|---|---|
| `sea` | 7200×49.64×7200 | 4073×2037 | 20365×10183 | One at world (1440,−0.04,720). The reef, palm fringe and sandbars are in the same mesh. Keep the recessed sea floor to prevent depth bleed. |
| `ground` grass | 370×19.81×250 | 172×86 | 856×428 | Zone centre Y 0. Open green grazing, flowers and shade trees |
| `ground` forest | 370×38.71×250 | 172×88 | 856×438 | Joined crowns for cover |
| `ground` scrub | 370×14.27×250 | 172×86 | 856×428 | Dry gold, low leaf fans and ochre stone |
| `ground` beach | 370×26.96×250 | 172×86 | 856×428 | Shell sand and small palm groups |
| `ground` high | 370×45.99×250 | 172×86 | 856×428 | Cool turf, pale rock caps and conifers |
| `town` | 482.16×66×215.73 → 483.33×66×215.88 | 170×90 | 850×452 | At (0,0) in the eastern town zone. Keep 325×214 clear. Wharf and skiff extend east. One **Town** target for 24 roofs, square, church and jetty together |

Pass `{terrain, zone: i, clear}` to every ground, including under the town. Ground measurements give a wild example at index 19. The 15 × 10 cells are cut on 24 m intervals. Internal corners vary up to 5 m using world positions shared across both sides. Never stretch the mesh to its visual bounds. Each `clear` entry is [centre X, centre Z, width, depth] in local metres. Collect the footprints of buildings, paths and clearings first, then rebuild just the affected ground when its occupants change. This keeps vegetation out of the paths while leaving the underlying colour continuous.

#### Landing, resort and pens

| Piece and options | Metres | Map | Close | Pivot and placement |
|---|---|---|---|---|
| `airstrip` | 254×0.25×34 | 82×41 | 408×204 | Midpoint (0,−78) in `landing` |
| `runway` | 342×0.25×47 | 111×56 | 551×276 | Replace the strip at the same point on upgrade |
| `plane` | 60×21×64 | 21×15 | 105×75 | Gear centre (−50,−78), Y 0.08, yaw π/2 as measured |
| `plane` runway true | 79.2×27.72×84.48 | 28×20 | 139×99 | Larger jet at the same point and yaw |
| `control` | 32×42×26 | 16×19 | 80×92 | Tower at (116,−23) on both |
| `crate` with optional name | 25×16.95×18.18 | 13×12 | 61×57 | Base (−75 + 36i,−24) in the first row. Dimensions with Juno on the plate and lid closed |
| `resort` | 80.49×49×58 | 37×28 | 184×139 | Terrace centre at (−116,40) on landing, (−136,−28) by the small zoo. One tower per resort |
| `resort` full true | 80.49×49×58.6 | 37×28 | 184×139 | All its beds taken. Two extra gold flags, balcony stripes, parasols and more guests |
| `pen` 72 m | 74×20.72×82.5 → 72.3×20.72×80.68 | 42×27 | 205×131 | Gallimimus, velociraptor or dilophosaurus |
| `pen` 96 m | 98×20.72×106.5 → 96.3×20.72×104.68 | 55×33 | 272×161 | Triceratops or stegosaurus |
| `pen` 120 m | 122×20.72×130.5 → 120.3×20.72×128.68 | 69×39 | 340×192 | Tyrannosaurus or diplodocus |

On landing clear [0,−56,355,106] and [109,−19,50,50]. Keep the crates until the player places them. The +Z face has a blank 17 × 5.8 m plate at (0,5,9.1). Pass the animal's `name` for kit `signName` and `lettering` on it at close range. At map scale keep the names and species heads on the animal bar. Use `closed` at time zero. On a successful drop, place the pen and its animal, move the crate into the pen, play `open` from 0 to 0.6 s and remove it once hidden. The detail print enlarges this one crate 1.5× at Y 1.1 to show the hinge. Leave the others at scale 1.

The resort repeats the white tower, paired roofs and pool from the move letter to help players find beds. Drive `full` from occupancy, using a stable order to allocate filled beds if the count is pooled. Lay out one root per resort and leave the upper part of each silhouette free of the sign.

Pass `{terrain, species}` for the kit pen. Sizes above use forest without a resident. Use the enclosure centre at Y 0.32. For `n = penSide(species)` clear [x,z + 4,n + 3,n + 12]. Its 8 m wire bays (81), closed gate (1801) on +Z and viewing platform (1.46×, yaw π at gate X + 18, Z = n/2 + 5) are included. Zone trees, dry fans, palms or rocks dress the back. The close version reuses the species exhibit with the local soil showing through. Add `animal` separately at (x,z + 0.16n), Y 0.36, yaw −1, pose `idle`. For the three-pen walk use gallimimus (−54,5), velociraptor (34,5), triceratops (124,−7). A single small pen fits at (−138,60) by Tours or Hunt, or (119,60) by Roam.

#### Settings and facilities on the ground

Use `zone.use.setting` in the order `locked`, `tours`, `roam`, `hunt`. Use the matching built pieces below. The pin carries the same symbol as the switch because a jeep projects to only eleven pixels. Keep `track` when the rules retain `use.track` through a change. Move the jeeps only on Tours. Drive the pen population, fields, number of resorts and stations and other buildings from the zone state. The coordinates are example layouts, with one group per photograph. Repack for the actual occupants and clear the corresponding ground. Avoid placing a new building across the fixed routes.

| Piece and options | Metres | Map | Close | Pivot and example |
|---|---|---|---|---|
| `locked` | 307×0×156 | 91×46 | 454×227 | Zone origin. Straight walks by the pens, no loose marks |
| `track` | 256×0×175 | 93×51 | 465×251 | Zone origin. Tours loop, clear [0,0,300,165] |
| `shed` | 47×26.5×29 | 22×16 | 108×80 | Tours garage at (−136,−28) |
| `jeep` | 16×13.3×24.5 | 11×9 | 52×44 | Wheelbase on `tourRoute` |
| `roam` | 311.27×0×148.79 | 96×44 | 476×220 | Zone origin. Branching cream footpaths |
| `walker` outfit 0–11 | 4.61×11.71×2.74 → 2.96×7.53×1.76 | 2×5 | 6×15 | Feet on `walkRoute`. Kit guest cuts, example outfit 0 |
| `lodge` | 34.8×54.75×29 | 18×23 | 90×115 | Hunt lookout at (−102,−26) |
| `fuel` | 27×16×23 | 15×11 | 71×53 | Striped tanks beside it at (−58,−30) |
| `station` | 36.99×27.03×27.65 | 17×17 | 85×84 | (−114,−45), kit `station.security` 0, staffed, 5.4× |
| `armoury` | 36.99×26.46×27.65 | 18×18 | 89×86 | (−35,−45), same kit piece 24, staffed, 5.4× |
| `fence` | 320×10.75×4 | 92×50 | 459×248 | Span midpoint (0,105), along X with gold posts |
| `moat` | 320×0.28×22 | 97×49 | 484×242 | Span midpoint (0,82), inside fence. For a short edge turn both π/2 and multiply local X scale by 200/320 |
| `guestShelter` | 44×26×44.5 | 18×15 | 86×72 | Blue dome at (47,−45) |
| `guestEscape` | 50.19×26.3×59 | 30×20 | 146×98 | Inland stand with jeep at (−115,30) |
| `guestEscape` boat true | 50.19×26×59 | 30×20 | 146×98 | Coastal stand with sailboat. Turn +Z outwards, e.g. (150,−45) yaw π/2 on east shore |
| `field` | 85×3×57 | 41×21 | 201×101 | Planted rows centred at (0,24) |
| `field` grown true | 85×7×57 | 41×21 | 201×104 | Switch in place at `fieldRipe`, two months after planting. Second plot at (98,24) |
| `stable` | 66×27×49.82 | 29×19 | 144×94 | Barn centre (−94,45). Three stalls, hay and saddled kit triceratops included at barn offset (2,28) |
| `restaurant` | 50×41×44.1 | 25×22 | 124×109 | Centre (77,68), gold cutlery over a dining terrace |

Both routes export local [X,Z] waypoints. Interpolate in order at Y 0.4, yaw `atan2(dx,dz)`. Loop on the tyre tracks. Turn walkers back at each end and pose `walk` with different phases. Both kinds of path are horizontal at local Y 0.026. If laying the footpath across a retained track, lift the path root to Y 0.12 at the crossing to keep the two inks apart.

#### Moving animals

Use `islandPiece('animal', {species, far})`. The pivot is between the feet at grade, facing +Z. At range a shaped body and two moving sets of feet keep the distinct necks, tails and frills. Close up these are the kit's full rigs at the `penDisplay` scale, with `animal.apex` for tyrannosaurus. Supply trajectories and phases in seconds for `idle` or `walk` (one-second far cycle). Place loose marks at Y 0.1. Break the columns every six, stagger the next row, vary heading and use about 23–28 m between runners and 42–50 m between large animals. The sign carries the exact count even when crowns or other animals overlap.

| Species | Metres F → C | Map | Close | Map cue |
|---|---|---|---|---|
| `gallimimus` | 10.39×15×24.5 → 6.07×17.92×27.94 | 9×6 | 38×36 | Gold runner |
| `velociraptor` | 10.39×11.8×24.5 → 7.19×14.27×27.41 | 9×6 | 45×32 | Cobalt pack |
| `triceratops` | 12.99×12.5×24.5 → 12.59×19.21×40.89 | 9×6 | 67×40 | Turquoise frill |
| `tyrannosaurus` | 12.99×12.5×24.5 → 12.12×25.24×53.89 | 9×6 | 81×62 | Broad orange runner |
| `dilophosaurus` | 10.39×11.8×24.5 → 6.12×14.7×30.21 | 9×6 | 45×34 | Amber pack, paired crests in the portrait |
| `stegosaurus` | 12.99×13.5×24.5 → 11.77×21.86×42.49 | 9×7 | 68×50 | Red plates on violet |
| `diplodocus` | 12.99×20.5×38.5 → 9.12×22.82×55.91 | 13×8 | 85×38 | Long blue neck |

#### Signs, switch and hand

All prints are inline SVG with top-left origins in CSS pixels and no physical extent. Set each SVG to block at 100% of its slot, allow visible overflow and label the enclosing button or value. Reproject on every camera or viewport change. Let (cx,cy) be the result of `isoScreenAt(camera,w,h,X,Z)` at the zone centre. Preserve fractional positions so shared edges coincide.

* **Boundary.** Call `zoneEdge(h / (2*H), land, focus)` and centre its returned `{w,h,art}` on (cx,cy). Its slot includes 10 px padding all round, about 190 × 105 or 869 × 444. Paint `wild` synchronised cream dashes, then `ours` solid cream on ink, then focus. `town` has no normal edge. Use `hover` white, `selected` gold, `refused` red with a cross only during a refusal, and `glow` faint white on high land when requested. Leave the layer pointer-transparent. The screen supplies terrain and price on hover, **Ours** or **Town**, and the actual refusal such as **NOT NEXT TO OURS**.
* **Setting.** Centre `settingPin(k)` at (+55,+7) from the map centre of each owned zone, 21 × 21. Close, use (+275,+35) and 36 × 36, hiding the pin for the open switch. The lock, jeep, walker and target are also the 36 × 36 `settingIcon(k,lit)` prints. Only the current setting is lit.
* **Counts.** `sign(prey, pack, security?, preview = false)` returns an array of `{x,y,w,h,art}`. Place each at (cx + x,cy + y), size w × h at map scale. Use null for an absent kind. Send `{kind,n,delta,red?}` from herd and pack with signed deltas from `forecast(z,month).prey` and `.hunters`. Use `redOf(z,month)` for the pack. Apply a single same-size arrow per count, or a dash for zero. Red comes first so it survives folding. A cream band precedes a blue one. Six heads per 9 px row leave room for a legible head and put a dozen in two equal rows. Width is at most 70 px. Four rows total, reserving room for each kind, then **+N** for hidden rows. Expose exact totals and forecasts in the accessible label. `headIcon(kind, hungry = false)` uses a 10 × 10 die for the counts. For the animal bar see [Small pictures](#small-pictures-on-the-day-screen). To add a species give [heads](../../../src/assets/looks/brochure/island/sign.ts) one profile path, eye X, eye Y and enamel colour under its SpeciesId.
* **Security.** Leave `security` undefined until the end of the first month with animals in that zone. Use `ratingOf` for the number thereafter. `rating(n,preview = false)` is the same 56 × 14 chip as the sign's last part at (−11,+13). It clamps to 0–10. The dot travels the rail, the middle 3–7 turns mint, both ends stay cream. On preview supply the proposed value and true for a dashed outline. Restore the actual reading on exit. Use the game's `ratingParts` for the hover or click card. Keep the park's separate `threatMeter` unchanged.
* **Selection.** Four readable prices and monthly payments cannot fit in 170 × 85. Centre and zoom the selected zone to H = 200 as the switch opens so it fits inside its own diamond. Follow the [open example](brochure/island/focus-final.png). Anchor the sign at (cx − 151,cy − 85) and multiply all part offsets and sizes by 1.7. Use a 2 × 2 switch with first top left (cx − 73,cy − 20), 172 × 56 each, pitch 180 × 61, row-major `settings`. Put the one-time price beside each name and the monthly pay below it, including zero. Recompute both, what it builds, the dashed chip and guests in beds on hover. Float an accepted charge separately from monthly income.
* **Keep.** At the first red head or Hunt, put `keep(value,suggestedKeep(z,month))` at (cx − 235,cy − 29), 156 × 28 in the selected layout. Use null for **off** until set. The gold tag is the suggestion. The left value becomes mint once set. Centre the minus and plus hit areas at (115,14) and (142,14) inside the slot. Use real controls and label the suggestion. Keep the selected group in front. A press on any sign, chip, Keep or setting belongs to its zone. Consume the event before ground handling. Sea or Escape closes the switch.
* **Build.** `buildIcon(name, boatStand = true)` at 32 × 32 on screen (36 × 36 in the early proofs) accepts `resort`, `station`, `fence`, `moat`, `guestShelter`, `guestEscape`, `armoury`, `stable`, `field`, `restaurant`, `runway`, `pen` and `track`. Pass the coast boolean explicitly to both escape pieces because the world defaults to jeep and the print to boat. Use at least 142 × 54 per button at 157 px pitch for up to eight across. The screen supplies names, current marginal **+N** and price and pages further choices. A second station may add less than the first. Keep the Hunt permission on each animal's own card.

#### Small pictures on the day screen

[Proof at 1280 × 800](../../../look-island-marks.html) · [First and final photographs and review](brochure/island/marks/review.md) · [Prints and cost tests](../../../src/assets/looks/brochure/island-marks.test.ts)

These sizes supersede the older studies for the slots below. Import the prints from the [island kit](../../../src/assets/looks/brochure/island/index.ts) inside the existing landing gate. Import just `councilSeal` from [ui/letters.ts](../../../src/assets/looks/brochure/ui/letters.ts). Each entry below produces one complete SVG. A bare name is already a string. Inline it once per slot, with block display and width and height 100%. Preserve the real control, hit area and accessible name. Give decorative signs no new hit area. Keep the two proof pages, picture names and prints out of ordinary play.

**Follow the animal.** The seven `SpeciesId` profiles have one main field of paint and one light overprint. The runner has a beak and collar, the raptor swept quills, the dilophosaurus paired crests, the triceratops a frill and horns, the stegosaurus plates, the diplodocus a long neck and the T. rex deep jaws. A small glint marks a chosen tin even when its colour is close to the natural hide. `animalHead(species, coat?)` and the `coat` option below take the saved string. `islandCoat(value)` recognises exactly the kit's `sand`, `rust`, `moss`, `slate`, `ochre` and `ash`. Absent, null and unknown values restore natural colouring. All three pictures use [the same tins as setCoat](../../../src/assets/looks/brochure/coats.ts).

| In the screen | Print or call | CSS px | SVG shapes / bytes |
|---|---|---|---|
| Crate | `animalHead(c.species, c.opensAs.coat)` beside its name, including the selected crate | 32² | 2 / 401–488 |
| Lot and Hunt permission | `animalHead(a.kind)` or `animalHead(t.species)` | 32² | 2 / 401–488 |
| Hunter's ladder | `animalHead(r.species)` in each rung, preserve current and paid styling | 20² | 2 / 401–488 |
| Hunter | Replace `HUNTER_FACE` with `hunterFace` in both places. Keep the assistant's own face when his line returns | 34² ladder, 52² speaker, 40² narrow | 36 / 3197 |
| Investors | `rexWish` only for `bar.next === 'rex'`. Thought dots point left to the letter, jaws match the offered lot. Clear as soon as the request clears | 30² | 5 / 734 |
| Riding | `ridingIcon` when `o.riding`, beside the pin and inside the lit Roam button in `islandSigns.ts`. Retain the walking figure and the stable's own build icon | 21² map, 36² close | 6 / 688 |
| Zoom | Replace `WHEEL` with `wheelZoom`, right 22, bottom 84, opacity .92. Wheel up closes on the pointed zone, down shows the map. Hide on first use | 44 × 60 | 9 / 957 |
| Security | `buildIcon('station')` shows post, shield and rise. Keep live +N and price outside | 32² | 7 / 633 |
| Escape | `buildIcon('guestEscape', coast)` gives the road exit for false and the existing sailboat for true. Use the same value for `islandPiece('guestEscape', {far, boat: coast})`. The jeep remains with Tours | 32² | 5 / 489 inland |
| Council | Use `councilSeal` for `SEALS.council.mark`, calling `councilSeal()` when drawing the letter. Retire the screen's `islandPieces.ts` copy. The six zoo parties stay unchanged | 42² | 5 / 690 |

The ladder, permission tick and lot describe a kind. Use its natural print there unless the view identifies an individual with paint. Keep `headIcon` in population rows, the compact count and its previews so red still means hunger. Never look up a tin by species or transfer a crate's paint to a different animal.

**In the scene.** In `islandScene.ts` take `coat = islandCoat(p.coat)` before placing the pen. Use `islandPiece('pen', {species: p.species, terrain: z.terrain, far, coat})` and `islandPiece('animal', {species: p.species, far, coat})` for its walker. The latter calls `setCoat` internally. The existing separate call on the walker also works. Keep the screen's 0.42 scale on both. Leave the name clear of the resident. For a loose head use `islandPiece('animal', {species: g.kind, far, coat})` with its own tin if known. The current loose counts carry no paint field. The proof supplies the six examples explicitly.

At the screen's 0.16 outer margin the map gives about 0.361 px/m. A pen walker can be only two pixels high. A painted pen therefore raises a matching 12 × 7 px swatch above its rear rail. Plain pens keep the old canopy. The swatch faces the fixed camera at yaw zero and disappears on the close cut. At full kit scale the far forest pen bounds including the sign are 82.95 × 64.5 × 91.45, 101.31 × 64.5 × 109.81 and 122 × 64.5 × 130.5 m in side order. These project to 42 × 38, 55 × 43 and 69 × 48 at 0.4 px/m. Keep ground clearings and picking unchanged.

**Held land.** Use `a = z.take.adds`. Repeat this row for both hover and held gold, first the grazer with the live count, then the two scales and applicable landmarks. Use an 18 px high flex row, 5 px gaps and 3 px between grazer and count. Let both scales have their full width. Remove the visible view multiplier and keep precise values in the accessible description. Clamp the wider tip within the viewport. For the physical coast use `coast = onCoast(z)` from the rules, including the perimeter. `a.guestEscape` expresses permission and can be true inland.

| Print | Meaning and condition | CSS px | SVG shapes / bytes |
|---|---|---|---|
| `landIcon('feeds')` | Grazer eating a sprig, followed by `a.feeds` small plant-eaters | 18² | 4 / 484 |
| `landIcon('view', a.view)` | Open eye, poor to fine. Replace the words and decimal. Each blue bar is one sixth of the best view, 1.44 | 54 × 18 | 10 / 854 |
| `landIcon('cover', a.cover)` | Animal behind leaves. Each green bar shelters two small prey, up to twelve | 54 × 18 | 10 / 903 |
| `landIcon('coast')` | Palm and wave when `coast` | 18² | 4 / 568 |
| `landIcon('high')` | Peaks when `a.high`, with no future project shown | 18² | 3 / 384 |
| `landIcon('resortNear')` | Hotel and location pin when `a.resortNear` | 18² | 7 / 652 |

Both scales round to the nearest filled bar and saturate at six. The table counts path and circle elements and UTF-8 bytes per impression. The 49 head strings are cached on demand. One hundred portraits still use 100 SVG roots and 200 shapes, with no WebGL work. The new paths carry more coordinates than the silhouettes. Browser paint time depends on path complexity as well as shape count.

**Batching exceptions for paint.** Keep the actual coat in source and mover identity keys. Rebuild after repaint, restore or zoom changes. For `batchCopies` only, use one key per species for far bodies, including mixed tins. For far pens keep species, terrain and **whether painted** in the key. All six painted pens of the same cut share one key, plain ones use a separate key. A mixture of plain and painted pens of one species and terrain can add six submissions. Each painted pen saves 17 triangles on the canopy and sign together. At close range include the actual coat in the animal batch key. Reuse the usual close pen regardless of coat.

Far bodies use the guest shirt colour channel on the top and head, leaving a dark lower outline. No new shader, light or texture. Each far species costs three opaque draws per batch and six triangles per head in the shared shadow. Body and feet together cost 104 triangles for gallimimus, raptor, dilophosaurus or T. rex, 176 for triceratops, 188 for stegosaurus and 128 for diplodocus. [The test](../../../src/assets/looks/brochure/island-marks.test.ts) cycles 100 bodies over all seven kinds and six tins in **21 opaque draws plus one shadow, 12,920 + 600 triangles**, equal to the original geometry and draw counts for the same unpainted mix. The [final map sheet](brochure/island/marks/final.csv) has 49 live zones with 343 animals and 49 pens in 107 calls and 352,233 triangles. The left column is a photograph of the previous kit. The other sheets layer SVG over existing photographs.

#### Whole island cost

[Measured frames](brochure/island/final.csv) at 1280 × 800 include the sea, the 48 ground meshes, the town and both stencil passes. Month 0 costs **178,151 triangles in 58 calls**. The twelve-zone frame costs **229,124 in 131**, inside the [420,000 and 313 limits](#measured-limits). It has three zones per setting, three resorts, seven pens, three tracks, their jeeps, walkers, mixed herds, services, a sign and chip per owned zone. The SVG and HTML are separate DOM work. The counts are WebGL `renderer.info.render`, with no new texture maps or lights. This is a measured scene. Recheck denser populations as the screen fills.

Use one `batchCopies` for still pieces and one for movers, each with a `shadowPass([batch.root])`. Give detached world roots identical keys only for identical geometry and visibility, including all variant values, names and ground clearings, subject to the far paint exceptions above. Walkers use the kit's special `person.guest` key. Keep the sources. After posing, call the moving batch's `update()` followed by its shadow's `update()`. Rebuild on membership, visibility or geometry changes, including the end of a crate opening. Dispose the shadow, batch and sources on replacement. The separate far bodies, instanced rails, simpler exhibits, single-piece coast and one opaque draw per ground keep the map within budget. For dimensions run `ISLAND_MEASURE=1 pnpm vitest run src/assets/looks/brochure/island.test.ts --silent=false`.

### The island in the dark

[First-person proof](../../../look-island-night.html) · [Two passes and costs](brochure/island-night/review.md) · [Night kit](../../../src/assets/looks/brochure/island-night/index.ts) · [Placements and camera](../../../src/lookspage/island-night/photo.ts) · [Checks](../../../src/assets/looks/brochure/island-night.test.ts)

**Keep this entry closed until the island replaces rounds 4–6.** Only the island night should dynamically import `src/assets/looks/brochure/island-night/index.ts`. Call `islandNight(name, options)` for one `AssetInstance`. The contract adds an erased type, `IslandNightPiece`. Adding these names to `ASSETS`, the eager `assets/*.ts` glob, the kit barrel, preload or icon lists would expose them early. Leave the proof at its own unlinked address. The shared drawing functions still default to the zoo helicopter. The production dependency trees for the plain address, viewer and day island have no night entry.

**Place what the player built.** Use the [day survey](#frame-and-survey), same saved zone indices, centres, occupants and headings. Each night name replaces the day name of the same spelling except `cargo` (spilled load), `townRoad` (wild crossing) and the sea along a `ground` edge. The day `crate` leaves when its animal is placed. The game supplies the actual `animal` and `walker` actors from the cut at walking scale. Keep the existing threat meter. The island uses the plane for the destination, HUD, map and final door. The town is always an alternative on foot.

All measurements here are **local X × Y × Z metres**, +X east, +Z south, Y up. Use scale 1 and the returned pose. Boolean flags default to false. Pivots are the day footprint centres at grade unless specified, with +Z the front. Sizes are visible spans including overhangs. Map-sized doors and vehicles shrink to walking scale so a hand can reach a handle. Keep the saved anchors and rotate all local places with the root. For yaw θ and offset [x,y,z] add [x cos θ + z sin θ, y, z cos θ − x sin θ] to the root's position. The level owns collision, ground heights and triggers. A box around a whole mesh would block the door, underwing walk, workbench and gate.

#### From control to the aircraft

| Name | Metres | Placement in the landing zone |
|---|---|---|
| `airstrip` | 254×0.60×34 | Midpoint (0,−78), along X. Walk the blue surface at Y 0.095. Cold edge studs every 10 m lead down the strip |
| `runway` | 342×0.60×47 | Upgrade in place. Use the longer paving and pass `runway: true` to the plane |
| `control` | 11.84×15.54×9.62 | Tower centre (116,−23). Aim its +Z door toward the plane with yaw `atan2(-166,-55)`. Start outside the bar at local [0,0,5.6], facing out |
| `plane` | 33.50×11.25×31.59 whole, 33.50×14.15×38.75 down including skid | Main gear centre [−50,0.12,−78], yaw π/2. Nose +Z. Tail reaches Z −16.75. The upgraded jet spans 44.06 across X in both poses |

Give the player the rifle, six rounds and map at control with the [door handoff](#the-way-out-and-the-rifle-at-the-door). Leave a view down to the plane. Stage one busy feeding pair clear of the door and the other landing pairs around the aircraft as available. The [night](../../design/07-island.md#11-the-night-on-the-island) supplies all of them.

* Set `plane` to `whole` for the lit, undamaged reference. It shows all K units fitted. `wrecked` folds the nose gear, drags the nose down and opens the port cargo doors at [−2.58,4.70,−3.50]. `overrun` (default) adds two dark egg beds at (−9,10) and (9,16) and feeding remains at (−6.3,14) and (6.3,18). Keep the latter places free for the pack. The cargo bay is scenery.
* Use `sockets: K` (default 4, normally 3–6, also 2 for rule 16's short route) and `filled: N` (default 0, integer 0…K). Rebuild on a pull and restore from the same completed job order. At K the gear lifts the nose, the cargo doors close, the cabin lights up and the boarding bar clears. An overrun plane keeps the remains, giving a repaired span of 33.50×11.26×36.40 or 44.06 wide. No second installation action.
* Use the first K local centres from `planeSockets(K)` in this order. All face +Z. Leave at least 2 m forward of each housing to walk up. Empty red faces sit 0.28 m behind the centre, full amber ones 0.08 m ahead. The local lamp is 0.51 m above and 0.76 m forward. Only the first N are full.

| Socket | Mount | [X,Y,Z] |
|---|---|---|
| 1 | Port main gear | [−2.45,1.22,1.44] |
| 2 | Starboard main gear | [2.45,1.22,1.44] |
| 3 | Port nose brace | [−2.98,1.22,12.54] |
| 4 | Starboard nose brace | [2.98,1.22,12.54] |
| 5 | Port engine strut | [−6.72,1.22,1.05] |
| 6 | Starboard engine strut | [6.72,1.22,1.05] |

**Boarding.** Enter from −X through the forward port door at X −2.58, Z 5.40. Use it as the final shelter threshold. The open stairs are 2.28 wide. While down use 9 treads and sill Y 1.81 with the red barrier at X −3.01. Once ready use 14 and Y 2.86. Step i, from 0 at the top through count−1, has centre X = −2.98 − 0.34i and surface Y = sill × (count−i)/count. A matching continuous ramp clears the rails. Let the player walk through the lit opening before ending. If staging a departure from the whole plane use the same threshold in reverse.

**Signs.** The aircraft carries its own board at Y 14.60 down or 11.80 up, facing the eye, visible from 310 m to 23 m from its foot. At the wing the actual units take over. Exclude the `destination` mesh from bounds and picking because its vertices are print pixels. Use `planePicture(K,N,freshIndex)` in the HUD, (28 + 14K) × 22 print pixels. Pass the existing zero-based fresh index or null. Use `planeInk(ctx,cx,cy,24)` on paper at the aircraft, allowing 30 × 24 with halo. Draw `relayInk(ctx,cx,cy,16,done)` at the M real jobs. Keep the same signal from mast to map to gear. At K remove spare ink, sound the siren once and lead to the boarding stairs. Guide to a reachable side of a job, rack or door, including after restore. The [walk test](../../play/breach-s/README.md) lost people at blind corners and behind cabinets.

#### A pen from the walk

For a level with a known gate use the [local bay offset](#look--map-night). The table gives the defaults. Use `pen` at the enclosure centre. Pass the day `species` (default `gallimimus`). The four wire runs, species floor, portraits, gate at G = `gateOf(species)` and platform at G + [18,0,5], yaw π, come with it. The +Z walk is outside. Leave 11 m clear beyond the gate, including the trail. Width and depth below include the walk for `held` and `den`. Add 0.52 m to depth for `out`. A job lifts the minimum height to 9.92.

| Side | X × Z | Species and Y | G |
|---|---|---|---|
| 72 | 72.30×82.15 | `gallimimus` 8.53, `velociraptor` 8.06, `dilophosaurus` 10.47 | [0,0,36] |
| 96 | 96.30×106.15 | `triceratops` 7.92, `stegosaurus` 11.88 | [−4,0,48] |
| 120 | 120.30×130.15 | `tyrannosaurus` 11.88, `diplodocus` 11.06 | [0,0,60] |

Drive `pen` from [rule 17 and the exhibit animals](../../design/07-island.md#12-the-animals-at-night), also for animals at a stable. Assign the leaders first. Use separate moving kit actors with the player's markings and identity. The photographs stage the resident or pack independently.

* `held` (default) has shut bars, paired latch lights and a warm pacing lane inside. Use for a held resident at rating 7 or more. Pace across −Z inside the gate. The photographs put the three sample residents at G + (−0.32,−1.68), (−1.04,−2.31) and (−3.14,−4.12) in X,Z with yaw 1.53.
* On a held gate choose instantaneous `setPose('in',0)` or `setPose('out',0)` at passage, then `closed` when the tail clears. These are constant poses of length 1. Hinges sit at G ± 2.64 along X and swing 1.47 radians toward travel, leaving at least 1.95 each side of centre. The tallest span has a raised header. Move the actual animal across G along −Z for entry or +Z for exit. Gate and job clips are independent.
* `out` as a **variant** is a lasting break from inside. The leaves buckle toward +Z, ochre spoil piles outside and three-toed tracks run out to Z +10.52. Keep the opening passable for a returning non-leader. Leave it empty while the resident ranges.
* `den` is the inward break at a less-tended prey pen with a nearby pack. Bent ends face −Z and a drag leads to ribs at G + [0.06,0.03,−2.27]. Place the busy pair inside, for example at G + (−1.41,−1.23) eating and (+1.27,−1.24) resting. Leave a way past. Let the game handle the first sighting once.

#### Where a part comes from

Use rule 16 to pick zones and the actual building in each. Give only a selected piece `job: 'ready'` or `job: 'taken'`. Omit `job` elsewhere, including on unused alternatives after the siren. The structures still stand. The following sizes include a ready job. A is the ground anchor of the mast, grip and part, exported as `workPoints[name]` except for the gate. All face +Z.

| Name | Metres | A | What to look for |
|---|---|---|---|
| `shed` | 19.74×11.13×16.59 | [0,0,7.90] | Tours garage. Wheels and drawers on a bench, wreck at (−5.41,7.84) included |
| `fuel` | 14.31×9.92×12.41 | [0,0,5.50] | Hunt tanks. Hoses lead to a metered pump. Height 8.49 without a job |
| `stable` | 27.72×11.34×16.59 | [0,0,7.90] | Crossed doors. A rack between saddles. Place the pen separately |
| `cargo` | 17.73×10.03×17.82 | [0,0,4.60] | Wild fallback. Base at foot of rise, broken pallet uphill, open crate downhill along +Z. Height 4.71 without a job |
| `resort` | 38.63×23.53×27.84 | [−5.50,0,2.25] | Power box on the pool wall. Pool centre (0,7.20), four overturned chairs. `full: true` adds the day flags, bands and sunshades, depth 28.13 |
| `pen` | As above | G + [−5.71,0,1.36] | Left of the most-tended gate, clear of the broken leaves and the animal |

1. Keep the front walk open. The kit already fits `marker.relay` at A, panel Y 5.22 and pilot Y 9.76, two fixed bolt faces at A + [0,1.43,±0.422] and a lamp at A + [0,2.35,1.24]. Adding another cabinet, lamp or stacked mark would obscure the work.
2. With `ready`, start at `dead`, time 0. While holding E set `hold` to s = clamp(elapsed seconds / 3, 0, 1). Reapply the current fraction on restore and return to `dead` on reset. The gold unit centres at A + [0,1.34,0.13]. The front of `job-grip` is A + [0,1.82−s,0.519]. Put `prop.keycap` 0 at A + [0,1.716−s,0.54] with the same yaw while usable. Move it only once. Accept the hold from reachable sides and keep its prompt on the handle, away from the distant pilot.
3. At completion remove E, rebuild with `taken` (fixed `on`), advance the aircraft count and paper together. The handle stays down, the gold unit leaves the bench and the amber bolt shows which place has been used. Reapply a held gate's pose when changing the job state.

#### Finding shelter and the next turn

| Name | Metres | Pivot, variant and use |
|---|---|---|
| `station` | 6.85×5.01×5.12 | Service pad centre. Lit cross, warm entry. Keep local X −1.87 clear through Z 1.86. Safe inside. Place any waiting man separately |
| `armoury` | 6.85×5.47×5.23 | Same pad and entry. Three rounds on the fascia mark the heavy weapon |
| `guestShelter` | 15.84×9.36×16.02 | Dome centre. Six faces behind glass, shut bar [0,1.52,7.62]. No player refuge. Test occupancy and the observers at the door for the full shelter event |
| `guestEscape` | 10.12×3.68×13.57 | Empty jeep bay centred on the pad. Turn +Z toward the edge. `boat: true` gives a bare cradle and moorings, including water 24×3.68×30.17 to Z 23.39 |
| `jeep` | 2.59×2.09×4.48 | Wheelbase centre, `prop.jeep` in `wreck` for vehicles left along the track. Keep escape stands vacant |
| `lodge` | 12.88×20.26×10.73 | Hunt lookout, base between legs. Send the player to `fuel` for the repair |
| `restaurant` | 18.50×15.17×16.32 | Dining terrace centre. Keep its cutlery sign and dark tables |
| `track` | 243.42×6.38×162.42 | Zone origin. 8 m tyre-marked Tours loop, white route lamps at 6.07, spacing ≤14 m. Keep a retained track on a setting change |
| `roam` | 305.89×1.55×139.83 | Zone origin. Branching 4.90 m guest paths. Low warm lamps at 1.24, spacing ≤10 m |
| `locked` | 307×1.55×156 | Zone origin. Two straight 4.90 m walks by pens with the same low lamps |
| `fence` | 320×4.11×0.53 | Along X about its midpoint, e.g. (0,105). Gold caps and ten rails |
| `moat` | 320×0.41×22 | Along X, e.g. (0,82). Low stone lips. On a short edge turn both spans π/2 and multiply local X by 200/320 |
| `field` | 85×2.54×56 | Row centre. `grown: true` raises the heads to a span of 3.19. Use the planted rectangle for slow cover |

For both racks pass integer `rounds` 0–16 (default 0). The lit `staffed` room remains after pickup. The window is centred at [0.85,1.89,2.016]. The wrappers use `station.security` variant 100 + rounds, or for the armoury `shelf` equal to `gun` (default, gun and shell), `shell` (next shell) or `empty` (bare hooks) at 124, 148 or 172 + rounds respectively. Update the shelf independently. Use the existing service pad pickup and set rounds to zero when taken. A guest door and an empty escape stand give no supplies. Keep feeding pairs at the resort.

Use the exported `routes[name]`, an array of polylines of local [X,Z] pairs, in order. Use their tangents for vehicle yaw `atan2(dx,dz)`. The track surface is Y 0.028, paths and road 0.054, secondary branches 0.078. They already include their lamps. Clear the width of both verges at crossings. Let the zone rating and actual borders govern pack movement.

#### The town, the sea and the five lands

* Place `townRoad` at zone centre. Its 360×1.21×8.82 span runs along X from −180 to +180 with a 7.40 m carriageway, 9 m dash pitch and verge reflectors. Join at the end centres on the wild route. For a north–south crossing turn π/2 and scale local X by 240/360. Keep the road dark so the first warm windows belong to the town.
* Place one `town` at the saved town centre, grade, no yaw needed. The 392×101×4 card has a skirt down to −34 and tower up to 67. It turns about Y and grows by distance/1310 beyond 1310 m so lit windows survive the 180-row print at 2.5 km. It costs **128 triangles, one call, zero lamps**. Keep it through the run, with ordinary depth testing behind the near cover. End at the actual town gate with the followers on the edge of the light. The level supplies the gate trigger and close surroundings. The card is distant scenery and carries no job.
* Tile `ground` at the 360×240 zone centre, Y 0, with `zone` the row-major day index (default 0). Keep the footprint fixed. Measured spans for wild zone 19 include foliage overhang. Pass `terrain` as below. `coast` defaults to false. Use `north`, `east`, `south` or `west` for the facing shore, or true for south. A shallow 8 m shelf goes into 48 m of sea beyond that edge, replacing the day sea inside the 34 m view.
* Pass `clear` as an array of local [centre X, centre Z, width, depth] rectangles, empty by default. Reserve buildings, exhibit, work approaches, eye spawn and the full widths of the routes before growing the land. Each reservation rejects plant or stone centres by an additional 2.4 m on all sides. Allow another 3 m at high rocks to clear their widest shoulders. The 15×10 independently culled 24 m plots use stable seeds so clearing a path leaves the rest intact. Stream only ground within reach of the view, including adjacent edges. Use the actual obstacles for movement and sight.

| Terrain | Wild span in metres | Eye-level cue |
|---|---|---|
| `grass` (default) | 362.09×9.42×240.73 | Low tufts, scattered palms and open sight |
| `forest` | 367.98×13.25×248.53 | Forked trunks with flared roots under joined crowns |
| `scrub` | 364.90×2.14×244.94 | Dry fans around low ochre shelves |
| `beach` | 362.09×12.96×290.14 with south shore | Pale sand, palms and moving water |
| `high` | 364.29×10.14×243.53 | Cool rock faces with pale caps and deep gaps |

#### Submitting the night

Keep the [breach camera](#using-the-look-in-a-scene), 1.65 m eye, 52° vertical, 0.09–34 m, one atmosphere and the ordinary night print. Place and pose each instance, then call `worldLights(a.root)` once for the whole piece. Recollect after pose changes. Include other actors and effects when selecting the nearest **16** spills. The long runs offer many candidates, e.g. 53 on the track, with only five selected in its print. No new Three lights or textures.

Keep near mesh and plot culling by bounds, including large pens. Keep distinct roots, retained draw hooks and unbatched distant meshes for signs, windows, aircraft and route lights. Their shader uses the kit uniforms, depth beyond 32 m, horizon, vignette and RGB555. A blanket 34 m root test hides the way out. Keep the plane and station through 320 m, route lenses through 200 m and workshop walls through 91 m, allowing their extents. Keep the job marker's own reach. Dispose each instance on replacement. Cloning a bare mesh would lose the posed mast, selected doors or distance switch.

[Measured frames](brochure/island-night/final/costs.csv) include the night print. The overrun strip costs **2,532 triangles / 9 calls / 6 lamps** at 150 m, **4,330 / 8 / 12** at 40 m and **4,330 / 8 / 16** at a socket. The built Tours view costs **13,478 / 35 / 14**. These are camera samples without player hands or HUD. Recheck with the moving cast and held items. For dimensions run `ISLAND_MEASURE=1 pnpm vitest run src/assets/looks/brochure/island-night.test.ts --silent=false`.

#### Bloodshot

[Live print](../../../look-blood.html) · [Six comparisons and both passes](brochure/blood/review.md) · [Screen asset](../../../src/assets/looks/brochure/blood.ts) · [Checks](../../../src/assets/looks/brochure/blood.test.ts)

Use `createBlood`, `bloodPeriod`, `bloodMend` and type `BloodFrame` from the brochure index. This is a 2D HUD drawing. Keep `fx.blood` for world hits. No new registry name, clip, light, Three texture, triangle or WebGL call.

**Look.** Replace the SVG in the existing `.hurt` slot with one transparent canvas above the printed world, hands and map, below the sight, faces, brass, sockets, prompts and death layer. Set `display:block;width:100%;height:100%;image-rendering:pixelated;pointer-events:none`. Use the night buffer's actual integer dimensions, independent of device pixel ratio. Today rows are 180 and columns are `max(1, round(rows × clientWidth / max(1, clientHeight)))`. Rebuild on a change of buffer size only. Prepare before play so a first hit never waits on the drawing.

```ts
canvas.width = columns
canvas.height = rows
const blood = createBlood(columns, rows)
const pixels = new ImageData(blood.rgba, columns, rows)
const ctx = canvas.getContext('2d')!

function showBlood(frame: BloodFrame | null) {
  slot.hidden = frame === null
  if (frame && blood.step(frame)) ctx.putImageData(pixels, 0, 0)
}
```

Hide the slot when clear and keep its pixels. The cache assumes the canvas survives between hits. Use normal source-over and full opacity during play. Reserve edge red for injury. Drop the near wash, and if claw warnings remain, keep red off those edges too. Continue the existing hurt hands and flinch. The held print uses RGB555 with no blur. It leaves **77.1%** untouched at 320 × 180. The top takes the runs and the underside clears the paper. The side forks squeeze towards the margins on narrow prints. Tests reserve 208 × 128 centred horizontally from row 40 at 180 rows, scaled by height, from 4:3 through ultrawide. On narrower windows the map itself can reach the edges. The drawing keeps a small side margin there.

| When | What to pass |
|---|---|
| Hit | Set `seconds: 0` this frame. All four edges arrive together. Wet glints settle in three steps over .20 s. No directional ramp. Keep the `player.hurt` fallback in `createRim` for a same-tick mend. |
| Hurt | Use absolute `view.hurt.seconds`, including after restore, uncapped. The shape stays full. For moving colour only, supply `beats` as a continuous count from the heart's first lub. A swell takes two beats. With no beat clock it starts at .35 s and repeats every `bloodPeriod` (120/104 = 1.154 s). No pulse before the first lub. |
| Reduced motion | Pass `reducedMotion: true` throughout. No glint change or pulse. The mend fades in place. |
| Mended | Keep the .70 s minimum from impact and existing rescue hold. For a rescued player already mended, keep the .35 scene opacity after .70 s through the withdrawal. Start `mend` at zero on release, in seconds since release. Draw one second (`bloodMend`, 30 steps) of withdrawal with the exhale, then hide. Replace the old .80 s fade. Track release separately from scene opacity. A fresh hit cancels the withdrawal immediately. |
| Fatal second hit | Use `fatal: true` with the kept hurt view for the first displayed frame of the death hold. It is one still, no extra delay. Then yield to the existing last sight and red beat, suppressing a normal mend. Reset on wake. Skip this for the opening catch. |

**Cost.** The retained typed arrays use `6 × columns × rows + 4 × columns + 40` bytes (346,920 at 320 × 180) plus the browser canvas. Two temporary float fields take 460,800 bytes during construction. An unchanged step checks the clock and returns false. A change writes one word per print pixel and needs one `putImageData` (230,400 bytes), then the browser composites the canvas. No scene readback or per-frame path construction. In two headless Chromium runs [the timing probe](../../../src/lookspage/blood/cost.ts) measured 61.8 and 62.7 ms to prepare. Changing steps took 0.53 and 0.94 ms including the canvas write, excluding display compositing. Each value is the median of nine 120-step batches on this shared machine. A ten-second hold sampled at 60 Hz including impact needed 38 writes, or one with reduced motion.

### The way out and the rifle at the door

[Live proof](../../../look-wayout.html) · [Both prints, review and costs](brochure/wayout/review.md) · [Public helpers](../../../src/assets/looks/brochure/index.ts) · [Tests](../../../src/assets/looks/brochure/wayout.test.ts)

**R151 and R152.** These directions replace the older pickup, exit, job, banner and night pen directions below. No new asset keys. The four new clip names are `armAtDoor`, `heliFar`, `heliNear` and `heliWait`. The alpha takes five existing clip names. Preserve the builder's numbering and colours. Both touchdown discs are clear.

**Look and screen.** The sign is a helicopter, so the destination, the vehicle on approach and the last walk lead to the same picture. A red hollow bolt lamp becomes a solid amber lamp with the bolt reversed. Use these [shared paths](../../../src/assets/looks/brochure/wayout.ts) on all three surfaces.

* In `sockets.ts` use `wayOutPicture(k, filledCount, freshIndex)` from the first outdoor frame. Pass 1–6 sockets and the number pulled, capped at K. The optional zero-based fresh index defaults to null. Keep the existing fresh timer, large presentation and ordinary HUD sizing. The return has `svg`, `width` and `height` in print pixels, 28 + 14K by 22. Completion lights the outside edge. Omit the old header, spares and letters.
* In `mapFace.ts` use `wayOutInk(ctx, cx, cy, 24)` at the shelter, including any redraw above the circle. Reserve 30 × 24 sheet pixels with halo. Use `relayInk(ctx, cx, cy, 16, done)` at each actual job, including lever and compy, on the main paper and in the enlarged area. Reserve 20 × 20 with halo. Keep the arrow and separation logic. The paper uses all M jobs and the screen uses only K lamps. The older `jobInk` still draws individual place portraits for notes.
* Rebuild `building.strongpoint` via `socketVariant` with completed jobs in pull order, padded with nulls to exactly K entries. See [variant code](#the-night-from-far). Keep +Z facing out. The board over the bar, the left jamb and the distant wall all read that variant. The helicopter repeats on the closed panel and three returns. Keep the shell's draw hooks, depth and 320 m reach. The far board faces the eye and holds at least 22 print rows. Preserve a clear corridor from the start where feasible.
* Place `marker.relay` with each `relay.box` (10–14) at the same base and yaw. Drive `dead`, `hold` (0–1 by restored fraction) and `on` together. The dark switch lights fully on completion. The panel swivels at 5.22 m, independent of the pilot at 9.76. Keep it a separate moving instance so the local pivot survives. In the marks pass skip the previous stacked relay points and obsolete door overlays. Keep the regular spill selection and the 34 m plane.
* Give `fp.hands` and `fp.rifle` the same absolute `armAtDoor` time from 0 through 1.50 s, at the eye, with both normal root offsets zero. Bypass the extra vertical offset and synthetic reload in `createArming`. The right hand releases first, the left supports the fore-end, the seated magazine crosses the view and both return to `idle(0)`. The existing `fp.map` lift at +.10 m then takes .50 s. No duplicate arm or map beat on restore.

**Gameplay.** At the first door opening issue the rifle, six rounds with brass, and the map. The body is `person.detail` variant 12 + member index at the end of `death`, with one `prop.fall`. Omit the loose rifle, ground map, prompt, E and pickup target. Drive the mast, paper, HUD and shelter from the same pulls on completion and restore. Start the audible flight on the last required pull. Keep the open door and stairs traversable, transfer the player onto the roof and allow the walk to the lit cabin before the ending card.

**Flight.** `vehicle.helicopter` has three four-second loops in place. Move one root along the route in world space. Preserve continuous phase on switches, both draw hooks, the stock material and disabled frustum culling. Keep it out of still batches and of the normal 34 m entity cutoff. At long distance including beyond 300 m use `heliFar` for the two running lights and double strobe only. Switch to `heliNear` for the approach as it comes through the fog (the proof begins 49 m ahead). The beam sweeps across a 17 m drop. Set `heliWait` on touchdown with the rotors still turning. Nose is +Z, boarding side −X. In shelter coordinates the proof uses [1.55, 8.01, −1.20], yaw +π/2, which puts the step at about [2.06, 8.59, .34] facing +Z. Rotate both with the building. Keep the arrival side clear. Take `worldLights` after posing and limit spill to the nearest 16. The aircraft needs zero local lights far and one when near or waiting.

**Level.** `parkBanners(seed, ownedSpeciesIds)` gives an order-independent, seeded permutation of the park's distinct species variants. Cycle it along the opening walk on `prop.lamp` and `prop.flags`. The hall accepts one of those variants too. For an empty collection the deal is empty and the ordinary park mascot remains the fallback. Use `penPlateVariant(species)` on `gate.pen` and `fence.broken` even when a pen is loose. Keep the old transforms. The cloth and square plate sample the same [portrait](../../../src/assets/looks/brochure/wildlife.ts). Values 200–205 are gallimimus, stegosaurus, triceratops, diplodocus, dilophosaurus and velociraptor. 206 reuses Pip for an owned tyrannosaurus so a seventh species never has to wear another animal.

**Actors.** Use `stageStun` with `animal.velociraptor` only for the large threat. Ordinary pack saves keep `stageSave`. The extra track is `raptorStun`, separate from the four core keys in `stunTracks`. Copy its clearance [7.3, 3.4, 7, 0, 2.9] and final [right .63, ahead 5.84, yaw −1.45] to the simulation. Swap sides and negate yaw when mirrored. Use the same shot clock as the apex with `thrown` and `stunFall` for 3.15 s from −.50, shots at 0 and .80, collar contact at 1.36 and rest at 2.65. Fit `stunHold` (2.50 s) to the stun duration, then `stunRise` (3.80 s). Hand back at `hurtWalk` (1.053 s, .90 m/s) or `hurtRun` (.6006 s, 4.20 m/s). For mirrored triceratops use the helper's new throw and stain at 3.81 right, 7.96 ahead. This clears the rear sight inside the old swept box. The animal's own final mark is unchanged.

### Night reads

[Covered prints](../../../look-night-reads.html) · [Two passes and remaining misses](brochure/night-reads/review.md) · [Staging](../../../src/lookspage/night-reads/photo.ts) · [Clocks and root travel](../../../src/assets/looks/brochure/night-reads.ts) · [Checks](../../../src/assets/looks/brochure/night-reads.test.ts)

These instructions take precedence over **Night turns**, **The second fight** and **The guard who saves you** for the cases below. They assume the actors work at `9d93b2e3`. The kit adds `turnCall`, `circleCall` and `backAway` to `ClipName`, reuses `wait` on hunters and adds no asset keys. Tyrannosaurus is `animal.apex`. The pack rigs are velociraptor / dilophosaurus, in that order throughout. The kit changes no rules, actor state or audio.

#### Actors · clocks and placement

Call `instance.setPose(clip, seconds)` after writing the fields below. Use elapsed seconds and frames from zero at 30 Hz. +Z is forward. The actor advances the external root at grade except when `stageSave` places both actors. All listed distances and speeds assume scale 1. For a distance clock divide cumulative ground metres by uniform scale and then the listed speed. Use a clock per actor and event, including off camera. Seek directly on restore.

| Body and clip | Length, repetition and root movement | Beat and handoff |
|---|---|---|
| Four plant-eaters, breach `idle` | 4.6 s loop, fixed, with existing individual life motion | Browse from frame 0. Shift weight across the feet at 35 and 104. Go to `walk` as travel starts. |
| Stegosaurus / triceratops / gallimimus / diplodocus `walk` | 1.47 / 1.43 / .932 / 2.35 s loops, +Z at 1.5 m/s | Rear −X plant at 0, +X at about 22 / 21 / 14 / 35. Lift the snout a little and go on feeding. Stop into `idle`. Keep the species' existing flee, defence and encounter clips on their own clocks. |
| Pack `knockdown` | 14/30 s once from the hit at ≥10 m, fixed point facing the shot | Lash at 1, on the flank by 3, kick at 5, pushing up at 11. Hold the bearing through 14, join `limp(0)` or start `limpRun` at phase zero if already running. Closer hits still use `struck` into `limpRun`. |
| Pack `limp` / `limpRun` | Slow .76 / .96 s loops at 1.5 m/s. Fast .36 / .52 s loops at 5.25 / 4.5 m/s. Both along +Z. | Weak foot lands at 0. Buckle at 12%, hitch at 57% (slow frames 3 and 13 / 3 and 16, fast 1 and 6 / 2 and 9). Keep phase between speeds and use hurt `watch` on stopping. The tail trails through both beats. |
| All three hunters `turnCall` | 2 s once, clamped. Stand at the detection point with the external yaw already facing the player. | Head arrives at 8, open call at **11**, feet round by **12**. Hold the open, breathing pose through **30** in view or up to **60** unseen. Then hand to `run` or the normal `attack` windup when the rules allow it. |
| All three `wait` | 2.4 s loop, fixed and square to the player | Already back on both legs at 0. Chest rises at 18 and settles at 54. Stay visible. Go to `circleCall` to move wide or `turnCall` when selected to pursue. |
| All three `circleCall` | 1.2 s loop. Face +Z tangent to the wide route. Advance 2 m/s along it, 2.4 m per cycle. | Call open at 0 and 36, narrowest at 18 with the opposite foot down. The head keeps looking inward. Stop into `wait` in view or start `turnCall` before pursuit. |
| Pack `backAway` | 1.8 s once at ≤6 m. Cumulative travel along captured **−Z** via `backAwayMetres`. | Back step 0–10, head down by 10, plants at 16, 22, 28 and 34. Tail faces the player by 32. Walk straight out 34–54. Transfer to `walk` or `limp` at **54** as below. Beyond 6 m use the original `giveUp`. |
| Pack and man `saveSide` | 2.75 s once. Use `stageSave` and its full mirrored root tracks, including the jump. | First shot at frame 15, snap and fold by 19.2, second shot 30.9, leap 35.4, contact 46.8 and down 82.5. Hold the final paired pose and stain. Use the exact seconds below to cross cues. |

**Before the shot.** Let the low head cross the patch under the plates, shield, lifted tail brush or folded neck. Four species can browse in the breach. The mammoth is builder only. Leave `lifeSeed` in place. Skip `headOn`, player tracking and the paired eye submission on browsing animals. Their small side eye facets only catch local light. Keep the independent scripted `eat`, opening grip and real defensive reactions. A territorial plant-eater can still injure someone.

**Which one was hit.** Set `root.userData.woundSide` to the shooter's side along local X before turning at impact (−1 or +1, tie −1, whole 0 or absent). Hold through the full three seconds and until recovery or removal. It selects the weak leg, shoulder, opposite swing and dropped tail. Let death interrupt. Keep the .12 s maximum hit flash. Bypass the `pace` substitution in `gait().place` for the wounded mover. The proof suppresses the flash and includes the 1.50 s sample. Keep `travelYaw` for a moving pack hunter watching the player, signed radians from travel toward the target, limited to ±5π/6, positive toward +X. The shoulders, neck and skull turn while the hips, gait and trailing tail follow the route. Absence leaves the gait alone. Use `packFocus = true` for a focused `watch` so the sound mate does not cock its head like the injured one.

**Turn from the last bearing.** Store `root.userData.callYaw = atan2(sin(target - old), cos(target - old))` in radians on entry. Here `target = atan2(player.x - root.x, player.z - root.z)` and `old` is the last drawn yaw. Values clamp to [−π, π], default 0. Latch the delta. The rig counters the new root heading at frame 0, leads with neck and skull and pivots the feet under the body. Keep the point fixed. Bypass extra turn blends, `headOn`, `riseAndSettle`, `poseShadow` and alternate gait selection during these beats. Do not restart when the camera finds the caller. Start a positional growl at 0 with its open vowel at 11. One animal may commit. The other waits in plain view or moves wide with a call from its own position at the open beat. For the arc set `root.userData.packSide` toward the player in the tangent frame (−1 or +1, default +1). The chest leans inward and the head turns about 90° toward that side while the feet stride along the tangent. The apex can play all three poses without requiring a mate.

**Close refusal.** In the actors' door placement capture the mark and yaw facing the player at the end of `quit`. Latch the close test from horizontal range there. Start on the first `gone` tick. Choose `packSide` toward a clear turn and keep it through the pivot. Clear `travelYaw` and `watchYaw`. Hold that **initial yaw** and apply the [kit](../../../src/assets/looks/brochure/index.ts) helper from the mark on every sample. The helper returns positive unscaled metres, clamped to the clip. Move the collision root on this same track and reserve the full 1.8 s in place of the .8 s turn. If simulation already supplies this displacement, draw it once.

```ts
const distance = scale * backAwayMetres(name, seconds)
root.position.x = mark.x - Math.sin(yaw) * distance
root.position.z = mark.z - Math.cos(yaw) * distance
root.rotation.y = yaw
instance.setPose('backAway', seconds)
```

The step takes .66 / 1.33122 m, then the pivot holds position. The last 20 frames travel one more metre at 1.5 m/s. At 54 keep the endpoint, set the root to `yaw + packSide * Math.PI` once and start `walk` at **1/7 or 1/6 s**, or hurt `limp` at **1/1.5 s**. These match the last feet, hands and tail exactly. Keep straight until outside 6 m, then ease onto the return path. Count the usual 3 / 5.6 m before `lookBack` from this handoff and suppress that glance inside 6 m. Preserve the wound by key. Clear `callYaw` after the turn and clear the other temporary fields on reassignment as in [Night turns](#night-turns).

**Side rescue.** Start `stageSave` at −.50 s from the first shot, then snap 0–.14, fire again .53, take off .68, meet 1.06 and settle 2.25. The sails start 23% raised and fold to the skull through the snap. The [track table](#the-guard-who-saves-you) has the new start and shot positions. Same guard, contact, reservation and end marks. The bare ground mark directly under a stationary eye gives minimum surface distances **2.489 / 2.256 m** sampled at 120 Hz in both mirrors. The 2.5 m forward offset in `GUARD_SCENE.frame.saveSide` can stay.

The actors' `fromStruck` overwrites both placement and head after staging. On a live pack `saveSide` call **`clearSaveSide(animal, save.eye, save.yaw)` last**, after that blend and before submission, from the very first sample through takeoff, both mirrors. Pass the actual eye in world space, never the forward-offset mark. It returns the extra metres moved along the scene's forward direction. It projects every drawn vertex including each instanced foot and moves the root only enough to put the nearest plane 2.05 m ahead of the eye. All triangle interiors then clear too. Derive the pose afresh every frame. For a moving witness use the current eye on each sample requiring clearance. A late correction to the animal alone can separate the bite from the guard, so keep their shared mark clear during the jump. The photos measure the unblended authored track. The tests also force an inward displacement and a skull turn.

#### Look · holding the silhouette

1. Pose at the actual root and scale after applying `setCoat`. Force `reads = true` in `farShapes().place` for browsing `idle` and `walk`, the whole active pair including both hit clips and the new gestures. Keep the existing `NIGHT_BODY` material above 9 m and the 3D switch to `farAnimal(asset)` above 24 m through 110 m. A 24 m horizontal mark already uses the far material at this eye height.
2. Keep the native moving meshes for all seven, including unpainted animals. While far, save and disable each mesh's `frustumCulled` flag and restore with its material. Drop the painted-large-only gate in `9d93b2e3`. Keep the fade, flash, coat, 33 m scaling about the eye and 34 m plane. Depth compresses past 32 m toward 33.95 m for all seven, with approximate ordering there. Preserve normals, `paint`, UVs and the instanced limbs. The sky-facing facets, dark underside, pale bone, wet rolled flank (V=−1), wounded shoulder (3) and trailing tail (5) carry the movement. U keeps the coat, V=2 and 4 still identify the frill and horns. No extra pass, light, overlay or marker.
3. After placement use the existing `watcherGaze` and blink clock for the pack, including the three calls or holds and `backAway`. Accept null when looking away. Keep the single dim wound point, suppress through the roll, and keep the apex's ordinary facing test and `animalGaze`. No floating pair beyond a missing animal. No plant-eater eye batch while browsing.

**Cost over `3ef4635d`** (the imported night-turns kit). The five species files plus `herbivores`, `runners`, `second-fight`, `night-turns`, `night-reads` and `save` add **13,166 source bytes / 4,147 gzip**. Near and far material code in `press` and `far-animal` adds **865 / 239**. All changed runtime files including kit exports and the contract together add **14,265 / 4,395**. Concatenate each group in path order before subtracting old sizes, Python gzip level 9, mtime 0. The triangle distance sampler is proof and test code only. The optional blend correction visits the existing vertices once per corrected sample. No extra geometry, stored animation tracks, textures, lamp slots, day stencil triangles or draws. Seven draws per complete breach rig, **1,938 / 1,843 / 836 / 1,970** triangles in the herd order above, **2,189 / 2,243 / 2,348** on the hunters. Distant limbs previously culled can now reach those maxima.

### Night turns

[Compare the prints](../../../look-night-turns.html) · [Two passes](brochure/night-turns/review.md) · [Clocks and placement](../../../src/lookspage/night-turns/photo.ts) · [Pose checks](../../../src/assets/looks/brochure/night-turns.test.ts)

#### Actors lane · the moving pair and the refused door

These instructions update [the second fight](#the-second-fight) on both pack rigs. The two added clips are `giveUp` and `lookBack`. No new asset keys. The existing `watch` already knows which shoulder was hit, so it carries the wound at rest. Keep `woundSide` (−1 or +1, local X, absent or 0 for whole) from impact through the walk home. Keep its original sign even as the root turns. Use `packFocus = true` for the stand. The dipped breast, hanging tail, partly open mouth and one dull pin stay legible after the fall, including while the other animal looks across.

Call `setPose(clip, seconds)` at grade with +Z forward. Use absolute seconds, zero-based frames at 30 Hz. Where two values appear they refer to velociraptor / dilophosaurus. Every pose leaves the external root alone. All distance clocks divide ground travel by uniform scale and then by the stated speed. The actor owns position, heading and collision.

| Clip | Duration and root | Beat and handoff |
|---|---|---|
| `watch` | 4.8 / 5.6 s loop, fixed | Wound visible at frame 0. Short forward check around 63% of the cycle (frames 91 / 106). From the neutral first frame go to `rise(0)` or `giveUp(0)`. On movement start the appropriate gait. |
| `limp` | .76 / .96 s loop, advance at 1.5 m/s | From `knockdown` frame 14. Bad foot down at 0, buckle at 12% (nearest frames 3 / 3), hitch at 57% (13 / 16). Keep phase on change to `limpRun`, settle to hurt `watch` on stopping. |
| `limpRun` | .36 / .52 s loop, advance at 5.25 / 4.5 m/s | From `struck` frame 14. Same beats, nearest frames 0, 1 / 2 and 6 / 9. Hand back to `limp` at the same fraction of the loop. |
| `walk`, `run` | Existing loops. Breach walk .384447 / .904669 s, run .455 / .55 s. Follow the route at the usual 7 / 6 m/s calibration. | −X foot down at 0, +X half a stride later (walk frames 6 / 14, run 7 / 8). Keep the gait clock through a turn of the head. Stop into `watch` while following. |
| `pace` | 1.2 / 1.6 s loop, 1 m/s | Keep this side-on follower only for the whole animal across the path. The hurt version also carries the low breast and tail, but has even steps. For the hitch use `limp` with `travelYaw`. Stop at 0 or 18 / 24 into `watch`. |
| `giveUp` | .800 s once, fixed point **and heading** facing the player | From focused `watch(0)`. Feet change support at 6, 12 and 18. Eyes hold through **15**, peel away by 18, hips finish the half-turn at 22. At **24** transfer the heading to the root and start `walk(0)` or, if wounded, `limp(0)`. |
| `lookBack` | 1.000 s once, continue home on the current walk or limp | Start after a few steps. Face comes round by **8**, stays through 19 and returns by **30**. Resume the same gait at the uninterrupted time. |

**During travel.** Write `root.userData.travelYaw` before posing `walk`, `run`, `limp` or `limpRun`. Use the signed bearing from [Night bodies](#night-bodies), in radians, positive toward local +X. The rig clamps to ±5π/6 (150°). Zero commands straight ahead. Absence or a non-finite value leaves the gait alone. On the long runner it compensates for unequal X and Z scale. About 23% of the corrected turn goes into the shoulders, 42% into the neck rings and spines, and the skull finishes the aim. Hips and feet keep their course, the tail counters the chest. Keep the same shoulder across the ±π seam and ease the angle in and out. Use `watchYaw` only for the standing mate check.

In `actors.ts`, replace the skull-only `headOn` branch for moving turned pairs. Use the final drawn root yaw and target, then pose again at **the existing gait time** if placement has already sampled it. Skip the 120° cap. Let the wounded one bypass the `across` substitution in `gaits.place`. Force `reads = true` for the active pair including the turn beats. Keep the impact clips in charge until frame 14. Death interrupts. Leave the opening, ordinary saves and stun recovery on their existing clocks.

**On refusal.** At `quit` capture the mark and player-facing yaw. Set `packSide` to the turn direction (±1, default +1), clear both aim fields and settle to focused `watch(0)`. Play `giveUp` on the refusal clock. Bypass automatic heading changes and pose blends. At .8 s use captured yaw + `packSide * Math.PI` **once** with the first gait pose. Curve onto the home route during travel. Do not add another turn with the pose still active. If restoring, derive that heading from the original mark. At `gone` keep the homeward gait clock. If the view has dropped the pair, retain the captured wound and side by key and reapply them after `secondFight` clears its fields. Trigger `lookBack` once after 3 / 5.6 m at scale 1 (proof choice, roughly two whole steps). Set `packSide` toward the player in the new local frame, taking the opposite sign to the pivot on a tie. Latch it until the glance finishes. Set `root.userData.walkTime` to the current nonnegative `walk` or `limp` clip seconds on **every** sample while passing elapsed glance seconds to `setPose('lookBack', elapsed)`. Without the field, the gait uses elapsed seconds too. `woundSide` selects the limp under both door clips. The glance contributes zero travel.

Use `watcherGaze` after pose and far placement during the run, follow **and both door clips**, including after `keep` ends. Pass the returned pair unchanged to `eyePairs`, including its optional `woundSide`. A null return suppresses both pins. Keep the per-key blink clock. The sound eye keeps its copper lower edge, widening below 5.5 m of view depth. The hurt one is one dim point. Clear `walkTime`, `travelYaw`, `watchYaw`, `packSide`, `packFocus` and `woundSide` on reassignment or exit. Restore from event and distance clocks on rollback.

#### Submitting the night

Import `farAnimal` from the [kit](../../../src/assets/looks/brochure/index.ts). In `farShapes()` change only the per-instance material factory from `new MeshBasicMaterial(...)` to `farAnimal(e.asset)`. Keep the existing colour, opacity, coat mix, flash and near material restoration. Call `setCoat(instance, coat)` before posing and keep passing that same coat to `shapes.place`. As in the [proof](../../../src/lookspage/night-turns/photo.ts), save each mesh's `frustumCulled` flag beside its original material, set it false for the painted large or colossal animal while far and restore it with the material. A neck or horn can lie entirely past the camera plane even with the root submitted.

Keep `NIGHT_BODY`, the 34 m plane and the existing 3D `FAR_SHAPES` switch above 24 m through 110 m. Reset position and scale from the actor before each placement. Keep scaling about the eye to 33 m. Only distant painted leaders compress vertex depth past 32 m, approaching 33.95 m without changing projected X or Y. Nearer scenery still occludes them. Depth ordering within the final two metres is approximate. The proof swaps the factory result onto the posed meshes after placement to exercise it without changing game code.

The far level uses the **native moving silhouette** and reduces the shading to dark legs and underside, a middle tone and a band of the coat on sky-facing facets. This keeps the gait, real pose and sightline. Unpainted large animals keep the flat material appearance. The pack's far material keeps a copper-red return on existing wounded shoulder facets. No added light or billboard.

| Kit name | What remains at distance |
|---|---|
| `animal.triceratops` | Dished frill, dark scalloped rim, two pale brow horns of unequal length and low nose horn. Widen the shield 30%, raise it 24% and splay the tips in the vertex shader. V=2 and 4 on the night head distinguish shield and horns. |
| `animal.stegosaurus` | Alternating high plates and broken tip above the back band, low head and pale tail spikes. |
| `animal.diplodocus` | Both complete flexible spines, a narrow bright upper neck, long tail, high shoulder and four dark legs. |
| `animal.apex` | Heavy brow, open jaw and pale tooth row, two leg columns and the long counterweight. |

**Measured against `b1a0c1f3`.** Shared moving rigs, gaze and near ink (`night-turns.ts`, `runners.ts`, `second-fight.ts`, `gaze.ts`, `press.ts`) add **8,299 source bytes, 2,698 gzip**. The far material, triceratops and kit export add **3,363 / 1,369**. All changed runtime sources including the contract add **11,730 / 3,806** together. For each group concatenate in path order and subtract the old size, Python `gzip.compress` level 9, mtime 0. The two far shader variants reuse existing attributes and replace the plain far draw. No new geometry, animation tracks, maps, point slots, passes or draws per rig. Seven draws each, **2,189 / 2,243** breach triangles on the hunters and **1,843 / 1,938 / 1,970 / 2,348** in the table's order. A previously culled part can now be submitted up to those maxima. Builder and day stencil counts are unchanged.

### Night bodies

[Compare the prints](../../../look-night-bodies.html) · [Two passes and remaining problems](brochure/night-bodies/review.md) · [Placement and clocks](../../../src/lookspage/night-bodies/photo.ts) · [Bank checks](../../../src/assets/looks/brochure/bank.test.ts) · [Pose checks](../../../src/assets/looks/brochure/night-bodies.test.ts)

#### Look lane · water

Use **`prop.rail.bank`** at grade on the dry side of every exposed blocking `water:` box. Timber gives the eye a continuous stop and a deliberate break at each crossing. Existing banks already have plants the player can walk through. The pale bevel, iron strap and dark kick plank repeat in either direction. By day the same cut takes plain cream and sea paint, with no warning colour or separate submission.

1. Use the water pieces from [railCaps.ts](../../../src/core/view/railCaps.ts). Keep its wet-neighbour test and collinear joins. Put each centreline **0.40 m outward** along the dry normal from the box face. Keep the water collider unchanged. In `7a1df32e`, `SITE_EDGE.gap` is .05 m. Adding half the .40 m depth of `fence.light` gives the old .25 m offset. Set the **water** offset to .40 m at source, or move those runs .15 m farther out if the normal is available. Leave the site perimeter alone.
2. Intersect the two offset lines of a real box corner and trim or extend both to the same point. Preserve open spans at bridges and fords. Omit the corresponding water caps from `createRailCap` (currently the runs carrying `posts`) and suppress coincident `bankRail:` dressing. Keep the other caps. Never infer a crossing from the painted shoreline.
3. For joined endpoints A and B let `u = (B − A) / length` in XZ. Use variant **0**, span pivot, +X along the run, yaw `atan2(-u.z, u.x)`. Place centres at A + u times 1, 3, 5 … m. Each 2 m bay ends on half of a .12 m square post. Two halves close the joint, with no intermediate copy. Top 1.14 m, posts 1.16 m. For a fractional end, keep the interior spacing and split the length adjustment between the outer bays. To preserve post width, shift each end of a custom bay of length L by `sign(x) * (L - 2) / 2` in local X, since only the planks span the middle. Give each custom length its own batch key.
4. Add variant **1** once at each open endpoint and variant **2** once at each shared right angle. These are square sleeves on the joint itself, 1.20 m high. Use unit scale, no further span expansion. Allow .16 m each side for the widest end cap when laying out a clear opening. Batch by variant with `batchCopies`. Keep normal distance culling and the 34 m camera plane. Only `tile.bankRail` reduces the veil over the last silhouette, including fragments of a submitted bay beyond the radial fog edge.

#### Actors lane · fixed roots

Use scale 1 and +Z forward. Call `setPose` with absolute elapsed seconds. Frames below start at zero at 30 Hz. Hold position **and heading** through each beat. Let the poses take priority over automatic head turns, pose blends and generic hit reactions. Keep the usual coat, call `farShapes().place` with `reads = true` after posing the pack, and clear the root fields when reassigning an actor.

| Pose | Time and playback | Beat and handoff |
|---|---|---|
| `knockdown` on both pack hunters | 14/30 s (.467), once | Nonfatal impact 0, recoil 1, on the side by 3, foot kicks 5, pushes up 11–13, exact `limp(0)` at 14. Keep the last pose until travel starts. |
| `feint` on the velociraptor | 15/30 s (.500), once | From `warn(CLAW_WAIT.warnSeconds)`, reach 6, teeth meet **7**, part after 10, exact `warn(0)` at 15. |
| `watch` with `root.userData.watchYaw` on both | Existing 4.8 / 5.6 s loop, raptor / dilophosaurus | Bearing follows the parameter immediately. In the prints the head turns over frames 0–9, holds through 16 and returns by 25 on the continuing watch clock. Ease back to zero before clearing. Use the existing `watch(0)` to `rise(0)` join for a warning. |

**Wound.** In `wounded` select `knockdown` on the far pack wound in place of `struck`. The old reaction and its `limpRun` join remain available for close hits. Choose `woundSide` as in [the second fight](#the-second-fight), retain it through the limp and let death interrupt. Face the shot throughout the fall. Skip the old frame-10 turn out. Keep any hit flash brief (at most .12 s, including at distance) so the flank and kick remain visible. The prints omit flash to test the body alone. The planned .47 s `WOUND.staggerSeconds` covers this pose. That field is absent on this branch. Until it lands, hold the drawn root at the impact point as in the existing fallback. Then resume the rules' travel, turning onto the retreat and starting the limp at phase zero. Keep the phase when the gait switches to `limpRun`.

**Opening.** In `waiting` use the existing 1.30 s of `warn`, then .50 s of `feint` in place of the coil. Repeat that pair every 1.80 s only while held at bay. The opening has no stance override. Stop the pair immediately on release. The jaw closes 1.04 m short of the level eye at 2.5 m and has no damage event.

**Look.** Supply a finite signed angle in radians before posing `watch`. From root to target use world XZ delta `dx,dz` and root yaw `r`. Set `watchYaw = atan2(dx*cos(r) - dz*sin(r), dx*sin(r) + dz*cos(r))`, positive toward local +X. The rig compensates for the longer hunter's unequal axes and limits the turn to ±2.62 rad (150°). Pick one shoulder if the target crosses directly astern. Keep `packFocus` and `woundSide` as appropriate. Zero locks straight ahead, deleting the field restores normal search. Bypass `headOn` during the override. Use only the result of `watcherGaze` after posing, even when it returns null. The pins go out on the turn away.

**Cost against `7a1df32e`.** A 200 m straight is 100 × 52 plus two × 48 = **5,296 triangles, two batched draws** before culling. The old isolated cap with 101 posts cost 1,224 triangles in one merged draw, a difference of 4,072 triangles and one draw for that run. Each corner adds 48 triangles and shares a third key. The optional day stencil takes 604 triangles on the straight. No new maps, lamps or animation tracks. Both rigs retain seven draws, 2,189 / 2,243 night triangles and 2,224 / 2,278 by day. The shared rig changes in `living.ts`, `night-bodies.ts`, `runners.ts` and `second-fight.ts` add **4,839 bytes of source, 1,573 compressed**. Including the bank asset, `ink.ts`, `press.ts` and the contract gives **7,939 bytes, 2,748 compressed** in all. Concatenate in path order and compare Python `gzip.compress` at level 9, mtime 0.

### A raptor's warning

[Compare the prints](../../../look-raptor-display.html) · [Measurements and second pass](brochure/raptor-display/review.md) · [Rise, cry and strike](brochure/raptor-display/beats/at-15m.png) · [Outline test](../../../src/assets/looks/brochure/raptor-display.test.ts)

**R165.** The velociraptor raises four quills up and back from the skull along the nape. Their X coordinates stay fixed. The split tail tip flushes with them, clear of the jaws in profile and moving with the striker's lash. The dilophosaurus opens a broad pleated collar behind the jaw. Its paired sails rise above the rim, one slightly forward so the pair breaks the outline in profile. Both still fold inside the resting catalogue dimensions.

**Game lanes need no change.** The 1.83 multiplier lived entirely in the kit and is gone. Keep the existing scale, facing, stance, life seed, eye batch, clip clocks and `mantle` flag. Pose before `farShapes().place` as today. The material swap beyond 24 m in 3D keeps the posed vertices and drops the red. No new key, parameter, light or draw. The standard warning and shadow step show the full display on the first tick. In [the second fight](#the-second-fight) it lifts over frames 5–9 of `rise` and 21–25 of `mourn`, then stays up through the handoff. Keep counting down `attack` through the rear, coil and last second. The flush stays on until launch. It also appears on mantled `eat`, all three pack saves and the large raptor's `stunFall`. In pack saves the quills lift a third of the way to clear the existing 2.1 m headroom (2.083 m peak sampled at 60 Hz). No change to guard contact or recovery.

**Cost against `34690f3d`.** The two animal files, `motion.ts`, `runners.ts` and `second-fight.ts` add 1,337 source bytes, 491 compressed. Including the day flush in `press.ts`, the runtime delta is **+1,411 bytes, +476 compressed** (concatenate in path order, Python `gzip.compress` level 9, mtime 0). The new cuts save 12 triangles on the raptor and 10 on the dilophosaurus in both looks. The quills replace the cheek tufts. Flat sunspots and eight-sided sails pay for the collar. Seven draws each, unchanged day stencils, no new texture bytes, mesh attributes or animation tracks.

### The second fight

[Step through both passes](../../../look-second-fight.html) · [What I saw](brochure/second-fight/review.md) · [Staging example](../../../src/lookspage/second-fight/photo.ts) · [Pose checks](../../../src/assets/looks/brochure/second-fight.test.ts)

For R162 behind `&fight=wound`, only on `animal.velociraptor` and `animal.dilophosaurus` acting in a pack. The kit supplies the poses and the eye treatment. The actors, look and sound lanes still have to select them. Keep the ordinary night, guard scenes, large raptor recovery, deaths and apex rise on their own clocks. New clip names are `mourn`, `struck` and `pace`. These two rigs also gain `rise`. No new asset keys.

#### Actors and sound

Use `animal.setPose(clip, elapsedSeconds)` at scale 1. Frames below count **from zero at 30 Hz**, so the final sample of a 14-frame interval is frame 14. All four leave the external root unchanged. Put the root at grade with +Z forward. The table gives the actor's travel. Keep the same `stance` and `lifeSeed` through handoff. The joins include those offsets, both feet, wrists, jaw and crown. Give these gestures their own clocks through `riseAndSettle`, `headOn` and `hitRead` so another blend or head turn cannot overwrite them.

| Clip | Seconds, raptor / dilophosaurus | Playback and external travel | Beats and exit |
|---|---|---|---|
| `mourn` | 64/30 both (2.133) | Once, fixed point and heading. The rig steps in and pivots internally. | Nose down 9, lift 13, second touch 18. **Start the cry at 25** (.833 s). Hold the note through 53, lower into `warn(0)` at 64. |
| `struck` | 14/30 both (.467) | Once, recoil over the feet. Keep the impact heading through the buckle. | **Round at 0**, full recoil 2, knee gives 7, head turned to wound 8, catch 12, `limpRun(0)` at 14. |
| `rise` | .800 both | Once, advance .480 / .96816 m along +Z with `riseAdvance` below. | `watch(0)` at 0, gather 3, arms out 9, full height 10, long step lands **13**, follow foot down 21, `warn(0)` at 24. |
| `pace` | 1.200 / 1.600 | Loop, translate along +Z at 1 m/s. A stride is 1.2 / 1.6 m. | Stop and restart with both feet down at **0 or 18 / 0 or 24** respectively. Hold the same phase or settle to `watch` for a longer wait. |

Set these fields on `animal.root.userData` **before** posing. Clear them on reassignment, rollback or leaving this fight. The signs refer to the rig's local X axis. For world bearing θ, local +X is (cos θ, −sin θ) in XZ. Dot this with the vector from the animal to the point of interest to choose a side.

* **A mate falls.** Use `packSide` (−1 or +1, default +1) toward the body. Face the root toward the player and choose a spot beside the fallen head. The low snout reaches local [side × 1.415, .532, .506] m on the raptor and [side × 2.218, .862, .991] on the longer animal. Place against the actual downed head after its throw. For the exact photographs, relative to the caller, `packSide = -1`, the fallen `death(0)` root is at XZ [−1.29, −.86], yaw .82 rad, or [−1.08, −1.05], yaw .287 rad respectively. Both are about 1.5 m away. The first touch needs a body on the ground. During the .9 s fall use the approach to reach the mark, starting the clip no earlier than .6 s into that fall. Keep the approach and pivot in view. Go directly from the warning pose into pursuit irrespective of ammunition.
* **A round wounds.** Capture `woundSide` (−1 or +1, default −1 for recoil and limp) toward the shooter in the **pre-turn** frame on the nonfatal hit. Break a head-on tie with −1. Keep it on the same limb through `limpRun`, `limp`, `pace`, `watch` and `rise`. Omit it or use 0 for whole watchers. The short plant and hitch mirror with the wound. The same flag stains a few existing shoulder facets in the light and clears them on reset. Start once on the actual hit tick. Skip the generic stunned fraction, knock and look-back. Use at most the first .12 s of white flash (`HIT_READ.recoilFlashSeconds`) **over** the start of this clip. The longer hit flash would hide both the fold and the catch. Turn out after frame 10 toward the retreat path. Advance `limpRun` by ground metres / 5.25 or / 4.50 at scale 1, even when the rules set a different speed. A killing hit interrupts with ordinary death.
* **A pair waits.** For a standing follower, face +Z toward the player, set `packFocus = true` and run `watch` on its individual clock. This keeps an ordinary head cock from counterfeiting a wound. A moving follower faces along its path. Set `packSide` toward the player and play `pace` by ground metres / (scale × 1 m/s), retaining phase. The chest leans in and the head holds on the player. On a stop freeze travel immediately, settle to the nearest plant over `GAIT.stillSeconds` (.1 s) and remember the plant for restart. Keep the blink clock running. For a rise from mid-stride or mid-watch, bring the heading and pose into `watch(0)` through the first three frames of the gather.
* **Coming in.** The rise is the first .8 s of the existing three-second warning. Start the hiss at 0, then run `warn` with `elapsed - .8` from frame 24. Reserve room for the step. Position from the starting mark each tick using the kit's `riseAdvance(name, seconds): number` in metres along the initial facing, multiplied by uniform scale. This is cumulative through frame 20. Count it once and retain the end position through the warning. If the rules already supply the step, use their position. The long step is what frees the wrists from a rail as the tail sweeps sideways.
* **Sound.** The kit exports `fightFrames` with `hit: 0`, `touches: [9, 18]`, `cry: 25`, `plant: 13`. Trigger a single positional cry on crossing 25 on the mate's clock, sustaining roughly .97 s. The brief hit sound belongs to the struck animal at 0. Key by actor and event tick, skip expired cues on restore and leave the following loop silent. No audio is baked into these assets.

#### Look and eyes

Pass `reads = true` to `farShapes().place` for these active poses and focused `watch`, with the animal's own coat. Keep the existing `NIGHT_BODY` darkening from 9 to 15 m and `FAR_SHAPES` for a root farther than 24 m in 3D. A root 24 m away across level ground is already across that boundary at eye height. At that range the shape can lose its crest colour.

Import from the [kit](../../../src/assets/looks/brochure/index.ts). The hook is a **parameter on the existing point batch**. It survives the far material swap and preserves the projected height, separation and slope of the two posed `tile.pin` centres. Each point prints one warm pixel with a darker copper pixel under it. No lamp, glow, sign, texture or extra pass.

```ts
function watcherGaze(
  name: 'animal.velociraptor' | 'animal.dilophosaurus',
  root: THREE.Object3D,
  eye: { x: number; y: number; z: number },
  seconds: number,
): Gaze | null
```

Use only on visible following animals in `watch` or `pace`. After placement and pose, pass the camera world position and continuous night seconds plus a stable per-key offset in [0, 5.3). Push the returned pair once into the existing `eyePairs` list if present. Suppress the ordinary pair for that actor even on a null return. The hook checks the skull's +Z against the camera within 70°, so a side-on body can still look at you. It closes both eyes for [3.20, 3.34) s every 5.3 s. Depth is checked per pin. On the rise return to the normal warning and approach eyes. Clear pairs each frame. Keep dead, stunned and feeding eyes out. A wounded watcher drops its breast and holds a .56 rad head tilt in the rig itself, so the cue travels with the head.

**Measured cost.** Against `da426c94`, the shared rigs add **10,201 bytes of source, 3,238 compressed** across `motion.ts`, `runners.ts` and `second-fight.ts`. Adding `gaze.ts`, `index.ts` and the contract brings the runtime change to **11,776 bytes, 3,741 compressed**. For each figure concatenate in path order and subtract the prior size, using Python `gzip.compress` level 9 with mtime 0. No animation tracks, new mesh attributes or texture bytes. The cost check still measures 2,236 / 2,201 triangles for raptor and 2,288 / 2,253 for dilophosaurus (builder / breach), seven calls apiece and 936 / 1,064 extra day stencil triangles respectively. The eye batch takes two points per watcher in its existing draw.

### Animals that answer

[Play and step the rigs](../../../look-answers.html) · [Review both passes](brochure/answers/review.md) · [Motion checks](../../../src/assets/looks/brochure/answers.test.ts) · [Paint and paper checks](../../../src/assets/looks/brochure/coats.test.ts)

#### Actors

These are ordinary live encounters. [Guard saves](#the-guard-who-saves-you), stun, recovery with `hurtWalk` and `hurtRun`, death and the player's own .38 s hand reaction keep their existing clocks and take priority. The animal clips add three names to the contract, `watch`, `limp` and `limpRun`. The hands already use the name `flinch`. No new asset keys.

Call `animal.setPose(clip, elapsedSeconds)`. All four clips leave the root fixed at grade with +Z forward. The table gives `clipLength(clip)` in seconds at normal playback. A dash means the rig lacks that clip.

| Breach rig | `flinch` once | `watch` loop | `limp` loop | `limpRun` loop |
|---|---:|---:|---:|---:|
| `animal.triceratops` | 0.400 | — | 1.144 | — |
| `animal.stegosaurus` | 0.400 | — | 1.176 | — |
| `animal.diplodocus` | 0.400 | — | 1.880 | — |
| `animal.apex` | 0.400 | — | 1.320 | — |
| `animal.velociraptor` | — | 4.800 | 0.760 | 0.360 |
| `animal.dilophosaurus` | — | 5.600 | 0.960 | 0.520 |

**A round lands at frame 0.** Key the struck animal and shot tick once per nonfatal round. Include `headline` when hit as well as `actor:…` in [hitRead](../../../src/game/fp/actors.ts). Prefer the actual target key when available. A lingering muzzle and blood pair must never restart the clock. Trigger one positional hurt cry at the hit, skipping past cues on restore. The kit supplies the pose only. At 30 Hz the chest is fully back on frame 3 (.08–.13 s peak) and the animal stands again on frame 12. For a rig offering `flinch`, play it through .40 s in the living branch of `hits.place`. Skip the fraction of `stunned` and the extra `HIT_READ.knockMetres` push. The breast already recoils over planted feet. Head lift and a late tail flick carry the shock on either flank, so the same pose works from both sides.

Let the head turn to the shooter as the animal recovers. Set yaw **after** posing and before reading the eyes. In the current draw order `watchYou` precedes `hits.place`, which rewrites the pose. Preserve pitch and roll. Split yaw across `neck` and `head` on the plant-eaters, and use `skull` on the apex. Keep the ordinary heading and collision root.

**Waiting pack.** Give the member holding back `watch` on a continuous clock plus a stable per-key offset in seconds. Include it in the standing transitions in `riseAndSettle`. The eyes track across the approach, the head cocks and one foot sets out and comes back at 56–83% of the cycle. The root stays put. Staggering phases keeps the pack from lunging in unison. Keep the real warning, strike and leap on their own cues. Count watching and moving hunters in the existing `NIGHT_BODY` treatment and retain `farShapes` beyond 24 m.

**Wounded retreat.** When the rules send a wounded animal away, face along its path. Move the root in world space. Use `limp` at 1.50 m/s for all six, or `limpRun` at 5.25 m/s for the raptor and 4.50 m/s for the dilophosaurus. These are stride calibrations from `LARGE.wanderSpeed` and `SPECIES[species].breach.speedWorld * SAVE.damagedPace` in this checkout, which has no `GAIT` table. For another speed, advance clip seconds by ground metres travelled divided by (uniform scale × calibration). Preserve the fraction through the stride when switching gaits. The −X hind foot lands at phase zero, the hip gives at 12%, and the sound leg carries the long step. Keep the same weak side through the escape. No new hit cue on a loop.

#### Coats and letters

Import [`setCoat(animal: AssetInstance, coat?: Coat | null): void`](../../../src/assets/looks/brochure/coats.ts), `coatInk` and type `Coat` from the [kit](../../../src/assets/looks/brochure/index.ts). The six keys are `sand`, `rust`, `moss`, `slate`, `ochre` and `ash`. Use `coatInk` for swatches. An omitted or null coat restores the original. Check that the saved string is one of the six names before applying it.

```ts
const name = pen.coat
setCoat(animal, name && Object.hasOwn(coatInk, name) ? (name as Coat) : null)
```

Use the coat parameter on a fresh instance in place of the day vertex recolouring. Apply on creation, repaint, restore and any change of variant or look, before batching. Carry the pen ID and coat to its own loose animal or headline so another pen of that species keeps its own hide. Include coat in the `batchCopies` key and regroup on change. Each `batchPack` needs a single coat. Keep independently deforming rigs separate as before.

The parameter leaves the variant free for the distant pen pose (81) and the day-only mammoth (0/1 and 81/82). The unused U coordinate on these cuts selects the tin. The shader picks dark, body and pale values from the original markings, preserving RGB, surface IDs, eye pins, teeth, red warning surfaces and the prone finish in V. Paint returns more light in a lamp pool at 20 m. Unlit ground stays black and the distant silhouette stays colourless.

For a note below the number use [`stationery(party, 'tall')`](../../../src/assets/looks/brochure/ui/letters.ts) at **352 × 232** for founders, welfare, investors, ministry, tourism or underwriters. In `fbScreen.ts` give the SVG the entire card and remove the 144 px crop and plain foot. Keep the seal at (13,9), 62 × 62, count row at (27,114) and date at (253,95), 76 × 59. The rule at y = 165 clears the tilted date. Start live note text at (27,174), width 300, 13 px bold Arial on a 16 px pitch. Set `white-space: normal` and drop the old `.note.slip` placement. The investors’ current note uses all three lines. The fold and coloured corner move down with the foot. Keep the default or `false` for 352 × 174 and `true` for the 586 × 52 strip. All text and numbers in the proof are overlays.

**Cost.** Against `6a87b742` the fourteen procedural clips add **10,610 bytes of rig source**, **3,197 bytes compressed** with Python `gzip.compress` at level 9 across `answers.ts`, `herbivores.ts`, `runners.ts`, `assets/animal.apex.ts` and `assets/animal.diplodocus.ts` concatenated in that order. Including the contract, coats and letters, the changed runtime sources together add 13,797 bytes, 4,237 compressed in path order. These are source deltas. No animation buffers, new attributes, texture bytes, triangles, stencil geometry or extra calls per animal. [Measured limits](#measured-limits) still hold at seven draws per native rig and one for the distant day pose. Different coats in a shared herd can split a batch.

### The guard who saves you

[Play or step the saves](../../../look-guard.html) · [Two photographic passes](brochure/guard/review.md) · [Tracks and placement](../../../src/assets/looks/brochure/save.ts) · [Checks](../../../src/assets/looks/brochure/save.test.ts)

For these saves this replaces the witness turn, `stageHit`, `fallShare` and the rifle handoff below. The player keeps their view, movement, hands, rifle and ammunition. Existing hurt clears when the man's scene ends. For the four large animals and the player's hit use [the new clock and variants](#large-animals-and-the-players-own-hit). No new player hit, recoil, shake, red wash or death beat. Let the player look away. Never steer them back.

**One event.** Pick an open approach as the hunter closes. Bring its normal rush to the first animal mark in view, then use one clock for the rest. This solves the case where the attacker used to land behind the player. Never transplant a visible hunter from another position on the shot tick. Record the attacker key and species, roster id, clip, mirror, start tick, ground point under the eye and Three camera yaw at the start. Keep these through restore. The crossing, bite and fall play at scale 1 even if the player walks on. Use unbatched breach instances of `person.detail` **12 + roster index** and the actual attacking animal. For pack saves both take the **same clip name**. Keep one instance per key. Suppress ordinary approach offsets, tracking, stance, interpolation between placements and the old follow-up feeding pose while staged.

**Clock.** All times below are seconds from the first shot. Start both clips **0.50 s earlier**. The old `attack` retracts into its coil and `leap` closes its jaws on landing. Instead each save opens on its own half-second threat. The runner comes in with both eyes on the player, opens its mouth and snaps the skull sideways before the feet turn. For the [revised side rescue](#night-reads) even the closest surface stays over two metres from the saved eye. At the shot end the player's threat, turn off the incoming eye pair and direct the attack at the guard. Sound the shot offscreen at the guard's muzzle, then the moving boots, the listed second shot where applicable, contact at the meeting and the fall. Reserve the member once. Mark the loss on contact. The two pack species die with the member. The apex takes damage and stays alive.

| Shared clip | Shot | Head snap | Guard enters | Body turns | Fires again | Leap or lunge | Meeting | Both down | Full clip |
|---|---:|---|---:|---|---:|---:|---:|---:|---:|
| `saveSide` | 0 | 0–.14 | .25 | .16–.68 | .53 | .68 | 1.06 | 2.25 | 2.75 |
| `saveShoulder` | 0 | 0–.14 | .28 | .15–.61 | — | .61 | .92 | 2.10 | 2.60 |
| `saveAhead` | 0 | 0–.14 | .28 | .16–.80 | 1.02 | 1.23 | 1.62 | 2.85 | 3.35 |
| `saveApex` | 0 | 0–.19 | .33 | .21–1.07 | .80 | 1.07 | 1.36 | 2.65 | 3.15 |

Entry is the first sample with the centre of the guard's head inside the proof lens, rounded to hundredths at 40 Hz. His barrel or cap can enter earlier. Only the shot and contact times are cues. The side run gives him time to fire from the hip without stopping and fall on his back. The shoulder pass is shortest because the guard and shield pass right by the eye. He blocks at 1.96 m and falls face down. The longer wheel gives the distant man time to advance, plant at .96, fire from the shoulder and twist onto his side. The apex staggers twice, bites before it drops and takes longer to push itself up than to fall.

**Placement.** Coordinates below are (right, ahead) in metres from the saved eye projected onto grade. Each triple of points is **start at −.50 → shot at 0 → settled base**. Heights are relative to grade. Positions refer to the base under the hips, so a muzzle is much closer. The pose, yaw and travel between points are in `stageSave`. At yaw zero ahead is world −Z. For Three yaw a, right is (cos a, −sin a) and ahead is (−sin a, −cos a) in XZ. Set `mirror` to true to enter from the right, reversing right offsets, yaw offsets and the models' local X together. Keep the sign on each root. The player and the park never mirror.

| Clip | Guard | Velociraptor | Dilophosaurus |
|---|---|---|---|
| `saveSide` | (−5.50,2.42) → (−3.28,2.68) → (−1.02,4.38) | (.22,4.05) → (.17,3.72) → (1.03,4.86) | (.20,5.32) → (.15,5.21) → (1.97,5.13) |
| `saveShoulder` | (−.85,−2.40) → (−.73,−.64) → (−.96,4.25) | (.27,2.68) → (.19,2.04) → (1.16,4.49) | (.23,4.80) → (.19,3.92) → (2.25,4.94) |
| `saveAhead` | (−8.36,6.53) → (−6.43,6.22) → (−1.64,7.20) | (−.18,2.68) → (−.14,2.04) → (.76,6.44) | (−.16,4.80) → (−.12,3.92) → (1.86,6.17) |
| `saveApex` | (−6.85,3.63) → (−4.52,3.74) → (−1.23,4.34) | **Tyrannosaurus** (0,8.84) → (0,7.50) → (3.32,9.28) | — |

**Ground.** Test level, unobstructed ground and an open view to the meeting. Each cell below is **left / right / ahead / behind** in metres from the saved point. Exchange left and right for the mirror. These conservative rectangles include the run-in, tail swing, dropped gun and stain. They are available as `saveClearance[hunter][clip]`. Keep 2.1 m of headroom for a raptor, 3 m for the sails and 6.4 m for the apex including recovery. A narrow path favours the shoulder, a wide verge the side and a deep open forecourt the wheel. If no approach fits, find the opening earlier in the rush. A turn of the player's view never fixes blocked ground.

| Clip | animal.velociraptor | animal.dilophosaurus | animal.apex |
|---|---|---|---|
| `saveSide` | 6.1 / 2.7 / 5.9 / 0 | 6.1 / 5.9 / 8 / 0 | — |
| `saveShoulder` | 2.6 / 2.6 / 5.5 / 3 | 2.6 / 5.1 / 8 / 3 | — |
| `saveAhead` | 8.9 / 2.5 / 8.2 / 0 | 8.9 / 5.5 / 8.2 / 0 | — |
| `saveApex` | — | — | 7.3 / 7.8 / 16.2 / 0 |

**Draw.** Import from the [kit](../../../src/assets/looks/brochure/index.ts). Supply the common event clock from simulation ticks, with interpolation to the display time. The helper applies both elapsed clip times including the lead, horizontal travel, yaw and the airborne arc. The optional last instance is one existing `prop.fall`. It grows under the guard over the last .39 s. The rifle leaves his hands and settles independently **inside** his clip. Omit `fallenPieces` and any separate `prop.rifle` for these saves.

```ts
const t = (tick - startTick) / ticksPerSecond - windUp
const { down, again } = saveBeats[clip]
stageSave(guard, animal, hunter, clip, mark, yaw, t, mirror, stain)
if (clip === 'saveApex' && t > down + stunSeconds)
  animal.setPose('rise', Math.min(riseSeconds, t - down - stunSeconds))

const crossed = (beat: number) => previousT < beat && t >= beat
const spill = saveFlash(guard, flash, crossed(0) || (again !== null && crossed(again)))
```

Use one world `fx.muzzle` instance for `flash`. Reserve the returned spill once in the existing nearest 16 for the first draw crossing a shot, then pass false. Do this after posing, before culling the offscreen man. Skip past shots on load. Keep the player's normal ready carry, including the pressed depth layer. In `heldEntities` bypass the defended `HANDS.drop` during these clips. Keep the player's own actions live. Preserve both UV components for the low glancing reflection. Suppress dead and stunned gaze.

**Persistence.** Clamp the paired pose at `down` and retain both keys and the stain for the night, including across later saves and reloads. Cache the settled pose. Clear on rollback before the event or night reset. In the original guard proof for `animal.apex` alone, hold that exact last pose for the game's stun (20 s in the proof), then run `rise` at the same base and yaw for **3.80 s**. Return the animal to live movement at that point. Retain the guard, rifle and stain. Stop placing the hunter from this record once it is mobile. The hold is outside the clip so the rules can change its length.

#### Large animals and the player's own hit

[Play the four saves and the flinch](../../../look-stun.html) · [Photographs and review](brochure/stun/review.md) · [Staging](../../../src/assets/looks/brochure/stun.ts) · [Checks](../../../src/assets/looks/brochure/stun.test.ts)

Use **`stageStun` for all four** on a guard save, including an animal acting as the big one. This replaces the shared clip, fixed apex hold and feeding instructions for these encounters. The earlier `saveApex` and `rise` remain available for the older proof. Keep the three pack saves as drawn. In [species](../../../src/core/data/species.ts) the dilophosaurus is fodder, the gallimimus flees and the gentle diplodocus can step on a player underfoot. Use its stamp only for that encounter. Leave the decision to attack to the game.

**Actors.** Same fixed ground mark, eye, yaw, scale, mirroring, roster variants, approach and flash rules as above. Aim the run at the first mark before handing over. Save the species, instance keys, roster id, mirror, mark, yaw, start tick and hold length. End the incoming threat and eye pair on the first shot. Apply damage once at the first shot and spend the reserved member at contact. The second shot is part of his action. Both shots are his. Keep the animal alive and suppress tracking and feeding through recovery.

| Breach animal | Blow and detail clip | Shot | Enters | Second shot | Last drive | Contact | Man lands | Both down | Hold | Rise | Hurt walk / run in m/s |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| `animal.triceratops` | Broken brow horn · `thrown` | 0 | .33 | .80 | 1.03 | 1.36 | 2.07 | 2.65 | 20 | 3.80 | .90 / 4.80 |
| `animal.stegosaurus` | Outer tail spike · `trampled` | 0 | .35 | .80 | 1.03 | 1.36 | 1.90 | 2.65 | 20 | 3.80 | .90 / 2.10 |
| `animal.diplodocus` | Near forefoot · `trampled` | 0 | .35 | .80 | 1.03 | 1.36 | 1.90 | 2.65 | 20 | 3.80 | .90 / 1.50 |
| `animal.apex` | Jaws at the collar · `thrown` | 0 | .33 | .80 | 1.07 | 1.36 | 2.07 | 2.65 | 20 | 3.80 | .90 / 3.00 |

The clock reads seconds from the first shot. Hold and Rise give durations. Both actors start at **−.50**. The animal takes `stunFall` and the man takes the listed clip for **3.15 s**. Use `stunHold` for eight 2.50 s breaths, then `stunRise` from +22.65 through +26.45. The long rise gives the player time to recognise the lifting head before the animal can move. The game sets the hold length. The helper fits whole breaths to it so even a shortened stun ends on the exact start of the rise.

| Guard clip | Start → shot → meeting → settled base in (right, ahead) metres | Flight and landing |
|---|---|---|
| `thrown` | (−6.85,3.63) → (−4.52,3.74) → (−.66,4.72) → (−1.87,4.49) | .71 s over his heels, 1.23 m to his back |
| `trampled` | (−6.85,3.63) → (−4.52,3.74) → (−.76,4.57) → (−1.95,4.44) | .54 s across the line, 1.20 m face down |

The guard fires in stride. On the front approach he sets his feet at 1.21. On the side approach the hit interrupts his step. Keep his animated rifle, the body and one `prop.fall` in place after +2.65, including after restore. The arc and horizontal throw are in the placement helper. The clips supply the grips, twist, release and floor contact. Never submit an extra rifle.

| Animal | Start → shot → settled base in (right, ahead) metres | Final yaw offset | Clear left / right / ahead / behind / height in metres |
|---|---|---:|---|
| Triceratops | (0,7.92) → (0,5.54) → (2.12,7.31) | −.93 | 7.3 / 5.6 / 12.8 / 0 / 4.1 |
| Stegosaurus | (−.13,6.95) → (0,5.37) → (.46,7.17) | 1.48 | 7.6 / 5.5 / 11.5 / 0 / 4.8 |
| Diplodocus | (0,9.46) → (0,8.18) → (.96,7.98) | −.14 | 7.6 / 6.5 / 22 / 0 / 8 |
| Tyrannosaurus | (0,8.84) → (0,7.50) → (3.32,9.28) | −.40 | 7.3 / 7.9 / 16.4 / 0 / 6.4 |

Use `stunTracks[species].clearance` on level ground through the rise. Yaw is in radians. Mirror the sides and yaw together. Keep the sightline to the man clear. The tail and folded neck explain the extra width even where the meeting is close. Check the onward path separately once the animal stands.

```ts
const t = (tick - startTick) / ticksPerSecond - windUp
const mobile = stageStun(guard, animal, species, mark, yaw, t, mirror, stain, stunSeconds)
const crossed = (beat: number) => previousT < beat && t >= beat
const spill = saveFlash(guard, flash, crossed(0) || crossed(stunBeats.again))
```

Call through the first true `mobile` result. Resume from the animal’s last root transform and `hurtWalk` at zero. Stop applying the record to a mobile animal. On a later load reconstruct the guard and stain with the same call at +2.65 before restoring the live animal transform and gait. Keep the mirror sign through the handoff. Use elapsed seconds for `hurtWalk` and `hurtRun`, translating the root along local +Z at `hurtSpeed[species].walk` or `.run`. The proposed speeds are 60% of normal on foot, with the shorter support on one side built into the gait. Avoid a second speed multiplier. Keep the damage flag for as long as the rules require. The shorter stride and lowered head make the injury visible between attacks.

**Look.** A player hit and a guard loss are separate events. On an actual player hit set hurt and save the hit tick. Give both `fp.hands` and `fp.rifle` breach variant **2** (`hurtVariant`) instead of 0. Replace both instances together, keeping the current action, phase, keys and pressed depth layer. Hands supporting the heavy gun use 3 instead of 1. The heavy gun itself stays unchanged. Keep both UV components. Blood is on the moving fingers, cuffs and the near side of the receiver. The mark leaves the front bead and aperture clear.

For **.38 s** after the hit call `flinchHeld(mount, secondsSinceHit)` each draw on an otherwise identity group under the eye containing the held pieces. Keep the normal poses underneath. Sample once at .38 to restore identity. Alternatively the paired `flinch` clips include the same motion from and back to idle at zero. Use one method. The mount leaves the camera untouched. Keep movement, aim, ammunition and controls live. The look lane supplies any edge treatment separately.

Preserve the previous hurt through a save, then clear it **at the end of the man's scene** (`down` for that save, +2.65 here), even while the animal is breathing. Return to variants 0 and 0, or hands 1 with the heavy gun. Clear the edge, hit timer and mount offset too. Do the same on a fresh night. Restore the saved state on load and leave any newer hit intact. A guard's shots and impacts never trigger the player's flinch.
### The night from far

[Proof page](../../../look-night-far.html) · [Photographs, costs and cut timing](brochure/night-far/review.md) · [Model ranges](../../../src/assets/looks/brochure/frontage.ts) · [Door variants](../../../src/assets/looks/brochure/jobs.ts)

For [05](../../design/05-night-core.md), this section takes priority over older directions for window marks, the rescue sweep, distance limits, lamp masks and horizontal sockets. The game's station is `station.security`. The breach uses the existing names, sizes, base pivots and collision. Leave the builder as it is.

**Look lane**

* In `src/core/data/look.ts` raise `MOVING_REACH['station.security']` from **60 to 320** metres. In `src/game/fp/fpScreen.ts` keep both buildings moving, separate and at scale 1 with local +Z out. The strongpoint already passes `hideFarMoving`. Keep the meshes' draw hooks and `frustumCulled = false`. A 34 m still batch or a clone without the hooks loses the far walls. Keep `NIGHT_PRINT.far` and `drawMetres` at 34.
* In the inputs to `marks.set`, suppress `staffed` (e.g. add it to `ONE_LEAD.unmarked`), keep `rescue` suppressed and omit `deckLamps`. Omit the old `doorLamps` for these boards. Its existing ≥1024 guard works when given the updated entities. Keep the route V and other marks. Leave `movingLights`, the nearest 16 spills, post lamps and all fixture tuples intact. The station's three lights include warm light over the open door. A second white window covers the brass.
* For every station keep `staffed` at t = 0 and the [rack variants below](#the-nights-core), **100 + n** through n = 0 after pickup. Use the same single service pad. Preserve the current yaw and clear path to local X −1.87. No extra ground mesh, trip point or light. A spent rack still offers a lit place.
* In the breach frame take `view.hud.jobs` when present. Its done jobs are in pull order. On initial entry, changes and restore use the following variant for `building:strongpoint` before `moving.sync` and before gathering marks. The existing `shelterVariant` is equivalent for the original ten shapes. Its fallback to old lamp bits loses a lever or compy. Keep the rules' clip and collision, `closed` until K pulled, then `open` with the same filled board. Rebuild the instance when its variant changes.

```ts
import { socketVariant } from '../../assets/looks/brochure/index.ts'

const jobs = view.hud.jobs
if (jobs && jobs.sockets >= 1 && jobs.sockets <= 6) {
  const filled = jobs.jobs.filter(j => j.done)
  const variant = socketVariant(Array.from({ length: jobs.sockets }, (_, i) => filled[i]?.shape ?? null))
  // Use { ...entity, variant } for the shelter. Keep the order and repeated shapes.
}
```

**One board per variant.** Pass exactly K entries. The fixed left jamb is centred at local X −3.77, Y 2.52, glass at Z 9.997. The lamps match the [corner and overhead sign](#the-way-out-and-the-rifle-at-the-door). Legacy base-11 numbers keep their leading 1, IDs 1–10, 0 empty and +1024. A board containing lever (11) or compy (12) uses the same sequence in base 13 plus 4,000,000. No new asset names or clips.

**What survives the fog.** The normal 10–34 m fog and 34 m plane erase even a bright window. At more than 26 m from a station centre or 36 m from the shelter centre the existing shell switches its single draw to four painted walls. The station takes 10 triangles including a pool at grade, the clipped shelter, its offset cab and the board take 42. The walls keep perspective and depth testing. Beyond roughly 33 m the shader fits depth into the last part of the frustum, so nearer scenery still hides them. The light passes through the horizon tint, vignette and night print. It fades from 255 to 304 m, with submission ending past 320 m. At the smallest size the station rounds its projected edges to keep a dark row under the roof. The pool fades by 80 m and hands back to local lights by 18 m. No higher sky mark, additional texture or lamp slot. In the [eleven-station field](brochure/night-far/final/wide.png) the complete print costs **4,152 triangles / 15 calls before and 3,520 / 25 after**.

**Ground.** Retain the seeded placements and scales of both low plants. All night heliconias and rosettes use rooted cups. The tall areca keeps its high fronds. The 128 × 128 meadow now writes bottom-up RGBA directly with the same spare alpha for `setGround`. Keep the first breach stock request at the cut. No pre-render or canvas read is needed.

### The night's core

[Both passes](../../../look-night-core.html) · [Review and costs](brochure/night-core/review.md) · [Kit exports](../../../src/assets/looks/brochure/index.ts) · [Poses and placement](../../../src/lookspage/night-core/photo.ts) · [Checks](../../../src/assets/looks/brochure/night-core.test.ts)

These are the breach choices for [05](../../design/05-night-core.md). They supersede the old relay, mast, circuit, locker and duty-window instructions below. Leave every builder choice alone, including the uninked base plan. Use the new variants and ink only after the attack. The two new names have invisible builder pivots. The live view, level and rules still need wiring.

**Placement and light.** Use the catalogue size at scale 1, Y up. Keep base centres, collision and approach facing together. Replace an instance when its variant changes, including on restore. Keep the lever, station and shelter independently keyed. Pose first, then take `worldLights(root)` once through the existing near-light and mark paths. Keep the nearest 16 limit. The red glass, brass, sockets and keys light themselves on the stock, with dark gaps even under the torch. No additional points, halos or screen lamps. The helicopter and both lamp states share three strips of the existing night sheet.

**Lever.** This is a redraw of `relay.box` in variants **10–14**. Zero retains the old breaker. Pass **10 + the number of packs the horn would call**, from 0 to 4. This lights that many red lenses from the left. Use the live count up to the pull and save the called count at the pull so the thrown box records that call. Drive the horn, response, filled socket and map lamp from the same completion event. Keep the handle on its own moving root under the case. Pair the box with the new `marker.relay` and omit the separate flashing lantern and old progress pips.

| State | Clip | Time on the 1 s track | What changes |
|---|---|---|---|
| Ready or released | `dead` | 0 | Amber handle up, arrows lit |
| Holding E | `hold` | `share = clamp(heldSeconds / 3, 0, 1)` | Handle descends .78 m, reversible |
| Pulled | `on` | 0 | Handle down and dim, steady white pilot above it, existing spill `[0, 2.07, -.075, 1.25]` |

The base is 1.4 × .9 m, height 2.2 m. Face local +Z down the approach so the gaps remain visible. Here are the tested offsets in metres at grade, relative to the indicated parent's base in its outward +Z frame. Rotate the offsets with that frame. Keep the middle of the passage, the step and the line to the window clear.

| Job | Parent | X | Z |
|---|---|---:|---:|
| Front | `gate.pen` with viewing deck centred 12 m out | 2.35 | 15.5 |
| Back | `gate.keeper` | 2.6 | 2 |
| Yard | `building.yard` | −4.48 | 13 |
| Lab | `building.lab` | −2.4 | 9 |
| Station | `station.security` | −3.65 | 3.1 |

**Grip and keys.** The .31 × .214 m flat lit face centres on `[0, 1.52 − .78 × share, .439]`. For a game-drawn E use `leverGrip(share)` in case space, 4 mm proud of the face. For the physical plate place `prop.keycap` at that point plus `[0, −.104, .009]`, same yaw. Apply the slide once. Show E only within reach while usable, remove on completion. The key has a base pivot, +Z out, no clip or collision. **0 E, 1 M, 2 SHIFT, 3 W**. The plate is .208 m high and .026 m deep, .218 m across or .76 m for Shift. On other objects set the base .013 m out from the surface, .104 m below the required centre. Use at arm's reach on the door, map, stock or tunnel wall as needed.

**Window.** `station.security` has its original base pivot, +Z out. Always use `staffed` at 0, including after taking the rack. Keep the three staffed fixtures and the single service pad. The [lit walls](#the-night-from-far) carry the window beyond the room. The warm backing clears by 20 m so the upper shelf shows through. Keep the opening at X −1.87 clear. The rack sits inside the room at X .85, facing through Z 2.016. Omit the old rifle offer, locker in the sightline, power feed and waiting silhouette. The game handles the cut-off man separately.

| Window | Variant for n rifle rounds, 0–16 | At n = 0 |
|---|---:|---:|
| Station | 100 + n | 100 |
| Armoury with gun and a shell | 124 + n | 124 |
| Armoury with another shell available | 148 + n | 148 |
| Armoury with bare hooks | 172 + n | 172 |

Fill left to right, lower eight first. At pickup set n to zero even if the rifle couldn't hold the surplus. Keep it zero on subsequent visits. The armoury top shelf shows the next issue only. The game tracks the remaining shells and grants one per visit, one carried at a time. Select the corresponding top shelf independently of n. For the sight row call `rifleRound(ctx, x, y, live)` for each of twelve places, 5 × 13 pixels each. True gives pointed brass, false a hollow spent case. `heavyShell(ctx, x, y)` gives one blunt red 9 × 13 shell when carried. Both use integer top left in the native print. The proof groups rifle rounds in fours to match the shelf.

**Door and corner.** Use the [two-column board and pull order](#the-night-from-far) on the fixed jamb. Keep the same jobs for the corner and held map. Hollow red means needed, ivory with blue ink means collected, hollow grey means spare.

**Paper.** In `jobShapes` order the ten IDs are 1 gallimimus, 2 stegosaurus, 3 triceratops, 4 diplodocus, 5 dilophosaurus, 6 velociraptor, 7 tyrannosaurus, 8 station, 9 lab, 10 yard. The helper starts at 1, appends each ID in base 11 (0 empty), then adds 1024 to leave old masks intact. Both gates use the pen's species. On the held plan paint all **M** jobs at their actual places with `relayInk(ctx, centreX, centreY, 16, done)` in 192 × 122 sheet pixels. The pale outline separates ink from paths. Set done per job ID, so pulling one gate lights only that gate. Keep centres clear of folds and separate adjacent marks. See the [worked sheet](../../../src/lookspage/night-core/paper.ts). Mount `fp.map` 0 at the eye with Y +.10, run `idle` from 0 to .5 s and hold there. Replace the named `face` material with the live nearest-filtered plan. The map has its own hands.

**Heavy gun.** Issue `fp.heavy` 0 from the armoury only. Mount at the camera's eye with `fp.hands` **1** at the same origin. Use the same clip and absolute seconds for both. Durations are `idle` 3.4, `walk` 1.08, `run` .66, `aim` 1.7, `fire` .37 and `reload` 1.64. Reload lifts one shell with the left hand, visible from .19 to .84 of the clip. The named `muzzle` child at gun-local `[0, .06, −.864]` faces down the bore with yaw π. Attach the flash there. Use a single timed muzzle spill as for the rifle, avoiding a second copy from the effect. Switch hands back to 0 for the rifle.

**Matched cost.** The 22 m view with rifle and hands, four lamps up, sixteen rounds and five sockets went from **7,829 triangles in 20 calls** to **7,638 in 20** at both sizes. [Frame pair and per-asset maxima](brochure/night-core/review.md). No new texture bytes or lamp slots.

### The mammoths land

[First and final prints](../../../look-mammoth.html) · [Seven stakes to seven animals](../../../look-mammoth.html?days) · [Five beside seven](../../../look-mammoth.html?shapes) · [Review](brochure/mammoth/review.md) · [Layout helpers](../../../src/assets/looks/brochure/mammoth.ts) · [Worked placement](../../../src/lookspage/mammoth/photo.ts) · [Checks](../../../src/assets/looks/brochure/mammoth.test.ts)

**When to print.** R138 leaves the letter and the [existing survey](#the-morning-after) alone through the night. Wait for the returned open park before showing the new strip art, and for the core's landing before drawing the pen, board, herd or arrival card. Use the core's closed set of one to seven parts, including a short ground when no more fit. The game owns the dates, closure, stars, text, routes, selection and save. This page stages the result.

* In the open park awaiting landing, import `mammothIcon` directly from [ui/mammoth.ts](../../../src/assets/looks/brochure/ui/mammoth.ts). Centre the 36 × 36 px inline SVG at (31,26) in the 586 × 52 strip, inside the seal wrapper. Put `icons.plot` beside the remaining count. Print the actual landing day in the date stamp. [Fit sample](brochure/mammoth/ribbon-final.png) uses placeholder numbers. Both icons have class `.ic`. Use the same 36 px mammoth in inspection. Keep `icons.plot` alone on the survey tool.
* On the single landing card import `mammothSeal` from [ui/landing.ts](../../../src/assets/looks/brochure/ui/landing.ts). Use the existing letter seal slot (13,9), 62 px square before the 1.5× letter transform. This is a decorative 80-unit impression of the greeting. Leave the title, numbers, close action and accessible wording in HTML. Retire the project strip on arrival.
* The brochure registry eagerly registers mesh factories. No new atlas image, loading picture, palette item, `glyph` case, species menu or tooltip ships with this change. The icon is a separate import. The two new assets and mammoth gate variant draw nothing in breach. The stand-alone viewer lists assets and the proof page shows the arrival if visited directly. The game links to neither. Keep these pages and the roster out of player navigation.

**Ground.** Remove each `prop.plot` including its prospect, clear terrain, trees and meadow scatter on exactly the occupied cells, and skip the square `ground.pen` and `exhibitPieces` substitution. Keep adjacent paths, lanes, forest and open cells inside notches. One pen id owns all cells, two ports and one set of stars. Use the following helpers from the brochure index with world metres and the current camera half-height.

```ts
const surfaces = steppePieces(plots, pen)
const wire = steppeFence(plots, pen, halfHeight, [front.gate, back.gate])
const herd = steppeHerd(plots, pen, halfHeight)
```

* Supply the same ordered array of **centres** to all three. For a three-cell part starting at (i,j), use `{x: 24*i + 36, z: 24*j + 36}`. Put a pool plot first, preferably one with a chalk basin. Next use a rear plot (low x + z) for the rocks. Third use a clear plot near the front for the greeting. Keep the remaining stake order stable on restore. With two parts the second is open for the pair. With one, the adult stands in front of an inset pool. The seven-part example uses stake indices 2, 4, 3, 0, 1, 5, 6.
* `ground.steppe` has a tile pivot at the centre, 72 × 72 m, Y .02, scale 1, null clip and length. Keep the returned quarter turns. Variants 0–5 are different drifts, 6–7 snow-capped crags with spruce, 8 the single frozen pool, 11 the single-part pool at local (−15,−16). During roaming keep the rocks and pool clear. On variant 11 leave the front half for the lone adult. The optional third argument of `steppePieces` is only for rectangular studies with leftover **cell** centres. It uses 9–10 at scale ⅓. Never fill in a notch or bounding box.
* Pass two distinct exposed edge midpoints in metres for the gates. Each is 12 m out from the inside cell centre. The helper cancels shared 24 m edges, including partial joins, and leaves an 8 m opening at each gate. It returns `fence.wire` runs with span pivot at midpoint, local +Z out, Y 0, scale 1, variants 0 near and 81 with a changed key at ≥135 m. Keep their lengths and instance the bays. Use [wide batching](#the-morning-after) for the park.
* At those two openings reuse the [front and back](#front-and-back) fittings individually. The ports can face different directions. At grade, scale 1, +Z out, use closed `gate.pen` (span pivot) variant 1800 + display number and closed `gate.keeper` (base pivot) variant 1 for a south or west back, 0 otherwise. Place the `platform.viewing` base at the outside front cell centre, Y .04, scale 1.46, facing in. Join the walk and lane normally. Put one `prop.sign.gate` base at front base +5.15 m, same yaw, scale 1, `gateSign('mammoth', name, stars, lack !== null)`. Keep the full integer, spacing and idle/earn treatment from [Signs and the hand](#signs-and-the-hand).

**Herd.** Use the returned `animal.mammoth` entities as the arrival pose. The pivot is the base between the feet at Y 0, local +Z forward. Native adult width × height × length is 2.4 × 3.7 × 6.4 m, shoulder 3.2 m. Variants 0 adult and 1 ginger calf become 81 and 82 at ≥135 m. The calf is already small. I chose one adult when alone, one calf and the rest adults for two through seven. Count one per part across the pen. Two share the greeting patch so the ice stays clear.

Keep each animal in the moving layer with its own key and stencil. Use the returned poses and clip times on landing. The close camera targets the greeting plot centre minus (2.5,5) m, then subtracts another 5.3 m on each axis to allow for head height. Re-evaluate the pose on zoom while holding that picture. Once roaming, use `mammothDisplay(halfHeight, calf, clearance)` at each real position with minimum distance in metres to any boundary segment. Give the pivot at least 4.35 m for an adult or 2.95 m for the calf. Apply the returned scale and variant once, retain heading and multiply elapsed walk seconds by `walkRate` only. For distance-driven walks one cycle covers (1.12 / .66) × display scale metres, times .58 for the calf. The three loops are `idle` (stand and lift, 4.2 s), `walk` (1.48 s adult, 1.03 s calf) and `eat` (reach and curl, 5.4 s). Keep their starting phases distinct.

### The morning after

[Twelve pens](../../../look-morning2.html?days) · [Builder panels](brochure/morning2/panels-final.jpg) · [Review and costs](brochure/morning2/review.md) · [Survey](../../../src/lookspage/morning2/photo.ts) · [Earlier day and night plates](../../../look-morning.html) · [On foot](../../../src/lookspage/morning/night.ts) · [Placement](../../../src/assets/looks/brochure/morning.ts) · [Checks](../../../src/assets/looks/brochure/morning.test.ts)

Only the returned park supplies damage and names. In `fbScene.fbEntities` use the existing `reading(park).pens` by pen id and `park.fallen` by building id. A poor rating, an ordinary siren or an empty station alone never triggers these cuts. Keep the light, resident, name, guests, both gates, deck and connections. Import helpers from [the kit](../../../src/assets/looks/brochure/index.ts). Positions are world metres unless marked local. The repair, tracks, flowers and flag have base pivots, null clip and null length. Leave them out of routing, collision, picking and the held piece.

**Board.** Keep the `gateSignEntity` selection. Seat one `prop.sign.gate` at the front gate centre, base Y +5.15, gate yaw, scale 1, length null. Keep its key and the full numeric variant. Use `idle` for damage, a changed need, reload or rename. Award stars again only after mending.

```ts
const variant = r.broken
  ? brokenSign(r.pen.species, r.pen.name, r.lack)
  : gateSign(r.pen.species, r.pen.name, r.stars, r.lack !== null)
```

The tilted red strip and three hollow stars identify every broken pen. The disc carries the action. Cream crossed planks mean a missing walk or food (`path` or `bowl`). The gold hammer means seen and kept (`eye` or `null` in this round). A spoilt view can cost a third star and still allow repair. Keep the ordinary need pennant on both kinds of pen when due. No extra caption.

**Inspection.** In `fbScreen` import `pennants as LACK_SVG` from [ui/pennants.ts](../../../src/assets/looks/brochure/ui/pennants.ts) for the card and advisor. Retain accessible names and use the same `LACK_LABEL` on gate focus or hover. Use `glyph({tool:'building', building:'yard'})` for the yard and `glyph({tool:'turn'})` for the clockwise action. Keep the orientable front/back diagram for the actual heading. The arrow describes the action and stays upright.

**Fence.** Pass `r.seen && r.kept` alongside `r.broken` to `penEntities`. Only inside the current broken-side branch, replace `repairPieces(out.pop()!)` with `brokenRun(out.pop()!, mending)`. Pass one continuous 72, 96 or 120 m ungated side at scale 1, +Z out. For north or south fronts take the east side. For east or west fronts take the south side. Use all returned pieces once.

* The helper replaces three 8 m bays, starting at bay 1 (zero based) from local −X on the east to clear the northern ponds, centred on the south. The intact lengths meet the 24 m `prop.repair` at its ends. Its base sits on the fence line, centre of the cut, same yaw. Wire, electric and heavy use 0, 1 and 2 while waiting. Add 3 for the striped crew barricade, giving 3, 4 and 5. The heavy cut includes its own moat lip. Skip any separate moat here.
* The helper also sets `prop.trample` 0 at repair-local (0, .25, −16), same yaw, scale 1. Its prints run outwards across the torn bank. The small lift clears the day flowers. Refresh both board and repair when access changes. Restore the full side and upright board when the core clears the broken bit at day end.

**Station.** In the existing loop replace `wreathPieces(drawn[0]!, names)` with `memorialPieces(drawn[0]!, names)`. Pass the actual placed, scaled building, including its yaw. Use the station or certified armoury, or the occupied control room or lab where the core assigned the names. Rebuild on loss, move, turn, undo and load. No names gives an empty list.

* Each `prop.wreath` keeps its `wreathName(name)` variant. The helper spaces the flowers at the door or round the visible jamb, .05 above grade, facing π/4. The board fits eight characters. Keep the full name in inspection.
* One still `prop.half-mast` 0 per affected building, scale 1, yaw π/4, sits at building base plus **world** (+13, seat × building.scale, −11). Seat is 3.36 for security including armoury, 3.64 for the bunker, 3.9 for the lab. The cream flag separates the black ribbon from roofs and trees.

**First frame.** Call [`spaceSigns`](#signs-and-the-hand) on the live gate and scene roots after sync and on zoom, resize, move or variant changes. Without it Moss and Basil overlap. Check the actual palette. It [hides Fig and Rook](brochure/morning2/panels-first.jpg) even when all the signs fit the canvas. For the first returned view in `topDownScene.frameOn`, use the fit step (`openingIso(...).step + PLAN_LOOK.openingNearer`, clamped to the last step) with the existing target. Subtract `SCREEN_RIGHT * (paletteRightPx * halfHeight(step) / canvas.clientHeight)` from that target in X,Z. Supply the visible palette's right edge in CSS pixels from `fbScreen` (238 here, zero if hidden). This centres the park in the remaining space. Apply once on arrival or restore, leaving the player's pan and zoom alone. The [result](brochure/morning2/panels-final.jpg) also cleared the panels at 960 × 540.

**Wide plan.** Use these two day optimisations together for both intact and damaged parks. At half-height ≥135 m set standing `fence.wire` to variant 81 before `planOf`, preserving its 8 m span pivot, lengths, yaws and scale. Append `:far` to each wire entity key so the instancing layer rebuilds on crossing the threshold. Use the original keys and variants up close. Keep the day plan cache aware of the threshold even without wire.

After `layer.sync(day.park)` and the still `shadowPass`, keep `const ways = batchWays(stillRoot)` on the identity group for that layout. It joins the rigid day surfaces, service rails, repairs and tracks in world space. Reuse across frames and pans. Call `ways.dispose()` **before** the next layout sync that changes the stills, shadow rebuild, switch to close detail or teardown. It restores the sources. Rebuild only for a changed layout or distance band. Keep moving roots and boards separate. The [counts](#measured-limits) depend on these steps.

**First person.** For a lethal interception only, use breach `person.detail` variant **12 + roster index** (12–17) from the first sample of `death`. Keep the original member key, `Hit.fell` position and facing, scale 1. In the actor pass keep `stageHit` and the R123 retiming. At the actual last pose the carried gun disappears. Supply `...fallenPieces(memberEntity)` in that same frame and each later view of the body. For the active witness use `fallShare(intercept.seconds) === 1` (2 s). Otherwise use `clipTime >= instance.clipLength('death')` (1.14 s). Keep the settled pose and pieces until rollback past the hit or night reset, including after another hit and on loading. The claw takes its victim away.

The helper places `prop.fall` at the member's yaw, Y +.021, and `prop.rifle` at local (−.47, .006, 1.03), yaw +1.92 radians, variant 0–5 matching the member. No pickup, extra light or marker. Both follow the existing light and fog. The prone cuts use the free V coordinate for glancing light. Preserve both UV components in batches.

**Level and lighting.** At a loose pen choose one accepted `prop.spoor` from [Night life](#night-life), preferably the triceratops grille (2). Append `spoorLamp(spoorEntity)` once before culling. It places `prop.handlamp` on its side within the same reservation. Skip rejected spoor. Feed the fixture through the normal still light collection once with `assetLights` or `worldLights`. Its local tuple is `[-.09, .182, 0, 1.45, undefined, 'torch']`. Keep the existing nearest 16 limit. The battery stays on, with no post, signal, power feed or distant mark.

**Project.** Replace both uses of `PLOT_SVG` in `fbScreen` with `icons.plot` from [ui/icons.ts](../../../src/assets/looks/brochure/ui/icons.ts). The tile and advisor share a striped survey stake, chalk line and earth. Use the existing `.ic` at 36 px or compact 28 px. Keep the next part's name and price. No counter, creature or forecast in the icon.

For each three-cell `cutOf(park).plots` entry use day `prop.plot` variant `13 + 10 * plot.part` in the core's zero-based order. The first keeps the mammoth prospect. The next six share the survey colour, alternating proposed basins and halls. Keep the centre, scale 1 and +Z to the walk. Clear meadow on the staked cells. Keep [the original plot](#signs-and-the-hand) variants 3, 4 and 5 for other sizes and on foot. The order depends only on parts placed. There is no indication of when play changes.

### Front and back

[Both passes](../../../look-back.html) · [Review and costs](brochure/back/review.md) · [Placement](../../../src/assets/looks/brochure/front-back.ts) · [Worked survey](../../../src/lookspage/back/layout.ts) · [Tests](../../../src/assets/looks/brochure/front-back.test.ts)

For the [two networks](../../design/04-builder-core.md) use the following helpers from the brochure index on the plan, console, both paper exposures and the walked level. The game owns routing, previews, reach, sight, collisions and which pens are loose. The proof calls the kit directly. No rules or live screens changed. Use world metres and 24 m cells. Turns 0, 1, 2, 3 mean **north, east, south, west**. Yaw is `(2 - turn) * Math.PI / 2`. Use `look = 'builder'` on paper too.

**Pen.** Call `const {front, back, pieces} = penEnds(p, turn, look, loose)` with `{x,z,span,pen,species,unseen}` from the plan. The origin is the low corner, span 72, 96 or 120, and pen is the numeric id. Use the same turn for the ghost, finished plan and level. In each direction the nearer outside cell is `.cell`, its half-run towards the pen is `.bit`, and the centre of the fence gap is `.gate`. The index along both sides is `floor(side / 2)` from the low coordinate. A four-cell side uses the third cell so both gates meet the centre of a path cell and replace whole bays. For a north-facing pen at (48,72) of span 96, the gates are at (108,72) and (108,168). The outside centres are (108,60) and (108,180).

* Append the three pieces once. Skip the single 8 m fence bay and any matching moat at each gate centre. Keep adjacent whole bays on the pen boundary. Supply `exhibitPieces(p.species, p, p.pen, all)` as in [Inside the fence](#inside-the-fence). Keep working fittings outside. Reserve both outside cells from planting and walk dressing. The public route includes `front.cell` and its walk mask ORs in `front.bit`. The lane includes `back.cell` with the port described below.
* The front is the existing numbered `gate.pen`, key `pen:${p.pen}:gate`, with `penPlaque` by day and 100 + display number at night. Apply the current sign treatment to this entity. The inward-facing `platform.viewing` at the front cell includes the striped deck, rail and both steps. Use 1.46× on the plan and 1× on foot. Keep the night relay on the viewing cell. No second platform on that cell. For stopped guests the proof uses local X −4.90, −2.31 and 2.28 at Y 2.83, Z 1.27, transformed by the platform. Keep them in a small separate crowd at the platform scale so hats clear the canopy.
* `gate.keeper` faces out. Variant 0 puts the hopper on local +X, 1 on −X for a south or west **back** so the grain clears the shutter in the camera. Keep that variant on foot. The new base is centred on the same 8 m bay. Only the central gate cuts the fence. Allow the same centred 1.70 m passage as the front in `open`, seal it in `closed`. Keep local |X| 4–10, Z 0–7 clear for the two side fittings. Use the live state for both gates at night including containment. Give both gate keys to the moving layer, and keep a separate siren cut from landing under a side fitting.

**Yard.** Call `const yard = yardPieces(cellCentreWorld(cell, 24), turn, look)`. Append `yard.pieces` and add `yard.back` to the lane ports. The whole `building.yard` occupies one 24 × 24 m cell, scale 1 throughout. Its base is the cell centre and the sliding gate is at local (0,12) on +Z. Put the lane in the next cell (0,24). The day worker uses `person.keeper` in `interact` on the loading dock. Advance clipTime on the screen clock, modulo 1.66 s. The breach cut leaves the doors apart, feed dragged to (−1.18,8.84) and no worker. Keep the fence solid except |X| < 3.6 at the open gate. Keep the approach to the dock clear along X = 0, Z 12 to 1. The truck is on −X, the bins on +X and the store and dock occupy Z ≤ .46. A yard errand can face the hose panel at (8.93,−1.42) from the front. The kit adds no interaction or loot.

**Lane.** Route from each back cell to the nearest lane. Keep both centre sets, including a shared crossing in both. Rebuild on any change of lanes, ports, turns or walks. Give the day and night calls the same unmerged cells.

```ts
const roads = lanePieces(laneCentres, [...pens.map(p => p.back), ...yards.map(y => y.back)], walkCentres, look)
```

* Each input point is the world X,Z centre, e.g. `cellCentreWorld(c, 24)`. Each port is the returned `back` including its outside cell and inward bit. An additional door can supply `{cell, bit, gate}` the same way. For the two-cell-wide lab, supply the adjacent lane centre, its bit towards the chosen lab edge and that edge midpoint on the chosen cell. Continue the lane by a single inward half-run within that edge cell using `lanePiece(innerCentre, oppositeBit, look)` under the built-in apron. Do not cut through the lab. A port by itself adds no lane cell.
* The function ORs lane neighbours N 1, E 2, S 4, W 8 and all port bits at that cell. `lanePiece(centre, mask, look)` rotates the mask right until it is 0, 1, 3, 5, 7 or 15. These select `ground.service-road` 32 isolated, 33 end, 35 bend, 37 straight, 39 tee or 47 four-way. Yaw is −π/2 per shift. Example E+S (6) is 35 at −π/2. An end touching a gate or yard includes its inward bit, so an approach can bend or pass straight through the cell up to the threshold. Keep every returned key, variant, yaw, null clip, height and unit scale.
* These variants replace the pale road for keeper traffic. Leave 0–16 for legacy approaches and courts. `serviceApproaches` passes the new lanes through unchanged. Keep them for ridge cuts in `landForms`. Never stretch them into legacy breach strips. Use Y .03 for lanes and .04 for paths by day, 0 and .01 at night. At a shared straight the helper selects 53. The pale walk covers the brown surface and carries two rows of clay prints. Keep its own mask and clearance. Only guest lamps light a crossing. A path in an adjacent cell has no power to open a branch.
* `fence.service` 0 faces the walk on the lane arms leaving a crossing. Its breach form leaves the middle 1.70 m clear. Variant 1 divides adjacent ways and 2 follows straight stretches. Keep their returned 24 m lengths as three 8 m spans. Use the 240 m plan patches with `fence.service` instanced by variant and `batchPack` for the yard keepers. Include the shared stencil for both. The [proof renderer](../../../src/lookspage/back/photo.ts) supplies the extra layer while the game awaits integration. On foot keep the usual shorter patches. Use the stock [R102](#night-light-r102) eye, fog and print. Track tile 74 keeps adjoining dirt strips together under vertex snap and takes a weaker return than the painted kerb. No new lamp, mark, sheet or spill.

**Certified armoury.** The Act certifies a station in place. Add **24** to its existing `station.security` variant. Use **36** on the plan, in previews, on the console and on paper. On foot use **24–47** for the ordinary duty variants 0–23, including pickup and separate person and rifle states. Keep `staffed`, `empty`, `unpowered`, the hand lamp's 5 s cycle, power feed, doorway, roster and room offsets. Keep `station.ammo` as the locker. Certification changes the roof and fascia so the two buildings read differently at a distance. The game still owns the certificate, the heavy stock and the map ring.

Keep the one-cell pad and face +Z down the approach. Supply the still station to `dayPlanner` by day. On foot place `servicePad(station)` once under the moving station. For a lane connection use the adjoining centre and an inward bit towards the pad, with the gate at the shared edge midpoint. For a south approach that means local (0,24), N 1 and (0,12) from the **cell centre**, independent of the jeep offset. The [paired stations](brochure/back/armoury-final.jpg) show the join.

The [matched survey](brochure/back/review.md) moves from 278 calls and 314,289 triangles with the old paving to 301 calls and 333,732 triangles with the six back gates, tracks, rails and two working yards. Both frames use the widest day camera, the same visitors and the same stencil pass.

### Signs and the hand

[Photographs](../../../look-signs.html) · [Review and limits](brochure/signs/review.md) · [Placement](../../../src/lookspage/signs/photo.ts) · [Full survey](../../../src/lookspage/signs/survey.ts) · [Checks](../../../src/assets/looks/brochure/signs.test.ts)

For the front and back builder in [04](../../design/04-builder-core.md), use this section in place of the daytime numbered plaque and coverage display in [Inside the fence](#inside-the-fence). Use the same plan in operations. The stills supply examples ahead of the rules. **The game decides** the front, connections, guests, cost, first missing condition, eligible scene and refusal. The kit draws only those results. No new tile IDs, lamps, texture uploads or collision.

**Gate.** Import the placement helpers below from `src/assets/looks/brochure/index.ts`. Use the front bay centre in metres, +Z out, preserving the gate key, yaw, leaf clips and numbering. Keep the back gate separate. On the plan use `gate.pen` variant `1800 + displayNumber` (1–99) for the bare lintel. Add exactly one `prop.sign.gate` there with its own stable key, same yaw, Y **gate base + 5.15**, scale 1, null length. Do this before any leaf substitution. Omit the old floating name, unseen and hunger labels. Keep the inspection card. For the held paper use the original `penPlaque(species, displayNumber, false)` alone.

```ts
const variant = gateSign(species, animalName, stars, lack !== null)
const board = getAsset('prop.sign.gate', assetSpec('prop.sign.gate').size, variant, look)
board.root.position.set(gate.at.x, gate.at.y + 5.15, gate.at.z)
board.root.rotation.y = gate.facing
board.setPose('idle', 0)
```

| Consecutive conditions met | Stars | Only pennant | What the click or advisor explains |
|---|---:|---|---|
| None | 0 | Broken pale walk to a striped deck on teal | Bring the guest path to the front |
| Seen | 1 | Empty dish with paw on gold | Connect the back to a yard in reach |
| Seen and Kept | 2 | Open eye over keeper stripes on lilac | Move the visible works away from the spot |
| All three | 3 | None | The view is unspoilt |

Use the [current pennants and bare board](#the-morning-after) for all rounds. Keep the full name in the save, rename field and accessible label. `signName(text)` previews the eight painted positions. It folds accents, capitals and whitespace, accepts A–Z, digits, space, hyphen, apostrophe, period and question mark, substitutes `?` for other characters and uses PIP if empty. Longer names print seven positions and …, e.g. DANDELI… for Dandelion. The deterministic variant includes the species, print and stars. Keep the **full JS number** in instance and cache keys. Rebuild only on variant change. For an earned star, on the new board seek `earn` once from 0 to .58 s, then `idle`. For a jump step through each new count in order. A rename, restore or loss goes straight to idle. Keep the board alive after the flash. Animate the leaves independently.

**Scene.** At one chosen spot per scene place `prop.sign.scene`, base at grade, scale 1, same yaw as its viewing platform. Use `sceneBanner(tag, count)` with 1, 2 or 3 distinct qualifying species. Count zero removes it. Replace the variant when either changes. Numbering is three consecutive variants per tag in `sceneTags` order, starting at 0. The fangs, leaf, large and small prints against a rule, coil and flower correspond to `hunters`, `gentle`, `giants`, `small`, `jurassic`, `cretaceous`. Show the tag in inspection while it fills. At three the tag itself names the red sash. Use separate spots for separate scenes even when they share an animal.

**Day rendering.** Keep the original instances of boards, banners and plots out of static clones, shadow batches and instancing. Their draw hooks face the plan and keep the foot fixed. A dedicated group or `createEntityLayer` with `shareStill: false` works. After positioning and on membership, variant, zoom or CSS size changes, call `spaceSigns([...gateRoots, ...bannerRoots], halfHeight(step), canvas.clientHeight)` once. It raises colliding faces on their supports in the fixed 45°/30° builder projection. No pan update needed. Use the transformed plan faces when picking a rename, or the gate's own hit area. Do not feed these dressing meshes to the terrain picker. Dispose replaced instances. A single dense stack can still cover the scenery behind it.

**Before a click.** One call returns a disposable instance already in world metres. Add just its root to the plan at identity. The example uses `point(i,j)` for a 24 m cell centre. Pass the actual front or joint positions for partial runs. The quote combines predicted stars and one signed change in guests per day. Stand the prices on clear route points, away from the fan. An omitted ticket uses the middle entry. Use `quoteSide: -1` to put the quote left of the tip, 1 right, 0 centred. Prices and reasons are short game strings in the kit capitals, digits, spaces, `$ + - / . ' ?`. The published frames use a 14-character reason. Keep longer explanations on the inspection card.

```ts
const point = (i: number, j: number, y = 0) => ({ x: 24*i + 12, z: 24*j + 12, y })
const metresPerPixel = 2 * halfHeight(step) / canvas.clientHeight
const preview = handPreview({
  spot: point(14, 9, 2.83), stars: 2, guests: 270,
  path: { cells: walkPoints, price: '$3M', ticket: point(17, 10) },
  lane: { cells: lanePoints, price: '$2M', ticket: point(11, 9) },
  seen: visiblePenPoints, spoils: visibleWorksPoints,
}, metresPerPixel)
const refusal = handPreview({ spot: point(14, 9), reason: 'NEEDS DRY LAND' }, metresPerPixel)
```

Choose just one of these. Both route arrays run in walking order through every elbow including endpoints. Omit unchanged routes. Keep the 8 m pale and 6 m clay strips on level ground. `seen` and `spoils` are arrays of distinct target points, one per object, with optional Y for roof or deck. Choose a clear point inside each target, avoiding its plaque and coincident bearings where possible. Solid brass ends in a disc, broken red in a cross. Show **only the active spot**. Clear any previous rays, tint, reach and hover labels. On refusal omit everything except its reason. Replace on change of prediction or metres per CSS pixel, remove the old root and call `dispose()`. Do not throw away the shared stock. The established paving in these studies uses the old `ground.service-road` for a lane. The clay ghost has no dependence on the final lane mesh.

**Letters.** Import `parties`, `seal`, `stationery`, `guestsMark` and `dater` from [ui/letters.ts](../../../src/assets/looks/brochure/ui/letters.ts). The party keys in round order are `founders`, `welfare`, `investors`, `ministry`, `tourism`, `underwriters`. Use [the HTML sample](../../../src/lookspage/signs/paper.ts) and [CSS dimensions](../../../src/lookspage/signs/paper.css) for one party at a time. The illustrations are reusable decorative SVG strings. Write all game text as text nodes. Use the same party, single demand, current/target daily guests and due day in both forms, changing only today's figure during play. The Ministry uses the same paper and stamp as everyone else. Give no rationale for the notice.

| Slot in CSS pixels | Letter, 352 × 174 | Top strip, 586 × 52 |
|---|---|---|
| Full background | `stationery(p)` | `stationery(p, true)` |
| `seal(p)` | 62 square at 13,9 | 42 square at 10,5 |
| Party and sentence | 21 px at 82,22 and 18 px at 27,75 | 16 px at 60,6 and 15 px at 60,26 |
| `guestsMark` and tabular figures | 36 wide at 27,117, 30 px target | 24 wide at 351,14, 21 px target |
| `dater(p)` with BY DAY and numeral | 76 × 59 at 253,95 rotated −6° | 59 × 45 at 517,3 |

Reserve the strip intact at 1280 and 960 px. If the other controls take its room, give it its own centred row. At smaller widths use the letter layout. The screen reader needs the party, sentence, guests today out of target and deadline. The samples are layout copy and test values.

**On foot.** Persist the name, species, scene tag, count, gate and spot transforms with the park. Request the same sign variants in `breach`. Keep `gate.pen` and `fence.broken` at `penPlateVariant(species)`, the normal alarm and the open passage. The double-sided lintel gives the star space to the name. Leave it up over an empty pen. The banner's two faces use reflective lettering and a centre gap for the relay. Retain the box and mast at the platform origin, their normal lamps and R102 eye, fog, clock and 180 rows. No spacing pass on foot. No preview or rating marks. At the interrupted project put `prop.plot` at the square centre, +Z to the walk, variant 3, 4 or 5 for the side in cells, scale 1 in both looks. The 120 m bounds cover the largest cut. Leave a clear approach to the board 11 m to local −X, just inside the string. It advertises the mammoth project. Keep pegs and string cosmetic and use the full bounds for night culling.

### The daytime siren

[Review and pairs](brochure/day-loose/review.md) · [Plan caller](../../../src/lookspage/day-loose/photo.ts) · [Dispatch](../../../src/assets/looks/brochure/day-loose.ts) · [Walkers](../../../src/assets/looks/brochure/scatter.ts) · [Checks](../../../src/assets/looks/brochure/day-loose.test.ts)

Use the brochure index on the **live day console only**. The proof stages the change on the real plan. The following connections still belong to the game.

**Current drawing at 923827a.** [consoleView](../../../src/core/view/consoleView.ts) already finds an open cell beside this particular pen with `outside`. The older shared spot in [the player's frame](../../play/fourth-half/18-siren.jpg) predates that change. Renaming `pen:${id}:animal` to `pen:${id}:animal:loose` bypasses `topDownScene.amble` and its zoom scaling. The loose animal inherits `idle` at scale 1. `alarm:${alarm}` and `team:${alarm}` float at Y 8. [consoleScreen](../../../src/game/console/consoleScreen.ts) adds `marksOf` (70% red across 90% of the cell) and a red `${name} loose` label at `looseHeight` plus 30 px. The plate, type and guests compete for the same tiny silhouette.

**Operations and view data.** Key by day and alarm id. At the first unresolved view save the species, pen and `at = { x: a.x * 24, z: a.y * 24 }`. These cell coordinates already include the half cell. Resolution changes them to the pen centre. On accepted dispatch supply the following data through the view, including trips that finish before the next draw. Current `ConsoleView.teams` only carries key, position and rounds.

* In [teamRoute](../../../src/core/ops/response.ts) retain the full ordered route **before** the R39 slice, including the sending station and the gate. Use the same network or dry-ground fallback as the rule. Pass its nonempty array of `cellCentreWorld(cell, 24)` points in `order.route`. Keep the original trimmed route for the simulation. Send `station` separately for the parked jeep key.
* Use `order.progress = team.progressCells` on that trimmed route. It runs at one cell per operations second. At resolution clamp to the final **trimmed** edge count. Snapshot the occupied `center` at dispatch. For a pen watched by that seat pass `early: { center, cells: SEAT.soonerCells }` (3), otherwise omit `early`. The kit applies the skip once and caps it at the gate. The final approach stops short of the saved outside point to leave the animal in view. It never changes travel time or costs.
* Use the accepted `team.rounds` and `member = team.member === null ? null : Number(team.member)`. Keep the actual member from `stunMember` even when the station's usual face is unavailable. On [resolve](../../../src/core/acts/operations.ts) carry the alarm id, rounds and `injured !== null` from that incident. Retain the dispatch data through resolution, including when the trip took zero steps. The only orders on the card are **Stun** and **Lethal**. An injury takes a member off duty. Guest injuries stay in the figures.

**Console and plan.** Keep the card, prices, risk, day report and existing one-second glide to step 4 or closer. Remove only the alarm marks and loose labels above. Filter both animal keys for this pen, both old marker keys for this alarm and, from dispatch, `jeep:${station}`. Keep all `PenPlan` records, numbered gates, exhibits, approaches and walk dressing. On each change of layout or active alarms run `escapeBay` on the filtered plan before still batching, feeding each returned `pieces` list to the next cut. It opens the numbered gate if adjacent or replaces the nearest complete 8 m bay with `fence.broken`. Keep each `exit` with the alarm. Preserve its outward +Z and all returned keys. Cache the cuts, never the live poses.

```ts
// Once per plan, with actors in a dedicated Group in the plan scene
const responses = createEntityLayer(actors, {
  packs: { 'animal.gallimimus': batchPack, 'animal.compy': batchPack },
})
const walks = escapeWalks(meadow.walks) // rebuild on walk edits

// One alarm. For several, concatenate the pieces and sync once.
const { pieces: plan, exit } = escapeBay(filtered, pen, at)
const h = halfHeight(pointer.view().step)
const shot = loosePieces({ key, species, exit, at, halfHeight: h, seconds, order })
responses.sync(shot.pieces)
const jeep = shot.pieces.find(e => e.asset === 'prop.jeep')?.at
const people = scatterGuests(guests, walks, at, seconds, jeep)
guestCrowd.draw(people, time, guestScale(h))
```

* Use a stable unique `key`. Count `seconds` from the alarm on the screen animation clock, even while the siren waits for a choice. Omit `order` until dispatch. Count `order.seconds` from dispatch and `order.result.seconds` from resolution on the same clock. Keep all three advancing during the **2.4 s** ending. At `shot.done` release the cut and local overrides, restore the parked jeep if free, and show the game's stunned occupant or empty pen until replacement. Delay `glideBack` until the last visible ending finishes. Never hold the simulation for the picture. Drop stale shots on screen exit or a new day.
* Draw `plan` through the usual scenery and `shot.pieces` through `responses` with the supplied scales, variants, clips and clip times. Include null-clip markers in this moving group. Still clones lose the face-to-camera callbacks. Leave the two deforming hunters unbatched. Build `shadowPass([actors])` after sync, rebuild when keys, assets or variants change, otherwise `update()` after posing. Dispose the old pass and layer on shutdown.
* In [crowd.ts](../../../src/game/builder/crowd.ts) let `Walker` extend `SirenGuest` and let `outfit` accept that type. Apply the helper just before `guestCrowd.draw` so `PlanFrame.guests` can stay unchanged. Evaluate `drawPeople` even when `flagsChanged` is true. Keep the crowd order and phases. Use original walkers each sample, never last frame's scattered output. For simultaneous alarms take each guest's result from the nearest active escape. Keep the separate arrivals and keepers as they are.
* The flight front travels 47 m/s to 55 m. Walkers run at 16 m/s along the paving, leave space for the jeep and stop clear. Supply the saved meeting point so people keep running in the same direction as the animals turn. `meadow.walks` works on ordinary stretches. For paths split by service crossings give `escapeWalks` the complete ordered walk used by `walkers`, including the crossing cells and the repeated first point of a closed loop. People more than 6 m off supplied runs are left alone.

**Reach and outcomes.** Keep [the existing occupied centre and reach](#inside-the-fence), including `building.bunker` 1 and the single `commandGlow()`. While the alarm is up also show `commandReach(c, clear, pens.filter(p => p.watched))` for the occupied seat. The four-cell rule tests the pen. Use its result even if the animal's display cell falls across the boundary. A watched dispatch sends purple and gold chevrons from the light through the station along the saved route while the jeep starts ahead. An unwatched jeep leaves the apron normally. Remove the temporary reach with the last ending.

| Existing asset | Day additions and use |
|---|---|
| `animal.apex` | `stunned` 2.4 s and a leaning day `run`. All eight dash, pause in `warn` and turn. Triceratops uses `charge`. Compys run in fives. Velociraptor, Dilophosaurus and Gallimimus each run in threes. The other four travel alone. Pack copies are decorative. |
| `person.guest` | `flee` .48 s, one hand on the hat. The same crowd batch carries all twelve outfits. |
| `person.detail` | 6–11 repeat the roster empty-handed. `run` at the jeep, `wave` on capture or seated `wait` on the cot. |
| `marker.incident` | 1 alarm ring, 2 safe ring, 3 prints and fallen sign, 4 return trolley, 5 medical cot. The original 0 marks the opening. |
| `marker.team` | 1 caught, 2 first aid, 3 loss, 4 dispatch chevrons, 6–11 roster portraits, 12–17 corresponding medical portraits. The unaccompanied jeep keeps shield 0. |

Stun gives a brief star, green check and wheeled return through the opening. A hurt guard has a medical portrait and sits on the cot. Lethal gives a dark X, fall and settling dust, leaving the pen vacant. No new asset names, tile ids or textures. Keep the existing day-only lawn depth in `press.ts` for the river. The [widest test](../../../src/lookspage/day-loose/shots.ts) checks 351 channel samples.

### Reading the night

[Matched photographs](../../../look-night-read.html) · [Review and costs](brochure/night-read/review.md) · [Camera](../../../src/lookspage/night-read/photo.ts) · [Checks](../../../src/assets/looks/brochure/night-read.test.ts)

These are breach changes on top of R102 and Night life. The control uses both. Keep the existing names, pivots, day variants, placements, collision and power rules. No new texture, light slot or actor is needed.

**Scenery and pens.** In `src/core/view/firstPersonView.ts` give each loose `fence.broken` the same `variant: PEN_GATE.nightVariant + penNumber(pen.id)` as its gate (101–199). Keep the existing skip across the gate cell, local +Z out and one alarm per broken span. The tilted plate belongs to the fallen side. Variants 0 and 1 have no number. Keep the current numbered `gate.pen` clips and the 1.70 m open passage. The cream stripes show its two edges. All night flower variants now spread low, including forest 0–2. Keep the positions in `ground.exhibit` identical across looks. Tile 59 folds the garden to .33 of its height in the night vertex shader before the usual response to a step. Even the 1.4× stand stays below 1 m. Keep the existing seeds and scale. The jeep stays in `wreck`. Use its two white low spills once, with no red roof beacon.

**Relay state.** In the `level.relays` loop use the same share as `FirstPersonView.holds`. Give both `relay.box` and `marker.relay` this pose at the same origin and yaw. Seek every tick including on release and restore. The 1 s track is addressed by fraction so different hold durations show the same progress. Leave the existing overhead pips for the approach. When they leave the frame the six case windows still show the throw.

```ts
const share = Math.max(0, Math.min(1, (b.relayProgress[i] ?? 0) / holdSecondsOf(r)))
const clip = b.relaysOn[i] ? 'on' : share > 0 ? 'hold' : 'dead'
const clipTime = clip === 'hold' ? share : 0
```

**Renderer.** Collect the posed mast tuple once for marks even outside the geometry cut. Keep its fifth field (`fault`, `holding`, `live`) through `marks.ts`. The stock prints the bolt. Treat `holding` like `fault` for a lead that still targets this relay. In `brief.ts` pulse the near lantern for both `dead` and `hold` in the existing first .625 s of each 1.25 s cycle. Use the matching tag on this spill. In `night.ts` include only the `on` mast in ordinary moving spill. Keep the box, reset flash and lamp changes on the actual restoration tick. The station inlet has a lock and no interaction. Only the breaker carries lightning.

**Strongpoint.** Use [the current lit shelter](#the-night-from-far) for the doorway, board, hooks and reach. On the deck the hook selects only the roof. From local +X follow the arrows left, from −X right, from −Z either way. Keep the route around both rear corners clear.

**Stations.** In `stationLook` take the first living waiting member index 0–5 and the actual availability of a loan rifle. Keep `staffed` for a powered room with either. Add the offset below to the index, reselecting the asset when it changes. For a rifle alone keep the room's last duty portrait (fallback 0). Today the rules couple the two, so ordinary arrivals and pickups can keep the existing offsets. The extra cuts handle a split if it occurs. Drive the real actor, pickup and save independently of the painted silhouettes.

| Powered room | Offset | Through the service window |
|---|---:|---|
| Person and rifle | 0 | Cap at left and rifle at right |
| Neither, still inside after pickup | 6 | Empty pegs and lit room until exit |
| Person only | 12 | Cap and empty pegs |
| Rifle only | 18 | Bare left pane and loaded rack |

A dead required feed with a waiting member stays `unpowered` with the existing lamp clock. Otherwise use `empty` once neither remains and the visit ends. No extra window lights. The `staffed` mark hands over to the glass between 23 and 16 m. Builder variant 12 remains the turquoise roof.

### Night light R102

[Matched prints, costs and second pass](brochure/night-light/review.md) · [Still camera](../../../src/lookspage/night-light/photo.ts) · [Pool sizes](../../../src/assets/looks/brochure/lights.ts)

Keep the black above the trees and below the mist. Under a lamp the park keeps its own ink, with a green cast and the roof red reduced to rust. Full signal red belongs to danger. The little light already at the eye returns from the ground just below aim, so even a failed circuit leaves a few bricks or leaves to read. The control room and tunnel keep their paper print. The held postcard stays in daylight.

**Level and dressing.** Keep the same 8 m walks and day buildings. Copy the [pen floor, plant reservations and service courts](#inside-the-fence), even for a loose pen. Use the [door placements](#doors-at-night), including gate variant 100 + display number, opening towards the path, and the actual broken bay one span clear of it. Keep one full-size palm on each open verge per 24 m cell and the low night beds. Place the dropped belongings with `leftPieces`. Without this the print can supply the scuffs but cannot show what was dropped.

Survey each public approach in both directions after resolving power. Allow **at most 16 m** between visible pools, with one within 8 m of each turn, tunnel mouth and junction. A lit window, gate, post or ice-cream strip within 6 m laterally counts. In a gap put a battery-lit banner on a dead post, 5.4 m off the centreline, alternating sides. Reuse `prop.lamp` in `dead` and put one untagged warm tuple [0, 3.0, .46, 1.45, undefined, 'torch'] facing the path under the banner. Keep it lit, dip it for .12 s every 5 s by omitting that spill, and stagger by post index × .7 s. A dead feed must still have dark glass and no white distance mark. At a blocked verge use a near-only light above the nearest numbered post instead. The 16 m gap keeps the next landmark inside the 34 m cut even when one dips. These are dressing lights, with no relay, collision, map or gameplay state. Dark meadow off the path relies on the eye pool.

**Renderer.** In `fpScreen.ts` after `rig.frame` and `held.sync`, find `held:flare` in `inEye`. For idle pass the following world tuple to `night.frame` ahead of the ordinary candidates. During a throw give the carried tip the slot only until release. Once the world flare exists, `brief.ts` owns that one pool at Y 1. Never include the body, glow and brief together.

```ts
const tip = worldLights(camera, assetLights('fp.flare', e.clip, e.clipTime))
```

* Each `Light` is [x, y, z, signedPower, Signal?, Pool?]. Keep both optional fields when repeating bays in `entityLights`, including a missing fifth field. Collect far marks before limiting local spill. Keep the nearest 16 in plan distance after reserving held and brief events. Pass physical [320, 180], elapsed seconds and `print: true` to `setLights`. Set `interior: true` during the opening room and exit tunnel, then explicitly false when the player steps outside. Reset it on restart. Keep the opening stage lamps once.
* Cache the kiosk with the stills. Include `fence.electric` and the live `marker.relay` in moving spill when supplied as entities. The dead mast and nearest broken alarm already come via `brief.ts`. Keep their timed owners, pass 'fault' or 'holding' on the mast pulse and 'walk' on the powered posts. Use the asset's own −Z shelter for the shut dome, removing the +Z substitute in `night.ts`. Keep the remaining lamp wave and reset flash.
* Include `clipTime` in the memo key for `station.security` when unpowered and seek its 5 s clip on every draw. Take the 'torch' tuple through the station transform. Use this same XYZ for the hand-lamp mark in `marks.ts`, removing the independent 9 s horizontal offset. Fade the mark in over 11–22 m so the real cage and shutter slots carry it up close. Keep `handlamp:` out of the post list.
* For patched materials share all of `shop.lightUniforms` including `lampCount`, `tint`, `falloff` and `arcOn`. In `night.ts` LIGHT, sour the unlit display RGB with `mix(vec3(luma(base)),base,.74)*vec3(.89,.98,.84)` before multiplying by white light. Add the coloured return and wet highlights once. In INK use that result outside, retaining the copier only inside. Use `horizon(lookEye,time)` in place of the scalar bank. Fade surface by 1 − fog, add glow, apply vignette, then add (fog colour + horizon) × fog × smoothstep(22.72,34,distance). This holds the silhouette until the last metres. Never tint the replacement map face.
* `print.ts` still applies a second full-frame Bayer threshold after sight blur. Replace that final threshold with .5 for nearest rounding. The stock already places the matrix on pool transitions and fog and prints solid black below .031 peak. Preserve the 180 rows, existing depth taps, pixelated enlargement and separate marks. The proofs include the current game pass.

**Pools.** These are kit defaults. Supply the posed fixtures once via `assetLights` and `worldLights`. The shader needs no Three lights, extra textures, shadow maps or pool meshes. All distances are metres. White is [1,1,1], signal [1,.083,.022], sodium [1,.79,.43], torch [1,.76,.48], violet [.55,.29,1]. Negative power selects signal. The last column is the radius in air about the line of sight to the bulb.

| Source | Ink | Reach R | Peak P | Spread S | Air |
|---|---|---:|---:|---:|---:|
| Carried flare, power −6 | signal | 7.1 | 2.12 | .048 | .18 |
| Walk or station post at Y 6.07 | white | 10.4 | 1.86 × power / 11 | .014 | 2.35 |
| Relay mast, Y 9.76 | signal or white | 13.5 | 1.58 | .006 | 2.5 |
| Powered relay box, Y 2.07 | white | 4.75 | .695 | .048 | 1.57 |
| Ice-cream strip | sodium | 6.6 | 1.29 | .076 | 1.65 |
| Hand lamp or battery banner | torch | hypot(Y, 6.5) | 1.1 | .05 | .66 |
| Staffed panes | white | 5.4 | .86 | .08 | 1.31 |
| Empty refuge bar | white | 4.5 | .77 | .12 | .96 |
| Dome crown | signal | 7 | .96 | .06 | 2.3 |
| Gate beacons | signal | 7.7 | 1.12 | .038 | 1.65 |
| Electric pilot | signal | 4.8 | .73 | .09 | 1.19 |
| Electric line, powered only | violet | 3.6 | .69 | .12 | .61 |
| Landing lights | white | 5.4 | .98 | .086 | 1.15 |
| Other doors, signs, brief lights and fixtures of absolute power p ≥ 1 | by sign | min(9, 4 + .6p) | min(1.72, .52 + .14p) | .048 | 1.57 |
| Other small pilots, 0 < p < 1 | by sign | 3.5 | p | .17 | .7 |

At radius r use q = max(0, 1 − r²/R²). Multiply min(2.2, P × pulse × q² / (1 + S × r²)) by .29 + .71 × positive incidence cosine. This reaches zero smoothly and keeps the side of a post legible. Red breathes with .78 + .22 cos(4t + 1.8), except for the steady held tip. The violet feed and its light switch together when sin(5.1t) + .45 sin(37t) exceeds .32. Air uses the same squared shoulder on perpendicular distance, strength .055 × min(4,p) × pulse, fading over 8–32 m along the ray. The eye adds a downward return centred .035 frame heights left and .195 down, fading over 2–10 m. It recedes in red light.

**Cost.** Keep both 'runway' and 'vault' on the strongpoint tuples so rays above the slab can skip the door lights. Leave the active shell's draw hooks intact to cull the hidden storeys on the landing pad. No new submissions for surface lighting. The 20 stills peak at 10,231 triangles and 34 calls in different views. The slowest was the staffed rear panel at 2,527 triangles and 10 calls in both kits, 1,163.9 → 675.4 ms on shared software WebGL. The [review](brochure/night-light/review.md) includes the slower outdoor cases.

**Map lane.** `src/game/fp/mapFace.ts` replaces both UVs and material on `face`. Keep the full-colour sRGB, unlit postcard and original 512 × 325 layout coordinates, notes, wedge and rings. Set `ctx.imageSmoothingEnabled = false` after sizing the canvas, before either call to `paint()`. Draw both crops from the original 976 × 602 picture with source edges rounded to whole texels. Keep the existing clip circle and transform. On each dirty redraw, after the overlays, copy once with smoothing disabled to a 192 × 122 canvas matching the sheet aspect. Upload that canvas in `CanvasTexture`, set both filters to `T.NearestFilter`, `generateMipmaps = false` and `anisotropy = 1`. This keeps the lens on the same coarse grid as the rest of the paper. Check the thin route at the held pose after resampling.

### Existing scene and rules

[In-game review and paired photographs](brochure/ingame/review.md) · [Frame comparison](brochure/ingame/frames.md) · [Placement and clip examples](../../../src/lookspage/ingame/main.ts)

* **Arrival and yard.** Keep the hall against the south edge with +Z out, its red arch on the walk side and the adjacent lab shuttered. Keep the hover names for the far zoom. The hall, lab, service road and windsock already select their day form. Keep `vehicle.helicopter` off the builder, its thumbnails and held plan. This checkout already omits it in `src/core/view/builderView.ts`. On foot keep the separate helicopter on the lit pad at Y 8.01 when the relays are on.
* **Site.** Keep the two gate aprons and the 22 m approach to [the way in](#the-way-in). Stretch `ground.park` to the survey and run [the island](#the-earlier-site-coast) out to sea. The continuous south verge belongs to the walked scene.
* **Trees.** Set `PLAN_LOOK.treeScale` (pens and walks too) to `[1, 1]` in `src/core/data/planLook.ts`. Do the same for `DRESSING.treeScale` and `palmScale` in `src/core/data/look.ts` for `src/core/view/dressing.ts`. Keep the seeded draws so the next tree stays put. Keep these input scales. Use the sizes and extra stems returned by [landForms](#the-earlier-site-coast) on the plan. Leave the understorey separate. At 2.5× a single palm stood over 20 m high.
* **Truce rules.** [Eye-height review and photographs](brochure/truce/review.md) · [Frame comparison](brochure/truce/frames.md). At `63c3686`, `COMPANION.watchers` omits stegosaurus, triceratops and diplodocus. Let those three **respond** to a companion warning they see. Keep the clock starters a separate decision under R62. In `step.ts`, route the warned flock and gentle giant through shadow movement before fleeing or wandering. Keep the giant's 6 m stamp and its immunity to hunting. Keep noise and scatter separate from companion attention under R72–73. Separate packs sharing a feed around the ring in `spawn.ts`. Lab actors 2/5, 3/6 and 4/7 occupy identical coordinates even after the approach.
* **First-person view.** In `src/core/view/firstPersonView.ts` face +Z at the player and select `warn` for all eight species throughout warning, including moving stalk and wander, feeding, alert and rest. Leave actual attacks, charge, leap, stagger and death alone. A hunter merely looking up still uses idle. Use continuous elapsed seconds since warning began, including for the companion. Its attention timer reads zero and the companion clock can run backwards. Keep the display up through the stop. Give an unalerted feed a steady broadside heading chosen at the start of feeding, including compys.
* **Feet.** In the renderer use `poseShadow(instance, seconds, metres, lift)` from the brochure kit for moving warnings. Accumulate signed travel along local +Z in metres per actor from actual displacement. For a stop, freeze metres, ease lift from 1 to 0 over 0.12 s and stay on that sample while seconds continue. This leaves the supporting foot planted even if a collision stops the actor early. Resume from the same metres. For an animal standing throughout, `setPose('warn', seconds)` suffices. Pose before updating the pack. Only the legs differ between these calls.

### Night life

[Photographs and review](brochure/night-life/review.md) · [Proof page](../../../look-night-life.html) · [Example placements](../../../src/lookspage/night-life/photo.ts) · [Tests](../../../src/assets/looks/brochure/night-life.test.ts)

These calls are for the game lanes. The proof makes them on the renderer side using the [brochure index](../../../src/assets/looks/brochure/index.ts). Pass ordinary world-space asset instances, metres, seconds and Three yaw in radians. Core supplies records and clocks only. R102 supersedes the earlier grey treatment of animals and staff. The stock takes their own colours from the day cuts in a pool of light. Tiles 52–56 use the spare U coordinate on unlabelled cuts for hide, cloth, reflective trim, claw and spoor. Keep the living ink inside the common lighting and fog pass. The animals carry no lamps.

**Game view and renderer, animals.** Pair each visible actor key with the result of the existing attention and facing checks in `eyeKind` and `eyesOf`, including a striking headline. Keep the 70° limit. Suppress ignored, feeding and dead eyes. Pass the key and kind through to the renderer so two neighbours cannot trade eyes. Keep the chase through the tunnel, EXIT, distant signals and flare marks as they are.

* In `fpScreen.ts` replace only the animal `createFarPoints` batch and `eyePoints(view.glints)`. Once per printer make `const g = eyePairs(printer.viewport, printer.depth)` and add `g.object` to `printer.over`. After posing and placing each source, before batching or culling, collect `animalGaze(assetName, instance.root, kind === 'marked')`. Call `g.set(pairs)` every frame, including `[]`. Remove the object and call `g.dispose()` on teardown.
* Use the head pins through the whole movement, including the dip of the long neck. For an already culled warning at 34–36 m pass a positioned, oriented and scaled empty Group in place of the root to use [the warning anchors](#warning-eyes). Keep the initial settle delay only for that fallback. Each pin reads depth independently. The print levels the pair and holds the centres at least five pixels apart to separate two reflections on a tiny head. The unmarked look is pale mint, a warning amber, a flare turns it red.
* Use the existing 18 m dark sight, 9 m crouched and 36 m lit or sprinting **only for hunters**. Keep 10 m shadow, 2 m sight tether and 15° between pack members. Separate the small animals on the ground, in threes where the pack has three. Keep scale 1, +Z at the player, the hiss and continuous `warn` time, including the 6 m ground warning. Continue `poseShadow` with signed travel as above. For warnings and incoming attacks facing the player, call `approachFace(instance, assetName, gapMetres)` once after each fresh placement and before gaze and batching. Measure XZ gap from the original root. The helper eases the drawing back along local −Z inside 10 m so a long muzzle stays in front of the eye at contact. Use the original positions for travel, hits and collision.
* Show pack `attack` at 8 m counting down 0.8 s, then `leap` counting down 0.625 s to a 1.2 m hit range. Gallimimus runs away. Use `roar` then `charge` for triceratops, `run` with a moving clock for a charging tyrant even when its timer is zero. Both hit at 2.5 m. Stegosaurus `attack` counts down 0.6 s within 24 m. In `firstPersonView.ts` change only the gentle swing denominator from `LARGE.swingSeconds` to `LARGE.stampSeconds`. At 6 m give diplodocus `attack` elapsed `0.6 * (1 - remaining / LARGE.stampSeconds)` over its 1.2 s stamp, holding 0.6 on the contact tick.

**Opening view and renderer.** Keep the R71 sill solid through 2.05 m, the restart, the cameras and controls. Leave the room, tunnel and threshold lights in place. The timings below run from the opening state, independently of frame rate.

1. Call `breachChart(dome, level)` once on the new breach `opening.dome` before submission. It replaces the catalogue diagram with up to fourteen real pens from `level.animals`, nearest the headline in the park's 2:1 projection. The broken ones are red and the arrow cuts out through the headline pen. Keep the normal `idle` to `breached` switch at 1 s.
2. After placement while `opening:member:${id}` exists call `stageGrab(dome, member, clawOrUndefined, o.sinceCut, o.claw?.sweep)`. Preserve the member variant. The new 2.2 s `person.detail` clip `panic` and the existing `opening.claw` attack share the dome's frame. At half sweep (1.6 s) the hooks close. Keep both subjects through the lift to 2.2 s, even once control returns.
3. Use the R82 `opening:large` and `opening:small` instances at **scale 1** throughout outside and map. Call `stageBite(level.opening.pair.large, large, small, mark, facing, elapsed)` after ordinary placement each frame. Add its non-null return to the eye batch. Use outside beat seconds and then `OPENING.viewTurnSeconds + o.beatSeconds` on map. The new 3.1 s `animal.apex` clip `seize` starts at 3.1 s outside. Keep contact sound at 3.7 s. Other headliners use their existing clips. This replaces the visual pair offsets and 2.5× prey enlargement.
4. Fix the ground mark **10 m** along the outward axis from `OPENING_PLAN.outside`, **5.6 m** for compy prey so the little body clears the jaws in the print. Keep this mark fixed when the player moves. Face back toward the door. With XZ vectors `F = (sin facing, cos facing)` and `R = (cos facing, -sin facing)`, put one `prop.lamp` in `on` at `mark - 3.2 R - 1.35 F`, yaw `facing + π/2`. Use `worldLights(post.root)` once in place of `lamp:opening:pair` and `lamp:opening:pair:beyond`. Seed 1 faces π, so the post sits at X +3.2, Z +1.35 relative to the mark. Keep the map position and pickup.

**Breach state, detail and HUD.** For each lethal interception store the member id, hit tick, ground position and yaw through save and restore. Use the matching `b.companion.fallOn.at` or a clear point `COMPANION.stepInMetres` (3.5 m) in front of the player at impact. Aim local +Z back at that player position. Freeze both point and yaw. Keep the ordinary nonlethal response. Keep a single `member:${id}` per fallen member with the same [release variant](#the-morning-after), including after the 1.6 s hit window, a later hit or the end of the companion event. Remove on rollback past the hit or breach reset.

Call `stageHit(member, at, facing, clipSeconds, optionalRaptor)` after placement. For R123 use `fallShare(intercept.seconds) * member.clipLength('death')` for clip seconds. The guard crosses from the left and takes the blow at 0.32 s. Supply the attacking velociraptor instance for its first 0.81 s then resume normal placement. Aim other attackers at the same shoulder. The existing `death` settles at 1.14 clip seconds. Apply the [witness clock and dropped rifle](#the-morning-after) together. Keep that sample at the saved transform for the return walk. The claw carries its victim away.

In `src/game/fp/hud.ts` use `const { label, faces } = detailStatus(hud.detail)` from [ui/detail.ts](../../../src/assets/looks/brochure/ui/detail.ts). Put the label above the six existing 40 CSS pixel hosts and use `faces[i]` in row order. Keep the R80 window, fade and changed outline. Remove the .45 opacity rule so the crosses stay legible. Both culled and dead get a cross. Waiting and injured count as living, with a patch for the injured. The example reads **YOUR DETAIL   4/6 ALIVE**. The station keeps its original printed portrait.

**Level and scatter.** At a suitable broken side bay of a loose or headline pen, append `...spoorPieces(key, speciesId, breakAt, facing, clear)` once to the breach stills. Use a stable bay key, centre at finished grade and local +Z outward. Reject a disc in `clear(at, radius)` if it overlaps a fixture, door, gate passage, pickup, blocked ground or previous reservation. Reserve accepted discs. The flat drag can cross paving. Leave the working gate and collision alone. Variant 2 occupies an already missing bay, so omit duplicate wreckage there. Unsupported species and rejected locations return an empty array.

| `prop.spoor` variant | Maker and evidence | Metres outward | Clear radius |
|---|---|---:|---:|
| 0 | Tyrannosaurus, fallen gallimimus and three-toed print | 2.4 | 3 |
| 1 | Velociraptor, compy drag, paired toe cuts and quill | 3.3 | 3.6 |
| 2 | Triceratops, grille pushed outward and heavy tracks | 0 | 3.6 |
| 3 | Stegosaurus, four curved spike cuts and a plate | 3.3 | 3.6 |

The helper adds .021 m to Y, keeps scale 1 and supplies the `spoor:${key}` still with null length and clip. Batch by variant. No interaction, light slot or collision.

### Inside the fence

[Day photographs and measurements](brochure/day-pens/review.md) · [Before and after](../../../look-day-pens.html) · [Example placement](../../../src/lookspage/day-pens/photo.ts) · [Bounds and costs](../../../src/assets/looks/brochure/day-pen.test.ts) · [Original exhibit surveys](brochure/exhibits/review.md)

Import the three new helpers from `src/assets/looks/brochure/index.ts` on the renderer side. The animal sizes below are **builder illustration only**, including the same daytime pen in the operations console. They never apply to the paper map, siren actors outside the pen, breach, night opening or any collision or sight calculation. Keep all existing asset sizes, pivots, poses, clips and actor counts. A compy in a three-cell square is a proof subject only.

**Resident.** In `src/game/builder/topDownScene.ts` replace `grown` for pen animals in `amble`. Keep the paused clock, `roam` and the existing order of held, stunned, hand-fed and free cases. For the last case use the original entity scale on every frame. Here `h` is a half-height in world metres, independent of canvas size. The parameter called `step` in `amble` is elapsed time.

```ts
const h = halfHeight(pointer.view().step)
const pose = roam(pen, time - (paused.get(e.key) ?? 0))
const d = penDisplay(pen.species, pen, pose, h)
fedAt.delete(e.key)
return {
  ...e, at: { x: pose.x, y: e.at.y, z: pose.z },
  scale: e.scale * d.scale, variant: d.variant, facing: d.facing, clip: pose.clip,
  clipTime: pose.clip === 'walk' ? time * d.walkRate : time,
}
```

* The two columns are target multipliers at half-heights 22 m and 80 m. The curve eases between them and holds beyond. A projected half-length and half-width on each survey axis reduce the multiplier near a fence, leaving .65 m spare. Long sections present the flank to the camera and the shoulder leads through turns. A fixed gait rate per species keeps the step clock independent of zoom. Keep the ordinary moving stencil shadow. The stegosaurus also swings its neck and spiked tail during day `walk` and `idle`.
* Apply `d.variant` in each pen branch. Below 135 m it is 0. At 135 m and above it is 81 for all eight. Variant 81 poses the same joints, simplifies small faces and draws them in one moving mesh per resident. The thin ends of the tails and both long spines stay whole. Allow the entity layer to replace that instance on a zoom change. Include both key and variant in `movingKey` for the shadow pass, e.g. `moving.map(e => [e.key, e.variant ?? 0].join('@')).join('|')`. Do not put variant 81 in a shared pack batch. Its vertices belong to this pose. Night ignores 81.
* For a held arrival use the same call with `{ ...pose, facing: hold.facing }` and final argument `true`. Retain hold clip, time and pause accumulation. For stunned use `{ ...e.at, facing: e.facing }` with `true` and keep the original position, clip and clock. For R50 use `penDisplay(pen.species, pen, { x: pen.x + pen.span/2, z: pen.z + pen.span/2, facing: 0 }, h, true)` to get a steady scale independent of the hidden walk. Feed `assetSpec(e.asset).size[2] * e.scale * d.scale` to `feedingPose`. Use its position, yaw, `eat`, `fedAt` and existing clock. Its deliberate reach over the fence is the exception to the roaming clearance.
* Preserve the figure of eight at X .18–.82 and Z .56–.88. The foreground carries flat plants, tracks, nests and wear under .30 m. The back bank takes the water, tall vegetation, food and rock. Nothing in the cut changes walking surfaces or adds a collider.

| Resident in variant order | Near | Opening and far | Survey and reason for the open ground |
|---|---:|---:|---|
| Gallimimus | 3.9 | 5.9 | Sun-yellow savanna, windblown grass and flat thorns around a broken running circuit |
| Stegosaurus | 3 | 5.3 | Fern fans, pine stands and sheltered pools around a grazed clearing |
| Triceratops | 3 | 5.2 | Lime pasture around a stepped clay wallow with muddy prints and rubbing posts |
| Diplodocus | 1.46 | 2.48 | Jade floodplain, broad lily channels, palm groups and a diagonal swath below a high browse rack |
| Dilophosaurus | 3.65 | 5.25 | Emerald fern banks, sedges and channels with a winding gap through the cover |
| Velociraptor | 6 | 9.6 | Tangerine dunes with paired runs, a palm oasis, a dry sandstone ridge or twin pools |
| Tyrannosaurus | 2.35 | 4.35 | Green pine country beneath dark tors, heavy three-toed tracks in churned red earth |
| Compy | 14 | 24 | Citrus orchard, small pools and a scatter of straw nests with eggs |

**Floor.** Continue using `dayPlanner` → `penExhibits` → `exhibitPieces(p.species, p, p.pen, all)` in the day plan. Keep the old ground tint and filter out `ground.pen` and meadow trees inside the square exactly once. Keep `serviceApproaches` after the substitution. The placement API and encoded variant are unchanged. Preserve the original id through a loss. Use the same records on paper and on foot.

* The plan form takes the low XZ corner, span in metres and `feeding`. The original entities reserve glass and keeper hatch cells. The hand-feeding lane extends from the deck to half the survey depth. Omit raised details and their shadows in those cells. Include glass and hatch XZ positions in both `dayPlanner` and `penExhibits` cache keys so moving a structure with unchanged entity count refreshes the mask. For a plain square `exhibitPieces(species, penCells(pen), pen.id)` also accepts unordered cells, returning no pieces for an empty list.
* The single `ground.exhibit` still is 24 × 10 × 24 m at the square centre, Y .02, zero yaw, uniform scale equal to cells per side and null length and clip. Use the full returned key and numeric variant. The low three bits select species, then five for side and eight for the seed. Above bit 15 sits the row-major reservation mask. Avoid 32-bit truncation. The seed cycles at 252, with three plans per species and alternate east–west reflections. The whole seed drives smaller details. Beds increase with area up to the five-cell survey. Water stays north of halfway. Fallen trunks are checked along their length against the bent shoreline.

**Gate and labels.** In the builder and operations pictures, before `splitStill`, pair the existing `pen:${p.pen}:gate` entity with its pen and pass `variant: penPlaque(p.species, (p.pen % 99) + 1, p.unseen && !view.demo)`. Do this where the demo flag is available, before `scene.frame` and any siren substitution. On the operations console the demo is over, so use `p.unseen` directly. Preserve the entity key, yaw, tint and clip for `escapeBay`. Include the variant in the moving shadow cache key so the pass follows a replaced instance. In `builderScreen.ts` remove the two label generators for `kind: 'unseen'` and `kind: 'pen'` and remove `.dp-label.unseen` in `panels.ts`. Keep R78 visibility, the inspection card, hover names, defect and incident marks. The enamel sign carries the species in profile and the painted two-digit number. A hanging gold closed-eye pennant comes off when a viewing point can see the animal.

The new day `gate.pen` variants are 200 + 100 × zero-based species index + display number 1–99, plus 800 for the pennant. Use the helper, preserving the last two digits. For `parkPicture` or `exhibitsOnPaper` set the final argument to false in both orientations. Legacy day numbers still work. On foot keep 101–199, the existing leaves and matching broken span.

**Feeding deck.** Where `builderView.ts` resolves the target pen of each view, supply `platform.deck` variant 1 for `SPECIES[pen.species].builder.diet === 'herb'` and 0 for predators or no target. Include the deck variant in the still cache key. Keep local +Z toward the pen, the current cell, stairs and scale. The day counter holds browse or a bone-in haunch. Leave the damaged night derrick and fixtures alone.

For the open park reuse guests returned by `walkers` with `idle` or `wave`. From the centre of each stopped guest's walk cell, step one cell along their stop yaw to match the deck cell. In stable guest order replace up to four entries per deck with `{ ...guest, ...deckPlace(deckEntity, slot) }` for slots 0, 1, 2, 3. The returned X, Y, Z and yaw are world coordinates. Pass these straight to the existing `guestCrowd.draw` in the same order. Its `Walker` already supports Y. Keep other guests, keepers, sirens and all gameplay counts untouched. The proof stages four existing guests at the rail to show all slots.

**Paving.** The brown squares are `road:${cell}` service cells. Call `serviceApproaches` once per fresh plan in `dayPlanner`. It returns a new list, resets the service arms to yaw zero, joins adjacent roads, walks and aprons using N 1, E 2, S 4, W 8, and opens the matching walk branches. Leave its changed keys intact for still batching. Keep the existing clearance at junctions in `walkPieces`. Variant 0 is a straight local Z approach. Variant 16 is the 24 m court, one per `station.security`, `building.strongpoint` and `building.bunker`. It snaps back to the survey centre despite the station's jeep offset. The hall and lab already own their aprons. Where a road or walk touches their footprint, the helper slips a short 8 m wide strip under the inset edge at Y .015. No adjacent route means no extra strip. The three inlays are integral to the normal hall and `ground.forecourt` in both looks. Keep the existing bus loop and place no decals.

**Occupied centre.** For the live plan and console, find `c = commandCenters.find(c => c.occupied)`. Match the intact `building.bunker` by centre coordinates, set variant 1 there and 0 elsewhere, and invalidate any cached instance on transfer. Keep the existing clips. Replace the old canvas pool and watch textures, `glowImage`, `frameImage`, `drawGlows` and `drawWatched` in `topDownScene.ts`. Make one `const ring = commandGlow()`, add it directly to the plan scene outside the stencil, set `ring.visible = !!c` and, when occupied, `ring.position.set(c.x, .09, c.z)`. Leave scale 1. The light fits one cell at every zoom. The normal `lookStock('builder').setLights({ time })` clock supplies the 2.4 s pulse. Preserve the camera glide on transfer and switch the local light to the new seat, keeping its whole journey off the river. Dispose the ring geometry and material on closing. Use variant 0 and omit live light and reach on the printed map and in the breach.

**Reach.** In ordinary play show just the occupied light. While placing or inspecting a command centre, show `commandReach(c, clear, watched)`. For the occupied seat supply `pens.filter(p => p.watched)`. For a preview supply that candidate's watched list from the game. The amber dashes edged in teal follow the outside cells at Euclidean range `(c.watchMetres - c.span / 2) / 24`. Return true from `clear(x, z, radius)` only for a full dry 2 m disc inside the site, clear of river, walk, road, buildings, ridge, moats and pens. The watched corners lie just inside their fences. Keep the existing defect indicator. When `v.regulation` is present (station tool or R), use `stationReach(v.regulation.cells)` in place of the coverage fills in `builderScreen.ts`. A pale cross on teal or a short stroke on coral identifies each checked cell. Both reach helpers return a world-space mesh or null. Rebuild only on layout, selection or coverage changes. Remove and dispose the geometry when dismissed, retaining the shared stock material. Neither helper changes the rules.

**Breach.** Keep `exhibitsAtNight` in `src/game/scene/exhibits.ts`. Before `fpScreen.ts` syncs stills it replaces each old pen floor with the same `exhibitPieces(p.species, p, p.pen, entities)`, using the day records and reservations. Keep the id even when the animal is loose. Suppress the old `PEN_KINDS` scatter from `dressLevel` by filtering only plant entities keyed `pen:${cell}:tree` or `pen:${cell}:${k}` after the seeded draws. Leave gate, fence and debris entities alone. Use the full mesh bounds for culling because a 120 m pen's centre can be well beyond the 34 m fog limit. The same geometry takes the stock night print, with a little grazing light on the bank. There are no new lamps. Use the [night gate placements](#doors-at-night) including the open gate's muddy escape trail on the paving.

The [R102 comparison](brochure/day-pens/night-changes.png) shows the five changed light studies in order from top to bottom. The electric feed, flare fence, open gate and number see the new turf or bank through the rails. The floodplain follows the revised lily channel and palms. The other 15 light, 230 night-read and 182 night-life photographs match the pre-change control byte for byte. Keep the existing fog, fixture slots, light ranges and night animals. See [the measurements](brochure/day-pens/review.md) for the comparison method.

In `pavedLayout` the building squares already exist. Replace each `pave:square:${cell}` walk square with `servicePad(square)` once, preserving the narrow strips, kerb openings and door positions. The helper needs only the square entity and produces variant 16 at Y .014. Retain the opening set's exclusions. Give `createKerb` and `reflectorPoints` the original layout so these courts continue to count as plain squares. Existing night service strips keep variant 0, length 6 and local Z stretch. Never run the plan join helper on these merged strips.

### The ice cream walk

[Near, middle, widest and eye height](brochure/crowd/review.md) · [Frame comparison and costs](brochure/crowd/frames.md) · [Layout](../../../src/assets/looks/brochure/walk.ts) · [Example scene](../../../src/lookspage/crowd/main.ts)

**Builder and console.** In `src/core/view/guests.ts` use 12 outfits for the public walk. Keep the stable walker index modulo 12, current lanes, pauses and wave timing. Keepers still use two. In `src/game/builder/topDownScene.ts` import `guestOutfits` and `guestScale` from the brochure index. Pass `guestOutfits` as the third argument of the walk's `createCrowd` and use the following in `drawPeople`.

```ts
const a = guestCrowd.draw(guests, time, guestScale(halfHeight(pointer.view().step)))
```

Keep `grow()` for keepers and animals. Keep `arrivalCrowd` at 1× with the existing four outfits and lane schedule. The walk stays at the old sizes through step 6 and grows from 3.2× to 4.35× at step 7 and 4.6× at step 8. This gives the widest hat about five pixels at 1440 × 900. On foot use 1×. One `person.guest` batch key still covers every outfit. The kit sets instance colour on the torso once, when the batch is built.

**Layout and level.** Use the [same ordered 8 m public walks](#what-the-day-left-behind) as `leftPieces`, in world metres. Place the required sites, rails and lamps first. The caller knows their positions. Pass a pure `clear(point, radius)` that rejects any horizontal disc touching a gate or its approach, a viewing platform, deck, sightline to the pen, stairs, queue, station, door or its approach, fixture, plant, fence, junction, another walk, water, service road, pickup or earlier run's reservations. Include the whole cell and its access to the walk for each gate, door and viewing stop. Keep the first 6 m around junctions free. Use the **union** of both looks' footprints including overhangs, even at night. Place optional meadow scatter last and keep it out of these reservations. The helper checks bends and the full width of its own path. An empty or blocked run is legal.

Import `leftPieces`, `walkPieces` and `walkRadius` from the brochure index on the renderer side. Cache both layouts until paths or reservations change. Start `party` and `stop` at zero for the park. Do this once per run before adding its discs to the shared reservations.

```ts
const seats = leftPieces(id, points, 'builder', party, clear)
const fallen = leftPieces(id, points, 'breach', party, clear)
const day = walkPieces(id, points, 'builder', clear, seats, stop)
const night = walkPieces(id, points, 'breach', clear, seats, stop)
party += seats.filter(e => e.asset === 'prop.left').length
stop += day.length
for (const e of [...day, ...seats, ...fallen]) reserve(e.at, walkRadius(e.asset))
plan.push(...seats, ...day)
level.push(...fallen, ...night)
```

Supply the **day** seats to both calls. Append each set once. `walkRadius` already includes map enlargement. The first piece is 8 m in, then gaps repeat at 11, 14, 9, 8, 13, 10 and 16 m. A failed placement tries the other verge, then advances 3 m. The ten stops cycle through bed, flags, table, bin, kiosk, Pip, bed, table, flags and bin. That gives a kiosk about every 116 m without putting an identical pair opposite each other. Local +Z faces the paving. Keep the returned scale, orientation, height and keys. Keep prices, admissions, navigation and interaction unchanged. The shutter carries the R102 pool.

**Renderer.** Add `prop.flowerbed`, `prop.flags`, `prop.parasol`, `prop.bin`, `prop.ices`, `prop.sign.pip` and `prop.left` to `INSTANCED` in `src/game/render/instanced.ts`. Use the ordinary still stencil. In the live plan, pull out the `flutter` entries before still instancing, batch those separately under one key with `batchCopies`, and call `setPose('flutter', seconds + e.clipTime)` on each source before updating that batch. The cloth swings over two seconds. The poles carry a fixed six-triangle silhouette, so their pass can be built once. In `parkPicture.ts` freeze the builder at its initial flag phases. In `fpScreen.ts` use the breach set, all clips null. Keep the shutter still and submit its built-in strip once. The bent parasol and the half-shut kiosk are built into the night stock.

**Pens and destinations.** Use [the exhibit placement](#inside-the-fence) and keep the gate opening unchanged. Keep whole 8 m bays, +Z out, and the existing electric state. Wire has a deep teal rail and white posts, electric a gold rail and red caps, heavy a continuous cream wall. The low guest rail stays red. The broken bay still has a gap. Colour at the widest step comes from the viewing platform's red stripes, the feed deck's gold canvas, the station's turquoise roof, and runs of red awnings, teal parasols and gold flags. For `station.security` select **12** in builder, console and paper-map placements (including previews). Keep the current map scales and the night duty variants 0–11. The platforms need no new variants.
### The earlier site coast

[Day ground and costs](brochure/day-ground/review.md) · [Proof](../../../look-day-ground.html) · [Earlier fields and headlands](brochure/ground/review.md) · [Fields](../../../src/assets/looks/brochure/fields.ts) · [Placement](../../../src/assets/looks/brochure/land.ts) · [Proof adapter](../../../src/lookspage/ground/placement.ts) · [Checks](../../../src/assets/looks/brochure/land.test.ts) · [Earlier island](brochure/land/review.md)

**Day and paper.** Import the helpers from the brochure index. Apply the same layout in `topDownScene.ts` (builder and console) and both orientations of `parkPicture.ts` (including the held map). Use the existing 24 m cells, survey, seed, picking, movement and collision. Keep the rectangular `ground.park` at grade, terrain at .01, pen at .02, road at .03 and walks at .04. Keep the blue background `#139ec5`, the existing water clock and the interior trees. Leave the old `surround:` scatter and plane out.

1. **Colour at every cell.** Use the original still list after omitting penned forest floors, before adding the approach. On a change of site dimensions or of the standing forest, water or ridge centres, cache `const field = groundFields(site.width, site.height, still)`. Immediately before drawing each day camera, including the one-off paper exposure, call `lookStock('builder').setGround(field)`. Stock is shared. Rebinding the same object costs no upload. Restore the current plan's field and clock at the next plan draw. The ground and shelf use this same map, so no per-cell mesh or tint is needed.
2. **Coast and landmarks.** The current `dayPlanner` and `wayIn` calls already supply the layout. Keep one `coastPiece(width, height, gate, terrain)` even without a hall. Use cell counts and all `ground.water` and `ground.ridge` centres. Use `gate = hall ? Math.round(hall.at.x / 24) - 1 : -1`. Keep the returned key and **full JS number** for caching and instancing. Bits 0–17 give the survey, 18–43 give the two possible ridge contacts and 44–52 choose sites from the island's immutable seeded river cells. Inside the coast, `landmarkPieces(variant)` returns local metre offsets for the great almond, stone arch and spring. They are already part of the same draw. Never place the records separately. Keep the coast centred at [12 × width, −1, 12 × height], yaw 0, scale 1 and null length, outside the stencil pass. Retain only the two gate aprons from `vergeTiles` and the existing approach, loop and four road runs when the hall exists.
3. **Crossings and woods.** Keep `islandForms(near)` calling `landForms` once on a fresh seeded list per layout change. Include both a `ground.ridge` and a `ground.path` or `ground.service-road` with **identical X,Z cell centres** for every crossed cell. Give the ridge its original four joins, even through the crossing. A road spanning several cells must supply its occupied centres to the helper before batching. Include asset, centre and raw variant in the layout and shadow cache keys, and preserve the returned variant in each clone or instance key. Rebuild on paving removal too. The helper adds 0/16/32 for broad, saddle or fluted rock and bit 64 for a level cutting. It clears ridge joins between consecutive cut cells and ends each remaining spur short of the 8 m walk or 6 m road. Keep pedestrians and paving at their usual grade. Seed 1 day two crosses at (252,396), ridge mask 10, walk mask 5. Water keeps its existing eight bank phases.
4. Keep forest floor keys and their `:tree:n` suffixes and the pen floor lengths. The four surviving neighbours determine the exposed fringe. Its first stem survives, with 4–10 m thinning at the edges. Outside pens `landForms` selects `plant.sea-almond` 3–5 for spreading green, tall lime and double copper crowns. Preserve the returned .62–1 scales and `sapling:` keys in the same tree batches. Regenerate from the original still list after clearing a cell. These extra trees only dress surviving forest cells on the plan. `arrivalPieces` selects its own day crowns. Keep the original trees 0–2 on foot. Inside pens [the exhibit layout](#inside-the-fence) replaces the trees.
5. **Open ground.** In `island.ts` use the same arguments for `meadowPieces(width, height, meadow.seed, clear)` and `scrubPieces(width, height, meadow.seed, clear)`. Concatenate them inside `dayGround` before `besideLife(..., life)`. Keep the existing `cellAt(i,j)` lookup in `meadow.clear`, with zero-based column and row, excluding wet or occupied cells and all access reservations. Each clump fits its cell after turning and returns in place when construction is removed. Preserve keys, facing, height and scale. Instance `plant.meadow` by variant in the existing unshadowed layer, patch 100000 m, up to six draws. The poppies, daisies, buttercups and stones keep variants 0–3. Low flowering scrub uses 4 and shell with pale flowers uses 5. These pieces have no clips, lights or game effects.

**How it chooses the ground.** Meadow, seed grass and scrub cover open land. Surviving woods extend the scrub, water adds shell, and a ridge adds ochre. In a tie they win in that order. At each 12 m corner the existing 256² map holds one soil index in alpha. The shader picks the colour covering most of the sample and trims its edge. Only the folded grass, leaf and broken shell stamps in RGB use filtered mips. They repeat every 24 m. The crest samples the same ground. Stems, shrubs, cliff faces and shore rocks use solid triangles.

**Breach renderer.** In `mountFirstPerson` in `src/game/fp/fpScreen.ts`, bind the same field once per breach site before the first draw. Import `groundFields` and `lookStock` from the brochure index. Use the day plan already on the scenery. It contains the surviving forest floors and every water and ridge centre. The helper ignores the other entities.

```ts
if (breach && scenery.plan) {
  const { site, entities } = scenery.plan
  const field = groundFields(site.width, site.height, entities)
  lookStock('breach').setGround(field)
}
```

Rebind the cached field if another breach site uses the shared stock. The 128² night grass keeps its wear in RGB and takes the same indices in alpha. Unbound night studies retain the original print. Keep the existing `riverForms` at grade, night trees and scales, forest litter, `walkNight` (already includes both meadow helpers), south verge, R102 pools, fog and clock. Keep the additional plan saplings and coast mesh off the walked level. All three landmarks lie outside buildable land. No new core records, collision, lights, paths or clips.

### What the day left behind

[Day and night photographs](brochure/left/review.md) · [Frame comparison](brochure/left/frames.md) · [Walk helper](../../../src/assets/looks/brochure/left.ts) · [Placement and shift tests](../../../src/assets/looks/brochure/left.test.ts)

**Builder and level.** Lay out belongings once on the public walks. Use the same ordered centre lines in both views, including the walk past the first relay and station. Start at the guest side of the command approach and work outward. Cover branches too so the builder gives away no route. Split at gaps, water, doors, service roads and changes of width. Join consecutive 8 m stretches around corners. Visit an edge once. Cache the layout with the paths. Do not scatter again at a relay change or on reload.

**Renderer.** Import `leftPieces` from the brochure index. Pass the unique walk key, an ordered array of world `{x,y,z}` points in metres (Y at the paving top), look, running party index and a shared clearance predicate. Start the index at 0, then advance by the number of returned `prop.left` entities for each run. Append the returned stills in the builder, its held map and breach scenery. Use scale 1, no clips, lights, interaction, collision or admissions. Batch by asset **and variant**. Add `prop.left` to the renderer's still instancing list. Use the ordinary day stencil.

```ts
const stills = leftPieces(walk.id, walk.points, look, first, clear)
first += stills.filter(e => e.asset === 'prop.left').length
entities.push(...stills)
```

Return false from `clear(point, radius)` if that horizontal disc overlaps another fixture, reserved feeding spot, previous run's party, door approach, crossing, queue, stairs, rail break or the opening pickup. Test the same reservations in both looks. Keep the first 6 m either side of a junction free. The helper tests both the seat and the fall, retries 4 m later and carries spacing across vertices. The first party is 12 m in, then gaps cycle through 31, 42, 26, 37 and 28 m. A clear 200 m run gets six. Five gaps for six objects keep any one shape from announcing a fixed distance to the next. Walk order is pushchair **0**, plush Pip **1**, camera **4**, two drinks **2**, guest outfit 2's sun hat **3**, souvenir bag **5**. The chair stands at the paving edge. Each other item sits on a bench at seat height .484 m. Keep that same bench, variant **1**, clear after the cut. The belongings land 1.83–2.10 m off the centre line, turned towards someone approaching. If placing by hand use the same variants. Retain the ordinary **0** bench with its cap and parcel at viewing points. Use the one-based species variant for `prop.sign.exhibit` in both looks. Use [arrivalPieces](#the-way-in) unchanged for the welcome board, balloons and bus.

**Gameplay and view.** Use the [power and waiting rules](#doors-at-night) below. Point station +Z down the approach. At a live station with a rifle to issue pass the first waiting member's zero-based roster index **0–5** (Okafor, Reyes, Dana, Marsh, Abara, Lindqvist) to `station.security` in `staffed`. Its picture is on the west wall. The guard is part of the shell. Trigger the handoff at the actual open doorway (local X −1.87, Z 1.86), with the rack in sight. A whole-cell trigger can arm the player before they see the window. On `memberJoined` remember that first index for this visit. While still inside, use **6 + that index** and keep `staffed` and its lights. This removes the built-in figure for the joined actor and leaves the rack, empty hooks, radio and portrait visible. Rebuild the instance when the variant changes. End that exception at the first step out. Use the live waiting list and feed again, normally `empty`. For separate rifle and person states use the [room offsets](#reading-the-night). Keep the actual saving, rifle, flare and refill rules with the game. No second light at the rack.

**Look.** Use the fractional strokes in [Finding the way](#finding-the-way-at-night) for the full walk. The room and dropped objects need the ordinary eye light, stock print and sight pass. No local exposure override.

### Doors at night

[Before and after, including all six lamp counts](brochure/doors/review.md) · [Frame comparison](brochure/doors/frames.md) · [Eye-height placement](../../../src/lookspage/doors/main.ts) · [Passage and light tests](../../../src/assets/looks/brochure/doors.test.ts)

These are breach placements at scale 1. Keep every builder variant as it is. The route on the first-person map belongs to the game lane. Use the same origin and facing for the mesh, fixtures, collision and interaction. A changed variant needs a new instance. Set a clip before collecting its lights and refresh them when it changes.

* **Pen.** Keep the same [exhibit](#inside-the-fence) after dark. Pass **`100 + penNumber(pen.id)`** to `gate.pen` at night for both `open` on loose pens and `closed` on held or recontained pens. Local +Z points out. Using a new variant keeps the original leaves in existing night photographs of other subjects. Reserve the full 8.12 m span for the gate and keep the path |X| < .85 m clear through Z −3.1 to +3 m when open. The prints sit at Y .034 above the .02 walk. Close the collision with the latch. Keep the existing skip on the loose edge across the gate. Pass the same **`100 + penNumber(pen.id)`** to `fence.broken` on each separate loose span, with the usual alarm. A lone working post with a hanging red triangle was the object in frame 08.
* **Strongpoint.** In `breachView`, point `building.strongpoint` +Z toward `buildingDoors(park).strongpoint.outside` from its inside cell. For offset (dx,dz) use `Math.atan2(dx,dz)`. Rotate the pad and its aircraft with it. The bar is at [0, 1.66, 9.61], the first lens at [3.02, 2.08, 9.95], pitch .64 m. Supply the 1–6 required relays in stable level order, including on reload. Bit zero controls the leftmost lens as seen from outside. A live bit is white, a dead bit red. Variant zero is a two-lamp catalogue fallback. No separate lamp meshes, point sprites or spills. Keep the step a save and refuge even during `closed`, sound a locked try there and keep the approach clear of props. `open` moves the bar up to Y 4.19, shows all white and exposes the flight from local Z 7.01 to 2.05. The game supplies the transfer to Y 8.01 and the aircraft.

  **Level and game must agree on the exit circuits.** Preserve the order from `doorRelaysOf(level)`. Supply one ordered list `required` of 1–6 exit relays. Use that same list for collision, the door event, the clip, the aircraft and the lamps. Validate the count when generating a level. Taking the first six only in the renderer would leave an all-white door that still refused to open.

  ```ts
  const n = required.length
  if (n < 1 || n > 6) throw new RangeError('The strongpoint needs 1–6 exit relays')
  const mask = required.reduce((bits, r, i) => b.relaysOn[r.id] ? bits | (1 << i) : bits, 0)
  const variant = 64 * n + mask
  const clip = mask === (1 << n) - 1 ? 'open' : 'closed'
  ```

* **Security.** Move `station.security` from fixed scenery to one keyed entity per station. Use `empty` when nobody waits and no rifle remains, except [during the handoff visit](#what-the-day-left-behind). A waiting roster with a dead assigned feed gives **`unpowered`**, a shut grille with a moving hand lamp. Drive `clipTime` in continuous seconds for the 5 s hand-lamp cycle. On the tick its relay comes on use `staffed` if still occupied. An occupied station without a power prerequisite starts staffed. Use the live waiting list, the R74 feed assignment and its actual relay bit on restore. Never double up the waiting people outside. Show the real actor on joining. Only staffed sites get the station post and offered rifle. Keep the path at [−1.87, .29, 1.86] clear for empty and staffed saves. Keep the grille shut while unpowered. Keep the route on the map tied to the same relay and station (R88).
* **Cable.** In the renderer import `feedCable` and `Cut` from the brochure kit. The unpowered inlet ends at local [3.425, .379, 2.46] toward +X on the slab. Pass `feedCable(cut, points)` an ordered list of world [x,y,z] bends from that transformed endpoint, down off the step to Y .09, along the paved feed and back to the relay shoe [1.2, .085, .32] in the platform frame. The helper lays 14 cm black cable with pale collars into an existing cut. Include a bend around the platform upright. The sample lead in the photographs runs east. The level chooses the actual path. Remove this unpowered branch with the inlet on shift change. Keep the lamp circuit below.
* **Other command centers.** Add one keyed `building.bunker` per `park.otherCenters` at its original building centre. Point **−Z** toward the approach. Use `closed` until the player opens the door, then **`open`** while the passage is in use. Match the gap |X| < 1.7 m at Z −6.82, floor Y .2. Both intact clips use one near-only `shelter` mark. Treat the room as a dark refuge. Keep the occupied center on the existing opening set, then `breached` with the split red arch. Never add the opening tunnel, console or command signal to the other centers.
* **Guest rail.** In `dressLevel`, on a dry crossing toward a loose gate or a crowd route, split the rail run at the crossing and replace just one 8 m bay with `fence.light` variant **2**. Leave its neighbours at 0 or scarf 1. Keep local −Z on the walk side and an unobstructed strip |X| < 1 m through the bay in navigation and collision. Do not point it into water, a held fence, a platform leg or a parked jeep. Avoid stretching the break over several bays. For instanced scenery use a distinct key when changing a bay in place.
* **Flowers.** Keep the original scale and seeded draws. `plant.heliconia` 0–2 and 3–5 now share the same three low night clumps. All four rosettes have folded blades and low cups. This removes the solitary red crown even where the forest meets a pool of light.

### Finding the way at night

The station and strongpoint marks here document the earlier test. For 05 use [the lit walls and gate](#the-night-from-far).

[Review and complete prints](brochure/night/review.md) · [Turn](brochure/night/turn-after.png) · [Range card](brochure/night/lights-after.png) · [Mark recipes](../../../src/assets/looks/brochure/signals.ts) · [Proof renderer](../../../src/lookspage/night/signs.ts)

Read across in **320 × 180 pixels**. Sizes are width × height per mark, distances horizontal from the lens. Count and gaps carry the meaning in a single frame. The far marks use white and signal red. The brightest white belongs to the way out. The broken red arch belongs to the place the player has already escaped. The empty room has no distant invitation.

| Source and height in metres | At 120 m | At 40 m | At 10 m | Rhythm and reason |
|---|---|---|---|---|
| Walk, 6.07 | white 1×1 | white 2×2 | one caged white diffuser, banner below | Steady. Follow the single dots. No point or spill when dead. |
| Fence, 2.99 electric, 4.51 broken, 5.78 gate | red 3×1 per beacon | red 5×2 per beacon | red porcelain switch lamp, broken post cap or gate pair | Breathe together from 56 to 100% every π/2 seconds. Repeated dashes warn of a boundary. |
| Dead relay, 9.76 | red diamond with two 2×2 lenses | red diamond with two 3×3 lenses | open fork, diamond, dark case and handle down | Upper lens alternates full and 35% every .625 s. Lower stays on. |
| Held relay, 9.76 | white lower half | split diamond, short white bar | white lower half, six progress windows, handle rising | Upper fault lens still blinks. Progress follows the hold. |
| Live relay, 9.76 | white diamond with 4×1 contact | white diamond with 7×2 contact | white diamond, handle up, lit circuit | Steady. The contact closes the switch. |
| Staffed station, 2.04 | two white 3×2 panes | two white 5×3 panes | backlit sentry and rifle when present | The gap grows from one pixel at 40 m to two at 30 m so rounding leaves a divider. |
| Empty station, 2.47 | black | black | short dim white 3×1 over the open door, slatted shutters | Steady, inside 18 m only. A nearby refuge. |
| Command dome, 5.86 | split red arch 10×5 | split red arch 13×7 | ripped ribs, red arch and split-arch fastener plates | Steady. A break in the crown marks the way back. |
| Visitor hall, 8.21 | white 5×1 wings around a raised red 3×3 | white 9×2 wings around red 4×4 | pale round caps either side of the red marquee | Steady. The widest fixed mark recalls the two ticket wings. |
| Strongpoint, 15.63 | 9×2 white over 5×1, 20 rows of beam | same foot, 35 rows of beam | white lens, striped windsock, helicopter over the lock, white stairs when open | Sweep in six seconds. The fixed foot gives a bearing at any phase. Only this mark has unlimited range. |

**Look lane, points.** On the renderer side read the optional fifth field of `Light`, now `[x, y, z, signedPower, Signal?, Pool?]`. The kit exports `Signal`, `rhythms` and `signalPrint(kind, groundMetres, seconds, strike)`. Each call to `strike(right, up, width, height, value, red)` describes a rectangle in **fractional print pixels** relative to the projected lens. Keep the sizes and offsets as floats. The curve runs through the old sizes at 120 m, 40 m and the 11 m handover. In [signs.ts](../../../src/lookspage/night/signs.ts) use `start` on each axis, draw out to floor and ceil, carry the original bounds to the fragment and multiply the light by the area of each pixel inside the rectangle before quantising. Rounding the sizes would bring back the jumps. Use the proof renderer in `print.over`, additive after sight blur, snapped to frame pixels, with the existing white, signal red, Bayer matrix and 31 levels. Use the camera clock for all marks. Ordinary marks fade in over 11–22 m and retain 64% at 120 m. For `staffed` the extra 16–23 m fade keeps additive light off the figures. Test the whole mark at the lens against scene depth with the existing 1.6 m pull. Test the beam per pixel so the upper light remains visible above an intervening roof. Keep the 34 m geometry and fog cutoff. No halos. Keep glints, flares and brief effects separate.

**Look lane, sources.** Replace the sign-of-power fallback and the hard-coded relay point. Untagged fixtures cast local light only. Collect tags from both still and moving entities **before** geometry culling, lamp-slot selection or distance filtering, including broken bays and the post-opening `building.bunker`. Use one source per lamp from the posed `prop.lamp`. Do not also submit `LampView` points. Keep the fifth and sixth fields through `night.ts` span expansion. Preserve existing owners for near spill, including the nearest broken alarm and the dead mast blink. Give the powered mast its white spill once. Keep the lower red lens visible even while the upper lens and the blink spill dim. The fence’s breathing applies to its far mark. Near the eye the existing glass takes over. Set the flight beacon from the strongpoint fixture at local **[−6.56, 15.63, −6.56]**, transformed with its building, throughout both clips, even beyond 120 m. Keep the real aircraft at Y 8.01 only with all required exit relays restored.

**Look and gameplay, shifts.** Follow [the three shifts and their cable](#doors-at-night). The staffed figure stands inside at local [.167, .29, 1.314] until handoff. The face at the unpowered grille and the figure behind the staffed window belong to the shell. Missing state defaults to empty.

**Look and level, circuit.** Match the yaw and origin of `relay.box` and `marker.relay`. Local +Z faces the approach. Run a 14 cm black lead from local [1.2, .085, .32] around the nearest platform upright to the actual first lamp in `level.relays[i].lamps`, with short pale collars at the bends and along the run. Keep the line on the ground, follow the paved run and respect its orientation. The [earlier relay plate](brochure/night/relay-after.png) uses an eastbound walk. See the [current breaker](brochure/night-read/holding-2-pool-after.png) for the handle. Leave space on the handle side to see past the post and down that walk from within 3 m. Set both clips and the assigned lamps on the same tick. Preserve the reset flash. Do not lock the view during the hold. Under R87 the hold is quiet. Sound the horn and trigger the warning on restoration.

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

Import `vergeTiles` from `src/assets/looks/brochure/index.ts` on the renderer side. Pass `vergeTiles(SITE.width, SITE.height, gate)`, where `gate` is `cellX(park.visitorCenter)`, the western column of the two-cell-wide hall, or −1 without a hall. On the plan and paper keep only 2 and 3. On foot keep the existing selection from the south row including straight tiles. Each retained tile sits at grade, centred at `[(i + 0.5) * 24, 0, (j + 0.5) * 24]`, with the returned yaw and variant. Batch by variant. Use 0 for a straight, 1 for a mitred corner, 2 and 3 for the western and eastern halves of the opening. Local +Z faces the park. The two halves make a single 22 m approach. Join that to the hall's paving with a full `ground.path` (mask 0), width 22 and depth `gap = 24 - 15 * hall.scale`, centred at `[hall.at.x, 0.025, SITE.height * 24 - gap / 2]`. Keep surround trunks off that approach.

### The way in

[Photographs and review](brochure/arrival/review.md) · [Placement and walk](../../../src/assets/looks/brochure/arrival.ts) · [Camera and print](../../../src/lookspage/arrival/main.ts)

**Builder and console.** In `wayIn.ts`, inside the hall branch, keep the join above and append `out.push(...arrivalPieces(hall.at.x, D, 'builder'))` before caching the ring. Import from the brochure index on the renderer side. Reuse these still entities, gate aprons and join in `parkPicture.ts` for the paper map. Skip the entire arrival set when the hall is absent. Keep the site, camera bounds and build tests as they are. The coastal woods leave the turnaround clear. No extra land, paths, prices, picking or route nodes.

**Placement.** Let `g` be the hall's western column and `D = SITE.height * 24`. The origin is the intersection **(g + 1, SITE.height)** in cell units, on the survey line halfway across the opening. In metres this is `(hall.at.x, D)`. Add the table's X and Z to that point, or divide the offsets by 24 for cells. Y is absolute. Local +Z faces south, positive yaw turns towards +X, angles in radians. Use scale 1, no clip and no stretch. These are the placements returned by the helper, so add them only once.

| Piece and variant | X | Y | Z | Yaw | Breach change to placement |
|---|---:|---:|---:|---:|---|
| `ground.forecourt` 0 | 0 | .056 | 24 | 0 | Y .065 |
| `gate.site` 0 | 0 | .055 | 4.5 | 0 | Same |
| `prop.balloons` 0 | −4.48 | 1.095 | 8.44 | 0 | (−2.18, 1.025, .68) on the rail |
| `prop.balloons` 1 | 4.48 | 1.095 | 8.44 | 0 | (−.18, .255, −18.98) at the hall glass |
| `prop.welcome` 0 | 5.8 | .055 | 18.37 | .28 | Same |
| `vehicle.shuttle` 0 | −5.5 | .044 | 22.65 | π/2 | Same |
| `vehicle.car` 0 | −13.13 | .046 | 43.58 | 0 | Same |
| `vehicle.car` 1 | −7.06 | .046 | 43.58 | π | Z 41.15, yaw 2.53 |
| `vehicle.car` 2 | 10.12 | .046 | 43.58 | 0 | Same |
| `ground.drive` 0 then 1 | 0 | .045 | 168 + 240i | 0 | Y .061 for i = 0 only |

The forecourt occupies columns g and g + 1 in the first two rows beyond the site, covering the old half aprons. The 22 m neck fits the gap and leaves the gold ends of the hedge visible. Road `i = 0` starts at D + 48 and each run takes ten rows. Four runs take it past the frame even when panning south at step 8. Tile pivots follow the highest paint or litter, keeping the tarmac at .045 and every marking below the .074 shadow. The helper includes four arecas, sixteen rosettes and twelve sea almonds around the loop and first bend. Batch with the existing stills and use the common day stencil.

**People.** On the live day plan, sample `arrivals(hall.at.x, D, seconds)` on the moving crowd clock, even at seed. Fourteen decorative `person.guest` copies step off local +X of the shuttle, fan into X ±1 and ±3.36 at the gate and disappear under the canopy. Keep their native size so the four lanes clear. Set each root from the returned x, y, z and facing, choose its variant and call `setPose('walk', clipTime)`. Batch under the one key `person.guest`, update after posing, then update the moving stencil. Keep the returned foot height on the bus step and hall rise. The trip repeats every 31.28 s at 1.22 m/s along −Z. These people add no admissions to the simulation. Keep them off the held map and out of the breach.

**First frame.** For the untouched seed, keep the two-cell hall centred at (g + 1, SITE.height − 1) facing south, with the lab immediately east. Keep the 45° yaw and 30° pitch. Open at step **3**, half-height **40 m**, target **(hall.at.x + 9, D)**, or (273, 480) for seed 1. The shift leaves the lab's flask and its name clear on the right while the road enters at lower left. At 960 × 540 offset the visitor and lab names by (−72, −82) and (0, −87) CSS pixels from their ordinary positions, respectively. The [first frame](brochure/arrival/first.png) keeps the existing bar and advisor. On narrower screens widen to fit both buildings and the loop. Restore the usual fit when the player starts laying out the first pen and respect manual pan and zoom. Keep the existing fit on established parks.

**Night.** In `mountFirstPerson` for breach scenery with a hall, include the south verge, the short join and `arrivalPieces(hall.at.x, D, 'breach', 1)` in the stills before culling. The proof uses the six south tiles from g − 2 to g + 3 inclusive. The join is 9 m deep at the walked hall's scale 1, 6.8 m on the plan. The road beyond the first tile is outside the 34 m fog. Keep the ordinary 320 × 180 print and the visitor hall's existing spill. No beacon, far point, extra lamp, interaction or exit here. Only the strongpoint gives the white sweep. The grille and broken sign face people running south. The balloon caught against the hall glass carries that story back to the last walkable cell.

### Native sizes and poses

Animal scale stays 1 in every walked scene including all of [Night life](#night-life). The [builder-only multipliers](#inside-the-fence) belong to day pen placement. Never bake them into a rig, an asset specification, a night batch or a radius.

Measured unrotated bounds in metres at scale 1, across variants. The existing contract envelopes and pivots stay fixed. Lifting the almond's branches and drawing its crown in clears the animal's back. The areca keeps its height and sheds lateral reach. Shorter leaves keep the heliconia within its own clump.

| Plant | Width | Height | Depth |
|---|---:|---:|---:|
| Sea almond 0–2 | 5.89 | 6.57–7.47 by day, 6.42–7.33 without sunlit leaf tips at night | 5.82 |
| Sea almond 3–5 | 6.01–7.67 | 6.34–7.48 | 5.02–6.47 |
| Areca | 4.92–5.34 | 8.33 | 5.04–5.54 |
| Heliconia by day | 4.68 | .87 | 4.71 |
| Heliconia at night | 4.64–4.96 | .91 | 4.20–4.44 |
| Rosette | 1.55–1.85 | .71–.80 | 1.50–1.85 |

`warn` starts on the first tick. Breathing periods in seconds are 1.2 for compy, 2.4 for gallimimus, 3.2 for stegosaurus, 3.6 for triceratops, 4.2 for diplodocus, 1.8 for velociraptor, 2.4 for dilophosaurus and 2.8 for apex. The apex also has a 2.7 s `eat`. Keep warning time continuous past a full breath so the long neck stays down. Rearing, turning and opening the arms extend the posed outline beyond the resting dimensions. Keep scale 1. Compys and gallimimus can share a species batch. The stock reads each individual's flush through instance colour. Keep deforming necks, quills and forearms out of shared batches.

## Ink and light

Use navy `#123849`, sea `#136372`, glass `#107e96`, teal `#2ec4c7`, roof red `#ed4034`, gold `#ffb928`, paper `#fff5d5`, meadow `#7dcc72`, scrub `#54c488`, shell `#fcdd96`, paving `#ffe2ad`, hide `#f27526` and bars `#3f293d`. Use paper, navy, gold selection and red alerts for interface work. Keep the pictures free of captions that might reveal the cut.

**Keep 320 × 180.** At 480 × 270 the small WELCOME lettering is crisper, but the eye, cracked doors and window bars resolve together. At 320 the eye hangs over a much less certain doorway. Both CALDERA and RESERVE remain readable. The comparison uses the same camera, lamps and second of the clip. The larger test stays in `shots/look/brochure/breach-center-480.png`.

## Using the look in a scene

Import `getAsset` and `assetLights` from `src/assets/registry.ts`. Import `lookStock`, `worldLights`, `batchCopies`, `batchPack`, `shadowPass` and the `Light` type from `src/assets/looks/brochure/index.ts`. Call `getAsset(name, assetSpec(name).size, variant, look)`. Add the returned root or batch it. Place in metres, Y up, +Z forward. Call `setPose(clip, seconds)` at absolute time, with the countdown and fraction exceptions below.

`lookStock(look)` returns one application-wide set of `maps`, opaque `stock`, optional `shadow`, texture `bytes` and lighting controls. Update it immediately before each camera render. Omitted fields retain their values. By default the ink shaders output display RGB directly. Use no tone mapping, extra colour conversion, Three fog or shadow maps for these materials.

**Builder.** Use a 45° azimuth, 30° elevation orthographic camera, clips 1–720 m. The page shows widths 46, 103, 184 and 320 m, split width 38 m. Render to the canvas at display size with MSAA, stencil and pixel ratio capped at 1.5. Call `lookStock('builder').setLights({ sun: [-0.49, 0.55, 0.71], time: seconds })`. Sun points towards the light. Tops keep full colour, sides use two values.

Clear stencil to zero every frame. Add `shadowPass(stillRoots).mesh` once per static patch and keep a separate pass for moving roots. Call the moving pass's `update()` after posing and updating batches. Use world-space roots and add passes directly to the scene. The transparent material projects silhouettes onto Y 0.074, passes stencil equal to zero and increments on depth pass. Overlaps receive one 34% impression. Rebuild when membership changes.

**Breach.** Use perspective, Y 1.65 m in play (1.64 m on the older plates), vertical FOV 52° (68° split), clips 0.09–34 m. Disable MSAA and stencil. Use pixel ratio 1 and 180 drawing-buffer rows, width rounded to match aspect (160 on the split side). Enlarge with nearest sampling or CSS `image-rendering: pixelated`. Clear black. Add `shop.atmosphere()` once for the low mist and black zenith.

```ts
const shop = lookStock('breach')
shop.setLights({ lamps, fog: [10, 34], eye: 0.72, time: seconds, viewport: [width, height] })
```

Pass physical buffer dimensions and time in seconds. Use `lamps: []` to clear every slot. Reject objects or patches whose nearest world bounding-box point lies beyond 34 m before instancing. Update the set as the eye moves. The far plane and per-fragment radial fog finish the cut. The night shader snaps distant detail to quarter pixels, mixes 32% affine label coordinates with perspective and steps the result to RGB555 with a 4 × 4 Bayer threshold on pool edges and mist. The sky uses the same quantiser.

### Fixtures

A lit breach instance carries `root.userData.lights`, an array of `[x, y, z, power, Signal?, Pool?]` tuples in its own frame, in metres with +Z front and negative power for red. Read it again after posing. Dark states have no active spill. For an unlit asset use `?? []`. No Three light objects are added. Visible paint such as a catchlight, a reflective warning, a tracer or a glint does not by itself cast light.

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
const lamp = withLights(existing, clip => clip === 'dead' ? [] : [[...walkLamp, 'walk']])
const flash = withLights(flashDef, (_, seconds) => muzzleLight(seconds))
```

The game reserves slots for brief events, then takes the nearest remaining lamps in plan distance. Give each source one owner. The opening view already supplies the stage lamps, the view schedules the walk and station posts, and `brief.ts` handles flicker, muzzle, relay reset, beacon blink and the nearest broken bay. Skip corresponding duplicates. Cache still fixtures until pose or placement changes. Repeat fixtures for every stretched bay. Refresh the helicopter even within a clip. Use the [night bearings](#finding-the-way-at-night) for far points. Core must remain renderer-independent, so the kit reads event timing and placement constants from core. Small pilot lights get little spill to preserve the dark and the relay uses the same magnitude in both colours.

### Night controls

The [print marks](#finding-the-way-at-night) use the same clock as the glass. Close detail uses the existing stock, without a new texture. On the large animals `tile.flank` and `tile.joint` follow the posed mesh in local coordinates. The rib folds and compression lines fade over 2–4 m. The fasteners, lamp bands and stencils on `tile.fence`, `tile.rail`, `tile.wire`, `tile.lantern`, `tile.cladding`, `tile.dome` and `tile.lab` fade over 2.6–5 m. This keeps the broad close marks from flickering on distant posts. `tile.alarm` drives the upper red pane on the dead relay.

`illumination.ts` owns `nightDefaults`. `src/core/data/look.ts` supplies optional overrides in `NIGHT_PRINT.lighting` via `night.ts`. `setLights` patches only the fields supplied, including within each group. For a second camera reset with `{ ...nightDefaults, print: true, lamps: [] }`, then set its own time and size. Use positive reach, nonzero direction and increasing fade distances.

| Control | Default and meaning |
|---|---|
| `ambient`, `lambert`, `toward` | 0.012 plus 0.024 times the positive normal dot product toward [0.5, 0.8, −0.3], normalised |
| `lamp` | reach 9 and spread .14 are unity settings for the [R102 table](#night-light-r102). Cap 2.2, wrap .08 plus .21 outdoors |
| `interior` | false outdoors. True keeps paper, ambient .036, Lambert .081 and the opening curve p × max(0, 1 − r/9)² / (1 + .14r²) with wrap .08 |
| `fog` | radial smoothstep from near 10 to far 34 m into colour [0, 0, 0] in display RGB. Green-grey bank [.66,.89,.79] × .246, sharpness 3.84, ray Y .042 (`at`) with two wind offsets of .042 and .021. The narrower lower bank has .32 weight. Keep the zenith black. The tuple [near, far] still works |
| `eye` | power 0.72, spread 7, fades from 2 to 16 m (`from`, `by`). A number sets power alone |
| `glow` | strength 0.055 per power, white 1.85 and red 2.9 attenuation, fades from 8 to 32 m |
| `wet` | exponent 63, strength 0.41, within 14 m on wet ground |
| `mist`, `feet` | stock mist height 0.85, sharpness 0.65, fades from 6 to 20 m, strength 0.065. Feet fill 0, fading over 4 m |
| `print` | true. Stock applies the paper curve, vignette and RGB555. False skips these three steps for a separate print pass and writes linear colour through Three's colour-space chunk |

```ts
shop.setLights({ fog: { near: 4, far: 30, colour: [3/255, 5/255, 5/255] }, eye: { power: 0.6 } })
shop.setLights({ ambient: 0.04, lamp: { reach: 8, wrap: 0.1 }, feet: 0.03 })
```

The stock and game-lit surfaces use the same `lightGLSL` and `shop.lightUniforms` objects, including `dp`, `lamps`, `falloff` and `tint` (16 vec4 slots each), `deckY`, `deckCount`, `lampCount`, `arcOn`, `time` and `viewport`. Share references when patching a material. `fogGLSL` alone serves an already-lit effect. Changing lights never recompiles the program. The game currently keeps stock printing on because its final pass softens sight and re-steps blurred pixels. It expects display values.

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

Pass detached roots in world space, add the batch root once and keep the sources off scene. For guests use exactly `person.guest` across outfits. Otherwise each key must distinguish name, variant and visible topology, including the pose where it changes visibility. The example assumes all floors use mask 5. `batchPack` supplies a common key for a single species and geometry. It uses the same visible traversal as `batchCopies`, so paired limbs flatten correctly and hidden shells stay out. Guest torsos share by hat shape and limbs by name. The per-instance colours carry shirt and skin respectively. Call `update()` after posing sources, before the shadow update. Rebuild on membership or visibility changes. The old `compyPack` import remains an alias for the first-person reader. Dispose passes and batches, then source instances. Leave shared stock and maps alive.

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

* Water and ridge use same-terrain neighbours. An omitted mask yields separate ponds or outcrops. For example, 10 runs east–west and 6 bends east–south. Higher bits vary the banks or fractures while keeping borders fixed. Keep the full variant in batch keys. Use the [island placement heights](#the-earlier-site-coast) and lift bluff-top fixtures by 6 m. The level cutting keeps its paving at grade.
* A nonzero walk mask opens 8 m branches. Add 16 for six dropped night maps. The pavers use world XZ and repeat every 6 m. The older catalogue lifts paths to .021 m and pen floors to .017 m. Use .04 m and .02 m on the plan. The meadow depth bias also supports game walks at grade. For a full tile use scale [width/24, 1, run/24] and yaw π/2 to run east. `ground.service-road` uses [joined arms by day, a local Z strip on foot and variant 16 beneath buildings](#inside-the-fence).
* `ground.forest` is the floor beneath trees. Use the surviving neighbour mask by day and the existing leaf scatter at night. `plant.areca`, `plant.sea-almond` and `plant.heliconia` start from three seeded variants. Let `landForms` choose the additional day crowns outside pens. `plant.rosette` has four. Rotate and space them independently.

### Pens and passages

* Use [`exhibitPieces`](#inside-the-fence) for each pen. Give `gate.pen` the day variant from `penPlaque(species, displayNumber, unseen)`. On foot use 100 + display number (1–99) for both it and `fence.broken`. Zero gives gate 07 and an unnumbered broken span. The queue parasols, pennants and dropped maps remain part of their parent assets.
* Three 8 m bays fill one cell edge. Point +Z out. Replace one with an 8.12 m gate, overlapping each neighbour by 6 cm. Set the gate open or closed and electric wire on or dead. Use `fence.wire` for the teal survey line and `fence.broken` for a failed bay. `ground.moat` shares the heavy wall's pivot and occupies local Z −3.84 to −0.84 on the pen side. The opaque meadow covers a true excavation, so narrowing courses suggest the 2.5 m drop.
* Variant 1 leaves `fence.heavy` unscored and `tunnel.glass` intact. Use it on just one `fence.light` to show a lost scarf. The ordinary rail buckles at night. Variant 2 breaks through it. Repeat glass and keeper spans along X, three per cell. The keeper variant changes dust. Bury its first metre on the plan. Place `tunnel.keeper.hatch` on dry ground and drive open/closed independently.
* Put `prop.sign.regulation` and `prop.sign.exhibit` clear of moving guests. The regulation comes from game data. The two-faced exhibit takes the one-based index in `SPECIES_IDS`, with zero for Tyrannosaurus. The type is sized to read on foot.

### Buildings, props and actors

* On the map fill 86% of the footprint. Give the hall and lab two cells per side, other buildings one. Security takes another 0.8 scale and a 1.44 m X shift to leave room for the jeep. Use contract metres on foot. Keep the domed `building.bunker` and its ripped roof on the same pivot, with the rear facing −Z. Change closed to breached at the tear. The lab's two roof eggs also appear on the trolley.
* Keep the separate `station.ammo` cabinet beside a staffed station, clear of the doorway. The staffed room includes the rifle rack and radio desk. The empty room includes a bench. Put the independent `prop.jeep` on the apron and select idle or wreck. Leave space for its dropped door. The striped viewing platform and open feeding deck accept guests at local Y 2.83 and 2.69 respectively. The clear space below accepts a relay. Use `relay.box` and `marker.relay` together. The dead mast shows a red bolt on a dark ground. Seek [both hold clips](#reading-the-night) together.
* At night put the helicopter's skids and the eye's floor on the strongpoint pad at Y 8.01. Drive the vault closed/open separately from aircraft idle/takeoff. At takeoff, the child named `tail light` and its spill move together. Scale the eye height only by moving the floor beneath it.
* Benches, crates, debris, radio, carcass and road flare use ordinary base placement. Leave room for the tray at the feeding site. Mount the radio beside the ruined door. The ground flare uses burn. Pose each `prop.lamp` on/dead. Place posts 1.4 m beyond the walk if using the game spacing.
* `person.guest` uses outfit modulo twelve. `person.detail` takes the six roster indices, preserving hat, build and kit. `person.keeper` uses its own uniform. Vary phase and direction. Set world motion outside the rig, including lunges and the horizontal part of a leap. Use elapsed seconds for normal cycles. For velociraptor, dilophosaurus and compy use **seconds remaining** on attack, leap and death, with death held at zero. Also count down stegosaurus attack and herd charge (triceratops and diplodocus). Herd death and the breach diplodocus stamp use elapsed time.

### Opening, hands and effects

* Use `OPENING_PLAN` and `SET` in the game's local frame [u, Y, −v]. Position dome and tunnel at their respective centres and door at the origin. Use idle then breached on the dome. Drive the claw's attack by sweep fraction 0–1, move its root from the tear to the member and back, and carry the member on the return. Drive closed on the door with fraction 0–1, then continue past 1 for the impact shake. Place the loose map at its pickup mark and the existing `bunker.console` at its desk mark. Its browser canvas and materials stay separate, with a screen lamp only in idle. The older `bunker.interior` is a different room. It reuses the two wall fixtures and five ceiling tubes from its catalogue illumination, plus the embedded desk in idle. The game shader disables the catalogue pools to avoid a second exposure.
* Attach `fp.hands`, `fp.rifle`, `fp.flare` and `fp.map` directly to the camera at identity. Run the matching hand and equipment clips in sync. The left grip remains free during aim. Use the rifle's `muzzle` node for the flash. The map includes its own hands. Supply the live map material on its mesh named `face`. The visible map slides into place during the first half second.
* Put `fx.muzzle` 0.9 m forward at Y 1.4 for a freestanding shot. Put `fx.tracer` at the shot midpoint, yaw +Z toward the hit and scale uniformly by range/6. Put blood at the hit, dust 1 m above the charge, flare glow 3 m above grade and a spark at the reset. A burning flare body and its glow describe one light pool at Y 1. Only submit it once. The rifle spill starts at the shooter's eye. A reset flash sits at 2.5 m. Show the opening pose even for a one-tick event.
* Keep the tracer and the three plan faces out of static batches. Team, incident and stun have minimum widths of 23, 30 and 28 CSS pixels at the plan camera. Night photographs use the two map markers as fallen plates. The small flare, radio and sign text need a closer camera for detail.

### Walk at eye height

[Lanterns on](brochure/strip.png) · [Lanterns dead](brochure/strip-dark.png) · [Masked bend](brochure/breach-path.png)

Run `node tools/walk-proof.ts` for the first two stills. The camera is 1.64 m above two overlapping 8 m strips, with no scene kerb. The left lantern faces away and the right faces the camera. Both read CALDERA. Loose labels use the last `Cut.label` argument to reflect U around their own sheet centre on the back. This keeps the original front and costs no geometry.

The masked walk returns the eye light from the existing half-metre row. A full tile lifts its brick value and returns a smaller share of eye light across the upward surface at walking angles. The lift fades out when looking straight down. Overlapping junctions keep an unbroken exit. The game can omit its extra kerb for walks. Check the separate service road before retiring the entire scene pass. It also covers those roads.

## Making another asset

Read the name, pivot, dimensions and ordered clips in `src/contract/asset-names.ts`. For an existing contract name the only new file is `src/assets/looks/brochure/assets/<name>.ts`. Import from `../kit.ts` inside that file so it never imports its own registry glob. Default-export a definition. The eager glob in `index.ts` registers it over any predecessor. This example sketches the structure of a fixed lamp using an existing name.

```ts
import { Cut, define, instance, light, walkLamp } from '../kit.ts'
export default define('prop.lamp', press => {
  const m = new Cut(press)
  light(m, [0, walkLamp[1], 0], 0.8, 0.87)
  const bulb = m.finish(false)
  return instance(bulb, { dead: 1, on: 1 }, clip => { bulb.visible = clip === 'on' })
}, clip => clip === 'dead' ? [] : [[...walkLamp, 'walk']])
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
contour(m, variant & 15, section => fill(m, section(4.6, 0), '#ff0000'))

const shell = (open: boolean) => drawDoors(press, open)
return switchPose('closed', 'open', shell, { root: chassis, seconds: 2 })
```

`contour` rotates a quadrant into each corner. Sample its section at successive insets and heights for shoulders, using `tile.bank` at a river edge. `fill` closes a section to the centre including its run to the cell boundary. On river cuts the red channel stores depth from 0 at the sand to 1 at 4.6 m inset. Use `Cut.wash` to interpolate across the shelf. Bends sweep a complete arc around one corner. The shared shader includes the river from the first draw. It offsets depth and skips vertex snap at grazing angles. A ripple distorts reflections of actual lamps out to 32 m. This removes the old load-order dependency. `switchPose` bakes two cuts, optionally on one chassis, and switches visibility reversibly. Rebuild batches when the visible set changes.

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

Use the existing species and uniform files as typed examples for `animal` (herd), `runner` (pack) and `staff` (keeper or armed detail). `hide(press, true)` uses the grain of the scenery for herd surfaces at night. At night the [living cuts](#night-life) retain the pattern under local light. Use the ordinary stock fog and leave U free on unlabelled surfaces for the second coat. `equipment` centres the catalogue object on the floor and removes that display transform on attachment. Use the shared hand and magazine timing from `src/assets/firstperson/pose.ts`.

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

Run `LOOK_COSTS=1 pnpm exec vitest run tools/look-cost.test.ts --reporter=verbose --silent=false`. These are measured maxima per column across each kit asset's clips at time zero, both forms, all 32 path variants, all 16 terrain masks and representative scatter seeds. The first seven guest indices cover the four cuts. The crowd tests check all twelve outfits. Counts include nested instances and exclude frustum culling. An opaque draw is one visible stock mesh. The last column counts extra day geometry in the shared stencil pass. Each source adds zero texture bytes. The independent console and bunker interior use their own materials and fall outside these stock budgets. The extra reload row samples the lifted shell at .82 s. Run `LOOK_COSTS=1 pnpm exec vitest run src/assets/looks/brochure/night-core.test.ts --silent=false` for that pose and the new lever, rack and socket variants.

| Asset | Builder triangles | Breach triangles | Draws day/night | Extra day stencil |
|---|---:|---:|---:|---:|
| `animal.apex` | 2396 | 2348 | 7/7 | 1252 |
| `animal.compy` | 396 | 364 | 7/7 | 264 |
| `animal.dilophosaurus` | 2278 | 2243 | 7/7 | 1064 |
| `animal.diplodocus` | 2008 | 1970 | 7/7 | 900 |
| `animal.gallimimus` | 868 | 836 | 7/7 | 356 |
| `animal.mammoth` 0 / 1 | 2132 / 1844 | 0 | 7/0 | 1176 |
| `animal.mammoth` 81 / 82 | 860 / 700 | 0 | 1/0 | 128 |
| `animal.stegosaurus` | 1956 | 1938 | 7/7 | 1028 |
| `animal.triceratops` | 1878 | 1843 | 7/7 | 952 |
| `animal.velociraptor` | 2224 | 2189 | 7/7 | 936 |
| `building.bunker` | 2586 | 2090 | 1/1 | 72 |
| `building.yard` | 3390 | 3692 | 1/1 | 84 |
| `building.lab` | 2958 | 2975 | 1/1 | 192 |
| `building.strongpoint` | 2852 | 2240 | 1/1 | 60 |
| `building.visitor-center` | 5692 | 5998 | 1/1 | 166 |
| `fence.broken` | 252 | 225 | 1/1 | 10 |
| `fence.electric` | 261 | 253 | 2/2 | 14 |
| `fence.heavy` | 222 | 231 | 1/1 | 12 |
| `fence.light` | 180 | 198 | 1/1 | 8 |
| `fence.service` | 286 | 180 | 1/1 | 2 |
| `fence.wire` | 186 | 150 | 1/1 | 6 |
| `fence.wire` 81 | 22 | 150 | 1/1 | 6 |
| `fp.flare` | 317 | 317 | 2/2 | 0 |
| `fp.hands` | 1618 | 1618 | 4/4 | 0 |
| `fp.heavy` | 0 | 710 | 0/1 | 0 |
| `fp.heavy` during reload | 0 | 806 | 0/2 | 0 |
| `fp.map` | 622 | 472 | 2/2 | 0 |
| `fp.pistol` firing | 650 | 650 | 3/3 | 0 |
| `fp.rifle` | 872 | 872 | 2/2 | 0 |
| `fx.blood` | 56 | 56 | 1/1 | 0 |
| `fx.dust` | 528 | 528 | 2/2 | 0 |
| `fx.flare-glow` | 152 | 152 | 3/3 | 0 |
| `fx.muzzle` | 48 | 48 | 1/1 | 0 |
| `fx.spark` | 88 | 88 | 1/1 | 0 |
| `fx.stun` | 56 | 24 | 1/1 | 0 |
| `fx.tracer` | 36 | 36 | 1/1 | 0 |
| `gate.containment` | 976 | 976 | 1/1 | 48 |
| `gate.containment` 81 closed / open | 176 / 112 | 976 | 1/1 | 48 / 36 |
| `gate.keeper` | 1060 | 1067 | 2/2 | 42 |
| `gate.pen` | 538 | 568 | 3/3 | 524 |
| `gate.site` | 1154 | 1727 | 1/1 | 100 |
| `ground.coast` | 37,276 | 32,383 | 1/1 | 0 |
| `ground.drive` | 450 | 454 | 1/1 | 0 |
| `ground.exhibit` | 8967 | 8967 | 1/1 | 324 |
| `ground.forecourt` | 520 | 635 | 1/1 | 0 |
| `ground.forest` | 134 | 279 | 1/1 | 0 |
| `ground.moat` | 198 | 222 | 1/1 | 0 |
| `ground.steppe` per tile | 830 | 0 | 1/0 | 26 |
| `ground.park` | 2 | 2 | 1/1 | 0 |
| `ground.path` | 162 | 270 | 1/1 | 0 |
| `ground.pen` | 2 | 2 | 1/1 | 0 |
| `ground.ridge` | 216 | 164 | 1/1 | 20 |
| `ground.service-road` 0–16 | 58 | 50 | 1/1 | 0 |
| `ground.service-road` keeper variants | 200 | 296 | 1/1 | 0 |
| `ground.verge` | 80 | 82 | 1/1 | 0 |
| `ground.water` | 156 | 156 | 1/1 | 0 |
| `marker.incident` | 336 | 342 | 1/1 | 0 |
| `marker.relay` | 702 | 312 | 2/2 | 18 |
| `marker.team` | 112 | 115 | 1/1 | 0 |
| `opening.claw` | 1671 | 1671 | 7/7 | 84 |
| `opening.dome` | 4063 | 3751 | 1/1 | 124 |
| `opening.door` | 1532 | 1472 | 1/1 | 12 |
| `opening.map` | 80 | 82 | 1/1 | 0 |
| `opening.tunnel` | 3068 | 2733 | 1/1 | 12 |
| `person.detail` | 1354 | 1332 | 8/8 | 76 |
| `person.guest` | 268 | 268 | 5/5 | 32 |
| `person.keeper` | 1178 | 1180 | 7/7 | 64 |
| `plant.areca` | 426 | 426 | 1/1 | 426 |
| `plant.heliconia` | 43 | 392 | 1/1 | 7 |
| `plant.meadow` | 212 | 224 | 1/1 | 0 |
| `plant.rosette` | 60 | 56 | 1/1 | 8 |
| `plant.sea-almond` | 482 | 476 | 1/1 | 26 |
| `platform.deck` | 2219 | 2008 | 1/1 | 132 |
| `platform.viewing` | 3118 | 2815 | 1/1 | 144 |
| `prop.balloons` | 224 | 127 | 1/1 | 8 |
| `prop.bench` | 210 | 284 | 1/1 | 14 |
| `prop.bin` | 208 | 210 | 1/1 | 12 |
| `prop.carcass` | 532 | 555 | 1/1 | 12 |
| `prop.crate` | 190 | 202 | 1/1 | 12 |
| `prop.debris` | 434 | 443 | 1/1 | 24 |
| `prop.flare` | 192 | 192 | 2/2 | 0 |
| `prop.fall` | 79 | 79 | 1/1 | 0 |
| `prop.flags` | 248 | 248 | 2/2 | 6 |
| `prop.flowerbed` | 434 | 434 | 1/1 | 12 |
| `prop.half-mast` | 108 | 108 | 1/1 | 4 |
| `prop.handlamp` | 276 | 276 | 1/1 | 0 |
| `prop.ices` | 440 | 358 | 1/1 | 12 |
| `prop.jeep` | 1870 | 1870 | 1/1 | 24 |
| `prop.keycap` | 0 | 56 | 0/1 | 0 |
| `prop.lamp` | 338 | 338 | 2/2 | 22 |
| `prop.left` | 410 | 420 | 1/1 | 12 |
| `prop.parasol` | 324 | 324 | 1/1 | 12 |
| `prop.radio` | 158 | 171 | 1/1 | 12 |
| `prop.rail.bank` | 52 | 52 | 1/1 | 6 |
| `prop.repair` 0–5 | 550 | 550 | 1/1 | 6 |
| `prop.rifle` | 200 | 200 | 1/1 | 0 |
| `prop.sign.exhibit` | 218 | 208 | 1/1 | 6 |
| `prop.sign.gate` broken | 474 | 644 | 1/1 | 0 |
| `prop.sign.pip` | 134 | 134 | 1/1 | 6 |
| `prop.sign.regulation` | 290 | 296 | 1/1 | 6 |
| `prop.spoor` | 464 | 464 | 1/1 | 0 |
| `prop.trample` | 127 | 127 | 1/1 | 0 |
| `prop.welcome` | 176 | 176 | 1/1 | 8 |
| `prop.wreath` | 769 | 769 | 1/1 | 26 |
| `relay.box` | 336 | 270 | 2/2 | 14 |
| `station.ammo` | 914 | 914 | 1/1 | 12 |
| `station.checkpoint` | 676 | 784 | 1/1 | 24 |
| `station.checkpoint` 81 | 74 | 784 | 1/1 | 12 |
| `station.security` | 1234 | 849 | 1/1 | 24 |
| `station.security` certified | 1132 | 945 | 1/1 | 24 |
| `tunnel.glass` | 518 | 506 | 1/1 | 36 |
| `tunnel.keeper` | 726 | 696 | 1/1 | 12 |
| `tunnel.keeper.hatch` | 1096 | 1096 | 3/3 | 18 |
| `vehicle.car` | 616 | 642 | 1/1 | 24 |
| `vehicle.helicopter` | 1536 | 1458 | 3/3 | 88 |
| `vehicle.helicopter-wreck` 0 or 1 | 0 | 1456 | 0/1 | 0 |
| `vehicle.shuttle` | 912 | 936 | 1/1 | 12 |

The [landing survey](brochure/mammoth/review.md) at 1280 × 800 and 273 m half-height draws **411,596 triangles in 290 calls** for nine pens and seven stakes, then **418,944 in 306** for ten pens with six adults and a calf. Both frames include guests, the moving and still stencils, distant wire and joined ways. The new surfaces, gate profile and animals add no textures.

The [twelve-pen survey](brochure/morning2/review.md) at 1280 × 800, 273 m half-height, includes ten broken pens, three crews, one loss, the guests and both stencil passes. The same frame goes from **465,142 triangles in 905 calls** to **391,704 in 287** with distant wire, joined strips and revised art. Whole, the revised park uses **402,278 in 288**. The separate palette-adjusted framing takes **392,320 in 288**. The limits are 420,000 triangles and 313 calls. The breach column for day props measures catalogue requests only.

The [earlier six-pen morning survey](brochure/morning/review.md) at 273 m takes **335,830 triangles in 309 calls** before the attack and **336,247 in 312** with two repairs and one wreath. The variant tests include eight painted 8s on the card. The gate still peaks at 478 day triangles with the award and 644 on foot. The new stakes fit under the five-cell plot's 2,017 day and 2,147 night triangles. Each later day plot saves the board's draw.

The exhibit row covers all 252 seeds of all eight unreserved surveys. Run `node src/lookspage/day-pens/surveys.ts` to repeat it. The former high mark was 9,008 faces and 420 stencil triangles. Include `src/assets/looks/brochure/exhibits.test.ts` for the six placements per resident and `src/assets/looks/brochure/day-pen.test.ts` for both menus, pennants, clearance and variant 81. The busiest painted 88 with its pennant costs 538 triangles, three calls and 60 stencil triangles. The two day counters cost 2,219 and 2,131 triangles with 132 stencil triangles each. The native animal rows above remain the maxima. At 135 m half-height or beyond, a single builder resident costs at most 900 faces, one call and 128 stencil triangles.

In the [new day comparison](brochure/day-pens/review.md) the staffed seed-1 builder at 273 m goes from **430,399 triangles in 327 calls to 419,600 in 303**. The separate six-pen frame goes from 289,931 in 300 to 271,419 in 264. Both revised frames meet the 420,000 and 313 limits. Both include the moving crowd and the stencil passes. The [original exhibit study](brochure/exhibits/frames.md) predates this renderer. The road row includes all masks through 15 and the court at 16. The occupied ring costs two triangles and one transparent call without a texture.

The strongpoint row includes the six-lamp maximum measured separately with variant 405. The default two-lamp instance uses 2,216 triangles. The six filled sockets use 2,240 with the stair open. These totals include the alternative wall ranges. The new rack maxima are 720 and 848 for security and armoury. The broken span row includes the fallen portrait. The unnumbered fallback uses 209. A reinforced gate with portraits uses 552 open and 512 shut. See the [portrait pairs](brochure/wayout/parks.png).

The 100-guest test caps the shared crowd at 28,000 triangles, six draws and 3,200 stencil triangles. One lab, a walking velociraptor, twenty phased compys and five joined river cells (2, 10, 10, 10, 8) also have regression ceilings. The river groups the three masks into three draws and uses 616 triangles in either look. Coast counts use the 30 × 20 gate-10 survey from `land.test.ts`. Variant zero uses the 12 × 8 catalogue island at 24,224 day triangles. Only the day plan and paper submit the coast. The night column is the isolated catalogue mesh. `LOOK_COSTS=1 pnpm vitest run src/assets/looks/brochure/land.test.ts --silent=false` also checks all three ridge profiles with and without cuts (216 triangles and 20 projected), and the tiered trees (68 triangles and 22 projected).

## Photographs

[The island in the dark](brochure/island-night/review.md) uses [look-island-night.html](../../../look-island-night.html). Step with the arrows or select a view. B compares the first print with the live revision. Run `node src/lookspage/island-night/shots.ts test` for a fresh sequential set.

[The leased island by day](brochure/island/review.md) uses [look-island.html](../../../look-island.html). Choose Pair for a first and final print, Both maps for the whole survey or Live for the moving pieces. Run `node src/lookspage/island/shots.ts test` for a fresh sequential set.

[The island in daylight](brochure/day-ground/review.md) uses [look-day-ground.html](../../../look-day-ground.html). Compare the seven matching cameras, the two seeds, the first pass and the final quarter-size sheet. B flips the print and the arrows step through the views. Run `node src/lookspage/day-ground/shots.ts --publish` for the day photographs and append `pools` for the R102 swatches.

[The residents and their habitats](brochure/day-pens/review.md) use [look-day-pens.html](../../../look-day-pens.html). Step with the arrows, flip with B, restore the revised still with A or pair with Space. The [review](brochure/day-pens/review.md) includes both camera runs, the second pass, night comparisons and frame costs.

[The daytime siren](brochure/day-loose/review.md) uses `look-day-loose.html`. Step with the arrows, flip with B or compare side by side. The two quarter-size sheets show the first and second pass.
[Night walk](brochure/night-read/review.md) uses [look-night-read.html](../../../look-night-read.html). Select the distance and light for each pair. T switches to thumbnails. Run `node src/lookspage/night-read/shots.ts` to renew the revised photographs.

[Night light](brochure/night-light/review.md) uses `look-night-light.html`. Step with left and right. D, B and A expand the day, control and revised photograph. Space restores the row. Run `node src/lookspage/night-light/shots.ts --publish` for the 320 × 180 plates.
[Night life](brochure/night-life/review.md) uses `look-night-life.html`. Left and right step photographs, up and down change the study and B recalls the control. The two columns pair the warning and strike.

[Fields and headlands](brochure/ground/review.md) uses `look-ground.html`. Pick a park and lens, drag the divider or flip with B. `node src/lookspage/ground/shots.ts --publish` makes one new still per view. See the review for matched controls and measurements.
[Inside the fence](brochure/exhibits/review.md) uses `look-exhibits.html`. Select a view or step with left and right. B flips the pair and the slider reveals the control. Run `node src/lookspage/exhibits/shots.ts --publish` for new 1440 × 900 photographs. The older plates and their counts below are historical.

[The ice cream walk](brochure/crowd/review.md) uses `look-crowd.html`. Left and right change view, B recalls the 1.14 s control or toggles day and night in the customer studies. Up and down step the live photograph by a quarter second. Run `node src/lookspage/crowd/shots.ts --publish` to replace the new photographs.
[The island](brochure/land/review.md) uses `look-land.html`. Drag the divider to compare the matched photographs, use B to flip the print and left or right to step. Run `node src/lookspage/land/shots.ts --publish` for the revised exposures.

[What the day left behind](brochure/left/review.md) uses `look-left.html`. Left and right change sheets, up and down inspect individual photographs. Run `node src/lookspage/left/shots.ts --publish` to replace the sheets.

[The door approaches](brochure/doors/review.md) use `look-doors.html`. Left and right step the photographs, up and down step the clock by a quarter second and B recalls the original.

[The night turn and measured close-ups](brochure/night/review.md) use `look-night.html`. The arrow keys step between exposures or through time and B recalls the matched control.

Run `pnpm shots:look:<batch>` with each of `brochure`, `buildings`, `fx`, `herd`, `opening`, `pack`, `pens` and `world` in sequence. Use `look-<batch>.html?view=<name>` to inspect a plate. Left and right step the pose. Effects step 20 ms and accept `zoom=start` or `zoom=site`. The world sheet includes closer crops for props that occupy less than a pixel at the starting zoom. A proof may isolate a source or reduce power for a close-up, such as 48% station light inside the locker shot or just the seven stage lamps in the opening. These choices belong to the photograph. Use asset fixtures for the game.

Save the whole `shots/look` directory before an edit. After reshooting, `node tools/diff-look.ts <saved-directory> [shots/look]` checks PNG bytes and, where necessary, compares decoded RGBA with ImageMagick. A difference returns nonzero. The [consolidation record](brochure/verification.md) covers the first comparison. The [in-game record](brochure/ingame/frames.md) lists subsequent changes and costs.

The overview uses a two-cell-square hall and a 48 m pen. The 12 × 8 park shows a closed loop, three pens of one, two and three cells per side, forty guests and thirty trees. `pnpm shots:look:brochure` records one 960 × 540 frame at 1.14 s per view. Arrow keys step by 0.1 s. Counts include instances and passes. Pair sums both canvases. Shared RGBA8 textures including mip levels occupy 7,689,552 bytes by day and 1,376,256 at night, excluding framebuffers.

| View | Triangles | Calls |
|---|---:|---:|
| builder | 89,283 | 42 |
| builder-near | 86,527 | 32 |
| builder-far | 89,377 | 43 |
| builder-park | 92,383 | 65 |
| breach-gate | 17,793 | 25 |
| breach-center | 22,425 | 19 |
| breach-path | 21,113 | 32 |
| pair | 108,070 | 48 |

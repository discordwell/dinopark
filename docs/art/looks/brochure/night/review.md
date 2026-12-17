# Night bearings

[Light table and game handoff](../../brochure.md#finding-the-way-at-night) · [Frame comparison](frames.md) · [Proof page](../../../../../look-night.html)

## One turn

[Before](turn-before.png) · [After](turn-after.png) · [All nine at 120, 40 and 10 m before](lights-before.png) · [After](lights-after.png)

Read the turn left to right, top to bottom. All eight exposures share one instant. The first turn gave a lit kiosk, scattered dots and a black eastern sky. Now the **white sweep in frame 3 is the way out**. The blank stretch in frame 6 is still blank. Keeping it dark gives the lit walk a direction. A solid foreground object can still hide a light.

| Frame | Bearing | What to look for |
|---|---|---|
| 1 | N | Staffed pair at the left edge. Dead relay at right above the fence. |
| 2 | NE | Red stack left of centre, broken red arch of command to its right. |
| 3 | E | Arch on the left, fence dashes, powered walk, white relay crossbar and the searchlight above the strongpoint 271 m away. |
| 4 | SE | Searchlight leaving left, lamp by an animal, visitor wings entering right. |
| 5 | S | Raised red centre between white wings, with a single walk point to the right. |
| 6 | SW | Unlit ground and the palm. |
| 7 | W | Shuttered station entering at right. The little door light is below the eaves. |
| 8 | NW | Empty station close on the left. Staffed pair beyond the regulation board. |

The range cards read down in [table order](../../brochure.md#finding-the-way-at-night). The old lamp and relay points could vanish even at 120 m on the ground because height counted against range. The new print measures on the ground. Side beacons of the straight fence naturally fall outside the circle when its middle lamp is exactly 120 m away. For the final command frame the camera is 10 m outside the torn entrance. A lens-distance view at 10 m from the dome centre put the lintel across the whole picture.

## Coming in

* **Strongpoint** [before](landing-before.png) · [after](landing-after.png). The old roof alarm disappeared with the building. Now a high white beam moves while its foot stays put. The windsock, pad H, white stairs and cabin stripe repeat the destination at walking height. Top row at 680, 250 and 70 m. Bottom row at the lock, open stairs and on the pad. From the front the flight deck hides the aircraft until the climb.
* **Security** [before](station-before.png) · [after](station-after.png). First row staffed, second empty. Each runs from 30 m to the door to inside. The old lit wall offered nothing. Now the bright panes frame a cap, and the doorway frames two rifles. An empty hanger and a bench give the shuttered room a use. At 30 m the empty one is deliberately easy to miss. The guard is a fixed silhouette. The view must remove it when the member joins.
* **Relay** [before](relay-before.png) · [after](relay-after.png). Dead above, powered below. From 10 m the cap changes width. At the hold, follow the raised white arrows, the red grip and the horn warning. Look right along the banded cable to see the walk gain power. The original had a red light even on the dead box. A post still interrupts the run and the first dead shade is faint. Sightlines depend on how the level turns the platform.
* **Inside and in reach** [before](detail-before.png) · [after](detail-after.png). Top row looks back across the staffed counter, then straight at both positions of the knife switch. Bottom row looks back in the empty room, then compares both fronts from 5 m. The horn warns of noise. It cannot tell you how long the pack will take to arrive.

## At arm’s length

Each strip is **before above after**, from 0.5, 1 and 2 m left to right. The eye stays at 1.65 m. Distances are horizontal to the selected face, measured at the named part on the curved animals. The eye pitches to follow a high rib cage or a fallen wire.

| Surface | What the old grey plane gained | What still gets lost |
|---|---|---|
| Station [inside](inside-wall.png) and [outside](outside.png) | Twin cleats on a seam and a star on the shutter | The eye can fill with just the star. |
| [Dome](dome.png) and [lab](lab.png) | Split arch and flask stamped into the bolted wall band | The upper glass loses the mark above the band. |
| [Gate](gate.png), [electric](electric.png), [heavy](heavy.png), [broken](broken.png), [rail](rail.png), [wire](wire.png) | Diagonal clamp with two rows of fasteners on the uprights | The fallen wire is mostly below the eye. A single brace cannot tell the whole fence tier. |
| [Relay fork](rig.png), [platform](platform.png), [box](box.png), [walk lamp](post.png) | Bolted collar, brace, lever and twin round bands | At the closest distance the lever can hide the travel slot. |
| Apex [side](apex-hide.png) and [leg](apex-leg.png), diplodocus [side](diplodocus-hide.png) and [leg](diplodocus-leg.png) | Raking folds across the ribs, curved compression lines on moving joints | From under the belly a single fold gives little indication of heading. |
| Triceratops [side](triceratops-hide.png) and [leg](triceratops-leg.png), stegosaurus [side](stegosaurus-hide.png) and [leg](stegosaurus-leg.png) | Folds continue over the facets and catch the eye light above the knee | The two legs are still hard to tell apart without the frill or plates. |

## How these were made

The [park](../../../../../src/lookspage/night/park.ts) uses the thrill-seeker plan with two stations and a command centre moved into range and a platform added on the existing walk. The real level generator assigns shifts, gates, walk lamps, pens and circuits. The proof stages crossing with one circuit on and the eye at X 241, Z 380. It uses the game's scenery, entities, lighting and night print, without hands, weather, HUD or advancing play. This is a staged visibility test. It cannot establish that a stranger will understand the goal.

The original uses the game's point renderer. The new page uses [the proposed depth-tested print](../../../../../src/lookspage/night/signs.ts), selects the shift from the waiting roster, suppresses duplicate waiting actors and builds a sample lead past the edge of the asset. The rest of the plates isolate fixtures using the same lens and stock. The [handoff](../../brochure.md#finding-the-way-at-night) describes the remaining renderer and level work. The game lanes also own map rings, entry saves, the post-map pitch, the bite pairing, warning time, sound and death. The opening set stays unchanged.

Open `look-night.html?view=turn-2`. Left and right step one exposure, up and down step a quarter second and B toggles the archived control. No animation loop. To rebuild, copy the page, `src/lookspage/night` and `src/assets/looks/brochure/signals.ts` into a clean copy of `5a73477`. Run `node src/lookspage/night/shots.ts --baseline` there. Copy `shots/night/before` into this checkout at the same path. Run `node src/lookspage/night/shots.ts --publish` here. One software browser at 960 × 540 writes native 320 × 180 frames with one-pixel gutters.

# Caldera Reserve · Pen proofs

Run `pnpm shots:look:pens` for the stills. Append a view name to repeat just that photograph. The page uses 103 m across for a default map, 184 m for the set and 38 m for the left half of the pair. Signs sit at the two offsets used by the first-person view. The station and viewing platform belong to other batches, so the walk and its planting provide the surroundings here.

## First contact sheet

| Subject | Builder | Breach |
|---|---|---|
| Wire | The run vanishes against lime grass. | A disc floats off the wire. The cropped jaw and bright speck compete with the fold. |
| Heavy | Good medallion rhythm. A tree cuts the nearest corner. | Strong core, indistinct returns. Little evidence of the force on the opposite face. |
| Moat | Camera centres the hidden bank. The channel gets lost by the pool. | The water goes black and the top of the scrape is missing. |
| Broken | A lamp masks the entire gap. | The shrub fills the hole and the left stub disappears. |
| Guest rail | Clear red line. The centre post collides visually with the lamp. | The puddle outshines the scarf. The damage looks like a second rail. |
| Glass | A tree interrupts the cover. The two mouths spill onto grass. | Good eye and broken pane. The far ribs go black. |
| Hatch | It obscures 07. | Bleached jamb and a jaw cropped against the roof. |
| Relay | A guest overlaps the foot. | Switch reads well. At 20 m the red lens is visible but dim through the mist. |
| Exhibit | The back nearly disappears behind a guest. | Name clear. Restore space around Pip and the ends of the label. |
| Regulation | Walkers cover the lettering. | All words legible. Too close to see the visor and little sign of damage. |
| Set | Guests walk on grass at both ends. The cage sits over the pool. | In the split the eye nearly touches a rib and the roof gets lost. |

## Changes after inspection

* Thicker dark wire keeps a light outline on grass. The survey strip is only 30 cm deep, so the stakes buckle lengthwise and the heads cant out toward the visitor. The string still carries the red centre disc.
* A tilt in the ground profile and a darkening sequence of courses suggest the 2.5 m cut. The continuous meadow covers everything below grade. The ditch spans local Z −3.84 to −0.84 so it shares the wall origin and drains on the pen side. The drain lamps break into short strokes on the water at night.
* The glossy wall face stays intact. Inside, claw cuts run into the footing. The alarm on a displaced bay stays at the game's local [3.72, 4.51, −0.25]. Bright shear faces, dragging pennants and a track across the fallen section show the direction of travel.
* The tunnel's open intervals between reflections let guests see the animal and let it see them. Night guide lights reflect in the wet floor. The split uses this bay because a crowd looking out by day gives way to one eye looking in.
* The new public signs sit clear of passing guests. The lettering shares the sheet's 224 × 144 blank corner below the footprint. A second angled face lets people approach the exhibit from either side. Its badge now stops below the top edge so the reverse badge stays hidden. The regulation card keeps its line breaks between whole words.
* Moved the hatch to a dry cell, cleared the roofline and reduced the hood light so the well and the open doors read together. The relay's single switch and lens change in the same pose. The additional 20 m photograph looks down a dark walk with the street lamps off.

## Scene notes

Use the outward-facing edge rotations in the first-person view. Use variant 1 on unscored heavy bays and undamaged glass, and on the single guest rail where a visitor lost a scarf. The standard rail has a buckled lower bar at night. Exhibit variant zero shows the park's Tyrannosaurus. Variants 1 through 6 follow SPECIES_IDS in order. The view currently supplies no species variant.

The proof uses the packet's lanterns, gate and eye light. It also gives the tunnel's red guide lights −0.68 each, the cage hood +1.54, each drain +0.92, the broken bay alarm −5 and the dead relay lens −1.25. The scene supplies those powers at the visible fixtures. Each model uses only the stock shader and maps. The proofs can show all the pieces together even where the current builder view leaves some out.

## Final inspection

The second set showed repeated scarves and scars, a palm over the cage, two interfering badges and a dark rib crossing the eye. Varying the bays, shifting the planting and changing both the sign pitch and the split sightline cleared them. The final pass also removed a flower competing with the eye in the glass. The remaining compromise is scale. The two public plates read as fixtures on the 103 m map. Their type is meant to be read on foot. The moat still relies on the illusion of depth at the surface.

For measured costs by look, pose and variant, run `PENS_STATS=1 pnpm exec vitest run --reporter=verbose --silent=false src/assets/looks/brochure/pens.test.ts`. The last three columns give opaque triangles, calls and extra stencil triangles.

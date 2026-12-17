# The turn back

Run `pnpm shots:look:buildings` to make the sixteen plates. A view name after the command limits the reshoot to that plate. Open `look-buildings.html?view=set-pair` to step the poses with the arrow keys.

Use the command centre for the cut. The change from an unbroken radial roof to a hole against the sky is the first thing a player can verify after coming out. Read the name over either door. The rear faces −Z. Keep the hatch and the ripped skin part of the same cut so that switching the clipped scenery to breached at time zero never leaves a closed roof over the hole.

The two eggs are the lab's equivalent of the hall's twin caps. The same eggs sit open on the nursery trolley. Dispatch has a shield large enough to find on a map through the trees. The striped lookout and the uncovered hoist stage have different roofs because the two stops are often next to each other. Both leave the centre below the floor open for the relay box. The vault's muted concrete gives the only tall structure a quieter day silhouette. Its cab sits clear of the aircraft at the back corner. Measure eye height on the landing surface for the escape shot.

Buildings follow the map's 86% cell fill, a two-by-two footprint for the lab and hall, one cell for the others. Security gets the additional 0.8 scale and the 1.44 m shift for the response vehicle. On foot use the listed metre sizes. The independent jeep, team, relay, mast, tunnel and interior belong to the game. Keep stand-ins out of the proofs. The proof uses the light positions of the fixtures on the models. The player carries only the packet's standard eye light.

## First contact sheet

| Subject | Builder | Breach |
| --- | --- | --- |
| Lab | The helix merges with the blue roof. The egg spots look like eyes. | A post bisects the hatchery and hides the evidence. |
| Command | A palm covers the end of the name. Specks break up the glazing ribs. | The black sky swallows most of the torn roof. Two lights wash out the sill. |
| Dispatch | The cornice clips the top of SECURITY. | The window works but the paving blows out and the doorway reads shut. |
| Lookout | The lamp crosses the steps. There is a gap by the right path. | A second Pip shows through. Almost no stripes or feeding site remain visible. |
| Feeding | The hoist points end-on. The well looks dangerous in daylight. | The rail reads well but the stair is brighter than the empty hook. |
| Vault | A tree blocks a pier. Disconnected walks on both sides of the image. | Too much white on the left pier. Trees clip the concrete. |
| Aircraft | The rotor vanishes over the tower and roof. | Two red lights. The tower and cabin merge and the skids vanish. |
| Set | Several mismatched junctions, a dead end at the hall, a tree on COMMAND. | The split loses the curve of the damaged dome. |

## Reshoots

- The second sheet cleared the hatchery entrance and the map signs. Lowering the security lintel and opening the door farther made the counter and the way in legible together. The lab tray, left lookout stair and vault pier still lost detail in direct light. Turned down each source and checked the relief again at 180 rows.
- Turning the pen layout brought the hoist across the picture. Covering the service wells for the day shift and removing the fine gaps between boards stopped the dots across the stage. The broken rail leads to the empty hook at night.
- The split needed a better view of the surviving dome. Moved the eye off the centreline, changed where the ribs fail and kept more glass on the shoulders. Removed the hairline seams at the top. The crown reads as a compass on the close map.
- The third sheet still cut a rotor tip and caught the control tower's light at the left edge. Shifted along the pad and adjusted spool-up so both blade tips and the red tail light separate against the sky at 1.14 s. Moved the last obstructing palm and two misplaced lamps on the group map.
- On the fourth sheet the people under the striped roof are the weakest read. At 103 m the near valance hides their heads. Kept the shade deep because it gives the lookout its silhouette and makes the torn stripes visible from below. The open deck carries the more visible crowd.

## Scene handoff

The proof uses `buildingLights(name, root, clip)` from `buildings-stock.ts`. It returns world-space tuples after placement and pose. Cache them for still buildings until their clip or transform changes. The helicopter follows the child named `tail light` each frame. Add these to the scene lamps, sort by distance to the eye and pass the nearest sixteen to `lookStock('breach').setLights` with the packet's viewport, time and eye settings. The current game path in `src/game/scene/night.ts` handles other material classes and skips the shared shader. The photographed lighting requires that scene update in the game as well.

Opaque counts exclude the shared day stencil. All six structures take one draw per state. The aircraft has one draw for the hull and one for each rotor. No instance owns a texture.

| Asset and clip | Day triangles | Night triangles | Day stencil |
| --- | ---: | ---: | ---: |
| Lab | 4,204 | 4,141 | 192 |
| Command closed | 2,468 | 1,916 | 72 |
| Command breached | 2,586 | 2,094 | 72 |
| Dispatch | 1,234 | 1,096 | 24 |
| Lookout | 3,118 | 2,815 | 144 |
| Feeding | 2,448 | 2,008 | 144 |
| Vault closed | 2,960 | 2,672 | 60 |
| Vault open | 3,124 | 2,836 | 60 |
| Aircraft idle or takeoff | 1,536 | 1,484 | 88 |

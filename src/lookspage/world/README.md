# Caldera Reserve · The river road

`pnpm shots:look:world` takes the thirty photographs. Append view names to repeat a subset. Open `look-world.html?view=set-pair` and use left and right to step a tenth of a second. Each frame starts at the registry. The map lens uses the packet's 103 m field, the split 38 m. The small framed site impression is a crop at the running builder's actual opening scale, or its last zoom step for the two group views. A lower detail impression shows objects smaller than a bay. At the opening zoom a radio is less than half a pixel wide. Moving the camera for that impression keeps the real dimensions intact. Night uses only the player's eye, lamp posts, and the fixtures in the picture.

## First inspection

| Subject | Map | On foot |
| --- | --- | --- |
| River | Good continuous edge, but the flecks fall in the same central strip and repeat at the bend. | Barely a glint. The far lamps are outside the wet paving's 14 m reflection limit. |
| Bluff | Bare top and a repeating zigzag of rock at the foot. | The near post divides the dark face. Needs a fracture or a ledge for scale. |
| Forest | The floor reads as shade. Too many crowns for seeing the understorey. | A giant red flower over empty mud. No leaves in the lamp pool. |
| Road | Guests and poles stand on staff paving. | The shoulder is cropped off. Tracks dominate like rails. |
| Bench | A guest cuts off the arm. | The pavement shines more than the cap and the flower bed crowds the seat. |
| Crate | Detail crops the stack. | Far window clips white. The scratches line up too perfectly. |
| Jeep | Security hides the jeep in all three scales. | The door opens towards the eye, so it looks shut. Excessive headlight pool. |
| Feed | Guest in front of the hook, ties stop in midair. | Tray cuts off, ribs make a line of white triangles. |
| Rubble | The lantern fills the foreground. | The fallen beam cuts the sign. Bright threshold washes out the scraps. |
| Radio | Detail entirely lost behind the lamp. | Need a stronger mounting bracket and a quieter background. |
| Flare | End sits on the grass line. | Pool works, core disappears into it. |
| Locker | The roof covers the entire cabinet. | Lid and labels blow out. Rounds hidden behind the shelves. |
| Passage | Tunnel leads to the wrong building. | Good depth, but long dust streaks look like running water. |
| Group | Station hides jeep. Service entrance detached from walk. Ridge runs off right. | Pair loses the jeep to the roof again. |
| River crossing | Woods reach the edge. Grass gap in front of the hall, repeated short glints. | Shore reads as lawn. No reflection of the gate. |

## Reshoots

- The second sheet showed the first reflected lamps only at a steep angle. At a shallow angle, the 640 m meadow won the depth test. I reproduced this by lowering the meadow for one diagnostic photograph, then restored both surfaces to Y 0. The water and bank now skip the quarter-pixel snap and receive a small clip-space depth offset. Each reflection follows a real fixture across the water and breaks up with time. The isolated pond has a rounded outline. On bends the inside bank cuts back towards the land, leaving a continuous outside shoulder.
- I varied the stones and the longer strokes of current, added broken roots under a lip of turf, and gathered fallen leaves in drifts. After the second sheet I reduced the night leaves again. They had grown as big as the living understorey. The grass-coloured floor and a darker green under the crowns keep a stand distinct from a vacant lot. Only the apron gets the two dashed amber shoulders. Skid marks leave the running tracks at night.
- On the walk I moved people away from the detail cameras and took the lamp out of the wet reflection under the bench. The red cap is the one used by the buildings. The torn bag marks how small its owner was. Scratches cut through Pip on the supply boxes. I widened the field to keep the upper crate in view. At the deck the ties give way to a partial rack of ribs and a trail to the edge of the same plate. I turned the view across the tray to separate the individual bones.
- Dispatch obscured its vehicle at the exact builder offsets. I brought the jeep forward onto the apron. The rear-hinged door now drops at its front corner and the side view shows the door, missing mirror, torn screen and surviving headlamp together. That made the jeep the clearest subject for the split. The second vehicle camera looked directly down the open door's edge, so I moved farther round the side for the final shot.
- The ruined jamb supports the radio at the game's door offset. Moving the lamp and backing the command door away from the fallen sign cleared both subjects. The radio's one pilot light stays visible through the dark. The flare uses a white ember inside a red shell. Its small size on the full map remains the weakest read. Only the detail view resolves it properly. The thrown object's game light makes the much larger red pool on foot.
- I displayed the closed locker on the apron to avoid roof occlusion, and photographed the open one inside at night. A darker lid and shorter magazines reveal the tips of the rounds. In the passage I aligned the arrows, shortened the falling dust and added vents. The sheltered rails, working white tube and clear centre should still invite a run to safety despite the crack. The group now puts the passage between the pen and the lab. The separate river study keeps the full twelve-cell run, six forest cells, four-cell ridge and one pond in frame.

## Scene handoff

Use the low four variant bits for both water and ridge, summing north 1 (−Z), east 2 (+X), south 4 (+Z), west 8 (−X) for adjacent cells of that terrain. Zero is isolated. Higher bits vary foam and fractures without changing the edge. For instance, 10 runs east–west and 6 turns from east to south. Keep patches keyed by the full variant. Forest variants change the leaf scatter. Service roads use local Z for the length of a strip. Keep the ordinary cells square on the plan.

The current builder and dressing callers omit the neighbour variant. Without it the assets show separate ponds and outcrops. The builder also needs to emit the forest floor under its trees. A viewing point on a bluff needs its base lifted 6 m. The first-person view currently omits ridges and keeper spans, and places the ammo locker beside the station. The interior proof puts it on the 0.29 m station floor. Each keeper bay runs along X for 8 m. Repeat three times per cell. The plan buries the first metre.

The existing Vite page glob already registers this page. The asset glob registers all thirteen names. The new surfaces in `world-stock.ts` attach to the shared night shader once on the first water request. Move kinds 17 and 18 and their lamp and depth handling into the press and tile table to remove the dependence on shader source text. The contour helper and the two-state pose switch can also be shared.

For the night lamps use the building fixtures in `buildings-stock.ts` and the existing walk, gate and flare placements. The locker close-up uses 48% power on the station fixtures to retain detail. Add these local fixtures after placement, then sort by eye distance with the rest. The current game's lamp table lacks the jeep and bay fixtures. No asset adds its own light.

| Fixture | Local X, Y, Z in metres | Power |
| --- | --- | ---: |
| Jeep headlight in wreck | −0.674, 0.971, 2.22 | +1.05 |
| Jeep roof flasher in wreck | 0.495, 2.111, 0.051 | −2.66 |
| Keeper tube per bay | 0, 2.5, 0 | +3.32 |

## Measured submission

Run `WORLD_COUNTS=1 pnpm exec vitest run src/assets/looks/brochure/world.test.ts --reporter=verbose` for the masks in numeric order and the states in clip order. These are visible opaque triangles, with the extra shared stencil geometry reported separately. All instances use the original press maps. The shader adds zero texture bytes.

| Name and state | Day | Night | Draws in either look | Extra day stencil |
| --- | ---: | ---: | ---: | ---: |
| ground.water, all masks | 118–278 | 138–190 | 1 | 0 |
| ground.ridge, all masks | 148–216 | 88–164 | 1 | 16–20 |
| ground.forest | 245 | 279 | 1 | 0 |
| ground.service-road | 62 | 68 | 1 | 0 |
| prop.bench | 210 | 284 | 1 | 14 |
| prop.crate | 190 | 202 | 1 | 12 |
| prop.jeep idle | 1870 | 1870 | 1 | 24 |
| prop.jeep wreck | 1859 | 1859 | 1 | 24 |
| prop.carcass | 532 | 555 | 1 | 12 |
| prop.debris | 434 | 443 | 1 | 24 |
| prop.radio | 158 | 171 | 1 | 12 |
| prop.flare burn | 192 | 192 | 2 | 0 |
| station.ammo closed | 193 | 193 | 1 | 12 |
| station.ammo open | 914 | 914 | 1 | 12 |
| tunnel.keeper | 726 | 696 | 1 | 12 |

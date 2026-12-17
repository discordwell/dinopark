# Opening print notes

All frames are single exposures at 960 × 540. The park uses the packet's 103 m view and 184 m field. The inset exists because the folded guide would otherwise occupy four pixels. Eye pieces sit loose for scale by the staff walk. The inset fits them to the eye. The split shows the claw enlarged in the park like the builder animals.

The game installs a separate three-screen desk. The room adds its chart above that desk so the park itself disappears in the tear. The console, member and runner in the proofs come from the registry and receive the game's night material pass. I used the real opening lamp plan, including the 6.07 m light height the renderer gives even the tunnel fittings. The aim in the cut and grab stays level. The only clock on the hand is the rules' sweep, with the three hooks closed halfway through.

## First print

| Frame | What needed another pass |
| --- | --- |
| scene-cut | Member culled before placement. Chart runs into Pip, and the central screen is too hot. |
| scene-tear | Only the very tips enter at the top. Tear is a black rectangle. |
| scene-grab | Missing member. Wrist disappears into the hole and a fist hides the tips. |
| scene-tunnel | Good exit read. Hands look stiff and the floor compass is clipped. |
| scene-run | Runner reads against the stripe. The identical notices compete with it. |
| scene-door | The reaching hand points at the window. |
| scene-map | White paving competes with the pickup. |
| opening.dome | Day inset desk too black. Night wide shot loses the ribs. |
| opening.claw | Day arm ends in the lamp. Night fingers merge and hide their own edges. |
| opening.tunnel | Day exterior seam at the door. Night poster faces away from the camera. |
| opening.door | Diagonal lines across the day vents. At night the window misses the runner. |
| opening.map | Day cover almost touches the inset edge. Night paving blows out. |
| fp.map | Thumbs lack palms. Night sleeve pierces the page and the blank face is mottled. |
| fp.hands | Both prints have stiff fingers, tight paired fists and little separation at the thumb. |
| fp.rifle | The cheek rest looks like a wedge and the front bead disappears at night. |
| fp.flare | Tube passes through thumb. Jets merge in a single white spike. |
| set-builder | Empty far verge, walkers on the lawn, security booth stranded. |
| set-pair | Day wrist runs into banner. Night guard missing. |

## Second print and corrections

- Settled the skinned member's bones before culling. The second grab exposed only his legs. Spreading the knuckles, lifting the palm and offsetting the last glint opened a gap around the helmet and pack. I placed the daylight wrist against the apex's shoulder so its cut end stays out of sight. The day close-up shows their relative proportions.
- Moved Pip clear of the diagram, brought the ribs into the reflected light and tore the chart surround into the camera's level view. The bright lower three displays belong to the separate desk. The tear photograph looks up from the spawn point so the descending hooks show before they reach the member.
- Shifted the staff notice opposite the safety poster and took out one tube. The empty stretch between lights is deliberate. Pulled the turf back behind the portal to stop the seam showing through the louvers.
- Matched the reaching palm to the wheel and lowered the window sill. The runner ducks below the original opening as it bites. The closed-door portrait keeps the current runner behind the glass to check the sightline. In play the view removes it at full closure.
- Moved the pickup camera clear of the strongest reflection. Pip survives the step down to 180 rows better than the cover type. This is still the weakest read. The lamp reflection on wet paving moves with the eye.
- Curled the fingers around the flare and opened the grip on release. The right hand follows the rifle, leaving the left free because the game can equip both at once. The cuffs echo the door colours. Checked aim, recoil, reload, sprint, carry, windup and release separately. The flare has a white core with broken red jets so the hand stays visible underneath.
- Brought the thumbs across the paper rim and lowered the reaching sleeve behind the sheet. The proof fits plain cream to the named face. The current game draws a separate HUD map over it. I left that code alone.
- Extended the planted verge, joined the walk to security and kept walkers out of the lawn. The kit's wide field reduces the tools to a few pixels, so each has a closer inspection view in its own print.

## Playback and costs

Use `pnpm shots:look:opening` for the whole set or append view names to recapture a subset. On `look-opening.html?view=scene-grab` the left and right arrows step 50 ms. The cut, tear and grab share a clock starting at the cut. The claw takes the game's normalized sweep over 1.2 seconds. The door takes normalized progress for the first second and seconds after impact for its shake. The map rises over 0.5 seconds.

The registry test measures loose equipment on the floor and the door flat in its frame. Adding the root to a scene installs the eye or hinge transform. Measure animated bounds after mounting. The 0.6 m door depth describes the frame, and the swinging leaf extends outside it. The claw also moves beyond its nominal height during the grip. The asset list describes gloves, while this brief asks for bare hands. Static dome states and the open door report one-second holds because the brochure tests require positive lengths for all named clips. They switch instantly at any time.

Peak visible triangles and draws across clips, excluding the shared shadow pass. Every mesh uses the existing stock with zero additional texture bytes per instance.

| Asset | Builder triangles / draws | Breach triangles / draws | Day stencil triangles |
| --- | ---: | ---: | ---: |
| opening.dome | 4078 / 1 | 3830 / 1 | 124 |
| opening.claw | 1671 / 7 | 1671 / 7 | 84 |
| opening.tunnel | 3072 / 1 | 2737 / 1 | 12 |
| opening.door | 1532 / 1 | 1472 / 1 | 12 |
| opening.map | 80 / 1 | 82 / 1 | 0 |
| fp.map | 622 / 2 | 622 / 2 | 0 |
| fp.hands | 1618 / 4 | 1618 / 4 | 0 |
| fp.rifle | 872 / 2 | 872 / 2 | 0 |
| fp.flare | 317 / 2 | 317 / 2 | 0 |

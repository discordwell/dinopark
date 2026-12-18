# Night watch at Caldera

[Proof page](../../../../../look-night-life.html) · [Game handoff](../../brochure.md#night-life) · [Camera and subjects](../../../../../src/lookspage/night-life/photo.ts)

Open `look-night-life.html` through Vite. Up and down change subjects, left and right step the photographs. B recalls a control where one exists. Choose **Paired views** for warning beside wind-up and shadow beside contact. Every picture is a 320 × 180 print. Click one to see it at 3× with hard edges.

| Study | Before | Changes and reason | What still gets lost |
|---|---|---|---|
| [Eight animals](velociraptor-after-4.png) | Grey hides and red specks looked like more lamps. | Each cut carries its day pattern under light, with mud, a torn edge, broken tooth or trailing weed. Level reflections follow the skull. Three low pairs give away a pack. | A [compy at 18 m](compy-after-1.png) stands about six pixels high. I can identify the group from spacing and height. I would hesitate to name a single one. |
| [Warning](dilophosaurus-after-16.png) and [wind-up](dilophosaurus-after-7.png) | Some jaws passed the lens. Other attacks kept the warning outline. | A flush and spread quills, crests, frill or tail hold while the feet shadow. Then the pack folds low, the horns level, the tyrant dives, the giant rears or the spikes arc over the back. The flock bolts. | A [24 m swing](stegosaurus-after-7.png) reads best in motion. Eyes alone tell me where and how many before they tell me which species. |
| [Bite before](bite-before-1.png) and [after](bite-after-1.png) | The two paths missed and the enlarged prey hid the jaws. | One real path lamp catches the striped runner as the tyrant clamps, [lifts](bite-after-2.png), drops it and [looks up](bite-after-4.png). The grip follows the teeth so the two stay together through the turn. | The beaked alternatives read more clearly as lifting than chewing. |
| [Interception](detail-after-2.png) and [return](detail-after-5.png) | An indistinct fall and six dim faces gave little sense of who had died. | A guard turns from the player and steps into the leap. The same cap, back shield and coat remain on the path. Six matching faces, a living count, a patch and two crosses distinguish injury and loss. | The proof stages a raptor. Other attackers need the same contact point. Persistence needs the game record. |
| [Cut before](dome-before-0.png) and [after](dome-after-0.png) | Calm dots, a dark back and an intact screen. | The actual escaped pens light red. An arrow breaks the centre pen. Three scoring marks above Pip anticipate the hooks. The guard faces us with a hand up. | This is a local crop. Up to fourteen pens fit, with no pen numbers. |
| [Grab before](dome-before-2.png) and [lift](dome-after-3.png) | Loose triangles crowded the eye and the claw crossed the man. | Folded roof panels stay attached to their ribs. Three pale hooks close around the uniform. The boots come up with the wrist. | Once the player can turn at 1.6 s they can miss the lift. The damaged room alone cannot replay it. |
| [Evidence](tracks-after-1.png) | An empty breach gave no clue what passed through. | A fallen runner and print, a dragged hatchling and shed quill, an outward buckle and four swept cuts match four different makers. | These stills need a clear side bay and light. With no sight of the tracks the grille could be ordinary damage. |

## Second look

I checked every new print for identity and intent at its own distance. The first pass merged the two crests with the raptor's horizontal quills, crossed the fleeing birds' tails, lost the hatchlings' throats and hid the guard's identity on the ground. I raised the paired sails, staggered the fleeing flock, brought back the pale throat and repeated the shield on the pack. The two beaked grabs still looked like nudges, so I lifted the prey by the hindquarters until both feet cleared the path. The diplodocus feeding dip also needed a shallower arc to clear grade.

The [range photographs](../../../../../src/lookspage/night-life/views.ts) use the game's 52° view at 1.65 m. Only hunters have the 18, 9 and 36 m sight limits. All eight share those comparison distances. At close range aim follows the subject and the kit draws long faces back from the lens. Fog tests use a .43 bank with sharpness 3, black tests a zero bank. Both disable eye light, ambient, diffuse light and mist. Lamp and flare photographs use normal stock lighting.

[Seed 1](../../../../../src/lookspage/night-life/opening.ts) advances THRILL_SEEKER with idle input through the grab and scripted input to the door. The control uses the game's staging. All seven pairs share its camera and clock. These are isolated sets, pending game integration. The scripted HUD example prints the kit SVGs with Okafor dead, Reyes hurt and Abara culled. The control uses the old six icons with two losses.

## Checks

* [118 controls](cost-before.json) and [182 new photographs](cost-after.json) record triangles and calls, including the print triangle and overlay. The heaviest geometry was the 1.61 s grab, **9,013 / 26 → 8,925 / 25**. The empty glint draw goes away. The highest call count moves from 26 to 27 at the outside stare. That view goes from 6,454 / 25 to 6,792 / 27 with the visible post. These figures exclude the rest of the park and DOM.
* Night animal costs hold at seven calls apiece. The dome falls from 3,815 to 3,751 triangles, detail from 1,356 to 1,332. The claw stays at 1,671. Spoor costs at most 464 in one draw. No new map or light slot.
* All fifteen day screenshots matched `53d344f` byte for byte at 960 × 540. These cover the four brochure builder views with the apex, the three runners, keeper, detail and pack set, and the four herbivores and herd set. The original guard portrait stays in the station.
* Reproduce the new prints with `node src/lookspage/night-life/shots.ts`. The control driver and original pictures are at `0c882ea`. The viewer reads stills only.

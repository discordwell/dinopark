# The second shot

[Play or step](../../../../../look-stun.html) · [Staging and handoff](../../brochure.md#large-animals-and-the-players-own-hit) · [Camera](../../../../../src/lookspage/stun/photo.ts)

| Study | First | Revised | First distances | Revised distances |
|---|---|---|---|---|
| Triceratops | [A](first/horns.png) | [B](final/horns.png) | [A](first/horns-rest.png) | [B](final/horns-rest.png) |
| Stegosaurus | [A](first/spikes.png) | [B](final/spikes.png) | [A](first/spikes-rest.png) | [B](final/spikes-rest.png) |
| Diplodocus | [A](first/stamp.png) | [B](final/stamp.png) | [A](first/stamp-rest.png) | [B](final/stamp-rest.png) |
| Tyrannosaurus | [A](first/apex.png) | [B](final/apex.png) | [A](first/apex-rest.png) | [B](final/apex-rest.png) |
| Hands and rifle | [A](first/hands.png) | [B](final/hands.png) | | |

Read across the first two rows, then the last four frames. Each exposure is 1280 × 800 through the 52° game lens, stock fog, grade, sight blur and RGB555 night print at 288 × 180. The eye stays at 1.65 m, pitched down .155 radians for the approach. The last frame measures 20 m to the animal's head pivot projected on the ground. The separate pairs show the head at 3 m and a dead velociraptor at 20 m to its base. Select either distance on the page and play to watch a breath from a fixed point.

## Reading the pictures

My own read without captions. In A the horn and jaws carried the man's cap out of frame. The rifle fell behind my fist. In B I moved the front meeting across and deeper and let the rifle land nearer the centre. I can follow the cap through the blow to the stain and still see my own sight. The horned animal lifts its frill from a lower chin. The tyrant opens its jaw with the breath before making the much larger effort to stand.

The tail hit was clear in A but the little head went off the right edge. I brought the plates across and lowered the beak. The stamp needed a different fix. Its neck still towered over the feet at 20 m. I spread the curve low, then pulled the snout aside earlier after seeing it hide the running man in the reshoot. The raised forefoot and the blue helmet briefly merge at impact. **The weakest still is the stegosaurus at 20 m.** Its spikes and fans stand clear of the flat raptor outline. I need the moving head to tell how soon it might stand.

The first red stripe looked like paint across the whole receiver. I tightened the swipe, broke it into two runs and carried the red down to the trigger fingers. I also removed a stray continuous muzzle light from the first proof setup. The darker B still reads as a wound through aim and fire. The hands catch themselves in .38 s and keep their grip. There is no camera response or edge effect in this study.

## Repeating the check

Run `node src/lookspage/stun/shots.ts final` for one sequential pass. The first pass is preserved at `bdc2c2b6`. B samples −.50, 0, .425, .80, 1.36, 1.64, 2.17 and 2.65 s from the shot, then 13.75, 24.60, 27.24 and 13.75 s. A used .48 and 1.71 for the runner and flight. The hands show idle, walk, aim and fire clean, then hurt at matching phases, then the flinch at 0, .075, .21 and .38 s.

I compared the print at 12.65 and 13.75 s with each distance fixed. At 20 m, 279, 162, 388 and 355 pixels respectively changed by at least 32 of 255 in one channel, in table order. This whole-frame check includes the park. The [rig tests](../../../../../src/assets/looks/brochure/stun.test.ts) check the head lift separately, trace the swept geometry at 40 Hz and check the handoff to walking. The rigs use the existing draws and triangles. Both hand states stay within 1,618 triangles in four draws and the rifle within 872 in two, with no new texture.

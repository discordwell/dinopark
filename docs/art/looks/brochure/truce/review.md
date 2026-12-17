# Who looked up

[Game handoff and eye positions](../../brochure.md#what-the-game-must-supply) · [Changed frames and costs](frames.md) · [Reference run](../../../../proof/look/moment/stand.log.txt)

Read across each new row **eat, idle, warn**. The old third column is the stalking walk where the animal had no warning, or the previous warning for the raptor. The middle column tests the harder comparison with a quiet animal already facing you. Distances run from near to far, measured to each pivot.

| Animal and range | Before | After | Still difficult |
|---|---|---|---|
| Four compys at 8, 10, 12 m | [Dark flecks](compy-before.png) on the wet path | [Four heads lift together](compy.png). On straightened legs each shows an open red jaw and throat over a pale breast. The white tail end kicks out to one side. | At 12 m the red is two pixels tall. The repeated stance carries more than any single mouth. |
| Gallimimus at 12, 15, 18 m | [Heads turn independently](gallimimus-before.png) and the bodies vanish at the edges | [Three vertical necks](gallimimus.png) hold one gaze. Red high on the throat, pale legs and tails out to one side keep the line readable. | The beak angle disappears before the posture does. |
| Stegosaurus at 15, 22, 30 m | [Plates edge on](stegosaurus-before.png) stack into a narrow ridge | [A broadside turn](stegosaurus.png) shows the flushed upper facets and lifts the spikes above the back. The head turns back to the player. | At 30 m the plate line outlasts the spikes. |
| Triceratops at 15, 22, 30 m | [High horns](triceratops-before.png) swivel past the eye | [The shoulders sink](triceratops.png). The lowered horns frame the beak and a red arc follows the chipped frill. | From dead ahead the long horn foreshortens almost as much as the broken one. |
| Diplodocus at 15, 22, 30 m | [A column](diplodocus-before.png) goes out of frame overhead | [The neck folds sideways](diplodocus.png) and the red lower jaw comes down to your height. A straight neck would reach through you at 10 m. | The descending head moves too far for a fixed eye point. At 15 m the idle head is still above the frame. |
| Velociraptor at 12 and 18 m | [A narrow chest](velociraptor-before.png) under two bright quills | [Legs extend, elbows arch](velociraptor.png) and a hooked tail crosses the vertical line. The throat carries red below the head and the wrists show pale undersides. | At 18 m the fingers merge into the wrist. |
| Closing from 12 to 10 m | [Upper two rows](closing.png) switch from walk to idle | [Lower two rows](closing.png) keep the same warning while the feet follow signed travel. The raised foot settles over 0.12 s. | This needs distance from the renderer. Turning in place and sideways collision deflections still need care. |

## Under the diplodocus

[Old nod](stamp-before.png) · [0.6 s stamp](stamp.png) · [1.2 s trial](slow.png)

The old forefeet never leave the ground. Now the hips take the load, the chest rises, both wrists fold, then the soles accelerate down together. In each sheet the first half is a witness at 15 m and the second half is the player at 5.5 m looking slightly down. The short exposures are at 0, 0.16, 0.30, 0.48, 0.567 and 0.60 s. The long ones are at 0, 0.2, 0.4, 0.6, 0.8, 1, 1.1, 1.167 and 1.2 s. The soles clear the eye for at least three ticks at 30 Hz in the short cut. I prefer the longer fall for the weight of a 24 m animal. Both use the 0.6 s asset. The short cut is still fast enough to miss the lift on a turn.

## The lab

[Original assets](lab-before.png) · [Staged warning and corrected eyes](lab.png) · [Walk away](../../../../proof/look/moment/walkon.log.txt)

Seed 1, linear first relay, staged at (438, 347), yaw 90°. One second forward and seven still give the logged warning at tick 6650. Actors 2/5, 3/6 and 4/7 share exact positions. Six hissing animals give **three bodies at most**. The rifle and debris hide part of that group too. I left the overlap in the replay. Moving a second rig sideways in the art would put it away from its hit position. The two leap frames and both reloads show the consequence after warning ends. They give no evidence for changing leap or death.

## Repeating the stills

Run `node src/lookspage/truce/shots.ts` for `shots/truce`. Open `look-truce.html?view=compy&m=10&clip=warn&t=1.14` or substitute a sheet name. Left and right seek one tick, up and down change pose. The lab replay needs the generated save in the proof build. Use `view=lab&original` to keep the view's selection. See [capture details](frames.md) for the old kit.

One 960 × 540 software browser, one exposure per request. Each cell keeps all 320 × 180 pixels of the game's night print, 52° vertical field of view, eye at 1.65 m, scale 1. The animal sheets have no lamps, HUD or added eye pass. They test what the body alone says. Only the lab uses the game screen with its lights, rifle and marked glints.

# Actors, round ten: proof

Frames are from `tools/actors/rise-frames.ts` on dinopark-w4 (the night print at 960x540, stepped). Seconds are counted from the hit that starts the scene.

## The guard who saves you (R140; Astra's art/guard, in the view)

The scene is Astra's `stageSave`, placed from the ground under your eye and the yaw your view had when the scene began. Turning the view does not move it. The tests check this in `src/game/fp/actors.test.ts`. The states come from `tools/actors/save-stage.ts`, which turns the player to the first bearing where the scene's ground is clear (`saveClearance`, counting fences and rails). The sheets show every third frame at 24 fps (8 per second of play).

| Sheet | Scene | Length (s) | Meeting (s) | Both down (s) |
|---|---|---:|---:|---:|
| save-compact-saveSide-r, save-sprawling-saveSide-r | `saveSide`, man from the right | 2.75 | 1.56 | 2.75 |
| save-compact-saveShoulder-r | `saveShoulder`, past your right shoulder | 2.60 | 1.42 | 2.60 |
| save-compact-saveAhead | `saveAhead`, from far left ahead | 3.35 | 2.12 | 3.35 |
| (not drawn here) | `saveApex` | 3.15, then 20 s stunned (the rules' stun), then `rise` 3.8 | 1.86 | 3.15 |

Where the eye likely is:

| Time (s) | What is on screen | Where the eye is |
|---|---|---|
| 0 to 0.5 | The raptor's open jaws, 2 to 2.7 m ahead | The middle of the frame (save-ahead-on-you-0.25s.jpg) |
| 0.5 | The shot is heard from the side; the raptor's skull snaps toward it within 0.14 s | The eye follows the snap to that edge |
| 0.75 to 0.78 | The man's head enters there (the shoulder scene passes the eye) | That edge |
| 1.1 to 1.7 | The leap from the raptor to the man | The pair, a third of the way in from the edge (save-shoulder-r-meet-1.46s.jpg) |
| From the end | Both down on open ground in the lower middle | Stays there (save-ahead-down-3.58s.jpg) |

These frames were drawn before ed8e65ed, so the hands are lowered here. From ed8e65ed the hands keep their ready carry through the scene, as the art asks.

## A large plant-eater (Addendum 15)

The kit has no scene for a large plant-eater yet. Round ten's blocking plays instead (`stageLarge`, `SAVE_SCENE.large`): the animal stands head-down on you, turns to the man and charges him, and his second shot stuns it where it meets him. The missing clips are asked for in asks/art.md (02:00Z). save-sprawling-triceratops-left shows the blocking after b4ce7640, where the man goes down beyond its head and stays in the frame.

## The night body (step 2)

`body-dark-15m-before-after.png`: each pair shows a raptor 15 m off on dark ground, before (left) and after (right). The pairs are, in order, compact coming, compact face, exposed coming, exposed face, sprawling coming, sprawling face. Measured with `tools/actors/body-frames.ts`, which counts the body's pixels that differ from the ground behind them by more than the dither (> 24 summed over RGB). The counts below are summed over three parks:

| Pose, ground, 15 m | Before | After |
|---|---:|---:|
| Raptor coming, dark | 67% (strong 46%) | 83% (strong 57%) |
| Raptor crossing, dark | 73% (48%) | 84% (66%) |
| Raptor facing, dark | 81% (67%) | 90% (77%) |
| Dilophosaurus facing, dark | 91% (72%) | 93% (79%) |
| Raptor coming, lit | 91% | 93% |
| Raptor crossing, lit | 83% | 86% |

At 25 and 40 m, every pose on either ground is unchanged at 98 to 100%. Those distances use the flat far shape. A pale back and rim were tried first and measured worse.

## The tell (step 4, R139)

`tell-compact-crop.png` crops six frames, at 0.13, 0.63, 1.13, 1.38, 1.50 and 1.75 s, from 12 m in the compact park. The striker (amber eyes, right) goes low in its last 1.5 s with its tail up and lashing. Its two packmates stand at their own heights (step 3). At 1.5 s it leaps.

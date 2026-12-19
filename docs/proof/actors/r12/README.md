# Lane/actors round twelve: the man is seen before he falls

Stranger P (`docs/play/breach-p/`): "four guards died for me, and only once did I see the guard arrive before he died".

## Counted on the game's clock

`node tools/actors/arrive.ts` plays each test park's night with the scripted players to its first save on a pack hunter,
then plays that save six ways (the man from the left and from the right; the player looking ahead, turning 60 degrees
away from him at 300 degrees a second from 0.2 s after the hit, or sprinting on) and reads the night's print every tick,
placing the two as the screen does.

| | main 610589ea (`arrive-before-610589ea.txt`) | this round (`arrive-after.txt`) |
|---|---|---|
| his chest in the frame 0.4 s or more before the raptor turns to him | 0 of 18 (ahead 0.07 to 0.10 s, turning 0, running 0) | 18 of 18 (0.57 to 0.80 s) |
| his fall in the frame | 6 of 18 (looking ahead only) | 12 of 18 (not the runners: a sprinter is 13 m past the scene when they are down) |
| his fall in the frame and clear of your rifle and fist | | 6 of 18 counted both sides; from your right, which plays wherever your right is open, 6 of 6 standing |
| the row's face goes out against the drawn fall | at it (look's `guardDown`) | at it |
| sound's `member.die` against the drawn fall | 0.6 s late (saveSide) or 0.75 s early (saveAhead): sound chooses its clip by roster place | the same, until sound reads `guardSceneOf` |

## What changed

- `GUARD_SCENE.frame` (src/core/data/look.ts): each scene stands 1 m (a large animal's 2 m) further off and is turned
  10 to 24 degrees toward the side he comes from, so his run begins inside the frame's edge and both fall left of the rifle.
- `GUARD_SCENE.followSeconds`: until his first shot a pack hunter's scene keeps to where you stand and look; after it, it
  stays on the ground. A large animal's does not move: the rules lay it where it falls (`stunDownAt`).
- `guardSceneOf`: a pack hunter's man comes from your right wherever it is open, whatever side the rules heard; from your
  left when only that is open; past your shoulder only when neither side is.

## Frames (`node tools/actors/rise-frames.ts`, 8 a second, frames 0, 2 to 6, 8, 10, 12, 16, 20, 27)

- `arrive-compact-saveSide-r.jpg`: he is at the right edge in the first frame, running in before the raptor turns.
- `arrive-compact-saveAhead-r.jpg`, `arrive-compact-saveSide.jpg` (from the left: his fall is behind the rifle).
- `arrive-compact-triceratops-r.jpg`: the thrown man lands left of the rifle, no longer under the right fist.
- `arrive-compact-apex.jpg`: the tyrannosaur's jaws no longer fill the frame; he is in it from the second frame.

# Step 2: who stands by the door

Stranger P: "a guard kneeling at a post and standing figures in tan by the 18 booth never move or speak; I could not tell
guards from scenery".

- No man of the detail is drawn in the night outside his scene: the only `person.detail` entities are the door's dead man
  and the men of scenes; a lit station's rack variant (100 and up) never draws the station art's sentry or its profiles.
- The people P saw are park staff: `breachScenery` drew a dead keeper (`person.keeper`, gold shirt, teal dungarees, the
  death clip's last pose crumpled 0.54 m high with the face to the ground) 2 m from every feeding pack's carcass whose cause
  was the lab or an incident. Since R149 every raptor pack 05's band stands along the way carries the lab's cause
  (level/generate.ts `causeOf`, "temporary"), so the night laid 21 (compact), 19 (sprawling) and 25 (exposed) crumpled keepers
  in tan along the way, by posts and gates, with no blood and nothing that said dead. They leave: a keeper lies only where
  the level set a lab's or incident's compys feeding (none on a park that owns its animals). `who-keeper-before-after.jpg`:
  keeper 16 on the compact night, before and after, 6 m off (`scene-frames.ts --at 163,196,170`).
- The "18 booth" is pen 17's broken gate (`gate.pen` variant 118); its cream uprights and red lamp stand head-high and may be
  what read as standing figures in tan (they did not change: Astra's art).

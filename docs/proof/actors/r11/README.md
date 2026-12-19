# Round eleven: the man's scene as the rules begin it

Frames from `tools/actors/rise-frames.ts` on dinopark-w4 (the night print at 960x540), stepped on the game's clock, not played in real time (no worker draws the night above about 28 frames a second). States from `tools/actors/save-stage.ts` (each of Astra's scenes on clear ground, with the rules' event beside it as `.save.json`), from round ten's played states (`.audit/r10/states`). Seconds count from the hit.

| sheet | what | clock |
| --- | --- | --- |
| `save-sprawling-saveSide.jpg` | saveSide, unmirrored: he runs in from the left (`from: 'left'`) | 24 fps, every 4th frame, 0 to 3.6 s |
| `save-sprawling-saveSide-r.jpg` | saveSide mirrored (`from: 'right'`) | same |
| `save-compact-saveShoulder.jpg` | saveShoulder (`from: 'behind'`): past your left shoulder | same |
| `save-compact-saveAhead-r.jpg` | saveAhead mirrored | same |
| `save-compact-triceratops.jpg` | the triceratops: blow, fall, the stun held, the rise at 20.0 to 23.8 s, and on its feet where it fell | 6 fps, every 5th frame, 0 to 25 s |
| `save-compact-triceratops-r-fall.jpg` | the triceratops from the right, the fall | 24 fps, every 4th frame, 0 to 3.6 s |
| `save-compact-apex.jpg` | the big one (tyrannosaurus): fall, hold, rise | 6 fps, every 5th frame, 0 to 25 s |
| `save-compact-apex-r-fall.jpg` | the big one from the right, the fall | 24 fps, every 4th frame |

The large animal rises where it fell in these frames because the staged state lays it where the scene lays it (`stunDownAt`, src/core/guardScene.ts). The rules on lane/gameplay 1f71b045 lay it where it struck; until they call `stunDownAt` (asked in asks/gameplay.md), it jumps from the scene's place to theirs as its rise ends.

# Handoff: actors (bodies and scenes in the night)

Written by the coordinating agent from the lane's final report, 2026-12-20. The lane ran twenty-one rounds.

## Goal

Everything that moves in the first-person night, and the short scenes where the player's eye is led: the guard who
runs in and dies for the player, the opening, the hands taking the pistol and the map at the guard post, an animal's
warning body, a herd that is plainly not a hunter. The picture's other half (HUD, lamps, the paper map) is the look
lane's.

The owner's words it serves, in `docs/owner-notes.md`: "The guard who saves you, 2026-12-19" ("there's a sudden
gunshot and the guard runs in. The dinosaur turns and jumps on him instead."; "you shouldn't be losing guard very
often"), "The rooms hold, flares, the rifle, 2026-12-19" (the guard post where the pistol and the map are picked
up), and "Jeeps, tamed mounts, blood and the growl, 2026-12-19" (no danger glow: the body and the growl warn).

## Branch and head

`lane/actors` at `db06ca15`. State: **in the gate** in candidate 71 when this was written; the README's table says
where it ended up. Its earlier head `f00b29c9` is on main and live.

## What is done, and how you know

- **No plant-eater browses in a played night**, and a large plant-eater's head follows the player again
  (`nightBrowse.on` in `src/assets/looks/brochure/herbivores.ts`, off unless a proof page asks). On main.
  `npx vitest run src/game/fp/actors.test.ts`: the head test fails with the browse on (41.7 degrees against 33.9).
- **A guard's fall that is found still going.** Looking away and back finds man and animal still fighting, not
  frozen (`src/game/fp/save.ts`, `struggleOf`).
- **An animal that struck from behind comes round the player's side** through a point 8 m aside, never thrown in
  front of the lens; `src/game/fp/save.test.ts` holds the nearest surface over 1.2 m and each step under 0.4 m for
  the dilophosaurus and the raptor.
- **The guard post:** on the walk to the counter the eye turns to the booth early and keeps it in frame; the hands
  reach as the eye arrives (`checkpoint.test`).
- **The save, seen in the owner's order, measured on stepped frames at 20 a second**
  (`node tools/actors/scene-frames.ts <state> --fps 20`, `node tools/actors/framed.ts --states`): struck from
  behind on exposed, the man runs in lit, his shot's flash is seen, and the animal crosses to him. At 16:9 the fall
  is seen in 17 of 21 saves and the man is two thirds or more in frame in 21 of 21.
- **Whole suite** at the head: 2,741 passed, 1 expected fail (below), 1 timeout under heavy load that passed alone.

## What is half done

- **The first M press after the guard post's scene** does nothing a person sees for about 3 seconds, and the map
  then stays up when the player thinks it is down. It is held as an `it.fails` in
  `src/game/app/mapKey.test.ts`; the cause is that the opening's 3-second paper (`view/opening.ts`,
  `mapRaisedFor`) is out of step with the key's toggle (`src/game/tech/input.ts`, `breachInput`). The look lane
  has the mend; when it lands the `it.fails` becomes `it`.
- **A save from in front, on compact:** the shot is heard but not seen, because the man is past the frame's left
  edge when he fires, and the art's clip turns the animal before he enters. He shows about 0.25 seconds late.
  Either the art holds the animal on the player 0.3 seconds longer, or his run starts inside the frame
  (`frame.saveSide.lean`).
- **The others of a pack** (the mate that waits, circles and calls, backs away): the art is merged, the rule has
  the field (`Actor.waits` on the gameplay lane), nothing is wired to the picture.
- The save was replayed from framed states of plain nights, not in step mode under `&way=map`.

## The next three steps

1. With the sound lane: the save's sounds spread over its seconds in the same order as the picture (they arrive
   at one instant today), then one save watched in step mode under `&way=map` from each side.
2. The compact save from in front, so the shot is seen.
3. Wire the pack's waiting other once the gameplay lane's field is on main.

## Brief, asks, and what is written nowhere else

- Brief: `lane-actors21-brief.md` (on `coordinator/state`, `units/`). Report: `lane-actors-21.json` there.
- Open asks to **art** (the next Astra batch): hold the save's raptor and dilophosaurus on the player about 0.3
  seconds longer after the shot; a word plate on the guard post's booth (it has no word saying what it is); the
  map hung as paper on pins without a frame.
- Open ask to **gameplay**: a view field for `Actor.waits`.
- Learned: `standMetres` stays 2.4 (3.2 failed the dilophosaurus head-distance test). The gallimimus's idle at
  night stands 0.035 m over its size with the browse off; it is the art's and a test's opt-in hides it. On exposed
  the red wash covers the whole frame during a save; it is today's night's wash, which the look lane removes. A
  second animal growling at the frame's edge during a held fall pulls the eye off the man.

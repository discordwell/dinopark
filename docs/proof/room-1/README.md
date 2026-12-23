# Prototype 1: one zone's room behind the map's night (lane/room)

**Its address, its rules and `walk.ts` are gone** (`home/night-rules`, 2026-12-22); the rooms are in every zone of `&way=map&night=one`. The frames stay for what they show.

**These frames are the grey prototype of 2026-12-20.** Since 2026-12-22 (branch home/room-art) the same address shows the room's real look:
`docs/dev/handoff/look.md`, "The keepers' way down and their room". `walk.ts` still plays it from the checkpoint to the ending card.

09-zones-and-screens.md section 14 step 7 (R188 (2)), as the test door lays it: `/?park=compact&attack=door&way=map&room=1`.
Without `&room=1` nothing changes (`tools/level-pins.test.ts` holds).

How these frames were made: the built page (`pnpm build`, `vite preview`), `tools/proof/hand.ts --step` (reaction 250 ms),
steered by [walk.ts](walk.ts), which reads the page's own record (`op=played`) to turn and walk. It is a scripted hand,
not a cold player. Nothing here says anything about timing, reaction, aim or turning (R186, R189). Every room piece in the
frames is a grey stand-in (list below), not Astra's art.

## The walk, frame by frame

| Frame | What a person reads in it |
|---|---|
| [01](01-checkpoint.jpg) | At the checkpoint, inside the station, the pistol up, three of the detail alive. |
| [02](02-map-at-checkpoint.jpg) | The map held up: two rings in the park's south-west, the room's and the town's, and the "about here" lesson. |
| [03](03-keepers-gate.jpg) | Before the held-for-a-pair pen's keeper's gate: a grey double door in a grey fence; nothing says it opens. |
| [04](04-through-the-gate.jpg) | Through it, inside the pen: a grey square block with a wheel on a post. |
| [05](05-wheel-keycap.jpg) | Looking down at the wheel: the E cap on it. |
| [06](06-wheel-let-go.jpg) | E let go part way: the wheel stands turned (its dark handle moved round), the E cap still on it. |
| [07](07-hatch-ajar.jpg) | Turned all the way: the lid up a hand's width, the E cap gone. |
| [08](08-below.jpg) | Down the ladder: a bright grey shaft, the ladder's rail beside you. |
| [09](09-tunnel.jpg) | The tunnel to the room, lit, a red light at its end. |
| [10](10-room.jpg) | The room: a lit grey hall, the panel against the far wall with its red alarm and the lever up. |
| [11](11-lever-keycap.jpg) | Against the panel: grey fills the frame, the E cap on its face. |
| [12](12-lever-let-go.jpg) | E let go part way: the grip partly down, the E cap still on the face. |
| [13](13-lever-thrown.jpg) | E held on to 3 s in all: the grip all the way down, the E cap gone. |
| [14](14-map-crossed.jpg) | The map from the room: the room's ring crossed, the blue way to the town's ring. |
| [15](15-room-from-lever.jpg) | The room from the lever: lamps in the ceiling, the tunnel's mouth closed above by its lintel. |
| [16](16-glass-from-below.jpg) | At the ladder's foot looking up at the hatch: white glare; the glass cannot be read. |
| [17](17-up-in-the-pen.jpg) | Up again in the pen: rain, the station's lit windows far off. |
| [18](18-out-of-the-pen.jpg) | Out by the keeper's gate, the mast's dark post ahead. |
| [19](19-town-gate-open.jpg) | The town's gate open, its light green. |
| [20](20-ending.jpg) | The ending card: "Escaped", one of the detail dead. |

Before two fixes this walk found (kept to show the bug; each fix has a regression test):

| Frame | What it showed |
|---|---|
| [x1](x1-before-inside-the-panel.jpg) | Walked into the lever's panel (it had no body below ground): only grey, no E cap. Fixed: `ROOM.panel` stands in the way; the E cap sits on the panel's face near the eye. |
| [x2](x2-before-wheel-kept-unseen.jpg) | The wheel let go at half its turn looked as it did untouched (four spokes turned two whole rounds). Fixed: a handle on the rim and a sweep short of one round. |

## Each step's check (vitest, on dinopark-w1)

`src/core/breach/room.test.ts` (15), `src/core/view/roomView.test.ts` (4), `src/assets/room/standins.test.ts` (1): all pass.

- Step 1, the place: the zone is compact's south-west quarter, its pens one held, one out, one kept; each pen has its hatch, its keeper's gate on its fence and a tunnel to the room; walking straight at each pen from outside its keeper's gate reaches only the out pen's hatch without E; the map rings the room and the town; the lever crosses the room's ring and opens the town's gate, and the night ends there.
- Step 2, the held pen and the ways in: the pair walks its fence (four corners within 1.4 rounds) and minds nobody outside; in by the empty pen, by waiting, by a bullet, each with no hit; not waiting, it bites, and every bite comes at least `TRUCE.warnBeforeAttackSeconds` after its warning.
- Step 3, hatch, wheel, room, lever: E held turns the wheel and it keeps its turn; turned, the lid opens a hand's width, then down; from below E opens it and takes you up; a keeper's gate opens from either side; the room mends a hurt and nothing minds you there; the lever takes E held 3 s; the glass shows whether an animal stands at the hatch; the panel stops you before its face; the E cap shows once at a wheel and once at the lever.
- Step 4, darts: not built.

## What the prototype leaves out of 09's rules

The darts and the rack (rule 5); the flares; the sick animal behind glass; the watched exit (rule 7: nothing waits at a
hatch because it saw you go in); hearing a wheel or a gate (rule 3); the holder's turn and call before it comes (R182's
call; today's warning and tell stand for it); a large animal's held pen (compact's south-west quarter has none); jeeps;
the zone's pen states set while you are below (rule 10); restarting in the last room reached (rule 8: a lost night
starts again at the checkpoint); more than one zone; any sound for the room (the sound lane's cues are not on main yet).

## Three things a cold player will fail to read

1. The keeper's gate ([03](03-keepers-gate.jpg)): a grey door in a grey fence, with no E cap by design. Nothing says it opens, or that this is the way into the pen.
2. The hatch's glass from below ([16](16-glass-from-below.jpg)): white glare from the torch and the shaft. The rule knows whether an animal waits; the frame does not show it.
3. The lever ([11](11-lever-keycap.jpg), [13](13-lever-thrown.jpg)): up close the panel is a grey mass, and the E cap is the only sign that it does anything. The ending card ([20](20-ending.jpg)) then says "You reached the helicopter's pad" after you left by the town's gate.

## Stand-ins still in use

All ten, in `src/assets/room/standins.ts`, named in `src/core/view/roomView.ts`'s `STAND_IN` map (the one place to swap
to art): `standin.room.hatch` (for zone.hatch), `.wicket` (gate.wicket), `.floor` (zone.floor), `.wall` (zone.wall),
`.tunnel` (Astra's room has mouths, no long tunnels), `.cap`, `.ladder` (zone.ladder), `.panel` (zone.panel), `.mast`
(prop.mast), `.glass` (hatchSight's underside variants).

# The land by rule: any park's night has height and cover

(How it was first laid, 2026-12-22. Since 2026-12-28 there are no yards, drains, chutes, slips, hedges or ways across a zone: R452, R263.)

Written 2026-12-22 on `home/land-by-rule` (rulings R255 and R263). Open the night at
`/?park=sprawling&attack=door&way=map&night=one`, also with `park=exposed` or `park=compact`. Open the builder's day on the
same ground by leaving out `attack=door`. The owner: "the world feels flat. Like it's a big plain with a few structures and
shit on top."

One zone laid by hand (`docs/design/round-11/world-land.md`) answered that: three fresh players crouched, hid and chose
their way through it, and none called it flat. This is that zone as a rule. It takes the park as the player left it and
returns the ground, for any park. The hand-laid zone and its `&world=land` are gone; compact is laid by the same rule.

## 1. What a player meets

- **Pens are pits.** A pen's floor lies 2.1, 2.4 or 3.0 m down, by the fence the player bought. On up to two sides guests look
  in from, there is a wall and a drop and no fence. You can jump in there. You cannot climb out: you leave by the keepers'
  gate, by the earth behind the big gate, or where a wall has fallen in.
- **Every zone has a sunk yard** over its keepers' room, 2.4 m down, with a ramp, one or two flights of steps, a shed, a water
  tank, bales and crates. Sunk roads run from it to the pens' gates. Guests' walks go over both on footbridges, so what
  passes overhead is seen from below, and the other way about.
- **Walks run between banks** 2 to 5 m high, with something to get behind every few metres. Trodden tracks go round behind
  the banks and through gaps in them.
- **The river lies in its cut** and is waded, knee deep and slowly. Walks cross it on footbridges.
- **Two small ways into pens in most zones:** a drain, crept through under the wall from a ditch outside, and the flap the feed
  goes in by. An animal that hunts fits in neither.
- **Each zone looks like itself**, in the dark too, by its banks, by what lies about, and by one tall thing by its yard.

## 2. The rule, in order

`landOf(level, park)` in `src/core/land/lay.ts`. It is pure and exact: the same park gives the same land on every machine. It
takes about two thirds of a second on a laptop. Every number is in `src/core/data/land.ts`.

| Step | What it does | File in `src/core/land/place` |
|---|---|---|
| 1. Read | Every cell's use, each pen's gates, hatch and the sides walks run along, each zone's pens, the river, the ridges, what must stay level | `site.ts` |
| 2. Dig | A yard at each zone's mast: the rectangle of up to six free cells that takes in most gates and least walk. A pen that shares its edge shares its floor. Roads from each keepers' gate; a passage half as wide where no road fits; a court with its own steps where neither does. Ramps, steps, the earth behind big gates, fallen walls | `cuts.ts` |
| 3. Walk | Guests' walks along the player's own paths, bent off the grid; footbridges over cuts and river; tracks through leftover ground, joined in rings, with gaps out to the walks | `paths.ts`, `route.ts` |
| 4. Drain | At most one drain and one feed flap a zone, into two different pens | `drains.ts` |
| 5. Heap | What is left between the lines rises as banks, by the distance from the nearest line; the site's own ridges stand as hills; nothing is steeper than a person walks | `ground.ts` |
| 6. Furnish | The zone's tall thing, lamps where the day had them, kiosks and flags, hedges, one barred slip, the feed on its rail | `dress.ts` |
| 7. Plant | Something to get behind every 5 to 7 m along each way, on one side then the other; rock, planting and trunks over banks and in pens | `dress.ts` |
| 8. Cross | Three ways into each zone are found and walked; wherever one goes 4 m with nothing within reach, something is put | `across.ts` |

**The three ways** (`LandZone.ways`): *quick*, by the walks and down the yard's ramp or steps; *hidden*, by tracks, water and
drains, off the walks; *risk*, over a pen's wall and through it. They are not drawn or marked in the game. They are data for
measuring and for the hunters' rounds.

## 3. What each piece is by day

| At night | What the player placed by day |
|---|---|
| A sunk pen, and how deep | The pen, and its fence |
| The side with a drop and no fence | The path he ran along it, or its viewing deck |
| Banks | The earth out of the pens, thrown up where he laid no path |
| Yard, roads, ramps, steps | The keepers' room and each pen's gate |
| Footbridges | His path, where it meets a road, a yard or the river |
| Hedges, beds, seats, kiosks, lamps, flags | What the builder already stands along his paths |
| Drain, feed flap, feed rail, barred slip | How a pen is drained and fed, and how a keepers' road is shut |
| River, hills, trees | The site's, where he left them |

## 4. Six kinds of zone

Each zone gets the kind it has most of beside the park's others, and none is given twice while another is left.

| Kind | What brings it | Its banks | What stands about | Its tall thing |
|---|---|---|---|---|
| Garden | Most paths | Low and smooth | Hedges, flower beds, seats | A whale's ribs over a bed |
| Wood | Trees left standing | Long, uneven | Trunks, brush, trees | A dead tree |
| Quarry | The biggest and deepest pens | Tall, cut in steps | Cut stone, boulders | A leaning pillar of rock |
| Works | Stations and service roads | Straight and even | Crates, bales, skips | A feed hopper on legs |
| Water | River cells | Low | Reeds, boulders | A wind pump |
| Heaps | Ground left empty | Separate cones | Boulders, brush | A digger, its arm up |

## 5. Pieces from `home/world-enclosure`

Taken: the hedge, the barred slip, the feed flap in a fence, the carcasses on their rail, the ribs. Its rules were not taken: it
closes a place in with tall walls, and here height does that. Its slip had a gap a person goes through and a hunter does not;
that is now a property of the collider (`lets: 'person'`), which the walking net and the hunters read.

## 6. Measured

`node tools/night-cover.ts --no-heart --built 40 --islands --ways`. Places every 4 m that a person can get to, a hunter 30 m off
in 16 directions, eyes and heads at their real heights over the ground.

46 nights: the three test parks, three islands and forty parks built by the scripted builders, 147 zones.

| | Flat night | Hand-laid zone | The rule, 46 nights | Mark |
|---|---|---|---|---|
| Hidden in half the directions or more, on your feet | 1% of places | 76% | 92%; the worst night 91% | 80% |
| The same, crouched | 1% | 89% | 98% | 80% |
| Worst zone, on your feet | | | 86%, a quarry | 80% |
| Nights with a hatch, gate, station, radio or the town's gate out of reach | | | 0 | 0 |
| Nights with a square metre or more there is no way back from | | | 0 | 0 |
| Zones with all three ways | | | 147 of 147 | all |
| Quick ways with no stretch over 12 m without cover | | | 133 of 147; the longest 24 m | all |
| Hidden ways, the same | | | 142 of 147; the longest 15 m | all |
| Risk ways, the same | | | 142 of 147; the longest 15 m | all |

The first two columns are one zone of compact, from `docs/design/round-11/world-land.md`.

**Where it falls short.** 24 of the 441 ways still have a stretch of 12 to 24 m with nothing to get behind, 14 of them quick
ways. The longest crosses a yard's floor under a footbridge, where the bridge, the hatch and the gates each keep things away
from themselves; the others were not looked at one by one. A fence, a rail and a barred slip are seen through and do not
count as cover.

**Walked, not only drawn.** Every way of every zone of the three test parks is walked to its end by the night's own feet
(`land.test.ts`).

**Played by scripts to the ending card**, with the hunters and rooms of `home/night-rules` (`tools/play/one-night.ts`): a
first-timer who walks straight at things ended all 12 nights, three each on compact, sprawling, exposed and built parks. One who sneaks
ended 11 of 12 on this branch's last build. The twelfth, built park 1, ran out its 40 minutes: for a quarter of an hour he went to and fro before one pair and would
not pass it. He was not stuck in the ground. No fresh person has played this land yet.

### A frame

Measured with a tool since taken into `tools/look/night-cost.ts` ([`one-night.md`](one-night.md) has the joined night's): the flat night and the land open side by side and drawn in turns, 16 places on the walks of
sprawling and exposed, 640 by 400, the middle time of 15, on a rented machine that draws in software.

| | Flat | Land | |
|---|---|---|---|
| Milliseconds a frame | 77 | 117 | 1.5 times |
| of it the page's own work (a second run, 10 places) | 14 | 19 | |
| Triangles | 24,100 | 27,300 | 1.1 times |

So the triangles are inside what was asked, and the time is not "about today's". The rest is drawing. Hiding the ground, the
planting or the fences one at a time each saved a little and none saved most of it. Three things were tried and kept: ground is made in 24 m
patches and those past the fog are not drawn, level ground is drawn in 2 m squares, and fence tops are drawn by squares of
ground too (they alone were 15,000 triangles a frame). No graphics card has been measured.

## 7. The day

The island shows the same ground by day (R315): in every area the banks stand between what the player placed, marked with lines at
their heights, and a sunk pen has the wall's drop and no fence on the sides guests look in from. The land is laid by the same rule in a
worker, a second or two after what stands last changed, and read as heights every four metres (`src/core/view/dayRelief.ts`); one mesh of 48
thousand triangles in one draw call draws it (`src/game/builder/dayRelief.ts`). While something is in the hand the ground is shown
level, as it will be built on. The first form of this drew the night's own ground by day, the paving, the planting and every wall: 1.2
million triangles, and the pens' own looks were lost under it. It is deleted.

Left out by day, on purpose: the keepers' sunk yards and roads. A lane or a yard in sight costs a pen its star, and the day may not show
one that counts for nothing (R283). The zoo before the move stays level, for no night is played on it.

## 8. Joined with `home/night-rules`

Both branches had solved ground with height. Kept from theirs: sight, feet, the walking net, rounds, rooms, `withOneNight`
and the one switch. Kept from here: the grids (`ground.ts`) and the placer. Deleted here: the hand-laid level
(`landCompact.ts`), its own sight and rounds, its test helpers and `tools/land-nights.ts`. Where compact has its houses, the
land leaves their ground level and brings walks to their doors.

## 9. What was tried and changed

- **Banks alone do not hide you.** As in the hand-laid zone, a thing at hand every few metres does. Step 8 exists because the ways a player really
  takes had bare stretches the general rule missed.
- **A walk's bridge stood over the steps of a keepers' gate's court** (the landing of island 3, the stables of island 14), so the gate could
  not be walked to. Walks keep off a court now; where one still bridges its steps, that pen stands level and the ground is laid again.
- **Wide open pens held players.** A corner with a tree in it, a slope steeper than a step, a court without room for steps. The
  land is searched from the guards' post for places with no way back, and each found was fixed in the rule that made it.
- **Keepers' roads were empty.** Everything meant for them was tried where the wall left it no room. One ran 50 m bare. Then one
  crate too many shut a road, and with it two pens. Both have tests.
- **Big gates over a drop.** The earth behind a gate was left out when the hatch was near. It is steeper there now, and
  narrower.
- **Footbridges held hunters** where they crossed a cut askew or met each other. They begin where both corners stand on the
  bank, and their rails are open at the ends.

## 10. Undo

Leave out `&night=one`: nothing of this shows. `landOf` returning `null` gives the joined night on flat ground. Any piece can
be turned off by its number in `src/core/data/land.ts`; `docs/design/03-rulings-from-the-owner.md`, R263, says which.

## What stops you is what is drawn (2026-12-23, R319)

Each of four fresh players lost 15 to 50 seconds to walls nobody could see. `node tools/play/walls.ts` stands a body a quarter metre apart everywhere a person gets to, over the meshes the night
really draws, and counts where the two disagree: walked through, stopped by nothing, a gap that lets nobody by, a drop with no mark before it. Over twelve grounds it went from 56,846 places to
10,834, and most of what is left is a hand's breadth beside a rock or a log.

- A shape is worked out once for the wall and the picture: rocks, crates, bales, bridges' ends and rails in `src/core/land/bodies.ts` and `ground.ts`; what else stands by its own footprint,
  `src/core/data/footprints.ts`, which `node tools/look/footprints.ts` writes from the art. Change the art, and write it again (`src/game/scene/walls.test.ts` says when).
- An edge no higher than your waist is got up on (`HEIGHTS.clamber`); a higher one is dropped off and not climbed.
- Two things that stop you stand apart by as much as you are wide (`LAND.passes`), or against one another.
- The town's wall (`src/core/breach/townWall.ts`) runs from the ends of its gate round the guests' way in to the site's edge, by night alone, and is on the printed map.

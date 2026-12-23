# The land world: one zone whose ground has height

**Superseded, 2026-12-22.** This zone was laid by hand. The rule that came of it lays any park, this one too, and the hand-laid
zone, its address and its tools are gone: `docs/design/round-13/land-by-rule.md`. Kept for what it found and measured.

Written 2026-12-22 by the builder of `home/world-land`, one of the three worlds of 10 section 3 (R229). Open it at
`/?park=compact&attack=door&way=map&room=1&world=land`. The owner, that day: "the world feels flat. Like it's a big plain
with a few structures and shit on top. my concept was that you're going to be doing a lot of sneaking around, avoiding being
spotted by prowling dinosaurs, until you can find a pen that will let you get into the keeper area".

Every number here that is not measured is this lane's guess, in `src/core/data/land.ts` and `src/core/data/landCompact.ts`.

## 1. The place

From the guard post a footbridge crosses the river. Past it a valley runs south between banks: the guests' walk goes over
the top of it, lit and paved; the gardeners' track winds between the banks; the stream lies in its cut at the west. At the
valley's foot lie three pens, each sunk 2.4 m behind a wall, round a sunk yard with the mast of the keepers' room in it. The
keepers' roads run from the yard to each pen's gate, and the guests' walk crosses one of them by a bridge. The stream goes
under the walk by a culvert and comes out inside the gallimimus's pen. The yard's ramp leads up to the town's gate.

A player goes down to hide and up to see:

| | What it gives | What it costs |
|---|---|---|
| Below: the stream, the yard, the keepers' roads, a sunk pen | nothing on the ground sees in but from the edge; no lamp reaches it | you see its walls and nothing else; you leave it only by a ramp, steps, a gate, or a stream's bank |
| The ground: walks and tracks between banks | the fastest going; something to duck behind every few metres | what walks there meets you |
| Above: the crest of a bank, a footbridge, a lookout at a pen's edge | the zone from over its walls | upright on a crest you are seen half as far again; the lamps stand there |

**The ways in.** Three ways lead from the post to a hatch, and each uses another height. They differ in kind at the pen too:

1. By a keepers' gate, from the yard, which the dilophosaurus's pair walks through. You time it.
2. By the culvert, creeping, into the gallimimus's pen behind the yard's back. The map shows the stream run into the pen.
3. Over a ha-ha. The guests' side of two pens has no fence, only the wall. You can drop into the pen and not climb out of
   it, and the landing is heard. The owner: "If somebody falls in they need to be able to get out." The keepers' gate is how.
4. By the dilophosaurus's own gate, bent open, into the pen its pair comes home to on every round.

**What walks there.** Two pairs, both the park's own: the dilophosaurus of the open pen, and raptors of the open ground beside
the valley. Each walks the same round all night, 120 and 109 seconds long, with four stops to look about, and calls at every
stop. The raptors come up the walk toward you and go back by the track and the stream's bed. The dilophosaurus go through the
yard and their own den, up the ramp, and over the bridge. A pair that has begun to warn you and loses you comes to where it
last had you and looks round there, so you have to be somewhere else. A hatch that comes open and the lever that goes over are
heard: the nearest pair comes to look, so the way you went in is not a quiet way out.

## 2. The smallest honest height

Two layers and the places where one passes over the other (`src/contract/land.ts`):

- **The top.** Guests' ground at 0. Between one way and the next the spoil is thrown up: a bank rises at 32 degrees with the
  distance from the nearest path, pen or clearing, to a crest of 2.8 to 4 m. This one rule makes nearly all the ground of
  the zone out of where the paths and pens are. The stream's bed lies 2.6 m down with sloping banks.
- **The cut.** What a zoo digs, with an upright wall: a pen, the yard, a keepers' road, a ramp, steps.
- **A crossing.** A footbridge over a cut, or a culvert under a path. Feet carry their height, so the same spot can be
  walked over and under.

Both layers are grids of one metre (`src/core/land/ground.ts`). The rules read them and the picture is cut from them, so a
foot stands where the eye says it does.

| Rule | What it does |
|---|---|
| An edge | stops whoever stands more than half a metre below it, and nobody above it: you drop in, and do not climb out |
| A slope | leaves less of the pace going up; grass, mud, water and brush leave less than paving |
| Sight | a line from eye to head, over the ground: a bank, a wall, a rock, a seat, a hut hides what is behind it up to its own top; a crouch brings the eye from 1.65 to 0.95 m |
| Brush | hides whoever is in it from anything more than 3.5 m off |
| A lamp | lights whoever stands within 8.5 m of its foot with nothing between him and its head, so not the bed of a cut beside it |
| A hunter on its round | sees 75 degrees to each side of the way it faces, and all round within 5 m; once it has noticed you, all round |
| A hunter after you | takes an edge in one bound, down or up, and comes up on a footbridge after you; it does not fit in a culvert |
| A drop of more than 1.2 m | is heard as a run's footfall is |

The animals' minds, their warnings and their bites are the night's own. `home/prowl` makes the real prowlers; when it comes,
`src/core/land/rounds.ts` and the first half of `nightEye` go, and the sight over the ground (`src/core/land/sight.ts`) is
what its animals should look with.

## 3. What each piece is by day

| At night | What the player places by day |
|---|---|
| A sunk pen behind a ha-ha, its wall and coping | A pen. The side its guests look in from has the wall alone; the others keep their fence on the wall's top |
| The banks | Nothing: the earth dug out of the pens, thrown up where there is no path |
| The yard, its mast, skips, bales, tank and store | The keepers' room (09: "Zoo control") |
| The keepers' roads, ramp and steps | Come with the room and each pen's gate, as its tunnel does |
| The footbridges | A path over the river; a path over a keepers' road |
| The culvert | A path over a stream |
| The stream | The site's river |
| The walk, its seats, flower beds, lamps, flags, kiosk, tables, signs | Placed today (`prop.*`); the low stone seat is new |
| The rock past the rim, and the fallen rock on the post's other ways | The site: a caldera's |
| Boulders, brush, trees, logs | The planting that comes with ground left between paths |

## 4. What it measured

`node tools/night-cover.ts --world none|land`, the measures `home/world-enclosure` made, so the worlds compare. Places every
3 m on ground a player can reach; a hunter 30 m off in 16 directions.

| | Today's zone | The land | Mark (10 section 6) |
|---|---|---|---|
| Hidden in half the directions or more, on your feet | 1% of places | 76% | 80% |
| The same, crouched | 1% | 89% | 80% |
| Longest stretch with no cover within 3 m, by the guests' walk | 239 m | 18 m, across the yard | 12 m |
| By the track and the west steps | | 13 m | 12 m |
| By the stream and the culvert | | 6 m | 12 m |
| From the hatch to the town's gate | 88 m | 22 m, down the yard to the ramp | 12 m |

The yard is the crossing without cover that 10 asks to be rare and seen to be so. On its own floor a man on his feet is hidden
from half the directions at only 38% of places.

A scripted hand that does not look, walking upright, set out at six moments of the rounds (`node tools/land-nights.ts`):

| Way | Bites, by when it set out (0, 20, 40, 60, 80, 100 s) |
|---|---|
| By the guests' walk, walking | 2, 0, 2, 2, 2, 2 |
| By the guests' walk, running whenever it can | 2, 2, 2, 1, 2, 2 |
| By the track and the west steps | 3, 1, 1, 2, 1, 2 |
| By the stream and the culvert | 0, 0, 1, 1, 1, 0 |

A bite is one on you or one a man of the detail takes for you. So a player who never looks pays nearly two bites a night on the
two ways he can see from the post, a run saves him nothing, and the way that only the map shows is the cheapest. A hand that
waits for the pairs to pass pays none (section 5).

`src/core/land/land.test.ts` holds what the rules promise: edges, crossings, sight, the rounds clear of what stands, each
way walked through, and the night ended at the gate. Searched once on a half-metre grid, a player can reach the gate from
every place he can reach, but for 22 of 147,000 squares, each in the corner of a wall.

**A frame.** On the rented machine, which draws in software, at the game's 320 by 200, eight places, the flat night's zone
against the land:

| | Flat | Land |
|---|---|---|
| Triangles | 17,000 to 29,000 | 66,000 to 96,000 |
| Draw calls | 37 to 109 | 47 to 116 |
| Milliseconds a frame, software | 53 to 100 (one at 149) | 109 to 154 (one at 202) |

So the land takes about 1.6 times as long a frame where the processor draws. No graphics card has been measured.

## 5. Played on the real screen

Two whole nights in step mode on the built page, from the guard post to the ending card, steps kept in
`docs/proof/world-land/`:

- **Sneaking**, 243 steps. Followed the raptors down the track, crouched by the bank while they went round, went over the
  culvert and by the west steps into the empty yard. The hatch brought the dilophosaurus to the pen's gate; the lever brought
  them to the mast. Waited half a minute by the hatch until they had gone. Never bitten, no round fired.
- **Walking straight on** by the guests' walk. The raptors came after him and bit him past the
  kiosk; the dilophosaurus caught him at the bridge, where a man of the detail died for him. Out all the same.

Both hands steer by the page's own record, so they say nothing of whether a person finds the way. That is for the fresh
players.

## 6. What was tried and changed

- **Height alone was not cover.** The first ground, banks and cuts with rock and planting only up on the banks, hid a hunter
  in half the directions from 63% of places on your feet and 76% crouched, and left stretches of 135 m on the walk with nothing to duck behind.
  Banks break sight at 30 m; at 18 m, on the path, a person needs a thing at hand. Something to get behind every 6 m along
  every way, its long side across the way as a planter narrows a path, brought the longest down to 18 m.
- **Black pits.** From the edge of a sunk pen its floor printed solid black. The night's low mist now lies at the height of
  your feet and fills every cut below you, so a pit is a pool of mist with shapes in it. The sky's light is a little
  stronger, so a slope shows which way it faces.
- **A flat yard and flat pens** read as the old plain, 2.4 m lower. The yard got heaps, skips and a tank; the pens' floors
  swell by up to 1.25 m and have a hill or two.
- **A map of the whole park** could not show a footbridge. The held sheet now shows the zone, with its walks, tracks, stream,
  walls and bridges drawn over the builder's picture.
- **The pairs slid and chewed.** The prototype's held pair is drawn eating, and heard eating, as it walks its fence. On the
  land a pair on its feet walks, is heard on its feet, and stands listening at a stop.
- **A station hid a 24 m square.** By the flat night's rule nothing sees you anywhere in a station's cell. Here it is the hut
  and its porch.

## 7. Every zone of every park

What is general now: the ground's rule (banks from ways and pits), the walls, water, bridges, culverts, steps, planting and
what stands beside a way, the walk, the sight, the picture and the sheet. What was written by hand for this zone: 22 ways as
lines of points, the yard's box, the rim, 54 of the 698 rocks, clumps and seats, 20 pieces of the park's own, two rounds. To lay it from what the player placed:

1. **Ways from the park's own cells.** The walk's cells joined into lines and bent a few metres off the grid; the river's
   cells into a stream. A view platform lifts the walk to a lookout. A path over water is a footbridge, or a culvert where the
   path is wide.
2. **Pits from the pens.** Each pen sunk; the sides with a walk within a cell get a ha-ha; the tier sets the depth (a wire
   pen 1.6 m, a moat 3.2 m with water in it). An animal too big for a cut (the diplodocus here) stands level.
3. **The yard and the keepers' roads.** The yard is the open ground round the mast `roomLevelOf` already finds; a road is
   the shortest way from it to each keeper's gate on open cells; where it meets a walk, a bridge. A stream that passes within
   a cell of a pen goes through it by a culvert: that is the zone's quiet way in, and where there is no stream a zone needs
   another (a feed chute, a drain).
4. **Tracks through what is left.** Ground wider than about 24 m between two ways gets a track down its middle and a gap
   through each bank every 30 m or so.
5. **Rounds** from the loops those lines make, each through the yard. This is `home/prowl`'s.
6. **No rim.** With every zone laid, rock stands only at the site's edge; between zones lies planted bank with a walk or two.
7. **A check at the cut**, as `withBodies` has: every hatch reached, no place a player cannot leave, no crossing over 12 m
   bare; a way that fails is given another gap or another stand.
8. **By day.** The builder has to show the banks and the cuts as the player builds, or the night is a surprise about his own
   park. The day's assets stand at height 0; they need the same lift the night's got (`src/core/view/landView.ts`).
9. **What still thinks the ground is flat**: the scene of the guard who saves you, flares, the big one when it is called, the
   scripted players of the tools.

The order I would build it in: 1 and 2 with today's three test parks behind the switch, then 3 with the rooms' lane, then 7,
then 4, then the day's picture. The first three make a zone playable.

## 8. Decided here, for the session to keep or undo

No ruling numbers were given to this branch, so these are not in 03. All show only behind the switch.

| | Undo |
|---|---|
| On the land a hunter that has not noticed you sees ahead of it and not behind | `LAND.view.half` 180 |
| Walking away from a pair on its round, in its sight, does not settle it, and it rises and turns a third sooner than one at its food | `prowls` in `sightClocks`, `LAND.view.rate` 1 |
| A pair that loses you searches where it last had you | the block after `inHeldPen` in `attend` |
| E shows at a keepers' gate until the first has swung | `roomKeycaps` |
| A pair hears a hatch come open and the lever go over, and comes | `LAND.clank` 0 and 0 |
| Nothing is sent to look for a quiet player (R215), since two pairs walk the zone all night | the line in `src/core/acts/breach.ts` |
| A station is a refuge within 5.5 m of its middle, not in its whole cell | `LAND.stationMetres` 17 |
| The gallimimus stays in its sunk pen and bolts at 13 m, not 48 | `LAND.flockMetres` |
| The SENSOR signs and jobs' boxes inside the zone are gone (R228) | `withLand` |
| The held map shows the zone and not the whole park | `sheet` in `landCompact.ts` |
| The hatch, the keepers' gate and the mast are drawn in the rooms' accepted art | `ART` in `landView.ts` |

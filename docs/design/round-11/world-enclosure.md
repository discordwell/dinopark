# The night's world, way B: enclosure

Written 2026-12-22 by the builder of branch `home/world-enclosure`, for the choice in `docs/design/10-release-quality.md`
section 3 (R229). One zone of compact, from the guard post to the town's gate, built as the back of a real zoo: level
ground, cut up. Play it at `/?park=compact&attack=door&way=map&room=1&world=enclosure`. Everything marked [mine] is this
builder's guess and reversible.

## 1. What a player meets

A zoo in a wheel. Three pens back onto a keepers' yard in the middle, where zoo control stands over its room with the mast
through its roof. The public walk goes round the outside, past the pens' glass fronts. Between the two run the staff side's
boards, with a gate here and there and, beside the gates, the keepers' slips: posts a person walks between and a hunter
cannot. White lamps on posts are the public side; amber lamps over doors are the staff side, and one burns by every pen's
keeper's gate, so what the ring on the map is for is seen from inside it.

- **The post's court and the bridge.** One way on: a service bridge with panelled sides. At its foot a low wall to watch
  from, a food stall with its bulb still on, the diplodocus's glass, and the ribs of the garden's arch against the mist.
- **The gardens.** A walk round a rock mound, beds and bamboo either side, a play egg a person can sit in. Two raptors go
  round the mound in a minute and a half. By the depot's shut gate a slip leads to the staff side, where they cannot follow.
- **The keepers' alley and lane.** Long, dark and safe from the prowlers; sheds, skips, straw, a cart; it comes out behind
  the pens.
- **The zone.** The north walk and the promenade, broken by hedges from either side so that no walk is seen along; the bay
  before pen 18, whose glass its pair broke out through; the yard, where that pair (dilophosaurus, who look down over a low
  wall) go from the gate behind zoo control to the hunters' feed on its rail and back.
- **The way out.** The lever opens the town's gate, loudly, and the promenade's raptors go to it. The last hundred metres are
  past them.

**Four ways into a pen, differing in kind.** Over the broken glass of pen 18's front (open, lit, and heard 26 m off unless
you crouch). Through a keeper's gate (pen 2's behind zoo control, pen 18's in a porch only a person can enter). Under the
flap of pen 2's feed chute from the keepers' lane, crouched. Into pen 6 while its pair is on the far side of its round.

**What it teaches with, since nothing is written on the screen:** blood. Somebody was dragged through the first slip, the
porch's posts and the feed chute; each is a way a person gets through.

## 2. The rules it needed

All under `BreachLevel.world`, laid by `withWorld` (`src/core/breach/world.ts`) from a plan in metres
(`src/core/data/enclosure.ts`); without the switch every night is as it was.

| Rule | How it works |
|---|---|
| Seeing over | A thing has a height. An animal's eye (a raptor's 1.3 m, a dilophosaurus's 2.4 m) sees you unless the line from it to the top of you passes under something: a parapet hides you crouched behind it, not standing, and not crouched ten metres back |
| Leaves | A bed hides who crouches in it and a bamboo stand anyone, once 1.2 m of leaves stand between; from an animal within 2.5 m, nothing |
| Light | You are lit in a burning lamp's own pool with nothing between. The rule before it lit a whole 24 m cell, whether its lamp burned or not |
| Crouching | The eye goes down to 0.95 m, in a fifth of a second. Until now crouching did not lower the eye on any night |
| Slips and chutes | A body can stop animals only, or only who is upright |
| Rounds | A pair walks its stops at 1.9 m/s, stands and calls at some, and is heard on its feet to 40 m. Seeing you and losing you, it goes to where it last had you and looks there for nine seconds. Of a pair that has found you, one strikes and stays the one who does |
| Bars | No bite lands through a gate, posts or glass |
| Glass underfoot | A walked step on it wakes what is within 26 m; a crouched one does not |

`home/prowl` makes the real prowlers. The rounds here are data (`WorldRound`): a list of stops with seconds and facings, and a
second list for after the lever. They should be walked by its animals; `prowling` in `step.ts` then goes.

## 3. The pieces, and what brings each by day

Thirty-five pieces, drawn in the game's own kit (`src/assets/enclosure/`). By day each is one of six things to place; most
come with something the builder already has.

| At night | By day |
|---|---|
| Rockwork walls, boulders | A pen's back wall: the pen's wall kind, and the back of every pen that touches another |
| Glass fronts, the low wall before them, the shade sail, the plate, benches, bins | A viewing place |
| Boards, staff gates, slips, feed chutes, sheds, skips, sacks, straw, cart, tank, the feed rail, amber lamps | A keepers' yard and the keeper lanes, which the zoo already has |
| Hedges, beds, bamboo, palms, shade trees, logs | A planting tool, drawn along a path or over an area |
| The rib arch, the play egg, stalls, barrows, white lamps | Garden pieces and stalls, set beside a path |
| Zoo control and its mast; the bridge | The zone's own building; a path or lane carried over water |
| Broken glass, blood, prints, puddles | Nothing: the night and the rain |

## 4. What it measured

`node tools/night-cover.ts --world none|enclosure`: standing places every 3 m from the guard post to the town's gate, a
hunter 30 m off in 16 directions, by the rules' own sight.

| | Today's zone | Enclosure | Mark (10) |
|---|---|---|---|
| Places where it is hidden in half the directions or more, on your feet | 1% | 86% | 80% |
| The same, crouched | 1% | 93% | |
| Directions it is hidden in, on average | 5% | 73% | |
| Longest stretch with no cover within 3 m, post to pen 2 | 239 m | 16 m | 12 m |
| The same, pen 2 to the town's gate | 88 m | 11 m | 12 m |

The 16 m is in the gardens' east walk, on the raptors' own line.

`node tools/world-walk.ts`: three hands that play the rules without the screen, post to ending card.

| Way | Time | Crouched | Noticed | Bitten |
|---|---|---|---|---|
| Straight down the public walk, upright, never looking | 3 min 39 s | 0% | four times; hunted three | twice |
| Staff side, by the feed chute | 4 min 46 s | 45% | never | never |
| Public side, leaf to leaf, over the glass | 6 min 10 s | 77% | never | never |

On the real screen, in step mode, post to ending card, by the builder (`docs/proof/world-enclosure`, the steps and frames):
sneaking the public side, 7 min 31 s, bitten twice (once through a shut gate, which was a fault and is mended; once waiting in
a lamp's light); upright and straight, 3 min 48 s, bitten twice; by the staff side and the feed chute, 4 min 21 s, seen once
through a gate and never bitten. The sneaking night is from before the last two changes to the rules, the other two after.

**What a frame costs.** Eight views, both grounds in one job on a machine with no graphics card, each frame timed until it was
drawn, two passes each (`node tools/world-shots.ts`):

| | Today's zone | Enclosure |
|---|---|---|
| Draws | 29 to 125 | 57 to 167 |
| Triangles | 17,000 to 32,000 | 67,000 to 133,000 |
| A frame, drawn by the processor alone | 249 ms | 448 ms |

So 1.8 times today's frame where there is no graphics card. It has not been timed on a person's machine; the counts are small
for one (the night prints at 320 by 200), and every piece is drawn in instances by 48 m squares. A park where every zone is
built so costs no more a frame than one zone: the fog ends at 34 m and squares past it are not drawn. The level's memory grows
by about 500 pieces and as many bodies a zone.

## 5. What was tried and dropped

- **Crouching with the eye left at standing height**, as every night has it: a low wall hid you by the rules and not by the
  picture. Dropped at once.
- **A lamp at the gardens' arch**, where a player stops to watch: the watcher was the lit one, seen from 28 m. It stands on
  the other side now. The place to watch from must be dark.
- **Solid blobs for bushes.** Up close they were gems. Beds are ferns and broad leaves that fold aside round you.
- **The held pair's round at fifty seconds**: on a 72 m pen that is a run. They walk the half their glass and gate look on.
- **The straight views.** Each long walk began as a clear line of 60 to 140 m; hedges from alternate sides that overlap in
  the middle took them down to 15 to 25 m and give a corner to listen at every ten seconds.

## 6. What it would take for every zone of every park

The plan here is drawn by hand for one zone. It is made of a small set of moves, and each reads something the player has
already placed. In this order:

1. **Back every pen.** A pen's sides are sorted by what they touch: a public path, a keeper lane, another pen, nothing. A
   side on a path gets glass in its middle third and rock beside it; on a lane, boards with a gate and a slip; on another
   pen or nothing, rock. A pen with a feed shed gets a chute. This alone gives a zone its shape, and needs no new tool.
2. **Break the walks.** Along each path longer than 24 m, a hedge or a stall from alternate sides every 12 to 16 m,
   overlapping in the middle and leaving 7 m to go round. Where the player planted something, it stands instead.
3. **Fill the lanes.** A keepers' yard's own things (skip, straw, sacks, cart, tank, shed), one every 8 m, tall and low by
   turns, off the middle of the lane.
4. **Light by side.** A white lamp where a path bends or meets another, an amber one at each keeper's gate, chute and
   shed. No lamp within 10 m of a place with a view into the zone.
5. **Send the rounds.** One round a side: the public walk's loop, the yard's loop, the loop of whatever garden lies before
   the zone, 60 to 120 seconds each, a stop at each keeper's gate and each broken front.
6. **Measure and mend.** `night-cover` says where a stretch is over 12 m; the pass puts the nearest fitting piece there and
   measures again. It takes 2 seconds a zone, so it can run when the park is built, not at night.

The builder needs three new things: a wall kind for a pen's sides, a planting tool, and viewing places as a piece. Hedges
and beds must be worth placing by day (screening a yard raises a path's rating; beds slow guests and sell more), or nobody
will plant them and the night will be bare; what the player leaves out, the pass supplies as a park's contractor would.

**The size of it.** Steps 1, 3, 4, 5 and 6 are rules over what the park already records (pens, paths, lanes, yards, sheds),
and one file: `roundsOf`, `runBody`, `propBodies` and the pieces stay as they are, and `ENCLOSURE` becomes what the pass
returns. Step 2 and the planting tool touch the day's builder and want their own round.

**Where it is weak.** It has one height: nothing is ever above or below you but the diplodocus. The yard and the lane are the
plainest ground in it. It would take a dry moat behind a glass front, or a viewing deck over the yard, from the other two
ways without strain: heights already count in the sight rule.

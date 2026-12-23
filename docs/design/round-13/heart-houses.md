# The hearts by night: houses one goes through, under and over (`&night=one` on an area)

Written 2026-12-22 by the hearts lane, for `10-release-quality.md` sections 3 and 7 and R255. The owner's words it answers to: "the
world feels flat ... my concept was that you're going to be doing a lot of sneaking around"; "the precon zone + built zoo per area is
intended to inentivize the player to build their own future levels"; "until you can find a pen that will let you get into the keeper
area". Rulings R279 and R280.

`?areas=1&seed=5&days=16&cut=stables&way=map&night=one` (`cut=landing`, `safari`, `aviary`, `hatchery`; `&attack=door` skips the opening). Without
`&night=one` nothing changes; without `?areas=1` no area exists.

## 1. What it is

An island area's ready-built middle stood in the night as solid blocks. Now every piece the player saw by day is a house on the same
cells, the same way round, with its front where it was: rooms, stairs, lofts, crawl spaces. The land by rule comes up to it on every
side (R263), and one system of heights carries both (`src/core/ground`).

| Heart | Known in the dark by | What nobody forgets | Ways through that differ |
|---|---|---|---|
| **The stables** (`stables.ts`) | Two long roofs with a running lizard on each vane, and an arch with a horned skull at each end of the yard's rail | One of the player's own animals, brought in for the night, asleep behind the last half door of the second barn. It is heard from the far end of the aisle. The hatch is in the straw beside it | The aisle, quick, seen down its whole length. The stalls, one into the next by holes kicked low in their boards: slow, and no hunter fits. The two lofts and the hay bridge between them, over everything, where one pair goes too. The yard, along the trough and the bales |
| **The landing** (`landing.ts`) | Three rows of dead windows with a tower over them; a wing and a tail against the sky | The lift. Its doors shut on a suitcase, open, and shut again, all night; each time its light goes across the lobby and comes back | The lobby and the great stair. The baggage hall, in by the flap the cases still come through on their belt. The corridor upstairs, doors open here and there on both sides. The balconies past the bedrooms. Room to room by the walls that are down. The plane, in by its ramp and out over its wing's steps |
| **The open range** (`safari.ts`) | One steep black roof with horns on it; a jeep's lamps, still on, straight down the yard | The passage of heads: both walls, at the height of your own face, eyes of glass, and one lamp that burns two seconds in nine. A pair walks that passage | The front steps and the hall, lit by what is left of the fire. Under the whole house on hands and knees, between its piers. The gallery and the terrace over it. Past the yard, through the jeep's light or round behind the shed. The gun room, whose shutter stands a crawl high: from inside, what goes by is seen from the claws to the knee |
| **The cliffs** (`cliffs.ts`) | Four and more white masts over everything, each on its rock | What hangs on the gorge's wall, halfway down the keepers' boards. It looks like folded sacking until you are close; then it turns its head | The gorge is dug 5.4 m down and gone through from end to end. The keepers' boards: slow, and they ring. The slide of earth at each end, by which the hunters come and go. The crack in the south wall, which no hunter fits. The bridge over it all, quick and seen from everywhere. Over the edge, and heard. On its floor: from rock to rock, or on hands and knees under what fell of the net |
| **The hatchery** (`hatchery.ts`) | The chick on the silo, crest and bill against the sky, looking down into the yard | The sleeping hut in the yard. One crawls in to hide, and it is not empty. What is in it is small, and looks at you | A nest house's aisle, from nest to nest under lamps that still burn. Under its boards, end to end, where no hunter fits. The gutter along the opening in its roof, over everything. The hall between its tables of eggs, lit as a shop window, or behind its wall of drawers. The yard, from log to log. The silo, in by its chute or its ladder |

The rocks, masts and lookouts of the cliffs are the player's own, so each is a small place by itself. A rock is crept through. A mast
has the net hanging from its rock's shoulders, with a dark lane behind it. A lookout is a deck over a floor of legs, with a stair at its back and a gap in its
rail to drop from. The net itself stands nowhere; what is left of it lies in folds or hangs in the gorge, by the masts and by the lookouts.

A resort the player built is the hotel (the same rooms, one pair in its corridor, no hatch), so the ground he chose for a view is a
house he has to get through.

## 2. The keepers' room under it

The heart has the night's first zone. Its mast stands in the yard, the jeep yard or before the hotel, its room under that. Hatches:

- **One in the heart itself**, in a place an animal was kept (`HeartStall`): the big stall; the cage in the baggage hall, two hunters
  asleep in it; the lodge's cold room, dug down to the ground, two hunters at what hangs there; the first bay of the second nest house, one of the
  player's own animals asleep by a nest; the barred place at the foot of the gorge, two hunters at a wing, under the only light down there. It is a pen by the pens' own rules (R235):
  a half door worked by E from either side, a sleeper that stirs before it wakes, a wheel turned crouched and quiet.
- **Up to three in the player's pens nearest the mast** (`HEART_ZONE`), each with its gate toward the heart, a court or a drain, by the
  land's rules.

The stall's animal is the nearest large plant-eater the player raised (a stegosaurus or a triceratops), in its own coat; its pen stands
empty that night and is no way in. Woken, it kicks its boards: that is heard as far as a shot, and hunters come to look. Where the
area has none, the stall is shut and empty. A pair of hunters woken in a stall walks round in it; the gorge's keeps to its own side of the crates, so
the lane from the half door to the hatch stays yours if you stay low.

## 3. Who walks it

The area's own pairs by home/prowl's mind, none added: On seed 2 the landing has eight and a pair asleep, the stables six, the open range six and a pair that
feeds; a lap takes 61 to 134 seconds.. A round laid in the open for what is too big for a door is walked
by any pair where nothing larger lives. What is too large for the doors stays out (the big one, the plant-eaters): the heart's
ground is shut to their walking grid, and they are heard beyond it.

## 4. Light

Nothing here needs a bright room. A heart has a few lamps, each at a place that means something: a door, the end of the aisle, the
fire. Two new things, both in the rules and in the picture, so what lights you is what you see:

- **A lamp that comes and goes** (`Beat`): the lift, the passage, one tube of the corridor. It is on for the first so many seconds of
  every so many, by the night's clock. You cross in the dark part; the shortest dark part is 5.4 seconds, so nothing is a test of reaction.
- **A beam**: the jeep's lamps, and the ground they light for 20 m.

And two in the picture alone:

- **Outlines.** A house past the fog is where the lit air stops (`built.far`, `tile.skyline`): its walls round their doors and windows,
  its roof, what stands on it, out to 215 m. Before, everything past 26 to 34 m became the colour of the sky, so no heart had a shape.
- **Under a roof the fog goes black**, not into the lit air: a long room ended in what looked like open sky.

## 5. What a new heart costs

A heart is one file beside `stables.ts` (`src/core/data/houses/hearts`), added to `index.ts`. For each piece, in its own frame (metres
from the corner of its cells, its front at +z):

1. a **plan**: walls with openings, floors with holes, stairs, blocks, props. One table is both what stops you and what is drawn. The
   helpers are in `build.ts`: `wx`, `wz` (openings told by their own place), `crawl`, `half`, `high`, `holed`, `hay`, `cloth`;
2. its **doors**, where the land's walks come to it;
3. its **rounds** as stops. The night joins them over the walking net and throws if a pair cannot walk one;
4. a **stall** and the **mast**, once in a heart; feeds, cartridges, moving things if wanted;
5. **pits**, where its ground goes down (`HeartPit`): a floor's depth, and the slopes of earth one walks in by. The land digs them with its own
   cuts, and everything a plan stands in one is told by heights below 0. Over 4.6 m no hunter takes the edge in a bound, so they come by the slopes.

Those here are 139 to 195 lines each, plans and nights together. The last two, the cliffs and the hatchery, cost 301 lines between them,
and 300 more for eleven props, five dressings and the net, most of them the day's own drawings at a person's size (`src/assets/looks/brochure/built/places.ts`). What is general was made once: the skins and props (`src/look/built`),
the zone, the stall, the beat and the beam, the outlines. So the next heart costs a file of about 180 lines, whatever props it wants
that are not there yet (a prop is ten to thirty lines in `props.ts` and its solid one line in `houses/props.ts`), and an afternoon of
walking it. The checks that say it can be walked are there: `hearts.test.ts` (nobody stuck, everything reached, ground only a person
fits, rounds that can be walked, rounds of the revolver that can be reached), `tools/look/night-places.ts` for its pictures,
`tools/play/night.ts` for its night and `tools/night-cover.ts` for its cover. Things worth knowing before starting:

- A fit is a radius and a height: a person crouched 1.15 m, a raptor 1.55, a dilophosaurus 2.9. An opening 1.3 m high is yours alone.
- Cover from a hunter's eye is 1.15 to 1.35 m high. Leave room behind it for 0.7 m of you.
- Only a slab with `walk` and a stair are floors; the top of a box is not.
- A room wants something to stand behind just inside its door: a gate's latch is heard 18 m off, and what is in there looks up.

## 6. What was measured

Seeds 1 to 3 (the rules' own nets) and 1 to 6 (scripted nights), thirty months, on 2026-12-22:

| | landing | stables | open range |
|---|---|---|---|
| Places in the heart a person is stuck in, or that cannot be reached | none | none | none |
| Ground only a crouching person goes over | 890 to 960 m² | 650 to 1050 m² | 2890 m² |
| Hidden from a hunter 30 m off in half the directions, on your feet (crouched), its ground | 49% (61%) | 58% (74%) | 72% (90%) |
| The same, its floors | 100% | 100% | 96% (100%) |
| A scripted sneaker's night, median | 18.9 min, 2.0 hurts | 20.8 min, 3.3 hurts | 6.6 min, none |
| A scripted first-timer's | 17.6 min, 2.7 hurts | 18.2 min, 5.5 hurts | 5.3 min, 0.5 hurts |
| Got out, of 12 nights | 12 | 12 | 12 |
| Attacks without a growl first | 0 | 0 | 0 |
| Drawn in a frame inside it, all told | 41 to 82 calls, 111 to 217 thousand triangles | 27 to 63 calls, 65 to 134 thousand | 41 to 81 calls, 48 to 101 thousand |

The cliffs and the hatchery, measured on 2026-12-23 islands of a scripted player on day 16:

| | cliffs | hatchery |
|---|---|---|
| Places in the heart a person is stuck in, or that cannot be reached (nine islands) | none | none |
| Ground only a crouching person goes over | 1790 to 2040 m² | 11380 to 11820 m², most of it under the nest houses |
| Hidden from a hunter 30 m off in half the directions, on your feet (crouched), its ground (seed 5) | 85% (96%) | 73% (82%) |
| The same, its floors | 99% (99%) | 98% (100%) |
| A scripted sneaker's night, median (seeds 1 to 6) | 10.7 min, 0.8 hurts | 18.0 min, 0.8 hurts |
| A scripted first-timer's | 9.4 min, 2.5 hurts | 16.1 min, 2.8 hurts |
| Got out, of 12 nights | 12 | 12 |
| Attacks without a growl first | 0 | 0 |
| Drawn in a frame inside it, all told | 42 to 57 calls, 98 to 123 thousand triangles | 34 to 41 calls, 90 to 222 thousand |

The stables' hurts come on the way to it and from it: of ten in three nights followed step by step, none was inside the heart
(thirteen to eighteen pairs are out over the whole area by then). A
house of a heart is one draw call and 20 to 92 thousand triangles (the hotel is the heaviest, the barns 63 and 66); its outline past
the fog is one more call and at most 5 thousand. Those are counts; no frame was timed on a player's machine.

## 7. Played on the real screen

By hand, step by step, sneaking, on the page itself in the night's own look (`home/heart-houses-face`, seed 2, thirty months):

- **The stables**, from the guard's post to the all-clear in 4 minutes 50, not touched. In by the blue arch, a wait behind bales while a pair crossed
  the yard 13 to 20 m off, round by the treat store, in by the second barn's end door. Something big breathing from there on, louder at
  each stall. The half door; round the sleeper; the wheel crouched, eight seconds with it nine metres behind. Wound the siren with
  a pair running up and over the roof. Out by a pen across the site, seen on a crest upright, chased to the town's gate, hurt once.
- **The landing**, 4 minutes 40 to its all-clear, not touched. Behind a planter while the pool's pair went by at 13 m, in under the flap
  beside the belt. The cage's latch brought the pair upstairs to stand on the floor straight over the cage and sniff, then down the stair
  and to the bars, 3 m off, while the wheel turned.
- **The open range**, 3 minutes 10 to its all-clear, hurt once in the cold room. Under the house on hands and knees with a pair walking overhead.

And on 2026-12-23, seed 5, day 16, after the two were joined to the one game:

- **The cliffs**, 4 minutes 5 from the guard's post to its all-clear, hurt twice on the way to it and not in it: by a stegosaurus that was out, and by
  a pair met on the gorge's rim. Down the keepers' boards crouched, past what hangs there; the light at their foot seen from the top. The half door; behind the
  crates with the pair eating six metres off; the wheel.
- **The hatchery**, 7 minutes 40, hurt twice: on the way, and before the hall by the pair that walks it. In the yard a pair of dilophosaurs saw me at 7 m. I got into
  the hut on hands and knees; they stood over it, sniffed round it and went, for a minute, with the small one looking at me. Then the second nest house: the mother's breath from outside its wall,
  and round behind her to the hatch.

What the first three changed: E at the cage's wheel opened its gate instead (both were in reach; the hand now goes to the nearer, with a test); the
belt did not go through its own flap with a person on it; the cold room had nothing to hide behind inside its door, and now has
butcher's blocks from the door to the hatch; the failing lamp's glass shone while it lit nothing (with a test).

## 8. What is not done

- **The gorge is 5.4 m deep and not 27**, and its walls are the land's coursed stone, as a sunk pen's are.
- **The flyers do not fly at night**, and the net is not whole: the circling and crying of [heart-cliffs.md](heart-cliffs.md) section 6 is not made. What hangs asleep only looks.
- **The small one in the hut is the same on every island**: it has neither the name nor the two colours of one the player raised, it makes no sound, and nothing comes for it.
- **The silo's chute does not run**, and no egg rocks.
- **A big hunter's head shows through the hut's wall** when it stands close over it: animals are kept off walls by their feet.
- **The land by rule can cut a road across the head of another's steps** (hatchery, seed 7, west of the yard): one steps down off them into the road, which the scripted
  players will not do, so that night they stand there till it ends.
- **The open range's night is short** (five minutes for the scripted players): a player who raises herds on open ground has few pens, so
  its night has the heart's zone and no other. The land by rule could lay a zone round a range's own gate.
- **Cover on the open ground of a heart** is under the mark of 10 section 6 (four places in five) and near that of compact's houses. Its floors
  are over it.
- **The sounds** of the lift, the belt and the chain are made as the others are, by the page, and nobody has judged them by ear.
- **What a drained pen's ditch does at its corner**: on compact, with a ditch where it has none today, a body walking by the net stood still in
  the corner of the stone mouth (281.3, 151.6). It is the land's, and a player walks out of it.

## 9. Where it meets the others

- **home/night-face**: `home/heart-houses-face` is this branch with that one joined, so the hearts could be judged in the night's own
  look; every conflict is resolved there. It also has what only the two together need: the printed map draws the heart's pieces and
  no lanes across their ground (`src/core/paper/survey.ts`), and `HousesLevel.cartridges` are the places in the hearts where the
  revolver's rounds may lie. Its last commit adds an op to `tools/proof/hand.ts` for the builder alone: leave that one out.
- **The cliffs, the hatchery**: `hearts/cliffs.ts` and `hearts/hatchery.ts`. A piece with no night of its own stands as a solid block, as before.
- **home/night-rules**: small changes in `zones.ts` (the heart's zone), `roomPlace.ts` (`penGround`), `prowlRounds.ts`, `ways.ts` (a person
  does not drop through a floor something stands on).

## 10. Undo

`heartOfPieces` in `src/core/breach/houses.ts` returning null: the pieces stand as solid blocks and the zones are laid by rule. Leave out
one heart by taking its nights from `hearts/index.ts`.

# The hearts by night: houses one goes through, under and over (`&night=one` on an area)

Written 2026-12-22 by the hearts lane, for `10-release-quality.md` sections 3 and 7 and R255. The owner's words it answers to: "the
world feels flat ... my concept was that you're going to be doing a lot of sneaking around"; "the precon zone + built zoo per area is
intended to inentivize the player to build their own future levels"; "until you can find a pen that will let you get into the keeper
area". Rulings R279 and R280.

`?areas=1&seed=2&months=30&cut=stables&way=map&night=one` (`cut=landing`, `cut=safari`; `&attack=door` skips the opening). Without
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

A resort the player built is the hotel (the same rooms, one pair in its corridor, no hatch), so the ground he chose for a view is a
house he has to get through.

## 2. The keepers' room under it

The heart has the night's first zone. Its mast stands in the yard, the jeep yard or before the hotel, its room under that. Hatches:

- **One in the heart itself**, in a place an animal was kept (`HeartStall`): the big stall; the cage in the baggage hall, two hunters
  asleep in it; the lodge's cold room, dug down to the ground, two hunters at what hangs there. It is a pen by the pens' own rules (R235):
  a half door worked by E from either side, a sleeper that stirs before it wakes, a wheel turned crouched and quiet.
- **Up to three in the player's pens nearest the mast** (`HEART_ZONE`), each with its gate toward the heart, a court or a drain, by the
  land's rules.

The stall's animal is the nearest large plant-eater the player raised (a stegosaurus or a triceratops), in its own coat; its pen stands
empty that night and is no way in. Woken, it kicks its boards: that is heard as far as a shot, and hunters come to look. Where the
area has none, the stall is shut and empty.

## 3. Who walks it

The area's own pairs by home/prowl's mind, none added: ROUNDS_HERE. A round laid in the open for what is too big for a door is walked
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
4. a **stall** and the **mast**, once in a heart; feeds, cartridges, moving things if wanted.

COST_HERE

## 6. What was measured

MEASURED_HERE

## 7. Played on the real screen

PLAYED_HERE

## 8. What is not done

NOTDONE_HERE

## 9. Where it meets the others

- **home/night-face**: `home/heart-houses-face` is this branch with that one joined, so the hearts could be judged in the night's own
  look; every conflict is resolved there. It also has what only the two together need: the printed map draws the heart's pieces and
  no lanes across their ground (`src/core/paper/survey.ts`), and `HousesLevel.cartridges` are the places in the hearts where the
  revolver's rounds may lie. Its last commit adds an op to `tools/proof/hand.ts` for the builder alone: leave that one out.
- **home/heart-cliffs, home/heart-hatchery**: add a file to `hearts/`; `PieceKind`'s new names are the keys. A piece with no night of its
  own stands as a solid block, as before.
- **home/night-rules**: small changes in `zones.ts` (the heart's zone), `roomPlace.ts` (`penGround`), `prowlRounds.ts`, `ways.ts` (a person
  does not drop through a floor something stands on).

## 10. Undo

`heartOfPieces` in `src/core/breach/houses.ts` returning null: the pieces stand as solid blocks and the zones are laid by rule. Leave out
one heart by taking its nights from `hearts/index.ts`.

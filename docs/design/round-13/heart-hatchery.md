# The hatchery

Written 2026-12-22 by the hatchery's lane, for `docs/design/round-12/areas.md` section 3, which had this heart on paper. The
owner's words it answers to: "You may find yourself wanting to start a breeding operation", and "the precon zone + built zoo per
area is intended to inentivize the player to build their own future levels". Rulings R277 and R278. It is behind `?areas=1`;
`?areas=1&seed=2&months=20` opens an island where a scripted player has one. (measured) is from the tools named; (guess) is a
guess.

## 1. The heart

| Piece | Squares | Stands | Floors | High | Inside |
|---|---|---|---|---|---|
| Three long houses of nests | 6 by 2 each | rooms | 1 | 22 m | nests in a row down one aisle, a lamp over each, the roof open along its length |
| The incubator hall | 3 by 3 | rooms | 1 | 24 m | six tables of eggs under lamps, a wall of drawers, a sink, a glass front |
| The nursery yard | 5 by 4 | a rail | 0 | 3 m | a track, a pond a hand deep, a sleeping hut, a ball, a row of bowls |
| The feed silo | 2 by 2 | solid | 3 | 46 m | feed to the roof, a ladder outside, a chute at the foot, a chick's head on top |
| The keepers' yard, one stegosaurus | as in any area | | | | |

The yard is in the middle with the guests' walk round its rail, and the three houses run out from it like the arms of a wheel.
Each is a wall no animal sees through. So the ground is not a field with a building in it but four rooms with no doors, and
what the player puts in each is the game.

## 2. The question: who can see whom

One rule, used three ways. An animal sees seven squares from its pen, over grass, water, fences, paths and other pens. A house,
a wood no fence stands round and a ridge stop it, and so does any building the player puts up (`src/core/areas/sight.ts`).

- **Two of a kind that see each other pair,** and once keepers feed them both they lay an egg a season.
- **No mother sits where a hunter of another kind sees her.**
- **One that sees the yard calls to its young there,** and guests stay for it. A hunter of another kind that looks into the
  yard sends the young into their hut, and nobody comes.

No other heart asks this. The landing asks how far (from the planes), the stables ask for a line, the range for a fence. This one
asks what stands behind what. It has no one answer because the three uses pull apart: the open ground by the yard is where
parents are seen and heard, and where everything sees everything; the far corners are safe and call to nobody. A yard, a station
or a resort is a wall as well as what it is for, and may hide a mother from a raptor or a mate from its mate.

**The three houses take three pairs.** So a hatchery is also a choice of three kinds, and hunters and plant-eaters live by
different things: a hunter's young fetches its full price from a buyer, a plant-eater's six tenths, but a plant-eater breeds
beside others of its sort and fills the yard with guests. Three hunting pairs of different kinds want three rooms of their own.

**What the hand says before a click.** Holding a stegosaurus, the ground another lone one sees is washed gold and the ground
any hunter sees is washed red, with the shadows of the houses clear in it: gold without red is the place. A gold line runs to
its mate or a red one to the hunter that sees it, and the words are "It sees Basil: an egg every 3 months", "Rook can see it:
it would lay nothing here", "Clover cannot see it from there", "It sees the yard, and calls to its young". Holding a raptor, the
ground it would see from there is washed orange, and "Clover and Wren would see it, and stop laying". Holding a station or a
yard: "Hides Clover and Wren from the hunter: they lay".

## 3. The young

An egg lies a month under a lamp in the hall, rocking as it comes due. The young one is named by the game and is the player's to
name and paint from the day it hatches. It grows for four months in the yard, which holds six, and is worth guests all that time:
the first of a kind most, half again with one of its kind calling. Grown, it draws little, and it leaves the yard by the player's
hand: to a buyer, for less with each of its kind sold in a year; or into a crate, which stands in any pen here or in another area.
It goes there by road, in a crate with its name on it, behind a jeep.

**Its coat is its parents'.** It has its body from one and its back from the other. Paint costs nothing, so a player who paints
Bramble moss and Juniper rust has a young one in moss with rust down its back, or the other way about: something no tin gives.
The second of a kind in an area draws half, since guests have seen one; but nobody has seen one in two colours no other of its
kind there wears, and it draws as the first does. So a hatchery is worth something to every full area of the island, which is
what the money after month 20 had no use for.

## 4. Who runs it

The head nurse. Four wishes, one at a time: two of a kind that see each other ($6M); two kinds of young at once, each with a
grown one of its own in sight of the yard ($7M); hunters and plant-eaters both laying ($9M), which cannot be done without using
a wall; three raised here standing in other areas ($8M).

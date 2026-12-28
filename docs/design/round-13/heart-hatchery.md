# The hatchery

Written 2026-12-22 by the hatchery's lane, for `docs/design/round-12/areas.md` section 3, which had this heart on paper. The
owner's words it answers to: "You may find yourself wanting to start a breeding operation", and "the precon zone + built zoo per
area is intended to inentivize the player to build their own future levels". Rulings R277 and R278. It is behind `?areas=1`;
`?areas=1&seed=2&days=16` opens an island where a scripted player has one. (measured) is from the tools named; (guess) is a
guess.

**Since it was joined to the island's days** ([one-isle.md](one-isle.md)) its clock is the zoo's: an egg every second day from a fed pair, a day under
the lamps, three days in the yard, the nest work done four times a day, and the guests at the yard's rail pay as they do at a pen.
Sections 4, 7 and the hour's table below were written when the island counted months of a minute, and say months. The numbers in force
are in `src/core/data/hatchery.ts`.

**Since breeding came to the whole island** ([breeding.md](breeding.md)) this heart is the large nursery: three nests, six lamps, a yard of six, and the
only laboratory. A pair lays three eggs of which one is kept; a coat is one copy of each parent's and never their paint (R303, where this
page says a young one takes both parents' paints); and a hunter's young fetches 0.7 of its price, not 1.25 (R305).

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
different things: a hunter's young fetches a quarter more than its kind's price from a buyer, a plant-eater's six tenths, but a
plant-eater breeds beside others of its sort and fills the yard with guests. Three hunting pairs of different kinds want three
rooms of their own.

**Three good keepers** (measured on the whole areas of before 270, by a tool that went with them: the same land and purse, 18 days, ten seeds;
medians, the least and the most in brackets):

| Keeper | Pairs laying | Guests a day | Young sold, $M | Spent, $M | Worth a day, $M |
|---|---|---|---|---|---|
| gentle: plant-eaters only | 3 (3 to 3) | 79 (54 to 102) | 72 (57 to 79) | 90 (59 to 127) | 32 (23 to 41) |
| teeth: hunters only | 2 (1 to 3) | 52 (29 to 92) | 197 (70 to 223) | 136 (79 to 176) | 29 (17 to 44) |
| both | 3 (1 to 3) | 50 (32 to 93) | 89 (19 to 146) | 133 (62 to 161) | 24 (12 to 42) |

They end near each other by different roads: one lives by its guests, one by its buyers. Any two of them have the same thing on
17 to 22 of 100 squares they build on, and the gentle keeper given another hand on the same land 22.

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

**Its price and its hour.** $38M, between the stables and the open range. A person landing with the zoo's animals still in their
crates can buy it in the first minute and have three pairs laying in the second month, from the zoo's own seconds (played, below).

Played by rule, an hour (measured, `tools/areas/table.ts 1-10 60`; medians over ten seeds, the least and the most in brackets).
The first row is the same player on the same islands with the hatchery not for sale:

| Player | Placements | Longest gap, min | Idle 2-min windows of 30 | In each 20 min | Hatchery, range bought | Guests at 20, 40, 60 | Money at 20, 40, 60 $M | Wishes done | Young raised |
|---|---|---|---|---|---|---|---|---|---|
| sensible, no hatchery | 46 (42 to 50) | 10 (5 to 21) | 9 (6 to 10) | 1, 1, 6 | never, 6 (3 to 18) | 140, 171, 191 | 12, 18, 123 | 11 (8 to 13) of 20 | |
| sensible | 58 (52 to 61) | 5 (3 to 9) | 3 (1 to 8) | 1, 1, 2 | 6 (3 to 13), 50 (16 to 53) | 136, 186, 264 | 11, 16, 33 | 11 (7 to 15) of 24 | 32 (24 to 40) |
| zookeeper | 32 (25 to 39) | 9 (6 to 12) | 13 (9 to 15) | 5, 5, 3 | 52 (47 to 57), never | 70, 115, 150 | 27, 11, 19 | 1 (1 to 3) | 0 |
| hasty | 40 (9 to 46) | 6 (4 to 58) | 9 (5 to 29) | 2, 4, 4 | 31 (16 to 59), 53 (51 to 58) | 96, 132, 162 | 12, 12, 15 | 7 (1 to 10) | 2 (0 to 13) |

Without it the last twenty minutes are empty in six windows of ten and $123M lies idle; with it two windows of ten are, and
$33M is in hand. The aim of `10-release-quality.md` for a scripted sensible player, one empty stretch in five at most, holds at 3 of 30.
The player itself is better than the one of `areas.md` section 5, which had 11 empty windows: it saves for the next area when that is
three months' money off, and stands no pen that stops a nest. What the hatchery adds after month 20 is a young one grown every
month or so, each a thing to place or to sell.

**With the cliffs on sale as well** (the island as it stands on this branch, the same tool, player and seeds): 64 placements (57 to
72), 6 empty windows of 30 (2 to 10): 3, 0 and 1 in each twenty minutes; the cliffs bought in month 6, the hatchery in 15, the range in 42;
146, 250 and 340 guests; all 4 letters met; $94M in hand at the end. The middle and the end of the hour hold. What is thin is now
its first twenty minutes, where a player who saves for one area after another waits up to nine minutes, and its last ten, where the
money piles up again: a sixth thing to want, or dearer ones, for whoever joins the hour.

## 5. How it looks, and whose drawing it is

Two sets were drawn and stood side by side in the game: the session's (thatched barrel roofs in straw, a round glasshouse, a
silo like a speckled egg on legs, and young made of the grown animals with their heads enlarged) and the design model's (violet
vaults open along their length over a row of nests, a square glasshouse whose tables of eggs are seen from any height, a silo out
of which a chick the size of a house is hatching, and seven hatchlings drawn as themselves). The design model's was kept whole.
From the whole island the violet arms round the yard are known at 40 pixels, where the thatch read as one more brown barn; the
eggs under the lamps are seen without zooming in; and the hatchlings are babies, where the session's were small adults.

What moves: a keeper walks the young round the track and lets them go to the bowls, the pond and the ball; a parent goes to the
fence nearest the yard and calls, and its young run to the rail toward it; eggs rock on their tables as they come due; guests
stand along the rail; a jeep takes a crate with a name on it down the road.

## 6. This area at night, for whoever raises it

For the builder who makes hearts into places one sneaks through (R255). The pieces go to the night as `ParkState.stands` with
their floors, heights and what is inside (section 1; `HEART.hatchery` in `src/core/data/areas.ts`). What follows was a start and
not an order; it is built since 2026-12-23, and [heart-houses.md](heart-houses.md) says as what, and what of this is not made.

**Known by its shape.** The chick. By day it is the jolliest thing on the island and everybody has met it. At night it is a
head as big as a house over the roofs, with one round eye that catches the torch from anywhere, looking down into the yard.
Nothing need be added to it.

**The day's question is the night's.** The player spent the day working out what can be seen from where: he put his triceratops
behind a house so that no raptor could look at her, and a station to hide the yard. Those are the lines he now crosses. From the
rooms between the houses nothing sees him; at the yard, where the three houses meet, everything does. He built it and knows it.

**Something in the nursery is still being fed.** The silo's chute runs by itself: every few minutes a rattle, then feed into the
bowls. It is loud, it comes from one place, and what is loose goes to look. A player who has heard it twice times his crossing by it.
And the bowls are empty when he gets there.

**The ways through, each of its kind.**
- *A long house:* down the aisle from nest to nest, crouched, each nest as wide as a room and as high as his chest. The roof is
  open. The lamps are on their own current and still warm, so there is light and he is in it. Broken shell on the boards is loud.
- *Under the boards:* the warm crawl below the nests, end to end, for someone who does not want to be seen and will not see.
- *The rim of the roof:* a gutter one man wide along the opening, above everything, and seen from the silo's ladder.
- *The hall:* six tables under lamps behind glass from the knee up. The quick way, and a shop window. One egg is rocking.
- *The hut in the yard:* one crawls in through the round door. It is not empty. What is in it is small, has the name he gave
  it and the two colours he mixed, and does not growl. Something outside comes when it calls.

**Who walks here.** Only the park's own. A parent out of its broken pen makes a round a player can learn in one watch: her pen,
the end of the house where her egg was, the hall, the rail of the yard, home. Hunters pair by day in plain view of each other, so
the two that hunt here know where the other is.

**The keepers' room** is under the hall, by a hatch behind the wall of drawers and by one in each pen that pairs. Nothing breaks in.

**The one thing nobody forgets** should be the hut.

## 7. Played by hand

In step mode on the real screen (`tools/proof/hand.ts`), by the session that built it, which knows the rules: what follows says
what was dull or unclear to somebody who does, and nothing about a stranger.

**First sitting: seed 4, from the landing, ten months.** The zoo's animals came in nine crates, two of three kinds twice. Bramble and
Moss were stood at the landing and the hatchery bought with $48M in hand, 20 seconds in. The stegosaurus that comes with it was
alone; the ground she sees lay gold as soon as Juniper was in the hand, and the first wish was met with one click. The gallimimus
pair went south of the eastern house, the dilophosaurs into the far west where they see neither the yard nor each other's
neighbours, with a station between that is also a wall. Three pairs by the end of the second month; Nettle, red with a green
back, out in the third. By month 6 five young ran in the yard and brought 32 guests, and the yard was full in month 10. Nettle
went by road to the landing, Marrow to the stables to be ridden, Puddle to a buyer for $10M.

The same clicks played again on a later build fell a little differently, and that island was played on from month 10 to month 20.
Its best moment was nobody's plan: the nurse wanted two kinds called to from the fence, neither gallimimus could be moved to see
the yard without losing its mate or its peace, and Sorrel, raised there and grown that month, was stood by the yard for $3.4M
to call to the ones that came after. By month 16 the four wishes were done, two of the young carried riders at the stables,
and the open range was bought in month 18.

**Second sitting: seed 2, from month 20 of a scripted island.** It opened on a puzzle nobody had set: "Rusty can see Puddle", and
Puddle's nest had stood empty for six months. Moving Rusty behind the keepers' yard for $3M started it. Two months later the young
of that pair hid from Gravel, who had a line of sight to one corner of the yard past the incubator hall; a station in the gap ended it. Played to month 30, with a second yard, a triceratops for the west and a
violet-backed gallimimus sent to the stables. It ended with $80M and no square of five for a tyrannosaur: a hatchery whose paths and
lanes were let wander has to be pulled about before it can be made dearer.

Together that is thirty months of the island's clock, a month being a minute at the first speed; most of it was run at the third.

Unclear or dull, and mended:

- A grown one took the first share of guests from a small one of its kind, so guests fell as the yard filled (`hatchery.test.ts`).
- With a building in the hand nothing showed what the hunters see, so a wall was placed by guessing. It now throws its shadow
  over the red ground before the click.
- Three of the four wishes were met in one month by a player with crates. Two of them now ask for more than one.
- What the place is to the nests stood under the guests and the money in the hand's words. It comes first.
- A line said the pair in the hand "would see it" when they would only go hungry.
- Coats were named by their tins (moss, rust). They are said by the colour one sees.
- The wheel did nothing over a sign that stands on the ground, such as the yard's own.
- Nothing said what the gold and the red ground are. The nurse says it once, the first time each is seen.
- The page stopped where a pen's front was the very square the guests arrive on, in any area (the days' walks, `src/core/areas/walks.ts`, replaced that code). It was there before.

## 8. What it costs, and where it meets the others

In a frame (measured, 1280 by 800, software renderer): the area in view 187 draw calls and 375,000 triangles from above, 294 and
366,000 with six young and six eggs filling the middle of the screen, 120 with the yard alone; the whole island 192. The other
areas draw 190 to 359. Its picture on the island is the 5.2 MB any area's is. No graphics card was measured.

Nothing of it is in the other areas but two things, both by hooks of one line: the coat of two that draws as a first
(`coatShare` in `reading.ts`), and the crate with a name on it that goes by road (`send` in `areasScene.ts`), which any animal
crated up in any area now takes.

- **The running clock**: joined. `broods` (`src/core/areas/broods.ts`) is called by `run.ts` at four hours of the day.
- **The cliffs** (R275, R276): joined on this branch from main. Both hearts stand whole in the same tables (`src/core/data/areas.ts`,
  `HEART_PIECES`, `drawPiece`, `areasWords.ts`, `wishes.ts`); `nextArea` is the cliffs' (`src/core/areas/state.ts`), and the copy this
  branch had is gone. A pteranodon lives under its net and no other area holds one, so none is seen from a nest.
- **The scripted players:** `players.ts` now goes for the cheapest area not yet ours and saves for it when it is three months off.
- **Saves:** the numbers of `HATCHERY` are in the areas' stamp, so an older save of the island does not open.

# Scenery with a use

Behind `?day=run` and on its island (`home/scenery`, 2026-12-23; rulings R299 to R301; what it builds is section 3 of
[11](../11-something-to-build.md)). The owner: "I would like options to customize and build", and "If they want to paint
their pen, even if they want to paint their dinosaurs".

The palette has a third tab, *Garden*, from the first animal on. `&seed=N&played=follower&days=8&gardens=none` opens a zoo a
scripted builder has made in eight days, with nothing furnished: the quickest way to look at all of it. (`&park=compact` takes
no acts: that park stands at its cut.)

## 1. What a player meets

**Laying.** A piece from the tab goes over spots of six metres, sixteen to a square. It stands there as it will stand, with the
free ground round the pointer faintly marked. A click sets it, a drag draws a row (a field, of flowers), `R` turns it, colours
and styles are chosen under the tiles, `Z` takes the last back. What is laid in rows stays in hand; of the rest (a statue, a
shade tree) one is set, as a pen is. What it is laid beside it joins: hedges and walls turn corners and meet, beds lie as one
field. A row drawn along the paving runs beside it. The first time the tab is opened the view goes in, since a spot is a few
pixels from afar.

**Taking up.** A click on a piece says what became of it today ("14 guests sat down here today.") and turns, moves,
recolours or takes it up. *Take up* does the same with a drag. All its money comes back on the day it was laid, half later.
A path or a pen laid over scenery takes it up and pays for it, before the click, in the price.

**The first hedge.** The first time guests see the works the assistant says so and the hedge is ringed: "From Rook's rail they
see our lanes and yards. A hedge between would hide them." With the hedge in hand every line from a platform to a lane or a yard
is drawn in red, and goes as the hedge cuts it. Where a hedge would do it the ground is gold. The hand says for whom: "The
guests at Rook see less of the works. Go on.", then "Hides the works from the guests at Rook." with what the star brings a day.
Where nothing would (a lane at the platform's own foot, one pen in three) the hand says so by that rail: "Nothing will hide the
works from Rook's rail. Its pen has to move." A fresh player had tried a wall there twice and been told nothing.

**What each is for**

| Piece | $M | From (R309: one a morning, in the zoo) | Does |
|---|---|---|---|
| Hedge, wall, trees | 0.05, 0.15, 0.1 | the first animal; the wall from the third letter | hide the works, by lines of sight: a hedge a lane, a wall or trees a yard too |
| Roof, planted | 0.3 a square | once a gondola shows the works | over a lane or a yard, for whoever looks from above |
| Flowers | 0.03 | first animal | four beds by one stretch of walk are a garden: worth seeing, and people sit down in it |
| Bench, stall | 0.05, 0.8 | first animal, about the fifth day | whoever has walked ten squares sits, and has ten more in his legs; a stall sells too |
| Fountain, arch, topiary, statue | 1.2, 0.8, 0.6, 1.5 | the third to the eleventh day | worth seeing from the walk, once a kind |
| Lamp | 0.08 | the second day | three in four squares of a walk lit: people stay later and a few more come |
| Rack, pool, shade tree, post | 0.2, 0.4, 0.15, 0.15 | first animal; the rack with the keepers | in a pen: the animal eats, drinks, rests and scratches there |

**The statue** is one of the player's own animals, by name, in its coat, held in a pose; which is chosen by name, the one he
has cared for most first. Painted or named again, it changes with it. Sold, it stays as it was. In the closing year's second
month the assistant thinks of one, once: "We will not be here long. A statue of Rook would be, and they would come to see it."

**In the pen** the furniture is where the animal goes, on the screen, all day (`src/game/running/life.ts`): a rack by the
rail brings it to the people. Each kind within 34 m of the rail draws the pen 3% more. It moves and turns with the pen.

**The pen's own look** is on the animal's card, *Its pen*: six fences, six grounds, five plantings, four boards. Free, and no
number changes or is shown.

**What the zoo dresses itself with** (beds, flags, parasols along the paths) stays as the plain start, and steps aside where the
player has put something of his. Nothing else moves for it.

**On the island** every area of the player's with an animal in it has the same tab, hand, pieces and words: the garden goes where
the zoo goes. What he laid in the suburb stays there with the pens. `?areas=1&seed=5&days=4` opens on it; Sorrel's guests at the
landing see a lane there, and two hedges on the gold ground give the star back. A hedge, a wall or trees there also hide one animal
from another, so that a mother lays (R310).

## 2. The rules

`src/core/frontback`: `pieces.ts` (spots, where a piece may stand, what of it is solid, the joins), `hides.ts` (what stands
between two points at two heights), `scenery.ts` (what a walk and a rail have from it), `screen.ts` (the row that would hide
the works from a pen); the acts `decor` and `dress` in `actions.ts`; every number in `src/core/data/scenery.ts`.

- **Lines of sight.** Eyes at three places along a platform look at four places on each square of works within two squares.
  A house, a ridge, a tree of a wood, a hedge, a wall or a shade tree in the way stops a look; the works count as seen when
  more than 35% of the looks reach them. A lane that goes under a walk is seen on either side of the paving. The plan draws
  the woods' trees from the same function, so what is seen is what hides.
- **Only where scenery can be laid** (`FbPark.sightlines`): the running zoo and the island's areas. The zoo by the button at the
  plain address keeps its square of five by five, and so do the night's test parks.
- **A kind counts once for a walk**: 1% more guests for each kind worth seeing from the walk to a pen. Ten fountains are one.
- **Never in the way.** No piece stands on the paving, on a lane, at a gate, or between a platform and its pen.
- **The night** takes nothing of it yet. A furnished park is cut to the same night as an empty one (tested). Each piece has a
  place in metres, a turn, and its solid boxes with an underside and a top (`boxesOf`), which is what the night's solids want.

## 3. What it is worth

`node tools/play/scenery.ts 24` plays each zoo three times over ten days: with none, with hedges and one garden where they do
something (`src/core/running/gardener.ts`), and with the same things strewn about.

| 24 seeds, two builders | guests a day, last three days, against none | for |
|---|---|---|
| Hedges and one garden | +195 (± 30) and +226 (± 23) of about 1,030 | $6M in ten days |
| Hedges alone | +67 (± 32) and +128 (± 24) | $1.3M |
| The garden alone | +132 (± 30) and +153 (± 20) | $5M |
| The same strewn about | -26 (± 25) and +40 (± 23): nothing | $1.3M |

Part of that is what the money of those guests then buys. On the unfurnished zoo of the tenth day, laid all at once, hedges
bring 4% more guests for $0.65M, and the garden 10% for $4.5M: half of that is what is worth seeing (five kinds at 1%), half
the benches, which bring the far pens within people's legs. Of the pens whose guests see the works a hedge or a wall can clear
two in three; the third has a lane at its platform's own foot, or works seen over another pen, and has to be moved.

**A fresh player** (an agent told nothing of the garden; ten days) opened the tab on the first day, "a pleasant surprise and made
the park feel more personal", and in quiet minutes laid flowers, palms, two shade trees, a bench, lamps and a short wall that
nobody had asked for. "I would have kept the landscaping because it made the pens pleasant"; he stopped "when the prices rose and
when the park already had enough decoration". Mended after him: a second tree laid by clicking an animal, a wall held where nothing
would hide the works and nothing said so, a stall that found no room.

**What it costs a frame.** `GARDEN=100 node tools/areas/cost.ts 'seed=5&days=12' landing`: the landing at midday, 1280 by 800,
is 267 draw calls and 443,000 triangles; with 100 pieces of fourteen kinds in six colours, 354 and 547,000; with 150, 372 and
602,000. The garden is one batch a kind, style and colour, so a hundred more hedges add triangles and no calls. The page's own
work is the same with and without it, within what the machine's other jobs do to the number. No graphics card was measured. The
rules read a zoo with 800 pieces in half a millisecond, once for each act.

## 4. Who drew it

Two hands were asked, as for the cliffs. The design model's first run had copied this session's drawing and mended it here and
there, which its log shows, so it was no second design; its second was drawn from plain boxes in a tree without the first.
That one is plainer: hedges whose flowers are not seen, thin arches, a row of trees one sees through, a name plate beside its
plinth. Every piece of the session's was the better, and the other is gone (branch `home/scenery-a` has it). Statues and hedge
beasts are the park's own animals, posed once and made one mesh (`src/assets/looks/brochure/garden/bake.ts`), the beasts with
their light and shade in four greens.

## 5. Not here yet

- What each piece is at night (11 section 6).
- The scripted players of the island lay no garden, so what one is worth there is not measured. The rules are the zoo's own.

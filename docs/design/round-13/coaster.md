# The coaster

In the zoo that runs and on its island (`home/coaster`, 2026-12-23; rulings R324 to R326; what it builds is section 2b of
[11](../11-something-to-build.md)). The owner: "like how rollercoaster tycoon yeah you were waiting a lot but you could just build a
rollercoaster while you waited?"

`?day=run&seed=5&played=careful&days=9&escape=none` opens a zoo on the first morning nobody wants anything, with $41M and the
coaster under *Rides*: the quickest way to a first one. `&days=11&coasters=good` opens one with a scripted player's coaster in it.

## 1. What a player meets

**When.** On the first morning after the last letter's ask is met, or on the hour at which $30M lie about with every kind bought
that can be, the assistant says once: "There is room for something loud. A coaster, say. It is under Rides, and you lay it piece
by piece." In 24 scripted zoos of 24 it came between day 6 and day 19, with $20M to $66M in the purse. On the island it is
there from the start.

**Laying it.** A station stands by a path as a gondola's does; an arrow shows which way its train leaves, and `R` sends it the
other way. Then rings lie on the squares the next piece can end on. Pointing shows the piece, a click lays it, and a train runs over what
has just been laid at the speed it will have there. The chalk is in the ink of that speed, from blue through green and gold to
red. The wheel, or `E` and `Q`, sets **the height he wishes the track at**, and it goes there as steeply as a train may; what
stands under it keeps it up by itself. Pointed farther off, it lays the pieces to there. *Pressed and pulled*, it lays itself
along behind the pointer: the second way, beside the first, and both were kept.

The hand says before the click how high and how fast, who will answer and for how much ("Warden will run beside this: Thrill +1.4"),
who will do nothing and why ("Too high for Wren. Lower, it would come."), that they will try the fence sooner, a curve taken too
fast with its cure, what a chain costs, and the price so far.

**Never stuck.** Where a train would come to a stand the piece has a chain. *Bring it home* shows the plainest way back with what the whole
of it costs and brings, and a click builds it. Right click takes the last piece back. Put down half laid it is kept in
chalk, in the save too; laid whole with too little in the purse it waits as *Build it*.

**The test ride.** An empty train goes round once in the window, seen from outside, slower where an animal answers. What counts pops up. The strip
is the track as it climbs and falls, in the colours of its speed, with a print where an animal answers. Then Thrill, View, riders an hour,
and one sentence: "Best: Warden racing the train for 4 squares. Worst: 12 squares with nothing to scream at."

**The photograph.** At the best of the ride a camera by the track goes off, and the picture hangs on the card: first of the
empty train, then each day of the first with people in it, their hands up. The camera stands where he puts it.

**Changing it.** Click a piece: the wheel lifts and lowers its end, *Take it out* puts it back into the hand with the rest of the track in
chalk before it, and the next can be taken out too. *Join it up* closes it. Until it opens every change is at cost and what is taken out comes back
whole; after that a new piece costs $0.2M over its price and one taken out gives half. *Take it back* undoes the last change.

**His own.** The front car wears the head of any of his animals, cut from its own body, in its coat and with what it was born with; it
changes when he paints it. Timber or steel, three colours, a name, a tune, one to three trains.

**The animals.** Seen and heard as a train goes by, the empty one too:

| | |
|---|---|
| raptor, dilophosaurus | waits crouched at the corner the train comes to, runs beside it along the fence, falls behind a train that is too fast for it, stands at the last corner with its crest up |
| tyrannosaurus | comes to the fence and roars |
| triceratops | charges along with its head down and stops dead |
| stegosaurus | turns its tail to it and swings |
| diplodocus | comes over, lifts its neck and looks along with the riders, for a track 11 to 21 m up |
| gallimimus | runs along |
| pteranodon | flies beside it to the end of its net |

**It is not lost.** *Keep a drawing* puts it on paper at any time. At the move every open coaster goes along drawn, with its head, colours
and tune; the closing year says so, and so does the assistant on the island. A drawing in the hand shows the whole of itself over the
ground, red where it does not fit; `R` turns it; a click sets down what fits at half its price, and he lays the rest. The
Ministry's letter waits until the newest coaster has been open for two days.

**Guests** come for it, wait on the deck in rows, ride with their hands up and speak of who raced them. An animal it stirs is named by
THREAT with the reason: "The trains have it all stirred up."

## 2. The rules

`src/core/frontback`: `coaster.ts` (the pieces, the track, its chains and speed, where each train is), `coasterAct.ts` (over what
it goes, its posts, its price, the act `coaster`, drawings), `coasterWay.ts` (what can come next, the way by itself),
`answers.ts` (who answers), `coasterRead.ts` (Thrill, View, guests); `src/core/view/coasterView.ts` and `coasterWords.ts`. Every
number is in `src/core/data/coaster.ts`.

- **One reader for what a ride shows**: `rideSight.ts`, taken out of the gondola's `line.ts`. A gondola hands it its cable, a coaster its
  track. `rides.ts` is what carries guests, whichever it is, so that waiting, riding, paying and getting off are written once. The hands, cards and marks
  share theirs too (`src/game/running/rideHand.ts`, `rideCard.ts`, `rideMarks.ts`).
- **A track is a row of squares**, each with one of eight ways and a height in steps of 4 m, 1 to 11. Between two lies one piece out of a
  short table: straight, a bend of 45 degrees, three curves of 90, a shift to the line beside. It is all that is kept: chains, posts and speeds are worked out.
- **Speed** is height less what the rails eat: sums and square roots, the same on every machine. A piece on which the train would fall under 4 m/s has a chain.
- **It clears** a path or a lane by 7 m, a pen by 11 (16 for the giants), a house by 2 over its roof, other track by 7. Posts stand at most six squares apart, on free ground only.
- **An animal answers** when a train passes within one square of its fence, or two where something of its own (a rack, a pool, a shade tree, a post) stands there; when it is fed; and
  when the track is neither too high nor too low for it. A race counts by its squares, to eight. Past the speed its kind can keep up with it counts less, to a half. The second of a kind counts half, the third half of that: a whole flock
  in one net never counts as two.
- **Thrill** is the sum of its marks: falls, the top speed, rises that lift one out of the seat, curves that press, and the animals. A tight curve too fast takes 0.5 away. Families ride to about 5, the bold from there, over 9 few.
- **Stirred** animals try their fence up to 1.9 times as often: a raptor by a long race the most.
- **Trains** stand one behind the other overnight, go a share of a round apart, and are home soon after the gate shuts: their day is told from its end,
  since nobody is there in the first hours. Nobody comes for a train that will have gone, and the guests promised are at most four fifths of the day's seats.
- **A station far from the gate** is said to be one as it is set: people walk there and home again. The hand does not refuse it.
- **For the night** `ParkState.coasters` holds the track to the metre, its chains, its posts, where each train stands and who answered along which stretch
  (`src/contract/ownPark.ts` OwnCoaster). Nothing reads it yet: a zoo with a coaster is cut to the night it would have without, but for that record.

With no coaster in a park nothing changes: sixteen scripted zoos played to the boat are the same with and without this branch.

## 3. What it is worth

`node tools/play/coasters.ts 24`: in every scripted zoo on the first day a coaster can be laid; 10% / median / 90%.

| 24 seeds, four builders | guests a day | $M | $M a day | days until it has paid | Thrill | who answer |
|---|---|---|---|---|---|---|
| a good coaster | 117 / 211 / 293 | 29.1 | 4.2 | 5.1 / 6.9 / 10.4 | 4.4 / 6.7 / 8.7 | 1 / 3 / 4 |
| a careless one | 85 / 144 / 189 | 34.9 | 2.0 | 10.4 / 17.0 / 40.5 | 2.4 / 3.7 / 5.5 | 0 / 1 / 2 |
| animals for as much | 63 / 158 / 354 | 24.9 | 2.3 | 3.9 / 10.7 / 25.0 | | |

- A good one is worth somewhat more than the animals still to be had for the money, a careless one about as much and half of a good one. By that day the
  best kinds stand already, so animals are at their dearest.
- It is not the only thing worth building: a good gondola pays in 4 to 8 days for a quarter of the money.
- The zoo's chances of an escape rise by 17% for a good one (5% to 48%), 4% for a careless one.
WHOLE_ZOOS

## 4. What it costs a frame

`node tools/play/frameCost.ts 'day=run&seed=5&played=careful&days=11&escape=none&coasters=good'`, one frame of a whole zoo by day:

| | draw calls | triangles |
|---|---|---|
| with its coaster, two trains and the people in them | 385 | 505,535 |
| the same zoo with it sold | 382 | 473,639 |

A track is one mesh with its posts, a train another. The page's own work a frame did not differ by more than one run of it did from the next.
What a graphics card needs for it could not be measured: the machines here have none. In the hand a pointer's move over the ground
asks for the next pieces in 1 to 2 ms; the way to a far square takes 1.5 ms at the median, 11 at the 90th in a hundred.

## 5. Who drew it

Two hands were asked. Every piece is the design model's (`gpt-6.3-astra`, seven rounds): its cars read as one train where this session's were seven carts, its roof
follows three hills, its trestle has feet. This session's set is gone. The heads are the animals' own.

## 6. Played

PLAYED

## 7. Not here yet

- The night (11 section 2b, R326).
- Nobody fresh has met it. Whether one lays a second, or changes the first after the ride unasked, is the question for the next players.
- Brachiosaurus: no such animal in the game.
- Loops, and pieces with a brake or a push of their own.

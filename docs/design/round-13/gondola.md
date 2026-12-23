# The gondola

Behind `?day=run` (`home/gondola`, 2026-12-23; rulings R296 to R298; what it builds is section 2 of
[11](../11-something-to-build.md)). The owner: "maybe you can, like, build a gondola system around the park (you can use it
later, yourself!)", and "I would like options to customize and build".

`?day=run&seed=5&played=careful&days=9&escape=none` opens a zoo a scripted builder has made, early in the second letter: the
quickest way to a first line. `played` is `follower`, `optimiser`, `careful` or `careless`; `lines=good` lets him lay lines
too; `gardens=none` leaves the garden to the player.

## 1. What a player meets

**The palette has tabs**: *Animals*, *Rides* from the second letter, *Garden*. A tab with nothing to sell is not there. The
assistant says it once, in a quiet moment: "If you have a minute: we could hang a gondola over all this. I put it under
Rides."

**Laying it.** *Gondola* puts a station in the hand. It stands beside the path nearest the pointer, its stairs on the paving;
off the paths it shows the path it would lay. From there a click anywhere is a tower: the squares one cable reaches are lit,
the cable hangs from the last post to the pointer, and the hand says what the line costs so far, what this stretch shows
("+0.8 Rook") and what it spoils. Pointed further than a cable reaches, the hand sets the towers between by itself, over
what is free, and says how many. On or beside a path the post in hand is the last station; on the first station it closes a
ring. `R` or a button changes a low tower for a high one, or for a station on the way. Right click takes the last post back.
Put down half drawn, it stays, and *Go on drawing* takes it up.

**It is chalk until the last click.** Nothing is paid for a line that does not arrive, so a player can draw one before he
has the money, or draw three and rub them out. The last click buys all of it; with too little in the purse it stays drawn,
and the tile says how much is there already. This is the one place where the hand's price is a whole line's and not a
piece's, and it is said on every click.

**The test ride.** The moment it is built an empty cabin sets out, and a window follows it from outside. What it passes pops
up as it counts, green or red, in the window and on the park. The strip under it is the line laid out straight: a mark for
each sight, red for works, grey for a stretch with nothing new; a click on a mark takes the view there. It ends with View,
Thrill and Riders an hour, how each has changed since the ride before, and one sentence: "Best: low over Rook, right at the
end. Worst: the keeper yard after the third tower."

**Changing it.** With its card up, press on a tower and drag it, or press on the cable and pull a new tower out of it. The
places it can go are lit, it snaps from one to the next, and the marks, the numbers and the price change as it goes. It
cannot be let go where it cannot stand. Dragged out of its neighbours' reach, it brings towers of its own after it. Until
the line opens every change is at cost, and what is taken away comes back whole; after that a tower costs $0.2M to move.
*Take it back* undoes the last change whole, for twelve seconds or until something else is done.

**Opening.** *Open it*, or putting the card away. Its board goes up over the first station with its name and the best View it
ever had. Guests come for it, climb the stairs, wait on the deck, ride and wave, and say what they saw by the animals'
names. Whoever has a pen too far to walk to rides there. The card sets the fare ("Good value!", "A bit dear", "Nobody pays
that"), the cabins and their kind, the name, the colours of cabins, towers and lamps, and the tune its first station plays.
Three animals of a sort under it offer a name for it: *The Hunters' Line*.

**When it is left.** The best line's cabins, colours, name and tune go along in the crate; the towers stay (they are the
ground's). The closing notice counts it: "The animals, the money and the gondola's cabins go with us."

## 2. The rules

`src/core/frontback`: `line.ts` (the cable, what a cabin passes, the marks, the three numbers), `lineAct.ts` (where a post
stands, what it costs, the act `line`), `lineWay.ts` (the towers the hand proposes), `cabins.ts` (where each cabin is, by the
clock alone); `src/core/running/ride.ts` (who waits, rides, gets off); `src/core/view/lineView.ts` and `lineWords.ts` (what the
hand, the strip and the sentence say). Every number is in `src/core/data/gondola.ts`.

- **A line** is posts in order: stations (2 by 2, a door on a path) and towers (one square; trees go; a ridge or water is
  allowed). A cable reaches eight squares. A low tower hangs it at 15 m, a high one at 27, a station at 10; it sags between.
  A low cable never clears a house, a high one always does, so what the hand refuses is one thing with one cure.
- **What riders see** goes through `hides.ts`, from the cabin's own height: a wood, a house, a hedge between hides an animal
  and hides works too. A planted roof hides a yard from above, and nothing else does. From low, two squares to each side;
  from high, five; what stands still (water, trees, rocks, a fountain, an arch, a topiary, a statue, a garden) from half as far.
- **The View is the sum of its marks**, no more and no less, so every tenth of it can be pointed at. The table:

| | close | from above |
|---|---|---|
| an animal; the mammoths | 1.2; 1.6 | 0.8; 1.2 |
| water | 0.5 | 0.3 |
| a statue | 0.4 | 0.3 |
| woods, rocks, fountain, arch, topiary, garden | 0.3 | 0.2 |
| a keepers' house under it | -0.9 | -0.9 |
| a lane, by the square, at most 0.8 | -0.2 | -0.2 |
| each square past five with nothing new, at most 1 | -0.18 | -0.18 |
| ending on the best | +0.4 | +0.4 |

  A second of a kind counts half and a third a quarter; what an older line shows already counts half.
- **Thrill** is 1, and more for a hunter or a giant straight below and close, a high span of six squares, a fall from a high
  tower to a low one, an open chair, a glass floor. Families ride to about 4, the bold from about 5, some whatever it is.
- **It draws** 20 guests a day for each point of View, less who does not like its Thrill or its fare, never more than its
  cabins carry. **It carries**: a pen further than people's legs last draws what one could ride to.
- **Nobody waits for ever**: with more than a cabin's worth and a half before them, those who only want to get somewhere
  walk; those who came to ride look at something else first.
- **The night** takes nothing of it. A park with a line is cut to the night it would have without. For who builds
  [11 section 6](../11-something-to-build.md): `postAt`, `headM` and `ropeOf` give every post its place and height and the
  cable its hang, a station's deck is `LINE.headM.station - LINE.hangM` up, and `cabinAt(round, line, i, tick)` is where a cabin is.

With no line in a park nothing changes: sixteen scripted zoos played to the boat are the same to the byte with and without
this branch.


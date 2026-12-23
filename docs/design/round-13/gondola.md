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
what is free, and says how many: the fewest, not the best, so that there is something to better by dragging. On or beside a path the post in hand is the last station; on the first station it closes a
ring. `R` or a button changes a low tower for a high one, or for a station on the way. Right click takes the last post back.
Put down half drawn, it stays, and *Go on drawing* takes it up. Where a tower would take the hedge that hides the works from
somebody's rail the hand says from whom; what is planted round a tower's foot stays.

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

**Going on.** Click a standing line's last station, *Go on from here*, and it is in the hand again from there: further, or round
to its beginning. Only what is new is paid.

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
  and hides works too. A planted roof hides a yard or a lane from every cabin, and nothing else does. From low, two squares to each side;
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
- **It draws** 22 guests a day for each point of View, less who does not like its Thrill or its fare, never more than its
  cabins take up: *Riders an hour* is a cabinful for each time a cabin sets out, and what is measured. **It carries**: a pen further than people's legs last draws what one could ride to.
- **Nobody waits for ever**: with more than a cabin's worth and a half before them, those who only want to get somewhere
  walk; those who came to ride look at something else first.
- **The night** takes nothing of it. A park with a line is cut to the night it would have without. For who builds
  [11 section 6](../11-something-to-build.md): `postAt`, `headM` and `ropeOf` give every post its place and height and the
  cable its hang, a station's deck is `LINE.headM.station - LINE.hangM` up, and `cabinAt(round, line, i, tick)` is where a cabin is.

With no line in a park nothing changes: sixteen scripted zoos played to the boat are the same to the byte with and without
this branch.

## 3. What it is worth

`node tools/play/lines.ts 24`: in every scripted zoo at every day's end, what the best animal the same money buys brings,
against a line a good scripted player lays there and one a careless player does (10% / median / 90%).

| 24 seeds, four builders | guests a day | $M | days until it has paid | View |
|---|---|---|---|---|
| second letter: the best animal | 42 / 84 / 119 | 8.8 | 5.5 / 7.0 / 14 | |
| a good line | 65 / 87 / 130 | 8.1 | 4.4 / 7.9 / 14 | 2.5 / 3.4 / 5.0 |
| a careless line | 18 / 62 / 100 | 7.6 | 6.2 / 17 / 99 | 0.6 / 2.4 / 4.0 |
| third letter: the best animal | 57 / 150 / 192 | 11.2 | 3.6 / 4.4 / 20 | |
| a good line | 75 / 107 / 261 | 8.5 | 2.2 / 5.6 / 10 | 2.8 / 4.2 / 6.5 |
| a careless line | 26 / 74 / 151 | 8.3 | 3.7 / 10 / 99 | 1.2 / 2.9 / 4.7 |

- A good line pays better than the best animal in 234 of 499. A careless one costs more a day than it brings in one of ten.
- $60M in lines alone brings 95 guests a day more; in animals 597. Nobody wins with lines only.
- Over a whole zoo (`--whole`, 12 seeds, a line a letter), the best day has 4% to 10% more guests, 43% in the park of the careless
  builder with his three animals, and the player leaves with anything from $7M more to $41M less, because what is built is not
  carried off. Good and careless lines differ little there: the scripted good player never rides his line nor drags a tower.
- The room a player has over the hand's own proposal: median View 4.2 as proposed, 5.7 after its towers are dragged, twice over
  each. Some of those lines bring fewer guests for it, since passing hunters low frightens families. That is meant.
- Cabins run a good half full, two dozen people wait at a good line, and a line takes up 60 to 130 a day.
- Every park tried has a way through: stations to join in 258 of 258 scripted zoos and in the three test parks; the fullest
  of them (`sprawling`) has five places a station fits.

To draw: three lines in a zoo of fifteen animals and 250 parties add four draw calls (of 414) and 14,000 triangles (of 497,000),
and the page's own work a frame is the same within what the crowd makes it vary.

## 4. Who drew it

Two hands were asked. The towers, the wheel and the station's canopy are the design model's; the deck, the cabins and the cable
are this session's. Neither has a second copy here.

## 5. Played

Seven parks by hand: scripted zoos of all four builders and three seeds, from the second letter's first money to the closing
year, and the test park `sprawling`; at half built and again at the end. What that changed: the line glides out from under
its card; a ring's price stands in the hand too; the towers' shadows fell at the park's corner; a station says what its path
costs and keeps to a path there is; *Take it back* had run out before the test ride ended; a line put away is opened; a tower
took the hedge that hid the works and said nothing; of a large crowd the riders were not drawn, or hidden
under their cabin's roof; the sounds were 11 to 17 decibels over the builder's own; *Riders an hour*
said twice what a line carries.

## 6. Not here yet

- The night (11 section 6).
- The island: the act serves an area as it does the zoo, and what came in the crate stands in `Isle.gondola` for the first line
  laid there (`fromCrate`), but the areas have no Rides tab, draw no line and send nobody to one.
- Rain, which is to shut the open chairs. Glass floors are in the rules and drawn, and nothing sells them before the island.
- Ground with height (R263): the running zoo is flat; where it is not, `headM` has to add the ground's.


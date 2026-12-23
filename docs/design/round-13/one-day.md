# One day: the zoo that runs, and the screen you turn to

Behind `?day=run` (`home/one-day`, 2026-12-22; rulings R268, R269, R270; `home/zoo-true`, the same day, R283 to R285, after
two fresh players played it from the first morning to the island). Since `home/zoo-to-build`
a letter waits until it is opened and the garden grows a kind a morning (R308, R309, [zoo-to-build.md](zoo-to-build.md)); the
tables below are from before it. It joins the running zoo
([round-12/running-days.md](../round-12/running-days.md)) and the control screen
([round-12/control-screen.md](../round-12/control-screen.md)), mends what four fresh players found in the zoo
(`docs/play/whole-1` to `whole-4`), and gives the closing year something to decide.

`&seed=N` picks the site. `&park=compact` (or `sprawling`, `exposed`) opens a test park on the same clock. `&escape=` `first`,
`hunter`, `runner`, `pair`, `rain`, `large` or `two` beside either gives that escape one after another, for looking at it.

The owner: "The days should happen kinda like roller coaster tycoon until they're interrupted by either a small escape (RTS
mode) or the big one", and "your character has to switch their focus from the builder screen to the control screen and
back; this acts as foreshadowning."

## 1. A small escape, from the zoo and back

1. The siren. The view goes to the animal outside its gate, people near it run with a red mark over their heads, the
   assistant says who is out. A second and a half, and the zoo stands still.
2. The chair turns; the escape is played on the control screen, on the player's own park and names.
3. The chair turns back to the builder as it was left. What was in hand is still in hand. The assistant says what became of
   each animal, who was hurt and what it cost.

What it leaves in the zoo is how it was handled:

| It ended | In the zoo after |
|---|---|
| Nobody hurt, no shot fired, every animal home | The bill (the keepers' $0.05M at best). The pen is shut an hour. "Rook is in the papers": 8% more guests, gone in a day |
| Somebody hurt, or an animal shot | The bill. The pen stands broken, its board askew, till its keepers mend it. 5% of all guests stay away for each one hurt, 30% at most, back within two days, and the line under the calendar says why |
| An animal dead or gone | The same, and a new one with another name in its pen |
| The park cleared | It is empty when the chair turns back, and fills again |

**When.** The first comes on the day after the keepers do, at an hour of its own in each zoo, never before two and a half
minutes of play. After that an escape can come once four minutes have been played since the last was over. They are the
player's minutes, not the zoo's clock, so somebody who plays at the fastest speed meets no more of them. From then on each
half hour has a chance, larger the higher THREAT stands.

In the closing year the first two are not left to that (R284). A first that has not come yet comes in its first month, before
one o'clock. The second comes 2,400 ticks after the first was over, four minutes at the first speed and forty seconds at the fastest, so that
even a zoo hurried through in five minutes meets two of different kinds before the island is named.

**Which.** The first is one quiet animal that keepers lead home. Then each kind the zoo has the animals for comes once
before any comes twice, two next in line in either order: a hunter, a runner, a pair, one in the rain (it rains in the
builder too), two at once. No kind follows itself. A zoo with nothing that hunts has the quiet one in the rain and two quiet
ones far apart. Of the pens that can give the kind, the one likeliest to break out goes: an animal that hunts before one that does
not, a hungry one before a fed one, one behind wire before one behind an electric fence.

**THREAT.** The owner's meter: "The game will lie to you and give you a threat meter but in reality the threat is basically
minimal!" Four players could not say what it promised. It now reads the pens' real chances added up, nothing before the first
can come or just after an escape, and high while one of the first two is due, so it is how near the next one is. A click
names the animal that would go next as the zoo stands, and why ("Next to try the fence: Quill. Only wire holds it."). It is the
one that goes (R283): two players had been told one animal and met another. An electric fence or a meal for it changes the
name with what would go. It speaks of the small thing only. That it is no word about the big one is the lie he asked for.

When an escape is due is asked by the page (`dueEscape`, `src/core/running/escapes.ts`), since no rule knows how long
somebody has played; what comes is written in the log with its result, so the same log still gives the same zoo.

## 2. What is in hand, and what is clicked

- **Under the ground of what is in hand** stand its rules in a few words: the click's price whole and what it brings a day,
  "Keepers can feed it here" or "No keeper gets here: it would go hungry", what its guests would see, whose view it spoils,
  whom a yard feeds, that a second of a kind draws half. Where it cannot go: why, and what would do ("No room for keepers at
  its back. Turn it.").
- **The labels add up.** The prices on the path and the lane were summed over the park as it stood before the click, and were
  off in 419 of 1,842 placements tried, by up to $2.5M (whole-1: "$1.8M" shown, $4.0M gone). They are the rules' own now.
- **The works a platform sees** are crossed out in red on the ground when its pen is clicked, and while the assistant speaks
  of it, as they always were with a pen in hand.
- **An animal clicked is looked at.** A window in its card shows it living in its pen; under it what it is about, who is at
  its rail, what one of them says; its name, its coats. A click on the window takes the view in to it and stays with it; Esc
  brings the view back.
- **What a picture means.** Pointing at a thought over a guest's head, at the coin and arrow on a tower, or at the lab in its
  purple light says it in a few words.
- **It lives.** It grazes, drinks at its pool, rests by its trees, comes over when a crowd stands at its platform and calls to
  them (they wave, and take pictures), runs to its rack when the keepers bring the feed, walks up and down its back fence
  when nobody does, sleeps at night. No rule reads any of it (`src/game/running/life.ts`).

## 3. The closing year

His script stands: the news, the lobbyists, "no dice", "nothing great", the island six months later. The notice says why the
year is worth playing (since R329 what was made for an animal goes too, and this section's offers are other ones:
[zoo-to-build.md](zoo-to-build.md) section 7), the strip counts what goes ("9 animals and the
money go with us."), and the investors' $26M comes with it. The lobbyists' button says that it is a long shot and that the
money is gone either way.

**One more animal to want (R285).** From the second month on one of DinoTopia's animals is in the list at half its price, a
kind there is room for, the kinds the zoo has fewest of first. As soon as it is bought the next is on sale. With no room the
assistant says so and what would make some: the land next door, or one of the zoo's own sold.

Beside it each month's dawn brings one offer, open till the month is out (the first is the sale itself):

| Offer | What it asks |
|---|---|
| A ranch pays half as much again as it cost for the animal the player has done most with | Money, or the one with the name and the coat |
| A film crew wants one platform for the month, $2M | Its guests now, for 40% more to see the star after |
| Buses from the city, $2M | A third more guests, and THREAT up with them |

Once the island is named: go now, stay while 15% fewer come each month, or tell the town goodbye: 60% more that month and 35%
fewer each month after it. It can be said once, in a month of the player's choosing.

The ranch's button asks twice. A question's card is put aside while something is in hand.

**Care is worth more than waiting.** An animal nobody feeds costs $0.4M a day for the vet, what a missed ask had been lent is
wanted back, and a missed ask pays 30% of its money (it was 50%).

## 4. Measured

`node tools/play/running.ts 24 follower,optimiser,careful,careless 101 --leaves`: the scripted builders at a person's pace (9 to
24 s a click), at the first speed, on seeds 101 to 124, their escapes answered by the scripted first-timer of
`src/core/control/commanders.ts`; the careless one buys what he fancies, never feeds, turns or moves anything, and leaves the
control screen to itself. The numbers were set on seeds 1 to 16. They are scripts: they say the clock, the money and the
spacing work, not that it is fun. Measured again on `home/zoo-true` (3f1d2703e), with the money of R283 and the sale of R285.

| | follower | optimiser | careful | careless |
|---|---|---|---|---|
| The three asks met on day (median) | 2, 4, 7 | 2, 4, 7 | 2, 4, 9 | 2, never, never |
| The third ask missed, of 24 | 1 | 1 | 5 | 24 |
| Minutes to the news | 12.6 | 12.6 | 16.2 | 27.0 |
| The longest with nothing to do: median, worst | 65 s, 105 s | 60 s, 105 s | 60 s, 80 s | |
| Escapes come at minute (median) | 6.3, 11.7, 18.6 | 6.3, 11.6, 18.5, 24.0, 29.7 | 6.3, 11.8, 18.8, 24.0 | 6.4, 15.2, 26.0, 33.4, 38.4, 46.0 |
| Two of one kind running, in 96 games | 0 | 0 | 0 | 0 |
| An escape: median seconds, $M, guests hurt (mean) | 48, 1.0, 2.4 | 67, 2.3, 4.2 | 55, 1.6, 3.1 | 146, 4.2, 4.9 |
| At the news: $M and animals | 36.0 and 7 | 47.7 and 8 | 34.0 and 9 | 53.8 and 3 |
| Left in month, with $M, animals | 5, 97.5, 10 | 9, 86.7, 16 | 5, 9.5, 13 | 12, 78.2, 3 |
| The same, the animals at their price | $205M | $266M | $152M | $100M |

The follower stops building at the news but for one bargain a month, and saves; the optimiser and the careful one go on
building all year, so their money goes to the island as animals, till the land is full. The careless zoo has the most cash at
the news, having waited twice as long, and leaves last and poorest. The investors' $26M is in every number from the news on,
and the second escape is nearly always a hunter now, which hurts more people than a runner did.

**Escapes and THREAT.** `node tools/play/escapes.ts 24 101`: the same four builders, once at a person's pace and once hurried
(building while paused, the rest at the fastest speed, a whole zoo in 3 to 8 minutes of running clock), 192 games in all.

| | before (3423c1563) | after |
|---|---|---|
| Hurried games of the three who care that met two kinds before the move | 0 of 72 | 72 of 72 |
| All 192 games that met two kinds | 114 | 192 |
| Least seconds of play between two escapes at a person's pace; hurried | 244; 249 | 244; 41 |
| THREAT had named the animal that got out: at the last tick | 182 of 478 (38%) | 576 of 576 |
| on that morning at eight | 173 (36%) | 501 (87%) |
| on the morning before | 159 (33%) | 419 (73%) |

What is left between the morning and the escape is the player's own building, fences and feeding, and the animals a sale brings.

**A bargain to want.** Of the months between the first of the closing year and the naming of the island, DinoTopia had an animal
with room for it in all 144 of the follower's and all 288 of the careless one's, in 98 of 144 of the careful one's and in 157 of
288 of the optimiser's. Those two build all year and fill their land; then the assistant says that selling one would make room.

A crash was found by these runs and mended: a pen shut off from the paths by another pen and a ridge let its animal out where
nobody could come to it, and the page stopped (seed 109). Such a pen is not opened now.

**A frame** (`node tools/play/runningShots.ts <dir> 7 follower --cost`, on a rented server with no graphics card and other jobs
on it): the page's own work is 10 to 22 ms with 6 to 264 parties inside. Drawn in software at 1280 by 800 a frame took 184 to
1,337 ms, and mostly 40 to 200 ms more with an animal's card open, whose window draws the zoo a second time. What that is on
a graphics card nobody has looked at.

## 5. Played by hand

By its builder, in step mode on the real screen, from the first morning, at speeds a person would choose. Not by a stranger.

- **Well** (seed 5): asks met on days 1, 2 and 5. Daisybel, painted violet, got out at half past two on day 3 and the keepers led her
  home for $0.1M. A raptor bought for its guests and left hungry (its yard would have spoiled two views) kept THREAT high for
  weeks; the assistant said so each day. It got out in month 5, at noon, in the month the town had been told goodbye, with 760
  people in. It was heard west of the works and not seen; the line of people walking out met it at the gate: three hurt, $2.9M,
  the pen broken. Moved in month 6 with seven animals and $84.7M.
- **Well**, cut short in month 4 (seed 17): the triceratops got out in the same breath as the second ask was met, the MET stamp
  on the screen the chair turned away from.
- **Badly** (seed 12): one gallimimus across the river at the end of a $5.6M path, a stegosaurus on the third day, nothing after,
  nobody fed. The first ask was met on its bridge and the others missed. Nobody touched the control screen: after three minutes
  the stegosaurus went home by itself, four hurt, $3.2M, "They talk about Juniper and the hurt". No offer was answered. The year
  ran out and moved him with two animals and $71.0M, less than the good game had in half the time. On seed 31, played to the
  closing year, rounds were fired at a hungry stegosaurus: $1.6M, and its pen stood broken for ten days, since no keeper reaches
  it to mend it, and the assistant and the card said that.

- **Hurried** (seed 11, `home/zoo-true`): bought while paused, the rest at the fastest speed. Asks met on days 1, 3 and 7. THREAT
  named Basil, and Basil got out in month 1 at half past twelve ($50K); it named Pippin, and Pippin got out in month 3 at half past
  four (two hurt, $1.6M). Both plots and four of DinoTopia's animals bought in months 2 to 4. Moved in month 5 with 13 animals and
  $44.2M. 5 min 17 s of running clock, 1 min 40 s of it in the control room. With nothing to want: 12 s of day 1, 13 s of days 2
  and 3 till the ask was met, 9 s of month 1 after the escape, 11 s of month 3 before the siren, 16 s of month 4, all at the
  fastest speed. The land is full by then, and no bargain can come.

What playing changed, beside small things on the panels:

- The MET stamp on the strip fell anew with every guest who came in.
- Two lines of the assistant's that came together were one: "no dice; they're confirmed" was never seen.
- The closing year's line stood under the trophy, before the bad news.
- The island's own news lay cut off under a card about buses. The post is read first now.
- A broken pen's card said "No path to its front".
- What is in hand near the window's foot had its words under the assistant's.
- "The lab's now reach your pens' back gates" was said while two of three animals went hungry. It names those it reaches.
- A play-test's step took the loose animal's picture in a frame nobody was looking at, and it could not be seen all through
  the escape (`src/game/tech/drawnWhole.ts`). A step's own picture of the zoo is no longer blank.

## 6. What went

- `?desk=1`, the response screen's prototype: its screen, its rules (`src/core/desk`), its words and its tool.
- `?desk=2`, the control screen from the day by the button, and what `day.ts`, `fbFlow.ts` and `fbGame.ts` carried for both.
- `TakesEscape` (`src/game/running/escape.ts`): one screen takes an escape, so nothing stands between.
- The siren's card in the running zoo. The plain address keeps it until the running day takes its place.
- `routePriceM`, which priced a route a second time and wrongly.

## 7. Not done, or not known

- Two fresh players played it from the first morning to the island (2026-12-22, candidate 91, 308 and 394 seconds of running
  clock). Both would play on tomorrow, and for both the best was the first escape and the room behind the screen. What they
  were told falsely or left without is mended by `home/zoo-true` (R283 to R285); no fresh player has played that yet.
- It was played in step mode only. Whether a person keeps up with an escape in real time is not known.
- Frames a second on a graphics card were not measured: the rented machines have none.
- That waiting for a hunter beats chasing it is still not shown (`control-screen.md`); these rules were taken as they are.
- The film crew is three people in the keepers' clothes at the fence of their star, with no camera, and from afar the sign hides
  them. It needs a figure of its own.
- The night, the morning after it and the island behind `?day=run` were not touched and not played here.
- The offers' and the goodbye's numbers are guesses, seen by scripts and one player.

# Running days: the zoo on one clock

Behind `?day=run` (`home/running-days`, 2026-12-22; rulings R245, R246, R247). The owner: "It's not just, like, click
through each day. The days should happen kinda like roller coaster tycoon until they're interrupted by either a small
escape (RTS mode) or the big one".

`&seed=N` picks the site. `&park=compact` (or `sprawling`, `exposed`) opens a test park on the same clock, to its cut and
the night. `&desk=1` sends each small escape to the response screen's prototype.

## 1. What a player meets

- **One clock from the first morning.** The gate opens at 7:30, guests come till 17:00, everyone turns for home at 20:00,
  and the night takes ten seconds. A day is 108, 36 or 18 seconds at the three speeds (keys 1, 2, 3); Space pauses.
  Building goes on at any speed and while paused.
- **Guests are real ones.** A party comes for one pen, walks the path to it, stands at its platform or in the line for
  it, spends, goes on to what else is near while its legs last, and goes home by dark. Each pays at the gate and at the
  stalls, and the cash moves as it does.
- **Keepers** set out from the lab and from every yard at 8:00 and 14:00 and walk the lanes to the pens they feed. What a
  yard costs is paid as they go.
- **The letters do not stop the game.** They come with the dawn, at the side, slow it while they are up and go by
  themselves. An ask is stamped MET as the guest who meets it comes in.
- **The calendar** under the ask: each day is a bar of the guests it brought, the ask a red line across to the day it
  falls due. Today fills as it goes, with a mark for where yesterday stood at this hour and a dashed bar for where the
  day is heading.
- **An animal out** stops the clock. The present card answers it.
- **After the third stamp** comes the news, and the year the zoo has to close runs on the same clock, a month each day,
  with the zoo still open and still built in. Lobbyists, the lease and the move are on it; then the move's last card and
  the island as they stand on `?day=island`.

## 2. The rules

They are in `src/core/running`, with every number in `src/core/data/running.ts`. The stars, prices, breakout odds, bills
and the Act stay the builder's (`src/core/frontback`), untouched.

| Was, when a button ran the day | Is, along it |
|---|---|
| Guests a day by the stars, all at the day's end | The same number, spread over the gate's hours. A pen's draw climbs to it over five hours |
| $0.012M a guest | $0.008M at the gate, and up to $0.005M after each look, by the pen's stars. Measured, 0.0154 to 0.0161 a guest |
| A yard's 0.4 at the day's end | Half as each round of keepers sets out |
| An ask judged at the day's end | Met when the day's count reaches it; late, bridged or missed at nightfall, by the same shares |
| A breakout rolled for the day | The same chance, spread over the hours 9 to 18; one a day at most |
| The first breakout forced on the first day with keepers | Forced at 12:30 on the second day with keepers, if none came |
| Two days a round, grants of 25, 35, 35 | Three, four and five days, grants of 25, 28, 26: the zoo earns the rest |

**The walk counts.** This is the one new rule. A party has legs for 48 to 84 cells there and back. A pen beyond them is
one its guests turn back from, and the word gets round: at worst the pen draws 40% of what its stars promise. So where a
path runs matters, and not only what it costs. The hand's +N has the walk in it, and the advisor says when it is long.

**A save is the log**: each act and each escape's result, with its tick. The same log gives the same zoo. Pausing and the
speeds are not in it.

## 3. What a player reads

- **Better or worse, and why**: one line under the calendar, "▲ 34 on yesterday · Moss is new". It names the one pen that
  did most of it. A click goes to that pen.
- **What held them**: a click on a guest, a path or the gate gets one short line; a pen's card has the same line and who
  came to look today and yesterday. A pen says one thing, the worst.
- **Thoughts** over a few heads, in the gate signs' own pictures: the bowl, the crossed eye, a boot for too far.

## 4. Small escapes: the one place they go out and come back

`src/game/running/escape.ts`. A screen that takes escapes is a `TakesEscape`: it is given the park, the pen, the hour and
the guests inside, holds the zoo still while it says so, and calls `done` once with a `Result` (pen, bill, stun or lethal,
the team's building, guests hurt). The log keeps the result alone. `endEscape` in `rounds.ts` is the only place a result
touches the park.

`home/control-screen`'s `EscapeResult` has a `Result`'s fields by the same names, read from its branch and not run
together. Its `afterEscape` belongs in `endEscape`. The prototype of `&desk=1` was played through this place once, out and
back.

## 5. Measured

`node tools/play/running.ts 40 follower,optimiser,careful 101`: the three scripted builders at a person's pace (9 to 24 s
a click, 8 s a letter), at the first speed, on seeds 101 to 140. The numbers were set by sweeps on seeds 1 to 40, so
these are seeds they had not seen. They are scripts: this says the clock and the money work, not that it is fun.

| | follower | optimiser | careful |
|---|---|---|---|
| The three asks met on day (median) | 2, 4, 7 | 2, 4, 6 | 2, 4, 8 |
| The third ask: a day late, bridged, missed, of 40 | 6, 4, 3 | 2, 3, 3 | 6, 7, 7 |
| The same on seeds 1 to 40 | 6, 5, 3 | 6, 0, 0 | 6, 6, 5 |
| Minutes to the news | 12.6 | 10.8 | 14.4 |
| Of the time, a click worth making is within the cash | 53% | 64% | 62% |
| The longest with nothing to do: median, worst | 65 s, 105 s | 60 s, 105 s | 60 s, 100 s |
| Turned back as too far: median, worst game | 1.0%, 33% | 2.2%, 37% | 1.4%, 22% |
| Animals out: median, most | 1, 5 | 1, 5 | 1, 2 |

The longest nothing is the wait from a stamp to the next dawn. The faster speeds are for it; at the first speed alone it
is at or over the minute that `10-release-quality.md` section 8 allows.

Working out the advisor again, when the cash passes a price or a click lands: 12 ms median, 68 ms nine times in ten, 144 ms
at most (`tools/play/runningHitch.ts`, on a rented server).

## 6. Played by hand

By its builder, in step mode on the real screen, from the first morning. Not by a stranger.

- **Well** (seed 23): asks met on days 2, 4 and 6, an escape on day 4 and one on day 6, through the closing year to the
  move's last card.
- **Badly** (seed 31): two of one animal far off, nobody ever fed, a raptor beside the works, the advisor ignored. Every
  ask bridged and then missed, on days 5, 11 and 18, and on into the closing year. Bowls and crossed eyes came off the
  right pens and the advisor named the cause each time. An earlier bad game on the same seed met the first ask after its
  bridge and was stopped on day 9.
- A first game (seed 12) was stopped as the third letter came, to mend what it had shown.

Mended on the way:

- A pen whose path cost more than the cash was "No room for a gallimimus on our land" (whole-4 met it too).
- An animal out of its pen lost its coat and most of its size (whole-3, whole-4).
- The hand promised guests a walk would keep away, and the advisor said "That should do" while the day fell short.
- Guests still walking at midnight; the date asked for off the end of the calendar; pens under it at the first view.
- The advisor's gold square now comes with its way round (whole-4: "the gold tells the place and not the turn").
- A yard leaves the hand once it stands (whole-3 bought a second one by a click on a name).
- The joke of the closure is no longer spoiled by its own notice on screen behind it (all four).
- Waiting out the closing year was "the best deal in the game and the dullest" (whole-4). The zoo is still built in, and
  once the island is named it draws 15% less each month it stays.

## 7. Not done, or not known

- **A careless zoo ends richer than a good one.** The bad game came to the news with $65M and four animals, the good one
  with $20M and seven: it waits longer, and a bridge lends. The animals go to the island too, so it may even out; not
  measured.
- With nobody fed for twelve days the advisor said the same line about the same pen, and only one animal got out.
- No fresh player has played it. Whether pause and fast are used by choice (section 8 of 10) is not known.
- Frames a second on a real screen were not measured: the rented machines have no graphics card.
- The first escape is forced at the same hour each game, and most often it is the first animal bought.
- A guest who turns back at the gate has paid.
- How the closing year's 15% a month plays was not measured: the scripted builders stop at the news.

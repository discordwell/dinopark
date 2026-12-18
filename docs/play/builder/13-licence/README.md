# Series B and the licence, as a stranger sees them (round thirteen, steps 3 and 4)

`tools/first-half-check.ts` took these frames on seed 16. It used the plain address, a 960x540 window, real
clicks and keys, and a stepped page clock. Every move is the advisor's follower's: the palette tile, R
until the hand faces its way, then a click on the map. Each day runs from its button, and each breakout
is answered with its card's Stun button. The cut comes after the licence's verdict
(`CUT_AFTER_ROUND = 3`).

Command:

```
npx vite build && DRIVE_NO_BUILD=1 node tools/first-half-check.ts .audit/r13/fh4 16
```

It printed "all checks passed" (log in `.audit/r13/fh4.txt`). `r3-stations-held.png` comes from
`.audit/r13/tools/shots.ts`. That script feeds the same run to the page by the rules, holds a station
once four stand, and points at the middle of the map.

| Frame | What a stranger would think they are trying to do |
|---|---|
| `r1-lanes.png` | "The lab's brown lanes are reaching my pens." The lanes are drawn as they are laid. The advisor says "Brown lanes are for keepers: the lab’s now reach your pens’ back gates." |
| `r2-hunters.png` | "The investors want an unspoilt view, and the man wants raptors." The owner's "Personally I recommend..." line opens the round, word for word. The first hunters are in the palette. The pens' signs carry the crossed-eye pennant where works spoil the view. |
| `r2-red-line.png` | "A dilophosaurus here would see the works." The hand draws the red dashed line from the spot to the works that spoil it. The advisor names the lack the first time it hangs: "On Rex’s sign: guests see the works. Keep lanes and yards two cells off its front." |
| `r2-verdict.png` | "Short, but they gave me two more days." This is the first verdict, a bridge, on a card of its own: +2 DAYS, with the new date. The follower meets the round on day 5. This frame comes from before main's R127: the same day is now a near miss (next row). |
| `r2-met-late.png` | "Met, a day late, for $3M." With main's R127 in (a near miss runs one day late), Series B on seed 16 was short by under a tenth on day 4. It got its own card stamped A DAY LATE (the new date, and the advisor's "Met tomorrow, a day late, for $3M; 2 more columns are ours for the day."). The next day's MET carries "a day late, $3M" under it. Taken from `.audit/r13/fh5`. |
| `r3-letter.png` | "The Ministry wants the park run under the Act: these three sections." The letter lists s.4, s.7 and s.14, each stamped. s.7 is the owner's sentence, word for word. The button sits under the sections. |
| `r3-build.png` | "Build a control room first." The palette now holds the Act's buildings, one line per tile, so the Turn tile stays on the window. The control room is lit. The advisor reads s.4 with its stamp. The strip says 0, because nothing counts while the Act is breached. |
| `r3-station-held.png` | "Where does a station go?" No station stands yet, so every path cell is washed red. |
| `r3-stations-held.png` | "Four stations cover the paths." Covered path cells are washed blue, and each station's reach is ringed. On beige paths the blue wash is faint. |
| `r3-built.png` | "Now the shelter." The advisor reads s.14 once the stations are up. |
| `r3-siren.png` | "A raptor is out." The view has glided to Sorrel, and the card offers Stun or Lethal with their bills. |
| `r3-verdict.png` | "Done: 1232 of 1100, MET." The Ministry's letter is stamped. Putting it away is the cut to the night. |

Two things a stranger would find odd:

- After a day the follower ran while s.14 was unmet, the advisor now says "Day 6: 1148 guests came; none count until the park meets the Act." Before this round it said "0 guests of 1100" with no reason.
- On the hand's ticket, a taken cell now says whose it is ("PEN HERE", "PATH HERE", "LANE HERE", "BUILDING HERE"). Stranger G met a bare "TAKEN" on a pen's own grass.

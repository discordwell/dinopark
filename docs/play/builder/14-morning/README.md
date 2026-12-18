# From the night's ending to the last card (round fourteen)

`tools/first-half-check.ts` took these frames in its part 4, on seed 2. The command was
`DRIVE_NO_BUILD=1 node tools/first-half-check.ts .audit/r14/fh4 2 --from-cut`, run on the tree of 1d3fcd1a.
`--from-cut` writes the follower's run to its cut into this browser's save. The check then opens
`?attack=key&seed=2`, presses Continue (the night again, from its cut) and presses N. N is the test door's
key that ends a night as contained, with one of the detail at a station lost. After that every step is a
click, as a player makes it. It printed "all checks passed" (log in `.audit/r14/fh4.txt`).

| Frame | What a stranger would think they are trying to do |
|---|---|
| `r5-ending.png` | "Contained. The park sold, I keep 0%." The card's words are gameplay's own. Its one button reads "To the morning". The line under it now names that button too. |
| `r5-morning.png` | "It's morning in my park, and the underwriters still want 1500 by day 16." The same park, the same day 14 and the same strip. The advisor's one line: "Morning. A broken pen mends at the day's end once it is seen and fed." No card explains the night. |
| `r5-morning-station-near.png` | "Marsh is gone." A wreath with the name stands at the station Marsh waited at. |
| `r5-morning-broken-near.png` | Twelve pens are broken. At this zoom a stranger sees almost nothing of it. Each broken pen has a tipped board and one patch of dirt with a barrier across its camera side, and both are a few pixels wide. Two notches in, the patch reads (`.audit/r14/shots/z4.jpg`). |
| `r5-morning-day.png` | The day run after a keeper yard placed by the advisor's click. All twelve pens were mended by its end. |
| `r5-bell.png` | "Met, a day late, $3M." The underwriters' verdict at the bell, after an A DAY LATE card on day 16. |
| `r5-last.png` | "The float is done. The park is yours to build on." It shows the guests a day the bell counted and the six parties' seals, with the one missed faded and struck. Its button reads "Back to the park". |
| `r5-open.png` | "I can keep building." No strip and no Run the day. The palette works. The advisor's last line is the bell's. |

A player who walks away at the morning last sees `r5-morning`. A reload brings back the first screen's
"IPO, day 14. 14 animals in the park. The morning after." and Continue. A player who plays to the bell
last sees `r5-open`: the park with no ask and the bell's line.

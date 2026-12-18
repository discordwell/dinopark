# The card before the morning, and a broken pen at the opening zoom (round fifteen)

## The card between the night and the morning

`ending-card.png` comes from part 4 of `tools/first-half-check.ts` on seed 2
(`DRIVE_NO_BUILD=1 node tools/first-half-check.ts out/fh1 2 --from-cut`, on 22fc5854). The check opens the run
saved at its cut, presses Continue, then N (the test door's key that ends the night), and reads the card:

    Contained
    You drew the headline home and held the gate.
    The dead
    Okafor died in the cull.
    Reyes died in the cull.
    Dana died in the cull.
    Marsh died.
    [To the morning]

The card no longer shows a valuation, a share, a count of saves, or a line for each survivor. The bell is still
ahead, so nothing has been sold yet. "Marsh died." has no cause because the door's N ends the night without a hit.
On a night that is played, the cause is gameplay's clause.

## A broken pen from where the view opens

`tools/morning-frames.ts` opens each reference park's morning at 1280x800 with the test door's
`?park=<name>&morning=1` link and takes one frame once the opening view has settled.

| Park | Broken | Before (round fourteen's drawing, on 22fc5854) | After (81ebc6f4) |
|---|---|---|---|
| compact | 8 of 10 | `compact-before.jpg` | `compact-after.jpg` |
| sprawling | 10 of 12 | `sprawling-before.jpg` | `sprawling-after.jpg` |
| exposed | 12 of 13 (cut at its bell: the last card is up) | `exposed-before.jpg` | `exposed-after.jpg` |

**Before:** a broken pen showed a tipped board the size of a whole one. Its empty stars were grey, and one repair
patch on its camera side was a few pixels wide. From the opening view, a stranger could not tell a broken pen
from a pen that has no stars yet.

**After:** a broken pen's ground has a red wash (`FB_VIEW.brokenWash`, opacity 0.3) until the pen mends. Its board
is drawn 1.8 times larger (`FB_VIEW.brokenSignScale`) and raised with it. On sprawling, the two whole pens (FENNEL
and SPROUT) are bright with three gold stars, and the ten broken pens are dulled and red. That difference shows
without being told about it.

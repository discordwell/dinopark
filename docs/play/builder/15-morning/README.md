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

| Park | Broken | Before (round fourteen's drawing, on 22fc5854) | After (art/morning2 placed, on 36f15e39) |
|---|---|---|---|
| compact | 6 of 10 | `compact-before.jpg` (8 of 10 then) | `compact-after.jpg` |
| sprawling | 8 of 12 | `sprawling-before.jpg` (10 of 12 then) | `sprawling-after.jpg` |
| exposed | 9 of 13 (cut at its bell: the last card is up) | `exposed-before.jpg` (12 of 13 then) | `exposed-after.jpg` |

The counts fell between the two runs because main changed the reference nights (core's R130 report and the
merges since), not because the drawing changed.

**Before:** a broken pen showed a tipped board the size of a whole one. Its empty stars were grey, and one repair
patch on its camera side was a few pixels wide. From the opening view, a stranger could not tell a broken pen
from a pen that has no stars yet.

**After:** art/morning2's pieces, placed as its packet says ("The morning after"):

- The board of a broken pen has a red strip and three hollow stars, and its disc says what to do: a gold hammer
  when the pen is seen and kept (it mends at the day's end), cream crossed planks when it lacks a path or a bowl.
- One side of the fence is cut and boarded (`brokenRun`: `prop.repair` and the trampled bank).
- A building where a keeper died carries wreaths with the names and a flag at half-mast (`memorialPieces`).
- The boards and scene banners are seated clear of each other at every zoom (`spaceSigns`).
- The morning opens on the whole park, fitted and centred in the room beside the palette.
- From 135 m half-height out, wire fence is drawn as its far variant and the day's ways are drawn as one batch
  (`batchWays`).

The round-fifteen red wash and the 1.8 times larger board were stand-ins until the art came. Both are gone.
On compact the park is wider than the widest zoom beside the palette, so the leftmost pen's board stands at
the palette's edge. The exposed frame shows the last card, and the palette appears when the card is put away.

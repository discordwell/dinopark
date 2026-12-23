# What he built, at night (R287, R294, R320 to R323)

For: whoever builds on the night, and the owner. `home/night-uses`, 2026-12-23. By day nothing hints at any of this.

**Play it:** `/?day=run&seed=5&played=careful&days=9&lines=good&gardens=full&cut=door`, a scripted builder's zoo cut to its night at once, at
the guard's post. `gardens=full` lays all of the garden; without it he has laid his own. `cut=room` begins in the control room, `cut=51.6,411.6,135,5.2`
stands him at those metres, looking that many degrees round from north, that high up (a station's deck). Saved nowhere
(`src/game/running/ownNightPage.ts`). The nearest station is north-west of the post: its lamp is a point of light over the bank.

A park with nothing of his has the night it had, tick for tick: five nights of 14,400 ticks compared with the commit before this.

An area of the island with a gondola and a garden is cut the same way (tried on the landing, the stables, the safari, the aviary and the hatchery with the full garden: every place is reached).

## His scenery

It stands where he put it, to the metre, solid at the heights it is drawn at (`src/core/breach/ownScenery.ts`, numbers in `src/core/data/ownNight.ts`).

| | At night |
|---|---|
| hedge, wall | hides one who stands; one creeps along it |
| statue, topiary, stall | a body to be behind; a hunter that lost him looks there. The statue has its animal's name on it, in the rain |
| trees, flowers | leaves one goes in among, seen into from 3.5 m |
| fountain | hides one who is down. Seven in ten still run, and within 11 m of one his steps carry a quarter as far |
| lamps | burn all night and show whoever stands under them |
| arch, planted roof, bench, and what stands in the pens | stand; under a roof it does not rain |

Nobody is shut in by it, in four steps:

1. Before the night is laid, a hedge or a wall that shuts ground in is torn open where the way through is shortest.
2. The land digs nothing near a piece and keeps its ground level.
3. What stands across the only way to a hatch, a gate, a station, the radio or the town is broken.
4. Where his things left a yard or a court no ground for its ramp or its steps, or a hatch no road, those about it lie down and the night is dug again (`ownAbout`).
   Scripted nights found this: three of twelve never ended. In eight zoos of eighteen one could drop in and not walk out. Now one is left, a court
   beside the guard's post whose way out is its keepers' gate, and in one a drain leads into a pen one way.

A broken piece is a gap in a hedge or a heap, and never gone. In eighteen fully furnished zoos 0 to 13 pieces of 190 to 330 lie broken.

## His gondola

**It stands** (`cableways.ts`): stations with a deck 5.2 m up, a stair, a keepers' ladder, room beneath beside the motor's house, one lamp that burns and
a lever under it; towers with a ladder and a board, from which one sees over the mist and is seen against the sky; the cable; and the cabins where they
stopped. It hangs lower than by day, for by day it passes over houses drawn far over life size. No tree of the land's stands in its way.

**The ride** (`ride.ts`). The lever is a job's: it sticks twice, 3.8 s in all. A horn, heard 80 m off, then the motor. The nearest cabin comes at 3.6 m/s, waits
18 s, and carries him at 2.4 m/s to the next station. It is lit and hums. He goes nowhere else with it, and it opens nothing.

- Down behind its side nothing on the ground has him in its eyes, and he sees the rain and the roof. Standing he is seen from 12 m off and farther. At the side, looking
  down, he leans out over it and sees what is straight below.
- What hears it: the nearest calm pair within 45 m goes along on the ground, one of the two on each side, calls every few seconds, stands still where the cabin stands still, and waits by the
  stair where he gets off, 32 s, or 55 s if it had him in its eyes. Seen up there, a second pair goes to that stair, and every pair that sees him comes along.
- Where a bank rises to within a bound of the cabin a hunter that sees him may leap at him. It growls first, as anywhere.
- Once a night, and never on a first ride past fewer than three spans, it dies near a tower: dark, swinging, 24 to 38 s, and goes on by itself. He may take the cable instead, hand over hand to the tower, and the ladder down.
- A drop of 3.9 m or more hurts as a bite does. A deck has no rail where the cabins come in.

A cabin is a number in the night's state (`BreachState.cables`), never a solid, for the walking net is made again with every change of solids. The state is plain data: kept aboard, it goes on aboard.
A lost night begins again on the ground with the line still, and what died does not die again.

**One rule for whoever is off the ground** (`aloft.ts`): farther than 3.2 m over it he is out of what is done on it. He is not healed over a station, not in a pen, turns no hatch, and a large
animal's jaws come as high as 0.86 of it. Each place that asked only the ground plan has its test.

**The printed map** shows the cable, the towers, the stations and the line's name in the line's own colours (`src/game/paper/brochure/rides.ts`). It does not say that it runs.

## What it does to a night

`node tools/play/one-night.ts --policy=sneak --places=own` (scripted builders' zoos with gondolas and the full garden; `bare` is the same zoos with neither). `rider` is the
sneaker who rides once where that saves him 45 m of walking or more, `rides` one who rides at the first station near.

| 18 zoos, three builders, at most 45 minutes | out | minutes, the middle one | hurts a night | men lost | minutes near a hunter | of them behind something of his |
|---|---|---|---|---|---|---|
| bare | 16 | 23.0 | 6.0 | 1.2 | 10.6 | 0 |
| his garden and gondolas, no ride | 16 | 21.2 | 4.1 | 0.5 | 8.8 | 0.4 |
| the same, and one ride | 16 | 23.3 | 4.4 | 0.9 | 11.3 | 1.1 |

- **Hurts stay in R262's band** of two to five. His things do not lean them one way: on the zoos as they were before a merge of the same day the bare ones had 2.4 and the
  furnished 4.1; on these, night by night, the furnished differ from the bare by -1.9, give or take 1.0.
- **The ride** saved that much walking in 15 of 18 nights, and he took it. It carried him 2.4 minutes, something went along below every time, it died in 3, and in one of the fifteen he was
  hurt between the lever and a minute after he got off. It is safe, and slow: against the same night on foot minutes +2.0, give or take 1.6, for he waits for the cabin and then on the deck
  until what waits below has gone; hurts +0.3, give or take 0.4. Of the twelve such nights that ended both ways it was quicker in 1 and he was hurt less in 2 and more in 6; in a run an hour
  before, on nearly the same rules, quicker in 2, hurt less in 5 and more in 4. So it is worth it in some nights and never the way to win. To make it worth more: `CABLE_RUNS.comes`, `FOLLOWS.waitSeconds`.
- Taken at the first station near whichever way it goes (`rides`, 12 zoos, before the merge) it costs eight minutes and a hurt.
- Without his lamps he was hurt 3.3 times where he was hurt 4.1 with them (18 zoos, before the merge); without hedges and walls 3.1; without gondolas 3.9. A single night differs by more than that.
- Two nights of 18 do not end, in the bare zoos as in the furnished: the scripted player's own trouble, as before.

## Pictures and tools

`node tools/look/own-night.ts OUT` takes each piece; `node tools/look/own-ride.ts OUT` rides a line and looks about; `node tools/paper/print.ts --parks=zoo-5` prints the map.

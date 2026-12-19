# The island screen, round three

Taken on lane/island at 9ed01d9f (step 1 and step 4 frames, `node tools/island-shots-3.ts`) and e707fa49 (step 3 frames, `node tools/island-screen-check.ts --only=players --shots=<dir>`, the six scripted players at seed 1 driving the screen's own buttons to the cut). 1280 by 800, through the test door `?island=1&seed=N&headless=1`.

## Step 1: the eight mends

| Frame | What it shows |
|---|---|
| 1a-month-one | The corner and the letter count months from 1: "Month 1", "by month 5". |
| 1a-letter-met | The met line in the same count: "Month 1: 34 of 30. Done." |
| 1b-land-held | Held wild land shows what it adds, from the rules (`take.adds`): the gallimimus head with the number its plants feed, "View ×0.56", and a mark for a resort next door. |
| 1c-chip-band | Each chip has its band under it: eleven cells, 3 to 7 green, with the number's place marked. |
| 1d-hunt-hover | Hunt's hover shows the pay at the keep Hunt sets ("+$26.2M a month"), and the sign dashed at that keep ("12 → 9", "9 → 3"). |
| 1d-keep-lower | Hovering the keep's − shows what the lower keep does before the click: the sign dashed at keep 2. |
| 1e-far-signs | The far map's signs show each kind's head with its count and arrow, plus the chip's number on its scale. A zone too small to read shows only its pin. |
| 1f-roam-beside-resort | A roaming herd keeps off the resorts (`herdFree`, with its regression test in islandScene.test.ts). |
| 1g-coats | A painted zoo lands painted: each pen's animals wear their crate's coat through art's `setCoat`. The pens are small, so the coats are hard to see. |
| 1h-next-crate | After a crate opens, the next one stands under the pointer. |

The landing's price is said once, on the builder's move card (lane/builder ab323ce1), so the island shows none.

## Step 3: step 10's arrivals

Each one appears the first time the rules offer it. The count is of words with letters, as drawn.

| Arrival | Frame | Words on screen | Stand-ins |
|---|---|---|---|
| The hunter and his quest | 3-noSafari-hunter, 3-noSafari-tick | 37: his line (the owner's, 21 words), the assistant's "He'll start smaller. Set a zone to Hunt and give him a raptor.", and "Can be hunted" on the tick. His ladder shows heads and prices, no words. | His face is the Hunt setting's mark, lit (asked of graphics). |
| Kill money where it is earned | 3-optimiser-kills | 0: a "+$NM" drop over the hunt zone at the month's end, and the quest's pay under its panel | none |
| The restaurant | none taken: no scripted player builds one | 14: "Restaurant", and "Dinosaur on the menu! It serves six a month from above your keep." Its takings drop over the first restaurant's zone. | no frame |
| The stable and riding | 3-neglect-riding, 3-optimiser-riding, 3-neglect-riding-close | 12: "Stable", and "A stable lets guests ride the big ones, four or more." The stable stands in the zone. Riding is a stable mark beside the zone's pin on the map. Close up there is no pin, so the mark was missing from the first two frames. It now stands on the lit Roam button (3-neglect-riding-close, taken after the fix). | none |
| The T. rex lot and what asks for it | 3-follower-rex-asked, 3-follower-rex-penned | 11: "Guests on the drive all ask for a T. rex.", plus "Tyrannosaurus" on the lot. The T. rex head stands beside the investors' letter (the rules' `bar.next`). | none |
| The investors' letter | 3-follower-investors | 10: "The investors: N of 200 guests in beds a month by month M", under the investors' own seal and edge colour | none |
| After the third letter | 3-follower-the-bell | 0: the rules' bar goes straight to the night (`TopBar`), and the screen draws no bar for it | none |
| The Ice Age on a high zone | 3-follower-ice-asked, 3-follower-ice-marked | 16: "Mammoth ground", "4 of 7", and "Mammoths land in six months. Mark out their ground on the high land." The high zones glow while one is being chosen, and the chosen zone gets a mammoth pin. | none |

## Step 4: the bell and the morning

| Frame | What it shows |
|---|---|
| 3-follower-the-bell | The bell's last frame. The bars are gone, and nothing on screen names the night. |
| 4-morning-plane, 4-morning-town | The morning after the plane and after the town (core's `islandMorningAfter`, the follower at seed 1, a night that cost two of a pack and one penned animal). The losses stand on their own zones ("head −2", "head −1") until the first month's end. The top bar shows the rules' bar after the morning: the investors' letter, still open, with the mammoths beside it. |

## A second pass, as a stranger told nothing

These are my own answers. I looked at the frames above in order and read only what is on them, but I am not a cold player: I know the rules. A cold stranger should still play it.

- **What is this island for?** To fill beds. The top bar always reads "N of M guests in beds a month by month K", and the resorts and the plane say the rest. Why guests come is never said, though: the switch's pay lines and the "+9" over the zone are the only hints.
- **What am I short of?** Guests for the letter, and later cash. The hover's "40 wanted, 40 beds" says beds are the limit, but only on a setting's hover. Nothing on the map says "short of beds".
- **What did that letter want, and did I do it?** The letter says it in one line. When it is met, it says "Month 11: 101 of 100. Done." under its seal, then the next party's letter takes its place. The bridge and a miss are told by the assistant. The investors' T. rex is a head beside the letter with no words. Unless I read the assistant's line, I would not know that buying the lot is what it asks.
- **Is 2 a good Security number?** No. The band under the chip shows 2 left of the green cells, so it is low. The band does not say whether low means dangerous or dull, but the assistant's first line ("most comfortable between 3 and 7") does, once.
- **What would I do next?** Buy the next zone, since the price and what it adds sit on the hold, and set it to Tours. The build bar's lit pieces are gold-edged. With three rows of buttons under a selected zone, the bar covers the bottom third of the zone, and its lower rows look like a second, unrelated bar.

## What is not in these frames

- The restaurant's arrival. None of the six scripted players builds one at seed 1.
- A broken pen at the morning (core's `PenView.mendsAt`). The screen does not draw one yet.
- Section 20's medians over more than one seed. The players check defaults to one seed each (`--player-seeds`).

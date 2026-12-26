# It says so, and in time

Ruling R380 (`home/plain`, 2026-12-26). A player of action games with a short temper loved the zoo ("you build your own trouble, then you have to run it") and was near closing it
twice, at 6 and at 7 of 10: both times for an order that was refused with a noise and no word, the second under a bright "Build it $46.2M". What he had saved two days for had
no ground on his land, and nothing had said so while he saved.

## The rules

| | |
|---|---|
| **No press is refused without its reason** | One sentence for each refusal the rules know (`src/core/view/noWords.ts`, and `src/game/areas/isleNo.ts` for the island's own), said in a box beside what was pressed (`src/game/builder/no.ts`), with what would do instead where there is something. For want of money: how much is missing, and what a day brings. |
| **A button that can do nothing now says so before** | It is grey, carries its reason (`cannot`, `unpaid`) in place of `disabled`, tells it while it is pointed at, and answers a press with it. A test finds a grey button that keeps its reason to itself. |
| **A ride's own check asks what the rules ask of the whole** | What hangs or runs over a square already is asked piece by piece (`src/core/frontback/overhead.ts`): a cable over glass, a track over a tower or a walk, the path that has to be laid to a station. The hand names it, the card of a whole drawing says which piece, and the map marks it. Nothing is refused for a cable or a track that was wrong before. |
| **What has no ground says so on its row** | Money aside, with what would make some and its price: the land next door, or one of his animals moved (`src/core/view/roomFor.ts`). Where none of the animals fits, it is said once over them, and the rows are only grey. A ride that takes the last room for an animal in the shop says so before it is built. |
| **Nothing moves under the hand** | While the pointer rests on a card, what it is on stays there. The map goes aside for a card only from under it and by no more than it must (`asideFrom`). Between a press that asks "sure?" and the one that answers nothing moves. With something in hand the map moves only by his own hand; a star at the edge points to gold that is not to be seen. |
| **Who goes and who comes is said before he pays** | Other cabins are chosen, told, and then paid for: "68 more from families, 50 fewer of the bold: 17 more guests a day in all." |
| **A picture over a head is told once** | By the first who has it, over that head. Pointed at it tells as before. |
| **Nothing much is given away at one press** | More than one animal, or a thing worth more than a tenth of the purse, is asked about first: by its button, or beside it, with what it brings (`src/game/areas/gives.ts`; the question sits in the one place every act of the island's page goes through). A herd is sold by a number he steps, and is had back the same day. |
| **What takes his money has its row** | The lease's share of a day stands under the clock as it is taken, and is told the first time (`leaseShareOf` in `src/core/areas/day.ts`). |
| **A wish says what of it is still missing** | "Their rails are 7 squares apart: 3 at most" (`missingOf` in `src/core/areas/parties.ts`). |
| **What the assistant finds missing he says once** | And again only where something else is missing. |
| **What is in the hand goes first** | Escape drops it and leaves the card open; taking something in hand shuts a ride's card. A riding loop is emptied by it, and a right click takes back the last click whole. |
| **What was just set down on the island goes back whole** | While the clock stands, and for 12 seconds of it going on, as a ride does (`src/core/areas/undo.ts` `goneOn`): not after a dawn, a letter or an animal out. |
| **A rail is asked for on a day that costs something** | The last day of the letter that lies open, and only when that is near (`src/core/areas/partyAsks.ts`). |
| **On the island a pen's own things are for looks** | Rack, pool, shade and post cost nothing there and bring nobody (`forLooks` in `src/core/data/scenery.ts`). All four had cost $0.9M and brought 0.7 of a guest, $53K a day (144 pens), and new pens were left bare. |
| **The control room draws how sure a shot is** | The line from the men to the animal is whole while it stands, in strokes while it walks, in dots while it runs. After a miss a word says why; one that goes home by itself says why (`src/core/control/crew.ts` `aimsAt`, `homeFor`). The arms not chosen read as a choice, and say when nobody is left to fire; with nobody left to send and nobody to get out, the clock runs three times as fast. No rule changed for it. |
| **No letter asks him to undo what he made his own** | One he has named, painted, dressed or cut in stone is never named as the one to move for a viewing tower. |

## Before and after

| | Before | After |
|---|---|---|
| Orders a ride's own check took and the rules refused, on 12 zoos and 2 islands (`tools/play/orders.ts`) | 1,579 of 12,829: gondolas with glass 1,277 of 2,772, coasters with glass 129 of 1,287, other gondolas 170 of 4,639, other coasters 3 of 2,032 | 0 of 11,430 |
| Presses tried on 12 zoos (57,668) and 8 islands (130,938) that the rules refuse (`tools/play/refused.ts`) | in the zoo a noise, on the island a few words at the window's foot | each has its sentence, at the button |
| A diplodocus without any ground on our land (`tools/play/noRoom.ts`: 4 zoos) | in all 4, nearly always before there was money for it, and not said | said on its row |
| Presses on an island that give much away and ask nothing first (`tools/play/refused.ts`: 4 islands, 376 hours, 83,504 presses) | 2,417 of 9,693 | 0 |
| Towers for a gondola's glass that the hand set on its own station | 38 of 1,501 | 0 |
| How far a button that asks "sure?" goes before the second click (`tools/play/steady.ts`, one zoo) | 14 and 7 pixels | 0 |
| How far the map goes by itself: for a pen laid open; for a gondola's card from the list; for the first piece of the garden in hand | 288, 836 and 124 pixels | 0, 406 and 0 |
| Of the rails asked for, those with which he is short of the open letter's number (`tools/play/wise/asks.ts`: 24 islands, 28 days) | good builder 53%, rich 55%, first-timer 20% | 71%, 68%, 67% |
| A coaster sent along from the zoo, stood again as it was | the way to its door, and its whole chain once more: some $2M | the way to its door |

The first-timer's great evening (D108) was thought to come a day and a half later since R378. It does not: only 10 of the 24 had it within the 20 days that were compared. All 24, played on: day 27 before R378, day 27 now,
0.1 days later seed by seed.

Undo: `no.say` a sound; `noRoomOn` and `noRoom` empty; `standing` in `overhead.ts` empty; `asideFrom` returning nought.

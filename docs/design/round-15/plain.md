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
| **What has no ground says so on its row** | Money aside, with what would make some and its price: the land next door, or one of his animals moved (`src/core/view/roomFor.ts`). A ride that takes the last room for an animal in the shop says so before it is built. |
| **Nothing moves under the hand** | While the pointer rests on a card, what it is on stays there. The map goes aside for a card only from under it and by no more than it must (`asideFrom`). Between a press that asks "sure?" and the one that answers nothing moves. With something in hand the map moves only by his own hand; a star at the edge points to gold that is not to be seen. |
| **Who goes and who comes is said before he pays** | Other cabins are chosen, told, and then paid for: "68 more from families, 50 fewer of the bold: 17 more guests a day in all." |
| **A picture over a head is told once** | By the first who has it, over that head. Pointed at it tells as before. |
| **No letter asks him to undo what he made his own** | One he has named, painted, dressed or cut in stone is never named as the one to move for a viewing tower. |

## Before and after

| | Before | After |
|---|---|---|
| Orders a ride's own check took and the rules refused, on 12 zoos and 2 islands (`tools/play/orders.ts`) | 1,579 of 12,829: gondolas with glass 1,277 of 2,772, coasters with glass 129 of 1,287, other gondolas 170 of 4,639, other coasters 3 of 2,032 | 0 of 11,430 |
| Presses tried on 12 zoos (57,668) and 8 islands (130,938) that the rules refuse (`tools/play/refused.ts`) | in the zoo a noise, on the island a few words at the window's foot | each has its sentence, at the button |
| A diplodocus without any ground on our land (`tools/play/noRoom.ts`: 4 zoos) | in all 4, nearly always before there was money for it, and not said | said on its row |
| Towers for a gondola's glass that the hand set on its own station | 38 of 1,501 | 0 |
| How far what is under the pointer moves, and the map for a card (`tools/play/steady.ts`) | see the lane's notes | see the lane's notes |

Undo: `no.say` a sound; `noRoomOn` and `noRoom` empty; `standing` in `overhead.ts` empty; `asideFrom` returning nought.

# One island

Behind `?areas=1`, and behind `?day=run` once the move is made (`home/one-isle`, 2026-12-22; rulings R281, R282). It makes one
island of three branches: the days, the move and the escapes ([isle-days.md](isle-days.md)), the cliffs
([heart-cliffs.md](heart-cliffs.md)) and the hatchery ([heart-hatchery.md](heart-hatchery.md)), on the zoo that runs by itself
([one-day.md](one-day.md)). (measured) is from the tools named; everything else about a person's hour is a guess until people
have played it.

The owner: "the island is much larger, ofc, since the big escape only happens after you switch locations"; "the precon zone +
built zoo per area is intended to inentivize the player to build their own future levels"; "The days should happen kinda like
roller coaster tycoon until they're interrupted by either a small escape (RTS mode) or the big one".

| Address | What it opens |
|---|---|
| `?areas=1` | The island as a scripted zoo lands on it, or the one saved in this browser |
| `?day=run&seed=7&at=move` | From the running zoo's last card, as played below |
| `?areas=1&seed=5&days=16` | Five hearts, built by a scripted player |
| `?areas=1&seed=2&days=36` | All eight areas |
| `?areas=1&seed=5&days=16&big=1` | The same, on the evening it all goes |

## 1. What was joined, and which of two was kept

| Two branches had | Kept | Deleted, and why |
|---|---|---|
| A clock | The zoo's: a day is 108, 36 or 18 seconds | The hatchery's months. An egg every second day, a day under the lamps, three in the yard; the nest work is done at four hours of the day and not all at dawn, so something hatches while one looks |
| Guests that walk | The days' walks (`walks.ts`): a party goes to what it came for and pays there | `guestWalks` and its test. The nursery is now places along its rail that parties walk to |
| A card for a clicked animal | The zoo's | The areas' own card. What only the island knows (from the zoo, a new coat, whom it calls to, whom it sees) stands on the zoo's card as notes |
| Crates | One kind, which waits at the road of its area, or by the plane | The hatchery's own hook for its young |
| A fifth heart, for the hour's tables | The hatchery | `tools/areas/five.ts`, a stand-in with nothing on it |
| Which animal gets out | The zoo's newest rule (R283): the animal THREAT names is the one that goes | The island's draw at each hour, which could send another than the one it had named |
| What a letter pays | The zoo's newest words: "+$14.0M when met" | |

## 2. The hour

`node tools/areas/table.ts 1-10 60 sensible --desk=first-timer --night`, ten seeds, first speed, medians (least to most). The
night takes no time in it. "New" is the first of anything: an area, a kind of animal, a letter, a wish asked, an egg, a flock, an
escape of a kind not met, larger planes.

| | The three joined, untouched | Now |
|---|---|---|
| Placements in 60 minutes | 67 | 91 (80 to 103) |
| Longest time without one, minutes | not kept | 5 (4 to 8) |
| Two-minute stretches with none, of 30 | 8 | 4 (1 to 5); 30 of all 300 |
| Longest time with nothing new, minutes | not kept | 6 (4 to 12) |
| New things in each ten minutes | not kept | 25, 12, 13, 11, 6, 4 |
| Money at 10, 20 ... 60 minutes, $M | 483 at 60 | 1, 0, 9, 2, 7, -9 |
| Guests at 10, 20 ... 60 minutes | not kept | 121, 178, 197, 272, 403, 488 |
| Letters met | not kept | 7 (6 to 8) of 8 |
| Wishes done | not kept | 21 (17 to 27) of 34 |
| Small escapes | not kept | 9 (8 to 11) |
| The big one, minute | 21 | 39 (25 to 45) |

**What was asked for and what is so.** Something worth placing every two minutes: nine stretches in ten; the longest wait is five
minutes at the median. Something new every five: six at the median, twelve at the worst. The gap is at minutes 24 to 30, when
the scripted player saves for the last heart, and after minute 50, when little is left that has not been seen. The last ten
minutes are not empty (15 placements) and the money goes.

| Player | Placements | Empty stretches of 30 | Nothing new, min | Hearts, minutes bought | Letters | Wishes | The big one |
|---|---|---|---|---|---|---|---|
| sensible | 91 | 4 | 6 | stables 1, cliffs 2, hatchery 6, range 22; then high land 30, woods 39, town road 49 | 7 | 21 | 39 |
| hasty | 69 | 4 | 8 | stables 1, cliffs 2, hatchery 35, range 53 | 4 | 16 | 48 |
| zookeeper (one thing at a time, no wishes) | 49 | 6 | 12 | stables 3, cliffs 26, hatchery 42, range at 56 on one seed of ten | 4 | 1 | 57 |

What makes it, all in `src/core/data/areas.ts`; each number was tried on ten seeds against its neighbours:

- **The order.** An area costs its price and $14M for each bought before it. The hearts' own prices lie close (stables $30M,
  cliffs $36M, hatchery $38M, range $44M), so the second and third are a matter of taste, and by hand they came as stables,
  hatchery, cliffs, range.
- **Bare ground (R282).** With every heart bought the scripted player sat on $124M at minute 60 with nothing new to want. Now the
  council sells the high land, the old woods and the town road, from $72M to $100M as they are bought. Nobody asks for anything there.
- **Letters.** Eight. Each asks for more people than the last: 40, 100, 140, 190, 270, 330, 400, 500.
- **Wishes.** One a day from each heart. A heart's people ask in the morning, so there is a reason to look at each area each day,
  and a player with eleven crates no longer meets four wishes in two minutes.
- **What takes the money.** Planes to 760 seats; the big game hunter's two asks, for which one feeds up a pack and then buys a $50M
  tyrannosaur's head; the lease, which takes more of a very large day.
- **The big one.** After four built areas and four letters, so not before the island is an island.

## 3. Played by hand

One sitting from the zoo's last card to the big one, on the real screen, stepping: day 21, 18:55, which is minute 37 of the
island's clock. Two shorter ones on later builds. The account is [one-isle-1](../../play/one-isle-1.md).

## 4. What four players called confusing on the old island

| What they said | Now |
|---|---|
| Everything spent in ten seconds, then fifty of nothing, each month | There is no month. Money comes at the doors all day and each plane lands because of what was placed that morning. The longest wait for something to place is five minutes at the median |
| No way to speed it up | Space, and three speeds |
| The night is not on the island they built | It is on the landing as it was built: its pens, hotels, runway, rocks and water, with the animals that lived there (`cutArea`) |
| THREAT: nobody knows what it promises | It names the animal that will go next, and that one goes. A click takes one to its pen. It stands at nothing for a while after an escape. It says nothing of the big one |
| "Guests see the works": which, seen from where? | Red crosses lie on the ground when a pen is clicked, without picking it up, and in the hand before it is placed |
| The same animal twice draws half; one kind of grazer to a square; dilophosaurus does not eat stegosaurus | Said in the hand before the money goes: "The second here draws less", with how many guests it brings. A lot of hunters says what it eats, and where that is not on the range the hand refuses: "It wants triceratops. There is nothing else on that range it will touch." |
| A restaurant that lowers income | There are none on the island. Every building's hand says what it does to a day's money |
| "Roam" and "Tours" cost $1M to $23M by what they bundle | Both are gone. A range is fenced by the yard, and its herd, its pack, jeeps and guns are bought one by one at the price on the button |
| "+1 +2 +3" with no unit | "+6 guests want to come", "+$1.8M a day" |
| The large orange star; two helicopter pictures | Both are the night's map and ending, not the island's. Not looked at here |
| "No room for a gallimimus" when the money was short | A refusal names its own reason; money says "Needs $12M" |
| Lethal costs more than Stun: why? | Pointed at: "Puts it to sleep, for keepers to lead home", "Quicker and from further off. You pay for the animal" |
| A label and a button said $1.8M, $4.0M went | One price in the hand, path and lane in it, and the bill is that number |
| Prices run out of their buttons; the tyrannosaur lies under the sound buttons | The list is one column with room for the price; the sound buttons are alone in their corner |
| One dead on the card, three on the next | One result of an escape is counted once and is what the screen, the bill, the talk and the pen all read |
| "Animals lost: Velociraptor 4", and still 4 with "-4" | A range shows the heads it has. The dead leave it at the moment |
| "NOT NEXT TO OURS" twice; signs over each other | No signs lie on the ground. A shut pen has one, and a click on it says when it mends |
| "Still in hand for the next" with an empty hand | What the assistant says of a tool is dropped with the tool |
| Path price hidden behind the guests' label on one of four turns | All four turns looked at: each price stands on its own ground, and their sum is in the hand's first line |
| The tyrannosaur is gone from the shop after the night | It is always in the list, dearer for each already kept |
| "unfortuantely" | The owner's own word, in the zoo. Untouched |
| The closing year: "Next month" eleven times | The zoo's, and gone with its running clock (R285) |
| The night's middle with no animal and no sound | The night's; not this branch's |

## 5. What a frame costs

`node tools/areas/cost.ts 'seed=5&days=16'`: five hearts, all built on; 1280 by 800, at midday. Draw calls and triangles are of the
whole frame. The milliseconds are the page's own work in one frame on a rented machine's processor, at the first speed, without the
drawing. **No graphics card was measured**, so frames a second cannot be given.

| View | Draw calls | Triangles | The page's own work, ms |
|---|---|---|---|
| The whole island | 256 | 402,000 | 7 |
| The landing | 267 | 416,000 | 7 |
| The landing from near | 592 | 452,000 | not kept |
| The stables | 311 | 396,000 | 7 |
| The cliffs | 188 | 322,000 | 4 |
| The hatchery | 223 | 373,000 | 6 |
| The open range | 151 | 266,000 | 5 |
| All eight areas built (`seed=2&days=36`): the landing, 387 guests about | 273 | 415,000 | 6 |
| The open range among eight, its herds running | 239 | 444,000 | 9 |

**The dearest thing is the pens that stand in the area one looks at.** Of the landing's 416,000 triangles 233,000 are what stands
there: the pens' own ground 54,000, the raised stands 28,000, the keepers' yards 14,000, and most of the rest the ground with its
pools and paths. From near, the same things in full detail are 441 of the 592 draw calls. Next is the island's own ground, trees and
rocks: 84,000 in every view. Then what moves, 35,000 to 57,000, and up to 95,000 over a range with herds on it. Shadows are 20,000 to
32,000, flowers and stones 20,000 to 35,000. An area that is not looked at is one picture: two triangles and 5.2 MB. So the fifth area costs
what the second did, and the eighth too.

**One mend.** The areas not in view were hidden and still had every object of theirs placed again each frame: with eight areas that
was 5 ms of the 17 a frame took over the range. Only the area in view hangs in the scene now, and the same view takes 9.

## 6. What makes it the game's own island

It is reached from the plain address when these lines say so, and by nothing else:

1. `src/game/main.ts`, `const runningDay = params.get('day') === 'run' && ...`. Make it true for a page with none of the test page's
   words: `const runningDay = !testing && params.get('state') === null && params.get('fixture') === null`. `?areas=` and `?move` are
   asked before it and keep working. That one line gives a new player the running zoo, the move, the island, its night and the
   morning after, in one page and one save (`runDay.ts`, `playRunDay`; from the move, `toIsland`, which opens `playIsleDay`).
2. `src/game/app/plainAddress.test.ts`, "reaches none of the running zoo, and opens it only by its dynamic import behind ?day=run": the
   line that wants `params.get('day') === 'run'` in the page. The rest of that test and all of `areasPlainAddress.test.ts` still hold,
   because the running game is still fetched and not built in.
3. `src/game/areas/isleDay.ts`, `start: withWay(night.act, 'map')`: which night the island opens. `night.act` alone is the older way
   through it.

After that nothing reaches the older zoo (the last branch of `main.ts`, `fbGame.ts`, its two saves), and the branch, its saves and
the sentence on the first screen that offers to continue them can go. A run begun on the older zoo is not carried over. The night on the
island is not saved while it is played (`saving: undefined` in both files): a reload in the middle of it opens the island on its last
dawn. Whoever puts it on the plain address should decide that first.

## 7. Known, and left

- The night from an island at day 22, played by the skilled scripted hands: out of three of six landings in 6, 20 and 24 minutes;
  on the other three they stand somewhere until the 45 minutes are up, killed by nothing. It was four of six at day 12. On the real page
  (`tools/areas/after.ts`, seed 4) the big one, a night of 18 minutes, its card and the next morning on the same island follow each other.
- A pen on bare ground brings few people until a station makes the area safe. The hand says so since the last build and was not played with it.
- The three bare areas have no name for whoever speaks for them, and no letter of thanks.
- The lake is wild and not for sale. Its house is on paper.
- With five hearts the hour's first ten minutes hold 25 new things and the last ten four.

## 8. What the owner has said since

Written while this branch was being finished: "Having nothing to do for a bit is fine; players will want to take some time to plan"; "a
gondola system around the park (you can use it later, yourself!)"; "When you get to the island you'll want to start breeding dinosuars,
so I need a system for that"; "genetic engineering to create dinosaurs with custom styles and slightly different stats"; "the
\"build\" game needs to have a lot of depth to it".

The hatchery is the system for breeding, and a young one's coat of two parents is the first step to an animal of one's own; its numbers are
its kind's, so "slightly different stats" is not there. There is no gondola: the riding loop is the only thing drawn over the ground as a
line, and `src/core/areas/ride.ts` is where a second one would begin. What comes of all this is planned in
[11-something-to-build.md](../11-something-to-build.md), whose R286 also ends the count of empty stretches that section 2 was tuned by. The bare ground is where both would have room. The gaps this page counts matter
less by his first sentence than the kinds of thing there are to place.

## 9. Checks

The typecheck and the whole of `src` and `tools` ran at `ad5982031`: 3,243 tests passed; `tools/words.test.ts` and one of `tools/play/night.test.ts`
ran past their time limits on a loaded machine, and both files passed alone at the merge after it (`0ca56e307`, 19 of 19).

## 10. Undo

R281 and R282 name theirs. Every number is in `src/core/data/areas.ts` and `src/core/data/hatchery.ts`; a change to any of them makes
older saves of the island refuse to open, which the page says.

# The island screen, round four

Taken on lane/island at a9f60994 with `node tools/island-shots-4.ts --out=docs/play/island-screen-4` (1280 by 800, the test door `?island=1&seed=N&headless=1`; the "before" frames are round three's, in `docs/play/island-screen-3/`). The numbers for frames a second are from `node tools/island-fps.ts --played` on dinopark-w2, a software-GL worker with a load of 13 to 18 from other lanes.

## The stranger at the move (`docs/play/move-z`), first

| Their finding | What changed | Proof |
|---|---|---|
| "The frame rate fell from 60.2 to 7.2 fps" by island month 21 | What grew was not the island's elements or triangles but how often a whole picture of it was drawn. Each pen's animals walk, and each of their steps drew the whole island again. On w2 a picture of the month-20 island costs 1.0 to 1.4 s, so from the first pen on the page drew pictures back to back. Now a step waits until the last picture's cost is a tenth of the time since the one before (`ISLAND_LOOK.walkDrawShare`). On a machine where a picture costs a few milliseconds, the walkers still step every half second. | Frames a second on the noSafari player's island, played on one page from its landing (seed 1; the follower is cut at month 15, so noSafari is the player that reaches month 20). Each frame of the island waited out, so the count is frames drawn, not the browser's ticks. Months 1, 6, 11, 16, 20: before (f97c95eb) **60.0, 24.5, 10.0, 11.5, 11.3**; after (3629578e) **59.6, 56.0, 59.7, 60.0, 58.9**. Month 20 is within 2% of month 1. Before, at 15 s windows the island was drawn 0.8 times a second at 1.2 s each from month 11. What grew with the island: 176,779 to 244,129 triangles, 69 to 123 draw calls, and 584 to 858 elements. A picture's cost on w2 ran 458 to 1,418 ms between runs, and the runs disagree with each other as much as the months do. |
| A runway click at the month's turn bought the land behind it (also stranger X) | A press counts only on what lay under the pointer when it last moved. A press on anything else is no press, and its release is no click. A press that starts on the bottom bar releases on nothing behind it. | check:island `--only=hand` "the bar moved under a still pointer": the pointer rests on the fence button, a fence is built, the moat slides under the pointer, and a press there must do nothing. With the guard taken out, the check fails: "cash $34.8M to $24.8M". |
| A met letter swapped silently, and the council's $12M was never seen | Round three had already done this (their play was round two): the met moment on the letter ("Month 1: 34 of 30. Done."), the letter's seal stamped, and the grant rising into the cash. | `docs/play/island-screen-3/1a-letter-met.jpg` |
| "2 more months, and $10M" says neither paid nor given; a miss is a line and nothing more | New this round: the bridge and the miss are moments on the letter, the same as a meet, edged red. The bridge's +$10M rises into the cash, so it reads as received. | 5-bridged-moment |
| "Forest $4M / Click again to buy" stood over the sea after Escape | Escape lets go of land held by a first click. | check:island `--only=hand` "Escape with ... held"; with the fix taken out it fails. |
| The month bar looped on "Month 21" at the cut, and every setting read "$0M" and refused (also the third cold player, `docs/play/island-aa`, at the Ice Age's part N) | The day's end says so. The assistant says "The day is over. Night comes next." in a line that stays until the night takes the screen. No zone opens and no tip shows, and the month bar stands full. Z's "$0M" settings were the rules' night refusals, which are no longer shown. The species' "$0M" was another cause (below). | 5-day-over; check:island `--only=dayover` (seed 6 played to the part that cuts; without the fix it fails four ways); islandClock.test "stands at the end when the day is over". |
| A species button read "$0M" and then charged $16M to $32M (island-aa) | Core's view priced each lot as a drop on the landing, which reads 0 once another kind lives there. Each lot is now priced as the bar charges it wherever it goes. The T. rex lot reads its pen's $31M, not $30M. | view.test "prices each lot as the bar charges it wherever it goes" (fails before the fix: "stegosaurus: expected 0") |
| A drop refused with a sound alone (island-aa) | A herd refused where another kind lives is stamped with who lives there: "STEGOSAURUS LIVE HERE". | islandWords.test |
| The landing line starts lower case | R168: it starts with his "See...". | islandWords.test |

## Step 2: each unexplained thing, settled

Each was settled one of three ways. It explains itself on the screen, it arrives later when it is first needed, or it goes.

| Item | Settled | Frame |
|---|---|---|
| Stranger X's gold "+N" | Explains itself: each "+N" now carries its kind's head, one tag per kind ("+11" after a gallimimus head means eleven more of these). | 2-more-heads |
| The keep's gold "<8" | Already explained itself in round three: hovering the keep's buttons shows the sign at that keep before the click. | 2-keep-suggest-hover |
| Roam and Hunt | Already explained themselves: their hover says what each builds and earns, with the sign at Hunt's keep. | 2-roam-hover, 2-hunt-hover |
| Why Locked earns | Explains itself: Locked's hover shows the heads of the zone's pens in their zoo paint, which are what the guests come for. | 2-locked-hover, 2-locked-landing-hover |
| High land and Town | Arrive later: high land glows with the Ice Age's letter, and Town arrives with the morning's bar. | round three's 3-follower-ice-asked and 4-morning-town |
| The jeep badges | Explain themselves: the jeep is Tours' own mark on the switch, and the pin repeats it. | 2-roam-hover (the switch) |
| "wanted" | Explains itself where it shows: "46 wanted, 40 beds" sets the guests who would come against the beds. | 2-roam-hover |
| The red raptor head | Arrives later, with its line ("Red raptors eat faster..."). | 2-red-head |
| The mouse picture | Explains itself: art's wheel (up closes in, down shows the map) replaces the plain mouse. | 2-first-wheel |
| THREAT | Arrives earlier: it is the zoo's meter, taught by the zoo's own line before the move. | none (the zoo's) |
| The band's direction (mine) | Arrives later: the shelters line under 3 and "Too many guns here" over 7. | none this round |
| "View ×0.32" (mine) | Goes: held land shows art's marks in one row, an eye with six bars for the view and leaves with six bars for the cover. "View" stays only as the eye's accessible label. | 2-view-grass-held |
| The T. rex head (mine) | Explains itself: the investors' wish is art's T. rex in a thought bubble, and the T. rex lot wears the build bar's gold ring while the wish shows. | 2-rex-lit |
| Beds as the limit (mine) | Explains itself: when every bed is full, the resort's mark rings red on the letter's count (the runway's mark when every seat on the plane is full). | 2-beds-full |
| The build bar wrapping (mine) | Goes: the bar names a piece only while it is lit, in hand, or named by the assistant's line. The rest show their mark, what they add and their price, with the name above on a hover. The bar keeps to one row. | 2-build-bar, 2-build-bar-hover |

## Step 3: what the rules give that the screen did not draw

| What | Drawn now | Frame |
|---|---|---|
| A broken pen and `PenView.mendsAt` | Close up, the pen's tag shows its stars hollow and red, with "Month N", the month it mends. From farther away, the pen's mark is ringed red under the zone, with the count and the month. | 3-broken-pen-far, 3-broken-pen-close, 3-pen-mended-close |
| `PenView.stars` | Each pen's tag carries its zoo stars, gold up to its own count and hollow past it. | 3-broken-pen-close, 4-coats-close |
| The land's cover on a hold | Leaves with six bars, one bar for every two small prey the plants hide. | 2-view-grass-held |
| The restaurant arriving | The month after a pack is cut to its keep: the restaurant is lit on the bar with the assistant's line, then built, then its takings rise over the restaurant itself. | 3-restaurant-lit, 3-restaurant-built, 3-restaurant-takings |

## Step 4: painted animals, far and close

Art/island-marks is wired as its packet says (`docs/art/looks/brochure.md`, "Small pictures on the day screen"). A crate's head, a pen's tag head and the pen's animals wear the coat the zoo painted, at 32 and 20 px and from the far zoom. Far away, a painted pen keys its batch only on whether it is painted, so the six tins share one draw.

Before: round three's `1g-coats` (the coats hard to see). After: 4-coats-landing, 4-coats-close, 4-coats-far, 4-herd-coats.

The cost, from `island-shots-4`'s `cost` lines on w2, before art's wiring (e026549b) and after it (a9f60994). The landing close went from 233,010 triangles and 117 draw calls to 232,978 and 131: close, the coat is in the batch key, so each painted kind is its own draw. The whole island went from 219,142 triangles and 115 calls to 218,989 and 109: far, the six tins share one draw. A frame cost 196 to 1,215 ms between runs at the same commit. That spread is w2's load from other lanes, and it hides any cost of the paint, so I give no figure for frames a second here.

Loose herds keep the plain look. The art packet forbids carrying a crate's paint to its kind, so the field for a herd's coat is asked of core (asks/core.md).

## Words put on and taken off the screen

Counted from the frames' logs (`.audit/r4/count.py`, round three's frames against these). Only words with letters are counted.

| Where | Before | After |
|---|---|---|
| The bottom bars, with the keep's hover (r3 1d-keep-lower, now 2-keep-suggest-hover) | 14 | 12 |
| The bottom bars, the landing selected (r3 1c-chip-band, now 2-build-bar) | 14 | 7 |
| The bottom bars, a far zone selected (r3 1f-roam-beside-resort, now 2-more-heads) | 17 | 6 |
| Held land's tip (r3 1b-land-held, now 2-view-grass-held) | "View ×0.56" plus the terrain, price and "Click again to buy" | the terrain, price and "Click again to buy"; "View" is gone, the number is now marks |

Put on: "Month" with its number on a broken pen's tag, near and far; "The day is over. Night comes next." (7 words, only at the cut); "See..." at the head of the landing line (R168); "STEGOSAURUS LIVE HERE" (3 words, only on that refusal); each unlit piece's name above its button, only while it is hovered.
Moved: the bridge's and the miss's lines, from the assistant's bubble onto the letter, where the meet's already stood (the same words).
Taken off: "View" and its number; the names of unlit pieces on the build bar (2, 7 and 11 fewer words in the three frames above). The T. rex pen's tag read the rules' id, "tyrannosaurus"; it now reads the zoo's name, "Tyrannosaurus".

## A second pass, as a stranger told nothing

I looked at these frames as someone who has been told nothing. Here is each word or picture that nothing on the frame explains:

- **2-view-grass-held**: "80" after the grazer's head. Nothing says it is the small prey the plants feed (the label is only for screen readers). The eye and the leaves, each with six bars, read as "some amount of something". The little house reads as nothing.
- **2-build-bar**: "+3", "+2", "+1" on the bare buttons. Until a hover, nothing says these are security points. In the letter, the resort's mark ringed red between "40" and "of 100" is a picture with no word. A stranger may not read it as "every bed is full". The band under "Security 3", with its dark "M" marker, is still unexplained. So are the hollow and gold stars on the pen tags.
- **3-broken-pen-close**: "Tyrannosaurus Month 17" in red says when, but not what happened (that the night broke the pen). The rows of small heads above the resort, with an arrow and "+32", are the sign. Round three explained it on its first hover, not here.
- **5-bridged-moment**: the "+$10M" under the cash is pale green on cream and easy to miss. The letter's words, "2 more months, and $10M.", still do not say whether the money is paid or received. Only that drop says it.
- **5-day-over**: clear. The day is over, and the month bar is full. "THREAT" with its "+" is still unexplained, as the owner wants (his lie).
- **2-first-wheel**: the wheel picture reads as a mouse. Up and down are drawn but have no words.
- **3-restaurant-built**: a button on the build bar with only a picture: the built restaurant, unlit, with nothing to add and no price.

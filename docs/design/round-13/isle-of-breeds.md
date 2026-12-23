# The island of his own animals

Written 2026-12-23 by the lane that joined breeding ([breeding.md](breeding.md)), the bodies ([bodies.md](bodies.md)), the garden
([scenery.md](scenery.md)), the gondola ([gondola.md](gondola.md)) and the island's hour ([one-isle.md](one-isle.md)) on
`home/isle-of-breeds`. Rulings R310 and R311; R330 to R332 in section 7. (measured) is from the tools named.

The owner: "you should be able to do genetic engineering to create dinosaurs with custom styles and slightly different stats!"

| Address | What it opens |
|---|---|
| `?areas=1&seed=7` | The island's first morning, by daylight, with the zoo's animals and the gondola's cabins in their crates |
| `?areas=1&seed=3&days=14&breeds=goal` | Fourteen days on, by a scripted player who breeds toward an animal he drew |
| `?areas=1&seed=5&days=16&bred=1` | An island whose pens hold bred animals |
| `look-bodies.html?shells=1`, `shells=young`, `shells=grown` | Every trait in its shell, on the young one and on the grown one, beside the usual animal |

## 1. What is new when

By the clock at the first speed, 108 seconds a day; the days are those of the hour played by hand (section 6) and of the ten seeds.

| Minute | What is new | Who says it |
|---|---|---|
| 0 | Eight animals in crates, a letter, tabs for animals, buildings, the garden and rides; the gondola's own cabins, name and tune | the assistant |
| 1 | Two of a kind see each other: a nursery, $7M | the head nurse, once they do |
| 2 | Three eggs held to the lamp; they differ in size alone | the nurse |
| 4 | The first out of its shell, and the page of the animal he wants. The next clutch has a marking in it, with the rule | the nurse |
| 5 | The first order, for something somebody here shows | whoever wants it |
| 5 to 10 | The hatchery, with the laboratory in its hall; its six wishes | the nurse, unless he has found the laboratory himself |
| 7 on | A trait nobody has named, in each clutch, one at a time; larger planes; the other hearts | |
| 20 on | The first of what he drew shows two things all over (10 to 24 days) | "Bandit's mask, all over" |
| 25 on | Three that share three things: a breed to name, on their cards, in what guests say, on the printed map | the nurse |

**One voice at a time** (R310). While a letter is up nobody else speaks; a line stands as long as it takes to read, and the next
waits five seconds more; the first letter does not come over a crate that is being set down; a hatching is said when it is news
(the first, one that is nearer than any before it, one that fills an order), and otherwise shown in the *Young* tab. An order
never interrupts: a number stands on *Orders*.

## 2. Two answers to one question, and which was kept

| Question | There were | Kept | Because |
|---|---|---|---|
| Does anything stand between two places? | an animal's own rule over squares (`areas/sight.ts`), and the garden's lines at two heights (`frontback/hides.ts`) | the garden's for what the player lays, under the animal's rule for houses, woods and ridges | a hedge that hides a lane from people and not a mother from a raptor is a rule nobody can guess |
| Which side of a pen is its front? | `front` by hand in four places | `sideOf` | turned pens had their furniture and their guests' sights on the old side |
| What is an animal called that nobody named? | two lists | `names.ts` | two Tansys stood on one island |
| Who lays a gondola? | the zoo's hand; nothing on the island | the zoo's hand, over an area's ground lent to it (`lent`, `site.ts`) | a second one would be another game to learn |
| What draws a crowd twice? | a coat of two colours nobody wears (R278), and nothing for what costs more thought | both: the coat, and a named breed (R311) | |
| Who says there will be eggs? | the nurse, whenever two of a kind stood; and a hunter that looked in kept them from it unsaid | the nurse, who first says who looks in, and what to do | she promised what did not come |

**One of his own leads a herd.** Whoever let a diplodocus or a stegosaurus loose on open ground had a herd of one there for good: no other
kind could join it, and no dealer sold more of these. Now, once one of his own leads, more of its kind are for sale there (four
stegosaurs, two diplodocus) and take after it. That is a herd nobody has who has not raised or named one.

The red ground under a nursery or a pen in the hand lay over nearly the whole landing as soon as two raptors stood there. It lies
now only where somebody would lay but for it.

## 3. Every trait, where it is seen or heard

One record (`genes.ts` `Look`) cuts and colours all of these; none has a stand-in left.

| | In the shell | Young and grown | Card, crate and shop | Board, map, statue |
|---|---|---|---|---|
| Size | a small or a large shadow | yes | picture, words; the pen it needs | statue |
| Colour | the shadow's own | yes | picture, head, words | the plate's head, the map's animal, statue |
| Marking | on the shadow | tail tip, then all over | picture, head, words | the plate's head, the map's animal, statue |
| Crown | its outline | yes; a ruff on a neck that has none | picture, head, words | the plate's head, the map's animal, statue |
| Build | a round or a narrow egg | yes | picture, words | statue |
| Throat | a red light in it | yes | picture, words | |
| Glow | a pale light in it | yes, from dusk | picture, words | |
| Temper | how hard it rocks | how it stands and walks | words, the five figures | |
| Voice | under the pointer | its call, a young one's higher | as its card opens; on the page of the one he wants, at a click; words | |

The breed's name is on the card, on its crate when that is in the hand, on the family's page, in what guests say and on the printed map. A board over a pen has room for
one name of eight letters, which is the animal's own.

## 4. The gondola over an area (R310)

The zoo's own, whole: its hand, its rules, its test ride and its card. What the island adds:

- **Every area is lent to it** as the zoo it was made for (`lent`): the area's ground, the island's money and day. The herds of the
  open range are sights; no post stands on the cliffs' net, in a heart's yard or on the road, and a cable goes over a heart's hall
  from high only.
- **The crate.** The cabins, colours, name and tune of the zoo's best line stand in the *Rides* tab, and the first line laid
  anywhere has them for the price of its towers.
- **It carries as the zoo's does.** Guests who live at a resort ride to pens past their legs; a ride is a sight; the fare is his.
  The house's cost is in the area's upkeep. An animal that gets out under a line is seen from the control room beneath it.

## 5. What it is worth (R311)

`node tools/areas/breeding.ts 1-10 33`, and `11-20`: ten seeds each, 33 days (an hour at the first speed), the sensible scripted player;
medians, the first ten / the next ten (the least and the most of all twenty).

| | toward an animal of his own | whatever comes | no nursery |
|---|---|---|---|
| Clutches; raised | 50 / 53; 48 / 51 | 53 / 55; 52 / 53 | 36 / 42; 36 / 40 |
| Showing two things fully | 10 / 7 (0 to 18) | 0 | 0 |
| Orders filled, and what they paid | 3 / 2, $23M / $20M (0 to 62) | 1, $12M / $6.5M (0 to 42) | none |
| Grown ones sold; eggs sold | $93M / $94M; $47M | $110M / $88M; $53M / $46M | $75M / $77M; $36M |
| Spent on the nursery and the laboratory | $70M / $67M (19 to 130) | $7.8M | none |
| Breeds named | 2 (0 to 4) | 0 | 0 |
| Guests on day 10 | 182 / 180 | 194 / 194 | 195 / 193 |
| on day 15 | 260 / 290 | 320 / 259 | 294 / 295 |
| on day 20 | 360 / 362 | 401 / 372 | 374 / 383 |
| on day 27 | 497 / 516 | 529 / 504 | 529 / 519 |
| Guests at the end | 534 / 567 (492 to 626) | 560 / 570 (441 to 725) | 555 / 568 (492 to 621) |
| A day, the last five | $77M / $78M | $73M / $75M | $79M / $78M |
| Letters met; areas | 8; 8 | 8; 8 | 8; 8 |
| Clicks | 299 / 309 | 284 / 287 | 225 / 226 |

- **Breeding is worth it, and is not the only thing worth it.** The hour ends alike for all three, in guests, money, letters and
  areas: the medians lie no further apart than one ten seeds from the next. Whoever breeds toward an animal of his own has 2 to
  12% fewer guests than one who never breeds on the way there, and ends with up to ten animals nobody else has, two families with a
  name, and the thanks of two or three who asked for something.
- **The animal he drew, two things all over, came on fifteen islands of twenty,** first after some 17 days (10 to 31), half an hour at the
  first speed. By hand two things all over were there on day 13; the frill that was drawn with them was not by day 20 (section 6).
- **What a breeder lags by on the way is neither the laboratory's price nor his time.** At half the price, and again with choices that
  took no time, ten seeds ended the same, so the price stayed. What is left is that a pair is two of a kind, and the second draws half.
- Before R311 he ended with 517 guests against 554 for one who never bred: the second of a kind drew half, so a family of eight
  drew as five strangers do.

**The prices that did it:** one copy of a trait brings 0.3 of the guests two do (it was half); a named breed's four best each draw
as a first, and three things in common make one (it was four); an order pays $7M, $18M or $36M over the animal's price; a buyer
gives 0.6 of a hunter's price and 0.5 of a plant-eater's; an egg brings $0.6M where it brought $0.9M. The nursery is $7M, a nudge
$2M, writing $6M, borrowing $10M, as they were.

**A gondola** (`node tools/areas/lines.ts 1-6 8,16`): a good line over an area costs $7M to $10M and brings 2 to 8 guests who stay; a new
animal there costs $25M to $44M and brings 2 to 7. A keepers' yard that feeds one more pen, near $6M, beats both where there is one to
be had. On one island of the six none was worth laying.

**What a frame costs** (`node tools/areas/cost.ts 'seed=3&days=16&breeds=goal' whole landing hatchery`; with `LINE=1` a gondola is laid
first): the whole island 249 draws, 332,000 triangles and 8.7 ms of the page's own work; the landing 259, 357,000 and 9.2 ms; the
hatchery 267, 415,000 and 8.3 ms, each with some 220 guests on their feet. A gondola with three posts and four cabins adds 2 draws,
2,300 triangles and 0.4 ms. A graphics card's own work is not in these.

## 6. Played by hand

Seed 7, from the landing, by the page's own mouse and keys, with the clock stopped to choose. The animal I drew on day 3 was
**Bandit**: a blue velociraptor, violet down its back, with a dark mask and a triceratops's great frill. The minutes are the
clock's at the first speed.

| Minute | Day | What there was to want | How near |
|---|---|---|---|
| 0 to 4 | 1, 2 | Eight crates, the council's letter, a nursery between two raptors; three eggs that evening; the hatchery | the first young one, a little small |
| 5 | 3 | The page: Bandit drawn, named, pinned. Violet written into an egg | none of it yet |
| 7 to 10 | 4 to 6 | A painter wants a ruff; a gondola from the hotel over three pens; larger planes; Gravel, violet back and dark rings: "the nearest we have been" | 2 of 5 |
| 14 | 8 | Fennel got out, five hurt. The yard full, Saffron sold | 2 of 5 |
| 18 | 10 | The open range; an egg with a dark mask all over | 3 of 5 |
| 20 | 11, 12 | Rusty hatched. Clover took Sorrel's place, and Sorrel went to the painter for $11.9M. The stables, and a loop | 3 of 5 |
| 25 | 14 | Rusty grown: the mask's jar, by itself. Three that anybody would know for a family: **the Bandit** is a breed. The fourth letter met | 3 of 5, and three of them |
| 36 | 20 | The cliffs. Puddle's red throat: four eggs, two may stay. Everything but the frill, in every egg | the frill, which a triceratops must lend |

Asked every ten minutes "is there an animal you invented, how near is it, what would you do next", there was an answer each time.
What I wanted at the end was a triceratops with a frill, for the jar; I had never wanted a triceratops before.

**Mended because of this hour:**

- **Letting an animal with a look loose on a range stopped the game** (day 9). The herd's drawing read its kind back out of a key
  that had the look in it. It was live in candidate 97, and is mended in 98 (`herds.test.ts`).
- A diplodocus let loose was a herd of one that no other kind could join and no dealer would add to (section 2).
- The nurse promised eggs that a hunter's look prevented; now she names who looks at whom, and a hedge in the hand says it helps.
  Where a wood or a house stands between two of a kind she says that too: "Juniper and Sorrel have never met."
- The nursery's red ground covered the landing; the yard said "Gravel looks in" of its own kind; "hatched" was said every other day.
- The strip pointed at a pair and gave no way to put them together; it has the button, and says who is nearest.
- "No velociraptor has a small frill by nature" was all the page said of the frill. Now it names whose it is, who here has a little
  of it, and the dealer can be asked for one.
- Selling a grown one took two clicks every other day. Those nobody has a use for go together with one, by name: none that comes
  nearer to the animal he wants, that an order asks for, or that is one of a breed.
- The egg just written in was gone from the page; it is held to the light, and says when it hatches.
- A young one's card and a sheet lay over the strip and over each other; the view could be dragged out to where there is only sea.

`tools/areas/monkey.ts` came of the first of these: a hand that knows nothing clicks all over the page and prints what stops it.

## 7. Mended after three fresh players (R330 to R332)

`home/isle-mend`, 2026-12-23, from [breeds-1](../../play/breeds-1/README.md) to [breeds-3](../../play/breeds-3/README.md): all
three would have gone on tomorrow, and this is what had annoyed them.

- **A place for what is in hand (R330).** Whatever is held (an animal, a yard, a station, a resort, a nursery), its best place in
  the area is gold with a sign on it, a click on it stands it as it was marked, and *Show me* takes the view there. Where nothing
  would do, the panel says the one click that would make room, cheapest first (a yard moved, something else moved, a yard built,
  somebody crated up, else another area), marks it in blue with *First Rook's pen here* and *Then Basil here*, and does it on
  request. Each proposal is done whole on a copy first, its lanes with it, and nobody who was fed goes hungry for it
  (`src/core/areas/places.ts`; the page looks a few milliseconds a frame, `src/game/areas/placeSeek.ts`). A refusal names what
  is in the way. An animal taken up goes to another area by road without a crate in between (`rehouse`).
- **Nobody who got away is gone (R331).** The pen stands empty with its board, its fence and its look, until somebody is moved in,
  or it is taken down (`src/core/areas/empty.ts`). Two or three days later one of six people who live on the wild ground writes
  that they have seen the animal, with its picture as it was painted and born; it stands on the island's map; men go for it for
  $2M and a tenth of its price, come back in the morning, and bring home four grazers in five, two hunters in three, one tyrant in
  two, oftener each time (`src/core/areas/lost.ts`, `LOST`). One at a time is seen. **Who is still out when the big one comes is in the
  night** (`ParkState.strays`, `src/core/breach/strays.ts`): at its own empty pen, or, from another area, leading a pack of its
  kind, or wandering a piece of open ground, in its coat and with its markings. By day nothing says so.
- **THREAT says who and what to do (R332).** Pointed at, it names the animals that go next, their area and what would hold them; a
  click opens the card that has it. Some 45 seconds before one can come the head keeper says so aloud, once for each animal and
  cure, on no two days running, and only while it is so (`threatOf`, `src/game/areas/isleView.ts`). A station's tile says what it does.
- **How long the whole takes.** The page of the drawn animal says so in days, by the median of 25 futures of the pairs that stand
  (`daysLeft`, `src/core/areas/goal.ts`); a pair is chosen by the chance of the whole and never for a step that makes that worse.
- **Fences.** What was paid for a fence goes along with its animal or comes back, and the card says which; it can be taken down
  again for what it cost.
- **The page.** Crates and young keep their places in the list until the next dawn. An animal's card opens in one place, beside the
  money, and does nothing that costs until the pointer has moved. Signs over the ground take no click while something is in hand. The
  assistant shares the zoo's voice (R328). What still looks in on a nest or the yard is drawn as a red line, the spots that shut it
  out are violet, and the *Young* tab leads there. The line under the calendar says why fewer want to come than at dawn, and why
  rooms stand empty. A lamp lights in the colour of its glass. A full name box says how many letters the board takes.

Scripted islands of 33 days, before (main on the same day) and after (`tools/areas/isles.ts`; the scripted player sends for whoever
is seen). The middle island, and in brackets all of them together:

| | First-timer at the control screen, seeds 1 to 20 | Good, seeds 1 to 20 | Good, seeds 21 to 60 |
|---|---|---|---|
| Guests at the end | 489 (9288); 463 (9067) | 474 (9495); 467 (9111) | 491 (19373); 488 (19343) |
| Money less the loan, $M | -108; -98 | -106; -106 | -106; -106 |
| $M a day, the last five | 71 (1333); 68 (1334) | 70 (1369); 64 (1329) | 68 (2719); 67 (2732) |
| Areas | 8; 8 | 8; 8 | 8; 8 |
| Letters met | 148; 146 | 146; 147 | 304; 301 |
| Lost through the gate, all | 32; 31 | 13; 13 | 25; 28 |
| Brought back, all | 0; 26 | 0; 12 | 0; 24 |
| $M spent on fetching, all | 0; 95 | 0; 40 | 0; 78 |
| The drawn animal, on how many, after days | 15, 16.6; 16, 16.8 | 17, 15.6; 17, 15.6 | 33, 15.0; 34, 15.0 |

A single island goes up or down by a tenth for one letter that comes on another day; over eighty no difference is left.

On fourteen scripted islands, 14 and 26 days old, 880 things were held in hand: 72 in a hundred had a place, 26 one click that makes one,
2 (tyrannosaurs and long-necks) neither, and those are told which area has one. No proposal failed when it was carried out. The looking takes 40 ms in
the middle, spread over the frames, and 160 at most (`tools/areas/places.ts`).

**Played by hand**, seed 7, thirteen days: ten animals on their gold ground in the first morning, three of them after something else was
moved or a yard built; a nursery, and every pair hidden for $2.8M in one click; a big striped long-neck with a violet back drawn,
"about 22 days"; Nettle carried to the hatchery in the hand; Pippin and Rook named by the head keeper on day 7 and out on day 9, left to
themselves on purpose; Rook gone, seen on the road south on day 11, on the map, sent for, and home on day 13. Mended because of it: the
row that hid one pair parted two others; the days left said "two months" of a nearer parent; the letter asked for came a day late; a card's
buttons stood ten pixels lower for an animal with a guest at its rail.

## 8. Undo, and known and left

R310, R311 and R330 to R332 name theirs. Any number is in `src/core/data/breeding.ts`, `genes.ts` or `hatchery.ts`; a changed one makes older saves of
the island refuse to open, which the page says.

- **A borrowed crown is the longest way there is.** Two carriers of another kind, one egg in four, its jar, two eggs written in, and
  one in four of theirs: some two weeks, a hatching at a time. The page says each step as it comes and never the whole length.
- **The breed's worth stands on its members' cards and in one line of the nurse's.** That up to four in one area draw so, and a fifth
  does not, is only in the number on its card.
- **The second of a kind still draws half**, and a pair is two of a kind: whoever breeds lives with that until his breed has a name.
- **An hour by hand was played to day 20** (36 minutes); what comes after was seen on a scripted player's island of day 21 to 23. Of the
  building after day 15 little was done, so the $258M at the end is a breeder's who does not build, not a player's.
- The scripted players of the island lay no gondola and no garden, so what they bring in an hour is known for one line at a time
  (section 5) and not for a whole island.
- **At night the gondola over an area is not there yet** (11 section 6): its stations and towers stand in the park the night is made
  from, and nobody can ride. The nursery at night is a room of eggs nobody has walked.

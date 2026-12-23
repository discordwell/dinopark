# The island of his own animals

Written 2026-12-23 by the lane that joined breeding ([breeding.md](breeding.md)), the bodies ([bodies.md](bodies.md)), the garden
([scenery.md](scenery.md)), the gondola ([gondola.md](gondola.md)) and the island's hour ([one-isle.md](one-isle.md)) on
`home/isle-of-breeds`. Rulings R310 and R311. (measured) is from the tools named.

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

`node tools/areas/breeding.ts 1-10 33`: ten seeds, 33 days (an hour at the first speed), the sensible scripted player; median
(least to most).

| | toward an animal of his own | whatever comes | no nursery |
|---|---|---|---|
| Clutches; raised | 52 (39 to 62); 49 | 55 (43 to 70); 52 | 37 (25 to 40); 35 |
| Showing two things fully | 6 (5 to 11) | 0 | 0 |
| Orders filled, and what they paid | 1 (0 to 5), $12M (0 to 72) | 3 (0 to 5), $21M (0 to 50) | none |
| Grown ones sold; eggs sold | $91M; $48M | $94M; $54M | $64M; $29M |
| Spent on the nursery and the laboratory | $63M (16 to 125) | $7.4M | none |
| Breeds named | 2 (0 to 3) | 0 | 0 |
| Guests on day 10, 15, 20, 27 | 168, 229, 340, 484 | 180, 248, 346, 485 | 179, 258, 342, 498 |
| Guests at the end | 548 (437 to 570) | 546 (415 to 617) | 545 (455 to 600) |
| A day, the last five | $79M | $73M | $73M |
| Letters met; areas | 8; 8 | 8; 8 | 8; 8 |
| Clicks | 312 | 283 | 220 |

- **Breeding is worth it, and is not the only thing worth it.** The hour ends alike for all three. Whoever breeds toward an
  animal of his own has a little less in its middle, about a tenth on day 15, and has more coming in by its end.
- **The animal he drew, two things all over, came on nine islands of ten,** first after 13 days (9 to 24), which is 23 minutes at the
  first speed.
- Before R311 he ended with 517 guests against 554 for one who never bred: the second of a kind drew half, so a family of eight
  drew as five strangers do.

**The prices that did it:** one copy of a trait brings 0.3 of the guests two do (it was half); a named breed's four best each draw
as a first, and three things in common make one (it was four); an order pays $7M, $18M or $36M over the animal's price; a buyer
gives 0.6 of a hunter's price and 0.5 of a plant-eater's; an egg brings $0.6M where it brought $0.9M. The nursery is $7M, a nudge
$2M, writing $6M, borrowing $10M, as they were.

**A gondola** (`node tools/areas/lines.ts 1-6 8,16`): a good line over an area costs $7M to $10M and brings 2 to 8 guests who stay; a new
animal there costs $25M to $44M and brings 2 to 7. A keepers' yard that feeds one more pen, near $6M, beats both where there is one to
be had. On one island of the six none was worth laying.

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
  that had the look in it. It is on `main` too, from candidate 97 on (`herds.test.ts`).
- A diplodocus let loose was a herd of one that no other kind could join and no dealer would add to (section 2).
- The nurse promised eggs that a hunter's look prevented; now she names who looks at whom, and a hedge in the hand says it helps.
- The nursery's red ground covered the landing; the yard said "Gravel looks in" of its own kind; "hatched" was said every other day.
- The strip pointed at a pair and gave no way to put them together; it has the button, and says who is nearest.
- "No velociraptor has a small frill by nature" was all the page said of the frill. Now it names whose it is, who here has a little
  of it, and the dealer can be asked for one.
- Selling a grown one took two clicks every other day. Those nobody has a use for go together with one, by name: none that comes
  nearer to the animal he wants, that an order asks for, or that is one of a breed.
- The egg just written in was gone from the page; it is held to the light, and says when it hatches.
- A young one's card and a sheet lay over the strip and over each other; the view could be dragged out to where there is only sea.

`tools/areas/monkey.ts` came of the first of these: a hand that knows nothing clicks all over the page and prints what stops it.

## 7. Undo, and known and left

R310 and R311 name theirs. Any number is in `src/core/data/breeding.ts`, `genes.ts` or `hatchery.ts`; a changed one makes older saves of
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

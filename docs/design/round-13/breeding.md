# Breeding and the laboratory

Written 2026-12-23 by the breeding lane (`home/breeding`), for sections 4 and 5 of [11](../11-something-to-build.md). Rulings R302 to
R305. It is on the island of areas: `?areas=1`, and `?day=run` once the move is made. (measured) is from the tools named; any other
number is a guess until players have tried it.

The owner: "When you get to the island you'll want to start breeding dinosuars, so I need a system for that. and you should be able to
do genetic engineering to create dinosaurs with custom styles and slightly different stats!"

| Address | What it opens |
|---|---|
| `?areas=1&seed=7` | The island's first morning, two stegosaurs, two raptors, two gallimimus and two dilophosaurs in their crates |
| `?areas=1&seed=3&days=14&breeds=goal` | Fourteen days on, by a scripted player who breeds toward an animal he drew: orders, jars, a family |
| `look-nursery.html?half=52&alone=1` | The nursery's house by itself |

**Joined since** with the bodies, the garden, the gondola and the rest of the hour: [`isle-of-breeds.md`](isle-of-breeds.md) says what changed
here (R310, R311: orders' and eggs' prices, what one copy draws, a breed of three things and what its name is worth) and has the
table of the ten seeds as they are now. Section 4's is of this lane alone.

## 1. What a player meets, in order

| When | What | Who says it |
|---|---|---|
| Two of a kind stand in sight of each other and there is $8M | A nursery: "there will be eggs" | the head nurse |
| Half a day after it stands | Three eggs that differ in size alone. A sign over the house: "3 eggs: choose one" | the nurse, once |
| The next clutch | A marking at the tail, and the rule in one sentence: two like it, and one egg in four is marked all over | the nurse, once |
| The island's map, from the first day (R383) | On the hatchery's sign "What animal would you want?": the page of the animal he wants; pinned, it stands on the sign, "Kevzilla begins here", and its strip at the window's edge | nobody |
| The first out of its shell | The same page, for whoever has drawn nothing yet | "What would you make next, if you could choose?" |
| The morning after the second clutch | The first order, for something somebody here shows already | the assistant |
| Each clutch after | One trait nobody has named: crest, colour, temper, voice, throat, build | the nurse, as it shows in that shell |
| Somebody raised here grows up and shows a thing all over | The first jar, and where the laboratory is | the nurse |
| Three of a kind that share three things | A breed to name | the family's page, and the nurse |

No page opens by itself. Nothing here waits for an answer: the nurse chooses an egg when he does not, orders have no date.

## 2. What was built, and where

| | Rules | Screen |
|---|---|---|
| Nine traits, two copies each; what one and two mean; what a bought animal has; a child of two; the five figures | `src/core/data/genes.ts` | `breedWords.ts` |
| Nursery, clutch of three, pairs he chooses, the young | `src/core/areas/hatchery.ts`, `acts.ts` | `broodUi.ts`, `brood.ts` |
| The animal he wants and the next step to it | `src/core/areas/goal.ts` | `breedUi.ts` |
| Who is for sale next, and the dealer; the island's kin; a breed | `src/core/areas/bred.ts` | |
| Orders | `src/core/areas/orders.ts` | |
| The laboratory: the drawer, write, borrow, nudge, twin | `src/core/areas/laboratory.ts` | |
| A herd that takes after two of the island's own | `src/core/areas/range.ts` | `herds.ts` |
| Every number | `src/core/data/breeding.ts`, `genes.ts`, `hatchery.ts` | |

The screen's files are in `src/game/areas/`; `breedGame.ts` holds which page is open and what is said, `portrait.ts` draws an animal's
picture from the very body that walks in its pen. The record goes wherever `coat` goes: pen, egg, young one, crate, `PenState.genes`,
`LevelAnimal.genes`.

**What a trait does,** for two copies; half of it for one, and of the guests three tenths (R311). Two that pull apart (a small and a big copy) come to nothing, and the card says so.

| Trait | Does |
|---|---|
| Size | big: 15% more guests, 25% more food, 10% likelier out; small: 10% fewer guests, 15% less food, and small all over a pen one square less a side |
| Colour | two colours no other of its kind there wears draw like a first (R278) |
| Marking | 12% more guests; nothing over a moat, where nobody is near enough |
| Crest, horns, frill, plates, ruff | 12% more guests, 15% likelier out |
| Voice | deep: heard by its young from two squares farther, and empties up to 30% of a resort's rooms within three squares; high: a thing to look out on for such a resort |
| Temper | gentle: 40% less likely out, 8% fewer guests, carries 40% more riders; fierce: 40% likelier out, no saddle, and a hunter draws 20% more |
| Build | stout: 20% more food, sells for 25% more; lean: 15% less of both |
| Throat | a little: four eggs to choose from; all red: two of them may be kept; 25% more food |
| Glow | 10% more guests, who come after noon |

THREAT reads the same chance (`breakoutChance`), so the animal it names is still the one that goes (R283).

## 3. Decisions this lane made

- **The page invites from the first young one** (R302). The first build showed only the traits met: one row, "Size". There was nothing to
  invent. Four rows and "Another idea" give an animal in three clicks, and it is named by what one sees of it first: Domino, Tiger, Bandit.
- **Paint shows in the young** (R303): of the coat a parent gives what it wears, painted or born; the young one is born with it. The
  plan, the four chances and the nudge reckon with the same (`givesOf`).
- **The next step is always his to take** (R304): the dealer, the laboratory's six colours, and *In Hazel's place*: a grown one takes
  over a pen and a mate with one click. Before that a better parent wanted a new pen in sight of the old one, and there was none.
- **The nurse keeps a place for what he wants** (R304). Two gallimimus nobody had asked for filled the lamps and the yard, and the pair
  the plan had named waited two days (played by hand, day 9).
- **An order pays over the animal's price** (R305). At first it paid a flat sum, which for a raptor was less than a buyer gave.
- **The plan thinks two steps, and of two alike.** "First two like this ... Then those two together: one egg in 16." It says what
  nobody here has besides, and plans the rest of it meanwhile. It counts the eggs he has kept, and what a day of waiting costs.
- **Written eggs are never sent away** by the nurse, and never fail. One in five has one thing more in it than was ordered.
- **Nothing about relatives.** Nothing is said, and nothing happens.

## 4. Measured

`node tools/areas/breeding.ts 1-10 33`: ten seeds, 33 days (an hour at the first speed), the sensible scripted player; median (least to most).

| | toward a goal | at random | not at all |
|---|---|---|---|
| Clutches | 49 (38 to 56) | 51 (40 to 63) | 37 (26 to 41) |
| Raised, and showing two things fully | 47, 6 (1 to 13) | 49, 0 (0 to 2) | 35, 0 (0 to 2) |
| Orders filled, and what they paid | 2, $21M (0 to 72) | 1, $7.8M (0 to 37) | none |
| Grown ones sold | $107M | $114M | $71M |
| Eggs sold | $71M | $78M | $42M |
| Spent on the nursery and the laboratory | $46M (23 to 124) | $8.2M | none |
| Guests at the end | 531 (456 to 619) | 565 (466 to 639) | 542 (499 to 569) |
| A day, the last five | $74M (63 to 86) | $74M (61 to 87) | $78M (70 to 83) |
| Letters met; areas | 8; 8 | 8; 8 | 8; 8 |
| Clicks | 269 | 258 | 200 |

- **The animal he drew, two things shown fully: on seven islands of ten, after 17 days at the median** (9 to 24), half an hour at the first
  speed. On three it took longer than the hour.
- **Breeding neither pays for the island nor costs it.** Whoever breeds toward a goal ends the hour with the guests, the letters and the
  areas of one who never builds a nursery. He has taken some $86M more for orders, young and eggs and spent $46M on them, and by the hour's
  end neither shows in his guests or his purse. A hunter's young was worth 1.25 of its price
  while only the hatchery had nests; at that, a nursery on the first morning gives a raptor sold at $17.5M every second day (R305).
- "Not at all" builds no nursery, but buys the hatchery like the rest and has its clutches.

What a frame costs (`node tools/areas/cost.ts 'seed=3&days=16&breeds=goal' whole landing hatchery`): the landing 301 draws, 415,000 triangles and
10.1 ms of the page's own work; the whole island 290, 401,000 and 4.7 ms. `home/one-isle` at the same seed and day has 219, 354,000 and 7.3 ms, and
210, 342,000 and 5.9 ms, but its scripted player has built another island (more guests, fewer pens and keepers), so the difference is not breeding's
alone. A nursery with its ground, its eggs and three young is 8,900 triangles. A portrait is drawn once for each look and kept.

## 5. Played by hand

Seed 7, 22 days, which are forty minutes at the first speed, by the page's own mouse and keys, and the question of 11 asked every ten. (Played in
steps, mostly at the fastest speed with the clock stopped to choose, so the minutes are the island's and not a hand's. The first five days were played on an
earlier build and played again from their clicks. The rest of the island was let be: it had some 40 guests at the end, where the scripted player of
seed 3 has 252 on day 17. How breeding and building share a hand's time is not known from this.)

| Minute | Was there an animal I had invented? | How near |
|---|---|---|
| 4 | I drew **Domino**: a small stegosaurus, green down its back, spotted all over, with great plates | nobody had any of it |
| 10 | Domino | Tumble, a little small; Hazel with a spotted tail: 1 of 7 each |
| 20 | Domino | Pebble, small with a spotted tail: 2 of 7; a green back written into another |
| 30 | Domino | Basil: small, green back, spotted tail, taller plates: 4 of 7. The spot was not ordered; the laboratory had put it in |
| 37 | Domino | three eggs on the lamp, and one of them showed spots through its shell: 5 of 7 |

So there was an answer each time, and at 37 I held an egg to the lamp to see it. What was mended because of this play:

- The page at first asked for rows of traits. It shows four, "Another idea", and a drawing (R302).
- The next step was one egg in 32, and then one in 260. The plan now reckons a generation's days and takes the step that comes soonest, and
  says how much the laboratory would help its odds.
- Another pair's eggs stood in the way of the pair the plan had named (R304).
- An animal that got away left its look, its lines and its place in the family to the stranger who has its pen now. The stranger is
  somebody of his own (`areas/escapes.ts`, `run.test.ts`).
- The strip's three doors moved as the sentence over them grew; they stand over it now.

## 6. Undo

R302 to R305 name theirs. The nursery not for sale: `NURSERY` taken out of the *Build* tab in `areasUi.ts`; what stands goes on.
A change to any number in the three data files makes older saves of the island refuse to open, which the page says.

## 7. Known, and left

- **Four things at once are a long way.** Domino wants seven copies and was at five after 21 days; an animal of two things takes seventeen. The page
  does not say so before one pins it. The line tells the next step's odds only.
- **The wishes of the hearts are as they were.** The hatchery's six stay beside the board, since they ask about the ground (who sees whom), not
  about an animal. The orders took no wish's place.
- **A breed's name** is on the card, on the family's page, in the guests' mouths and on the printed map. It is not on the pen's sign, whose
  plate holds one name of eight letters.
- **The young of a kind the player breeds fill the yard** of three until he sells them. That is the choice, but nothing says it before it happens.
- **The night's bodies and minds** are the bodies lane's (R295, R306, R307). This lane gives them `PenState.genes` and stops there.
- **At night the nursery** is a room of eggs with one door, and a yard before it (`lampHouse` in `night.ts`). Nobody has walked it yet.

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

## 1. What a player meets, in order

| When | What | Who says it |
|---|---|---|
| Two of a kind stand in sight of each other and there is $8M | A nursery: "there will be eggs" | the head nurse |
| Half a day after it stands | Three eggs that differ in size alone. A sign over the house: "3 eggs: choose one" | the nurse, once |
| The next clutch | A marking at the tail, and the rule in one sentence: two like it, and one egg in four is marked all over | the nurse, once |
| The first out of its shell | The page of the animal he wants, and its strip at the window's edge | "What would you make next, if you could choose?" |
| The morning after the second clutch | The first order, for something somebody here shows already | the assistant |
| Each clutch after | One trait nobody has named: crest, colour, temper, voice, throat, build | the nurse, as it shows in that shell |
| Somebody raised here grows up and shows a thing all over | The first jar, and where the laboratory is | the nurse |
| Three of a kind that share four things | A breed to name | the family's page |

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

**What a trait does,** for two copies; half of it for one. Two that pull apart (a small and a big copy) come to nothing, and the card says so.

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
- **Paint is only paint** (R303).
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

RESULTS

## 5. Played by hand

PLAYED

## 6. Undo

R302 to R305 name theirs. The nursery not for sale: `NURSERY` taken out of the *Build* tab in `areasUi.ts`; what stands goes on.
A change to any number in the three data files makes older saves of the island refuse to open, which the page says.

## 7. Known, and left

KNOWN

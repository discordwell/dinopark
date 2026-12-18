# Design D: Seen and unseen

Numbers are the simulation's (section 11) unless marked *guess*. Prices, crowds and targets are its inputs: starting values.

## 1. The game in one sentence

**Guests pay for what they can see, so you show them the animals and hide everything that keeps the animals.**

Said aloud: **"Get 800 guests a day in 16 days."** Only the two numbers change. The top bar is `Guests today 540/800 · Day 9 of 16 · $12M · Notice 1 ✗`.

My answer to "the best core challenge for a dinosaur zoo": a zoo sells the look at the animal. A dinosaur zoo needs a large ugly apparatus to make that look safe: feed, guards, guns. Fitting it near enough to serve and far enough not to be seen is Pharaoh's housing-block puzzle, and the owner's own sentence: "you put everything in some super out-of-the-way place because it may have a negative impact on desirability". At night the player needs what they hid, and stands where the looks were best.

## 2. The core mechanic: sight

One idea, drawn as rings and lines. **By day every distance is a ruler on the plan.** Rules:

1. The site is 30 × 20 cells. A pen is a square of side 3, 4 or 5, set by its species, with a one-cell **verge** all round. Only paths, viewing spots and screens may stand on a verge, so no pen is ever walled in.
2. A **viewing spot** is one cell. It **sees** a pen when the pen's nearest cell is within 3 cells and no forest, ridge, screen or building lies on the straight line between. The diplodocus and the tyrannosaur are tall: 6 cells, over anything.
3. A pen no spot sees draws nobody.
4. Each species has a **crowd**, 80 (compy) to 420 (tyrannosaur). Its second pen draws half, a third a quarter.
5. **Works** are the keeper lodge, security station, control room and staff shelter. A works is **in view** when a clear line reaches it from a spot within 4 cells or a path within 2. Each works in view costs 10% of the park's guests, up to 50%.
6. From Series A a pen is **kept** when its centre is within 7 cells of a lodge or the lab. An unkept animal is hungry: half its crowd, twice its breakout chance.
7. A spot holds 300 guests; widened to a deck ($3M), 500.
8. From Series B, a spot that sees three pens sharing a tag (Jurassic, Cretaceous, hunters, grazers) makes a **scene**: each draws ×1.5. A pen may stand in several spots' scenes (the owner's "double duty"); the bonus counts once.
9. Guests a day = min(sum of crowds, sum of spot room) × (1 − works in view). Each guest pays $6,000 a day.
10. Each day a pen breaks out with chance = its animal's menace (0.5% to 6%) × fence (wire 1, electric 0.5, moat 0.25) × 2 if hungry × 0.5 if the control room is within 5 cells. It costs $0.25M per cell the nearest station's team **walks**. This bill is the only place the day measures on foot.
11. The part in hand shows everything before the click: a gold line to each pen it would see, a red line from each guest cell that would see it, a blue ring for its reach, and the change in guests as one number. Ground is tinted green (serves, unseen) or amber (in view). A works moves for $1M.
12. A round ends at the first day's end with its target and notices met. Missing its last day gives one bridge round ($15M, 6 days). After a second miss the board meets the notices by the letter and sets the next target. Nothing ends the game before the cut.

Each pen's gate sign shows the one thing it lacks (an eye, a bowl, a star): Pharaoh's house naming its next want.

## 3. Paths

Put down a viewing spot and its path lays itself to the nearest path. Guests walk every path and never get lost, so a path is never wrong, only long, at $0.2M a cell. You may drag more path if you like the look of it; nothing will ever ask you to.

## 4. The first ten minutes

Round starts are the simulation's medians; other times are guesses.

| Time | What happens | Words on screen |
|---|---|---|
| 0:00 | Visitor center and lab stand. Three animal cards, then the pen in hand over green ground. | Bar: `Guests today 0/200 · Day 1 of 10`. "Pick your first animal." Card: "Gallimimus · $6M · crowd 120". "Put her anywhere green." |
| 0:35 | The gate sign shows a crossed eye. A spot in hand draws a gold line and "+120". Its path lays itself; guests walk in. | "Nobody can see her. Add a viewing spot." |
| 1:10 | Second animal. A spot slid between two pens draws two gold lines and "+270". | "More guests. Another animal." Once: "One spot can see two." |
| 2:30 | Day ends, target met. | "Seed closed. Series A: $50M. 800 guests a day in 16 days. New land east." |
| 3:30 | A pen far from the lab shows a bowl. The lodge in hand has a blue ring and a red line from a spot. | "She is hungry. Build a keeper lodge in reach." Once: "Guests pay to see animals, not sheds. Keep the works out of sight." |
| 5:00 | A grey card, no portrait. A station in hand turns covered path from red to white. | "PUBLIC SAFETY NOTICE 1. Every dinosaur park must have a control room, and a manned security station within 500 m of every public path." Button: "Understood" |
| 7:00 | The first breakout, on the existing siren. | "Compy out. Send Dana: 14 s." Then: "Contained. −$3.5M" |
| 8:45 | Target and notice met. Cells from which three of a kind show are lit. | "Series A closed. Series B: $50M. 1,600 guests a day." Then: "Three of a kind in one view make a scene." |

Only the owner's line ("Personally I recommend…"), at the Series A animals, passes 25 words.

## 5. How mechanics arrive

One park, four rounds, each opening fresh land eastward (columns 0 to 9, then to 16, 22, 29): Zeus's way to start from scratch regularly without leaving the city.

- **Seed, $25M:** 200 guests in 10 days. Sight: pens and spots. Compy, gallimimus, stegosaurus.
- **Series A, $50M:** 800 in 16. Keepers; works out of view. Velociraptor, diplodocus, triceratops. Notice 1.
- **Series B, $50M:** 1,600 in 18. Scenes. Dilophosaurus, tyrannosaur ("Underwhelmed?"). Notice 2.
- **IPO, $60M:** 2,400 in 20. Nothing new but the largest parcel: pure planning, which the cut interrupts.

Other islands, each a short park with one gimmick, come later.

## 6. Regulation

Notices are grey cards: no advisor, no reason given.

| The letter | The cheap way | What it costs later |
|---|---|---|
| **Notice 1.** "A manned security station within 500 m of every public path." Measured on the plan; $8M each. | One station behind a ridge or over the river, at the cell that covers most. Optimiser: 1 station (median); careful: 3. On foot the covered paths are 1.38 times farther than on the plan, 1.9 at the 90th percentile. | By day each breakout bills the walk. At night a station is a refuge, a flare and one of the detail: one station, one life. |
| "…a control room." $4M. | Where it halves the most breakouts: beside the teeth. | It is the dome you start under. |
| **Notice 2.** "Three heavy weapons per large predator, kept in a certified armoury within 1 km of the animal." Certifying a station $12M; each weapon $1M. | Certify one station. Optimiser: 1 armoury; careful: 2. | The rifles are there and nowhere else. Control room to nearest armoury on foot: optimiser 216 m (432 at the 90th), careful 48 m. |
| "A staff shelter at least 500 m from the control room." $6M. | The far corner, where it spoils no view. | It is the goal. On foot: optimiser 528 m, careful 288 m. |

Changes to the owner's examples: the law measures on the plan and the world charges on foot, so the cheat is legal and shows by day only as a larger breakout bill; works are hidden by rule 5, with no separate desirability system; everything the night needs is demanded before the IPO round.

## 7. Day to night

| Builder decision | In the dark | How optimising the day hurt |
|---|---|---|
| A spot where it sees the most animals | A relay stands on it. Sight runs both ways: every hunter it showed can see you there. | Every player did it: 8 to 11 hunter sightlines onto relays |
| Works hidden by distance, ridge, forest or screen | What you need is what you hid, and its light cannot be seen from the walk | Relay to nearest station 247 m, against the careful 176 m |
| One station by the letter | One refuge, one life | 1 against 3 |
| One armoury | One rack, one refill | 216 m against 48 m |
| Control room beside the teeth | Where you stand when the claw comes | chosen for money |
| Shelter in the far corner | The whole park lies between | 528 m against 288 m |
| Fence grade | Who is loose | wire throughout |

The verges become the lanes the player walks, a lodge is a dark refuge with the hatch into its pens, and the part in hand at the cut stands as staked scaffolding.

**Length.** The tour is control room, relays, shelter, on foot. The band is 1,500 to 2,100 m (*guess*). Too long, the generator drops relays, down to three. Too short, it adds tasks at the works farthest off the tour: the armoury (the shelter's key), a lodge (a valve), a plain station (a breaker). That is the owner's "they have to go around the park". In band before: 32 to 53% of parks; after: 95 to 98%. Extra tasks went to 35 to 52% of parks.

**Danger.** One hidden number from six facts: hunters that see relays, fences, control room to armoury, relay to station, relay to armoury, lives. The generator moves it 70% of the way to 50, inside 42 to 58, only by waking or holding hunting packs. Careful parks 33→45 (two packs added), followers 51→50, optimisers 55→51. The shape is never smoothed: one armoury stays one armoury.

## 8. When the attack comes

**Rule.** The attack arms at the start of the IPO round once the park has six pens and three spots. The animals then wait N = 2 + S parts. S counts one per hunter pen with a station within 8 walked cells, one for two armouries, one for six days without a breakout, one if every hunter has an electric fence or better, up to 6. The cut is the click that would place the Nth part. The part never lands. Twelve days after arming the next part cuts regardless, and four days later it comes anyway.

**Why it surprises.** Nothing counts down. The bell everyone expects is still ahead: 88 to 97% of cuts came before it. The trigger is the player's own click on fresh land. Sirens are routine by then.

**How security delays it.** Careful parks waited 8 parts, followers 6, optimisers 4, and reached the cut at 22.1, 17.0 and 15.5 minutes: a bigger park and a longer night.

**Afterwards.** Morning: the same park, the same bar, far fewer guests, twenty days to the bell. Broken bays are marked, each lost guard is a line on their station, and the part is back in hand. A player who now knows builds with both eyes open.

## 9. Attachment

Cheaply: each animal gets a name on its gate sign when bought, one click to change; guards' names on their stations (exists); the park's name on the arch; a postcard of the park on each round card. At night the gate signs carry the same names and the ending card lists the fallen by station. Later: paint, colour genetics, decoration.

## 10. Kept, reworked, deleted

**Kept.** Site, pens, species, fences, sirens, stations, command center, strongpoint, lab, funding rounds, the bridge, contain or escape, the card in hand, `spurTo`, the whole night, all art. The three scripted players' parks become the owner's prebuilt parks: `?park=careful&attack=now`, `average`, `reckless`.

**Reworked.** `rate.ts`, `moments.ts` (sight, no order); `advice.ts` (one need at a time); `valueChange.ts` (guests, with lines); the regulation (plan distance, armouries); the week (days run while you build; a "Next day" button); `generate.ts` (armouries, lodges, screens, band, trigger).

**Deleted.** Stop order, loops, reveal, finale, lull, walk-back; the fear band and the multiple; the separate opening week, the drill, the seat's risk days.

**New art.** A keeper lodge, a screen hedge, the grey notice card. `station.ammo` is the armoury.

**Agent-days (*guess*).** Rules 3, builder screen 3, advisor 1.5, economy and bots 2, generator and night 3, prebuilt parks and skip 1, art 1, checks 1.5: about 16, four days in four lanes.

## 11. The simulation

`sim.mjs` builds 240 seeded sites and plays rules 1 to 12 with three players: one does what the advisor names at the first green cell; one maximises guests per dollar and meets notices by the letter; one buys fences, close stations and a second armoury. A build action takes 28 to 32 s (*guess*). It ran in 21 s; full output: `sim-output.txt`. Figures are medians, or 10th/median/90th percentile. All 720 runs reached the attack.

| | Follower | Optimiser | Careful |
|---|---|---|---|
| Minutes of play | 14.3/17.0/22.7 | 14.0/15.5/17.8 | 18.3/22.1/25.5 |
| Cut with a part in hand | 94% | 100% | 100% |
| First bell, Series A/B | 81%/90% | 100%/100% | 99%/70% |
| Guests a day | 1563/1936/2262 | 1800/2128/2400 | 1765/2124/2400 |
| Park value, $M | 379/446/505 | 434/485/564 | 462/543/639 |
| Three days running with no move | 10% of runs | 1% | 1% |
| No legal site at some point | 10% | 0% | 0% |
| Stations; armouries | 2; 1 | 1; 1 | 3; 2 |
| Control room to armoury, plan/foot, m | 206/120 | 335/216 | 71/48 |
| Control room to shelter on foot, m | 336 | 528 | 288 |
| Relay to nearest station; armoury, m | 174; 238 | 247; 261 | 176; 204 |
| Tour in band, before → after | 32%→96% | 53%→98% | 41%→95% |
| Danger before → after | 51→50 | 55→51 | 33→45 |
| Parts the animals waited | 5/6/8 | 3/4/6 | 5/8/8 |

Series A began at 2.4 to 2.9 minutes, Series B at 7.7 to 8.8, the IPO round at 13.7 to 17.3. The median park at the cut had ten pens, eight or nine spots and eight or nine tasks. A 60-seed side run with the station rule at 300 m needed five stations and dropped the follower's Series A first bell to 48%, so 500 m stays.

## 12. What is most likely wrong

1. **The expert is never in doubt.** The optimiser passed every bell. "I was never near failing" survives for a good player unless each target gets a harder second star.
2. **Line of sight may read as fiddly.** If testers cannot predict "in view", drop the blockers, use distance alone and rerun the simulation.
3. **Hiding is avoidance.** If dodging red lines is the whole feel, the core is a chore. Scenes must carry the pleasure, and eight animals in two periods make thin scenes.
4. **Land lock.** 10% of followers reached a state with no legal site. The $1M move is the answer; the simulation does not model it for pens.
5. **The minutes rest on a guess.** At twice the seconds per action the half is perhaps 30 to 45 minutes. One station covers most of the map at 500 m, so that rule bites less than the armoury's.
6. **The danger weights are invented.** Only the ordering is evidence; the optimiser's raw danger is barely above the follower's.
7. **Hidden works may be unfindable at night**, as in the strangers' nights. The map's blue ink must ring every station.
8. **The cut withholds the bell** the player was promised until after the night.

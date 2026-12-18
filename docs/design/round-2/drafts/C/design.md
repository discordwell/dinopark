# Design C: Charter

**(sim)**: from `sim.mjs` (output in `run-240.txt`). **(guess)**: not. Prices and draws are starting values.

## 1. The game in one sentence, and the objective

**You build one dinosaur park in short chapters, and each chapter an outside party (founders, the Animal Welfare Board, the Ministry, investors, the town) makes one demand you must meet by its deadline for as little money as you can.**

The objective is the top bar's line: *"The Ministry wants a guard within 500 metres of every visitor by day 3."*

## 2. The core mechanic: cover

**A pen earns only while every rule in force covers it, and every rule is a circle around a building.** Each chapter adds one; the skill is fitting its circles into the park already built, cheaply and out of sight.

On the existing 30 × 20 grid (a cell is 50 m on paper):

1. **Ground.** Cells are open, forest, ridge or water. The island has seven parcels; chapter *n* opens parcel *n*. Unopened parcels show surveyed scrub and refuse placement.
2. **Pens** go on open or forest cells of any opened parcel (sides 3 to 5; 3 in the sim), the new parcel offered first, each with its viewing point on its fence.
3. **The walk lays itself.** The viewing point joins the nearest walk cell by the cheapest route: $0.2M a cell, $1M a bridge cell, $1.2M a ridge cutting, priced in the hand.
4. **Draw** (price / $M a day): gallimimus 6/2.0, triceratops 9/2.6, diplodocus 12/3.2, dilophosaurus 10/4.0, velociraptor 12/5.0, tyrannosaur 25/10. A second pen of a species draws half, a third a quarter.
5. **Open.** A pen is open with its viewing point, not shut by a breakout, passing every rule in force. Takings are the sum of open pens' draws. A shut pen's gate sign shows one icon: the rule it fails.
6. **Eyesore.** Each keeper hut or station within 2 cells (square) of a viewing point multiplies that pen's draw by 0.7, floor 0.4, shown red in the hand.
7. **Rules**, enforced from their chapter's inspection day:
   - **Fed:** a keeper hut feeds up to 3 pens whose nearest cell is within 6 cells.
   - **Guard:** every viewing point and the visitor center lies within 10 cells, **straight line**, of a manned station. Six guards, so six stations count.
   - **Arms:** certified armouries hold at least 3 weapons per tyrannosaur. Certifying a station costs $10M, a weapon $1M. While short, every tyrannosaur pen is shut.
8. **Breakouts.** Daily chance = escape (dilophosaurus 0.07, raptor 0.09, tyrannosaur 0.12) × fence (wire 1, electric 0.5, moat 0.25), doubled if unfed. The nearest responder answers **by walking distance** *d*: the visitor center before chapter 4, then the nearest station, the nearest armoury for a tyrannosaur (2*d* with none). Cost $2M + $0.25M × *d*; shut 1 day, 2 if *d* > 12. The siren console stays, priced from *d*.
9. **Days** add takings and subtract upkeep (pen 0.3, hut 0.2, station 0.6, armoury 0.8). An idle day runs in seconds.
10. **Demands.** One per chapter card, with a deadline in days. Met: the next chapter starts at once and pays its funding. First miss: 2 more days, $5M fine. Second miss: replay the chapter from its start.
11. **Value** = 30 × daily takings + cash.

Each rule's letter is a straight line; its spirit is walking distance. That gap is the design.

## 3. Paths

Guests walk on paths. Each animal you place lays its own path to the nearest one, and the price shows before you click. You never draw a path; you only decide where things stand.

## 4. The first ten minutes

Already standing: visitor center, lab, command center (purple glow). Times follow the sim's median advisor-follower.

| Time | What happens | Words on screen |
|---|---|---|
| 0:00 | Founders' card | "THE FOUNDERS. Takings of $7M a day by day 4." "Begin" |
| 0:05 | Three animals in the palette | "Three gentle animals and people will pay. Start there." |
| 0:20 | Pen in hand: path, price, "+$2.0M/day" | "Takings $0 of $7M a day · Day 1 of 4" |
| 1:00 | Third pen unaffordable | "Wait for the takings. Days are short." |
| 1:30 | Day ends | "Day 1: Bess the triceratops was the favourite." |
| 2:10 | Met | "FUNDED. $30M." |
| 2:15 | West woods open | "ANIMAL WELFARE BOARD. Every animal within six squares of a keeper hut. Inspection: day 3." |
| 2:20 | | "A hut feeds three. Guests hate the sight of one." |
| 2:30 | Hut in hand: its circle, fed pens lit, "−30%" on a near viewing point | none |
| 3:30 | Raptors, dilophosaurus, fences; east bluff | "SERIES A. Takings of $21M a day by day 5." Owner's line: "Personally I recommend…" |
| 4:30 | First breakout | "Raptor out at pen 5. Rangers 14 squares away. −$5.5M." |
| 5:40 | River parcel | "THE MINISTRY. A manned security station within 500 m of every public place. Inspection: day 3." |
| 6:00 | Station in hand: 10-cell circle, uncovered viewing points red; its card shows the guard's face and name | none |
| 6:50 | | "SERIES B. Open a tyrannosaur by day 4." |
| 7:00 | It arrives | "Underwhelmed? That's apex predators for you." |
| 7:10 | Gate sign shut | "The Ministry again: three heavy weapons per big animal, in a certified armoury." |
| 7:40 | North-east parcel | "THE EXCHANGE. Value $1,250M by day 6. Listing needs an evacuation pad 500 m from your command center." |

## 5. How mechanics arrive

**One park, seven chapters** (Zeus's episodes). Each opens an empty parcel with its own ground, the "start from scratch" moment, and brings one new thing.

| Ch | Party | Demand | New | Ground | Minutes (sim) |
|---|---|---|---|---|---|
| 1 | Founders | $7M/day by day 4 | pens, walk | meadow | 2.2 |
| 2 | Welfare Board | every pen fed | hut, eyesore | woods | 1.2 |
| 3 | Series A | $21M/day by day 5 | hunters, fences, breakouts | bluff (cuttings) | 2.2 |
| 4 | Ministry | guard rule | stations | river (bridges) | 1.2 |
| 5 | Series B | a tyrannosaur open | arms rule, armoury | north middle | 0.8 |
| 6 | Exchange | value $1,250M by day 6 | evacuation pad | north-east | 3.0 |
| 7 | Town | three new animals, north shore | nothing (an open plan) | across the river | 1.7 |

After the night the town makes one demand a chapter, no new rules.

## 6. Regulation

Stated flatly, never explained.

**Welfare Board: "Every animal within six squares of a keeper hut."**
- *Cheap:* fill each hut to three pens, behind the pens, away from viewing points.
- *Later:* an unfed pen breaks out twice as often. At night a hut is a dark refuge with a hatch into each pen it feeds. A hut hidden among three pens is a refuge inside hunting ground.

**Ministry: "A manned security station within 500 m of every public place."** (The owner's example.)
- *Cheap:* the rule is a straight line, so a station across the river or bluff counts. Use the fewest, at the edges, out of sight.
- *Later:* by day breakouts are answered by walking: money players paid $14M for them, careful players $8M (sim). At night stations are the saves, refuges and guards; the longest walk between refuges was 312 m for money players, 264 m for careful (sim).

**Ministry: "Three heavy weapons per large predator, kept in a certified armoury."** (The owner's example.)
- *Cheap:* one armoury holding everything. Every money player and every advisor-follower did this (sim).
- *Later:* tyrannosaur breakouts are answered from the armoury, and one armoury shortens the fuse (section 8). At night rifles and rounds are only in armouries: one refill point, 336 m from the command center for money players against 144 m for careful ones with 3 to 4 armouries (sim).

**Exchange: "An evacuation pad at least 500 m from your command center."**
- *Cheap:* the nearest legal cell.
- *Later:* it is the night's goal; a near one brings more tasks (section 7).

Compliance spend: money $58M, advisor $64M, careful $110M (sim).

## 7. Day to night

| Builder decision | In the dark | How the day's optimiser hurt themselves |
|---|---|---|
| Species | Hunters roam under the truce | More hunters, more animals on the route |
| Fence | Who is loose: wire 1.0, electric 0.6, moat 0.35 (guess) | Wire on every hunter (money: 8 of 8) |
| Viewing points | Relay sites | none |
| Keeper huts | Dark refuges with hatches | Tucked behind pens, inside hunting ground |
| Stations | Saves, refuges, a guard to find | Few, at the edge: long dark gaps |
| Armouries | The only rifles and rounds | One refill point, far away |
| Eyesore avoidance | Service buildings far from the walks | Lit walks far from every refuge |
| Evacuation pad | The goal | Near pad, more tasks |
| Command center (given) | The dome; the start | none |
| What was being placed | Staked scaffolding | none |

**The generator holds the band:**
1. **Tour:** start → nearest armoury (the rifle) → relays chosen from viewing points by cheapest insertion → pad, until it is 1,150 to 1,730 m (48 to 72 cells of 24 m; guess) and passes within 3 cells of 70% of pens.
2. **Raw danger** D0 = Σ hunters (loose × size × nearness to route) + longest gap between refuges / 8 cells + walk to the rifle / 12 cells (guess).
3. **Correction** to 6 + (D0 − 6) × 0.3, clamped to 5 to 7, using two knobs: **packs awake** (×0.3 to ×1.8) and **the man's cache** (a rifle in a refuge near the start when the armoury is far). Order survives: well built ends a little harder, badly built a little easier.

Sim medians: raw danger careful 6.3, advisor 7.4, money 11.7; corrected 6.1, 6.4, 7.0. Every tour in band, passing 73 to 79% of pens.

**Tasks that send the player round.** Where start, rifle and exit are close, relays go far. Careful parks: 456 m by that route, tasks add 1,056 m. Money parks: 720 m, tasks add 816 m (sim).

## 8. When the attack comes

**Rule.** The fuse arms when the evacuation pad stands. Fuse = 1 + a hidden security score (0 to 4) in days, one point each for: every hunter behind electric or moat; half the hunters within 8 walking cells of an armoury; all of them; no breakout in 3 days. Each day burns one. The attack fires on the **confirm of the first placement** after it burns out, or on the placement that completes chapter 7.

**Why it surprises.** It fires on the player's own click, mid-plan: 97 to 100% of attacks, mostly while placing a pen (sim). Nothing ticks on screen.

**Security delays it.** Fuse: money 1 day, advisor-follower 3, careful 4 (sim). Money players mostly meet it in chapter 6 (71%), careful players in chapter 7 (73%). Waiting is the owner's "almost harder": careful parks were worth $1,168M at the attack against $841M, with 4 tyrannosaurs to 3 (sim). The band then gives both the same length of night.

**Afterwards.** The builder resumes where it left: scaffold unplaced, broken fences broken, fallen guards' stations empty until the town sends more.

## 9. Attachment

Cheapest first:
- Every animal gets a generated name on its gate sign, renamed with one click, and used in day lines.
- Guards' faces and names stay on their stations.
- Each chapter's seal hangs on the park sign: "Opened by the Founders, day 4."

Later: painted pens, colour genetics, theming.

## 10. Kept, reworked, deleted; assets; estimate

**Kept:** pens, species, fences, the hand, the advisor, portraits, sirens (priced by walking), the opening, the night, contain, all art.

**Reworked:**
- `rate.ts` and `moments.ts` become draw × novelty × eyesore; `funding.ts` becomes chapters.
- The 500 m check becomes a straight line.
- An armoury becomes a certification on a station (`station.ammo` exists), and the strongpoint becomes the pad (its pad and windsock exist).
- `generate.ts` takes the tour, danger and knobs above.

**Deleted:** stop order, `loop.ts`, reveal, finale and lull, the walk-order panel, the seat risk, the drill, the week, the bridge round.

**The owner's test ask:** every chapter start is a save. A menu behind an unlinked URL parameter lists the saves and three prebuilt parks (the sim's three players), each with "Start the attack now".

**Assets (Astra):** keeper hut (day, night), survey stakes, five seals, scaffold.

**Estimate (guess), 8.5 agent-days:** rules and chapters 2, builder UI 2, words 0.5, generator 1.5, test menu 0.5, checks and the sim in the test suite 1, art 1.

## 11. The simulation and its results

`node sim.mjs` runs 240 seeds × 3 players in 6.3 s, with new terrain each seed.
- **advisor** builds only what the card and advisor ask, on the hand's highlighted cell, with electric fences and moats and one armoury where the advisor says.
- **money** maximises draw per dollar, on wire, with service buildings out of sight and one armoury.
- **careful** uses electric and moats, adds stations by the hunters, and gives each group of hunters an armoury.

Each action is charged 20 s (guess) and a day at least 8 s. Real output, selected lines:

```
== advisor ==
minutes of play to the attack: 11.3 / 12.1 / 13.0; actions 27 / 29 / 32
stuck (no legal move, or no income to wait for): 0% of runs, 0.0 days a run; chapter replays a run 0.0
missed a deadline at least once, by chapter: 1:0% 2:0% 3:17% 4:0% 5:0% 6:0% 7:0%
== money ==
reaches the attack: 100% (failed a chapter three times: 0%); attack in chapter 6: 71%, 7: 29%, never by ch7: 0%
attack while placing something: 100%; fuse in days 1 / 1 / 2; what was being placed: pen 153, hut 23, arms 59, station 5
minutes of play to the attack: 9.6 / 11.0 / 12.5; actions 22 / 26 / 30
park value at the attack ($M): 743 / 841 / 1219; cash 28 / 48 / 70
NIGHT  walk command center -> nearest armoury (m): 264 / 336 / 336; one armoury only: 100%
NIGHT  direct command center -> pad (m): 336 / 576 / 624; tasks (relays): 2 / 3 / 4; tour (m): 1200 / 1536 / 1728; in band: 100%
NIGHT  danger before correction 9.1 / 11.7 / 14.6  after 6.9 / 7.0 / 7.0; packs awake x0.3 / 0.5 / 0.7; man's cache placed 95%
== careful ==
minutes of play to the attack: 12.2 / 13.0 / 14.1; actions 30 / 32 / 35
park value at the attack ($M): 721 / 1168 / 1326; cash 5 / 24 / 48
NIGHT  walk command center -> nearest armoury (m): 144 / 144 / 216; one armoury only: 0%
NIGHT  danger before correction 5.6 / 6.3 / 7.4  after 5.9 / 6.1 / 6.4; packs awake x0.8 / 1.0 / 1.1; man's cache placed 10%
```

All three reach the attack in every run. Only careful players get stuck (3% of runs, 22 days in all): all six guards spent before the last zone.

## 12. What is most likely wrong

1. **Too easy and too short.** Only chapter 3 is ever missed (17%). The rule chapters pass in one day and about a minute each (sim). Land is ample, so the owner's retrofit squeeze ("how do you build a ride where a bunch of stuff has already been made?") is weak. Tighter parcels and costly removal are untested.
2. **Cheating costs little by day.** It costs $6M more in breakouts and a shorter fuse; most of the price comes at night. That can feel unfair unless the blue ink ties a hard walk to "your only armoury".
3. **Too short for "a full game"?** 11 to 13 minutes rest on a guessed 20 s an action.
4. **The danger formula is invented;** the band holds by construction, untested in play.
5. **The sim's parks look alike:** fixed parcels and gate.
6. **"Evacuation pad" and "heavy weapons" come closest to a hint.** A blind first-timer must confirm they read as plain regulation.

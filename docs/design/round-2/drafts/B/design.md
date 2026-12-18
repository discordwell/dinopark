# Draft B: themed districts

Every number comes from `sim.mjs` (output: `sim-output.txt`) unless marked **guess**. Prices, worths and targets are its tuned values.

## 1. The game in one sentence

Ring pens round a plaza so that three of them share a tag, and the plaza becomes a themed district that is worth far more than its animals.

**The objective, said aloud:** "Get the park worth $300M before the bell." Earlier it is the same sentence with the round's number. One bar shows value, target and days left.

## 2. The core mechanic

On the existing 30 × 20 grid:

1. Every species has three tags: a period, a size and a temper. Each tag has four species.

   - Velociraptor: Cretaceous, Small, Hunter. 3×3 pen, $10M, worth $12M.
   - Compsognathus: Jurassic, Small, Hunter. 3×3, $5M, worth $6M.
   - Dilophosaurus: Jurassic, Small, Hunter. 3×3, $9M, worth $10M.
   - Gallimimus: Cretaceous, Small, Gentle. 3×3, $6M, worth $5M.
   - Stegosaurus: Jurassic, Giant, Gentle. 4×4, $8M, worth $7M.
   - Triceratops: Cretaceous, Giant, Gentle. 4×4, $9M, worth $8M.
   - Diplodocus: Jurassic, Giant, Gentle. 4×4, $12M, worth $11M.
   - Tyrannosaur: Cretaceous, Giant, Hunter. 4×4, $22M, worth $24M.
2. A **plaza** is 2 × 2 and costs $3M. A pen **faces** a plaza when they share a cell edge. Geometry allows at most four pens on one plaza (the simulation never saw five).
3. A pen must face at least one plaza and may face two. A third is refused.
4. On one plaza, a tag carried by **three pens of different species** is a **theme**.
5. A pen is worth its Worth once, plus once more for every theme it carries, on each plaza it faces. A pen on two themed plazas is paid at both: double duty.
6. A second herd of a species is worth half, later herds a quarter.
7. Park value is the sum over pens. A day earns value ÷ 70 in cash.
8. The part in the hand shows the change in value before the click, and the plaza's banner shows each tag's count ("Hunter 2/3").

Example: raptor, compy and dilophosaurus on one plaza are Small Hunters, each paid three times: $84M from $28M of worth. Lay a second plaza against the dilophosaurus, add a diplodocus and a stegosaurus, and it is Jurassic: the dilophosaurus is paid a fourth time.

Hunters are worth more per dollar than gentle animals, so the richest district is the most dangerous one.

## 3. Paths

Guests need a path from the gate to every plaza. When you place a plaza its path draws itself by the shortest way, and you see it and its price before you click. You never draw, order or close a path, and a path never changes your value.

## 4. The first ten minutes

The top bar is always: value, target, days left. Times are the follower's medians.

| Time | What happens | Words on screen |
|---|---|---|
| 0:00 | Visitor center and lab stand. Good ground is lit. | Advisor: "Lay a plaza. Guests gather there." |
| 0:15 | The plaza lands; its path draws itself. One animal card. | The owner's line: "Personally I recommend giving people what they expect! Velociraptors to scare the kids, then a diplodocus that'll eat from their hands. But you're the boss!" |
| 0:25 | Raptor pen in hand, snapped to the plaza. | Hand: "+$12M". Sign: "Cretaceous · Small · Hunter" |
| 0:30 | Guests walk in. | Card: "Series A. $14M. Reach $80M in 10 days." |
| 0:45 | Three new cards. | Advisor: "Three pens that share a tag make a theme." |
| 1:00 | Compies in hand at the plaza. | Banner: "Small 2/3 · Hunter 2/3". Hand: "+$6M" |
| 1:15 | Dilophosaurus in hand. Placed, the banner unfurls. | Hand: "+$66M". Banner: "SMALL HUNTERS" |
| 1:20 | Series A closes. | Card: "Series B. $30M. Reach $165M in 16 days." |
| 1:40 | A plaza in hand lights up against the dilophosaurus. | Advisor: "A pen can face two plazas. The dilophosaurus is Jurassic too." |
| 2:00 to 7:50 | The player lays that plaza and picks its giants. Money comes in daily. The advisor is silent. | Hand and banners only |
| 7:55 | Series B closes. A grey card, no portrait. | "Parks Act, Reg. 7. A manned security station within 500 m of every public plaza. Inspection in 8 days." |
| 8:10 | A station in hand draws its 500 m circle; plazas inside tick. | Hand: "Covers 3 of 4 plazas" |
| 9:10 | Inspection passes. | Card: "Licensed. $20M. Reach $300M in 26 days." |

The owner's "clone dinosaurs" line plays the first time the animals open, as now.

## 5. How mechanics arrive

One park, five rounds, one new rule each. A round closes the day its target is met; on its date it closes anyway and pays 75%.

1. **Seed.** A pen on a plaza earns. Plaza, raptor. Target $12M.
2. **Series A.** Themes. Compy, dilophosaurus, gallimimus. $80M.
3. **Series B.** A pen on two plazas. Diplodocus, stegosaurus, triceratops. $165M.
4. **Licence.** Reg. 3, 4 and 7. Command center, shelter, station. Pass inspection.
5. **IPO.** Reg. 14. Tyrannosaur, armoury. $300M.

One park, because the night needs the player's own park. Pharaoh's fresh starts come later as other islands.

## 6. Regulation

Each arrives as a grey government card.

**Reg. 3.** "The operator shall direct the park from a command center on site." **Reg. 4.** "An emergency shelter shall stand no nearer than 500 m to the command center."
- By day a command center within 400 m of a plaza sees it, and a breakout there ends a day sooner. The purple glow marks the one you occupy.
- Cheap way: sit by the hunters for the faster answers; put the shelter exactly 500 m away.
- Later: the night starts in one and ends at the other.

**Reg. 7.** "A manned security station within 500 m of every public plaza." The inspector measures with a ruler on the map. A plaza outside every circle earns nothing.
- Guests dislike rifles: a station within 150 m of a plaza cuts that plaza's worth by a quarter.
- Cheap ways: one station in dead ground between several plazas; a station across the river, 500 m by ruler and a kilometre by path.
- Later, by day: a breakout shuts every plaza its pen faces for one day, plus one for each 400 m the team walks. By night the walk is the player's.
- Simulation: the optimiser builds 1.9 stations and loses 9.0 plaza-days; the careful player 3.6 and 4.8.

**Reg. 14.** "Three heavy weapons for each predator over 100 kg, held in a certified armoury." Raptors, dilophosaurs and tyrannosaurs count. Certifying a station costs $12M, a weapon $1M, and one armoury may hold any number. Until the weapons are held, those animals are off show.
- Cheap way: one armoury.
- Later, by day: a heavy predator's breakout is answered only from an armoury. By night every heavy rifle hangs on one rack.
- Simulation: optimiser and follower have 1.0 armoury, the careful player 2.6.

The one change to the owner's examples: the law is measured by ruler and its consequences by path, so the cheat is a placement.

## 7. Day to night

Numbers are optimiser against careful. Night distances are walked metres (a cell is 24 m); the law's are map metres (a cell is 50 m).

| Builder decision | In the dark | How the optimiser hurt themselves |
|---|---|---|
| A plaza with three or four pens | A lit court ringed by fences, with a relay to hold | The best courts are the fullest |
| A Hunter theme | Every animal round that relay hunts | The richest theme is the worst place to stand |
| A pen on two plazas | Its fence has two fronts; the animal ranges over both courts | 3.1 hunters open two ways, against 0.0 |
| The path that drew itself | The only lit, firm ground | Shortest paths make one spine with no way round |
| Few stations, out of sight | Save, refuge, rifle and a member of the detail | Relay to station 235 m, against 96 m |
| One armoury | The only heavy rack and the only refill | Relay to armoury 330 m, against 200 m |
| Command center beside the hunters | The dome the claw opens; where you stand up | 3.1 hunters within 150 m, against 0.1 |
| Command center far from everything (the careful cheat) | A long unarmed walk | First station 624 m away, against 192 m |
| Shelter as near as the law allows | The goal, barred until the relays are on | Errands send you round (below) |
| Names and paint | The gate sign and the tag over the animal | |

**How the generator holds the band.**
1. One relay per plaza, the fullest plazas first, eight at most.
2. The walk is the shortest route from the command center through every stop to the shelter (the tour the level code already computes). The band is 1,440 to 2,016 m, a **guess** at 15 to 20 minutes.
3. Too long: drop the relay that saves the most walking, down to two.
4. Too short (the park where the exit is always near): add errands until it fits: the rack key at the armoury, the main breaker at the visitor center, the lab's backup, a station's rota board.
5. Danger is (menace of the hunters on the route × their fence fronts) × distance to refuge × distance to the first heavy rifle. The generator brings it to 35 ± 15% by choosing what share of the hunters is awake, from 35% to 160% (above 100% it opens far gates). It never changes damage or health.
6. A well-secured park is aimed 10% above the middle, a careless one 10% below.

Results: walk in band for 98 to 100% of parks; danger in band for 90 to 97%; 11%, 24% and 4% of follower, optimiser and careful parks needed errands; final danger 33.8, 34.0 and 37.5.

## 8. When the attack comes

1. The bell rings when the IPO round closes: on target, after one bridge (eight more days and $10M), or listed below the goal. Nobody is sent home before the night.
2. The next card gives a new plan: "The Ice Age. Mammoths land in 10 days. Mark out their plaza." Marking a plaza and three lots is free.
3. The animals wait 2 days plus up to 6 for security. Security is 60% the share of hunter plazas with a station within six cells by path, and 40% armouries per two heavy predators.
4. After the wait, the attack fires on the first, second or third marker the player places (seeded). The ghost in the hand freezes, the waltz stops, and the existing opening plays.

**Why it surprises.** The game has just set a new goal with its own countdown. Nothing has ever interrupted a placement. Breakouts have been small sirens since the licence, so "the dinosaurs get out" already has its answer.

**Delay.** The optimiser's animals wait 3/4/5 days, the careful player's 7/8/8.

**Building on.** At dawn the builder returns with the same park. Lost animals leave empty pens whose signs keep the name. The escape or contain payout is cash. The objective becomes "Reopen: back to $300M", and the mammoth lots are still marked.

**For testing (the owner's request).** `?test=1` adds an "Attack now" button to any park and lists three prebuilt parks, one per simulated player: `parks/*-7.json`.

## 9. Attachment

Cheap, in the first build:
- Every animal arrives with a name on its gate sign. One click renames it.
- A district names itself from its themes ("Small Hunters"). One click renames it; three banner colours.
- Fence paint from six swatches, a tint on the existing fence art.
- A breakout line uses the name: "Clever Girl is out. Small Hunters shut 2 days."

Later: dinosaur colours through genetics research, decorations, other islands with their own gimmick, keeper access as a sixth rule, a Triassic pack.

## 10. Kept, reworked, deleted

**Kept:** site, pens, species, all art; the `spurTo` pathfinder; station, command center, strongpoint (the shelter); the siren card; the value in the hand; the advisor and the owner's lines; bridge and contain; the whole night; `?state=`.

**Reworked:** `rate.ts` and `moments.ts` become the district rule; `advice.ts`, `valueChange.ts`; rounds and targets in `funding.ts`; the four-day week becomes continuous days; the regulation check; `generate.ts` reads plazas as relay sites and gains errands and the two bands; the builder bots.

**Deleted:** the ordered walk and the inventory's "Delete" list; platform, deck and glass tunnel as parts (their art dresses plaza sides); fence tiers as a choice; keeper tunnels; habitat, hunger and hidden defects; the demo; the fear band and the multiple.

**New assets:** a plaza tile with a banner pole, day and night; six tag icons; a grey regulation card; a mammoth card picture.

**Estimate (guess), agent-days:** rules and economy 2; builder screen 2.5; level generator 1.5; art 1; checks, bots and test menu 1. About 8, three days elapsed.

## 11. The simulation

`node sim.mjs` plays 240 seeds with three players on generated sites in 7 s. The follower buys what the advisor names and drops it on any lit ground. The optimiser takes the most value per dollar and the least regulation that passes. The careful player keeps hunters off double duty, keeps a station within six cells of each, spreads the weapons and sits far from them. A day is 24 s; a placement takes 12 to 15 s (a **guess**).

| 10th/median/90th | Follower | Optimiser | Careful |
|---|---|---|---|
| Minutes at the attack | 21.2/26.6/31.2 | 10.0/13.8/20.0 | 16.3/21.0/24.9 |
| First bell / after bridge / listed below | 5/3/92% | 80/15/5% | 36/33/31% |
| Value at the bell, $M | 56/184/288 | 301/315/342 | 252/314/342 |
| Pens; plazas | 12; 6 | 12; 5 | 13; 5 |
| Pens on two plazas | 2.0 | 5.4 | 2.3 |
| Stuck: cash for any part and no move | 4% of games, 0.3 days | 7%, 0.1 | 11%, 0.5 |
| A wanted part had no legal spot, ever | 54% | 50% | 64% |
| Command center to nearest armoury, m | 96/384/792 | 144/216/624 | 384/696/984 |
| Command center to nearest station, m | 72/240/528 | 120/192/432 | 312/624/792 |
| Walk through every plaza, m | 1632/2160/2808 | 1416/2016/2544 | 2280/2784/3240 |
| Walk after the generator, m | 1560/1800/1992 | 1536/1752/1968 | 1584/1824/2016 |
| Tasks | 4/5/6 | 4/5/6 | 2/3/4 |
| Share of pens the walk passes | 92% | 100% | 64% |
| Danger before | 35.4/63.6/94.2 | 41.7/68.9/107.4 | 18.8/35.4/52.4 |
| Danger after | 32.4/33.8/35.7 | 32.9/34.0/37.6 | 30.1/37.5/38.5 |
| Share of hunters awake | 0.53 | 0.49 | 1.08 |

What it shows:
- Every game reaches the attack. The first half takes 14 to 27 minutes at the median, 31 at the 90th percentile.
- Following the advisor alone reaches 61% of the goal. Placement is the game.
- Double duty is the optimiser's lead and what the careful player gives up.
- Raw danger spans 19 to 107; corrected, 30 to 39, the careful park highest.

Maps: `parks/*-7.txt`.

## 12. What is most likely wrong

1. **A solved block.** The optimiser's parks repeat Small Hunters with second herds (`parks/optimiser-7.txt`). With eight species the best layout may be found once and copied. The fix is more species, which costs art.
2. **The careful park's night.** It hides the command center, so the generator drops relays and the walk passes 64% of the pens. The owner wants the player to see the whole park.
3. **Fit by trial.** In half the games a wanted part once had no legal spot. The simulation cannot move a pen; the game needs a cheap move, untested here.
4. **Length.** A fast player meets the attack at 14 minutes with 12 pens, perhaps too soon to care.
5. **The first bell.** The careful player rings it 36% of the time, the follower 5%. $300M is tuned to bots, not people.
6. **Danger is a formula.** The band holds on paper; nobody has walked these parks.
7. **Ruler against path** may read as a bug when a covered plaza shuts for three days.

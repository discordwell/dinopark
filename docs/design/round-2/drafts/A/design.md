# Design A: Front and back

Starting point: service logistics. "Dinosaurs need keeper access. Somebody has to feed them and take their shit out but also you have to provide sort of an entertaining Dinosaur experience to your guests."

## 1. The game in one sentence

Every pen has a front for guests and a back for keepers; you fit the guest side and the working side onto one island so that neither sees the other.

**Said aloud:** "Get the park worth the number on the bar before the bell." One bar is always on screen: value, the round's number, days left.

## 2. The core mechanic

Grid: 30 × 20 cells of 50 m; ground open, forest, water or ridge; parcels A to E. A cell holds one thing: pen, building, walk, track, crossing, hedge, or nothing.

1. **Pens.** 3 × 3 (small animals) or 4 × 4 (large), turned before placing. The viewing point is mid-front; the keeper gate mid-back.
2. **Both ends lay themselves.** On placement, the cell in front of the viewing point becomes walk and lays the cheapest route to the nearest walk. The cell behind the gate becomes track and lays itself to the nearest track. Prices per cell: walk $0.2M, track $0.1M, bridge $1M, crossing (one network passing under the other) $3M. No network crosses a ridge. The layer keeps a cell between the networks where it can (routing weight 0.5). Dragging reroutes; the price shows before the click.
3. **Roots.** Walk starts at the visitor center's door, track at the lab's. Staff buildings (barn, station, strongpoint, command center) lay track from their door.
4. **Seen and served.** A pen is seen when its front cell is walk. It is served when its gate cell is track and the track distance to a feed barn's door is within the animal's reach: 14 for plant-eaters, 10 for small carnivores, 6 for the tyrannosaur. The lab is the first barn. A barn is 2 × 2 and costs $6M.
5. **Open.** Only a pen both seen and served counts; an unserved gate is red: "Hungry".
6. **Value.** Appeal is the sum over open pens of species appeal × fence view (wire 1, electric 0.95, moat 0.85) × novelty (1, ½, then ¼ for later pens of a species), minus 3 per walk cell that sees staff ground. Value = appeal × (1 + 0.05 × menace of the scariest open animal) − incident penalty.
7. **Seeing backstage.** Staff ground is track, barns, stations, command centers and the strongpoint. A walk cell sees it when a staff cell is one of its 8 neighbours. It also sees it when a staff cell is 2 cells away and the halfway cell (rounded toward the walk) is not a pen, building, forest, ridge or hedge. Crossings do not count. A hedge costs $0.2M a cell. The rule applies from Series B on.
8. **Days.** Income is 0.06 × appeal less upkeep ($0.03M per track cell from each open pen to its barn, $0.6M a station, $0.8M an armoury, $0.3M an extra barn). An open pen breaks out with chance escape × fence factor (wire 1, electric ½, moat ¼), ×1.5 when its barn is beyond 70% of reach, ×0.6 when a station is within 6 track cells of the gate. A breakout adds menace × (1 + d/6) × 1.5 to the incident penalty, d being the track distance from the nearest station (25 if none); the penalty falls a fifth a day. With an armoury within 10 track cells the animal is shot (pen empty 2 days); otherwise it is stunned and 1 time in 4 the member sent is hurt.
9. **Rounds.** Each opens one parcel, adds one rule, sets one number and its days. A miss gets 2 bridge days, then cuts the next round's money by a fifth; it never ends the game.

## 3. Paths, for the player

Guests walk the stone paths and keepers use the dirt tracks; both draw themselves when you place a pen. Every pen needs stone at its front and dirt at its back, so turn it until both ends are green. Guests hate seeing dirt: keep a pen, a hedge or trees between the two.

## 4. The first ten minutes

| Time | What happens | Words on screen (numbers from rules 6 to 8) |
|---|---|---|
| 0:00 | Visitor center, lab, meadow; three animal cards. | Bar: "Open 2 pens". Advisor: "Boss! Our first animals are ready. Pick one." |
| 0:20 | The animals open for the first time. | The owner's "What, you thought we could clone dinosaurs…" |
| 0:40 | Raptor in hand: a stone stub at the front, a dirt stub at the back, both routes live in green or red. | "Raptor · $20M · +86". "Turn it with R. Guests at the front, keepers at the back." |
| 1:10 | Placed. Guests stroll to the front; a keeper with a bucket walks to the gate. | Sign: "Sable". The owner's "Personally I recommend giving people what they expect!…" |
| 2:00 | Second pen open. | "Series A · $55M. Make the park worth 250 in 3 days." |
| 3:00 | Parcel B lights up. A pen there has a red gate; its dirt stops short. | "Hungry". "Too far for the keepers. Build a feed barn out there." Barn joins the palette. |
| 4:00 | Barn placed; the gate turns green. A day passes in 10 s. | "Day 1 · +$7M" |
| 6:00 | Keepers answer a breakout (no stations yet). | "Raptor out at Sable. Guests hurt. −47" |
| 7:30 | Series B opens parcel C across the river. Walk cells that see dirt show red dashes. | "Series B · $70M. Worth 350 in 3 days." "Guests can see the dirt. They hate that. Hide it." Hedge joins. |
| 9:00 | A pen turned to screen a track. | "+44 · hides 5" |

## 5. How mechanics arrive

There is one park. Each round opens one parcel of different ground: Pharaoh's change of map, kept on the island the night needs.

| Round | Parcel | New thing | Number | Days |
|---|---|---|---|---|
| Seed | A, around the visitor center | Front and back | 2 pens open | 2 |
| Series A | B, east | Barns and reach | 250 | 3 |
| Series B | C, across the river | Being seen: hedges, crossings | 350 | 3 |
| Licence | D, beyond a ridge | Regulation §1 and §3, inspected on the last day | 430 | 3 |
| IPO | E, the north-east forest | §2 armouries, the tyrannosaur | 720 at the bell | 8, money paid daily |

## 6. Regulation

The notice arrives on one card, and the advisor does not comment on it:

> **Dinosaur Park Safety Act.** §1 Every public path shall lie within 500 metres of a manned security station. §2 For each carnivorous animal, three heavy weapons rated to stop it shall be held in a certified armoury at a manned station. §3 Each park shall keep an evacuation point with a helipad at least 500 metres from its command center.

The inspector checks the letter: §1 and §3 as straight lines of 10 cells; §2 by count, any one armoury holding all the weapons (certification $8M plus $0.8M a day per station). A failing clause is fined $10M a day.

| Clause | Cheap letter | What it costs later |
|---|---|---|
| §1 | Stations deep backstage at the edge of the circle, or across the river: 500 m by air, a kilometre on foot. | **By day:** a response travels along the track, so more guests are hurt, and the siren card shows the slower time. An unpatrolled gate keeps the full breakout chance. **At night:** stations are the refuges and saves. The longest stretch between them was 47 to 55 cells at the median (sim). |
| §2 | Certify one station, the one guests see least. | **By day:** only pens within 10 track cells get the lethal answer. Elsewhere it is a stun, and the member sent can be hurt. Members are the night's lives. **At night:** rifles are only where they were stored. The money player walks 27 cells (about 650 m) unarmed, against 6 for the careful player (sim). |
| §3 | The nearest spot 500 m allows. | The night's goal; a near one brings errands (section 7). |

## 7. Day to night

| Decision | In the dark | The day-optimiser's harm |
|---|---|---|
| Pen front | The lit side: lamps, a relay site, the sign | None |
| Keeper gate | A hatch: a dark way into the pen | Back-to-back blocks put every hatch on one lane. |
| Dirt track | Unlit lanes where sight is short both ways: the quiet way | The cheapest track threads between the carnivores. |
| Feed barn | Where hunters feed between hunts | One barn for four carnivores puts a den on the route. |
| Crossing | A tunnel where light meets dark | Skipping crossings means long walks round. |
| Hedges and trees | Cover both ways | Open lawn: seen at twice the range under lamps. |
| Station (§1) | Refuge, save, a member | Stations at the circle's edge leave long gaps. |
| Armoury (§2) | Rifles | One armoury makes the longest walk unarmed. |
| Evacuation point (§3) | The way out | A near exit brings errands across the park. |
| Fence grade | Who is loose | Wire looses every carnivore. |
| Stunned breakouts | That animal is loose and that member missing | Cheap answers by day are paid for at night. |

**Holding the band.** The route runs from the command center to the nearest armoury, then to the relays, then to the strongpoint. It may cross any cell except a pen, building, hedge, ridge or water with no bridge. Relays stand at the viewing points and barns of open pens. The generator adds the relay that passes the most unvisited pens until the route is 70 to 105 cells (1.7 to 2.5 km; a guess for 15 to 20 minutes), has at least 2 relays, none within 12 cells of the door, and passes 60% of the pens.

Raw danger sums hunters within 4 cells of the route, carnivore barns on it, the longest gap between refuges, steps before the first armoury, and the share off the lit walk. The corrected danger is 18 + 0.3 × (raw − 18), held between 14 and 22. It is reached only by waking or sleeping packs (about 2 points each), never by damage or lives: a good park rises a little, a bad one falls a little, the order kept.

**Tasks that cross the park.** Near the door, the exit cannot fill the band, so the relays fall beyond it: 1.8 such relays on average against 1.2 when the exit is far (sim).

## 8. When the attack comes

1. **Unrest builds only in the IPO round.** Each day, every open carnivore pen adds menace × (1.5 if hungry) × (0.5 if patrolled) × (0.8 if an armoury covers it) × √(fence factor). The attack is armed at 50 (tuned by the sim), from day 2 on, with at least 6 open pens.
2. **Armed, the click that confirms the next placement starts it.** The part in hand stands at night as staked-out scaffolding.
3. If the player places nothing for a whole day while it is armed, the attack fires during the next day's report.
4. It never fires later than the eve of the bell.

**Why it surprises.** The IPO round is the busiest: new ground, the tyrannosaur, and money that comes daily. In the sim, 59 to 73% of attacks fired on a placement. Unrest is never shown.

**How security delays it.** Careful parks broke on day 4 (3 to 6), the others on day 2 (sim), bigger by then, which the generator evens out.

**Building on.** The bell still rings on day 8, on the park as the night left it: animals killed at night are gone ("Restock"), lost members leave stations unmanned (§1 fails until they are replaced), switched-on relays stay on, and the blue-ink notes are the repair list. After the bell, free building.

## 9. Attachment

Cheapest first: generated animal names on gate signs, renamed with one click; each member's face at their station and keepers' at their barn; six fence colours; the first raptor's and first tyrannosaur's moments ("Underwhelmed?" kept). At night each sign still carries the name the player knew. Later: genetics for colour, theme zones, guest stories.

## 10. Kept, reworked, deleted

**Kept:** the site, species, fences and breakout chances; stations, command centers and the seat; the strongpoint, sirens, IPO and contain; the whole night and all the art; value and risk in the hand; `spurTo`, which now lays both networks; `builderBot`, `testing/parks.ts`, `?state=`.

**Reworked:** the service road becomes the track network with gates attached; pens gain a front and a back; `rate.ts` becomes seen, served, novelty and exposure; the lab is the first barn; the armoury is a station upgrade (`station.ammo` exists); rounds become parcels; the advisor's lines; the generator reads track as dark lanes and barns as dens.

**Deleted:** the ordered walk (`stops`, `orderStops`, `trimWalk`, the order panel, `loop.ts`, reveal, finale, lull, walk-back, five refusals); the demo's thrill gate; platforms, decks and glass as separate moments (a deck becomes a later front upgrade).

**First, the owner's ask.** `?attack=now&park=careful|average|reckless` loads a park saved from the sim's players and cuts to the opening; `?attack=now` alone uses the last autosave (every round start saves). URL only, never linked (R32).

**New assets (3, each with day and night forms):** a feed barn, a hedge, and scaffolding. The track reuses `service-road` and the crossing reuses `tunnel.keeper`.

**Estimate (a guess):**

| Lane | Work | Agent-days |
|---|---|---|
| Debug | Skip to the attack | 0.5, first |
| Core rules | Front and back, served, exposure, barns, parcels, unrest | 3 |
| Builder UI | Turning pens, the two-ended ghost, dashes, hedges, renaming | 3 |
| Economy | Port these bots and recalibrate | 2 |
| Regulation | The Act, the inspection, the armoury | 1 |
| Generator | The route band, dens, tasks, scaffolding | 2 |
| Art | Three assets (Astra) | 1 |
| Play-testing | Two strangers | 1 |

That is about 13.5 agent-days, or 4 to 5 days in parallel.

## 11. The simulation and its results

`sim.mjs` implements rules 1 to 9, the Act and section 8 on a generated island (meandering river, two ridges, four forests, five parcels), 200 seeds, three players. **Advisor** does the advisor's one instruction at a time (animals in the owner's order, a barn, a hedge, a clause), each where the hand shows most value. **Money** places whatever raises value most for its price: wire fences, cheapest compliance, one armoury at the station guests see least. **Careful** weighs breakout risk: electric fences, a moat for the tyrannosaur, a station patrolling every carnivore gate, several armouries. Minutes are guessed play time: 34, 18 and 30 s a placement, 10 s a day, 20 s a siren, 12 s a card, 30 s a stuck moment (the number unmet and no move that helps). Night cells are 24 m.

```
Design A sim: 200 seeds x 3 players, 43.4 s
SUMMARY (p50 unless marked)
player  | attack | on a click | IPO day | minutes | value at attack | bell passed | stuck/run (Licence, IPO) | armouries | CC->armoury | longest gap | tasks (past exit) | danger raw -> corrected
advisor | 100% | 59% | 2 (2-3) | 22 (19.6-25.6) | 726 (524-807) | 59% | 2.2 (1.3, 0.7) | 1 | 11 | 55 | 2 (1.6) | 20.4 -> 18.7
money   | 100% | 73% | 2 (2-3) | 14.5 (12.9-17.8) | 749 (522-841) | 81% | 2.3 (1.2, 0.8) | 1 | 27 | 50 | 2 (1.4) | 26.4 -> 20.5
careful | 100% | 73% | 4 (3-6) | 22.2 (20.3-25) | 704 (508-791) | 68% | 3.1 (1.1, 2) | 2 | 6 | 47 | 2 (1.6) | 16.1 -> 17.4
danger p10-p90 width over all parks: raw 14.1, corrected 4.2; past-exit tasks: exit near 1.8, exit far 1.2
```

The full output, with every spread and night fact by player, is `sim-output.txt` beside this file; `node sim.mjs` reproduces it exactly.

What it shows: everyone reaches the attack, after 14 to 22 minutes at the median, mostly mid-placement; the IPO number is in doubt for all three; the careful park waits two days longer; only the careful player certifies a second armoury, and the money player starts the night 27 cells from a rifle against 6; the generator narrows danger 3.4 times and keeps the order; being stuck clusters in Licence and IPO.

## 12. What is most likely wrong

1. **A solved block.** Walk, pens, track, pens, walk is the obvious tiling; only each parcel's ground breaks it.
2. **Seeing backstage is the hardest rule to read.** The sim's players leave 24 exposed walk cells at the median.
3. **The timing is mostly the day-2 floor.** "Deep in planning" is a click, not a project. An Ice Age moment needs a multi-stage project in the IPO round.
4. **Good moves run out before money does**, which is where being stuck comes from (Licence and IPO).
5. **Two relays every night** fill the band in almost every park, so nights may feel alike; band and danger terms are guesses.
6. **The tyrannosaur's reach of 6** drags a barn into the park's middle, so the best park may be the ugliest.
7. **Every number was fitted to three scripted players**, not to people.

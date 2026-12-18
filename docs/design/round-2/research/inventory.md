# The builder as built: an inventory

Worktree `dinopark-game-5c26cdf7` at `5f61a4f6` (live build `4ba0ceb`). **[I]** marks an inference. Line counts are source lines without tests.

## The loop today

1. **Seed.** The visitor center and lab already stand. Pick one of three starter animals; one click lays its pen. Put a platform at its fence, then "Present the demo". Demo thrill of 3 or more pays Series A ($80M + $3M a point).
2. **Series A.** The advisor names each step: animals, a command center (the seat), a viewing point per pen (it lays its own path), the strongpoint, and stations until every walk cell is within 500 m of one. Fences, decks and tunnels are optional. The pointer shows each part's value and risk before the click.
3. **Opening week.** Four 10-second days. At a siren you pick a member and stun or lethal, each priced. Series B (a year's profit) arrives after day 2.
4. **Bell.** A drill times the seat-to-headline walk, then the IPO valuation meets a **$355M gate**. A miss gives a $20M bridge round; a second miss sells the park. **$1,000M** offers contain at night.

**The score is one number:** profit a year × multiple + cash. Guests = 40 × appeal, capped by viewing capacity. Appeal = thrill × fit to a fear band of 4 to 7. Tickets cost $80. The multiple is 6 + the headline's menace × how close guests see it.

Strangers were never in doubt: the advisor and the value under the pointer made every choice for them.

## Parts and mechanics

| Part / mechanic | By day | At night | Code / art lines |
|---|---|---|---|
| Visitor center, lab (placed by the game, 2×2) | Walk ends; keeper tunnels start at the lab | Landmark; the lab's 2 compy packs | art 321, 251 |
| Pen + species (7) | Side 3, 4 or 5; awe, menace, strength; forest pen = habitat; next to plant-eaters = hungry; 35% hidden defect | Held or loose; the headline breaks the dome | `facts.ts` 268; night `step.ts` 948; animals 1,500; habitats 780; gate 190 |
| Fence: wire, electric, moat | Less visibility and fear; breakout chance ×1, 0.5, 0.25 | Decides who is loose | art 200 |
| Platform ($2M) / deck ($4M) / glass ($1.5M a cell) | A "moment" for 400, 300 or 500 guests; deck thrill ×1.5, glass ×2 | Relay sites; crowd packs feed there | art 150, 173, 109 |
| Guest walk ($0.2M a cell) | Orders the moments; sets regulation distance and team routes | Spine of the level: lamps, firm ground, tour coverage | spur code about 250 of `commands.ts` 889 **[I]**; `loop.ts` 134, `moments.ts` 253, `shown.ts` 115 |
| Service road (free) | Joins buildings to the walk | Walkable; the drill's route | in `facts.ts` |
| Security station ($10M) | The 500 m regulation; its member answers sirens | Save and refuge; rifle, flare, a waiting member; dark until its relay is on | art 559 |
| Command center ($4M, several allowed) | The seat (purple glow); a near seat watches pens within 4 cells for 8 risk a day | The dome the claw breaks; unused seats are dark refuges | art 401 + opening set 990 |
| Strongpoint ($6M) | At least 10 cells from the seat; halves guest harm within 10 cells | The goal; its door needs relays | art 496 |
| Keeper tunnel ($0.4M a cell) | Fewer breakouts | Hidden way into an empty pen | art 199 |
| Advisor | Leads to two thirds of the gate | none | about 600 |
| Value and risk in hand | Value change; breakout ring | none | about 350 |
| Week and sirens | Team, stun or lethal; Series B | Stunned animals loose, injured members gone, incident sites wrecked | about 1,260 with console |
| IPO, drill, bridge | Pass or fail | One crowd pack per $150M; contain offer | `funding.ts` 295 |

Totals: `src/core` 16,940 lines, `src/game/builder` 2,832, `src/level` 1,556, art 25,967.

## The guest walk, and what confused people

**Design (rules 18 to 27b).** The owner's model was "a build-your-own coaster in Rollercoaster Tycoon". A loop leaves the visitor center, passes the viewing points in an order the player sets, and returns. The order sets a moment's thrill:
- Novelty: a species counts in full the first time, a quarter the second, then nothing.
- Reveal: ×1.25 after 5 or more quiet cells.
- Finale: ×1.5 on the last moment.
- Lull: −3 for more than 12 quiet cells.
- Walk-back: −0.15 for each cell walked twice.

Since R78 each viewing point lays its own out-and-back path, so **the player need never build or order a walk** (the drag tool and order panel remain). The order survives only as rating math they never see **[I]**.

**The owner:** "I found the mechanic with paths confusing as designed. Maybe it's not quite the right concept." "it makes building the walkways just fucking confusing." "it does just feel like a pile of stuff."

**Strangers:**
- The first lost 17 minutes to "The walk has to come back to the visitor center" and "The walk misses a viewing point. Reroute it, or change the order." Every cell near a new pen said "Must join the walk".
- The second spent "44 min, 37 of them on the walk" and never opened. "the site's own shape blocks the loop … 26 undos."
- After R78: "the walk is gone as a task", but "a viewing point the advisor asks for can count for another pen", and a pen read "unseen" beside its own platform. On loops (R85): "Never noticed … I never opened the walk tool."
- What was left: "I was never near failing, and nothing asked me to choose between safe and dangerous"; "13 minutes of watching a bar"; "the lab guy tells you which animal to buy and the hand tells you where it is worth most."

## The map

30 × 20 cells. A cell is 50 m on paper (the 500 m regulation is 10 cells) and 24 m in the walked world, so the night's park is 720 × 480 m.

Four terrain kinds: open, forest, ridge, water. One river in rows 1 to 6, two ridges of 4 to 7 cells, four forest patches. Meadow, sand and island are art only **[I]**.

## What the level generator reads

`generateBreachLevel(park, risk, seed)` (`src/level/generate.ts`) reads:
- **Park:** `terrain`; `pens` (species, corner, tier); `views` (kind, pen, cells); `walk`; `stations`; the seat (`bunker`) and `otherCenters`; `strongpoint`; `lab`; `visitorCenter`; `keeperTunnels`; `detail`; `operations.events` (stunned pens, injured members, incident sites); `ipo.valuationM`; `ipo.pastContainLine`.
- **Risk:** seat days add hunting packs (one per 20 points), and the first two acts post members to far stations.
- **Via `ratePark`:** the headline (the most menacing species guests see), each moment's thrill (one relay per moment, at most 10; crowd packs go by thrill), hungry pens, and the bolt hole.

The night's own Held–Karp tour sets the visiting order, not the stop order. The walk's sequence matters only for paving joins and glass-tunnel mouths **[I, from code]**.

A new core must still produce: pens with fences, viewing points with a thrill, a joined path network, buildings and stations, a headline, a valuation, the week's events.

## Art that exists

Every asset has a day form and a night form.

- **Animals:** apex, velociraptor, dilophosaurus, compy, gallimimus, stegosaurus, triceratops, diplodocus.
- **People:** guest, keeper, detail (six), founder; portraits.
- **Buildings:** visitor-center, lab, bunker+console, strongpoint, station.security, station.ammo.
- **Pens and ways:** ground.exhibit, gate.pen, fence wire/electric/heavy/light/broken, moat, platform.viewing, platform.deck, tunnel.glass, tunnel.keeper+hatch, path, service-road.
- **Land:** park, forest, ridge, water, coast, verge, forecourt, drive, gate.site; plants areca, heliconia, meadow, rosette, sea-almond.
- **Props:** bench, bin, crate, debris, carcass, flags, flowerbed, ices, lamp, left, parasol, balloons, radio, jeep, flare, sign.exhibit/pip/regulation, welcome; car, shuttle, helicopter.
- **Night:** relay.box; markers relay/team/incident; opening claw/dome/door/map/tunnel; fp hands/map/rifle/flare; fx blood/dust/flare-glow/muzzle/spark/stun/tracer.
- **UI:** icons, cards, emblem.

## If the ordered walk went away

**Keep:**
- Site, pens, species, fences and breakout chances; every building and its night role.
- The regulation, measured along paths.
- The week, sirens, IPO, bridge and contain (re-measure the numbers).
- The whole night, the value and risk in hand, and all art.
- The `spurTo` pathfinder.
- The scripted parks (`builderBot`, `testing/parks.ts`, `?state=`): a ready source of prebuilt parks for "skip to the attack" **[I]**.

**Rework:**
- `moments.ts` and `rate.ts`: thrill without order.
- `advice.ts`, `valueChange.ts`.
- `park.walk` becomes a set of cells, so `walkSteps` and `relayCellOf` go by adjacency.
- `guests.ts`, `response.ts` (incident at the first view by walk order), `facts.walkCheck`, the three builder bots.

**Delete:**
- `stops`, `orderStops`, `trimWalk`, and the walk-order panel in `builderScreen.ts`.
- `loop.ts` (R85) and the pending walk value (`finishedWalk`, R76).
- The reveal, finale, lull and walk-back bonuses.
- Five walk refusals.

This is a few hundred lines **[I]**.

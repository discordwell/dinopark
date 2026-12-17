# The coordinator's rulings on the mechanics drafts

2026-12-16. Three judges read the five drafts, one lens each. Their reports are beside this file. Each chose a different base, so the choice is the coordinator's and is recorded here with its reasons. The synthesis writes `docs/design/01-mechanics.md` from these rulings.

## The verdicts

| Draft | Owner's rows | Buildable | Bold | Sum | Rank by simulation (all three judges) |
|---|---|---|---|---|---|
| seat-a | 7 | 8 | 7 | 22 | 1 |
| seat-b | 6 | 7 | 8 | 21 | 2 |
| seat-d | 8 | 6.5 | 5 | 19.5 | 3 or 4 |
| seat-c | 5 | 5 | 6 | 16 | 3 or 4 |
| seat-e | 3 | 3 | 3 | 9 | 5 |

The owner's-rows judge chose seat-d, the buildable judge seat-a, the bold judge seat-b.

## The base: seat-a

- All three judges ranked its simulation first, and it is first or second under every lens. No other draft is.
- Its builder is the one where the order of the walk is the puzzle: novelty, the reveal, the finale, the lull, fear as the mean of the three scariest moments. That is the closest thing in the set to the owner's "build-your-own coaster" (O25) with "proximity bonus / location optimization" (O26), and the builder is where the player spends the first hour.
- Its breach is the cheapest to build and to test headless, and the only one measured inside the frame's 30 to 40 minutes.
- Its faults are that the breach runs to a schedule and that it reads four owner rows away (O9, O14, O16, O33). Each is fixed below with a rule from seat-b or seat-d, both of which were written for exactly those rows.

## Rulings

Rule numbers are the drafts' own (for example "a r47" is seat-a rule 47).

**Kept from the base.** The site, the money, pens, the guest walk and its moments, the ratings and the valuation (a r1 to r29), station coverage measured along the walk (a r30), the bridge round (a r45) with a card that names the two largest gaps to the gate in dollars, fodder packs at relays (a r51), stations as ammunition and saves (a r53), the detail taking lethal hits (a r54), the lever and free-lunch tests.

**R1. Trim (O29, O30).** Six species: drop the brachiosaurus and the spinosaurus and their quirks, and drop bridges, so the river is an obstacle. Keep "hungry" (a r9): it is the proximity rule the owner asked for. Fold the escort fee into the errand's one sentence, with no separate fee rule. The founder share (a r57) stays only as the score line on the ending card.

**R2. The game says it is risky (O8).** No text the player can read says that the first half cannot hurt them. That fact is for designers and tests only. In the game the three risky acts carry warnings.

**R3. The bolt hole (O9).** Take seat-d's underwriters' drill (d r21, r44, r47): when the park goes public a drill times a response from the bunker, ignoring posted members, and a slow response costs valuation. A bunker far from the park must be comfortable in the first half and expensive at the IPO. The simulation must show both, and must show that the bolt hole is not a free gain in the breach.

**R4. The cull and the escape (O11, O12, O15).** The headline's strength sets how many members the cull kills, and one member always leaves the bunker with you. If the simulation finds that this reopens a dominant build, change the cull's size, not the companion.

**R5. Finding your lives (O14, O15).** Scattered members do not rejoin by themselves (a r47 is dropped). Each waits at a security station, the stations farthest from the bunker first (seat-b, seat-d). A radio roll call at the bunker door names every survivor, the station where each waits, and the risky act that sent them there (seat-b r56, seat-c). You collect a member by reaching that station. A member who is with you never dies offscreen.

**R6. Contain or escape (O16).** The choice is earned in the first half: the IPO valuation reaches a contain line above the gate (seat-b r36). Deaths in the breach do not remove it (a r56 is dropped). The simulation sets the line so that a greedy builder earns it about half the time.

**R7. Keeper tunnels (O33).** Take seat-d r18 and r62: a keeper tunnel runs from the lab to one pen, its entrance is inside the pen, it opens only when that pen's animal is loose, and nothing attacks underground. Tunnels are not the first cut.

**R8. Stun has a price (O34, O35).** Take seat-b r48 and r60: an animal stunned in operations learns the way out, and is loose in the breach whatever its fence. Lethal costs money and reputation at once. Stun costs later, in person.

**R9. The console (O5).** The console is a small live map: the player picks which team goes and whether it carries stun or lethal rounds, and watches it travel. Standing orders exist for the scripted player only. If the build runs late the first cut is the generator's padding relays, not the console.

**R10. The regulation (O21).** The game shows the owner's sentence with the typing slip fixed: "Regulations require a security station located within 500m of all public areas." The code marks it with a dated comment.

**R11. As much of the park as possible (O17).** When the generator drops or adds relays to fit its minutes band, it picks the set that keeps the most distinct public cells on the tour (seat-e). The simulation reports the share of public cells walked, with a target of 70% or more.

**R12. Dying (O22, O29).** No count of deaths ends the run. A death reloads at the last station. Before the first station, a death restarts you outside the bunker door with what you had there (seat-b r54).

**R13. The headline hunts (O11, O31).** Drop the scheduled headline (a r52). The animal that broke into the bunker cannot be killed and its hit is always lethal. It comes in strikes. The walking distance to the next strike is drawn from the seed. Its call is heard when 150 m remain (seat-d r56, as a tell and not a timer). It never strikes underground or inside a station. During a strike it is a real animal that hunts until the player breaks its line of sight for a few seconds, goes underground, or reaches a station. A flare draws it off (seat-b). Fodder packs also feed at the viewing points where guests were hurt in operations.

**R14. Causes.** Every breach death is tagged with the builder choice that caused it: the headline, a fence tier, a stun, a feeding site, or scatter. Target: over 80% of deaths carry a cause.

**R15. The simulation.** seat-a's simulation is the base. Port seat-b's annealing search and run it at 1, 3 and 9 times the budget; port seat-d's copied-recipe replay; report seat-c's frontier table. Pass conditions: at 9 times the budget the twist-aware median survival is under 75% and under 10% of maps go public and survive 90%; no lever buys more than 15 survival points per 10% of valuation; free geometry buys at most 8; no copied recipe goes public and survives 90% on more than 25% of fresh maps; the careful first-timer reaches the IPO at least 60% of the time counting the bridge round; the breach median is 30 to 40 minutes; an unspoiled greedy player finishes within three reloads at least 85% of the time.

**R16. Held for later, not in version 1.** seat-e's contact sheet (viewing-point photographs as the breach map), an apex that roams the whole park all the time, seat-b's founder premium, seat-c's "every pen breaks", seat-d's third-death ending and its valuation multiplied by the top animal's danger.

## Scale

The base's cell is 50 m on paper, which makes the 500 m regulation ten cells. The world the player walks is drawn smaller than that: one cell is `CELL_WORLD_METRES` (24 by default), so that pens hold animals at a size that reads from above and a walk across the park takes minutes, not a quarter of an hour. Distances in rules and on signs stay in the paper's metres.

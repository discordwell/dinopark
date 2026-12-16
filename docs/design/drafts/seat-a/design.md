# Dinopark mechanics draft, seat A: builder first

This draft keeps every rule in the owner's notes and the frame. It breaks none of them.
It starts from one claim: the dinosaur viewing experience (DVE) builder is a tour-design
puzzle that is worth playing for its own sake, and every other system reads the tour.
The guest walk the player designs becomes the spine of the breach, the moments that
sell tickets become the relays the player must restore, the animal that investors pay
for becomes the animal that breaks into the bunker, and the stations the regulator
demands become the only ammunition on the island.

Numbers carry one of three marks. **[J]** is my judgment, set first by reasoning and then
tuned against the simulation. **[D]** is derived from other numbers by arithmetic.
**[M]** is measured by the simulation in `sim/` (500 seeded runs per builder unless the
text says otherwise; the tables are in `sim/results.md`).

## 1. The design in one page

**A minute of building.** You drag a 5-by-5 pen onto the ridge-side meadow and drop a
tyrannosaurus in it. The pen glows: hungry, because the triceratops pen sits two cells
away. You pull the guest walk past the west fence, then decide the walk should reach
the tyrannosaurus last, after six quiet cells of forest path, so the moment gets both
the reveal and the finale bonus. A feeding deck at the fence adds half again. The fear
meter spikes to 8.1: too scary, guests will refuse. You swap the deck for a glass
tunnel through the gallimimus pen earlier in the walk, which lowers the average of the
three scariest moments to 6.6, inside the 4-to-7 band. The regulator's overlay turns
one stretch of path red: it is more than 500 m from a station along the paths. You
could place a third station for $10M, or bend the walk back past the existing one.
You bend the walk.

**The whole builder act (about 40 minutes).** The seed round gives $28M for the visitor
center, the lab and one demo pen. You walk into that pen in first person once; nothing
can hurt you. Demo day turns the demo moment into a Series A of about $100M. Then you
build: three or four exhibits, the guest walk that strings their viewing points into a
sequence, the stations the 500 m rule forces, the bunker, the strongpoint. The game
offers three things it calls dangerous: walking into a pen to inspect it, sending a
detail member on an errand, standing on the deck for the test ride. Each pays in the
builder. None can hurt you. Each is recorded.

**An operations day (about 3 minutes).** The park opens. A day passes in thirty
seconds of sped-up guests. A siren: the velociraptors are through the tier-1 fence.
The console shows the nearest station 7 cells away along the path. Stun rounds avoid
the 2% kill penalty but raise the chance that guests are hurt before the team arrives;
lethal rounds end it at once but cost half a raptor. You choose, click, and watch a
dot move. Between breaches you tune: move a viewing point, upgrade a fence, ride the
test run. Six days, two to four breaches, then the IPO bell.

**A minute of the breach.** The bell cuts to black. You are on the bunker floor; the
tyrannosaurus you sold to investors is in the doorway, and one of your five-person
detail is already dead stopping it. You run the service road to the walk with one
member behind you, 12 rounds and a map of five dead relays. At the stegosaurus deck,
where guests stood that morning, two compy packs are feeding. You fire six rounds.
A third pack drops from the rail behind you; a lethal bite becomes a detail member
stepping in front of it. He dies. You restore the relay; a scattered member who was
inspecting the raptor pen when the power failed jogs in from the dark.

**The whole run (about 115 minutes).** Seed and demo (10), Series A build (40), operations
(18), the bunker breach and cull (2), the relays (30 to 40), the strongpoint and the
choice to contain or escape (5), the ending card. The valuation you built is the score;
the share of it you keep depends on how you leave the island.

## The seven open questions, answered

**Q1. The DVE builder.** The player places pens (one species each, a fixed square
footprint), fences, viewing points, the guest walk that orders them, stations, a bunker
and a strongpoint, in that order of importance. The puzzle is the sequence, not the
pieces: novelty, reveal, finale and lull turn the order of moments into thrill, terrain
(ridge, forest, water) and adjacency (hungry predators) turn placement into thrill,
and the fear band forces the scariest moments apart. Four exhibits can be walked in 24
orders and six in 720, and the regulator's path-measured 500 m rule makes every order cost a different
number of stations. The greedy builder's 500 parks spread over four shapes with no shape
above 38% (linear) [M]. *Rejected:* a coaster-style track editor with curves, slopes
and vehicle speeds. It doubles the interface, and its pieces have no second meaning on
foot. The ordered walk keeps the coaster feeling (sequence, pacing, a finale) with one
tool, and the walk is the level.

**Q2. Ratings and valuation.** Thrill is the sum of moments; fear is the mean of the
three scariest moments and guests want it between 4 and 7; appeal is thrill times the
fear fit; guests, ticket and revenue follow from appeal; the multiple is 6 plus the
headline's menace times its closeness. Valuation is profit times multiple plus cash.
The gates are demo thrill 3 for Series A and $600M for the IPO. At $450M the
twist-aware builder reached 90% survival on 36% of maps [M]; at $600M, with rule 54's
lethality, on 1 map in 471 [M]. Because guests and ticket both rise with appeal,
valuation rises with roughly the square of appeal [D], so the last scary moment is
worth the most. *Rejected:* a separate "danger" rating
that investors pay for directly. It turns the builder into a slider and lets a player
buy danger without building anything to see. In this draft investors pay for one thing
only: how close guests stand to your most menacing animal.

**Q3. Operations.** Six console days, two to four small breaches. Each breach is one
decision (stun or lethal) and one click (dispatch). Incident chance grows with the
response distance along the paths and with the bunker's distance from the pen. Stun is
cheaper in valuation and slower; stunning a strength-3 animal puts your own detail
next to it. The wrong expectation it builds: breaches are a valuation problem you solve
from a desk, stations are where teams come from, and the stun gun is the humane default.
In the breach there is no desk and no stun, stations are where ammunition is, and the
member you lost stunning the tyrannosaurus is not there to take a bite for you.
*Rejected:* a real-time tactics layer with unit control. It costs a third game and
teaches skills the breach never uses.

**Q4. The park-to-level generator.** `generateBreachLevel(park, risk, seed)` rolls which
animals are loose (strength against fence tier; ties go to the seed), turns the walk,
service roads, empty pens and keeper tunnels into the walkable map, gives each loose
large animal a territory, puts one relay at each exhibit's best moment, trims or tops up
the relays to a 25-to-40-minute estimate, puts every fodder pack at a relay, and places
the detail. Section 5 shows it on a linear park, a loop and two hubs. *Rejected:*
hand-built level chunks stitched per exhibit type. They cannot follow the walk the
player designed, and they cost art the asset stream does not have.

**Q5. The first-person half.** Walk, sprint, crouch; one rifle; fodder packs you shoot;
large animals you avoid; the headline that hunts you twice. The detail is the life
system: five members, one killed in the cull, two scattered by your risky acts who
rejoin at the first and second relays, and each lethal hit taken by one of them.
*Rejected:* scattered members waiting at the places you took the risks, found by
detours. The simulation showed survival then hinged on layout trivia (correlation
-0.69 between survival and fights fought before regrouping [M]), and the twist-aware
builder exploited it. Section 5 of `sim/results.md` has the history.

**Q6. Twist resistance.** Three rules tie danger in the builder to danger on foot, each
in one sentence: the headline that sets the multiple is the animal that breaks in; the
IPO valuation sets the number of feeding packs; fence tier against strength decides who
is loose. Every lever a prepared player can pull has a price in valuation, measured in
the lever table of `sim/results.md`. The twist-aware builder, which searches for the
park that survives best while still reaching the IPO, gains 13.4 survival points over
the greedy builder at 89% of its valuation [M] and reaches 90% survival on 1 map in
471 (3% of maps for a median-skill player) [M]. *Rejected:* random breach severity to
blunt foreknowledge. It replaces a tradeoff with noise.

**Q7. Pace and tone.** The beat sheet is in section 6 with the playtest. The tone moves
from brochure (seed, demo day, the builder's soft music and guest chatter) through
procedure (the console's clipped radio) to horror (the cut to black and the bunker
floor). The two endings are a contained park that reopens and a helicopter over a park
you lost.

**Cuts and merges.** Cut: later funding rounds, a second DVE, vehicles, staff hiring,
weather, animal welfare meters, guest needs, and real-time unit control. Merged: the
console's response teams and the breach's detail are the same five people; ammunition
and save points are both stations; the frame's "breakages" are the relays and they sit
at the best moments. **Cut first if the build runs late: keeper tunnels.** The
simulation's builders use fewer than one per park [M], they need their own underground
art, and removing them changes no other rule.

## 2. Complete rules

Each rule is one sentence as it would read in the manual. Numbers in rules are [J]
unless marked.

**The site and the money**

1. The site is 30 by 20 cells of 50 m; the map seed draws one river, two ridges and four forest patches.
2. The seed round pays $28M for the visitor center ($6M, on the south edge), the lab ($6M) and one demo pen with a gallimimus, stegosaurus or dilophosaurus.
3. You walk into the demo pen once in first person, and nothing in the first half can hurt you.
4. On demo day investors score the demo moment's thrill; below 3 you rebuild the demo, otherwise Series A pays $80M plus $3M per point.
5. Unspent money carries over and counts toward valuation at face value.

**Pens and animals**

6. A pen is a square whose side the species sets (3, 4 or 5 cells), and pens may not touch each other, water or buildings.
7. A pen comes with a tier-1 wire fence; tier 2 (electric) costs $0.25M and tier 3 (moat and wall) $0.6M per cell of fence, and a pen has four times its side in fence.
8. A pen at least one third forest is a habitat: it breaches 4 points less a day and its moments lose 20% visibility.
9. A predator whose pen is within 3 cells of a herbivore pen is hungry: its moments are worth 20% more, it breaches 4 points more a day and it is one point stronger in the breach.
10. The brachiosaurus is tall (seen from one cell farther, never hidden by forest), the spinosaurus swims (its moments are worth 30% more if its pen touches water), and velociraptors are clever (they break out when strength equals fence tier).
11. Every animal delivery costs a $5M escort fee unless a detail member runs it as an errand (rule 36).

**The guest walk and its moments**

12. The guest walk leaves the visitor center, passes your viewing points in the order you set, and returns; it may reuse its own path, and you pay for each cell once.
13. Path costs $0.2M a cell, a bridge over water $1M a cell, and a glass tunnel through a pen $1.5M a cell.
14. A viewing point stands on the walk facing one pen, at the fence (gap 0), near (gap 1) or far (gap 2); a ridge cell or a tall animal adds one cell of sight.
15. A platform costs $2M; a feeding deck costs $4M, must stand at the fence, and makes its pen breach 4 points more a day.
16. Every viewing point and every glass tunnel is a moment, and a glass tunnel counts as inside the pen, with no fence to dim or calm it.
17. A moment's thrill is awe times proximity times visibility times novelty times its bonuses (table 3.2).
18. The first moment of a species counts in full, the second counts half, later ones a quarter.
19. A moment reached after five or more cells without a moment is a reveal and is worth 25% more.
20. The last moment of the walk is the finale and is worth 50% more.
21. Every stretch of more than 12 cells without a moment is a lull and costs 3 thrill.
22. A moment's fear is menace times proximity fear times fence fear, 20% more on a deck, and the park's fear is the mean of its three scariest moments.
23. Guests want fear from 4 to 7; each point below 4 costs 10% of appeal, each point above 7 costs 15%, and appeal never falls below 40% of thrill.
24. Appeal is thrill times that fear fit.

**Money from guests**

25. Guests a day are 40 times appeal, up to capacity: 400 per platform, 300 per deck, 500 per glass tunnel, 4,000 at most.
26. A ticket costs $30 plus $1 per point of appeal, and revenue is guests times ticket times 365.
27. Operating cost is $4M a year plus $3M per station, $1M per pen and 10% of the animals' prices.
28. Your headline is your most menacing species, and the multiple is 6 plus its menace times the closeness of its closest moment (inside or fence 0.5, near 0.3, far 0.15, never seen 0).
29. Valuation is profit times the multiple plus unspent cash.

**Security and buildings**

30. Every cell of the walk must be within 500 m of a security station, measured along the walk and the station's service road; a station costs $10M.
31. Every building gets a free service road to the nearest point of the walk.
32. The command bunker costs $4M and goes anywhere on dry land.
33. The strongpoint costs $6M, must stand at least 500 m from the bunker and within 500 m of the walk.
34. A keeper tunnel joins two pens underground for $0.4M per cell between them, and each pen with one breaches 4 points less a day.
35. Pens within 500 m of the lab get vet care and breach 3 points less a day.

**Personal risk**

36. An errand sends one detail member to escort a delivery, waives its $5M fee, and adds 8 risk.
37. An inspection is a first-person walk into a pen that reveals its sweet spot (its moments are worth 15% more) and its hidden defect if any (35% of pens have one, worth 6 points a day until fixed for free), and adds 8 risk.
38. The test ride puts you on a feeding deck while the walk runs, adds 10% to the IPO valuation, and adds 10 risk.

**Operations**

39. Operations last six days, and each day each pen breaches with chance 3% times (strength minus tier plus 2), adjusted by rules 8, 9, 15, 34, 35 and 37, never below 1%.
40. At least two breaches happen and at most four reach the console.
41. For each breach you choose stun or lethal rounds and the nearest station's team responds.
42. Guests are hurt with chance 6% per cell of response distance beyond 3 (half again with stun) plus 4% per cell the bunker sits beyond 300 m from the pen, at most 70%, and halved if the pen is within 500 m of the strongpoint.
43. Each incident costs 10% of valuation and each kill costs 2% plus half the animal's price.
44. Stunning a strength-3 animal takes your own detail, and 30% of the time one member is injured and misses the breach.
45. The IPO valuation must reach $600M; a miss brings a bridge round of $20M, a rebuild and three more operating days, and a second miss sells the park, so you keep no stake but the breach still comes on the buyer's opening day.

**The breach**

46. At the IPO your headline breaks into the bunker, the cull kills one detail member there, and you start with the five-member detail less the injured, the scattered and the dead.
47. Each of your first two risky acts left one member away from you; the first rejoins at the first relay you restore and the second at the second.
48. An animal is loose if its strength, plus one if hungry, beats its fence tier; on a tie the seed decides, velociraptors always get out, and the headline is always out.
49. A loose large animal holds every walkable cell within 5 cells of its pen; a held animal stays home and meets anyone who enters its pen.
50. The strongpoint door opens when every relay is on; there is one relay at each exhibit's best moment, and the generator drops relays or adds them at other moments, two to five in all, to bring its estimate between 25 and 40 minutes.
51. Fodder packs wait at relays: two from the lab hatchery, one per $150M of IPO valuation at the best relays, one or two per loose small predator at its own relay, and one per 20 risk at the relays nearest the bunker.
52. The headline comes for you at the second relay and at the last relay.
53. You start with 12 rounds, a station refills you to 24 and saves your game every time you reach it, and a pack costs 3 rounds per point of strength.
54. A lethal hit is taken by a detail member who stops the threat and dies 65% of the time against fodder and 85% against a large animal.
55. A lethal hit with no member left kills you, and you reload at your last station with what you had there.
56. At the strongpoint, if you never died and two members are with you, you may contain (return to the headline's pen and drop its gate) or escape; otherwise you escape.
57. You keep 100% of the valuation if you contain and 35% if you escape, less 10 points per death, never below 5%.

## 3. The numbers

All constants live in `sim/data.mjs`; the game reads the same table.

**3.1 Economy**

| Item | Value | Mark |
|---|---|---|
| Seed round | $28M | J |
| Series A | $80M + $3M per point of demo thrill (gallimimus at the fence 4.5 gives $93.5M, stegosaurus at the fence 7.5 gives $102.5M) | J, D |
| Total budget | about $120M to $131M | D |
| Escort fee per animal | $5M, waived by an errand | J |
| Guests a day | 40 x appeal, up to capacity (4,000 at most) | J |
| Ticket | $30 + $1 x appeal | J |
| Operating cost a year | $4M + $3M per station + $1M per pen + 10% of animal prices | J |
| Multiple | 6 + headline menace x closeness (0.5 / 0.3 / 0.15 / 0) | J |
| Incident / kill | -10% of valuation / -2% and half the animal's price | J |
| Test ride | +10% of valuation | J |
| IPO gate | $600M; a miss brings a $20M bridge round | J, tuned on [M] |
| Typical greedy park | appeal about 80, 2,300 guests at $110, revenue $93M, multiple 10.5, valuation about $800M | M (example in 4.2) |

**3.2 Thrill and fear of a moment**

| Factor | Inside (glass) | Fence | Near | Far |
|---|---|---|---|---|
| Proximity, thrill | 2.0 | 1.5 | 1.0 | 0.6 |
| Proximity, fear | 1.0 | 1.0 | 0.7 | 0.4 |
| Headline closeness | 0.5 | 0.5 | 0.3 | 0.15 |

| Factor | Tier 1 wire | Tier 2 electric | Tier 3 moat |
|---|---|---|---|
| Visibility (thrill) | 1.0 | 0.9 | 0.7 |
| Fear | 1.2 | 1.0 | 0.6 |
| Cost per fence cell | included | $0.25M | $0.6M |
| Holds in the breach | nothing above strength 0, ties at 1 | strength 1, ties at 2 | strength 2, ties at 3 |

| Bonus | Thrill | Fear |
|---|---|---|
| Feeding deck | x1.5 | x1.2 |
| Ridge viewing point | x1.25 | - |
| Hungry predator | x1.2 | - |
| Swimmer by water | x1.3 | - |
| Sweet spot (inspected pen) | x1.15 | - |
| Reveal (5+ quiet cells before) | x1.25 | - |
| Finale (last moment) | x1.5 | - |
| Habitat pen | visibility x0.8 | - |
| Novelty, 1st / 2nd / 3rd+ moment of a species | x1 / x0.5 / x0.25 | - |
| Lull (each 13+ quiet cells) | -3 thrill | - |

**3.3 The fear band and appeal**

| Park fear (mean of 3 scariest) | Under 4 | 4 to 7 | Over 7 |
|---|---|---|---|
| Fear fit | 1 - 0.1 per point under 4 | 1.0 | 1 - 0.15 per point over 7 |
| What guests say | "Is that it?" | "I screamed. Again!" | "I want my money back." |

**3.4 Small breaches (operations), percent a day**

| Cause | Points |
|---|---|
| Base | 3 x (strength - tier + 2) |
| Hungry / feeding deck | +4 / +4 |
| Habitat / keeper tunnel / vet care | -4 / -4 / -3 |
| Unfixed defect (35% of pens) | +6 |
| Floor | 1 |

**3.5 Species**

| Species | Pen | Diet | Awe | Menace | Strength | Price | In the breach | Quirk |
|---|---|---|---|---|---|---|---|---|
| Gallimimus | 3x3 | herb | 3 | 1 | 1 | $3M | harmless flock | starter |
| Stegosaurus | 4x4 | herb | 5 | 2 | 2 | $6M | large, slow | starter |
| Triceratops | 4x4 | herb | 6 | 3 | 2 | $8M | large, charges | - |
| Brachiosaurus | 5x5 | herb | 8 | 1 | 2 | $12M | large, tramples | tall |
| Dilophosaurus | 3x3 | pred | 4 | 5 | 1 | $5M | fodder, 1 pack | starter |
| Velociraptor | 3x3 | pred | 5 | 7 | 2 | $9M | fodder, 2 packs | clever |
| Spinosaurus | 5x5 | pred | 7 | 8 | 3 | $15M | large, hunts | swimmer |
| Tyrannosaurus | 5x5 | pred | 9 | 9 | 3 | $18M | large, hunts | - |

All species numbers are [J]. Compys are not exhibited; they come from the lab and feed
on the IPO crowd.

**3.6 Parts and their two meanings**

| Part | Cost | In the builder | In the breach |
|---|---|---|---|
| Pen | $2M / $3M / $5M by side | Holds one species; size and terrain set habitat | An arena if held; a shortcut if empty |
| Fence tier 2 / 3 | $0.25M / $0.6M per fence cell | Less visibility and fear, fewer small breaches | Decides who is loose |
| Path / bridge | $0.2M / $1M per cell | Orders the moments; sets reveals and lulls | The spine of the level |
| Glass tunnel | $1.5M per cell | Inside moment, x2 thrill | A corridor through an empty pen, or a fishbowl with the animal home |
| Platform | $2M | A moment; 400 guests a day | A relay site; packs feed there |
| Feeding deck | $4M | x1.5 thrill, +4 breach points | A relay site where the crowd was thickest |
| Security station | $10M + $3M a year | Required within 500 m of the walk; response team | Refill to 24 rounds and a save point |
| Keeper tunnel | $0.4M per cell | -4 breach points for both pens | A safe link between two pen centres |
| Command bunker | $4M | Response time: +4% incident per cell beyond 300 m | Where the breach and the cull start |
| Strongpoint | $6M | Shelter halves incidents within 500 m | The goal and the ending |
| Lab | $6M | Vet care within 500 m | Two compy packs at the nearest relay |
| Visitor center | $6M | Start and end of the walk | Where the walk's spine begins |

**3.7 The breach**

| Number | Value | Mark |
|---|---|---|
| Detail / cull / scattered at most | 5 / 1 / 2 | J |
| Rounds at start / after a station | 12 / 24 | J |
| Rounds per pack, per point of strength | 3 | J |
| Lethal chance in a pack fight | (0.13 + 0.45 x (1 - skill)) x (0.7 + 0.3 x strength); 65% with no rounds (36% for a compy pack at skill 0.5) | J, D |
| Evading a large animal | 0.85 - 0.05 x menace + 0.3 x (skill - 0.5), 5% to 95% (T. rex 40%, stegosaurus 75% at skill 0.5) | J, D |
| Territory / encounter per cell / quiet after an encounter | 5 cells / 4% / 15 cells | J |
| Member dies taking a hit for you | 65% fodder, 85% large | J |
| Packs: lab / IPO crowd / risk | 2 / one per $150M / one per 20 risk | J |
| Minutes: opening / per cell / per fight / per relay | 3 / 0.3 / 0.5 / 1 | J |
| Founder share: contain / escape / per death / floor | 100% / 35% / -10 points / 5% | J |
| Survival, greedy / twist-aware / prepared | 64% / 77% / 76% | M |
| Breach length, mean (p10 to p90) | 33 minutes (29 to 39) | M |

## 4. Three example parks

All three parks stand on map seed 11 and come from `node sim/examples.mjs`, whose full
output is `sim/out/examples.md`. Each persona is the greedy builder held to a code. Rows 0
to 5 of the 30-by-20 site are river and meadow and are cropped. Legend: `.` open,
`f` forest, `^` ridge, `~` water; capital letters are pens (`G` gallimimus, `S`
stegosaurus, `D` dilophosaurus, `R` velociraptor, `P` spinosaurus, `T` tyrannosaurus);
`#` walk, `o` glass tunnel, `v` platform, `d` feeding deck, `V` visitor center, `L`
lab, `$` station, `K` bunker, `X` strongpoint, `:` service road. All ratings are [M]:
the rules computed them.

**4.1 The careful first-timer.** The code: no T. rex, every predator behind tier 2 or
better, no deck or glass at a predator, no test ride, at most one risky act, and one
station more than the regulator asks for. First try:

```
    012345678901234567890123456789
  6 ................~...~~~~~~....
  7 ..........SSSS.f~~~~~^...~~~~~
  8 ..........SSSSfffff..^........
  9 ..........SSSSfffff..^........
 10 ....f....vSSSS$ffffK.^........
 11 ...fff..$####v########........
 12 ..f^fff...##DDDvPPPPPv:LL.....
 13 ..f^fff.###.DDD#PPPPP::LL.....
 14 ..f^fff.#...DDDvPPPPP.........
 15 ..f^fffX#.......PPPPP.........
 16 ...^ff..#.......PPPPP.........
 17 ...^....#.....................
 18 ........VV....................
 19 ........VV....................
```

Six moments: two stegosaurus platforms (9.4, 4.7), two dilophosaurus platforms (8.1,
3.2), two spinosaurus platforms (14.2, 10.6, the second the finale). Thrill 50.2, fear
7.0 (fit 1.0), 2,008 guests a day at $80, revenue $58.8M, operating cost $15.6M,
headline spinosaurus at the fence, multiple 10.0, valuation $449M. Operations bring
stegosaurus breaches, and stunning the spinosaurus injures a member. The IPO
reads $469M against $600M: a miss.

The bridge round (rule 45) pays $20M, and the board's note names the two largest gaps:
guests want to stand closer to a predator, and the extra station costs $40M of
valuation ($10M plus $3M a year at a multiple of 10) for coverage the regulator never
asked for. The player drops the station, allows one deck at a predator, and spends
the $20M on a velociraptor pen behind a tier-3 moat with a feeding deck as the finale:

```
    012345678901234567890123456789
  6 ................~...~~~~~~....
  7 ..........SSSS.f~~~~~^...~~~~~
  8 ..........SSSSfffff..^........
  9 ..........SSSSfffff..::::LL...
 10 ....f....vSSSS$fKff..:...LL...
 11 ...fff...####v########:::::...
 12 ..f^fff.RRR#DDDvPPPPPv........
 13 ..f^fff.RRR#DDD.PPPPP.........
 14 ..f^fff.RRRvDDD.PPPPP.........
 15 ..f^fff..d##....PPPPP.........
 16 ...^ff.....#....PPPPP.........
 17 ...^....:::#..................
 18 ........X..VV.................
 19 ...........VV.................
```

Thrill 65.2 (the raptor deck adds 17.7), fear 7.0, 2,603 guests at $95, revenue
$90.3M, one station, valuation $778M: the park goes public. The raptor pen sits
beside the stegosaurus, so the raptors are hungry, one point stronger, tied with
the moat, and clever. The careful player has bought a loose pack without knowing it.

**4.2 The thrill-seeker.** The code: own a T. rex and take the test ride.

```
    012345678901234567890123456789
  6 ................~...~~~~~~....
  7 ..........SSSS.f~~~~~^...~~~~~
  8 .........$SSSSKffff..^........
  9 .........:SSSS:ffff..LL.......
 10 ....f....vSSSS$ffff..LL.......
 11 ...fff...###vd########........
 12 ..f^fff...#.DDDvooooo#........
 13 ..f^fff...#.DDD#TTTTT:........
 14 ..f^fff...#.DDDdTTTTT:........
 15 ..f^fff...######TTTTT:........
 16 ...^ff....#.....TTTTT:........
 17 ...^......#..........X........
 18 ..........VV..................
 19 ..........VV..................
```

| Moment, in walk order | Where | Thrill | Fear | Bonuses |
|---|---|---|---|---|
| Stegosaurus deck | fence | 16.2 | 2.9 | deck, sweet spot, reveal |
| Stegosaurus platform | fence | 5.4 | 2.4 | sweet spot, reveal, novelty 0.5 |
| Dilophosaurus platform | fence | 9.3 | 5.0 | hungry, sweet spot, reveal |
| Dilophosaurus platform | fence | 3.7 | 5.0 | hungry, sweet spot, novelty 0.5 |
| T. rex glass tunnel | inside | 31.0 | 9.0 | hungry, sweet spot, reveal |
| T. rex deck | fence | 18.3 | 6.5 | deck, hungry, sweet spot, reveal, finale, novelty 0.5 |

Thrill 81.0 after one lull, fear 6.8 (the glass's 9.0 averaged with 6.5 and 5.0),
2,300 guests (capacity-bound) at $111, revenue $93.2M, operating cost $15.9M, multiple
10.5 (T. rex inside the glass), valuation $818M. The console stuns the T. rex when it
breaches, to spare the 2% kill penalty, and a member is injured. The test ride adds
10%: the IPO is $900M. Risk is 58 from three inspections, three errands and the ride.

**4.3 The twist-aware player.** The twist-aware search starts from the thrill-seeker's
park and maximizes breach survival while the IPO stays above $600M (400 steps).

```
    012345678901234567890123456789
  6 ................~...~~~~~~....
  7 ..........SSSS.f~~~~~LL..~~~~~
  8 ..........SSSSKffff..LL.......
  9 ..........SSSS:ffff..:........
 10 ....f....vSSSS:$fff..:........
 11 ...fff...####dv#ff...:........
 12 ..f^fff.....DDDv###d##........
 13 ..f^fff.....DDD#ooooo#........
 14 ..f^fff.....DDD#TTTTT::.......
 15 ..f$::::.......#TTTTT.:X......
 16 ...^ff.:::::.###TTTTT.........
 17 ...^.......###..TTTTT.........
 18 ...........VV.................
 19 ...........VV.................
```

What it changed: the T. rex moved first in the walk (the deck lost the finale bonus,
thrill fell to 71.1), the T. rex pen moved a row south and its deck to the north
fence, one inspection was dropped (risk 50), the strongpoint moved east of the T. rex,
and the console shoots the T. rex instead of stunning it, so no member is injured.
2,300 guests at $101, valuation $731M, IPO $779M: 87% of the thrill-seeker's.

## 5. The levels those parks make

Every level uses breach seed 941131843. Digits on the maps are relays in the
order the scripted player takes them; lowercase letters are loose animals. Minutes are
the generator's estimate and the simulated mean over 200 seeds of mixed skill, reloads
included; survival is the share of those 200 runs with no death [M].

**5.1 The careful first-timer's linear park, had the bridge also missed** (rule 45: the
breach still comes).

```
    012345678901234567890123456789
  6 ................~...~~~~~~....
  7 ..........ssss.f~~~~~^...~~~~~
  8 ..........ssssfffff..^........
  9 ..........ssssfffff..^........
 10 ....f....5ssss$ffffK.^........
 11 ...fff..$####4########........
 12 ..f^fff...##DDD3ppppp1:LL.....
 13 ..f^fff.###.DDD#ppppp::LL.....
 14 ..f^fff.#...DDD2ppppp.........
 15 ..f^fffX#.......ppppp.........
 16 ...^ff..#.......ppppp.........
 17 ...^....#.....................
 18 ........VV....................
 19 ........VV....................
```

- *Spawns:* the stegosaurus (strength 2 against tier 1) holds 51 cells of the west;
  the spinosaurus is the headline; the dilophosaurus stays home on the seed's coin.
  Five packs: two lab and one crowd pack at relay 1 by the lab, one crowd pack at
  relays 3 and 4.
- *Detail:* the injured member is out, the errand member rejoins at relay 1, the cull
  takes one: two leave the bunker with you.
- *Route:* bunker, the lab relay first, then west along the walk with two station stops,
  to the strongpoint at the southwest corner; 35 cells. Estimate 20 minutes, measured
  27. Survival 79%, contain 27%.

**5.2 The careful first-timer after the bridge round (hub).**

```
    012345678901234567890123456789
  6 ................~...~~~~~~....
  7 ..........ssss.f~~~~~^...~~~~~
  8 ..........ssssfffff..^........
  9 ..........ssssfffff..::::LL...
 10 ....f....vssss$fKff..:...LL...
 11 ...fff...####3########:::::...
 12 ..f^fff.rrr#DDD2ppppp1........
 13 ..f^fff.rrr#DDD.ppppp.........
 14 ..f^fff.rrr4DDD.ppppp.........
 15 ..f^fff..5##....ppppp.........
 16 ...^ff.....#....ppppp.........
 17 ...^....:::#..................
 18 ........X..VV.................
 19 ...........VV.................
```

- *Spawns:* the stegosaurus holds 57 cells; the spinosaurus is the headline; the
  clever raptors are out as two strength-2 packs at their own deck, relay 5, beside
  two crowd packs.
- *Detail:* three leave the bunker with you, the most of any example.
- *Route:* 34 cells, one station between relays 2 and 3. Estimate 22 minutes, measured
  31. Survival 71%: the bridge bought $309M of valuation for 8 points of survival.

**5.3 The thrill-seeker's loop.**

```
    012345678901234567890123456789
  6 ................~...~~~~~~....
  7 ..........ssss.f~~~~~^...~~~~~
  8 .........$ssssKffff..^........
  9 .........:ssss:ffff..LL.......
 10 ....f....1ssss$ffff..LL.......
 11 ...fff...###v2########........
 12 ..f^fff...#.DDD3ooooo5........
 13 ..f^fff...#.DDD#ttttt:........
 14 ..f^fff...#.DDD4ttttt:........
 15 ..f^fff...######ttttt:........
 16 ...^ff....#.....ttttt:........
 17 ...^......#..........X........
 18 ..........VV..................
 19 ..........VV..................
```

- *Spawns:* the stegosaurus holds 55 cells; the T. rex is the headline and comes at
  relays 2 and 5; the dilophosaurus stays home. Ten packs: three at the steg deck
  (two crowd, one hunting from risk), three at the dilophosaurus platform, four at
  the glass exit (two lab, two crowd). Relays 1 and 4 are empty.
- *Detail:* one leaves the bunker with you; the test-ride member rejoins at relay 1
  and the inspection member at relay 2.
- *Route:* 42 cells with three station stops, one a return trip. Estimate 22 minutes,
  measured 33. Survival 50%, contain 10%, finished within three reloads 83%.

**5.4 The twist-aware player's hub.**

```
    012345678901234567890123456789
  6 ................~...~~~~~~....
  7 ..........ssss.f~~~~~LL..~~~~~
  8 ..........ssssKffff..LL.......
  9 ..........ssss:ffff..:........
 10 ....f....vssss:$fff..:........
 11 ...fff...####12#ff...:........
 12 ..f^fff.....DDD3###4##........
 13 ..f^fff.....DDD#ooooo5........
 14 ..f^fff.....DDD#ttttt::.......
 15 ..f$::::.......#ttttt.:X......
 16 ...^ff.:::::.###ttttt.........
 17 ...^.......###..ttttt.........
 18 ...........VV.................
 19 ...........VV.................
```

- *Spawns:* the same animals are loose, but the steg holds 45 cells. Nine packs, four
  of them again at the glass exit, the last relay.
- *Detail:* two leave the bunker with you.
- *Route:* 20 cells, relays 1 and 2 a cell apart beside the bunker, one station stop.
  Estimate 18 minutes, measured 24, below the 30-to-40 target: a compact park makes
  a short breach, the price of rule 50's five-relay cap. Survival 83%, contain 39%.

The four levels share one map and differ in every spawn, which is the point of rule 48
and rule 51: the same T. rex is a 50% breach in one park and an 83% breach in another,
and the difference is the player's own valuation, stun calls and walk.

## 6. Paper playtest: ten minutes in the thrill-seeker's park

**The beat sheet for the whole run** (answers Q7; minutes are [J] targets, breach
minutes are [M] means from `sim/results.md`):

| Minutes | Beat | View | Tone |
|---|---|---|---|
| 0 to 10 | Boat to the island, visitor center, lab, demo pen; walk into the demo pen | top-down, first person | brochure |
| 10 to 12 | Demo day: investors watch your demo moment; Series A lands | card | brochure |
| 12 to 52 | Build the walk; inspections and errands are short first-person walks | top-down, first person | brochure |
| 52 to 70 | Six console days, two to four small breaches, tuning, the test ride | console, first person | procedure |
| 70 to 73 | IPO bell, cut to black, the bunker floor, the cull | first person | horror |
| 73 to 105 | The relays | first person | horror |
| 105 to 110 | Strongpoint: contain or escape | first person | horror, release |
| 110 to 115 | Ending card: valuation, share kept, who died, reopen or helicopter | card | epilogue |

**Setup.** The thrill-seeker's park is in 4.2 and its level is in 5.2: a T. rex behind a
moat with a glass tunnel through its pen and a feeding deck at its fence, a stegosaurus
deck, a dilophosaurus pen, three inspections, three errands and the test ride. One member
was injured stunning the T. rex in operations, two are scattered by the test ride and the
first inspection, and the cull kills one, so one member, Okafor, leaves the bunker with you.
Ten packs wait at three of the five relays. The trace below is breach seed 0 at skill 0.5 from
`node sim/playtest.mjs`; the times are the simulation's, the choices are what a player
faces at each one.

**0:00 to 3:00, the bunker.** Cut from the IPO bell to the bunker floor. The T. rex fills
the doorway and Reyes holds it while you and Okafor get out the back. You have 12 rounds.
*Decision:* the station is two cells south, the first relay eight cells west.
*Alternative:* skip the station and keep the save at the bunker. The station costs
twenty seconds and moves the save past the cull, so you take it.

**3:36, station, 24 rounds, saved.** The map shows five dead relays, the steg's territory
in amber over the whole west half, and packs as pings where guests stood that morning.

**4:54, the empty stegosaurus pen.** The shortest way west is through the steg's own pen,
its gate open. The steg is in it. *Decision:* cut through (it is a herbivore, evade
chance 75% [D]) or walk around the fence (four more cells, same territory). You cut
through. It swings, and Okafor shoves you clear and is crushed. You are alone with 24
rounds. *Alternative:* crouch at the fence and wait for the steg to wander. That is
safer, and the cost is time, which is what the ten-pack park cannot spare.

**6:48, relay 1, the steg platform.** You throw the breaker and Dana, your test-ride
member, jogs in from the dark: she was on the feeding deck when the power died.
*Decision:* next relay. The steg deck has three packs pinging and the dilophosaurus
platform beyond it has three more.

**7:24, the west station.** You are full, so the only thing it gives you is the save.
You take it, because the next ninety seconds are the deck. *This beat is dull* and the
rules leave it so on purpose: it is the player's choice, and a player who placed two
stations side by side should feel the waste.

**10:06 to 11:06, relay 2, the steg deck.** Two compy packs feeding where the crowd
was, then a third that came in after you, a hunting pack drawn by your risk score of 58 [D].
Nine rounds. Dana takes no hits.

**12:06, relay 2 restored.** Marsh, scattered by your inspection of the dilophosaurus
pen, climbs the rail: two members with you.

**12:48, the headline comes.** The T. rex is between you and the glass tunnel; it comes
at the second relay and at the last (rule 52). *Decision:* run the glass tunnel
toward relay 3, or back into the steg pen to wait it out. Evade
chance at skill 0.5 is 40% [D]; a miss means Dana or Marsh steps in and dies 85% of
the time. This seed you make the tunnel.

The rest of the run, in short: relay 3 costs Marsh and leaves 6 rounds; relay 4 at
the empty T. rex deck is quiet; the player walks back two cells to the south station
(20:42), refills and saves; relay 5 at the glass exit holds four packs (two from the
lab, two from the IPO crowd) and costs Dana; the T. rex comes once more and misses; you
reach the strongpoint at 28:36 with no member left, so you cannot contain and escape
with 35% of $900M [M].

**What the playtest broke, and what changed.**

1. *The boss beat repeated.* The first draft gave the headline a 50% chance to appear
   at each relay. The T. rex then appeared two or three times in a row and stopped
   being an event. Rule 52 now fixes it to the second and the last relay, so it is a
   midpoint scare and a finale.
2. *The pace was too fast.* At 0.21 minutes per cell the same walk ran 21 minutes. The
   walking pace is now 0.3 minutes per cell [J], in line with crouching and checking
   corners.
3. *The scripted player ran dry at the finale.* The trace of the version before this
   one showed the scripted player using each station once, passing both by minute 7,
   arriving at relay 5 with 3 rounds and reloading fifteen minutes back. A person
   would walk back two cells to the station, and rule 53 always allowed it. The scripted
   player now returns to a station whenever the next leg needs more rounds than it
   carries. On this park clean survival went from 37% to 50% and the mean breach from
   42 to 33 minutes [M]. The 500-run tables in `sim/results.md` use the fixed player.

No beat in this window is broken now. The quiet relay 4 stays: after relay 3 it is the
one place to breathe, and it is the deck where the T. rex was fed.

## 7. Data shapes

`ParkState` is the one object the builder writes and the generator reads. Cells are
indices `y * 30 + x`. The simulation's `sim/park.mjs` builds exactly these fields.

```ts
type Cell = number;                       // y * 30 + x, 50 m square
type SpeciesId = 'gallimimus' | 'stegosaurus' | 'triceratops' | 'brachiosaurus'
  | 'dilophosaurus' | 'velociraptor' | 'spinosaurus' | 'tyrannosaurus';

interface Species {                        // static catalog, one entry per id
  id: SpeciesId; size: 3 | 4 | 5; diet: 'herb' | 'pred';
  awe: number; menace: number; strength: 1 | 2 | 3; price: number;
  breachRole: 'flock' | 'large' | 'fodder'; packs?: 1 | 2;
  quirks: ('tall' | 'swimmer' | 'clever')[]; starter: boolean; asset: string;
}

interface Part {                           // static catalog: pens, fences, views, buildings
  id: string; cost: number; costPer?: 'cell' | 'fenceCell';
  placement: string;                       // the rule that makes a placement legal
  builderMeaning: string; breachMeaning: string; asset: string;
}

interface ParkState {
  version: 1; mapSeed: number; terrain: Uint8Array;        // open, forest, ridge, water
  money: { seed: number; seriesA: number; demoThrill: number; spent: number; cash: number };
  visitorCenter: Cell[]; lab: Cell[]; bunker: Cell; strongpoint: Cell;
  pens: { id: number; species: SpeciesId; x: number; y: number; size: 3 | 4 | 5;
          tier: 1 | 2 | 3; habitat: boolean; hungry: boolean; nearWater: boolean;
          defect: 'unknown' | 'none' | 'fixed' | 'present'; inspected: boolean;
          errand: boolean; responseCells: number }[];
  views: { id: number; pen: number; kind: 'platform' | 'deck' | 'glass';
           cell: Cell; gap: -1 | 0 | 1 | 2 | 3; ridge: boolean; walkIndex: number }[];
  walk: { cells: Cell[]; kind: Uint8Array };               // path, bridge, glass per cell
  stations: Cell[]; serviceRoads: Cell[];
  keeperTunnels: { a: number; b: number; cells: number }[];
  risk: { acts: { kind: 'inspect' | 'errand' | 'testRide'; pen: number; cell: Cell }[];
          score: number };
  operations: { events: { day: number; pen: number; response: 'stun' | 'lethal';
                          incident: boolean; injuredMember: boolean }[];
                bridge: boolean };
  ipo: { valuation: number; reached: boolean };
}

interface BreachLevel {                    // generateBreachLevel(park, risk, seed)
  seed: number; start: Cell; goal: Cell;
  cells: Uint8Array;                       // blocked, path, empty pen, held pen
  tunnels: { a: Cell; b: Cell; cost: number }[];
  animals: { pen: number; species: SpeciesId; loose: boolean; why: string; headline: boolean }[];
  territories: { pen: number; species: SpeciesId; menace: number; cells: Cell[] }[];
  relays: Cell[];                          // the order the generator expects
  packs: { cell: Cell; kind: 'compy' | 'dilophosaurus' | 'velociraptor' | 'hunting';
           strength: 1 | 2 | 3; source: string }[];
  headlineAt: ['second', 'last'];
  detail: { start: 5; injured: number; culled: 1; withYou: number;
            scattered: { why: string; rejoinsAtRelay: 1 | 2 }[] };
  stations: { cell: Cell; refillTo: 24; save: true }[];
  ammoStart: 12; estMinutes: number;
  ending: { containIf: 'noDeaths && detail >= 2'; headlinePen: Cell };
}
```

A later funding round adds a second `walk` and its `views`; nothing here assumes one DVE
except the generator's relay count, which already reads `views`.

## 8. Risks

**1. The builder eats the clock, or bores.** A builder good enough to be mistaken for the
whole game invites players to tune the walk for an hour; a builder whose best walk is
obvious is a spreadsheet. Either breaks the two-hour run. *Measurement:* in headless and
human playtests, minutes from demo day to the first operations day (target 35 to 45),
the number of walk reorders per player (target 5 or more), and the share of finished
parks that match the most common layout on that map (target under 40%; the greedy
builder's shape spread in `sim/results.md` is the floor). Act two gets a soft deadline:
investors call after 40 minutes.

**2. The breach does not feel like the player's park.** If deaths come from the
scheduled headline and the pack lottery, players will not connect the T. rex at the
fence to the T. rex in the doorway. *Measurement:* per-death telemetry tagged with the
builder choice that put the threat there (headline, loose by fence tier, feeding pack
from valuation, hunting pack from risk); the share of deaths with a builder cause
(target over 80%; by construction every pack and territory has one); and a post-run
question, "Which of your decisions made the breach harder?", answered correctly by
most players.

**3. Prepared players find a free lunch the simulation missed.** The simulation found
three (station guards, regroup geometry, the forward-bunker risk) and the rules were
changed each time (`sim/results.md`, section 5). The real game has more freedom than the
abstract model. *Measurement:* rerun `sim/freelunch.mjs` and `sim/levers.mjs` on every
rules change (fail the build if a lever buys more than 15 survival points per 10% of
valuation or free geometry buys more than 8 points), and in second-run telemetry watch
the share of parks that share one headline and fence pattern.

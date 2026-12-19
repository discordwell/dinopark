# Judge: the cut from builder to night (round 5, the island)

Lens: I design the cut. I judge what each draft's island is in the dark: the ground the night is played on and whether
the level generator can take it, the raptors the day hands over and why, what each built thing becomes, whether a
careful island is a little better off, whether the cut still lands as "a complete surprise", whether the test parks can
be remade as islands at the cut, and then the night itself. I ran each `sim.mjs` once, one at a time. Each calls
`research/night/island.mjs` (tour, fights, town) and `proxy.mjs` (05's targets). To see which of 05's nine judged
targets each player's islands meet, I ran every sim again with an in-memory load hook that wraps `nightOf` and changes
no file. Medians by player unless said. "ft" is the first-timer.

## Ranking

B, D, A, C, E.

## The drafts

**B, the tail: first.** Its night is the only one that is full. R149's band stands the herds' raptors in pairs along
the way: 23 to 43 in reach in 14 to 22 packs, and the longest stretch of walk with no pack in reach is 67 to 170 m (the
neglecter 444). The proxy meets 7 of 9 targets for the follower and the ft, 8 for the optimiser (all but the 90 s quiet
stretch, which no measured night meets), 6 for careful and no-safari, 5 for the neglecter. That is the best of the
round, and it answers need.md's finding that too few is an empty night. The tail is six hand-drawn zones of 10 by 10
cells, 3 by 2: exactly today's 30 by 20 site. Its step 6 lays 05's night on the tail before the island-wide night
exists, so each test park becomes an island at the cut by laying it on the tail, and the night as built stays playable
at every step. The leader's zone is a repair no route may skip, and the most-looked zone is on the route on 18 to 20
seeds of 20. Leaders come from the seconds looked: the follower's roaming triceratops, the optimiser's raptor herd, the
ft's gallimimus pen, the careful builder's named favourite. Careful is a little better off (ft 0.2 men against 0.3, 0.4
and 1.0). The cut is the Nth of four Ice Age zones, N hidden; none of the 19 day lines names a night or a rifle.
- Too easy. A hit turns the pack, a turned pack never returns, a second hit kills, racks hold 0.8 a raptor: the ft loses
  0.1 to 1.0 men with 2 to 8 rounds left, the skilled player keeps 10 or 11 in `fightOf`. B deleted 06's unlearned
  replacement, so a wound saves rounds and nothing else, against "Wounding them and not killing is a strat, and not
  just because you’re short on ammo."
- The town is backwards: 1.3 km, 13.5 minutes, the ft loses 0.0 to 0.1 men against the tour's 0.1 to 1.0, and only the
  morning ($52M to $141M) pays. His words: "generally you will want to head to the airstrip".
- No table of built things at night, only a paragraph. No floor: a follower who stocks no raptor gets 12 in reach and a
  1,895 m gap ("That night is empty."). The ft's slow end runs 21 to 30 minutes. The level is the whole island, 8 sites.
- 05: rules 1, 3, 5, 7, 9, 10 stand; 2, 4, 6, 8, 11, 12 change. Rule 4 breaks at a full shelter's door and the town's
  edge; the sight clock and hiss stay. Eight tells in a table.

**D, the rent gradient: second.** The soundest hand-over. The floor is structural. The control room's hatchery breeds a
raptor a month into pens, up to 12, and the Ice Age needs the control room, so every park has 16 or more raptors out
in 100 games. Its 14-row table is an island the player would know: trucks stopped where the herds stand on the tracks,
empty hatchery pens, fuel at a safari's garage, a part at the stable's workshop. Repairs go to the most-tended zone of
each setting used, 63 to 78 percent of them in the player's top three. The leaders are earned: the quest's
tyrannosaur (16 and 14 of 20), the zoo's raptors (careful, 20), and on 16 seeds the pen plant-eater the ft turned for
its view in month 1, his painted dinosaur near enough. Nights run 18.2 to 20.3 minutes skilled and 18.7 to 21.4 ft (96
percent in 15 to 25), with 11 to 14 pairs met and gaps of 247 to 380 m. The town is the right price: 2.7 km and 23.1
minutes against 20.9, 1.6 men and 7 nights of 100 against 1.1 and 4, six pairs in ten following, racks only at the
player's own stations: "the run is the map read backwards." The order holds: I imported its `run()` and read ft men by
player, careful 0.58, ft 0.83, neglect 1.09, follower and optimiser 1.92. Its storm line gives shelters a day reason
that hides their night: "Tuvalu gets storms. Guests feel safer with a shelter in their zone, and safer still with an
escape boat on the coast."
- No wound. The first hit kills its raptor and the rest go. A shooter (ft 7.4 kills, skilled 5.6), but his "a strat"
  has no rule, and the one left alive is only rounds saved.
- The largest level: 8 by 4 zones of 14 by 15 cells, 11.2 of today's sites, no time bound on its check. The zones do
  not tile a 30 by 20 site, and nothing says how a test park becomes an island.
- No raptor pen ever holds (wire never holds a hunter, only a plant-eater's pen can), which loses 05's moat, the thing
  that kept the careful order (05 section 9 item 8). Proxy 5 or 6: the walk met on 5 to 11 seeds of 20.
- 05: 1, 3, 5, 6, 7, 9, 10 stand; 2, 4, 8, 11, 12 change. Rule 4: sight rouses the pack that sees; every pack comes to a
  player standing with a man or near a full shelter.

**A, 06 with numbers: third.** The most complete night on paper, and the shortest walks. The level is the built zones,
their wild ring and the road to the town, 5 to 5.8 sites; four 15 by 10 zones make today's site, though A replaces the
late parks with scripted islands. Nights run 17.2 to 18.5 skilled and 17.6 to 19.3 ft, every 90th percentile under 25.
Its table has 19 rows; a rule decides each pen's state; every clever thing has a tell. Its plant-eaters are the round's
best: a herd that sees the player bolts toward the nearest pack, and the pack comes back the way the herd ran. Its hit
has a reason beyond rounds: near kills, far wounds, every hit turns the pair, and a pair killed whole is replaced by one
that has not learned. With racks at 0.6 the ft loses 0.6 to 1.5 men and ends with 0 to 0.9 rounds. The floor is a
gate: no Ice Age until a raptor safari of six has run three months or the hunter has had his raptor.
- The careful island is the worst off: under A's own rule its ft loses 1.5 men and 7 nights of 100, against 0.6 to 1.0
  and 1 to 3 for the other four; under one hit, one raptor again the worst (2.2, 13). Fixed point 6 fails, unreported.
- The town is a director's trap. When the player heads for it, half the island's free pairs come to stand on the road:
  the ft loses 2.9 to 7.4 men and 21 to 76 nights of 100. Nobody would take it twice.
- The tour misses its top. The waking zone is itself a repair, and on seed 1 the skilled route skips the most-tended
  zone (31 to 34 percent of the day's count) for three players of five. Zoo stars seed the count, so a zoo animal leads
  on every seed (the diplodocus on 9 to 20 of 20) and no animal raised on the island ever leads.
- Proxy 5 of 9 for every player: never the ft's men (0.23 to 0.39). Rule 4 becomes people together (10 m, 8 s, outside
  a lit station; in practice a shelter's door), the hiss kept as a warning. 05: 2, 4, 8, 12 change; the rest stand.

**C, the herd first: fourth.** The round's best fight on its emptiest night. Rule 26: a hit before the leap wounds, one
in it kills, the pack runs either way, its square learns and follows in view, and comes in only on easy prey: "The
followers rise and come forward at the click of the empty rifle". Kill the runner and the next pair comes unlearned.
With racks at 0.8 all six ft land in 1.1 to 1.9 men and 6 to 16 nights lost with 1.4 to 2.5 rounds left: 05's band, and
a wound worth more than its round. A rating of 6 or more keeps a square's pairs home at night (careful 1.5 men against
1.9 and 1.7). But the ft meets 5 to 10 pairs, the longest stretch with no pack in reach is 879 to 1,343 m, the quiet
stretch 621 to 848 s; walks of 2.3 to 2.45 km fail the proxy's walk on 17 to 20 seeds, and it meets 4 or 5 of 9, the
lowest. The locked diplodocus leads on 20 of 20 seeds for five players of six ("the beach's diplodocus leads by its
crowd."). Whole island, 8 sites. The town costs 2.8 to 6.1 men where raptors roam; rule 4 fires only there.

**E, subtraction: fifth.** The smallest level: 8 by 4 plots of 240 m, 5.3 sites, a check under 3 s; its tip is today's
site. The town is open from any point of the tour, nearest on an island built toward it. Rule 4's break goes and the
warning stays: the animal sits down where the player sees it settle, the one answer to island.md section 6, where no
stranger read the hiss as a warning. R19 brings a turned pack back when the player is hurt, the limping shape closing
in as the tell. Careful beats the follower and the optimiser (0.33 men against 1.14 and 1.79). But the brass never
binds: with racks at half the ft ends with 7.0 to 9.5 rounds of 12, the skilled 10 to 12, and 05's kills target is
dropped. The neglecter's night is 2 of 3 repairs in 12.5 minutes with 2 raptors in reach, in 15 to 25 on 0 seeds of
20, and E keeps it. Gaps 665 to 1,098 m; a raptor leads on all 20 seeds for four players; an 8-row table; with the small
zoo dropped, no pen remains to be held, a den or out.

All five keep the cut on an Ice Age click with N hidden and moved by the ratings. Nothing counts down to it, no day
screen lets the player aim, and hunting by day is a count at a lodge. The surprise holds in every draft.

## Winner: B

The night's measured failure is emptiness (need.md section 4), and B is the only draft whose islands keep packs in
earshot along the whole way; it scores best on 05's targets. Its tail is today's site, the safest build for the cut:
the night as built plays on the island from the step that lands the player there, the test parks are laid on it, and
the island-wide level comes after. Its tour cannot skip the zone or the animal the player cared for. Its faults are
rules that can be swapped one by one (hit, town, floor, table). D's are its ground, an 11-site island that holds no
test park, and cannot be.

## What to take from the others into B

- From C: rule 26 in place of B's turn, racks at 0.8; and a rating of 6 or more keeping a square's pairs home at night,
  so security by day is felt in the dark and never said.
- From D: the hatchery as the floor, the Ice Age needing the control room; its town (six pairs in ten follow, racks only
  at the player's own stations, the strip shut after); the storm line; parts by setting; plant-eaters on the tracks so
  nothing drives; the top zone of each setting used among the repairs.
- From A: its 19-row table as the start of B's missing one; its level (built zones, their wild ring, the town road) in
  place of the whole island; herds that bolt toward the nearest pack; its rule for held, den or out; a minutes check
  whose 90th percentile stays under 25.
- From E: the hiss that settles where the player sees it; a town reachable from any point of the tour; repairs spread so
  no two touch; the tail's ground rolled by seed while its size stays today's site.

## What must not survive

- From A: the director that moves half the island onto the town road; a careful island that is the hardest night; zoo
  stars seeding the count so a zoo animal always leads; a repair in the waking zone that lets the route skip the top.
- From B: a town safer and shorter in the dark than the tour; turned packs that never return under 0.8 racks; no floor.
- From C: kilometre legs with no pack in reach; a leader picked by its crowd, the same for every player.
- From D: a first hit that always kills, so a wound has no rule; an 11-site level; raptor pens no moat can hold.
- From E: racks that leave the ft 7 to 9.5 rounds; the kills target deleted; a 12.5-minute night accepted.
- From all: the ft's 1 or 2 men read off `fightOf` alone; the proxy gives 0 to 1.1 on every island of the round.

## 06 section 9, from the cut's side

1. Zoo as 04's first three rounds, Act there: stands; the zoo is never attacked and teaches the night's refuges.
2. Threat meter all game: stands; it is the lie that keeps the cut a surprise and must never rise toward the Ice Age.
3. Towers sharing one animal lose nothing: stands; outside the night, a tower is one more act in the attention count.
4. Staying at the zoo earns the starting money: stands, asks dated from the lease (B, D), so waiting trades money for
   time and no date on screen points at the cut.
5. Resort beds filled a month: stands, counting hunters in lodge beds (C, D); a hunt island must meet it, and its lodges
   are the night's racks.
6. The attack at the Ice Age click: stands as 04's part N, hidden and raised by the ratings (A, C, E), gated behind a
   raptor safari or the hunter's raptor (A); B's Nth zone hides it no better and adds a purchase rule.
7. Repairs in built zones by time spent: stands, with the top zone and the leader's no route can skip (B), because on
   A's seed 1 the shortest route skipped the most-tended zone for three players of five.
8. The night adds nothing: stands, with the floor put in the day by D's hatchery; B's and E's thin islands get an empty
   or a 12-minute night.
9. A hit that does not kill turns the pack: overturned as written; alone it left first-timers 0.1 to 0.4 men and 8 to
   12 rounds in all five sims, and C's rule 26 with racks at 0.8 replaces it.
10. People together draw the truce: overturned in part; nobody stands with the player but at the town, so the break
    fires only at the town's edge (B, C), and the hiss stays a warning whose settling is shown (E).
11. Radio and operation not built now: stands; his ideas for later (fixed point 16).
12. Rivals as text: stands; rising egg prices push the day to breed, and breeding is the night's floor.

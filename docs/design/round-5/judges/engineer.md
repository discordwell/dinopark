# Judge: the engineer who runs every simulation (round 5, the island)

Lens: I ran each draft's `sim.mjs` from its own folder, one at a time, and read all its code. I checked each herd's
worked example against the printed arithmetic, asked whether the scripted players choose anything, and changed one
number at a time in copies under /tmp. All five run in 0.25 to 0.69 s and print their designs' tables. I judge what
the code proves, what it costs in the pure core and the builder's screen, and what breaks first.

## Ranking

D, A, E, B, C.

## What all five share, so it decides nothing

- The herd's step is the printed arithmetic in all five, and every worked example checks to the head. Prey first and
  the crash come out of the rule. The pack held steady is the rule plus a keep the scripted player sets from the
  sign's forecast, which is what a player who reads the sign does.
- 3 to 7 is typed in. Each draft writes a comfort curve that peaks there, as A's
  `comfort: [0.35, 0.55, 0.8, 0.95, 1, 1, 1, 0.95, 0.8, 0.7, 0.6]`. Only D tests whether it survives build costs:
  across 499 real zones and every set of security buildings, 100% find their best rating inside 3 to 7.
- The turn's thrift is in island.mjs. Its fightOf charges a turned pack 1/p shots and a killed one s/p, so a draft
  that finds a turn saves rounds has found the shared estimate.
- 06's zone (720 by 480 m) makes the night too long or too thin in the four I tried. At it A's governor drops K to 2
  and its tour reaches one zone past the first, B's night runs 27 to 35 minutes, C's reaches 36, and D's runs 24 to
  29 with 36% of nights in band. Every draft shrinks the zone to 240 to 360 m.
- Every draft cuts racks to 0.6 to 0.8 a raptor to bring its first-timer to 1 or 2 men, tuned at the fitted hit rate
  of 0.53. The proxy on the same tours gives first-timers 0.1 to 1.1 men, most under 0.6, and strangers hit 0.18 to
  0.58. I ran fightOf with 9 pairs met and racks after packs 2 and 5. Under the turn at rule 12's 1.6 rounds a
  raptor, a first-timer loses 0.16, 0.45 and 1.64 men at hit rates 0.53, 0.3 and 0.2. At 0.6 a raptor the same
  player loses 0.30, 5.19 and 7.36 men, and 52 and 76 nights of 100 at 0.3 and 0.2. The rack cut is the first thing
  that fails when a person plays, in every draft.

## The drafts

**D, the rent gradient: first.** It shows the most of the new things from rules, and prints its misses: 26 met, 3
missed (safaris 71% of takings, hunt and roam used in under half the games, far land 86% against 90%). Who leads
follows what the player did: the follower's tyrannosaur 16 of 20 through the quest, the careful player's zoo raptors
20 of 20, the first-timer's pen plant-eater with a posse 16 of 20. Each setting is best on 20 of 20 maps, measured.
The town is 2.7 km and 23.1 minutes and costs a first-timer 1.6 men against the tour's 1.1, so the airstrip is the
better way out, as the owner said. The first-timer's whole day is 64 minutes, the shortest. Its floor is a rule: with
the hatchery at 0 the fewest raptors out falls as low as 4 and the row misses. Two joints are weak. Its own fight is
`const mineOf = (f) => { const x = fightOf(f, 'turn')[w]; return { ...x, killed: x.turned / 2 } }`, so its kills cost
no round. With rule 6 off (roam and hunt beside people), hunt and roam use pass, the town turns cheaper than the tour
(0.3 men against 0.8) and the total stays 26 met, 3 missed: rule 6 trades one miss for another.
- Keeps the zoo, the threat meter and 05's rules; deletes rounds 4 to 6, the bridge and the IPO's parcel.
- Generator: an 8 by 4 board of 14 by 15 cells is 11.2 of today's sites, 3.87 million nav cells, the costliest of
  five. The nearest-cell scan grows with the square, about 125 times today's 0.55 to 0.96 s until it is replaced.
- Art: the zone grid with prices, the sign, four setting icons, the rating badge and card, the hatchery, airstrip,
  resort, lodge, stable, guest shelter, boat and jetty, moat and Ice Age zone; at night each setting in the dark,
  stopped trucks, the plane, a den, an empty pen and a held pen.
- Build: the six rounds stay live to step 5, but step 5 holds both the generator's rewrite and the swap, and the swap
  comes before the animals at night (step 6) and hunts, roam and the stable (step 8). For three publishes the player
  would meet an island thinner than the rounds it replaced.
- First to fail: its racks at 0.6 a raptor at a stranger's hit rate. Then the 11-site level. Then the pile: 28 rules,
  day trippers, guards who live in town, a VIP party, a storms line, the Ice Age senders buying hills, a market.

**A, 06 with numbers: second.** The most complete accounting of 06 and the best build order: the night on islands at
the cut at steps 2 and 3, before any island screen, and the swap at step 6 after every day part stands. Its optimiser
tries every month to move and its players set keeps from a forecast, so they decide. Its night is held by a governor
that raises K while the skilled night is under 15 minutes, with `offered.push(ranked[added % ranked.length])`, which
repeats zones. It fires for the careful player on 13 of 20 seeds, whose routes visit two zones, such as
b4>a4>a4>b4>b4, against its own one job a zone. For the others K is 3 and the first repair usually falls where
they wake, so the tour reaches two other zones. A zoo animal leads on every seed, from crate stars. The optimiser and
the careful player miss the Tourist Board 0 of 20, and no player meets the hunter. The town's cost comes from townGuard
0.5, marked [sim]: 2.5 km, 23 minutes, 2.9 to 7.4 first-timer men. Day 63 to 84 minutes, night 17 to 19. Level 5 to
5.8 sites. First to fail: the governor, which fills minutes by walking back to the same zones.

**E, subtraction: third.** The smallest (19 rules, 737 lines, 0.25 s) and the cheapest night: the tip is 3 by 2
plots of 240 m, today's 720 by 480 site, and the follower's repair plots never lie east of it, so the tour stays in
one site. The whole island is 80 by 40 cells, 5.3 sites. Its night is too easy by its own numbers: proxy first-timer
0.39 to 0.54 men, R19's first-timer 0.26 men, a skilled player keeping 10 to 12 rounds. The neglecter's night lasts
12.5 minutes, 0 of 20 in band. A raptor leads on 20 of 20 seeds for four players. The town from the door is 1.9 km
and deadlier (2.1 men against 0.4); from the tour's far end it is 8 to 12 minutes and nearly free. It overturns
decisions 5, 10 and 12 and deletes the small zoo. Day 80 minutes. First to fail: a thin park's night under 15.

**B, the tail: fourth.** The best engineering lever of the five: the tail is 3 by 2 zones of 240 m, exactly 05's
site, and its step 6 swaps the island in with today's night laid on the tail, so the island ships before the
generator changes. Its herd checks; unfed raptors die and a space cap of 20 holds the pack. Its players follow fixed
project lists, and bestSetting ranks four hand-built places by return on cost, so the settings rows are an input.
Leaders follow scripted look profiles. The town is 1.3 km and 13.5 minutes and costs a first-timer 0.0 to 0.1 men
against the tour's 0.1 to 1.0, which the design admits. That fails "generally you will want to head to the
airstrip" by its own numbers. The careful player, the neglecter and the first-timer meet the ask by its date 0 of 20.
It overturns decision 6 to the Nth of four zones. Day 81 minutes, night 18 to 23.

**C, the herd first: fifth.** The cleanest herd: born P/2, room 4 a field, ferns hide 2 a field, and the sign's rule
in one line, keep two raptors a field. Its rating ties to the herd: a point off for each pair loose and each red
head. Who leads fails: the diplodocus in the locked beach leads 20 of 20 games for every player, by a crowd tiebreak,
because its attention is flat. Rule 26's men come from comeBack 0.5 and racks at 0.8; at comeBack 0.25 the
first-timer's men fall from 1.1 to 1.9 to 0.6 to 1.0. The first-timer's day is 119.5 minutes, 138 with the night.

## Winner: D

D's table is the one where the new things come from rules a builder can type: leaders from acts, the rating's best
found among real zones at real costs, each setting best on measured maps, a town longer and deadlier than the tour, a
floor that is a building. Its misses are printed and its day is the shortest. Its faults are a level too big for
today's generator, a swap that comes too soon, and extras. The others hold the fix for each.

## What to take from the others into D

- From B and E: the tail. The first island night runs on 3 by 2 zones of 240 m, today's site, on today's generator,
  and people play it before a constant moves. E's check that the follower's repairs stay inside that site goes with
  it, and E's subtraction becomes a rule of the build: D's extras wait until a row needs them.
- From A: the build order. The night on prebuilt islands first; the swap after hunts, roam, the stable and the cut.
- From C: the sign's rule, keep two raptors a field, and the rating's point off for each red head.
- From A and D: repairs take the top zone of each setting first and never a zone twice, and the night's minutes come
  from the zone's size with no governor.

## What must not survive

- From all five: racks under rule 12's 1.6 a raptor before a person's hit rate is measured on the tail.
- From A: the governor that repeats zones, and leaders from crate stars.
- From B: a town nearer and safer than the tour, and settings picked from fixed project lists.
- From C: the leader by crowd tiebreak, and a two-hour day.
- From D: rule 6's bar, kills that cost no round, day trippers, guards in town, the VIP party, the storms line and
  the senders buying hills.
- From E: a 12.5 minute night on a thin park, and decision 10 deleted.

## A build I would sign, with a size

My estimate from the sims and day.md's counts: the island adds 2,000 to 3,000 core lines and about 1,000 of tests to
today's 4,453 and 1,620, and 1,500 to 2,500 screen lines to 3,963. Rounds 4 to 6, their askers, the parcels and the
bridge take out 600 to 900. Each step ends in a check that can fail and a publish playable from first screen to last.

1. Herd and rating as pure functions. Check: the herd cases to the head; D's sweep best in 3 to 7 on 499 zones.
2. Prebuilt islands at the cut on the tail, 05's rules, the turn, rule 12's racks, behind the test door. Check: the
   night bot runs 15 to 25 minutes on 20 islands. People's hit rates on it then set the racks.
3. The site out of the constants (28 files read `SITE`, 41 import the module that holds `FB_SITE`), a heap in
   band.ts, a nearest search that does not scan every cell, zones joined at their edges. Check: today's three test
   parks build the same level byte for byte, and an 8 by 4 island builds in under 3 s on a worker.
4. The island map behind the test door. Check: a stranger allocates, stocks, changes and secures a zone unaided.
5. Money, months, asks, the count of attention. Check: the bootstrap and 3 to 7 rows; distinct repair zones.
6. The animals at night across the zones the tour crosses: states, leaders, posses. Check: 05's targets.
7. Hunts, roam, the stable, the Ice Age click and the cut. Here the island replaces rounds 4 to 6: the day before,
   the six rounds and today's night; the day after, the zoo, the move, the island and its night. Check: all five
   scripted players reach the cut through the screen.
8. The town run, shelters and escapes, the morning after, going on; then the art job.

## 06 section 9, decision by decision

1. The zoo is 04's first three rounds and the Act lives there: stands. It plays today, and the Act's 205 core lines
   and 136 screen lines need not move.
2. The threat meter stays and never warns: stands. No sim reads it, and it costs one piece of art.
3. Two towers sharing one animal lose nothing: stands. No draft's table moves with it.
4. Staying at the zoo earns the starting money: stands, with the council's dates from the lease, so waiting has the
   price A's two waiting players pay (the Tourist Board 0 of 20).
5. Resort beds filled a month: stands. D measures it as guests a month on 20 maps; E's takings would let safaris,
   71% of D's takings, set the number.
6. The attack at the click that allocates the Ice Age zone: stands as the Nth click. D's median cut falls in month 15,
   by the bell 0 of 100; B's Nth of four zones adds a rule and measures nothing new.
7. Repairs in built zones picked by time spent: stands, with the top zone of each setting first and never a zone
   twice. The day records accepted clicks only and the research found no clear leader in the counts, so a rule must
   break the tie.
8. The night adds nothing: stands. It is what lets the tail run today's night unchanged.
9. A hit that does not kill turns the animal and its pack: stands. D's overturn in part is untested, since its kills
   cost no round, and the turn at rule 12's racks holds at strangers' hit rates.
10. The truce drawn by people standing together: stands, as a man or a full shelter (D). The live night keeps rule 4
    meanwhile, and E's deletion moves no row.
11. The radio and the operation are not built now: stands. No draft needs them.
12. Rivals are text and egg prices rise by the calendar: stands. Four of five sims already read the 2 to 3% a month,
    and the text costs nothing at night.

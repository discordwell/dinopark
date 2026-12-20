# What the island costs to run: the second table

For: his side, before the island's screen shows any card or statement (R187). It follows the first table,
[`costs.md`](costs.md), and answers its three choices for targets 2 and 3. Rules: [06 section 10](../06-experiences.md).
Built by the rules lane (core twenty) on `lane/core` 40f56f9d. Every number below comes from

    node tools/island-costs.ts --seeds 1-20 --cutTo 3

at that commit (the whole printout is the last section), unless a line names another command or commit. Every figure
is the median over 20 seeds, with the lowest and highest in brackets. The players are the seven scripted players from
07 section 20 and one new one, the bill reader. They play with the live zoo, from the landing to the cut. Everything
is still behind `ISLAND_COSTS.on`, which is still false: nothing a person plays has changed.

## What changed since the first table

- **A bug: a player below zero could not cut a budget.** Every act was refused for cash when cash was below zero, even
  one that costs nothing (setting a budget to half or shut, setting a herd's keep). A player in debt could not save
  himself. Free acts are now never refused for cash (`src/core/island/acts.ts`, with a regression test in
  `src/core/island/costs.test.ts`).
- **The cut is measured by what the months' nets differ by**, not by the cash. The cash difference also counted the
  investors' bridge and the letters' grants, which landed in one run and not the other. With the first table's
  numbers the result is the same as before: the cut from 5 to 2 frees the buy on 1 seed of 20 for the follower, 0 of 19
  for the first-timer and 0 of 19 for the shown player.
- **The cut can stop at any rating** (`--cutTo 3`), and the tool prints how many posts it left at half or shut and
  security's share in the month before the cut.
- **New tool flags** try a setting without editing the table: `--comfort` (a comfort curve used only with costs on,
  `ISLAND_COSTS.comfort`), `--security k` (every security budget times k), `--reserve` (the bill reader's reserve) and
  `--perSeed` (each seed's cut on its own line).
- **Five more than demand.** Item 4 has a new line. From month 6, the same player builds one more resort on the landing
  each month its cash pays for one, until five more stand. The line counts the seeds on which it goes below zero within
  twelve months, with and without the extra resorts.

## The three choices and their pairs

The first table found that targets 2 (security is 15 to 25% of costs at 5) and 3 (cutting security frees a wanted
buy within three months) cannot both be met while 07's comfort curve stands. It named three changes. Here is each
one, and each pair of them, on the follower, the first-timer and the shown player. All other numbers are the first
table's. Command, at ea4732d2 (the first table's numbers in the rules, the tool as it is now):

    node tools/island-costs.ts --seeds 1-20 --players follower,firstTimer,shown --cutTo C --security K [--comfort 0.35,0.55,0.9,0.97,1,1,1,0.95,0.8,0.7,0.6]

for C of 2 and 3 and K of 1, 1.5, 2, 2.5 and 3. The flatter curve raises comfort at a rating of 2 from 80% to 90% and at
3 from 95% to 97%. The rest is 07's curve.

| Setting | Security's share at 5 (follower, first-timer, shown) | Follower over 3 months: saved / takings lost / bill ($M) | Frees the buy: follower, first-timer, shown | Sold as played: follower, first-timer, shown |
|---|---|---|---|---|
| security x1, cut 5 to 2 | 17%, 21%, 16% | 4.5 / 13.7 / 6.0 | 1/20, 0/19, 0/19 | 1, 1, 1 |
| security x1, cut 5 to 3 | 17%, 21%, 16% | 1.8 / 2.6 / 3.0 | 1/20, 0/19, 0/19 | 1, 1, 1 |
| security x1.5, cut 5 to 2 | 22%, 29%, 23% | 9.4 / 2.2 / 0.0 | 1/20, 3/19, 0/18 | 1, 1, 3 |
| security x1.5, cut 5 to 3 | 22%, 29%, 23% | 8.1 / 0.0 / 0.0 | 1/20, 2/19, 0/18 | 1, 1, 3 |
| security x2, cut 5 to 2 | 26%, 35%, 27% | 12.6 / 2.2 / 0.0 | 3/20, 5/19, 5/18 | 3, 1, 6 |
| security x2, cut 5 to 3 | 26%, 35%, 27% | 10.8 / 0.0 / 0.0 | 3/20, 7/19, 5/18 | 3, 1, 6 |
| security x2.5, cut 5 to 2 | 30%, 37%, 31% | 15.7 / 2.2 / 0.0 | 16/20, 13/19, 15/18 | 5, 3, 9 |
| security x2.5, cut 5 to 3 | 30%, 37%, 31% | 13.5 / 0.0 / 0.0 | 16/20, 11/19, 14/18 | 5, 3, 9 |
| security x3, cut 5 to 2 | 34%, 39%, 34% | 18.9 / 2.2 / 0.0 | 19/20, 15/19, 17/17 | 6, 4, 12 |
| security x3, cut 5 to 3 | 34%, 39%, 34% | 16.2 / 0.0 / 0.0 | 19/20, 11/19, 17/17 | 6, 4, 12 |
| flatter curve, security x1, cut 5 to 2 | 17%, 21%, 16% | 4.5 / 12.2 / 6.0 | 1/20, 0/19, 0/19 | 0, 1, 1 |
| flatter curve, security x1, cut 5 to 3 | 17%, 21%, 16% | 1.8 / 1.3 / 3.0 | 1/20, 0/19, 0/19 | 0, 1, 1 |
| flatter curve, security x1.5, cut 5 to 2 | 22%, 29%, 23% | 9.4 / 0.7 / 0.0 | 1/20, 3/19, 2/20 | 1, 1, 3 |
| flatter curve, security x1.5, cut 5 to 3 | 22%, 29%, 23% | 8.1 / -0.3 / 0.0 | 1/20, 2/19, 1/20 | 1, 1, 3 |
| flatter curve, security x2, cut 5 to 2 | 26%, 35%, 27% | 12.6 / 0.7 / 0.0 | 3/20, 11/19, 14/18 | 2, 1, 6 |
| flatter curve, security x2, cut 5 to 3 | 26%, 35%, 27% | 10.8 / -0.3 / 0.0 | 3/20, 11/19, 8/18 | 2, 1, 6 |
| flatter curve, security x2.5, cut 5 to 2 | 30%, 37%, 31% | 15.7 / 0.7 / 0.0 | 16/20, 13/19, 15/18 | 5, 1, 7 |
| flatter curve, security x2.5, cut 5 to 3 | 30%, 37%, 31% | 13.5 / -0.3 / 0.0 | 16/20, 11/19, 14/18 | 5, 1, 7 |
| flatter curve, security x3, cut 5 to 2 | 34%, 39%, 34% | 18.9 / 0.7 / 0.0 | 19/20, 17/19, 17/17 | 6, 1, 13 |
| flatter curve, security x3, cut 5 to 3 | 34%, 39%, 34% | 16.2 / -0.3 / 0.0 | 19/20, 11/19, 17/17 | 6, 1, 13 |

"Of 19" or "of 18" means that on the other seeds the player never had a month with every zone at 5 to cut from.

What the table says:

- **Only dearer security frees the buy.** The buy the screen names is $12M (a resort's, on most seeds). To save that in
  three months the cut must save about $4M a month. Up to x2 the cut saves less than that. At x2.5 it saves $13.5M to
  $15.7M for the follower, and frees the buy on 11 to 16 seeds of 20 for all three players.
- **Security's share at 5 is then 30 to 37%.** Target 2 (15 to 25%) and target 3 cannot both hold. With every curve
  tried, no setting in or near the 15 to 25% band frees the buy on more than 3 seeds of 20.
- **Cut to 3 or cut to 2 frees the buy about equally often.** From 5 to 3 is one post shut (the median for every
  player but the no-safari player, who shuts 2). From 5 to 2 goes one point further, which saves a little more and
  loses a little more of the takings.
- **The flatter curve matters only at x2.** It helps the first-timer and the shown player there (11/19 and 14/18). It
  also removes most of what the cut loses by day, which is the regret target 3 needs. It does not help at x2.5 or x3.
- **Dearer security alone sells more players.** At x2.5 the follower is sold as played on 5 seeds, the first-timer on
  3 and the shown player on 9, against 1, 1 and 1 in the first table. The money has to come back from somewhere.

## Paying for it: the lease a zone and the resort

The lease a zone is the cost that grows with the island, as security does. Lowering it pays for dearer security
without touching what a building costs. Command, at ea4732d2, security x2.5, the cut to 3, for follower, first-timer,
shown and careful:

    node tools/island-costs.ts --seeds 1-20 --players follower,firstTimer,shown,careful --cutTo 3 --security 2.5 --set leasePerZoneM=LZ,budgetM.resort=R

| Lease a zone, resort | Frees the buy: follower, first-timer, shown | Sold as played: follower, first-timer, shown, careful | Five more than demand below zero within a year, against to demand: follower, first-timer |
|---|---|---|---|
| 1, 2 | 16/20, 11/19, 14/18 | 5, 3, 9, 6 | 8 vs 6, 12 vs 3 |
| 0.5, 2 | 13/20, 13/19, 13/17 | 1, 2, 1, 1 | 5 vs 2, 7 vs 1 |
| **0.25, 2** | **11/20, 13/19, 15/18** | **1, 1, 1, 0** | **4 vs 1, 5 vs 1** |
| 0.25, 2.5 | 15/20, 11/19, 14/18 | 1, 1, 4, 2 | 4 vs 2, 12 vs 2 |
| 0.25, 3 | 19/20, 10/19, 15/18 | 5, 1, 9, 2 | 8 vs 6, 14 vs 2 |
| 0, 2.5 | 13/20, 12/19, 14/18 | 2, 1, 1, 0 | 5 vs 2, 9 vs 1 |

At a lease of $0.25M a zone and a resort of $2M, every player is sold as played no more often than in the first table,
and the cut still frees the buy on most seeds for all three players.

## The lane's recommendation

This is the rules lane's recommendation, not his. It is set in the rules at 40f56f9d, behind `ISLAND_COSTS.on` false:

- **Every security budget 2.5 times the first table's**: station $3.75M, fence $1.5M, moat $3M, armoury $3.75M, guest
  shelter $1M, guest escape $1.5M a month. Undo: 1.5, 0.6, 1.2, 1.5, 0.4, 0.6.
- **The lease a zone $0.25M** (was $1M). Undo: 1.
- **The resort stays $2M** (see "Five empty hotels" below for $2.5M).
- **07's comfort curve stays** (`ISLAND_COSTS.comfort` null). The flatter curve is there for his side to try.
- **Target 3 measured from 5 to 3**, as the coordinator leaned. It frees the buy about as often as the cut to 2, and a
  zone at 3 stays inside 07's band (comfortable from 3 to 7).
- **Target 2 becomes 30 to 50%.** That is security's share at 5 under this setting. It is the target that has to give.

With these numbers, the cut from 5 to 3:

| Player | Budgets saved, 3 months | Takings lost | Breakout bill added | Frees the buy | Security's share at 5 | Posts shut |
|---|---|---|---|---|---|---|
| follower | $13.5M | $0.0M | $0.0M | 11 of 20 | 35% | 1 |
| optimiser | $24.8M | $4.3M | $8.3M | 12 of 20 | 44% | 1 |
| careful | $27.0M | -$1.3M | $0.0M | 16 of 20 | 50% | 1 |
| neglect | $13.5M | $1.4M | $1.5M | 13 of 20 | 44% | 1 |
| firstTimer | $18.0M | $2.6M | $0.0M | 13 of 19 | 44% | 1 |
| noSafari | $19.1M | $3.5M | $0.0M | 12 of 20 | 44% | 2 |
| shown | $13.5M | $0.0M | $0.0M | 15 of 18 | 37% | 1 |

The same with the cut from 5 to 2 (`node tools/island-costs.ts --seeds 1-20 --cutTo 2` at 40f56f9d): frees the buy for
the follower on 11 of 20, the first-timer 13 of 19, the shown player 17 of 18; takings lost $2.2M, $4.3M and $1.7M;
the no-safari player loses $14.1M and the optimiser $17.3M plus a breakout bill of $14.3M.

**What a person would regret.** By day, the cut to 3 costs the follower and the shown player nothing they can see over
three months: no guests stop coming (07's curve sends 95% at 3), and no meat-eater is loose in their cut zones. It
costs the first-timer $2.6M of takings and the no-safari player $3.5M. Where meat-eaters run loose it costs a breakout
bill: the optimiser $8.3M over three months, more than half of what it saved. **For most players, then, the regret is
the night**: the post that was shut is a post with nobody at it. The rules now carry each station's manning to the
cut (manned, half-manned or shut; `cutReading.stations`), and the night places the island's stations where its day put
them. The night does not yet do anything different at a shut post. That is the gameplay lane's to build. Until it
does, the cut to 3 has no price for a player with no loose meat-eaters. The cut to 2 does have one by day: a fifth of
the guests at 2 stay away.

The other targets with these numbers:

| 06's target | Met? | The numbers |
|---|---|---|
| 1. The follower ends most months with 10 to 20% left over | **No** | 41% [-33% to 45%] |
| 2. Security is 15 to 25% of costs at 5 | **No, by choice** | 35 to 50% for all seven players |
| 3. Cutting security from 5 to 3 frees a wanted buy within three months | **Yes** | follower 11/20, first-timer 13/19, shown 15/18; the others 12 to 16 of 20 |
| 4. Six idle months survivable; five empty hotels not | **Idle yes; hotels for the neglecter only** | Idle: below zero on 0 to 3 seeds of 20. Five more than demand: see below |
| 5. Three months below zero brings the bridge once, then the sale | **Yes, as a rule** | the careful player's hotels: bridge at 3 months, sale at 6, on 11 seeds |

As played, without the cut: the follower is rescued on 1 seed and sold on 1, the first-timer 2 and 1, the shown player
6 and 1, the careful player 2 and 0, the neglecter 2 and 1, the optimiser and the no-safari player 0 and 0.

## The bill reader

The scripted players spend down to their last dollar. The first table guessed that a player who reads the statement
might bring the follower's 46% left over down to 10 to 20%. The bill reader (`src/core/island/reader.ts`) plays the
follower's zoo and the follower's clicks, with three habits added:

- From the first month the island made money, it keeps a reserve of `READER.reserveMonths` months of running costs
  (2) and buys nothing that would take cash below it. Free clicks are always allowed.
- It sets each pack's keep to the screen's suggestion.
- It shuts what loses money. A resort card whose beds took less than they cost is stepped down, full to half to shut.
  It is set back to full when more guests wanted to come than there were beds.

| Reader | Left over a month | Takings a month | Rescued, sold | Command (at 40f56f9d) |
|---|---|---|---|---|
| reserve 0 | 45% [-32% to 49%] | $33.1M | 1, 1 | `node tools/island-costs.ts --seeds 1-20 --players reader --cutTo 3 --reserve 0` |
| reserve 1 month | 39% [-48% to 49%] | $29.9M | 7, 1 | the same with `--reserve 1` |
| reserve 2 months | -19% [-49% to 49%] | $12.9M | 7, 0 | `node tools/island-costs.ts --seeds 1-20 --cutTo 3` |
| the follower, for comparison | 41% [-33% to 45%] | $34.9M | 1, 1 | the same |

With the first table's numbers (the same commands with `--set leasePerZoneM=1,budgetM.station=1.5,budgetM.fence=0.6,
budgetM.moat=1.2,budgetM.armoury=1.5,budgetM.guestShelter=0.4,budgetM.guestEscape=0.6`): reserve 0 leaves 45%, against
the follower's 46%; reserve 2 leaves -15%.

**What this says.** Reading the bill does not bring the margin down to 10 to 20%. Shutting losing resorts and setting
the keep changes the margin by one point. A reserve does not lower it either: it stalls the island instead. The
island runs at a loss until its safari runs (the late hunts and safaris earn $35M to $60M a month). A reserve kept
from the first good month stops the reader buying the safari, so its takings stay at $13M a month and it ends a median of 21
months below zero. The follower's 41 to 46% is what a finished island earns, not a habit of spending to zero. Target 1
can only be met by lowering what the safari and the hunt take, which is outside running costs.

## Five empty hotels

Target 4 wants a player who builds five resorts more than demand to go below zero within a year on most seeds, while
a player who builds to demand does not. With the recommended numbers ("five more than demand" in the printout):

| Player | Built | Below zero within a year, five more | To demand | Net a month, five more against to demand |
|---|---|---|---|---|
| follower | 5 | 4 of 20 | 1 of 20 | $11.1M against $19.5M |
| firstTimer | 5 | 5 of 20 | 1 of 20 | $10.3M against $22.3M |
| neglect | 3 | **17 of 20** | 2 of 20 | -$1.6M against $3.0M |
| careful | 3 | 10 of 20 | 9 of 20 | $0.6M against $4.8M |
| noSafari | 5 | 1 of 20 | 0 of 20 | $11.6M against $19.8M |
| optimiser | 3 | 0 of 20 | 0 of 20 | $39.6M against $47.8M |
| shown | 1 | 4 of 20 | 3 of 20 | $1.3M against $1.5M |

**The setting under which it holds for the first-timer is a resort at $2.5M**
(`node tools/island-costs.ts --seeds 1-20 --cutTo 3 --set budgetM.resort=2.5` at 40f56f9d): the first-timer goes
below zero within a year on 12 of 20 with five more, against 2 of 20 to demand, and the neglecter 19 against 11. But the
neglecter is then sold as played on 8 seeds of 20 (1 at $2M), and the shown player on 4. At $3M the shown player is
sold on 9 seeds of 20 (at ea4732d2, `--security 2.5 --set leasePerZoneM=0.25,budgetM.resort=3`). The follower does not
separate at any resort price tried ($2M to $3M): its margin of about $20M a month carries five empty resorts. A resort
dear enough to sink it sells the leisurely players first.

The lane kept $2M because his side said a bad or leisurely player should survive. Five empty hotels then sink the
neglecter but not the first-timer. $2.5M is his side's to choose if the first-timer's overbuild should sink too.

Two other ways were tried, at ea4732d2 with `--security 2.5 --cutTo 3 --set leasePerZoneM=0.25,budgetM.resort=2.5,...`:

- **A dearer safari track** (`budgetM.track=2` or `4`) made the follower pay more, and the shown player was sold on 11
  to 13 seeds of 20.
- **Cheaper pens** (`budgetM.pen=0.2`) helped the shown player (sold 0) but brought the first-timer's hotels down to
  7 of 20.

## Choices his side may want to change

- **Target 2.** Security at 30 to 50% of costs, so that a cut is worth making. Undo: the first table's security budgets.
  The cut then frees nothing.
- **Cut to 3 or to 2.** To 3 costs most players nothing by day until the night acts on a shut post. To 2 costs the
  guests at 80% comfort. Both free the buy equally often.
- **The comfort curve.** 07's stays. The flatter one (`--comfort 0.35,0.55,0.9,0.97,1,1,1,0.95,0.8,0.7,0.6`) removes
  the cut's day price, which works against target 3's regret. It is in the rules as `ISLAND_COSTS.comfort`, null.
- **The lease a zone** at $0.25M is what paid for dearer security. A bigger island now costs less in rent and more in
  guards.
- **The resort at $2M or $2.5M**, as above.
- **The reader's reserve** is 2 months in `READER`. It is a scripted player for measuring, not a rule.
- **Where the cut's regret lives.** The cut carries each station's manning. The night has not been told what a shut
  post means. That belongs to the night's rules.

## The printout

`node tools/island-costs.ts --seeds 1-20 --cutTo 3` at 40f56f9d, whole:

```
R187 running costs, ISLAND_COSTS on (comfort SECURITY.comfort; lease $0.5M + $0.25M a zone; budgets {"airstrip":0.6,"runway":2,"control":0.2,"resort":2,"restaurant":1,"pen":0.4,"track":0.5,"stable":0.8,"station":3.75,"fence":1.5,"moat":3,"armoury":3.75,"guestShelter":1,"guestEscape":1.5}; food $0.03M/$0.12M a small/large head; half 0.5)
seeds 1-20, zoo live, --from 6; median over the seeds [least-most]

follower
  off: cash at the cut 78 [54-153], cut 16 [14-19], letters met 2 [0-2]
  on:  cash at the end 42 [-11-72], cut 18 [14-20], letters met 2 [0-2], best guests 120 [38-141]; rescued 1/20, sold 1/20
  1. left over a month 41% [-33%-45%]; months in 10-20% 6% [0%-14%]; months below zero 5 [3-17]; takings 34.9 [11.4-43.6], costs 19.9 [12.5-21.1] $M a month
     security's share as played 35% [24%-41%]
  2. every zone at 5: security's share 35% [31%-53%] (months with all at 5 14 [11-18])
  3. cut 5 to 3 (rating after 4.0 [4.0-4.0]): saved after 1 month 4.5 [-0.1-4.5], after 3 13.5 [-7.1-13.5]; the buy 12.0 [1.0-12.0]; freed by 3 months on 11/20 (months 3 [1-3])
     over the 3 months: budgets saved 13.5 [4.5-13.5], takings lost 0.0 [0.0-8.6], breakout bill added 0.0 [0.0-3.0]
     security's share the month before the cut 34% [32%-40%]; posts at half 0 [0-0], posts shut 1 [0-1]
  4. six idle months from 6: least cash 17.8 [-5.5-39.7], below zero on 2/20
     five hotels: a month's net after 7.3 [5.4-9.1], the landing's resorts took 15.8 [13.4-17.4] cost 12.0 [12.0-14.0]; below zero after - months; on 6 seeds
     five more than demand from 6 (built 5 [0-5]): below zero within a year on 4/20 (sold 3); to demand 1/20; net a month 11.1 [-7.1-17.1] against 19.5 [-4.3-23.7]
  5. the hotels' bridge after - months, the sale after - (sold on 0, cut first on 6)

optimiser
  off: cash at the cut 163 [79-258], cut 14 [12-14], letters met 2 [2-3]
  on:  cash at the end 62 [43-88], cut 13 [11-14], letters met 2 [2-2], best guests 150 [118-175]; rescued 0/20, sold 0/20
  1. left over a month 47% [26%-53%]; months in 10-20% 15% [7%-27%]; months below zero 1 [0-1]; takings 36.9 [28.0-37.3], costs 15.6 [13.0-20.9] $M a month
     security's share as played 13% [12%-15%]
  2. every zone at 5: security's share 44% [39%-60%] (months with all at 5 10 [7-16])
  3. cut 5 to 3 (rating after 4.0 [3.0-4.0]): saved after 1 month 4.1 [2.6-14.1], after 3 12.7 [7.7-42.2]; the buy 12.0 [1.0-17.5]; freed by 3 months on 12/20 (months 1 [1-3])
     over the 3 months: budgets saved 24.8 [13.5-48.0], takings lost 4.3 [3.5-4.3], breakout bill added 8.3 [1.5-8.3]
     security's share the month before the cut 50% [40%-60%]; posts at half 0 [0-0], posts shut 1 [0-3]
  4. six idle months from 6: least cash 72.6 [28.1-94.2], below zero on 0/20
     five hotels: a month's net after 10.9 [8.9-12.5], the landing's resorts took 16.4 [13.7-17.7] cost 14.0 [12.0-14.0]; below zero after - months; on 15 seeds
     five more than demand from 6 (built 3 [1-5]): below zero within a year on 0/20 (sold 0); to demand 0/20; net a month 39.6 [32.6-50.4] against 47.8 [38.8-57.0]
  5. the hotels' bridge after - months, the sale after - (sold on 0, cut first on 15)

careful
  off: cash at the cut 86 [8-158], cut 15 [14-17], letters met 1 [1-1]
  on:  cash at the end 22 [-3-69], cut 15 [14-17], letters met 1 [1-1], best guests 86 [55-106]; rescued 2/20, sold 0/20
  1. left over a month 7% [-21%-32%]; months in 10-20% 13% [0%-14%]; months below zero 7 [3-16]; takings 22.1 [11.9-32.7], costs 20.9 [20.1-23.1] $M a month
     security's share as played 46% [40%-51%]
  2. every zone at 5: security's share 50% [45%-57%] (months with all at 5 15 [9-18])
  3. cut 5 to 3 (rating after 4.0 [4.0-4.0]): saved after 1 month 9.4 [3.2-9.5], after 3 28.3 [6.2-28.4]; the buy 12.0 [12.0-15.0]; freed by 3 months on 16/20 (months 2 [2-2])
     over the 3 months: budgets saved 27.0 [13.5-27.0], takings lost -1.3 [-1.4-4.3], breakout bill added 0.0 [0.0-3.0]
     security's share the month before the cut 48% [44%-49%]; posts at half 0 [0-0], posts shut 1 [0-1]
  4. six idle months from 6: least cash 28.0 [14.6-57.1], below zero on 0/20
     five hotels: a month's net after -17.9 [-19.7-6.6], the landing's resorts took 8.9 [7.1-12.3] cost 14.0 [12.0-14.0]; below zero after 1 [1-2] months; on 15 seeds
     five more than demand from 6 (built 3 [2-5]): below zero within a year on 10/20 (sold 7); to demand 9/20; net a month 0.6 [-13.9-12.2] against 4.8 [-4.2-16.6]
  5. the hotels' bridge after 3 [3-4] months, the sale after 6 [6-7] (sold on 11, cut first on 4)

neglect
  off: cash at the cut 82 [22-361], cut 16 [12-22], letters met 2 [0-2]
  on:  cash at the end 8 [-13-28], cut 22 [13-22], letters met 2 [0-2], best guests 100 [69-128]; rescued 2/20, sold 1/20
  1. left over a month 7% [-10%-30%]; months in 10-20% 11% [0%-39%]; months below zero 5 [1-14]; takings 29.9 [18.9-38.8], costs 23.2 [18.1-30.7] $M a month
     security's share as played 36% [30%-52%]
  2. every zone at 5: security's share 44% [30%-57%] (months with all at 5 14 [6-22])
  3. cut 5 to 3 (rating after 3.8 [3.0-4.0]): saved after 1 month 4.1 [-5.5-9.3], after 3 13.5 [-11.1-27.8]; the buy 12.0 [1.0-19.5]; freed by 3 months on 13/20 (months 3 [1-3])
     over the 3 months: budgets saved 13.5 [4.5-29.3], takings lost 1.4 [0.0-12.6], breakout bill added 1.5 [0.0-3.0]
     security's share the month before the cut 44% [31%-60%]; posts at half 0 [0-0], posts shut 1 [0-2]
  4. six idle months from 6: least cash 23.8 [1.2-45.0], below zero on 0/20
     five hotels: a month's net after -, the landing's resorts took - cost -; below zero after - months; on 0 seeds
     five more than demand from 6 (built 3 [1-4]): below zero within a year on 17/20 (sold 5); to demand 2/20; net a month -1.6 [-6.2-2.7] against 3.0 [-1.6-13.6]
  5. the hotels' bridge after - months, the sale after - (sold on 0, cut first on 0)

firstTimer
  off: cash at the cut 89 [33-279], cut 19 [13-22], letters met 2 [0-2]
  on:  cash at the end 33 [-7-77], cut 17 [13-22], letters met 2 [0-2], best guests 111 [8-150]; rescued 2/20, sold 1/20
  1. left over a month 46% [-77%-52%]; months in 10-20% 5% [0%-11%]; months below zero 2 [1-16]; takings 40.8 [4.0-45.9], costs 19.4 [6.8-21.9] $M a month
     security's share as played 31% [0%-39%]
  2. every zone at 5: security's share 44% [19%-57%] (months with all at 5 18 [5-22])
  3. cut 5 to 3 (rating after 3.0 [3.0-3.0]): saved after 1 month 5.1 [0.7-6.0], after 3 15.2 [-3.8-18.0]; the buy 12.0 [1.0-12.0]; freed by 3 months on 13/19 (months 3 [1-3])
     over the 3 months: budgets saved 18.0 [9.0-18.0], takings lost 2.6 [0.0-9.8], breakout bill added 0.0 [0.0-3.0]
     security's share the month before the cut 38% [27%-46%]; posts at half 0 [0-0], posts shut 1 [0-1]
  4. six idle months from 6: least cash 32.5 [-4.6-71.0], below zero on 1/20
     five hotels: a month's net after 8.1 [-2.4-11.5], the landing's resorts took 12.2 [9.0-13.3] cost 12.0 [12.0-14.0]; below zero after 5 [5-5] months; on 10 seeds
     five more than demand from 6 (built 5 [0-5]): below zero within a year on 5/20 (sold 2); to demand 1/20; net a month 10.3 [-5.4-22.4] against 22.3 [-3.3-34.1]
  5. the hotels' bridge after 10 [7-11] months, the sale after - (sold on 0, cut first on 10)

noSafari
  off: cash at the cut 381 [165-431], cut 19 [19-19], letters met 1 [0-1]
  on:  cash at the end 47 [21-140], cut 19 [19-19], letters met 1 [0-1], best guests 108 [72-150]; rescued 0/20, sold 0/20
  1. left over a month 38% [29%-45%]; months in 10-20% 5% [0%-11%]; months below zero 2 [1-7]; takings 35.6 [25.7-38.0], costs 22.6 [14.9-23.5] $M a month
     security's share as played 33% [24%-37%]
  2. every zone at 5: security's share 44% [31%-49%] (months with all at 5 19 [7-20])
  3. cut 5 to 3 (rating after 3.0 [3.0-4.0]): saved after 1 month 5.6 [2.7-6.3], after 3 16.7 [7.8-18.9]; the buy 12.0 [12.0-13.0]; freed by 3 months on 12/20 (months 2 [2-3])
     over the 3 months: budgets saved 19.1 [11.3-22.5], takings lost 3.5 [0.0-3.6], breakout bill added 0.0 [0.0-0.0]
     security's share the month before the cut 43% [32%-48%]; posts at half 0 [0-0], posts shut 2 [1-2]
  4. six idle months from 6: least cash 31.8 [10.0-52.2], below zero on 0/20
     five hotels: a month's net after 3.5 [0.0-10.4], the landing's resorts took 11.5 [8.9-14.4] cost 12.0 [12.0-14.0]; below zero after - months; on 19 seeds
     five more than demand from 6 (built 5 [1-5]): below zero within a year on 1/20 (sold 1); to demand 0/20; net a month 11.6 [-4.2-12.7] against 19.8 [9.9-21.9]
  5. the hotels' bridge after - months, the sale after - (sold on 0, cut first on 19)

shown
  off: cash at the cut 64 [35-100], cut 13 [9-19], letters met 2 [2-3]
  on:  cash at the end 19 [-6-74], cut 20 [13-22], letters met 1 [1-2], best guests 106 [49-234]; rescued 6/20, sold 1/20
  1. left over a month 9% [-19%-42%]; months in 10-20% 5% [0%-40%]; months below zero 2 [0-22]; takings 19.0 [13.3-43.9], costs 16.3 [14.8-25.3] $M a month
     security's share as played 24% [19%-32%]
  2. every zone at 5: security's share 37% [31%-50%] (months with all at 5 13 [5-23])
  3. cut 5 to 3 (rating after 4.0 [3.0-4.0]): saved after 1 month 4.6 [2.1-9.0], after 3 13.5 [6.3-27.0]; the buy 12.0 [0.0-12.0]; freed by 3 months on 15/18 (months 3 [1-3])
     over the 3 months: budgets saved 13.5 [9.0-27.0], takings lost 0.0 [0.0-1.2], breakout bill added 0.0 [0.0-1.5]
     security's share the month before the cut 37% [32%-50%]; posts at half 0 [0-0], posts shut 1 [0-2]
  4. six idle months from 6: least cash 6.8 [-2.3-12.6], below zero on 3/20
     five hotels: a month's net after -, the landing's resorts took - cost -; below zero after - months; on 0 seeds
     five more than demand from 6 (built 1 [0-5]): below zero within a year on 4/20 (sold 0); to demand 3/20; net a month 1.3 [-2.6-30.4] against 1.5 [-2.6-30.4]
  5. the hotels' bridge after - months, the sale after - (sold on 0, cut first on 0)

reader
  off: cash at the cut 78 [54-153], cut 16 [14-19], letters met 2 [0-2]
  on:  cash at the end 18 [-7-109], cut 22 [17-22], letters met 1 [0-2], best guests 45 [29-108]; rescued 7/20, sold 0/20
  1. left over a month -19% [-49%-49%]; months in 10-20% 4% [0%-9%]; months below zero 21 [5-22]; takings 12.9 [9.3-34.4], costs 15.1 [11.8-16.0] $M a month
     security's share as played 24% [0%-29%]
  2. every zone at 5: security's share 34% [30%-40%] (months with all at 5 17 [12-23])
  3. cut 5 to 3 (rating after 4.0 [4.0-4.0]): saved after 1 month 4.5 [4.5-4.5], after 3 13.5 [13.5-13.5]; the buy 12.0 [1.0-13.0]; freed by 3 months on 20/20 (months 3 [1-3])
     over the 3 months: budgets saved 13.5 [13.5-13.5], takings lost 0.0 [0.0-0.0], breakout bill added 0.0 [0.0-0.0]
     security's share the month before the cut 34% [33%-40%]; posts at half 0 [0-0], posts shut 1 [1-1]
  4. six idle months from 6: least cash 21.4 [-0.4-48.4], below zero on 1/20
     five hotels: a month's net after 19.3 [17.1-19.9], the landing's resorts took 12.8 [8.9-18.4] cost 12.0 [6.0-14.0]; below zero after - months; on 3 seeds
     five more than demand from 6 (built 2 [1-5]): below zero within a year on 19/20 (sold 17); to demand 7/20; net a month -5.2 [-6.5-9.0] against -2.1 [-4.4-23.8]
  5. the hotels' bridge after - months, the sale after - (sold on 0, cut first on 3)
```

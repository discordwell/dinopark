# What the island costs to run: the second table

For: his side, before the island's screen shows any card or statement (R187). It follows the first table,
[`costs.md`](costs.md), and his side's changes to 06 section 10's targets after it (ADDENDUM 33 part 2): target 3 is a
cut from 5 to 3, target 1 is dropped as a number and a lease that rises with the years is tried in its place, target 4
asks that five empty resorts lose money visibly on their cards for every player, slowly, and the comfort curve is not
flattened. Built by the rules lane (core twenty) on `lane/core` 297385d8. Every number below comes from

    node tools/island-costs.ts --seeds 1-20 --cutTo 3

at that commit (the whole printout is the last section), unless a line names another command or commit. Every figure
is the median over 20 seeds, with the lowest and highest in brackets. The players are the seven scripted players from
07 section 20 and the bill reader (below). They play with the live zoo, from the landing to the cut. Everything is
still behind `ISLAND_COSTS.on`, which is still false: nothing a person plays has changed.

## What changed since the first table

- **A bug: a player below zero could not cut a budget.** Every act was refused for cash when cash was below zero, even
  one that costs nothing (setting a budget to half or shut, setting a herd's keep). Free acts are now never refused for
  cash (`src/core/island/acts.ts`, with a regression test in `src/core/island/costs.test.ts`).
- **The cut is measured by what the months' nets differ by**, not by the cash. The cash difference also counted the
  investors' bridge and the letters' grants, which landed in one run and not the other. With the first table's numbers
  the old result stands: the cut from 5 to 2 frees the buy on 1 seed of 20 for the follower.
- **"Ahead after 3 months"** is new on line 3: the seeds on which the three months' nets after the cut, added up, are
  above those of the island left at 5. This is his side's new target 3: "a player who trims security inside his own
  band should come out ahead". Line 3 still prints whether the cut frees the screen's named buy, for comparison.
- **"Left over in the first year held, and after it"** is new on line 1, for the rising lease.
- **"A resort's card"** is new on line 4. From month 6 the same player builds one more resort on the landing each month
  its cash pays for one, until five more stand. The line gives what one resort's card shows in the following year
  (what its beds took less what it cost, a month), and the seeds on which it shows a loss in most months, beside the
  same player building to demand.
- **The lease rises with the years held** (`ISLAND_LEASE`, switched by `ISLAND_COSTS.leaseRises`).
- **New tool flags** try a setting without editing the table: `--cutTo`, `--lease flat|rising`, `--leaseYears`,
  `--security k` (every security budget times k), `--bill` (the breakout bill by rating), `--comfort`, `--reserve` and
  `--perSeed`.

## The lane's recommendation

This is the rules lane's recommendation, not his. It is set in the rules at 297385d8, behind `ISLAND_COSTS.on` false:

- **The lease by the year held**: $0.25M plus $0.25M a zone in the first year from the landing, $1M plus $1.5M a zone
  in the second, $2M plus $2.5M a zone from the third. Undo: `leaseRises` false, which brings back the first table's
  flat $0.5M plus $1M a zone.
- **A resort's budget $2.5M** (was $2M). Undo: 2.
- **Security stays the first table's**: station $1.5M, fence $0.6M, moat $1.2M, armoury $1.5M, guest shelter $0.4M,
  guest escape $0.6M.
- **07's comfort curve and breakout bill stay.**

What it does, target by target:

| Target (after ADDENDUM 33) | Met? | The numbers |
|---|---|---|
| 1. (dropped as a number) Money tight enough that the security line is looked at | See below | The follower keeps 27% in its first year and 43% after it; the careful player 5% and 10% |
| 2. Security is 15 to 25% of costs at 5 | **Yes, but one** | 17 to 26%: follower 20%, optimiser 22%, careful 26%, neglect 25%, first-timer 21%, no-safari 22%, shown 17% |
| 3. A trim from 5 to 3 comes out ahead in three months | **For five players of seven** | ahead on 16 to 20 seeds of 20 for the careful, first-timer, no-safari and shown players; the neglecter 12 of 19; **not** the follower (8 of 20) or the optimiser (3 of 20) |
| 4. Five empty resorts lose money visibly on their cards, slowly | **For four players of seven** | cards at a loss on most seeds for the careful player (15 of 20), the first-timer (11), the neglecter (11); the no-safari player 8; not the follower (7), the optimiser (0) or the shown player (0) |
| 5. Three months below zero brings the bridge once, then the sale | **Yes, as a rule** | as played: sold on 0 to 2 seeds of 20 for each player |

As played, rescued and sold (of 20): follower 1 and 1, optimiser 0 and 0, careful 2 and 0, neglect 10 and 2,
first-timer 4 and 2, no-safari 1 and 1, shown 2 and 1. In the first table they were 2/1, 0/0, 0/0, 2/1, 2/1, 1/1, 6/1.

## Target 3: a trim from 5 to 3

Each player starts from its own island at the first month from 6 with every zone at 5 (topped up as in the first table).
Its security budgets are set to half or shut, zone by zone, until each zone stands at 3 or as near above as the pieces
allow. Then three month-ends pass with no click, both on the cut island and on the one left at 5.

| Player | Budgets saved, 3 months | Takings lost | Breakout bill added | Ahead after 3 months | Frees the named buy |
|---|---|---|---|---|---|
| follower | $1.8M | $2.6M | $3.0M | 8 of 20 | 0 of 20 |
| optimiser | $9.9M | $4.3M | $8.3M | 3 of 20 | 0 of 20 |
| careful | $10.8M | -$1.3M | $0 | 16 of 20 | 11 of 20 |
| neglect | $5.4M | $1.4M | $1.5M | 12 of 19 | 0 of 19 |
| firstTimer | $7.2M | $2.4M | $0 | 17 of 20 | 1 of 20 |
| noSafari | $9.0M | $3.6M | $0 | 18 of 18 | 0 of 18 |
| shown | $6.3M | $0 | $0 | 20 of 20 | 1 of 20 |
| reader | $5.4M | $0 | $0 | 20 of 20 | 0 of 20 |

"Of 19" or "of 18" means that on the other seeds the player never had a month with every zone at 5 to cut from.

**Where the trim does not pay.** `node tools/island-costs.ts --seeds 1-20 --players follower --cutTo 3 --perSeed`
shows each seed. On the 8 seeds where one of the follower's zones stood at 7, the trim shuts a station, saves $1.8M a
month and is $5.4M ahead after three months. On the 12 seeds where both stood at 5, the only trim to 3 is a fence, which
saves $0.6M a month, and the follower is $3.8M to $9.8M behind. Its zones have meat-eaters loose. The bill that grows
is not the bill at 3 or 4: with those billed as at 5 (`--bill 4,3,2,0.5,0.5,0.5,0.25,0,0,0,0`), the follower's added
bill is still $3.0M and it is still ahead on only 8 of 20 (the optimiser 4 of 20, its bill $7.5M). The cut zone falls
below 3 in those months, where 07's bill and curve rightly cost. So a trim inside the band pays where it shuts a
station, and does not pay where it shuts the one fence that kept a zone of loose meat-eaters in the band.

**The cut from 5 to 2 costs guests, as his side asked** (`node tools/island-costs.ts --seeds 1-20 --players
follower,careful,firstTimer,shown,neglect --cutTo 2`): the follower loses $15.0M of takings and $6.0M more of bill in
three months, against $2.6M and $3.0M at 3. The first-timer loses $4.8M against $2.4M, the shown player $1.9M against
nothing.

**Dearer security, one row for comparison** (`node tools/island-costs.ts --seeds 1-20 --players
follower,careful,firstTimer,shown,neglect --cutTo 3 --security 2.5`, every security budget 2.5 times). The trim then
comes out ahead for the follower on 14 of 20 and frees the named buy on 14. But the leisurely players do not survive
it: sold as played, follower 2, careful 3, first-timer 5, shown 12, neglecter 14 of 20. Not recommended.

## Target 1's aim: the lease that rises with the years

The first table found that costs high enough to squeeze the follower's late months sink its first five, when takings
are $2M to $14M. A lease that is small at the landing and steps up each year held moves the weight to the late months.
Command for the lease flat, with everything else as recommended:

    node tools/island-costs.ts --seeds 1-20 --players follower,careful,firstTimer,shown,neglect --cutTo 3 --lease flat

| Player | Left over, first year (months below zero) | Left over after | Rescued, sold |
|---|---|---|---|
| follower, flat | 14% (5) | 47% | 6, 3 |
| follower, rising | **27% (4)** | **43%** | **1, 1** |
| careful, flat | -21% (7) | 22% | 3, 0 |
| careful, rising | **5% (6)** | **10%** | **2, 0** |
| firstTimer, flat | 38% (2) | 47% | 2, 1 |
| firstTimer, rising | **46% (2)** | **33%** | **4, 2** |
| shown, flat | 1% (4) | 19% | 10, 4 |
| shown, rising | 27% (1) | 25% | 2, 1 |
| neglect, flat | 13% (3) | 2% | 6, 1 |
| neglect, rising | 35% (3) | -4% | 10, 2 |

It does what his side asked for the follower and the careful player: their first year is easier and their later
months are tighter. The careful player's second year falls from 22% to 10%. The first-timer's falls from 47% to 33%. The
shown player is saved: sold on 1 seed instead of 4. The price is the neglecter, whose takings do not grow and who
is rescued on 10 seeds instead of 6. The follower still keeps 43% of a late month, because its late months are carried
by the hunts and safaris ($35M to $60M a month), not by what it pays.

Steeper tables, with the same other numbers (`--leaseYears 0.25:0.25,1:2,2:3` and `--leaseYears 0:0,1:2.5,2:4`; run
at cae0b5bc, where the rules still held security 2.5 times, so with `--security 0.4 --set budgetM.resort=2.5` as well):

| Lease by year (base + a zone) | Follower after the first year | Careful after | First-timer after | Neglecter sold | Careful rescued |
|---|---|---|---|---|---|
| $0.25+0.25, $1+1.5, $2+2.5 (recommended) | 43% | 10% | 33% | 2 | 2 |
| $0.25+0.25, $1+2, $2+3 | 37% | 0% | 29% | 5 | 7 |
| $0+0, $1+2.5, $2+4 | 32% | -7% | 20% | 11 | 10 |

The steeper the step, the tighter the follower's late months, and the faster the careful player and the neglecter go
under. A step that brings the follower to 30% sells the neglecter on 11 seeds of 20.

## Target 4: five empty resorts on their cards

Each resort's card shows what its beds took (the island's room takings shared by bed, as in the first table) and what
it cost. Five more resorts than demand, the year after, with the recommended numbers:

| Player | Resorts built | A card a month (took less cost) | Card at a loss in most months | Building to demand: card, at a loss | Island's net a month: five more against to demand |
|---|---|---|---|---|---|
| follower | 5 | +$0.35M | 7 of 20 | +$3.57M, 0 | $11.7M against $23.1M |
| optimiser | 3 | +$1.58M | 0 of 20 | +$3.58M, 0 | $37.5M against $46.3M |
| careful | 5 | -$0.30M | 15 of 20 | +$2.28M, 0 | -$4.4M against $9.3M |
| neglect | 2 | -$0.06M | 11 of 20 | +$2.30M, 0 | -$2.5M against $7.3M |
| firstTimer | 5 | -$0.13M | 11 of 20 | +$3.15M, 1 | $7.6M against $22.3M |
| noSafari | 5 | -$0.07M | 8 of 20 | +$2.95M, 0 | $8.8M against $16.6M |
| shown | 1 | +$2.74M | 0 of 20 | +$3.79M, 0 | $5.3M against $9.4M |

The loss is slow: a tenth to a third of a million a month on each card. The island's net falls by $8M to $15M a month;
within a year the follower goes below zero on 4 seeds of 20 (1 building to demand), the first-timer on 12 (3), the
careful player on 14 (11) and the neglecter on 20 (10). A resort at $2M
(the first table's) shows a loss on most seeds for no player (`--set budgetM.resort=2`: follower 1 of 20, careful 5,
first-timer 3; run at cae0b5bc as above). A resort at $3M shows it for the follower on 13 of 20, but sells the shown player
on 7 seeds and the neglecter on 10 (`--set budgetM.resort=3`, same rules).

**It cannot hold for every player** while a resort's card is credited with the island's room takings shared by bed.
The follower's and the optimiser's guests keep growing, so five resorts "more than demand" at month 6 are filled by
month 12, and their cards earn. The shown player and the neglecter rarely have the cash to build five. What his side
could change: credit a card with its own beds' guests (the newest resort fills last), which would show the empty
ones at a loss for every player. That is the island lane's card and a rule change, not a number, so it was not built.

## The bill reader, a second line

The scripted players spend down to their last dollar. The bill reader (`src/core/island/reader.ts`) plays the
follower's zoo and clicks, and adds three habits. From the first month the island made money it keeps a reserve of
`READER.reserveMonths` months of running costs (2) and buys nothing that would take cash below it. It sets each pack's
keep to the screen's suggestion. It steps a resort down (full, half, shut) when its card took less than it cost, and
back to full when more guests wanted to come than there were beds.

| Player | Left over | First year, after | Takings a month | Rescued, sold |
|---|---|---|---|---|
| follower | 41% | 27%, 43% | $34.4M | 1, 1 |
| reader, no reserve (`--players reader --reserve 0`) | 37% | 8%, 44% | | 1, 1 |
| reader, two months' reserve | -25% | -3%, -26% | $13.9M | 6, 0 |

Reading the bill does not bring the margin down: shutting losing resorts and setting the keep move it a few points. A
reserve stalls the island instead. The island loses money until its safari runs, and a reserve kept from its first
good month stops the reader buying the safari, so its takings stay near $14M a month.

## Choices his side may want to change

- **The lease table.** Each row is a guess; a steeper second year tightens the follower and sinks the neglecter first.
- **The resort at $2.5M or $2M.** At $2.5M four players' extra resorts show a loss; at $2M none do.
- **The follower's trim.** A trim that shuts a station pays; one that shuts the one fence of a zone with loose
  meat-eaters does not, because the zone falls below 3. If every trim inside the band should pay, the fence must be
  worth more against its price (a fence $0.6M for 2 points; a station $1.5M for 3).
- **Target 4 for every player** needs a card credited by its own beds, as above.
- **Security's share at 5** is 17 to 26%; only the careful player is above 25%.
- **At night** a cut station's manning (manned, half-manned or shut) now reaches the cut (`cutReading.stations`). The
  night does not yet do anything different at a shut post; that belongs to the night's rules.

## The printout

`node tools/island-costs.ts --seeds 1-20 --cutTo 3` at 297385d8, whole:

```
R187 running costs, ISLAND_COSTS on (comfort SECURITY.comfort; lease by the year held $0.25M + $0.25M, $1M + $1.5M, $2M + $2.5M a zone; budgets {"airstrip":0.6,"runway":2,"control":0.2,"resort":2.5,"restaurant":1,"pen":0.4,"track":0.5,"stable":0.8,"station":1.5,"fence":0.6,"moat":1.2,"armoury":1.5,"guestShelter":0.4,"guestEscape":0.6}; food $0.03M/$0.12M a small/large head; half 0.5; breakout bill 4,3,2,1,0.75,0.5,0.25,0,0,0,0)
seeds 1-20, zoo live, --from 6; median over the seeds [least-most]

follower
  off: cash at the cut 78 [54-153], cut 16 [14-19], letters met 2 [0-2]
  on:  cash at the end 38 [-17-67], cut 18 [14-19], letters met 2 [0-2], best guests 121 [38-148]; rescued 1/20, sold 1/20
  1. left over a month 41% [-22%-46%]; months in 10-20% 6% [0%-21%]; months below zero 4 [1-18]; takings 34.4 [11.4-43.6], costs 16.5 [10.5-17.8] $M a month
     left over in the first year held 27% [-33%-37%] (months below zero 4 [1-11]), after it 43% [-55%-47%]
     security's share as played 14% [9%-17%]
  2. every zone at 5: security's share 20% [14%-30%] (months with all at 5 16 [11-19])
  3. cut 5 to 3 (rating after 4.0 [4.0-4.0]): saved after 1 month -0.2 [-1.0-1.8], after 3 -3.8 [-9.8-5.4]; the buy 12.0 [12.0-12.0]; freed by 3 months on 0/20 (months -); ahead after 3 months on 8/20
     over the 3 months: budgets saved 1.8 [1.8-5.4], takings lost 2.6 [0.0-8.6], breakout bill added 3.0 [0.0-3.0]
     security's share the month before the cut 16% [15%-21%]; posts at half 0 [0-0], posts shut 0 [0-1]
  4. six idle months from 6: least cash 20.2 [-2.6-40.7], below zero on 1/20
     five hotels: a month's net after 6.6 [4.0-11.8], the landing's resorts took 14.6 [13.4-17.4] cost 15.0 [15.0-17.5]; below zero after - months; on 6 seeds
     five more than demand from 6 (built 5 [0-5]): below zero within a year on 4/20 (sold 2); to demand 1/20; net a month 11.7 [-5.6-17.8] against 23.1 [-4.4-25.4]
     a resort's card in that year (took less cost): 0.35 [-0.70-1.43], losing in most months on 7/20; to demand 3.57 [1.35-4.45], losing on 0/20
  5. the hotels' bridge after - months, the sale after - (sold on 0, cut first on 6)

optimiser
  off: cash at the cut 163 [79-258], cut 14 [12-14], letters met 2 [2-3]
  on:  cash at the end 54 [32-73], cut 13 [11-14], letters met 2 [2-2], best guests 150 [112-172]; rescued 0/20, sold 0/20
  1. left over a month 47% [24%-52%]; months in 10-20% 21% [7%-36%]; months below zero 1 [0-1]; takings 36.8 [27.9-37.3], costs 15.7 [12.9-21.7] $M a month
     left over in the first year held 41% [24%-45%] (months below zero 1 [0-1]), after it 51% [47%-55%]
     security's share as played 5% [4%-6%]
  2. every zone at 5: security's share 22% [17%-28%] (months with all at 5 9 [6-15])
  3. cut 5 to 3 (rating after 4.0 [3.0-4.0]): saved after 1 month -0.6 [-1.0-3.0], after 3 -1.5 [-3.0-8.9]; the buy 17.5 [1.0-17.5]; freed by 3 months on 0/20 (months -); ahead after 3 months on 3/20
     over the 3 months: budgets saved 9.9 [3.6-14.7], takings lost 4.3 [3.5-4.3], breakout bill added 8.3 [1.5-8.3]
     security's share the month before the cut 27% [23%-30%]; posts at half 0 [0-0], posts shut 1 [0-2]
  4. six idle months from 6: least cash 71.3 [26.8-92.9], below zero on 0/20
     five hotels: a month's net after 8.8 [6.2-10.2], the landing's resorts took 16.4 [13.7-17.7] cost 17.5 [15.0-17.5]; below zero after - months; on 14 seeds
     five more than demand from 6 (built 3 [1-5]): below zero within a year on 0/20 (sold 0); to demand 0/20; net a month 37.5 [28.4-46.0] against 46.3 [33.5-56.0]
     a resort's card in that year (took less cost): 1.58 [0.23-3.46], losing in most months on 0/20; to demand 3.58 [2.00-4.85], losing on 0/20
  5. the hotels' bridge after - months, the sale after - (sold on 0, cut first on 14)

careful
  off: cash at the cut 86 [8-158], cut 15 [14-17], letters met 1 [1-1]
  on:  cash at the end 16 [-15-60], cut 15 [15-17], letters met 1 [1-1], best guests 87 [56-129]; rescued 2/20, sold 0/20
  1. left over a month 4% [-27%-40%]; months in 10-20% 12% [0%-27%]; months below zero 7 [4-15]; takings 26.5 [11.9-33.8], costs 15.7 [14.9-18.1] $M a month
     left over in the first year held 5% [-15%-23%] (months below zero 6 [4-9]), after it 10% [-47%-41%]
     security's share as played 17% [13%-25%]
  2. every zone at 5: security's share 26% [25%-30%] (months with all at 5 14 [10-18])
  3. cut 5 to 3 (rating after 4.0 [4.0-4.0]): saved after 1 month 4.0 [0.5-4.1], after 3 12.1 [-1.9-12.2]; the buy 12.0 [12.0-15.0]; freed by 3 months on 11/20 (months 3 [3-3]); ahead after 3 months on 16/20
     over the 3 months: budgets saved 10.8 [5.4-10.8], takings lost -1.3 [-1.4-4.3], breakout bill added 0.0 [0.0-3.0]
     security's share the month before the cut 25% [22%-26%]; posts at half 0 [0-0], posts shut 1 [0-1]
  4. six idle months from 6: least cash 57.0 [43.6-72.5], below zero on 0/20
     five hotels: a month's net after -15.4 [-17.6-9.5], the landing's resorts took 8.9 [7.1-13.2] cost 17.5 [15.0-17.5]; below zero after 1 [1-2] months; on 18 seeds
     five more than demand from 6 (built 5 [3-5]): below zero within a year on 14/20 (sold 8); to demand 11/20; net a month -4.4 [-10.2-15.8] against 9.3 [-7.3-22.3]
     a resort's card in that year (took less cost): -0.30 [-0.73-1.10], losing in most months on 15/20; to demand 2.28 [1.07-3.81], losing on 0/20
  5. the hotels' bridge after 3 [3-4] months, the sale after 6 [6-7] (sold on 14, cut first on 4)

neglect
  off: cash at the cut 82 [22-361], cut 16 [12-22], letters met 2 [0-2]
  on:  cash at the end 5 [-17-36], cut 22 [13-22], letters met 2 [0-2], best guests 109 [70-128]; rescued 10/20, sold 2/20
  1. left over a month 11% [-18%-45%]; months in 10-20% 11% [0%-24%]; months below zero 9 [1-13]; takings 33.6 [20.4-38.8], costs 20.3 [14.4-23.9] $M a month
     left over in the first year held 35% [-18%-46%] (months below zero 3 [1-7]), after it -4% [-22%-27%]
     security's share as played 16% [12%-22%]
  2. every zone at 5: security's share 25% [14%-29%] (months with all at 5 16 [5-22])
  3. cut 5 to 3 (rating after 3.0 [3.0-4.0]): saved after 1 month 0.5 [-6.4-1.8], after 3 4.3 [-13.8-5.4]; the buy 12.0 [12.0-19.5]; freed by 3 months on 0/19 (months -); ahead after 3 months on 12/19
     over the 3 months: budgets saved 5.4 [1.8-7.2], takings lost 1.4 [0.0-12.6], breakout bill added 1.5 [0.0-3.0]
     security's share the month before the cut 23% [15%-29%]; posts at half 0 [0-0], posts shut 1 [0-1]
  4. six idle months from 6: least cash 25.0 [2.7-45.5], below zero on 0/20
     five hotels: a month's net after -7.8 [-9.4--6.2], the landing's resorts took 10.3 [9.7-10.9] cost 15.0 [15.0-15.0]; below zero after 2 [2-2] months; on 2 seeds
     five more than demand from 6 (built 2 [1-4]): below zero within a year on 20/20 (sold 7); to demand 10/20; net a month -2.5 [-7.1-9.1] against 7.3 [-0.6-21.6]
     a resort's card in that year (took less cost): -0.06 [-0.81-1.94], losing in most months on 11/20; to demand 2.30 [0.84-4.08], losing on 0/20
  5. the hotels' bridge after 4 [4-4] months, the sale after 8 [7-8] (sold on 2, cut first on 0)

firstTimer
  off: cash at the cut 89 [33-279], cut 19 [13-22], letters met 2 [0-2]
  on:  cash at the end 25 [-16-55], cut 18 [13-22], letters met 2 [0-2], best guests 113 [8-135]; rescued 4/20, sold 2/20
  1. left over a month 42% [-77%-57%]; months in 10-20% 5% [0%-14%]; months below zero 2 [1-12]; takings 39.9 [4.0-45.9], costs 16.4 [7.1-21.7] $M a month
     left over in the first year held 46% [-77%-58%] (months below zero 2 [1-12]), after it 33% [-19%-46%]
     security's share as played 12% [0%-14%]
  2. every zone at 5: security's share 21% [8%-27%] (months with all at 5 16 [8-22])
  3. cut 5 to 3 (rating after 3.0 [3.0-3.0]): saved after 1 month 1.4 [-5.4-2.1], after 3 4.3 [-15.8-6.2]; the buy 12.0 [1.0-15.0]; freed by 3 months on 1/20 (months 1 [1-1]); ahead after 3 months on 17/20
     over the 3 months: budgets saved 7.2 [1.8-7.2], takings lost 2.4 [0.0-19.9], breakout bill added 0.0 [0.0-3.0]
     security's share the month before the cut 18% [8%-24%]; posts at half 0 [0-0], posts shut 1 [0-1]
  4. six idle months from 6: least cash 31.1 [-3.5-69.8], below zero on 1/20
     five hotels: a month's net after 6.6 [-8.5-10.4], the landing's resorts took 12.0 [9.0-15.9] cost 15.0 [15.0-17.5]; below zero after 4 [1-7] months; on 14 seeds
     five more than demand from 6 (built 5 [0-5]): below zero within a year on 12/20 (sold 2); to demand 3/20; net a month 7.6 [-4.6-23.8] against 22.3 [-3.6-28.1]
     a resort's card in that year (took less cost): -0.13 [-0.91-1.65], losing in most months on 11/20; to demand 3.15 [-0.90-4.50], losing on 1/20
  5. the hotels' bridge after 6 [3-9] months, the sale after 10 [7-11] (sold on 5, cut first on 9)

noSafari
  off: cash at the cut 381 [165-431], cut 19 [19-19], letters met 1 [0-1]
  on:  cash at the end 43 [-20-129], cut 19 [19-19], letters met 1 [0-1], best guests 101 [45-150]; rescued 1/20, sold 1/20
  1. left over a month 40% [-12%-43%]; months in 10-20% 5% [0%-11%]; months below zero 2 [1-15]; takings 35.6 [11.4-38.0], costs 19.3 [12.3-20.2] $M a month
     left over in the first year held 45% [-32%-48%] (months below zero 2 [1-11]), after it 30% [-60%-41%]
     security's share as played 13% [0%-15%]
  2. every zone at 5: security's share 22% [15%-24%] (months with all at 5 20 [6-20])
  3. cut 5 to 3 (rating after 3.0 [3.0-4.0]): saved after 1 month 1.8 [0.4-3.0], after 3 5.4 [1.0-8.9]; the buy 13.0 [12.0-13.0]; freed by 3 months on 0/18 (months -); ahead after 3 months on 18/18
     over the 3 months: budgets saved 9.0 [4.5-10.2], takings lost 3.6 [0.0-3.6], breakout bill added 0.0 [0.0-0.0]
     security's share the month before the cut 22% [15%-26%]; posts at half 0 [0-0], posts shut 2 [1-2]
  4. six idle months from 6: least cash 35.3 [-1.7-55.5], below zero on 1/20
     five hotels: a month's net after 6.8 [-3.0-21.5], the landing's resorts took 11.5 [8.9-16.8] cost 15.0 [15.0-17.5]; below zero after 7 [4-9] months; on 18 seeds
     five more than demand from 6 (built 5 [0-5]): below zero within a year on 3/20 (sold 2); to demand 1/20; net a month 8.8 [-4.8-9.7] against 16.6 [-1.4-18.7]
     a resort's card in that year (took less cost): -0.07 [-0.43-1.97], losing in most months on 8/20; to demand 2.95 [1.97-3.68], losing on 0/20
  5. the hotels' bridge after 9 [6-11] months, the sale after 10 [10-10] (sold on 1, cut first on 17)

shown
  off: cash at the cut 64 [35-100], cut 13 [9-19], letters met 2 [2-3]
  on:  cash at the end 19 [-15-72], cut 18 [12-22], letters met 2 [1-2], best guests 128 [50-209]; rescued 2/20, sold 1/20
  1. left over a month 23% [-9%-52%]; months in 10-20% 12% [0%-53%]; months below zero 1 [0-18]; takings 26.5 [13.3-50.2], costs 15.9 [13.4-24.8] $M a month
     left over in the first year held 27% [-6%-52%] (months below zero 1 [0-10]), after it 25% [-42%-40%]
     security's share as played 10% [5%-14%]
  2. every zone at 5: security's share 17% [14%-20%] (months with all at 5 19 [5-23])
  3. cut 5 to 3 (rating after 4.0 [3.0-4.0]): saved after 1 month 1.8 [0.3-2.4], after 3 5.4 [0.9-7.2]; the buy 12.0 [1.0-15.0]; freed by 3 months on 1/20 (months 1 [1-1]); ahead after 3 months on 20/20
     over the 3 months: budgets saved 6.3 [3.6-7.5], takings lost 0.0 [0.0-1.7], breakout bill added 0.0 [0.0-1.5]
     security's share the month before the cut 18% [15%-23%]; posts at half 0 [0-0], posts shut 1 [0-1]
  4. six idle months from 6: least cash 5.2 [0.2-17.1], below zero on 0/20
     five hotels: a month's net after -, the landing's resorts took - cost -; below zero after - months; on 0 seeds
     five more than demand from 6 (built 1 [0-4]): below zero within a year on 5/20 (sold 1); to demand 2/20; net a month 5.3 [-3.4-34.5] against 9.4 [-3.4-34.4]
     a resort's card in that year (took less cost): 2.74 [0.36-4.59], losing in most months on 0/20; to demand 3.79 [2.51-4.79], losing on 0/20
  5. the hotels' bridge after - months, the sale after - (sold on 0, cut first on 0)

reader
  off: cash at the cut 78 [54-153], cut 16 [14-19], letters met 2 [0-2]
  on:  cash at the end 16 [-12-123], cut 22 [17-22], letters met 1 [0-2], best guests 49 [37-109]; rescued 6/20, sold 0/20
  1. left over a month -25% [-56%-44%]; months in 10-20% 4% [0%-17%]; months below zero 15 [2-22]; takings 13.9 [10.5-34.4], costs 13.6 [10.3-15.1] $M a month
     left over in the first year held -3% [-23%-20%] (months below zero 7 [2-11]), after it -26% [-57%-52%]
     security's share as played 9% [0%-13%]
  2. every zone at 5: security's share 13% [11%-21%] (months with all at 5 22 [16-23])
  3. cut 5 to 3 (rating after 4.0 [4.0-4.0]): saved after 1 month 1.8 [1.8-1.8], after 3 5.4 [5.4-5.4]; the buy 12.0 [12.0-13.0]; freed by 3 months on 0/20 (months -); ahead after 3 months on 20/20
     over the 3 months: budgets saved 5.4 [5.4-5.4], takings lost 0.0 [0.0-0.0], breakout bill added 0.0 [0.0-0.0]
     security's share the month before the cut 16% [15%-24%]; posts at half 0 [0-0], posts shut 1 [1-1]
  4. six idle months from 6: least cash 27.3 [10.3-50.4], below zero on 0/20
     five hotels: a month's net after 9.6 [2.9-15.8], the landing's resorts took 13.9 [7.1-18.4] cost 16.3 [7.5-17.5]; below zero after - months; on 8 seeds
     five more than demand from 6 (built 2 [1-5]): below zero within a year on 18/20 (sold 5); to demand 6/20; net a month -4.1 [-5.0-11.3] against -1.6 [-4.5-24.5]
     a resort's card in that year (took less cost): 0.69 [0.06-1.24], losing in most months on 0/20; to demand 2.14 [1.16-5.25], losing on 0/20
  5. the hotels' bridge after - months, the sale after - (sold on 0, cut first on 8)
```

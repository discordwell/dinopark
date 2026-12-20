# What the island costs to run: the first table

For: his side, before the island's screen shows any card or statement (R187). Rules: [06 section 10](../06-experiences.md)
and his words in [`../../owner-notes.md`](../../owner-notes.md), "How agents play, the map key, running costs". Built
by the rules lane (core nineteen) on `lane/core` 12a177dd. Every number below comes from

    node tools/island-costs.ts --seeds 1-20

at that commit (the whole printout is the last section), unless a line names another command. Every figure is the
median over 20 seeds, with the lowest and highest in brackets. The players are the seven scripted players from 07
section 20. They play with the live zoo, from the landing to the cut.

## What is built

All of it is behind one switch, `ISLAND_COSTS.on` (`src/core/data/island.ts`). The switch is off on every page and
in every check, so nothing a person plays has changed. With the switch on, 07 section 7's single line of upkeep is
replaced by these lines, in this order:

1. **The lease**: $0.5M a month, and $1M more for each zone held. It is owed whether or not any guest comes.
2. **A budget for every building**, paid each month. At full: resort $2M, restaurant $1M, pen $0.4M, safari track
   $0.5M, stable $0.8M, airstrip $0.6M, runway $2M, control room $0.2M. Security: station $1.5M, fence $0.6M, moat
   $1.2M, armoury $1.5M, guest shelter $0.4M, guest escape $0.6M.
3. **Food for every head**: $0.03M a month for a small animal, $0.12M for a large one. This covers herds, packs and
   pens. A field that is growing takes 16 small heads off its own zone's bill.

The breakout bill (07 rule 10) stays as it is.

**Full, half, shut.** A budget is set for each kind of building in a zone, and the setting covers every building of
that kind there. Changing it is free. Half pays half and does half the work. Shut pays nothing and does nothing.

- A station at half has half its men, so the zone's security rating loses half of what the station added, rounded
  down. A first station adds 3, so at half the zone loses 2.
- A resort at half has half its beds.
- Pens at half draw half their guests.
- A restaurant at half serves half as many.
- The track and the stable have no half, so their budget cannot be changed.

**Each building's two numbers.** Each month's report holds a statement: the lease, each budget, the food, and how
much of it was security. Beside that it lists what came in, split by what earned it: rooms, pens, safari fees, hunts,
the kitchen, sales and the gate. It also gives each zone's resorts as their card would show them: what their beds took
and what they cost. Beds are shared across the island, so each resort is credited with the island's average room
takings for each of its beds.

**Below zero.** If cash is below zero at three month-ends in a row, the investors' bridge pays off the debt and leaves
$10M, once. If it happens again, the island is sold and the day ends with no night.

Every number is a guess (`[guess]` in the table) and can be undone by turning the switch off. Here is where each one
came from: tools/island-costs.ts accepts `--set name=value` without editing the table. A 48-point grid of the lease
per zone, the resort, station and fence budgets, and food, run on the follower, the first-timer and the careful player
over seeds 1 to 8 (`.audit/c19/grid.sh`, scored by `.audit/c19/grid-score.py`), put these numbers first.

## The five targets

| 06's target | Met? | The numbers |
|---|---|---|
| 1. The follower ends most months with 10 to 20% of takings left over | **No** | 46% [-42% to 52%] |
| 2. Security is 15 to 25% of costs with every zone at 5 | **Yes** | 16 to 24% for all seven players |
| 3. Cutting security from 5 to 2 frees a wanted buy within three months | **No** | 1 seed of 20 for the follower, 0 to 1 for the others |
| 4. Six idle months survivable; five empty hotels not | **Half** | Idle: below zero on 0 to 3 seeds of 20. Hotels: only the careful player goes broke |
| 5. Three months below zero brings the bridge once, then the sale | **Yes, as a rule** | Seen in the careful player's hotels: bridge at 3 months, sale at 6 |

### 1. What is left over

Each month's takings minus its costs, divided by its takings. Middle month of each day:

| Player | Left over | Takings / costs a month | Ends in debt (rescued, sold) |
|---|---|---|---|
| follower | 46% [-42 to 52] | $34.9M / $17.6M | 2, 1 of 20 |
| optimiser | 36% [18 to 48] | $36.8M / $19.3M | 0, 0 |
| careful | 4% [-22 to 40] | $20.3M / $18.6M | 0, 0 |
| neglect | 18% [-18 to 36] | $31.0M / $21.3M | 2, 1 |
| firstTimer | 45% [-108 to 55] | $40.2M / $16.6M | 2, 1 |
| noSafari | 43% [-20 to 47] | $35.6M / $20.3M | 1, 1 |
| shown | 9% [-18 to 42] | $18.0M / $16.3M | 6, 1 |

Cash at the end of the day, with the switch off and then on: follower $78M to $44M, optimiser $163M to $50M, careful
$86M to $18M, neglect $82M to $20M, first-timer $89M to $36M, no-safari $381M to $67M, shown $64M to $23M. The
no-safari player's pile, which was the stranger's problem in 06, is gone.

**Why the follower cannot be brought down to 10 to 20%.** I multiplied every cost by 1.3 and ran the follower, the
careful player and the neglecter on seeds 1 to 8 (the `--set` run is in `.audit/c19/notes.md`). The follower went
broke and was sold on 4 seeds of 8, the careful player on 3 and the neglecter on 4. At 1.6 times, every one of them
was sold. The step is that sharp because the scripted players spend down to their last dollar early on, while takings
are still small. The follower takes in $2M to $14M a month over its first five months and $60M to $100M by the end.
They keep no reserve and never look at the bill. Costs high enough to leave the follower 15% in its late months put it
below zero in its early ones, and it sells before the late months come.

The careful player also pays the same buildings on less income. It lands at month 12, spends on security as its rule
says, and is already at 4%. So targets 1 and 4/5 ("losing is possible and hard") cannot be met together **by these
scripted players**. A player who reads the statement, keeps a reserve and cuts the herd to its keep might meet both.
None of the seven does.

The reading I chose: "left over" is a month's takings less its running costs (the statement), not cash left after
buying things. Under the other reading the follower already keeps little, because it spends.

### 2. Security's share at a rating of 5

Each player was played again, and after its own clicks each month, every zone of ours was topped up to 5 with the
cheapest piece per point: fence, station, shelter, moat, escape, armoury. Counting months where every zone stood at 5:
follower 17%, optimiser 20%, careful 23%, neglect 24%, first-timer 21%, no-safari 24%, shown 16%. All are inside 15 to
25%. As actually played, without topping up, security is 4% (optimiser) to 20% (careful) of costs.

### 3. Cutting security from 5 to 2

Each player starts from its own topped-up island, at the first month from 6 with every zone at 5. Its security
budgets are set to half or shut, zone by zone, until each zone stands at 2. None is pushed below 2. A locked zone
cannot go below its own base of 4. Then three month-ends pass with no click, both on the cut island and on the one
left as it was. The test is whether the cash difference reaches the price of the buy the screen names
(`IslandView.holds`' lift; a resort's $12M where it names none).

| Player | Budgets saved, 3 months | Takings lost | Breakout bill added | Freed the buy |
|---|---|---|---|---|
| follower | $4.5M | $13.7M | $6.0M | 1 of 20 |
| optimiser | $13.5M | $17.3M | $14.3M | 0 of 20 |
| careful | $11.7M | $0.6M | $0 | 0 of 20 (one month short) |
| neglect | $4.8M | $1.4M | $1.5M | 1 of 19 |
| firstTimer | $8.1M | $4.3M | $0 | 0 of 19 |
| noSafari | $10.8M | $14.3M | $0 | 0 of 19 |
| shown | $6.3M | $1.7M | $0 | 0 of 19 |

**Why it fails.** At a rating of 2, 07's comfort curve sends 80% of the sightseers who come at 5 (`SECURITY.comfort`).
Where meat-eaters run loose, the breakout bill rises from $0.5M to $2M a month (`SECURITY.bill`). Security is 15 to 25%
of costs, so the money saved is about the same size as a fifth of a zone's guests. The cut only pays where the beds,
not the guests, were the limit, or where the zone has no loose meat-eaters and few guests. That is the careful player,
which saves $10.9M against a $12M buy and frees it in the fourth month.

**Targets 2 and 3 cannot both be met while 07's curve stands.** Three things could change it, and each one is his to
choose:
- Make the comfort curve flatter between 2 and 5.
- Make security more than 25% of costs.
- Measure the cut from 5 to 3 rather than 2. Comfort at 3 is 95%.

### 4. Six idle months, and five empty hotels

**Idle.** From each player's island at month 6, as played, six month-ends pass with no click. Lowest cash in those
months: follower $14.3M, optimiser $60.9M, careful $40.5M, neglect $20.8M, first-timer $26.5M, no-safari $31.1M, shown
$4.7M. The number of seeds out of 20 that went below zero: 2, 0, 0, 0, 1, 2, 3. **Survivable on most seeds.**

**Five hotels.** At the first month from 6 when the beds already held everyone who wanted to come and the cash
covered five resorts, five were built on the landing. Then no click until the sale or the cut.
- **Careful player** (10 seeds): it loses $14.6M a month after building them. Its landing's resorts took $9.3M against
  $14M of cost. It goes below zero the next month, gets the bridge at 3 months and is sold at 6, on 7 of 10 seeds.
- **Everyone else**: they still make money. Follower +$12.6M a month (7 seeds), optimiser +$8.3M (10), first-timer
  +$10.6M (10), no-safari +$7.9M (19). The neglecter and the shown player never reached such a month.

Five resorts cost $10M a month, which is less than those players' margin. So the hotel half of target 4 fails for the
same reason target 1 does. A margin of 10 to 20% would make five empty hotels a loss of about $5M a month: slow, and
visible on the cards, which is what 06 asks for.

### 5. The bridge and the sale

The rule acts as written, as `src/core/island/costs.test.ts` shows: three month-ends below zero, then the bridge
(debt paid, $10M left), then three more, then the sale, after which no month can be played. In the table it happens
in the careful player's hotels (bridge after 3 months, sale after 6). With the switch on and nothing staged, these
players were sold: follower 1, neglect 1, first-timer 1, no-safari 1, shown 1, all out of 20.

## Choices his side may want to change

- **Food for loose animals.** Every head is billed, as 06's table has it, including herds that graze their zone's
  plants under 07 rule 3. With `--set foodLoose=0` only penned animals and single animals bought for the hunt are
  billed. That made little difference in the grid at these prices. A scripted player never culls a herd past the 12
  heads that draw guests, so at $0.15M a small head a growing gallimimus herd sent the follower broke on every seed.
- **Budgets by kind, per zone**, not per building: one setting covers all of a zone's resorts. The screen could still
  show one card per building.
- **No shop.** 06's table names "a hotel, a restaurant, a shop". The island has no shop to build, so none was added.
- **Half a piece loses its half point.** The rating is a whole number, so half a station is worth 1, not 1.5.
- **The forced sale** ends the day with no night. The rules lane did not invent what a sale shows.
- **At night** a cut station is still a manned post. 06's "at night it is a post with nobody at it" belongs to the
  night's rules and was not built.

## The printout

`node tools/island-costs.ts --seeds 1-20` at 12a177dd, whole:

```
R187 running costs, ISLAND_COSTS on (lease $0.5M + $1M a zone; budgets {"airstrip":0.6,"runway":2,"control":0.2,"resort":2,"restaurant":1,"pen":0.4,"track":0.5,"stable":0.8,"station":1.5,"fence":0.6,"moat":1.2,"armoury":1.5,"guestShelter":0.4,"guestEscape":0.6}; food $0.03M/$0.12M a small/large head; half 0.5)
seeds 1-20, zoo live, --from 6; median over the seeds [least-most]

follower
  off: cash at the cut 78 [54-153], cut 16 [14-19], letters met 2 [0-2]
  on:  cash at the end 44 [-9-94], cut 18 [14-20], letters met 2 [0-2], best guests 121 [38-141]; rescued 2/20, sold 1/20
  1. left over a month 46% [-42%-52%]; months in 10-20% 0% [0%-12%]; months below zero 5 [2-17]; takings 34.9 [8.3-43.6], costs 17.6 [11.8-19.4] $M a month
     security's share as played 14% [10%-17%]
  2. every zone at 5: security's share 17% [14%-30%] (months with all at 5 16 [10-18])
  3. cut 5 to 2 (rating after 3.5 [3.5-6.0]): saved after 1 month -2.2 [-4.6-1.4], after 3 -15.2 [-27.9-4.1]; the buy 12.0 [1.0-12.0]; freed by 3 months on 1/20 (months 1 [1-1])
     over the 3 months: budgets saved 4.5 [0.0-6.3], takings lost 13.7 [0.0-26.4], breakout bill added 6.0 [0.0-6.0]
  4. six idle months from 6: least cash 14.3 [-7.7-36.7], below zero on 2/20
     five hotels: a month's net after 12.6 [10.7-28.8], the landing's resorts took 14.2 [13.4-17.4] cost 12.0 [12.0-14.0]; below zero after - months; on 7 seeds
  5. the hotels' bridge after - months, the sale after - (sold on 0, cut first on 7)

optimiser
  off: cash at the cut 163 [79-258], cut 14 [12-14], letters met 2 [2-3]
  on:  cash at the end 50 [29-82], cut 13 [11-14], letters met 2 [2-2], best guests 147 [124-163]; rescued 0/20, sold 0/20
  1. left over a month 36% [18%-48%]; months in 10-20% 8% [0%-31%]; months below zero 3 [1-4]; takings 36.8 [27.9-37.3], costs 19.3 [15.4-25.0] $M a month
     security's share as played 4% [4%-6%]
  2. every zone at 5: security's share 20% [16%-31%] (months with all at 5 10 [7-15])
  3. cut 5 to 2 (rating after 4.0 [2.0-4.0]): saved after 1 month -5.4 [-6.0--0.5], after 3 -10.1 [-18.0--1.5]; the buy 12.0 [1.0-17.5]; freed by 3 months on 0/20 (months -)
     over the 3 months: budgets saved 13.5 [9.9-22.5], takings lost 17.3 [16.5-17.3], breakout bill added 14.3 [4.5-14.3]
  4. six idle months from 6: least cash 60.9 [18.8-81.9], below zero on 0/20
     five hotels: a month's net after 8.3 [7.2-9.5], the landing's resorts took 16.5 [13.7-17.7] cost 14.0 [12.0-14.0]; below zero after - months; on 10 seeds
  5. the hotels' bridge after - months, the sale after - (sold on 0, cut first on 10)

careful
  off: cash at the cut 86 [8-158], cut 15 [14-17], letters met 1 [1-1]
  on:  cash at the end 18 [-5-79], cut 15 [14-17], letters met 1 [1-1], best guests 86 [55-106]; rescued 0/20, sold 0/20
  1. left over a month 4% [-22%-40%]; months in 10-20% 7% [0%-14%]; months below zero 7 [4-16]; takings 20.3 [11.9-32.7], costs 18.6 [16.9-21.4] $M a month
     security's share as played 20% [16%-22%]
  2. every zone at 5: security's share 23% [21%-26%] (months with all at 5 15 [11-18])
  3. cut 5 to 2 (rating after 4.0 [4.0-4.0]): saved after 1 month 3.6 [-3.0-4.1], after 3 10.9 [-20.0-12.2]; the buy 12.0 [12.0-15.0]; freed by 3 months on 0/20 (months -)
     over the 3 months: budgets saved 11.7 [8.1-11.7], takings lost 0.6 [-0.5-22.1], breakout bill added 0.0 [0.0-6.0]
  4. six idle months from 6: least cash 40.5 [14.3-51.7], below zero on 0/20
     five hotels: a month's net after -14.6 [-17.8-9.8], the landing's resorts took 9.3 [8.2-12.3] cost 14.0 [12.0-14.0]; below zero after 1 [1-1] months; on 10 seeds
  5. the hotels' bridge after 3 [3-3] months, the sale after 6 [6-6] (sold on 7, cut first on 3)

neglect
  off: cash at the cut 82 [22-361], cut 16 [12-22], letters met 2 [0-2]
  on:  cash at the end 20 [-3-40], cut 22 [13-22], letters met 2 [0-2], best guests 107 [67-128]; rescued 2/20, sold 1/20
  1. left over a month 18% [-18%-36%]; months in 10-20% 12% [0%-39%]; months below zero 3 [2-15]; takings 31.0 [17.3-38.8], costs 21.3 [11.9-27.7] $M a month
     security's share as played 16% [13%-24%]
  2. every zone at 5: security's share 24% [14%-34%] (months with all at 5 15 [5-22])
  3. cut 5 to 2 (rating after 3.0 [2.0-6.0]): saved after 1 month -0.3 [-13.7-1.4], after 3 1.9 [-32.2-5.2]; the buy 12.0 [1.0-19.5]; freed by 3 months on 1/19 (months 1 [1-1])
     over the 3 months: budgets saved 4.8 [0.0-10.8], takings lost 1.4 [0.0-30.7], breakout bill added 1.5 [0.0-6.0]
  4. six idle months from 6: least cash 20.8 [2.2-42.0], below zero on 0/20
     five hotels: a month's net after -, the landing's resorts took - cost -; below zero after - months; on 0 seeds
  5. the hotels' bridge after - months, the sale after - (sold on 0, cut first on 0)

firstTimer
  off: cash at the cut 89 [33-279], cut 19 [13-22], letters met 2 [0-2]
  on:  cash at the end 36 [-13-67], cut 17 [13-19], letters met 2 [0-2], best guests 113 [8-135]; rescued 2/20, sold 1/20
  1. left over a month 45% [-108%-55%]; months in 10-20% 0% [0%-11%]; months below zero 2 [1-12]; takings 40.2 [4.0-45.9], costs 16.6 [8.3-19.1] $M a month
     security's share as played 13% [0%-16%]
  2. every zone at 5: security's share 21% [8%-29%] (months with all at 5 16 [4-23])
  3. cut 5 to 2 (rating after 2.5 [2.5-2.5]): saved after 1 month 1.0 [-12.8-2.7], after 3 3.1 [-29.8-8.1]; the buy 12.0 [12.0-15.0]; freed by 3 months on 0/19 (months -)
     over the 3 months: budgets saved 8.1 [4.8-8.1], takings lost 4.3 [0.0-34.0], breakout bill added 0.0 [0.0-6.0]
  4. six idle months from 6: least cash 26.5 [-8.5-66.5], below zero on 1/20
     five hotels: a month's net after 10.6 [-1.6-14.1], the landing's resorts took 12.2 [9.0-14.5] cost 12.0 [12.0-14.0]; below zero after 5 [5-5] months; on 10 seeds
  5. the hotels' bridge after 11 [11-11] months, the sale after - (sold on 0, cut first on 10)

noSafari
  off: cash at the cut 381 [165-431], cut 19 [19-19], letters met 1 [0-1]
  on:  cash at the end 67 [-7-159], cut 19 [19-19], letters met 1 [0-1], best guests 102 [45-150]; rescued 1/20, sold 1/20
  1. left over a month 43% [-20%-47%]; months in 10-20% 0% [0%-5%]; months below zero 3 [1-18]; takings 35.6 [11.4-38.0], costs 20.3 [12.1-21.2] $M a month
     security's share as played 15% [0%-16%]
  2. every zone at 5: security's share 24% [14%-25%] (months with all at 5 20 [6-20])
  3. cut 5 to 2 (rating after 2.0 [2.0-5.5]): saved after 1 month -1.2 [-3.0-1.6], after 3 -3.5 [-10.5-3.6]; the buy 12.0 [12.0-13.0]; freed by 3 months on 0/19 (months -)
     over the 3 months: budgets saved 10.8 [0.0-10.8], takings lost 14.3 [0.0-14.3], breakout bill added 0.0 [0.0-0.0]
  4. six idle months from 6: least cash 31.1 [-3.2-51.5], below zero on 2/20
     five hotels: a month's net after 7.9 [-1.6-9.8], the landing's resorts took 11.5 [8.9-14.4] cost 12.0 [12.0-14.0]; below zero after 4 [4-4] months; on 19 seeds
  5. the hotels' bridge after 6 [6-6] months, the sale after - (sold on 0, cut first on 19)

shown
  off: cash at the cut 64 [35-100], cut 13 [9-19], letters met 2 [2-3]
  on:  cash at the end 23 [-6-51], cut 20 [12-22], letters met 1 [1-2], best guests 119 [50-214]; rescued 6/20, sold 1/20
  1. left over a month 9% [-18%-42%]; months in 10-20% 2% [0%-44%]; months below zero 2 [0-17]; takings 18.0 [13.3-40.1], costs 16.3 [14.8-23.5] $M a month
     security's share as played 10% [6%-13%]
  2. every zone at 5: security's share 16% [9%-23%] (months with all at 5 19 [2-23])
  3. cut 5 to 2 (rating after 3.5 [2.0-6.0]): saved after 1 month 1.1 [-1.0-2.4], after 3 2.5 [-12.5-7.2]; the buy 12.0 [12.0-15.0]; freed by 3 months on 0/19 (months -)
     over the 3 months: budgets saved 6.3 [0.0-10.8], takings lost 1.7 [0.0-6.2], breakout bill added 0.0 [0.0-5.3]
  4. six idle months from 6: least cash 4.7 [-2.9-10.2], below zero on 3/20
     five hotels: a month's net after -, the landing's resorts took - cost -; below zero after - months; on 0 seeds
  5. the hotels' bridge after - months, the sale after - (sold on 0, cut first on 0)
```

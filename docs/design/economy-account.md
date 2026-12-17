# Where the $355M went: the first-timer's park in the rules

The economy lane's account of findings 10 to 13, 17 and 18 of the first-timer's play
(`docs/play/first-timer/README.md` on `lane/proof2`), written before any rule changed
(step 1 of the lane's brief, rulings R66 to R70). Every number here comes from a run
of the real rules by the advisor-follower, the scripted player R67 names
(`src/core/scripted/followerBot.ts`): it does only what the advisor's line on screen
says, in the order it says it, and where a line leaves a choice open it takes the
nearest legal cell. Reproduce with `node .audit/tools/follow.ts followerLinear 1
dilophosaurus` (the tool is in the lane's git-ignored `.audit`; the same trace is
`pnpm play:node first followerLinear 1` once step 6 lands).

## The follower's park on trunk `cdcf782`, seed 1, a dilophosaurus demo

| Advisor's line | What the follower did | Value after | Moved |
| --- | --- | --- | --- |
| "Pick an animal from the lab's list. Then give it a pen." | dilophosaurus pen | -$29.0M | -$21.0M |
| "Investors need somewhere to stand. A viewing platform, right by the pen." | platform at the fence | -$31.0M | -$2.0M |
| "That'll do. Present the demo when you're ready." | presented; Series A pays $97M | $67.0M | +$97M cash |
| "You'll want a command center. Somewhere to run the park from." | command center | $63.0M | -$4.0M |
| "Guests need a walk. Out of the visitor center, past the pens, back." | a walk of 2 cells past the platform | $82.1M | +$19.1M |
| "And a strongpoint, 10 cells from the command center. The insurers insist." | strongpoint | $76.1M | -$6.0M |
| "Regulations require a security station located within 500m of all public areas." | one station | $40.6M | **-$35.5M** |
| "We could open. Or make it scarier first. Your call." | opened | $40.6M | |
| (first bell) | IPO $40.6M against $355M: the board's best lever "worth $10.3M" | | |
| (bridge round, same line) | opened again; second bell $60.6M | sold | |

With a gallimimus demo (the first animal the lab lists) the same path ends at $37.4M
and $57.4M. The first-timer's own walk was longer and needed two stations, so it ended
at $7.8M; the mechanism is the same.

## What each number is

1. **A station takes $35.5M** = its $10M price + its $3M a year of upkeep (r33) times the
   multiple, 8.5 here (6 + the dilophosaurus's menace 5 x closeness 0.5, r34). The rule
   works as written: upkeep is capitalised at the multiple, as all profit is (r35). On the
   careful scripted park (thrill 45, value $381M) its one station is 10% of the value, as
   R67 wants. On the follower's park it is 87%, because the park has no profit for the
   upkeep to come out of: one exhibit earns $5M a year against $5.5M of base and pen
   upkeep before any station. **Wrong:** the advisor's order, which never asks for a
   second animal, so following it builds a one-exhibit park that the regulation then
   sinks; and the station's upkeep, which at $3M a year is too large against the parks
   a first-timer builds for R67's tenth.
2. **The value is below zero in the seed round and can go below zero later** because a
   loss is multiplied too: a park losing $5.5M a year at a multiple of 6 is "worth"
   -$33M plus its cash. Nothing says why. **Wrong** (R69): a loss-making park is worth
   its cash, not less.
3. **Placing a tyrannosaurus shows a large loss** ($-33.3M on the follower's park after
   the first miss; the first-timer saw "Value -$44.8M"): $28M of price and delivery, $2.8M
   a year of upkeep at the multiple, and the multiple itself, because rule 34 makes the
   most menacing animal the headline whether or not anyone sees it, so the closeness of a
   pen with no viewing point (0) replaces the dilophosaurus's 0.5. On the careful park at
   the bell the builder lane measured the same rule taking $171.8M for one unseen pen
   (asks/gameplay.md, 09:58Z). **Wrong:** the headline investors pay for is the most
   menacing animal guests see. The price and the upkeep are honest, and the screen should
   say "out of sight" beside them (R66).
4. **The IPO card's advice is worth $7M against a $350M gap** because every lever on the
   board card (r59) is a what-if on the moments the park already has: fear fit 1, every
   view at the fence, the best finale, no lulls, the headline at the fence, one more
   platform. A park with one exhibit has nothing for those to multiply. The rule works
   as written; **wrong for its purpose:** the one lever that closes a large gap, another
   animal, is not on the card, and the card names sums, not things.
5. **"We could open. Or make it scarier first. Your call."** is said whenever nothing is
   missing, at $7.8M as at $700M. **Wrong** (R67): the line has to name what closes the
   gap, and the game knows the gap.
6. **Days on which nothing happened** (finding 11): operations compute a breach roll per
   pen per day and the day's guests and takings, but say only "Day N done." The rules
   already know the day's guests, ticket and revenue (r31, r32), each pen's breach
   chance (r47) and which view guests crowd. **The screen fails to explain**: nothing in
   the rules is wrong; R68 is step 4.
7. **"Valued at $-4M ... The buyer takes the park"** (finding 18): the IPO valuation
   subtracts 10% per incident and half the price of each kill from a value that was
   already near zero, with no floor. **Wrong** (R69), as item 2.

## What changes (steps 2 to 5)

- The advisor asks for animals before the walk, names each one, and once the park can
  open names the thing worth the most toward the gate (an animal, a closer view, a
  feeding deck, a lighter fence), never "your call" while the park is short.
- The headline is the most menacing species a moment sees (the builder lane's ask).
- A loss is worth nothing, not less than nothing: valuation is profit x multiple only
  when profit is positive, plus cash; the IPO valuation is never below zero.
- Station upkeep is lowered until the regulation's stations take about a tenth of the
  follower's value, and the gate and the contain line are measured again.
- The board card gains the animal lever.

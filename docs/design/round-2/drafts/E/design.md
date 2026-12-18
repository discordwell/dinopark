# Design E: Front and back

Backwards from the night: a horror level needs a lit public face, a dark service side behind it, few refuges, one place for ammunition, and the hunters' homes between. The day's one mechanic makes the player build that, for day reasons.

Numbers are from `sim.mjs` unless marked guess. Prices, draws and goals are guesses the sim tuned; they are in its tables.

## 1. The game and the objective

You build a dinosaur park where every pen has a front for guests and a back for keepers, and the park is worth most when guests never see the back.

Aloud, at any moment: **"Get the park to $X before the days run out."** One bar.

## 2. The core mechanic: front and back

1. Grid 30 × 20. The site opens in strips: columns 0-11 (Seed, Series A), to 17 (Series B, Licence), to 23 (Pre-IPO), to 29 (IPO; columns 24-29 are the East Shore).
2. A pen is a square, side 3 to 5 by species, on open ground. No pen touches another pen, corners included.
3. Placing a pen or building lays its own way in: the cheapest route from the nearest path of its kind, priced in the hand. Pale path $0.2M a tile, lane $0.1M, $1M for a bridge or where the two cross (an underpass). No route: the ghost is red.
4. **Star 1, Seen:** a pale path tile touches the pen. That tile is its viewing spot.
5. **Star 2, Kept** (needs 1): a lane tile touching the pen is within 14 lane steps of a keeper yard.
6. **Star 3, Unspoilt** (needs 2): a viewing spot of the pen has no lane, keeper yard or security station within 2 tiles.
7. Pen value = draw × 0 / 40 / 70 / 100% by stars × 100 / 60 / 35% for the first, second, later pen of its species (the East Shore counts afresh) × 90% behind a moat × 110% within 4 tiles of the control room.
8. Park value is the sum. A round is won at the end of the first day with value at the goal and no regulation breached. Out of days: a bridge (two more days, $15M, the next round 20% smaller); a second miss moves on at half.
9. Each day a pen breaks out with chance danger × 4% × fence (wire 1, electric ½, moat ⅕), doubled if not Kept. The bill is $1M + $0.15M per step the team walks from the nearest station (the nearest armoury for a large predator), to $6M; over 15 steps the pen is shut that day. Then cash rises by 8% of value less upkeep. A park in breach takes no gate money.
10. A pen sells for half its animal's price; its paths stay.

A gate sign shows the pen's stars and one icon for what it lacks next. The hand shows the stars and value a part would have where it is.

## 3. Paths

Pale paths are for guests and brown lanes are for keepers, and both draw themselves when you place something, with the price in your hand. A pen wants a path on one side and a lane on another. Guests should not see lanes, so keep them two tiles from a viewing spot.

A drag tool arrives in Series B; the advisor never asks for it.

## 4. The first ten minutes

The bar always reads "Seed · Day 1 · $0M of $10M". Round starts are the advisor-only player's medians at 30 s a placement (guess); times between are guesses.

| Time | What happens | Words on screen |
|---|---|---|
| 0:00 | The island. Visitor center and lab stand, with a stub of path. Three animal cards. | "Pick an animal." |
| 0:15 | Pen in hand: its path draws to it; the hand shows "★ +$4M". Click. | "Guests can see Pebble. One star." |
| 0:45 | Two more pens. | "Two more." |
| 1:30 | The brightest button. Eight seconds of guests. | "Open the day" then "Day 1. 620 guests. +$1.2M." |
| 2:00 | Card: Series A. An empty bowl on every gate sign. | "Series A. $48M. New: keepers." then "They need feeding. Place a keeper yard." |
| 2:30 | Yard placed: lanes run to each back gate, bowls fill, second stars light. | "Two stars." |
| 3:00 | A pen held too far from a yard shows a red bowl. | "Too far to feed." |
| 4:15 | Card: Series B, the Meadow strip. A pen whose viewing spot is near a lane shows a crossed eye; the hand draws the two-tile square. | "Guests saw the feed truck. Hide the back." |
| 4:45 | First hunters in the palette. | The owner's line, alone: "Personally I recommend giving people what they expect! Velociraptors to scare the kids, then a diplodocus that'll eat from their hands. But you're the boss!" |
| 5:30 | A siren, on today's card. | "Spitter is out, pen 6." Today's buttons, each with its price. |
| 5:50 | A letter, stamped. Path tiles outside 500 m glow red; a station in hand shows its circle. | "Dinosaur Parks Act, s.4 and s.7." then "Paperwork. Cheapest way wins." |

## 5. How mechanics arrive

One park, opened a strip at a time, so each round starts on fresh ground (Zeus's episodes).

| Round | The one new thing | Goal |
|---|---|---|
| Seed | Pens and the path: Seen | $10M |
| Series A | Keeper yard and lanes: Kept | $36M |
| Series B | Guests' sight: Unspoilt; first hunters | $84M |
| Licence | Control room, stations | $104M |
| Pre-IPO | The tyrannosaur and its armoury | $158M |
| IPO | Assembly point, then the East Shore | $250M in 4 days |

Measured starts: Series A at minute 2.0, Series B at 4.2, the Licence at 5.8 (advisor-only); 3.0, 6.3 and 10.3 for the optimiser.

## 6. Regulation

Letters from the Dinosaur Parks Act. The Act measures in a straight line; the team goes on foot.

| The rule, as written | Cheap way to meet the letter | What it costs later |
|---|---|---|
| s.4 "A park open to the public is operated from a control room on the site." | Beside your best pen, for its 10%. | You wake there. The optimiser's control room is 168 m from its biggest animal (24 m in a tenth of parks); the careful player's 480 m. |
| s.7 "A manned security station within 500 m of every main path." | Fewest stations, behind the pens on a lane, so no pen loses its third star. | By day the team walks 12 steps to a breakout against 6 to 7, and the bill grows by the step. At night that refuge is down an unlit lane. |
| s.9 "A large predator is kept behind an electric fence or a moat." | Electric: half the price, no 10% cut. | Electric needs power. At night the optimiser has 7.4 hunter pens open; the careful player 1.0. |
| s.11 "Three heavy weapons per large predator, held in a certified armoury." | Certification is $8M a station and weapons $1M each, so one armoury. | By day only an armoury answers a large predator. At night rifles and rounds are only at armouries: one point, 384 m from where you wake. |
| s.14 "One emergency assembly point with a helicopter pad, no nearer than 500 m to the control room." | The plot with the shortest path. | It is the night's goal, wherever that was. |

The owner's examples are s.7 and s.11. The improvement: each cheap way has a small visible day price (the siren's bill), so the night's cost traces to a decision.

## 7. Day to night

| Builder decision | In the dark | How the optimiser hurt themselves |
|---|---|---|
| Pale path | The lit way: lamps, cat's eyes | Cheapest paths are spurs: each lit way ends at a pen |
| Lane | Unlit corridor between fences, past every back gate | Hidden for stars, it links the spurs: 40% of the walk is unlit |
| Keeper yard | The larder: fed hunters go back to it (not in the sim) | Fewest yards, among the hunters they feed |
| Pen and species | Landmark with its name; a hunter's home | Danger is worth most: 7.4 of 14 pens hold hunters |
| An emptied pen | A way from its viewing spot through to its back gate (the owner's "you have to get into a cage") | The quick way to the hidden station crosses a hunter's home |
| Fence | Who is out | Electric everywhere |
| Station | Refuge, save, flare; dark until its relay | Off the lit way: 216 m from the control room, the careful player's 72 m |
| Armoury | The only rifles and rounds | One |
| Control room | Where the claw comes in | 168 m from the headline |
| Assembly point | The goal | Wherever was cheapest |

**The generator** never scales damage or health; it moves errands and opens doors.

1. **Length.** Errands are relays at viewing spots and keeper yards. It adds the site that brings the shortest walk (control room, every errand, assembly point) nearest the middle of 1,500 to 2,100 m. Uncorrected, the three nearest errands give 576 to 744 m, 9 to 11 minutes. Corrected: 1,704 to 1,776 m, 21 to 22 minutes (at 1.5 m/s, guess), in the band in 99 to 100% of parks, passing 69 to 78% of pens against 39 to 41%. A park with the exit near gets errands at its far pens.
2. **Danger**, 1 to 5: one point each for hunters out (of 4), farthest point from a refuge (of 600 m), distance to an armoury (of 600 m), share unlit. Above 3.4 it opens dark refuges (lab, visitor center, yards), leaves a rifle at the first station, then leaves hunters fed. Below 2.6 it moves an errand to the keeper yard, lets the big one stalk from the first relay, then lets a second pack out. On the corrected walk the optimiser goes from 3.7 to 3.3 and the careful player from 2.7 to 2.8; 95 to 99% end in the band. Order is kept: care still helps, a little.

## 8. When the attack comes

1. Armed in the IPO round once the assembly point stands and the park has 6 pens and 40 path tiles.
2. It fires when the player next picks up a part after 3 + G more placements. G, 0 to 4: a station within 12 steps on foot of every path tile; two armouries; every hunter moated; every pen Kept.
3. On the IPO's last day it fires at the first part picked up; failing that, at the bell, as today.

Measured (advisor-only, optimiser, careful): mid-plan in 94%, 95% and 86% of games, at minute 15, 22 and 23, after 4, 3 and 6 placements.

Why it surprises: the bar says the IPO is days off and unfilled; every earlier danger was a card with buttons; it comes on the player's own click, not at a day's end; a fresh strip has just opened. The part in hand stays in the night as a staked plot.

Afterwards it is the morning after. Broken pens have no stars and mend by the same three needs. The dead are named at their stations. The IPO is still four days off. Nothing is unlocked; the player reads the Act differently.

**Testing, first job** (the owner's ask): a Test row on the title screen with three saved parks (the sim's `parks/advisor.json`, `money.json`, `careful.json` as the layouts) and "Start the attack now"; `?attack=now` and F9 do it in any game.

## 9. Attachment

Free, never a build action: each animal has a name on its gate sign, one click to change; each station's guard has a name and face (exists); a pen's rails take one of six paints. At night the name hangs over the animal, and the morning after lists who was lost where.

Later: hide colours by genetics research, period zones, decks and glass as a fourth star.

## 10. Kept, reworked, deleted

**Kept:** site, pens, species, fences, all art, the `spurTo` pathfinder, the hand, sirens, the advisor, the night and its opening.

**Reworked:** `rate.ts` and `moments.ts` into stars; `advice.ts`; `park.walk` into two tile sets; `generate.ts` to rules 1 and 2 of section 7, armoury-only rifles, empty pens as ways through; funding into six rounds with strips.

**Deleted:** stop order, loops, reveal, finale, lull, walk-back, the fear band, hungry neighbours, hidden defects, seat days, the drill, the strongpoint's harm rule; platforms, decks and glass as placed parts (a platform appears at each viewing spot).

**New art:** keeper yard (day and night), three sign icons (bowl, crossed eye, star), the stamped letter. `station.ammo` is the armoury; `service-road` the lane; `tunnel.keeper` the underpass.

**Agent-days (guess):** test parks and attack-now 0.5; rules 3; builder screen and hand 3; advisor and words 1; economy checks 1.5; generator 2.5; night 2; art 1. About 14.5, four days in parallel.

## 11. The simulation

`node sim.mjs`: 200 seeds, three scripted players, 5.6 s. Full output: `sim-output.txt`; maps: `parks/`. All 600 games reached the attack. Spreads are 10th / median / 90th. Errands are 3 (4 in a tenth of the optimiser's parks); breakouts 1.1 to 2.2 a game.

```
                                     advisor-only        money-only          careful
  attack came mid-plan               94%                 95%                 86%
minutes of play at the attack        13 / 15 / 19        20 / 22 / 27        20 / 23 / 29
park value at the attack, $M         195 / 221 / 246     222 / 277 / 310     185 / 205 / 224
rounds missed before the IPO round   0.51                0.68                2.19
build phases with no sensible move   16%                 18%                 43%
  because no pen fits anywhere       14%                 16%                 34%
games: a pen sold to fit a required building9%           31%                 14%
stations / armouries                 3.3 / 1.0           4.1 / 1.0           4.6 / 1.9
hunter pens / of them out            5.6 / 5.6           7.4 / 7.4           3.3 / 1.0
control room to nearest station, m   48 / 288 / 408      96 / 216 / 384      24 / 72 / 288
control room to nearest armoury, m   216 / 360 / 504     168 / 384 / 672     24 / 336 / 528
walk, m: before                      336 / 576 / 984     480 / 744 / 1008    528 / 696 / 1056
walk, m: after                       1560 / 1704 / 1872  1560 / 1704 / 1848  1632 / 1776 / 1920
danger: long walk, before levers     3.2 / 3.7 / 4.2     3.2 / 3.7 / 4.2     2.2 / 2.7 / 3.3
danger 1 to 5: after                 3.0 / 3.2 / 3.4     3.1 / 3.3 / 3.4     2.6 / 2.8 / 3.2
```

Minutes rest on guessed seconds (30 or 40 a placement, 20 a day); the counts are measured. With every goal raised 10% (`GOALS=1.1`) the advisor-only player misses 3.69 rounds, not 0.51; lowered 10%, 0.18.

## 12. What is most likely wrong

1. **The goals sit on a cliff.** Land, not money, caps value: in 14 to 34% of build phases no pen fitted, and 10% on the goals separates easy from hopeless. The scripted players cannot reroute a lane to win a star back; people can, but that is untested.
2. **Caution is over-punished by day.** The careful player missed 2.2 rounds a game.
3. **The third star may be luck.** All three players end with 59 to 63% of pens at three stars: hiding the back did not separate the optimiser from the advisor's follower.
4. **The armoury foot-shot measured weak.** The nearest armoury is about as far from the control room for all three (336 to 384 m): a second armoury was not nearer the start. Stations did separate (72 m against 216 and 288).
5. **Two colours of path may still confuse,** and 61 to 77 lane tiles may read as spaghetti. Auto-laying hides the task but also the fitting.
6. **Day breakouts are rare** (1 to 2 a game), so the visible day price of a hidden station may never be seen.
7. **The night is measured as distances only.** No animal moves in the sim; 1.5 m/s and the danger weights are guesses.
8. **Firing on a pick-up** may read as a crash; 6 to 15% of games still reach the bell.

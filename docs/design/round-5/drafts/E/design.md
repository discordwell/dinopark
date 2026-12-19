# The island, seat E: subtraction

Round 5, 2026-12-19. Seat E's brief was to start from subtraction. The owner on the first builder:
"it does just feel like a pile of stuff", and "There's way too much text." This design keeps
every item of his island passage in some form and gives most of them no rule of their own.
`sim.mjs` in this folder plays it (`node sim.mjs`). Numbers carry a label: **measured** (the
research's parks and strangers), **research** (round-5 research/known.md), or **guess**.

## 1. The idea

Every plot of the island is one herd and one switch: the player buys cheap land far from town,
puts plant-eaters on it first, picks who comes (locked down, vehicle tours, free to roam, free
to hunt), and holds the raptors with one keep number, until the Ice Age plot calls the night onto
the island's west tip.

## 2. His list, cut to size

| His item | What it is here | Kind |
|---|---|---|
| "resorts", "hospitality facilities" | A plot set to anything but Locked down builds its resort by itself ($6M) | picture and a price |
| "an airstrip" | One, given, at the west tip. At night it is the way out | picture |
| "dino safari" | Vehicle tours: pays for every raptor the jeeps see | rule |
| "huntable zones" | Free to hunt: hunters take what is over the keep, as trophies | rule |
| "serve dinosaur in your restaurants" | The kitchen serves what is over the keep on a tours or roam plot | part of the keep rule; one line |
| "a small zoo that's themed to go with the area" | Waits | none |
| tame and ride (his "The guard who saves you") | The big ones in a Free to roam plot wear saddles and pay for rides | picture and a price; one line |
| "a big game hunter dude" with a quest | Comes in month 4 if no plot has offered tours; three heads | rule; his line and two more |
| breeding, the crash, "seed the prey animals first" | The herd | rule; four lines |
| "introduce certain plants" | One Plant button on a plot: $3M, feeds ten more | rule; one line |
| the town, buying people out, the cheevo | Prices by houses; the town's own plots cost $92M each | rule (a price) |
| "can toggle individual dinos on/off" | In a Free to hunt plot, each big animal's tag turns hunting of it on or off | picture and one click |
| "a grid system", "a few different types of terrain" | 22 plots for sale on an 8 by 4 grid; grass, forest, scrub | rule |

**Left out, and what it cost.** The small themed zoo waits: the zoo's pens, paths and towers are
not used again, and the island earns only from herds. Rivals as text and egg prices that rise by
the calendar are gone: nothing on screen changes. The Act keeps one section of five: the
tyrannosaur's fence rule, armouries and the staff shelter leave the game. The sign shows two
counts where 06 had three: plants are the ground's colour. Plant species become one button. The
big ones do not breed: only gallimimus and raptors make herds. The plot's switch lays its resort,
so the island has no layout puzzle; only security stations are placed by hand (section 11).

## 3. The island's first hour

**On screen at arrival.** The island from above, bright. The plane on the airstrip at the west
tip, and beside it the zoo's animals in crates: gallimimus, the big ones, the raptors. Faint plot
lines over wild grass, dark forest and pale scrub. The town far to the east, houses thickening
toward it. The control room at the tip's east edge, as the zoo's. Top line, as the zoo's:
"The investors want $14M a month by month 4. This month $0M of $14M." Cash, the month, the
threat meter as it always read.

The assistant says his line as he wrote it (39 words, **his**): "now that you have a remote
space, you can expand to the dinosaur megazoo of your dreams--unfortuantely, it simply isn't
going to draw in the same crowd. So you're going to need to go upscale. And that means...
resorts."

**The first hand action.** The pointer over a plot shows "$2M · Grass". A click buys it.

**Then one new thing at a time** (minutes from landing are the simulated first-timer's, seed 1;
italic names are section 4's lines):

1. Minute 0. Buys the plot by the airstrip. *plot1.* Drags the gallimimus crate on, then the big
   ones. *roam.* Turns the plot's switch to Free to roam: the resort appears, saddles on the big
   ones. The month runs (about 12 s): $6.5M taken.
2. Minute 7. Buys the next plot for the raptors, gallimimus on it. *more* follows when cash
   allows a third.
3. Minute 9. A month later, drags the raptors on. *safari.* Turns it to Vehicle tours. At the
   month's end the sign's gallimimus arrow turns red. *keep.* The player sets the keep number.
4. Minutes 12 to 32 (months 4 to 8). Ask 1 was met in month 3 ($17.6M). The Ministry's ask
   opens with *act*; the player places a security station. A red arrow under a set keep brings
   *lower*. A full herd brings *plant*. The first forest plot brings *forest*.
5. Minute 38 (month 11). The underwriters' ask opens, and with it *ice*. The player marks out
   parts. One click is the cut: minute 56 on seed 1, two months after the median first-timer's,
   because ask 2 took the bridge.

**Who asks what number by when** (all **guess**, tuned in section 19):

| Ask | Party | Number | Opens | What comes with it |
|---|---|---|---|---|
| 1 | The investors | $14M a month | month 1, four months | nothing new |
| 2 | The Ministry | $30M a month | when ask 1 closes | the Act's one section (R12) |
| 3 | The underwriters | $45M a month | when ask 2 closes | the Ice Age plot (R11) |

A miss gives the zoo's bridge: two more months and a $10M loan, and the next ask opens later.

## 4. Every line the assistant says

Each is said once, at the moment named, in a chat line the player can ignore. The longest new line
is 21 words, his own; his tower line (about 60) stays the ceiling.

| Id | Moment | Line | Words |
|---|---|---|---|
| plot1 | the first plot bought | "This one's ours. Plant-eaters first: raptors need something to eat." | 10 |
| roam | the zoo's big ones placed | "Folks would pay to ride the big ones. Let them roam; raptors get their own plot." | 16 |
| more | cash covers a plot and $10M | "We can afford more land. It's cheap out here; nearer town, people live on it." | 15 |
| safari | the first raptors placed | "Rich folks pay most to watch raptors from a jeep." | 10 |
| keep | a plot with raptors and no keep shows a red arrow | "Those raptors eat faster than the gallimimus breed. Set a keep number and the kitchen serves the extras." | 18 |
| lower | red again on a plot with a keep, under half its food | "Still red. Lower the keep until the gallimimus catch up." | 10 |
| forest | the first forest plot bought | "Trees hide the herd from the jeeps. Hunters like it that way, though." | 13 |
| scrub | the first scrub plot bought | "Not much grows here. Lock it, let them breed, and sell the extras to other parks." | 16 |
| town | the first plot next to the town bought | "Town folk will walk in to see plant-eaters. They won't have raptors next door." | 14 |
| plant | a herd fills its plot's food | "They've eaten this one bare. Planting costs $3M and feeds ten more." | 12 |
| crash | a plot's raptors all starve | "We lost the raptors out there: they ran out of plant-eaters and starved." | 13 |
| loss | a month's upkeep over its takings | "We're paying more than we take. A locked plot costs nothing to run." | 13 |
| act | ask 2 opens | "New rule with the lease: every guest within 500 m of a security station." | 14 |
| bridge | an ask missed | the zoo's bridge line, as built (the simulation counts 13 words) | - |
| hunter | month 4, no plot ever on tours | "man, I sure would pay a lot of money to mount one of these big ol' T-Rex heads on my lodge." (**his**) | 21 |
| quest2 | his first head paid | "That raptor was a warm-up. Got anything with horns?" | 9 |
| quest3 | his second head paid | "Now the big one. Find me a T-Rex and name your price." | 12 |
| ice | ask 3 opens | "The Ice Age. Mammoths land in six months. Mark out their ground." | 12 |

## 5. Rules

- R1 (**guess**) The island is drawn once (section 6). A plot is 10 by 10 cells (240 m).
- R2 (**guess**) Ground sets three numbers: food (plant-eaters its plants feed), cover (plant-eaters
  raptors cannot reach), sight (share of raptors a jeep sees). Grass 34, 0, 1. Forest 26, 8, 0.5.
  Scrub 14, 3, 0.6. Grass and forest gain 6 food a column east of the tip.
- R3 (**guess**, the shape from **research**) The month: plant-eaters born = 0.6 × P × (1 − P/food),
  rounded down; each big animal takes 4 food; raptors eat one plant-eater for two raptors, out of
  those not in cover; a fed pack grows by half, rounded down; an unfed raptor dies.
- R4 (**research**) The keep number. What is over it is taken at the month's end. The sign
  suggests three quarters of the most the plot feeds, 0.6 × food / 4 ÷ 0.5 (a cap at the full
  most sits on a knife edge; at three quarters the herd climbs back from a knock, known.md).
  Hunt and locked plots start with the suggestion set; tours and roam plots start with none.
- R5 (**guess**) Any setting but Locked down builds the plot's resort, $6M once. Upkeep a month:
  tours $2M, hunt $1.2M, roam $0.5M, locked 0.
- R6 (**guess**) Pay a month. Vehicle tours: $0.9M a raptor seen, at most 12, times sight; $2M a
  T. rex. Free to roam: $0.25M a plant-eater (at most 40) times nearness to town (1 next to it,
  0.6, 0.35, 0.2 far), plus $1.5M a ride on each big one, less a tenth for each meat-eater. Free
  to hunt: up to 8 trophies, a raptor $2M, a plant-eater $0.5M. What is over the keep and not a
  trophy: the kitchen ($0.3M a raptor, $0.1M a plant-eater), or on a locked plot a sale to other
  parks ($1M, $0.2M).
- R7 (**measured** prices, numbers.json) Eggs: gallimimus $0.4M, raptor $3M, triceratops $10M,
  T. rex $30M. The "+" for raptors takes the zoo's crate first, then spares from the fullest pack
  that stays at its keep, then eggs.
- R8 (**guess**) The asks of section 3, a month's takings counted. The zoo's bridge on a miss.
- R9 (**guess**) No raptors on a plot next to the town.
- R10 (**his**, numbers **guess**) The hunter, section 10.
- R11 (**04**, the island's facts **guess**) The Ice Age opens with ask 3 on one plot east of the
  tip. Parts at $0.5M. The click that would stake part N is the cut; N = 3 plus one for each plot
  holding a pack of 2 or more at a keep, at most 4 more. The screen never shows N.
- R12 (**04**'s section 7, his "minimum amount of spend and disruption") From ask 2, a plot open to
  guests counts nothing toward the ask unless a security station ($8M) stands within 500 m of all
  of it, straight on the plan. The money still comes, as 04's gate did.

## 6. Land

```
           airstrip  0  1  2 | 3  4  5  6  7      columns, west to east
   row 0             .  .  . | F  F  S  G  G      G grass, F forest, S scrub
   row 1         >>  G  G  G | G  S  G  T  T      T the town (4 plots)
   row 2         >>  G  F  G [] F  G  F  T  T     [] the control room, the night's door
   row 3             .  .  . | S  F  G  S  F
   price $M          2  2  2   5  8 14 23 23      ($2M and $3M a house: 0 0 0 1 2 4 7 7; the town 30)
```

The tip (columns 0 to 2, rows 1 and 2) is six plots, 720 by 480 m: exactly today's 30 by 20 site.
It is the cheapest land, his "you basically start 3/4 of the way across the island", and poorer
(grass 34 food against 52 in column 5). Buying out a town plot costs $92M and earns the cheevo.

## 7. A plot

A plot must have plant-eaters before raptors, and a switch. It has one sign: the plant-eater
count and the raptor count, each with an arrow (green when more were born than eaten, red when
fewer), and the keep number with − and +, its suggestion marked. The ground greens when planted
and browns when eaten bare. The four settings are his four words on the switch: Locked down,
Vehicle tours, Free to roam, Free to hunt. Each pays most somewhere (section 19: of the 22 plots
for sale, locked pays most on 1, tours on 6, roam on 9, hunt on 6). The toggle for single animals
is the big animal's tag in a Free to hunt plot. The resort is the building the switch lays. Before
the click the switch shows each setting's pay for next month, as the zoo's hand shows guests. The
small themed zoo waits for the step after this design (section 18).

## 8. The herd

Three numbers a plot: food and cover from the ground, the keep from the player. One month on a tip
grass plot (food 34, cover 0), 26 gallimimus and 9 raptors, keep 7, by hand: born = 0.6 × 26 ×
(1 − 26/34) = 3.67, so 3. The raptors eat ⌈9 / 2⌉ = 5. Gallimimus 26 + 3 − 5 = 24. All 9 are fed
and grow by 4 to 13; the keep takes 6 to the kitchen ($1.8M). The sign: gallimimus red, raptors
7. The simulation's tip plot then holds 24/7 for twenty months.

**Prey first** works: 17 gallimimus, the zoo's 6 raptors a month later, keep set at the first red
arrow, raptors 7/7/7 at months 6, 12 and 24. **Raptors first** (the zoo's 6 on 2 gallimimus) are
gone by month 3. **Left alone** the pack climbs to 42 in month 7 and is a quarter of that by month
9, none by month 11: grass has no cover, so nothing is left to start again. **Holding** is reading
the sign: red with a keep set means lower it (the *lower* line), back over half the food means
raise it. Forest's cover keeps 8 gallimimus out of reach, so a forest pack falls to a floor
instead of to nothing. **Plants**: the Plant button adds 10 food once. **Hunts, the restaurant and
sales** are three ways of taking what is over the keep (R6); none of them is a separate control.

## 9. Money and the objective

The number asked is a month's takings, in the unit the player spends. The island starts with the
zoo's cash and the grant round 4 would have paid (**measured**: $54.7M median, $32M to $69M). Far
land bootstraps: every scripted first plot cost $2M or $5M, and the follower met ask 1 in time on
$2M land on all 20 seeds (the careful player 19, the first-timer and "no safari" 14). The optimiser
buys dearer, richer land first and meets ask 1 as well. Tours pay most for every player who
offers them (48 to 67% of takings, the neglecter's 100% aside); roam brings 20 to 25%, hunting 4
to 25%. "No safari" takes 62% from hunting, about half the follower's takings, and a full tip.

## 10. The hunter's quest

**When**: at month 4, if no plot has ever been on Vehicle tours. **What**: his line, then "a raptor
from a Free to hunt plot" ($5M), "anything with horns" (a triceratops, $15M, the egg is $10M), "a
T-Rex" ($60M, the egg is $30M). Each head is taken from a hunt plot by him, paid once. **How it
grows**: each step costs the player more to stock and pays more. **The safari player** never meets
him: none of the follower's, careful player's or neglecter's 60 islands saw him; one optimiser of
20 did, and 6 first-timers of 20. The player who never offers tours
had 2 heads paid by the cut (2 to 3).

## 11. Where the first half's later parts land

- **The Act**: one section, R12. Its straight line on the plan stays the cheat 04 built on: a
  station at a plot's middle covers that plot and the four beside it on the plan, and at night its
  rounds are walked to. Every scripted player placed 3 on the tip (median). Sections 4 (the
  control room is given), 9, 11 and 14 are deleted.
- **The Ice Age** opens with ask 3, so a player who missed an ask meets it later. **The cut** is
  the click that would stake part N, N hidden (R11). In 120 scripted islands the cut fell between
  months 9 and 16, always by a part.
- **The morning after** and **going on** are as built. Going on returns to the island in the
  month after the cut, with whatever the night left.

## 12. The night: what each built thing is in the dark

The night is played on the tip: the control room's plot and its neighbours to the airstrip
(06 decision 8, made exact). The walk is 1,800 m from the door to the plane.

| Built by day | In the dark |
|---|---|
| A Vehicle tours plot | Its raptors wait along the jeep track, the lit way through the herd |
| A Free to roam plot | Lit paths; the big ones stand on the way, stunned, never killed |
| A Free to hunt plot | Its raptors wait by the hunters' trails; its resort keeps a rack |
| A Locked down plot | Its raptors stay spread over their plot, off the way |
| The keep number | The count at the cut, whatever it came to |
| A security station | A rack of up to 12 rounds, and its men |
| The control room | The door, and the rifle with 6 rounds |
| The airstrip | The way out |
| The Ice Age plot, plots east of the tip | Dark, not played |
| The threat meter | Reads as it always did |

## 13. The floor

The night adds nothing (06 decision 9). The floor is the day's: the tip is the cheapest land and
by the airstrip, the zoo's raptors arrive in crates, and a crash brings the line and a restock.
Every scripted island but one of the neglecter's held all six tip plots at the cut. The thinnest
tip held 18 raptors (a first-timer), the most 88 (the neglecter).

## 14. How it is taught

In the order of section 3, each thing at the moment it first matters, by the lines of section 4.
Nothing is read before play goes on. The screen's words: plot, the four settings, resort, keep,
Plant, security station, Ice Age, part. **Coined words**: one, "keep number", said by the *keep*
line before the player needs it. Every other word is plain or the zoo's.

## 15. Kept, reworked, deleted; new art

- Kept: the zoo (rounds 1 to 3), the move and his lines, the objective line, the bridge, the Ice
  Age and hidden N, the night of 05 on a 30 by 20 piece, the threat meter, security stations, the
  control room, species and egg prices, size tags Large and Colossal.
- Reworked: 06's zone is a plot of 10 by 10 cells; the Act is one section; N's "security done
  well" is held packs; the advisor's lines are the island's.
- Deleted: rounds 4 to 6 (the island replaces them); the Act's other sections and armouries;
  towers and scenes on the island (the zoo keeps them); rivals; calendar egg prices; the third
  count on the sign; plant species; placing resorts; breeding of the big ones.

New art: wild land in three grounds and its planted and bare looks; plot lines and a bought
plot's posts; the town and houses; the airstrip and plane; crates; the jeep and track; the
resort, one look per setting; hunters' trails and hide; saddles and riders on the big ones; the
plot sign (two counts, arrows, keep with − and +); the kitchen's sign; a sale truck; the hunter;
the Ice Age plot's markers.

## 16. 06's decisions marked mine

1. The zoo is 04's first three rounds. Kept.
2. The threat meter stays all game. Kept, as a picture.
3. Two towers sharing one animal lose nothing. Kept in the zoo; the island has no towers.
4. The move comes at the lease with the zoo's money and animals. Kept: the crates are the first
   things on screen.
5. The island's number is resort beds filled a month. **Overturned**: the number is a month's
   takings, because every setting counts toward it then (a locked plot's sales and the kitchen
   fill no beds), and the player reads one unit instead of two.
6. The Act becomes the lease's conditions per zone. **Overturned in part**: one section, the
   station's, because the others add buildings without adding a choice on a plot.
7. The attack is at the click that allocates the Ice Age zone. Kept: the click that stakes part N.
8. The night is the control room's zone and its neighbours, ending at the airstrip. Kept: the tip.
9. The night adds nothing. Kept.
10. Tame-and-ride is a use of free to roam. Kept, with a price.
11. Rivals are text; egg prices rise by the calendar. **Overturned**: both deleted, because text no
    rule reads is the pile he named.

06's guesses as changed: the island is 8 by 4 (06: 8 by 6); a plot is a sixth of the first site
(06: the whole site), so the night's piece is six plots; a first-timer's month takes about 3
minutes (06: one); one airstrip, as 06; two counts on the sign (06: three).

## 17. Decisions that are mine, for the owner

The plot's size and the tip as the night's piece. Food rising toward town. The keep number as the
only herd control, and its three-quarter suggestion. Hunt and locked plots holding their keep by
themselves. Resorts laid by the switch. The asks in money, their parties and sizes. The bridge
delaying the Ice Age. One Act section. The hunter's prices and his month. No raptors beside the
town. The small zoo waiting. Big ones not breeding. "DinoTopia" stays his decision.

## 18. Build order

Each step ends in a check that can fail and in a playable game. The six live rounds stay until
step 6.

1. The herd on a plot, headless. Check: the game's month reproduces section 8's three rows to the
   head. Game: unchanged.
2. The island, its prices, buying and stocking plots, the sign and the keep, behind a dev door.
   Check: a stranger with no instructions buys a plot, stocks it and changes its setting (section
   20); fail if they ask how. Game: unchanged.
3. The four settings, resorts, pay, the asks and the bridge. Check: the game's scripted players
   meet the asks within 10 points of section 19. Game: unchanged.
4. The lines and the hunter. Check: words.md's failing list does not grow; a stranger's first
   hour matches section 3 within a line. Game: unchanged.
5. R12's stations, the Ice Age plot and the cut, the night on the tip through the band. Check: the
   game's night on six scripted islands lands within 05's men and lost nights. Game: unchanged.
6. The switch. The move lands on the island and rounds 4 to 6 retire. Check: a first-timer plays
   zoo, move, island and night in one sitting. Before it, after round 3 the player meets The
   licence (round 4); after it, the move and the island's first plot.

## 19. The simulation

Six players on seeds 1 to 20, each from its seed's zoo as the research left it: the follower does
what each line says; the optimiser buys the plot that pays back soonest and holds every pack at the
suggestion; the careful player keeps a $15M reserve, plants first and holds a keep one under; the
neglecter stocks 20 plant-eaters and raptors, opens tours and never keeps; "no safari" is the
follower who never offers tours; the first-timer is the follower made late from research/day.md
(raptors first 30%, a month slow to act 30%, a keep line missed 25%, buys every other month,
never plants 50%). The night is ../../research/night/proxy.mjs on the tip.

```
what                                                       follower   optimiser   careful    neglecter  no safari  first-timer  target
HERD plots kept 4+ months: within 2 of the keep            100%       100%        100%       -          100%       95%          90% or more
HERD plots that had raptors, none at the cut               0%         0%          0%         19%        0%         3%           neglecter most
LAND plots bought by m4 at $5M or less                     100%       74%         100%       100%       100%       100%         80% or more
MONEY ask 1 / ask 2 met in 4 + in the bridge               100+0/100+0 100+0/100+0 95+5/0+5  100+0/45+40 70+30/40+0 70+20/45+45
MONEY share tours/hunt/roam/locked %                       67/11/20/2 54/22/23/2  66/4/25/5  100/0/0/0  0/62/29/9  48/25/25/2   tours most
CUT raptors on the tip                                     32         50          30         52         33         30           20 or more
NIGHT packs in reach; longest gap m                        18; 359    25; 82      16; 372    26; 373    15; 356    17; 361      packs 10-17
NIGHT first-timer men; lost of 100                         0.80; 2    1.26; 5     0.69; 2    1.33; 5    0.64; 1    0.74; 2      1 to 2; 20 or fewer
NIGHT skilled men; lost of 100                             0.02; 0    0.03; 0     0.02; 0    0.03; 0    0.01; 0    0.02; 0      0 to 1; 5 or fewer
NIGHT rounds placed of 1.6 a raptor                        51 of 51   54 of 77    48 of 48   42 of 80   53 of 53   48 of 48     6 at door, 12 in rifle
TIME first-timer: zoo 24 + move 5 + island 53 = 82 min; 3.2 min a month; slowest month 9.9 min (the Ice Age's first)
```

(Medians; the full table, with ranges, is what `node sim.mjs` prints.) Herd counts month by month
on a tip grass plot, gallimimus/raptors:

```
prey first, keep at red   17/0 22/0 26/6 26/9 24/7 24/7 24/7 ... 24/7 (to month 24)
raptors first (6 on 2)    2/6 1/6 0/3 0/0
left alone                17/0 22/0 26/6 26/9 24/13 21/19 15/28 6/42 2/18 1/6 0/3 0/0
```

A first-timer's island, seed 1 (minutes from the start of the zoo): month 1 at 34 to 41 (buy,
stock, set; *plot1*, *roam*), 2 at 41 to 43, 3 at 43 to 46 (*safari*, *keep*), 5 at 48 to 57
(station, keep, plant; *act*, *lower*), 8 at 64 to 66 (*bridge*), 11 at 72 to 80 (*ice*, parts),
the cut at minute 90. The game sags in months 9 to 11 for most first-timers: three months that
bring no new line (7 minutes), the player repeating buy, stock, set. No month had the player idle
for more than two in a row.

**What the simulation made me change.** (v1) Random ground per seed gave a first-timer a forest
first plot set to hunt with no keep and $0 for 18 months: the island is drawn once, the tip all
grass but one forest. A hunt plot holds its keep by itself. Tours see at most 12, because the
neglecter's boom paid more than care. (v2) Every ask was met by everyone and the neglecter matched
the careful player: food rises toward town, grass has no cover, and the keep's suggestion went from
the full most (which slid off its knife edge) to three quarters. (v3) The optimiser went roam-only
beside the town with no raptors: R9. (v4) The follower met the hunter because a plot was stocked a
month after it was bought: a plot is stocked the month it is bought, and *roam* sends the player
to buy the raptors' plot. Lone raptors never bred: the "+" tops a pack up to four. A red arrow
under a set keep got its own line. A version of R12 that took the money from uncovered plots
bankrupted the optimiser: it counts toward the ask only, as 04's did. The hunters' resort keeps a
rack, because three stations held 42 rounds against 51 asked.

**What cannot be shown, and why.** First-timer men reach 1 to 2 on two players of six (the
optimiser and the neglecter); the proxy's line reaches 1 man only near 22 packs in reach, and
need.md says men are gameplay's tuning, so I did not overfill the tip to meet it. Packs in reach
run one over need.md's 10 to 17 for the follower and well over for the optimiser (25) and the
neglecter (26): past anything the game has played. The longest quiet stretch, about 360 m, is the
roam plot of big ones by the airstrip; the proxy counts large animals as nothing. The optimiser
and the neglecter own more raptors than four racks of 12 take: 54 of 77 and 42 of 80 rounds are
placed, which the men estimate does not see. The first-timer's 82 minutes is over my guessed 75;
the month the Ice Age opens runs 9.9 minutes against a zoo build day's 6. Careful misses ask 2.

## 20. The plot, frame by frame

| Frame | On screen | Words read | Where it could go wrong |
|---|---|---|---|
| 1 | The island; the pointer over the tip plot by the plane | "$2M · Grass" (3) | Picks a plot far east: the price stops most |
| 2 | Click: posts round the plot, cash −$2M | *plot1* (10) | Drags raptors first: *keep* and, if late, *crash* teach it |
| 3 | The crates glow; drag gallimimus on: the sign reads "Gallimimus 17" | sign (2) | Cannot find the crates: they sit by the plane, lit |
| 4 | Drag the big ones on; saddles appear | *roam* (16) | Puts raptors here too: the roam pay falls a tenth each |
| 5 | Click the plot: its switch, four settings with their monthly pay beside each | 4 names, 4 prices (12) | Chooses tours here: pays little, *loss* follows |
| 6 | Free to roam: the resort rises, cash −$6M | "Resort $6M" (2) | None |
| 7 | The month runs; arrows on the sign; "$6.5M" floats up | 2 counts (4) | Misreads the arrows: *keep* says what red means |
| 8 | Second plot, gallimimus, then raptors a month on | *safari* (10) | Raptors the same month: a red arrow sooner |
| 9 | Red arrow: the keep's − and + light, the suggestion marked | *keep* (18), "Keep 7" (2) | Sets it to the top: *lower* comes when red returns |

A stranger allocates, stocks and changes a setting with 79 words read, 3 of them before the
first click.

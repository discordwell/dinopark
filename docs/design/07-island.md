# 07: the island, by day and by night

Design round 5's result, 2026-12-19. It designs the island and the night played over it, from the owner's "Zoo, then
island" and "Corrections to 06, and the animals' minds" (`docs/owner-notes.md`). It does not replace 06; section 17
says where it departs from 06, decision by decision. The round is in `docs/design/round-5/`: five drafts, five
judges, `synthesis/sim.mjs`, which plays these rules (`node sim.mjs` from that folder, under a second), a prototype
of one zone, two reviews and two strangers who played the prototype.

The base is draft A (06 with numbers). It was never ranked below third by the five judges. Grafted into it: E's
landing and switch; attention in seconds (B, D, E); the leader's zone as a repair no route skips (B); repairs in
distinct zones, the top zone of each setting first and none where the player wakes (A, D); C's wound that turns the
pack and its held zones; D's town and its rating card; B's breakout bill that falls through the band; C's heads on
the sign; E's keep buttons on the sign. Section 23 says where the judges disagreed and what this document chose.

**Answered, 2026-12-19.** Two reviewers (words, engineer) and two strangers on the prototype found faults. This
version answers them: the keep's rule and its number, the red head's moment, a crash counted only when a pack starves,
"hunters" for people only, one building called a resort, one new thing at a time in the first hour, prices on every
button, the settings' money said honestly, the rating's band said to be an input, the two fights called undecided,
05's pull kept, a night for a bare island, the airstrip overrun, the Act placed where the game has it, and a build
order that keeps the test parks and the morning. Section 24 lists each finding and its answer.

**Labels.** (sim) is measured by `round-5/synthesis/sim.mjs` on seeds 1 to 20 for six scripted players: the
follower, the optimiser, the careful player, a player who neglects the herds, a first-timer, and a player who never
runs a safari. Ranges are the spread of the six players' medians unless marked. (research) is a file in
`round-5/research/`. (built) is the game as built, read from `numbers.json` or the code named. (guess) is a guess. A
draft's letter in brackets, as [A], marks a number kept from that draft, whose own label stands behind it. **His**
marks the owner's words, quoted exactly with his spelling.

## 1. The idea in one sentence

Buy wild land zone by zone, cheapest far from town, and breed herds guests pay to see; at night, mend the airstrip in
the zones you tended.

## 2. The island's first hour, for a first-timer

The first-timer lands at minute 28: the zoo's three rounds took 24 (research: day.md section 6, stranger N) and the
move 4.2 (sim). The rows follow seed 2 of the sim's first-timer (sim section 3), who moved at month 7 of the clock and
reached the cut at minute 74.1, island minute 45.9. It does what the last line said, misses "prey first" on odd seeds,
builds security only to 3, and reads the sign only after a crash it saw (research: day.md section 6). Island minutes
are the sim's timeline less 28.2. Months count from the landing; the top bar shows them so.

One new thing at a time: a line due while another is up waits for it, and a line leaves at the month's end or on a
click. No line repeats a letter; the letter is on the top bar.

| Island min | Month | On screen, and what the hand does | The assistant's line | Words |
|---|---|---|---|---|
| 0 | 0 | The island in the game's fixed dimetric view, zoomed out (built: `iso.test.ts`, R38), bright: 8 by 6 squares of wild land, the town's roofs at the east edge. In the west one square has a solid edge: the airstrip runs along it, the control room at its near end and a resort beside it, and the zoo's crates sit by the plane, each with its zoo name. Top bar: money, "Month 0", the threat meter, and the letter: "Island council: 0 of 30 guests in beds a month by month 4" (13 words). | **His:** "now that you have a remote space, you can expand to the dinosaur megazoo of your dreams--unfortuantely, it simply isn't going to draw in the same crowd. So you're going to need to go upscale. And that means... resorts." | 39 |
| 0.3 | 0 | The first thing the hand does: it picks up a crate and drops it on the solid square. The crate opens into a pen with the animal's name. | "This one's ours. Drop the crates here." | 7 |
| 3.9 | 2 | Beds fill: 6, then 34 by month 2. Met. The top bar shows the next letter: "Tourist Board: 34 of 100 guests in beds a month by month 12" (13). | none: the letter says it | |
| 5.3 | 3 | The first hover on wild land: "Grass $4M" (2). One click takes it; its edge turns solid and $4M goes. Beside it, never over another zone, the switch: Locked lit, and Tours, Roam and Hunt each with its price now and its pay a month. The zone is empty, so every pay reads "+$0M a month". | "Each square's a zone. Far from town it's dirt cheap." | 10 |
| 5.5 | 3 | Hovering Tours shows "Builds a track" (3); the first zone's resort is next door, so no resort is raised. The hand picks it: "−$4M" rises from the zone with the coin sound, and the track is laid. | none: the price was on the button | |
| 8.7 | 4 | The animal bar: "Gallimimus 12 $12M" (3). Dropped on the zone, they scatter. The sign rises at the zone's corner: twelve small heads and an arrow up. The switch's Tours pay turns to "+$4M a month". | "Prey first! A dozen gallimimus on grass'll double in a few months. Then raptors." | 14 |
| 10.5 | 5 | The month ends with animals loose. A chip beside the sign: "Security 2". The build bar lights each piece with its price and what it would add now: "Station +3 $8M", "Fence +2 $4M", "Guest shelter +1 $3M", "Guest escape +1 $6M". | "Every zone gets a security rating, 0 to 10. People are most comfortable between 3 and 7." (from his words) | 17 |
| 11 | 5 | Beds full: the build bar lights the resort. The hand builds a second resort and a station; the chip reads 5. | "Beds are full! A resort sleeps 40 more." | 8 |
| 12 to 16 | 6 to 8 | Prey at 38: six raptors from the bar. As they land the chip drops to 3. | none: the chip and the sign show it | |
| 16.4 | 8 | A raptor head on the sign turns red. Beside the raptor heads: "Keep off − +", the suggestion marked (2). The first-timer leaves it off. | "Red raptors eat faster than the gallimimus breed. Set a keep and I'll sell any above it." | 17 |
| 18.4 | 10 | A second zone, with triceratops, set to Roam. The build bar lights the stable. | "A stable lets guests ride the big ones, four or more." | 11 |
| 20.9 | 11 | 117 of 100: met. The top bar: "The investors: 117 of 200 guests in beds a month by month 20" (13). The stable is built. | "Guests on the drive all ask for a T. rex." | 10 |
| 23.4 | 12 | Hovering Hunt shows its pay and the guests it would bring; the hand sets one of its zones to Hunt. The keep, still off there, is set. | "Hunters pay to shoot raptors down to your keep, and they sleep in your beds." | 15 |
| 29.2 | 13 | A T. rex from the bar, penned (the investors asked). In the safari zone half the raptors have starved: the zone flashes. | "Half the raptors here starved. They ate faster than the gallimimus bred." | 12 |
| 34.7 | 14 | The build bar lights the field after the crash; the hand plants one. | "Plant a field and the land feeds more. Takes two months." | 11 |
| 37.3 | 15 | Beds pass the airstrip's 150 a month: the build bar lights the runway, and the hand builds it. | "Airstrip's full! A runway lands 400 a month." | 8 |
| 38 | 15 | The Ice Age's letter, as built, once the runway's line has gone. The high land glows faintly white. | "Mammoths land in six months. Mark out their ground on the high land." | 13 |
| 39.8 to 45.9 | 16 | The hand marks the high zone part by part, as the built Ice Age's stakes (built: `iceAge.ts`). The click on part N cuts to the night. | the built lines for parts, not counted | |

Words: the assistant's lines are 192 and the three letters 39, so 231 by island minute 38, 6.1 a minute (it was 8.1
before these answers). Labels add about 60. The built game's strangers read 5.6 to 6.8 words a minute (research:
day.md section 6: G 190 in 28 minutes, N 450 in 79.5, I 800 in 144).

Who asks for what number by when (rule 9): the island council, 30 guests in beds a month by 4 months after the
landing; the Tourist Board, 100 by 12 months after the lease; the investors, 200 by 20 months after the lease. The
investors are the zoo's round-3 party (built: `ROUNDS[2]`), already met. One letter at a time, on the top bar, in one
line. When the count reaches the ask the letter is met and the next one shows. A letter missed at its date gives the
bridge as built: two more months and $10M once, with the zoo's built line for it.

### The first hour as built (R161)

The table above was written from sim.mjs's three clicks a month. These are the rules in `src/core/island` as they now
play (the council's grant, Hunt's keep, the hover's beds), for a person who does what each line says, through the
screen's own values and clicks (`islandView`, `islandClick`), at a person's pace: they end the month when the last
thing a line asked for that the money pays is done (`node tools/island-first-hour.ts --md`; the pace is sim.mjs's
first-timer's, `FIRST_HOUR_PACE`: 0.3 minutes a month's end, 0.35 a click, 1.2 for the first click of a new kind, and 2
lost at the first keep, 1.5 at the first station, 3 at a crash). Each line fires when what it speaks of is on the
screen, once: the crates; the council met, then the first zone, Tours and a dozen gallimimus; the chip under the band
and its lit pieces; beds full and a resort; the prey doubled and six raptors; a red head and the keep; the Tourist
Board's letter with raptors in, then a second zone on Roam with four triceratops and the stable; a pack cut to its
keep, then a forest zone on Hunt; the investors' letter and a T. rex penned; and section 7's next idea when a letter
stalls three months short with beds empty, a safari more; and the Ice Age's letter, then the high zone marked and its
parts staked as the month allows (three stakes a month), to the cut at part N. On the first-timer's zoo (the
follower's, lobbied on odd seeds); the top bar as it reads after the month's end.

**Seed 2 (the first-timer's zoo).** The cut by the part at month 17, island minute 39.7.

| Island min | Month | What the hand does | The line | The top bar at the month's end |
|---|---|---|---|---|
| 0.0 | 0 | Bramble the triceratops penned; Juniper the stegosaurus penned; Tansy the diplodocus penned; Rook the gallimimus penned; Sorrel the velociraptor penned; Basil the dilophosaurus penned; Hazel the gallimimus penned | "Drop the crates here." | $77.3M; 40 in beds of 40 wanting, 40 beds; tourism 40 of 100 by month 12; the council's grant +$12M |
| 3.9 | 1 | takes zone 24 (grass, $4M); Tours on 24 ($4M; hover: +$0.0M a month, 40 in beds of 40 wanting, 40 beds); a dozen gallimimus on 24 ($12M); a resort on 24 ($12M) | "Each square's a zone. Far from town it's dirt cheap." Tours (the price on the button) "Prey first! A dozen gallimimus ..." "Beds are full! A resort sleeps 40 more." | $54.6M; 47 in beds of 47 wanting, 80 beds; tourism 47 of 100 by month 12 |
| 10.4 | 2 | station on 24 (+3, $8M) | "Every zone gets a security rating ..." | $56.4M; 49 in beds of 49 wanting, 80 beds; tourism 49 of 100 by month 12 |
| 13.8 | 3 | **nothing to do**: ends the month |  | $66.3M; 49 in beds of 49 wanting, 80 beds; tourism 49 of 100 by month 12 |
| 14.1 | 4 | six raptors on 24 ($12M): sign 6 raptors, 0 red; takes zone 16 (scrub); Roam on 16; four triceratops on 16 ($20M); a stable on 16 ($10M) | "... Then raptors." (the prey doubled) "A stable lets guests ride the big ones, four or more." | $43.7M; 80 in beds of 87 wanting, 80 beds; tourism 80 of 100 by month 12 |
| 18.5 | 5 | station on 16 (+3, $8M); a resort on 24 ($12M) |  | $51.8M; 93 in beds of 93 wanting, 120 beds; tourism 93 of 100 by month 12 |
| 19.5 | 6 | keep 8 on 24; station on 24 (+1, $8M) | "... Set a keep and I'll sell any above it." | $81.5M; 88 in beds of 88 wanting, 120 beds; tourism 88 of 100 by month 12 |
| 23.7 | 7 | takes zone 9 (forest); Hunt on 9 (hover: +$0.0M a month; keep at the suggestion) | "Hunters pay to shoot raptors down to your keep, and they sleep in your beds." | $94.3M; 88 in beds of 88 wanting, 160 beds; tourism 88 of 100 by month 12 |
| 25.9 | 8 | takes zone 34 (grass, $4M); Tours on 34 ($4M; hover: +$0.0M a month, 88 in beds of 88 wanting, 160 beds); a dozen gallimimus on 34 ($12M) | the next idea when a letter stalls (07 section 7): "a second safari when beds stand empty" | $107.4M; 96 in beds of 96 wanting, 160 beds; tourism 96 of 100 by month 12 |
| 27.3 | 9 | station on 34 (+3, $8M) |  | $133.1M; 98 in beds of 98 wanting, 160 beds; tourism 98 of 100 by month 12 |
| 27.9 | 10 | **nothing to do**: ends the month |  | $166.8M; 98 in beds of 98 wanting, 160 beds; tourism 98 of 100 by month 12 |
| 28.2 | 11 | six raptors on 34 ($12M): sign 6 raptors, 0 red |  | $204.4M; 131 in beds of 131 wanting, 160 beds; investors 131 of 200 by month 20 |
| 28.9 | 12 | a T. rex penned on 24 ($31M) | "Guests on the drive all ask for a T. rex." | $220.5M; 138 in beds of 138 wanting, 160 beds; investors 138 of 200 by month 20 |
| 30.7 | 13 | keep 8 on 34; fence on 24 (+2, $4M); station on 34 (+1, $8M) |  | $271.4M; 145 in beds of 145 wanting, 160 beds; investors 145 of 200 by month 20 |
| 33.3 | 14 | **nothing to do**: ends the month |  | $327.3M; 145 in beds of 145 wanting, 160 beds; investors 145 of 200 by month 20 |
| 33.6 | 15 | **nothing to do**: ends the month |  | $383.2M; 145 in beds of 145 wanting, 160 beds; investors 145 of 200 by month 20 |
| 33.9 | 16 | takes zone 27 (grass, $4M); Tours on 27 ($16M; hover: +$0.0M a month, 145 in beds of 145 wanting, 200 beds); a dozen gallimimus on 27 ($12M); marks the high zone 4 (part 1 of 7); stakes part 2; stakes part 3; stakes part 4 | "Mammoths land in six months. Mark out their ground on the high land." | $399.0M; 150 in beds of 153 wanting, 200 beds; investors 150 of 200 by month 20 |
| 39.0 | 17 | station on 27 (+3, $8M); stakes part 5; the cut at part 5 |  | the night |

**Seed 3 (the first-timer's zoo, lobbied).** The cut by the part at month 19, island minute 39.0.

| Island min | Month | What the hand does | The line | The top bar at the month's end |
|---|---|---|---|---|
| 0.0 | 0 | Bramble the triceratops penned; Juniper the stegosaurus penned; Moss the diplodocus penned; Rook the gallimimus penned; Sorrel the velociraptor penned; Basil the dilophosaurus penned | "Drop the crates here." | $28.4M; 39 in beds of 39 wanting, 40 beds; tourism 39 of 100 by month 12; the council's grant +$12M |
| 3.6 | 1 | takes zone 9 (grass, $4M); Tours on 9 ($4M; hover: +$0.0M a month, 39 in beds of 39 wanting, 40 beds); a dozen gallimimus on 9 ($12M) | "Each square's a zone. Far from town it's dirt cheap." Tours (the price on the button) "Prey first! A dozen gallimimus ..." | $16.4M; 40 in beds of 47 wanting, 40 beds; tourism 40 of 100 by month 12 |
| 8.5 | 2 | station on 9 (+3, $8M) | "Every zone gets a security rating ..." "Beds are full! A resort sleeps 40 more." | $16.3M; 40 in beds of 49 wanting, 40 beds; tourism 40 of 100 by month 12 |
| 11.9 | 3 | a resort on 9 ($12M) |  | $14.1M; 49 in beds of 49 wanting, 80 beds; tourism 49 of 100 by month 12 |
| 13.7 | 4 | six raptors on 9 ($12M): sign 6 raptors, 0 red | "... Then raptors." (the prey doubled) | $26.9M; 80 in beds of 82 wanting, 80 beds; tourism 80 of 100 by month 12 |
| 14.4 | 5 | a resort on 9 ($12M) |  | $40.3M; 85 in beds of 85 wanting, 120 beds; tourism 85 of 100 by month 12 |
| 15.0 | 6 | keep 8 on 9; station on 9 (+1, $8M); takes zone 0 (beach); Roam on 0; four triceratops on 0 ($20M) | "... Set a keep and I'll sell any above it." "A stable lets guests ride the big ones, four or more." | $43.3M; 85 in beds of 85 wanting, 120 beds; tourism 85 of 100 by month 12 |
| 21.5 | 7 | station on 0 (+3, $8M); a stable on 0 ($10M); takes zone 1 (forest); Hunt on 1 (hover: +$0.0M a month; keep at the suggestion) | "Hunters pay to shoot raptors down to your keep, and they sleep in your beds." | $51.1M; 88 in beds of 88 wanting, 120 beds; tourism 88 of 100 by month 12 |
| 25.6 | 8 | **nothing to do**: ends the month |  | $82.0M; 88 in beds of 88 wanting, 120 beds; tourism 88 of 100 by month 12 |
| 25.9 | 9 | **nothing to do**: ends the month |  | $112.8M; 88 in beds of 88 wanting, 120 beds; tourism 88 of 100 by month 12 |
| 26.2 | 10 | takes zone 8 (scrub, $4M); Tours on 8 ($4M; hover: +$0.0M a month, 88 in beds of 88 wanting, 120 beds); a dozen gallimimus on 8 ($12M) | the next idea when a letter stalls (07 section 7): "a second safari when beds stand empty" | $125.8M; 94 in beds of 94 wanting, 120 beds; tourism 94 of 100 by month 12 |
| 27.6 | 11 | station on 8 (+3, $8M) |  | $151.1M; 95 in beds of 95 wanting, 120 beds; tourism 95 of 100 by month 12 |
| 28.2 | 12 | **nothing to do**: ends the month |  | $194.5M; 95 in beds of 95 wanting, 120 beds; tourism 95 of 100 by month 14 |
| 28.5 | 13 | **nothing to do**: ends the month |  | $227.8M; 95 in beds of 95 wanting, 120 beds; tourism 95 of 100 by month 14 |
| 28.8 | 14 | six raptors on 8 ($12M): sign 6 raptors, 2 red; keep 3 on 8 |  | $257.9M; 103 in beds of 103 wanting, 120 beds; investors 103 of 200 by month 20 |
| 29.8 | 15 | a T. rex penned on 9 ($31M) | "Guests on the drive all ask for a T. rex." | $261.3M; 106 in beds of 106 wanting, 120 beds; investors 106 of 200 by month 20 |
| 31.7 | 16 | fence on 9 (+2, $4M) |  | $297.7M; 118 in beds of 118 wanting, 120 beds; investors 118 of 200 by month 20 |
| 33.5 | 17 | **nothing to do**: ends the month |  | $338.2M; 118 in beds of 118 wanting, 120 beds; investors 118 of 200 by month 20 |
| 33.8 | 18 | **nothing to do**: ends the month |  | $378.7M; 118 in beds of 118 wanting, 120 beds; investors 118 of 200 by month 20 |
| 34.1 | 19 | takes zone 10 (scrub, $4M); Tours on 10 ($4M; hover: +$0.0M a month, 118 in beds of 118 wanting, 120 beds); a dozen gallimimus on 10 ($12M); marks the high zone 29 (part 1 of 7); stakes part 2; stakes part 3; stakes part 4; the cut at part 4 | "Mammoths land in six months. Mark out their ground on the high land." | the night |

**Where a player has nothing to do for a month, and what would give them something** (R161).
- **Waiting for the prey to double** (seed 2 month 3). With the grant, the first safari is bought in the month the
  council is met on both seeds, and the dozen gallimimus need two or three months to double. The sign's prey arrow is
  the only thing moving. What would give them something: the too-soon number on the raptors' lot before the drop (the
  sign's `starvesIn`, shown at the drop), or a field to plant on the safari (a field is lit only after a crash or a
  falling herd).
- **The Tourist Board stalls short with beds standing empty** (seed 2 month 10; seed 3 months 8, 9, 12 and 13).
  Guests in beds sit at 88 to 98 of 100 with 120 to 160 beds; the top bar now says why (as many come as want to: the
  beds are not the limit), but the next idea comes only after three months of no rise, and money piles up at $30M
  to $40M a month with nothing lit on the bar. What would give them something: the stall's line after one month, not
  three, naming the next safari; or the hover's "wanted" on a zone not yet stocked, so the player sees which lot adds
  guests.
- **The investors' letter, rich and idle** (seed 2 months 14 and 15; seed 3 months 17 and 18). The island holds
  $300M to $380M with nothing lit that adds guests faster than the beds, until the Ice Age's letter comes three months
  into the investors' (rule 14) and the day ends within a month or two of it (part 5 at month 17, part 4 at month 19).
  What would give them something: the large plant-eaters' lots as something to spend on, a resort lit before the beds
  are full when the hover's "wanted" passes them, and the town's neighbours, which 07 keeps for after the morning.

**The idle months measured (core sixteen).** An idle month is one in which nothing a sensible player could buy or set
would raise guests or pay: no new zone on Tours with a dozen gallimimus or on Roam with four triceratops, no lot of the
animal bar loose or penned, no resort or runway, no security piece in a zone rated under 7, no field, no other setting
and no keep at the suggestion raises the guests in beds at this month's end or the two after it, or the pay at the
third (`tools/islandIdle.ts`; `node tools/island-idle.ts`, `node tools/island-first-hour.ts --idle`). By that test
the rules are idle only where the money is short: the six scripted players on twenty seeds have no idle month but the
first-timer's 18 in its first four months on seven lobbied seeds. Every "nothing to do" month in the two tables above
had a new zone on Tours that would raise the guests: the idle months are what the screen lights and the assistant
says, not the rules. Two lights (core sixteen, `ISLAND_LIGHTS`, each with its undo; the coordinator rules on them):
the field is lit on a safari whose prey wait for their first raptors, and the letter says it is stalled
(`LetterView.stalled`, the assistant's next idea, section 7) after two month's ends with no rise, short, with beds and
seats to spare, not three. With them the person on seeds 2 and 3 has 2 and 2 months with nothing to do (was 4 and 6;
seed 3's first is short of money), meets the Tourist Board at month 6 and 8 (was 11, and 14 in the bridge), is cut at
month 12 and 14 (was 17 and 19) at island minute 38.4 and 39.0, and holds $187M and $175M at the cut (was $390M and
$338M). The tables above are R161's, without the lights.

Against section 2's table above: with the council's grant the first safari is bought in month 1 on both seeds (the
sim's first-timer took it at month 3), and the cut comes at island minute 39 to 40 against 45.9; on these two seeds the
day has four and six months with nothing to do but end the month.

## 3. Numbered rules

1. **The island** is 8 by 6 zones [06, guess]. A zone is 15 by 10 cells, a quarter of the zoo's 30 by 20 site, 360 by
   240 m at the night's 24 m a cell [A, sim; built]. The landing is in column 2 and the town in column 8 (his "3/4 of
   the way across the island"). The first zone is ours when the player lands: the airstrip runs along it, the control
   room stands at its near end and a resort beside it [E]. The lease's price is what building them cost (sim: $35M of
   the zoo's money).
2. **Taking a zone** costs $4M plus $1.5M for each person bought out (guess). People by zones from the town: 400 in
   it, 30 next to it, 10 two off, 3 three off, none beyond (guess). So far land is $4M, the town's neighbours $49M and
   the town $604M. Only a zone touching one of ours can be taken.
3. **Terrain** sets what a zone's plants feed, its cover (prey the meat-eaters cannot reach) and its view [A, guess;
   forest's view sim]: grass 80 / 4 / 1.0; forest 48 / 12 / 0.4; scrub 32 / 6 / 0.7; beach 16 / 0 / 0.8; high land 24 /
   8 / 1.2. A field adds 16, costs $2M, ripens in 2 months, two a zone (guess). It feeds from the end of the second
   month after the one it was planted in, and the sign counts it from the month after that (corrected to the
   simulation's reading, R158).
4. **A zone** holds one herd of plant-eaters, one pack of meat-eaters and any number of pens [A, guess]. Its setting
   is locked, tours, roam or hunt (his). The switch shows, for each setting, its price now and what the zone would
   earn a month in it as it stands: its animals, its rating, its free beds. An empty zone reads +$0M on all four.
   Hovering a setting shows what it builds and previews the top bar's guests and the chip; beside the guests it shows
   the guests who would come and the beds there are, so that where the beds are full the hover says so in numbers and
   the next resort reads as the next thing to build; the top bar's count shows the same two (R161). A change costs $1M and
   raises what the setting needs: the track for tours ($3M), and a resort ($12M) when none stands in the zone or next
   to it [E; prices guess].
5. **The month's step** (section 6) runs in every zone not locked. In a locked zone animals neither breed nor eat.
6. **Guests.** Sightseers a month from a zone = view × far-draw × (each kind's draw × its heads, at most 12 of a kind) ×
   the rating's share (rule 10) [A, guess]. Draw a head: gallimimus 1, stegosaurus and triceratops 3, diplodocus 6,
   dilophosaurus 3, velociraptor 5, T. rex 25 (guess). Far-draw by zones from the town: 1.2, 1.2, 1.1, 1.0, 0.9, then
   0.8 (guess). A penned animal draws 0.75 of the same loose [A, sim], at the far-draw times the zoo's median star share
   (0.4, 0.7 or 1 for one, two or three stars) in place of the land's view (corrected to the simulation's reading,
   R158). A zone with a resort and 3 or more pens draws 1.25 times [06, guess]; its pens are dressed in the zone's land.
7. **Beds and fees.** A resort sleeps 40, costs $12M and $0.6M a month (guess). A zone sends guests only with a resort
   in it or next to it, and they sleep in any resort on the island: the beds are pooled (corrected to the simulation's
   reading, R158). The airstrip lands 150 a month; the runway ($20M) 400 (guess). A guest pays $0.2M for the room, plus
   $0.3M on tours, $0.1M on roam, $0.03M at pens; riding adds $0.25M in a roam zone with a stable and 4 or more large
   plant-eaters; pens within 2 zones of the town draw day visitors at $0.3M [A, guess and sim].
8. **The keep.** Each zone's pack has a keep. It is off until the player sets it with − and + on the sign, which
   marks a suggestion: one raptor for every 10 heads the zone's plants feed, at least 2 (sim). Setting a zone to Hunt
   sets its keep at the suggestion when it is off; the player may then lower it or turn it off, and the pay the switch
   shows for Hunt is the pay at that keep (R161). At each month's end a
   pack above its keep is cut to it. Those above go to a hunt zone with room, then to a restaurant (6 a month), then
   are sold at half the egg price (built: `MOVE.sellShare` 0.5). Egg prices stay as listed.
9. **The letters** ask for guests in beds a month: the island council 30 by 4 months after the landing (27 since core nineteen, with a grant of $18M: R171's zoo lands crates that drew 27 to 29 on six seeds; `LETTERS` says why); the Tourist
   Board 100 by 12 months after the lease (sim: 95 let the follower meet it on 19 seeds of 20); the investors 200 by 20
   months after the lease (guess). Hunters in resort beds count. Met when the count reaches the ask; the next letter
   shows. A letter met pays, as a party's round does in the zoo: the council's grant is $12M, the least whole sum
   that, with the money left after the crates and the first month's takings, pays for the first safari (a far zone, a
   dozen gallimimus and Tours, $20M) in the month the letter is met on each of the twenty seeds, the lobbied ones the
   short ones (largest shortfall $9.9M, seed 5), with $2M to spare. Met in the bridge's months, it pays 0.8 of that
   (built: `BRIDGE.nextGrantShare`). The Tourist Board's and the investors' letters pay nothing: by the same reasoning
   the next thing each asks for is already paid for (the T. rex in a pen, $31M, against $39M or more in hand on every
   seed where a scripted player meets the Tourist Board), and the investors' letter is the last before the cut (R161;
   `tools/island-grant.ts`). Short at the date: two more months and $10M once (built: `BRIDGE`, days read as months), once for each letter
   and only at that letter's own date (corrected to the simulation's reading, R158). Missed after its bridge, the letter takes the bridge's $10M back (core nineteen, `ISLAND_MISS`).
10. **The security rating**, 0 to 10 a zone (his). The setting's base (locked 4, tours 2, roam 1, hunt 1), less 2 for
    meat-eaters loose and 1 more over 12, less 2 for a T. rex; plus a station 3 and a second 1, a fence 2, a moat 3, an
    armoury in or touching the zone 1, a guest shelter 1, a guest escape 1, the control room 1 [A, guess]. Guests who
    come by rating 0 to 10: 0.35, 0.55, 0.8, 0.95, 1, 1, 1, 0.95, 0.8, 0.7, 0.6 of the draw [A, guess]. Where
    meat-eaters run loose, breakouts are billed a month by rating: $4M, 3, 2, 1, 0.75, 0.5, 0.25 from 0 to 6, nothing
    from 7, half with a guest shelter [B; numbers guess]. The chip appears with its line at the end of the first month
    a zone holds animals. Hovering or clicking it shows the card, each term of the sum [D]. Each piece on the build bar
    shows what it would add now.
11. **The move.** The player chooses the month, from the lease (month 7 of the clock, or 4 after the lobbyists) to
    month 12, when the clock forces it (his). The zoo keeps earning while it waits [06].
12. **The hunter** comes 3 months into the Tourist Board's letter if no zone is set to tours [A, guess]. He wants a
    raptor, then a dilophosaurus, a triceratops and a T. rex, and pays $8M, $12M, $20M and $50M on top of each kill
    (guess).
13. **Hunting.** A hunt zone's hunters shoot its pack down to its keep, at most 6 a month and 2 more for each step of
    the quest (guess). A kill pays gallimimus $0.5M, raptor $4M, dilophosaurus $5M, stegosaurus $8M, triceratops $10M,
    T. rex $60M [A, guess and sim]. In a hunt zone a large animal's card has a tick, "Can be hunted".
14. **The Ice Age** is asked 3 months into the investors' letter, once a raptor safari of 6 or more has run 3 months or
    the hunter has had his raptor [A]. Its zone is marked out on high land in 7 parts, at most 3 a month (built:
    `ICE_AGE.parts`). Marking the zone pays its land's price and is the first part; the zone stays wild, and each later
    part is a stake, which needs the zone marked (corrected to the simulation's reading, R158). The click on part N is
    the cut: N = 3 (built: `ICE_AGE.wait`) plus the median rating of the zones with meat-eaters loose divided by 2.5 and
    rounded, at most 4 more [A, guess]. Else the cut comes at the last letter's bell, as built.
15. **Attention** is counted in seconds where no screen shows it [B, D, E]. The sim counts units of about 20 s (guess):
    an act in a zone is a unit to the zone; an act on an animal (penning, naming, painting, stocking, its keep, its
    stable) is a unit to that animal; the month's most-looked-at zone gets a unit, and so does the biggest show in it. A
    crate brings the zoo's count for its animal (sim: read as 0.7 a star of its pen, guess). A stake made in the month
    the Ice Age's zone is marked is a unit to the landing's zone, not the staked one; building an armoury is a unit to a
    T. rex in a pen, the zone's, else the island's first (corrected to the simulation's reading, R158).
16. **The repairs.** M is the zones the player built besides the one they wake in, at most 5: the leader's zone first
    (unless the leader lives where the player wakes; then it patrols out), then the most-tended zone of each setting,
    then the rest by the count; never a zone twice [A, B, D]. With fewer than two, the missing parts lie in the
    nearest wild zones, cargo the plane spilled (sim). K = 3 at M = 5, else M − 1, at least 2. One part fewer is
    needed while the shortest round that holds the leader's zone would run over 25 minutes, down to 2 (sim).
17. **The animals at night.** The open zones' packs come two to a pair [05 rule 12]. 05's pull stays: pairs that
    range out of their zones move 0.3 of the way toward 13 pairs in reach of the route, and none is added [05 rule 12;
    research: need.md]. The three animals the day counted most lead and patrol: pens' animals and the eldest of each
    open zone's herd and pack [A, B]. Every other pen is held (its zone rated 7 or more), a den (prey in the
    less-tended half with a pack within one zone) or out [A, guess]. A zone rated 6 or more keeps its pairs home: they
    stay in it, half of them near its repair [C, guess]. The first zone's pairs: one at the door, the rest round the
    plane.
18. **A hit** [C]. A hit before the leap wounds; one in the leap kills. Either way the pair runs, and every pair of
    its zone keeps its distance for the night, in view, and follows. They come in only on easy prey: when the rifle
    clicks empty or the player is hit, every follower in sight rises at once (sim: a fifth of them come, guess).
    Racks hold 05 rule 12's 1.6 rounds a raptor met, at least 14 on the night, and stand only at the player's own
    stations and armouries [D]. Rule 18 against 05's rule 2 is undecided (section 12); build step 5 decides it.
19. **The town** is the other way out, from any point of the night [E]. Six in ten of the night's pairs follow the
    player, seen behind; a rack of 6 at each of the player's stations on the way; the player walks; the strip is shut
    two months after [D, guess]. The two numbers (six pairs in ten following, a rack of six at each station) belong to
    the night as built, whose lane sets its followers and racks by its own measures (R164), and not to the island's
    rules: the island's rules hold only the strip shut two months (`ISLAND_NIGHT.townShutMonths`) (R166 (3), core
    seventeen).

## 4. Land

Land is the bootstrap. The landing is six columns from the town and only touching zones can be taken, so the first two
zones are 4 or more zones from the town on every seed (forced by rule 2; sim 20 of 20 for all six players). The zoo
brings $34M to $151M to the island after the lease's price (sim, from the research's parks at the end of round 3 and
the zoo's takings for each month waited). Far land at $4M leaves most of it for building. The island earns $5M to $10M
a month at month 3 and $28M to $76M at month 12 (sim). The town's neighbours ($49M) and the town ($604M, his "there's
a cheevo for that") are for after the morning; no achievement is designed (section 18).

Terrain, and what each is for: grass feeds most and shows best, the safari's land; forest hides prey and hides
animals from sightseers, the hunters' land; scrub is a poorer safari; beach feeds little and shows well, land for
pens and resorts; high land is the mammoths'. Two zones in the middle columns are high land. The first zone is never
high land or beach, and a grass zone touches it [A, guess].

## 5. A zone

A zone must be ours to use (rule 2). To earn it needs a resort in it or next to it, and guests need the airstrip. His
words for the settings: "Basically for each area you can have it completely locked down, vehicle tours only, free to
roam, free to hunt (can toggle individual dinos on/off)."

| Setting | Who comes | What they pay a month | What it does to the herd | Where it is the best money (sim, $M a month, one zone steady) |
|---|---|---|---|---|
| Locked | Sightseers at pens; day visitors within 2 zones of the town | room + $0.03M; $0.3M a day visitor | No step | Forest, scrub and beach next to the town or one off it (6 of 30 cases with the same animals); the zoo's pens by the town 17.4, roam 14.7 |
| Tours | Sightseers in jeeps on the track | room + $0.3M | Steps; the keep cuts the pack | 20 of 30 cases with the same animals, every grass and high-land one; a grass safari 28.7, the most of any |
| Roam | Sightseers on foot; riders with a stable | room + $0.1M, + $0.25M riding | Steps; meat-eaters draw half | None of the 30 with the same animals. Triceratops on grass with a stable 11.9 against 10.7 toured, at a ride fee tuned to 0.25; at 0.2 tours wins |
| Hunt | Hunters, who book beds first | room + the kill | Shot down to the keep | Forest 3 or more zones from the town (4 of 30), at forest's view 0.4, which was tuned; at 0.6 tours wins. A forest safari 8.3 against 4.7 toured |

The same animals are prey at 0.6 of what the plants feed and a pack at the suggested keep, with two fields and three
resorts, on five lands at six distances from the town (sim). Tours is the best money on most land. A player picks
another setting for what tours does not give: locked for pens and day visitors by the town and a safe rating of 4;
roam for riding the large plant-eaters; hunt for the hunter's quest, the kill money, and a forest pack held at its keep.
The switch shows each setting's price and pay before the click [E], so the player picks by the number in the hand.

**The stable** (his: "Tame and ride does have a building, a dinosaur stable!"): $10M and $0.4M a month, in a roam
zone; with 4 or more large plant-eaters, guests ride. **Single animals** (his "can toggle individual dinos on/off"):
in a hunt zone each named large animal has a "Can be hunted" tick, the only per-animal control. **The small zoo and
the resort beside it** (his "a small zoo that's themed to go with the area"): three pens or more and a resort in one
zone draw 1.25 times [06]. The theme is a picture: pens are dressed in their zone's land, trees in forest, sand on the
beach. It has no rule of its own. The zoo's crates are penned in the first zone; penned animals never breed.

## 6. The herd

Three numbers a zone and one the player sets [A]: **P** prey, **R** meat-eaters, **C** what the plants feed (terrain
plus fields, divided by the prey's weight: 1 for a gallimimus, 3 for a stegosaurus or triceratops, 5 for a
diplodocus), and the **keep**. Cover **S** is the terrain's. The month, by hand (guess, tuned by sim):

- Born: if 2 ≤ P ≤ C, b × P × (1 − P/C), rounded down, where b is gallimimus 0.5, stegosaurus and triceratops 0.35,
  diplodocus 0.25. Hungry: if P > C, half of (P − C) die, rounded up; with fewer than 2 prey, or nothing the plants
  feed, every head above C dies (corrected to the simulation's reading, R158).
- Eaten: each raptor eats one small prey a month, a T. rex half a large one a month (corrected to the simulation's
  reading, R158), never below S.
- Fed meat-eaters stay; each two fed raptors have one young (a dilophosaurus 0.3 a head, a T. rex none). Half of the
  unfed die. The young count as grown the next month.
- Then the keep: a pack above it is cut to it (rule 8).

Worked, grass with two fields, C = 112, S = 4: P 38, R 6. Born ⌊0.5 × 38 × (1 − 38/112)⌋ = ⌊12.6⌋ = 12; eaten 6; fed
6, young 3. Next month P = 44, R = 9. Gallimimus births peak at C/8 a month when P = C/2. The sign suggests a keep of
C/10, a little under the peak, so the herd can come back from a dip: 11 on grass with two fields, 8 on bare grass, 8 on
forest with two fields, 6 on scrub with two fields (sim).

The three cases, prey/raptors at the start of each month, and a sweep of starts (sim section 2). Prey first is on grass
with two fields (C = 112), raptors first on bare grass (C = 80), as the sim plays them (corrected to the simulation's
reading, R158):

```
  prey first, keep at first red               10/0 14/0 20/0 28/0 38/6 44/9 48/13 48/19 42/11 44/11 46/11 48/11 50/11 56/11 63/11 69/11 73/11
  raptors first, bare grass (prey at month 2) 0/6 0/3 10/1 13/1 17/1 22/1 28/1 36/1 44/1 52/1 60/1 66/1 70/1 76/1 76/1 76/1 76/1
  prey first, pack left alone                 10/0 14/0 20/0 28/0 38/6 44/9 48/13 48/19 42/28 27/42 14/43 10/31 8/21 7/7 7/5 7/5 7/5
                                              (months 0-12, then 15, 18, 21, 24)
  births a head a month (b): gallimimus 0.5, stegosaurus 0.35, triceratops 0.35, diplodocus 0.25; a raptor eats 1 small a month, a T. rex 0.5 large
  The sign's suggested keep held from 12 starts a land (prey 12, C/4, C/2, 0.9C; raptors 2, 6, 12), 36 months:
    grass, keep 8: set at the first red head 7/12; reading on (a dozen prey, or the keep 2 lower, under red) 12/12; left alone, 6 or fewer by month 24 to 36: 12/12
    grass with 2 fields, keep 11: set at the first red head 8/12; reading on (a dozen prey, or the keep 2 lower, under red) 12/12; left alone, 6 or fewer by month 24 to 36: 12/12
    forest with 2 fields, keep 8: set at the first red head 8/12; reading on (a dozen prey, or the keep 2 lower, under red) 11/12; left alone, 6 or fewer by month 24 to 36: 1/12
    scrub with 2 fields, keep 6: set at the first red head 7/12; reading on (a dozen prey, or the keep 2 lower, under red) 12/12; left alone, 6 or fewer by month 24 to 36: 0/12
```

Prey first works: the keep set at the first red head holds the pack at 11 from month 8 and the prey grow to 73.
Raptors first starve to one in two months only with no prey at all. With 12 prey and 6 raptors from the start, a pack
on bare grass goes 6, 9, 11, 9, 7, 6, then 5; on forest it settles at 9 (sim, the same step by hand). A pack left
alone peaks at 43 in month 10 and is 5 by month 18. It falls that low only on grass: left alone for 36 months from
the sweep's 12 starts, grass ends at 5 from every start, forest with two fields anywhere from 1 to 13, and scrub at 8
(sim). In play, a pack starved to half its peak on 0 of 20 seeds for the four players who read the sign, and on 20 of
20 for the neglecter and the first-timer (sim). A pack the player cuts, hunts or moves is not a crash.

**The sign** stands at the zone's corner [C, E]: the prey as small heads and the meat-eaters as heads, at most 4 rows
(then "+N"), each count with an arrow for next month by the same arithmetic, keep applied. Arrows are one size. It
forecasts, because a count's own last change warns too late (research: known.md). A raptor head turns red for each
raptor the herd cannot breed for: the raptors beyond the prey's births, counted at the herd's size or at half what the
plants feed, whichever is smaller (sim). On the printed start the first red head shows at month 7, the last month a
keep alone still saves the pack: set at month 8, the pack falls to 5 unless prey are added (sim). Set at the first
red head, the suggested keep holds 7 or 8 starts of 12 on each land; a player who goes on reading the sign (a dozen
prey when red stays, or the keep 2 lower) holds 11 or 12 of 12. Beside the meat-eaters, "Keep off − +" appears with
its line at the first red head or the first Hunt setting, whichever comes first, the suggestion marked; after a
click it shows the number. The sign shows no plants count; a field shows as a field.

**Too soon** (R161). Raptors dropped a month after a dozen prey show no red head and a flat prey arrow at the drop: the
sign forecasts one month, and seventeen prey breed for six raptors that month. No fixed look-ahead of the red head
tells a drop too soon from one in time: on grass with two fields, drops on 12, 17 and 24 prey crash under the
assistant's teaching (the keep at the suggestion from the first red head) and drops on 33 or more hold, while the red
head looked ahead two months shows on both (`tools/island-too-soon.ts`: two months ahead flags 25 of 28 drops on four
lands, 16 of which hold). What tells them apart is the pack's appetite at its keep against the herd's growth, played
out: the sign also says in how many months a raptor would first starve under that teaching, looking up to 12 months
ahead (the longest a too-soon drop took was 7). It agrees with the outcome on 28 of 28 drops. On bare grass, six
raptors on 17 gallimimus read 3 at the drop; on 23, nothing.

**Plants** add 16 a field: one kind of field (his "introduce certain plants"). **Hunts, the restaurant and sales**
take heads above the keep, in that order. They keep counts down more than they pay: sales are 0 to 4% of the money
and the restaurant less than 0.5% for all six players (sim). His "serve dinosaur in your restaurants!" is present
and earns nothing in play.

## 7. Money and the objective

What pays, median share of all money from the landing to the cut (sim): tours 44 to 63% for the five players who run
safaris; pens 20 to 30%; hunting 0 to 28%; roam 0 to 14%; sales 0 to 4%. The player who never runs a safari earns roam
39%, hunting 28%, pens 20% and the hunter's quest 13%.

Upkeep a month (guess): a zone $0.3M, the airstrip $1M, a resort $0.6M, a station $0.4M (built), an armoury $0.4M, a
track $0.2M, a restaurant $0.3M, a pen $0.1M, a stable $0.4M, a guest shelter $0.1M, a guest escape $0.2M.

**The objective** is one number by a date from one named party [06]: guests in beds a month (rule 9). The follower
meets the council on 19 seeds of 20 and the Tourist Board on 12 (04 section 9's 60 to 80%); the investors' letter is
met or still open at the cut on 20, because the cut comes before its date (sim). **When to move**: the careful player
waits to month 12 and lands with $131M, then misses the Tourist Board's first date on every seed (0 of 20); the
follower moves at 7 with $60M and meets it on 12 (sim). Waiting buys a richer start and costs the letters' slack.
**Refusing safaris** costs the same date: the player who never runs one misses the Tourist Board's first date on 20 of
20 seeds and always needs the bridge, and earns $28M a month at month 12 against the follower's $40M (sim). **A player
who is behind** gets the bridge once, and the assistant's next idea when a letter stalls (open some land, a second
safari when beds stand empty, a runway when the airstrip is full): stalled is no rise over two month's ends, short of
the ask, with beds and seats to spare (core sixteen, `ISLAND_LIGHTS.stallFlatMonths`; sim.mjs's three months its undo).

## 8. The hunter's quest

His: "If you don't offer safaris the game will have a big game hunter dude who comes by and is like "man, I sure
would pay a lot of money to mount one of these big ol' T-Rex heads on my lodge. It's a quest. The dude has a quest for
you where you give him progressively larger game to hunt."

He comes 3 months into the Tourist Board's letter if no zone is set to tours (rule 12) and says his line (21 words).
The assistant: "He'll start smaller. Set a zone to Hunt and give him a raptor." (13). Setting Hunt sets the zone's keep
at the suggestion (rule 8, R161), so his friends shoot down to it, not the whole pack. Each step needs a hunt zone: a
raptor from its pack, then a single dilophosaurus, triceratops and T. rex, each bought and ticked "Can be hunted". His
friends add 2 hunters a month a step. The player who never runs a safari meets him on 20 seeds of 20 and pays out all
four steps (sim); the quest is 13% of its money. A player who offers safaris never meets him; the investors' guests ask
for a T. rex on the drive instead, so both paths reach the tyrannosaur.

## 9. Where the first half's later parts land

**The Dinosaur Parks Act** arrives as built, with the licence (built: `ROUNDS[3]` in `frontBack.ts`, which adds the
Act, and `FB_BUILDING.station` from round 4). The licence is the lease. A player who waits at the zoo after the lease
builds under the Act; on the island none of it binds (his: "Once you're on the island, you aren't required to follow
security regulations!"). Its stations, fences, moats and armouries return as what raises a zone's rating.

**The Ice Age and the cut** move onto a high zone, as built otherwise: the letter, seven parts, the cut at part N = 3
to 7, nothing on screen showing N (rule 14). N is 5 for any median rating from 4 to 6, which holds every scripted
player's median; a first-timer has no way to know it. The latest the attack can come is the last letter's date, at its
bell, as in the built game. The cut came by part on 20 seeds of 20 for five players and 14 of 20 for the neglecter, at
month 13 to 19 (median by player; sim).

**The morning after** is as built, on the island (`morningAfter` knows 'contain' and 'escape'; the town is an escape
with the strip shut). A player who reached the plane finds it mended. A player who ran for the town finds the strip
shut for two months: $62M to $152M of takings (sim). Then the player builds on the same island: the mammoths land on
the high zone, and the town's neighbours and the town are the goals left. The open park after the bell is deleted;
the island is the open park. As built (core sixteen): the island's pens carry their zoo stars; a pen broken in the
night draws nothing until the end of the month after the morning (`ISLAND_MEND`), and the morning takes the dead from
their own pen; the parts are staked on to the seventh after the morning, and the mammoths land at the end of the sixth
month after the Ice Age's letter, the zone ours and locked, drawing as a pen of seven (`ISLAND_MAMMOTHS`). The top bar
then names the mammoths' parts and month, and after them the town and its price.

## 10. Security on the island

His words: the advisor gives "a 0-10 Security Rating for each zone" and says "people will be most comfortable between
3 and 7 (this is accurate and has gameplay consequences)". The chip shows the number the game uses, and appears with
the advisor's line at the end of the first month a zone holds animals [strangers' judge]. The threat meter stays on
the top bar and reads as it always did: one number for the park, beside each zone's chip.

**What raises it** (rule 10): a raptor safari on tours starts at 0. A station makes it 3; a station and a fence 5; a
guest shelter and a guest escape more make 7; a moat and a second station take it to 10. A second station adds 1, and
its button says +1.

**What guests do**, on one grass raptor safari held at 12 (sim `--matrices`; guests a month, and $M a month less what
the security cost, spread over 24 months):

| Rating | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Guests | 20 | 32 | 46 | 55 | 58 | 58 | 58 | 55 | 46 | 40 | 35 |
| $M less the build | 8.8 | 16.8 | 23.6 | 28.3 | 30.2 | 30.1 | 30.3 | 28.5 | 23.4 | 21.3 | 17.3 |

The guests row is rule 10's comfort curve times 57.6: the band of 3 to 7 is the rule the game is built to, an input
typed in. The money row adds the breakout bill and the build's price, which also favour the band.

- **Under 3** guests stay away (35% at 0) and breakouts bill $2M to $4M a month.
- **From 3 to 7** guests come in full or nearly, and the bill falls through the band to nothing at 7.
- **Over 7** walls and guns fill the view and fewer come: 80% at 8, 60% at 10.

What makes the rating matter in play is mostly the first station: about $11M of station and shelter lifts a safari
from 0 to 4, against $30M a month it then earns. Past that, flattening the curve to 1 moved the letters and the
raptors at the cut by at most 2 seeds of 20 (the engineer's review, measured with the sim). The players who aim at 3
sit at 4 at the cut (10th to 90th: 1 to 5); the careful player at 6 (2 to 7) (sim).

**What the rating does at night**: pens in a zone rated 7 or more hold, unless their animal leads; a zone rated 6 or
more keeps its pairs home; guests live at 8% a point plus 25% with a guest shelter and 25% with a guest escape, at
most 95% [A, guess; his "If you have high security you can let your guests survive mostly"]; and N for the cut rises
with the ratings.

## 11. The night on the island

His: "Night plays out all over the island. You are allowed to run for the town; generally you will want to head to
the airstrip. It will, of course, be overrun so you will have to do some repairs (this is the mechanic that forces you
to go to your secondary zones and complete objectives there)."

**Where the player wakes.** At the control room's door, at the near end of the airstrip in the first zone, with the
rifle and six rounds [05 rule 1]. A pair feeds by the door, busy and passable [E]. From the door the player sees the
plane at the strip's far end, wrecked, with the rest of the first zone's pairs round it: the airstrip overrun. The
player heads there last, with the parts, and meets those pairs at the plane (sim: they are the night's last fights).

**The airstrip and what it lacks.** The plane's missing parts are drawn on it as 05's sockets, only as many as are
needed; the map's spare ink goes out once the count is met [strangers' judge]. Each part is fetched by a job in a zone
the player built, by what the zone has: the gate of the leader's pen, the stable's workshop, a hunt zone's fuel store,
the jeep shed, a resort's power. On an island with fewer than two built zones besides the first, the parts lie in the
nearest wild zones, cargo the plane spilled. Each job is 05's hold E [05 rule 6]. The last socket sounds the siren [05
rule 11], and the plane's door is the shelter door.

**The count of attention** (rule 15) is kept where no screen shows it. His: "We want it to be a tour of your earlier
game so we Are low-key going to push you to go into the areas that you built. We care about what you spent time on.
Because if you spent forever painting a dinosaur, then that painted dinosaur should show up a lot." The top of the
count leads the night, and its zone is a repair no route skips.

**The repairs as a tour** (rule 16). Measured (sim): M is 3 to 5 and K is 2 or 3. The routing code puts the leader's
zone on both routes, so its 20 of 20 is forced. The zones the skilled route repairs held 49 to 63% of the day's count,
and the zone the player wakes in held 19 to 25% more, so the night visits most of where the time went. The route's
settings follow each player's day: tours and hunt for the follower, tours, hunt and roam for the optimiser, hunt and
roam for the player with no safari. A follower who paints a zoo plant-eater every month makes it lead on 20 seeds of
20, with a posse (sim: the painter, printed under the table).

**Distance, and how the night stays 15 to 25 minutes.** The player walks. The all-in pace is 1.4 m/s skilled and 1.33
first-timer, a job costs 240 m inside its zone, and a leg is the straight line between zone centres × 1.15 (research:
night/island.md). Measured (sim): skilled 17.0 to 21.1 minutes median by player (10th to 90th percentile 14.2 to
24.7); first-timer 18.3 to 22.7 (14.4 to 27.0). island.mjs's own low and high for the first-timer run 14.9 to 26.1 in
the median, and the worst seed's high is 28.1 to 33.7. Walking is 63 to 78% of a first-timer's minutes (sim on three
players' islands, median 68%). Stranger P's nights were 38 and 75 percent lost (research: night/island.md), and
nothing in these minutes allows for being lost. One part fewer was needed on 1 to 17 seeds of 20, most for the player
whose roam and hunt zones lie far apart. A bare island (crates penned, nothing past the landing) cuts at the bell and
runs 15.6 minutes skilled and 15.9 first-timer, two parts in wild zones, 5 pairs (sim).

**The level** is the built zones, the wild ring round them and the strip to the town: 5.3 to 7 of today's 600-cell
sites (sim), about half the island. "All over the island" is met by every zone the player built and the wild ring
round it; the wild beyond is dark and ends at ridges. The first prebuilt islands use 2 by 2 zones, today's site
exactly (section 19, step 2).

**The town** is the other way out, from any point of the night (rule 19). From the door it is 2.5 km, walked. Six in
ten of the night's pairs follow, seen behind on the ridges (his: "they will do things to make it hard for you to
escape"). Measured (sim, the tour's come-back share of 0.2 on both): 23 to 24 minutes; a first-timer loses 3.1 to 11.7
men and 25 to 95 nights of 100, a skilled player 0 to 1.8 men. The follow share is a guess and the cost follows it:
at 0.3 a first-timer loses 0.9 to 4.7 men, at 1.0 6.3 to 21.9. The night ends at the town's gate, with the shapes
that followed standing at the edge of its lights.

**Guest shelters and escapes** (his: "You can build guest Escapes and shelters. If you have high security you can let
your guests survive mostly."). The build bar names them "Guest shelter" and "Guest escape". A shelter is lit and shut,
faces at the windows. An escape is a boat or a jeep stand at the zone's edge, empty at night, and stands only in a zone
on the coast (corrected to the simulation's reading, R158). Packs feeding on guests stay at the resorts, so losing
guests never makes the night easier.

## 12. The animals at night

None of this is shown in words. No line, card, log or name tells the player why the animals act as they do (his:
"there will never be an explanation or loredump the game doesn’t need it"). Each rule below is something the player
sees.

**The wild ones** (his: "wild dinosaurs are where your interchangeable enemies are drawn from") are the open zones'
packs at the cut, two to a pair. At the cut (sim): 8 to 24 wild raptors and 6 in the zoo's pens (median by player).
Pairs in reach of the skilled route, after 05's pull: 7 to 12 by player (10th to 90th: 5 to 13), against the 10 to 17
packs in reach on every night that played well (research: need.md). The pull moves 0 or 1 pair, because a careful
island's pairs stay home and the pull adds none. The band is not met (section 22, point 6).

**The exhibit animals** (his: "Exhibit dinosaurs are individual") are every pen's animals, the stable's, and the eldest
of each herd and pack the player tended. The three with the most count lead; the first is 05's big one, the other two
patrol between their pens and the jobs. A plant-eater that leads walks with a pair of wild raptors (his: "you can
always give them a posse"). Measured (sim): a velociraptor leads on 15 to 20 seeds of 20 for the six players. It is
the safari pack's eldest for the follower (16 seeds) and the player with no safari (20), and a zoo raptor for the
optimiser (20) and the careful player (19). The painter's plant-eater leads on 20 of 20.

**A pen at night is in one of three states**, each read from outside: **out** (breached from inside: earth dug under
the wall, the gate bent outward, tracks going out); **den** (breached from outside: the fence bent inward, a carcass,
raptors feeding, busy and passable); **held** (the animal inside, pacing). His "high-security exhibit for an
unimportant dinosaur" is the held pen. An out animal that does not lead goes in and out of its pen through the night
and is met near it; it goes in more often the higher its zone's rating (his: "dinosaurs will go in and out of their
exhibits. The advantage of having higher security is that they do it less frequently."). Measured held / den / out:
careful 4 / 0 / 2; the others 0 / 2 or 3 / 5 to 7 (sim). Dens are fewer than his "There will be plenty that will be
breached from the outside": a den needs a pack within a zone of a less-tended pen. The first den: the character says
"Something got in there." (4 words; his "your character will comment on it the first time they see it").

**A hit** (rule 18; his "Wounding them and not killing is a strat, and not just because you’re short on ammo.", "They’ll
retreat quickly.", "they’re not eager to get into a fight and would prefer easy prey"). A raptor stands in view, then
leaps [05 rule 2]. A hit before the leap wounds; a hit in the leap kills. Either way the pair runs, the hurt one
limping. Every pair of that zone now keeps its distance, in view, and follows. They come in on easy prey: when the
rifle clicks empty or the player is hit, every follower in sight rises at once, and that is the tell. The first time a
pair runs, the character says his "maybe I should leave one alive" (6 words).

Against 05's one hit, one raptor, at rule 12's racks (sim; first-timer men lost and nights lost of 100; skilled
rounds left, 05's target 4 or fewer):

| Fight | First-timer hitting 0.53 (fitted) | Hitting 0.3 | Hitting 0.18 | Skilled rounds left |
|---|---|---|---|---|
| 05: one hit, one raptor | 0.3 to 3.5 men, 0 to 29 lost | 2.7 to 7.3 men, 19 to 75 | 5.2 to 10.1 men, 53 to 91 | 6.4 to 10.1 |
| Rule 18, a fifth come back | 0.5 to 2.5 men, 1 to 16 lost | 1.5 to 5.2 men, 7 to 53 | 3.2 to 9.1 men, 26 to 87 | 8.2 to 10.4 |
| Rule 18, none come back | | 0.1 to 2.2 men, 0 to 13 | | |
| Rule 18, half come back | | 3.7 to 9.9 men, 32 to 91 | | |
| Rule 18, racks cut to 0.8 a raptor | 1.5 to 2.5 men, 6 to 16 lost | 4.4 to 7.5 men, 42 to 77 | | 7.1 to 9.0 |

Strangers hit 0.18 to 0.58 of their shots (research: night/island.md, strangers O and P). The comparison is
undecided. While a fifth of turned pairs come back, rule 18 loses fewer men than 05's rule 2 on every island at hit
rates of 0.3 and 0.18; at 0.53 it loses more on the three thinner islands (careful, neglecter, no safari). With half
coming back it loses more on every island at 0.3. That share is a guess. Neither fight meets 05's targets everywhere:
rule 18 leaves a skilled player 8.2 to 10.4 rounds against 4 or fewer, and at 0.53 a first-timer's men lost sit inside
05's 1 to 2 on two islands, under it on two and over it on two. Turned pairs are not killed, so 05's kills target
(skilled 6, first-timer 3) moves: the sim counts no kills under rule 18, against 9 to 12.8 for a first-timer under
05's rule 2. Build step 5 measures people's hit rates and the come-back share, and only then can rule 18 replace 05's
rule 2.

**Each clever thing is shown before it costs** (his: "if the player doesn’t see it it doesn’t matter"): a pair that
tails is eyes on a ridge that keep pace for at least 4 s before it comes (guess); a pair that learned limps and watches
from farther off; the followers rise at an empty rifle's click and at a hit on the player; the town's followers are
shapes behind on the ridges; a den shows its carcass from the fence; a herd that bolts shows where a pack will come
from; an ambush hisses first.

**The plant-eaters** (his: "just because they are herbivores does not mean that they are not in on it") are the
island's eyes. A herd that sees the player bolts toward the nearest pack, and that pack comes back the way the herd
ran, 10 s later [A, guess]. Large ones hold their ground and charge, are stunned and never killed [05 rule 9].

**Rule 4 on the island.** 05's hiss for lingering in one animal's sight stays as that animal's warning, and it settles
where the player sees it when they back off [E]. The break, which brings every pack in earshot, fires only where
people stand together: at a full guest shelter's door and at the town's edge, and only after every head in sight has
turned toward the player [B].

**05's twelve rules on the island:**
- **Stand:** 1, the rifle at the door (the control room's) with 6 rounds; 3, a man for a raptor, the owner's scene, one
  hit of the player's own, large animals stunned; 5, noise at 48 m; 6, jobs, hold E 3 s; 9, large animals hold their
  ground; 11, the siren (at the plane); 12, the band's pull of 0.3 toward a middle, which moves only the island's own
  pairs.
- **Change:** 2, one hit, one raptor, may become rule 18 after build step 5; 4, the truce breaks only at a full
  shelter's door and the town's edge, after every head turns, and the hiss settles in view; 7, K of M becomes 3 of 5,
  else M − 1, at least 2, one fewer while the round runs over 25 minutes; 8, the big one is the animal the day counted
  most, with two that patrol and a posse for a plant-eater; 10, stations stay lit and their racks give once, at most
  12, and racks now stand only at the player's own stations and armouries; 12, the band keeps 1.6 rounds a raptor and
  14 at least, and the night adds no animal.

## 13. What each built thing is at night

| Built by day | In the dark |
|---|---|
| The first zone: airstrip, control room, resort, the zoo's pens | The door, the rifle and six rounds; a pair feeding by the door; the plane wrecked at the strip's far end, overrun, its sockets; the zoo's pens in their states |
| A small zoo | Its pens in their states; a job at its most-tended pen when the zone is on the list |
| Tours and the track | The track is the lit way through; the jeep shed holds a part; the zone's pairs, half near the job |
| Roam | Lit guest paths; plant-eaters that bolt toward the nearest pack |
| Hunt | Its fuel store holds a part; pairs that have been shot at |
| Stable | Its animals in a pen's three states; its workshop holds a part |
| Security station | Lit, nothing attacks inside; its rack, 05's rounds; a man waits there if the cut cut him off |
| Armoury | The heavy gun and a rack |
| Fence, moat | Part of the rating: at 6 or more the zone's pairs stay home; at 7 or more its pens hold |
| Guest shelter | Lit and shut, faces at the windows; a full one's door breaks the truce |
| Guest escape | An empty boat or jeep stand; its guests live |
| Resort | Lit ground; power for a socket; the guests not sheltered, and the pairs feeding there |
| A field | Tall cover, slow ground |
| Large plant-eaters | Hold their ground; stunned, never killed |
| Wild land | The town road crosses it; the followers come over its ridges; on a bare island, the spilled cargo |
| The town | The far way out, 2.5 km, no job; its lights on the horizon |
| The threat meter | Reads as it always did |

**The night adds nothing** [06]: every animal met was on the island at the cut.

## 14. The floor

The Ice Age is never asked until a raptor safari of 6 or more has run 3 months or the hunter has had his raptor (rule
14). So every player who reaches the Ice Age owns a pack for reasons of the day: safaris pay most, and the hunter pays
for raptors. Raptors at the cut, wild + penned, median (sim): follower 24 + 6, optimiser 18 + 6, careful 17 + 6,
neglecter 11 + 6, first-timer 16 + 6, no safari 8 + 6. Islands with 20 to 34: 17, 20, 19, 2, 16 and 2 of 20.

A player who does not keep a night's worth gets a thinner night, and the night does not fill it. The neglecter's packs
eat their prey down and starve; the player with no safari keeps raptors only in a hunt zone that hunters shoot down to
its keep. Rule 12's rounds follow the raptors met. A player who builds nothing past the landing reaches the cut at
the bell and meets 5 pairs, the zoo's raptors and the first zone's (sim). This is the floor's known weakness (section
20).

## 15. How it is taught

The order is section 2's: the crate, the letter, a zone, the switch, prey first, the rating, a resort, the red head
and the keep, the stable, the investors, the hunt, the crash, the field, the runway, the Ice Age. Each line is said
once, when the player first does the thing that makes it matter, and can be ignored. One line at a time.

Lines met only by some players (words counted):
- The crash: "Half the raptors here starved. They ate faster than the gallimimus bred." (12), when a pack that starved
  falls to half its peak; the zone flashes.
- The field: "Plant a field and the land feeds more. Takes two months." (11), after the crash line, or when a zone's
  prey arrow has pointed down two months running.
- The stable: "A stable lets guests ride the big ones, four or more." (11), at the first zone set to Roam.
- The hunt: "Hunters pay to shoot raptors down to your keep, and they sleep in your beds." (15), at the first zone set
  to Hunt; the keep appears with it if it has not yet.
- Shelters and escapes: "Guests like a way out. A guest shelter or escape adds a point." (12), at the first zone
  under 3 that has a station.
- Over 7: "Too many guns here. Guests came for the dinosaurs." (9), when a zone first rises above 7.
- The gate: "Pens this close to town get day visitors. They need no bed." (12), when pens first stand within 2 zones
  of the town.
- The restaurant: "Dinosaur on the menu! It serves six a month from above your keep." (12), when the build bar first
  lights it: the first month a pack is cut to its keep.
- The bridge: the zoo's built line, unchanged, when a letter's date passes unmet.
- The hunter (section 8): his line (21) and "He'll start smaller. Set a zone to Hunt and give him a raptor." (13).

His tower line (67 words) is the ceiling. The longest lines here are his own (39 and 21); every other is 17 or under.
The night has two lines: "Something got in there." and his "maybe I should leave one alive".

Words the screen shows, and where each is first said: **ours** (the crate line; hovering the first zone shows "Ours",
the town "Town", the strip "Airstrip"); **zone** (its line, at the first hover of wild land); **Locked, Tours, Roam,
Hunt** (the switch; hovering each says what it builds); **security rating** (his word; the chip, with the advisor's
line); **Station, Fence, Guest shelter, Guest escape, Moat, Armoury** (each on its button with its "+N" and price);
**track, resort, beds, stable, field, runway, airstrip** (plain words, each in its line, on its button or in the
letter); **keep** (the only coined word, with its line at the first red head or the first Hunt); **Can be hunted**
(plain words, on a large animal's card in a hunt zone); the refusals **NOT NEXT TO OURS**, **NOT OURS YET** (built)
and **NEED $604M** (built: the cash refusal). The month's bar under "Month 3" is the zoo's built day bar. The sim's
own words (count, unit, eldest, den, leader, posse, held, N, M, K) never reach the screen.

## 16. Kept, reworked, deleted; new art

- **Kept:** the zoo (rounds 1 to 3) with its parcels (`ROUNDS[].maxX` and `BRIDGE.columns` for those rounds, his "two
  nearby plots"); the advisor and the letters' parties; the bridge; the Ice Age's parts and N; the cut at the bell;
  R149's own animals along the way; the threat meter; Large and Colossal marks; names and paint; 05's rules as section
  12 lists them.
- **Reworked:** rounds 4 to 6 become the island's letters: the licence becomes the lease and brings the Act as built;
  the Tourist Board stays, asking beds; the investors ask the third. The Ice Age moves from a staked square to a high
  zone. The cut (`cut.ts` reads an `FbPark`) cuts from an island. The morning after (`morningAfter(park: FbPark,
  night: NightReport)`) reads the island, the town as an escape with the strip shut. 05's shelter door becomes the
  plane's door. The band's choice of jobs becomes the day's count. The three test parks are frozen as saved data
  before step 7 (section 19).
- **Deleted,** each with its step and what reads it:
  - Rounds 4 to 6 as rounds, their parcels' columns (`ROUNDS[3..5].maxX`, `BRIDGE.columns` past round 3), the
    headline's scene ask and the IPO: step 7. Read by `park.ts` (`inParcel`, `maxXOf`), `iceAge.ts` (`ICE_AGE_FROM`),
    `shown.ts`, `fbView.ts`, `day.ts`, `players.ts`, `fbScene.ts`, the day scene and their tests.
  - `addedRaptors05`, the compys and `LATE_PARK`'s added grounds: step 7, for island parks only. Every real park at
    the cut owns no ground today (only `latePark` calls `layGround`), so these fill its night until the island's own
    packs do (`band.ts` `ownsItsNight`, `generate.ts` compy). The frozen test parks keep theirs.
  - `freeGrounds`' placement on one site and the night on one 600-cell site: step 4 (about 50 files read `SITE` or
    `FB_SITE`).
  - The open park after the bell: step 8.
- **New art** (from the art job): the island in the fixed view, zoomed out, with zone edges (dashed wild, solid ours);
  wild ground for grass, forest, scrub, beach and high land; the town's houses and its lights at night; the airstrip
  along the first zone, the runway and a plane with sockets, whole, wrecked and overrun; a resort; a jeep, its track
  and its shed; a hunt zone's fuel store; a stable with stalls and a workshop; a guest shelter; a guest escape (a boat
  or jeep stand); a fence and a moat on a zone's edge; pens dressed for each land; the sign (prey and meat-eater
  heads, a red head, arrows of one size, "Keep − +" off and set); the rating chip and its card; the switch's four
  icons with price and pay; the build bar's "+N" marks; a field of plants; a gallimimus herd; the "Can be hunted"
  tick; a restaurant; the hunter; spilled cargo; a pen dug out from inside, a pen broken in with a carcass, a held
  pen, an animal going in and out of its pen; a limping raptor.

## 17. 06's decisions marked mine, one by one

Section 9's twelve:
1. The zoo is 04's first three rounds, and the Act lives there: **stands in part**. The zoo is rounds 1 to 3. The Act
   arrives as built with the licence, round 4, which this design makes the lease; a player who waits at the zoo
   builds under it, and the island is free of it.
2. The threat meter stays all game and never warns: **stands**.
3. Two towers sharing one animal lose nothing: **stands**; the island does not touch towers.
4. Staying at the zoo earns the island's starting money: **stands**, measured: $60M at month 7 against $131M to $151M
   at month 12, at the cost of the Tourist Board's first date (sim).
5. The island's number is resort beds filled a month: **stands**: 30, 100 and 200, hunters in resort beds counted.
6. The attack at the click that allocates the Ice Age zone: **stands, moved one step**: the click on the zone's Nth
   part, N from the ratings and shown nowhere.
7. The airstrip's repairs are 05's jobs in built zones, picked by time spent: **stands, sharpened**: seconds, never a
   zone twice, none where the player wakes, the leader's zone always on the route, spilled cargo on a bare island.
8. The night adds nothing, even on a thin park: **stands** (section 14 says what a thin park meets).
9. A hit that does not kill turns the animal and its pack: **stands as a proposal**, rule 18, undecided against 05's
   rule 2 until build step 5 measures the come-back share and people's hit rates (section 12).
10. The truce is drawn by people standing together: **overturned in part**: on the island nobody stands with the
    player except at a full shelter's door and the town's edge, so the break fires there only, after every head
    turns.
11. The radio and the operation are not built now: **stands**.
12. Rivals are text: **stands**. The egg-price drift is dropped: a stranger met it as an unexplained rise.

Section 7's four items: the airstrip wrecked and mended in built zones **stands**, now overrun; the tour **stands**;
the town **stands**, its cost measured as a range; a zone at night is its day setting **stands** (section 13). Item 6,
distance: settled by zones a quarter of the zoo's site and a loop from the first zone; no vehicle at night.

Section 7a's nine rules of thumb: 1, two kinds of enemy, **stands**; 2, attention becomes importance, **bettered**
(seconds, the eldest of a herd can lead, the leader's zone always repaired); 3, three states, **bettered** with the rule
for which pen gets which; 4, they do not want a fight, **stands as a proposal** (rule 18); 5, seen or it did not
happen, **stands**, with a tell for each thing; 6, staff are the target and guests are food, **bettered**: pairs
feeding on guests stay at the resorts; 7, people together draw all, **overturned in part** (decision 10); 8,
plant-eaters are in on it, **bettered**: a herd bolts toward the nearest pack; 9, nothing is explained, **stands**.

06's guesses: 8 by 6 zones **stands**. A zone the size of the zoo's first site: **overturned**, a quarter of it, so a
leg is a walk. A month about a minute: **overturned**: a first-timer's island month is 2.4 to 2.9 minutes (sim). One
airstrip **stands**, the runway its upgrade. The sign of three counts with an arrow each: **overturned**: two counts as
heads with arrows, a red head for a raptor the herd cannot breed for, no plants count.

## 18. The decisions that are yours, for the owner to overturn

1. The first zone, its airstrip, control room and resort stand at the landing, and the first act is dropping a crate.
2. A zone is a quarter of the zoo's site, 360 by 240 m at night, so the night walks.
3. The switch raises the track and a resort, and shows each setting's price and pay a month before the click.
4. One herd and one pack a zone; the keep is the one number the player sets, and it cuts the pack to that number.
5. Asks of 30, 100 and 200 guests in beds a month from the council, the Tourist Board and the investors; the
   council's date counted from the landing, the others from the lease.
6. The rating's parts, the comfort curve that makes 3 to 7 best, and the breakout bill falling to nothing at 7.
7. Tours is the best money on most land; the others win by place (locked by the town, hunt in far forest) or by
   animals (roam with large plant-eaters and a stable).
8. The Ice Age asked only after a raptor safari or the hunter's raptor, and cut at its Nth part.
9. The hunter's ladder ends at the T. rex; a safari player meets the T. rex through the investors.
10. Attention in seconds, the zoo's count carried in the crates, and the eldest of a herd or pack able to lead.
11. Repairs: the leader's zone always, the top zone of each setting, 3 of 5, one fewer over 25 minutes, spilled
    cargo on a bare island.
12. Rule 18 or 05's rule 2, chosen at build step 5 by measured hit rates and come-back share; 05's racks meanwhile.
13. Racks only at the player's own stations and armouries.
14. Pens hold at 7; a zone's pairs stay home at 6; 05's pull kept.
15. The truce breaks only at a full shelter's door and the town's edge.
16. Six in ten pairs follow a run for the town, which is walked; the strip shut two months after.
17. The Act arrives with the licence, which is the lease.
18. Egg prices stay fixed.
19. His items set aside, each with its reason: "You can choose to allow dinosaurs to breed freely": every open zone
    breeds and a locked one does not, so the setting is the choice, and the keep is the limit. "if the space is too
    small": zones are one size; their land and fields set how much they feed. "there's a cheevo for that": no
    achievement is designed for buying the town; its price is the goal. "introduce certain plants": one kind of field.
    "grow up in a few months": the young count as grown the next month, to keep one count a kind. "a small zoo that's
    themed to go with the area": the theme is a picture with no rule. "serve dinosaur in your restaurants!": kept,
    and it earns nothing in play.
20. "DinoTopia" stays his decision; it appears nowhere in this design.

## 19. Build order

Each step ends in a check that can fail and in a publish playable from its first screen to its last. The six rounds
live today stay the game until step 10. The night as built (05 and the three test parks) stays playable at every step.

1. **The island's core as pure functions**: zones, prices, the herd's step with rule 8's keep, the sign's suggestion
   and red heads, guests, the rating and its bill, the letters, the count of attention, in `src/core/island/`, from
   the sim's rules. Check: a table tool prints section 6's three herd cases and the sweep to the head, and fails
   otherwise. Publish: the six rounds, unchanged.
2. **An island cut with 05's rules, on today's site.** An island at the cut becomes a night level (today
   `generateBreachLevel` takes a `PublicPark`): 2 by 2 zones of 360 by 240 m, the 720 by 480 m site the generator takes
   now, the airstrip and the control room in one zone, 05's rules unchanged. Check: the night bot's minutes on 20
   prebuilt islands sit within a fifth of island.mjs's prediction for each (on 2 by 2 zones with the strip where the
   player wakes: skilled 15.2 [11.5 to 17.3], first-timer 15.4 [12.4 to 17.7]; sim's own check), and every animal placed
   is one the island owns. Publish: the six rounds; the test door gains "an island at the cut".
3. **Rule 18 as a choice at the test door.** A wound, a pair that runs and follows, followers that rise at an empty
   click or a hit on the player (today `FODDER.roundsToDrop` is 1, and nothing wounds or follows). Check: on 20 bot
   nights a turned pair comes in only on easy prey, and the night's log shows each tell before each attack. Publish:
   as step 2, with the fight to choose.
4. **Leaders, pens and the plane.** Leaders that patrol between their pens and the jobs, the three pen states in
   placeholder art, the plane's sockets and the overrun strip. Check: on 20 prebuilt islands each pen's state matches
   section 3's rule 17, and the bot sees each of the three states. Publish: as step 3.
5. **People's hit rates and the come-back share.** Two cold strangers play prebuilt islands, half their nights under
   each fight. Their hits a shot and the share of turned pairs that come back choose the fight and set the racks.
   Check: two more strangers, fresh, play the chosen fight; their men lost sit in 05's 1 to 2 on a first night. Two
   people cannot tell 0.8 from 1.6 rounds a raptor, so the racks are set from the measured rates through island.mjs.
   Publish: as step 4.
6. **A night level past one site**: the site's size out of the constants (about 50 files read `SITE` or `FB_SITE`), a
   shortest-path search with a heap (`generate.ts` line 261 scans every cell), the walk graph. The level is the built
   zones and their ring; its bounding box is 6 to 12 of today's sites (median 10), 2.1 to 4.1 million 1 m nav cells
   against 0.35 million today. Check: on 20 scripted islands at the cut every animal placed is owned, every job and
   the town are reachable, the bot's minutes sit within a fifth of section 20's rows, and frames a second at 3 km are
   no lower than today's on one site on the same machine. Publish: as step 4, with full-size islands at the test door.
7. **The island screen, locked only**: the map, the landing with its first zone standing, taking zones, crates as
   pens, the council's letter, the bridge, the month to move. Check: a scripted follower meets the council by month
   4 through the screen's own clicks on 15 seeds of 20 (10 since R171's tower view moved the follower's zoo: it buys no
   raptors in Series B on half the seeds, and step 7's follower only opens its crates); the words check passes. Publish: the six rounds; a test entry
   starts on the island.
8. **Open land**: the switch with its prices and pay, herds, the sign with heads, arrows and the keep, fields, the
   rating chip, its card and the "+N" pieces with prices, the stable, the Tourist Board. Check: the herd cases and the
   sweep through the screen's state, and two cold strangers (not the prototype's) take, stock and set a zone with no
   instructions, with none of the prototype's stalls (section 21). Publish: as step 7.
9. **The three test parks frozen.** `parkAtTheCut` builds them today by playing rounds 1 to 6
   (`referenceParks.ts`: `parkAtRound(seed, player, CUT_AFTER_ROUND + 1)`). Save them as data; move their 23 tests, 44
   tools and the test door onto the saved parks, and point proxy.mjs's CORE, island.mjs's NIGHTS and
   `research/night/core-facts.ts` at them. Check: the saved parks equal today's built ones field by field, and every
   test and tool passes unchanged. Publish: the six rounds.
10. **The island replaces rounds 4 to 6**: hunts, the hunter, the restaurant, the T. rex, the investors, the Ice Age
    zone, the cut, the night over the island from the save's count, and the morning after on the island. Check: all
    six scripted players reach the cut through the screen with every median within a fifth of section 20's rows, and
    inside the row's range where the row prints ranges (R166 (2), core seventeen); the
    morning's frames after the plane and after the town; today's surprise checks pass. Publish: the zoo, the move, the
    island, the night and the morning. **Here the island replaces rounds 4 to 6.** The day before, a player meets the
    six rounds as live, the Ice Age on the site, the cut and the night on one site. The day after, the same zoo, the
    clock and the choice of month, then the island to the cut, the night over it and its morning. A save made in
    rounds 4 to 6 opens at the lease with the zoo it holds.
11. **Building on after the morning**; the open park deleted. Check: a scripted player builds after the morning and
    the mammoths land. Publish: the whole game.
12. **The art** replaces the placeholders. Check: the art job's own.

## 20. The simulation

`round-5/synthesis/sim.mjs` plays these rules from the landing to the cut on 20 seeds for six players, then the night
with `../research/night/island.mjs` (the tour, the fights, the town) and `../research/night/proxy.mjs` (05's targets).
Its table, as printed:

```
  -- the herd
  prey first, then raptors, held by the sign                                 pack 10-12 from month 8, prey 20+       met: 42/11 50/11 59/11 67/11 73/11
  raptors first                                                              pack under half in 2 months             met: 0/6 0/3 10/1 13/1 17/1
  a pack left alone                                                          peak 24+, then 6 or fewer in 12 months  met: peak 43 at month 10, low 5
  in play: seeds where a pack starved to half (from 8+)                      readers few; neglect many (core seventeen)  0/20 | 0/20 | 0/20 | 20/20 | 19..20/20 | 0/20
  -- the economy and the security rating
  money at the landing $M (moved at month)                                   report                                  60 (7) | 151 (12) | 131 (12) | 60 (7) | 34 (4) | 60 (7)
  first two zones 4+ zones from town (forced by rule 2)                      18/20+ (core seventeen)                 20/20 | 20/20 | 20/20 | 20/20 | 20/20 | 20/20
  earned a month at months 3, 6, 12 ($M)                                     rises from cheap land                   6,10,40 | 10,32,76 | 9,26,49 | 6,25,36 | 5,9,30 | 8,19,28
  zone-months locked/tours/roam/hunt %                                       each 5%+ (optimiser)                    39/45/8/9 | 33/38/14/15 | 41/44/2/13 | 30/39/20/11 | 42/45/6/7 | 35/0/44/21
  most $M a month by land, each row its own stock                            each of four best somewhere             grass safari: tours 28.7; forest: hunt 8.3; scrub: tours 5.8; grass, triceratops: roam 11.9; by the town, the zoo's pens: locked 17.4
  same animals on 5 lands x 6 distances: best                                each of four best somewhere             locked 6, tours 20, roam 0, hunt 4 of 30
  income %: tours/roam/locked/hunt/kitchen/sales/quest                       tours largest, 35-70%                   56/2/23/11/0/4/0 | 44/9/25/21/0/2/0 | 52/0/27/18/0/3/0 | 63/14/23/0/0/0/0 | 60/0/30/0/0/0/0 | 0/39/20/28/0/0/13
  rating of zones with animals at the cut [10th-90th]                        the aim: 3 (careful 7) (core seventeen)  3..4 [1..2-5] | 3..4 [2..3-5] | 7 [2..3-7] | 4 [1..4-5] | 3 [0..1-4] | 4 [3-5]
  one safari: ratings with most guests; most $ less build                    inside 3-7                              guests 4-6; money 4-6; at 0: 35% of the guests
  letters met by the date: council-Board-investors (open at the cut counts)  follower 12-16 of 20 each (core seventeen)  16..20-12..16-20 | 20-14..17-20 | 19..20-0-18..20 | 16..20-17..20-11..16 | 15..20-10..13-20 | 20-13..20-20
  hunter: seeds he came; his steps paid                                      the no-safari player meets him (core seventeen)  0; 0 | 0; 0 | 0; 0 | 0; 0 | 0; 0 | 20; 4
  cut: month [range]; by part/bell                                           months 12-24; by part (core seventeen)  16..17 [13..15-18..20] 20/0 | 13..14 [11..12-14..16] 18..20/0..2 | 15 [14-15..17] 18..20/0..2 | 13..17 [12-22] 11..16/4..9 | 16..18.5 [13-19..20] 20/0 | 15..15.5 [10..11-15..19] 20/0
  -- the night as a tour
  zones built; K of M; seeds a part fewer; % attention route/wake            repairs where the time went (core seventeen)  4..5; 2..3/3..4; 9; 59/20 | 5; 3/4; 4; 63/20 | 3; 2/2; 1; 63/22 | 5; 3/4; 8; 49/25 | 4; 2/3; 3; 57/24 | 3..4; 2/2..3; 17; 51/19
  leader's zone on both routes (forced by rule 16); top zone on sk route     20/20; most                             20/20; 20/20 | 20/20; 19/20 | 20/20; 19/20 | 20/20; 18/20 | 20/20; 17/20 | 20/20; 20/20
  settings of the sk route's repairs, commonest                              follows the time spent                  th:5 | thr:5 | th:9 | tth:4 | th:7 | hr:16
  night minutes, skilled [10th-90th]                                         15-25                                   20.4 [15.3-23.6] | 20.9 [18.2-24.2] | 18 [14.2-22.4] | 21.1 [17.9-24.7] | 17 [14.5-22.8] | 18.4 [15.6-23.9]
  night minutes, first-timer [10th-90th]                                     15-25                                   21.3 [15.6-26.5] | 21.4 [18.5-25.3] | 18.3 [14.4-24.2] | 22.7 [18.5-26.9] | 18.6 [15-27] | 18.7 [15.9-24.2]
    first-timer, island.mjs's own low-high (medians); worst seed's high      report                                  17.3-24.5; 32.8 | 17.2-24.7; 30.2 | 14.9-20.9; 28.1 | 18.2-26.1; 33.7 | 15.2-21.2; 31.1 | 15.3-21.4; 28.9
  pairs in reach of the sk route: before > after the pull [10th-90th]        10-17 (need.md)                         12 > 12 [11-13] | 10 > 11 [11-12] | 7 > 7 [5-8] | 9 > 9 [9-11] | 9 > 10 [8-12] | 6 > 7 [7-10]
  -- the animals at the cut
  raptors wild + penned                                                      20-34 (core seventeen)                  19..25+6 | 18+6 | 14..17+6 | 11+6 | 19..22+6 | 8+12
  seeds with 20-34 raptors                                                   18/20 (neglect: say) (core seventeen)   16..19/20 | 18..20/20 | 11..17/20 | 1..6/20 | 11..15/20 | 10..18/20
  leader: commonest (seeds); a zoo animal; an eldest                         the most-tended lead (core seventeen)   veloc 19..20; 0..20; 0..20 | veloc 14..20; 19..20; 0..1 | veloc 19..20; 19..20; 0..1 | veloc 10..20; 17..20; 0..3 | veloc 14..20; 5..20; 0..15 | veloc 13..19; 3..16; 3..17
  pens at night held/den/out                                                 all three seen (core seventeen)         0/2/5..6 | 0/1..2/6 | 4/0/2..3 | 0/2/5..6 | 0/2..3/4..6 | 0/1..2/6..7
  -- the two fights: ft rounds left/men/lost of 100; sk rounds left/men
  05: one hit one raptor, racks 1.6 a raptor                                 ft 0-3 left, 1-2 men, 20; sk 4-, 0-1    0/3.1/24; 6.4/0 | 0/3.5/29; 6.4/0 | 2.1/0.3/0; 8.3/0 | 0.8/0.4/1; 8.3/0 | 0/1.8/9; 6.9/0 | 0/0.4/1; 10.1/0
  rule 18: a wound turns the pack, racks 1.6                                 same                                    2.7/2.4/15; 8.2/0 | 2.7/2.5/16; 8.2/0 | 5.6/0.5/1; 9.4/0 | 5.1/1.2/4; 9.3/0 | 4.6/1.8/9; 8.5/0 | 5.3/0.6/1; 10.4/0
  rule 18, racks 0.8 a raptor                                                same                                    2.7/2.5/16; 8.2/0 | 2.7/2.5/16; 8.2/0 | 2/1.5/6; 7.1/0 | 2.3/1.9/10; 9/0 | 2.7/2.1/12; 8.1/0 | 1.9/1.5/6; 7.1/0
    ft hitting 0.3: 05, racks 1.6                                            same                                    0/6/63; 6.4/0 | 0/7.3/75; 6.4/0 | 0/2.7/19; 8.3/0 | 0/3.7/32; 8.3/0 | 0/5.9/61; 6.9/0 | 0/3.1/24; 10.1/0
    ft hitting 0.3: rule 18, racks 1.6                                       same                                    0/4.8/47; 8.2/0 | 0/5.2/53; 8.2/0 | 2.7/1.5/7; 9.4/0 | 1.8/2.2/13; 9.3/0 | 0.9/3.4/29; 8.5/0 | 0.9/1.8/9; 10.4/0
    ft hitting 0.3: rule 18, racks 0.8                                       same                                    0/7.5/77; 8.2/0 | 0/6.9/71; 8.2/0 | 0/4.4/42; 7.1/0 | 0/5.8/59; 9/0 | 0/6.5/68; 8.1/0 | 0/4.4/42; 7.1/0
    ft hitting 0.3: rule 18, a turned pair comes back 0 ; 0.5                same                                    2.1/12 ; 9.2/88 | 2.2/13 ; 9.9/91 | 0.1/0 ; 3.7/32 | 0.2/0 ; 5.4/54 | 0.8/2 ; 7.5/76 | 0.1/0 ; 4.3/41
    ft hitting 0.18: 05 ; rule 18 (men/lost)                                 same                                    9/87 ; 7.6/78 | 10.1/91 ; 9.1/87 | 5.2/53 ; 3.2/26 | 6.6/69 ; 4.6/45 | 9/87 ; 7.4/76 | 5.2/53 ; 4.1/38
    raptors killed, ft/sk: 05 ; rule 18 (no leap kills counted)              ft 3, sk 6 (05)                         12.8/11.2 ; 0/0 | 11.5/10.2 ; 0/0 | 9.1/6.5 ; 0/0 | 11.7/8.4 ; 0/0 | 12.2/9.3 ; 0/0 | 9/6.5 ; 0/0
  proxy, 05's targets: ft lost/sk lost; ft men; met                          ft 20-, sk 5; ft 1-2                    1/0; 0.5; 5/9 | 1/0; 0.4; 5/9 | 0/0; 0.2; 5/9 | 1/0; 0.3; 4/9 | 1/0; 0.4; 5/9 | 0/0; 0.2; 5/9
  -- the run for the town
  km; ft min/men/lost; sk men/lost                                           deadlier than the tour                  2.5; 24/11.7/95; 1.8/9 | 2.5; 23/7.8/79; 1/3 | 2.5; 23/6.3/65; 0.6/1 | 2.5; 23/4.7/46; 0.2/0 | 2.5; 23/7.8/79; 1/3 | 2.5; 23/3.1/25; 0/0
    ft men/lost if 0.3 ; 1.0 of the pairs follow (walked)                    report                                  4.7/46 ; 21.9/100 | 3.1/25 ; 15.6/99 | 1.2/5 ; 13.3/98 | 0.9/3 ; 9.4/89 | 1.8/9 ; 15.6/99 | 0.9/3 ; 6.3/65
  the morning after: strip shut, $M                                          more than a month                       142 | 152 | 107 | 93 | 62 | 106
  -- the day's length
  first-timer's minutes to the cut [range]                                   60-100                                  72 [67-77] | 78 [72-79] | 73 [71-75] | 70 [64-75] | 70 [62-74] | 72 [71-73]
  seeds with 3+ months and no click (longest)                                none over 3 (core seventeen)            0 (0) | 0 (0) | 0 (0) | 4..8 (6..8) | 0 (0) | 0 (0)
  night level in today's 600-cell sites                                      report                                  6.3 | 5.3 | 5.5 | 5.9 | 5.4 | 7
  Route letters: t tours, r roam, h hunt, l locked. The sk minutes are the shortest round holding the leader's zone.
  A follower who paints a zoo plant-eater every month: it leads on 20 of 20 seeds (diplodocus on 20), with a posse on 20.
  A bare island (crates penned, nothing past the landing): cut by bell; 2 parts in wild zones; night sk 15.6 [15.6-19.4], ft 15.9 [15.9-19.7] min; pairs 5; ft men 1.6.
```

Columns: follower | optimiser | careful | neglecter | first-timer | no safari. "Rule 26" in the sim's code is this
document's rule 18 (C's number); the table prints rule 18. The first-timer's day is the zoo's 24 minutes, the move, and
the island (research: day.md and data/README.md for the zoo; the island's minutes a click and a new thing are
guesses). That rests on one stranger: stranger I took 73 minutes for rounds 1 to 3, which would put the day near 117.
Counted by clicks, the island to the cut is 37 clicks over 17.5 months; doubling any per-click, per-month or new-thing
time gives 73 to 81 minutes. Between clicks the player watches the month run, the signs' arrows and the beds.

**What R161 moved** (the rules in `src/core/island` with the council's $12M grant and Hunt's keep, on the research
zoo as the table above; `node tools/island-table.ts`). Hunt's keep moves no row: every scripted player sets its own
keep with the zone. The grant moves these, the rest are as printed (R161):
- earned a month at months 3, 6, 12: careful 9,26,50; first-timer 5,9,33.
- zone-months locked/tours/roam/hunt: follower 38/44/8/9; first-timer 41/47/6/7.
- income %: neglecter 62/14/23/0/0/0/0; first-timer 59/0/29/0/0/1/0.
- rating at the cut: follower 4 [2-5].
- letters met by the date: first-timer 19-12-20 (the Tourist Board on 12 seeds, was 10).
- cut: first-timer 16.5 [14-19].
- zones built; K of M: follower 6; 3/5; first-timer 5; 3/4.
- raptors wild + penned: first-timer 17+6.
- leader: neglecter veloc 16; first-timer veloc 19; 5; 15.
- seeds with 3+ months and no click: neglecter 3 (3).

**What core sixteen moved** (core sixteen; `node tools/island-table.ts`, and `--without` for the rows before its two
lights, section 2). The lights move these rows, the rest are as R161 printed them:
- council met by month 4: first-timer 19 of 20 (was 20).
- earned a month at months 3, 6, 12: first-timer 5,9,31; no safari 8,19,29.
- zone-months locked/tours/roam/hunt: follower 38/45/8/9; first-timer 42/46/5/7.
- income %: first-timer 63/0/29/0/0/0/0.
- rating at the cut: follower 4 [1-5].
- letters met by the date: follower 20-12-20; neglecter 20-19-14; first-timer 19-15-20 (the Tourist Board on 15 seeds).
- cut: first-timer 16 [14-19].
- zones built; K of M: first-timer 4; 2/3.
- raptors wild + penned: first-timer 22+6; seeds with 20 to 34 raptors: first-timer 19 of 20.
- leader: follower veloc 20; 3; 17; neglecter veloc 15; 15; 5; first-timer veloc 15; 6; 14.
Six rows sit more than a fifth from this section's: the rating's 10th percentile, the letters met, zones built, raptors
wild and penned, the leader, and the months with no click. Each is the row that is wrong, not the rule: the rating and
leader rows are small whole numbers on few seeds, where one step is a fifth; the letters, zones and raptors rows moved
toward the rules' targets (the Tourist Board met more, raptors inside 20 to 34); the neglecter's longest wait of 3
months is R161's own. Every player reaches the cut through the screen's own clicks (`islandClick`; 07 step 10's check,
`playToTheCut` in `src/core/testing/islandPlayed.ts`), and that moved no row (core sixteen).

**What core seventeen rewrote** (R166 (2): "where its rows are small whole numbers they become ranges measured from
the rules as built, and step 10's check reads 'inside the row's range'"). The twelve rows that count seeds, heads,
zones, months or ratings are rewritten in the table above, each marked "(core seventeen)" in its target: each number
is its least..most over five sets of twenty islands, the research zoo on seeds 1 to 20 (the check's own set) and
today's zoo on seeds 1 to 20, 21 to 40, 41 to 60 and 61 to 80 (`node tools/island-table.ts --ranges`), a single number
where all five agree; where 07's cell printed more of the simulation's numbers than the rules make (the night's: seeds
a part fewer, attention), those stay as printed and are not checked. `node tools/island-table.ts` reads such a row as
met when every number of the rules' row lies inside its range, flags one that does not "OUTSIDE" and exits 1; the
money and share rows stay the simulation's, read within a fifth. The simulation printed, before (follower | optimiser
| careful | neglecter | first-timer | no safari):
- seeds where a pack starved: 0/20 | 0/20 | 0/20 | 20/20 | 20/20 | 0/20.
- first two zones 4+ from town: 20/20 for all six.
- rating at the cut: 4 [3-5] | 4 [3-5] | 6 [2-7] | 4 [4-5] | 4 [1-5] | 4 [3-5].
- letters met by the date: 19-12-20 | 20-19-20 | 20-0-20 | 19-19-14 | 19-10-20 | 20-0-20.
- hunter: 0; 0 for five players, 20; 4 for the player with no safari.
- cut: 17 [14-19] 20/0 | 13 [12-14] 20/0 | 15 [15-15] 20/0 | 14 [12-22] 14/6 | 17.5 [14-19] 20/0 | 19 [19-19] 20/0.
- zones built; K of M: 5; 3/4 | 5; 3/4 | 4; 2/3 | 5; 3/4 | 4; 2/3 | 6; 2/5.
- raptors wild + penned: 24+6 | 18+6 | 17+6 | 11+6 | 16+6 | 8+6.
- seeds with 20 to 34 raptors: 17/20 | 20/20 | 19/20 | 2/20 | 16/20 | 2/20.
- leader: veloc 20; 4; 16 | veloc 20; 20; 0 | veloc 20; 19; 1 | veloc 15; 16; 4 | veloc 19; 8; 12 | veloc 19; 0; 20.
- pens at night held/den/out: 0/3/6 | 0/2/6 | 4/0/2 | 0/2/7 | 0/3/6 | 0/2/5.
- seeds with 3+ months and no click: 0 (0) | 0 (0) | 0 (0) | 3 (4) | 0 (0) | 1 (3).
The simulation's figures that fall outside the rules' ranges are where its forecast and the rules as built part: the
first-timer's cut (17.5 against 15 to 16) and raptors (16 against 22 to 23, core sixteen's lights), the first-timer's
packs starved (20 of 20 against 17 to 19), the no-safari player's K of M (2/5 against 3/5). The leader's and the rating's ranges are wide because today's zoo and the research's land different
pens: the follower's zoo animal leads on 3 to 20 seeds of 20.
Two mends of core seventeen moved these rows, and the ranges above are measured again with both (the five sets
again). Riding (ISLAND_RIDING, step 2: Roam raises the stable with it, riders draw half as much again): the follower's
cut by part/bell 20/0 became 18..20/0..2 (on two seeds of the research zoo the bell came before the last part, the
stable's price spent), the neglecter's commonest leader 15..20 became 14..20. Dearer eggs (ISLAND_EGGS, step 3: a head
costs more the more of its kind the island keeps loose): the follower's cut 19..20/0..1 in months 15..17, the
neglecter's seeds with 20 to 34 raptors 1..3 became 2..6 and its longest stretch with no click 0..3 months 0..4, the
follower's pens out at night 5..6 became 6..7. Undo either and its rows go back.
Core eighteen moved them again, and the ranges above are measured once more (the five sets, at lane/core e051a97c):
R171's tower view [5, 7] moves the zoo each player lands with, and three island mends of its own move the island.
The investors' letter asks for three zones beside the town (ISLAND_TOWN, players.ts townClicks): the follower's
Tourist Board letter met 11..18 became 8..14 and its cut 15..17 became 17..18, and the player with no safari, beside
the town by the Tourist Board's letter, has nothing left to click for three months or more on 16..19 seeds of 20
(0..3 before; with ISLAND_TOWN at its undo, 1 of 20: .audit/c18/nosafari.ts). Hunt's guns (HUNT.party 3) and the pen
tours (ISLAND_PEN_TOURS) move the counts less. Undo any and its rows go back.
Core nineteen moved them once more (the five sets, at lane/core 2592f49c and after): the council asks 27 and grants
$18M (LETTERS; R171's crates drew 27 to 29 on six seeds), so every player meets it on 15..20 seeds and opens the Tourist
Board's letter sooner (the follower's 12..16, its cut 16..17); a letter missed after its bridge pays the bridge back
(ISLAND_MISS); and the no-safari player, in a month with nothing else to click, takes the buy the screen names as
lifting guests most (IslandView.holds, PLAYER_RULES.readsLift): mostly raptors in pens beside its resorts, so its
months with no click fall to none, its raptors at the cut to 8 wild and 12 penned, and it meets the Tourist Board on
13..20 seeds where it met it on 0..2 (refusing safaris no longer costs that date). Undo any and its rows go back.

**What the simulation made me change.**
- The Tourist Board's ask rose from A's 95 to 100: with the landing standing and the switch raising the resort, beds
  fill sooner, and at 95 the follower met it on 19 seeds of 20, past 04's 60 to 80%.
- E's rule that no two repairs touch was tried (`--spread`) and dropped: the nights ran no shorter, and the neglecter's
  route held less of its day's count. Repairs take the top zone of each setting instead.
- One part fewer while the round runs over 25 minutes was added: without it the player with no safari ran 27.1
  minutes skilled and 28.1 first-timer (median).
- Two rack rules were tried and dropped: racks that top the rifle up to six (`--topup`), and racks of 0.8 a raptor,
  which lose a first-timer at a stranger's 0.3 4.4 to 7.5 men (table).
- A's crate count of 2 a star made a zoo animal lead on every seed; at 0.7 a star the zoo animal leads where the
  player keeps tending it.
- Answering the reviews: rule 8 now cuts the pack to its keep, as the sim and the prototype played it. The suggested
  keep is C/10, because C/8 held 3 starts of 12 on bare grass. The red head counts raptors beyond the prey's births,
  and the sim's readers act on it. A crash is a pack that starved; the follower's 7 seeds of 20 before were its own
  raptors moved to a hunt zone. 05's pull is back. A bare island has a night (it threw before). The airstrip's other
  pairs wait at the plane, the town uses the tour's come-back share, and the follower now meets the Tourist Board on
  12 seeds of 20 (it was 16).

**What is not shown, said plainly.**
- Rule 18 against 05's rule 2 rests on the come-back share, a guess (section 12).
- The skilled player keeps 6.4 to 10.4 rounds (05's target: 4 or fewer). At the fitted 0.53 a first-timer loses 0.3
  to 3.5 men under 05's rule 2 and 0.5 to 2.5 under rule 18 (target 1 to 2).
- Pairs in reach after the pull: 7 to 12 by player, under need.md's 10 to 17 on three players' islands.
- The sim turns only the pair hit; rule 18's zone-wide turning and following are not simulated.
- The proxy meets 4 or 5 of 05's 9 targets on every island. It is fed the sim's pre-picked raptors as one group spread
  evenly beside a made-up walk with stations spread along it, and walks of 1.58 to 3.08 km, outside R99's 1.5 to 2.1
  on many seeds, so its walk, gap and quiet targets are artefacts of that feed.
- Islands with 20 to 34 raptors: 2 of 20 for the neglecter and for the player with no safari.
- The first-timer's night runs past 25 minutes at the 90th percentile on four players' islands (25.3 to 27.0).
- The rating's band of 3 to 7 is typed in (section 10).
- The neglecter's island has stretches of 4 months with no click on 3 seeds of 20.
- A stranger set up a zone in the prototype (section 21); the full first hour has had no stranger.

## 21. The zone, frame by frame

A stranger, no instructions, at month 3 with the Tourist Board's letter open. Words on screen are counted; the
assistant's lines (section 2) are apart and can be ignored. Two strangers played a prototype of these frames
(`round-5/prototype/zone.html`; their accounts in `round-5/strangers/`). Both took, stocked and set a zone on the first
try within 88 seconds; the fixes below come from where they stalled.

1. **The map.** Our zone solid-edged; wild zones dashed, each with its ground drawn. Top bar: "$41M", "Month 3",
   "Tourist Board: 34 of 100 guests in beds a month by month 12" (1 + 2 + 13 = 16 words). Hovering a wild zone:
   "Grass $4M" (2); our zone: "Ours" (1); the town: "Town" (1). Can go wrong: clicks the town: "NEED $604M" (2); a
   zone not touching ours: "NOT NEXT TO OURS" (4).
2. **Taking it.** One click, no confirm (the hover gave the price). The edge turns solid, money drops by $4M with the
   coin sound, and the switch appears beside the zone, inside its own diamond's edge: Locked lit, and each other
   setting with its price now and its pay a month, "Tours −$4M +$0M a month", "Roam −$1M +$0M a month", "Hunt −$1M
   +$0M a month" (1 + 3 × 5 = 16). An empty zone pays nothing on any setting. No chip yet.
3. **Stocking.** The animal bar: "Gallimimus 12 $12M" (3), "Velociraptor 6 $12M" (3), and the crates by name. Drop
   the gallimimus: they scatter, and the sign rises: twelve small heads and an arrow up (no words). The switch's pay
   figures change: Tours "+$4M a month". At the month's end the chip appears: "Security 4" (2), with its line.
4. **The switch.** Hovering Tours shows what it builds, "Builds a track" (3), the top bar's guests as they would be
   next month and the chip's new number, dashed. A zone with no resort in it or next to it reads "Builds a track and a
   resort" and costs $16M. Click Tours: "−$4M" rises from the zone with the coin sound, at a moment apart from the
   month's income, and the track is laid. The chip turns to 2. Can go wrong: picks Hunt first. Nothing breaks; its pay
   read $0M a month and its hover showed no guests.
5. **Raptors too soon.** The stranger who drops raptors now sees the prey arrow turn down at once, raptor heads turn
   red, and the chip fall. "Keep off − +" (2 and two signs) appears with the keep's line. The build bar's station
   shows "Station +3 $8M" (3). The crash line comes when the pack starves to half, and its zone flashes.
6. **Changing the setting later.** The switch again, its price and pay beside each: Tours to Hunt costs $1M; the
   track stays; the chip drops by one. Hovering Hunt shows guests falling (hunters are fewer than sightseers). The
   hunt line comes with the first Hunt. Hunters arrive next month and the raptor heads fall to the keep.
7. **Two zones.** Each zone's sign and switch stay inside its own diamond; a sign shows at most 4 rows, then "+N". A
   click on a sign or a switch selects its zone and never reaches the ground behind it; the selected zone's sign comes
   to the front. A click on the sea, or Escape, closes the switch. When the top bar's guests change, the zone that
   moved them shows the change over its sign for a moment ("−12").
8. **The letter's date.** Met before it: the top bar shows the next letter at once. Missed at it: the bridge's line,
   two more months and $10M. The top bar never shows a passed date.

Words a stranger reads to take, set and stock a zone: 16 + 2 + 1 + 16 + 3 + 3 + 2 + 3 + 1 + 2 + 3 = 52 on screen.
Where they could go wrong: raptors before prey (the sign shows it within a month and the chip at once), hunt with
nothing to hunt (its pay read $0M), a zone not touching ours (refused with its reason), a click on a sign over another
zone (it selects the sign's zone and buys nothing).

## 22. The seventeen fixed points

1. "Zoo, then island": every item of his passage has a rule, a price, a picture or a line here (sections 3 to 9), or
   is set aside with its reason (section 18, decision 19).
2. Gameplay over realism: a few numbers a zone, herds that double in a few months, a month about two and a half
   minutes.
3. A complete surprise: no day screen hints at a night or leaves the fixed dimetric view; the threat meter lies as
   built; nothing counts to the cut, whose part N is shown nowhere (it is 5 for medians 4 to 6).
4. "There's way too much text": one new thing at a time, each line ignorable and at most 17 words but his own, 6.1
   words a minute of lines and letters; one coined word (keep), said when it appears.
5. "pile of stuff": one number from one party by a date, and every zone's switch shows what each choice costs and pays.
6. 05 as amended: the rifle at the door, few rounds, one hit of the player's own, a man for a raptor, large animals
   stunned, the night adds no animal. **Not met**: every park in one band, a careful one a little better off. 05's
   pull is kept but moves 0 or 1 pair; pairs in reach run 7 to 12 by player against 10 to 17, and at a 0.3 hit rate
   the careful island costs a first-timer 1.5 men under rule 18 against the follower's 4.8 (sim). The careful island
   is much better off.
7. The bright look: the art list in section 16.
8. Naming: every crate, pen and herd's eldest keeps the name the player gave it, and names lead the night.
9. His assistant lines stay word for word: the zoo's three and the tower's untouched; his resorts line and the
   hunter's line as he wrote them.
10. Large and Colossal marks only: no new mark.
11. No `[...]` passage is designed for.
12. His corrections, every sentence: the move's choice (rule 11), the rating 0 to 10 with 3 to 7 best (rule 10,
    section 10), the night over the island with the town and repairs (section 11), the stable (section 5), shelters
    and escapes (section 11).
13. The tour and attention: repairs follow the day's count in seconds, the leader's zone always; a painted plant-eater
    leads.
14. Lore is motive and never text: no line, card, log or name says why; every clever thing has a tell before it
    costs (section 12).
15. Night mechanics are open: rule 18 from his "Wounding them and not killing is a strat", "They’ll retreat quickly."
    and "would prefer easy prey", proposed and tested at build step 5.
16. The radio and the surgery: not designed or built.
17. "DinoTopia": his decision; not used here.

## 23. Where the judges disagreed, and what this document chose

- **The base.** Each judge ranked a different draft first. Chosen: A, the only draft never ranked below third (rank
  sum 10 against 16 or 17), with the grafts the judges agreed on.
- **The racks.** The engineer would keep 05's 1.6 rounds a raptor until people's hit rates are measured; the others
  would cut them to 0.6 or 0.8. Chosen: 1.6, because cut racks lose a poor shot's night (4.4 to 7.5 men at 0.3, sim).
  Build step 5 measures hit rates and sets the racks then.
- **Rule 4's break.** The strangers would delete it; the cut would keep it at the town's edge only; the owner's judge,
  the builder and the engineer would keep it at a shelter's door. Chosen: both a full shelter's door and the town's
  edge, the only places people stand together on the island, after every head in sight turns, with the hiss settling
  in view.
- **Egg prices by the calendar.** The strangers' judge would drop them. Chosen first: kept. Changed after a stranger
  on the prototype listed the rise as unexplained: dropped.
- **The floor.** The cut wanted D's hatchery; the builder rejected it. Chosen: A's gate on the Ice Age, because a
  hatchery is a building whose only job is the night. Its cost is printed: thin parks for the neglecter and the
  player with no safari.
- **The storm line.** The owner's judge and the cut wanted D's storm line as the day's reason for shelters; the
  engineer called it an extra. Chosen: the plain line "Guests like a way out. A guest shelter or escape adds a point.",
  because storms are weather the game never shows.
- **The night's length.** The engineer wants it from the zone's size alone. Chosen: one part fewer while the round
  runs over 25 minutes, never a zone twice, because without it the player with no safari ran 27 minutes (sim).
- **The number.** The strangers' judge liked E's asks in money; the builder and the engineer rejected takings.
  Chosen: guests in beds a month, hunters in resort beds counted.
- **The cut's click.** B's Nth of four zones against a hidden part N. Chosen: part N, moved by the ratings.
- **Zoo stars in the count.** The builder would carry them; the cut and the engineer would not. Chosen: the count is
  seconds, the zoo's carried in the crate at a third of A's weight, so a zoo animal leads only where it is still
  tended.
- **The level.** The cut and the engineer wanted B's tail, a fixed small island. Chosen: A's grid, with the first
  prebuilt islands on 2 by 2 zones, today's site, so the generator grows after people have played the night.

## 24. The reviews and the strangers, answered

Must change (words): item 5's and sections 12 and 23's claim for rule 18 deleted, the comparison now undecided;
economy reported with the no-safari player's missed date and the winning numbers; the herd's crashes recounted
(starving only: 0 of 20 for the follower); the stranger item reports the prototype's strangers; result.md cut; the town
"from the door"; "the island does not touch towers" in both; "hunters" for people only, "meat-eaters" in the rules;
one building, the resort; the first hour adds the resort, the T. rex pen and the field; "zone" first said at the
first hover, the crate line without it; the keep appears only with its line; one new thing at a time and no line
repeating a letter; the storyboard's chip appears with animals, as in section 10; the small zoo's theme is a picture,
set aside as a rule (decision 19); the airstrip overrun and the plane at the strip's far end; "Tours pay best" off the
as-built lists (draft A's line, never built).

Must change (engineer): rule 8 is the sim's rule; the suggested keep C/10 with a sweep printed and red heads counted
from births; the settings' money said honestly and the empty zone's pay defined; the band called an input; the fights
undecided on the come-back share, printed at 0 and 0.5 and at a 0.18 hit rate; 05's pull kept and the band reported
not met; a bare island's night defined and run; step 2 split, checked against island.mjs within a fifth, the
cannot-fail check dropped; the test parks frozen before the island replaces rounds 4 to 6, which brings the morning,
a publish, a tolerance and old saves; each deletion with its step and readers, the zoo's parcels kept.

Strangers: prices on the switch and the build bar; the switch's price apart from the month's income; signs and
switches inside their own zone; clicks on a sign never pass through; sea or Escape closes the switch; signs capped at
4 rows; the crash line flashes its zone and fires only on starving; "Keep off" until set; "+N" as it would add now;
hover names for the first zone, the town and the airstrip; "Guest shelter" and "Guest escape"; the letter's date
always changes the top bar; "a month" on the letter; egg prices fixed; arrows one size.

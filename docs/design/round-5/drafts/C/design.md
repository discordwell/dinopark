# Seat C: the island, the herd first

Design round 5, seat C, 2026-12-19. Simulation: `sim.mjs` beside this file (`node sim.mjs`, 0.2 s).
Labels: **[research: file]**; **[measured: sim]**, printed by `sim.mjs`; **[guess]** everything else.

## The idea in one sentence

Each square of the island is one herd with a sign of heads, and the game is reading that sign each
month and keeping as many raptors as half the plant-eaters, because a field feeds four plant-eaters
and they feed two raptors.

## The first hour (first-timer)

The player has just heard the move's lines (06 section 4) and lands. Lines are the assistant's,
one at a time, each said when the player first does the thing that makes it matter.

1. **On screen.** The island from above in the day's bright look: 8 by 6 squares of wild land in
   terrain colours. The town is at the far west edge. The lease is the beach square three quarters
   of the way east, with the airstrip, a plane, and the zoo's crates. The top bar shows money,
   the month, the threat meter (as built) and nothing else. His line, word for word (39 words):
   "now that you have a remote space, you can expand to the dinosaur megazoo of your
   dreams--unfortuantely, it simply isn't going to draw in the same crowd. So you're going to need
   to go upscale. And that means... resorts."
2. **First hand action: place a resort** on the beach (the build bar holds it, lit). The first
   number appears in the top bar: "The bank: 0 / 60 guests by month 5". Line (12): "Fifty beds.
   The bank wants 60 guests a month by month 5."
3. The zoo's crates go into pens on the beach (the zoo's own tool; nothing new, no line). The beach
   is full. Line (16): "Wild land is cheap out here, far from town. Click a square to make it ours."
4. The player clicks a meadow square ($2M). Its sign is empty. Line (14): "Nothing here is food for
   a dinosaur. Plant fields: each one feeds four plant-eaters."
5. Fields in ($1M each, five on a meadow), then plant-eaters ($1M each). Line (14): "Every pair has
   one young a month. Give them room and they fill it." The player ends the month. Heads go 4, 6,
   9, 13, 19, 20. This is the island's slowest stretch (months 2 and 3, see the simulation).
6. Month 3 or 4, the herd passes its room. Line (16): "More than the fields can feed. The kitchen
   takes the spare: dinosaur is on the menu!"
7. Month 4 or 5, the herd is full. Line (15): "A full herd can feed raptors. Rich people pay a lot for
   a raptor safari." The player turns the square to vehicle tours and drags the zoo's six raptors
   in. The drop is refused. Line (16): "The lease says loose raptors need a control room watching.
   Its ring shows what it watches." The control room goes down; its ring of 3 by 2 squares shows.
8. Month 6: the first red head. Line (15): "Red heads are raptors the herd can't feed next month. Set
   how many we keep." The keep's arrows appear under the raptors.
9. Month 6 to 8: the first raptors past the keep. Line (14): "Raptors past the keep are spare. They
   sell for peanuts; hunters would pay more." A lodge is the next thing to buy. Line on placing
   it (15): "Hunters only shoot what the herd can spare. They keep the count down for us."
10. The bank's ask met (month 1 to 5). Line (13): "The bank's happy. The airline wants 180 guests a
    month by month 11." Later (14): "The underwriters want 320 a month by month 18 before they
    insure the island."
11. A second herd square outside the ring. Line (13): "Guests on foot love the big ones. No raptors
    where people walk, though."
12. Month 8: the film crew (12): "A film crew wants six raptors that eat well, two months
    running." Or, with no safari, the hunter, word for word (21): "man, I sure would pay a lot of
    money to mount one of these big ol' T-Rex heads on my lodge."
13. Month 10 to 16: (12) "The Ice Age! Mammoths land in two months. Mark out their ground." The
    player marks a square and stakes parts. One click on a part is the cut.

Who asks for what, by when: the bank 60 by month 5, the airline 180 by month 11, the underwriters
320 by month 18 **[guess, tuned in the sim]**. Sixteen lines to the cut, mine 12 to 16 words, his
39 and 21; his tower line is the ceiling.

## Numbered rules

The herd, per square (one species of plant-eater, gallimimus, and one of hunter, the raptor):

1. Each pair of plant-eaters has one young a month: `born = P / 2`, rounded down. **[guess; his
   "grow up in a few months"]**
2. A field feeds four plant-eaters. Those past `4 x fields` are spare and go to the kitchen.
   **[guess]**
3. Each field hides two plant-eaters in its ferns; hunters cannot catch those. **[guess, added by
   the sim; see "What the sim changed"]**
4. Each hunter eats one plant-eater a month or starves. Each pair of fed hunters has one young.
   **[guess; his "predators will overwhelm all available prey and then starve"]**
5. Hunters past the square's keep are spare: the lodge first, then sale. Hunt squares keep what the
   herd feeds unless set; tours squares keep all unless set. **[guess; his "you have to control
   the population somehow"]**
6. A large animal takes the room and the ferns of one field. **[guess]**

Land and money:

7. 8 by 6 squares of 10 by 10 cells (500 m on paper). The town is column 0, rows 2 and 3; the
   lease is the beach square at column 6, row 2. **[guess; his "3/4 of the way across"]**
8. A wild square costs $2M to clear plus the buyout by column from town: 48, 24, 12, 6, 3, 0, 0, 0
   ($M). A town square costs $200M, and buying one earns the cheevo. **[guess; his "super cheap",
   "prohibitively expensive"]**
9. Fields cost $1M. A square takes meadow 5, forest 3, scrub 2, hill 1, beach 0. **[guess]**
10. A plant-eater $1M, a raptor $3M, both up 3% a month (rivals, as text). Large animals at the
    zoo's prices **[research: data/numbers.json]**. Resort $10M, track $3M, station $4M, lodge $6M,
    control room $4M with its shelter $4M, armoury certificate $6M, pen $1M. **[guess]**
11. A guest needs a bed. A resort has 50 and serves its square and the eight around it. **[guess]**
12. Guests a month: tours 4 for each fed raptor, 1 for each plant-eater, 3 for each large animal;
    roam 3 for each plant-eater and 10 for each large animal, none while a raptor is loose there;
    locked, each pen the zoo's crowd / 24 (x 1.25 on a hill). **[guess; pen crowds from
    research: data/numbers.json]**. A fed raptor is one the herd feeds: `min(H, P / 2)`.
13. A guest pays tours $0.25M, roam $0.15M, locked $0.1M. A lodge sleeps 8 hunters a month; a shot
    pays raptor $2M, plant-eater $0.75M, large animal $8M, tyrannosaur $25M. The kitchen takes 12
    spare plant-eaters a resort at $0.25M. A spare raptor sells for $0.5M. **[guess, x2.5 after the
    sim's first run]**
14. Upkeep a month: resort 1, track 0.5, station 0.4, lodge 0.5, control room 0.3, locked square
    0.5, armoury 0.4 ($M). **[guess]**
15. The island's number is guests a month: guests in beds plus hunters who shot. A missed date
    costs $10M and adds two months; missed again, the ask lapses and the next one comes. **[guess]**
16. Month 8: the film crew comes if a tours square holds raptors; otherwise the hunter. **[guess]**
17. The lease's sections (the Act, 04 section 6, moved): s.4 every loose hunter inside a control
    room's ring of 3 by 2 squares, or its square is shut; s.7 a station on every track; s.11 a
    certified armoury before a large hunter; s.14 a shelter with a helipad in the ring. **[research:
    day.md section 3, the sections as built; ring guess]**
18. The Ice Age comes with the third ask once the ring holds 20 raptors and six squares are in use,
    or at month 15. It takes one wild square outside the ring and seven parts at $0.5M. The cut is
    the click on part N, N = 3 plus one for each of: a station on every square with loose hunters,
    two armouries, every herd fed, every large hunter locked down. Nothing shows N. **[research:
    numbers.json iceAge, wait 3, 7 parts; the gate is a guess the sim forced]** If no part has cut
    by four months after the third date, the next click does. That rule has no name on screen.

## Land

The grid is rule 7. Clearing is cheap everywhere; people are what cost. Far squares cost $2M, so a
player with the zoo's $32M to $69M **[research: data parks, end3 cash with round 4's grant]** can
own a herd in month 0. Near the town each column doubles. In the sim every player buys the first
three squares in columns 4 to 7, median 6 **[measured: sim]**. The town is for the rich at the end:
seed 1's first-timer holds $209M at month 15 **[measured: sim]**, and the cheevo is priced for that.

Terrain: meadow (5 fields, the best herd), forest (3), scrub (2, best as a hunt square with no
resort near), hill (1, a view: locked pens draw 25% more), beach (0, pens and the airstrip only),
town (none). Odds 35/25/25/15 meadow/forest/scrub/hill **[guess]**.

## A square

A square is wild until bought. Once bought it must have a setting. Fields are needed for any herd;
a resort within one square is needed for guests (the hunt's lodge brings its own 8 beds).

| Setting [his words] | Who comes, what they pay | What it does to the herd | Best on [measured: sim] |
|---|---|---|---|
| Completely locked down | The zoo's crowd, $0.1M | No herd: pens, no breeding, the zoo's skills | beach, hill |
| Vehicle tours only | Safari guests, $0.25M | Breeds; raptors allowed; needs track and station | meadow, forest, scrub in a ring with beds: tours $13.3M a month on meadow |
| Free to roam | Guests on foot, $0.15M | Breeds; no raptors; large animals draw 10 each | meadow, forest outside a ring: roam $10.0M |
| Free to hunt | 8 hunters, $0.75M to $25M a shot | Breeds; hunters shoot the spare | scrub with no beds: hunt $1.5M against tours $0.1M |

**The toggle.** In a hunt square each large animal has a switch: hunters may shoot it, or not
[his "can toggle individual dinos on/off"]. A named animal starts at off. Herds are not toggled one
by one; the keep decides them.

**The small themed zoo and resort.** A locked square beside a resort is the zoo again: pens, and the
themed tower when three animals share a mark [04, as built]. It suits a beach or hill square, which
grows no herd.

## The herd

Three numbers a square, each a row of heads on its sign: **fields** (fixed once planted), **plant-
eaters P**, **raptors H**. A fourth, the **keep**, is set by the player.

The month, by hand, for a meadow square of 5 fields (room 20, 10 hidden):

1. Born: half the plant-eaters, rounded down. P = 20 + 10 = 30.
2. Eaten: one each for the raptors, but never the 10 hidden. Eaten = min(H, P - 10) = min(10, 20) =
   10. P = 20. Raptors that ate none starve.
3. Young: half the fed raptors. H = 10 + 5 = 15.
4. Plant-eaters over 20 go to the kitchen: none.
5. Raptors over the keep of 10 are spare: 5, to the lodge or for sale.

That is steady: 20 and 10 every month, 5 spare raptors to sell or hunt. The rule a player holds:
**keep two raptors a field.**

**The sign** shows a head for each animal, empty outlines for room, and next month's raptors. A
raptor head is red if the herd cannot feed it next month. Red heads draw no guests. Reading the
sign is one look: any red, lower the keep.

**Herd counts by month** (plant-eaters/raptors) **[measured: sim]**:

| Month | 0 | 2 | 4 | 6 | 8 | 9 | 10 | 11 | 12 | 14 |
|---|---|---|---|---|---|---|---|---|---|---|
| Prey first, 2 raptors at 4, sign read | 4/0 | 9/0 | 19/2 | 20/4 | 20/9 | 20/10 | 20/10 | 20/10 | 20/10 | 20/10 |
| The same pack left alone | 4/0 | 9/0 | 19/2 | 20/4 | 20/9 | 20/13 | 17/19 | 10/22 | 10/7 | 10/7 |
| Raptors first, 6 on 4 | 4/6 | 9/0 | 19/0 | 20/0 | 20/0 | 20/0 | 20/0 | 20/0 | 20/0 | 20/0 |

Prey first works: the pack fills to 10 by month 9 and holds 9 to 10 to month 24. Raptors first
starve in one month: the six plant-eaters after births all fit in five fields' ferns. Left alone the
pack peaks at 22 in month 11, eats the herd down to the ferns and falls to 7 in one month, then
sits hungry at 10/7. **Plants** are the fields; nothing else grows. **Hunts** take spare raptors
first, then spare plant-eaters, and never more than the herd spares, so a lodge square holds itself.
**The kitchen** takes spare plant-eaters only. **Sale** takes what the lodge leaves.

## Money and the objective

Pay comes from safaris, roam guests, the zoo's pens, lodge shots, the kitchen, sale, and quest
rewards (rules 12, 13, 16). Running costs are rule 14. Prices rise 3% a month.

The one number: **guests a month**, asked by three named parties by dates (rule 15). A player who is
behind can: claim far land at $2M and fill it; plant a roam square near beds; add a resort where the
sign says guests are turned away; let two more raptors stay over the keep for the deadline month;
sell spares; or miss, pay $10M and get two months. Nothing ends the game.

## The hunter's quest, and the film crew

The hunter comes at month 8 if no tours square holds raptors. His line opens it. Step 1: a raptor
shot in a lodge square ($8M). Step 2: "something with horns", a triceratops with its switch on ($20M).
Step 3: "a T-Rex head": a tyrannosaur behind a certified armoury, switch on ($60M). His arrival moves
the lodge to the front of what the assistant suggests. The no-safari player finishes a median of 3
steps **[measured: sim]**. A safari player meets the film crew instead: a pack of 6 fed two
months ($6M), of 8 fed three months ($12M), two fed packs at once ($15M); each step adds 10% to that
player's tour guests. Both quests reward reading the sign: the crew counts fed raptors only.

## The Act, the Ice Age, the cut, the morning after

**The Act** arrives as the lease's sections (rule 17), each taught the first time a drop is
refused. **The Ice Age** is the last project (rule 18). It waits, unseen, for 20 raptors in the ring
and six squares in use, or for month 15. The cut is part N; security moves N from 3 to 7, so the cut
falls between months 10 and 22 **[measured: sim]** and no player can tell which click it will be.
**The morning after** is as built, at the shelter in the ring: broken pens, the lost named at their
station, the same line. Then the island goes on with no ask: land toward the town, the cheevo, the
mammoths landing two months after the last part.

## What each built thing is at night

The night is played on the control room's ring: 3 by 2 squares, 30 by 20 cells, the zoo's whole
site as built **[research: numbers.json site]**. The walk goes from the control room's door through
the ring to the shelter's helipad, about 1,800 m **[R99: 1,500 to 2,100]**.

| Built by day | In the dark |
|---|---|
| Tours square | The track is the lit walk through the pack; raptors close to it, awake |
| Roam square | Lit paths; plant-eaters and large animals used to people; large ones can only be stunned |
| Hunt square and lodge | Raptors that keep away from people (deep in the square); the lodge is a rack of rounds |
| Locked square | Pens and fences, as 05 |
| Fields | Tall ferns: by day they hide plant-eaters, at night they hide raptors |
| Resort | Lit ground, its kitchen and stores |
| Control room | The door: the rifle and 6 rounds (05 rule 12) |
| Station, armoury | Rounds, as 05; the rifle holds 12 |
| Shelter and helipad | The way out |
| Herds and keep | The count at the cut, whatever it came to |
| The airstrip; the Ice Age square | Outside the night unless they lie in the ring |
| Threat meter | Reads as it always did |

The night adds no animal. Raptors outside the ring sleep in their squares.

## The floor

Every player owns a night's worth of raptors by the cut for reasons of the day: the zoo's six
raptors arrive in a crate and need a herd; tours pay most; the hunter wants raptors in a lodge
square; the film crew wants fed packs; ferns keep a crashed meadow herd at 10/7, never empty; and the
Ice Age waits for 20 in the ring or month 15. In the sim 19 or 20 of 20 games reach the cut with 20
or more in the ring for follower, optimiser, careful and neglecter, 18 for the first-timer, 16 for
the player who never runs a safari **[measured: sim]**. A player who keeps no raptors in the ring
by month 15 gets a quieter night with what they own. The neglecter gets more: 41 [21 to 56]
raptors, hungry ones.

## How it is taught

The order is the first hour's. Every word the island coins, with the line that first says it:
resort (his arrival line); beds and the bank's ask (beds); square, to buy (land); field (field);
plant-eater and the rows of heads (field, herd); kitchen and spare (kitchen); raptor safari and
vehicle tours, his (safari); lease, control room and ring (lease, on the refused drop); red heads
and keep (red); lodge and hunters (spare, hunt); free to roam, his (roam); the film crew and the
hunter (their own lines, month 8); the Ice Age (its line).

The four settings are shown as pictures (padlock, jeep, footprints, lodge) with his words on hover.
"Zone", "ferns hide", "N", "bell" and "cover" are never shown.

## Kept, reworked, deleted

- **Kept:** rounds 1 to 3 (the zoo); pens, towers, size marks, names, the threat meter; the Ice
  Age's parts and N; the night (05 as amended); the morning after.
- **Reworked:** the Act becomes the lease's four sections per square; the Ice Age becomes the
  island's last project; the cut stays part N; the open park becomes the island going on; the
  tyrannosaur and armoury move into the hunter's quest.
- **Deleted:** rounds 4 to 6 as rounds (the licence's checklist, the headline and its scenes, the
  float and the card "The float is done"); the open park's empty days. Cost: the scenes' screen and
  art (about 170 lines, round 4's count) and round 4 to 6's letters and grants.
- **New art:** island terrain tiles (meadow, forest, scrub, hill, beach, town); square outline and
  posts; field patch; heads (plant-eater, raptor, red raptor, empty outline); setting pictures
  (padlock, jeep, footprints, lodge); resort; lodge; track with a jeep; ring outline; crate;
  airstrip and plane; town houses; film crew; the hunter.

## 06's decisions marked mine

1. The zoo is 04's first three rounds: **stands**; the island starts from their cash and animals.
2. The threat meter stays all game: **stands**; it never warns.
3. Two towers sharing one animal lose nothing: **stands**; the island's small zoos use it.
4. The move comes at the lease with money and animals: **stands**; the sim starts there.
5. The island's number is beds filled a month: **reworked** to guests a month, beds plus hunters who
   shot, so a lodge counts and a no-safari island can meet an ask.
6. The Act as the lease's conditions per zone: **stands**, with s.4 now a ring.
7. The attack at the click that allocates the Ice Age zone: **reworked**: the square is marked
   first, and the cut is the click on part N, so security still moves it.
8. The night on the control room's zone and its neighbours, ending at the airstrip:
   **overturned**: the ring of 3 by 2 squares, ending at the shelter's helipad. The airstrip lies on
   the beach, often outside the ring, and the ring is the size the night was tuned for.
9. The night adds nothing, even on a thin park: **stands**; the Ice Age's gate makes thin rare.
10. Tame-and-ride is a use of free to roam: **stands**, not designed here.
11. Rivals are text: **stands**; prices rise 3% a month.
12. About 8 by 6 zones: **stands**. A zone the size of the zoo's first site: **overturned**: 10 by
    10 cells, so six make the night's piece. A month about a minute: **overturned**: a month is a
    turn the player ends, about 4 minutes for a first-timer **[measured: sim clock, guess inputs]**.
    One airstrip: **stands**. A sign of three counts with arrows: **overturned**: rows of heads and
    red for next month, because a red head can be counted and an arrow cannot.

## Decisions that are mine, for the owner

1. One herd species a square: gallimimus and the raptor. Large animals are singles.
2. Fields are bought; island plants are not food. Ferns hide two a field.
3. The keep is the herd's one control; hunts and sale only take spares.
4. The Ice Age waits for 20 raptors in the ring or month 15, unseen.
5. The night ends at the shelter's helipad; the airstrip is not the way out.
6. Hunters who shot count as guests.
7. The bank, the airline and the underwriters ask 60, 180 and 320.
8. A named animal starts with its hunt switch off.
9. The night stands the ring's packs along the walk, as R149 proposes.
10. "DinoTopia" is used only in his lines; the shipped name is his.

## Build order

The six rounds live today stay the game until step 6. Each step ends in a check that can fail.

1. **Herd core.** The six herd rules as pure functions. Check: a test replays the sim's three herd
   rows month by month and fails on any count. The game: unchanged.
2. **The island behind a test door** ("starts on the island with money", his standing request):
   grid, prices, fields, plant-eaters, the sign, months. Check: scripted players reach the sim's
   column and lowest-cash rows within 10%. The game: unchanged.
3. **Settings, beds, guests, asks, quests.** Check: the sim's economy rows within 10%, and every
   setting best on some square. The game: unchanged.
4. **The lease, raptors, keep, spares, lodge, kitchen.** Check: readers crash no herd in 20 seeds;
   the neglecter crashes at least one. The game: unchanged.
5. **The night and the morning on the ring.** The cut hands the ring to the night's park builder;
   three prebuilt islands at the cut (his test entries). Check: the night's table on them meets the
   05 targets any park meets today, and the morning test passes on the ring. The game: unchanged.
6. **The switch.** After the move's last line the player lands on the island; rounds 4 to 6 go.
   Check: the first-half words check passes on every island line; a stranger allocates, stocks and
   sets a square with no help. The day before: the zoo, the clock, the move, then rounds 4 to 6 on
   the zoo's site ending at the Ice Age. The day after: the zoo, the clock, the move, then the
   island's beach square and his resorts line, to the cut, the night and the morning on the ring.
7. **Going on.** After the morning the island runs with no ask: land toward the town, the cheevo.
   Check: a scripted player buys a town square and the cheevo shows. The game: the island, whole.

## The simulation

Six players, seeds 1 to 20: follower, optimiser, careful, neglecter, no-safari, and a first-timer
who runs raptors first or forgets fields (30% each), reads red a month late, and spends 10 s a
month, 5 s a sign, 25 s an action, 60 s a new thing, 150 s a slip **[guess]**. Zoo 24 min **[measured:
stranger N's rounds 1 to 3, day.md]**, the move 6 **[guess]**. The night is `proxy.mjs`'s `nightOf`.

Results **[measured: sim]** against the round's things (median [range], 20 seeds):

| Thing | Target | Result |
|---|---|---|
| Prey first works; raptors first; left alone; a reader holds | yes; gone; crash; within 2 | yes; month 1; 22 then 7; 9 to 10 |
| Crashes per game | readers 0 | medians 0 (follower up to 1, first-timer 2); neglecter 1 [1 to 4] |
| First three squares' columns | 4 or more | 6 [4 to 7], all players |
| Cash back above the start | month 12 | months 6 to 9, 119 of 120 games |
| Settings best somewhere | 4 of 4 | 4 of 4 |
| Tours' share of setting income | most, under 80% | 48 to 57% (next 20 to 34%); no-safari 0 |
| Asks met by the first date, follower | 12 to 16 of 20 | 20 / 18 / 14; no-safari 19 / 15 / 17; careful 20 / 1 / 9 |
| Raptors in the ring at the cut | 20 to 34 | follower 24, optimiser 30, careful 27, neglecter 41, no-safari 24, first-timer 26.5 |
| Skilled men; first-timer men | 0 or 1; 1 or 2 | 0; 0.1 to 1.1 |
| Lost nights, first-timer | 20 of 100 or fewer | 0 to 3 |
| Rounds: 6 at the door, 12 in the rifle | met | met |
| Packs in reach; gap as they live | 10 to 17; 240 m | 12 to 21.5, no-safari 5; 233 to 965 m |
| The same with R149 | 10 to 17; 240 m | 12 to 20.5; 110 to 165 m |
| First-timer's day | stranger N 66, I 144 | 103 [92 to 119]: island 73 |
| Months with nothing to do | 2 or fewer | 1 [0 to 4], months 2 and 3 |

**What the sim made me change.** Pay x2.5 (players stalled). Fields to 5/3/2/1 and beds to 50
(tours lost to roam everywhere). Ferns (a floor: left-alone packs went to 0 and the neglecter's
ring was empty). Red heads draw no guests (neglect drew as many as care). The sign shows next
month (readers held exactly half and the herd stalled). A herd's track and control room are paid
when raptors go in (first-timers sat eight months saving). The Ice Age gate moved from "eight
squares" to "20 in the ring or month 15" (follower and first-timer had under 20 in 4 of 20 games
each, now 1 and 2; it added about 12 minutes to the first-timer's day). The no-safari player
gets the zoo's raptors for its first lodge. The latest cut moved to four months after the third
date (the careful player was cut by that clock in 20 of 20 games; now 2).

**What it cannot show.** First-timer men 1 to 2: the proxy gives 0.1 to 1.1, and need.md says only
one measured park meets it. The 90 s quiet stretch: no measured night meets it (need.md). Skilled
rounds kept 4 or fewer: met only with 16 or more packs. The gap as they live: hunt and tours packs
sit apart by square; only R149's placement brings it under 240 m.

## The square, frame by frame

A stranger, no instructions. Words on screen counted per frame (the chat line counted apart).

1. **The map.** Wild squares in terrain colours; the beach with resort, pens and crates. Top bar:
   "$24M", "Month 0", the meter, "The bank: 50 / 60 guests by month 5" (10 words). Chat: the land
   line (16). *Could go wrong:* clicks the town. It shows "$200M" and greys the button.
2. **Hover a meadow square.** It lifts; tag "$2M" (1). Click: posts ring it; "$2M" floats off the
   money. *Could go wrong:* buys a far west square at $50M. The tag said so.
3. **The empty sign.** A sprout picture "+$1M" and a plant-eater head "+$1M" on the square (2).
   Chat: the field line (14). Each sprout click lays a green patch and four empty head outlines.
   *Could go wrong:* plant-eaters first. At the month's end they go to the kitchen; the kitchen
   line comes early, and $1M each is gone.
4. **Stock.** Four clicks on the head: four heads fill (2 words remain). Chat: the herd line (14).
   The month button (as built) runs the month.
5. **The setting.** Four pictures on the square's edge, footprints lit; hover shows his words
   "Completely locked down", "Vehicle tours only", "Free to roam", "Free to hunt" (11). *Could go
   wrong:* picks the padlock. The heads go into pens and stop breeding; the herd line is not
   repeated and the sign's outlines grey out.
6. **Full.** Twenty heads. Chat: the safari line (15). Click the jeep: a track draws, "$7M" (1).
   A raptor head "+$3M" appears and the crate on the beach shows "6" (2).
7. **The refused drop.** The crate dragged on: the square flashes. Chat: the lease line (16). The
   control room lights in the build bar; placed, its ring shows. Drop: six raptor heads.
8. **Red.** Month 6: three red heads. Chat: the red line (15). Arrows and "keep all" (2). One click
   down sets "keep 10", two a field; the red clears next month.

Thirty words on screen at most, all but "keep" plain. The worst wrong turn costs one month.

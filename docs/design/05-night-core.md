# 05. The night's core: eyes against brass

Written 2026-12-18 by a worker of the night-core round, from the owner's notes ("The three
challenges" in [`../owner-notes.md`](../owner-notes.md)), 04, and a design round kept in
[`round-3/`](round-3/README.md): research, six parks as data, five blind drafts with runnable
simulations, and six judges. Revised the same day to answer two reviews (`round-3/README.md`, last
part). It replaces the night's rules in `01-mechanics.md` and, in whole or in part, R60, R91, R113's
counts, R116, R117, R119, R121's first load, R122, R126 (b) and R129 (1), (4) and (6). Where it and
the rulings disagree, this one wins. Where it and the owner's words disagree, his words win.

What the strangers wrote of the night before this: "I was never short of anything.", "The rifle was
for nothing." and "two strong scares that happen to me and not because of me" (research:
`round-3/research/verdicts.md`).

The core is draft A's (short of rounds) with draft D's cause and parts of B, C and E (section 13).

Numbers carry a label. *sim* means printed by [`round-3/synthesis/sim.mjs`](round-3/synthesis/sim.mjs)
(100 seeds a row on the six parks, medians unless said; about 13 s, one process). *research* names
its file. *built* means the night as built today (`round-3/research/inventory.md`). *guess* is a
starting value for the scripted players to tune. Section 7's values are in one table after its
rules.

## 1. The night in one sentence

**Every animal you wake between the door and the way out costs a round, a man or the long way
round, and your park never holds rounds enough for all of them.**

The verb is shoot. Before each fight the player counts two things on the screen: the pairs of eyes
ahead and the brass in the rifle. Then they shoot, pass or go round. The fights come from what the
player does: a job's horn, a shot, or staying in an animal's sight. The rounds are on the racks of
the park's stations, so where the builder put the stations is where the night's brass is. That is
the owner's "regret it when that’s their ammo refills" (S15 in the owner's judge's list), and his
"fodder velociraptors that jump at you and big dinos that you really ought to avoid".

## 2. The objective

Reach the staff shelter. Its door, drawn in a corner of the screen, carries K empty sockets for
the night's M jobs, two fewer than there are. The map in the player's hands inks the M jobs in
blue, each with its place's shape: the animal's outline at a pen, a station's sign, the lab's
flask, a yard's gate. A pulled job's shape fills a socket and is crossed on the map. More ink than
sockets shows that some jobs can be left. No name is written.

What is at stake is the detail, drawn as a row of faces. A man is spent for each raptor that lands
and each charge that lands. With no face left, the next one that lands ends the night, and the night
begins again at the door, whole (R129 (2)).

## 3. The core mechanic: eyes against brass

**What the player does each minute.** Walks between the jobs and the stations' racks, and at each
pack on the way chooses one of three things. *Shoot*: the first shot at a pack that has not seen
you never misses, the rest are aimed against a window of seconds, and every shot is heard. *Pass*:
crouch by in the dark, where it sees least, at half pace. *Go round*: the long way, which costs
seconds and sometimes walks into another pack. Before a job is pulled its box shows a red lamp for
each pack in earshot, and the horn calls them.

**What they are short of.** Rounds. The night holds about one round a raptor (rule 12), so a player
who shoots every pack runs dry; the first-timer does on 57 to 82 nights of 100 (*sim*). A rack's
rounds show through the station's glass, and a rack gives once. A missing round costs a man. Time
matters when the big one comes: its call says how far off it is.

**What a good decision is.** One that keeps both counts. Spend rounds in the light, where a raptor
gives you 3 s, and keep men in the dark, where it gives you 1.5 s. Pass what does not stand between
you and a socket. Leave a guarded job when cheaper ones remain. Walk to a rack before a job with
more red lamps than brass. The skilled scripted player passes 19 to 42 percent of the packs it
meets and loses 0 to 6 first nights of 100 (*sim*).

**What losing is.** The last face goes, and then a raptor or a charge lands. The night starts again
at the door as it was at the cut. The first-timer loses 5 to 24 first nights of 100 (*sim*).

**Minutes 5 to 20, for a stranger.** By minute 5 the player knows the loop: eyes, brass, a socket.
The second socket brings the big one's call. Later the racks are spent and the jobs left are
guarded. The last socket sounds the siren: the way home wakes, and the big one waits at the
shelter's door. The night ends at 7 to 13 minutes on the reference parks and 14 to 19 on the
six-round parks (*sim*).

## 4. What the rifle is for

It is for raptors. One hit drops one raptor, so the brass row counts the raptors the player can
afford. It kills nothing larger. Three hits inside the big one's charge turn it home. The armoury's
heavy gun is for the large animals: a shell drops the big one until the siren, or a large animal
for good (S16).

Every shot is heard 48 m off and wakes the nearest sleeping pack in that reach, so a shot is also a
choice of what comes next. The first fight is the door's pair, two raptors feeding just past the
lamps. Passing them keeps all six rounds. This is the owner's "This is the sneaking part.": the
first job calls nothing (R101), so a player who passes the pair reaches it with a full rifle. The
sim's first-timer does not sneak: it walks past upright, they hiss, and its first shot comes at 11 s
on every park. The skilled player's comes at 1 to 87 s (*sim*). No row reads fewer than 7 kills
(*sim*).

## 5. Day to night

| Builder decision | In the dark |
|---|---|
| Guest path | The lit way. A raptor sees you at 36 m (*built*) and gives 3 s. Rounds are spent here |
| Keeper lane | The dark way past the back gates. A raptor sees you at 18 m (*built*) and gives 1.5 s. Men are spent here. Today the lane is lit and walked as path (inventory section 5); step 2 builds the split |
| A pen | Two job places, its front and its back gate, inked with the animal's shape. The headline's too: "you have to go right to their house because nobody’s home" |
| Keeper yard, lab | A job place at its door |
| Fence | Who is out, as built. Electric pens are open. A moat holds its animal all night |
| Station | A lit refuge, a job place and a rack seen through the glass. A hidden one costs a walk. A built one may hold a cut-off man (rule 3) |
| Armoury | The heavy gun and three shells, carried one at a time |
| Staff shelter | The way out, with the sockets on its door. After the siren the big one waits there |

**The night every player gets today.** The live game cuts after Series A (`CUT_AFTER_ROUND = 1`,
`src/core/view/fbFlow.ts:30`), and the owner's test door opens the three reference parks, which are
Series-A parks: four plant-eaters, no built station, armoury, scene or hunter
(`round-3/research/parks/README.md`). Their night: four of the detail (six less the cut's two), the
triceratops as the big one, every raptor placed by the band, and the cut's one to four stations as
refuges and racks. There is no man to find, no shell, no moat and no contain. Those five need the
cut moved to the IPO, as 04 section 8 has it. That is the owner's decision, carried out by the
builder lane (13.16).

**One band for every park.** The owner: "So if the player made very good decisions we make it a
little bit harder on them. If they made very bad decisions, we make it a little bit easier on them."
Rule 12 is the band, a formula over the park at the cut, tuned offline. It never moves a station, a
fence or a pen, and never changes a window, a hit or a weapon.

**The order.** A careful park is still a little better off. On the six-round parks the first-timer's
cost (men lost plus 4 a lost night, a mean of 100 first nights) is 1.95 careful, 3.01 optimiser and
3.41 follower; the skilled player's is 0.17, 0.14 and 0.58, inside the slack of 0.1 (*sim*). It is a
target (section 8).

## 6. The first five minutes, with almost no words on screen

As played on compact by the first-timer of `sim.mjs`, seed 1; the rest is how the screen shows it.

- **0:00.** The cut, the claw and the tunnel, as built. Of six faces, two go dark: the cut's cull.
  By the map lies the dead man's rifle, an E on its stock; the brass row reads six. The door shows
  five sockets, the map inks seven places (*sim*), and just past the lamps two raptors feed.
- **0:00 to 0:36. The sneaking part.** The first-timer walks past the pair upright. At 10 s they
  rise and hiss. It walks on, and the truce breaks: the pair and one more come at once. Six rounds
  drop three, and the noise wakes a fourth behind it. At 36 s the lab, the first job, fills the
  first socket, and its horn calls nothing (*sim*).
- **0:36 to 1:55.** The rifle is empty, so the lead turns to a rack. Station 1's glass shows
  eleven, taken at 89 s. Its door is a job with one red lamp; at 112 s the horn calls one, the second
  socket fills, and Tansy the triceratops calls, 35 s off by her loudness (*sim*).
- **1:55 to 3:21. The second choice.** A stegosaurus stands on the way and lowers its head: go
  round, walk past and risk it, or sprint past, loud. The first-timer walks past. At 135 s it
  charges; a man steps in front of it, in view, and is thrown. Three faces left. At 201 s a
  gallimimus's outline fills the third socket, and Tansy calls, 20 s off (*sim*).
- **3:21 to 5:04.** Two raptors in the dark rise and hiss at 291 s. This time the first-timer backs
  off, and they settle. At 304 s the fourth socket fills, with nine rounds in the rifle (*sim*).

The fifth socket sounds the siren at 385 s, and a man dies at that job. The first-timer takes the
lit way home. Tansy waits at the shelter's door, the rifle clicks empty, and she feeds on a man. It
goes in at 9:10 with one face left (*sim*).

**The words on screen.** While playing, one line: "Click the view to look around." (6 words,
`src/game/app/hooks.ts:277`), or "Paused. Click the view to go on." (7). The browser holds the mouse
until the view is clicked, and no picture says that. Every key prompt becomes a keycap on what it
works: the E of "Hold E to shut the door.", "Press E to pick up the map." and "Hold E" at the rifle
and jobs; Shift and W on the tunnel wall; M for the map. The tunnel's direction lines
(`opening.ts:419` to 433) give way to the one lead (R126 (a)). The ending card keeps its title (1
word), valuation (5 to 7), share (6) and each lost man's name and what took him (R123). Its "you
went back to a save N times" (`cardView.ts`) and the fates of the living are deleted.

## 7. Rules

1. **The rifle at the door.** The dead man's rifle lies by the map, part loaded. The door's pair
   feeds just past the lamps. The first job calls nothing (R101).
2. **One hit, one raptor.** A raptor that comes gives a window to shoot in, longer in the light and
   for the first of a pack, which stands in view before it leaps (R125). A first shot at a raptor
   that has not seen you never misses. The rifle kills nothing larger.
3. **A man for a raptor.** The detail is the roster's six less the cut's cull. When a window closes,
   a man steps in, in view (R108, R123), and dies taking the raptor with him; the next window is
   longer. A man the cut cut off waits, undrawn, at a station the player built, and his face lights
   when you enter. With no man left, the next one that lands ends the night, and it begins again at
   the door, whole (R129 (2)).
   **The owner, 2026-12-19** (`docs/owner-notes.md`, "The guard who saves you"; his words, kept as
   written): "Game should not cut to each guard. We're going to need animations here but, like, if a dinosaur is about to claw you to death or eat you there's a sudden gunshot and the guard runs in. The dinosaur turns and jumps on him instead. Both die, we'll need a few different sequences for how this plays out (you shouldn't be losing guard very often, though). Agreed with giving you the rifle early and keeping a low ammo count."
   So the view never turns or cuts to a man: R123's turn of the eye is deleted, and with it anything
   else that takes the view from the player. The rule plays as one scene in front of the player,
   through their own eyes, their hands in the frame: the raptor is on you, in the frame and about to
   kill (R139); a gunshot from outside the frame; the man runs into the frame; the raptor turns from
   you and leaps on him; both die there, and both bodies stay. Three sequences to begin with,
   differing in where the man comes from and how the two go down, chosen by what the ground allows.
   A player must be able to say afterwards that one of theirs died saving them, and never that they
   died. For the large animals and the big one rules 8 and 9 stand as written (the man is taken, the
   animal lives) until he says otherwise.
   **The owner, later on 2026-12-19**, asked whether the player can take a hit of their own before a
   guard steps in, and whether a guard's save kills a large animal as it kills a raptor: "yes you can take a hit yourself. Larger threats are stunned and damaged but not killed."
   So the player has two states and no bar (the rule is his side's, Addendum 15, reversible). Well: a
   hit hurts you and no man is spent. Hurt: the next hit would kill you, and that is when the man's
   scene plays; after it you are well again. Hurt mends in a lit station at once, or after a stretch
   with nothing landing (*guess*: 60 s). With no man left, a hit on a hurt player ends the night as
   before. In a man's scene with a large animal or the big one his shot stuns it (down long enough to
   get clear; *guess*: 20 s) and damages it (slower after, and one hit fewer turns it home); his side
   reads the man as still lost to it, and has asked. This replaces "the animal lives" untouched in
   rules 8 and 9.
4. **The truce.** Every animal starts asleep or feeding and sees a set distance, less in the dark
   and less crouched. Stay in a raptor's sight a moment and it rises, shadows you and hisses (S9);
   back off and it settles. Stay longer and the truce breaks: every pack in earshot comes, and the
   detail steps in once and never a second time. Compies scatter, and in a break they shadow and
   hiss with the rest (not simulated).
5. **Noise.** A shot wakes the nearest sleeping pack in earshot. Stand, and it comes now; walk on,
   and it waits where the shot was. A woken pack comes at you when you pass it in the light, and in
   the dark only if you walk onto it.
6. **Jobs.** One act: hold E at a lever, at a pen's front or back gate, a yard, the lab or a station.
   The box shows a red lamp for each pack in earshot, and the horn calls them, one at a time. The
   lead points to the nearest job, to a rack when the rifle runs low, and home after the siren.
7. **K of M.** The shelter's door opens at K sockets of M jobs, K = M − 2, in any order.
8. **The big one.** The headline, if it is a large animal and no moat holds it; otherwise the
   strongest large animal out. From the second socket it hears horns and comes; its call says how
   far. It searches where the horn was, then goes home; a station is safe. If it sees you (rule 4)
   it charges: three hits turn it home, a shell drops it until the siren, and otherwise a man steps
   in and it feeds on him.
9. **Large animals hold their ground.** Come near one and it warns; stay and it charges and takes a
   man, then rests until you have walked on. Go round, risk it, or sprint past, loud. A shell drops
   it.
10. **Stations.** Lit, and nothing attacks inside. A rack shows its rounds through the glass and
    gives once; what the rifle cannot hold is spent (R121). An armoury gives the heavy gun and a
    shell a visit.
    **The map's night (`&way=map`), 2026-12-22, the coordinating session's R219 to R221, reversible:** rules 8 and 11 are
    `BIG_ONE_NIGHT`'s there: it is about from the first minute, answers every sensor, crosses the way between them, and after
    the last hunts the walk to the town's gate ([`round-10/big-one.md`](round-10/big-one.md)).
11. **The siren.** The last socket sounds it. The big one goes to the shelter's door, and the
    two sleeping packs nearest your way home wake beside it (section 9 item 15). Take the lit way or the dark. At the door:
    shoot, shell, wait in the dark for it to wander, or run and lose a man.
12. **The band.** Jobs: the place nearest the door, then each farthest from those chosen, until the
    walk is long enough. Raptors: the park's own loose hunters moved three tenths of the way to a
    middle set by the walk (R134; section 9, item 13); a guard at each job but the first; one beside
    every stretch of a likely walk, spaced wider until the count fits; two to a pack at most; over
    the count, the park's packs farthest from the walk sleep all night, and then the walk's raptors
    farthest from it are not placed (section 9, item 11). Rounds follow the raptors, on racks away
    from the door, an armoury's doubled, none more than the rifle holds: the rest goes on to the
    next rack along the walk (item 14). The cut supplies stations only to a park that built none.
    **The owner, 2026-12-19, against this rule:** "we need the hostile dinosaur pool to draw from the pool of dinosaurs in your park." So the night adds no animal (05's decision 4
    falls; section 13 item 4). "a guard at each job but the first" and "one beside every stretch of a
    likely walk" go, and with them the count made to fit by adding. The band keeps what it holds back
    (over the count, the park's packs farthest from the walk sleep all night) and the rounds on the
    racks, which follow the raptors there are. The three test parks are remade as late parks that own
    a night's worth of animals where they live (his side's *guess*: 20 or more raptors in two or three
    packs on open ground, plus their large animals). A park built at the plain address owns too few
    until the first half changes (`docs/design/06-experiences.md`, a proposal under design round 4):
    there, and only there, the added raptors stay for now, marked temporary in the code with his
    sentence.

Contain stays as built (inventory part 17), with a shell for the flare. It is not simulated, and the
Series-A night never offers it.

| Value | Number | Label |
|---|---|---|
| Rifle at the door; holds, and a rack at most | 6; 12 | *guess*, from A; a rack *core* (section 9, item 14) |
| Window: light, dark; first of a pack; after a man | 3 s, 1.5 s; +1.5 s; +1 s | *guess* |
| Sight: light or sprinting, dark; crouched | 36 m, 18 m; half | *built* (crouched in the light *mine*) |
| Hiss; truce breaks | 1.5 s; 5 s in sight | *built* |
| Earshot: shot, horn, truce break | 48 m | *sim* (72 m *built*) |
| Eyes show; a job's pull; jobs left over; lead to a rack | 48 m; 3 s; 2; at 4 rounds | *guess* |
| Big one: hears; searches; turned by; rests; feeds | 200 m; 45 s; 3 hits in 5 s lit, 2.5 s dark; 60 s; 30 s | *guess*, from B and D |
| Large animal: warns; charges; rests | within 6 m; after 3 s; 15 cells walked | *built* |
| Armoury | 3 shells, 1 carried | *guess* |
| Detail | 6 less the cull: 4 on the reference parks | *built* |
| Band: walk; jobs; middle; pull | 1,500 to 2,100 m (R99); 5 to 7; a raptor per 40 m; 0.3 | *guess*; pull *core* (R134, section 9, item 13) |
| Siren: packs it wakes | 2 at most, the nearest the way home | *core* (section 9, item 15) |
| Band: pacing; packs; rounds | 30 s, widening to 45 s; 2; 1.6 a raptor, 14 at least | *sim*; 1.6 *core* (section 9, item 12) |

## 8. How it is tuned and proved

- Two scripted players in `breachBot.ts` are the oracle: a skilled player who prices each choice in
  seconds, rounds and men, and a first-timer who follows the lead with dice and learns after a lost
  night. `sim.mjs` models both. Values are tuned in `sim.mjs` and confirmed in the core, where one
  pass of this table takes 45 to 50 minutes (the engineer's review).
- A **decision** is a moment the rules give two or more options, none better in every cost, read
  from the rules' state for both players. A first-timer following the lead decides only there.
- **At stake** is only this: eyes in sight (48 m), a woken pack within 48 m, a large animal beside
  the way, the big one within 96 m. A choice is never a stake.
- Targets are for first attempts, 100 seeds a park; in the core a rate of 20 percent is known to
  ±8 nights (binomial, 95 percent). The core checks the order on five parks a builder.

| Number | Target | *sim* now |
|---|---|---|
| Seconds to the first shot | 120 or fewer | met on 12 rows |
| Minutes with a decision | skilled 70%, first-timer 60% | met on 4 rows; skilled 59 to 67% on five parks; first-timer 53 to 57% on six-round parks |
| Minutes with nothing at stake | 10% or fewer | met on 11 rows; follower first-timer just over |
| Longest stretch with nothing at stake | 90 s | met on 7 rows; sprawling first-timer 94 s; follower and careful 101 to 123 s |
| First nights lost of 100 | skilled 5, first-timer 20 (R129 (3)) | skilled 0 to 6 (compact 6); first-timer 5 to 24 (follower 23, optimiser 24) |
| Minutes a night | reference 7 to 15 skilled, 9 to 25 first-timer; six-round 15 to 25 and 18 to 35 | met on 9 rows; optimiser 14.4 and 15.0, careful first-timer 17.0 |
| Rounds | skilled ends with 4 or fewer; first-timer dry in half the nights | met on 12 rows |
| Men lost (the owner, 2026-12-19: "you shouldn't be losing guard very often") | skilled 0 or 1, first-timer 1 or 2 on a first night on a reference park (his side's reading of his words; 05's own was 0 to 2 and 2 to 4) | not yet measured against the new target |
| Packs the skilled player passes | 25 to 80% | met on 5 rows; exposed 19% |
| Kills | skilled 6, first-timer 3 or more | met (7 to 16) |
| The order, six-round parks | careful costs no more than the others, within 0.1 | met |
| The gap, six-round parks | the first-timer's cost spans 2.0 or less | met: 1.46 |
| Two nights | each pair of reference parks differs by 10 points in the skilled player's walk or fights in the dark | met: walk 53, 41, 28%; fights 48, 29, 18% |

`sim.mjs` meets 106 of 127 (*sim*; 94 since section 9 items 11 and 12, and 93 since items 13 to 15, all measured on parks from the real cut). Each miss is a number in rule 12 or a script; step 8 of
section 11 closes it, or changes its target here with the reason. R129 (3) stays the test of the
restart: on the reference parks the first-timer loses 17, 14 and 6 first nights of 100 (*sim*). Its
fallback, a man every second time, means nothing without saves, so a miss in the core brings the
band's amount down instead. The men-lost targets are below R123's "a skilled player loses one or two
on most nights, a first-timer three to five", because a Series-A row holds four.

**Amended 2026-12-19 by the owner's ruling.** A man is now the rare, heavy cost, and his scene (rule 3)
must stay an event. The men-lost targets above are lower than 05's own, and first nights lost stay as
they were. The night is brought there with windows, pack sizes, how often a pack can be passed and
what the lead does when the rifle is low; not with more rounds ("keeping a low ammo count": six at
the door, twelve in the rifle, the racks as rule 12, never raised to make the night kinder) and not
with a bar of health. Later the same day the owner said "yes you can take a hit yourself." Two states and no bar
(rule 3): a first hit hurts, and a man is spent only on a hit that lands on a hurt player. The
men-lost targets stand as amended.

Five strangers wrote some form of "Both nights looked and played like the same night twice"
(*research*: `verdicts.md`). The band puts its raptors on dark ground first, so a park walked by
lanes is fought with men and one walked by paths with rounds. The two-nights target measures that,
and a stranger who plays two parks judges it.

## 9. What the simulation changed

Each item is one change against the final rules, 100 seeds (*sim*). Three reasons the 20-seed
version gave did not hold at 100 (the engineer's review) and are dropped.

1. **K of M stays.** Needing every job, the reference parks lose 69 to 86 first nights of 100 for
   both players; 88 of 127 targets.
2. **Earshot is 48 m.** At the built 72 m the first-timer loses 41 to 45 of 100 on the reference
   parks, and the skilled player 41 and 42 on compact and sprawling; 90 targets.
3. **Two to a pack.** With the park's own packs in threes, the follower first-timer loses 51 of 100
   against 23.
4. **Pacing widens to 45 s at most.** At 60 s the six-round quiet stretches run 92 to 132 s.
5. **A rack gives once (R121).** With racks that give again, the follower's skilled player ends with
   8 rounds against 3, and the careful skilled player costs 0.29 against the optimiser's 0.09.
6. **The cut supplies stations only to a park that built none.** With both kept, the first-timer
   loses 49, 53 and 24 on follower, optimiser and careful, against 23, 24 and 5.
7. **The truce breaks as the owner wrote it.** With only the pack that saw you and the detail as
   usual, the first-timer loses 10, 22, 20 and 3 on sprawling, follower, optimiser and careful,
   against 14, 23, 24 and 5. His rule costs 1 to 4 nights of 100.
8. **The moat no longer keeps the order.** With careful's moat open, its first-timer costs 2.27
   against the optimiser's 3.01. A moat still holds its animal.
9. **Rules 3 and 5 say what the sim plays.** In the engineer's runs on the first sim, a roster of
   six took the follower first-timer from 23 to 40 lost of 100, and woken packs that strike in the
   dark to 55. Rule 3 now has the roster and the cut-off men, and rule 5 the dark that hides you:
   the follower first-timer loses 23 (*sim*).
10. **Stakes and decisions are counted strictly** (section 8).

### What the measurement on real parks changed (core round six, 2026-12-18)

Measured on parks from the real cut, not the design round's files: 60 seeds of each scripted
builder's six-round park (`playGame(seed, builder)`, the game's seed) and the three reference parks,
each with 100 night seeds, each night `bandOf(siteOf(cutOf(park)), seed)` played by `sim.mjs`'s
skilled player and first-timer (`node tools/core-band.ts cost`, then `sum`). Cost is section 5's: men
lost plus 4 a lost night, the mean of 100 first attempts. *core* marks these figures.

Why the order failed. A careful park moats its hunters (own raptors 0.7 on the mean, against the
follower's 9.0 and the optimiser's 7.4) and builds more stations (4.8 against 3.9 and 3.9). Its amount
was the least (22.4 against 25.6 and 24.7), but the pacing places a raptor beside every 45 s of every
likely walk, and the likely walks run between every pair of jobs, stations and doors: on seeds 13, 50
and 60 it was served 33, 33 and 30 against 24, 22 and 19 wanted, 19, 17 and 17 of them beside no part
of the walk, with none of its own to hold back. It was served more than the optimiser's park on 25 of
60 seeds, by up to 12 (*core*). Not the amount, the pull or the jobs (4 of 6 on all three). The
design round's careful park overshot too (own 0, five built stations, 26 served against 22 wanted);
one park a builder hid it. In cost the order held in the median (first-timer careful 2.76, follower
2.84, optimiser 2.96); what failed was the spread between parks of one builder (first nights lost 1
to 83 of 100; over 20 on 19, 24 and 24 parks of 60).

11. **The count fits.** Rule 12 said "spaced wider until the count fits", and item 4 stops the
    spacing at 45 s; past it, a park with none of its own to hold was served more than its amount.
    Now, still over after its own packs sleep, the walk's raptors farthest from it are not placed.
    Served (`core-band order`): careful median 24 to 22 (17 to 28), optimiser 25 to 24, follower 26
    to 25; careful over the optimiser on 25 to 15 of 60 seeds, by up to 12 to 4, and beyond the
    band's amounts on 21 to 0. First-timer cost medians careful 2.76 to 2.52, optimiser 2.96 to 2.82,
    follower 2.84 to 2.83; first nights lost over 20 on 19, 24, 24 to 15, 20, 25 parks of 60; the
    careful first-timer's longest quiet stretch 127 to 141 s (median of parks).
12. **Rounds 1.6 a raptor** (was 1.1). Against item 11 alone: first-timer cost medians careful 2.52
    to 2.10, optimiser 2.82 to 2.45, follower 2.83 to 2.61; careful cheaper than the optimiser on 37
    to 42 of 60 seeds paired, the optimiser cheaper than the follower on 31 to 33; first nights lost
    over 20 on 15, 20, 25 to 5, 15, 19 parks of 60, and under 3 on 3, 1, 2 to 8, 1, 4; the
    first-timer runs dry on 59 to 61 nights of 100 (median of parks; 70 to 74 before); quiet
    stretches 133, 114 and 120 s (127, 111 and 120 before both items). Reference parks, first-timer
    first nights lost: compact 18 to 12, sprawling 13 to 10, exposed 2 to 3. Beyond 1.6 the racks
    overflow the rifle's 12 and little changes (2.0: over 20 on 4, 11, 18). On the design round's
    files `sim.mjs` now meets 94 of 127 (103 with item 11 alone, 106 before): with more rounds the
    skilled player ends with more than 4 on three parks and nights run short of their minutes.

What is not met on parks from the real cut, with both items (*core*): the order holds in the
median (2.10, 2.45, 2.61) but not on four seeds in five paired (42 and 33 of 60): the optimiser's and
the follower's parks are the same in what rule 12 reads (wire raptors out, dilophosaurs on a tie, the
tyrannosaur behind electric; own lower on 30 of 60, equal on 15), and a park's cost is a property of
its ground (1.06 the spread between parks of one builder) that the band's terms explain little of
(none correlates above 0.5). The gap is met (0.51, target 2.0). The first-timer loses more than 20
first nights of 100 on 39 parks of 180, and fewer than 3 on 13: the spread of one builder's parks
(0 to 81) is wider than the window. The least any park is served is 17 (reference 24). Section 12's
"Rule 12 pulls halfway" is a fixed point, so the pull stays a half: a pull of 0.4 with
rounds at 1.3 brings the parks over 20 down to 21 of 180 and keeps the median order, and a middle of
one raptor per 50 m with rounds at 1.5 to 13 of 180 but puts the careful park's median over the
optimiser's (1.78 against 1.74); both lengthen the careful quiet stretch by 30 to 40 s.

(R134 has since let the pull go: item 13.)

### Three mends to rule 12 (core round seven, 2026-12-18)

Measured as in round six, on the same 180 parks and the three reference parks, with 50 night seeds
a park for each setting (`node tools/core-band.ts cost --ref --from 1 --to 60 --nights 50 --set ...`,
then `sum`; first nights lost are counted out of 100). Items 14 and 15 were measured first, each
against the rule before it (the first base is the rule as round six left it), and the pull last,
with both. First-timer unless marked. The siren's share is of
first nights lost after the last socket sounded, and of the cost (men lost plus 4 a lost night)
lost after it.

13. **The pull is 0.3** (R134: any pull from 0.3 to 0.5 is "a little bit", picked by measure,
    keeping the order of the builders' medians, taking the fewest parks over 20). With items 14 and
    15, by pull (0.5, 0.45, 0.4, 0.35, 0.3): cost medians careful/optimiser/follower 1.82/2.32/2.20,
    1.64/2.02/2.02, 1.64/1.78/1.72, 1.32/1.50/1.66, 1.26/1.42/1.50, so the order holds only at 0.35
    and 0.3; parks over 20 lost 23, 12, 11, 5, 2 of 180; parks under 3 lost 27, 42, 56, 73, 88.
    At 0.3 the careful park is served 13 raptors at the median (10 to 18; 22 before), the optimiser
    18, the follower 19, the reference parks 18 to 20 (24 to 27 before); the longest quiet stretch
    grows to 201, 144 and 144 s at the median of parks (133, 114 and 119 before); the reference
    first-timer costs compact 1.56, sprawling 1.92, exposed 1.16.
14. **No rack gives more than the rifle holds** (12, `BAND_05.rifleHolds`). Round six's racks held up
    to 24, and a player who picked one up saw the rest "spent" (the follower's seed 33 racked 20 and
    19). The band now spreads its rounds: what is over 12 goes on to the next rack along the walk
    (after the last, the first), then to the stations by the door; past every station's 12 it is
    not placed (rounds the rifle could not have held). Over 12 before: 61, 44 and 7 racks on 45, 36
    and 6 parks of 60 (follower, optimiser, careful; `.audit/c7/racks.ts`); after: none. Cost
    medians careful 2.00 to 2.00, optimiser 2.46 to 2.48, follower 2.50 to 2.40, so the median order
    breaks (the optimiser now costs more than the follower); first nights lost over 20 on 4, 16, 20
    to 4, 15, 15 parks; the worst follower park 84 to 46. The follower's seed 33: skilled first
    nights lost 66 to 2 of 100, first-timer 28 to 24.
15. **The siren wakes two packs at most,** the nearest the way home first (`BAND_05.sirenWakes`; it
    woke every sleeping pack within earshot of the way). Round six read most first-timer losses as
    coming at the siren; counted, they do not: before this item the siren's share was 0.42 of
    first nights lost and 0.35 of the cost (the skilled player's 0.77 of a cost of 0.04 to 0.08).
    So every count meets "under a half" for the first-timer, and none from 1 up does for the
    skilled player. By count (unlimited, 3, 2, 1): raptors it wakes on a night that reaches it 3.59,
    2.48, 1.85, 1.01; raptors shot on the way home 2.45, 2.44, 2.47, 2.51 (the ending keeps its
    fights: the door's pair and packs already awake meet you as before); first-timer share of cost
    0.35, 0.31, 0.30, 0.28, skilled 0.77, 0.64, 0.60, 0.54; parks over 20 lost 34, 23, 23, 21 of
    180. Two keeps "packs" in the rule's words and nearly all of the gain. Cost medians 2.00, 2.48,
    2.40 to 1.82, 2.32, 2.20: the order is still broken between the optimiser and the follower.

With all three, on 100 night seeds a park (`core-band cost` + `sum`; before = round six's final,
after = core round seven's, `.audit/c7/runs/final.jsonl`), first-timer: (a) cost medians careful
2.10 to 1.16, optimiser 2.45 to 1.32, follower 2.61 to 1.52, the order kept; paired by seed,
careful cheaper than the optimiser on 42 to 40 of 60 and the optimiser cheaper than the follower
on 33 to 34 (target 48: not met); skilled medians 0.04, 0.09, 0.09 to 0.01, 0.02, 0.04. (b) The
span of the medians 0.51 to 0.36 (target 2.0: met). (c) Parks losing more than 20 first nights of
100: 39 to 2 of 180 (0, 1, 1); fewer than 3: 13 to 72 (32, 21, 19), so the window's floor now
fails where its ceiling did. Reference parks' first nights lost compact 12 to 6, sprawling 10 to 5,
exposed 3 to 1. (d) The least any park is served 17 to 10 (careful; reference 24 to 18). (e) The
longest quiet stretch, median of parks, 133, 114 and 120 s to 201, 143 and 146 s: fewer raptors
on the same walks leave longer walks with nothing at stake, further from section 8's 90 s. The
follower's seed 33, where the skilled player lost 65 of 100 first nights, now loses 0 (first-timer
28 to 11). The siren's share of first-timer first nights lost is 0.30, of their cost 0.31; the
skilled player's 0.58 of a cost of 0.01 to 0.04. On the design round's files `sim.mjs` meets 93 of
127 (94 before). What is left is (c)'s floor and (e): the band at 0.3 is easy for a first-timer on
two parks in five and quiet for long stretches on the careful park; a pull of 0.35 gives over 20 on
5 and under 3 on 73 with quiet stretches 176, 125 and 140 s (50 nights), if the owner would rather
trade.

## 10. Kept, reworked, deleted

Parts as numbered in `round-3/research/inventory.md` section 1.

1. **The cut and the opening.** Kept. Its prompts become keycaps (section 6).
2. **The door.** Reworked: the rifle with 6 by the map; the door's pair in place of 4 empty cells.
3. **The map.** Reworked: jobs inked in blue with their shapes, crossed when done, as the owner has
   it: "When something has changed (probably broken) he’ll note it on the map in blue ink." Stations
   and armouries ringed. "WISH YOU WERE HERE" and the WASD lines deleted.
4. **The lead.** Reworked: the nearest job, a rack at 4 rounds, home after the siren. The lead to the
   first rifle is deleted (R122).
5. **The door's relay.** Deleted.
6. **Relays and holds.** Reworked into one kind of job. The holds, kept seconds, the relay that
   powers a station, scenes' wiring and the cells a job lit are deleted.
7. **Stations alive and dark.** Reworked: every station lit. Dark stations, the power chain, station
   saves and R126 (b) deleted.
8. **Racks.** Reworked: 1.6 rounds a raptor (1.1 until section 9 item 12), the rifle holds 12, a rack gives once. The 1.5 times the
   need, the rifle's 24 and R121's first load deleted.
9. **Flares.** Deleted in step 7, with the headline's strike. Contain takes a shell.
10. **The detail.** Reworked: rule 3. The 65 and 85 percent rolls deleted.
11. **Saves and waking.** Deleted in step 4, which builds the R129 restart. R91 and R119 go.
12. **The truce.** Kept: the sight clocks. Reworked: the break, the shot that wakes, the woken wait.
13. **Packs.** Reworked: rule 12. R117's truce packs and R60's sentry deleted. Compies are dressing.
    R125's stand kept.
14. **The headline.** Reworked into rule 8's big one, shootable. The strike by cells walked deleted.
15. **Large animals.** Kept: the warning, charge and rest. A shell replaces the flare's stop.
16. **The strongpoint.** Reworked: the sockets on the shelter's door.
17. **The endings.** Kept, with a shell in contain; the card keeps section 6's lines. The morning
    after, and the way to it, stay with 04 section 8 and the builder lane.
18. **The band.** Reworked to rule 12. The 80 percent pull deleted. `BAND_MEASURE` goes only after
    night-trace stops importing it.

**Sprint and crouch** are kept as built: sprint is loud, crouch halves your pace and sight range.
**Art** now used at night: gate signs (the map's shapes), `reload` at a rack, `roar`, `seize` and
`tackle`. **HUD:** the brass row, the faces row and the sockets; the objective line, the relays'
count, the roll call and the view model's captions are deleted.

## 11. The build order

Each step ends in a check in the pure core and a playable publish, and each check prints step 1's
columns beside `sim.mjs`'s row. Sizes are my guesses, about 18 agent-days in all.

1. **Measure first** (2 days). night-trace gains a night seed apart from the park's, cached
   six-round parks (five a builder), and columns for first shot, kills, first-attempt lost nights,
   stake by minute in section 8's terms, passes and decisions from the rules' state. Check: today's
   night printed as the baseline. Nothing is deleted.
2. **The bridge** (1.5). `nightOf` carries the lit path and dark lane as two ways, back gates, yards
   and pen names; `PenState` gains a name and a keeper gate; `generate.ts` lights only the path;
   `cutAt` supplies stations only to a park that built none; `nightReportOf` marks a moat-held pen
   held and names a cut-off man at his station. Check: on the six parks the job places, lit cells
   and names equal `sim.mjs`'s.
3. **Rule 2, the verb** (1.5). Rule 1 and rule 2, the window from the leap. Check: a test that
   measures the window in the light and the dark against section 7's table.
4. **The detail and the restart** (2.5). Rule 3. Saves, waking, R91's feeding and `hits.ts`'s reload
   are deleted here, with `save.ts`'s 'saved' and 'reloaded', the gate's save-check and the card's
   saves line. Check: `detail.test.ts`; men and nights lost.
5. **Jobs and the sockets** (2.5). Rules 6 and 7 and the map's ink. The door's relay, the lead
   relay, the holds and the power chain are deleted, with `core-nights.ts`'s lead count, the first
   relay that proof:shapes photographs, and 'relayOn'. Check: `rulings.test.ts`, rewritten here;
   minutes a night.
6. **Wake** (1.5). Rules 4 and 5. Check: `truce.test.ts`, `warnFirst.test.ts`; first shot, passes.
7. **The big one and the large animals** (3). The headline made an actor that shots hit
   (`contract/breach.ts`); rules 8, 9 and 11; shells; contain with a shell. The strike by cells
   walked and every flare are deleted here, with their HUD, input, touch and sound. Check: the big
   one never reaches you without a horn or the siren.
8. **The band** (2). Rule 12 in `generate.ts`. Check: served counts and tours within 10 percent of
   `sim.mjs`'s; each miss in section 8 closed, or its target changed in 05 with the reason.
9. **The screen** (1.5). The rows, sockets, red lamps, racks through glass, eyes, the big one's call,
   the siren, keycaps, and section 6's words and no others. Check: the look tools' captures. **A
   stranger plays two reference parks and one six-round park.**

Lanes first: **gameplay** steps 1 and 2; **look** the rows and sockets, then red lamps and racks
through glass; **actors** eyes low in the dark, the hiss, `tackle`, `seize`; **sound** the horn, the
big one's call, the siren, the empty click.

## 12. The brief's fixed points

1. **The second challenge.** The night is the builder's park: jobs at its places, its hunters
   counted, rounds on its stations. Rule 12 pulls a little bit: 0.3 to 0.5 of the way, 0.3 by
   measure (R134; 13.4). The detail is seen only taking a
   hit. It is a shooter on a prebuilt park (*sim*: 7 to 10 kills a night on the reference parks).
2. **R108.** A man is seen only as he steps in. A cut-off man is not drawn.
3. **One band and the order.** Rule 12 serves every park; the order and the gap are targets.
4. **R99.** Jobs farthest apart; the walk aims at 1,500 to 2,100 m. The reference parks fall short:
   888 to 984 m at 6 or 7 jobs, all the band finds (*sim*).
5. **Good security makes the animals wait.** The cut is 04 section 8's, but the live game cuts after
   Series A (section 5). A moat holds its animal; near stations put racks and refuges near.
6. **Little text.** Counts are pictures. While playing the screen shows 6 words (section 6).
7. **The look.** Low-poly PS1 horror with eyes, lamps and brass in the dark; no glitch, no noise.
8. **`[...]`.** Nothing here draws on a set-aside passage.

The game is original: the parts are named in the research for the feeling, and no other game's set
of mechanics, creatures, levels, interface or look is recreated.

## 13. Decisions here that are mine, for the owner to overturn

1. **The verb is shoot.** His verb for the walk is "going around the park to fix shit" (S5); here
   fixing is a 3 s pull, and the fights on the way are the verb. Stranger H: "I could not tell what
   the rifle was for." (`docs/play/breach-h/README.md:6`).
2. **A's core with D's cause,** over the owner's judge, who ruled out "the sleeping park as the core"
   for S18 and S19. Stranger E's scares came "not because of me", and three judges ranked D first.
   The night still comes unasked twice: the cut's claw, and the siren, which wakes the way home.
3. **The band is a formula tuned offline** (the engineer, over the conversion judge, B, C and E). It does not keep the
   order by itself (section 9), so the order and the gap are targets.
4. **The pull is a half,** for "a little bit" (R134 since lets it be 0.3 to 0.5, and the core
   measured 0.3: section 9 item 13). On all six parks it only adds: careful from its own 0
   raptors to 22 (26 before section 9 item 11), follower 14 to 27, optimiser 12 to 26, the reference
   parks 0 to 11 to 13 (*sim*); on parks from the real cut, every one of 183 (*core*). No park here is
   made "a little bit easier". A Series-A park owns no hunter, and a shooter needs raptors. The core
   holds this as one switch, `HELD_05.bandOnlyAdds` (src/core/data/held.ts; off: the pull both ways), which `bandOf` reads; it plays alike either way on
   every scripted park, whose own raptors are all below the middle.
   **The owner's now, 2026-12-19, against 05:** "we need the hostile dinosaur pool to draw from the pool of dinosaurs in your park." The night adds no animal. `bandOnlyAdds` goes;
   the pull no longer raises a park's count, and the band keeps only what it holds back and the
   rounds on the racks (rule 12). A park with few raptors gets a thin night until the first half
   leads every player to own a night's worth (`docs/design/06-experiences.md`).
5. **Six less the cull, and a cut-off man at a built station** (over R116). He is never drawn, so he
   is not the man behind glass the owner's judge ruled out. In the owner's sentence, finding lives is
   the cost of "cowboy moves"; here it is the cut's cull, and a Series-A park has no life to find.
6. **Every landed hit kills the man,** against "usually at the cost of their own life". A man who
   lived would cost nothing, and the row would stop counting.
   **The owner's now, 2026-12-19: "Both die".** The man dies and so does the raptor (rule 3). It
   goes on with its scene, not before: the view no longer turns to him.
7. **The truce breaks as he wrote it:** "every nearby ‘saur homes in on you", and "your squad won’t
   take one for the team the second time". It costs 1 to 4 first-timer nights of 100 (section 9).
   The NPC of "later on you’ll get an NPC" is not designed for.
8. **The rifle is at the door,** overturning R122, which read "This is the sneaking part." as an
   unarmed first stretch. Seven strangers wrote that they were never short of rounds, and two that
   the rifle was "for nothing" (B, F). Here the sneaking part is passing the door's pair to keep six.
   **The owner's now, 2026-12-19: "Agreed with giving you the rifle early and keeping a low ammo
   count."** R122's unarmed stretch and the lead to the first rifle go.
9. **Flares are deleted and the heavy gun stays.** Flares are a second weapon the count does not
   need (S20). The heavy gun is S16. One shell is carried at a time, so a second armoury is a second
   place to reload: "You want them distributed."
10. **No bodies with rounds** (the conversion, over the shooter and the engineer).
11. **Shots are loud** (the shooter and the owner's judge, over A's silent shots).
12. **The big one hears horns from the second socket** (D and B) and is a large animal. A loose
    raptor headline leads its pen's packs.
13. **Earshot is 48 m,** down from the built 72 m (section 9).
14. **K of M, K = M − 2.** His words are "they have to do certain things in the park"; needing every
    job loses most first nights (section 9).
15. **Shapes and no names.** Of named guards he said "Okay I don't know who these people are."
16. **Moving the cut to the IPO is the owner's call,** through the builder lane. Until then the
    night is section 5's Series-A night.
17. **"As yourself, you are slower and your vision is blurrier." is not answered.** It opens a
    set-aside passage, and "As yourself" is set against something in it.

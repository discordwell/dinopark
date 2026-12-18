# 05. The night's core: eyes against brass

Written 2026-12-18 by a worker of the night-core round, from the owner's notes ("The three
challenges" in [`../owner-notes.md`](../owner-notes.md)), 04, and a design round kept in
[`round-3/`](round-3/README.md): two pieces of research and six parks as data, five blind drafts
that each carry a runnable simulation, and six judges. This document replaces the night's rules in
`01-mechanics.md` and the rulings it names as deleted. Where the two disagree, this one wins. Where
this one and the owner's words disagree, his words win.

What the strangers wrote of the night before this: "I was never short of anything.", "The rifle was
for nothing." and "two strong scares that happen to me and not because of me" (research:
`round-3/research/verdicts.md`).

The core is draft A's (short of rounds) with draft D's cause grafted in, and single parts from B, C
and E. Section 13 says why, and where the judges disagreed.

Numbers carry a label. *sim* means printed by [`round-3/synthesis/sim.mjs`](round-3/synthesis/sim.mjs)
(20 seeds a row on the six parks, medians unless said; about 2 s, one process). *research* names its
file. *built* means the night as built today, from `round-3/research/inventory.md`. *guess* is a
starting value for the scripted players to tune (section 8). Every value in the rules of section 7
is a guess unless it is marked otherwise.

## 1. The night in one sentence

**Every animal you wake between the door and the way out costs a round, a man or the long way
round, and your park never holds rounds enough for all of them.**

The verb is shoot. Before each fight the player counts two things on the screen: the pairs of eyes
ahead and the brass in the rifle. Then they shoot, pass or go round. Nothing attacks that they did
not wake, by a job's horn, a shot or walking into sight. The rounds are on the racks of the stations
the park has, so where the builder put the stations is where the night's brass is. That is the
owner's "regret it when that’s their ammo refills" (S15 in the owner's judge's list), and his
"fodder velociraptors that jump at you and big dinos that you really ought to avoid".

## 2. The objective

Reach the staff shelter. Its door opens when enough of the board's lamps are lit: K lamps of M jobs,
K = M − 2 (*guess*, from A). The board is the only objective on screen. It is a row of lamps, each
under the name of the animal whose pen the job is at, so the job at Juniper's back gate is a lamp
under the name Juniper. Nothing else is written.

What is at stake is the detail, drawn as a row of faces. A man is spent for each raptor that lands
and each charge that lands. With no face left, the next one that lands ends the night, and the night
begins again at the door, whole (R129 (2)).

## 3. The core mechanic: eyes against brass

**What the player does each minute.** Walks between the board's jobs and the stations' racks, and at
each pack on the way chooses one of three things. *Shoot*: the first shot at a pack that has not seen
you never misses, the rest are aimed against a window of seconds, and every shot is heard. *Pass*:
crouch by in the dark where it sees least, at half pace. *Go round*: the long way, which costs
seconds and sometimes walks into another pack. At each job the box shows a red lamp for each pack
in earshot before the player pulls it. Pulling is 3 s, and the horn calls those packs to the job.

**What they are short of.** Rounds. The night holds 1.1 rounds for each raptor in play (rule 12), so
a player who shoots every pack runs dry, and a first-timer runs dry on more than half the nights
(*sim*: 11 to 17 nights of 20 on the reference parks). The brass row under the sight shows the
rifle's rounds. A rack's rounds show through the station's glass, so the player knows what a walk to
it buys before they make it. A missing round costs a man, and the faces row shows what is left. Time
matters when the big one comes: from the second lamp its call says how far off it is.

**What a good decision is.** One that keeps both counts. Spend rounds in the light, where a raptor
gives you 3 s, and keep men in the dark, where it gives you 1.5 s. Pass what does not stand between
you and a lamp. Leave a guarded job when two cheaper ones remain (K of M). Walk to a rack before a
job with more red lamps than brass. The skilled scripted player passes 22 to 62 percent of the packs
it meets and loses no night on five of the six parks (*sim*).

**What losing is.** The last face goes, and then a raptor or a charge lands on you. The night starts
again at the door as it was at the cut. A lost night costs the minutes played (*sim*: a first-timer
loses 0 to 6 nights of 20 on its first attempt, by park).

**Minutes 5 to 20, for a stranger.** From minute 5 to 10 the player knows the loop: eyes, brass, a
lamp. The second lamp brings the big one's call, and the player learns that a station is a place to
run to. From minute 10 to 20 the board is nearly lit, the racks they passed are emptier, and the
jobs left are the guarded ones they skipped. The last lamp sounds the siren. The way home wakes, and
the big one waits at the shelter's door. On the reference parks the night ends at 8 to 13 minutes
(*sim*); on the six-round parks at 13 to 22 (*sim*).

## 4. What the rifle is for

It is for raptors. One hit drops one raptor (*guess*, from A), so a round is a raptor and the brass
row is a count of the raptors the player can afford. It kills nothing larger. It turns the big one:
three hits inside its charge send it home for 60 s (*guess*, from B). A round fired at any other
large animal makes it charge (*guess*, not simulated). The armoury's heavy gun is for the large
animals: a shell drops the big one until the siren, or drops a large animal for good (S16).

Every shot carries 48 m and wakes the nearest sleeping pack in that reach. Shooting is therefore
also a choice about what comes next. The first shot is at the two raptors feeding at the edge of
the lit plaza outside the door, taken by choice (*sim*: a first-timer's first shot at 11 to 44 s; a
skilled player's at 49 to 148 s, because it often passes them). No row of the table reads fewer
than 8 kills (*sim*).

## 5. Day to night

| Builder decision | In the dark |
|---|---|
| Guest path | The lit way. Sight runs 36 m both ways (*built*). A raptor gives 3 s; rounds are spent here |
| Keeper lane | The dark way past every back gate. Sight 18 m (*built*), 9 m crouched. You pass unseen more often, but a raptor gives 1.5 s; men are spent here |
| Keeper yard | The larder. The park's own loose hunters feed at the nearest yard within 6 cells of their back gate (*guess*), else at the gate. A valve job at the yard's door calls them |
| Viewing spot | A relay job, lit and loud. Every hunter the spot showed can see you there |
| A scene | Its relays are wired: one pull lights the scene and counts one lamp. Its banner is a landmark |
| A pen and its animal's name | A job at its front and one at its back. The board names the job by the animal. The headline's pen has its jobs too: "you have to go right to their house because nobody’s home" |
| Fence | Who is out, as built (fence strength against the animal's). Electric pens are open. A moat holds its animal all night |
| Station, hidden | A lit refuge and a rack seen through the glass. A station the player built adds a face to the row the first time it is entered. A hidden one is far from the jobs, so its rounds cost a walk |
| Armoury | The heavy gun and 3 shells (S16). One shell stops the big one or a large animal |
| Control room | Where the claw comes in and the night begins, at the door |
| Staff shelter | The way out. The board's lamps are on its door. After the siren the big one waits there |

The map in the player's hands rings every station and armoury, so what they hid can be found. When
the big one calls, the nearest station lights on the map (from the horror judge).

**One band for every park.** The owner: "So if the player made very good decisions we make it a
little bit harder on them. If they made very bad decisions, we make it a little bit easier on them."
Rule 12 is the band. It is a formula over the park at the cut, tuned offline by the scripted players.
It chooses the jobs from the park's own places so the walk crosses the park, counts the park's own
loose hunters near that walk, and moves that count half the way to a middle set by the walk's length
(*guess*: one raptor per 40 m). It places raptors so that no 30 s of a likely walk is without one,
widening the spacing if that would exceed the count. It never moves a station, an armoury, a fence
or a pen, and never changes a window, a hit or a weapon.

**The order is kept.** A careful park is still a little better off. On the six-round parks the
band serves 23 raptors to the careful park, 28 to the optimiser and 30 to the follower (*sim*), and
the first-timer's cost (men lost plus 4 for a lost night, a mean) is 0.95, 1.60 and 3.50 (*sim*). The
skilled player's cost is 0.05 or less on all three (*sim*).

## 6. The first five minutes, with almost no words on screen

As played on compact by the first-timer of `sim.mjs`, seed 1, where it is measured; the rest is how
the screen shows it.

- **0:00.** The cut, the claw and the tunnel, as built. The door shuts behind you. By the map lies
  the dead man's rifle: hold E and the brass row reads six. The board shows five lamps under five
  names; the shelter wants five of seven (*sim*). Through the door, at the edge of the lamps, two
  raptors feed with their backs to you.
- **0:00 to 0:30. The first choice.** Shoot them: the first round always drops one, the second gives
  a few seconds in the light, and two or three of six rounds are gone. Or pass them along the lamps
  and keep all six, with a chance one looks up. The first-timer of the sim passes them unseen at
  10 s. The lead's V points to the nearest job, the lab. Its box shows one red lamp: the pair just
  passed is in earshot. The first-timer pulls it at 20 s and the horn calls the pair back. Two
  rounds, two raptors, and the rifle holds four (*sim*).
- **0:30 to 1:30.** At four rounds the lead turns to the nearest rack. Through the station's glass
  the rack shows eight rounds; the first-timer takes them at 83 s and has twelve (*sim*). The
  station's own box is a job: one red lamp. The horn calls two, and the board's second lamp lights.
- **1:30 to 3:00.** From the second lamp the big one hears horns. Tansy the triceratops calls, and
  the loudness says she is 35 s off (*sim*). The first-timer moves on. On the way a stegosaurus
  stands on its ground and stamps. **The second choice:** go round, which costs seconds, or press
  on, which risks a charge. The first-timer goes round, passes a pair in the dark, and lights the
  third lamp at Bramble's back gate at 171 s with nine rounds before the horn (*sim*).
- **3:00 to 5:00.** On the next leg the stegosaurus stands in the way again, and this time the
  first-timer presses on. It charges at 198 s; a man steps in front of it, in view, and is thrown.
  A face on the row goes dark (*sim*). The fourth lamp lights at 268 s with six rounds before the
  horn, and the lead turns to a rack again.

Afterwards the screen shows that each choice mattered: the brass row at the next red lamp, and the
faces row after the charge. The only words are the animals' names on the board.

## 7. Rules

1. **The rifle.** The dead man's rifle lies at the door with 6 rounds and holds 12. Two raptors feed
   at the edge of the lit door plaza, seen before they see you.
2. **One hit, one raptor.** A raptor that comes for you gives a window: 3 s in the light, 1.5 s in
   the dark, 1.5 s more for the first of a pack, which stands in view before it leaps (R125). A
   first shot at a raptor that has not seen you never misses. The rifle kills nothing larger.
3. **A man for a raptor.** When a raptor's window closes, a man of the detail steps in, kills it and
   dies in view (R108, R123). The next raptor's window is 1 s longer. With no man left the night is
   lost and begins again at the door, whole (R129).
4. **Truce and sight.** Every animal starts asleep or feeding. Eyes show at 48 m. Beside a pack
   (24 m) it sees you 35 percent of the time in the light and 15 in the dark, 10 and 5 crouched. A
   pack that sees you rises and hisses (S9): back off and it settles, stay and it comes.
5. **Noise.** A shot carries 48 m and wakes the nearest sleeping pack in reach. If you stand, it comes
   now. If you walked on, it waits awake where the shot was and comes out at you when you pass.
6. **Jobs.** A relay at a pen's front, a gate at its back, a valve at a yard, a breaker at a station
   or the lab. Each is 3 s of E. Before you pull, the box shows a red lamp for each pack within
   48 m; the horn calls them all, one at a time. The job nearest the door has no guard. A done job
   lights its cell and the cells beside it. The lead points to the nearest job, or to the nearest
   rack when the rifle holds 4 rounds or fewer.
7. **K of M.** The shelter's door opens at K lamps of M jobs, K = M − 2, in any order.
8. **The big one.** The headline hears horns within 200 m from the second lamp on and comes at 6 m/s;
   its call says how far. It searches where the horn was for 45 s and goes home; in a station you
   are safe. Near you in the open it charges: three hits in 5 s lit or 2.5 s dark, each hit adding
   0.4 s, turn it home for 60 s; a shell drops it until the siren. Otherwise it takes a man and
   feeds over him 30 s. A moat holds it all night.
9. **Large animals hold their ground.** A loose large animal stamps when your way crosses its ground.
   Go round, or press on: it charges 40 percent of the time (15 crouched) and takes a man, then rests
   120 s. A shell drops it.
10. **Stations.** Every station is lit and nothing attacks inside. Its rack shows its rounds through
    the glass; you take what the rifle has room for, once. A station the player built adds a face to
    the row when first entered. The armoury gives the heavy gun and 3 shells.
11. **The siren.** The last lamp sounds it. Until you are in, it wakes every sleeping pack within
    48 m of the way you take, and each comes beside that way. The big one waits at the shelter's door:
    shoot it, shell it, wait 50 s in the dark for it to wander, or run and lose a man.
12. **The band.** Jobs: 5 to 7 from the park's places, the nearest to the door first, then each the
    farthest from those chosen, as many as bring the walk into 1,500 to 2,100 m. Raptors: the park's
    own loose hunters near the walk, moved half the way to one per 40 m of walk; a guard at every job
    but the first; one beside every 30 s of each walk between two of the night's places, the spacing
    widening to 60 s if that exceeds the count. Rounds: 1.1 per raptor, at least 14, on the racks of
    stations 4 cells or more from the door, an armoury's a double share.

Contain stays as built (inventory part 17), with a shell in place of the flare: it is offered only
past the valuation gate and needs the big one down and its pen's back gate pulled. It is not
simulated.

## 8. How it is tuned and proved

- The rules live in the pure core (`src/core/breach`, `src/level`), and two scripted players in
  `breachBot.ts` are the oracle: a skilled player who prices each choice in seconds, rounds and men,
  and a first-timer who follows the lead with dice and learns after a lost night. `sim.mjs` is the
  model of both. A night runs about 3 s in the core (*research*: inventory [m1]).
- A **decision** is a moment with two or more options of which none is better in every cost:
  seconds, rounds and men (from D and the engineer). `breachBot.ts` logs each one with its options;
  `night-trace` prints the share of minutes that hold one.
- **Nothing at stake** is a minute whose only line is a walk, a switch with nothing near, or a horn
  that calls nothing (the horror judge's count). Eyes in sight, a woken pack within 48 m, a large
  animal beside the way and the big one within 96 m are at stake.
- Targets, for 20 seeds on the three reference parks and the three six-round parks, first attempts.
  `night-trace` already prints minutes, deaths, the detail dead, the longest quiet, rounds left,
  ran dry, shots and strikes (*research*: the engineer's reading of `tools/night-trace.ts` lines
  256 to 261). The columns marked new are added in step 7 of section 11.

| Number | Target | Tool | *sim* now |
|---|---|---|---|
| Seconds to the first shot | 120 or fewer | night-trace, new column | met on 11 rows of 12; skilled on exposed 148 |
| Share of minutes with a decision | skilled 70%, first-timer 60% or more | breachBot log, night-trace new column | met on the reference parks; 50 to 67% on the six-round parks |
| Minutes with nothing at stake | 10% or fewer | night-trace, new column | 0 to 6% on 10 rows; 11% on 2 |
| Longest stretch with nothing at stake | 90 s or less | night-trace "longest quiet" | met on 8 rows; 92 to 120 s on four six-round rows |
| Nights lost of 20 | skilled 0 to 1, first-timer 0 to 4 (R129 (3)) | night-trace deaths | skilled 0 to 1; first-timer 0 to 6 (sprawling 5, follower 6) |
| Minutes a night | reference skilled 7 to 15, first-timer 9 to 25; six-round 15 to 25 and 18 to 35 | night-trace minutes | skilled met everywhere; first-timer 8.3 to 16.6, short on five parks |
| Rounds at the shelter | skilled 4 or fewer; first-timer dry in half the nights or more | night-trace rounds left, ran dry | met on the reference parks; on the six-round parks skilled 7 to 9 left, first-timer dry 5 and 7 of 20 on careful and optimiser |
| Men lost | skilled 0 to 2, first-timer 2 to 4 (R123) | night-trace detail dead | met except the first-timer's 1 on optimiser and careful |
| Packs passed by the skilled player | 25 to 80% | breachBot log | 22 to 62%; optimiser 22% |
| Kills | skilled 6 or more, first-timer 3 or more | night-trace shots, strikes | met everywhere (8 to 12) |
| The order on the six-round parks | careful costs no more than follower or optimiser, within 0.1 | night-trace over the three | met for both players |

`sim.mjs` meets 94 of 122 (*sim*). The misses are the six-round parks' decision share and quiet
stretches, the skilled player's spare rounds there, and the first-timer's short nights. Each is a
number in rule 12 or a script, and step 6 of section 11 must close or explain each before a screen
changes. Strangers judge one thing no script can: that two reference parks play as two nights.
Five strangers wrote some form of "Both nights looked and played like the same night twice"
(*research*: `verdicts.md`, per the strangers' judge). A stranger who plays two parks must not.

The night is tuned on the three reference parks, which the strangers walked, and then checked on the
scripted builders' six-round parks.

## 9. What the simulation changed

`sim.mjs` was first written to the rules as drafted. Its timelines showed minutes with nothing at
stake (*sim*: 8 to 23 percent of minutes, stretches of 89 to 177 s) and a first-timer who lost 5 to
13 nights of 20 on the reference parks. These changes to the design brought every minute of the
three printed timelines to something at stake.

1. **Shots and horns carry 48 m.** With the built 72 m and every other rule as final, the
   first-timer loses 7 to 11 nights of 20 on the reference parks and the skilled player 11 of 20 on
   exposed (*sim*, one run with only that number changed). At 48 m it is 2 to 5, and 1.
2. **Raptors placed by the walk's seconds.** At first the band placed one beside every 40 s of its
   own tour. The first-timer and the walks home took other ways. Now every walk between two of the
   night's places is paced at 30 s, and the spacing widens only if the band's count would be
   exceeded. Without the widening, the careful park drew 34 raptors to the follower's 30 (*sim*)
   and the order of the counts broke.
3. **Eyes at 48 m count.** A pack two cells off the way cannot see you, but you see its eyes and may
   shoot. Rule 4 always said so; the first simulation looked only one cell ahead.
4. **Large animals beside the way lift their heads.** A large animal 24 m off is a charge you may
   provoke, and that minute is at stake.
5. **The siren wakes the way you take.** At first it woke only the way from the last job, and a
   player who went to a rack first walked home through empty ground.
6. **The lead turns to a rack at 4 rounds, on the way home too.** At 3 the first-timer reached the
   last fights dry.
7. **A moat holds the big one all night.** The careful park's headline is a raptor in a moat, and
   while it came out the careful park cost the first-timer more than the optimiser's (*sim*: 3.50
   against 2.75). By the Act's s.9, electric pens are open at night; a moat is what the careful
   builder paid for.
8. **One raptor per 40 m of walk for the band's middle.** At 35 m the follower park's first-timer
   lost 12 to 16 nights of 20 (*sim*).
9. **The big one searching near you is at stake.** Waiting in the dark 48 m from its search was
   counted as a walk.

## 10. Kept, reworked, deleted

Parts as numbered in `round-3/research/inventory.md` section 1.

1. **The cut and the opening scene.** Kept: the claw, the tunnel, the door, the headline's chomp.
2. **The door.** Reworked: the rifle with 6 rounds lies by the map, and the door's pair feeds at the
   plaza's edge in place of the 4 empty cells.
3. **The map.** Kept, with stations and armoury ringed and the nearest station lit when the big one
   calls. Its "WISH YOU WERE HERE" and WASD lines are deleted.
4. **The lead.** Reworked: the nearest job, or the nearest rack at 4 rounds or fewer; home after the
   siren. The lead to the first rifle's station is deleted.
5. **The door's relay.** Deleted.
6. **Relays and their holds.** Reworked into jobs of four kinds: 3 s, red lamps, a horn of 48 m. The
   45 s and 5 s holds, the kept seconds and the relay that powers a station are deleted.
7. **Stations alive and dark.** Reworked: every station lit and a refuge. Dark stations, the power
   chain and station saves are deleted.
8. **Racks and rounds.** Reworked: 1.1 rounds a raptor, the rifle holds 12, one hit a raptor, each
   rack's count shown through the glass. The 1.5 times the need and the rifle's 24 are deleted.
9. **Flares.** Deleted. Contain takes a shell in their place.
10. **The detail.** Reworked: every landed hit costs a man, seen (R108, R123). The 65 and 85 percent
    rolls are deleted. A built station adds a face.
11. **Saves and waking.** Deleted. A lost night begins again at the door, whole (R129).
12. **The truce and warnings.** Kept: truce, sight ranges, the hiss. Reworked: a shot wakes the
    nearest pack within 48 m, and a woken pack waits where it lost you.
13. **Packs and where they stand.** Reworked: all raptors, placed by rule 12. Compy packs are deleted
    as a rule and kept as dressing that scatters. R125's stand before the leap is kept.
14. **The headline animal.** Reworked: it comes to horns from the second lamp, can be turned with 3
    hits, feeds 30 s over a man and waits at the shelter after the siren. The strike by cells walked
    is deleted.
15. **Large animals.** Kept: the stamp, the charge, the rest. Reworked: the flare's stop becomes a
    shell's.
16. **The strongpoint and its lamps.** Reworked: K of M lamps on the shelter's door, named by animal.
17. **The two endings.** Kept, with a shell for the flare in contain.
18. **The band.** Reworked to rule 12. The 80 percent pull, R117's truce packs, the empty refuges and
    the unused measures are deleted.

**Sprint and crouch.** Kept as built: sprint is loud, crouch halves your pace and lowers the chance
of being seen.

**Art the rules did not use** (inventory section 6). Now used: the keeper yard (larder), gate signs
(the board's names), the rifle's `reload` clip at a rack, `roar` for the big one's call, `seize` for
its feeding, the detail's `tackle` for the man who steps in. Dressing still: keeper bodies,
carcasses, wrecks, the helicopter. Still unused at night: `fx.stun`, `marker.team`,
`marker.incident`, the detail's `wait`, `wave` and `panic`.

**HUD.** The brass row, the faces row and the board of named lamps. The objective line, the relays'
count, the roll call and captions the view model computes are deleted.

## 11. The build order

Each step ends in a check in the pure core and a playable publish. Steps 1 to 7 change no screen
but the brass row. The engineer costed the same ground at about 12 agent-days (his guess, in
`round-3/judges/engineer.md`).

1. **The rifle at the door.** Delete the door's relay, the power chain, flares, saves and the first
   rifle's lead. Check: `night-trace all all` arms every night at 20 s or less (*guess*);
   `firstRifle.test.ts` rewritten. Publish.
2. **Jobs.** Four kinds, 3 s, K of M, red lamps, the 48 m horn, lit cells, wired scenes, the board by
   name. Check: rulings tests and night-trace minutes inside section 8. Publish.
3. **Wake.** Truce, eyes at 48 m, the hiss, a shot wakes the nearest, the woken wait. Check:
   `truce.test.ts` and `warnFirst.test.ts`; first shot 120 s or less. Publish.
4. **The detail.** A man per landed hit in view, no rolls, faces from built stations, a lost night
   begins again whole. Check: `detail.test.ts`; men lost inside section 8. Publish. **A stranger
   plays the three reference parks cold.**
5. **The big one and the large animals**, the moat, the armoury's shells, the siren. Check: a test
   that the big one never reaches you without a horn or the siren. Publish.
6. **The band.** Rule 12 in `generate.ts`. Check: the six parks' served counts, tours and rounds
   equal `sim.mjs`'s; the misses in section 8 closed or explained. Publish.
7. **The scripted players.** `breachBot.ts` logs decisions; night-trace gains first shot, decision
   share, stake by minute and passes. Check: section 8's table from the real core. Publish.
8. **The screen.** Red lamps, racks through glass, eyes at 48 m, the big one's call, the siren.
   Check: the look tools' captures. Publish. **A stranger plays two reference parks and one
   six-round park.**

What each lane does first:

- **Gameplay:** step 1 in the pure core, then step 2.
- **Look:** the brass row and the faces row, then the red lamps on a job box and the rack seen
  through a station's glass. Low-poly, PS1-era; no glitch and no noise.
- **Actors:** eyes lit low in the dark at 48 m, the rise and hiss, the man who steps in and dies in
  view (`tackle`), the big one feeding (`seize`).
- **Sound:** the horn, the big one's call with its loudness as distance, the hiss, the siren, the
  rifle's empty click.

## 12. The brief's fixed points

1. **The second challenge.** The night is the builder's park (jobs at its pens, hunters at its yards,
   rounds on its stations); rule 12 pulls halfway both ways; a park whose exit is near gets far
   jobs; the detail is seen only taking a hit; the player walks round fixing things; it is a shooter
   on a prebuilt park (*sim*: 8 to 11 kills a night on the reference parks).
2. **R108.** A man is seen only as he steps in. No man waits behind glass; a built station adds
   a face.
3. **One band and the order.** Rule 12 serves every park; the careful park costs least (section 5).
4. **R99.** Jobs are chosen farthest apart, and the walk aims at 1,500 to 2,100 m.
5. **Good security makes the animals wait.** The cut stays as 04 section 8 has it; at night a moat
   holds its animal, and near stations put racks and refuges near.
6. **Little text.** Counts are pictures: brass, faces, red lamps, lamps on the board. The only words
   are the animals' names.
7. **The look.** Low-poly PS1 horror with eyes, lamps and brass in the dark; no glitch, no noise.
8. **`[...]`.** Nothing here draws on a set-aside passage.

The game is original: the parts are named in the research for the feeling, and no other game's set
of mechanics, creatures, levels, interface or look is recreated.

## 13. Decisions here that are mine, for the owner to overturn

Where the judges disagreed, what I chose and why.

1. **The verb is shoot and the shortage is rounds.** The owner's judge and the shooter put A first
   for this, and the strangers' "I could not tell what the rifle was for." needs it.
2. **A's core, with D's cause.** The horror judge, the engineer and the strangers ranked D first;
   the owner's judge ranked it last and the shooter fourth. A was never below third. D's cause is
   in rules 4, 5 and 11, so no fight starts that the player did not wake.
3. **The band is a formula tuned offline** (the engineer, over the conversion, B, C and E, who play
   the night at the cut). The formula costs nothing at the cut, where playing first would take ten
   minutes to an hour (the engineer's count), and it keeps the order by construction.
4. **The pull is a half,** for the owner's "a little bit" (his judge allowed no more), with a
   middle of one raptor per 40 m of walk. On these six parks the band only adds; a park with more
   loose hunters than the middle would be pulled down.
5. **A built station adds a face, and no man waits behind glass** (the owner's judge and R108, over
   A's man behind the panes and E's men waiting at stations). The owner's "you have to find your
   extra lives" is the walk to a station.
6. **Flares are deleted** (over the horror judge and the strangers, who liked the pack lit by a
   flare). They are a second weapon the count of eyes against brass does not need (S20).
7. **Compies are dressing** (the horror judge, the engineer and the strangers, over D). The owner
   asked for "fodder velociraptors".
8. **No bodies with rounds** (the conversion, over the shooter and the engineer, who would keep
   them on the long walks). Brass only on the racks means the stations the builder placed decide it.
9. **Shots are loud** (the shooter and the owner's judge, over A's silent shots), so a shot is also
   a choice of what comes next.
10. **The big one hears horns from the second lamp** (D and B, over A's hunts on a lamp count),
    because the fear that worked for the strangers was seen and heard coming (the horror judge).
11. **A moat holds the big one all night.** The simulation needed it to keep the order (section 9).
12. **Shots and horns carry 48 m**, down from the built 72 m (section 9).
13. **The reference parks fall short of the walk's band**: 888 to 984 m at 6 or 7 jobs, all the band
    finds (*sim*).
14. **K of M with K = M − 2.**
15. **The owner's "As yourself, you are slower and your vision is blurrier." is not answered here.**

# A quiet night, and the pair that ends it (R215)

For: the owner, who can choose what this costs; and whoever changes the night's animals next. Written by the
coordinating session's quiet lane, 2026-12-21. The ruling is R215 in
[`../03-rulings-from-the-owner.md`](../03-rulings-from-the-owner.md). It is the session's, not the owner's, and it is
reversible.

## In short

- Two of three agent playtesters who lost the way on the map's night heard no animal for the last nineteen and the last
  eleven minutes. The cause: every pair eats where it ate at the start, all night, and nothing brings one to a player who is not
  walking past it.
- Now, after 100 seconds with no hunter near, the nearest sleeping pair comes looking. It is heard first, far off and from
  its side, then on its feet. It searches near where the player stood, and goes back to its food. No animal is added.
- **What it buys:** no lost night in the measure has three silent minutes any more (30 of 30 had them before).
- **What it costs:** the scripted first-timer's night is 1.4 minutes longer (13.8 to 15.2) and takes 48 blows in 30 nights
  in place of 44. Men lost stay at 6 in 30 nights and nobody dies. The skilled one's is 4 minutes longer. On the three playtesters' own paths, blows go from 6 to 9,
  the three more all on exposed, where the player had no round left.
- **To turn it off:** `QUIET_SENDS.afterSeconds.map` to 0 in `src/core/data/breach.ts`. Today's night has it off.

## What was wrong

Three agent playtesters played the map's night frame by frame
([`night-step-41`](../../play/night-step-41/) compact, [`-42`](../../play/night-step-42/) sprawling,
[`-43`](../../play/night-step-43/) exposed). Two said it went quiet: "After 358 nothing made a sound", "I stopped being
afraid and started being bored". The third was hunted to the end.

The records of those nights say why. After minute 6:

| | compact | exposed | sprawling |
|---|---|---|---|
| time with a pack's animal within 18 m, a hunter's sight in the dark | 0% | 0% | 26% |
| within 48 m, as far as one eating is heard | 0% | 3% | 55% |
| within 72 m | 10% | 40% | 75% |
| share of the living pack animals eating | all | nearly all | nearly all |

- **Where the packs stand.** Compact's 16 packs and exposed's 14 are spread over the whole park. The ground each player was
  lost on (compact's west edge, the ground east of exposed's last sensor) had none within hearing. Sprawling's player
  spent most of a minute or more within 60 m of eight of its fourteen.
- **What wakes them.** A pair wakes when it sees the player, 18 m in the dark, or hears a shot or a job's horn, both within
  48 m. Compact's player fired no shot after minute 5.3, and the sensor done at minute 8.2 called nobody. Exposed's fired
  two, at minute 13.9, at the pair that had come within 8 m.
- **What brings them.** Nothing. A pair that is not woken never leaves its food.

The scripted first-timer does not show it, because it walks the short way, past the packs, and is out in 14 minutes.

## The measure

`tools/play/quiet.ts` plays a night with no screen and hears every tick through the game's own sound engine, so a sound
counts when the page would have played it loud enough for the play tool to list. `tools/play/README.md` says how to run it.
It has two new players (`tools/play/lost.ts`):

- **replay** walks the path of one of the three records, at that person's pace, and fights as the first-timer does.
- **lost** is the scripted first-timer, but after half its readings of the map it takes the way it faces wrong, as the
  three did. It walks 3 km in about 24 minutes, as they did (2.6 to 3.0 km).

Seconds inside a security station are left out of a silent stretch: the night waits outside a refuge.

With the rule off, the replays show what the playtesters said:

| replay, rule off | longest silence | time with a hunting animal within 40 m, by five minutes | blows |
|---|---|---|---|
| compact (41) | 9.6 min | 9% 0% 5% 0% 0% | 0 |
| exposed (43) | 11.2 min | 16% 0% 0% 6% 0% | 2 |
| sprawling (42) | 2.4 min | 7% 20% 18% 0% 0% | 4, all with no round in hand |

One difference: the real sprawling player was hunted from minute 10 to 19 (33% and 12%), and this replay is not after
minute 15, because its fights went another way. A replay is the person's path, not the person.

## The rule

`QUIET_SENDS` in `src/core/data/breach.ts`; `src/core/breach/animals/quiet.ts`; called once a tick from the breach act.

1. A clock runs while no hunter is within 48 m, nothing is awake to the player or searching, and the big one is not coming.
   It stands still in a station or below, in the opening, and at the end.
2. At 100 seconds the nearest pair that is eating and asleep to the player is woken, as a shot wakes one. It hisses where it
   stands. It comes to a point short of where the player stood, on its own side, and goes round it for 20 seconds.
3. The first pair stops 30 m short, the next 24, then 18, then 12 for every one after. The first two pass out of a hunter's
   sight, so they are heard and not met. The longer the night, the nearer they come.
4. While it searches, its feet are heard to 40 m. A raptor's footfalls otherwise carry 12.
5. Then it goes back to its own food. If it sees the player, today's rules take over: its warning, its growl, its bite.

A room's held pair is never sent. A lost night keeps the count, so the next pair still comes nearer.

## What was tried

First-timer: 30 nights of the map's night (seeds 1 to 10 on the three parks). Lost: the same 30, 25 minutes each.

| try | first-timer: blows | men lost | minutes | lost: longest silence of any night |
|---|---|---|---|---|
| rule off | 44 | 6 | 13.8 | 14.2 min |
| each pair stops 20 m short and then eats there | 59 | 7 | 15.2 | 5.0 min * |
| stops 30, 24, 18, 12 m short and then eats there | 73 | 10 | 15.1 | not run |
| **the same, then goes back to its own food (kept)** | **48** | **6** | **15.2** | **2.7 min** |
| the same after 80 seconds in place of 100 | not run | not run | not run | 2.3 min |

\* Counted with station time in the silence, so it is not like for like.

- **Eating where it searched** left a trail of pairs across the ground the player was lost on. He walked into them.
- **The clock first counted any large or small animal near as company.** A small plant-eater that ran off, 9 to 48 m away
  and never heard, held the clock for five silent minutes (compact, seed 7). Now only a hunter counts.
- **80 seconds** cut the longest silence by 0.4 minutes and gave the lost player 70 blows in place of 58. Not taken.
- **Without the footfalls**, replaying step-41's steps on the real screen gave two far hisses and then nothing: a searching
  pair was within 40 m for a fifth of the last ten minutes and made no sound. A warned raptor is drawn in its
  warning, which had no footfall. With them, the share of those ten minutes with an animal heard goes from 3% to about 21%.

R193's `JOB.wakes` was not turned on. It wakes a pair when a job is done, and the lost players were doing none.

## What it measures now

The rules give the same numbers on two machines, night for night.

**The lost player** (30 nights, 25 minutes each):

| | compact | exposed | sprawling |
|---|---|---|---|
| longest silence, mean of the nights | 6.1 to 1.9 min | 7.0 to 2.1 | 6.3 to 2.0 |
| longest silence, worst night | 8.5 to 2.7 | 14.2 to 2.4 | 11.1 to 2.6 |
| nights with three silent minutes | 10 to 0 | 10 to 0 | 10 to 0 |
| blows in ten nights | 32 to 28 | 24 to 14 | 22 to 16 |
| men lost in ten nights | 4 to 4 | 5 to 1 | 1 to 1 |
| pairs sent a night | 4.6 | 6.0 | 4.9 |

Read the fall in blows with care. Every scripted player leaves when an animal searches near it (R87) and waits in a
station. A person does not know to do that. It also costs the scripted player time: 12 of 30 got out inside 25 minutes with
the rule off, 8 with it on.

**The three playtesters' paths**, which do not leave:

| | compact (41) | exposed (43) | sprawling (42) |
|---|---|---|---|
| longest silence | 9.6 to 2.2 min | 11.2 to 1.9 | 2.4 to 1.7 |
| seconds with an animal heard, by five minutes, on | 23% 12% 11% 19% 23% | 37% 11% 30% 43% 16% | 42% 64% 56% 44% |
| the same, off | 16% 0% 5% 0% 0% | 36% 0% 7% 20% 0% | 35% 62% 49% 32% |
| blows | 0 to 0 | 2 to 5 | 4 to 4 |
| men lost | 0 to 0 | 0 to 0 | 1 to 0 |
| pairs sent | 8 | 8 | 3 |

Exposed is where it bites. Three of its five blows come from pairs the quiet sent, at minutes 10.5, 19.5 and 24.1, and every
one finds the player with no round in hand.

**The scripted first-timer** (30 nights):

| | off | on |
|---|---|---|
| blows (hurts, and hits a man took) | 44 | 48 |
| men lost; the most in one night | 6; 2 | 6; 2 |
| deaths | 0 | 0 |
| minutes | 13.8 | 15.2 |
| nights with three silent minutes | 19 | 0 |
| blows with no round in hand | 26 | 34 |
| blows from a pair the quiet sent | - | 7 |

By place, blows go 11 to 18 on compact, 16 to 20 on exposed and 17 to 10 on sprawling.

**Bites without a growl first: none.** None in the 243 blows of the three tables above, off and on, and none in 23 more
that `tools/night-growls.ts` checked. The rule does nothing to the growl either way. The owner's word on 2026-12-21 is that
the growl is the default and an occasional silent kill is fine; none is added here.

BUILT_PARKS

**The skilled scripted player** (seeds 1 to 5 on the three parks) goes from no blow to one in 15 nights, and from 14.1 to 18.2
minutes. It waits out every searching pair in a station, five a night. That is the scripted player's habit and not a
measure of a person, but it is the largest cost here in time.

**The plain night is untouched.** The scripted first-timer, seeds 1 to 30 on the three parks: all 90 nights the same, row for
row. The level pins have not moved. The test door's plain address has no clock in its state.

## On the real screen

STEP_REPLAY

## What the rounds meant for sprawling's player

Nothing about the rounds was changed. Sprawling's player fired the last pistol round at minute 6.8, three of the seven at
small animals that were not coming. All five hurts came after that, and 16 rounds stood on four of the twelve
stations, none marked. The measure says the same at large: 54 of the lost player's 78 blows land with no round in either gun,
and 26 of the first-timer's 44. A sent pair makes that worse, because it comes whether or not the player can answer. A
dry player's answers are to swerve on the snap, to get into a station, or to lose it by walking on.

## What this does not say

- No person has played it. Whether a searching pair is frightening, or only a noise that comes round every two minutes, is
  for the next agent playtest to say. A lost player may learn the rhythm.
- "Heard" means over the play tool's own line of loudness. It is not a check that the sound stands out of the rain.
- The numbers 100 s, 30 to 12 m, 20 s and 40 m are guesses that measured well, not tuned against people.

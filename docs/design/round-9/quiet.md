# A quiet night, and the pair that ends it (R215)

For: the owner, who can choose what this costs; and whoever changes the night's animals next. Written by the
coordinating session's quiet lane, 2026-12-21. The ruling is R215 in
[`../03-rulings-from-the-owner.md`](../03-rulings-from-the-owner.md). It is the session's, not the owner's, and it is
reversible.

## In short

- Two of three agent playtesters who lost the way on the map's night heard no animal for the last nineteen and the last
  eleven minutes. The cause: every pair eats where it ate at the start, all night, and nothing brings one to a player who is
  not walking past it.
- Now, after 100 seconds with no hunter near, the nearest sleeping pair comes looking. It is heard first, far off and from
  its side, then on its feet. It searches near where the player stood, and goes back to its food. No animal is added.
- **What it buys:** no lost night in the measure has three silent minutes any more. All 30 had them before.
- **What it costs:** the scripted first-timer takes 51 blows in 30 nights in place of 44, loses 7 men in place of 6, never
  more than two in a night, and is out in 15.1 minutes in place of 13.8. Nobody dies. The skilled scripted player's night is
  2.5 minutes longer, with one blow in 15 nights.
- **What it costs a person is worse than that.** On the three playtesters' own paths, blows go from 6 to 12 and men lost from
  1 to 2. The scripted players leave when an animal comes looking, and a person does not know to. Exposed's player, with
  no round left, is found and hurt by four pairs between minutes 12.8 and 23.6: about one hurt every three minutes.
- **To turn it off:** `QUIET_SENDS.afterSeconds.map` to 0 in `src/core/data/breach.ts`. Today's night has it off. **To have
  it milder:** a larger `afterSeconds.map` (fewer pairs), or larger last numbers in `shortMetres` (they stop farther off).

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
2. At 100 seconds the sleeping pair with the shortest walk to the player is woken, as a shot wakes one. It hisses where it
   stands. It walks toward where the player stood three seconds before, stops short of it, and goes round there for 20
   seconds.
3. The first pair stops 30 m short, the next 26, then 22, then 20 for every one after. The longer the night, the nearer
   they come, but none searches inside a hunter's sight in the dark (18 m): it finds the player when one of them walks to
   the other.
4. While it searches, its feet are heard to 40 m. A raptor's footfalls otherwise carry 12.
5. Then it goes back to its own food. If it sees the player, today's rules take over: its warning, its growl, its bite.

A room's held pair is never sent. A lost night keeps the count, so the next pair still comes nearer.

**How it finds its way.** Animals route from the middle of one 24 m site cell to the next and walk at whatever stands between.
That serves a shot or a horn, which carry 48 m. Over a whole park it does not: of 807 walks between the test parks' packs
and their stations, jobs and gates, 51 jammed (39 of 221 on compact), and 19 of the lost player's 155 pairs never came within 10 m of the
place they were sent to (4 of 156 now).
This was found on the real screen: two of the first four pairs sent along step-41's path stood against something 100 to
200 m away. The measure had heard their hiss and counted the silence broken. A sent pair now walks the park's whole walking
grid, there and home (`Actor.sent`, `walkOver` in `src/core/breach/animals/step.ts`), and none of the 807 jams. No other
animal's walk changed.

That route takes 64 to 69 ms to find in one go, which is a visible hitch. So the place is fixed three seconds ahead and the
route built a little each tick, as the lead's already are (`warmField`). The most any tick now takes after a sending is 10 to
17 ms.

## What was tried

First-timer: 30 nights of the map's night (seeds 1 to 10 on the three parks). Lost: the same 30, 25 minutes each.

| try | first-timer: blows | men lost | minutes | lost: longest silence of any night | lost: blows, men, deaths |
|---|---|---|---|---|---|
| rule off | 44 | 6 | 13.8 | 14.2 min | 78, 10, 0 |
| *before every pair arrived:* | | | | | |
| stops 20 m short, then eats there | 59 | 7 | 15.2 | - | - |
| stops 30, 24, 18, 12 m short, then eats there | 73 | 10 | 15.1 | - | - |
| the same, then goes back to its own food | 48 | 6 | 15.2 | 2.7 min | 58, 6, 0 |
| *with every pair arriving:* | | | | | |
| 30, 24, 18, 12 m, then home | 58 | 8 | 15.4 | 2.8 min | 75, 10, 1 |
| **30, 26, 22, 20 m, then home (kept)** | **51** | **7** | **15.1** | **2.5 min** | **74, 8, 0** |

- **Eating where it searched** left a trail of pairs across the ground the player was lost on. He walked into them.
- **18 and 12 m** put the later pairs inside their own sight of him. A lost player lost three men in one night and died in
  another. The gap between the last two rows is within what chance could do in 30 nights, but every column leans the same
  way.
- **The clock first counted any large or small animal near as company.** A small plant-eater that ran off, 9 to 48 m away
  and never heard, held the clock for five silent minutes (compact, seed 7). Now only a hunter counts.
- **80 seconds in place of 100** cut the longest silence by 0.4 minutes and gave the lost player 70 blows in place of 58
  (measured before every pair arrived). Not taken.
- **Without the footfalls**, step-41's steps on the real screen gave two far hisses and then nothing: a warned raptor is
  drawn in its warning, which had no footfall. With them the share of the last ten minutes with an animal heard along that
  path rose from 3% to 21%, nothing else changed.

R193's `JOB.wakes` was not turned on. It wakes a pair when a job is done, and the lost players were doing almost none.

## What it measures now

The rules give the same numbers on two machines, night for night.

**The lost player** (30 nights, 25 minutes each), rule off to rule on:

| | compact | exposed | sprawling |
|---|---|---|---|
| longest silence, mean of the nights | 6.1 to 1.7 min | 7.0 to 2.1 | 6.3 to 2.0 |
| longest silence, worst night | 8.5 to 1.8 | 14.2 to 2.5 | 11.1 to 2.4 |
| nights with three silent minutes | 10 to 0 | 10 to 0 | 10 to 0 |
| time with a hunting animal within 40 m, minutes 5 to 25 | 10% to 16% | 8% to 13% | 8% to 15% |
| blows in ten nights | 32 to 28 | 24 to 19 | 22 to 27 |
| men lost in ten nights | 4 to 4 | 5 to 1 | 1 to 3 |
| pairs sent a night | 4.6 | 6.2 | 4.8 |

**The three playtesters' paths**, one night each, rule off to rule on:

| | compact (41) | exposed (43) | sprawling (42) |
|---|---|---|---|
| longest silence | 9.6 to 2.3 min | 11.2 to 2.1 | 2.4 to 1.7 |
| seconds with an animal heard, by five minutes, off | 16% 0% 5% 0% 0% | 36% 0% 7% 20% 0% | 35% 62% 49% 32% |
| the same, on | 21% 12% 28% 17% 19% | 37% 3% 22% 38% 16% | 29% 64% 55% 33% |
| blows | 0 to 2 | 2 to 6 | 4 to 4 |
| men lost | 0 to 1 | 0 to 0 | 1 to 1 |
| pairs sent | 8 | 8 | 3 |

One night each is a story and not an average: the same three paths with the 18 and 12 m distances gave 4, 2 and 4 blows.
Together they say that a person who does not leave pays about double.

**The scripted first-timer** (30 nights):

| | off | on |
|---|---|---|
| blows (hurts, and hits a man took) | 44 | 51 |
| men lost; the most in one night | 6; 2 | 7; 2 |
| deaths | 0 | 0 |
| minutes | 13.8 | 15.1 |
| nights with three silent minutes | 19 | 0 |
| blows with no round in hand | 26 | 31 |
| blows from a pair the quiet sent | - | 10 |

By place, blows go 11 to 15 on compact, 16 to 16 on exposed and 17 to 20 on sprawling.

**Bites without a growl first: none**, in the 265 blows of the three tables above, off and on, or in 30 more
over 15 nights that `tools/night-growls.ts` checked with the rule on. The rule does
nothing to the growl either way. The owner's word on 2026-12-21 is that the growl is the default and an occasional silent
kill is fine; none is added here, and nothing guards against one.

**Nine built parks** (the way parks of seeds 1 to 10 that have the night's grounds; the lost player, 25 minutes): the longest
silence goes from 6.4 to 2.0 minutes on average, and nights with three silent minutes from eight to none. Blows go 28 to 25 and
men lost 5 to 2.

**The skilled scripted player** (seeds 1 to 5 on the three parks) goes from no blow to one in 15 nights, and from 14.1 to 16.6
minutes. It waits out every searching pair, 4.5 a night. That is the scripted player's habit and not a measure of a
person, but it is the largest cost here in time.

**The plain night is untouched.** The scripted first-timer, seeds 1 to 30 on the three parks: all 90 nights the same, row for
row. The level pins have not moved. The test door's plain address has no clock in its state.

## On the real screen

The steps of [`night-step-41`](../../play/night-step-41/) (its `steps.txt`, the same address) were sent again to a build with the
rule, op by op, to night clock 824 s. That player was never hurt, and wrote "After 358 nothing made a sound". The steps are
blind: they raise the map and walk on while something growls, which the person who wrote them would not have done. What the
tool now lists as heard:

| night clock | what comes | heard |
|---|---|---|
| 143 to 166 s | a pair, sent as he goes round the airfield | two hisses and an answer, ahead, far; 4 s later footfalls ahead, then left, coming nearer; a call to the left; three growls, near, left and right; a bite, 23 s after the first hiss and 10 s after the first growl |
| 539 to 550 s | a pair that searches 42 m off as he walks on | two hisses, left, far; nothing more |
| 677 to 698 s | a pair | two hisses ahead; 9 s later footfalls ahead, then right, then behind him as he passes |
| 710 to 738 s | the same pair finds him | footfalls ahead and left; a call; five growls round him, near, over 13 s; he turns and it stands at a rail to his left, eyes orange and mouth open; a bite, blood at the edges |

So the quiet is gone, and this player pays two bites for it in the first twelve minutes. Between the sendings it is still
quiet, as meant.

An earlier build of the rule, played the same way, is what showed the jam: its second and fourth pairs hissed and never
came.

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
- The numbers 100 s, 30 to 20 m, 20 s and 40 m are guesses that measured well, not tuned against people.

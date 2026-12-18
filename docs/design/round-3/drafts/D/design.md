# Seat D: Wake

Written 2026-12-18 by seat D of design round 3, blind to the other seats. No start was assigned to this
seat; it chose **consequence**: every fight is one the player caused. The simulation is
[`sim.mjs`](sim.mjs); run `node sim.mjs` in this folder (about 6 s, one process). Numbers are marked
*(sim)* when `sim.mjs` measured them, *(research)* when they come from `../../research/`, and *(guess)*
otherwise. The rules are R1 to R12 in section 6; the simulation uses the same numbers.

## 1. The night in one sentence

**Everything in the dark park sleeps until you wake it, and each job on the way out's board wakes what
sleeps beside it, so the night is choosing what to wake, from where, and with what in hand.**

## 2. The objective, and why this start

Do the jobs on the way out's board (3 to 5 of them), then walk to the staff shelter past what the last
job woke. Get out with as many of the detail alive as you can.

Stranger E said what the night lacks: "two strong scares that happen to me and not because of me" and
"every guard died at a relay ambush whatever I did" (`breach-e/README.md:7-8`, in verdicts). The night as
built already starts in a truce ("Everything starts ignoring you", inventory item 12). This design makes
the truce the engine. Nothing attacks unless an act of yours woke it, so every fight has a cause you can
name, and every cause was a choice.

Why consequence beats the four other starts:

- **Shortage.** A shortage with no choice behind it is a harsher walk. Here rounds, light and members run
  short where you chose to spend them.
- **A hunter.** A hunter on its own clock is the thing E described: it happens to you. This design keeps
  a hunter (the big one, R8), and it comes to your noise.
- **The rifle.** A rifle aimed at targets the night places is a shooting gallery. Here the rifle's main
  use is choosing where a fight starts (section 7).
- **The park.** A route matters only when ways cost differently, and that needs knowing what is asleep
  or awake on each. Consequence gives the park's ways their costs.

Consequence holds the other four inside it: the shortage, the hunter, the rifle and the park each have
a place in the loop below.

## 3. What the player does each minute

The verb is **wake**. The loop: look (eyes in the dark, the board, the map), choose (which job, which
way, from where, in what light), wake it (hold E, or shoot first), fight, get clear (the big one comes
to the noise), refill at a station.

**Minutes 0 to 2.** The opening as built: the claw, the door, the map. The dead man's rifle lies by the
map with 6 rounds, and a flare beside it. Taking the map saves; the door's 10 s grace stays *(research)*.
The map shows the board's jobs as lit dots, the stations and the way out. It shows no animals. Out on the
dark guest path, eyes shine in the torch 48 m off *(guess)*: a pack asleep across the way. The first
choice comes here: which job first, and how to pass those eyes. Go round by the dark keeper lane
(+23 s in one exposed night *(sim)*), or shoot one asleep and fight the rest awake where you
stand. The player knows from the eyes, the map's dots, and the brass on the rifle's side (6 tips).

**Minutes 2 to 5.** The first job. Within 96 m of it *(guess)*, what sleeps beside it looks up: pairs of
eyes rise one at a time, and you can count them. Then choose: hold E for 6 s and fight in the dark until
the lamps come on, shoot first while they sleep, or throw the flare and shoot in its light. The start of
the hold is loud, and every pack within 72 m wakes. When the job is done its lamps light the guest path
within 72 m. Then a bellow, far off: the big one heard and walks to where you were. Step off into the
dark lane and let it pass, or go on. The player knows from the bellow and the ground shaking.

**Minutes 5 to 10.** Rounds run short: in the sprawling timeline the skilled player is down to 3 rounds
at minute 1 and has stopped at two stations by minute 4 *(sim)*. A station is a counted rack, a flare, a save, and on a park whose
builder built stations, a man posted there who joins the detail. Detour for it or press on. The band's
raptors sleep by the far jobs (R11), so most players meet them late. Packs you woke and left behind
wait where they lost you; a way you walked once is not empty any more. The player knows from the brass on
the rifle, the rounds standing on a rack's shelf, and the faces row.

**Minutes 10 to 20.** The last job sounds the way out's siren. Everything still asleep wakes and comes for
the way home; the big one goes to the shelter's door and stays. The walk home crosses what you left awake,
under the lamps you lit. At the door: throw the flare wide to draw it off, wait in the dark (50 s
*(guess)*), or run past it and trust a dodge or a member. The night ends inside the shelter.

## 4. What the player is short of

- **Rounds.** 6 at the door. The night holds exactly the rounds that drop every pack in play (R6), so every
  miss is a round short later. Seen as brass along the rifle and rounds standing on each rack. Both scripted
  players reach the way out with 0 rounds (median) on compact and sprawling *(sim)*.
- **Light.** One flare at a time. Done jobs light the guest path; keeper lanes stay dark. In light you hit
  and dodge more often, and are seen from twice as far (R12). Seen as the flare in the off hand and the
  lamps that are on.
- **Members.** 6 less the cull: 4 on each reference park *(research)*. Seen in the faces row, and in the
  member who steps in.
- **Quiet.** Every act is noise: a job's start, a shot, a flare, a compy's shriek, a sprint. Noise wakes
  what sleeps within 72 m and calls the big one from 192 m. Heard as the bellow; seen as eyes rising.

## 5. What a good decision is, and what losing costs

**Choice 1, minutes 0 to 3: which job first, and is a station first.** The nearer job costs fewer
seconds of walking. A farther job may cost fewer rounds or members, or light the way to the next one. The
skilled player sometimes takes the farther one: sprawling seed 1 opens "job 5 next over nearer job 1"
*(sim)*. A station first costs its walk and buys rounds and a save. Afterwards the screen shows which
guest paths are lit and which are dark, and how much brass is on the rifle.

**Choice 2, at every job: hold through, shoot first, or flare.** Sprawling, skilled, job 1: 3 raptors and
3 compies asleep in the dark, 12 rounds and the flare in hand, each option played 16 times *(sim)*:

| Option | Seconds | Rounds | Members | Flare |
|---|---|---|---|---|
| Hold E through it | 8 | 3.8 | 1.00 | kept |
| Shoot first from the dark | 13 | 11.8 | 0.69 | kept |
| Throw the flare, shoot in its light | 6 | 9.9 | 0.00 | spent |

None is best in every cost. Afterwards a face is gone from the row, or the rifle is near empty, or there is
no flare for the big one at the door.

**Losing.** With no member left, a hit downs you. You wake at your last save with what you held there
(R10). The park stays as you left it: jobs done stay done, the dead stay dead, and what you woke stays
awake between you and where you fell. A second down loses the night: the card shows the dead and no share,
and "Play again" starts the same night at the door. A first-timer goes down 0 to 1.0 times a night (mean)
and loses 0 to 20% of nights; the skilled player never goes down *(sim)*.

## 6. Rules

1. **R1 The truce.** Every animal in the night starts asleep. A sleeping animal wakes on noise (R2) or on
   5 s in its sight; it looks up at 1.5 s (as built, *research*). Leave its sight and the count resets.
   Asleep, it never attacks. Awake, a pack hunts you on sight and waits where it lost you.
2. **R2 Noise.** A job's start, a shot or a flare carries 72 m; a sprint 24 m *(guess)*. Everything asleep
   in earshot wakes. A compy bites, shrieks and runs; it takes no member, and its shriek is noise.
3. **R3 Jobs.** 3 to 5 boxes on the way out's board. Hold E 6 s *(guess)*, in any order. The start is loud
   (R2). A done job lights the guest path within 72 m. The last job sounds the siren: everything asleep
   wakes and comes for the way home, and the big one goes to the shelter's door and stays.
4. **R4 Eyes.** You see a sleeping pack's eyes at 48 m. What sleeps within earshot of a job looks up when
   you come within 96 m of the job *(guesses)*. The map shows no animals.
5. **R5 The rifle.** At the door with the map: 6 rounds. A raptor or dilophosaur takes 2 hits, a compy 1.
   The first shot at a sleeping pack drops one. Two hits turn a large animal; nothing drops the big one.
6. **R6 Racks.** Rounds stand on station racks, counted on the shelf and taken once. Racks are few and
   full (at least 8). The night holds 1.0 times the rounds that drop every pack in play *(guesses)*.
7. **R7 The flare.** Carry one. The door gives one; each station gives one when you enter without one.
   It lights 48 m for 20 s *(guess)*, turns any charge into its light, and thrown wide draws the big one.
8. **R8 The big one.** It walks at 5 m/s to the last noise it heard within 192 m and stays 45 s where it
   got to *(guesses)*. You hear it coming from 96 m. A large animal stamps before it charges, and backing
   off ends that. If it reaches you: a dodge, a member, or the flare. After a charge it rests 60 s.
9. **R9 The detail.** Members are 6 less the cull. When something would kill you, a member steps in,
   kills what struck and dies, seen only then (R108). For 6 s nothing else lands. The rest of its pack
   break off awake. A station the player built adds one member when you first enter it.
10. **R10 Going down.** With no members, a hit downs you. You wake at the last save (the door or a
    station) with what you held there. The park stays as you left it. The big one rests 60 s. The second
    down loses the night.
11. **R11 The band.** The night is generated from the park. Jobs: the set of 3 to 5 whose best tour from
    the door to the way out is 900 to 1,500 m, preferring more jobs. Packs: every job but one (the one
    nearest a refuge) gets a compy pack 40 to 60 m off, on the side away from the other jobs; compy packs
    sleep on any likely walk that runs over 72 m from every pack (at most 4); one pack sleeps beside the
    way home. Danger counts what can cost a member: 2 a raptor or dilophosaur, 0.25 a compy, 2 a large
    animal by a job, 1 a job far from a refuge. The band pulls danger 80% of the way from the park's own to
    the middle of 18 to 26: under it, compies become raptors (the way home's first, then jobs from the
    farthest, never the first job's); over it, the park's own packs stay fed in their pens *(guesses)*.
12. **R12 Light works both ways.** In light, animals see you at 36 m; in the dark at 18 m (as built,
    *research*). In light you hit and dodge more often (section 9's players). Stations light 24 m round
    their doors.

## 7. What the rifle is for

The rifle decides where and when a fight starts. Its first shot at a sleeping pack drops one, and the
rest wake where you stand, at the range you chose, before you are holding E with your back turned. It
clears a way for good: the dead stay dead through a down. During a hold it keeps the pack off while the
lamps warm. It turns a large animal with two hits. It cannot stop the big one; that is the flare's work
and the dark's. It comes at the door because the strangers waited 12 to 16 minutes for theirs (E,
*research*), and the first weapon belongs in the first 40 s.

## 8. What the park does at night (04 section 7)

| Built by day | At night |
|---|---|
| Guest path | Dark until a job beside it is done, then lit within 72 m. The lit way: you see and are seen at 36 m, and hit more. |
| Keeper lane | Dark all night. The quiet way round a sleeping pack: seen at 18 m, but you hit less. |
| Keeper yard | A valve job at its door. |
| Viewing spot | A relay job on the deck. Its lamps light the guest path round the pen. |
| Scene | A landmark seen from far off; drawn on the map. No rule. |
| Pen and its animal's name | Home of the park's own animals that are out; its keeper gate is a gate job; its name labels the job on the board. |
| Fence | Who is out, as built (wire, electric, moat against strength). |
| Station | Refuge, save, rack, flare; its door's breaker can be a job. A station the player built adds a member. |
| Armoury | A station whose rack the band fills first (not in the simulation). |
| Control room | The door: the opening, the map, the rifle. |
| Staff shelter | The way out. The siren calls the big one to its door. |

A badly built park has many animals out, so its own danger is high, and the band keeps some of its packs
fed in their pens. A careful park has few out, and the band adds raptors by its jobs. Both land near the
band, and the night still runs between the builder's own pens, gates, yards and stations, under the
builder's own guest path. Seed 1, as printed *(sim)*:

```
  park              jobs  tour m  in band  danger own -> night (target)  packs added/held/legs  rounds in night (to drop all)  lives
  compact              5    1021  true        6 ->  18 (19)              4/0/4                   30 (30)                    4
  sprawling            5    1195  true        3 ->  20 (18)              4/0/4                   33 (33)                    4
  exposed              5    1189  true        1 ->  18 (18)              4/0/4                   33 (33)                    4
  six-follower-1       5    1199  true       24 ->  23 (22)              2/1/4                   54 (54)                    3
  six-optimiser-30     5    1316  true       24 ->  23 (22)              2/1/4                   51 (51)                    3
  six-careful-60       5    1193  true        4 ->  21 (18)              4/0/4                   45 (45)                    4
```

The bad parks (own 24) end at 23 and the careful ones at 18 to 21, so the order holds between them. The
band lands within 3 of its target, which is coarser than the gap between compact and sprawling (6 and 3
own); those two swap order (section 13).

## 9. Tuning targets and the scripted night

`sim.mjs` generates each night by R11 from the park data, then plays it with two scripted players:

- **Skilled**: plans by expected cost (each option at a job played 16 times; a round costs 12 s, a member
  150 s, a down 2,000 s, the flare 40 s), backs off every warning, shoots every 0.5 s, hits 80% in light and
  45% in the dark, dodges 85% and 55%, reads a choice in 2 s *(guesses)*.
- **First-timer**: follows the lead to the nearest job, holds E and lets go when they come, throws the
  flare in a panic, lingers 10 s after a job, reads a choice in 8 s, shoots every 0.9 s, hits 60% and 35%,
  dodges 60% and 35% *(guesses)*. It learns: it holds through after a let-go costs a member; it leaves fast
  after the big one finds it at a job; it backs off more after a wake.

A decision is a point with at least two options, none better in every cost, whether or not the player
weighed them. The targets were set before the runs; all are guesses. The final table, as printed:

```
TARGETS, 20 seeds a park (S skilled, F first-timer; * misses its target)
  target                                    wanted                  compac S    compac F    sprawl S    sprawl F    expose S    expose F
  minutes of the night (median)             S 7-14, F 9-22             12.1        10.3        13.1        11.3        15.4*       13.2 
  seconds to the first weapon               <= 40                        20          32          20          32          20          32 
  minutes with a decision (median %)        S >= 70, F >= 60             69*         60          73          73          56*         62 
  longest stretch, no decision (s, median)  <= 120                      135*        219*        130*        142*        182*        147*
  fights the player caused (%)              100                         100         100         100         100         100         100 
  rounds left at the way out (median)       S <= 6                        0           0           0           0           2           9 
  nights with a fight begun empty (%)       S <= 20, F >= 30              0          95          25*         60           0         100 
  lives spent (median)                      S 1-2, F 2-4                  1           2           1           4           1           4 
  downs a night (mean)                      S <= 0.25, F <= 1.2        0.00        0.00        0.00        0.65        0.00        1.00 
  nights lost (%)                           S 0, F <= 20                  0           0           0          20           0          20 
  longest stretch, nothing seen (s, median) <= 90                        60          34          94*         42          74          59 
  lives: first-timer less skilled (median)  >= 1 each park                            1                       3                       3 
  job order seed 1, skilled/first-timer     differ on >= 2                   23541/12354              53421/4213             52431/53421
  misses: 11
```

Every fight in every run was caused by the player, and the first-timer spends 1 to 3 more members than
the skilled player on each park. Eleven cells miss. Six are the longest stretch with no decision: 130 to
219 s against 120. Section 13 says why I did not move that target.

The three timelines it prints (compact first-timer, sprawling skilled, exposed first-timer) read as a
person deciding: which job and why, station first, hold or shoot first or flare, the way round, back off
from a stamping stegosaurus, step into the dark while the big one passes, wait or run at the door.

## 10. What the simulation made me change

1. The first version had jobs with nothing near them ("held E; nothing near"): a walk between switches.
   Every job but one now has its own pack, and pens' keeper gates became job places, because compact had
   too few places for 3 jobs.
2. Rounds at 0.8 times the need starved both players; 1.0 times holds. The skilled player hopped between
   racks of 3 or 4 rounds, so racks became fewer and fuller (at least 8).
3. The big one never arrived in version one. It now walks toward the noise and is heard at 96 m, and
   stepping into the dark while it passes became a choice.
4. First-timers lost 50 to 85% of nights to dark fights. Compies stopped taking members; a pack's first
   raptor stands 2 s when seen (R125, as built); a member's kill ends that pack's attack; large animals
   stamp first. Losses are now 0 to 20% *(sim)*.
5. Stretches of 100 to 195 s with nothing seen. Compy packs now sleep on long walks, and the last job's
   siren fills the walk home.
6. The band once counted the way's packs after its danger pass and landed at 27 to 32 against targets of
   18 and 19. It now places every pack first, then upgrades or holds, and counts danger by what can cost
   a member (a compy 0.25).
7. Decisions sat only at the start of each leg, which left long walks empty. Packs are now known only
   once their eyes are seen (R4), so the way choice falls when you see them, partway along.
8. Tried and dropped: a 700 to 1,200 m tour (skilled nights got longer from extra station trips) and a
   300 m cap on the tour's longest leg (sprawling first-timer losses went to 45%).

## 11. Kept, reworked, deleted (inventory.md, part by part)

1. The cut and the opening scene: **kept** as built.
2. The door: **reworked**: the rifle (6 rounds) and a flare lie by the map; the 10 s grace kept.
3. The map: **reworked**: jobs as dots, stations, the way out; never animals; blue ink kept.
4. The lead: **reworked**: points at the nearest unfinished job's box only.
5. The door's relay (the lead relay) and its 10 s hold: **deleted**.
6. Relays and their holds: **reworked** into jobs (R3). The 45 s and 5 s holds and the horn's search are
   **deleted**.
7. Stations alive and dark: **reworked**: every station is a refuge and a save from the start. The power
   chain that keeps stations dark until a relay is on is **deleted**.
8. Racks and rounds: **reworked** (R6): 1.0 times the need, few full racks, the count on the shelf.
9. Flares: **reworked** (R7). Its contain use is **deleted** with contain.
10. The detail: **reworked** (R9). The 65% and 85% rolls are **deleted**: a member always dies and always
    kills what struck. R129 (1)-(2) (a death costs a member; the last loses the night) is **reworked** into
    R9 and R10: members are spent before any down, and the second down loses.
11. Saves and waking: **reworked** (R10): what you woke stays awake. The killer going home calm, animals
    near the save going home, and R91's 180 s feeding after a second death are **deleted**.
12. The truce and warnings: **reworked** (R1, R2): warning 1.5 s and wake 5 s kept; one act waking one
    group is **deleted** (noise wakes all in earshot); the truce pack that looks up and eats on is
    **deleted**.
13. Packs and where they stand: **reworked** (R11). R117's raptor pack by every errand no hunter hears is
    **deleted**.
14. The headline animal: **reworked** (R8). Strikes by cells walked are **deleted**.
15. Large animals: **kept** (wander, warn, charge, a flare ends it); two rifle hits turn one.
16. The strongpoint and its lamps: **reworked**: one lamp per job on the board; the last job's siren.
17. The two endings: escape **kept**; contain **deleted** from this core (decision 6).
18. The band: **reworked** (R11).
- Sprint: **kept**, loud to 24 m. Crouch: **kept** as built; not in the simulation.
- Builder art the night did not carry: `building.yard`, `gate.keeper` and `prop.sign.scene` are now
  used (valve job, gate job, landmark). The rifle's `reload` clip stays unused. Dressing: **kept**.
- HUD: **reworked**: brass on the rifle, the flare in hand, the faces row; no objective text.
- Scripted players and tools (`breachBot.ts`, `night-trace.ts`): **reworked** to play R1 to R12.

## 12. Decisions here that are mine, for the owner to overturn

1. The start is consequence: nothing attacks until the player's act wakes it.
2. No hunter runs on a clock. The big one comes only to noise.
3. The rifle comes at the door, with 6 rounds.
4. A job is a 6 s hold whose start is the noise.
5. The last job's siren wakes everything asleep and puts the big one at the way out's door.
6. Contain leaves the night's core; escape is the only ending.
7. Two downs lose the night.
8. Compies take no member.
9. The map shows no animals; eyes do.
10. A station the player built adds a member when first entered.
11. The band's danger measure, its weights, and the 0.8 pull.

## 13. Doubts

1. The longest stretch with no decision misses its 120 s target on every column (130 to 219 s). The causes
   *(sim, 120 nights)*: a dry first-timer's choices collapse (one option at a job, and the nearest job is
   also the easiest), the walk to a far last job, and station trips. These stretches have something in
   sight (the nothing-seen row is met in five of six columns), so they may read as dread. I kept the target
   at 120 s so the miss stays visible.
2. Exposed nights for the skilled player run 15.4 minutes against 7 to 14.
3. The medians swing with small band changes: a cap that moved the sprawling tour by 33 m moved
   first-timer losses from 20% to 45%. The core's tests will need many seeds per park.
4. Most packs are compies, and compies only bite and run. The danger total caps the raptors. A night of
   pests may not frighten.
5. The band's precision (within 3) is coarser than the gap between some parks, so the order is kept only
   between parks far apart.
6. Whether a player reads eyes rising near a job as "this job will wake three", with no words on screen.
7. The big one hears 192 m, which on compact means it comes to nearly every job.
8. A decision is counted when two options trade costs, whether or not the player weighed them. The
   first-timer's share is generous by that count.

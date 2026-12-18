# The night as built: an inventory

Worktree `night-core` at `05238a27` (live build `b95a7f59`), read 2026-12-18. Labels on numbers: **[c]** read
from the code at this head. **[m1]** measured with `node tools/night-trace.ts all all 10`, run once (27 s): the nine
nights of `... all all 10 quiet` with the ten-second lines kept. **[m2]** measured with `node /tmp/night-facts/facts.mts`,
a read-only script outside the repo that builds each reference park's night with `cutAt` and prints the level
unplayed. **[gp10] [look12] [act5]**: the lanes' last reports (`~/coordinator/jobs/units/lane-gameplay-10.json`,
`lane-look-12.json`, `lane-actors-5.json`), with the commands they give. **[I]** an inference.

## What the three reference parks are at the cut
The live game cuts to the night after Series A's verdict (`CUT_AFTER_ROUND` 1, `src/core/view/fbFlow.ts`) [c].
At that moment each reference park has the same four plant-eaters (gallimimus, stegosaurus, diplodocus,
triceratops), all behind wire, and no hunter, station, control room, shelter or armoury [m2]. So on all three:
three animals are loose and the triceratops is the headline; the cull takes 2 of the 6, leaving 4 lives; every
hunter is a lab raptor pack the band placed; every station, the command center and the strongpoint come from the
bridge (section 5); valued at the bell at $228-251M, under the $355M gate, the park counts as sold, contain is
never offered and the card always says "You keep 0%: the park was sold." [m2, c]

## 1. The night in the order a player meets it

1. **The cut and the opening scene** (R41, R51, R52, R64, R71, R82, R89, R100; `src/core/breach/opening.ts`,
   `src/core/data/opening.ts`, view `src/core/view/opening.ts`). You stand in the command center's dome with one
   member. The claw comes at 1 s (`OPENING.clawSeconds`) and takes him in a 1.2 s sweep. A raptor drops in 3 s
   after the grab and runs 5 m/s down a 24 m tunnel (`raptorAfterGrabSeconds`, `raptorSpeed`, `OPENING_PLAN`);
   standing still, it holds 2.5 m off for up to 5 s (`stillHoldMetres`, `stillSeconds`). Hold E 1.5 s within
   1.5 m to shut the door; it cannot reach the doorway for 4 s after you arrive (`doorGraceSeconds`). The view is
   turned 4 s to the pair: the headline's species takes a gallimimus 13 m ahead and looks at you 1.6 s (`CHOMP`).
   Hold E within 4 m of the map to take it. A death here restarts at the grab and costs nothing (R51). Scripted
   players take the map at 14 s (skilled) and 16 s (others) [m1].
2. **The door** (R12, R30, R53; `startSneak` in `src/core/acts/breach.ts`, `DOOR`, `AMMO`). Taking the map saves.
   No pack starts within 4 cells (`clearCells`; compies may feed 2 off); none hunts you for 10 s or until you leave
   the door's cell (`graceSeconds`), again after each restart there. You start with no rifle, rounds or flare.
3. **The map** (R42, R56, R81, R114; `src/core/breach/map.ts`, `MAP`; drawn by `src/game/fp/mapFace.ts`). Hold M:
   the builder's isometric picture of your park. After 1.5 s a circle closes from 120 m to 24 m round you over
   2 s. Blue ink appears the first time a changed place is within 2 cells in sight (or 1 cell): a loose pen, a
   relay off or on, a body, the broken-in command center or lab, a wreck. A warning within 36 m knocks it down.
   Relays carry the board's numbers. It still shows "WISH YOU WERE HERE" and the WASD line at the door [look12].
4. **The lead** (R95, R122, R126; screen only: `src/core/view/way.ts`, `leadsOf` in `firstPersonView.ts`). A V
   over the one place where E or a door works next, while it is a straight walk away and in frame; otherwise an
   arrow on the frame's edge along the rules' nav path. Unarmed after the door's relay, it leads only to the first
   rifle's station (`level.firstRifle`). Following only the lead, animals removed, a scripted walker ends all four
   test nights, never stuck, at 461, 647, 433 and 313 s [look12: `node tools/look/follow.ts ... --minutes 20`].
5. **The door's relay** (the lead relay; R74, R95(a), R101, R122; `leadPlace` in `src/level/generate.ts`,
   `src/core/breach/power.ts`, `RELAY_PAD`). A box within 40 m of the map's spot, in front within 30 degrees,
   8.5 m or more from the pair. Hold 10 s (`HOLDS.leadSeconds`); no horn; it powers the first rifle's station. It
   is not on the strongpoint's board (`doorRelays` leaves it out, generate.ts line 973). R129 (4) makes it job 1:
   ruled, not built [c]. Scripted players turn it on at 30-39 s [m1].
6. **Relays and their holds** (r77, R19, R28, R57, R59, R87, R115; `holdRelay` in `acts/breach.ts`, `HOLDS`,
   `RELAY_SEARCH`, generate.ts lines 514-611). One relay at each exhibit's best viewing spot, its box in a corner
   of the cell, 3.5 m off the paving. Hold E within 3 m for 45 s (`relaySeconds`), or 5 s when no hunter pack is
   within the horn's 3 cells at the start (`quietSeconds`). Letting go keeps every second (`relayFadePerSecond` 0).
   The horn sounds when a hold begins and carries 3 cells for 45 s; the packs that hear it come to the box
   warning, search 4 m round it for 20 s, then go back. A relay on lights its lamps, first the walk to the station
   it powers; in a lit lamp hunters see you at 36 m. A bar under the crosshair and the box's windows fill.
   Errands: compact 4, sprawling 3, exposed 4, one quiet on each [m2].
7. **Stations alive and dark** (R39, R60, R74, R88, R95(d), R116; `power.ts`, `enterStation` in acts/breach.ts,
   generate.ts lines 473-512 and 766-798). A refuge: nothing attacks inside, and entering saves. Empty: within
   4 walking steps of the door (`FIRST_RIFLE.darkWithinSteps`), a command center you did not sit in, or a refuge
   the band supplied. Waiting for power: staffed but under the first rifle's 90 s walk (`minWalkSeconds`), dark
   until its relay is on. Staffed: lit, gives rifle, rounds and flare. E at a dark one gives a dead click, a
   blinking dead lamp, and the map pulses its relay. Nobody waits inside (R116). On the reference parks every
   station was supplied by the cut under the old 500 m regulation [m2]. Stranger H read empty refuges as broken [gp10].
8. **Racks and rounds** (R53, R121; `AMMO`, `BAND.ammo`, `rackAt`, generate.ts lines 943-968). The first lit
   station gives the rifle; it holds 24 (`AMMO.stationRounds`). You take what it has room for; the rack keeps the
   rest; a rack drawn to nothing stays empty through every reload. The night's count is 1.5 times the rounds that
   drop every hunter pack (`perRoundNeeded`), shared by the errands each station comes before; the first rack at
   least 8, others at least 4. A raptor takes 2 rounds, a compy 1; large animals and the headline cannot be
   dropped. One shot each 0.3 s, range 3 cells (72 m). Racks in all: compact 27 (18 drop every hunter), sprawling
   40 (24), exposed 49 (30) [m2]. The HUD shows rounds in the rifle; no rack's count is shown.
9. **Flares** (r82, R17; `AMMO`, `FLARE`). Carry one at most; each station gives its one the first time you enter
   without one. Thrown 12 m where you look; burns 15 s; loud (3 cells, 30 s). It ends a large animal's attack and
   draws one within 4 cells; in a strike it draws the headline 20 s. Contain needs one burning in the pen.
10. **The detail and how a life is spent** (r84, R23, R52, R108, R116, R123; `src/core/breach/hits.ts`,
    `DETAIL_BREACH`, `COMPANION`). Six members. The cull takes the headline's strength (one fewer with a bolt
    hole), at least the man in the room: 2 on each reference park, so 4 lives [m2]. The rest are with you from
    the door, unseen. A lethal hit goes to the one with you longest, who dies 65% of the time (fodder) or 85%
    (large, headline) by rolls drawn at the cut. His scene holds 2 s; for 6 s from the hit nothing else lands on
    you (`sceneSeconds`, `busySeconds`); the animal stands over him; if he lived, he killed it. The view turns to
    him once [act5]. With nobody left, a hit kills you. The faces row reads 4/6 from the first frame (R129 (6) not
    built) [gp10]. R129 (1)-(2), a death costs a member and the last one loses the night: ruled, not built [c].
11. **Saves and waking** (r83, r86, R22, R80, R90, R91, R119; `reload` in hits.ts, `WAKE`, `RELOAD`,
    `SECOND_DEATH`). Saves: the door, every station entered (lit or dark), the strongpoint's step while nothing
    hunts you. A death reloads the save except: relays on stay on, racks drawn stay drawn, a rifle got since is
    kept, the dead stay dead, the killer goes home calm, animals within 4 cells of a station save go home, the
    headline's count restarts. A second death to the same animal within 24 m leaves it fed for 180 s. The screen
    holds the last sight 2 s turned to the killer, then 0.6 s of red with one line naming where you wake; input
    is ignored through both. A death costs the walk and any unfinished hold since the save; rounds and a flare
    spent since come back [c].
12. **The truce and warnings** (R43, R54, R59, R72, R73, R81, R89; `attend` in `src/core/breach/animals/step.ts`,
    `TRUCE`, `HUNTER_SIGHT`, `SMALL`). Everything starts ignoring you. Loud acts carry: shot 3 cells for 30 s,
    sprint 1.5 for 20, flare 3 for 30, horn 3 for 45. One act wakes one group: the nearest hunter pack warns 4 s
    then turns (`wakeWarnSeconds`); a pack you hit turns at once. Unarmed, a warning lapses if you stop; it turns
    only on a second act after 3 s (`heedSeconds`). By sight, raptors, dilophosaurs and a loose tyrannosaurus run
    a clock within 18 m (9 m crouched, 36 m lit or sprinting): warning at 1.5 s, hostile at 5 s, hostile 30 s
    after they last see you. Nothing turns without 3 s of warning but the headline. Compies and gallimimus only
    scatter (4 s). A truce pack only looks up 1.6 s and eats on. A warning is drawn as a pose, lit eyes, a hiss and
    a shadowing 10 m off.
13. **Packs and where they stand** (r78, r79, R60, R113, R117, R125; generate.ts lines 706-764, 806-853, 891-942;
    `PACK_SPAWNS`, `BAND`, `FODDER`). Three animals a pack. Two lab compy packs at the relay nearest the lab; a
    compy pack per $150M at the most thrilling relays; a loose exhibit's packs at its relay; a compy hunting pack
    per 20 risk; one per incident; none within 4 cells of the door; at most 2 hunter packs a relay. The band adds
    a truce raptor pack 1.5-2.5 cells from each errand no hunter hears (R117), and one in each run of 8 walk steps
    with nothing alive in sight, at most 4. R60's sentry needs a loose hunter exhibit. Hostile fodder hunts from
    6 cells, stalks to 8 m, crouches 0.8 s, leaps 10 m at 12 m/s, reaches 1.2 m; forgets you after 10 s unseen;
    gives up after 60 s. The first of a pack to leap stands 2 s in view 6.5 m ahead (R125). Reference parks: 3, 4
    and 5 truce raptor packs and 3 compy packs each; no sentry [m2].
14. **The headline animal** (r88-r91, R17, R18, R74, R125; `stepHeadline`, `stepStrike`, `HEADLINE`). Never an
    actor; cannot be shot. Once you are armed, each 10-18 cells walked outside (drawn per night) brings a strike: a
    call 3 cells before (a sound and a red pulse at the frame's edge), then it appears 4-6 cells off where you can
    see within 60 degrees of your look and runs at you. It stops after 5 s out of its sight, at once when you enter
    a station, or for 20 s at a flare. At 2.5 m it lands a large hit. Triceratops (8 m/s) on all three parks [m2].
15. **Large animals** (r70, R50, R54, R81, R126(e); `stepLarge`, `LARGE`, `src/core/data/species.ts`). A loose one
    wanders 5 cells round its pen. Come within 6 m on its ground: it steps 2 m toward you and plants, warns 3 s,
    then is hostile 10 s: the stegosaurus swings its tail within 1 cell (0.6 s), the triceratops lowers its head
    1 s and charges 8 m past you, the diplodocus stamps (1.2 s). A held one attacks anyone in its pen. After a hit
    it rests until you walk 15 cells. A thrown flare ends its attack. The gallimimus flock runs and never hurts.
16. **The strongpoint and its lamps** (r75, R90, R95(e), R114; `doorOpen`, `STRONGPOINT`). One lamp per relay the
    way out needs, at most 6; the door opens when all are on. E at it barred sounds locked and the map pulses the
    relays still off. The same numbered board stands in the HUD all night, a done job crossed [look12].
17. **The two endings, and what decides which is offered** (r92-r94, R83, R97; acts/breach.ts lines 210-225,
    `FOUNDER_SHARE`, `src/core/ratings/stakes.ts`, `src/core/view/cardView.ts`). Escape is always offered; contain
    only when the valuation passed the $355M gate and is $1,000M or more (`ipoGateM`, `containLineM`). Contain:
    back to the headline's pen, a flare in, hold E 10 s at its gate; it strikes within 3 cells of the gate. The
    share: escape 45% less 10 a death (floor 5); contain 100% less 20 a death while containing, 10 on the way; a
    failed contain 30% less its deaths; a sold park 0. Scripted players contain only with 2 or more of the detail.
    The card lists the dead and the share; "Play again" reloads the page. The morning after (`morning.ts`) runs
    only for scripted players and is the same for both endings [c].
18. **The band** (R110, R113, 04 section 7; `BAND` in `src/core/data/level.ts`, `bandTour` in generate.ts).
    Errands are added or dropped one at a time to pull the walk 80% of the way to the middle of 1,500-2,100 m
    (`walkMetres`, `pull`). The band also adds the raptors in 13, supplies up to 3 empty refuges where a walk cell is
    over 80 s from one, and counts the racks in 8. Its measures (`BAND_MEASURE`, no rule reads them): an animal in
    sight within 30 m inside 120 s; never 90 s outside with nothing seen within 30 m or heard within 25 m; detail
    spent skilled 1-2, first-timer 3-5; first-timer deaths 1-3; no point over 90 s from a refuge.

## 2. What the player decides today
A decision here is a point with two open courses after which something in the night differs.

| Point | Courses | What differs afterwards | Evidence |
|---|---|---|---|
| A relay stand | shoot the pack the horn woke, or keep holding / back off | lives | shooters lost nobody in 17 of 20 stands, non-shooters in 9 of 39 (63 lives) [gp10: `.audit/r10/tools/stands.ts`] |
| A strike | throw the flare, enter a station, or keep on | a large hit (a life, 85%) or the flare spent | the flare also wakes the nearest pack: compact skilled at 4:37 [m1] |
| The one flare | spend it on a strike or a charge, or keep it | none until an unvisited station | contain, its other use, is never offered on the reference parks [m2] |
| Errand order | any order opens the door | metres walked, so strikes; which rack you draw when | compact: skilled in tour order 705 m; the screen player, r3-r4-r1-r2 and wandering, 1,338 m [m1] |
| A warning | back off, or keep on | it lapses, or the pack comes | first-timers back off only after a death (`sneaksAfterDeaths` 1) [c] |
| A station off the way | detour to save and refill, or press on | where you wake; rounds in hand | racks are fixed, so early or late gives the same rounds [c] |
| Sprint or walk | 6 m/s for 6 s, loud and seen at 36 m; or 3 m/s | a pack woken | exposed first-timer's two sprints each woke a raptor pack [m1] |
| Crouch | 1.5 m/s, seen at 9 m | packs passed unseen | no scripted player crouches [c] |
| A truce pack | pass quietly, or shoot | 6 rounds and a woken pack | dominated: nothing is gained by shooting; no profile shoots feeding packs [c] |
| Contain or escape | at the strongpoint | the share on the card only; the morning is the same | offered on no reference park [m2] |

Not decisions (one thing to do): the whole opening (a death there costs nothing), taking the map, the door's
relay, the first rifle's station (the lead points nowhere else), every errand (the door needs all), a dark
refuge's E, and letting go of a hold (progress is kept, so it costs only time) [c].

## 3. What the player can be short of
By the rules [c]: rounds (24 in the rifle, racks counted), the one flare, lives (the detail with you), sprint
(6 s, back at 1 s a second). No health: a hit is a life or a death. No clock ends the night; strikes come by
distance walked. Every night below ends in escape [m1].

| Park / player | min | m walked | deaths | lives spent of 4 | rounds left | ran dry | rifle at | strikes | shots (at stands) |
|---|---|---|---|---|---|---|---|---|---|
| compact / skilled | 6.7 | 705 | 0 | 0 | 9 | 0 | 64 s | 1 | 18 (12) |
| compact / first-timer | 10.8 | 1,217 | 0 | 0 (1 hit) | 6 | 0 | 73 s | 2 | 21 (21) |
| compact / screen | 11.7 | 1,338 | 3 | 4 | 3 | 2 | 65 s | 2 | 30 (20) |
| sprawling / skilled | 6.6 | 825 | 0 | 0 | 12 | 0 | 78 s | 1 | 18 (12) |
| sprawling / first-timer | 8.9 | 887 | 0 | 0 | 0 | 1 | 96 s | 1 | 36 (14) |
| sprawling / screen | 10.2 | 1,388 | 0 | 1 | 9 | 0 | 118 s | 2 | 31 (31) |
| exposed / skilled | 11.3 | 1,420 | 0 | 2 | 10 | 0 | 79 s | 3 | 24 (18) |
| exposed / first-timer | 31.7 | 4,627 | 6 | 4 | 9 | 2 | 88 s | 9 | 48 (8) |
| exposed / screen | 13.4 | 1,862 | 0 | 4 | 7 | 1 | 81 s | 4 | 42 (25) |

Rounds left are those in hand on reaching the strongpoint. [m1] also gives: farthest walk point from a refuge
61-93 s; longest quiet stretch 56-148 s, over 90 s in 4 of 9 nights; first animal within 30 m 34-83 s after the map.
- Skilled players never run dry and keep 9-12 rounds; first-timer and screen run dry in 4 of 6 nights. Lives:
  skilled 0, 0, 2 (band 1-2); first-timer 0, 0, 4 (band 3-5); first-timer deaths 0, 0, 6 (band 1-3). Only exposed's
  first-timer is short of rounds and lives at once (section 4) [m1].
- Wider [gp10 measured[10]: `node tools/night-trace.ts careful:1-5|thrillSeeker:1-5|twistAware:1-5|followerLinear:1-5|all all 10 quiet json`]:
  45 of 45 nights escape; skilled loses nobody except on exposed (2); skilled rounds left 6-16; first-timer lives
  0-4; skilled 6.6-17.7 min, first-timer 8.9-31.7.
- Six-round parks [gp10 measured[7]: `node tools/core-nights.ts --seeds 1-60 --players follower --cuts 6 --jobs 3`]:
  109 of 120 nights end; medians skilled 20.4 min, first-timer 34.5; 10 first-timer nights and 1 skilled never end.

## 4. What the scripted players do, minute by minute [m1]
One night per player, one per park. Times from the cut. "Woke" is the trace's own count of animals a loud act turned.

**Compact, skilled** (6.7 min, 0 deaths, 0 lives spent, 9 rounds left)
- 0:00-0:14 opening; takes the map. 0:30 holds the door's relay (3,17); on at 0:38, silent.
- 0:38-1:04 walks unarmed to the station (6,14); nothing within 49 m. 1:04 rifle, 24 rounds, flare, save.
- 1:20-1:30 passes a truce raptor pack at 30 m; it ignores him.
- 1:44 begins the hold at r1 (10,15) beside a compy pack; the horn wakes a raptor pack; 1:50-2:00 shoots 6.
- 2:31 r1 on. 2:40-3:44 walks to r2 (11,18) and holds 45 s with nothing within 82 m; r2 on.
- 3:44-4:30 walks back west past compies. 4:36 the triceratops strikes; 4:37 flare, which wakes a raptor pack.
- 4:40-4:50 the pack comes; shoots 3. 5:01 hold at r3 (4,13); horn wakes another pack; shoots 6; r3 on 5:48.
- 6:00-6:34 r4 (2,17), a quiet 5 s hold; the door opens. 6:42 escapes. 18 shots, 12 at stands.

**Sprawling, screen player** (10.2 min, 0 deaths, 1 life spent, 9 rounds left)
- 0:16 takes the map; 0:20 walks at the nearest beacon; 0:33 the door's relay on.
- 0:38 begins a hold at r3 (7,17), an errand, unarmed; the horn wakes a truce raptor pack.
- 1:00-1:20 stands in the empty refuge (9,16) with the pack searching 26 m off; it saves and gives nothing.
- 1:58 station (7,11): rifle with 12 rounds. 2:00-3:20 walks 127 m east, raptors at 34-39 m ignoring.
- 3:40 refills to 24 at the station (15,14); 3:41 hold at r2 (14,15); shoots 12; r2 on 4:30.
- 4:30-5:40 back west; 5:08 strike; 5:09 flare, which wakes a pack; shoots 10. 5:51 r3 on (5 s).
- 6:00-7:36 north 255 m to r1 (11,6), 4 rounds from the station (7,14) on the way.
- 7:36 hold at r1; horn wakes 3 raptors; shoots 9; 8:23 r1 on, the door opens. 8:43 second strike.
- 8:40-10:12 walks 220 m to the strongpoint past the diplodocus (29 m) and stegosaurus (54 m); escapes. Armed
  80 s after its first horn; one quiet stretch of 148 s.

**Exposed, first-timer** (31.7 min, 6 deaths, all 4 lives spent, ran dry twice)
- 0:16 map; 0:31 the door's relay on. 1:28 station (12,19): rifle 24, save.
- 2:18 hold at r1 (15,18); the horn wakes a raptor pack, which comes to 6 m; shoots 8; r1 on 3:11.
- 4:31 strike; 4:32 flare (wakes a raptor pack); a stegosaurus comes to the flare 1 m off.
- 4:40-4:50 shoots 9 rounds to empty. By 5:40 back in station (12,19), its rack's last 10 drawn and saved.
- By 7:10 all four lives are spent [I: he can die only with nobody left]. 7:10 death 1; wakes there with 10.
- 8:35 sprints in a strike and wakes a pack; down to 2. 11:10 death 2.
- 13:30 saves in the station (7,12), dark until r3, with 0 rounds.
- 15:46-22:08 four holds at r2 (11,6) with no rounds; each horn wakes a raptor pack; deaths 3, 4, 5, each
  waking in the dark station with 0 rounds (gameplay's "soft lock" [gp10]).
- 23:43 r2 on [I: the R91 feeding after a second death at the same spot let the hold finish].
- 25:53 and 26:46 holds at r3 (7,15); death 6 between. 29:07 r3 on: the station (7,12) lights, 11 rounds.
- 30:44 flare, which wakes a pack; 31:22 r4 on (5 s); 31:40 escapes. 9 strikes in all.

## 5. How the park the player built reaches the night
`nightOf` (`src/core/frontback/night.ts`) writes the new builder's park as the old core's park and hands it to
`cutAt` (`src/core/testing/cut.ts`), which supplies what the night needs, values the park at the bell and calls
`generateBreachLevel` [c].

| 04 section 7 | Promised in the dark | Built today [c] |
|---|---|---|
| Guest path | the lit way | Built: path and lane become one walk; lamps on it dark until a relay is on; firm ground (meadow 0.7, forest 0.5 speed) |
| Keeper lane | an unlit corridor past every back gate | Not built: walked and lit as path |
| Keeper yard | the larder | Not built: yards not carried |
| Viewing spot | a relay; sight both ways | Relay built (a deck on each seen pen's front). "Sight both ways" not built: the sight clock is the same everywhere |
| A scene | a named landmark with its banner | Not built (scenes come in round 5; no banners at night) |
| Pen and animal's name | landmark, home, emptied a way through | Pens and loose pens' open ground built; names not carried |
| Fence | who is out | Built: wire, electric, moat are tiers 1-3 against strength |
| Station, hidden | refuge and save, dark until its relay | Built; at Series A none exists, so the cut supplies them by the old 500 m rule |
| Armoury | the only heavy weapons | Not built: one rifle, racks in every lit station |
| Control room | where the claw comes in | Built; at Series A supplied on the free cell beside the walk nearest the visitor center |
| Staff shelter | the way out | Built as the strongpoint; at Series A supplied the same way |

04's band errands are built as relays only (no valve, breaker or key). 04 section 8 (the Ice Age wait) is in
`src/core/frontback/iceAge.ts`, but the live cut comes after Series A, so no player meets it [c].

What differs between the three reference parks [m2] (exposed's gallimimus is also unkept, which changes nothing):

| | compact | sprawling | exposed |
|---|---|---|---|
| Built by | optimiser, seed 13 | follower, seed 33 | optimiser, seed 44 |
| Path / lane cells | 15 / 20 | 22 / 39 | 33 / 27 |
| Stations (all supplied) | 1: lead-powered, 27 rds | 4: lead 12, lit 24, r3 4, empty | 3: lead 34, r3 11, r3 4 |
| Errands (quiet) | 4 (1) | 3 (1) | 4 (1) |
| Tour as generated | 37 steps, 888 m | 109 steps, 2,616 m | 99 steps, 2,376 m |
| Truce raptor packs | 3 | 4 | 5 |
| Generator's estimate, coverage | 29.4 min, 65% | 61.2 min, 74% | 57.9 min, 89% |
| Valuation at the bell | $251M | $231M | $228M |

## 6. Art the rules do not use, and rules the screen does not show
In the kit (`src/contract/asset-names.ts`, `src/assets/looks/brochure/assets/`) with no rule at night [c]:
- 04's builder art the night does not carry: `building.yard`, `gate.keeper`, `fence.service`, `prop.sign.scene`,
  `prop.sign.gate`, `prop.plot`. Keeper tunnels (`tunnel.keeper`, its hatch): safe ground in the rules, but the new
  builder builds none (`keeperTunnels: []` in night.ts).
- Dressing with no collider or rule (`src/core/view/dressing.ts`): keeper bodies, carcasses, jeep wrecks, benches,
  belongings; `prop.spoor` and a lit `prop.handlamp` at loose pens; `prop.wreath`, `prop.repair`; the helicopter
  on the strongpoint. Console pieces unused: `fx.stun`, `marker.team`, `marker.incident`, `prop.radio`.
- Clips: the rifle's `reload` (no reload in the rules), `roar`, the apex's `seize`, `stunned` (a view-only stagger
  [act5]), the detail's `tackle`, `wait`, `wave`, `panic` (unseen, R108). The tyrannosaurus, raptor and
  dilophosaurus exhibits: no reference park has one at the cut [m2].

Used by the rules and not on the screen (neither drawn nor heard) [c]:
- The headline's walked count to its next strike (only the call 3 cells before shows); a member's 65%/85% chance.
- A rack's count before you draw it; which relay powers which dark station (shown only after E at its door).
- Hunters' sight ranges and that a lit lamp doubles them; how far each loud act carries; the door's 10 s grace;
  the 60 s standoff; how long a feeding lasts (180 s); a quiet relay before its hold (only its bar is faster);
  whether contain will be offered (shown only at the strongpoint); the share (only on the card).
- The view model computes an objective line, the relays' count, the roll call and captions; `src/game/fp/hud.ts`
  draws none of them.

## 7. Lines of code by part
Source lines, tests excluded [c, `wc -l`]. Shared files are split by the line ranges named in section 1.

| Part | Rules and level | Screen | Art |
|---|---|---|---|
| Opening | breach/opening.ts 342, data/opening.ts 115 | view/opening.ts 465, game/fp/opening 63 | opening.* 1,162; bunker 298, console 103 |
| The tick (rifle, flare, stations, holds, saves, endings) | acts/breach.ts 418 | | |
| Map | breach/map.ts 89 | game/fp/mapFace.ts 878, `mapOf` about 50 | fp.map 85 |
| Lead | `leadPlace` in generate.ts, level/pads.ts 117 | view/way.ts 236, routes in firstPersonView about 190 | |
| Relays, power, lamps | breach/power.ts 84; generate.ts 514-611, 855-862 | relay rigs, lamps in firstPersonView | relay.box 139, marker.relay 163 |
| Stations, racks, refuges | generate.ts 432-512, 766-805, 943-968 (about 150) | station look in firstPersonView | station.security 538, station.ammo 48 |
| Detail and waking | breach/hits.ts 198, COMPANION about 50 | game/fp/witness.ts 105, death.ts 126 | person.detail, prop.fall 23, prop.rifle 27 |
| Animals, truce, headline | animals/step.ts 1,002, spawn.ts 125, sight.ts 26, data/animals.ts 224 | game/fp/actors.ts 493 | animal.* (8) |
| Packs and band | generate.ts 706-764, 806-853, 891-942 (about 160), `bandTour` 30, `BAND` 50 | | |
| Endings | breach/ending.ts 56, ratings/stakes.ts 41 | cardView.ts (shared) | building.strongpoint 364, vehicle.helicopter 180 |
| Generator shell | generate.ts remainder (about 660), level/geometry.ts 441, sights.ts 96, standInRatings.ts 107 | view/dressing.ts 422 | |
| Bridge from the builder | frontback/night.ts 222, testing/cut.ts 155 | | |
| HUD and frame | | game/fp/hud.ts 347, fpScreen.ts 357, held.ts 75, firstPersonView.ts 1,376 in all, help.ts 89 | fp.hands 160, fp.rifle 99, fp.flare 88 |
| Scripted players and tools | scripted/breachBot.ts 961, screenEye.ts 200, testing/night.ts 63, tools/night-trace.ts 271 | | |
| Contract | contract/breach.ts 554, contract/level.ts 247 | contract/view.ts 710 (shared) | |

Totals: `src/core/breach` 2,099, `src/level` 1,918, the night's data files (breach, animals, level, opening, bot)
1,037, `src/game/fp` 2,444. Tests on top: `src/core/breach` 3,772, `src/level` 1,238, `src/game/fp` 1,117 [c].

# Judge: the engineer (round 7, zones as night levels, the response screen, the break)

Lens: the evidence and the cost. I ran each `sim.mjs` from its folder, one at a time (A 1.0 s, B 0.2, C 1.9, D 1.0,
E 0.3); each table matches its draft. I read each sim and changed one number in a `/tmp` copy to see whether its table
moves as claimed. Labels: (sim X) printed by X's sim; (my copy) my changed copy; (research) round 7's research. I ask
what each sim shows, what the build costs, whether the first step is the soonest better night, and what fails first.

## Ranking

E, D, A, C, B. All five can be built; they differ most in how much must exist before a cold player feels a change.

## What all five share

- Every night is a dice model with hand-set costs. No sim plays sight lines, sound through walls, the map's circle or
  R182's seconds, so every night's minutes rest on guessed seconds a leg and a guessed share of time lost.
- Every sim makes its first-timer less lost than today's cold players, who lost 20 to 85 percent of the night
  (research, night.md section 6). Once play measures that, the first-timer's band fails first in all five.
- Only A and D play the small breakout on a clock with positions. B, C and E count its orders by construction.
- The mount wins only on thin, the one test place with a stable (`"stable": true` only in `thin.json`).
- No level but 30 by 20 cells exists (research, night.md section 7), so 1, 2 and 6-zone nights need a new site size,
  and `SITE` is read in 24 files. Keeper tunnels to a hatch, safe cells, the leader's patrol beat, held actions, racks
  and the mend rule exist and carry a room, its hatches and its detector. Darts, driving, riding and flight do not.

## The drafts

**E, the smallest night: first.** "Every zone is the same small level, a lit mast over a room reached through a held
pen; the player needs three rooms at most, and the order they take them in decides how bad each is". All four ways
are cheapest somewhere on all six places: empty 687, wait 505, bullet 406, dart 546 of 2144 rooms; under two ways in
11 of 360 rooms on thin and 1 of 359 on fenced (sim E). It is the one draft whose worsening carries the order: far
first wins for the skilled player on 6 of 18 rows and the first-timer on 10, and with lateness at 0 both fall to 3 of
18 (my copy). The band holds on 10 of 18 rows skilled and 14 of 18 first-timer at 2, 4 and 6 zones. 08's every sensor
runs a first-timer 27.7 to 54.2 minutes at four zones; E's three rooms run 21.6 to 31.0 at four and six, losing 0.50
to 1.80 men at four (sim E). Fights rise by thirds, 0.32, 2.07, 2.44 for the first-timer, partly by construction.
- First step: on today's night each job done wakes the held-back pairs, and from minute 8 a pair wakes every 2
  minutes. No generator, no art, a headless check. It mends what Addendum 30's player said: "After 8:00 nothing came at
  me. I was not afraid again, only lost and bored." It is the soonest better night of the five.
- Ten steps, the smallest build; the first three fit today's site. Keeps racks and stations (rifle, rack, jeep); only
  rooms mend; one gate. Generator: a room per zone, a hatch in each pen, a keeper gate; jeeps at the checkpoint, weapon
  stations and tours sheds, where the day draws something. Art: a mast, a hatch kit, a room kit, a stall; calls.
- Its breakout is arithmetic: 1440 of 1440 in 1 to 3 minutes and 2 or 3 orders, by construction (sim E). Aviary and
  breeding wait for their day buildings, as its tenth step; fixed point 6 names both, so they stay in the plan.
- First to fail: the first-timer's band. With his lost share at 0.5 to 1.0 (for 0.2 to 0.6), four zones run 24.1 to
  33.7 and the band holds 10 of 18 (my copy). Then driving: the jeep is best on 986 of 1380 legs (sim E), so the
  night's length rests on first-person driving, its largest new code.

**D, the day teaches: second.** The only breakout played on a 0.5 s clock with units: an engine heard at 120 m draws
raptors, a covered approach is seen at 22 m against 60 m in the open, keepers collect. The decision comes out of those
rules. Straight in takes 2.0 minutes and loses 1.3 animals for $4.1M; setting down short takes 2.7, 0.3 and $2.0M (sim
D). With the drop moved from 140 to 100 m, inside the engine's reach, setting down short loses 0.9 animals for $3.3M
(my copy). This is the round's "A small breakout is a decision." played; B, C and E only count orders. 89 percent of
answered breakouts end in 1 to 3 minutes, 2 to 5 orders on 93 percent. Its night fits best at four zones: skilled 14.2
to 16.5, first-timer 15.7 to 18.5. At six the first-timer runs 26.6 to 32.9; one and two zones 3.6 to 13.4 (sim D).
- A first-timer fires 11.4 to 25.3 rounds a night at four and six zones (sim D), against fixed point 7, "Bullets stay
  few." Order: far last on 5 places of 6, and fenced turns too with worsening at 0 (my copy). Mounts win on four
  places only because the sim adds a stable zone to every place.
- Build, nine steps: the first three are the day's, so three publishes go by before the night changes. "The threat
  dial shows the odds of a breakout this month, by zone." That rewrites `threat.test.ts` and R148's "It decides
  nothing". Its last step deletes `consoleView.ts`, `ops/response.ts`, lit stations, jobs, K of M and the plane.
  Generator: every zone, a jeep in every room's yard and track. First to fail: the rounds, then the six-zone band.

**A, 08 as numbers: third.** The most honest about 08: its start of no zone skipped breaks first, a first-timer at 30.9
to 46.4 minutes at four zones (sim A). Its rule 16 rings only the zones the break tripped, three at most and two on a
first night: skilled 16.0 to 24.2, a first night 19.2 to 28.4, a later night 24.4 to 42.2 (sim A). Its breakout runs on
a 1 s clock with positions: 1.0 to 2.8 minutes, 3 to 5 orders, a swapped order changes the result on 157 of 216, and
no order loses 15 to 23 guests. Its night's rates are scaled so a first night loses 0.97 men, today's 0.94 (research):
the men band is set and read back.
- Two ways in 2305 of 2305 rooms rests on a medical pen in every room. Without it 34 of 2308 rooms offer one way, every
  one a zoo zone whose pens all stood empty, the cheapest room there is (my copy). A pen and a patient in every room buy
  a count. Order: far last on 14 of 18, and 16 of 18 with worsening at 0 (my copy): geometry carries it.
- Darts lead in 48 percent of rooms, 38 with the pair's dart at 30 s (my copy). Mounts: 8 legs, all thin.
- Build, eight steps: the first puts rooms, detectors, hatches and tripped zones on the map's night at once, the whole
  generator before a cold player sees a change. Art: five kinds of room with a pen behind glass, an air mast over each.
- First to fail: later nights. Lost share 1.7 for 1.35: first nights 21.9 to 32.1, later 27.5 to 48.7 (my copy).

**C, the island as a route: fourth.** Its skilled player plans: on 6 planning seeds it tries every order of the zones
its keys need and chooses which to skip, the one sim of five where a player picks a route. The band does not settle.
With three keys the skilled runs 9.8 to 17.3 at four zones and up, 4 rows of 13 in band; the first-timer 19.6 to 27.2,
9 of 13 (sim C). With four keys the skilled is in band on 12 of 13 and the first-timer on 0, losing 1.4 men and 67 of
520 nights (my run). No count of keys fits both. With the level at 0 the order keeps its sign on 5 places of 6 (my
copy). Its breakout is arithmetic: no order is a fixed 180 s, and animals killed read 16 of 40 on every place.
- First step, of nine: an amber beacon on a tall mast over each of today's jobs, on both nights. Cheap, art only, and
  it stands something tall beside each ringed place as R182 asks. Its wheel keeps its turn when let go.
- The unit card reads "Dart" and "Shoot"; 'shoot' is in `SPOILERS`, so `tools/first-half-check.ts` fails on its first
  publish. Keys, a key slot, hooks and a three-keyhole gate are items E does without. First to fail: the keys.

**B, the pen: fifth.** Every zone a level, a keeper's gate, a sick pen, two jeeps at each room door, five poses for each
pen species. Its own sim says the band fails: one and two zones run 5 to 12 minutes, six run 24.6 to 32.0 for a
first-timer, and the skilled loses 0.0 men on every row (sim B). The jeep is best on 86 percent of legs, walking on 9.
With jeeps only on safari zones, six zones run 20.9 to 43.4 skilled and 31.9 to 57.1 first-timer (my copy). "The front
door opens from inside only": the sim used it 830 times against 568 watched hatches, so a watched exit costs nothing.
Its breakout is arithmetic; far first wins 5 of 12, and 4 of 12 with lateness at 0 (my copy).
- First step, of eight: the animals' states and their sounds on today's night. Right in kind, but it lies on the R182
  prowl and growl already being built. Art: the largest list, five poses a species. Generator: every zone, a gate in
  every pen, jeeps at every room door, the six-zone site. First to fail: the band, already failed.

## Winner: E

E is the cheapest to build and shows the most. Its first step gives a cold player a better night on today's night with
no new piece, mending the fault Addendum 30's player named. Its three-room rule keeps the band as islands grow and lets
the room steps run on today's site. All four ways win somewhere on all six places, and its worsening alone carries the
order (my copy). It lacks a breakout whose decision comes out of rules; D has that.

## What to take from the others into E

- From D: the breakout on a clock (engine's reach, cover, keepers who collect) and its choice of straight in or set
  down short, E's step 2 checked against it; animals that come to an engine at their own pace; its last step's
  deletions, each after its replacement is live on both nights.
- From C: masts over today's jobs, shipped with E's step 1; a planner in E's sim that chooses which three rooms.
- From B: last place sensed, the search and a sound for each state, built inside the R182 work already in flight.
- From A's evidence: the leader's pen always held (fixed point 5) as the generator's rule for two ways into a room.

## What must not survive

- From B: the front door from inside; two jeeps at every room door; five poses a species; every zone a level.
- From C: "Shoot" on a unit card; keys carried to a gate with keyholes.
- From D: the day-first build; the dial that shows odds; racks that let a first-timer fire 11 to 25 rounds; stable zones
  added to test places to make the mount win.
- From A: a medical pen in every room to hold a count; a first step that builds the whole room generator.
- From E: its breakout's orders, counted by construction, offered as evidence that a breakout is a decision.

## 08's decisions marked [mine], sections 5 to 9

1. 5.1, the advisor's line at a zone's second pen: stands. One line within `advisor.ts`'s rules; no sim asks another.
2. 5.1, lane as tunnel and yard as room: stands. The contract's keeper tunnel to a hatch is already that piece.
3. 5.1, zone control apart from the command center: stands. The center is lost at night; its wall is the break's clock.
4. 5.2, each kind's ground at night: stands as the generator's start, zoo first, each kind after its day building.
5. 5.3, the front door never opens: stands. B's door from inside, used 830 times, emptied the watched exit (sim B).
6. 5.3, about 3 s at the wheel, back to the pen: stands, the wheel keeping its turn when let go (C, D, E).
7. 5.3, the first zone always the hardest: stands. E's first rooms still offer three ways with no darts (sim E).
8. 5.4, the room safe, mending, replacing lit stations: stands. It takes the stations' safe-cell and mend code.
9. 5.4, the detector one held action of a few seconds: stands. It is today's held job, moved.
10. 5.4, darts: about 4 s to drop a raptor for about 3 minutes, three to slow a large one, nothing against a leap:
    all stand. A plays them and darts lead in 48 percent of rooms; slowing needs no lying pose for each species.
11. 5.5, the small window in each hatch: stands. It is how a watched hatch is read; every draft keeps it.
12. 5.6, jeeps only where safari zones put them: overturned in part. Safari-only ran six zones to 43.4 minutes skilled
    (my copy of B). Put them where the day put something: checkpoint, weapon stations, tours sheds (E), none at rooms.
13. 5.6, nothing small catches a jeep on a track, and the engine heard across a zone: both stand. Track-bound driving is
    the cheapest driving there is, and D plays the reach.
14. 5.6, the first arrive 20 to 40 s after the engine stops: overturned. Each comes at its own pace from where it heard
    (D); a set window moves animals by the clock, against R182's rule that an animal knows only what it sensed.
15. 5.6, the treat, the mount faster than feet, slower than a jeep and quiet, and its bolt: all stand. One state, flee;
    the mount wins only where the player built a stable.
16. 5.7, a zone's state fixed on entry, order first, the clock a little: stands. One pure function, set at entry, tested
    in core. It must weigh enough to carry the order: worsening at 0 barely moves A to D, and moves E (my copies).
17. 5.7, the table of jeeps, mounts, men and buildings: stands as the start, with E's steeper lateness.
18. 5.7, a fix is one held action with a part in sight: the held action stands (his "Maybe you have to fix it"); the
    part is overturned, an item to find and carry for one jeep a zone.
19. 6.2, the radio at the airfield and the growl mixed through rain: both stand. One place; one mix setting.
20. 6.2, flyers circle and do not kill: stands, built last. No test place has an aviary, none exists by day (research),
    and no night sim plays one. E's shapes overhead are its first version.
21. 7.1, a dark room out of focus, two monitors' glow, about 2 s each way: stands. Draw it over the day screen, since
    `hooks.ts` keeps the first-person camera for the breach; four seconds on a breakout of one to three minutes.
22. 7.2, the screen's fixed points: stand, but the threat dial's part is overturned. `threat.test.ts` and R148 hold that
    nothing deciding a day reads the dial; let the rating set the odds and leave the dial alone, as C does.
23. 8.1, with no aviary the break waits for a storm: stands. It needs weather by day, none built yet (research); that
    one weather state serves 6.2, 7.2's lesson and 8.1.
24. 8.2, the barrier shut by itself at the command center's wall, the 20 s, the spelling corrected: all stand. One night
    either way and one timer; fixed point 13 now holds the spelling.
25. 8.3, what the all-clear does: stands. Its night is the cheapest to build, 2.9 to 4.7 minutes first-timer (sim E).
26. 9, which ruined resort follows from a shelter or escape in reach: stands. It reads the day and adds no rule.

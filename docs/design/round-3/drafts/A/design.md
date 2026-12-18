# Seat A. The night's core: short of rounds

Written 2026-12-18 by seat A of design round 3, blind to the other seats. It starts from the one
thing the player is short of all night, and that is rounds. Everything else in the night is built
round spending them.

Numbers are labelled. *Measured* means printed by `sim.mjs` beside this file (20 seeds a row
unless said). *Research* names the file. *Guess* is a starting value for the scripted players to
tune, as 04's were.

Five of the seven strangers wrote "I was never short of anything." One ended a night with "23 of
24 rounds" (research: `verdicts.md`). The rifle's purpose never moved either: "The rifle was for
nothing." The owner, on stations: "they try and optimize for the most efficient covering and then regret it when that’s
their ammo refills." And on the animals: "fodder velociraptors that jump at you and big dinos that
you really ought to avoid."

## 1. The night in one sentence

**Every animal between you and the way out costs a round, a man or the long way round, and the
park never leaves enough rounds for all of them.**

Rounds are the one thing the strangers counted, and they never ran low. Light would add to being
lost, and the strangers were already lost for 5 to 66 percent of a night (research:
`verdicts.md`). Quiet would make the rifle a liability. The detail is spent by mistakes more than
by choices. Rounds give the rifle a purpose, because a
shot is spent for good, and they let the owner's regret about station coverage arrive at night.

## 2. What the player is short of, and how they see it

Rounds, all night. The rifle holds 12. The night starts with 6 and the park holds 11 to 16 in all
on the reference and six-round parks (*measured*, the `racks` column). A skilled player reaches the
shelter with 2 to 4, the median by park (*measured*).

How it is seen, with no words:

- **The brass row.** Twelve cartridge outlines along the bottom of the frame, filled with brass for
  each round in the rifle. A shot empties one. An empty rifle clicks.
- **Eyes.** A feeding raptor's eyes catch the light. One hit drops one raptor, so pairs of eyes are
  rounds owed. The player counts the eyes, then counts the brass.
- **Racks through the glass.** Every station is lit. Its rack stands behind the window and the
  brass on it is drawn round by round, so a station's worth is seen from outside.
- **The faces row.** Five faces of the detail. A face crosses out when that man takes a hit for you,
  in your view (R123). It is what a missing round costs.

In the night's low-poly look these are flat, plain shapes: two lit points for a pair of eyes, a
row of yellow quads for the brass, a lamp-lit pane for a rack.

Men are the second thing spent. A round short at the wrong moment becomes a man. Time is spent
too, on crouching, going round and waiting, and the big one's two hunts give time a price. The big
one is the park's headline animal, as today.

## 3. What the player does each minute

**The verb is shoot**, and the loop round it is the count before each shot: eyes ahead, brass in
the rifle, then shoot, pass, or go round. Between counts the player walks to the next job, and the
choice of job is a choice of which eyes to pay for.

**Minutes 0 to 2.** The claw takes a man in the dome; the tunnel and the door are as built. The man
the claw took dropped his rifle by the door. E takes it: six brass in the row. The map shows the
jobs as numbered dots, the two nearest lit. About 45 s in, one raptor comes out of the dark ahead
and stands in view before it leaps: the first shot is a plain one. The first shot comes at 14 to
54 s (*measured*). Walking to the first job, the player sees one or two pairs of eyes round it from
two cells off and shoots them first, from the dark.

**Minutes 2 to 5.** The second lamp. The board lights two jobs; the player picks one by its eyes and
its distance. A lit station shows brass on its rack, and going in costs the walk. After the second
lamp the big one hunts. Its call comes 30 s before it, and the nearest station lights on the map.
The player runs for that station, stands and shoots (three hits), or lets a man take it. In the
first-timer's compact night (*measured*, seed 1) the rifle holds 1, then 5, then 0 rounds by minute 4.

**Minutes 5 to 10.** The brass row is the whole screen's question. A handlamp lies in the dark a
cell off the way: a keeper's body with 2 rounds, a detour of 3 to 42 s in the timelines
(*measured*). A job shows three pairs of eyes and the rifle holds two: the player leaves it and takes another, since the shelter
needs all but two jobs. Two pairs of eyes feed beside the lit way: shoot from the dark, crouch past,
take the dark lane round, or wait 45 s for them to move off.

**Minutes 10 to 20.** The last lamps, the big one's second hunt, the shelter. Reference nights end
at 8.5 to 15.2 minutes and six-round nights at 19.1 to 26.8, medians by park (*measured*). The
skilled player arrives with a few rounds and most of the detail; the first-timer arrives with an empty rifle more
often than not, having clicked dry at least once.

Minutes with a real choice in them (two open courses after which the night differs, the
inventory's definition): 71 to 83 percent for the skilled player and 60 to 80 for the first-timer
(*measured*, `dec`). About half of the skilled player's minutes hold a close call (`hard`).

## 4. What a good decision is

**First choice: which job first.** The board lights the two nearest jobs that are not done, and the
shelter needs K of them, so one can be skipped. One has two pairs of eyes and is near; the other
has one pair and is 40 s farther. The near one costs about three rounds at the first-timer's aim
(*guess*: 0.55 a shot, plus 0.1 from the dark); the far one costs one or two rounds and the walk,
and the walk brings what the director (rule 11) puts on it. Afterwards the brass row shows what it
cost, the job's dot is crossed on the board, and the skipped job stays lit on the map with its eyes round it.

**Second choice: the eyes on the way.** A pack of two feeds in the dark beside the lit guest path.
Shooting first costs two to three rounds. Crouching past doubles the walk through its sight and it
sees you 1 time in 10 a lit cell (*guess*). The keeper lane round costs seconds. Waiting costs 45 s
(*guess*). Afterwards the screen shows the brass kept or spent; a pack crouched past is still
feeding there on the way back.

**A third, from minute 3:** the big one's first hunt. Running for a station inside its 30 s call
costs the detour; standing costs three hits, about four rounds for a skilled player; letting it
come costs a man, and his face crosses out.

**Losing** (R129, kept). A pack that reaches you takes a man, in your view. With nobody left, the
next hit loses the night, and it begins again at the door, whole, as it was at the cut. Nothing
else is lost or kept. There are no saves to wake at. The first-timer loses 0 nights of 20 on the
three reference parks and 1 to 5 of 20 on the six-round parks; the skilled player loses none
(*measured*).

## 5. What the rifle is for

It drops raptors, one hit each. It is the only answer to a pack that costs no man. Three hits turn
the big one for a while. It cannot hurt a stegosaurus, triceratops or any large animal: those are
walked round. Shooting first, from the dark, before the pack sees you, is the better shot (*guess*:
+0.1 a shot). Every shot spends a round the night does not give back, except from racks and
bodies. So the rifle is used in every minute's choice, and fired only in some of them: the skilled
player fires 12 to 16 shots a night and passes a quarter to three quarters of the walk packs it
meets (*measured*, `shots`, `slip`).

## 6. What the park does

| Builder decision | In the dark |
|---|---|
| Guest path | The lit way. Quick to walk and read. A pack feeding beside it sees you from the next lit cell |
| Keeper lane | The dark way round. Longer; a pack beside it cannot see you, a pack on it can |
| Keeper yard | The larder: the park's own hunters feed there. A valve job |
| Viewing spot | A relay job at each pen's front. Sight runs both ways: its lit cells are where eyes see you |
| A scene | A named landmark with its banner, so a stranger can say where they are |
| A pen and its animal's name | A feed-gate job at its back gate, named on the gate sign. A loose large animal holds its ground |
| Fence | Who is out |
| Station | A refuge the big one loses you at, a rack of brass seen through its window, a breaker job. The two farthest each hold a member of the detail |
| Armoury | The heavy gun: three shells, one turns the big one. Its rack gets a double share of the brass |
| Control room | The claw, the tunnel, the door and the dead man's rifle |
| Staff shelter | The way out: open when K lamps are lit; once open, a refuge from the big one's last hunt |

**One band.** The band sets the amounts: how many jobs, how many rounds, how many eyes answer a
horn. The park sets the places: where the jobs are, which way is lit, where the brass lies, how far
a refuge is when the big one calls. Jobs are spread round the park farthest first, so the way out
leads round it (R99). A park whose exit is near gets jobs at its far pens. The rounds on rifle and
racks are 0.75 of what a skilled player would fire at every guard of the jobs needed and at two
hunts, at least 10 (*guess*). Brass is shared among stations at least four cells from the door.

A well-secured park has stations near its pens: its brass is near the jobs and a refuge is inside
the big one's call. A thin park has the same brass far from where it is needed. That is the owner's
regret about coverage, arriving at night. The order is kept: the band never moves a station or
adds one. Good security making the animals wait is 04 section 8's and unchanged: the night starts
when it starts.

## 7. Rules

1. The rifle lies at the door with 6 rounds. It holds 12. A rack keeps what does not fit.
2. One hit drops one raptor. Large animals and the big one cannot be dropped.
3. A feeding pack ignores you until it sees you: in its own cell, or in a lit cell next to it.
   Crouched in a lit cell, it sees you 1 time in 10. Once it sees you it comes.
4. A pack that reaches you takes a man of the detail, in your view. With nobody left, the next hit
   loses the night, and it begins again at the door.
5. The shelter opens on K lamps of M jobs; K is M less two. A job is a 3 s hold. Its horn calls
   every pack within 3 cells, at most three raptors (two at the job nearest the door).
6. A job's eyes show from two cells off. While K can still be lit without it, you can leave it.
7. A station is a refuge. Its rack's brass shows through its window. The two farthest hold a
   member, who joins you.
8. The big one hunts twice: after the second lamp and after the last, 30 to 90 s outside later.
   Its call comes 30 s before and lights the nearest refuge. A refuge, three hits, a heavy shell or
   a man turns it.
9. A loose large animal charges once as you pass its ground: half the time if you did not see it,
   1 time in 10 if you did or were crouched.
10. A pack in your way moves off if you wait 45 s out of its sight.
11. After 40 s with nothing seen, the next thing on the way ahead is, in turn, a pack, a pack, a
    body. A pack is one to three raptors feeding in the dark beside a lit way, or on a dark way. A
    body is a keeper's lit handlamp one or two cells off the way, with 2 rounds on him. With the
    rifle empty or nobody of the detail with you, it is always a body.
12. The band adds jobs round the park until the tour through the K nearest is 1,500 m, five to nine
    jobs; it sets the brass as in section 6.

All values are *guesses* tuned by `sim.mjs`, except K = M less two and the 1,500 m (*research*:
04 section 7's "1,500 to 2,100 m (*guess*)").

## 8. Tuning targets and the scripted night

Run `node sim.mjs` in this folder (about 5 s, one process). It reads the six parks from
`../../research/parks/` and plays a scripted skilled player and a scripted first-timer on each, 20
seeds. The skilled player prices every course in seconds and takes the cheapest. The first-timer
follows the board, notices eyes 85 percent of the time, aims at 0.55 and walks 25 percent slower
(*guess*). It prints three timelines, this table and the targets missed.

| Target, per park, 20 seeds | skilled | first-timer | Source |
|---|---|---|---|
| Nights lost | 0 to 1 | 0 to 4 | R129 (3): "no more than one night in five" (*research*); skilled *guess* |
| Minutes, reference parks | 7 to 15 | 9 to 25 | R99: "less in a small park" (*research*); numbers *guess* |
| Minutes, six-round parks | 15 to 25 | 18 to 35 | R99: "about 15 to 25 minutes"; R73: "never a run over about 35 minutes" (*research*) |
| Rounds left at the shelter | 0 to 4 | 0 to 6 | *guess* |
| Nights the rifle clicks dry | 0 to 6 | 6 or more | *guess* |
| Detail lost | 0 to 2 | 2 to 5 | *guess*, near 01 rule 141's 1 or 2 and 3 to 5 (*research*) |
| Walk packs passed without a shot | 25 to 80% | up to 80% | *guess* |
| Minutes with a real choice | 70% or more | 60% or more | *guess* |
| Longest stretch with nothing seen | 90 s or less | 90 s or less | the band's measure (*research*: inventory part 18) |
| Seconds to the first shot | 120 or less | 120 or less | *guess* |

The table as printed (*measured*):

```
park             player      jobs walk met racks lost min  left dry shots kills men slip dec hard quiet 1st
compact          skilled     6/8  1056 8   11    0    8.5  2    6   12    7     0   33%  80% 63%  67    20
compact          first-timer 6/8  1056 9   11    0    11.2 2    18  14    8     2   0%   80% 30%  82    14
sprawling        skilled     7/9  1392 10  12    0    11.8 2    5   12    8     0   50%  82% 54%  68    54
sprawling        first-timer 7/9  1392 11  12    0    15.2 1    20  15    8     3   25%  73% 27%  87    30
exposed          skilled     7/9  1056 12  13    0    12.1 2    2   15    11    1   25%  83% 62%  64    28
exposed          first-timer 7/9  1056 13  13    0    13.6 2    18  17    10    3   17%  79% 31%  82    14
six-follower-1   skilled     5/7  1680 19  16    0    19.1 4    1   14    13    0   75%  71% 43%  66    52
six-follower-1   first-timer 5/7  1680 21  16    1    26.8 2    19  22    15    3   29%  67% 19%  82    54
six-optimiser-30 skilled     3/5  1968 14  11    0    19.1 3    5   13    8     1   50%  75% 42%  72    52
six-optimiser-30 first-timer 3/5  1968 14  11    5    23.5 2    20  19    10    4   20%  60% 23%  81    54
six-careful-60   skilled     3/5  1704 18  12    0    21.1 2    5   16    11    1   50%  81% 52%  80    52
six-careful-60   first-timer 3/5  1704 17  12    2    23.8 2    20  18    10    4   27%  67% 25%  89    54
```

One target missed: six-optimiser-30's first-timer loses 5 nights of 20 against 4. Over 60 seeds
the reference parks' first-timer loses 0, 2 and 3 of 60 and six-careful-60's loses 15 of 60
(*measured*, `--seeds 60`). Compact and exposed walk 1,056 m: compact's places for jobs run out at
8, and exposed reaches the band's most, 9.

## 9. What the simulation made me change

1. The big one first hunted on a clock of time outside. It came at once, then too often, and it
   punished the slow first-timer most. It now hunts after the second and the last lamp.
2. Packs set on the band's tour left the player's own walks empty when they took another way. A
   director now puts something on the way being walked after 40 s with nothing seen.
3. A job near a larder had nine pairs of eyes. At most three now answer a horn.
4. Packs beside a job sat where the way never came into their sight, so they were never a choice.
   A job's eyes now show from two cells off, and leaving the job is a choice made before the fight.
5. The walks had no choice about rounds in them. Keepers' bodies with 2 rounds came in, as the
   director's third beat, so brass grows with the length of the night.
6. With K of M jobs, the scripted players skipped the far jobs and nights fell to about 7 minutes.
   The band now measures the tour through the K nearest jobs.
7. The first-timer walked into jobs with an empty rifle. The lead now goes to brass when the rifle
   holds fewer rounds than the next job's eyes, and to a member when one or none is with you.
8. The first-timer made no choice of where to go: decision minutes were 46 to 55 percent. The board
   now lights two jobs. It rose to 60 to 80.
9. First-timers on the six-round parks lost 9 to 11 nights of 20. The director now brings only
   bodies to an empty rifle or a player with nobody left, and the losses are 1 to 5. That is my
   reading of "a little bit easier" applied inside the night (section 11).
10. The longest quiet ran past 90 s on every row once packs stayed off jobs entirely. The director
    now keys on sight alone and may put a pack near a job while that job's eyes stay within three.
11. "Dry" first counted spending the last round on the last raptor. It now counts the click with
    something still coming.
12. Passing counted job guards, which come to the horn by rule. It now counts walk packs only.
13. The skilled player fought jobs it could not pay for while it had men. It now leaves them.
14. Crouching was seen 1 time in 5 a lit cell and was rarely worth it. It is 1 in 10.
15. The minutes target was one band for all parks. The reference parks have four pens and cannot
    hold a 15-minute walk, so it is split by size, as R99 says.
16. Tried and taken out: the skilled player shooting the last hunt with what it had. Its dry nights
    rose to 9 to 14 of 20 for no gain on the way out.

## 10. Kept, reworked, deleted

Parts as numbered in `research/inventory.md`.

1. **The cut and the opening:** kept. The man the claw takes is the one whose rifle lies by the door.
2. **The door:** reworked. The rifle and 6 rounds are there; the grace and the clear cells stay; a lost night restarts here.
3. **The map:** kept, with the jobs as numbered dots, the two nearest lit, and the stations ringed.
4. **The lead:** reworked to section 9's items 7 and 8; during the big one's call it points to the nearest refuge.
5. **The door's relay:** deleted. The rifle is at the door (amends R122, R95 (a) and R129 (4)).
6. **Relays and their holds:** reworked into jobs, K of M, 3 s holds. 45 s holds and quiet holds deleted.
7. **Stations alive and dark:** reworked. Every station is lit, a refuge and a job. Dark stations, `poweredBy` and saving on entry deleted.
8. **Racks and rounds:** reworked. A rifle of 12, one hit a raptor, the band's brass, the rack drawn behind the window.
9. **Flares:** deleted. The heavy gun and the refuges take their jobs.
10. **The detail:** reworked. Five after the claw; two wait in stations; a hit always takes a man, seen (R123). The 65% and 85% rolls deleted.
11. **Saves and waking:** deleted. A man is spent where you stand; the last loses the night (R129 (1) and (2)).
12. **The truce and warnings:** reworked to rule 3. Sight clocks and the loudness of shots and sprints deleted; the horn stays.
13. **Packs and where they stand:** reworked to job guards, the park's larders and the director. Compy packs and packs by money, risk and incident deleted.
14. **The headline animal:** reworked to rule 8. It hunts by lamps, and hits, a heavy shell or a refuge turn it.
15. **Large animals:** kept as ground to walk round; the charge is once a pass (rule 9). The flare's end deleted; the gallimimus flock kept as it is.
16. **The strongpoint and its lamps:** reworked to K of M lamps; it is a refuge once open.
17. **The two endings:** escape kept; contain needs a heavy shell in the pen in place of a flare. Not simulated.
18. **The band:** reworked to rule 12 and the director. The 90 s refuge rule and the band's measures are kept as targets.
19. **Art (inventory section 6):** the keeper yard, keeper gate and gate sign become jobs; the scene sign a landmark; keeper bodies and the lit handlamp are the director's bodies; `reload` plays at a rack, `tackle` at a member's hit, `roar` is the big one's call, `seize` its man, `wait` a member behind a station's panes. `marker.team`, `wave`, `panic` and the plot stay unused. Rack counts, unseen today, are drawn; the 65% and 85% chances go.

## 11. Decisions here that are mine, for the owner to overturn

1. **The shortage is rounds.** Light, quiet and the detail were the other readings (section 1).
2. **The rifle lies at the door.** Six strangers asked for it early; this puts it in hand inside a minute.
3. **One hit, one raptor.** Counting eyes against brass only works if the sum is that plain.
4. **A hit always costs a man.** No survival roll, so the faces row is a count the player can trust.
5. **No saves.** The detail is the only margin, and the last man costs the night (R129).
6. **K of M jobs.** Choosing which two to skip is the night's route choice.
7. **A director.** Packs and bodies are put on the way being walked, out of sight, by quiet time,
   and it never brings a pack to an empty rifle or a player alone. I read the owner's "a little bit
   easier" as reaching inside the night as well as across parks. If he meant parks only, rule 11's
   last sentence goes and the first-timer's losses on large parks rise (section 9, item 9).
8. **Members wait in stations.** This reverses R116 and uses R108's reading that one is seen
   through a station's panes.
9. **The truce works by cells.** A lit cell next to a pack is in its sight; the dark is not.
10. **Bodies carry brass.** Walks pay for themselves, so the band sets brass only for jobs and hunts.
11. **The band keeps the order** by setting amounts and leaving places to the park.

## 12. What the simulation cannot show

- Sight is counted in 24 m cells and chances. Whether a person reads "it has seen me" at that scale
  is untested, and the aim values are guesses for a rifle not yet built.
- The director must place out of sight. The simulation has no lines of sight, so it cannot tell
  whether a player would catch a pack appearing.
- The first-timer clicks dry in 18 to 20 nights of 20. That may teach the count, or it may read as
  unfair.
- Whether the order is kept is argued here and never measured: there is no good and bad build of
  the same park among the six.

# Seat B. The night's core: the hunter

Written 2026-12-18 by designer seat B of design round 3, from the brief, the owner's notes, 04, the
round-3 research (verdicts, inventory, the six parks) and rulings R99 and R108-R129. This draft starts
from one animal. The park's headline animal hunts the player all night, and the rest of the park is
its terrain: where it is, what it knows, what draws it, what holds it.

Numbers carry one of three labels. *sim* means measured by `sim.mjs` in this folder (20 seeds a row,
first attempts, medians unless marked mean). *research* names its file. *guess* is a starting value
for the scripted players to tune (section 8). "Rule n" means section 7's rule n.

## 1. The night in one sentence

**One animal from your park hunts you all night, every job you do tells it where you are, and the
park you built decides whether it finds you in a light you can shoot in, at a meal, or at a shut
door.**

The strangers in round 3's research were never short of anything, carried a rifle for nothing, lost
men they never saw, and never chose a route (research: verdicts.md). Every rule below exists to make
one of those four untrue.

## 2. What the player does each minute

**The verb is hold.** You hold E at a relay for 15 s (*guess*), and the hold calls the hunter. Then you
hold the ground you chose when it comes, or you are gone before it arrives.

**The loop.** Pick the next relay. Walk to it by the lit way or the dark lane. Hold it: the hunter
answers with a roar from where it is, and its loudness is the time you have. Then choose. Stand in the
box's new light and stop its charge, or slip into the dark and keep your rounds with it on your trail.
A stop sends it home to rest, and the rest is a window for one more job or a station's rack. Four
relays of five light the shelter's door. Its 10 s hold calls the hunter one last time.

**A stranger's night, with almost no words.** The screen carries three things: the rifle's round count,
the faces row of the detail (R129 (6)), and the strongpoint's numbered board. The rest is sound and
light. The timelines are the sim's (compact skilled, sprawling first-timer, seed 1).

- *Minutes 0-2.* The door shuts. Through the glass the headline (Tansy, a triceratops) takes the
  gallimimus and carries it home. The rifle hangs at the tunnel door with 6 rounds. The V of the lead
  stands over the nearest relay. You walk there and hold E. A horn sounds and far off Tansy answers.
  The box's lamp comes on and the paving within 40 m lights. The skilled player took one relay while it
  ate and a second before it came. The first-timer was still walking to the first relay when it heard
  the hunter 38 m behind.
- *Minutes 2-5.* The first meeting, at 64 to 223 s (*sim*). A shape at the edge of the light 30-36 m
  off. It lowers its head for 1 s and comes. Three hits turn it, and you hear it trot home. That rest
  is 60 s at most, and the skilled player spent it on a station's rack (+9 rounds, a flare). The
  first-timer met it with 2 rounds. A man stepped out of the dark beside them and was thrown. His face
  went dark on the row, and Tansy stood over him for 30 s. That was the time to run for station 2.
- *Minutes 5-10.* It learns. Each stop and each relay on shortens its rests, and its prowl comes
  nearer. The choices tighten: the lit way or the dark lane, flare or rifle, the last relay or a rack
  first. The first-timer ran dry in 13 to 20 nights of 20 (*sim*) and had to choose between rounds and
  the door. The skilled player turned for the shelter with 7 rounds by minute 4.
- *Minutes 10-20.* The door. Four lamps on the board. The shelter's 10 s hold is heard, and the hunter
  comes once more into the shelter's lamp. You meet it with what you kept, and you are out. The card
  counts the men. The skilled player is out in 5.6 to 10.1 min on the reference parks and the
  first-timer in 7.0 to 10.5 (*sim*, first attempts). A lost night restarts at the door, whole.

## 3. What the player is short of, and how they see it

| Short of | What it is | How the screen shows it |
|---|---|---|
| Rounds | A stop takes 3 hits on a triceratops: about 4 rounds skilled, 6 first-timer (*sim*: hits over aim) | The rifle's count, kept from today's HUD. A rack, once drawn, stays empty |
| Men | One man for each charge not stopped | The faces row. A face goes dark as he dies, in view, the one time the detail is seen (R108) |
| Time | How soon the hunter can reach you (short when under 60 s, *guess*) | Heard: its roar answering each hold, and its call about every 25 s, carrying 250 m (*guess*) |

The three trade. Rounds buy time (a stop is 20 to 60 s of rest). Time buys rounds (a window spent at a
rack). Men buy time when the other two are gone (30 s over a body). The sim finds the player short of
at least one in 70 to 89 percent of minutes on the reference parks (*sim*). Minute by minute the
skilled player is mostly short of time, and the first-timer of rounds and then men.

## 4. What a good decision is

**Two choices in the first five minutes.**

1. *Which relay first.* At the start the hunter is at its meal, 45 s (*guess*). The near relay is fast
   and lights the walk you came by. The one by a station is slower but puts a rack inside the next
   window. Cost: a detour (24 s in the compact timeline, *sim*) against rounds when it comes.
   Afterwards the lit paving shows where you went, the board crosses the relay, and you either have
   the rack's rounds or you do not.
2. *Stand or slip.* After a hold, stand in the box's light with enough rounds and stop it, or walk away
   into the dark. Standing costs about 4 rounds and buys a rest of 20 to 60 s (*guess*, set by the band).
   Slipping keeps the rounds, but its trail pace is 3.5 m/s against your 3 (*guess*). It catches you at
   the next hold, and that may be in the dark, where aim is halved. Afterwards you hear it go home, or
   you hear it behind you.

Later choices, all logged by the sim: lead it past a loose animal (it eats the animal instead, 45 s);
ring a yard's feed bell (90 s); crouch past an animal to keep it for later; flare or rifle; run for a
station while it is over a body; the lit way or the dark lane; the exit now with N rounds or a rack
first. The skilled player had an open choice in 56 to 100 percent of minutes, the first-timer in 67
to 83 (*sim*).

**Losing.** A charge not stopped kills a man of the detail. The view turns to him once, and the
hunter feeds on him 30 s. With no man left, the charge kills you, and the night restarts at the door
with everything as it was at the start (R129). A lost man costs the ending's share (section 10,
item 17). A lost night costs the walk. The first-timer lost 1 to 2 nights in 20 on the reference
parks (*sim*).

## 5. What the rifle is for

It stops a charge. Nothing else. Every other animal is worth more alive as bait (rule 7), so a shot at
one wastes a round and a lure. The hunter cannot be killed. A stop sends it home at a trot to rest.

- 6 rounds at the tunnel door, at most 12 carried (*guess*). Racks at stations are counted by the band
  (4, 8 or 12 a station, *guess*) and drawn once.
- Hits to stop: triceratops 3, tyrannosaur 4, velociraptor 2 (*guess*). In the light you aim as well as
  you can. In the dark your aim is halved, and in a lane it sees you only at 8 m: a charge from there
  almost always lands.
- An armoury gives 3 heavy rounds: a stop in one shot 85 percent of the time in light (*guess*), and a
  rest of 120 s.
- A flare holds the hunter 20 s where it burns (*guess*). Each station gives one, and you carry one.

## 6. What the park does

| 04 s.7 part | Night role here | Rule |
|---|---|---|
| Guest path | The lit way once a relay is on. You see it at 36 m and it sees you; this is where a stop is possible | 4 |
| Keeper lane | The dark way. It sees you at 8 m, and you cannot stop a charge there. It is how you slip | 4 |
| Keeper yard | Its feed bell: ring it and the hunter goes there and eats 90 s. The lab door counts as one | 8 |
| Viewing spot | A relay stands on it: a job, a horn, a lamp, a stand you can fight from | 2, 10 |
| Scene | A named landmark with its banner, so a stranger can plan by place. Its banner lights with its relay | - |
| Pen, animal's name | The headline's pen is the hunter's home, where it rests. It carries the name from its gate sign (Tansy, Bramble) | 9 |
| Fence | Who is out. A loose animal calls when you pass within 16 m (8 crouched), and it is the hunter's bait | 7 |
| Station | A shut door. It ends the trail; the hunter waits 20 s, then goes home to rest. A rack and a flare | 8 |
| Armoury | The heavy rounds | 5 |
| Control room | The start. The rifle at the tunnel door | - |
| Staff shelter | The way out. A 10 s hold at its lit door, heard | 10 |

The map rings every station, armoury and yard the player built. The hunter is never on it.

**A bad park and a good park, both in the band.** Compact (the optimiser, seed 13) is small. Its
headline's pen sits among the jobs, and it has one station. The night is short and close: 5.6 min
skilled, 7.0 first-timer, a charge inside 91 to 96 s (*sim*). The band gives it racks of 12 and the
longest rests. It still plays as the optimiser's park, a tight loop round a crowded middle with
nowhere to hide. Six-careful-60 (the careful builder, seed 60) built five stations (twelve at night,
research: parks/README.md). Its hunter, a raptor alpha, comes from far off: the longest quiet of any
park (107 to 130 s, *sim*). The band gives it racks of 4 and the shortest rests. Its skilled night
is 15.8 min with no men lost (*sim*). It plays as the careful
builder's park: long lit paths, a door always near, and a hunter that has to come a long way. The
careful first-timer still loses the fewest men of the six-round parks (1.3, *sim*), so the order is
kept.

What makes it feel like the builder's park: the route is their guest path, the jobs are their viewing
spots, the hunter is their headline with the name they gave it, and the doors are where they put the
stations. Good security makes the animals wait. A station's door holds the hunter 20 s and sends
it home, a yard's bell holds it 90 s, and a held fence keeps an animal from calling.

## 7. The rules

1. **One hunter.** The headline is the only animal that kills. Loose animals call and are bait. Held
   ones are scenery.
2. **It hears every hold.** Each relay hold, and the shelter's, reaches it wherever it is. It runs to
   the place at 6 m/s (*guess*). The distance is your time.
3. **It follows your trail** at 3.5 m/s from where it picks it up. A walking player keeps ahead and a
   player who stops is caught. A trail older than 150 s is cold (*guess*). A station's door ends it.
4. **Sight.** In light, by species (triceratops 36 m, tyrannosaur 48, *guess*). On dark open ground
   15 m. In a keeper lane 8 m. Crouching halves the dark ranges. It hears you walk within 20 m. A
   relay box, a station door and the shelter's door each carry a lamp, so every hold is a stand.
5. **A charge.** A 1 s tell, then it covers the distance at its charge speed (triceratops 8 m/s). Your
   shots land at your reaction time and then at your rate. Each hit adds 0.4 s (*guess*). Enough hits
   stop it, and it trots home.
6. **A charge not stopped** kills a man, seen. It feeds on him 30 s. With none left the charge kills
   you and the night restarts at the door, whole.
7. **Bait and alarms.** A noise within 40 m of a living loose animal (a hold, a shot, a call) feeds
   that animal to it for 45 s. Passing within 16 m of a loose animal (8 crouched) makes it call, which
   is such a noise. The gallimimus flock feeds it twice.
8. **What holds it.** A yard's bell 90 s, a flare 20 s, a body 30 s, a station door 20 s and then home.
9. **Rest.** After a stop or a station it rests at home: 60 s at most, less 5 for each relay on, less
   10 for each earlier stop (its temper; hidden), never under 20 s. Resting, it still hears holds,
   and it comes to the last one when the rest ends. Each relay on also brings its prowl 8 m nearer
   (*guess*).
10. **The way out** needs k relays of the k+1 the band placed. Then the shelter: a 10 s hold at its
    door, heard.
11. **The band** plays the night before you do. It picks k and the relays by the walk's metres, then
    the racks, the rest and the prowl by its scripted players. It never changes speed, hits or men.

## 8. Tuning targets

The band is one search per park on 20 seeds (*sim*). It picks k by metres, 1,500 to 2,100 m (04,
*guess*). The reference parks cannot reach that with their relays, so they get k up to 4 of 5. Then
it searches racks 4/8/12, rest 20/40/60 s and prowl 60/120 m. Constraints: the skilled player loses no
night, and the first-timer at most 3 of 20. Aim: the first-timer's mean men lost (a lost night counts
one more) moves 80 percent of the way to 2.5 of 4 (*guess*). Ties go to the middle values.

Targets on compact, sprawling and exposed, all *guess*, with what the sim met:

| Target | Result (*sim*) |
|---|---|
| Skilled night 5-18 min (R99: 15 to 25 min in a full park, less in a small one) | met: 5.6, 10.1, 8.2 |
| First-timer longer than skilled, at most 30 min with restarts (R73) | met: 7.0, 10.5, 9.5 |
| Skilled loses no night | **not met**: compact 1/20 |
| First-timer loses at most 1 night in 5 (R129 (3)) | met: 1, 2, 1 of 20 |
| Skilled loses 0-2 men (R113 d) | met: 0.3, 0.3, 0.1 |
| First-timer loses 2-4 men of 4 (R113 d) | **not met**: 1.9, 2.2, 2.0 |
| Charges: skilled 2-9, first-timer 3-9 | met |
| Skilled meets half its charges in light or more | met |
| First charge inside 4 min | met: 64 to 223 s |
| Skilled ends with 4 rounds or fewer (R121) | **not met**: compact 5 |
| First-timer runs dry in half the nights or more (R121) | met: 13, 20, 17 of 20 |
| An open choice in 75% of minutes (skilled), 60% (first-timer) | **not met** skilled: 100, 73, 56 |
| Never 90 s without hearing it (R113 b) | met: 0 to 36 s |
| Short of nothing in a quarter of minutes or fewer | **not met**: sprawling skilled 30% |
| Order kept: careful-60 first-timer loses fewest men of the six-round parks | met: 1.3 |

Why five are not met. Compact puts the hunter's home among the jobs, so one bad seed kills the skilled
player and the band answers with racks of 12, which leaves rounds over. Exposed's skilled player
walks long dark stretches with nothing to decide. The first-timer's danger and the skilled player's
comfort pull the same levers opposite ways (section 9). A person walking the hand-authored park
decides the remaining gap (04 section 9).

## 9. What the simulation made me change

1. *Run 1 failed by its own evidence.* Exposed, first-timer: 6 min, no charges, four relays thrown
   while the hunter was at home or 150 to 200 m off. It only went to noises, and a walking player left
   it behind. **It now follows the trail (rule 3).**
2. *A stopped hunter that ignored relays* gave free relays. One that heard them at home made compact
   lethal (13 of 20 first-timer nights lost). **Rest, then come to the last relay heard (rule 9).**
3. *It started on the player's cell* and every night opened with a charge. **The night opens on its
   meal (45 s).**
4. *A first-timer and the hunter looped at a station door.* **A station sends it home to rest.**
5. *At 4 m/s it never arrived on exposed.* **It runs to a noise at 6 m/s.** A hold became a timing
   decision.
6. *Passive bait* (any animal near its path) left exposed short of nothing in 63 percent of minutes.
   **One rule: a noise near a loose animal feeds it (rule 7).** Passing close makes it call, and
   crouching past keeps it for later.
7. *The band overfit 8 and 12 seeds.* **One joint search on 20 seeds with constraints first.**
8. *The skilled player stopped it so often that it never mattered.* **The temper: each stop shortens
   its later rests.**
9. *20 s over a body gave no run to a station.* **30 s.**
10. *Without learning, every first-timer night was either lost or untouched.* **The scripted
    first-timer learns after its first man lost: it stands in light and takes stations more.** I
    believe a person does the same.
11. *Switching relays on its call* took the skilled player into trouble on exposed (1.4 men). **It
    switches only when short of rounds and the other relay is near.**
12. *What the sim taught about the design.* A skilled player who uses the rules meets the hunter
    about once in 4 minutes, on ground the player chose. Small parks are short and close. A uniform
    lever cannot raise the first-timer's danger without lowering the skilled player's.

## 10. Kept, reworked, deleted: the night as built (inventory section 1)

1. **The cut and opening: kept.** The headline's look at you over the gallimimus introduces the
   hunter. The tunnel raptor stays a scene before the night (R51).
2. **The door: reworked.** A lost night restarts here. The rifle hangs at the tunnel door with 6
   rounds, and the hunter's meal replaces the 10 s grace.
3. **The map: kept.** It rings stations, armouries and yards. The hunter is never on it.
4. **The lead: kept.** It points at the nearest relay still off.
5. **The door's relay: deleted.** Every relay is a job, and the board counts k of k+1.
6. **Relays and holds: reworked.** A 15 s hold heard everywhere. Letting go keeps the seconds. It
   lights 40 m. The 3-cell horn and the 5 s quiet hold go.
7. **Stations: reworked.** A refuge that ends the trail, with a rack and a flare. Dark stations
   waiting for power, and the station save, go.
8. **Racks and rounds: reworked.** Counted by the hunter's hits and the band (4/8/12), drawn once,
   12 carried.
9. **Flares: kept.** Carry one; each station gives one. A flare holds the hunter 20 s.
10. **The detail: reworked.** A man dies for each charge not stopped, with no roll, seen once. None
    left loses the night (R129).
11. **Saves and waking: deleted.** A lost night restarts at the door, whole.
12. **The truce and warnings: deleted.** The hunter always hunts, and nothing else turns. Its 1 s tell
    is the one warning.
13. **Packs: deleted.** No compies, truce raptors or sentries. Each loose exhibit is one animal at
    its pen.
14. **The headline: reworked** into the hunter: a place, a trail, a memory, a stop. Strikes by
    distance walked go.
15. **Large animals: reworked.** They no longer attack. They call and they are bait.
16. **The strongpoint's board and lamps: kept**, showing k of k+1.
17. **The two endings: kept**, offered by the same gate with the same share. Contain becomes: lead it
    home and hold its gate 10 s while it rests (*guess*, not simulated).
18. **The band: reworked** (rules 10, 11). The added raptors and empty refuges go.

## 11. Decisions here that are mine, for the owner to overturn

1. **Only the headline kills.** Every other animal is an alarm and bait. A night with one face to fear
   reads at once. The cost is the variety of today's packs.
2. **It hears every hold, wherever it is.** This is the one unfair rule, and it gives time a meaning.
   The fallback is a horn with a reach set by the band.
3. **The rifle stops and never kills.** A dead hunter ends the horror. The cost: some players will
   expect to kill it.
4. **A triceratops hunts on the reference parks** because it is their headline. It needs a reason on
   screen (it charges whatever enters its night ground). The tyrannosaur is the better hunter.
5. **No saves in the night.** R129 restarts a lost night whole. I read the station saves as
   contrary to it.
6. **k of k+1 relays, capped at 4 of 5.** The reference parks fall short of 1,500 m (compact 552 to
   689 m, *sim*). I let the night be short there; the fallback is far errands at stations and yards.
7. **The temper is hidden.** It shows only as a hunter that comes back sooner.
8. **The band moves the hunter's rest and prowl.** These are its habits. Its speed, its hits to stop
   and the men stay fixed, so I read them as allowed by "never changes health or damage".

## 12. The scripted night

`node sim.mjs` from this folder (8 to 11 s, one process) reads `../../research/parks/`. It prints
three timelines, the table, the targets and the band. `node sim.mjs --trace compact first 3` prints
one night in full, and `--all` prints every timeline. The park is the walk graph from the park files.
The hunter moves on the same graph without door edges. The player is one of two scripts. Skilled:
react 0.5 s, a shot each 0.8 s, aim 0.75. First-timer: react 1.0 s, each 0.9 s, aim 0.55, a 6 s map
look at each leg, follows the lead, learns after a loss (all *guess*). A decision is logged only when
two courses are open. The sim leaves out aim by hand, lamps beyond 40 m, sound occlusion, the opening,
contain, and the morning after.

The table as printed (the band's choices are in its racks, rest and sweep columns):

```
park             | player      | door   | tour m    | racks | rest | sweep | min  | lost | charges | in light | stopped | men lost | rounds left | ran dry | decided | quiet s | 1st charge s | kills | short of nothing
compact          | skilled     | 4 of 5 | 552-689   | 12    | 60   | 60    | 5.6  | 1/20 | 4       | 3        | 3       | 0.3      | 5           | 2/20    | 100%    | 0       | 91           | 0     | 25%
compact          | first-timer | 4 of 5 | 552-689   | 12    | 60   | 60    | 7.0  | 1/20 | 4       | 4        | 2       | 1.9      | 2           | 13/20   | 83%     | 0       | 96           | 0     | 14%
sprawling        | skilled     | 4 of 5 | 1114-1261 | 8     | 60   | 60    | 10.1 | 0/20 | 4       | 4        | 3       | 0.3      | 4           | 8/20    | 73%     | 17      | 66           | 0     | 30%
sprawling        | first-timer | 4 of 5 | 1114-1261 | 8     | 60   | 60    | 10.5 | 2/20 | 5       | 5        | 2       | 2.2      | 4           | 20/20   | 73%     | 18      | 64           | 0     | 11%
exposed          | skilled     | 4 of 5 | 946-1227  | 4     | 40   | 120   | 8.2  | 0/20 | 2       | 2        | 2       | 0.1      | 2           | 2/20    | 56%     | 28      | 184          | 0     | 25%
exposed          | first-timer | 4 of 5 | 946-1227  | 4     | 40   | 120   | 9.5  | 1/20 | 3       | 3        | 1       | 2.0      | 1           | 17/20   | 67%     | 36      | 223          | 0     | 13%
six-follower-1   | skilled     | 4 of 5 | 1295-1384 | 12    | 60   | 60    | 13.4 | 0/20 | 2       | 2        | 2       | 0.1      | 7           | 5/20    | 75%     | 42      | 336          | 0     | 42%
six-follower-1   | first-timer | 4 of 5 | 1295-1384 | 12    | 60   | 60    | 11.8 | 4/20 | 5       | 3        | 2       | 2.0      | 6           | 20/20   | 63%     | 54      | 270          | 0     | 9%
six-optimiser-30 | skilled     | 2 of 3 | 1621-1896 | 8     | 60   | 60    | 12.1 | 1/20 | 3       | 2        | 2       | 1.3      | 6           | 1/20    | 69%     | 97      | 239          | 0     | 29%
six-optimiser-30 | first-timer | 2 of 3 | 1621-1896 | 8     | 60   | 60    | 11.6 | 2/20 | 3       | 1        | 1       | 1.8      | 6           | 3/20    | 58%     | 50      | 213          | 0     | 9%
six-careful-60   | skilled     | 3 of 4 | 1545-1856 | 4     | 40   | 60    | 15.8 | 0/20 | 4       | 4        | 4       | 0.0      | 4           | 8/20    | 65%     | 107     | 204          | 0     | 53%
six-careful-60   | first-timer | 3 of 4 | 1545-1856 | 4     | 40   | 60    | 12.9 | 1/20 | 3       | 2        | 1       | 1.3      | 5           | 4/20    | 54%     | 130     | 195          | 0     | 50%
```

On the six-round parks the night is long and quiet for a skilled player (42 to 53 percent of minutes
short of nothing, *sim*), and three rows go over 90 s without hearing it. Their hunters start far
from the walk. Their skilled nights run 12.1 to 15.8 min (*sim*), at or under the bottom of R99's 15
to 25 for a full park. The next lever to try is the hunter's home: the band could wake it nearer the
jobs on a well-built park, which is "a little harder" without smoothing the shape.

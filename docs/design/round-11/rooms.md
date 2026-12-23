# Every zone's keeper room (R234, R235, R236)

**Joined, 2026-12-22 (`home/night-rules`, R260 to R262).** This night is now `&way=map&night=one`: the rooms lie under the sunk pens of the land, their animals think with
the prowl's mind, and `&rooms=1` and the prototype's `&room=1` are gone: [`../round-13/night-rules.md`](../round-13/night-rules.md).
The numbers below are the rooms' own, on flat ground.

For: the owner, whose night this is; and whoever merges it or works on the night next. Written by the coordinating session's
rooms lane, 2026-12-22. The rulings are R234 to R236 in [`../03-rulings-from-the-owner.md`](../03-rulings-from-the-owner.md): the
session's, not the owner's, and reversible.

The owner: "my concept was that you're going to be doing a lot of sneaking around, avoiding being spotted by prowling
dinosaurs, until you can find a pen that will let you get into the keeper area (to open the town gate you need to manually make
all them signal all-clear)".

**Play it:** `/?park=compact&attack=door&way=map&rooms=1` (also `sprawling`, `exposed`; `?islandcut=thin|rich|fenced&attack=door&way=map&rooms=1`).

## In short

- The night's objectives are no longer lit boxes in the open. The town's gate wants an all-clear from every zone, wound by
  hand in a room under its pens, and the only way into a room is a hatch in a pen.
- Every park the night lays out has its zones: three or four on the test parks and islands.
- Each zone has at least two ways in that differ, and which pen is which is seen and heard from outside its fence.
- What saw you go in waits at that hatch. Winding the siren wakes the zone. So the way out is never quite the way in.
- A lost night begins again in the last room.
- Scripted players going in by each way finish all 54 nights on the three test parks at the town's gate, in 20 to 23 minutes on average (16
  on the map's night with its sensors), with 2 to 3 hurts, a man lost every third or fourth night and no death. A zone takes them two minutes.

## What a player meets

1. **The lockdown.** At the town's gate (or the airstrip's radio) the character says what holds it: "It wants the all-clear from
   every keeper room. The only way into those is through the pens." On the paper a pencil loop goes round each zone's pens,
   tagged "Keepers". Every pen has had its hatch printed in it from the start, with its keeper's gate in the fence beside it,
   as a keepers' map would. The paper never says what the night left in a pen.
2. **The pens.** Each whole pen keeps its bed under a heat lamp beside the hatch. Under it, through the bars: two raptors asleep,
   breathing; a pair with its heads down in a kill; nothing. A held pen's animals go round their fence and stop at each corner.
   An empty pen's gate hangs bent outward. A large animal that got out has left its fence down, and is somewhere about.
3. **The gate.** E takes you through; it clacks.
4. **The wheel.** E held, three seconds, a ratchet all the way. It keeps its turn if you let go. Beside a sleeper it is too
   loud: half way round there is a long sigh and a shape shifts, and the game shows C. Crouched, the wheel takes six seconds and they
   sleep on. Hurried, they are up as the lid comes off its seal, and you are down with them over your head.
5. **Below.** A ladder, a lit tunnel with one turn in it, feet overhead. The room. A hurt mends.
6. **The all-clear.** A siren, wound by hand: ten seconds with E held, its note climbing under your hands and over the
   whole zone, and at the top it holds by itself. Let go and it runs down. From a second and a half in, everything in the
   zone's pens is up and goes to stand over its hatch, and the pairs outside come to the mast one after another. The gate
   answers far off, a bolt for each one done. The zone's walk lamps come back on and its mast lights: that one is finished.
7. **Out.** Up a ladder, E: the lid lifts a hand's width, and you look all round from ground level, and listen. E again and you are
   out; S, or C, and you are down, and try another. Come up beside something that waits and it gives one warning.
8. The last all-clear opens the gate as the last sensor did.

## What the zones are

| Park | Pens | Zones | What its pens hold (own seed) |
|---|---|---|---|
| compact | 9 | 3 | 4 pens: kept, asleep, asleep, held; 3: asleep, held, out; 2: out, held |
| sprawling | 12 | 4 | 3: out, held, asleep; 2: out, feeding; 4: held, feeding, asleep, asleep; 3: feeding, held, asleep |
| exposed | 13 | 3 | 4: kept, held, feeding, asleep; 4: feeding, held, asleep, feeding; 5: asleep, asleep, out, held, asleep |
| thin | 6 | 3 | 2: out, feeding; 2: held, feeding; 2: held, out |
| rich | 7 | 3 | 2: out, feeding; 2: held, out; 3: out, held, asleep |
| fenced | 7 | 3 | 2: held, feeding; 2: feeding, held; 3: asleep, held, feeding |

A zone for every three pens or so, three at least and five at most. Pens near together go together. Where the zones would lie so far
apart that the straight way from the airstrip through them to the gate is over 1,250 m, there are fewer (exposed: three, not four).
**A park with fewer pens:** four or five make two zones, two or three make one, and the night is as much shorter; a lone pen is a zone by
itself, held, so it can be waited out or shot out. With no pen at all the night keeps its sensors.

Forty parks the scripted builders made (`node tools/rooms/zones.ts --places= --built=40 --brief`) make 128 zones of two to five pens: every one has two ways
in that differ, every gate can be walked to from the night's door, and none stands open whichever pen you try. 93 have a pen open to anyone:
more than the half the rule asks for, since many of their pens belong to an animal that is out for good (the big one, the one that broke in on
you). A tunnel is 39 m long in the median, 117 m at the ninetieth, 260 m at the longest.

Each zone has two or more ways in that differ, by rule. No more than one of its pens is open to anyone (out, or kept by something that minds
nobody) unless its animals leave no other choice, and the seed gives about half the zones one: see it before you count on it.

## What it costs a player (scripted)

The scripted first-timer, asked to go in by one way wherever a zone has it, on seeds 1 to 3 (`node tools/rooms/nights.ts`). It
reads the whole state and waits as long as it takes, so its minutes are a floor for a person's care and say nothing of what
a person sees.

| Asked to go in by | Nights ended at the gate | Minutes | Rounds fired | Hurts | Men lost |
|---|---|---|---|---|---|
| whichever costs it least | 9 of 9 | 20.2 | 10.7 | 2.3 | 0.2 |
| an empty pen | 9 of 9 | 20.7 | 11.1 | 2.4 | 0.2 |
| a sleeping one | 9 of 9 | 21.9 | 10.9 | 2.8 | 0.3 |
| a feeding one | 9 of 9 | 20.3 | 10.7 | 1.7 | 0.4 |
| a held one, waited out | 9 of 9 | 22.3 | 11.2 | 2.6 | 0.2 |
| a held one, shot or stunned first | 9 of 9 | 23.1 | 11.8 | 3.4 | 0.4 |

Three nights a park and way, the shortest 16 minutes and the longest 28. By park: compact 19.5 minutes, sprawling 23.8, exposed 20.9; nobody died.
The same player on the map's night with its sensors takes 16.4 (nine of nine). Off the test parks, by two ways, a few commits before: the islands
18 of 18 in 20 minutes, ten built parks 20 of 20 in 26, with 1.6 and 3.9 hurts.

| Went in by | Zones | To the lid | Below | Left by another hatch | Rounds and hurts in the zone |
|---|---|---|---|---|---|
| held, waited out | 51 | 75 s | 67 s | 84% | 0.8, 0.16 |
| asleep | 42 | 56 s | 53 s | 81% | 0.3, 0.10 |
| out | 35 | 40 s | 39 s | 0% | 0.5, 0.11 |
| feeding | 26 | 50 s | 76 s | 100% | 0.1, 0 |
| held, a large one stunned first | 8 | 110 s | 52 s | 75% | 4.1, 0.25 |
| held, shot first | 7 | 81 s | 57 s | 57% | 2.6, 0.14 |
| asleep, woken | 7 | 100 s | 36 s | 86% | 1.6, 0.86 |
| kept | 3 | 48 s | 60 s | 0% | 0, 0 |
| feeding, woken | 1 | 141 s | 40 s | 100% | 2, 0 |

"To the lid" counts from 60 m off the zone; the times are medians. A zone takes 128 s in all in the median, 231 s at the ninetieth and 394 s at the
longest. An empty pen is the cheapest way in, which is why about half the zones have one; a woken sleeper costs the most blood.

**Played on the real screen** (compact, build fa59e4166, the walks between zones by an autopilot that knows the way): all three zones and out by the town's
gate at 14 minutes. The first by a held pen, its pair watched through the fence until they were across the pen: at the gate 171 s, under the
lid 180, the siren wound 196 to 206, out by another hatch at 254. The other two by empty pens. No hurt in a zone; three hurts and a man lost on the
walks. An earlier play went in beside a sleeping pair: a sigh as the wheel was turned standing, crouched from there, and they slept on.

## What stays, what goes

- **Gone on this night:** the sensors' boxes, their SENSOR signs, their horns, the lamp each kept burning, their rings.
- **Stays:** the weapon stations. They are the only rounds and the rifle, and stand between the zones, where a room cannot help you; a
  hurt mends in them too. The airstrip, its radio and the lie stay as they are: the lockdown's moment is still where the zones
  are learned.
- **The big one** goes about its errands from zone to zone as it did from sensor to sensor (R219), with no change to it.

## What it takes and what it costs the picture

Measured on compact (`node tools/rooms/cost.ts compact`, the same place with and without `&rooms=1`; `node tools/rooms/zones.ts` for the laying):

| Where you stand | Draw calls, with rooms / without | Triangles, with / without |
|---|---|---|
| Outside a keeper's gate, six places | 44 to 68 / 33 to 51 | 20,500 to 32,200 / 19,700 to 28,800 |
| In a pen beside its hatch | 45 / 31 | 22,000 / 19,600 |
| In a tunnel; in the room; at the siren | 26; 42; 29 | 11,000; 11,400; 9,300 |
| Under a lid, looking out | 83 | 37,000 |

So a zone adds 3 to 25 draw calls above ground, and below ground is cheaper than the park. A tick of the rules, a view and the laying of the
night each take no longer than without rooms (0.21 ms, 0.22 ms and 2.1 s on compact, against 0.22, 0.25 and 2.5). Nobody has counted frames a second on a real graphics card: the rented machines draw in software.

Every park gets this from the same call (`layZones`, from the park's own pens), so there is nothing to make by hand for another park.

## What is not done

- **No fresh player has played it.** The scripted players know where everything is; what a person makes of the paper's loops, the bent
  gate and the lamp over a bed is not known.
- **Zones do not worsen.** 09 rule 10 has a zone's pens change while you are below, later zones held harder. Only the siren changes one now.
- **The pens' animals see all round them**, as every hunter does today; home/prowl gives the night's animals eyes that face a way.
- **The ground is as flat as it was.** A chosen world (home/world-*) shapes what lies between the zones.
- **Darts, flares, jeeps, mounts** and the men holding out (09 rules 5, 8, 9, 11, 12) are not here. home/room-art stands a dart rack in the room; nothing takes from it.
- **The bed under its lamp** should be the day's too: a thing the player sees in every pen by day, or it is a lamp the night put there.
- **The town's gate says nothing of how many are left**; the paper and the bolts on each machine's little gate do.
- A pen's rocks and pond are drawn with no body, so a hatch or a bed can stand in one.
- A hatch's wheel turns from behind its block too, where you cannot see it and the hand is over bare concrete (`hatchAt` asks only how near you are).

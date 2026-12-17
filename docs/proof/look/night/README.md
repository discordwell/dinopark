# The stranger's two parks, played again (round five)

The same two parks as round four (seed 1: careful at $362M, thrill at $921M), from the IPO card with real keys through `tools/look/walk.ts --blind`, which prints only the frame, the clock and the sounds heard. Build: lane/look from d01e6aa on, with gameplay's f660de2 (WAKE hold and red, the killer in the hit's `by`, the knocked map, `heldOnce`, the circle at 1.5 s, the body where you stand). Game time is counted from the bell.

**Where I used the rules' positions** (`.audit/where.ts`), itself the finding: in both parks the first relay on the route (relay 0) is a box standing among a viewing platform's pillars. I walked past it twice in the careful park and once in the thrill park, and found it only from its position. Asked of gameplay (18:20Z): put relays on empty cells.

## Counts beside round four's

| | careful, round four | careful, round five | thrill, round four | thrill, round five |
|---|---|---|---|---|
| game time played | 4.4 min | 8.7 min | 2.3 min | 3.8 min |
| catches in the opening | 0 | 2 | 2 | 1 |
| deaths in the night | 2 | 1 | 0 | 0 |
| first relay on, alive | none (died twice holding relay 4) | relay 0 at 2:40 | relay 3 at 2:15 | relay 0 at 2:44 |
| first rifle | none | 8:39, with 4 members | none | 3:46, with 2 members |
| the plan on the map | rings | a route: relay 0, then station 314, then the strongpoint | rings | a route: relay 0, then station 249, then the strongpoint |
| the rules' positions needed | twice | twice (relay 0's box) | once | once (relay 0's box) |

## What happened

- **The careful park.** Two catches in the tunnel (W for 7 s then E: too late; W 5.5 s then E: not yet out and turned), then W 6.4 s and E. The map at 0:52 with the route on it (`r5/route-careful-at-pickup.png`). Relay 0 held 45 s at 2:40: nothing woke, and the horn (`relay.on`, the loudest sound of the night) came from the box. Then lost toward the station: the iso map draws north at 27° and east at −27°, so a right angle in the world is about 54° on the paper. **Death 1** at about 5:13: three raptors stood warned in plain view between me and the staffed station's lit panes from about 33 s; hiss at 34 s, call at 37 s, chitter at 39 s, death at 40 s. The beat turned to the raptor, then the red, then the restart at the command center's door (the save was at the door, so the relay was off again). Relay 0 again at 6:50, round the closed command center that stands on the lit walk (`r5/closed-center-careful.png`), and the first rifle at 8:39 (`r5/station-careful-26m.png`, `r5/station-careful-rifle-in-hand.png`).
- **The thrill park.** One catch, then the map with its route (`r5/route-thrill-at-pickup.png`). I first walked about 90° wrong, again from the map's skew. Through the dark station 314 (it saved, with the door's sound). Relay 0 under a platform with compies feeding, on at 2:44; the first rifle at 3:46 (`r5/station-thrill-15m.png`). No deaths.

## Step 6: the big one's death and a staffed station

- `r5/headline-1-strike.png` to `r5/headline-4-beat-thrown-back.png`: the tyrannosaurus' last second (staged from the thrill park, striking 22 m ahead, members removed). The beat throws the eye back and shows it whole, jaws open, then the red. Heard: `player.die`, then `rifle.reload` (the player wakes armed).
- `r5/station-careful-26m.png`, `r5/station-thrill-15m.png`: the lit panes read from 26 m and 15 m. **Not seen:** the figure in the station and the rifle rack. Inside (`r5/station-careful-inside.png`) is dark grey shapes; the rifle is in your hands when you come out (`r5/station-careful-rifle-in-hand.png`) with nothing in the frame that gave it.

## Step 4: the dark between landmarks

Frames every 10 s from the door to relay 0, straight across country, in `../walk/careful/` (00s to 50s) and `../walk/thrill/` (00s to 56s). With no power: the relay's stacked red grows from a pair of dots at 10 s to a larger pair at 40 s, in steps; its cable on the ground leads the last 20 m; the box reads from 5 m. On a walk the cat's eyes (`r5/cats-eyes.png`) give two rows of pale dots out to 32 m. Off the walk the ground is black, and nothing says how far.

## Step 8: the way in at night

`../arrival/`: from the hall's south-west corner the fallen gate, the forecourt and the wrecks are dark shapes past the wall; nothing out there is lit (`src/game/scene/arrival.test.ts`: none of the pieces carries a light), so nothing can be taken for the way out.

# The stranger's two parks, played again (round four)

The first stranger's night ([docs/play/first-night](../../../play/first-night/README.md) on lane/proof2) was "frightening for one minute and then dark and confusing for forty-five". This replays the same two parks (seed 1, states from `.audit/states3.ts` on lane/proof2: careful at $362M, thrill at $921M) from the IPO card with real keys, with `tools/look/walk.ts --blind`. That mode prints only the frame, the clock and the sounds heard. Each stretch was decided from the last frame and the sounds.

Build: lane/look at 46f431d. Gameplay's 16:15Z work (WAKE hold, map `knocked` and `heldOnce`, circle at 1.5 s, the body at 3.5 m) is not in this build because it was not yet committed.

**Short of the brief:** each park was played for minutes, not thirty: about 4.4 game minutes in the careful park and 2.3 in the thrill park, neither to an ending. Twice I steered by the rules' positions between frames (`.audit/where.ts`), noted where it happened. I misjudged left and right on the mouse twice, which a person with a mouse would not.

## Counts

| | careful ($362M) | thrill ($921M) |
|---|---|---|
| game time played | 4.4 min | 2.3 min |
| deaths in the night | 2 | 0 |
| catches in the opening | 0 | 2 |
| deaths seen coming | 2 of 2 heard (hiss, then call, then chitter); 1 seen at the frame's edge 1 s before; 1 seen 1.5 s before after turning toward the sound | both catches: the raptor was in the frame |
| first rifle | none: the only staffed station waits on relay 0, 261 m away | none: the members' station waits on relay 0 |
| first member | none | none |
| first relay | none: died twice holding relay 4 | 2:15 after the bell (relay 3, 45 s hold) |
| knew where I was going | yes to the strongpoint's sweep and the stacked red of dead relays; no for why the station gave nothing | yes, the same; the empty station's dark read as empty |

## The careful park

- `c0-the-bite.jpg` (R82, step 4): as the door beat turns you out, the animal that tore the dome lunges at something smaller. Here the velociraptor (the careful park's headline) goes for a compy drawn at `SET.smallScale` 2.5. At this size the compy reads as "a smaller one", not as a compy. In the thrill park the pair is the tyrannosaurus over a gallimimus.
- `c1-out-of-the-tunnel.jpg`: out of the door, the strongpoint's white sweep is ahead and the fence breathes red along the horizon. The map prompt appears only once the map is within reach, about 3 m away.
- `c2-map-at-pickup.jpg`: the man's plan in blue ink, with a double ring round the strongpoint. The single ring on the station was wrong: that station waits on relay 0's power, so it is dark and empty. Fixed in cac160d: the ring and the lit panes now read the same fact (`stationStaffed`), with a regression test.
- `c3-the-circle.jpg`: the circle needs about 4 s of M (gameplay's 1.5 s is not merged). The arrow now reads as a notched head. After the map is put away the view is level, not at the sky.
- `c4`, `c6`: the sweep held ahead across 46 s of walking. Passing station 314 played `door.open` then `station.save`.
- `c5-a-closed-command-center.jpg`: a closed command center (R39) is lit like the one you left, so it read as "back at the start".
- `c7-the-relay.jpg`: the relay box and its breaker under the platform, with the prompt "HOLD E". "HOLD M FOR THE MAP" came back here although the map had been held. The rules do not yet say it was held (`heldOnce`).
- **Death 1** (`c8-death-1.jpg`), 10 s into the 45 s hold at relay 4. In the five seconds before: the box filled the frame and the hold bar was a thin line at 18%. 8 s before, `animal.hiss` ×3; 4 s before, `animal.call` ×3; then nothing until `pack.chitter` ×3 half a second before `player.die`. On screen, a grey shape at the right edge 2 s before, then a raptor with red eyes at the right edge 1 s before. The beat turned to the raptor as it landed, held, then the red over the restart at station 314.
- **Death 2** (`c9-death-2.jpg`), the same relay after a 70 s walk back (I overshot it twice in the dark). Hiss ×2 to ×3 at 2 to 3 s, call ×3 at 5 s. The three raptors were 32 m away behind the platform's pillars. I turned toward them using the rules' positions; a person would use the sound's direction. A grey shape at 3 s, red eyes at 4 s, chitter ×3 and death at 4.5 s.

## The thrill park

- `t1-caught-at-the-door.jpg`: the second try in the tunnel. I reached the door, the door beat turned me to face the tunnel with the raptor in it, and I held W instead of E. The red beat played over the restart. On the third try I sprinted 6.4 s, pressed E and shut it.
- `t2-the-bite-and-the-map.jpg`: at the map, the headline's head fills the upper right (R82's bite). The plan shows the double ring and a note, with no station ring, which is correct now.
- `t3-four-ways.jpg`: a four-way turn. The sweep is at the left edge of one view, a lit beacon in the second, the STAFF door in the third, nothing in the fourth.
- `t4-an-empty-station.jpg`: a dark, empty station. Walking through it saved with the door's sound. Beyond it the sweep, with a dead relay's stacked red beside it.
- `t5-the-relay-on.jpg`: relay 3 after the 45 s hold (heard `relay.on`). The box shows its live form, and a walk lamp is a white point.

## Where it is still dark and confusing, and why

1. **A relay is a 45 s hold that wakes the raptors, and they come from where you cannot see.** In the careful park that is two deaths in a row at the first relay, with no rifle possible first. The ears said it three times; the frame said it only at the edge. This is gameplay's to weigh (asked).
2. **"HOLD E" with the box behind you** (thrill, under relay 3's platform): the prompt shows with nothing in the frame to hold. This is gameplay's reach test (asked).
3. **Between landmarks the ground is black for a minute or two.** At walking pace, 100 to 200 m of featureless ground lies between the dome, a station and a relay. The marks hold direction, but nothing says how far.
4. **A closed command center looks like the one you left.** It reads as "I walked in a circle" (the stranger's F10).
5. Gameplay's committed work will fix three of the stranger's lines that stand here: the map hint (`heldOnce`), the circle's delay (1.5 s), and the body below the frame (3.5 m).

Fixed from this play: the map's plan ringed an unpowered station (cac160d, regression test). The closed command center now faces the doorway its walls leave open (46f431d).

## Step 2, the turn

`turn-at-the-door.jpg` is an eight-frame turn at the careful park's door, beside Astra's `docs/art/looks/brochure/night/turn-after.png`. Whether a person can name each kind of light:

- **Fence (red dashes):** yes.
- **Dead relay (stacked red, upper blinking):** yes, once seen beside a relay.
- **Strongpoint (white sweep):** yes, from the whole park.
- **Command dome (split red arch):** yes.
- **Walk lamp (one white point):** only after a relay is on; none are lit at the door.
- **Staffed station (white panes):** not met in either park, because no station is staffed until relay 0.
- **Live relay (white crossbar):** seen at the box.
- **Visitor center wings:** not in view.

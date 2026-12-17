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

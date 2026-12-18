# The second stranger's two parks, played again (round eight)

The same seed-2 parks (`s2-thrill-ipo.json`, `s2-careful-ipo.json`), from the IPO card with real keys through `tools/look/walk.ts --blind`, map and frame only. Build: lane/look 1bd401f, then 20c5fbd from the thrill park's return to its first relay on (the rim fix below). The clock is the breach's (tick / 30). Frames are in `r8/`.

## Counts beside round seven's

| | careful r7 | careful r8 | thrill r7 | thrill r8 |
|---|---|---|---|---|
| catches in the opening | 0 | 0 | 0 | 0 |
| first relay on, alive | relay 0 at 1:57 | the lead relay at about 0:58, 34 m from the map, under 10 s of E | relay 0 at 2:12 | the lead relay at about 0:50, 8 m from the map, under 10 s of E |
| deaths on the way | 1 | 0 | 0 | 1, at about 1:55: hisses, then dead 5 s later, after I left the line to pass a stegosaurus (my script walked on through the hisses) |
| first rifle | 4:05, 4 members | 2:02, 4 members | 2:44, 3 members | 2:55, 3 members |
| the strongpoint's door | 5:53 | 4:56, the step saves. Three members died in a fight where I ran off the line through the claws (2:20) | 7:59 | 7:51, about 7 m short of the step (the save comes within about 3 m); one white lamp and five red on the door |
| needs a stranger lacks | 4 | 2 episodes, 5 prints and a collider listing (below) | 5 | 2 episodes, 12 prints (below) |

## Where I used what a stranger does not have

Thrill:
1. At 4:11 I printed the route and the positions (`.audit/route.ts`, `.audit/where.ts`). I had walked from the station back to the relay I had already woken, because the circle's rim drew a woken relay as the same solid blot as one still to wake. Fixed (20c5fbd, `rimStops`, regression test). The print also showed that leg two goes north and east round the packs.
2. From 5:49 to the door I printed my bearing to the strongpoint and its step eleven times. A glass tunnel lay across the way with no way through that I could see, the field south of it was black (`r8/14-thrill-black-field-south-of-the-tunnel.png`), and I turned the wrong way twice on my own (my slips, not the frame's).

Careful:
1. At 4:02 I printed the strongpoint's door step: I had run into the visitor centre through its door gap and could not get out. From inside, the building is not drawn, so the frame showed an open paved walk to the strongpoint's lit door that I could not walk down (`r8/17-careful-inside-the-visitor-centre.png`).
2. I listed the colliders round me to learn why, and walked out by the walls I found (four more prints of the step).

## What a stranger meets from the map to the strongpoint's door

1. The map lies at the door. Raised, its circle opens on you: the red dot with its needle, the blot of the first relay a few metres off, the line on to the station's ring and the double ring (`r8/05-thrill-map-at-pickup.png`).
2. Turn until the needle lies on the blot (`r8/06-thrill-map-needle-on-the-blot.png`). In both parks the relay is the stacked red pair straight ahead.
3. HOLD E at the box (`r8/07-thrill-relay-hold-e.png`). The lead relay wakes in under 10 s; its lamp goes white, and on the map the blot gives way to a navy tick.
4. The line to the station's ring: a white pair stands over the dark ahead (`r8/08-thrill-walk-stegosaurus-hands-up.png`). The hands come up when an animal is near, and go down when nothing is.
5. Walking into the station gives the rifle, the flare and the members, with the save (`r8/10-thrill-station-armed.png`).
6. The line to the double ring bends round claw marks where the packs lie. Leaving it cost me three members in the careful park (`r8/11-careful-animal-warning-members-lost.png`).
7. The pens on the way are their exhibits now: rocks, conifers, palms and a rock arch where the plain floor was (`r8/09-thrill-pen-diplodocus-exhibit.png`, `r8/pens-before-left-after-right.png`).
8. Between landmarks the field is still black but for red dashes (step 3, below).
9. The strongpoint shows its ring of red deck lamps from about 80 m, and its door's ^H^, bar and row of relay lamps from about 40 m (`r8/12-thrill-strongpoint-door.png`, `r8/13-careful-strongpoint-door.png`).
10. At the careful door the step saves within about 3 m of the doors. At the thrill door I stopped about 7 m short, where the bar and lamps already fill the frame, and heard neither the save nor the clunk.

## Step 3: the black field, counted

`node tools/look/route-frames.ts <state> <out>`, a frame every 20 m along the map's line, over `r8-t4` (thrill) and `r8-c2` (careful), counting frames with under 40 lit pixels and under 2000 shape pixels that are not red. Before is 5b9d639 (round eight before the exhibits); after is 1bd401f.

| | before | after |
|---|---|---|
| thrill, by the count | 8 of 44 | 7 of 44 |
| careful, by the count | 0 of 24 | 0 of 24 |
| careful, by eye (frames 002 to 005, the first leg west) | 4 near black | 4 near black |

The exhibits light one thrill frame. Cat's eyes on pen fences gave nothing: every pen in both seed-2 parks is loose by the breach, so no fence stands. A skyline that stays black against the mist needs the stock's fog (asked of art, 03:45Z). Not done.

## Still wrong

- The navy tick on a woken relay is shaped like an arrow and reads as a second needle beside the red one (`r8/15-thrill-done-tick-reads-as-a-second-needle.png`, `r8/16-thrill-back-at-the-woken-relay.png`). After the play a woken relay's blot became a hollow ring (`r8/19-woken-relay-hollow.png`), so solid means still to wake; a hollow relay ring is now close to a station's ring, and the tick still looks like an arrow.
- In the careful park the lead relay's enlarged mark floated a few metres beside the relay's post, not on it.
- Buildings you can walk into are not drawn from inside, so a stranger inside one sees a way out that is not there. The gameplay lane says the walk-in was never meant: lane/gameplay d651b88 shuts the visitor centre at night with no door gap (not on main yet). The night must then show it as a shut building with no doorway.
- The thrill walk south of the glass tunnel made about 2 m/s with the run key held. That is the rules: meadow ground walks at 0.7 of the paving's pace, and the sprint is spent after 6 s.

## The night's light (R102), hooked up

Astra's packet "Night light R102" (docs/art/looks/brochure.md), wired after main's 4ba0ceb. Before is b672ff6 (main merged, nothing hooked up). After is c4f07ee.

- The print rounds each level to the nearest step; the second full-frame Bayer threshold is gone.
- The held map paints on a 192 x 122 sheet with smoothing off and a nearest filter. The thin route still reads at the held pose (`r8/20-map-sheet-before-left-after-right.png`).
- The flare in your hand is a light at its tip, kept ahead of every other light but the brief ones, in a throw only until it leaves the hand. The opening's room and tunnel are `interior` for the stock.
- A lit stand-in outside keeps its own colour soured green; the copier's grey only inside. The fog fades the surface, the glow and the edge come next, and the moving horizon comes in over the fog's last metres.
- The hand-lamp mark sits on the unpowered station's own torch light (turned with the station, walked by its 5 s clip) and fades in over 11 to 22 m.
- Battery-lit banners on dead posts wherever the walk runs more than 16 m from a pool at the night's start (every relay off), one within 8 m of each turn, junction and tunnel mouth, each torch dipping for 0.12 s every 5 s. 107 posts in the thrill park, 43 in the careful one; no point of either walk is left more than 8 m along it from a pool (`node .audit/banner-gaps.ts`).

### The judge's five outdoor places, beside Astra's photographs

Neither seed-2 park has a live electric fence (every pen is loose by the breach), so "wire" became a broken pen gate. I set no eye at an ice-cream stall (the kiosks come from the day's walk life, laid in the renderer, which my eye list does not see), so "ices" became a turn of the walk. Eyes over the careful park's `r8-c2` (`.audit/r8/five.sh`). Near-black is Astra's measure (bytes under 35 of the 3 x 3 mean at 320 x 180); on her own PNGs it gives her numbers exactly. Frames: `r8/21-five-places-before-after-astra.png` (each row: before, after, her photograph).

| place | game before | game after | Astra after |
|---|---:|---:|---:|
| gate | 79.7% | 79.7% | 66.9% |
| between pools | 84.8% | 85.5% | 65.7% |
| outside | 79.7% | 78.9% | 72.1% |
| wire (a broken gate here) | 71.2% | 71.6% | 60.2% |
| a turn (for ices) | 87.8% | 88.0% | 65.9% |

Where the game falls short of the photographs, plainly:
- The banners stand and read as posts with a banner, but their torch pools (3.5 m reach from 3 m up) light under 2 m of ground and do not show from the next post. Between pools stays as black as before.
- The hands are down when nothing is near (step 5), so the held flare's red pool is absent from every one of these frames. Astra's wire, between and turn photographs all carry it.
- The photographs' paving, palms and dropped belongings read under a lit lantern; in the game the walk lamps are dead at the night's start, so the paving reads only in the eye's own pool. The day's dropped belongings are laid (walkNight.ts) but none lay inside these five frames.
- The banner survey counts gates and stations as pools, not the walk's ice-cream kiosks (they are laid in the renderer, after the survey), so a stall may get a banner beside it.
- The gate is the best match: numbered piers, open leaves and the exhibit sign read in both.

# The second stranger's two parks, played again (round seven)

The same seed-2 parks as round six (`s2-thrill-ipo.json`, `s2-careful-ipo.json`), from the IPO card with real keys through `tools/look/walk.ts --blind`, map and frame only. Build: lane/look 847d1db (round seven steps 1 to 5, carrying main 9fb1768). The clock is the breach's (tick / 30). Frames are in `r7/`.

## Counts beside round six's

| | careful r6 | careful r7 | thrill r6 | thrill r7 |
|---|---|---|---|---|
| catches in the opening | 0 | 0 | 2 | 0 |
| first relay on, alive | relay 0 at 2:52 | relay 0 at 1:57 | relay 1 at 2:23 | relay 0 at 2:12 (the level moved the first relay since round six) |
| deaths on the way | 1 | 1, at 3:14: I left the map's line and walked straight at the station's white pair, into a pack 25 m short of it (`r7/careful-death-1.png`) | 0 | 0 |
| first rifle | none | 4:05 at station 14,10, 4 members | 3:25 | 2:44 at the security station, 3 members |
| the strongpoint's door | not reached | 5:53, the door's step saves; E there is heard as `door.barred`. Two members died in fights on the line, one came in with me | 6:04 | 7:59, no deaths: the line goes north and east round the packs, about twice the straight way |
| the rules' positions needed | once | 4 times (below) | none to steer by | 5 times (below) |

## Where I used what a stranger does not have

Thrill:
1. At the map's pickup I printed the route and the rules' positions (`.audit/route.ts`, `.audit/where.ts`) before turning. I turned by the wedge, but I had seen the bearing.
2. After 41 s at walking pace the map's dot sat on the relay's blot, while the frame showed only a stacked red pair far ahead. I printed the distance: 42 m. The pair was the relay. The zoomed paper puts 40 m inside the dot's own width.
3. The dot seemed not to move for 5 s of running. I printed the position: 21 m in 5 s. Same cause as 2.
4. Near the double ring I printed the strongpoint's bearing by habit: 81 m.
5. At the ring I walked into a viewing platform's stair block (the view went inside it, `r7/thrill-inside-the-platform-stairs.png`), lost the way, and printed the strongpoint's bearing: 35 m.

Careful:
1. The station's white pair went out of sight behind a pen's fence at about 80 m. I printed the station's bearing: 75 m straight ahead.
2. A route print showed me leg two's corners.
3. At the double ring the night was black but for the strongpoint's far sweep. I printed the strongpoint's bearing: 83 m.
4. I reached its back wall in the dark (`r7/careful-strongpoint-back-wall-dark.png`), with no lamp or door on that side, and printed the door's side from the level: east.

My own slips, which a stranger could make too: I read the wedge backward once (the red dot is at the apex, and the wedge opens the way you face). I also turned 170 degrees the wrong way from the station. And `walk.ts` lost any turn that carried the mouse past the page's edge (more than about 70 degrees from the centre), so rounds five to seven turned less than I asked on big turns. That is fixed in 6b9f4c5. The counts above include the time those cost.

## What a stranger meets from the map to the strongpoint's door

1. The map lies in the lamp's pool at the door. Raised, it is the isometric park with one blue line: a red-ringed dot and its wedge where you stand, a solid blot (the relay), a ring (the station) and a double ring (the door) (`r7/thrill-map-at-pickup.png`, `r7/careful-map-at-pickup.png`).
2. The notes are thin and faint under the line. The line and its blot are the strongest things on the paper.
3. Toward the blot, a stacked red pair stands over the dark from about 120 m. It is the plainest light ahead in both parks (`r7/thrill-relay0-red-pair-far.png`).
4. The relay stands under a viewing platform with a red beacon on top (`r7/thrill-relay0-under-the-platform.png`). In the careful park a cable runs along the ground from the station to the relay's box (`r7/careful-relay0-cable-and-pair.png`).
5. Hold E for 45 s. In both parks no hunter answers, though compies feed at the thrill relay and are heard eating.
6. The relay wakes, and the lamps along the walk to its station come on (`r7/careful-lamps-lit-along-the-walk.png`). The station shows as a white pair, larger than the other marks, until you reach it (`r7/thrill-station-white-pair.png`).
7. The station's panes and SECURITY sign are lit, and E is "come with me". The rifle, the flare and the members follow (`r7/thrill-station-security.png`, `r7/careful-station-panes.png`).
8. The line to the double ring bends round the packs. Following it, both parks arrive. Leaving it cost me the careful death.
9. The strongpoint itself is dark until about 30 m away, and its lamps and bar face only its doorway. Coming at it from another side, you see only a black wall.
10. At the door, the step saves and E is heard barred.

## Still wrong

- The relay's box and the viewing platform's legs and stairs are not solid, so you walk into them (`r7/thrill-inside-the-relay-box.png`). That is the level's colliders. I asked gameplay (asks/gameplay.md, (6)).
- The map's zoom makes the last 40 m look as if you are already there.
- The strongpoint's door cannot be found from behind in the dark. The far sweep gives a direction but not the door.
- Thrill: the line round the packs is long (7:59 to the door, against 6:04 in round six on the old level). It says why only by the hisses you do not hear.
- A dead station's lamp blinking on a dead click, and the station's mark pulsing on the map, wait for gameplay's `stationDead` event. A barred door already pulses its relays on the map and is heard.

# The second stranger's two parks, played (round six)

The second stranger's parks (seed 2: `s2-careful-ipo.json` and `s2-thrill-ipo.json`, copied from lane/proof's `dist/careful2.json` and `dist/thrill2.json`), from the IPO card with real keys through `tools/look/walk.ts --blind`. Build: lane/look from b250c44 to 4eba3c0, carrying gameplay dbb678e and then 9b2af24. The clock is the breach's (tick / 30). These are not round five's parks, so the counts sit beside round five's only for their shape.

## The held map: the wedge on the isometric paper

The arrow's fault was not a sign. The paper is the builder's isometric picture, where north is drawn at a paper bearing of 63 degrees and east at 117, so a right angle in the world is about 54 degrees on the paper, and the old arrow was drawn as if the paper were square. The mark is now a dot and a see-through wedge that the paper's own projection puts on the paper (`paperHeading`; `src/game/fp/mapFace.test.ts` walks the rules at north, east, south, west and north-east and checks the wedge against the walk and against the paper's drawn site edges). For one build the paper was north up (builder 21b3102). The coordinator's 21:48Z line, with the owner's words ("a zoomed out isometric view of your park"), sent it back to the isometric paper (bd0cd14). `northUp` stays as an unused option.

Each heading error below is the gap between the way I faced after turning until the wedge lay on the plan's first mark by eye, and the true bearing to that relay:

| | careful (relay 0, 128 m) | thrill (relay 1, 58 m) |
|---|---|---|
| north-up paper, first wedge (edges projected one by one) | 16 degrees | 0 degrees |
| north-up paper, symmetric wedge | 6 degrees; walked past the box 10 m to its left, unseen | 0 degrees; walked into the box |
| isometric paper, symmetric wedge | 1 degree; walked 122 m and stood 6 m from the box with it in sight (`r6/iso-careful-relay0-reached.png`) | 2 degrees, after starting 40 degrees off and correcting by eye twice (`r6/iso-thrill-turned-40-off.png`, `r6/iso-thrill-10-off.png`); 3 m from the box |

The isometric paper is not worse by this measure. In the careful park the first turn's size was my own guess, and I made it after reading the relay's bearing that round. The 1 degree is how well the wedge lined up with the mark by eye.

## Counts beside round five's

| | careful r5 (seed 1) | careful r6 (seed 2) | thrill r5 (seed 1) | thrill r6 (seed 2) |
|---|---|---|---|---|
| catches in the opening | 2 | 0 | 1 | 2 |
| first relay on, alive | relay 0 at 2:40 | relay 0 at 2:52 | relay 0 at 2:44 | relay 1 at 2:23 |
| deaths on the way | 1 | 1 (the headline, at 5:06, between the spare command center and station 314's panes) plus 1 I chose (R87's third play at relay 1, crouching into the dilophosaurus pack that feeds on its box) | 0 | 0 |
| first rifle | 8:39 | none: a pack lay between me and station 314's lit panes, and the restart put me back in the command center's invisible band | 3:46 | 3:25 at station 249, with 3 members |
| the strongpoint's door | not reached | not reached | not reached | 6:04, no deaths: its bar and lamps read from 3 m (`r6/thrill-strongpoint-door-bar-lamps.png`), and trying it is heard (`ui.refuse` for now) |
| the rules' positions needed | twice | once, to walk out of the spare command center's band | once | none to steer by. I printed the strongpoint's bearing once by mistake before reading the map, then went by the map and the frames |

## What a stranger meets from the map to the strongpoint's door

1. The map lies in the lit pool at the door. Picked up, it is the park as built, a diamond, with the man's blue route on it: a blot, a line to a ring, and a line to a double ring.
2. Held, a red dot and a red wedge mark where you stand and the way you face. Turn the mouse and the wedge turns on the paper.
3. A mark of the route that is outside the zoom shows on the circle's rim in its direction. Turn until the wedge covers it.
4. Walking that way, the relay's stacked red marks rise ahead. Its box reads from about 5 m (thrill), or stands among a viewing platform's pillars (careful relay 0).
5. Hold E for 45 s. In both parks the first relay has no hunter in earshot, the horn sounds once and nothing comes.
6. The map again: the line from the relay to the station's ring. The staffed station's two white panes show from about 50 m. A station waiting for power shows a hand-lamp behind its shutters.
7. Walk in. The member's call, the refill, the rifle, the members fall in, and the room keeps its light and the empty hook while you are inside.
8. The line on to the double ring. A white lamp in the sky leads you on, and the strongpoint's lit H shows from 12 m.
9. The door is barred, with a row of lamps, one for each relay the way out needs, red until that relay is on. Pressing E there is heard as a clunk. Its step saves.
10. What is still wrong: a spare command center's walls stand 4 m outside the dome you can see, a dead dark band. Packs lie on the straight line the map draws. The red pair of a relay among pillars is easy to walk past.

## Astra's doors and what the day left, in the night

- Pen gates use variant `100 + pen number`, with no broken bay across the open gate (`firstPersonView.test.ts`).
- The strongpoint shows a lamp for each relay the level names for the door (gameplay's `doorRelays`), white once on, with the bar and the clip `open` when every one of them is on. It faces its doorway.
- A station waiting for power uses `unpowered`, a staffed one the variant of its waiting member, and the room after the pickup `6 + index` while you are inside.
- A spare command center is `closed`, and `open` while you are at its door or inside it.
- The day's belongings (`prop.left`) lie along the walk, laid by Astra's `leftPieces` from `SceneryView.walk`, clear of fixtures (`src/game/scene/left.ts`).
- Not done: the torn rail (`fence.light` variant 2), the heliconia along walks, and the cable to an unpowered station's relay.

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

### Frame time

`.audit/r8/worst.sh`: `node tools/look/frames.ts --time 10` (ten draws with a one-pixel read back after each), before and after alternated twice, on this machine's SwiftShader with other lanes at work. Milliseconds per frame, round 1 / round 2:

| view | before | after |
|---|---|---|
| r8-t2 (the most triangles: 54,621, 44 calls) | 318 / 290 | 307 / 400 |
| wire, the broken gate (the slowest before) | 415 / 271 | 461 / 228 |
| a turn | 302 / 194 | 235 / 252 |

Calls and triangles are the same but for the banner posts (one to two more calls, 310 to 620 more triangles where posts stand). The spread between rounds (up to 190 ms on one view) is larger than any difference between before and after, so I read no change.

The map sheet at the held pose: `r8/20-map-sheet-before-left-after-right.png`. The route, rings and claws still read on the coarser sheet. The needle inside the circle is harder to make out than before.


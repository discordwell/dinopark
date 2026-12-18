# Breach, stranger A (proof round 7)

Two prebuilt parks played cold from `/test/` on 2026-12-18, 20 game minutes each, knowing only the test page.

1. **Not yet a good survival horror shooter.** In 40 game minutes I reached no ending, never learned what opens the strongpoint door, and carried the rifle without needing it.
2. **Survival: I was never short of anything.** A death cost a minute's walk back from the door. The detail counter never moved (5/6 in one park, 3/6 in the other), and nothing ran low.
3. **Horror: 5 A marks in 40 minutes.** All five came from sound or from a mark in the distance. I saw a killer once, a raptor already in the air, a moment before I died.
4. **Shooter: one shot in two parks**, at fence lamps I took for eyes. The rifle came at minute 15 in compact and minute 19 in exposed, and nothing came at me after that.
5. **Bored (B) and lost (L), as shares of each night:** compact B 17 percent, L 46 percent; exposed B 10 percent, L 29 percent.
6. **Three best moments:** the T. rex biting a raptor over the map at my feet (`exposed-095.jpg`); a raptor leaping out of the dark at my face (`exposed-114.jpg`); the relay lever swinging up with a loud `relay.on` after a long hold (`exposed-143.jpg`).
7. **Three worst moments:** six red lamps on the strongpoint door that never changed (`compact-061.jpg`, `exposed-146.jpg`); death with no screen, no word and no detail member, just the door plaza again (`compact-034.jpg`); holding E at a relay while nothing on screen moved (`exposed-137.jpg`).
8. **Change 1:** when the map comes up, say the night's goal once in words, and turn one door lamp green for each relay switched on. **Change 2:** while E is held at a relay, fill a bar and make the relay loud, so the 30 seconds play as a standoff and not as a fault.
9. **Change 3:** when an animal would kill you, have a detail member appear, take the hit, cross out their portrait and say so, so that each death costs something. **Change 4:** after you have the rifle, send raptors at you across open ground where you can see them coming and have to shoot them.
10. **Change 5:** light the walk: lit paths and landmarks you can steer by, and red diamonds drawn as relays (a lightning mark), so they are not read as animals, people or goals.

My instrument has a caveat. Each move went to a browser on a worker over ssh and cost 2 to 5 game seconds, so every stretch here runs longer than a person at the keys would take. Both deaths in exposed came after hisses I heard only when a batch of moves had finished. A person would have had 7 seconds to react.

Findings, in the order I met them:

1. The "from the cut" link opened paused at game clock 7.7 with one detail portrait already crossed out. By my first look after clicking (22.8) the claw had come and gone, so I never saw the claw.
2. "THE TUNNEL IS AHEAD" while the tunnel was behind me; the prompt then said left and right as I overshot the turn.
3. My first "HOLD E TO SHUT THE DOOR" put me back in the dome under the EXIT sign with no word. I believe the raptor caught me.
4. The map is a bright postcard with blue ink. I read the filled blob as my position, the rings as places to go and the triple ring as the goal. I never learned what the blob meant. I read the red wedge backwards twice.
5. Red diamonds in the sky: I took them for goals, then for animals (one rode on the T. rex's back), then for people (one stood over the guard). In exposed one turned out to mark a relay and went white once the relay was on.
6. Small blue rings and scribbles appeared on the map as I walked. I never learned what they marked; one sat by a broken fence.
7. The raptor pack kills in the meadow 7 seconds after its first hiss, with the same sounds in the same order every time. No death screen. You restart at the door with the map, and the clock runs on.
8. The big animal's feeding sound plays every 3 seconds at full volume for minutes, and the animal never comes at you.
9. The strongpoint (a building with a big H) has a barred door with six numbered red lamps. E there does nothing. The lamps stayed red after a relay came on.
10. "E: COME WITH ME" recruits a guard with a rifle, who stays at your shoulder.
11. Walking into a SECURITY building's door hands you a rifle and a lit flare, with no word on screen. The flare lights everything red from then on.
12. A relay's "HOLD E" vanishes as you press. Nothing shows while you hold. `relay.on` comes about 30 seconds later.
13. The white "eyes" in the dark are a station's two lit windows.
14. One regulation board stands by a path: "Regulations require a security station located within 500m of all public areas."

## Park 1: compact, from the cut

Played 2026-12-18 from `/test/`, link `park=compact&attack=1`, on a worker at 12 to 15 frames a second
(`op=fps`). Times are the game clock (`op=clock`, seconds). Each remote op costs 2 to 5 game seconds,
so every stretch below is longer than a person at the keys would take; the stretches that are long
because nothing told me what to do are marked L.

| clock | what happened | frame |
|---|---|---|
| 7.7 | Opens paused on a guard waving at a BREACH screen; detail already 5/6 | `compact-002.jpg` |
| 22.8 | First look after the click: the claw had come and gone. "THE TUNNEL IS AHEAD" while I faced the consoles | `compact-003.jpg` |
| 23-87 | L: turning to find the tunnel; the prompt said ahead, left, right as I overshot | |
| 121 | "HOLD E TO SHUT THE DOOR"; held E; found myself back in the dome under the EXIT sign, no word why | `compact-010.jpg` |
| 172 | Second run; the prompt came while I faced the meadow; E shut the door | `compact-011.jpg` |
| 188 | A striped big animal eating at my feet, the map on the paving | `compact-013.jpg` |
| 207 | Map in my hands: a postcard of the park with a blue ink line, a ringed circle and a triple ring | `compact-014.jpg` |
| 246-437 | Followed a red diamond in the sky off the ink line, under a viewing deck with a gore pile; L stuck between pillars | `compact-023.jpg` |
| 437-480 | Two red diamonds, a white searchlight; ran across a dark meadow | `compact-032.jpg` |
| 480 | Death: hiss, call and chitter from the right, then `player.die`. Never saw it. No screen; back at the door plaza | `compact-034.jpg` |
| 486-844 | Steered by the map's red wedge along the ink; passed the middle ring with nothing happening | `compact-045.jpg` |
| 844-864 | A building with a big H, its door barred, six red lamps numbered 1-6. E did nothing | `compact-059.jpg`, `compact-061.jpg` |
| 895-1015 | L: turned back; white eyes standing in the dark by a kiosk (A: I went wide of them) | `compact-065.jpg` |
| 1015 | "E: COME WITH ME" by a red diamond: a woman guard with a rifle joins me | `compact-072.jpg`, `compact-073.jpg` |
| 1078 | Walking into the SECURITY building's door gives a rifle and a lit flare; no word | `compact-076.jpg` |
| 1170 | A board: "Regulations require a security station located within 500m of all public areas." | `compact-081.jpg` |
| 1194 | Broken fence by a cafe umbrella, where the map had a new blue ring | `compact-083.jpg` |
| 1221 | First shot, at red dashes I took for eyes: fence lamps. Nothing happened | `compact-085.jpg` |
| 1242-1372 | L: looking for whatever turns the lamps green; the guard at my shoulder throughout | `compact-088.jpg`, `compact-094.jpg` |

Counts, from the door shut at 172 to the stop at 1372 (20 game minutes):

- door to map in hands: 35 s. Door to the first thing used after the map: 843 s (the guard). Door to the first weapon: 906 s.
- first shot: 1221, at fence lamps; did nothing. Shooting never mattered.
- walking between things to do: 35 s, 808 s (with a death and a restart in it), 63 s, then 294 s with nothing more to do.
- with me: one guard from 1015 on, at my shoulder whenever I looked back. The six detail portraits read 5/6 all night and none of them ever appeared.
- deaths: 1, unseen. A second silent restart in the tunnel.
- A: 2. B: 200 s (17 percent). L: 549 s (46 percent).
- ending: none. The H door stayed barred; I never learned what turns a lamp green.

## Park 2: exposed, at the door

Link `park=exposed&attack=door`, same worker and frame rate. The night opens at 3.5 s.

| clock | what happened | frame |
|---|---|---|
| 3.5 | Paused at the door: a T. rex biting a raptor under a street lamp, a red diamond on its back, the map at my feet. Detail already 3/6 | `exposed-095.jpg` |
| 22.6 | Map in hands: a different postcard; filled blob, ring and triple ring close together south of centre | `exposed-097.jpg` |
| 45 | The T. rex walks off up the only paving, the red diamond riding over it. A: I did not want to follow | `exposed-098.jpg` |
| 165-173 | Death: hiss, call, chitter from the left, then `player.die`; never saw it. Back at the door | `exposed-106.jpg` |
| 284-296 | Death: hisses, a call, animal steps closing, a raptor in the air at my face | `exposed-114.jpg` |
| 366-449 | B: crouch-walking (C) a black meadow toward a searchlight | |
| 449-574 | A: a red diamond by the searchlight and feeding beside me at full loudness; I stayed crouched and moved off | `exposed-122.jpg` |
| 591-624 | The H building: barred, six red lamps. L: nothing says what lights them | `exposed-128.jpg` |
| 694-912 | A red diamond over nothing led to a box under a mast. "HOLD E" vanished the moment I pressed; nothing showed while I held; I let go twice thinking it broken; the third hold (30 s) gave `relay.on` and the lever swung up | `exposed-137.jpg`, `exposed-143.jpg` |
| 990 | Back at the H door: all six lamps still red | `exposed-146.jpg` |
| 1000-1138 | A white diamond now over the done relay. The white "eyes" I had steered around for two parks are a station's two lit windows | `exposed-150.jpg`, `exposed-154.jpg` |
| 1168 | Walking into the station's door: rifle and flare, no word | `exposed-155.jpg` |

Counts, from the door at 3.5 to the stop at 1203 (20 game minutes):

- door to map: 19 s. Door to the first thing used: 909 s (the relay). Door to the first weapon: 1165 s.
- first shot: none. Shooting never mattered.
- walking between things to do: 19 s, about 750 s (with two deaths), 256 s.
- with me: nobody. Detail 3/6 all night, never seen.
- deaths: 2, the same raptor pack, the same sounds in the same order as park 1.
- A: 3. B: 126 s (10 percent). L: 352 s (29 percent).
- ending: none.

## The two nights side by side

The same night twice, in a different arrangement. Both had the same postcard map, the same H building
with six red lamps that never changed, the same kind of relay box, the same station that hands over a
rifle when you walk into it, the same big animal chewing on a three-second loop, and the same raptor
pack that kills you in the dark seven seconds after its first hiss. Exposed was harder only at its
start: half the detail gone before the first frame and a T. rex up the one path. It was not longer and
it sent me to no other kind of place.

The owner wants every park in one band of difficulty, a good park "a little bit harder", and the layout
to matter ("they have to go around the park"). From these two plays I could not feel either. In compact
I walked the length of the park and back and never did what the night wanted; in exposed everything I
found sat in one cluster south of centre. The layout decided how long I walked between nothing and
nothing, not what I had to do.

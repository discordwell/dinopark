# Words and pictures nothing explains

## What a line may be, by day (R442, R443)

"There's still too much slop text" (the owner, 2026-12-27). On the 17th he had said "There's way too much text", when the zoo had some 2,500 words; ten days later the zoo and the island had 32,000. This is a rule now, and `tools/dayWords.test.ts` holds each line of the zoo and the island to it:

- A line says **what is so, in as few words as a game does: who, what, and how much**; fifteen at the most, a name or a number counted as one. A second short sentence says what to do about it, or the other half of a choice, and never comments on the first.
- **One word for one thing**, everywhere: staff area, staff path, path, viewing tower, pylon, front, field, riding trail, incubator, predator, hunter, plant-eater, needs, plot, square, zone, goal, order, escaped, missing, restless, guards, repair, closed, crate, blueprint, feeder. A new thing gets the name other games give it.
- **A cause is said as something wrong**, never as a bare noun behind a colon: "20 of 40 rooms: the planes" had a reader buy larger planes; "20 of 40 rooms empty: too close to the airstrip" says it (2026-12-28).
- **A refusal comes from one table**, `src/core/view/refusals.ts`. What is in the way is red on the ground and has no name in the line; a button pressed far from it names it.
- **Once, in one place.** What the strip, a number, a tile or a colour on the ground shows is not said as well.
- **Nobody in the game says** that something is lovely, that the player did well, what he himself feels, or why he wants what he wants.
- **No riddle where a fact belongs, and no joke as the answer to a click.** Humour is the owner's own lines and what one sees people do.
- **What people have of their own is seen.** A class stands at a rail, two keepers share a bench. A visitor's or a keeper's word is about the animal, the walk, the price or the wait, and is there when he is clicked, never called out.
- **Names are plain and short**, as people give them: an animal is Daisy, a breed is `Daisy’s` until the player types something else, a hotel is Palm Court.

The owner's own lines stay as he wrote them, however long; the test knows them by their tables. `node tools/dayWords.ts` counts the words by file, `node tools/dayWords.ts long` lists what is too long. The test has a ceiling for all of them together, a little over what there is. Whoever adds words takes others out; whoever has to lift the ceiling says in the commit what for.

**The handbook** (the owner, 2026-12-28: "have fewer words or put them into, like, a mechanics wiki for those who want to read") is the place for what is true and useful and what nobody needs while he plays: a rate, a distance, what counts for what. It is opened from the menu, and at one article by the "?" at the head of a window (`src/game/bar/ask.ts`). Its text is `src/core/view/handbook.ts`, its words are not counted. Every number in it is put in from its table and never written down: `handbook.test.ts` fails on a digit. **It grows with his story** (the coordinating session, 2026-12-28): `handbook.ts` is the zoo of the first day; that the zoo must close comes with the notice (`handbookClosing.ts`), what the island's council pays for with the island found (`handbookFound.ts`), the island, its breeding and what is another way there with his being on it (`handbookIsland.ts`), the night once it has been (`handbookNight.ts`). A sentence that is half the zoo's and half the island's is two sentences, each in its file. Until a stage has come no article, heading, link, search or file says that there is more; `spoilers.test.ts` asks for each of them.

The rest of this page is the night's.

Addendum 16 (5), R144 (3). The table is `src/core/data/words.ts`: 29 rows, all the night's. The check is `tools/words.test.ts`. The night is read by its own eye (`tools/nightEye.ts`): the scripted first-timer plays each test park's night to its ending, and the eye reads a frame every half second of night and every tick something happens, then the ending card. The check fails on a row nothing introduces that is not in its known list, on one listed that is mended, and on a word or a picture nobody has judged.

Until 2026-12-23 it read the first half too: nine scripted walks through the six rounds, on the screen they had. That screen is gone, and its rows with it (this file's history has them). Many of its words live on in the running zoo and on the island, which have no such check.

**How a word is judged.** It is coined when a stranger could not say what it means here. A picture counts when it stands for a rule.

## The night (round three: five accounts)

Five players listed what nothing explained on the night: night-local-5 (compact), -6 (sprawling), -7 (exposed), all three at full speed on build 92fa8b9c, and strangers O and P (breach-o, breach-p) a build or two before it. Below they are L5, L6, L7, O and P. The same thing under two names is one row. "On main" says whether the build live since 06:14Z still shows it; main has had only core and docs on top of 92fa8b9c since. Since then look twenty-one went live at 07:26Z (424b2800); where it changed a row, the row says so. Changes on lanes not yet on main are named.

**Introduced, for the night.** The night has no advisor and no sentence of teaching, only 05's keycaps and pictures. So a night row is *introduced* when its picture is met next to the thing it stands for before it is needed, or when its meaning shows in what it does the first time. *Not introduced*: nothing does that. *Should leave the screen*: it stands for nothing the player can use, or a ruling takes it out.

The `id` is the row in `src/core/data/words.ts` where the check reads it. A row with no `id` is one the night's eye cannot see apart from what it stands on (words painted in the art, a lamp on a post); those are listed under holes.

### Words

| # | Thing (`id`) | Met by: their guess | What it is (file) | On main | Lane | State |
|---|---|---|---|---|---|---|
| 1 | "BREACH" on the opening's monitor, with red dots and a warning triangle (`breach-monitor`) | L5, L6: the animals are out; O: listed | The bunker's console and the chart over it, the alarm on the pens (`src/assets/looks/brochure/assets/bunker.console.ts`, `opening.dome.ts`) | yes | look | introduced: the chase that follows shows it |
| 2 | "CALDERA", "CALDERA RESERVE" (read "CALJERA", "CURL...") | L5, L6, L7: the park's name; P: pens | The park's name painted on the kit's banners | yes | look | introduced: a name, read as one by four of five |
| 3 | The painted words: SECURITY, STAFF, KEEP OUT, FEED and the regulation sentence (`regulation-sign`) | L5: SECURITY blurred; L6: the STAFF door, found; L7: flavour; O: learned the station from the sentence (~589 s); P: FEED | Signs in the kit; the owner's sentence on `prop.sign.regulation` (`src/assets/props/regulation.ts`) | yes | look | introduced: plain words |
| 4 | "CAUGHT. BACK AT THE EXIT SIGN" (`caught`) | L5, L7: never says by what; O: never on a frame | `WAKE_LINES.caught` (`src/core/data/look.ts`), after the tunnel's catch (`src/game/fp/death.ts`) | yes | look | not introduced: nothing is seen to catch you, and no sign is called the exit sign |
| 5 | "NOBODY LEFT", then the dead alive again (`nobody-left`) | L5: "three dead teammates alive again"; Addendum 21 item 7 | `WAKE_LINES.again`; the night begun again at the door, the detail whole (`nightLost`, `src/core/breach/hits.ts`, R129 (2)) | yes | gameplay | not introduced: the restart is not read as one |
| 6 | "Escaped", "You reached the strongpoint and the helicopter took you out" (`strongpoint`) | L7: learned the goal's name from the card | The card's line (`endedLine`, `src/core/view/cardView.ts`) | no | gameplay | gone, and its row with it (gameplay round nineteen; its words `reached`, `escaped` judged on the helicopter's row): the card says "You reached the helicopter's pad and it took you out", after you are seen boarding it (`HELI_BOARD`) |
| 7 | The helicopter (`helicopter`) | L7: "I never saw or heard a helicopter" | `vehicle.helicopter` among the entities at the shelter (`src/core/view/firstPersonView.ts`) | yes | gameplay | not introduced: the card names it, the night never shows it taking you (R152) |
| 8 | "You drew the headline home and held the gate" (`headline-home`) | O: listed | The contain's line (`endedLine`, `cardView.ts`) | yes, until flares go (R153: contain takes a shell) | gameplay | not introduced |
| 9 | "died at the control room", and names (Okafor, Marsh; O's four) met only on the card (`cull`) | L7: "I saw nothing of this"; O: listed | The men the cut took at the control room, as the morning names them (`lostLines`, `src/core/view/fbView.ts`), on the night's card (`nightCard`, `cardView.ts`) | no (look round thirty, Addendum 30 (4): the night's card says what the player saw, each fallen man's face, name and what took him; the places are the morning's) | gameplay | gone from the night's screen |
| 10 | "Look speed 1.00x" | L6, P: mouse speed, never touched | The pause sign's slider (`src/game/app/lookSpeed.ts`) | yes | browser | introduced: plain, and moving it shows it |

### Pictures on the screen's face

| # | Thing (`id`) | Met by: their guess | What it is (file) | On main | Lane | State |
|---|---|---|---|---|---|---|
| 11 | The row of faces with gold stars, a face dark when its man is spent (`detail`) | L5, L6, L7, P: my team; found out when one died | `facesRow` (`src/game/fp/hud.ts`), the kit's faces (`src/assets/looks/brochure/ui/detail.ts`) | yes | look | introduced: the claw takes the first at the grab and his face goes dark |
| 12 | Your own face: the blank figure ending the row, ringed red when no man is left (`you-face`) | L5: me, hurt or alone, never sure; L6, L7, P: never learned; O: learned the red ring (~441 s) | `youFace` (`src/game/fp/you.ts`) | yes | look | not introduced |
| 13 | A face outlined in paper (O: "white corner marks round portrait 3") | O | The spent man outlined while the eye is turned (`.changed`, `hud.ts`, R132 (2)) | yes | look | not introduced |
| 14 | The keycaps: ⇧ W, E, M (O: "the M cap") (`keycaps`) | L5, L6, L7, P: found out | `src/game/fp/keycaps.ts`; `prop.keycap` on a lever | yes | look | introduced; but the W cap pinned at the right edge read as "turn right", and E at the door must be held with nothing saying so (Addendum 21 item 4) |
| 15 | The empty keycap: a grey key box with no letter (L7: a grey square on booths) (`empty-cap`) | L6: something to take, too far?; L7: a relay not yet done | `Keycap.near` (look round twenty): usable, out of E's reach (`keycaps.ts`) | no: look r22 (e884cb63) deleted it; a key shows only where E works (gameplay's ef6b7057, E from 4 m) | look | gone |
| 16 | The bar under the crosshair (`hold-bar`) | L7: hold until it fills, learned by dying | `.hold` (`hud.ts`) | yes | look | introduced: it fills while E is held |
| 17 | The shelter's door, top right: its H, its sockets, the spare grey slots, and the same door on the map (a black inset with red and grey squares, a dark square with red windows) (`door`) | L5: "something to catch or hold, four times"; L7: animals of group H; O: two grey squares; P: never learned the H or the grey boxes, the inset a fuse box | `doorPicture` (`src/game/fp/sockets.ts`); the map's `shelter` (`src/game/fp/mapFace.ts`) | yes; the spare slots left the corner's door at 06:14Z (look twenty), and since 07:26Z (look twenty-one) the door stands from the night's door with its sockets empty and no H | look | not introduced (R152) |
| 18 | An animal in a filled socket: a blue raptor on white, a stegosaur (`socket-animal`) | L5: caught what?; L7: animals caught, then a stegosaur walked; O: listed | The job's place shape (`placeSvg`, `src/assets/firstperson/places.ts`) | yes | look | not introduced: read as an animal caught |
| 19 | The red siren light over the door | L7: the next phase | The door's beacon (`Beacon`, `sockets.ts`) | yes | look | not introduced |
| 20 | The brass row: 12 places, brass and empty (`brass`) | L5, L7, P: rounds; L6: why 12 when I held 6? | `brassRow` (`src/game/fp/brass.ts`) | yes | look | introduced: a shot empties one |
| 21 | The guiding arrow in its three forms: at the screen's edge, on the floor, off the map's edge (`lead`) | L5: switched sides, led in circles; L6: led to the dead woman and a rack; L7: hidden under the gun when straight on; P: never learned its rule | The lead (`MapView.leads`, `src/core/breach/lead.ts`), drawn by `src/game/scene/marks.ts` | yes; since 07:26Z a lead to a rack carries a round of brass, and the V shows from 30 m | look (gameplay: where it leads) | not introduced: it leads to a rack and to a job alike |
| 22 | The white V over a place | L5, P: the place to go; L6: "done here" or "go here"?; L7: yes, but it marked a rack too; O: ~359 s | The V over a lead's place (`marks.ts`) | yes | look | introduced for four of five; it shares row 21's fault |
| 23 | The red glow at a screen edge (`edge-glow`) | L6: the threat's side, guess; L7, P: yes; O: ~464 s | `tellBearing` (`hud.ts`) | yes | look | introduced |
| 24 | The claw at the frame's edge (P: "pink arrow at the left edge") (`strike-claw`) | P: the threat's side | R139's mark (`strikeMarks`, `hud.ts`) | yes | look | introduced |
| 25 | The ragged blood frame (`hurt`) | L5, L6, P: hurt; L6: how much life was left never showed | `hurtSvg` (`src/game/fp/hurt.ts`) | yes | look | introduced |
| 26 | A red bar near the small animals (`eyes`) | L6: their health? | Not traced for sure: most likely a marked animal's eyes, a level pair in red (`FirstPersonView.glints`, `src/game/fp/eyes.ts`) | yes | look | not introduced |
| 27 | A red ring with a gold four-point star low round the sights | O (frame 171) | Not traced | ? | look | not introduced |
| 28 | The flare: the red tube with a drawn face in the left hand, its red light (L7's red chevron is the V in it), and the small red diamond beside the brass (`flare`) | L5: never threw it, its glow read as danger; L6: F did nothing before it; L7: lures; P: never learned what F does; O: "the flare that lit itself" | `fp.flare` (`src/assets/firstperson/flare.ts`); `hud.flares` drawn as red diamonds (`hud.ts`) | yes, until 08:25Z | gameplay | should leave the screen (R153) |
| 29 | The low rifle with no hand | O | `fp.rifle` | ? | look | not introduced |

### Pictures and lights in the world

| # | Thing (`id`) | Met by: their guess | What it is (file) | On main | Lane | State |
|---|---|---|---|---|---|---|
| 30 | The dead job's beacon: a red double diamond on a pole (a red diamond with "=", a red diamond in the sky) (`relay-beacon`) | L5: relays, partly; L7: ?; O: listed; P: a pen's warning sign | `marker.relay` (`src/assets/looks/brochure/assets/marker.relay.ts`) over a dead job's lever | yes | look | not introduced |
| 31 | The relay's box with chevrons and a lever (`relay`) | L5: the box never; L6: a box with yellow chevrons by a post | `relay.box` (`src/assets/looks/brochure/assets/relay.box.ts`); the E keycap on its lever | yes | look | introduced by its keycap; the chevrons are not |
| 32 | Masts and posts with red lamps (guy wires, a white zig-zag cable; O: red lamps on the pen towers; P: numbered broken posts with red beacons) | L6, L7: relays? E does nothing there; O, P | The pens' light fences and lamps (`fence.light`, `src/assets/looks/brochure/assets/fence.light.ts`) and a relay's ground lead (`src/game/scene/cable.ts`) | yes | look | should leave the screen: they read as relays and E does nothing there |
| 33 | Pen numbers on signs and posts: 04, 05, 06, 08, 17, 18, 21 (`pen-numbers`) | L5, L6, L7, P: pen numbers?; O: learned (~787 s) | `prop.sign.exhibit` (`src/assets/props/exhibit.ts`) and a loose pen's broken bays | yes on signs; off the broken bays since 07:26Z (look twenty-one) | look | should leave the screen: nothing at night is asked by number |
| 34 | The shelter's own sign: a teal glowing "+ H", "← H ←" with gold arrows, the glowing H building (`shelter-sign`) | L6: hospital? helipad? shelter?; L7: a helipad, after the ending | `building.strongpoint`, "the same H and gold arrows on all faces" (`src/assets/looks/brochure/assets/building.strongpoint.ts`) | yes | look | not introduced (R152: one picture with the door's) Look r27 (W: "The helicopter-and-bolts board stands in several places, and I took each one for the start board"): the helicopter board is on the front alone; the other walls keep their arrows round to it; past 36 m only the front shows the doorway and the far board (they showed on every wall) |
| 35 | The station: a shield with a cross, a star badge, SECURITY (`station`) | L6, L7: security posts; P: first aid or security | `station.security`, `station.ammo` | yes | look | introduced: walking in gives rounds |
| 36 | A white tick beside the SECURITY shield | L6 | Not traced for sure: most likely the map's tick where you will wake (`MapView.wake`) | yes | look | not introduced |
| 37 | The opening's teal dome; a teal cylinder by the dead guard (`teal-dome`) | P: the control room?; the cylinder never learned | `opening.dome` (`src/assets/looks/brochure/assets/opening.dome.ts`); look r21 found no cylinder | yes | look | not introduced |
| 38 | A wide red bar top centre in the corridor | O (frame 011) | Most likely the roof's red band in the opening (`opening.dome.ts`) | yes | look | not introduced |
| 39 | Lit huts: a blue-white light on a hut by relay 1; a small red light under the FEED arch | O | A lit station's lamp (`0x9fd8ff`); the arch's light not traced | yes | look | not introduced |
| 40 | Scenery that stands for nothing: a red carpet with a yellow pedestal, three-toed footprint banners and round signs, a poster of a man's face in the ammo hut, a jeep (`scenery`) | L5, L6, P: something to use? | The station's pad (`approach.ts`), exhibit banners, `station.ammo`, `prop.jeep` (`src/assets/props/jeep.ts`) | yes | look | not introduced: none is a rule, and the jeep reads as one to drive |
| 41 | A big orange-brown dinosaur lying on the path, gone a few seconds later (`fallen`) | L5: never found out | A large animal stunned (its fall and its rise, 05 rule 3) or a carcass (`prop.carcass`) | yes | actors | not introduced |
| 42 | A long-necked silhouette across the pond | L5: never found out | A diplodocus | yes | actors | introduced: an animal, standing for no rule |
| 53 | Stranger U's markers: teal bolts (one pulsing), gold bolts and beige bolts in the air (`job-lights`) | U: "which marker?" (42 s), "a relay 30 m off and one 3 m off look the same"; beige read right as done | Each job's light 12 m over its lever (`JOB_LIGHT`, `JOB_LAMP` in `src/game/scene/marks.ts`); beige was a done job's light at 0.4, gold the corner's socket | look r26 | look | made one kind and tied to its thing: a done job's light goes out (its socket fills gold in the corner as it does), so a bolt in the world is only a job to do; under each light its mast runs dotted down to a foot on the ground at the lever (`JOB_STEM`), long and low near, short on the horizon far, cut by a rail that stands in front, and at the foot the E keycap shows within reach Look r27: a job in plain sight within 30 m (a straight walk) shows no light, its own sign on its mast is its mark (`JOB_LIGHT.nearMetres`; r26's compact-1-fault-30 showed the same bolt twice) |
| 54 | The white arrow at the top that also turns grey, and flips as you near a turn (`lead`) | U: the way, behind me when grey; W: "pointed a new way every time I turned", grey with no telling (f173) | The lead (`createLeadMark`, `src/game/scene/marks.ts`), aimed at the rules' next point of the walk (`LeadPlace.toward`, `src/core/breach/lead.ts`) | look r26, r27 | look; gameplay for the aim | made one kind (look r27, each state one line): (1) a white arrow at the top's middle points the way to the next place, up for straight on, turning at most 60 degrees a second; (2) when the way is behind you it blinks, never grey; (3) when the place is a straight walk away and in the frame it glides there and stands over it as a white V; (4) within 6 m with the place out of the frame it stands at the frame's edge on its side, pointing out; (5) where E works or the door is open it is gone; (6) to a rack it carries the brass row's round, to the way out the helicopter. Its flip at a turn is the rules' next point coming within a stride of you (asked of gameplay 2026-12-19); W met the grey on aa0cd31c, before r26 |
| 55 | Green crosses in the air that never came closer (`mend`) | U: first aid? my three crew?; W: "six green first-aid crosses popped up hanging in the air all over the field (no idea why)", "two green crosses floating beside it" (f193, f306) | The first-aid sign over a lit station's door while you are hurt (`MEND_SIGN`, `src/core/view/firstPersonView.ts`) | look r26, r27 | look | told at the thing (look r27): one cross, the nearest lit station's, over its door with its mast down to the door; none while an animal minds you (the rules' `mindedNow`), so never over a fight; the blood frame goes as you step in under it. Regression test in `firstPersonView.test.ts`. Not yet met by a player who got there |
| 56 | The yellow bullet beside the arrow | U: "ammo is that way" (right) | The brass row's own round (`rackRound`, `ROUND`), riding the lead to a rack when the row is empty | yes | look | introduced: the brass row's picture, shown on the arrow only when the row has none |
| 57 | Pale lines along rails, fences and the water's rail, with a pale post at each end (`rail-cap`) | (new in look r26, for U's "Fences at night are invisible walls") | The rails' caps (`RAIL_CAP`, `src/core/view/railCaps.ts`, `src/game/scene/railCap.ts`): drawn only where a collider stops the walk, from the light you carry within 8 m | look r26 | look | introduced by what it does: the walk stops at it; a gap is dark ground between two posts |
| 58 | The helicopter high over the shelter's door once the door is open (`way-light`) | (new in look r27, for W's "Six and a half minutes circling the way out ... until I saw a staircase") | The way out's light (`WAY_LIGHT`, `jobLightsOf` in `src/core/view/jobs.ts`, drawn by `marks.ts`): the corner's helicopter 14 m over the open door, pulsing as the next job's did, its mast down to the stair's foot (look r28: over the stair's foot inside the door, gameplay's `stairFootOf`); seen over the roof from 40 m on every side (`tools/look/way-out.ts`, frames `.audit/r27/ring-after`) | look r27 | look | introduced by the corner: the same helicopter, lit when the last socket fills; the stair is under it |
| 59 | More bolts on the map than sockets in the corner (4 against 3 exposed, 5 against 4 sprawling), and teal roundels for relays the corner calls done (`map-bolts`) | S, W: "extra relays", never learned | The jobs the map inks against the shelter's sockets (`MapView`, `jobLightsOf`) | yes | look | kept by the owner's R159 ("The map may ink more jobs than the corner has sockets ... no word explains the difference: the first night teaches it when the helicopter comes with ink still on the paper"); once the last socket fills, the jobs left go out on the map and in the world. Look r27 leaves it so |
| 60 | E with "+N" beside it at a station's rack (`rack-key`) | (new in look r28, for gameplay's round twenty: the rack "said without a sentence") | The rack's keycap (`keycapsOf` in `src/core/view/keycaps.ts`, `keycapSvg` in `src/game/fp/keycaps.ts`): E at the locker with the rounds E puts in the rifle (`Prompt.rack.takes`); none with the rifle full or the rack empty | look r28 | look | introduced by what it does: E there, and the brass row fills by N; the open locker shows the rounds it holds |

### The map

| # | Thing (`id`) | Met by: their guess | What it is (file) | On main | Lane | State |
|---|---|---|---|---|---|---|
| 43 | The red arrow or triangle: you (`map-you`) | L6, L7: yes; L7: its facing did not match the screen | The player's marker (`mapFace.ts`) | yes | look | introduced |
| 44 | The blue line or loop, ending in a circle with a flag (`map-route`) | L5, L7: a route?; P: the way to go, it changed | `MapView.route`, the man's plan (R88) | no: not inked since 07:26Z (look twenty-one) | look | left the screen |
| 45 | The jobs' shapes in blue ink, crossed when done: dinosaurs, a flask, a gear, forks, a key, a star badge, a shield, a blue figure (`map-shapes`) | L5, L6: never; L7: relays, yes; O: the key and flask; P: raptor and shield were relays | `MapMarker.shape` (`PlaceShape`) in `mapFace.ts` | yes | look | not introduced for three of five |
| 46 | The map's notes and rings: blue crosses, a star scrawl, a grey square far west | L7, O: never learned | `MapView.notes`, the route's rings, `supplied` | no: not inked since 07:26Z (look twenty-one) | look | left the screen |
| 46a | The circle that grows over you on the map, showing you larger (L6: a blue ring with a magnifier) (`map-circle`) | L6: never learned | `MapView.circle` (R56), `mapFace.ts` | yes | look | not introduced |

### Sounds (as heard, not as named)

| # | Thing | Met by: their guess | What it is | On main | Lane | State |
|---|---|---|---|---|---|---|
| 47 | The roll call at the door, with nothing on screen | L5, L6, L7, P: staff checking in? never heard words | `radio.rollCall` | yes; sound r8 (3b9de0ea) makes it the base's tone and a man keying twice for each with you | sound | not introduced |
| 48 | A horn that calls nothing | L5, P: never heard a horn | `job.horn` with no blast | yes; sound r8 silences it | sound | should leave (done on lane/sound) |
| 49 | Feeding heard, nothing seen eating | L5: never saw; L6: found (076); L7: guess | `animal.feed` | yes | sound | not introduced |
| 50 | Mended and given rounds at a station, known only by the sound | L5 | `player.mend.station`, `rack.take` | yes | look (nothing shows it) | not introduced |
| 51 | Quiet sprint steps left or right as you start to run | L7: staff running? | `step.sprint` placed off centre; not traced | yes | sound | not introduced |
| 52 | A man's shout in the opening | L7: a staff member? L6: understood | `member.shout` | yes | sound | introduced: the claw's man, seen |

**Counts.** 53 rows: 17 introduced, 30 not introduced, 4 should leave the screen, 2 left it at 07:26Z (look twenty-one). By lane: look 39 (14 introduced, 21 not, 2 should leave, 2 left), gameplay 6 (5 not, 1 should leave), sound 5 (1 introduced, 3 not, 1 should leave), actors 2 (1 introduced, 1 not), browser 1 (introduced). Each lane has its rows in its asks file, one line a row (look.md, gameplay.md, sound.md, actors.md, browser.md).

### The tool's names, not the game's

Players reading sounds through `tools/proof/hand.ts` see the cue names the page pushes to `window.__heard`. No player of the game sees these. Do not mend a name for a player's sake: `relay.hold:caught` (the hold's end; sound r8 calls it `:home`), `job.horn:0`, `radio.rollCall`, `job.done:1`, `rack.take:3`, `rack.empty`, `animal.hiss:alarm`, `hiss:lured`, `player.mend.station`, `player.wake`, `animal.turn`, `animal.tell`, `animal.near`, `night.siren`, `step.sprint`, `sting.ending`, `ui.card`. The same holds for the test page's words that O listed ("the IPO's cut", "the claw", "the detail", "nightOf", "the bell", "Mammoth ground staked"): `public/test/`, not the game.

## Holes: text the check cannot see

- What `src/game/fp/hud.ts` decides from what it drew before: the outlined face (row 13), the door's beacon (row 19), which of its three forms the arrow takes and the V (rows 21, 22). The eye names the part (`lead`), not the form.
- Words painted in the art: CALDERA, SECURITY, STAFF, KEEP OUT, FEED, BREACH, the pen numbers. The eye names the thing they are painted on (`asset:prop.sign.exhibit`, `asset:bunker.console`).
- A part of an asset: the red lamps on the pens' posts (row 32) are `asset:fence.light`, judged plain as a fence.
- The pause sign ("Paused. Click the view to go on.", "Click the view to look around.") and its look speed slider (`src/game/app/hooks.ts`, `lookSpeed.ts`), the card's "To the morning" button (`src/game/app/cards.ts`), and the test door's own line.
- The night's rows the scripted nights never reach (`NIGHT_UNSEEN`): the tunnel's catch (`caught`), the contain's card (`headline-home`), a night lost (`nobody-left`). The last left this list in gameplay round nineteen (with a hurt that lasts until the hunters let you be, the first-timer lost a night on one test park) and came back in round twenty: with a man's scene holding the striker's pack off and racks keeping what the rifle has no room for, the words check's first-timer loses no night on the test parks.
- Sounds are not read (rows 47 to 52).

## The night's verbs (look round thirty)

A cold player's three nights (stranger A, `docs/play/nights-a` on lane/proofpa, 2026-12-19): "I found e for ammo, hold E for a bolt, pressing right into the box, Space to jump and settling before firing all by guessing", and "From 1.5 m nothing happens and nothing says so". The owner: "tutorials should only be as intrusive as necessary". So each thing a player does with a key shows its key at the thing the first time it can be done, small, in the world, and never again once it has been done (`taught` in `src/core/view/keycaps.ts`; `src/core/view/teach.test.ts`). A held key carries the word **Hold** on a plate after it, which fills from the left as the hold goes on (`src/game/fp/keycaps.ts`), from the distance at which the hold works and nothing from farther.

**Hold** (judged plain, in the `keycaps` row's vocabulary): the one word a key needs. A key's letter cannot say whether it is tapped or held, the empty track under round twenty-two's held key went unread, and two players let go of E at a machine thinking it broken. One word on the key's plate says it; its fill says how far.

| Verb | Key | Night | Where it is taught | Once done |
|---|---|---|---|---|
| Run | Shift W | both | The opening's tunnel: ⇧ W HOLD at the tunnel's mouth while the claw chases and you are not running (`openingKeycaps`) | Gone while you run; the tunnel is met once |
| Shut the door | Hold E | both | The opening's door: E HOLD on its wheel, filling as it swings shut | The door is shut once |
| Walk | W A S D | both | W with Shift in the tunnel; A, S, D are not shown (every player found them; nothing on the night asks for them alone) | - |
| Look | the mouse | both | The pause sign, "Click the view to look around." | - |
| Raise the map | M, which raises and lowers it (R186; Tab too, named by no screen) | today's | The artist's folded map with its M in the top right corner, under the shelter's door, from the opening's end until the map is first raised (`foldedMapOf`); was M under the sight from two minutes in for ten seconds | Never again (MapState.heldOnce) |
| Raise the map | M, as above | the map's | The same folded map, while the paper has news (way's prompt; 08 section 2.1); and on the first raise after the checkpoint the lesson's own line under his, "Press M to bring up the map." (Addendum 31 (1); way's `LESSON.key`, drawn once it reaches main) | Until the next news |
| Pull a job | Hold E | today's | E HOLD over the lever within `PLAYER.relayReachMetres`, from every side (the kit's key on the lever's face was edge-on from the side: stranger A's 1.5 m, local-8's "only from one side"); the plate fills with the pull | After the first job, no key: the bar under the sight fills while E is held within reach, and nothing shows from farther |
| Take rounds at a rack | E | both | E +N at the rack's locker within `PLAYER.useRangeMetres` where the rifle has room (round twenty-eight); under the map's night the same press draws the rifle | Never again (a rack taken from: `racksTaken`, `racksLeft`); after a lost night the racks begin again, and so may the key, once |
| Try the radio | E | the map's | E over the radio at the airstrip, now drawn there (`prop.radio`), within reach | Never again (MapNight.radioAt) |
| Fire | the left button | both | Not shown. Every account fired at once; a shot is its own lesson | - |
| Wait for the sight to close | none | both | Not a key and not taught: Addendum 31 (3) drops it (the stranger's finding came from 12 frames a second; R186 (4)) | - |
| Show the racks on the paper | the left button with the map up | the map's | Not shown yet (way's rule, `pointsShown`); asked of way for a kept "clicked once" | - |
| Crouch | C | both | Not shown. Halves how far a hunter sees you in the dark (`HUNTER_SIGHT.crouchShare`); no account found it. Left for the owner: teach it or drop it | - |
| Crouch | Hold C | the one night (`&night=one`) | C HOLD over a hatch's wheel as a sleeper in its pen sighs at it, the one time a quieter pair of hands is wanted (`zonesKeycaps`) | Never again once a wheel has been turned crouched (`RoomsNight.quiet`) |
| Go through a keeper's gate, turn a hatch's wheel, come up a ladder, wind the all-clear | E; Hold E; E; Hold E | the night of rooms | E on the first of each to be reached | Never again once done |
| Out from under the lid, or down again | E, S | the night of rooms | E and S side by side in the gap, the first time up a ladder | Never again once out (`RoomsNight.outs`) |
| Go down a keeper tunnel | Hold E in the hatch's cell | both | Not shown; only on a park that built one (none of the test parks) | - |
| Jump | Space | - | No such verb: Space does nothing at night (`src/game/tech/input.ts` takes it only so the page does not scroll); what stranger A crossed "with Space" was crossed by walking | - |

## For a lane that adds text to the night

1. A new thing drawn (an asset, a part of the screen's face) is named by `tools/nightEye.ts`. A plain one goes in `PICTURES_JUDGED`; one that stands for a rule gets a row in `COINED`, and, if nothing on the night's screen introduces it, a line in `KNOWN_UNEXPLAINED` with its lane.
2. Run `npx vitest run tools/words.test.ts`. Each failure says in one line what to do and in which file. A plain word goes in `WORDS_JUDGED`.
3. In the same commit, update this list and its counts. When a row's failure is mended, take it out of `KNOWN_UNEXPLAINED`.

## The map's night's words (judged 2026-12-20)

Look round thirty-two (rulings R194 to R197). The words check now plays the map's night (`&way=map`) on each test park to its ending with the scripted first-timer (`watchNight(..., 'map')` in `tools/nightEye.ts`) and judges every word it shows against `WORDS_JUDGED` and `MAP_NIGHT_WORDS_JUDGED` (`src/core/data/words.ts`). Its pictures and rows are not in the check yet.

- **His lesson line** and its key line, "Press M to bring up the map.", word for word (`LESSON`); the margin's "I'm somewhere in here" ("about here" until 2026-12-26) and "facing about so".
- **His two radio lines**, word for word (`RADIO`), each after **Radio:**, so a player who never touched the radio knows who spoke (R196).
- **The character's lockdown line** after **You:** (R197). Its words are the coordinating session's DRAFT, not the owner's (`LOCKDOWN.draftLine`): "The road to town. Locked down: the town insisted on it. The sensors hold it shut, one in each zone. I can reach those." *road*, *locked*, *insisted*, *sensors* and *zone* are judged plain.
- **The two places' names**, **Airfield** and **Town gate** (R194, `PLACE_SIGNS.names`): printed by the two first rings on the paper, on the airfield's lit board and on the town's gate (in capitals there).
- **Sensor** (R202, `PLACE_SIGNS.names.sensor`): from the lockdown, printed by each ring it draws and lit on each sensor's board (in capitals there). The character's own word in the lockdown's line; judged plain.
- **The morning's card**, "You got out through the town's gate." (the way lane's).

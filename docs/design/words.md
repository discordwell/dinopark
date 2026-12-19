# Words and pictures nothing explains

Addendum 16 (5), R144 (3). The table is `src/core/data/words.ts`: 36 first-half rows (16 words, 20 pictures) and 33 night rows. The check is `tools/words.test.ts`. Nine scripted walks (3 players, seeds 1 to 3) play the six rounds, the Ice Age, the night as the test door ends it, the morning, the bell and the open park. The eye (`src/core/view/shown.ts`) reads each frame. The test door's three parks add one frame each, read for their words only. Today 19 first-half rows fail: 6 words, 13 pictures. 13 pass. 4 never appear in a walk. 251 other words are judged plain.

The night is read by its own eye (`tools/nightEye.ts`): the scripted first-timer plays each test door park's night to its ending (`?park=<name>&attack=1`), and the eye reads a frame every half second of night and every tick something happens, then the ending card. A word or picture on the night's screen that no row claims and nobody has judged fails: words against `WORDS_JUDGED`, pictures against `PICTURES_JUDGED` (46 judged plain: the animals, the plants, the hands, a shot, the map's lit station). The map is read as `src/game/fp/mapFace.ts` inks it since look twenty-one. Of the 32 night rows, 12 are introduced, 18 are not and 2 should leave the screen; the 20 are in `KNOWN_UNEXPLAINED` with their lanes (look 14, gameplay 5, actors 1; gameplay round nineteen took `strongpoint` off the screen), and the check fails when one is mended or leaves the screen and is still listed, and when a row nothing introduces is not listed.

**How I judged.** A word is coined when a stranger could not say what it means here. A picture counts when it stands for a rule. Left out: *keeper yard* (plain, and its line says what it does), *front* (a pen's front, used plainly; the Turn picture shows it), *Stun / Lethal* (plain; the siren's card is counted instead). Every other word on screen is judged plain in `WORDS_JUDGED`, so a new word fails until someone judges it.

## Fails, worst first

1. **the marks** (the advisor's tower line, the letter's note). The word "scene" is on no screen (round eighteen), and its banner is gone (round nineteen): the tower stands in its pen's platform's place with its mark's badge on the roof, introduced by the advisor's line naming the mark ("guests see three hunters"; row `tower-badge`, passing).
   The marks (Addendum 17), judged where they show: *hunter* plain; *grazer* half (say "plant-eaters"); *colossal* plain; *large* half (the cut-off is the game's); *Jurassic* and *Cretaceous* no, because no screen gives an animal's period.
   **the themed viewing tower**: mended (round nineteen). Towers open with the investors (Series B), and the investors' letter says under its sentence what makes one and where it is made ("New: a platform that sees three kinds of grazer, or three sharing another mark, can become a themed viewing tower, 25% more guests. Click a platform to see.", printed on a taller letter since round twenty); a plain platform's card says how near it is ("Sees two grazers. A third kind in sight makes a tower."), and the advisor names a held pen's spot that would let a platform become one; the owner's line, said at the first pen placed near another, introduces it too. The Tourist Board's letter now speaks of the tyrannosaur. `tower` is off the known list.
2. **the hand's red line and cross** (Series B). Never labelled. Stranger I saw seven on one frame (094) and lost about 15 min. N read them as "lane crosses" until Rook lost a star. *Mend, first red line:* "Red line: those works would spoil the view."
3. **the crossed eye** (Series B). Mended (round nineteen): a lack's first line now stands before the owner's raptor or tower line that comes with it, on the screen and in the eye, and a line kept off the screen by another is named at the next part instead of being dropped.
4. **the siren's card** (Series A, first breakout). A bell, a name, Stun, Lethal. G and I never learned what happened or why. *Mend:* "Bramble's out. Stun puts it back. Hungry ones get out more."
5. **gold stars, empty sockets** (Seed, the first hand). "Is fed ★★" comes only in Series A. A new pen never earns its first star later. I: "not sure what the 1 star means". *Mend, first pen:* "Seen ★. Fed and a clear view earn the other two."
6. **columns, the gold wash** (a near miss, Series B on). "2 more columns are ours for the day". Stranger I never found them. *Mend:* "the land washed gold is ours today". Mended (round twenty): the day-late line says "more land is ours for that day"; `columns` is off the known list.
7. **the purple glow** (from Seed). G never learned it. I took it for the lab's land. Any line about who sits there risks the surprise. *Mend:* ask the owner. Otherwise say nothing until the control room stands.
8. **mend, broken, the hammer** (a cut at the bell). The morning goes straight to the last card, so its line never comes. Boards, hammers and "Mended:" go unexplained. *Mend (builder):* say the morning's line on the open park's first frame too. (Core round eleven: on the nine walks as R148's towers left them, no walk meets them before their line, so `mend` and `hammer` are out of the known list; the hole is still there on a cut at the bell.)
9. **the last card's row of seals** (IPO). Met or missed only shows on hover. L read them as "stages/patrons". *Mend:* "met" or "missed" under each.
10. **the bell** (IPO: "turn to mend comes after the bell"; the first screen's "After the bell."). *Mend:* "after day 12".
11. **the float** (IPO letter, last card). *Mend:* "Fill the park before the share sale." and "The shares are sold."
12. **the brown lane, drawn in Seed.** The word is mended (round eighteen: the ticket reads TAKEN); the lab's one lane cell is still drawn a round before "Brown lanes are for keepers".
13. **the gold line** (Series A, a yard in hand). Introduced now: the bowl's line ends "the gold line shows whom it feeds." It is drawn under a held yard before that line comes. *Mend:* say the line at the first yard in hand.
14. **the lit ground and the gold square** (Seed). G never learned the two tints. *Mend:* the need's line: "the gold square is a good spot."

## Pass

The works, a certified armoury, the Act, Mammoth ground, the bowl, a station's reach, the control room's ring, the section stamps, the stake and the wreath. Each one's advisor line or letter comes at the moment it first matters. Not shown in any walk: *tame* (not built), *Kept* (the screen says "fed"), the closed eye (no walk leaves a pen unseen) and the round names (first screen only: see holes).

## Round seventeen's words (judged 2026-12-19)

All plain. None needs a row.

- **LEAVES NO ROOM**: the red ticket on an Ice Age part that would wall in the next one (R142). The words are plain, but it never says room for what. *Better:* "NO ROOM FOR THE NEXT".
- **"No room for more: N mammoths come."**: the strip once the project closes short. Plain, but "come" where every other line says "land".
- **The open park's first line** ("The park is yours. Mark out N more parts of the mammoths' ground and they land.") and **its run button** ("Run the day 10 of 14", counting to LANDS DAY, with "N parts of their ground to mark" under it): plain. The Ice Age's sentence introduces "their ground" first. No walk shows the first line or the parts left: see holes.
- **The mammoths' gate sign**: "Mammoths" with a pen's stars, sockets and pennant, rows already introduced by the IPO.
- **came, none, count, until, meets** (core round eleven: the day's line "Day 8: 1374 guests came; none count until the park meets the Act."): plain.
- **upgrade** (core round eleven, the advisor's tower line "Upgrade it to a themed tower."): in the tower row's vocabulary.
- **THE RAPTOR SAFARI, THE HUNTING GROUND** (core's open grounds, test parks only): plain names. The bare number on each board is the animals on the ground. A stranger could read it as a score. If grounds reach a player's park, say "12 raptors".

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
| 9 | "died at the control room", and names (Okafor, Marsh; O's four) met only on the card (`cull`) | L7: "I saw nothing of this"; O: listed | The men the cut took at the control room, as the morning names them (`lostLines`, `src/core/view/fbView.ts`), on the night's card (`nightCard`, `cardView.ts`) | yes | gameplay | not introduced (Addendum 21 item 11) |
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
| 58 | The helicopter high over the shelter's door once the door is open (`way-light`) | (new in look r27, for W's "Six and a half minutes circling the way out ... until I saw a staircase") | The way out's light (`WAY_LIGHT`, `jobLightsOf` in `src/core/view/jobs.ts`, drawn by `marks.ts`): the corner's helicopter 14 m over the open door, pulsing as the next job's did, its mast down to the stair's foot; seen over the roof from 40 m on every side (`tools/look/way-out.ts`, frames `.audit/r27/ring-after`) | look r27 | look | introduced by the corner: the same helicopter, lit when the last socket fills; the stair is under it |
| 59 | More bolts on the map than sockets in the corner (4 against 3 exposed, 5 against 4 sprawling), and teal roundels for relays the corner calls done (`map-bolts`) | S, W: "extra relays", never learned | The jobs the map inks against the shelter's sockets (`MapView`, `jobLightsOf`) | yes | look | kept by the owner's R159 ("The map may ink more jobs than the corner has sockets ... no word explains the difference: the first night teaches it when the helicopter comes with ink still on the paper"); once the last socket fills, the jobs left go out on the map and in the world. Look r27 leaves it so |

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

- The advisor's choice among lines lives in `fbScreen.ts` draw, which needs the DOM. The eye copies its order. `fbScreen`'s own words ("BY DAY", "of") are copied the same way, and so are the verdict stamp's under-line (`under` in drawLetter) and the open park's first line (`openFirst`). A copy drifts when the screen changes its condition: round seventeen's near miss did (MET_LATE came to take `beat.nearMiss`). Typecheck caught that drift, and a check now fails on any NaN or undefined shown.
- The first screen of a saved run (`main.ts`: "Series A, day 3 … After the bell.").
- Words painted in the art: the gate's CALDERA, LAB, SECURITY, STAFF ONLY, the banner's "3/3".
- Hover-only titles and aria labels. The eye reads tile and seal titles only.
- The plan's pictures come from the core's values, not from `fbScene`'s entities (they need Vite).
- Strings no walk reaches: "none count until the park meets the Act", the closed eye's lines, the open park's "Mark out N more parts" and "N parts of their ground to mark" (every scripted player stakes or closes the ground before the bell), the mammoths' card, a certified station's card, and refusals no scripted click meets (TOO CLOSE, NOT YET, JOIN A STAKE, 8 LETTERS MAX). The check also reads only the tickets at the click's own turn.
- The test door's parks are read in one frame each, the builder's opening one, so a ground's broken board and its hammer are not read.

### The night's holes

- What `src/game/fp/hud.ts` decides from what it drew before: the outlined face (row 13), the door's beacon (row 19), which of its three forms the arrow takes and the V (rows 21, 22). The eye names the part (`lead`), not the form.
- Words painted in the art: CALDERA, SECURITY, STAFF, KEEP OUT, FEED, BREACH, the pen numbers. The eye names the thing they are painted on (`asset:prop.sign.exhibit`, `asset:bunker.console`).
- A part of an asset: the red lamps on the pens' posts (row 32) are `asset:fence.light`, judged plain as a fence.
- The pause sign ("Paused. Click the view to go on.", "Click the view to look around.") and its look speed slider (`src/game/app/hooks.ts`, `lookSpeed.ts`), the card's "To the morning" button (`src/game/app/cards.ts`), and the test door's own line.
- The night's rows the scripted nights never reach (`NIGHT_UNSEEN`): the tunnel's catch (`caught`), the contain's card (`headline-home`). A night lost (`nobody-left`) left this list in gameplay round nineteen: with a hurt that lasts until the hunters let you be, the first-timer now loses a night on one test park.
- Sounds are not read (rows 47 to 52).

## For a lane that adds text

1. Put the words in a word table (`fbWords.ts`, `advisor.ts`). Have the eye (`src/core/view/shown.ts`) say them where the screen draws them. The check sees only what the eye says.
2. Run `npx vitest run tools/words.test.ts`. Each failure says in one line what to do and in which file. A plain word goes in `WORDS_JUDGED`. A coined one gets a row in `COINED`, with the id of the line that introduces it.
3. In the same commit, update this list and its counts. When a row's failure is mended, take it out of `KNOWN_UNEXPLAINED`.
4. For the night: a new thing drawn (an asset, a part of the screen's face) is named by `tools/nightEye.ts`. A plain one goes in `PICTURES_JUDGED`; one that stands for a rule gets a night row, and, if nothing on the night's screen introduces it, a line in `KNOWN_UNEXPLAINED` with its lane.

## Round nineteen's words (judged 2026-12-19)

- **The tower's badge** (`tower-badge`, art/zoo): a picture row, introduced by the advisor's tower line or the owner's. Passes on all nine walks.
- **The owner's tower line**, said at last: every word of it judged plain as he wrote it, his spellings too ("diplodicus", "dinosuars", "preem").
- **The tower row** on a pen's card ("Sees Fig, Juno and Otto: three hunters.", "Themed tower", "Upgrade again"): *kind* and *become* judged plain (the advisor's "three of a kind").
- **The threat meter** (R148): the dial's name *Threat* and the advisor's line on its first move ("Threat needle moved. Hunters and big ones push it; keepers calm it."): *threat*, *needle*, *moved*, *push*, *calm*, *big* judged plain. The dial is named on its face, so no picture row.
- **Mammoth ground and the staked plot** (core round eleven's row 15): mended. While nothing is staked, the project's palette tile waits for its sentence ("The Ice Age. Mammoths land in ten days. Mark out their ground."), on the screen and in the eye. `ice-age` and `plot` pass and are off the known list.
- **The land for sale** (R148): art/zoo's hay field and SALE board on the map, its price over the board, and the advisor's first-offer line ("The land next door is for sale. Click its sign to buy it."). *Sale* and *buy* judged plain; the board is its own explanation, so no picture row. A refused click puts the cash ticket on the board ("NEED $6.0M"), the words the hand already uses.

## The island's first screen (judged 2026-12-19)

07's build order step 7, behind the test door only (`?island=1&seed=N`): the words the screen shows are 07 section 15's and no others, in `src/game/island/islandWords.ts`. Those the first half's list lacked are judged plain in `ISLAND_WORDS_JUDGED` (`src/core/data/words.ts`); `src/game/island/islandWords.test.ts` fails on any other, and `pnpm check:island` reads the live page's words against the same lists.

- **The owner's line** at the landing, every word as he wrote it, "unfortuantely" and "megazoo" too.
- **zone**: "Each square's a zone. Far from town it's dirt cheap.", said at the first hover of wild land, before the first take. The only word here a stranger might not place, and its line says it.
- **Island council**, **guests in beds a month**, **by month 4**: the letter on the top bar, 13 words. The Tourist Board's letter in the same shape; nothing after it in this round.
- **Grass, Forest, Scrub, Beach, High land** with the price (the hover on wild land); **Ours**, **Town**, **Airstrip** (the hover).
- **Resort** with its price, on the build bar from the first month the beds are full, with "Beds are full! A resort sleeps 40 more."
- The refusals **NOT NEXT TO OURS**, **NOT OURS YET**, **NEED $604M**: the zoo's built tickets.
- **Month N** over the month's bar; the bridge's and a miss's lines are the zoo's day lines with months for days ("Month 4: 22 of 30. 2 more months, and $10M.").
- Pictures: the threat meter (its name cast on it, as the zoo's), the council's wax (a placeholder until art/island), the crates and pens of the kit. None stands for a rule a player must learn on this screen.
- Round two, open land (07 step 8, section 21; judged 2026-12-19): **Locked, Tours, Roam, Hunt** on the switch, each with its price now and its pay "+$4M a month"; hovering one says "Builds a track" or "Builds a track and a resort". The build bar's **Station, Fence, Moat, Armoury, Guest shelter, Guest escape, Stable, Field, Runway, Resort**, each with its "+N" and price ("Station +3 $8M"). The animal bar's lots by the zoo's names ("Gallimimus 12 $12M"). Art's chip "Security 4" and keep "Keep off − +". The lines of 07 sections 2 and 15, word for word: prey first, the security rating, the red raptors and the keep, the stable, the hunt, the crash, the field, shelters and escapes, over 7, the runway. A letter met says the zoo's built day line with months ("Month 2: 34 of 30. Done.") under its seal stamped.
- R163 (judged 2026-12-19): land is bought in two clicks, the first holding "Grass $4M" with **Click again to buy** where it was; the investors' letter in the letters' shape, so the top bar is never empty; a setting's hover and the letter's say the guests who wanted to come against the beds, "45 **wanted**, 40 beds" (core's R161 (3)).

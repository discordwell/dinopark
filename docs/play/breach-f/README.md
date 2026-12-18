# Breach F: a stranger plays the second half cold, 2026-12-18

1. **Not yet a good survival horror shooter.** I played the build at `c2f673c9` (583e97b2 plus status and rulings commits) from `/test/`: compact from the cut, 20.0 game minutes; sprawling in the builder and then B, cut at 17.8 game minutes for the clock. Neither night reached an ending.
2. **Survival:** I never ran short of anything and was never in danger of losing. Six guards became one in compact and three in sprawling, all dying off-screen while I held E. Nothing ever hit me, and nothing told me I could die or what losing would mean.
3. **Horror:** compact had 4 A marks (crouched and stopped near raptors I could see, ran on hearing hisses, turned on hearing hisses). Sprawling had 1 (heavy unseen steps passing in the dark, [186](186.jpg)). Fear came from sound. The raptors I could see stood still like statues, and I walked into one's head ([079](079.jpg)).
4. **Shooter:** the rifle came at game minute 18.5 of 20 in compact ([103](103.jpg)) and never in sprawling, where the one station I reached was dead ([142](142.jpg)). I fired once, at the dark. Guards I never saw killed every raptor that attacked. The rifle was for nothing.
5. **Bored / lost:** compact B 2.0 of 20.0 min (10%), L 4.1 min (20%). Sprawling B 1.0 of 17.8 min (6%), L 6.2 min (35%).
6. **Best three:** a red-eyed raptor at the edge of a red wash while I hold a relay ([161](161.jpg)); three open-mouthed raptors waiting under the relay mark ([078](078.jpg)); heavy footsteps passing me in black grass, never seen ([186](186.jpg)).
7. **Worst three:** the fight at the relay happens behind my back and ends without me, two guards gone and only their bodies to see ([088](088.jpg), [092](092.jpg)). "HOLD E" shows only from a metre away on one side, and a relay with all five lamps lit can still not be done ([045](045.jpg), [165](165.jpg)). My hands go up against fences and walls that nothing names, so I stand still pressing W ([190](190.jpg), [175](175.jpg)).
8. **Five changes, in order:**
   1. Put the rifle in my hands within the first minute, and send the raptors that rush a relay at my face where I can shoot them, with a guard stepping in only when I miss.
   2. The first time each mark appears (red ◆⚡, white ◆, red ∨, white ∨, the red bracket, the lamp-and-beam, the edge chevrons), say in one line at the bottom what it is and what to do there.
   3. Show "HOLD E" from a few metres on every side of a relay, show the seconds left while I hold, and say on screen when an attack has undone the hold.
   4. Fill or shorten the walks between errands: something heard or seen about once a minute, and a lit path to the next mark, so that no minute is only my own footsteps.
   5. Tell me why a station is dead and what wakes it, and draw where the night ends on the map so the errands lead somewhere.
9. **Two parks:** sprawling was the same night spread wider. It had the same scene, the same raptor ambush at the deck relay almost to the second, and more walking and more lost time. It did not have more animals or a different danger. It was harder only because it was longer and more confusing.
10. **Owner's band and layout:** the layout did matter as distance. In sprawling I really did "go around the park", end to end. But neither night could be lost, so I can't place either in a band of difficulty. "A little bit harder" showed up as more confusion, not more danger.

Frames are in this folder, named by their shot number. Game time `gNNN` is `op=clock` seconds. Sounds are as `op=heard` named them, with their loudness.

## How I played

I read, in order: `docs/owner-notes.md`, the first twelve lines of `STATUS.md`, the header of `tools/proof/hand.ts` and the header of `remote-hand.sh`. I read nothing forbidden before this verdict was written (count 0). The browser ran on dinopark-w2 as `sf`, at 1280x800. Every move was decided from a screenshot and from `op=heard`. I held keys with keydown, wait and keyup.

Frame rates (`op=fps`): test page 60.7; compact outdoors 14.9 at g118; builder 1.28; sprawling outdoors 11.0 at g89 and 2.59 at g1073 (another stranger was playing on the same worker then).

## Park 1: compact, from the cut

| Count | Compact |
|---|---|
| Door to map in hands | door shut g~100, map g127: about 27 s, most of it my reading time |
| First thing switched on | relay at g383 (door + ~280 s; 145 s of that spent looking for a prompt) |
| First weapon | g1112, by sprinting past a SECURITY hut (door + ~1010 s). I never pressed E there |
| First shot | g1176, at nothing in the dark, to learn the rifle. It drew hiss:alarm, hiss, clack and three calls from the right. Nothing came |
| Did shooting matter / short of rounds | no / no (ammo bar full) |
| Longest hold | ~29 s at relay "03" (g896-925). Behind my back, hisses, calls, steps, then 3 animal.die and 2 member.die. Detail 5/6 to 3/6 |
| Longest stretch with no animal seen or heard | g~105 to g~606, about 8.3 minutes |
| Walks between things to do | door to relay 1: 283 s; relay 1 to relay 2: ~510 s; relay 2 to station: ~80 s |
| Anyone with me | Okafor seized by the claw in the scene ([004](004.jpg)); afterwards only a dead guard in blue next to a dead raptor ([092](092.jpg)). The portrait row went 5/6, 3/6, 1/6 |
| Ending | none by g1202; cut at 20 game minutes. Detail 1/6 |

Minute 2: run, shut the door, take the map. The words at the bottom said so. Minute 5: switch on whatever is under the red ◆⚡. I guessed that from the mark; no words said it. Minute 10: go to the white ∨ and the red ◆⚡ marks and hold E. I know this only from the marks and the edge chevron, and nothing says why or how many.

Timeline:

- g0-20 scene: the claw takes Okafor. A raptor stands in the grey room. "THE TUNNEL IS AHEAD: HOLD SHIFT AND W TO RUN." ([004](004.jpg))
- g39: I reached the door; it said "HOLD E TO SHUT THE DOOR." ([006](006.jpg)). I read for about 20 s, and by g55 I was back in the grey room facing EXIT ([008](008.jpg)). Nothing said I had been caught. E did nothing there.
- g~100 the door shut on the second run ([012](012.jpg)). The big striped dino was eating something at my feet ([014](014.jpg)). "PRESS E TO PICK UP THE MAP."
- g127 the map was in my hands ([015](015.jpg)): blue ink, numbered dots 1-4, a concentric ring at one end. I read it as errands in order and the ring as the destination. Just after taking it, the view pointed at the sky (this happened in both parks).
- g130-345 **L ~145 s.** A red edge chevron pointed at a hut with a lever. I held E 7 s at it and nothing happened, with no prompt. A red ◆⚡ hung over the same hut ([033](033.jpg)). "HOLD E" appeared only when I stood almost inside it ([045](045.jpg)).
- g367-383 the relay: a bar, five lamps lighting one by one, relay.breaker. The map ring then became hollow ([050](050.jpg)).
- g416-444 a white ∨ lined up with the STAFF door I had come out of ([054](054.jpg)), and I walked back into the tunnel. **L** about 30 s.
- g444-565 **B ~120 s:** walking round the staff hut, turning to read chevrons and the map. Only my own steps.
- g614-652 two silhouettes on the horizon near a second red ◆⚡, and animal.feed faint at 0.027. **A:** I crouch-walked toward it.
- g732 **A:** three upright raptors with glowing eyes, still and silent under the relay mark ([075](075.jpg), [078](078.jpg)). I stopped and watched 13 s. Then I walked among them and into one's head ([079](079.jpg)). After that they were statues to me.
- g800-896 an ice-cream stand and a queue rope I walked through. "HOLD E" appeared only from the lever side.
- g896-925 the hold at relay "03": the fight happened behind me, with one red flash ([088](088.jpg)), and 5/6 became 3/6. I turned and saw the bodies ([092](092.jpg)).
- g945-1001 **L ~55 s:** still "HOLD E". The attack had undone the hold and nothing said so. g1001-1033 I held again for ~22 s and got the breaker.
- g1082 **A:** walking to a far icon (a lamp and two lit windows), I heard hisses, calls, steps and "tell" from the left, and two more guards died (1/6). I sprinted ([100](100.jpg) shows the SECURITY hut with a rifle on its sign).
- g1112 rifle and flare in my hands, from station.refill and station.save as I ran past ([103](103.jpg)).
- g1176 **A:** after my one shot I turned to face the hissing on the right. g1202 I cut the park. I never saw a live animal move all night.

## Park 2: sprawling, in the builder, then B

The builder ([114](114.jpg), [115](115.jpg)) showed a bright island with one rectangular walk round a central wood, three numbered pens, two domes, blue security huts with a star, a lab, and the visitor center by the bridge. I took it for a tidy small zoo with one loop. Numbers: value $232.3M of $355.0M, fear 3.7, guests 1268, and "command center is too far from the headline". B opened the scene paused and a click started it.

| Count | Sprawling |
|---|---|
| Door to map in hands | g77 to g85: 8 s |
| First thing switched on | relay at g187 (door + 110 s); I knew from park 1 to stand at the lever side |
| First weapon | never. The SECURITY hut I reached was station.dead ([142](142.jpg)) |
| First shot | never |
| Did shooting matter / short of rounds | no rifle |
| Longest hold | ~27 s at the deck relay (g558-585), where the park 1 ambush repeated and detail went 5/6 to 3/6 ([161](161.jpg), [162](162.jpg)). Then 14 s, 10 s and 25 s more at the same box with all five lamps lit before the breaker came ([165](165.jpg)) |
| Longest stretch with no animal seen or heard | g~85 to g~271, about 3 minutes |
| Walks between things to do | door to relay 1: ~97 s; relay 1 to the dead station: ~150 s; station to relay 3: ~220 s; relay 3 to relay 2: more than 400 s, not reached |
| Anyone with me | no one seen. I heard three step.sprint at once on my right (0.1-0.3) each time I started or stopped sprinting, which I take for my detail running beside me unseen. The name ABARA appeared under a crossed face |
| Ending | none by g1066; cut for the clock. Detail 3/6 |

Minute 2: go to the red ◆⚡ by the door and hold E. I knew that from park 1. Minute 5: follow the red ∨. It led to a dead station, and I don't know what wakes it. Minute 10: switch on the relays numbered on the map. I know this only from the map dots and the marks over them.

Timeline:

- g77 door, g85 map ([123](123.jpg)): dots 1-3 far to the north, and my arrow in the south-east by rings of blue ink.
- g174-187 relay 1 ([128](128.jpg)). "HOLD M FOR THE MAP" appeared once on the way.
- g190-300 **L ~110 s:** red ◆⚡, a red bracket, a red ∨ and a red edge chevron led me in a loop back to the staff hut.
- g330-338 the red ∨ at a jeep and SECURITY hut ([141](141.jpg), [142](142.jpg)): station.dead, door.open, station.save. No rifle and no words.
- g467-506 **B ~60 s** in black grass, with a ◆⚡ that hardly grew.
- g558-585 the deck relay: the park 1 ambush again. This time I saw a raptor with red eyes at the edge of a red wash ([161](161.jpg)). I kept holding, so this was not an A.
- g586-658 three more holds: five lamps lit ([165](165.jpg)) but "HOLD E" stayed until the third.
- g660-800 **L ~140 s:** a red ∨ past a wreck ([171](171.jpg)) to a dome. I walked into the wall and slid inside it ([175](175.jpg)). E did nothing at the slab.
- g884-925 **A:** heavy animal.step from the right, rising from 0.30 to 0.74 over ~35 s, passing ahead and fading. I stopped and turned. Black grass and my raised hands ([186](186.jpg)).
- g947-1066 **L ~120 s:** the second relay's mark never came nearer. My hands were up against a pen fence (sign 01) that nothing named ([190](190.jpg), [194](194.jpg)). I cut at g1066.

## Findings in the order met

1. The scene's raptor catches you at the tunnel door if you read the prompt slowly, and puts you back in the grey room without a word (park 1, g39-55).
2. After you take the map, the view points at the sky (both parks, [016](016.jpg)).
3. The edge chevrons change colour (red, white) and seem to point at different things. Nothing says what either colour means.
4. "HOLD E" at a relay appears only within about a metre, and only on the lever side ([045](045.jpg)).
5. Several marks overlap with no key: ◆⚡ red or white, ∨ red or white, the bracket, and the lamp with a beam.
6. A white ∨ seen from the first relay lined up with the STAFF door, and the door let me back into the tunnel ([054](054.jpg)).
7. Raptors you can see stand motionless and silent, and the camera clips into them ([078](078.jpg), [079](079.jpg)).
8. The relay ambush plays out behind your back. Guards die and you see only bodies. The hold is undone without a word ([088](088.jpg), [092](092.jpg)).
9. A relay can show all five lamps lit and still need more holding ([165](165.jpg)).
10. The rifle is handed over by running past a station with no E, at minute 18.5 in compact. In sprawling the station was dead, with no explanation.
11. One shot at nothing drew hisses and calls, but no animal came into view.
12. Raised hands are the only sign that a fence or wall blocks you ([190](190.jpg)). In sprawling I walked inside a dome wall ([175](175.jpg)).
13. Heavy footsteps passing in the dark were the strongest fear of the night ([186](186.jpg)).
14. Your detail's sprint footsteps sound beside you when you sprint, but they are never seen.
15. Builder: Alt+Left did not go back to the test page in this browser, and the first click on "In the builder" did nothing while the page loaded.

## After the verdict: the two strangers before me, and R113 to R123

I read these only after everything above was written and committed (`3f87b612`). Strangers C and D played build `a44c42a8` / `0168bd22`; I played `c2f673c9`.

### Stranger C (`lane-proof/docs/play/breach-c`)

| Their finding | Me |
|---|---|
| Never short, never hurt; the guards emptied off-screen in bursts | **Met too.** 6 became 1 in compact and 6 became 3 in sprawling, two at a time, behind my back |
| A marks all from sound, none from an animal seen coming | **Met, with one exception.** My A marks were from sound or from still animals. Once in sprawling I saw a red-eyed raptor at the screen's edge during the ambush ([161](161.jpg)), but it never came at me |
| No rifle for a whole night; when it came, fired once | **Met too.** No rifle in sprawling. In compact it came at 18.5 min and I fired once, at nothing |
| B 20-24%, walking dark and holding E 30-40 s | **Met, smaller.** B 10% and 6%. My holds were 12-29 s |
| L from circling pen fences and a mark that vanishes up close | **Met too.** Hands up against the 01 pen fence for 2 min; the ◆⚡ vanished when its hut was on screen in compact |
| Change 1: see the raptors come and the guard step in, and shoot back | **Met the need.** Still off-screen |
| Change 2: the station names itself, gives the rifle on E, the first within two minutes | **Met the opposite of the last part.** The station gave the rifle with no E as I ran past, but at minute 18.5. In sprawling the station was dead |
| Change 3: something with teeth in the flashlight early, coming for me | **Not met.** Only the scene's dino at the door. Nothing came for me all night |
| Change 4: one line for what the night wants; each mark named once | **Met the need.** This is my change 2 |
| Change 5: the mark stays up to the box, the hold is short | **Met the need.** The mark vanished up close, and holds were 12-25 s with prompts only at a metre |

### Stranger D (`lane-proofb/docs/play/breach-d`)

| Their finding | Me |
|---|---|
| A handsome night walk between switches, a fright at the door, an unseen death | **Met, except the death.** I never died |
| Rounds unused, flare never thrown | **Met too.** |
| The fear that worked was seen (T. rex over the map at your feet) | **Met in kind.** The striped dino eating at my feet as I took the map ([014](014.jpg)) was strong. My best fears afterwards were heard |
| The rifle came after the packs had done their work | **Met too.** In compact four guards were dead before I had the rifle |
| The goal (four relays, then the H building) was told nowhere | **Met, and worse.** I never found the strongpoint or a lamp board at all, and never learned where the night ends |
| The detail is the biggest event and it happens off screen | **Met too.** |
| Neither night ended | **Met too.** |
| The two parks played as the same night | **Met too.** Even the deck ambush repeated almost to the second |
| Change 2: told the four relays at the door, with a count | **Not met.** I saw no count. The map dots were numbered, and one ring turned hollow after the first relay |
| Change 3: rifle before the first pack | **Met the opposite.** The packs always came before the rifle |
| Change 4: a death shows its killer; a barred door says what it waits for | **Met the second part.** A dead station with no word ([142](142.jpg)). I never died, so I can't speak to the first part |
| Change 5: something on every walk | **Met the need.** 8.3 empty minutes in compact |

### R113 to R123

| Ruling | Me |
|---|---|
| R113 animals where you go | **(a) Met:** the scene's big dino was in view at the door. **(b) Not met:** 8.3 minutes with nothing in compact, about 3 in sprawling. **(c) Met** at the raptor-deck relay in both parks; the other relays were silent. **(d) Detail count met** (4 and 2 spent); **ammunition not met** (I ended with a full rifle) |
| R114 the map says what the night asks | **Misread.** I saw numbered dots and a ring that turned hollow. I never saw a tick or the strongpoint board where the faces row is. I took a concentric ring for the end but never confirmed it. At minute 2 I could not answer from the map alone |
| R115 a hold is a stand | **Met in part.** Something came during the hold, and progress was kept (3 of 5 lamps). But the stand was fought by unseen guards behind me. The first silent relay still took 12-16 s, not "a few seconds". All five lamps lit with HOLD E still on read as broken |
| R116 the detail is with you from the door | **Met as written.** The faces row counted from the door, and I never had to collect anyone |
| R117 raptor packs every night | **Met as written.** The same pack at the deck relay in both parks |
| R118 six readings of 04 for the screens | **Never noticed.** I saw the builder for one minute |
| R119 a waking says where, in one line | **Never noticed.** I never died. When the tunnel caught me in compact, my next frame came 16 s later and showed no line |
| R120 the new core | **Never noticed.** That is the day half |
| R121 ammunition counted out | **Never noticed.** I fired once, and the bar looked full |
| R122 the rifle on the way to the second errand | **Misread** in compact: after relay 1 the white ∨ probably led toward the station, but I took it for the STAFF door and went to the next red ◆⚡ instead. **Met the opposite** in sprawling: the ∨ led to a dead station, and I was never armed |
| R123 a life is spent in front of you | **Not met on this build.** I never saw a guard step in, and the view never turned. Two lives went within half a second of each other, twice per park. The hold letting go by itself did happen in sprawling (it stopped at 3 of 5) |

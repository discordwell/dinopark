# Breach, stranger B (proof round 7, 2026-12-18)

## Verdict

1. Not yet a good survival horror shooter: two prebuilt parks, twenty minutes each, two switches thrown in each, no ending reached.
2. Survival: I was never short of anything and never close to dying; the detail took every blow, and on the sprawling park there was nothing to take a blow from. (In my own early run, night 3, my own dilophosaurs killed me four minutes after the map, with five of the detail "alive".)
3. Horror: two A marks in forty minutes, both on the exposed park (a feeding sound I steered around; a pack that came at my shot), none on the sprawling one.
4. Shooter: the rifle was for nothing on one night and for making things worse on the other; I fired four shots, one at a bush that called the pack, three into bodies.
5. Bored 21 % of the sprawling night and 23 % of the exposed one; lost 66 % and 40 %.
6. Best: the T. rex biting a raptor at the door ([exposed-088](exposed-088.jpg)); the six-lamp board that finally told me the goal ([sprawling-075](sprawling-075.jpg)); the pack in flare light after my shot ([exposed-142](exposed-142.jpg)).
7. Worst: holding E at a switch for up to a minute with nothing moving on screen ([exposed-130](exposed-130.jpg)); twenty minutes of dark lawns with no animal on the sprawling park ([sprawling-014](sprawling-014.jpg)); running into the sea because I could not read which way the map's red mark faced ([exposed-102](exposed-102.jpg)).
8. Change first: something alive and dangerous must cross your path before the first switch and between every two switches after it.
9. Then: tell the goal at the map ("six relays open the gate", with a count on screen); make holding E fill a bar and take the same few seconds wherever the prompt shows.
10. Then: make the map's "you" mark read at a glance and keep a marker for the next switch on screen; put the rifle in your hands at the door, so the first shot is at an animal.

The five changes, in order, as a player would meet them:

1. Within a minute of the door, and again between every two switches, an animal you can see or hear is between you and where you are going, and you have to wait, go round or shoot.
2. When you take the map, it says what opens the way out and how many of them there are, and a count on screen goes up each time one is done.
3. Holding E at a switch fills a bar in a few seconds, the same at every switch, from any side where "HOLD E" is shown.
4. The map's mark for you is an arrow you can read in one look, and a marker for the next switch stays on screen at any distance, so you are never walking with nothing to walk toward.
5. You carry the rifle out of the tunnel, and the first animal you meet is one you can shoot at, so the first shot is a choice and not a startle at a bush.

Played cold from the test door (`/test/`), built from `0350143b` on worker w4 (1280x800, 9 to 12.5
frames a second). Clock is the game's own (`op=clock`), in seconds since the attack began.

## Night 1: sprawling, from the cut

| clock | what happened | mark |
|---|---|---|
| 4 | Paused on the command room: CALDERA, BREACH, a guard waving ([frame](sprawling-002.jpg)). Clicked the view. | |
| 20 | Claws through the dome. HUD "YOUR DETAIL 5/6 ALIVE", first portrait crossed out. I took the detail for my bodyguards and the cross for the one the claw took. | |
| 30 | EXIT sign, "THE TUNNEL IS AHEAD: HOLD SHIFT AND W TO RUN" ([frame](sprawling-004.jpg)). | |
| 48 | "HOLD E TO SHUT THE DOOR". I let go of Shift and W and held E: at 62 I was back at the EXIT sign with the same line, no word why. | E did nothing (1) |
| 88 | Second try, W kept held, E held: the STAFF door shut ([frame](sprawling-007.jpg)), a roar and a death were heard, and with E still held the map was in my hands under 5 s later ([frame](sprawling-008.jpg)). I never saw the outside or the bite. | |
| 113 | Outside: night, rain, lamps, a red pixel diamond floating in the sky ([frame](sprawling-009.jpg)). First read: "go here". | |
| 120 | Map held: a circle zooms on me (red cone), blue ink rings around the circle's rim ([frame](sprawling-011.jpg)). First read: blue ink = broken things to fix (from the owner's notes; nothing on screen says it). | |
| 178-474 | Walked at the diamond; it hid when off screen. Dark lawns ([frame](sprawling-014.jpg)). A cabinet with a lightning sign and floating red corner brackets ([frame](sprawling-019.jpg)); red dashes on the horizon in every direction (first read: eyes; they never moved). Reached a red-lit viewing platform; the diamond vanished; a cage marked 01 behind it, E there did nothing ([frame](sprawling-030.jpg)). The map put every ring south of me: the diamond had led me away from them. | L 296 s, E did nothing (2) |
| 474 | "HOLD E" at a box with lightning and speaker signs and a red lever. Held E ~40 game s with the box at the edge of the view: hands on the lever, nothing ([frame](sprawling-040.jpg)). | B 90 s, E did nothing (3) |
| 602 | Turned to face the box squarely, held E ~9 s: `relay.on`, lever up, a lamp lit ([frame](sprawling-046.jpg)). First thing switched on. | |
| 615-741 | Diamond again, over a post with a teal figure lying at its foot ([frame](sprawling-050.jpg)). Second box, second `relay.on`. | |
| 745-905 | Diamond gone for good. Full circles show nothing. Walked dark lawns toward a white lamp-shaped icon. Learned the map's rings sit on the zoom circle's rim: pointers, not places. | B 160 s, L 355 s |
| 942 | A teal figure by a bench ([frame](sprawling-066.jpg)); lost it behind a signpost. | |
| 960-1100 | Bumped into posts and palms. A building with "+H+" arrows. | |
| 1100 | A barrier with red chevrons and a board of six lamps, 1 and 5 white, the rest red ([frame](sprawling-075.jpg)). Now I knew the goal: six relays open this gate. Game minute 18. | |
| 1184 | Stopped at twenty minutes, two relays of six, standing at the big ring ([frame](sprawling-080.jpg)). | |

Asked at minute 2: I think I should visit the blue rings; I know only from the owner's notes. At
minute 5: I follow the red diamond because it is the only made thing that looks like an
instruction. At minute 10: I am throwing switches the diamond finds, because the first one made a
sound; nothing says how many or what they open.

Counts: door to map in hand under 5 s (holding E took it); to the first thing switched on 509 s
(8.5 min); first weapon: a rifle was in my hands by 356, I never saw it picked up; first shot:
none, nothing to shoot; shooting never mattered. Walks between things: 8.5 min, 2.3 min, 6 min.
With me: the HUD says 5 of 6; I saw nobody alive, two teal figures lying still. No animal seen
or heard after the door (93). Never afraid: the animals did nothing because there were none to
meet. Ending not reached.

## Night 2: exposed, through the builder

A minute's look, as the owner would ([frame](exposed-082.jpg)): a bright, busy little park. Three
pens side by side in the middle (01 stegosaurus, 02 dilophosaurus, 03 T. rex), crowds on the walk,
a station by pen 01 and one by pen 03, the visitor center west, a lone purple dome far north-east
at the end of a path. Numbers: Fear 7.3, 2195 guests, "would add most: a diplodocus pen"
([frame](exposed-083.jpg)). I could not tell it was badly defended: the three fences look alike
at every zoom and nothing on screen points at a weakness. The only odd thing is the dome alone in
the meadow.

| clock | what happened | mark |
|---|---|---|
| 38 | Pressed B. Cut to the grey and red command room, a guard waving, "YOUR DETAIL 3/6" (5/6 on sprawling) ([frame](exposed-084.jpg)). Then nothing: no "Paused", no prompt, the clock running, for about 100 game s, until I clicked the view. | L 100 s |
| 142-160 | Claw, tunnel, door (W kept held this time). Outside, under a lamp, the T. rex bites a raptor in half in front of me ([frame](exposed-088.jpg)). The best moment of the day. | |
| 170-187 | "PRESS E TO PICK UP THE MAP" ([frame](exposed-089.jpg)). When the map came down the T. rex was gone from the walk. | |
| 235 | A box a few steps away, red diamond over it, held E ~10 s: `relay.on`. 48 s from the map. | |
| 240-610 | No diamond anywhere. Map: me in the north-east meadow by the dome, the rings far south-west ([frame](exposed-098.jpg)). Misread which end of the red shape is me and ran 20 s into the sea ([frame](exposed-102.jpg)). Turned, ran, found a white diamond: the relay I had already thrown ([frame](exposed-106.jpg)). Ran onto the orange ridge south-east. | L 370 s |
| 613-670 | Red diamond. On the way walked into a doorway: `door.barred`, `door.open`, `station.save`, a brown room, my two empty hands raised ([frame](exposed-114.jpg)). | |
| 680-755 | `animal.feed`, loud, every 3 s, close. Turned to look: a flowerbed, a dark Ferris wheel. Chose the relay on the far side to keep away from it. | A1 (heard) |
| 725-1010 | Second relay. "HOLD E" from the first step. Held E 11 s at the sign side ([frame](exposed-125.jpg)), 11 s at the lever ([frame](exposed-130.jpg)), 11 s after clicking the view: nothing moved. Then 30 s more: `relay.on`. About 60 s of holding against 9 to 10 s at the other three relays, and nothing on screen fills while you hold. | B 275 s, E did nothing (4, 5, 6) |
| 1110 | Ran at a lit SECURITY building; heard `station.refill`, `radio.chatter`, `station.save`, and a rifle and a lit flare were in my hands ([frame](exposed-140.jpg)). No words. First weapon at 18.5 minutes. | |
| 1141 | First shot, at a dark shape that was a bush. Answer: four hisses and two calls from the left. | |
| 1150 | Turned left: a raptor pack on top of me, red in the flare ([frame](exposed-142.jpg)). `pack.chitter`, three `animal.die`, three `member.shout`, two `member.die`; detail 3/6 to 1/6. I saw none of it happen: between two frames they arrived and lay dead ([frame](exposed-143.jpg)). Fired three more shots into the bodies ([frame](exposed-144.jpg)). | A2 (heard, then seen) |
| 1185 | Stopped at twenty minutes: two relays, detail 1/6, alive. 6.3 frames a second with the flare and the bodies on screen. | |

Asked at minute 2 (clock 120): get out of the tunnel and look at the map, because the words told
me to. At minute 5: find the red diamond, because the last one led to a switch, but I can't see
one. At minute 10: find the next switch; the map says the rings are south-west and I can't make
my feet go south-west.

Counts: door to map 27 s (the scene holds you); to the first thing switched on 48 s; first
weapon at 1110, from a station I walked into by chance; first shot at 1141, at a bush, and it
called a pack; shooting mattered once, and it made things worse. Walks between things: 0.8 min,
12.5 min (getting lost), 6 min. With me: three of six by the HUD; never saw one until two died
for me, unseen, in the dark. Ending not reached.

### The two nights side by side

| | sprawling, from the cut | exposed, through the builder |
|---|---|---|
| detail at start | 5/6 | 3/6 |
| map in hand | 93 | 187 (100 s stuck on the scene) |
| first switch | 602 | 235 |
| relays in 20 min | 2 | 2 |
| first weapon | by 356, unseen | 1110, at a station |
| shots fired | 0 | 4 |
| animals seen after the door | none | the T. rex at the door, a raptor pack |
| A marks | 0 | 2 |
| B, L (game s) | B 250, L 785 | B 275, L 470 |
| detail at the end | 5/6 | 1/6 |

Not the same night twice: the exposed park started me in the far north-east meadow by the dome,
gave me the T. rex at the door and a pack, and left me one of my six. It was the harder night, and
it was harder because the dome was out alone and I spent twelve minutes crossing to the rings,
not because of anything I could read as "badly defended" in the builder. Did the layout matter,
"they have to go around the park"? Yes, in walking: both nights were mostly walking between
switches a long way apart. But in neither did I see the park's pens or its animals on the way;
I walked lawns and paths in the dark. The sprawling night never gave me a threat at all.

## Findings, in the order met

1. builder: the test page labels its links with raw addresses (`park=sprawling&attack=1`); a person reads them, but the column heads carry the meaning.
2. gameplay: in the tunnel, letting go of W before holding E sent me back to the EXIT sign with the same line and no word of what happened (caught?).
3. gameplay: holding E to shut the door also took the map a second later; the outside and the bite went by unseen on the sprawling night.
4. look: the red diamond hides whenever it is off screen and is gone entirely between switches on both nights; for minutes at a time nothing on screen says where to go.
5. look: the map's "you" mark is a red cone with a dot; three times I read it backwards and walked the wrong way, once into the sea.
6. look: the blue ink rings sit on the rim of the map's zoom circle as pointers; I first read them as places.
7. gameplay: "HOLD E" shows near a relay whether or not holding will work; I held 40 s (sprawling) and 60 s (exposed) before it went, against 9 to 10 s at the other two. No bar.
8. gameplay: the rifle on the sprawling night appeared in my hands at an unknown moment; on the exposed night it came only at a station at 18.5 minutes, with no word.
9. actors: nobody of my detail was ever seen alive; two teal figures lying still on the sprawling night, and two deaths heard but not seen on the exposed night.
10. actors: the T. rex at the door was gone the moment the map came down.
11. gameplay: the sprawling park put no animal in my way in twenty minutes after the door.
12. builder: after B in the builder, the opening scene stood still on the waving guard for about 100 game s, with the clock running and no "Paused" or "click" line, until I clicked.
13. builder: in the builder I could not tell the exposed park was badly defended.
14. sound: `animal.feed` at full loudness every 3 s for minutes, from an animal I never found; it moved round me as I turned but never came closer or went away.
15. gameplay: walking into a station's doorway saved and refilled with only sounds; I did not know I had been in a station.
16. gameplay: my first shot, at a bush, called a pack that killed two of my detail before I saw it; the fight was over between two frames.
17. look: 6 to 12 frames a second on the worker; 6.3 with a flare and bodies on screen.

## Against the rulings and the fifth night (read after all of the above was written)

Before step 4 I read only what the brief allowed. One slip: I listed the folder names under
`docs/play/` (not their contents) when making this folder. I never printed a rule's position.

### Rulings R95 to R110, as I met them

- **R95 (the world leads): not met.** (a) First relay seen from the map: exposed yes (a few steps, red diamond over it, held about 10 s); sprawling no (8.5 minutes, the diamond led me north to a platform first). (b) Asks from any side: the prompt did, but the hold did not count from every side: two holds of 40 s and 60 s did nothing I could see before one went. (c) Light leads: never noticed. On the sprawling night six lights on a far pole came on one by one while I held E; I read them as my own progress, not as a way to walk. (d) Nothing answers E with nothing: not met; the 01 cage, three relay holds and the tunnel all answered E with nothing. (e) Not reached. Measure: relay inside 3 minutes and rifle inside 8 in both parks: exposed relay yes (0:48), rifle no (15:23); sprawling relay no (8:29), rifle "yes" at 4:23 only because it appeared in my hands without my noticing.
- **R96 (lone player faster): not tested**; I never lost the whole detail.
- **R97, R98, R103 to R107: builder and money, not part of the night.**
- **R99 (the night is a walk through the park you built): never noticed.** In forty minutes I never saw a pen, a fence with an animal behind it or a viewing point I knew for one, except the sprawling night's red platform. The walk was lawns, paths, lamps and props.
- **R100 (the bite cannot be skipped): misread / not as written on sprawling.** Holding E from the tunnel door, the map was in my hands about 1.5 s later and I never saw outside; on exposed, letting go of E, I got "PRESS E TO PICK UP THE MAP" and saw the bite.
- **R101 (the first switch is safe): as written.** Nothing came after either first relay.
- **R102 (the park's colours where light falls): half.** Banners, a market stall, a ticket kiosk kept some colour in lamplight; most of both nights was black and grey-green. The "level pair of eyes": the red dashes on the horizon, which I read as eyes at first sight and never saw move.
- **R108 (you do not see the detail): as written, and too well.** Never saw one alive; the moment of a member taking the hit fell between two frames at 6 fps, so I never saw anyone take one for me. Members lying where they fell: two teal figures on the sprawling night, which I did not know for mine.
- **R109 (the cut at any moment): as written**, from the builder by B, but the scene then waited for a click without saying so. The blue ink for what the generator added: never noticed.
- **R110 (one band for every park): not as written.** The exposed park's night was plainly harder than the sprawling one's (detail 3/6 at the start against 5/6, the pack, one of six left), and the sprawling one had no danger at all in twenty minutes. Its route did "go around the park", in the sense of long walks between far switches.

### The fifth night's counts beside mine

| from the map in hand | 5th A (thrill) | 5th B (careful) | 7th B sprawling | 7th B exposed |
|---|---|---|---|---|
| first thing switched on | 2:20 | 5:10 | 8:29 | 0:48 |
| weapon in hand | 4:40 | none in 15:00 | 4:23 (unseen) | 15:23 |
| first person with me | 6:30 | none | none seen | none seen |
| deaths | 1 | 3 | 0 | 0 |
| E that did nothing | 0 | 4 | 3 | 3 holds + 1 scene wait |
| frames a second | 2.4 | 2.4 | 9 to 12.5 | 6.3 to 12.5 |
| end reached | no | no | no | no |

The same three things as the fifth night: the hold at a relay that does not count with "HOLD E" on screen; the map's facing read backwards; the bite lost to an E held from the tunnel (on sprawling). What is new: on a prebuilt park the night can pass twenty minutes without one animal, and the reference "badly defended" park is the only one that frightened me.

## Night 3: the attack early, in a run of my own (`attack=key`)

From the test page's `attack=key` link: a new game at the Seed round ([frame](own-147.jpg)). As a
person would: picked the dilophosaurus ($7M), hunted for a place its large pen fit ("Touches a
building" over most of the lawn near the gate), put it down east of the lab ([frame](own-152.jpg)),
a viewing platform beside it (Thrill 4.8 of 3.0, [frame](own-155.jpg)), Present the demo, the
Funded card. 136 game seconds of building. Pressed B on the card.

The park the night gave me: my one pen and platform, plus what the test door added, said in a line
at the top: a command center, a walk, a strongpoint and a station, each with a grid position in
brackets ([frame](own-157.jpg); the positions are on the frame, not repeated here). The line sat
over the detail HUD. This time the opening ran without a click, the room tinted red.

| clock | what happened | mark |
|---|---|---|
| 150-187 | Tunnel, door (E let go), and outside my own dilophosaurus with a body in teal in its jaws under a lamp ([frame](own-158.jpg)). Map: three blue rings joined by ink, my tiny park in the middle ([frame](own-159.jpg)). | |
| 190-400 | No red diamond. Read the map's mark backwards twice more (ran east, away from the near ring, then back). Ran at the white lamp-shaped icon. | L 210 s |
| 400-411 | Passed a station's door (`door.barred`, `door.open`, `station.save`), then four hisses on the left, three calls, `pack.chitter`, and `player.die` eleven seconds after the first hiss. The last frame: three dilophosaurs, frills up, jaws open, filling the screen ([frame](own-171.jpg)). HUD still 5/6: nobody took that one for me. | A (heard, then seen), death 1 |
| 415 | Woke outside the station, star shield on its wall ([frame](own-172.jpg)), no word of what happened. Stopped here. | |

Did it play? Yes, and it was the most frightening four minutes of the day: my own animal at the
door, my own animals killing me at the first building. It was also short of a goal again: no
relay found, no diamond, the rifle never offered. Killed with five of six "alive" read as unfair:
the HUD promises five people who will take the hit, and none did.

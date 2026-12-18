# Breach, stranger K (round 14): the night, played cold

## The verdict in ten lines

1. **Survival:** yes in its shape. The six men are the lives, a death wakes me at the station, and when nobody is left the night begins again. I always knew how many lives I had left. In 28 minutes over two parks I never lit more than 2 of the 6 relays.
2. **Horror:** 20 A marks (13 exposed, 7 sprawling). The fear came at the relays, where a hiss turns into three calls and then a pack, and from the big blue and gold animal over a body. It drained away on every repeat walk.
3. **Shooter:** the rifle was for clearing a pack off me and my men so a relay hold could go on. Raptors close up were fair to hit; far or strafing ones were not. I ran dry once (918 s), and R did nothing.
4. **B and L:** exposed B 6.0 min of 19.1 (31 %), L 3.4 min (18 %); sprawling B 1.7 min of 8.8 (20 %), L 2.7 min (31 %).
5. **Best:** the shield-badge man standing between me and the pack for the whole relay-2 hold (`s-319-badge-man-guards-me.jpg`).
6. **Best:** the big blue and gold animal roaring over a body by the "18" sign as I died (`s-325-big-one-roars-death-3.jpg`), and the cut to Lindqvist between me and it (`x-147-lindqvist-still.jpg`).
7. **Best:** the pack fight at 880-903 s, raptors close enough to be fair, 6 kills and a man taking a hit in front of me (`x-213-pack-pile.jpg`).
8. **Worst:** minute 19 before I learned what the six relays open: a gate under the H with six lamps, beside the station, whose face I had never passed (`x-254-h-gate-six-lamps.jpg`).
9. **Worst:** dying with nothing on screen, 4 of 6 deaths exposed and 3 of 4 sprawling; 1.1 s from `animal.tell` to death (`x-157-death-4-ambush.jpg`).
10. **Worst:** holding E at a box that never answers: the dead box by the sprawling door, relay 2's one-spot zone, relay 6's 45 s (`s-263-dead-box-no-prompt.jpg`, `s-312-sign-side-no-prompt.jpg`).

## Five changes, in order

1. When the player lights the first relay, they see the H gate's lamp board with that lamp turning white, so they know in minute one what the six are for.
2. Every relay shows HOLD E from any side within arm's reach, and nothing that is not a job wears a relay's red diamond and lightning sign.
3. Whatever kills the player is on screen for at least a second first, and a cut to a still never ends in a death the player had no time to answer.
4. After a wake or a restart, the player is never more than about 20 s from the next unlit relay, so no minute of the night is a walk they have already made.
5. A relay hold keeps its progress through a hit on a man and shows its bar where the men in front cannot hide it.

Played on the unlinked `/test/` page at 60.6 frames a second (`op=fps`), through the remote hand. Night time is the sum of the stretches the game ran between my calls; the game was paused while I read each frame. Frames are in this folder: `x-NNN-*` are from the exposed park, `s-NNN-*` from the sprawling park.

Marks: **B** is 60 or more night seconds with nothing new, **L** is lost, **A** is afraid.

## The exposed park, "From the cut"

### Counts

| What | Night time |
|---|---|
| Played | 1145 s (19 min 5 s), stopped 55 s short of 20 min by my choice: what was left was a fourth walk to relay 6 |
| Cut to "CAUGHT" before I pressed anything | 9 s |
| Door shut (the first thing used: E held 3.5 s) | about 33 s |
| Door to map | about 3 s (map at 36 s, one E press) |
| First relay used | 46 s |
| First weapon (rifle and 30 rounds, by walking through the station) | 134 s |
| First shot | 205 s, at a raptor filling the screen: 3 shots, 2 `animal.die` |
| Deaths | 6: at 299, 343, 564, 622, 939 and 1020 s |
| Night restarts ("NOBODY LEFT. THE NIGHT BEGINS AGAIN") | 3: at 343, 622 and 1020 s |
| Best progress | 2 of 6 relays, twice; never alive at relays 2 to 5 with rounds |
| What the six relays are for, first understood | 1145 s (minute 19), at the gate under the H (`x-254`) |
| Time holding E | about 200 s: relay 1 about 10 s each of four times, relay 6 about 45 s each of three times, plus about 35 s of holds that did nothing (facing away, wrong side of a rope) |
| Longest stretch with no animal seen | about 76 s (1058 to 1134 s), with only `animal.feed` sounds, which I did not read as animals |
| Walking between jobs | door to relay 1 about 10 s; relay 1 to the station 47 to 71 s; station to relay 6 40 to 65 s; relay 6 to the shore 60 to 80 s |
| Rounds | ran out once: empty at 918 s, about 190 s after a refill, about 26 shots for about 8 kills that life. R did nothing |
| With me | my detail of six men (Okafor and Marsh die in the cut and at the door; Reyes, Lindqvist, Abara and a man with a shield badge later). They step in front of me and die taking the hits |
| B | 360 s of 1145 (31 %): 344-415, 622-727, 740-811, 1020-1134 (all repeat ground after a restart or a wake) |
| L | about 205 s of 1145 (18 %): 69-81, 217-248, 301-326, 667-727, 923-934, 997-1013, 1060-1110 |
| A | 13 marks (listed in the timeline) |

### The three questions

- **Minute 2:** switching on six numbered boxes, because the HUD shows six red dots and the first turned to an X when I held E.
- **Minute 5:** the same boxes, 2 of 6 done; I did not know what happens after six or what the H on the map is.
- **Minute 10:** boxes 2 to 5, by the white edge-arrow; still no idea what the six open, what the H is, or what the rifle is for beyond keeping raptors off.

### Timeline

- **0-9 s.** The claw scene. A dino portrait, CALDERA, BREACH, a guard waves, the claw rips the roof, Okafor crossed out (5/6). The test page said "about 14 seconds of scene", so I waited. At 9 s, before any key: a red screen, "CAUGHT. BACK AT THE EXIT SIGN", "THE TUNNEL IS AHEAD: HOLD SHIFT AND W TO RUN" (`x-003`). The first hold of Shift and W did nothing; the same hold worked later, so I read it as a freeze after the respawn.
- **26-36 s.** STAFF door: "HOLD E TO SHUT THE DOOR", 3.5 s. The view turns to the park: a big blue and gold animal stands over a body on the path, Marsh crossed out (4/6) (`x-011`). Then "PRESS E TO PICK UP THE MAP": a postcard, "CALDERA WISH YOU WERE HERE", blue ink marks 1 to 6, a circled H, a dark-blue claw shape I took for me (`x-013`). First reading of the six red HUD dots: six jobs, red is not done. H: a helipad, the way out.
- **40-66 s.** A white chevron hangs over a box with lightning and loudspeaker signs (`x-017`). HOLD E, 10 s in all; a lamp row fills; dot 1 becomes an X. A white arrow at the screen edge points to the next job (`x-022`). Nothing came.
- **70-81 s. L.** Held the map: after about 4 s a zoom circle opens, but its ink smears and I could not find myself (`x-027`). I followed the edge-arrow instead.
- **87-134 s.** 47 s of walking, nothing seen. Walking through a lit gateway gave me a rifle with no words: `station.refill`, `rifle.reload`, `station.save`, ammo ticks in five groups of six, a red diamond (`x-036`). I had not known a station was there.
- **171-217 s. A, A, A.** Relay 2's box: holding E started a hiss, then three calls, then a pack. A guard appeared beside the box and died (`x-052`). Turned left: a raptor filling the screen; my first shots killed two (`x-053`). Reyes fought one in front of me and died (`x-056`). 1/6 alive at 217 s.
- **217-248 s. L.** HOLD E showed and the hold sound played, but the box was out of view; 25 s of holding gave one lamp. Facing it, 12 s more lit it, and the X went on slot 6, not 2 (`x-068`): the numbers are names, not an order.
- **252-285 s.** A pair of purple eyes stays at eye height in front of me wherever I walk. A shot at them did nothing. Small orange-eyed animals hissed as I passed; shooting them did nothing I could see, and calls followed (`x-078`).
- **285-299 s. Death 1.** A raptor in my face, my last man died for me (0/6), I shot two. Then `player.die` with nothing seen: the big blue and gold animal, jaws over a body, a rifle on the grass (`x-084`). "YOU WAKE AT THE STATION", rounds back to 30, relays kept (`x-085`).
- **301-326 s. L.** The edge-arrow sat at the screen edge across an open field. The map's zoom circle showed a red arrowhead for me this time (`x-089`), the first time I knew where I was.
- **336-343 s. Death 2.** While I found a tool fault (a click after a turn swings the view back, `x-097`; reported, not a game finding), a raptor and compies closed in. "NOBODY LEFT. THE NIGHT BEGINS AGAIN": back at the door, all six dots red, no rifle, 4/6 (`x-100`). I learned the rule: the men are the lives.
- **344-415 s. B.** The same door, relay 1 (10.1 s), the same 50 s run to the station.
- **415-521 s. A.** Relay 6 again: a hiss from an animal I never found, three calls after about 12 s of holding, a pack. The shield-badge man stepped in front of me and took the hits (`x-124`). 10 shots, 2 kills; far raptors standing still were hard to hit. Relay 6 needs about 45 s of E every time.
- **521-564 s. A, A. Death 3.** Green-eyed animals by a fence, then orange-eyed hissers, then a pack; 8 shots, 3 kills, a raptor died in my face (`x-144`). I pressed F: a flare, and in the same instant the view cut to a still of Lindqvist between me and the big animal (`x-147`). About 1.5 s later I was dead, never having seen what killed me.
- **564-622 s. A. Death 4.** The same path. A hiss and three calls to the right; I sprinted on; 3.8 s later `animal.tell` on the left and within 1.1 s two raptors and death (`x-157`). Night 3 begins.
- **622-727 s. B, L.** Relay 1 again, lost 20 s to its rope (HOLD E only from one side). Then a 45 s loop back to the same rope because the edge-arrow pointed through a fence (`x-174`). Rifle at 727 s.
- **727-811 s. B.** Relay 6 for the third time, crouched. 45 s of E again. No pack came.
- **811-903 s. A, A.** Crouched past the green-eyed pair: no hiss. Shot twice at a palm frond I took for a raptor (`x-203`). The pack came: 12 shots, 6 kills, a man took a hit in front of me and lived (`x-209`), a pile of bodies with a man's face in it (`x-213`).
- **903-939 s. A, A. Death 5.** By the "04" sign, three raptors face on at once (`x-217`): 4 shots, 2 kills, the rifle empty. R did nothing. Abara died (1/6). The chevron hung over a red-lit tower behind a kiosk with a raptor eating Lindqvist in front of it (`x-223`). I ran past on the right and died, nothing seen.
- **940-1020 s. A. Death 6.** Woke at the station with 30 rounds and no men. Two kills on the promenade, the "03" sign, the kiosk again: no HOLD E there; the chevron moved to a pole behind a ringed red rail. Round to the right: a FEED stall, one orange-eyed animal, a rattle and five calls. While I shot at it, a pack of four came from the left (`x-240`). "NOBODY LEFT" (`x-241`): relays 1 and 6 undone.
- **1020-1145 s. B, L.** Relay 1 a fourth time: first from the rope side, 11 s of E for nothing (`x-244`); round to the sign side, lit. Then I ran into the sea (`x-247`), back into the relay, onto a barrier. At 1134 s the station; beside it a building drawn as a ghost outline with an H, and close up its gate with a board of six lamps, 1 to 6, lamp 1 white (`x-254`). That is the first time I knew what the relays are for.

## The sprawling park, "At the door"

This night was not cold: I knew from the first that relays open the H and that walking through the station gives the rifle. What follows is what the layout did to someone who knew that.

### Counts

| What | Night time |
|---|---|
| Played | 526 s (8 min 46 s), stopped by my choice, 11 min short of 20, at the second "NOBODY LEFT", to keep enough room to write this up |
| Door to map | 3 s; E did nothing until I looked down at the map and stepped up to it |
| First thing used | the box under the red diamond by the door at 7 s: 23 s of E with no prompt and no sound. It is not a job (the edge-arrow points away from it) |
| First relay lit | 91 s (about 21 s of E) |
| First weapon | 143 s |
| First shot | 164 s, at a raptor on Reyes in my face (`s-279`): 6 shots, 1 `animal.die` |
| Deaths | 4: at 185, 204, 498 and 525 s; three of them with nothing on screen |
| Night restarts | 2: at 204 s (not at the door: by an "04" sign) and at 526 s |
| Best progress | 2 of 6 relays (474 s) |
| Time holding E | about 130 s: relay 1 21 s and 15 s, relay 2 about 70 s, the dead box 23 s. About 55 s of that did nothing |
| Longest stretch with no animal seen | about 90 s (258 to 347 s): the dark field with the station in it |
| Walking between jobs | relay 1 to the station about 50 s across an empty dark field each time; station to relay 2 about 40 s |
| Rounds | never short: lowest about 22 of 30. Shooting mattered less than in the exposed park: the packs killed the men faster than I could turn |
| With me | the same detail of six. 4/6 to 0/6 in about 20 s at 164-185 s. The shield-badge man stood between me and the pack for the whole relay-2 hold (`s-319`) |
| B | about 103 s of 526 (20 %): 204-307, the repeat run after the restart |
| L | about 164 s of 526 (31 %): 7-48 (the dead box), 97-127 (a chevron that hardly grows), 204-240 (the arrow swinging behind me after the restart), 347-404 (finding where relay 2 takes E) |
| A | 7 marks |

### The questions

- **Minute 2:** find the station after relay 1, by the chevron over the dark field; I know because I did this in the exposed park.
- **Minute 5:** light relays 1 and 2 again after the restart; I know from the dots and the H gate I saw at minute 19 of the other park. Nothing on this night's screen told me.
- **Minute 10:** not reached.

### Timeline

- **0-48 s. L.** Paused at the door, the big animal eating ahead, the map at my feet (`s-256`). The map: marks 2 to 5 and the H clustered in the middle (`s-258`). The box under the red diamond by the door took no E from any side (`s-263`).
- **48-91 s.** The edge-arrow led to a second box: "HOLD E", about 21 s, lit, and "HOLD M FOR THE MAP" (`s-271`).
- **97-143 s. L.** A chevron far off over a dark field that hardly grew in 28 s of sprinting (`s-273`). M for 5 s: this time the zoom circle was clear, with a red arrowhead for me (`s-276`). The station was in the field: rifle at 143 s (`s-277`).
- **151-204 s. A, A. Deaths 1 and 2.** On the promenade: hiss, calls, then `animal.tell` all round and a raptor on Reyes in my face (`s-279`). The men died at 164, 166, 172 and 174 s. A turn of four drags took 10.9 s of night time (the hand, not the game) and I died, nothing seen. Woke at the station (`s-284`), ran on, a tell on the left, dead again: "NOBODY LEFT" (`s-286`).
- **204-307 s. B, L.** The restart put me by an "04" sign, not at the door. The arrow swung behind me three times; relay 1 again (`s-297`); the same dark field and station.
- **307-347 s.** Crouch-walking past the green-eyed pair: no hiss (`s-304`).
- **347-474 s. L, A, A.** Relay 2: the box under a red diamond with a red-lit pole beside it. From the back, the side and the sign side: 30 s of E, nothing (`s-312`). From the pole side, two or three steps to the right of the box: a hold bar, `relay.on`, a rattle, three calls (`s-315`). Jaws at my left while I held (`s-316`); Reyes died. The hold broke every time a man was hit or an animal told, for 0.6 to 2 s at a time. The shield-badge man stood between me and the pack throughout (`s-319`). Lit at 474 s (`s-322`). A horned animal stood by the FEED stall (`s-317-horned-by-feed`).
- **474-526 s. A, A. Deaths 3 and 4.** Men died, I got stuck on a barrier by an "18" sign, a horned silhouette on a ridge (`s-324`). A three-drag turn (6.9 s) and I was dead: the big blue and gold animal roaring over a body (`s-325`). Woke at a lit SECURITY kiosk (`s-326`). A fallen sign, a hiss, yips, two calls, a tell, and dead in 0.9 s. "NOBODY LEFT" (`s-330`).

### The two nights compared

- **Difficulty band.** Both nights sat at the hard end for me: 6 deaths in 19 min and 4 in under 9. The sprawling park killed sooner (first death at 185 s, against 299 s) and twice in 20 s, but its packs came at the relays and the promenade, the same places as in the exposed park.
- **Did the layout matter?** Yes, in two ways I could feel. The sprawling park puts the station across a dark, empty field about 50 s from relay 1, so every wake and restart costs a minute of nothing. And its relays take E only from one small spot, which in relay 2's case is beside the pole, not in front of the sign. The exposed park's relays are close together; its cost is relay 6's 45 s hold.
- **"They have to go around the park."** I did, and it was the dullest part of both nights: about a third of each night was walking ground I had already walked, after a wake or a restart.

## Findings

Each is what I met, the frame, and the lane I asked. "Tool" findings are about the remote hand, not the game, and are not counted as game findings.

### Gameplay

1. Waiting through the claw scene, as the test page's "about 14 seconds of scene" invites, ends in "CAUGHT. BACK AT THE EXIT SIGN" at 9 s before any key (`x-003`).
2. What the six relays open is shown only on the H gate's lamp board; I found it at minute 19 (`x-254`). Until then the map's H read as a helipad.
3. Relays take E from one small spot. Exposed relay 2 gave 1 lamp for 25 s held facing away; sprawling relay 2 took E only from the pole side, two or three steps right of the box (`s-312`, `s-315`). About 35 s (exposed) and 55 s (sprawling) of E did nothing.
4. The box under the red diamond by the sprawling door looks like a relay and takes no E from any side (`s-263`).
5. Exposed relay 6 takes about 45 s of E every time, against about 10 s for relay 1, three nights running.
6. A hold breaks for 0.6 to 2 s each time a man is hit or an animal tells, so a hold under attack barely moves.
7. Too fast to answer, seen more than three times: exposed deaths 1, 3, 4 and 5 and sprawling deaths 1, 2 and 4 came with nothing on screen; death 4 came 1.1 s after `animal.tell` (`x-157`), death 3 1.5 s after the cut to a still (`x-147`).
8. F threw a flare (`flare.throw`, `flare.burn`) that did nothing I could see.
9. R does nothing; rounds come back only at a station. I ran dry at 918 s, about 190 s after a refill.
10. Wakes and restarts make the player walk the same ground again: B was 31 % and 20 % of the two nights, almost all of it repeat walks.
11. The white edge-arrow points through fences and water: a 45 s loop back to the same rope (`x-174`), a run into the sea (`x-247`), and three swings behind me after the sprawling restart.
12. Shooting the orange-eyed hissers or the purple eyes did nothing visible, and a shot at a hisser seemed to start the calls.
13. Crouching past the green-eyed pair avoided the hiss and the pack twice (`s-304`). Nothing told me crouching does that.
14. The relay numbers are names, not an order (relay 6 lit second), while the map's numbers read as a route.
15. Each "NOBODY LEFT" undoes every relay lit; a restart after 16 minutes put me back at 0 of 6.

### Look

16. The aim dot is a grey speck one or two pixels wide; I lost it against dark animals.
17. The purple eyes sit at eye height in front of me wherever I walk and turn; I took them for a stalker, then for a screen marker (`x-078`).
18. A palm frond read as a raptor; I shot it twice (`x-203`).
19. The map's zoom circle smeared its ink the first time (`x-027`); the red arrowhead for me showed in two zooms of four (`x-089`, `s-276`).
20. The H building is drawn as a ghost outline from a distance (`x-254` close up); I did not read it as a place to go.
21. The red haze at the screen edge marks the side a threat is on; I learned it by night 3 and it helped.
22. The sprawling station sits unlit in a dark field; its chevron hardly grows in 28 s of sprinting (`s-273`).

### Actors

23. The detail stepping in front and dying is the best thing in the night (`x-056`, `x-124`, `s-319`).
24. The big blue and gold animal killed me unseen in the exposed park; seen, it is the best horror frame of both nights (`s-325`).
25. The men die fast: 4/6 to 0/6 in about 20 s on the sprawling promenade.
26. A horned herbivore stood by the FEED stall and on a ridge (`s-317`, `s-324`) and did nothing I saw.

### Sound

27. `animal.hiss:alarm`, then three `animal.call`, then the pack: the best warning in the game; I learned it by the second relay 6.
28. `animal.tell` comes about 1 s before a death: not long enough to turn.
29. `animal.feed` plays through the quiet stretches; I did not read it as an animal.
30. The relay hum played while the box was out of view and the bar was barely moving (exposed relay 2), so it told me the hold was going when it mostly was not.

### Builder

31. The sprawling park's station is about 50 s from relay 1 across an empty field, so each wake costs a minute; the exposed park's relays sit close together.
32. A box under a red diamond stands by the sprawling door and is not a job (see 4).
33. The packs gather at the same places every night (exposed relay 6 and the shore path, the sprawling promenade), so going around the park meant meeting them there.

### Tool (not game findings)

- A click after a turn sent the pointer back and the view swung back (`x-097`); I fired with down and up instead. Reported to the coordinator.
- A turn of three or four drags took 6.9 to 10.9 s of night time; sprawling deaths 1 and 3 came during such turns.

### Counted

- Forbidden reads before step 3: 0.
- Presses that did nothing: E at the sprawling door box (23 s), E on the wrong side of relays (about 35 s exposed, 30 s sprawling), R once, F once (no visible effect), a hold of Shift and W right after "CAUGHT".

## Against stranger J and against 05 (written after the verdict)

Read only after the verdict above was committed (`93e8a393`): `docs/play/breach-j/README.md` and `docs/design/05-night-core.md` sections 1 to 4 and 7. J played build `cf729681` on sprawling and compact; I played exposed and sprawling.

### J's 27 findings on my nights

| J | Finding, short | On my nights |
|---|---|---|
| 1 | A second death restarts the night with no words | **Opposite** for the words: "NOBODY LEFT. THE NIGHT BEGINS AGAIN" now says it, and I learned the rule from it. **Met** for the cost: every relay undone (my 15) |
| 2 | Relay 2 sends a new pack on every hold | **Not met.** Exposed relay 6 drew one pack on two nights of three; sprawling relay 2 one pack |
| 3 | `relay.on` at the first instant of a hold, the pack in 5 to 15 s | **Met.** Relay 6 hissed at once and called at about 12 s; sprawling relay 2 called within 5 s |
| 4 | Holds are uneven and nothing says how long | **Met.** Relay 1 about 10 s, relay 6 about 45 s (my 5) |
| 5 | Sprawling's first weapon at 16:30, a dead station | **Opposite.** Sprawling rifle at 143 s. A dead *box* by the door took its place (my 4) |
| 6 | Rounds never ran short | **Opposite** on exposed (dry at 918 s); **met** on sprawling (lowest 22 of 30) |
| 7 | A hold breaks when a guard is hit | **Met** (my 6) |
| 8 | The guards never showed as people beside me | **Opposite.** Men stepped in front of me in view and died there (`x-056`, `s-319`); they still never walked with me between fights |
| 9 | The chevron swings among obstacles | **Met.** The edge-arrow swung behind me and pointed through fences (my 11) |
| 10 | The map arrow's head and tail look alike | **Not met.** The red arrowhead read the right way when it showed |
| 11 | Pens look alike: FEED, number sign, red-lamp post | **Met.** FEED stalls, "03", "04", "18" signs and red-lit poles everywhere; I took a red-lit pole for a relay (`s-328-red-pole-not-a-relay`) |
| 12 | Shots unreadable, flash right of the dot | **Not met** for the offset; my close shots landed. **Met** in kind: the dot is a speck (my 16) |
| 13 | Teal and orange eyes, the best telling | **Partly met.** I saw purple, orange and green eyes and read the colours as kinds of animal, not as states; the purple pair acted as a screen marker (my 17) |
| 14 | The H door lamps, the clearest goal | **Met**, the moment I saw them; I saw them only at minute 19 (my 2) |
| 15 | Red barriers hid the way in | **Met.** The ringed red rail by the exposed kiosk, the rope at relay 1, the sprawling "18" barrier |
| 16 | The raptor in the face is the scariest thing | **Met** (`x-053`, `s-279`, `s-316`) |
| 17 | Raptors that stand and watch | **Met** once: three face-on by the "04" sign (`x-217`) |
| 18 | Unexplained figures | **Not met** (beyond the purple eyes) |
| 19 | Feeders at 40 m look like raptors | **Met** in kind: a palm frond (my 18) |
| 20 | A hidden raptor's repeated tell lets you find it | **Opposite.** For me the tell came about 1 s before a death (my 28) |
| 21 | `relay.on`, the loudest sound, every hold | **Met** at sprawling relay 2 |
| 22 | `station.save` plays with nothing on screen | **Met.** I walked through the exposed station unawares and came out with a rifle and a save |
| 23 | What a flare does is unclear | **Met** (my 8) |
| 24 | The hiss ladder is the best sound | **Met** (my 27) |
| 25 | The test page prints station positions | **Not met.** I saw no positions on the test page |
| 26 | E at the door before the prompt did nothing; a late hold sent J back | **Met** in kind: the cut ends in CAUGHT if you wait (my 1); E at the map did nothing until I looked down at it |
| 27 | Dead raptors from before the restart lay by relay 4 | **Not met** that I saw |

### 05's twelve rules against my best and worst moments

My worst: W8 (minute 19 before I knew what the relays open), W9 (deaths with nothing on screen), W10 (boxes that never answer). My best: B5 (the badge man guarding the hold), B6 (the big one over a body as I die), B7 (the fair pack fight).

| Rule | Verdict |
|---|---|
| 1. The rifle at the door; the first job calls nothing | **Neither.** It would cut the 47 to 71 s walk to the first rifle and the B after every restart (my 10), but touches none of the three worst |
| 2. One hit, one raptor; a window; the first stands in view before it leaps | **Mends W9.** A raptor in view before it leaps is the second on screen I never had |
| 3. A man for a raptor, in view | **Neither**, and it keeps B5: a man stepping in, in view, is what I liked most |
| 4. The truce: sight, crouch, hiss, settle | **Neither.** It is what I found by crouching past the green-eyed pair (my 13); it should be told, not found |
| 5. Noise: a shot wakes the nearest pack | **Neither.** It could cost B7 a little, since the fight I liked came from shooting into a pack |
| 6. Jobs: one act at a lever; red lamps for packs in earshot; the lead to a rack when low | **Neither** for W10 as written: "at a lever" does not say from where, and my boxes failed for that. The red lamps would have warned me off relay 6's pack, and the lead to a rack would have saved my empty rifle at 918 s |
| 7. K of M sockets on a door drawn in a corner of the screen | **Mends W8.** The goal on screen from the first second is my change 1 |
| 8. The big one: its call says how far; three hits turn it; a man feeds it | **Mends W9** for the big one's kills (deaths 1, 3 and sprawling 3), and **risks B6**: its dread came from not knowing where it was |
| 9. Large animals hold their ground and warn | **Neither.** The horned animal I saw did nothing; this would give it a job |
| 10. Stations: lit, safe inside, a rack gives once | **Neither** of the worst. "Lit" mends my 22 (the dark field's unlit station); "gives once" would have left me empty after my wakes on the exposed night |
| 11. The siren | **Neither.** I never reached the last socket |
| 12. The band: jobs nearest the door, then farthest apart; a 1,500 to 2,100 m walk | **Neither** of the three, and it pulls against my change 4: a long walk by design, after a wake or a restart, is my biggest B |

### Three of my findings 05 does not touch

- **3 and 4:** where a relay takes E. Rule 6 says "hold E at a lever" but not that any side within reach works, and a dead box wearing a relay's signs is not covered at all.
- **11:** the lead pointing through fences and water. Rule 6 says where the lead points, not that it leads round what is in the way.
- **16:** the aim dot is a speck. Section 3's "aimed against a window of seconds" needs a dot the player can see on a dark animal.

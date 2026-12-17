# The night's second stranger

Played 2026-12-17 on trunk at `03a8d81`, built with `pnpm build` and served with `vite preview`, in headless Chromium at 1280x800 with software WebGL (2.6 frames a second, load 18 to 23 on 8 threads). A scripted player built two parks on seed 2 and stopped at the IPO card (`.audit/states3.ts`): a thrill seeker's ($2.82B public, park A) and a careful one's ($378M public, park B). From the card's button on, every input was a real mouse or keyboard event sent by `tools/proof/hand.ts`, decided from the last frame and the sounds the page had played since the one before. I read the sound log after every stretch of at most 3.5 s of walking. In park B, from its first death on, a stretch stopped at once on any animal sound. Before playing I had read `docs/owner-notes.md`, STATUS's "Live" section and the first-timer write-up. STATUS describes the night's rules (the truce, the relays, the rifle, the strongpoint's light, the plan on the map), so I knew more than a stranger would. Frames are in this folder; the full runs are in `.audit/night4` (A) and `.audit/night5` (B) of lane/proof2.

I could not read the game clock, so game time below is wall time halved, the rate STATUS gives for this machine.

## What a stranger experienced

1. The opening is the best minute: the claw tears the roof and takes the man (`01`), the run, the door (`02`), the big one taking a small one outside (`03`), the map in my hands. It surprised me, and it read clearly both times.
2. After the map the night went quiet. In park A, 56 minutes of wall time (about 28 game minutes): no animal close enough to see, no hiss, nobody, nothing to pick up.
3. The map shows the man's plan, a double ring and three small rings (`05`), but it never told me which way I was facing. Twice I walked the opposite way to the one I meant.
4. For the first 25 minutes I wandered one corner of the park, blocked by guest rails (`10`) and walking into the same red-lit post with a hanging red arm five times (`08`, `11`). I could not tell what that post was.
5. The two most frightening moments were a dark figure with red that turned out to be flowers (`12`) and a red edge round the screen with nothing in it (`13`). Both were scares about nothing.
6. A white cross in the sky finally led me to the strongpoint (`14`, `15`), about 16 game minutes in. Its lit door did nothing: no prompt, no word, E did nothing (`16`). I did not learn why.
7. In park B I died three times in 11 game minutes. Each time I heard soft hissing on my right for about five seconds and then died, and the frame before each death showed nothing (`18`, `19`).
8. After each death I woke in the same dark field (`20`) with nothing to say what had happened. It felt arbitrary more than frightening.
9. I found no person, no rifle, no lit station, no relay I could use, and never understood that the animals leave you alone. The truce and the companion never reached me.
10. Of the 45 minutes I spent in the night, it was frightening for about one, during the opening. The rest was mostly dark and confusing, and quiet.

## Time per stretch

| Park | Stretch | Wall | Game (half of wall) |
| --- | --- | --- | --- |
| A | Bell to the map in hand (two tries at the door) | 17:28:32 to 17:30:48, 2.3 min | about 1.1 min |
| A | Wandering by the command center, the FEED deck and a viewing platform | 17:30:48 to 17:52, 21 min | about 10 min |
| A | Red edge, west lawn, first glimpse of the white cross | 17:52 to 17:56, 4 min | about 2 min |
| A | Walking to the white cross, the strongpoint door | 17:56 to 18:03, 7 min | about 3.5 min |
| A | North for the rings: back to the strongpoint once, an open gate, a pen with a pond, the FEED deck | 18:03 to 18:25, 22 min | about 11 min |
| A | Stopped: no death, no person, no rifle, no relay, no ending | 56 min | about 28 min |
| B | Bell to the map in hand (first try) | 18:24:43 to about 18:25:30 | about 0.4 min |
| B | Command center, gate 05, death 1 | to 18:35 | about 5 min |
| B | Along the guest rail, an open gate, death 2 | to 18:41 | about 3 min |
| B | Toward a white cross seen once, platform at an open gate, death 3 | to 18:44 | about 1.5 min |
| B | Stopped: three deaths, nothing found, no ending | 22 min | about 11 min |

I stopped park B at about 11 game minutes, not 30. By then it was giving the same three findings over and over (map, deaths, nothing found), and steps 3 to 5 needed the time.

## Findings, in the order met

Each finding has its frame, what I expected, what the game gave and what would have helped. The lane is in brackets.

1. **The opening works** [none]. `01-the-claw.jpg`, `02-door.jpg`, `03-the-bite-outside.jpg`. I expected a game over and got a body, a claw, a tunnel and a door. On park B the first try got through. One catch, on park A's first try: "HOLD E TO SHUT THE DOOR" was on screen while the door still looked far down the tunnel. I let go of W to hold E and was caught from behind; I never saw the raptor, only heard the chitter. On the second try I kept running and held E, and got through. A person learns "keep running and hold E" after one catch; the restart is quick.
2. **Six grey faces top left, never explained** [look]. `04-outside-six-grey-faces.jpg`. In park A six grey portraits sat in the corner from the first frame outside. Nothing said who they were or how a face would change. In park B no faces showed at all. I took them for the people I was supposed to find, but only because I had read STATUS.
3. **The map shows a plan, but not where I am or which way I face** [look]. `05-map-plan.jpg`, `06-map-zoom-hides-rings.jpg`, `07-map-arrow-8x.png`, `21-B-arrow-left-moved-up.jpg`. The first view of the map shows the park in day colours with a double ring and three small rings carrying blue scribbles, but no "you are here". After about three game seconds a circle grows over my place, and it covers exactly the rings near me. The circle's size and magnification were different every time I held the map. My marker is a small red triangle that is almost equilateral, so even at 8x I could not tell its tip from its base. In park B the marker pointed left while two fixes showed me moving up the map. What would have helped: a marker with an unmistakable point, the rings drawn over the zoom, and one fixed zoom. After the play I saw that look's round four (in `asks/ready.md`) makes the arrow "a notched head".
4. **Large mouse turns are cut short** [gameplay]. In park B a single 1400 px move barely turned me, while fourteen 100 px moves 300 ms apart turned me about 190 degrees (a full turn is about 2600 px in small steps). At this frame rate a person's quick flick comes in as one large movement per frame, so it turns less than they asked. All my early turns in park A were less than I meant, which is part of why I wandered. It may be a limit on how far the view can turn in one frame; I did not read the code.
5. **The most common object at night, I could not tell what it was** [art]. `08-red-post-cannot-tell.jpg`, `11-the-same-post-again.jpg`. It is a post with a red light on top and a red-and-white arm hanging diagonally, usually beside a jeep or a rail. I walked into it five times. Late in park A I decided it was an open pen gate: on the map I was standing in a pen's fence line, and walking past it took me into a pen. It never read as a gate, and nothing said a gate was open or what that meant.
6. **A mast with a caged red lamp and striped awnings** [art]. `09-mast-cannot-tell.jpg`. A relay, a feeding deck or a ride? I could not tell. No prompt came near it.
7. **Guest rails wall off the walk** [gameplay, look]. `10-guest-rail.jpg`. Red-and-white rails cross your way with no gap in sight, and walking into them just stops you. Most of my first 25 minutes went on rails, posts and platform legs.
8. **A figure in the dark is flowers** [art]. `12-figure-is-flowers.jpg`. A dark upright shape with red, standing still ahead: I stopped and watched it for two frames. It was red flowers under a palm. It gave a real start, but a false one: the scares in park A were all about nothing.
9. **A red edge with nothing there** [look]. `13-red-edge-nothing-there.jpg`. Twice in park A (on the west lawn, and at the strongpoint and the platform) the screen's edges went red for about two minutes. I turned all the way round and saw nothing, and heard only one faint animal call. Each time it ended with a musical sting and a faint roar, and the red went away. I never knew what it meant, or whether I had done something.
10. **The white cross leads to the strongpoint, but nothing says it is the way** [look]. `14-white-cross.jpg`, `15-strongpoint.jpg`. A white plus high in the sky, steady from far off, with a tall building and a lit tower under it. I followed it because it was the only thing in the sky that was not red, and because STATUS had told me. Other plus-shaped points, white and red, sit low all over the park, and I never knew which of them were eyes and which were lamps.
11. **The strongpoint's door does nothing and says nothing** [gameplay]. `16-strongpoint-door-nothing.jpg`. A lit doorway with a sign over it and two red lights on the wall beside it. No prompt came up, E did nothing, and no line appeared. I took it as locked and did not know what would open it. The two red lights may have meant "two things to fix" (I later guessed relays), but nothing linked them to anything I could find.
12. **In park B I could not see the strongpoint's light** [look]. `17-B-no-light-anywhere.jpg`. Two full turns from the east side showed no white cross. Once, a single white point low on the horizon; I turned to it and lost it after 18 seconds of walking.
13. **Three deaths, each heard and never seen** [gameplay, look]. `18-B-death-2-before.jpg`, `19-B-death-3-before-and-after.jpg`. Every death came in the same order: soft hisses on the right (loudness 0.056 to 0.097 in the sound log, against 0.200 for the death), then an animal call, a pack chitter and `player.die`. That took 8.8 s of wall time for death 1, 4.9 s for death 2 and 5.1 s for death 3, about 2.5 to 4.5 game seconds. Deaths 2 and 3 were near an open gate (a viewing platform's stairs in death 3), and death 1 on the way to gate 05. For death 2 I stopped and turned right within about 2 s of the first hiss, and the frame showed nothing but far points. For death 3 I sprinted left within about 2 s, and the death came before the sprint took. I did not understand why I died. I could not see any eyes, any animal or any warning pose. What would have helped: something to see before the bite, and a hiss loud enough to mean "this is serious".
14. **The waking is the same dark field, with nothing said** [gameplay, look]. `20-B-waking.jpg`. After each death I was standing in a dark field near the torn command center. Nothing marked the death (there may have been a turn and a red beat between my frames, but I did not catch one), and nothing said how many deaths I had left. It did not feel like a cost. It felt like "start again from over here".
15. **Silence** [gameplay]. In 56 minutes of park A I heard my own steps, two far animal steps, two far calls and the two stings, and nothing else alive. No animal came close enough to see after the opening, so I never saw an animal feeding, turning, warning or letting me pass. The truce never had a chance to show.
16. **Nothing found** [gameplay, look]. In both parks I found no person, no rifle, no lit station (no pair of lit panes), no relay that answered and no light I could turn on. The plan's small rings were where I was told to go, but when I got there I saw a FEED deck, viewing platforms and gates, and no station.

## When I understood the truce

I never did. In park A nothing alive came near me. In park B everything that hissed killed me about five seconds later. Nothing ever let me pass where I could see it.

## Every word I had to read

THE TUNNEL IS AHEAD: HOLD SHIFT AND W TO RUN. / HOLD E TO SHUT THE DOOR. / PRESS E TO PICK UP THE MAP. / W A S D TO WALK, THE MOUSE TO LOOK / HOLD M FOR THE MAP (on screen the whole time) / CALDERA WISH YOU WERE HERE (the map's header) / FEED, SAFETY, STAFF, EXIT and CALDERA RESERVE on signs, and gate numbers 04 and 05.

## Frames where I could not tell what I was looking at

`08` and `11` (the gate post), `09` (the mast), `12` left (the flowers), `13` (the red edge), `18` right (the frame before death 2), and `07` (my own marker on the map).

## Where it was frightening, dark, or confusing

Frightening: the claw and the run (both parks); two frames of the "figure" (`12`); the first red edge, for about a minute, until nothing came of it. Dark: most of park A, where nothing happened. Confusing: the map's marker, the gate posts and rails, the strongpoint door, and every death in park B.

## Against the first stranger's night, and the rulings (read after the above was written)

After writing everything above I read `docs/play/first-night/README.md`, the rulings R77 to R88 (`docs/design/03-rulings-from-the-owner.md`), and the asks addressed to me. While filing my asks I also saw look's round-four line in `asks/ready.md` (`96aee58`): the arrow "a notched head" and "the red edge a gradient toward the headline". That work is not in `03a8d81`, the trunk I played.

### The first stranger's 24 findings, for me

| # | Their finding | For me | What I saw |
| --- | --- | --- | --- |
| 1 | The cut is a complete surprise | same (good) | Both parks; the claw seen in B (`01`). |
| 2 | Raptor in front, words say "behind you" | gone | "THE TUNNEL IS AHEAD" with EXIT straight ahead after the grab. |
| 3 | The door is clear | same, with one catch | The prompt shows before the door is in reach (my 1). |
| 4 | The bite reads backwards in a careful park | gone | Big theropod over a small one in both parks (`03`). |
| 5 | Map on the ground, first E does nothing | gone | E held from the door picked the map up at once. |
| 6 | Map small at pickup, me nowhere | better | Fitted to the park, with the plan's rings (`05`); still no mark for me until the circle. |
| 7 | After the map the view points at the sky | gone | The ground and hands at once (`04`). |
| 8 | Nothing says what to do | better | The rings and the white cross got me to the strongpoint in A; its door then did nothing (my 11). |
| 9 | Animals unreadable | not met | No animal came near enough to see after the opening. |
| 10 | Lights alike, no landmarks | better in A, same in B | The white cross was a landmark in A; I could not find it in B, and the gate posts all look alike. |
| 11 | The circle is slow, the arrow too small | worse | The circle hides the rings near me, its scale changes, and the arrow misled me twice (my 3). |
| 12 | A lit security kiosk is empty | not met | I found no station, lit or dark. |
| 13 | Things I could not name | same | Gate posts, the mast, flowers (my 5, 6, 8). |
| 14 | Death with no warning | better | Hisses for 4.9 to 8.8 s of wall before each death; still nothing to see (my 13). |
| 15 | The relay: no word, E brings the pack | not met | I never found a relay. |
| 16 | Hisses heard too late | same | Same pacing limit. In B I stopped on the first sound and still died about 3 s later. |
| 17 | Chitter, silence, death | better | Outside, the chitter came only in the second before each death. |
| 18 | The red edge | same | Twice in A, nothing in sight, then a sting (my 9). |
| 19 | Six faces after the third death | same | Six grey faces from the first frame outside in A, none in B; still no meaning (my 2). |
| 20 | A reload sound at every death | gone | `player.die` alone at each of my deaths. |
| 21 | Killed while reading the map, 0.3 s | not met | I never died with the map up. |
| 22 | The chitter plays from the opening on | better | It still plays through the opening and the tunnel, where the raptor is. Outside it played only just before a death. |
| 23 | Watched an animal, died 0.6 s later | better | About 5 s of hiss first; but I never saw the animal. |
| 24 | The restart costs everything and says nothing | same | The same dark field each time, no word (my 14). |

In sum: 5 gone, 7 better, 7 the same (one of them only good), 1 worse and 4 not met.

### The rulings

- **R77, the first break lived through: never noticed.** I never found a member, so the moment never had a chance.
- **R78, R83 to R86: not part of the night.** One note on R83: the thrill park I was given rang the bell at $2.82B against $355M, the "five times" R83 rules out. That is the state of trunk `03a8d81`, before economy's change.
- **R79, one goal you can see: partly as written, partly misread.** The plan was on the map at pickup, as written: a double ring and three small rings (`05`). The strongpoint's light worked as written in park A: a white cross over it that I could walk to (`14`, `15`). In park B I could not find it from the east side (my 12). Misread: I went to the small rings expecting the lit, staffed stations R79 promises, and at a ring in A I found a FEED deck, a viewing platform and gates, and no station that I could see. R88 now says a staffed station near the door may be dark until its relay is on, which is exactly what I could not have known.
- **R80, see what kills you, wake where it makes sense: never noticed, apart from the rifle.** Three deaths, and none of my frames shows the view turned to an animal or a red beat; between my frames there was time for both, so I may have missed them. The waking was the command center's door as written ("before any station"), but nothing there reads as a door: it is a dark field. The faces: I saw six grey faces from the start in A and took them for the people to find, not for the lost. No rifle was heard, as written.
- **R81, nothing kills without warning: as written for sound, never noticed for sight.** Every death came 4.9 to 8.8 s of wall after the first hiss (about 2.5 to 4.5 game s), and the chitter came only from a pack that was coming. But the hiss was quiet (0.056 to 0.097 against 0.200 for a death), and I never saw a pose or a pair of eyes. That the map lowers on a warning I did not test.
- **R82, the bite is the big one's: as written,** in both parks.
- **R87, R88 (after my build): not experienced.** I never found a relay. They describe the route I was missing: relay, then station, then strongpoint.

What this table says to act on, in my order: the map's marker and zoom (11, worse); something to see before a death (14, 23, still unseen); a way into the strongpoint, or a sign of why it is shut (new); what the stations and relays look like from outside (12, 15, not met because I never found one); and the waking (24).

## The same parks, later

Played again after steps 1 to 4, on lane/proof2 at `3a1b38d` (trunk `33b4c97` merged in, with art's doors). I rebuilt, made the two states again with `.audit/states3.ts` (the same parks: $2.82B and $378M) and played from the card's button with the same tools. I knew the opening and the map by now, so these are a third night, not a stranger's. The stretches are shorter than the second night's, so the counts below are given with their length. Game time is again half the wall time. The full runs are in `.audit/night6` (A), `.audit/night7` and `.audit/night8` (B, two tries from the bell).

| | A, second night | A, later | B, second night | B, later |
| --- | --- | --- | --- | --- |
| Played, wall (about game) | 56 min (28) | 12.3 min (6) | 22 min (11) | 8.0 + 8.0 min, two tries (4 + 4) |
| Deaths | 0 | 0 | 3 | 1 (second try, 4.0 min after the bell) |
| Deaths seen coming | none to see | none to see | 0 of 3 seen; each heard 4.9 to 8.8 s before | 1 of 1: heard 10.5 s before, the animal seen about 4 s before (`25`) |
| Animals seen before any sound | none | none | none | two packs, one in each try (`24`), and I backed away from both |
| First station | none found | a SECURITY kiosk at 2.4 min (`station.save` as I walked past, `22`); inside, an empty locker (`23`) | none found | none found |
| Minutes to the first rifle | not reached | not reached | not reached | not reached |
| First member | not reached | not reached | not reached | not reached |
| First relay | not reached | not reached | not reached | not reached |
| An ending | no | no | no | no |

The first second-night death in B came at 10.5 min wall. The later tries ran 8.0 min each, so the drop from three deaths to one is not a like-for-like count. What did change is how the deaths came. On the second night every death was a hiss from the right and nothing to see. Later, both packs in B were in view before I heard them (`24`: a dilophosaurus pack with its red frills). The one death came from a pack I had not seen: I stopped at the first hiss, turned toward it, and saw it before it reached me (`25`).

New this time:

- **The map remembers the packs.** After my death in B the map showed blue scribbles at the centre ring, where the packs had been (`26`). I had not seen them on it before.
- **A station saves you without saying so.** In A, `station.save` played twice as I walked past a building. I learned it was a station only by going round the SECURITY kiosk to its open side. Inside was an empty locker with a hanger and a bench, with no word and no prompt, and E did nothing. A person would not know whether the rifle was taken, never there, or somewhere else.
- **"PRESS E TO PICK UP THE MAP" while E does nothing.** In B's first try I stood still after the door. Two presses of E did nothing while the prompt stayed up. A step forward and E worked. The map beat shows the prompt from its start, and E takes the map only within reach of it (`src/core/breach/opening.ts`, `afterTheDoor`). Sent to opening.
- **The map's arrow is still unreliable.** In B it agreed with the way I walked twice, then pointed the opposite way after a walk of 12 s. I still navigated mostly by trial walks and checking the map.
- **Where a death sends you.** I woke at the command center, where the map had been. In B I had passed no station, so that was the door save, as R12 says, and nothing on screen said so.

## The fourth night

Played on lane/proof2 at `5292b8d` (trunk `d1cbe74`, which holds the published night `7522b8b`, merged in). I rebuilt, made the same two states with `.audit/states3.ts` (seed 2: $2.82B for A, $378M for B) and played from the card's button with `tools/proof/hand.ts`, reading the sound log after every stretch of at most 3.5 s. Like the third night, this is not a stranger's night: I had played the opening and the map before. The full runs are in `.audit/night9` (A) and `.audit/night10` (B).

The machine was busier than on any earlier night: load 25 to 48 on 8 threads, and 3.5 frames a second at 22:16 and 22:49 (13.3 at 22:35, when the load fell to 25). The game loop runs at most 0.25 game seconds per drawn frame (`src/game/tech/loop.ts`), so at 3.5 frames a second the game runs at about 0.87 of wall time, and at 2 frames a second at half. I could not read the game clock, so the game times below are a range.

| | A, second night | A, third | A, fourth | B, second night | B, third | B, fourth |
| --- | --- | --- | --- | --- | --- | --- |
| Played, wall (about game) | 56 min (28) | 12.3 min (6) | 29.8 min (15 to 26) | 22 min (11) | 8.0 + 8.0 min (4 + 4) | 16.8 min (15 to 17) |
| Deaths | 0 | 0 | 0 | 3 | 1 | 1 (4.8 min after the bell) |
| Deaths seen coming | none to see | none to see | none to see | 0 of 3; each heard 4.9 to 8.8 s before | 1 of 1: heard 10.5 s, seen about 4 s before | 1 of 1, barely: heard 10.1 s before, two heads with eyes in the last frame, under a second before (`32`) |
| Animals seen before any sound | none | none | none | none | two packs | none after the opening; two raptors in the open just outside the door (`31`) |
| First station | none found | a SECURITY kiosk at 2.4 min | `station.save` heard on the left at about 6 min; a dark kiosk with a shield, no prompt, E did nothing | none found | none found | none found |
| Minutes to the first rifle | not reached | not reached | not reached | not reached | not reached | not reached |
| First member | not reached | not reached | not reached | not reached | not reached | not reached |
| First relay | not reached | not reached | not reached | not reached | not reached | not reached |
| Reached the strongpoint | about 16 game min, door did nothing | no | its wall at 28.5 min wall: a warning box with two red lamps, no door found, no prompt (`30`) | no | no | beside it on the map at 16 min wall; not found on screen |
| An ending | no | no | no | no | no | no |

Better than the earlier nights:

- **The map is taken with the first press.** In both parks "PRESS E TO PICK UP THE MAP." came up as I came out of the door, and one press took the map. On the third night two presses did nothing while the line was up.
- **The map's arrow agreed with my walks every time** I held the map for 4 s or more (I raised it 16 times in each park). I still turned the wrong way twice in A. Facing south on the map, my left is the map's right, and I turned by the screen.
- **The hiss now sounds like a threat.** The five hisses before B's death were at loudness 0.24, louder than the death itself (0.20). On the second night they were 0.06 to 0.10. I heard them for 10 s and kept walking toward the kiosk anyway: they came from ahead, where the frames showed only the lit kiosk until the last one.

Still not met, or worse:

- **Nothing to do yet.** In about 47 minutes of wall time over the two parks I saw no prompt after the map, found no rifle, member or relay, and turned nothing on. The red-lit posts with hanging arms (gates), the masts and the kiosks gave no prompt and E did nothing at each.
- **The map's first look is a tangle** (`27`). For about 1.5 s after raising it, the plan and the notes overlap into one knot of blue ink, with no arrow. Then the circle comes and the rings are clean. A quick glance at the map is no use.
- **Plants still read as people** (`28`). In A, two upright red-lit shapes beside a kiosk were the spiky red-topped plants. I walked about 20 m toward them.
- **The strongpoint still has no door I could find** (`30`). In A I walked down its lit side: a warning box with two red lamps and two lightning signs, a plate, a lit tower. No door, no prompt.
- **A wall cuts the held map** (`29`). Standing against a building, a dark vertical band ran down the map where the wall passed through it.
- **The camera goes inside a broken gate arm** (`33`). In B, walking into the hanging arm of an open gate put the view inside its grey slab for a frame.
- **A red ring on the map, never explained** (`34`). Near the strongpoint in B, a red ring appeared beside my arrow. Every other mark is blue.
- **The waking is still unexplained.** B's death left no word, and I woke at the map's spot with the map and its notes. The notes now included blue scribbles where I had died.

One correction to the second night: finding 4 ("Large mouse turns are cut short", sent to gameplay) was my tool, not the game. `hand.ts` turns by moving the pointer, and the pointer keeps its absolute position. Once a turn takes it past the window's edge, the page gets no `mousemove` for the part outside. Measured in a bare page with the same Playwright: a 1100 px move from x 940 delivered 325 px, and the next two moves outside the window delivered none. The game adds every pixel it gets to the next tick's yaw (`src/game/tech/input.ts`, `src/core/breach/player.ts`) and caps nothing. My turns on this night were affected too.

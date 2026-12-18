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

# The fifth night

Played 2026-12-18 by the lane's fifth stranger on `2df22c1` (trunk `08e3a13` with the gameplay lane's newest night) plus two fixes to the driver (`1a6bc5c`, `3019c2a`: a turn now goes as drags that stay on the page, and the sounds heard are the game's own cue names). Same two parks as before: seed 2 by `.audit/states3.ts`, A the thrill seeker's ($1.24B, public) and B the careful one's, which now misses the bell twice ("The park is sold", $333M of $355M) and goes on with "Go to opening day". Headless Chromium at 1280x800, software WebGL, 2.4 frames a second at load 46 on 8 threads; every input a real key or mouse event from `tools/proof/hand.ts`, decided from the last frame and the sounds listed since the one before (one frame about every 20 s of wall time). Times are the game's own clock (`op=clock`, which reads the clock and nothing else), counted from the map in hand, good to about 10 s. Before playing I had read the owner's notes, STATUS down to the end of "Live" (which describes relays, the rifle, the truce and the strongpoint), this file's first section, and, by mistake, the tail of the lane's notes file, which holds the fourth night's notes (red stacked pairs as dead relays, a kiosk station, the strongpoint wall). I never printed a position. Frames: [`docs/play/fifth-night/`](../fifth-night/); full runs in `.audit/night11` (A) and `.audit/night12` (B).

1. In A the night led: box switched on at 2:20 from the map, rifle at 4:40, a member with me by 6:30. That meets R95's measure in A.
2. In B it did not: the box took 5:10, most of it holding E on the side where nothing asked, and its horn woke a pack that killed me 15 s later; no rifle, no member, three deaths in 15 minutes, none seen.
3. The blue ink is now a route I followed without thinking. Each stop in A gave me something, so by five minutes I believed the double ring was where the night ends.
4. Neither park got me to the double ring. In A I misread the map's facing twice and ended east of it; in B packs on the line killed me twice.
5. The first relay was 90 degrees to the right of where the map left me in A, out of the first frame; in B it stood ahead in plain view.
6. A's box asked "HOLD E" only from beside its leg; walked into, it asked nothing. B's asked only from its right side, never from the front, and its six pips sit above it, out of view where the prompt shows.
7. B's station, the ring on the man's route, stayed shut after its relay was on: a member behind bars, a hand lamp behind shutters, a lightning plate like the relay's, and E answered with a barred-door sound and no word.
8. In A a member walked behind me and I learnt it only from "E: WAIT HERE". Later loud hissing, two members dying and a member's face filling the frame came and went without my seeing one animal; I did not take it for someone dying for me. The death 2 minutes later I took for bad luck.
9. Every death came after a hiss I heard (5 to 100 s before); I saw what killed me once, as a dark raptor shape on the red beat.
10. Holding E from the tunnel through the door picks up the map at once, so I never saw the bite outside or the animal looking at me: the truce's first scene was a map.

## Counts, in game time from the map in hand

| | Park A (thrill, $1.24B) | Park B (careful, sold) |
|---|---|---|
| Bell to map | 1:30 (caught twice in the tunnel) | 0:20 |
| Map to the first thing switched on | 2:20 (relay) | 5:10 (relay) |
| Map to a weapon in hand | 4:40 (rifle and flare at the station, no E) | none in 15:00 |
| Map to the first person with me | 6:30 ("E: WAIT HERE"), seen 6:55 | none; one behind bars at 9:00 |
| Map to where the night ends | not reached (double ring about a sixth of the map away at 15:00) | not reached (two thirds of the way from the ring at 14:00) |
| Deaths | 1, at 14:40 (after the 15 minutes from the bell) | 3, at 5:25, 10:20, 14:10 |
| Presses of E that seemed to do nothing | 0 | 4 (three holds at the relay, one at the station) |
| Inputs (driver log) | 58 frames, 56 key holds, 20 turns | 62 frames, 49 key holds, 24 turns, 1 key press |

## Deaths, and what I believed killed me

- **A, 14:40.** A sting, then a faint roar to the right, then 30 s later death. On the red beat a dark raptor shape stood about 10 m ahead (`15`). I believed: a raptor in the dark that I walked into. Two minutes earlier I had heard a hiss loud enough to drop the map, two members die and a member shout (`14`); I did not connect the two.
- **B, 5:25.** The relay's horn and five loud hisses to the right in the same instant; I turned to look (one 20-second move for my driver) and was dead. I believed: the pack the relay woke.
- **B, 10:20.** Hisses to the left, a call; I veered right and walked on; chitter and death 15 s after the first hiss. I believed: a pack on the man's line west of the station.
- **B, 14:10.** Sprinting along the line: hisses to the right, a call, a step, chitter, death about 5 s after the first hiss. Woke by the station and heard hissing again at once. I believed: the same pack, and that sprinting brought it.

## When I did not know what to do next

- **A, 0:00 to 0:45.** The map showed me inside the blot, but the frame after it showed only red dashes and far red pairs. A look round in quarter turns found the box to my right. What ended it: turning.
- **A, 0:50.** Walked into the box: no prompt. One step back: "HOLD E". What ended it: backing off.
- **A, 5:30 to 6:30.** After the rifle I turned to follow the ink and faced into the station's rack room; two looks at the map. What ended it: the map's wedge.
- **A, 8:00 to 12:00.** I read the map's wedge against the whole-park view and the zoom circle and turned the wrong way twice; a dark room (heard a barred door and a save), a pen gate, a long arched pen fence across the way (`13`). What ended it: nothing; the 15 minutes.
- **A, 12:25.** Hiss, two member deaths, a face in the frame, then nothing to see. What ended it: walking on.
- **B, 0:30 to 3:10.** I walked toward the red pair, past the box; the map said I was still in the blot; I turned 180 degrees and back and lost the box. What ended it: the red pair over the box, found again.
- **B, 3:10 to 5:10.** At the box: no prompt from the front at any distance, "HOLD E" only beside its right leg; two holds of 7 and 9 s of game time did nothing I could see. Backing off showed four or five pips lit above the box (`19`). What ended it: a third hold beside the leg.
- **B, 7:30 to 10:00.** At the station: a member behind bars, no door, no prompt; E at the plate gave a barred-door sound. I mistook a jeep and a red-lamp post for a person with a lamp (`21`, `22`). What ended it: giving up and walking on toward the double ring.

## After five minutes

- **A:** "I am following the man's blue ink: I switched on the box in the blot, walked the line to the single ring and got a rifle there, and the line goes on to the double ring, which is where the night ends. I know because each stop on the ink has given me something."
- **B:** "I am trying to switch on the box in the blot so that I can go on along the line. I know only from park A; here the box gives me nothing I can see."

Did I understand that the animals leave you alone? Not from the play. In A I saw no animal for 14 minutes and put it down to the dark. In B every animal I met killed me. What I knew of a truce I knew from STATUS before I started.

## What I thought each light, mark and sound meant when I first met it

- **Red dashes in rows at eye height:** a fence or a cordon. (STATUS: a fence breathing red. Right.)
- **Two red lights stacked on a post:** a dead relay. I knew this from the fourth night's notes, so it was not a first reading.
- **Two pale lit panes in the dark:** a lit window with someone at it. They led to A's station. Right.
- **A white lamp with a cone under a flat cap:** a walk lamp. Later, a lit relay looked the same to me, and in B I could not tell my own relay from a lamp.
- **A white T on a post:** a lamp. I never went to one.
- **A red bracket "[ ]" far off (A `10`, B `09`):** I did not know. It never came near.
- **The red lightning triangle:** a power box to switch on. Right on the relay. Wrong on B's station, where the same plate was not something I could use.
- **The column of white squares above the box:** progress, once I saw it from three metres back. I never saw it while holding E.
- **The blue blot, ring and double ring:** a route: switch here, go there, end there. The blot became a filled dot once its relay was on. The blue squiggles round B's station I took for "broken here".
- **Hiss:** danger near and turned toward me. Right, but in four cases out of four it was followed by death or by members dying.
- **relay.on (the loudest sound of the night):** something big switched on. Right.
- **station.save with door.open and door.barred, together, near a station:** a door opening; then, at the barred one, locked. A save heard at a door I could not open was a mixed message.
- **sting.strike:** I did not know. Nothing visible came with it, 30 s before A's death.
- **radio.rollCall at the map:** someone calling on a radio. I never learnt who.

## Findings, in the order met

1. **The tunnel catches you if you stop to hold E** (A `03b`). I released Shift+W at "HOLD E TO SHUT THE DOOR." and held E: caught, twice. Holding E while still running went through. → gameplay (whether the hold should start while moving, or the prompt say "keep running").
2. **E held through the door picks up the map at once** (A `05`, B `05b`). The map comes up before you see the outside, the bite or the animal that looks at you. → gameplay (the pickup could need a fresh press).
3. **A's first relay was out of the first frame** (A `04`, `06`): 90 degrees right of the view the map leaves you in. B's was ahead in plain view (`17`). → look.
4. **The relay asks from one side only** (A `06`, B `18`, `19`). Pressed against it: nothing. From the front: nothing at any distance. Beside one leg: "HOLD E". → gameplay (R95: from any side).
5. **The hold's pips are out of sight where the prompt is** (B `19`). Holding E there shows nothing changing; the prompt goes and nothing replaces it. → look.
6. **A's rifle came by walking into the station** (A `09`): no prompt, no word; rifle and flare were in my hands. Good; I would not have known what to press.
7. **A member joins without being seen** (A `10`, `11`): "E: WAIT HERE" was the first sign. → look (a member stepping out of the station into view).
8. **The map's facing is hard to read against its two views** (A `16`): the wedge on the whole park and on the zoom circle; I turned the wrong way twice and spent four minutes east of the route. → look.
9. **Pens and gate arms still stop the walk** (A `13`, B gate arm at 12:00). → gameplay.
10. **The companion moment went past unrecognised** (A `14`): loud hiss, member shout, two member deaths and a face in the frame, no animal seen. → look (the animals the member dies to must be seen; the fall must read as a fall).
11. **What killed me was seen once, faintly** (A `15`). B's three deaths had no frame with an animal in it. My driver takes a frame every 20 s of wall time, so a turn to the killer may have happened between frames. → look, with that caveat.
12. **B's relay horn and the pack's hiss start in the same instant** (B, 5:10), and the pack killed me 15 s later at the relay. → sound (the horn hides the warning), gameplay (R87: the pack searches the relay, and I was at it).
13. **B's station stays shut after its relay is on** (B `21`, `22`): a member behind bars, a hand lamp behind shutters, a lightning plate under the shutters, E answers with a barred-door sound. No word or mark says what it waits for. → gameplay; art (the plate reads as the relay's box).
14. **The strongpoint's sweep was never seen** in either park, nor the white light over it. → look.
15. **The regulation sign stands at B's station** (`23`): "Regulations require a security station located within 500m of all public areas." The only words of the night I read with pleasure.
16. **The careful park now misses the bell twice** and the card says "you keep no stake" before "Go to opening day". The night that follows is the same night. → economy (whether that is the ending it should be).

## Against the four nights before, and the rulings (read after the above was written)

After writing everything above I read rulings R79 to R98 and the earlier nights in `docs/play/first-night/` and this file. As said at the top, I had already seen the fourth night's notes; a few frame names of the second night also caught my eye while I copied frames.

### The counts beside the fourth night's

| | A, fourth | A, fifth | B, fourth | B, fifth |
| --- | --- | --- | --- | --- |
| Build | `5292b8d` (night `7522b8b`) | `2df22c1` | `5292b8d` | `2df22c1` |
| Park | $2.82B public | $1.24B public | $378M public | $333M, sold |
| Played, game time | 15 to 26 min (no clock) | 16.5 min from the bell | 15 to 17 min (no clock) | 14.7 min from the bell |
| Map to the first thing switched on | never | 2:20 | never | 5:10 |
| Map to a weapon in hand | never | 4:40 | never | never |
| Map to the first person with me | never | 6:30 | never | never (one behind bars at 9:00) |
| Map to where the night ends | its wall at about 28 min wall, no door | not reached | beside it on the map, not found | not reached |
| Deaths | 0 | 1 (after a member died for me, unrecognised) | 1 | 3 |
| Deaths seen coming | none to see | 1 of 1, faintly, on the red beat | 1 of 1, under a second before | 0 of 3 |
| Warning before each death | none to see | hiss about 100 s and a sting 30 s before | hiss 10 s before | hiss 15, 15 and 5 s before |
| Presses of E that did nothing | every one after the map | 0 | every one after the map | 4 |

### Earlier findings, now

From the second stranger's sixteen (the fullest list) and the fourth night's "still not met":

| Earlier finding | Now | What I saw |
| --- | --- | --- |
| The opening works | same (good) | Both parks; a catch if you let go of W to hold E (my 1). |
| Six grey faces outside, never explained | better | Six faces show in the dome only, four lit; none outside. |
| The map: no "you are here", no facing | better | A dot and a wedge from the first look; I still turned the wrong way twice in A (my 8). |
| Large mouse turns cut short (the tool) | gone | `hand.ts` turns as drags on the page now. |
| The red post with a hanging arm | same | Gate arms still stop the walk (B, 12:00). |
| The mast with a caged red lamp | gone | The relay is a box with a lightning plate on a mast; I knew it at once. |
| Rails and fences wall off the walk | same | A long arched pen fence across my way in A (`13`). |
| A figure in the dark is flowers | same | A jeep and a red-lamp post read as a person with a lamp (B). |
| A red edge with nothing there | gone | Never saw one; the only red was the death beat. |
| The white cross leads to the strongpoint | worse | Never saw the sweep or a light over it, in either park. |
| The strongpoint's door does nothing | not met | Never reached it. |
| Three deaths heard, never seen | better for sound, same for sight | Hisses loud (0.6 to 2.0, the death is 1.0) and 5 to 100 s before; seen once, faintly. |
| The waking says nothing | better | B woke at the station after its second death, map and relay kept; still no word. |
| Silence | better | Feeding, steps and calls heard often; still no animal seen in A in 14 minutes. |
| Nothing found | gone in A, better in B | A: relay, rifle, member. B: a relay, no rifle, no member. |
| The map's first look is a tangle | gone | The route was clean from the first frame (`05`). |
| The camera goes inside a gate arm | same | Inside the relay box's leg in A (`.audit/night11/015`). |
| The waking unexplained | better | See above. |

### The rulings, as I lived them

- **R79 (one goal you can see): half.** The plan was on the map at once, and A's lit panes were a staffed station, as written. The strongpoint's light "seen from all of it": never noticed in 30 minutes over two parks.
- **R80 (see what kills you): once, faintly.** The red beat, yes. The turn to the animal I saw once, as a dark shape. Waking at the last station: B's second and third wakings were at the barred station, so "entering" counted though I never got in; the station.save I heard there I misread as a door.
- **R81 (warning first): as written for sound.** Every death had its hiss, 5 to 100 s before. Never a pose or eyes. The map dropped by itself once in A, as written; I did not know why until I read this.
- **R82 (the bite is the big one's): never seen.** Holding E from the tunnel picked the map up before I saw outside (my 2).
- **R87 (loud when it comes on, then do not be there): misread.** The horn was the loudest thing, as written. I took the pack's hiss as coming for me and stood at the box to look; R87 says that was the one wrong thing to do. Nothing in the moment says "leave".
- **R88 (the plan is a route): as written in A, broken or misread in B.** In A it took me relay, station, rifle. In B the station on the route stayed barred after the route's relay was on.
- **R89 (the truce shown before it is needed): never noticed.** I skipped the bite (my 2), and no feeding animal stood near the route in A in 14 minutes.
- **R90 (the strongpoint's door says what it needs): not reached.**
- **R91 (no death twice the same way): as written for what stays.** The relay stayed on and the rifle stayed mine. In B, after the third death, the pack was hissing again the moment I woke.
- **R77 (the first break lived through): it happened and I missed it** (my 10). Reading R77 now, A's hiss, member.shout, two member.die and the face in the frame at 12:25 were exactly that. The death two minutes later was "the second time nobody does".
- **R95 (the world leads), part by part.** (a) The first relay seen from the map: B yes; A no, though it stood 5 m away. Its hold: about 15 s of game time in A; in B two holds of 7 and 9 s did not finish it. (b) From any side: no (my 4). (c) Light leads: yes in A: after the relay the station's two lit panes were the brightest thing ahead, and I walked to them. In B I never saw it happen. (d) Nothing answers E with nothing: half. The barred station answered with its locked sound. Its lamp did not blink and the map did not pulse that I saw; the relay's front gave nothing. (e) Not reached.
- **R96 to R98: not part of the night.**

### R95's measure

Not met. The measure is a relay inside three minutes and a rifle inside eight, in both parks. Park A met it: relay at 2:20 and rifle at 4:40. Park B did not: relay at 5:10, about two minutes of it spent holding E on the side that does not ask, and no rifle in fifteen minutes. The B station the route leads to stayed barred after its relay was on, and the pack the relay woke killed me 15 s later at the box. I had no rules' positions in either park. I knew the rules' shapes from STATUS, which a stranger would not.

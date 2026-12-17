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

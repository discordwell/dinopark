# A first-timer's night

Played 2026-12-17 on trunk at `31ba276`, built with `pnpm build` and served with `vite preview`, in headless Chromium at 1280x800 with software WebGL. Nobody had played the night as a stranger before. I read `docs/owner-notes.md`, `STATUS.md` and the first-timer write-up first, and nothing about the breach's rules, code or proof frames until the play was written down (the last section).

To reach the night without an hour of building, a scripted player built each park and stopped at the IPO card (`node .audit/states3.ts <persona> 1`, opened with `?state=`): once a thrill seeker's park (valued $921M) and once a careful one ($362M). From the card on, every input was a real mouse or keyboard event sent by `tools/proof/hand.ts`, chosen from the last frame and the sound log alone. Frames are in this folder; the full sets and the notes are in the lane's `.audit/night1`, `.audit/night2` and `.audit/proof-notes.md`.

## How it was paced

The page drew 3 to 6 frames a second (the driver's `fps`) on a machine at load 30, and a frame took 3 to 10 s of wall time to capture, so I could not watch and react the way a person does. What I did instead:

- Keys were held for stretches of 2 to 16 s of wall time, then a frame was taken and the next move decided from it.
- Where a prompt appears (`HOLD E TO SHUT THE DOOR.`), the driver waits with the keys held until the words show and then acts (`op=until`): a stand-in for a person's reaction to words.
- The driver now records each sound the page starts, by name, loudness and side (`op=heard`). I read it after each stretch, not live. So a hiss that played during a stretch reached me only after it; at the relay that cost me deaths a listening person might have avoided. I say so at each death.
- Afterwards, for this write-up only, I measured the clock: about **0.45 s of game time per second of wall time** (`.audit/clock.ts`: 54.6 game s in 121 wall s while walking, load 30.8). The wall times below convert at that rate.

| Stretch | Wall time | Game time (about) |
| --- | --- | --- |
| Thrill park: bell to the door, first try (caught standing at the console while I looked at the frame) | 12:55:45 to 12:56:09 | |
| Thrill park, second try: bell to outside | 12:58:34 to 12:59:33, 1 min | 0.5 min |
| Thrill park: map to giving up on the first page (restart for the driver) | 13:01 to 13:10, 9 min | 4 min |
| Thrill park, third page: bell to the map | 13:11:48 to 13:13:53, 2 min | 1 min |
| Thrill park: map to the end (4 deaths) | 13:13:53 to 13:41:31, 28 min | 12.5 min |
| Careful park: bell to the map (one catch) | 13:42:30 to 13:44:32, 2 min | 1 min |
| Careful park: map to the end (2 deaths) | 13:44:32 to 13:57:40, 13 min | 6 min |

I stopped the thrill park after 46 minutes of wall time and the careful one after 15, with neither near an ending. In about 20 minutes of game time I never got a rifle, never found a member of the detail, never saw blue ink, and never finished a relay.

## A short recheck on later trunk

On trunk `af762c2` (my branch at `57e076c`), the careful park again, 10 minutes: the map at pickup is now fitted to the park, and the broken command center carries a blue-ink ring (`25-recheck-map-at-pickup.jpg`): findings 6 and part of the never-saw list are met. The bite is the same small raptor beside a long-necked carcass (finding 4; ruled as R82 since). After the map the view still points at the sky (finding 7). On the same walk a red-frilled animal filled the screen at arm's length and let me pass with no hiss and no turn I could see (`26-recheck-a-frill-at-arms-length.jpg`); with the warning pose now in, I still could not tell feeding from watching (finding 9).

## What a stranger experienced, in ten lines

1. The cut is a complete surprise and the opening is the best minute of the game: the dome, the man at the console, the tear, a raptor on the console, the tunnel under EXIT, the wheel of the door.
2. The beat outside works in the thrill park (a big striped animal over a grey one) and reads backwards in the careful park (a small raptor standing over a big long-necked carcass).
3. The map is the park I built, bright and isometric, and I could not see myself on it until I held it for about four seconds of game time; the arrow was too small to tell which way I faced.
4. After the map, nothing says what to do. The only words for the rest of the night were `HOLD M FOR THE MAP`.
5. I walked by lights I could not tell apart (walk lamps, fence lights, lanterns, crosses), into pure dark, and once in a full circle back into the torn dome.
6. A lit kiosk marked SECURITY was empty, said nothing and offered nothing.
7. I walked within arm's length of a huge animal and a red-spined one and nothing happened. I read that as "these are harmless", not as a truce.
8. Six deaths, and I never saw what killed me. Each death put me back at the command center with no word, everything walked lost; the only change was six faces at the top left after the third.
9. The sounds carry the night more than the picture: hisses from three sides before one death, a charge 0.3 to 0.6 s before two others, but a pack's chitter that plays every few seconds from the opening on had taught me to ignore it.
10. It was frightening for one minute and then dark and confusing for forty-five.

## Findings, in the order a player meets them

Each finding: the frame, what I expected, what the game gave, what would have helped. The lane that owns it is in brackets.

1. **The cut** [look]. `01-cut.jpg`, `02-the-tear.jpg`. Expected: an epilogue after "You are public". Got: grey dither, two hands, a man in a cap at the console, the park on the big screen, then the roof torn open on black sky. Owner: "the point of the perspective switch ... is that it comes as a complete surprise". It is. Nothing to change.
2. **The raptor lands in front while the words say the tunnel is behind** [look]. `03-raptor-on-the-console.jpg`. "THE TUNNEL IS BEHIND YOU: HOLD SHIFT AND W TO RUN." over a raptor with open jaws on the console. The picture says "danger is here, in front"; the words say "turn round". That is the right tension. On this machine a turn took me 10 s of wall time and I was caught every first try (red frame, restart facing EXIT, which then worked). Not a finding at real frame rates.
3. **The door** [look]. `04-the-door.jpg`. `HOLD E TO SHUT THE DOOR.`, a red wheel, a hand reaching for it, a hold bar. Clear. Once, holding Shift and W without having turned at all, I still reached the door in 7 s of wall time; I could not tell from the picture how I came to face the tunnel.
4. **The bite reads backwards in a park without a big predator** [gameplay, look]. `05-the-bite-thrill-park.jpg`, `06-the-bite-careful-park.jpg`. Thrill park: a big striped theropod over a grey animal it has bitten: the owner's "a large dino just chomps a small dino". Careful park: a long-necked animal lies on the walk and a small raptor stands beside it. A person reads: the small one killed the big one. What would help: in a park without a large hunter, a beat whose winner is visibly the larger animal.
5. **The map is on the ground at the bottom edge, and the first E does nothing** [look]. `07-map-on-the-ground.jpg`. `PRESS E TO PICK UP THE MAP.` shows while the map lies at the very bottom of the view or two metres to one side. My first press did nothing; I had to look down, find a red and white scrap, and walk onto it. What would help: the map within reach when the prompt shows, or the prompt only once it is.
6. **The map at pickup shows the park small, and me nowhere** [look]. `08-the-map-at-pickup.jpg`. "CALDERA WISH YOU WERE HERE", my park in its day colours, a third of the sheet wide; no mark for me until the circle grows, and the map put itself away after a few seconds. Trunk has since fitted the map to the park (lane/look a528cb0); not rechecked by hand.
7. **After the map the view points at the sky** [look]. `09-looking-at-the-sky.jpg`. Both nights, the first frames after the map were black sky over two hands. I looked down by hand before I could see anything.
8. **Nothing says what to do** [gameplay]. Every frame after the map. The words were `W A S D TO WALK, THE MOUSE TO LOOK`, then `HOLD M FOR THE MAP` for the rest of the night. I did not know whether to escape, hide, find people, find a weapon or reach a place. STATUS promises "one short instruction only where you would be stuck"; I was stuck for 45 minutes. What would help: one goal, said once, or a place lit like a goal. (The owner's design has "you have to get to like some kind of strongpoint"; I never thought of the strongpoint.)
9. **The animals are unreadable at this resolution** [look]. `10-frill-ahead.jpg`, `15-big-animal-at-arms-length.jpg`, `18-red-edges-and-a-frill.jpg`. A red frill or red spines say "hunter", but I could not tell which way any animal faced, whether it fed, watched me or warned. None moved between my frames. A huge animal filled half the screen at arm's length and did nothing. Owner: "no meter: you read it from the animal." I could not. Trunk has since added a warning pose played the whole time an animal warns and red eyes at the raised skull (lane/look fce4de2); not rechecked by hand.
10. **Finding the way: points of light, no landmarks** [look]. `12-scanning-for-the-way.jpg`, `14-into-the-dark.jpg`, `24-walked-a-circle-into-the-dome.jpg`. Lamps (white), fence lights (red rows), crosses (red) and lanterns all show as the same few pixels. I found things only by turning in eight steps and tiling the frames. Twice I walked ten seconds into pure black; once I walked a full circle and into the torn dome from outside.
11. **The circle takes long and its arrow is too small** [look]. `11-the-circle.jpg`. Held M for 4.5 s of wall time: no circle; 9 s: the circle, with me as a red triangle a few pixels across. "Where am I" works; "which way am I facing" I misread at least once (a walk east, then the dome).
12. **A lit security kiosk is empty and silent** [gameplay, look]. `12-scanning-for-the-way.jpg` (top right), `13-inside-the-security-kiosk.jpg`. A kiosk with SECURITY in big letters and glowing windows: the only lit building I found. Inside: bare walls and a light; E does nothing; no word. A person expects help, a rifle or a person. A dark, shut station would say "empty" without the disappointment.
13. **I walked into things I could not name** [look, art]. `21-could-not-tell.jpg`: a wall filling the screen, a pale column (a post? a neck?), grey blocks under a slanted plank, a grey and red tangle at arm's length (an animal? wreckage?), red planes inside the relay rig, the kiosk's inner wall. At 320x180 anything within two metres is unreadable.
14. **Death 1: on a dark walk, no warning I could see or hear** [gameplay, look]. `16-before-death-1.jpg`, `17-after-death-1.jpg`. Twelve seconds of walking toward lamps. The sound log has `player.die` and `rifle.reload` at the same instant and nothing before them: no hiss, call or charge. The frames before and after look the same: dark walk, lamp points. I did not know I had died until I held the map and found myself back at the command center. Did I understand why: no. Did the restart make sense: no; nothing said it happened.
15. **The relay: no word for what it is, and holding E brings the pack** [gameplay]. `19-holding-e-at-the-relay.jpg`. A viewing platform with a striped awning, a Pip disc and a red lantern on a mast; under it a box with a lightning bolt. `HOLD E` shows only within about a step; a thin line grows on the box. I held it three times: 3, 14 and 6 s of wall time, and died each time before the line filled (deaths 2 to 4).
16. **Death 2: hisses from three sides, heard too late** [gameplay; pacing]. During the hold, eleven `animal.hiss` from the left, right and ahead over 14 s, then a call, a chitter, and death. The frame shows only the box. A listener would have heard the hisses and run; I read them after. This is the one death the sound explained.
17. **Deaths 3 and 4: a chitter, silence, death** [gameplay, look]. Death 3: a call and a chitter as I started the hold, 11 s of silence, two chitters, death. Death 4: three chitters over 6 s, death. No hiss, no animal on screen. The chitter is the problem: see finding 22.
18. **The red edge** [look]. `18-red-edges-and-a-frill.jpg`. Near the relay a red vignette closed in from the screen's edges, and stayed while I backed off. Hurt? Seen? A red lamp? I could not tell. If it means "something sees you", it never told me what or where.
19. **Six faces after the third death** [gameplay, look]. `20-six-faces.jpg`. Six small portraits at the top left, the second circled red with a red mark, shown for a few seconds after the restart. First time I saw them. Who are they? Did one die for me? Owner: "your detail will jump in and take what would be a lethal hit". Nothing showed one jump in; I saw only the restart.
20. **A reload sound at every death** [gameplay]. Each of the six deaths played `rifle.reload` with `player.die`. I never had a rifle. A person hears a gun being loaded as they die and thinks someone shot, or that they now have one.
21. **Careful park, death 1: killed while reading the map** [gameplay, look]. `22-the-map-up-when-death-came.jpg`. I held M to find my way; `animal.charge` and then `player.die` 0.3 s later. The map covers the screen and the world goes on. A charge with 0.3 s to act is not a warning.
22. **The chitter plays from the opening on, so it means nothing** [look]. Sound log, both nights: `pack.chitter` every 2 to 7 s at full loudness "ahead" from the dome, through the tunnel and outside, minutes before any pack. By the relay, the chitter that meant "they are coming" was noise I had learned to ignore.
23. **Careful park, death 2: watched an animal, died** [gameplay, look]. `23-five-seconds-before-death.jpg`. A red-spined animal eight metres ahead and left of the walk. I stood about 1.5 s of wall time (under a second of game time after the frame) to see what it did. `animal.charge`, death 0.6 s later. In the frames it never turned or moved; no hiss. The restart put me on the same walk, by the same pair of animals, two minutes' walk from anything.
24. **The restart costs everything and says nothing** [gameplay]. After each death: back at the command center, no card, no word, no cause. Thrill park: 13, 9, 4 and 2 minutes of wall time of walking lost. Owner's design: "no death ends the run" holds; but a stranger cannot learn from a death they did not see.

## What I never saw

- **The truce.** I never understood there was one. Animals that let me pass at arm's length read as harmless or broken; animals that killed me gave no sign I could see first. The owner: "Yes the dinosaurs do in fact have a truce".
- **The companion and its moment.** I never found a member of the detail, so nobody walked with me, and the moment the owner wrote ("if you stay too close for too long any Dino who sees you ... starts shadowing you and hissing a warning") never happened.
- **A rifle.** I did not know where one would be. The lit SECURITY kiosk was the only place I thought to look.
- **Blue ink** on the map.
- **An ending**, the strongpoint, contain or escape.

## Words I had to read

`THE TUNNEL IS BEHIND YOU: HOLD SHIFT AND W TO RUN.` (and its `AHEAD` form), `HOLD E TO SHUT THE DOOR.`, `PRESS E TO PICK UP THE MAP.`, `W A S D TO WALK, THE MOUSE TO LOOK`, `HOLD M FOR THE MAP`, `HOLD E`, and on the map `CALDERA WISH YOU WERE HERE`. Signs in the world (SECURITY, STAFF, EXIT, CALDERA banners, a board beside the kiosk, a board under the relay) were readable only as words in big letters; the boards' small text was not readable at all.

## Was it frightening

The first minute, yes: the claw, the raptor on the console, the run, the slam, the bite. After the map it was dark and confusing, not frightening: I could not see a threat coming, so dying felt arbitrary, and nothing I saw before a death looked different from what I saw before not dying. The hisses from three sides were the one frightening thing after the opening, and I heard them only in the log.

## Where the findings went

To `asks/gameplay.md`, 9 findings in 8 lines (4, 8, 12, 14, 15, 19, 21, 23, 24); to `asks/look.md`, 10 (5, 6, 7, 9, 10, 11, 13, 18, 20, 22, the map's three among them); to `asks/art.md`, 1 (13). Findings 1 to 3 need nothing.

## After reading the rulings (R42 to R78) and the moment's proof frames

Read only after everything above was written: `docs/design/03-rulings-from-the-owner.md` and `docs/proof/look/moment/`. To tell what my sounds were, I also read `src/core/view/sounds.ts`, which maps the rules' events to the sounds the driver logged. Trunk has moved since `31ba276`: the map fitted to the park with bolder ink and a warning pose for every hunter (lane/look a528cb0, fce4de2), R72 and R73 (lane/gameplay 32c17c5). Those may change some of what follows; I have not replayed them.

### Rules I never noticed as a player

- **R59, sneaking by sight.** A hunter that sees me turns to face me, shadows me and hisses, then comes; breaking its line of sight runs the clock back. In two parks I never saw an animal turn, follow or move at all between my frames. Two deaths were a charge with 0.3 and 0.6 s of notice. I could not have known that standing in sight was the danger, or that walking on (or behind something) was the answer.
- **R60 and R74, the first rifle 1.5 to 3 minutes from the door.** In about 20 minutes of game time I did not find it and did not know it existed. Nothing in the picture points at a staffed station rather than a dark one.
- **R56, blue ink.** I passed two broken boom gates and walked into the torn dome from outside, and held the map many times: no ink that I could see. (The ink was made bolder after this build.)
- **R55, R62, R77, the companion and its moment.** No member ever joined me: the log has no `memberJoined` chatter in either night. The owner's moment needs a member found first, and a stranger who cannot find a station never reaches it.
- **R72, the small ones scatter.** I never knowingly saw a compy or a gallimimus.
- **R65, keeper tunnels.** Never seen.
- **R46, breakages to fix before the strongpoint's door opens.** I never knew there was a door to open or a place to reach.

### Rules I noticed and misread

- **The six faces (R37, R41, R52).** I read the second face, ringed in red after my third death, as a member who had died for me. The moment's proof frames show the same row with the second face crossed out from the start: it is the man the claw took in the opening, the cull. The faces appear when they change, so the first time I saw them was after a death, and I tied them to that death.
- **The security kiosk (R60, R63).** A refuge near the door: dark inside, nobody there, nothing in it, and it saves. I heard `station.save` twice near it and took it for a pleasant chime; I read the kiosk as a broken promise. Every restart after that put me back near it, which I read as "back at the start". The kiosk's windows glow from outside (R57: "a security station's window ... a light to walk toward"), which is what made it read as help.
- **`rifle.reload` at every death** is the rules' `reloaded` event, loading the save. It plays the rifle's reload sound. With no rifle, I heard a gun. R77 names the same thing ("a person saw a reload and nothing else").
- **`animal.die` at every death** is `actorDown`. I heard an animal die each time I died.
- **The relay's hisses (R61).** Holding E at a relay is loud and its own packs warn first: the eleven hisses before death 2 were that warning. I did not know holding E was loud, and I read the hisses only after the stretch. A listening person would have had several seconds to let go and leave; whether they would have understood why is another matter, since nothing ties the hiss to the box under their hand.
- **The bite (R41, R51: "the pair are placed by the level for this purpose").** In the careful park the pair is a small raptor and a long-necked carcass, which reads as the small one winning.
- **The map (R42, R56: "the position circle shows after about three seconds").** Three seconds of game time was about seven of mine, and I first thought the circle did not exist. The red triangle inside it is right in kind and too small to show which way I face.
- **The opening's restart (R71).** Worked as written: after a catch I faced the lit EXIT and ran. The words then say `AHEAD` instead of `BEHIND YOU`.

### The owner's sentences about the night I did not experience at all

- "you have to get to like some kind of strongpoint."
- "your detail will jump in and take what would be a lethal hit."
- "If you've done cowboy moves the squad will be spread out and you have to find your extra lives."
- "Yes the dinosaurs do in fact have a truce" — I met animals that ignored me, but nothing that read as a truce I could break.
- "later on you'll get an NPC and if you stay too close for too long any Dino who sees you, even the tiny ones that would normally ignore you, starts shadowing you and hissing a warning. Then you fucking die as every nearby 'saur homes in on you with extreme prejudice and your squad won't take one for the team the second time."
- "When something has changed (probably broken) he'll note it on the map in blue ink."
- "Horror/shooter it could be a mix of like fodder velociraptors that jump at you and big dinos that you really ought to avoid." — no shooting; no raptor jumped at me after the tunnel that I saw.
- "Yeah then you get to decide contain vs escape."
- "Hmm maybe what it does is it generates some breakages throughout the park that have to be fixed before the door will open."
- "Or maybe you have to get into a cage to access the keeper tunnels for an area."
- "your phase 2 becomes harder based on your level of risk tolerance" — the two parks felt different (the thrill park busier and lit, the careful one dark and far from everything), but I could not tell harder from more confusing.

What I did experience of his night: the cut ("a complete surprise"), the claw, the tunnel, the raptor, the door, the bite, the map in hand, "you are slower", and, for one minute, "a danger that was abstract becomes suddenly real because you are not a disembodied mind you are a monkey."

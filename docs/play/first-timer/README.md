# A first-timer's play of trunk

Played 2026-12-17 on trunk at `365ed2f`, built with `pnpm build` and served with `vite preview`, in headless Chromium at 1280x800 with software WebGL. Every input was a real mouse or keyboard event sent one at a time by `tools/proof/hand.ts`, chosen from a screenshot alone: no `window.__dino`, no `?state=`, no code or docs read for what to do next. The machine was under load (load average 18 to 28 on 8 threads), so a frame took seconds; that is not counted as a finding.

Each finding below is in the order a player meets it, with its frame, what a person would think, and the owner's sentence it is measured against (from `docs/owner-notes.md`). The lane that owns the screen is in brackets.

## Time per stage

| Stage | Wall time | Game time | Clicks and keys |
| --- | --- | --- | --- |
| Seed round: first animal, pen, viewing platform, present the demo | 3.5 min (09:08:54 to 09:12:25) | no clock | 6 clicks, one missed |
| Demo card | 20 s | no clock | 1 |
| Series A to "Open the park" | 21.7 min (09:12:45 to 09:34:25), 17 of them on the walk | no clock | about 60, half of them on the walk |
| Six operations days | 8.8 min (09:34:25 to 09:43:15) | 6 days at Fast | 14, two sirens |
| IPO miss card, bridge round, three more days | 10 min (09:43:35 to 09:53:29) | 3 days | about 30 |
| Second IPO miss: the park is sold, then the cut | 22 s to the click (09:54:01) | | 1 |
| The opening | 21 min of tries (09:54 to 10:15), never out of the dome | | about 40 |

The first half took 45 minutes and ended with the park sold for -$4M. The second half was reached anyway.

## Findings, in the order a player meets them

1. **Choosing the first animal blind** [builder]. `02-animals.png`. Three names, two cut off ("Stegosau...", "Dilophos..."), a price and two letters. Nothing says what an animal is good for, so the first decision the owner wanted to keep (R34) is a guess. A person thinks: "which one is the right one?" Owner: "I have to click to put down a visitor center. Okay why?"
2. **The site's edge cannot be seen** [builder]. `03-off-the-site.png`. My first pen went on open grass beside the buildings: "Can't. Off the site." The grass is the same green on both sides of a thin tan line. The footprint is the same yellow everywhere before the click, so the refusal comes only after it.
3. **The top bar's button moves under the pointer** [builder]. `04-button-moved.png`. Twice ("Present the demo", then "Open the park") the bar was wide while the cost line showed, then shrank a second later and the button jumped from about (640, 64) to (806, 35). Both clicks landed on the map; the second tried to place a station on the river.
4. **The strongpoint reads as the way out** [builder; R32]. `05-strongpoint-palette.png`, `12-strongpoint-built.png`. An H-in-a-circle icon, then the only dark navy building in a bright park, with a helicopter on its roof and its own grey road drawn to it. "And a strongpoint ... The insurers insist." A person who has seen any disaster film thinks: escape route. Owner: "Nothing in the first half may hint that a 3D first-person game exists"; this hints at a disaster, not at first person, so it may be acceptable: the owner's call.
5. **The walk's first cell** [builder]. `06-walk-start.png`. "Click in line with the walk's end" when no walk exists. Three of the four cells I tried beside the building said "Must join the walk"; only one behind it took. Four tries.
6. **The advisor scolds mid-task** [builder]. `07-advisor-scolds.png`. After one cell of walk: "The walk misses a viewing point. Reroute it, or change the order." It was not finished yet.
7. **Which building is the visitor center?** [builder] The longest stuck point: 17 minutes. `08-loop-not-closed.png`, `09-which-building.png`. The blue and white building with glass looks like a visitor center; its sign says LAB, legible only zoomed in. The red and white one is the visitor center. Nothing on screen names either. I closed my loop at the lab three times and the advisor kept saying "The walk has to come back to the visitor center." The Numbers panel's 25 numbers did not help. Owner: "There's way too much text", but here one label on hover was missing.
8. **"Build" and "Numbers" open only on their arrows** [builder]. `10-collapsed-headers.png`. A click on the word does nothing, 2 tries each.
9. **"10 cells from the bunker"** [builder]. `11-ten-cells-from-the-bunker.png`. "And a strongpoint, 10 cells from the bunker. The insurers insist." No grid is drawn, so a player cannot count cells; the building is a dome called "Command center" in the palette, not a bunker; and it does not say whether 10 is at most or at least.
10. **Doing what the game asks ruins the park, and nothing says so** [builder, gameplay]. `13-value-after-stations.png`. The regulation needs stations; each cost $10M and took $35.5M of value. After two, value was $7.8M against $355M and the advisor said "We could open. Or make it scarier first. Your call." Nothing on screen says 7.8 of 355 is hopeless or what would close the gap. Owner: "Probably like an IPO mechanic where you're incentivized to build the most dangerous park you can survive"; the incentive is never shown while building.
11. **Most days, nothing happens** [builder, gameplay]. `14-a-day-passes.png`. Days 1, 2, 3, 5 and the three bridge days: guests walk, value does not move, "Day 1 done. Start the next, or rebuild." No result per day. Owner: "It has to be a mechanic that's good enough players will think it's the game."
12. **The siren speaks of people the screen does not show** [builder; R37]. `15-siren.png`, `16-after-the-siren.png`. "Send team 1: 5s, 9% hurt", "Send team 2: 17s, 35% hurt." Who is hurt, guests or the team? Which station is team 1? The animal was never drawn outside its pen while "Dilophosaurus loose" showed over it, guests strolled past, and after a lethal round the same animal stood in the pen (value -$2.6M). Owner: "I don't know who these people are."
13. **The IPO card's "Why" cannot close the gap** [gameplay]. `17-ipo-miss.png`, `18-why.png`. "Valued at $5M. The IPO needed $355M." Why: "a scarier animal closer, or a lighter fence (worth $7M)" and "stand closer to a predator (worth $0M)". Advice worth $7M against a $350M gap.
14. **The path the advisor leads never visits the animals again** [builder]. `19-six-animals.png`. Six animals were in the palette all through Series A. The advisor led me from bunker to walk to strongpoint to station to "We could open." I only found the tyrannosaur after the board said no.
15. **A closed walk cannot reach a new pen** [builder]. `20-walk-cannot-branch.png`. Every cell next to the new tyrannosaur pen said "Must join the walk", though the walk was two cells away. Reaching it meant undoing the loop cell by cell; as a first-timer I opened with the tyrannosaur off the walk.
16. **The tyrannosaur arrives as a close-up with no line** [builder]. `21-trex-close.png`. The camera flew in to the animal (a good moment) and stayed there; I zoomed out by hand. No "Underwhelmed?" (STATUS: coming this round).
17. **A negative valuation** [builder]. `22-negative-value.png`. "Value $-3.5M." The park was worth less than nothing and the game let it run three more days without remark.
18. **The last frame before the cut** [builder, gameplay]. `23-last-before-cut.png`. "The park is sold. Valued at $-4M ... The buyer takes the park; you keep no stake." Button: "Go to opening day." A person thinks the game is over and this is an epilogue.
19. **The first frame after the cut: a complete surprise** [look]. `24-first-after-cut.png`. Grey and black, dithered, two hands, a guard at the console, the park's map with Pip on the big screen, "THE TUNNEL IS BEHIND YOU: HOLD SHIFT AND W TO RUN." Nothing before it hinted at this. The claw and its red flash came within two frames (`25-grab.png`). Owner: "the point of the perspective switch ... is that it comes as a complete surprise": it did.
20. **W from the restart walks through the console to a view of the open park** [look, gameplay]. `27-out-the-front.png`, `28-out-the-front-again.png`. After a catch the scene restarts facing the console. Holding Shift and W from there walked me through the console to the dome's far wall, where the frame shows only the park: a jeep, a lamp, a kerb, open night, no wall. The rules' floor is the dome's circle (radius 8 m, `src/core/data/opening.ts`) with no console in it, so you walk through the console to the wall under the claw's tear, and the picture there looks like a way out. A person thinks they found the exit, stands at it, and is caught from behind.
21. **The tunnel is hard to find from the picture** [look]. `26-tunnel.png`. The one time I faced it, the tunnel was a doorway at the edge of the view with chevrons on a pillar. "Behind you" was the only clue, and the restart turns you back to the console every time.

What I could not judge: the door, the outside beat, the map and the sneaking. At this machine's frame rate a screenshot took about 4 s and the scene restarted at the grab before I could turn round and run. `pnpm check:opening` plays them with stepped time.

## Words I had to read to go on

The advisor's line on every screen (5 to 12 words each, about 20 lines in all), the refusal on each failed placement ("Can't. Off the site.", "Must join the walk", "Something's there", "On water", "Touches a building"), the siren's two team lines, the two IPO cards (about 30 words each) and the run line in the dome (10 words). The walk took the most reading, and the words were not the ones I needed: the name of a building.

## What hints the second half exists

No text did. The strongpoint's helicopter and navy block (finding 4), "The insurers insist", and the word "bunker" for a domed building hint at a disaster, not at a body or a camera. The dome on the command center is the first thing the cut shows from inside, which is good continuity, not a hint.

## The second play (step 5), on trunk at `c8386c8`

Played the same day, 11:46 to 12:34, the same way (real events from a screenshot alone; `tools/proof/hand.ts`), on trunk at `c8386c8` (lane/proof2 merged with it at `8234f1b`, built and served by `vite preview`). A plain page picks a site of its own, so this was a different map from the first play. This time I did exactly what the advisor said, line by line. Frames are in `second/`.

| Stage | Wall time | Then (first play) |
| --- | --- | --- |
| Seed round to the Funded card | about 4 min (11:46:33 to about 11:50), no wrong click | 3.5 min, one missed click |
| Series A, the four things the advisor asked first (tyrannosaurus, diplodocus, command center, walk) | about 11:50 to 12:33:40 and not open: 44 min, 37 of them on the walk (from 11:56:41) | 21.7 min to open, 17 on the walk |

I stopped at 12:34 with the park not open, value $37.2M of $355M, and the advisor saying "The walk misses a viewing point. Reroute it, or change the order." Operations, the IPO and the opening were not reached by hand this time. The scripted players and `play:headless --input` reach them (see the scripts table in the README).

What changed for a first-timer:

- **Better: the ghost says why before the click.** `second/02-pen-first-try.jpg`. Red cells and "Off the site", "On water", "Touches a building", "Must join the walk" show on hover. The first pen and the command center went down at the first click. (First play: findings 2 and 5.)
- **Better: the advisor walks you through the walk one step at a time.** "Guests need a walk. Out of the visitor center, past every pen, back." then "The walk has to come back to the visitor center", then, once closed, "Now a viewing point on the walk, at the tyrannosaurus fence." Clicking back onto the walk where the ghost says "Free" closes the loop (`second/06-first-loop.jpg`), and the guests appear at once. The first loop took 11 minutes (11:56:41 to 12:07:28), against 17.
- **Better: the advisor now sends you to the animals.** Series A opened with "A tyrannosaurus next. Investors pay for the big one." and then the diplodocus (first play: finding 14). The tyrannosaur's arrival has its line, "Underwhelmed? That's apex predators for you." (finding 16, first half).
- **Better: Numbers names the next best thing.** `second/09-numbers.jpg`: "Would add most: Guests want more to see: a triceratops pen on the walk. +$96.6M".
- **Same: the camera stays at the tyrannosaur close-up** after its line (finding 16, second half), and **the top bar's button still jumps** from about (640, 64) to (806, 35) when the cost line fades (finding 3).
- **Same: the value only falls while you do what the advisor asks.** `second/03-trex-ghost-value.jpg`, `second/04-diplodocus-value-falls.jpg`. "Investors pay for the big one", and the tyrannosaur's ghost says "Value -$28.0M". After the advisor's four steps the value had gone from $100M to $37.2M against $355M, with nothing on screen saying the animals pay back once guests can see them. (Finding 10; R66, R67.)
- **New: the walk's end is not drawn.** `second/05-no-walk-end.jpg`. "Click in line with the walk's end" with no walk on the map; every cell beside the lab said "Must join the walk", and the one start that worked was behind the red visitor building, found by hovering.
- **New: following the advisor's lines builds a loop that misses the pens it asks about next.** The loop it led me to went round pen 01 only. "Now a viewing point on the walk, at the tyrannosaurus fence": the platform I put on the walk between pens 01 and 03 went to pen 01 (`second/07-platform-faces-pen-01.jpg`), the advisor repeated the same line, and every cell against pen 03's fence said "Must be on the walk". Nothing said the walk passed one cell short of the fence. A pen shows no name on hover or click, and the seed animal and the tyrannosaur are both orange theropods, so I could not tell which pen was the tyrannosaur's.
- **New: the site's own shape blocks the loop.** On this site the river runs one cell from pen 03's top corner and a ridge lies against its other side, so a walk round pens 03 and 04 cannot come back west except past pen 01. Rebuilding it took 26 undos (each refunds half) and about 20 minutes.
- **New: the glass tunnel does nothing when clicked.** `second/08-glass-tunnel-silent.jpg`. "Click a pen in line with the walk": a click on pen 03 in line with the walk's end did nothing and said nothing.
- **New: "Undo last walk cell" leaves a viewing platform standing alone** off the walk when the cell under it is undone.
- **Unclear: the closed loop with both platforms on it still "misses a viewing point"** (`second/10-misses-a-viewing-point.jpg`), and swapping the two stops in Numbers did not change the line. Pen 04, the diplodocus the advisor asked for, is off the walk; if that is the reason, the line does not say so. The disabled "Open the park" gives no reason on hover.

The new frames are JPEG, as the hand driver now saves them.

Times are the hand driver's timestamps for each frame.

## The third play

R78, "The walk lays itself", had not reached trunk after an hour of waiting (14:18 to 15:08), so I began on trunk as it stood, `213b519`, at 15:09. At 15:59 I had been 45 minutes in Series A and the park was not open. Economy's R78 then landed on trunk (`df72678`, merged here at `6a0c84f`), so I started again from the first screen at 16:00 and played to the cut. Both plays used real events from a screenshot alone (`tools/proof/hand.ts`), followed the advisor line by line, and ran on a plain page, which picks its own site. Frames are in `third/`.

| Stage | Before R78 (`213b519`) | With R78 (`6a0c84f`) | First play | Second play |
| --- | --- | --- | --- | --- |
| Seed round to the Funded card | 5.0 min (15:09:09 to 15:14:08) | 2.2 min (16:00:56 to 16:03:08) | 3.5 min | about 4 min |
| Demo card | 35 s | 23 s | 20 s | |
| Series A to "Open the park" | 45 min, not open (15:14:43 to 15:59:40), 22 of them on the walk | 25.9 min (16:03:31 to 16:29:25), none on a walk | 21.7 min, 17 on the walk | 44 min, not open, 37 on the walk |
| Six operations days | | 15.6 min (16:30:23 to 16:46:01), two sirens | 8.8 min | |
| The IPO card | | passed: "Valued at $388M. The IPO needed $355M." (16:46:34) | missed twice, sold | |
| The bell to the first frame of the night | | 27 s (16:47:01) | 22 s | |

The first half with R78 took 46 minutes from the first screen to the cut, and for the first time a first-timer reached the IPO and passed it.

Series A with R78, stage by stage: four animals and the command center as the advisor asked, 4.8 min; a viewing point at each pen, 6.9 min; the strongpoint, 7.4 min; two security stations, 6.8 min.

What changed for a first-timer:

- **Better: the walk is gone as a task.** `third/03-platform-brings-its-path.jpg`, `third/05-path-in-the-ghost.jpg`. Each viewing platform brought its own path from the walk, drawn in the ghost with the price ("$3.0M Value +$187.5M closer"), and guests were on it at once. The advisor never asked for a walk. Before R78 the same advisor lines cost 22 minutes of walk on this play and 37 on the second.
- **Better: the advisor leads to the IPO.** "Raptors next", the diplodocus, the triceratops, the command center, "Now a viewing point on the walk, at the velociraptor fence" (then each other pen), the strongpoint, the regulation, then "That's an IPO number. Open when you're ready." (`third/07-open-lit.jpg`). Every step was one I could act on.
- **Better: the siren says who goes and what it costs.** `third/09-siren-with-faces.jpg`. "Send Dana: 1s, 0% guests hurt" beside her face; I sent the quick one both times and "The triceratops was back behind its fence in 1 seconds. Nobody hurt."
- **Better: the night opens facing the way out.** `third/11-the-tunnel-ahead.jpg`. "THE TUNNEL IS AHEAD: HOLD SHIFT AND W TO RUN." with a red EXIT sign straight ahead (first play: findings 20 and 21).
- **New: the strongpoint's ghost prints a raw number.** `third/01-before-r78-strongpoint-float.jpg`. "7.0710678118654755 cells from the command center; at least 10", and with R78 "9.219544457292887 cells from the command center; at least 10". The command's own refusal rounds it to one decimal; the ghost's short form does not.
- **New: the strongpoint has a narrow band and the screen does not show it.** `third/06-strongpoint-band.jpg`. It must stand at least 10 cells from the command center and within 10 of the walk. Most of the crowded park said "Something's there", the open north said "Within 10 cells of the walk", and the cells near the command center gave the raw number. Finding the one band west of the visitor center took 7 minutes, the longest step with R78.
- **New: the value falls below the gate at the click of "Open the park".** `third/07-open-lit.jpg`, `third/08-value-falls-at-open.jpg`. The builder's bar said $410.1M and the advisor "That's an IPO number". One click later the Opening week bar said $352.7M of $355.0M, with no line saying why. It stayed there for two days and rose to $387.7M at the end of day 3, again with no line ("Guests loved the velociraptor platform today."). I did not see the Series B line that economy describes for the end of day 3.
- **Same: a viewing point the advisor asks for can count for another pen.** `third/04-diplodocus-platform-counts-for-raptors.jpg`. "Now a viewing point on the walk, at the diplodocus fence": a platform on the diplodocus fence where it meets the raptors' became stop 2 for the raptors, and the advisor said the same line again. The one on the pen's far side counted. (Second play, the same at the tyrannosaur fence; before R78 on this play, the same at pen 03.) The ghost's word "closer" in green did not tell me which pen it would face.
- **Same: the camera flies to each new animal and comes back on its own now**, and the top bar's button did not jump under the pointer this time.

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

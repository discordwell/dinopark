# Status

Updated 2026-12-17T05:49Z by the coordinator.

## Live

**https://dinopark.discordwell.com serves `main` at `871f08a`**, published 2026-12-17T05:49Z. `/version.txt` there shows what is live.

**Look candidates: https://dinopark.discordwell.com/looks/** (the game does not link to it). Two of three are there now: A "gouache" and B "enamel", each one small spot of a park as the bright isometric builder and as the breach from the ground. The third is being made; then a blind panel picks and the pick is named on that page and here. Tell me if you prefer one: I build on the panel's pick without waiting.

The game on the site is still the one you played at `11b303a`, plus: a run now survives a reload (Continue or New run on the first screen), each new run gets a map of its own, a darker night half and a better breach map. **None of your playtest notes are in the game yet.** The first of them (below) follows as soon as it passes its checks.

## Your playtest: what I took from it and what is being done

Your notes of 2026-12-17 and addenda 2 and 3 redirected the project. What I decided from them is in [`docs/design/03-rulings-from-the-owner.md`](docs/design/03-rulings-from-the-owner.md) (R31 to R49). Each ruling says whether it is your words or my reading.

Being built now, to publish today:

1. **No body and no hint before the break.** The demo walk, the pen inspections and the test ride are being removed, with every key hint, tip and label that gives the second half away. A test will fail if any text before the break leaks it.
2. **The seed starts built.** The visitor center and the lab stand when the game opens. Your first click is the first animal and its pen.
3. **The rota messages go**, until the security detail have faces in the first half.
4. **Far fewer words**: one instruction at a time, parts appearing as each round introduces them, numbers appearing when you move them.

Started beside it:

5. **The look test.** The art starts again, all by Astra (`gpt-6.3-astra`, xhigh). Three candidate pairs of looks are being made on one small spot of a park (grass, a path, a pen with a gate, a tyrannosaur, the visitor center, guests): each thing in a bright isometric builder form and in a first-PlayStation horror form that is plainly the same thing. Two are done and on the page above (each took Astra about 25 minutes); the third is running. A blind panel picks.

Next, in this order: the opening scene of the break, your seven beats, built straight into the new breach look; the sneaking breach (the truce, the companion rule, slower and blurrier, the map with blue ink); the isometric builder with command centers and the purple glow, the advisor's voice with your three lines word for word, and the T. rex scene; then the frame, the mechanics and the ledger brought into line, with what was overturned marked and kept.

## My readings of your notes that you might want to change

1. **Personal risk without a body (R33, R39).** For now the three risky acts that were walks are choices that resolve at once. Later, personal risk is which command center you occupy (your purple glow): one close to the pens shows what a far one cannot, the game calls it risky, and at the break it is the dome the claw comes through and where you walk out. This is your agent's reading and I adopted it.
2. **The breach starts unarmed (R45).** You wrote "This is the sneaking part" and "you are slower and your vision is blurrier". I read that as no weapon until a security station.
3. **What breaks the truce (R43).** Alone and quiet you are mostly ignored. I made loud acts break it where they are heard: a shot, a sprint, a flare, a relay coming on. The animal that broke into the command center hunts as before.
4. **"Won't take one for the team the second time" (R44).** The first time you set off the warning with a companion and ignore it, a member of the detail takes the hit. From the second time, nobody does.
5. **The advisor (R36).** Your second and third lines read as one voice, someone from the lab talking to the boss. That character carries the builder's few words. "Underwhelmed?" is said when your first large predator arrives.
6. **The rota (R37).** Removed now. Later the six of the detail get a face and a name on the station each one staffs.
7. **The dome.** Your scene has a claw through "the command center dome". The command center is being redrawn with a dome and a tunnel at the back.
8. **How the builder picture is made** is left to the look candidates (real 3D under a fixed isometric camera, or models rendered to sprites when the page loads). The panel judges the result, not the method.

Earlier decisions that still stand: the mechanics base and what I ruled into it (the detail as lives found at stations, contain or escape earned at the IPO, the bolt-hole and the underwriters' drill, the stunned animal that learned the way out, keeper tunnels, the animal that cannot be killed, no death ends the run); the pure simulation core that lets a script play the whole game; the IPO gate at $355M and the contain line at $900M; a relay held for 45 seconds, not 90 (R28). Retired by your notes: the "canopy" look and its 68 assets (they stay as stand-ins until replaced), the free 3D builder camera, every first-person moment in the first half, the breach as a shooter from its first second.

## What exists and still holds

- The whole game plays from the first screen to an ending card, in a browser and in Node. `pnpm play:node batch all 1 60 4` plays 60 seeds with three scripted personas and two skill profiles; every breach ends.
- 428 tests pass. `pnpm check:clean-clone` proves install, build and test from a fresh clone.
- A real browser was checked with real clicks, keys and touch events: click to look, pause on Esc, one draw per frame, loading and missing-WebGL lines, touch controls. A run is saved in the browser and survives a reload; a change to the rules discards older saves cleanly.
- `pnpm proof:shapes` builds a linear and a sprawling park and photographs both ([`docs/proof/shapes/`](docs/proof/shapes/README.md)). From above and on the map they differ plainly; at eye level they did not, and that question now belongs to the new breach look.
- The last full scripted browser run (`pnpm play:headless`) passed on `eb78f6f`. A later run timed out on its own 45-minute limit at move 1200 of 1312 with the game healthy; it will be rebuilt around the new opening.

## How to run

```
pnpm install
pnpm build              # typecheck and build to dist/ (works from any subpath)
pnpm test               # vitest: 406 pass
pnpm dev                # the game at /
pnpm play:node [persona] [seed]   # a whole run in Node, printed as a log
pnpm play:headless      # a whole run in a headless browser, shots in shots/play/ (half an hour without a GPU)
pnpm shots <name>       # photographs an asset into shots/
```

## Known mistakes

- The commit that added the drafts carried 25 MB of generated simulation output. It was removed in the next commit, but it stays in the history because `main` is never force-pushed.

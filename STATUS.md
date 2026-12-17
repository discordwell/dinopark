# Status

Updated 2026-12-17T06:54Z by the coordinator.

## Live

**https://dinopark.discordwell.com serves `main` at `5b36a12`**, published 2026-12-17T06:52Z. `/version.txt` there shows what is live.

**The look is picked: C, "brochure".** All three candidates are at **https://dinopark.discordwell.com/looks/** (the game does not link to it), the pick first. A blind panel of five judges, each asking a different question (the builder, the breach, the cut between them, finish, holding up across a whole park), all ranked C first; A and B split second, and I agree with them from the frames. C is a holiday-brochure park with a smiling tyrant mascot on the visitor center's sign; at night the same sign, the same mascot and the same bunting stand in the dark with only the red left. Its test page runs live at https://dinopark.discordwell.com/look-brochure.html?view=pair (views `builder`, `builder-near`, `builder-far`, `pair`, `breach-center`, `breach-gate`, `breach-path`). Tell me if you would have picked another: everything from here is built on C.

What the panel wants changed in C, which Astra is doing now: the breach darker, black beyond the lamps instead of even grey fog; the loose animal half seen and still in its stripes; the whole roofline of the visitor center kept at night; bigger and more guests by day; more kinds of tree; colour along the paths and pens; and **the mascot drawn calmer by day**, because every judge named it as the thing you are likeliest to object to under "not quite cartoony".

**In the game on the site now, from your notes:**

- **The breach is drawn as the look's night**: low resolution with hard pixels, dithered colour, black beyond the lamps, red the one colour left. It is also five to ten times cheaper to draw than before (52 to 104 ms a frame against 487 to 1075 ms on this machine, which has no graphics card). It is not one picture yet: the first new assets (the lamp with its banner, the visitor center, the tyrannosaur, the electric fence and gate, guests, ground, trees) stand beside retired ones, and the new ground is lit lighter than the rest. That is being fixed now.
- **The revised look** is the first entry on the gallery page: the pick after its second pass, drawn only from named assets the game can place, with a small park of three pens.
- **Far fewer words.** One advisor from the lab says the one instruction and reacts; the palette shows only the parts the round has introduced; numbers appear when you move them and the rest sit behind one closed tab. Words on screen at 1440x900: the seed screen 252 to 21, Series A 280 to 31, the console 110 to 24. Your "clone dinosaurs" line plays the first time you open the animals. The builder's picture is still the retired look under the old camera, and the first-person moments before the break are still there: their removal is finished on its branch and in its last checks.

## Your playtest: what I took from it and what is being done

Your notes of 2026-12-17 and addenda 2 and 3 redirected the project. What I decided from them is in [`docs/design/03-rulings-from-the-owner.md`](docs/design/03-rulings-from-the-owner.md) (R31 to R56). Each ruling says whether it is your words or my reading.

| | What | Where it is |
|---|---|---|
| 1 | **Far fewer words**, one advisor, your three lines word for word | Live. "Underwhelmed?" and the diplodocus line wait for their moments: the first large predator's arrival scene, and a diplodocus in the game (R50) |
| 2 | **No body and no hint before the break**: the demo walk, pen inspections and test ride removed; a test fails if any text before the break gives the second half away | Done on its branch, merging with trunk and running its checks; next publish |
| 3 | **The seed starts built**: the visitor center and the lab stand when the game opens | Same branch as 2 |
| 4 | **The rota messages go** | Same branch as 2 |
| 5 | **The builder as a fixed isometric picture** with people walking | Builder lane, in progress; then the picked look's day picture |
| 6 | **The look**: all art again, by Astra (`gpt-6.3-astra`, xhigh) | Picked and revised (above); the first thirteen assets are on trunk in both forms. Astra is now making the buildings (the lab, the command center with its dome, security station, viewing platform, deck, strongpoint, helicopter) and the rest of the pen parts (the other two fences, the broken bay, the glass tunnel, the keeper hatch, the relay, the signs) |
| 7 | **The breach drawn as the look's night** (low resolution, hard pixels, dithered, dark) | First step live. Next: one light model for new and retired assets, then R53's poor night sight |
| 8 | **The opening scene**, your seven beats, and the sneaking breach (truce, companion rule, slower and blurrier, the map) | The opening exists in the rules (about 13 seconds from the cut to the map) and an agent is drawing its seven beats, to be proved with real keys on the built page before it reaches the site. The sneaking rules (R53 to R56) are being written |

After those: command centers with the purple glow, the T. rex scene, the map as a picture of your park with blue ink, then the frame, the mechanics and the ledger brought into line, with what was overturned marked and kept.

## My readings of your notes that you might want to change

1. **Personal risk without a body (R33, R39).** For now the three risky acts that were walks are choices that resolve at once. Later, personal risk is which command center you occupy (your purple glow): one close to the pens shows what a far one cannot, the game calls it risky, and at the break it is the dome the claw comes through and where you walk out. This is your agent's reading and I adopted it.
2. **The breach starts unarmed (R45).** You wrote "This is the sneaking part" and "you are slower and your vision is blurrier". I read that as no weapon until a security station.
3. **What breaks the truce (R43).** Alone and quiet you are mostly ignored. I made loud acts break it where they are heard: a shot, a sprint, a flare, a relay coming on. The animal that broke into the command center hunts as before.
4. **"Won't take one for the team the second time" (R44).** The first time you set off the warning with a companion and ignore it, a member of the detail takes the hit. From the second time, nobody does.
5. **The advisor (R36).** Your second and third lines read as one voice, someone from the lab talking to the boss. That character carries the builder's few words. "Underwhelmed?" is said when your first large predator arrives.
6. **The rota (R37).** Removed now. Later the six of the detail get a face and a name on the station each one staffs.
7. **The dome.** Your scene has a claw through "the command center dome". The command center is being redrawn with a dome and a tunnel at the back.
8. **How the builder picture is made.** The picked look draws real 3D models under a fixed orthographic camera (45 degrees round, 30 degrees up) with flat inks and a projected shadow, so a guest walks behind a building correctly and zoom never shows perspective.
9. **The breach's resolution.** Astra compared 480x270 with 320x180 on one camera and kept 320x180: the lettering still reads and the doorway is more unsettling. The game's breach is at 270 rows today and moves to the look's number with the next step.

Earlier decisions that still stand: the mechanics base and what I ruled into it (the detail as lives found at stations, contain or escape earned at the IPO, the bolt-hole and the underwriters' drill, the stunned animal that learned the way out, keeper tunnels, the animal that cannot be killed, no death ends the run); the pure simulation core that lets a script play the whole game; the IPO gate at $355M and the contain line at $900M; a relay held for 45 seconds, not 90 (R28). Retired by your notes: the "canopy" look and its 68 assets (they stay as stand-ins until replaced), the free 3D builder camera, every first-person moment in the first half, the breach as a shooter from its first second.

## What exists and still holds

- The whole game plays from the first screen to an ending card, in a browser and in Node. `pnpm play:node batch all 1 60 4` plays 60 seeds with three scripted personas and two skill profiles; every breach ends.
- 450 tests pass. `pnpm check:clean-clone` proves install, build and test from a fresh clone.
- A real browser was checked with real clicks, keys and touch events: click to look, pause on Esc, one draw per frame, loading and missing-WebGL lines, touch controls. A run is saved in the browser and survives a reload; a change to the rules discards older saves cleanly.
- `pnpm proof:shapes` builds a linear and a sprawling park and photographs both ([`docs/proof/shapes/`](docs/proof/shapes/README.md)). From above and on the map they differ plainly; at eye level they did not, and that question now belongs to the new breach look.
- The last full scripted browser run (`pnpm play:headless`) passed on `eb78f6f`. A later run timed out on its own 45-minute limit at move 1200 of 1312 with the game healthy; it will be rebuilt around the new opening.

## How to run

```
pnpm install
pnpm build              # typecheck and build to dist/ (works from any subpath)
pnpm test               # vitest: 450 pass
pnpm dev                # the game at /
pnpm play:node [persona] [seed]   # a whole run in Node, printed as a log
pnpm play:headless      # a whole run in a headless browser, shots in shots/play/ (half an hour without a GPU)
pnpm shots <name>       # photographs an asset into shots/
```

## Known mistakes

- The commit that added the drafts carried 25 MB of generated simulation output. It was removed in the next commit, but it stays in the history because `main` is never force-pushed.

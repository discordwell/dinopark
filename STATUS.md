# Status

Updated 2026-12-17T02:52Z by the coordinator.

## Playable now

A rough whole game. `pnpm dev`, open `/`, and you can play from the seed round through demo day, Series A, six days of operations and the IPO, then the breach at night to an ending card. Each screen has one line saying what to do next.

- Checked by a script, not yet by a person: `pnpm play:headless` plays that whole run in a real (headless) browser, saves a screenshot of each act, and checks that replaying its inputs in Node ends in the same state. On this machine (no GPU, busy) it took 32 minutes of wall time for 12 minutes of game clock.
- `pnpm play:node thrillSeeker 1` plays a whole run to an ending in Node in two seconds, with three scripted personas (`careful`, `thrillSeeker`, `twistAware`). `pnpm play:node batch all 1 60 4` plays 60 seeds of each.
- It is far too short and too safe: a scripted breach takes five to eight minutes of game time, and the scripted players died three times in 180 runs. Pacing and danger are the next work on the gameplay side.
- Every model is now a real asset (68 of 68 on the list). The ground tiles and fences are first passes and look it: their second pass is being made.

Five frames from the scripted browser run: [the builder with your regulation](docs/play/03-regulation.png), [the console between days](docs/play/04-operations.png), [the roll call](docs/play/08-roll-call.png), [the first strike](docs/play/09-first-strike.png), [the ending card](docs/play/10-ending.png). They are from different commits of tonight, so the art differs between them.

Also: `/look.html` and `/viewer.html?asset=<name>` show the art style and each finished asset (names in `src/contract/asset-names.ts`). The six members of your detail: [`docs/art/people/crew.png`](docs/art/people/crew.png).

## How to run

```
pnpm install
pnpm build              # typecheck and build to dist/ (works from any subpath)
pnpm test               # vitest: 368 pass, 2 wait
pnpm dev                # the game at /
pnpm play:node [persona] [seed]   # a whole run in Node, printed as a log
pnpm play:headless      # a whole run in a headless browser, shots in shots/play/ (half an hour without a GPU)
pnpm shots <name>       # photographs an asset into shots/
```

## Where the work is

| Stage | State |
|---|---|
| 1. Five blind mechanics drafts, each with a simulation | Done. [`docs/design/drafts/`](docs/design/drafts/) |
| 2. Judges, synthesis, referee | Done. The rules are [`docs/design/01-mechanics.md`](docs/design/01-mechanics.md), 94 numbered rules. The referee checked them against your notes line by line: [`docs/design/owner-ledger.md`](docs/design/owner-ledger.md). The merged simulation that tunes the numbers is still running. |
| 3. The typed contract | Done. [`docs/dev/architecture.md`](docs/dev/architecture.md) |
| 4. The headless game | Whole runs play in Node. The gameplay integrator is making the breach long and dangerous enough, and running 60 runs per persona for the numbers. |
| 5. A rough build playable from start to end | On `main` since 01:39Z, five hours ten minutes after the start (the target was six). The browser integrator is playing it act by act, with the mouse and keyboard as well, and fixing what stops a player. |
| 6. Gameplay, graphics, proof lanes | After the integrators report. |
| Asset stream | All 68 assets on `main`. Every batch is reviewed from photographs by a separate agent, and the findings go back to Astra as a second pass. Second passes merged: people and first-person items, effects and the animals' clips. Being made: ground tiles and fences, buildings (lights of their own at night). To do: props. |

## Known open problems

- A careful first-time player cannot reach the IPO gate with the numbers as written: the careful scripted park lists at $374M against a $600M gate and is sold. The merged simulation's results decide which numbers move.
- Your line that less than a third of the map is easy to cross at night is not met yet: the generator covers about 30% of public ground with slow ground against a target of 70%. My leaning is to light only the walk and the service roads, so everything else is slow in the dark. I will decide after walking it in the real game.
- The ground tiles show seams and squares, and nothing on the ground glows at night. Their second pass is being made.
- Buildings carry no light of their own at night, so the strongpoint, the goal of the level, does not stand out in the dark. That is in the buildings' second pass.

## Decisions you might want to change

1. **The mechanics base is seat-a (the builder-first draft).** The three judges each chose a different base (the owner's-rows judge seat-d, the buildable judge seat-a, the bold judge seat-b). All three ranked seat-a's simulation first, and it was first or second under every lens. Its builder makes the order of the guest walk the puzzle: each viewing point is a "moment", and the walk scores novelty, a reveal after a quiet stretch, a finale, and fear as the mean of the three scariest moments, inside a band guests will accept.
2. **What I ruled into it from the other drafts**, because the base read four of your lines away:
   - One member of the detail always leaves the bunker with you. The rest of the survivors wait at security stations, the farthest first, and you have to go and get them. A radio roll call says where each one is and which of your risky acts sent them there.
   - Contain or escape is earned by the valuation at the IPO, not by how the breach went.
   - A bunker far from the park is comfortable until the IPO, when an underwriters' drill times a response from it.
   - An animal you stunned in operations has learned the way out, and is loose in the breach whatever fence you bought. Lethal costs money now. Stun costs later.
   - Keeper tunnels run from the lab to a pen, the entrance is inside the pen, and it opens only when that pen's animal is loose.
   - The animal that broke into the bunker cannot be killed. It hunts in strikes, and you hear its call before each one.
   - No number of deaths ends the run. You reload at the last station.
3. **The art style is "canopy"**: saturated daylight and chunky forms in the builder, night rain under floodlights in the breach. A blind panel split three ways between three looks from Astra; canopy was the only one never ranked last. I also told Astra: no near-black bodies, and not orange-and-black, because your notes from earlier projects object to both. The predator is still a hot red-orange with oxblood stripes. Say so if you want a different animal colour.
4. **Scale.** The design's grid cell is 50 m on paper, so your 500 m regulation is ten cells. The world you walk is drawn smaller (24 m a cell for now) so that animals read from above and crossing the park takes minutes.
5. **Both halves run in a pure simulation core with fixed steps.** The browser only draws it. That is what lets a script play the whole game with no browser.
6. **The Codex (Astra) mechanics draft was last under every lens.** Its simulation could not fail its own dominance test. Astra is doing the art, where its first three looks were all strong.
7. Draft folders are named `seat-a` to `seat-e` so that judges could not tell the angle or the model. The map is in [`docs/design/drafts/README.md`](docs/design/drafts/README.md).

8. **The park is called "Caldera Reserve"** on the visitor center's sign. Astra chose the name; nothing else uses it yet.
9. **In first person you are the founder.** I asked for the arms to be dressed as the founder model (cream jacket, coral scarf), so the ending card shows who you have been.

## Known mistakes

- The commit that added the drafts carried 25 MB of generated simulation output. It was removed in the next commit, but it stays in the history because `main` is never force-pushed.

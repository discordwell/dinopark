# Status

Updated 2026-12-17T05:01Z by the coordinator.

## Live

**https://dinopark.discordwell.com serves `main` at `ecd7d9e`**, published 2026-12-17T05:01Z. `/version.txt` there shows what is live. I publish with `tools/publish-site.sh` after an integration only when typecheck, tests and the build pass and all three scripted personas finish eight seeds each in Node (24 runs, all reached an ending for this commit).

What that check does not cover: nobody has yet played this commit with a real mouse, a GPU or a phone. An agent went through what a real browser does differently and fixed what it found, proven with real clicks, keys and touch events in a headless browser: the night now waits for a click and pauses on Esc, each frame is drawn once (it was drawn twice), looking and walking are smooth between the 30 Hz steps, loading and a missing WebGL say so, and a phone gets touch controls for the night half (a stick, drag to look, buttons) and taps in the builder. The real Esc key and how it feels on a real screen could not be run here.

Known and being worked on:

- **A reload loses your run.** The page asks before it closes; saving and a Continue button are being built now.
- **The night half has had its first pass and is live**: darkness with pools of light, an 8 m walk with rails and verges inside its cells, planting, wrecks, relay beacons you can see across the park, the helicopter on the strongpoint's deck (frames in [`docs/proof/shapes/`](docs/proof/shapes/README.md)). A linear and a sprawling park still look too alike at eye level, and the breach map is still crude: both are next for the graphics lane.
- **The builder's panels cover too much of the park**, the park behind them is washed out, and animals do not show in their pens. A builder lane started on this at 04:52Z.
- **On a phone the builder's panels cover most of the map**, and portrait is unusable. Landscape, or a laptop, for now.
- **It is short**: a scripted breach is about eleven minutes against a design of thirty to forty. I refused one way to lengthen it: the tuning had raised each relay to a 90-second hold, which made a breach 60% holding a key. It is 45 seconds now (ruling R28), and the length has to come from the park's size, fetching survivors and detours, measured by play.
- **The IPO gate is now $355M and the contain line $900M** (ruling R24, from the scripted parks: a careful park goes public on about two seeds in three; a thrill-seeker's park earns Contain on about two in three).

## Playable now

A rough whole game. On the site or with `pnpm dev`: the seed round, demo day, Series A, six days of operations and the IPO, then the breach at night to an ending card. Each screen has one line saying what to do next.

- `pnpm play:headless` plays that whole run in a real (headless) browser, saves a screenshot of each act, and checks that replaying its inputs in Node ends in the same state. On this machine (no GPU, busy) it took 32 minutes of wall time for 12 minutes of game clock.
- `pnpm play:node thrillSeeker 1` plays a whole run to an ending in Node in two seconds, with three scripted personas (`careful`, `thrillSeeker`, `twistAware`). `pnpm play:node batch all 1 60 4` plays 60 seeds of each.
- It is still too short and too safe. The first round of rulings from play ([`docs/design/02-rulings-from-play.md`](docs/design/02-rulings-from-play.md), R17 to R27) is in: a flare now buys 20 seconds and no longer ends a strike, each station gives one flare once, a relay is a 30-second stand, every viewing point holds a relay, meadow is slow at night. A scripted breach went from about 7 to about 9.5 game minutes; the design asks for 30 to 40 for a first-time player. The gameplay lane is tuning toward that with a first-timer profile.
- Every model is a real asset (68 of 68 on the list), and every batch has had its second pass from Astra. A separate agent scores each batch from photographs: people, props, ground and effects are all at "ship" except three single assets with one fault each; the buildings (lit at night, a 16 m beacon on the strongpoint) scored 7.5 to 9, all twelve at "ship". A polish pass on ground, props and effects is live (the thrown flare and the broken fence now carry at night); A polish pass on people and animals is live too (each person dies their own way, stunned animals read from above); the buildings' polish is live as well (the bunker room now looks like the bunker from outside).

Five frames from the scripted browser run: [the builder with your regulation](docs/play/03-regulation.png), [the console between days](docs/play/04-operations.png), [the roll call](docs/play/08-roll-call.png), [the first strike](docs/play/09-first-strike.png), [the ending card](docs/play/10-ending.png). They are from different commits of tonight, so the art differs between them and from the live build.

Also: `/look.html` and `/viewer.html?asset=<name>` show the art style and each finished asset (names in `src/contract/asset-names.ts`). The six members of your detail: [`docs/art/people/crew.png`](docs/art/people/crew.png).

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

## Where the work is

| Stage | State |
|---|---|
| 1. Five blind mechanics drafts, each with a simulation | Done. [`docs/design/drafts/`](docs/design/drafts/) |
| 2. Judges, synthesis, referee | Done. The rules are [`docs/design/01-mechanics.md`](docs/design/01-mechanics.md), 94 numbered rules. The referee checked them against your notes line by line: [`docs/design/owner-ledger.md`](docs/design/owner-ledger.md). The merged simulation that tunes the numbers is still running. |
| 3. The typed contract | Done. [`docs/dev/architecture.md`](docs/dev/architecture.md) |
| 4. The headless game | Done. Whole runs play in Node for three personas; 180 runs gave the numbers behind the rulings from play. |
| 5. A rough build playable from start to end | On `main` since 01:39Z, five hours ten minutes after the start (the target was six). The browser integrator is playing it act by act, with the mouse and keyboard as well, and fixing what stops a player. |
| 6. Gameplay, graphics, proof lanes | All three running. Gameplay: rulings R17 to R26 merged, first-timer profile and tuning next. Proof: `pnpm proof:shapes`, `pnpm check:clean-clone`, the asset audit ([`docs/proof/assets.md`](docs/proof/assets.md)) and the README are merged. Graphics: started 04:20Z on the night half. |
| Asset stream | All 68 assets on `main`, each batch with a second pass. Astra is `gpt-6.3-astra` at xhigh from 03:41Z (your instruction); finished assets are not redone for that. Left: one last polish job with the faults that still stand after the reviews. |

## Known open problems

- A careful first-time player cannot reach the IPO gate with the numbers as written: the careful scripted park lists at about $370M against a $600M gate and is sold, every time. Ruling R24 moves the gate so that a careful park passes on about 70% of seeds; the gameplay lane is finding the number.
- Your line that less than a third of the map is easy to cross at night is not met yet: the generator covers about 30% of public ground with slow ground against a target of 70%. My leaning is to light only the walk and the service roads, so everything else is slow in the dark. I will decide after walking it in the real game.
- Brief bright things (a burning flare, a muzzle flash, a relay's spark) do not light the ground around them yet. The browser lane has the ask.
- The breach is about a quarter of its designed length. See above.
- The paper simulation that was to tune the numbers has run for over three hours without reporting. The real game's scripted players now do that job; I take the simulation's notes as they stand.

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

10. **Hosting.** Per your addendum 1, the brief's rule against public hosting is replaced for dinopark.discordwell.com only. I publish only builds that the scripted players finish.

## Known mistakes

- The commit that added the drafts carried 25 MB of generated simulation output. It was removed in the next commit, but it stays in the history because `main` is never force-pushed.

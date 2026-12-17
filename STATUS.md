# Status

Updated 2026-12-17T00:59Z by the coordinator.

## Playable now

Not yet a whole game. `main` boots to the first screen of the seed round: the site from above, the build palette, the ratings panel. Every unit of the game is merged (the park builder, the ratings, operations, the level generator, the breach, the animals, both sets of screens), but nobody has played them joined together yet. Two integrators are doing that now, one in Node and one in the browser.

What you can open today:

- `pnpm dev`, then `/` : the seed round's builder. Expect rough edges past the first few clicks.
- `/look.html` and `/viewer.html?asset=animal.apex` (or any name in `src/contract/asset-names.ts`): the art style and each finished asset. Seven animals and the pen kit are done; photographs are in [`docs/art/`](docs/art/).
- `/tech.html?mode=walk` or `?mode=build`: the movement and camera test yard.

## How to run

```
pnpm install
pnpm build          # typecheck and build to dist/ (works from any subpath)
pnpm test           # vitest: 348 pass, 3 wait for the scripted players
pnpm dev
pnpm shots <name>   # photographs an asset into shots/
pnpm play:headless  # boots the built game headless; grows into a whole run this stage
```

## Where the work is

| Stage | State |
|---|---|
| 1. Five blind mechanics drafts, each with a simulation | Done. [`docs/design/drafts/`](docs/design/drafts/) |
| 2. Judges, synthesis, referee | Done. The rules are [`docs/design/01-mechanics.md`](docs/design/01-mechanics.md), 94 numbered rules. The referee checked them against your notes line by line: [`docs/design/owner-ledger.md`](docs/design/owner-ledger.md). The merged simulation that tunes the numbers is still running. |
| 3. The typed contract | Done. [`docs/dev/architecture.md`](docs/dev/architecture.md) |
| 4. The headless game | Nine units built in parallel and merged. An integrator is building the scripted players and getting one whole run from the seed to an ending in Node. |
| 5. A rough build playable from start to end | In progress, late. The target was 02:30Z. A second integrator is playing the browser build act by act and fixing whatever stops a player. |
| 6. Gameplay, graphics, proof lanes | After stage 5. |
| Asset stream | 20 of 71 assets on `main`: the shared kit, the pen kit, seven animals. Astra is building the people and first-person items, and the buildings. Ground, fences, props and markers follow. |

## Known open problems

- A careful first-time player cannot reach the IPO gate with the numbers as written (about $400M against a $600M gate). The merged simulation's results decide which numbers move.
- Your line that less than a third of the map is easy to cross at night is not met yet: the generator covers about 30% of public ground with slow ground against a target of 70%. My leaning is to light only the walk and the service roads, so everything else is slow in the dark. I will decide after walking it in the real game.
- The animals' clip names differ in places from the contract's list. The people batch fixes that first.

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

## Known mistakes

- The commit that added the drafts carried 25 MB of generated simulation output. It was removed in the next commit, but it stays in the history because `main` is never force-pushed.

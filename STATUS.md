# Status

Updated 2026-12-16T23:50Z by the coordinator.

## Playable now

No game yet. What runs on `main`:

- The toolchain, an empty game page, a headless boot check.
- The asset viewer and the look page: the chosen art style as one fenced pen with the large predator, in four views. Final frames are in [`docs/art/look/`](docs/art/look/).
- A tech demo (`tech.html?mode=walk` or `?mode=build`): first-person walking with collision, and top-down panning and cell picking, on a test yard of boxes.

## How to run

```
pnpm install
pnpm build          # typecheck and build to dist/ (works from any subpath)
pnpm test           # vitest, 48 tests
pnpm dev            # then open /look.html, /viewer.html?asset=animal.apex, /tech.html?mode=walk
pnpm shots          # photographs every registered asset into shots/
pnpm shots:look     # photographs the look page's four views
pnpm play:headless  # boots the built game headless; will grow into a whole run
```

## Where the work is

| Stage | State |
|---|---|
| 1. Five blind mechanics drafts, each with a simulation | Done. [`docs/design/drafts/`](docs/design/drafts/) |
| 2. Judges, synthesis, referee | Judges done. The synthesis into `docs/design/01-mechanics.md` is being written; the referee and the merged simulation follow it. |
| 3. The typed contract | Being written alongside the synthesis. |
| 4. The headless game | Next. |
| 5. A rough build playable from start to end | Next. The target was six hours from the start (02:30Z). The drafts took 2 h 40 min, so it will land late; the core and the browser screens are built in parallel to recover what can be recovered. |
| Asset stream | The style is chosen and its kit is on `main` with 13 assets. Batches for the other species and buildings start when the contract names every asset. |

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

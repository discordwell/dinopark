This message is from the Dinopark coordinator agent, not from the owner. Nobody will answer questions: make every choice yourself and write down why.

# Brief: an asset batch for Dinopark

Goal: Dinopark is a browser game: the player builds a dinosaur park from a top-down view, then walks it in first person at night, in the rain, after the animals break out. You made the game's look and its art kit. This batch adds more assets in that look. The owner's standing complaint about earlier 3D work was that it looked "paper doll" and needed to "really pop": silhouettes that read at a distance, weight in the animation, bodies with volume. Hold that bar for every asset here.

Your working directory is a worktree of the repository on its own branch. Run `pnpm install` first.

## Read first

- `docs/art/style-packet.md`: the look, the palette, the rules of form, the budgets, and the recipe for building an animal from the kit.
- `src/assets/kit/`, `src/assets/animals/apex.ts`, `src/assets/registry.ts`, `src/contract/assets.ts`: the kit, the one finished animal, the registry and the asset interface (`root`, `clips`, `setPose(clip, t)` as a pure function of time, `clipLength(clip)`).
- `docs/art/look/`: the final frames of the look.
- `tools/shots.ts` and the viewer page: `pnpm shots <name>` photographs an asset from four angles and once in the middle of each clip. This machine has no GPU and WebGL runs in software, so take few screenshots per round and close every browser and server you start.

## Rules for every asset

- Procedural three.js code only: geometry built in TypeScript, textures drawn in code, animation in code as a pure function of `(clip, t)`. No model files, no image files, nothing fetched from the network.
- Pivot on the ground under the centre of mass (animals: under the hips), facing +Z, in metres, at the size given.
- Original designs. Real genera are fine. No film's creature design, no logos. No near-black bodies, and no asset that is simply orange and black. Each species has its own signature accent that reads from above in the builder view, different from every other species.
- Every clip reads in one frame: a person looking at a single still must be able to name the action.
- Many of these stand on screen at once. `make()` must share geometry, textures and materials between instances of the same asset (build them once and cache them), and `setPose` must stay cheap. State the measured cost in your notes: build one, then twenty, and report triangles and draw calls for one instance and the time of one `setPose` call.
- The contract is `src/contract/asset-names.ts`: it lists every asset by name with its size in metres, its pivot rule (read the `Pivot` comment: `base`, `span`, `tile`, `eye`, `centre`), the clips it must offer, and one line saying what it is and where the player sees it. Build each asset to its entry. If the right size differs from the listed one, build it right and change the size in the list in the same commit (a test compares them).
- Register each asset by adding its definition to the `assets` array of the index file named below. Do not edit `src/assets/registry.ts`: another artist is working in parallel and that file is shared.
- Another artist is changing other parts of `src/assets/kit/` at the same time. Edit only the kit files named below, and put new helpers in the new kit files named below.
- The shot set now has `4-top.png` (the builder's view from above by day) and `5-night.png` (the breach's light, twenty metres away). Look at both for every asset: it must be recognisable from above, and readable in the dark.
- Photograph every asset with `pnpm shots <name>`, look at every image, fix what looks flat, pinned-on, muddy or unreadable, and repeat. Check scale against the 1.8 m reference figure.

## The bar

- `pnpm build && pnpm test && pnpm shots <each name> && pnpm play:headless` exit 0.
- You have looked at the final screenshots of every asset after your last change.
- Commit on the branch you are on, one commit per asset. Do not push, do not merge, do not touch other branches.
- Keep `.audit/<batch>-notes.md` (git-ignored): what you tried, what each round of screenshots showed, the measured costs. If it exists, you are continuing: read it and carry on.

Your last message: at most twelve lines. For each asset: triangles, draw calls, the clips, and what you are least happy with. Then the commit.

## This batch

The batch is `props`: the furniture of the park and the three markers. Props are what makes the night level readable: lamps say where the walk is, signs say which animal is behind the dark fence, wrecks and crates are cover.

Index files: `src/assets/props/index.ts` (it already lists three props by another artist: add to the list, leave theirs alone) and `src/assets/markers/index.ts`. New kit file you may add: `src/assets/kit/props.ts`. You may read every other kit file and import from it, but edit none of them: another artist is editing `facilities.ts`, `practicals.ts` and `foliage.ts` now. Asset files go under `src/assets/props/` and `src/assets/markers/`.

In this order:

1. **`prop.lamp`**: the park lamp post along the walk, with `dead` and `on`. Dozens stand in a level. When the player restores a relay, the lamps of that exhibit come on, and that is the reward: a pool of warm light in the rain. `on` must read from sixty metres at night; `dead` must still be a recognisable lamp post in silhouette. The lamp's glow is part of the asset (an emissive head and a cheap ground pool); do not add real lights, the game adds those itself.
2. **`prop.sign.regulation`** and **`prop.sign.exhibit`**: the regulation sign stands at every security station and carries one sentence, exactly as the owner wrote it. Import it from `src/core/data/regulation.ts` (`REGULATION.sentence`) and draw it on the sign's face: never retype it. It must be legible at eye height from five metres. The exhibit sign stands at a viewing point. The asset takes no parameters, so it cannot name a species: design it so that it reads as "an animal is behind this fence" with no text that would be wrong for some species.
3. **`prop.jeep`** and **`prop.debris`**: the park jeep is the response team's vehicle on the console map by day (it must read from above at a small size) and a wreck in the breach. One asset, parked and intact, is enough; keep it chunky and in the park's livery. Debris is wreckage at the bunker door and at a broken fence: bent panels, a post, mesh.
4. **`prop.bench`** and **`prop.crate`**: a bench along the walk, and a supply crate that is cover in the breach (it replaces `demo.crate` in the game; make it clearly a park object, with the park's stencil).
5. **`marker.team`**, **`marker.incident`**, **`marker.relay`**: the first two stand on the console map by day, seen from above: a response team (the player sends it to an incident) and a live small breach (it must demand attention: this is the thing the player is meant to react to). They are symbols, not objects in the world, and should look like part of a control room's map table while staying in the park's look. `marker.relay` is in the world: a beacon on a mast, tall enough to see over the trees in the breach, dark in `dead` and lit in `on`, so the player can see which exhibits are restored from far away.

A note on the viewer: `src/viewer/main.ts` stages assets two ways, chosen by one test named `facility` (the buildings get a night camera of their own, park ground and a flood light; everything else stands in the habitat). Choose the staging that shows each of your assets honestly and add your folders to that test if you need the buildings' staging. Another artist is extending the viewer and `tools/shots.ts` at the same time, so keep your changes to those two files as small as you can.

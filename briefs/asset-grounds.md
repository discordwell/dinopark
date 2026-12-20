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

The batch is `grounds`: the ground the park stands on and the last parts of the pen. Almost every frame of both halves of the game is mostly these assets, so they decide whether the park looks like a place or like a board.

Index file: `src/assets/grounds/index.ts`. Kit files you may edit: `src/assets/kit/facilities.ts`, `src/assets/kit/practicals.ts`, `src/assets/kit/foliage.ts`. New kit file you may add: `src/assets/kit/ground.ts`. Asset files go under `src/assets/grounds/`. Read `src/assets/ground/terrain.ts` (the meadow and paddock ground), `src/assets/park/fences.ts` (the heavy bay and the guest rail) and `src/assets/park/viewing-platform.ts` first: they set the standard and you may reuse their parts, but do not change how the finished assets look.

The site is a grid of cells, 24 m to a cell (`CELL` in the list). A park has hundreds of ground tiles on screen at once, from above by day and at eye height at night. So for the tiles: one draw call per tile, geometry and material shared by every instance, and a pattern that does not show its repeat when forty of them lie side by side (vary by world position, not per instance). State the measured cost of 400 tiles.

In this order:

1. **`ground.path`** and **`ground.service-road`**: the guest walk and the keepers' road. The walk is the spine of both halves: by day the line the player draws through the park, at night the only lit ground, the way home. It must read from above as a clean, friendly promenade against the meadow, and from eye height at night as the place where you can see your feet. The service road is plainer and narrower in feel: gravel and tyre ruts, clearly not for guests. A tile must join its neighbours on any side without a seam, since walks turn and cross.
2. **`ground.forest`**, **`ground.water`**, **`ground.ridge`**: the terrain the player builds around. The forest floor is dark leaf litter and roots under the trees (the plants are separate assets): at night it is the ground that slows you. Water is the river: an obstacle in both halves, lively by day, black and reflective at night with rain on it. The ridge is a raised cell, 6 m at its top, with banked sides that meet a neighbouring ridge cell or fall to the meadow.
3. **`fence.wire`** and **`fence.electric`**: the two cheaper pen fences, one bay each (pivot `span`), to stand beside the finished `fence.heavy`. The player must tell the three tiers apart at a glance from above and in the dark, because which fence a pen has decides what gets out. Wire is the fence that comes free: posts and mesh, visibly not enough. Electric has insulators, warning plates and a lamp on each post that is lit in `on` and dark in `dead`.
4. **`fence.broken`** and **`ground.moat`**: a bay where an animal went through: posts bent outward, mesh torn and trailing, a gap wide enough for the animal. At night this is the single most important thing to notice about a pen. The moat is the ditch inside a tier-3 wall bay.
5. **`platform.deck`**: the feeding deck at the fence, where guests stand closest to an animal. It is the test-ride stage by day (the camera stands on it and looks into the pen) and the place where the crowd was thickest at night. Photograph it from on the deck at eye height too.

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
- Register each asset in `src/assets/registry.ts` under the exact name given. Put shared helpers in `src/assets/kit/`, not in the asset's own file, when a later animal would want them.
- Photograph every asset with `pnpm shots <name>`, look at every image, fix what looks flat, pinned-on, muddy or unreadable, and repeat. Check one animal next to the 1.8 m reference figure and next to `animal.apex` for scale.

## The bar

- `pnpm build && pnpm test && pnpm shots <each name> && pnpm play:headless` exit 0.
- You have looked at the final screenshots of every asset after your last change.
- Commit on the branch you are on, one commit per asset. Do not push, do not merge, do not touch other branches.
- Keep `.audit/<batch>-notes.md` (git-ignored): what you tried, what each round of screenshots showed, the measured costs. If it exists, you are continuing: read it and carry on.

Your last message: at most twelve lines. For each asset: triangles, draw calls, the clips, and what you are least happy with. Then the commit.

## This batch

The batch is `animals-a`: the predators the player fights. In the breach these are "fodder": they come in packs, jump at the player, and can be shot. They must be frightening in numbers and readable in the dark at twenty metres.

| Name | What it is | Size | Budget | Clips |
|---|---|---|---|---|
| `animal.velociraptor` | A pack hunter, feathered or scaled as you judge best for the look, lean and fast, with the sickle claw. It jumps at the player. | About 3 m long, hip at 1.1 m | 6,000 triangles, 2 draw calls | `idle`, `walk`, `run`, `attack` (a leaping pounce with both feet forward: plays once), `call` (head up, calling the pack), `stunned` (down and twitching, loops), `death` (plays once, holds) |
| `animal.dilophosaurus` | A mid-sized predator with twin crests on the skull. No neck frill and no spitting: those belong to a film. | About 6 m long, hip at 1.8 m | 9,000 triangles, 2 draw calls | `idle`, `walk`, `run`, `attack` (a lunging bite: plays once), `stunned`, `death` |
| `animal.compsognathus` | A tiny scavenger that comes in swarms of eight or more and feeds on what the others leave. | About 1 m long, hip at 0.3 m | 1,200 triangles, 1 draw call | `idle`, `run`, `attack` (a hopping bite: plays once), `feed` (head down, tearing, loops), `death` |

Do the velociraptor first: it is the animal the player will see most.

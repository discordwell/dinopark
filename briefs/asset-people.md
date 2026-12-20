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

The batch is `people`: the people, what the player holds in first person, the effects, and one fix to the animals.

Index files: `src/assets/people/index.ts`, `src/assets/firstperson/index.ts`, `src/assets/fx/index.ts`, `src/assets/props/index.ts` (only for the three props below). Kit files you may edit: `src/assets/kit/specimen.ts`, `src/assets/kit/animal.ts`. New kit files you may add: `src/assets/kit/people.ts`, `src/assets/kit/fx.ts`. Asset files go under `src/assets/people/`, `src/assets/firstperson/`, `src/assets/fx/`, `src/assets/props/`.

In this order:

1. **The animals answer the clips the list names.** The seven animals were built before the list existed, and their clip names differ from it (for example `graze` where the list says `eat`, `call` where it says `roar`, a pounce called `attack` where the list has both `attack` and `leap`). Make every animal offer every clip its entry in `src/contract/asset-names.ts` lists, under those names, each reading as that action in one frame: `attack` is a bite or strike at close range, `leap` is the airborne pounce, `eat` is head-down feeding, `roar` is the call or threat display, `charge` is the head-down run. Keep extra clips such as `stunned` if you like. Rerun `pnpm shots` for the animals and look at the new clips.
2. **`person.detail`**: a member of the player's private security detail. These six people are the player's lives: when an animal is about to kill the player, one appears, stops it, and usually dies. They must read as capable and as individuals. Build one body with six variations chosen by a parameter the game can pass later (for now `make()` builds variation 0, and export a `makeDetail(index: number)` beside it): different builds, skin tones, hair or helmet, and one bright personal marking each (an armband, a scarf, a stripe on the helmet) so the player can tell who just died. Tactical but not military: park security, in the park's colours. Clips as listed (it includes `tackle`, the moment they throw themselves between the player and the animal, and `death`).
3. **`person.guest`**, **`person.keeper`**, **`person.founder`**: guests in holiday clothes with a few colour variations, keepers in the park's work uniform, the founder (the player's character, seen in the third person only on cards and in the builder). Chunky and readable like the rest of the look, with real hands, feet and faces suggested by form, not painted dolls. Clips as listed.
4. **`fp.hands`**, **`fp.rifle`**, **`fp.flare`**: what the player sees in first person, drawn in camera space (pivot `eye`: the origin is the eye, the camera looks along -Z). Two forearms and hands holding a carbine low and to the right, with `idle` (breathing sway), `walk`, `run`, `aim`, `fire` (a kick with the muzzle rising), `reload`, `throw` (the left hand throws the flare), `interact` (the left hand reaches forward, for holding a relay switch). The rifle and the flare are separate assets the hands hold. Photograph these through a first-person camera: add a small `?fp=1` mode to the viewer page for `eye`-pivot assets that renders them as the player sees them, at 75 degrees of vertical field of view, over the night scene.
5. **Effects**: `fx.muzzle`, `fx.tracer`, `fx.flare-glow`, `fx.spark`, `fx.blood`, `fx.dust`, `fx.stun`. Each is geometry and material animated by `setPose(clip, t)`, with a light where the list's line says it lights the scene. No flat single card seen edge-on. They must read in the dark and in rain.
6. **Props**: `prop.carcass`, `prop.flare`, `prop.radio`.

The detail member is the most important asset in this batch. Do it before the guests.

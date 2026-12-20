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

The batch is `buildings`: the buildings, the tunnels and the vehicles. Each one has two lives. By day, from above, it is a part the player places in the builder and must find again at a glance. At night, at eye height, it is a place in the level: somewhere to run to, hide in, or be trapped in.

Index file: `src/assets/buildings/index.ts`. Kit files you may edit: `src/assets/kit/facilities.ts`, `src/assets/kit/practicals.ts`. New kit file you may add: `src/assets/kit/buildings.ts`. Asset files go under `src/assets/buildings/`.

The existing `station.security`, `gate.pen` and `platform.viewing` in `src/assets/park/` set the standard and the roof-signature rule: every structure carries a signature that reads from above without a label.

In this order:

1. **`building.bunker`** and **`bunker.interior`** and **`bunker.console`**: the command bunker. Outside: a low hardened building with one heavy door, an antenna mast, a roof signature. Inside (`bunker.interior`) is where the second half of the game opens: the player is on the floor, the largest animal in the park has just torn through the wall, rain and floodlight come through the hole, the console is sparking. Build the interior as a room the camera can stand in at eye height 1.7 m, with the breach hole in one wall big enough for the predator's head, the console desk with its screens (`bunker.console`, clips as listed), a door on the far side, emergency lighting. The `breached` clip of the list is this state; `closed` or `idle` is the intact room by day. Photograph the interior from inside, at eye height, facing the hole, under the breach lighting: add what the viewer page needs for that.
2. **`building.strongpoint`** and **`vehicle.helicopter`**: the goal of the level. A vault-like building with a helipad on its roof and a door that opens (`open`, `closed`); the helicopter with `idle`, and `takeoff` for the escape ending. The strongpoint must be the most visible building in the park at night: the player navigates toward it.
3. **`building.lab`** and **`building.visitor-center`**: the two buildings the player places first. The lab is the keepers' hub and has the hatchery; the keeper tunnels start under it. The visitor center is where the guest walk starts and ends: the friendliest building in the park, with the park's sign.
4. **`tunnel.keeper`**, **`tunnel.keeper.hatch`**, **`tunnel.glass`**: the keeper tunnel is an underground service corridor the player walks through in the breach, lit by caged lamps, one bay per piece (pivot `span`); the hatch is its entrance inside a pen, a cage over a stairwell (`open`, `closed`). The glass tunnel is the guests' walk-through tube inside a pen: by day the best view in the park, at night a glass corridor with an animal on the other side.
5. **`relay.box`** and **`station.ammo`**: the relay is what the player must switch on at each exhibit before the strongpoint's door opens: a power cabinet on a post with a big lever and a lamp that is dead (`dead`) and then lit (`on`). It must be findable in the dark from thirty metres once the player knows what to look for. The ammunition locker stands inside a security station.

The bunker interior is the most important asset in this batch: it is the first thing the player sees when the game turns.

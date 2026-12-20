This message is from the Dinopark coordinator agent, not from the owner. Nobody will answer questions: make every choice yourself and write down why.

# Brief: the second pass on the winning look, and turning it into the game's art kit

[a line withheld: it names something private]

Your working directory is the canopy worktree with trunk merged in. Run `pnpm install` first.

## Read first

- `docs/art/style/canopy.md`, `src/assets/style/canopy/`, `src/stylepage/canopy/`: the look as it stands.
[a line withheld: it names something private]
- The two losing looks are on branches of this repository. Read their code and packets with `git show asset/style-floodlight:<path>` and `git show asset/style-diorama:<path>` (start with `docs/art/style/floodlight.md`, `docs/art/style/diorama.md`, and each one's `src/assets/style/<name>/`). Their screenshots are in `/home/user/trees/style-panel/packet-1` and `packet-2`. Do not check those branches out.

## The rulings (the coordinator's, from the panel)

[a line withheld: it names something private]
2. **The breach is replaced by Floodlight's staging.** All three judges asked for it. Night or deep storm dusk, rain, a cold white rim on teeth and jaw edge, sodium and floodlight practicals reflected in wet ground, a wet red mouth, and a low warm practical under the jaw (Diorama's idea). The warm sunset breach goes. The animal must separate from the sky and the treeline at 25 m: a cool rim light or a value break, never an orange animal on an orange sky.
[a line withheld: it names something private]
[a line withheld: it names something private]
5. **No near-black and not orange-and-black.** The owner has said in another project that designs default to orange and black, and ruled near-black bodies out. Keep the predator hot and saturated so that it pops on green, but replace its near-black bars with a deep colour that has hue (oxblood, deep teal or indigo), and give no asset a body that reads as black. Each species will need its own signature accent that reads from above; say in the packet how the palette leaves room for five species.
6. **Things read from above.** Every structure carries a roof-visible signature (Diorama's rule): the security station, the gate and the viewing platform must each be findable in the builder view without a label. The heavy fence must look as if it could hold the animal (braced posts, concrete shoes); the light fence must look as if it could not.
7. **No flat cards.** No flame, cloud, leaf or rail may be a single flat plane seen edge-on or as a cut-out.

## What to make

1. **Fix the predator and the pen kit** under the rulings above.
2. **Turn the look into a kit** that later asset batches build on. Move and reshape the code so that it lives in these places, and delete the old paths in the same pass:
   - `src/assets/kit/`: the palette as named constants, the material and canvas-texture helpers, the body-building helpers (lofted or ringed hulls, limbs, jaws, hides), the plant and structure helpers. A second species must be buildable mostly from these.
   - `src/assets/animals/apex.ts`, `src/assets/park/*.ts` (fences, gate, viewing platform, security station), `src/assets/plants/*.ts`, `src/assets/ground/*.ts`: the assets themselves.
   - `src/assets/registry.ts`: register them all in the shared registry under these names: `animal.apex`, `fence.light`, `fence.heavy`, `gate.pen`, `platform.viewing`, `station.security`, `plant.<kind>` for each plant, `ground.pen`, `ground.park`. Keep `demo.crate`. The shared viewer page and `pnpm shots` must show them.
   - `src/gfx/lighting.ts`: two lighting presets as functions that set up a scene: `builderDay(scene)` and `breachNight(scene)`, each returning what the caller needs to update or dispose (lights, sky, fog, rain). The game's renderer will call these. They take no clock: anything that moves takes a time argument.
   - `look.html` and `src/lookpage/`: the pen screen, renamed from `style-canopy.html`, with the same four views and `?t=`. Change the page input in `vite.config.ts` and the `package.json` script to `shots:look`, writing `shots/look/`.
   - `docs/art/style-packet.md`: the packet, rewritten for the final look, at most 1,500 words, with the rulings above folded in as rules, the budgets, and a short "how to build an animal" recipe that names the kit functions. Remove `docs/art/style/canopy.md`.
3. **Each clip needs a length.** Extend `AssetInstance` in `src/contract/assets.ts` with `clipLength(clip: string): number` in seconds (loops repeat at that length; `death` and `attack` play once and hold the last pose), implement it for every asset, and make `tools/shots.ts` take its mid-animation frame at half the clip's length. Keep `demo.crate` working.
4. **Hold a budget that suits forty assets on screen**: the predator at most 20,000 triangles and at most 8 draw calls. Merge geometry and share materials to get there. The pen scene's builder view is at 562,654 triangles now, mostly plants: bring a single plant under 1,500 triangles, and prefer instancing where the same plant repeats. Report the counts on `window.__stats` as before.
5. **Screenshots.** Run `pnpm shots:look` and `pnpm shots animal.apex`, look at every image, compare against the judges' findings one by one, fix, and repeat until each finding is answered. Then copy the final four views and the six clip frames into `docs/art/look/` as PNG, so the record of the look is in the repository.

## The bar

- `pnpm build && pnpm test && pnpm shots:look && pnpm shots animal.apex && pnpm play:headless && pnpm tech:check` exit 0.
- Each `paper_doll` entry for packet-3 and each fix from the judge who chose packet-3 is answered in the final frames. List each in `.audit/style-pass2-notes.md` with the frame that shows it.
- No code is left under `src/assets/style/` or `src/stylepage/`.
- Commit on this branch in a few commits. Do not push, do not merge, do not touch other branches.

## Working rules

- Keep `.audit/style-pass2-notes.md` (git-ignored) and append what you tried and what each round of screenshots showed. If it exists, you are continuing: read it and carry on.
- No GPU here: WebGL runs in software. A few screenshots per round at 960x540. Close every browser and server you start.
- No model files, no image files as inputs, nothing fetched from the network.

Your last message: at most ten lines. What changed in the animal, the triangle and draw-call counts for the animal and the builder scene, any judge finding you did not answer and why, and the commit.

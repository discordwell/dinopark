This message is from the Dinopark coordinator agent, not from the owner. Nobody will answer questions: make every choice yourself and write down why.

# Brief: the second pass on the ground tiles and fences

Goal: Dinopark is a browser game: the player builds a dinosaur park from a top-down view, then walks it in first person at night, in the rain, after the animals break out. You made its look, its kit and its ground tiles and fences. A reviewer then judged the photographs against your style packet and the owner's bar ("paper doll" is the complaint to avoid; it must "really pop"). Seven of ten came back SECOND_PASS. These assets fill most of every frame of the game, in both halves, so this pass matters more than any other.

Your working directory is a worktree on branch `asset/grounds2`, cut from trunk. Run `pnpm install` first.

## Read first

1. The review: `/home/user/coordinator/jobs/asset-grounds/review-1.json`: each asset has `findings` with the image, the problem, a one-sentence fix and a severity (`must`, `should`, `nice`), and it ends with `across_batch`. The images it names are in `/home/user/trees/asset-grounds/shots/` (read only; do not run anything there).
2. `docs/art/style-packet.md`, `docs/art/look/builder.png` and `docs/art/look/eye-breach.png`: the finished look by day from above and at night at eye height.
3. How the game places tiles: `src/core/view/builderView.ts` and `src/core/view/firstPersonView.ts` (search for `ground.`). Each cell of a 24 m grid gets one tile, axis-aligned, **never rotated, with no knowledge of its neighbours**. That is a fixed constraint for this pass: you cannot ask for corner or junction pieces. So every tile must work in any arrangement by itself.

## What that constraint means

- **A tile has no direction.** The walk turns, crosses and ends; the river runs any way; roads branch. Nothing in a tile may run along one axis: no S-curves down the walk, no strip down the road, no ripples that flow north. Build surfaces that are true in every direction (pavers square to the grid, gravel with ruts suggested by wear and not by lines, water that moves in place).
- **Two neighbours of one kind must join into one surface with no seam**, and a tile's edge against the meadow must not be a hard square. Decide how: a pattern that is periodic over 24 m in both axes, or driven by world position in the shader; an edge that is ragged, banked or kerbed in a way that still closes against a neighbour of the same kind (for example a tile that reaches a little past its cell with an irregular edge, drawn so that overlapping neighbours do not flicker). Prove it with the 3×3 plates below.
- **No baked blotch or feature that repeats every 24 m**: vary the low frequencies by world position or leave them out.
- **The ridge is a mesa, not a mound.** Its crown reaches the cell's edges at full height, so a row of ridge cells is one plateau and a single cell is a butte; rock and cliff bands built as volumes on the faces; smooth shading that follows the strata. Only the builder shows it raised (the first-person level is flat), so it is judged from above.
- **The five ground kinds differ at a glance** from above by day against the meadow, and at night at eye height: the guest walk is cream concrete and is the lit, safe way, with markers that glow at twenty metres in rain; the forest floor is the darkest and coolest ground of the five, with roots that are roots; the service road is plainly for vehicles; water is black and reflective at night.

## The fences

- Every `must` and `should` on `fence.electric`, `fence.broken`, `fence.wire`, `ground.moat`, `platform.deck`. Take the `nice` ones where they are cheap.
- **`fence.electric`: `on` and `dead` must differ across the whole bay, most of all in the dark.** Live strands that glow, lanterns that light, a hum you can see; dead is dark and inert. Whether this bay is live decides whether it holds an animal.
- **`fence.broken` is the wreck of a real bay**, built from the same parts as the bays it comes from (the reviewer saw pencils and fingers), with wreckage on the ground and something that catches the eye at night: sparking cable ends, a swinging lamp, hazard tape torn loose. It is the most important thing for the player to notice about a pen in the dark.
- **The tiers read in order from above**: wire weakest, electric stronger, the heavy wall strongest, and the four fence assets look like one family. Wire must not vanish from above.
- **Gold is reserved** by the packet for moving clearance: take it off static parts.
- **Light at night is part of the asset**: emissive values that survive the breach lighting (ACES, exposure 0.83) and a glow on the ground or parts nearby built into the asset. Assets may not add real lights.

## The photographs must show more

You own `src/viewer/main.ts` and `tools/shots.ts` in this pass (no other artist may edit them now). Keep every existing plate of every other asset exactly as it is: the viewer stages assets two ways, chosen by one test named `facility`, and other artists' plates depend on it. Add, for ground tiles only:

- `6-grid-top.png`: a 3×3 block of the tile laid on `ground.park`, from the builder's camera by day, with meadow visible around it.
- `7-grid-night.png`: the same block at eye height under the breach lighting, the camera standing on the meadow two metres outside the block and looking across it.
- For `ground.path` also `8-walk-top.png`: an L-shaped walk of five cells with a T-junction, on `ground.park`, from above: the plate that proves a turning walk reads as one walk.
- For `fence.electric`, a night plate of each state.

## Limits

- Edit only `src/assets/grounds/**`, `src/assets/park/fences.ts` if the family needs it (do not change how `fence.heavy` and `fence.light` look), the kit files `ground.ts`, `facilities.ts`, `practicals.ts`, `foliage.ts`, and the two viewer files above. Other artists are working now in the people, first-person, effects and animal files.
- If a size changes, change it in `src/contract/asset-names.ts` in the same commit. Change nothing else there.
- Hundreds of tiles are on screen: one draw call per tile, shared geometry and material, and report the frame cost of 400 of each tile again (the ridge was 193 ms per frame for 400 in software: bring it down).

## The bar

- `pnpm build && pnpm test && pnpm shots <each of the ten> && pnpm play:headless` exit 0. (`pnpm play:headless` now plays a long run and can take ten minutes or more on this machine: run it once, at the end. `pnpm shots` with names has a 180 second limit per call: photograph two or three assets per call.)
- You have looked at every final frame after your last change, and for each `must` and `should` finding your notes name the frame that now answers it.
- Copy each tile's `6-grid-top.png` and `7-grid-night.png`, the walk plate, and each fence's `4-top.png` and `5-night.png` into `docs/art/grounds/<name>/`. Keep each PNG at 960x540 or smaller.
- Commit on `asset/grounds2`, one commit per asset or shared fix. Do not push, do not merge, do not touch other branches.
- Keep `.audit/grounds2-notes.md` (git-ignored) as you go; if it exists, you are continuing.

Your last message: at most twelve lines. For each asset: what changed, the cost, and what you are still least happy with. Then the commit.

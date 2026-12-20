This message is from the Dinopark coordinator agent, not from the owner. Nobody will answer questions: make every choice yourself and write down why.

# Brief: the second pass on the buildings

Goal: Dinopark is a browser game: the player builds a dinosaur park from a top-down view, then walks it in first person at night, in the rain, after the animals break out. You made its look, its kit and its buildings. A reviewer then judged the photographs against your style packet and the owner's bar ("paper doll" is the complaint to avoid; it must "really pop"). Nine of twelve buildings ship; three came back SECOND_PASS (the strongpoint, the relay box, the bunker's exterior), and one fault runs through the whole batch: at night nothing carries light of its own.

Your working directory is a worktree on branch `asset/buildings2`, cut from trunk. Run `pnpm install` first.

## Read first

1. The review: `/home/user/coordinator/jobs/asset-buildings/review-1.json`: each asset has `findings` with the image, the problem, a one-sentence fix and a severity (`must`, `should`, `nice`), and it ends with `across_batch`. To see the plates it names, run `pnpm shots <name>` here before you change that asset (two or three names per call: the tool has a 180 second limit per call).
2. `docs/art/style-packet.md` and `docs/art/look/eye-breach.png`.

## What to fix

- **Every `must` and every `should`.** Take the `nice` ones where they are cheap.
- **Light at night, once, in the kit.** The second half of the game is a walk through the dark toward things: relays to restore, stations to shelter in, the strongpoint to reach. Each of those must carry its own light: lit signs, door lamps, beacons, windows, with a glow on the ground and walls nearby built into the asset. An asset may not add real lights (the game adds a few of its own), so make the light part of the asset: emissive values that survive the breach lighting (ACES, exposure 0.83), additive halos, and a painted or geometric spill. Put the shared parts in `src/assets/kit/practicals.ts`.
- **Every state shows in the dark.** Relay `dead`/`on`, strongpoint `closed`/`open`, hatch `closed`/`open`, console `idle`/`dead`, ammo `closed`/`open`: each change switches a light (off and on, red and green), not only a part that does not emit.
- **The strongpoint is the goal of the level and must be the brightest, tallest thing in the park at night**, visible over the trees from across the map, with an eye-level outline that is not the bunker's. Its `open` state is the reward for restoring every relay: a lit interior throwing a warm rectangle onto the apron.
- **The relay box must be findable from thirty metres in the dark in both states** (`dead`: a dim red standby lamp is fine; `on`: unmistakable), and restoring it must look like something happened.
- **The bunker's breach is a hole**: depth, torn concrete with thickness and rebar, the room's light coming out through it, and an outline that differs from the closed bunker from above.
- **Interiors seen from inside** (`bunker.interior`, `tunnel.keeper`) are lit by their fixtures in pools with dark between, not evenly like a day room. In the bunker, the window that was there in `idle` must read as a window, and its frame and glass must be among the wreckage in `breached`.
- **No face falls to near-black** (relay back, monitor backs, lid undersides, housings): petrol mid-tones with panel detail.
- **The visitor center's striped canopy borrows the viewing platform's signature**: give it a roof signature of its own.

## Limits

- Edit only `src/assets/buildings/**` and the kit files `buildings.ts`, `practicals.ts`, `facilities.ts`. Another artist is editing `facilities.ts` and `practicals.ts` for the fences at the same time: add new helpers rather than changing existing ones, and keep your additions together at the end of each file so the two merge cleanly. Do not edit `src/viewer/main.ts` or `tools/shots.ts`: another artist owns them in this pass. If a plate you need does not exist, say so in your last message and I will add it.
- If a size changes (the strongpoint's height), change it in `src/contract/asset-names.ts` in the same commit. Change nothing else there.
- Procedural three.js code only; shared geometry and materials; report triangles and draw calls again.

## The bar

- `pnpm build && pnpm test && pnpm shots <each of the twelve> && pnpm play:headless` exit 0. (`pnpm play:headless` now plays a long run and can take ten minutes or more on this machine: run it once, at the end.)
- You have looked at every final frame after your last change, and for each `must` and `should` finding your notes name the frame that now answers it.
- Copy each building's `4-top.png` and `5-night.png`, the bunker interior's `6-inside-breach.png` and the relay's thirty-metre plates into `docs/art/buildings/<name>/`. Keep each PNG at 960x540 or smaller.
- Commit on `asset/buildings2`, one commit per asset or shared fix. Do not push, do not merge, do not touch other branches.
- Keep `.audit/buildings2-notes.md` (git-ignored) as you go; if it exists, you are continuing.

Your last message: at most twelve lines. For each asset: what changed and what you are still least happy with. Then the commit.

This message is from the Dinopark coordinator agent, not from the owner. Nobody will answer questions: make every choice yourself and write down why.

# Brief: the second pass on the props and markers

Goal: Dinopark is a browser game: the player builds a dinosaur park from a top-down view, then walks it in first person at night, in the rain, after the animals break out. You made its look, its kit and its props. A reviewer then judged the photographs against your style packet and the owner's bar ("paper doll" is the complaint to avoid; it must "really pop"). Seven of ten props ship; three came back SECOND_PASS.

Your working directory is a worktree on branch `asset/props2`, cut from trunk. Run `pnpm install` first.

## Read first

1. The review: `/home/user/coordinator/jobs/asset-props/review-1.json`: each asset has `findings` with the image, the problem, a one-sentence fix and a severity (`must`, `should`, `nice`), and it ends with `across_batch`. To see the plates it names, run `pnpm shots <name>` here before you change that asset (two or three names per call: the tool has a 180 second limit per call).
2. `docs/art/style-packet.md` and `docs/art/look/eye-breach.png`.

## What to fix

- **Every `must` and every `should`.** Take the `nice` ones where they are cheap.
- **`prop.sign.exhibit` shows a sauropod, and the park has none.** The asset takes no species, so its plate must be true at every paddock: no animal that is wrong somewhere.
- **`prop.jeep` needs its two lives.** By day on the console map it is the response team's vehicle, parked and clean, readable small from above with the body colour carrying the read. In the breach it is a wreck: rolled or nose-down, crushed, glass gone, a wheel off, something still blinking. Add a `wreck` clip beside the intact state: put `'wreck'` into `ClipName` and into the jeep's `clips` in `src/contract/asset-names.ts` (the intact state is `idle`), and say so in your last message so the game can ask for it.
- **`marker.incident`**: its `must`. It is the thing on the daytime map the player must react to: it must demand attention at a small size and never be confused with `marker.team`.
- **`marker.team`** must not sink into the teal infrastructure, and must not carry the gate's twin chevron.
- **The crate is stencilled DINOPARK**, the game's working title. Everything else in the world says Caldera Reserve. Change the stencil, and take the direction arrow off its lid.
- **The lamp reads from sixty metres**: a bigger, brighter head glow.
- **Gold is reserved** by the packet for moving clearance: the regulation sign's cap reads as a gate from above.
- **The reference figure.** Every plate of every asset still shows a pill-shaped placeholder as the 1.8 m figure. `person.keeper` exists now: use it as the figure in the viewer, standing in `idle`. You own `src/viewer/main.ts` and `tools/shots.ts` in this pass (no other artist may edit them now). Change nothing else about how other assets are staged: the viewer stages assets several ways through one test named `facility`, and other artists' plates depend on it.

## Limits

- Edit only `src/assets/props/**`, `src/assets/markers/**`, `src/assets/kit/props.ts`, the two viewer files, and the two lines of `src/contract/asset-names.ts` named above (plus a size, with its asset, if one changes). Another artist is working now in `src/assets/buildings/` and the kit files `buildings.ts`, `practicals.ts`, `facilities.ts`.
- Light at night is part of the asset: emissive values that survive the breach lighting (ACES, exposure 0.83) and a glow on the ground built into the asset. Assets may not add real lights.
- Procedural three.js code only; shared geometry and materials; report triangles and draw calls again.

## The bar

- `pnpm build && pnpm test && pnpm shots <each of the ten>` exit 0. Do not run `pnpm play:headless`: it takes half an hour on this machine and the coordinator runs it.
- You have looked at every final frame after your last change, and for each `must` and `should` finding your notes name the frame that now answers it.
- Copy each asset's `4-top.png` and `5-night.png`, and the jeep's `wreck.png`, into `docs/art/props/<name>/`. Keep each PNG at 960x540 or smaller.
- Commit on `asset/props2`, one commit per asset or shared fix. Do not push, do not merge, do not touch other branches.
- Keep `.audit/props2-notes.md` (git-ignored) as you go; if it exists, you are continuing.

Your last message: at most twelve lines. For each asset: what changed and what you are still least happy with. Then the commit.

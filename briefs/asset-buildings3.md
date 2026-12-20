This message is from the Dinopark coordinator agent, not from the owner. Nobody will answer questions: make every choice yourself and write down why.

# Brief: the last polish on the buildings

Goal: Dinopark is a browser game: the player builds a dinosaur park from a top-down view, then walks it in first person at night, in the rain, after the animals break out. You made its look and every model in it. The game is now public and its owner is playing it. A reviewer judged your second pass on the buildings from photographs: all twelve ship, and the first review's chief complaint (nothing lit at night) is answered. This job closes what still stands, so that nothing a player walks past looks unfinished.

Your working directory is a worktree on branch `asset/buildings3`, cut from trunk. Run `pnpm install` first.

## Read first

1. `/home/user/coordinator/jobs/asset-buildings2/review-2.json`: two reviewers' entries; each asset has `findings` (image, problem, one-sentence fix, severity) and each ends with `across_batch`.
2. `docs/art/style-packet.md` and `docs/art/look/eye-breach.png`.
3. To see a plate a finding names, run `pnpm shots <name>` here before you change that asset (two names per call: the tool has a 180 second limit per call).

## What to fix

Every `should`, and the `nice` ones that are cheap. In order of what a player meets:

- **`bunker.interior` from outside.** The game stands this room at the spawn, apart from `building.bunker`. A player who steps out through the hole and turns round sees its outer shell: a flat dark slab with a hole cut in it, which looks like a placeholder box. Dress the outer faces as the bunker: cream concrete, the teal roof band, a plinth, the torn edge with rebar. Make the hole in the room and the tear in `building.bunker` look like the same event. This is the first thing the player sees in the night half.
- **`relay.box` dead** is the smaller and dimmer signal, yet the dead relay is what the player hunts across the park. Grow the dead red halo to at least the on halo's radius and brightness and keep the pulse. Lift the lid top from near-black and carry the gold band onto its edge.
- **`tunnel.keeper`**: its inside in the breach is lit like daytime. It is the one safe place in the level: drop the base wall and floor value by about half and let each ceiling panel throw a clear warm pool, so the bays alternate bright and dim. Its shell from above is a black capsule: petrol mid-tone with a gold or mint ridge stripe, so the builder shows the keepers' route.
- **`tunnel.keeper.hatch` closed**: the red lamp is unlit beside the green one. Same emissive strength and halo for both states, so a shut hatch can be found in the dark.
- **Light that shows by day.** The baked pools and halo planes render in daylight as pale stains: the console's floor spill, the helicopter's landing pool and tail strobe halo, the relay's mint halo, the strongpoint's mast glow. The builder half is in daylight and these buildings stand in it. Make each one fade with the scene's brightness. If an asset cannot know the time of day from what it is given, find the one cheapest sound way (for example a material whose additive glow is small against a bright background and strong against a dark one) and use it for all of them; say what you chose.
- **Near-black faces that read large**: the strongpoint's tower shaft, the helicopter's engine pods (one fairing running into the boom), the left ceiling of the bunker room, the glass tunnel's base kerb. Lift each to petrol mid-tone.
- **The helicopter from above** is teal on green: a cream or gold band across the cabin roof and boom. The game will stand it on the strongpoint's flight deck: if the strongpoint does not export its deck height, export it as a named constant from the strongpoint's file and say its name and value in your last message.
- **The strongpoint's open door** is the reward: a brighter, wider warm rectangle on the apron, and keep an open-at-night frame in the delivered set.
- **The bunker's breach**: a warm spill three to four metres onto the apron, cream chunks in the debris, and one readable silhouette in the gallery that says command bunker.

## Limits

- Edit only `src/assets/buildings/**` and the kit files `src/assets/kit/buildings.ts`, `facilities.ts`, `practicals.ts`. Other assets use `practicals.ts`: add to it and change no existing value unless you photograph one path lamp and one fence before and after and they are unchanged. Do not edit `src/viewer/**`, `tools/**`, `src/contract/**`, or any other asset folder: another artist is working in the people and animals now.
- Change no clip name, no size and no export name: the game calls them.
- Do not undo what the review lists as fixed.
- Assets may not add real lights. Procedural three.js code only; shared geometry and materials; report triangles and draw calls for anything that grew.

## The bar

- `pnpm build && pnpm test` exit 0, and `pnpm shots` for every asset you touched. Do not run `pnpm play:headless`.
- You have looked at every final frame after your last change, by day and at night, and for each finding your notes name the frame that now answers it.
- Copy each touched asset's `4-top.png` and `5-night.png` into `docs/art/buildings/<name>/` (960x540 or smaller), with the strongpoint's open-at-night frame and the bunker room seen from outside.
- Commit on `asset/buildings3`, one commit per asset or shared fix. Do not push, do not merge, do not touch other branches.
- Keep `.audit/buildings3-notes.md` (git-ignored) as you go; if it exists, you are continuing.

Your last message: at most twelve lines. For each asset: what changed and what you are still least happy with. Then the commit.

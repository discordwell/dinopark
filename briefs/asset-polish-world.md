This message is from the Dinopark coordinator agent, not from the owner. Nobody will answer questions: make every choice yourself and write down why.

# Brief: the last polish on the ground, the fences, the props and the effects

Goal: Dinopark is a browser game: the player builds a dinosaur park from a top-down view, then walks it in first person at night, in the rain, after the animals break out. You made its look and every model in it. The game is now public and its owner is playing it. A reviewer judged your second pass from photographs against your style packet and the owner's bar ("paper doll" is the complaint to avoid; it must "really pop"). Almost everything ships. This job closes the findings that still stand. Nearly all of them are one complaint: at night, things that should glow are pale caps that light nothing.

Your working directory is a worktree on branch `asset/polish-world`, cut from trunk. Run `pnpm install` first.

## Read first

1. `/home/user/coordinator/jobs/asset-grounds2/review-2.json`, `/home/user/coordinator/jobs/asset-props2/review-2.json`, and the effect and prop entries of `/home/user/coordinator/jobs/asset-fx2/review-2.json` (`fx.muzzle`, `fx.flare-glow`, `fx.spark`, `prop.flare`, `prop.radio`, and the `across_batch` lines on the flare and on spark against stun). Each finding has the image, the problem, a one-sentence fix and a severity.
2. `docs/art/style-packet.md` and `docs/art/look/eye-breach.png`. The buildings' second pass, just merged, lit its practicals well: see `docs/art/buildings/building.strongpoint/5-night.png` and `src/assets/kit/practicals.ts` for the strength that survives the breach lighting.
3. To see a plate a finding names, run `pnpm shots <name>` here before you change that asset (two names per call: the tool has a 180 second limit per call).

## What to fix

Every `must` and every `should` in those entries. In order of what a player meets:

- **The thrown flare** (`prop.flare`, a `must`, with `fx.flare-glow`). It is the player's one tool against the animal that cannot be killed, and at twenty metres it is a pink smudge weaker than a path lamp. It must be the brightest thing on the ground: an emissive flame well above the lamp's, and a red pool built into the asset that reaches about four metres. Raise the glow volume to five or six metres with a soft upward falloff, and remove the hard white streak across the ground. Judge the pair together in one night plate beside `prop.lamp`. The game will add a real red light on top; the asset must carry the read without it.
- **`fence.broken`** (a `must`): the breach in a fence is where the animals came out, and at night it is dimmer than a live bay. Make its beacon a strong red emissive with a halo and a red pool, enlarge the cable spark, so it is the brightest fence piece at twenty metres. Its tall post reads as a bird or a robot: make it one kinked post.
- **One strength for every practical.** The broken bay's beacon, the moat's coping lights, the deck's lamps and the live electric strands are pale at night. Give each the emissive strength and the ground pool that the path and the buildings already have. Live electric strands stay cyan at night with a faint cyan pool; the moat's lights fall into the ditch so the drop reads; the deck's lamps light the deck and the stair.
- **`fx.muzzle`** reads as an arrowhead pointing back at the shooter: core at the muzzle, longest cone forward. **`fx.spark`**: shards that bloom at night, and a hue that is not the stun round's. **`prop.radio`**: findable by the bunker door at night, with a blinking indicator.
- **The ground by day.** Water is a matte teal floor: give it sky sheen at grazing angles. The ridge top is a blurry wash: the meadow's fleck detail in a drier green, and outcrops on its crown. The service road's tread stamps read as confetti: fewer, longer, softer ruts. Path lamps cut by the paver margin: every visible lamp whole. At night, a faint cool sheen on the river away from lamps, so water is not mistaken for forest floor.
- **The props at night** all fall to one dark teal. Give the jeep wreck damage (scuffed panels, claw gouges, a shattered windscreen) and an outline that says vehicle at twenty metres. Enlarge CALDERA RESERVE on the crate. The lit relay marker and the lit lamp share a cool-white halo and a mint disc from above: give the relay marker a colour and a top of its own, since it marks the objective, and raise its mast if its lantern does not clear the park's tallest tree crowns.
- **The two lamp styles** (`prop.lamp`'s saucer head against the white flood bank of the look frames): make the difference deliberate, the saucer for the guest walk and the bank for service ground, or bring the lamp toward the bank. Say which you chose.

## Limits

- Edit only `src/assets/grounds/**`, `src/assets/ground/**`, `src/assets/props/**`, `src/assets/markers/**`, `src/assets/fx/**`, and the kit files `src/assets/kit/ground.ts`, `props.ts`, `fx.ts`. Read `practicals.ts`, `materials.ts` and `palette.ts`; if one of them must change, add to it and change no existing value: the buildings depend on them. Do not edit `src/viewer/**`, `tools/**`, `src/contract/**`, the people, the animals or the buildings: another artist is working in the people and animals now.
- Change no clip name, no size and no export name: the game calls them.
- Do not undo what the reviews list as fixed: tiles that join without seams, the five ground kinds that differ from above, the fence tiers in order.
- Assets may not add real lights: emissive values that survive the breach lighting (ACES, exposure 0.83) and a glow on the ground built into the asset. Procedural three.js code only; shared geometry and materials; report triangles and draw calls for anything that grew.

## The bar

- `pnpm build && pnpm test` exit 0, and `pnpm shots` for every asset you touched. Do not run `pnpm play:headless`.
- You have looked at every final frame after your last change, and for each finding your notes name the frame that now answers it.
- Copy each touched asset's `4-top.png` and `5-night.png` into its folder under `docs/art/` (960x540 or smaller).
- Commit on `asset/polish-world`, one commit per asset or shared fix. Do not push, do not merge, do not touch other branches.
- Keep `.audit/polish-world-notes.md` (git-ignored) as you go; if it exists, you are continuing.

Your last message: at most twelve lines. For each asset: what changed and what you are still least happy with. Then the commit.

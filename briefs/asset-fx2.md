This message is from the Dinopark coordinator agent, not from the owner. Nobody will answer questions: make every choice yourself and write down why.

# Brief: the second pass on the effects, three props and the animals' clips

Goal: Dinopark is a browser game: the player builds a dinosaur park from a top-down view, then walks it in first person at night, in the rain, after the animals break out. You made its look, its kit, its animals and its effects. A reviewer then judged the photographs against your style packet and the owner's bar ("paper doll" is the complaint to avoid; it must "really pop"). The effects are how the player knows that something happened in the dark: a shot, a hit, a spark, a flare. Most of them came back too faint to see at night.

Your working directory is a worktree on branch `asset/fx2`, cut from trunk. Run `pnpm install` first.

## Read first

1. The review: `/home/user/coordinator/jobs/asset-people/review-1.json`. It is a list of two reviews; this pass covers the second one (batch `fx-props-clips`: `fx.muzzle`, `fx.tracer`, `fx.flare-glow`, `fx.spark`, `fx.blood`, `fx.dust`, `fx.stun`, `prop.carcass`, `prop.flare`, `prop.radio`, and the clip stills of six animals). Each asset has `findings` with the image, the problem, a one-sentence fix and a severity (`must`, `should`, `nice`), and the review ends with `across_batch`. The images it names are in `/home/user/trees/asset-people/shots/` (read only; do not run anything there).
2. `docs/art/style-packet.md` again, and `docs/art/look/apex-run-mid.png`.

## What to fix

- **Every `must` and every `should`.** Take the `nice` ones where they are cheap.
- **One family of effects.** The reviewer found three unrelated renderings (hard flat cards, soft blurred sprites, lit jelly blobs). Choose one that belongs to the chunky look, with an emissive core and a soft halo, and rebuild all seven effects in it, in `src/assets/kit/fx.ts`.
- **Bright events must be bright at night.** Under the breach lighting (ACES tone mapping, exposure 0.83) the muzzle flash, spark, tracer and the burning flare are lost. An asset may not add real lights (the game adds those), so make the brightness part of the asset: emissive values above 1, additive halos, and a ground or surface splash that is part of the effect's own geometry. `prop.flare` in `burn` is what draws the largest predator away from the player: it must be the brightest small thing on the ground at twenty metres, in rain.
- **Blood reads as a hit**, at twenty metres, without being gore: a burst with direction.
- **The animals' clips**, shared faults once in the kit (`src/assets/kit/animal.ts`, `src/assets/kit/specimen.ts` and the limb and body kit files as needed):
  - `stunned` is knocked out but alive: off balance, head lolling, never the alert sit it is now, and plainly different from `death` and `idle`. An animal stunned in the park gets up again, and the player sees it from above on a map, so the pose must also read in `4-top`.
  - Walk midpoints with the pelvis over the stance foot and the passing toes clear of the ground (gallimimus, dilophosaurus, compy now stand with both feet together).
  - Attacks driven from the hips with the snout low, not a jaw swung open on an idle body.
  - The stegosaurus and triceratops die by rolling onto the flank, as the dilophosaurus and velociraptor already do, not in a belly flop.
  - The `must` findings on the stegosaurus and the triceratops.

## Limits

- Edit only `src/assets/fx/**`, `src/assets/animals/**`, the three files of `prop.carcass`, `prop.flare` and `prop.radio` under `src/assets/props/`, `src/assets/kit/fx.ts`, and the animal kit files (`animal.ts`, `specimen.ts`, `limbs.ts`, `theropod.ts`, `quadruped.ts`, `jaws.ts`, `hide.ts`). Another artist is working now in `src/assets/people/`, `src/assets/firstperson/` and `src/assets/kit/people.ts`; others in the buildings and grounds. Do not edit `src/viewer/main.ts` or `tools/shots.ts` in this pass: both are being merged from several branches at once. If a plate you need does not exist, say so in your last message and I will add it.
- The contract (`src/contract/asset-names.ts`) now lists `stunned` on the six animals other than the apex. Change nothing in that file except a size, and only with its asset in the same commit.
- Procedural three.js code only; geometry, textures and materials shared between instances; `setPose` cheap. An effect is spawned and thrown away many times a second in a fight: report the cost of making twenty of each.

## The bar

- `pnpm build && pnpm test && pnpm shots <each asset you changed> && pnpm play:headless` exit 0. (`pnpm play:headless` now plays a long run and can take ten minutes or more on this machine: run it once, at the end.)
- You have looked at every final frame after your last change, and for each `must` and `should` finding your notes name the frame that now answers it.
- Copy each animal's `stunned.png` and `walk.png`, and each effect's `5-night.png`, into `docs/art/animals/<genus>/` and `docs/art/fx/`. Keep each PNG at 960x540 or smaller.
- Commit on `asset/fx2`, one commit per asset or shared fix. Do not push, do not merge, do not touch other branches.
- Keep `.audit/fx2-notes.md` (git-ignored) as you go; if it exists, you are continuing.

Your last message: at most twelve lines. For each asset: what changed and what you are still least happy with. Then the commit.

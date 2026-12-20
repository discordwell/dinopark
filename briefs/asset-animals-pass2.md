This message is from the Dinopark coordinator agent, not from the owner. Nobody will answer questions: make every choice yourself and write down why.

# Brief: the second pass on six animals

Goal: Dinopark is a browser game: the player builds a dinosaur park from a top-down view, then walks it in first person at night, in the rain, after the animals break out. You made its look, its art kit and, in two parallel batches, six more animals. Two reviewers then judged every photograph against your style packet and the owner's bar ("paper doll" is the complaint to avoid; it must "really pop"). Five of six came back SECOND_PASS, and both reviewers found the same root fault: thighs and upper arms that sit on the body as hard-edged plates or separate balls, and shins that are thin even tubes. Fix it once, in the kit, and then fix each animal.

Your working directory is a worktree on branch `asset/animals`, which holds batch A (velociraptor, dilophosaurus, compsognathus). Run `pnpm install` first.

## Do first

1. Merge batch B into this branch: `git merge asset/animals-b`. Both batches changed `src/assets/kit/limbs.ts`, both added `src/assets/kit/specimen.ts`, and both edited `src/assets/registry.ts`, so there are conflicts. You wrote both sides: resolve them into one kit with no duplicated helper, and keep all six animals registered. Build and run the tests before going on.
2. Read both reviews in full: `/home/user/coordinator/jobs/asset-animals-a/review-1.json` and `/home/user/coordinator/jobs/asset-animals-b/review-1.json`. Each asset has `findings` with the image, the problem, a one-sentence fix and a severity (`must`, `should`, `nice`), and each review ends with `across_batch`.
3. Read `docs/art/style-packet.md` again, and look at `docs/art/look/apex-run-mid.png`: the finished predator is the standard for volume.

## What to fix

- **Every `must` and every `should`.** Take the `nice` ones where they are cheap.
- **The shared build fault, once, in the kit.** Hips and shoulders are lofted muscle masses sunk into the pelvis and chest with one continuous skin across the joint. A calf carries behind the knee and the metatarsus thickens toward the foot. The hide pattern wraps from the back onto the limb. Legs are scaled to the weight they carry: a 6 m animal does not stand on a 3 m animal's legs. Apply it to bipeds and quadrupeds, and rebuild all six animals on it. If the finished predator `animal.apex` can use the same helper without changing how it looks, move it over too, so there is one way to build a leg.
- **Torsos with a ribcage**: the belly drops below the arms and tucks up toward the pelvis. The reviewers found the three predators to be slim tubes.
- **Clips that read in one frame and differ from each other.** Walk: the pelvis over the stance foot, the passing foot clear. Run: the trunk pitched forward, one loaded reaching foot, the trailing hock high. Stunned is not death: a stunned animal is down but alive (tucked or staggering, head moving), a dead one is slack and stretched, and no foot floats. A dead stegosaurus still has a body, plates that stand off it, and legs.
- **Colour.** The dilophosaurus moves off green to a hue no other species holds, with its crest colour repeated down the neck and back so that it reads from above. The triceratops must not sink into the paddock greens from above. Bellies and lower limbs keep hue instead of fading to khaki near the ground colour. Each animal gets its own pattern on the back and flank at the level of the predator's bars. Then rewrite the species table in `docs/art/style-packet.md` so that all seven species have a row: field colour, pattern, the accent that reads from above, and one line on silhouette. No two rows may be confusable in the builder view or at twenty metres at night.
- **The triceratops's frill** is a thick bony shield that reads from the side, not a thin upright plate.
- **The gallimimus** has drumstick thighs growing out of the torso, not stilts.

## The photographs must show more

The reviewers could not judge three things because the shot set does not show them. Extend the viewer page and `tools/shots.ts` (they are yours to change; keep the existing frame names working):

- Fit the camera to the asset when the asset is smaller than the 1.8 m figure, so that a 1 m animal fills the frame. Keep the figure in shot.
- Add `4-top.png`: the builder's view, from above at the builder camera's angle, on the park's ground, by day. This is the frame that proves the accent reads in plan.
- Add `5-night.png`: the breach lighting from `src/gfx/lighting.ts`, eye height, the animal twenty metres away. This is the frame that proves the silhouette reads in the dark.
- Add `lineup.png` through a new `pnpm shots:lineup`: all seven animals side by side at true scale with the 1.8 m figure, by day, in profile.

## The bar

- `pnpm build && pnpm test && pnpm shots && pnpm shots:lineup && pnpm shots:look && pnpm play:headless && pnpm tech:check` exit 0.
- You have looked at every final frame after your last change, and for each `must` and `should` finding your notes name the frame that now answers it.
- Copy `lineup.png` and each animal's `1-side.png`, `4-top.png` and `5-night.png` into `docs/art/animals/<genus>/` so the record is in the repository. Keep each PNG at 960x540.
- Commit on `asset/animals` in a few commits. Do not push. Do not touch other branches.
- Keep `.audit/animals-pass2-notes.md` (git-ignored) as you go; if it exists, you are continuing.

No GPU here: WebGL runs in software, so take few screenshots per round and close every browser and server you start.

Your last message: at most twelve lines. For each animal one line (what changed, triangles, draw calls), any finding you did not answer and why, and the commit.

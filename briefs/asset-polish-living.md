This message is from the Dinopark coordinator agent, not from the owner. Nobody will answer questions: make every choice yourself and write down why.

# Brief: the last polish on the people, the first-person items and three animals

Goal: Dinopark is a browser game: the player builds a dinosaur park from a top-down view, then walks it in first person at night, in the rain, after the animals break out. You made its look and every model in it. The game is now public and its owner is playing it. A reviewer judged your second pass from photographs against your style packet and the owner's bar ("paper doll" is the complaint to avoid; it must "really pop"). Almost everything ships. This job closes the findings that still stand, so that a player who looks closely finds nothing posed, shared or half-done.

Your working directory is a worktree on branch `asset/polish-living`, cut from trunk. Run `pnpm install` first.

## Read first

1. `/home/user/coordinator/jobs/asset-people2/review-2.json` (people and first-person items) and the animal entries of `/home/user/coordinator/jobs/asset-fx2/review-2.json` (`animal.gallimimus`, `animal.stegosaurus`, `animal.triceratops`, and the `across_batch` line on the shared `stunned` pose). Each finding has the image, the problem, a one-sentence fix and a severity.
2. `docs/art/style-packet.md` and `docs/art/look/eye-breach.png`.
3. To see a plate a finding names, run `pnpm shots <name>` here before you change that asset (two names per call: the tool has a 180 second limit per call).

## What to fix

Every `must` and every `should` in those entries. The ones a player will see first:

- **`person.guest` death** (the one `must`): the body lies face down with both feet in the air. Bring it to the ground as a fallen body.
- **Each person dies their own way.** The detail and the founder share one face-up spread-eagle. The founder's death is on the ending card: it must be the founder's alone. Give the detail a death over the dropped rifle.
- **One upright walk for every person.** The detail's walk was fixed; the guest and the founder still lean back on bent knees. The shared idle stands with bent knees, the pelvis back and claw hands: straighten the stance leg and relax the hands.
- **`person.detail` fire** points at the sky. It must fire at what `aim` points at, with the kick and a flash.
- **Okafor and Lindqvist** read as the same warm chest patch at night. Separate them by hue and by outline. The six members must be told apart at twenty metres in the dark: the player is told by radio which one is where.
- **`person.keeper` interact** reads as a wave. It works a latch.
- **`fp.hands` throw**: a bent elbow, and no open sleeve end in frame. **`fp.flare` burn**: a spitting magenta-red jet with sparks and smoke, the brightest thing in the player's view.
- **Stunned must read from above.** The game shows stunned animals on the daytime map from the builder's height. On gallimimus, stegosaurus, and the shared pose the review names (dilophosaurus, velociraptor, compy), break the body axis: roll onto a hip, loll the neck and head to one side, lean the plates. It must not be mistaken for eating or for idle in `4-top`.
- **`animal.gallimimus` walk** has both feet planted. **`animal.triceratops` charge** is the same still as run, and its attack is the same head as roar: the charge is a committed ram, head low, hind legs driving; the attack is a low sideways hook.
- **The crew plates** under `docs/art/people/*/` still show the old placeholder figure. Render them again with the keeper as the figure, by whatever the shots tool already offers. If that needs a viewer change, skip it and say so.

## Limits

- Edit only `src/assets/people/**`, `src/assets/firstperson/**`, `src/assets/animals/**`, and the kit files `src/assets/kit/people.ts`, `animal.ts`, `limbs.ts`, `quadruped.ts`, `theropod.ts`. Do not edit `src/viewer/**`, `tools/**`, `src/contract/**`, or anything else under `src/assets/kit/`: another artist is working now in the grounds, props, effects and the other kit files.
- Change no clip name, no size and no export name: the game calls them.
- Do not undo what the review lists as fixed. Before you change a shared pose solver, photograph one animal or person that already ships with it, and compare after.
- Assets may not add real lights. Procedural three.js code only; shared geometry and materials; report triangles and draw calls for anything that grew.

## The bar

- `pnpm build && pnpm test` exit 0, and `pnpm shots` for every asset you touched. Do not run `pnpm play:headless`.
- You have looked at every final frame after your last change, and for each finding your notes name the frame that now answers it.
- Copy changed clip stills that answer a finding into `docs/art/people/<name>/` or `docs/art/animals/<name>/` (960x540 or smaller).
- Commit on `asset/polish-living`, one commit per asset or shared fix. Do not push, do not merge, do not touch other branches.
- Keep `.audit/polish-living-notes.md` (git-ignored) as you go; if it exists, you are continuing.

Your last message: at most twelve lines. For each asset: what changed and what you are still least happy with. Then the commit.

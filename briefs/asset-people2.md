This message is from the Dinopark coordinator agent, not from the owner. Nobody will answer questions: make every choice yourself and write down why.

# Brief: the second pass on the people and the first-person items

Goal: Dinopark is a browser game: the player builds a dinosaur park from a top-down view, then walks it in first person at night, in the rain, after the animals break out. You made its look, its kit and its people. A reviewer then judged every photograph of the people batch against your style packet and the owner's bar ("paper doll" is the complaint to avoid; it must "really pop"). Five of seven came back SECOND_PASS. The two that matter most scored lowest: the player's own hands and rifle (4.5 each), which fill the bottom of the screen for the whole second half of the game, and the six members of the security detail (5), whom the player must find and tell apart in the dark.

Your working directory is a worktree on branch `asset/people2`, cut from trunk, which holds your people batch merged with two other artists' batches. Run `pnpm install` first.

## Read first

1. The review: `/home/user/coordinator/jobs/asset-people/review-1.json`. It is a list of two reviews; this pass covers the first one (batch `people`: `person.detail`, `person.guest`, `person.keeper`, `person.founder`, `fp.hands`, `fp.rifle`, `fp.flare`). Each asset has `findings` with the image, the problem, a one-sentence fix and a severity (`must`, `should`, `nice`), and the review ends with `across_batch`. The images it names are in `/home/user/trees/asset-people/shots/` (read only; do not run anything there).
2. `docs/art/style-packet.md` again, and `docs/art/look/apex-run-mid.png`: the finished predator is the standard for volume and for a clip that reads in one frame.

## What to fix

- **Every `must` and every `should`.** Take the `nice` ones where they are cheap.
- **The shared faults once, in the kit** (`src/assets/kit/people.ts`): the leg solve (a walk with the stance leg straight under the pelvis and the passing foot clear; a run with the trunk pitched forward, a driving leg and a high trailing heel), an open hand for waving and grabbing, clean hems and trouser shading with no stair-steps, and deaths that differ between people.
- **The six members of the detail must be six people.** At twenty metres at night each one needs an outline and a block of personal colour that no other member shares, readable from the front, the back and above. The game names them (Okafor, Lindqvist, Reyes, Dana, Marsh, Abara) and the player rescues them one at a time, so recognising "that is Dana at the west station" from across a dark path is the whole point of them. Keep them one team.
- **The detail carries a real long gun** and uses it: `aim` braced with the stock in the shoulder, `fire` with recoil in the whole outline, `wait` as a held station that cannot be mistaken for aiming, `wave` as the big open-handed signal the player looks for at night, `tackle` as a grab.
- **The guest's `panic` is terror and flight**, not a flourish.
- **First person.** The player is the park's founder: the founder model wears a cream jacket with a coral scarf. Dress the first-person arms as that same person (the jacket's sleeves and cuffs, the founder's hands), so the player's own view carries the one warm accent the reviewer found missing against the blue night, and so the ending card's founder is recognisably who the player has been. Give the rifle weight and a warm mark of its own. `idle`, `walk`, `run`, `aim`, `fire`, `reload`, `throw` and `interact` must each be a different still: a walking carry that sways, a run with the rifle pulled across the body, an aim that brings the sights to the middle of the screen and leaves the target visible above them, a fire with the muzzle climbing, a reload where the magazine is plainly out of the gun, a throw where the arm has plainly thrown. Check them through the game's first-person camera plate, at 960x540: the middle third of the screen must stay clear in `idle`, `walk` and `run`.
- **`fp.flare`**: fix its `must`.

## Limits

- Edit only `src/assets/people/**`, `src/assets/firstperson/**` and `src/assets/kit/people.ts`. Other artists are working now in the rest of `src/assets/kit/`, in `src/assets/props/`, `src/assets/grounds/` and in the viewer. Do not edit `src/viewer/main.ts` or `tools/shots.ts` in this pass: both are being merged from three branches at once. If a plate you need does not exist, say so in your last message and I will add it.
- If a size changes, change it in `src/contract/asset-names.ts` in the same commit (a test compares them). Change nothing else in that file.
- Procedural three.js code only; geometry, textures and materials shared between instances; `setPose` cheap. Report triangles and draw calls again: a guest crowd has dozens on screen, so bring `person.guest` down if you can do it without losing the read (it is 5,648 triangles now).

## The bar

- `pnpm build && pnpm test && pnpm shots <each of the seven> && pnpm play:headless` exit 0. (`pnpm play:headless` now plays a long run and can take ten minutes on this machine: run it once, at the end.)
- You have looked at every final frame after your last change, and for each `must` and `should` finding your notes name the frame that now answers it.
- Remake `.audit/crew.png` (the six members in a line with three guests) and copy it to `docs/art/people/crew.png`, with each person's `3-eye.png` and `5-night.png` under `docs/art/people/<name>/`. Keep each PNG at 960x540 or smaller.
- Commit on `asset/people2`, one commit per asset or shared fix. Do not push, do not merge, do not touch other branches.
- Keep `.audit/people2-notes.md` (git-ignored) as you go; if it exists, you are continuing.

Your last message: at most twelve lines. For each asset: what changed, triangles and draw calls, and what you are still least happy with. Then the commit.

# Dinopark

Dinopark is a browser game. You keep a dinosaur zoo: you build pens and paths from above while the guests walk in, and give them more to see each day.

Play it at **https://dinopark.discordwell.com**. It runs in the browser with no server and no account. A keyboard and a mouse play best. The game is rough and in active development.

<!-- R32 (2026-12-17): the top of this file is about the first part only. What comes after the zoo,
and anything that hints at it, goes below the spoiler line. -->

## How to play

The days run by themselves. A letter says how many guests somebody wants to see in a day, and by when; an assistant at the bottom of the screen says the one thing to do next. The game keeps one save in your browser as you play; when you open the page again it offers to go on from there or to start a new one.

| Input | What it does |
| --- | --- |
| Space; 1, 2, 3 | Pauses; sets how fast the days run. |
| Click a part on the left, then click the ground | Builds it. Before the click the ghost shows what it costs and what it brings, with the path and the lane it lays; a red ticket says why it does not fit there. |
| R | Turns what is in the hand. |
| Esc | Puts it down. |
| Click an animal, a building or a guest | Opens its card: a name, a coat, a better fence, a move, a sale. |
| Click the sale sign next door | Buys more land. |
| Garden, Rides | Hedges, benches, trees and a swing; the gondola. They come as you go. |
| Drag, W A S D or the arrow keys; the wheel | Moves the view; zooms toward the pointer. |

An animal needs a path to its front, keepers who reach its back, and a view with no lanes or yards in it. Those are its three stars, and the more it has the more people come.

## Spoilers: what comes after

Everything below this line gives away what happens later. Play the zoo before you read on.

1. **An animal gets out.** Now and then a pen fails, and the chair turns to the control screen: send the keepers or the laboratory's team, choose stun or lethal rounds, clear the park or not. The THREAT needle says how near the next one is.
2. **The zoo has to close.** After the third letter the Ministry gives it a year. Keep it earning, buy what another zoo sells off, pay lobbyists or not, and move when an island is found. The animals and the money go with you; the pens stay.
3. **The island.** Nine areas joined by roads, five of them with their middle ready built. Fill the beds, breed your animals, and build your own zoo in each.
4. **The night.** Some weeks in, everything goes at once, and you are on foot in the place you built, in the dark, with a paper map and an old revolver. The hunters are your own, and they walk rounds. Get into the keepers' rooms under the pens, clear each part of the park from there, and get out through the town's gate.
5. **The morning after.** The island goes on, with what the night broke and whom it took.

The keys of the night stand on its pause sign (Esc): W A S D walks, Shift runs, C gets down, E uses what your hand goes to, M is the map, the left button fires, the right raises the gun, R opens it, Q takes the other one.

## Run it locally

You need Node 24 and pnpm 10.

```
pnpm install
pnpm dev
```

Then open the address Vite prints. The game is at `/`, and `/test/` opens any part of it at once. Add `?seed=N` to play another site; the seed decides the terrain and every random draw, so the same seed and the same inputs always give the same run.

`pnpm shots`, `pnpm check:save`, `pnpm proof:shapes` and `pnpm tech:check` drive a headless Chromium from Playwright. If it is missing, run `pnpm exec playwright install chromium`.

## Scripts

| Command | What it does, and what it proves |
| --- | --- |
| `pnpm dev` | Serves the game at `/`, the asset viewer at `/viewer.html`, the pen at `/look.html` and the tech demo at `/tech.html`, with live reload. |
| `pnpm typecheck` | Type-checks all the code. |
| `pnpm build` | Type-checks, then builds every page into `dist/`. The build works from any subpath, which the headless tools check by serving it from one. |
| `pnpm test` | Runs the unit tests in Node: the rules of each act, the level generator, the view models, the scripted players' whole runs, that the rules code never touches the browser, and that every model the game asks for is a real asset. Two projects in one run with one exit code: `node` loads the rules, the level and the tools in Node's own loader (about three times faster on the whole runs), `vite` keeps Vite's module runner for the art and the screens, which need `import.meta.glob` (the list is in `vite.config.ts`). A single file runs by path: `pnpm test src/core/rng.test.ts`. |
| `pnpm play:node [persona] [seed]` | Plays a run of the first builder's rules, whose night is still the night's own, from its seed round to the ending card in Node with a scripted player (`careful`, `thrillSeeker` or `twistAware`) and prints its log, in a few seconds. Proves the rules reach an ending. `pnpm play:node batch all 1 60 4` plays 60 seeds of each in four processes and reports. |
| `pnpm check:save [part ...]` | Leaves the built game by a reload in the middle of each of its parts (the zoo, an escape, the move, the island, the night, the morning after) and requires it to go on from there. |
| `pnpm proof:shapes [seed]` | Builds a linear park and a sprawling park on the same seed, plays both into the breach, and saves the same frames of each under `docs/proof/shapes/` with a table of how their levels differ. Proves the park's shape becomes the level's shape. See [docs/proof/shapes/README.md](docs/proof/shapes/README.md). |
| `pnpm check:clean-clone` | Clones the repository at HEAD into a temporary folder and runs `pnpm install --frozen-lockfile`, `pnpm build` and `pnpm test` there. Proves a fresh clone builds and passes with nothing but what git holds. |
| `pnpm shots [asset ...]` | Builds, then saves viewer screenshots of each named asset, or of every registered asset, under `shots/<asset>/`. |
| `pnpm shots:lineup` | Saves a common-scale profile of all the species. |
| `pnpm shots:look` | Saves the four habitat views and six midpoint clip studies under `shots/look/`. |
| `pnpm tech:check` | Drives the tech demo headless: walking into a wall stops the walker, and clicks land on the right builder cell at another canvas size and pixel ratio. |

## The asset viewer and the pen

The asset viewer takes `viewer.html?asset=<name>&angle=<0..3>&clip=<clip>&t=<seconds>&bg=<pen|plain>`. With `t` it draws one still frame. Without `t` it plays the clip and lets you orbit the camera. Asset names are listed in `src/contract/asset-names.ts`.

The pen accepts `look.html?view=<builder|eye-day|eye-breach|chase>&t=<seconds>`. The [style packet](docs/art/style-packet.md) describes the kit and its geometry budgets.

## Where to read more

- [docs/dev/architecture.md](docs/dev/architecture.md): how the code is laid out and why.
- [docs/dev/headless.md](docs/dev/headless.md): driving the game from a script.

A comment that names a path in `notes/` or a ruling (R1, R2, ...) means the working papers, which are not in this repository.

## License

MIT. See [LICENSE](LICENSE).

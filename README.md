# Dinopark

Dinopark is a browser game. You are the founder of a dinosaur park: you raise money, build pens and viewing points from above, and run the park for six days until it goes public.

Play it at **https://dinopark.discordwell.com**. It runs in the browser with no server and no account. A keyboard and a mouse play best. The game is rough and in active development.

<!-- R32 (2026-12-17): the top of this file is about the first half only. What happens at the
IPO bell, and anything that hints at it, goes below the spoiler line. -->

## How to play

An advisor from the lab says the one thing to do next at the bottom of the screen. The game saves your run as you play, from your first pen on; when you open the page again it offers to continue the run or start a new one.

### The builder (the seed round and Series A)

You see the site from above, in daylight, at a fixed angle. The visitor center and the research lab already stand on the south edge.

| Input | What it does |
| --- | --- |
| Click a part in Build on the left, then click the site | Places that part. Before the click the ghost shows what it costs and what it adds; red cells and a short reason mean it does not fit there. |
| Viewing platform: click a cell right beside a pen's fence | Places the platform and its own path to it, from the visitor center or the nearest walk; the ghost draws the path and its price before the click. Guests walk out along it and back, so the walk is always finished. |
| Guest walk: click a cell in line with the end of the walk | Shapes the route by hand, in straight runs; click the walk to take it back to there. You never have to lay it. |
| Undo last walk cell | Takes back the last cell of the walk (shown while the walk is in hand). |
| Send a guard with it | Shown with an animal in hand: no delivery fee, some risk. |
| Esc, or Put down | Puts the part down. |
| With nothing in hand, click another command center | Moves you into it (the ghost says Move in). A purple glow marks the one you sit in. |
| R, or Show coverage with a station in hand | Shows which walk cells are within 500 m of a security station. |
| Drag, W A S D, the arrow keys, or the pointer at the window's edge | Pans the view. |
| Mouse wheel, or + and - | Zooms in steps toward the pointer. |
| The arrow beside Numbers, on the right | Opens the park's ratings, money and the order of the stops; up and down there change the order in which guests meet the viewing points. |
| The button in the top bar | Present the demo in the seed round, Open the park in Series A. |

On a phone or tablet, a tap places, a drag pans and a pinch zooms.

### The console (operations)

You watch the park from above, one day at a time.

| Input | What it does |
| --- | --- |
| Start day | Opens the gates for one day. |
| Pause, Play, Fast | Set the clock while a day runs. |
| A siren: Stun or Lethal, then Send team | The game stops when a pen breaks out. Each Send team button says how long that team takes and the chance someone is hurt. Lethal costs value now; a stunned animal learns the way out. |
| Rebuild | Opens the builder between days, at full price. |
| Book the test ride | With a feeding deck built: books a test ride for the next day, for 10% on the IPO. The game warns that it is dangerous. |
| Ring the IPO bell | Ends operations after the last day. |

### The cards (demo day, the IPO)

Read the card and press its button, or Enter. Why opens the reasons behind a result.

## How a run goes

1. **The seed round.** Pick one starter animal (gallimimus, stegosaurus or dilophosaurus), place its pen, and a viewing platform beside it on the pen's fence. Then present the demo. You are trying to show investors a thrilling first exhibit.
2. **Demo day.** Investors rate the demo's thrill. If it is high enough you raise a Series A of about $100M; if not, you rebuild the demo and try again.
3. **Series A.** Build the park: a command center (you can build more than one and move between them), more pens and their fences (wire, electric, or a moat and wall), viewing platforms (each brings its own path from the visitor center or the walk), feeding decks and glass tunnels, and the order guests meet them in. The regulation requires a security station within 500 m of every part of the walk, and the insurers want a strongpoint at least 10 cells from the command center and within 10 of the walk. The top bar shows the park's value against the IPO's $355M; a scarier park is worth more, and every station costs value. Then open the park.
4. **Operations.** Six days. Between days a line says what happened and what it did to the value. After day 3 the board pays a Series B, a year of what the park earns, to spend with Rebuild before day 4. When a pen breaks out, choose stun or lethal rounds and send a team. Incidents and kills lower the valuation. Then ring the IPO bell.
5. **The IPO.** At $355M or more the park goes public. A first miss brings a $20M bridge round, a rebuild and three more days; a second miss sells the park, and you keep no stake. (These numbers live in `src/core/data/economy.ts`, `FUNDING`, and move as the game is tuned.)

## Spoilers: the second half

Everything below this line gives away what happens when the park goes public. Play the first half before you read on.

On the night of the IPO, whether the park went public or was sold, the game cuts without warning to first person inside the command center's dome, in the dark. Everything you build in the first half becomes the level of the second: your walk is the route, your viewing points hold the relays you must turn on, your security stations are where you find a rifle, refill and save, and the risks you took decide who of your security detail is waiting for you and where. At $900M or more the IPO passes the contain line.

### The opening

A second after the cut a claw tears through the dome and takes the man at the console. The tunnel you came in by is behind you: turn round and run (hold Shift and W), because a velociraptor drops in and chases. At the tunnel's end, hold E to shut the door on it. Outside, at your command center's place in the park, the game turns your view to a large animal taking a small one; then walk to the map lying ahead of you and pick it up (E). If you are caught, the scene starts again at the grab, already turned toward the tunnel. It takes about 14 seconds.

### The breach (first person, at night)

| Input | What it does |
| --- | --- |
| Mouse | Looks around. The IPO card's click already holds the mouse; Esc gives it back and pauses, and a click on the view takes it again. |
| W A S D, or the arrow keys | Walk. You are slower than every animal that hunts. |
| Shift (held) | Sprint, for a few seconds at a time. Loud, and it makes you easier to see. |
| C (held) | Crouch. |
| Left click | Fires the rifle, once a staffed security station has given you one. |
| E (held) | Shuts the opening's door, picks up the map, turns on a relay (45 seconds in all; progress is kept if you let go), and at the end holds the headline's gate shut to contain it. At a station's door it tells the member with you to wait there, or to come. |
| F | Throws a flare where you look. You start with none and carry one at most; a station gives you one when you come in without one. A burning flare draws the big animal to it for 20 seconds. |
| M or Tab (held) | Raises the map: the picture of your park. Held up for a few seconds, a circle closes in on where you are; what has changed since is noted in blue ink as you come across it. |
| 1 or 2, or the buttons | At the strongpoint: 1 goes back to contain the park (only if your IPO passed the contain line), 2 escapes by helicopter. |

On a phone or tablet the first-person half shows its own controls: a stick under the left thumb to walk (push it far to sprint), a drag on the right half of the screen to look, and Fire, Use, Flare and Map buttons. A keyboard and mouse play best.

### How the second half goes

1. **The breach.** You start alone and unarmed. The animals keep a truce: the small ones and the plant-eaters ignore a quiet player, but a hunter that sees you turns, shadows you and hisses, then comes, so stay out of lamp light and out of its sight. A loud act (a shot, a sprint, a flare, a relay coming on) brings the nearest hunting pack that hears it, which warns first; the small ones only scatter from noise. The stations near the door are dark refuges that save; the first staffed one gives you the rifle, rounds, a flare and a member of your detail, who follows close. Stand too long beside a member in sight of any animal and every animal near comes; the first time, a member takes the hit, and never again. Turn on every relay at the viewing points along your walk and keep away from the headline when you hear its call. When every relay is on, the strongpoint opens: escape by helicopter, or, past the contain line, go back and contain the park.
2. **The ending.** A card shows the valuation, the share of the park you keep (more for containing it, less for each death, nothing if it was sold), each member's fate and what caused each death.

**How long it takes.** A first run takes roughly an hour: 10 minutes to over an hour of building (a first-timer opened the park 26 minutes into Series A once the platforms laid their own paths, where earlier plays took 22 minutes, or 44 and 45 without opening, mostly on the guest walk; [`docs/play/first-timer/`](docs/play/first-timer/README.md)), about 10 minutes of operations (six days and the choices between them), and the breach. The scripted players finish the breach in 9 to 13 minutes of game time (`pnpm play:headless 1 --player careful`, and the same for `thrillSeeker` and `twistAware`); a person new to it takes longer: the first stranger to play the night spent about 20 minutes of game time in two parks without finding a rifle ([`docs/play/first-night/`](docs/play/first-night/README.md)). The design aims at about 115 minutes in all, with a 30 to 40 minute breach; the current build is shorter than that.

## Run it locally

You need Node 24 and pnpm 10.

```
pnpm install
pnpm dev
```

Then open the address Vite prints. The game is at `/`. Add `?seed=N` to play another site; the seed decides the terrain and every random draw, so the same seed and the same inputs always give the same run.

`pnpm shots`, `pnpm play:headless`, `pnpm check:first-half`, `pnpm check:opening`, `pnpm proof:shapes` and `pnpm tech:check` drive a headless Chromium from Playwright. If it is missing, run `pnpm exec playwright install chromium`.

## Scripts

| Command | What it does, and what it proves |
| --- | --- |
| `pnpm dev` | Serves the game at `/`, the asset viewer at `/viewer.html`, the pen at `/look.html` and the tech demo at `/tech.html`, with live reload. |
| `pnpm typecheck` | Type-checks all the code. |
| `pnpm build` | Type-checks, then builds every page into `dist/`. The build works from any subpath, which the headless tools check by serving it from one. |
| `pnpm test` | Runs the unit tests in Node: the rules of each act, the level generator, the view models, the scripted players' whole runs, that the rules code never touches the browser, and that every model the game asks for is a real asset. Two projects in one run with one exit code: `node` loads the rules, the level and the tools in Node's own loader (about three times faster on the whole runs), `vite` keeps Vite's module runner for the art and the screens, which need `import.meta.glob` (the list is in `vite.config.ts`). A single file runs by path: `pnpm test src/core/rng.test.ts`. |
| `pnpm play:node [persona] [seed]` | Plays a whole run from the seed round to the ending card in Node with a scripted player (`careful`, `thrillSeeker` or `twistAware`) and prints its log, in a few seconds. Proves the rules reach an ending. `pnpm play:node batch all 1 60 4` plays 60 seeds of each in four processes and reports. |
| `pnpm play:headless [seed]` | Builds the game and plays a whole run in a headless browser through `window.__dino`, saving a screenshot of each act under `shots/play/`, then replays its inputs in Node and requires the same final state. Proves the built game plays start to end, through the opening, and matches the rules. 9 to 13 minutes on a busy machine without a GPU. `--player <persona>` uses a persona; `--input` plays with mouse and keyboard events instead. See [docs/dev/headless.md](docs/dev/headless.md). |
| `pnpm check:first-half` | Plays the seed round, Series A and the console on the built page, with real clicks where a person clicks, and holds every visible line against the spoiler list and the detail's names. Proves nothing before the IPO hints at the second half. |
| `pnpm check:opening [seed]` | Plays the opening scene on the built page with real keys and the mouse from the IPO card's click to the map, then again standing still until caught, and saves a frame of each beat under `docs/proof/opening/`. |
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

- [docs/design/01-mechanics.md](docs/design/01-mechanics.md): the rules, numbered, with the numbers behind them.
- [docs/dev/architecture.md](docs/dev/architecture.md): how the code is laid out and why.
- [docs/dev/headless.md](docs/dev/headless.md): driving the game from a script.

## License

MIT. See [LICENSE](LICENSE).

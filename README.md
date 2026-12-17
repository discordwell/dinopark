# Dinopark

Dinopark is a browser game in two halves. In the first half you are the founder of a dinosaur park: you raise money, build pens and a guest walk from above, and run the park for six days until it goes public. In the second half, on the night of the IPO, the animals break out and you walk the park you built in first person, in the dark and the rain, to reach the strongpoint alive.

Everything you build in the first half becomes the level of the second: your walk is the route, your viewing points hold the relays you must turn on, your security stations are where you refill and save, and the risks you took decide who of your security detail is waiting for you and where.

Play it at **https://dinopark.discordwell.com**. It runs in the browser with no server and no account. The first-person half needs a keyboard and a mouse. The game is rough and in active development.

## How to play

Each screen has one line at the bottom that says what to do next. A run is not saved between visits: once you have placed the visitor center, the browser asks before a reload, closing the tab or the back button ends it.

### The builder (the seed round and Series A)

You see the site from above, in daylight.

| Input | What it does |
| --- | --- |
| Click a part on the left, then click the site | Places that part. A green shadow means it fits; a red one lists why not. |
| Guest walk: click a cell in line with the end of the walk | Lays the walk in a straight run to that cell. Start beside the visitor center and come back to it. |
| Undo last walk cell | Takes back the last cell of the walk. |
| Esc, or Look | Puts the part down and goes back to looking. |
| R, or Regulation | Shows which walk cells are within 500 m of a security station. |
| Drag, or W A S D or the arrow keys | Pans the view. |
| Mouse wheel | Zooms toward the pointer. |
| Q and E | Turn the view a quarter. |
| up and down in Stops | Change the order in which guests meet the viewing points. |

### A pen walk and the test ride

Three times the game lets you walk into a pen yourself, which it warns is dangerous: the demo walk in the seed round, an inspection in Series A, and the test ride during operations. W A S D walks, the mouse looks (click the view first so the game holds the mouse), and E held at the gate leaves the pen.

### The console (operations)

You watch the park from above at dusk, one day at a time.

| Input | What it does |
| --- | --- |
| Start day | Opens the gates for one day (30 seconds at Play). |
| Pause, Play, Fast | Set the clock while a day runs. |
| A siren: stun or lethal, then Dispatch | Sends a station's team to a pen that broke out. Lethal costs money now; a stunned animal learns the way out and will be loose in the breach. |
| Rebuild (full price) | Opens the builder between days. |
| Take the test ride tomorrow | Books the test ride: next day you ride the feeding deck in first person, for 10% on the IPO, and a member of your detail spots for you. |
| Ring the IPO bell | Ends operations after the last day. |

### The cards (demo day, the IPO, the ending)

Read the card and press its button, or Enter.

### The breach (first person, at night)

| Input | What it does |
| --- | --- |
| Click the view | Lets the game hold the mouse; a sign says so until it does. Esc gives the mouse back and pauses the night until you click the view again. |
| Mouse | Looks around. |
| W A S D, or the arrow keys | Walk. |
| Shift (held) | Sprint, for a few seconds at a time. |
| C (held) | Crouch. |
| Left click | Fires the rifle. |
| E (held) | Turns on a relay (45 seconds in all; progress is kept if you let go). At the end, holds the headline's gate shut to contain it. |
| F | Throws your flare where you look. A burning flare draws the big animal to it for 20 seconds. |
| M or Tab (held) | Shows the map: relays, stations, your detail, the strongpoint, packs and animal territories. |
| 1 or 2, or the buttons | At the strongpoint: 1 goes back to contain the park (only if your IPO passed the contain line), 2 escapes by helicopter. |

On a phone or tablet the first-person half shows its own controls: a stick under the left thumb to walk (push it far to sprint), a drag on the right half of the screen to look, and Fire, Use, Flare and Map buttons. In the builder a tap places and a drag pans. A keyboard and mouse play best.

Walk into a security station to refill your rifle, take its one flare, pick up anyone waiting there and save. If you die, you start again from the last station you saved at, or from the bunker door before the first.

## How a run goes

1. **The seed round.** Place the visitor center on the south edge of the site, a research lab and one starter pen (gallimimus, stegosaurus or dilophosaurus) with a viewing platform beside it. Walk into the demo pen once to find the best place to watch from, then present the demo. You are trying to show investors a thrilling first exhibit.
2. **Demo day.** Investors rate the demo's thrill. If it is high enough you raise a Series A of about $100M; if not, you rebuild the demo and try again.
3. **Series A.** Build the park: pens and their fences (wire, electric, or a moat and wall), the guest walk from the visitor center round the pens and back, viewing platforms, feeding decks and glass tunnels on the walk, and the order guests meet them in. The panel on the right rates thrill and fear and shows how far the park is from the IPO gate. The regulation requires a security station within 500 m of every part of the walk. You also place the command bunker and a strongpoint. Inspections and errands are risky acts: they pay now and cost you in the breach. Then open the park.
4. **Operations.** Six days. When a pen breaks out, choose stun or lethal rounds and send a team from a station. Incidents and kills lower the valuation. You may book a test ride for 10% on the valuation. Then ring the IPO bell.
5. **The IPO.** The underwriters time a drill from your bunker. At $355M or more the park goes public. A first miss brings a $20M bridge round, a rebuild and three more days; a second miss sells the park, and you keep no stake. At $900M or more the IPO passes the contain line. (These numbers live in `src/core/data/economy.ts`, `FUNDING`, and move as the game is tuned.)
6. **The breach.** That night the park's headline animal breaks into the bunker. The radio roll call says who is with you and who is waiting at which station, and which of your choices sent them there. Turn on every relay at the viewing points along your walk, fetch your people from the stations, fight off the packs and keep away from the headline when you hear its call. When every relay is on, the strongpoint opens: escape by helicopter, or, past the contain line, go back and contain the park.
7. **The ending.** A card shows the valuation, the share of the park you keep (more for containing it, less for each death, nothing if it was sold), each member's fate and what caused each death.

**How long it takes.** A first run takes roughly 30 to 60 minutes: 10 to 30 minutes of building, about 5 minutes of operations (six 30-second days and the choices between them), and the breach. The scripted players finish the breach in about 11 minutes of game time (`pnpm play:node careful 1`, and the same for `thrillSeeker` and `twistAware`); a person new to it takes longer. The design aims at about 115 minutes in all, with a 30 to 40 minute breach; the current build is shorter than that.

## Run it locally

You need Node 24 and pnpm 10.

```
pnpm install
pnpm dev
```

Then open the address Vite prints. The game is at `/`. Add `?seed=N` to play another site; the seed decides the terrain and every random draw, so the same seed and the same inputs always give the same run.

`pnpm shots`, `pnpm play:headless`, `pnpm proof:shapes` and `pnpm tech:check` drive a headless Chromium from Playwright. If it is missing, run `pnpm exec playwright install chromium`.

## Scripts

| Command | What it does, and what it proves |
| --- | --- |
| `pnpm dev` | Serves the game at `/`, the asset viewer at `/viewer.html`, the pen at `/look.html` and the tech demo at `/tech.html`, with live reload. |
| `pnpm typecheck` | Type-checks all the code. |
| `pnpm build` | Type-checks, then builds every page into `dist/`. The build works from any subpath, which the headless tools check by serving it from one. |
| `pnpm test` | Runs the unit tests in Node: the rules of each act, the level generator, the view models, the scripted players' whole runs, that the rules code never touches the browser, and that every model the game asks for is a real asset. |
| `pnpm play:node [persona] [seed]` | Plays a whole run from the seed round to the ending card in Node with a scripted player (`careful`, `thrillSeeker` or `twistAware`) and prints its log, in a few seconds. Proves the rules reach an ending. `pnpm play:node batch all 1 60 4` plays 60 seeds of each in four processes and reports. |
| `pnpm play:headless [seed]` | Builds the game and plays a whole run in a headless browser through `window.__dino`, saving a screenshot of each act under `shots/play/`, then replays its inputs in Node and requires the same final state. Proves the built game plays start to end and matches the rules. About half an hour on a machine without a GPU. `--player <persona>` uses a persona; `--input` plays with mouse and keyboard events instead. See [docs/dev/headless.md](docs/dev/headless.md). |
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

# Dinopark

Build a dinosaur park. Then survive it.

Dinopark is a browser game in two halves. In the first you are the founder of a
dinosaur park: you raise funding, design a dinosaur viewing experience, and
decide how much danger your guests can stand. In the second the park's largest
animal breaks into your command bunker, and you walk the park you built in
first person.

The game is in early development.

## Development

You need Node 24 and pnpm 10.

| Command | What it does |
| --- | --- |
| `pnpm install` | Installs the dependencies. |
| `pnpm dev` | Serves the game at `/` and the asset viewer at `/viewer.html`, and reloads them on every change. |
| `pnpm typecheck` | Type-checks all the code. |
| `pnpm build` | Type-checks, then builds both pages into `dist/`. The build works from any subpath. |
| `pnpm test` | Runs the unit tests in Node. |
| `pnpm shots [asset ...]` | Builds, then saves viewer screenshots of each named asset, or of every registered asset, under `shots/<asset>/`. |
| `pnpm play:headless` | Builds, then boots the game in a headless browser and saves `shots/play/00-boot.png`. |

`pnpm shots` and `pnpm play:headless` use Playwright's Chromium. If it is missing, run `pnpm exec playwright install chromium`.

The asset viewer takes `viewer.html?asset=<name>&angle=<0..3>&clip=<clip>&t=<seconds>&bg=<pen|plain>`. With `t` it draws one still frame. Without `t` it plays the clip and lets you orbit the camera.

The headless player drives the game through `window.__dino`. See [docs/dev/headless.md](docs/dev/headless.md).

## License

MIT. See [LICENSE](LICENSE).

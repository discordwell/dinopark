// A hunter as it lies asleep (src/game/horror/sleeper.ts), drawn from four sides with no browser, in seconds; what of it is over the ground or in it, what in itself; and the body a round meets, for core/data/nightBodies.ts ASLEEP:
//   node tools/look/sleeper.ts <out.png> [--kind velociraptor] [--from sleeperAstra] [--width 480] [--body] [--up: its head lifted, for one that has that]
// The upper row: from his eye, three metres before it and to one side; from its side, low. The lower: from behind; from straight above, its head up. `--from`: the module of that name beside sleeper.ts, its first export that has
// this kind; else the one in use. `--body`: prints the rules' body.
import { createServer } from 'vite'

const server = await createServer({ configFile: false, root: process.cwd(), logLevel: 'error', server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', optimizeDeps: { noDiscovery: true } })
try {
  await server.ssrLoadModule('/tools/look/sleeper-draw.ts')
} finally {
  await server.close()
}

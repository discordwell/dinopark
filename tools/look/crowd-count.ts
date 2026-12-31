// Who is about on an island by day: how many the rules count, how many the page draws, and what those are doing.
//   node tools/look/crowd-count.ts <seed> <days> [half=60] [moments=6] [--kept=FILE]     (the island is kept there once it is played, and read from there: three years are some minutes of play)
// Plays the island as `?areas=1&seed=S&days=D` opens it, lets its guests come for half a month, and puts them through the page's own drawing code (game/running/people.ts) at some moments of the month.
import { join } from 'node:path'
import { createServer } from 'vite'

const server = await createServer({ configFile: false, root: join(import.meta.dirname, '../..'), logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', optimizeDeps: { noDiscovery: true } })
await server.ssrLoadModule('/tools/look/crowdCountOf.ts')
await server.close()
process.exit(0)

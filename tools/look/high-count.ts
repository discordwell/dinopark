// What each zone's drawing from high up is made of, and what making it takes: triangles and milliseconds, the middle of seven; and the land between them.
//   node tools/look/high-count.ts [FROM=.audit/high] [ISLES=3,7,13]
import { join } from 'node:path'
import { createServer } from 'vite'

const server = await createServer({ configFile: false, root: join(import.meta.dirname, '../..'), logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', optimizeDeps: { noDiscovery: true } })
const { count } = await server.ssrLoadModule('/tools/look/highCountOf.ts') as typeof import('./highCountOf.ts')
count(process.argv[2] ?? '.audit/high', (process.argv[3] ?? '3,7,13').split(','))
await server.close()
process.exit(0)

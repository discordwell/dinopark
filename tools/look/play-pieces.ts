// What children play on (R439) with children on it, photographed in Node with no browser, in seconds (playPiecesOf.ts, which wants the kit's own loader):
//   node tools/look/play-pieces.ts [folder] [half=13] [frames=4] [ink=-1] [x,z]   (metres the view stands off the see-saw)
import { join } from 'node:path'
import { createServer } from 'vite'

const server = await createServer({ configFile: false, root: join(import.meta.dirname, '../..'), logLevel: 'error', server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', optimizeDeps: { noDiscovery: true } })
await server.ssrLoadModule('/tools/look/playPiecesOf.ts')
await server.close()
process.exit(0)

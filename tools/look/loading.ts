// The loading of the revolver as a sheet of pictures, drawn in Node with no browser (loading-draw.ts, whose options these are):
//   node tools/look/loading.ts <out.png> [--from empty|two|one|full|rifle] [--loose 6] [--frames 16] [--columns 4] [--between 0,7.5] ...
import { createServer } from 'vite'

const server = await createServer({ configFile: false, root: process.cwd(), logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', optimizeDeps: { noDiscovery: true } })
try {
  await server.ssrLoadModule('/tools/look/loading-draw.ts')
} finally {
  await server.close()
}

// His guns by themselves, drawn in Node with no browser, in seconds: from its sides, near; and as his eye has it, at the size of the game's picture (320 x 180, each drawn two wide).
//   node tools/look/gun.ts <out.png> [--gun rifle|revolver] [--width 480] [--only sides,eye]
import { createServer } from 'vite'

const server = await createServer({ configFile: false, root: process.cwd(), logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', optimizeDeps: { noDiscovery: true } })
try {
  await server.ssrLoadModule('/tools/look/gun-draw.ts')
} finally {
  await server.close()
}

// One hand by itself, drawn in Node with no browser, in seconds: from all sides open, then bent as the night bends it, near; and the same at the size it has in the game's picture (180 rows, 35 cm from the eye).
//   node tools/look/hand.ts <out.png> [--hand drawnHand] [--left] [--width 300] [--only sides,poses,small] [--day]
// `--hand`: the file in src/assets/looks/brochure/ownhands/ that has a `createHand(press, side)`.
import { createServer } from 'vite'

const server = await createServer({ configFile: false, root: process.cwd(), logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', optimizeDeps: { noDiscovery: true } })
try {
  await server.ssrLoadModule('/tools/look/hand-draw.ts')
} finally {
  await server.close()
}

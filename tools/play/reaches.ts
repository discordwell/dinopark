// What his hands do in the night at each different thing that E can do for him, from his own eye, drawn in Node with no browser (tools/look/cut-view.ts: flat, its light is not the night's):
//   node tools/play/reaches.ts OUT [--places=compact,own:2] [--journeys=1:16] [--kept=FILE,..] [--minutes=8] [--each=2] [--width=480] [--columns=6] [--only=jeep,ladder] [--states=FILE.json,..]
// The nights are played by the scripted driver. The first `each` times that something can be used the moment is taken aside: he stands there for a second, holds E for a third of one, and for more than one; a picture of each. OUT/sheet.png,
// and by row and column what it is, the grip and the piece his hand is on, where. The hands are drawn over the world, as the screen draws them, but for an arm that is hidden by what it is behind.
import { createServer } from 'vite'

const server = await createServer({ configFile: false, root: process.cwd(), logLevel: 'error', server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', optimizeDeps: { noDiscovery: true } })
try {
  await server.ssrLoadModule('/tools/play/reachesOf.ts')
} finally {
  await server.close()
}

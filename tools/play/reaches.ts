// What his hands do in the night, a picture of each different thing the first times he does it, from his own eye, drawn in Node with no browser (tools/look/cut-view.ts: flat, its light is not the night's):
//   node tools/play/reaches.ts OUT [--places=compact,own:2] [--journeys=1:16] [--kept=FILE,..] [--minutes=8] [--each=2] [--width=480] [--columns=5] [--states=FILE.json,..]
// The nights are played as clips.ts plays them. OUT/sheet.png, and by row and column what each is: the grip and the piece it is on, or the wheel he drives by, his lamp, a bottle, what he has just taken; where and when. The hands are
// drawn over the world, as the screen draws them, but for an arm that is hidden by what it is behind.
import { createServer } from 'vite'

const server = await createServer({ configFile: false, root: process.cwd(), logLevel: 'error', server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', optimizeDeps: { noDiscovery: true } })
try {
  await server.ssrLoadModule('/tools/play/reachesOf.ts')
} finally {
  await server.close()
}

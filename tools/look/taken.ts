// His last two seconds as he sees them (R385, src/core/view/takenView.ts), drawn in Node with no browser, in seconds: the head that kills him, its neck, and his own hand before it. The night's light and grain are not here (tools/look/eye has those).
//   node tools/look/taken.ts <out.png> <state.json> [--times 0.6,0.84,...] [--width 480] [--columns 4] [--light night|day] [--about]
// `state.json`: a night (a saved BreachAct) in which a hunter is about to end it; he stands and faces it till it has. `--about`: a second sheet beside it, the head from round about at the first of the times.
import { createServer } from 'vite'

const server = await createServer({ configFile: false, root: process.cwd(), logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', optimizeDeps: { noDiscovery: true } })
try {
  await server.ssrLoadModule('/tools/look/taken-draw.ts')
} finally {
  await server.close()
}

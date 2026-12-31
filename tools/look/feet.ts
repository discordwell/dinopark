// Does a foot ever part from its leg? Every kind of animal of the night through every walk, turn, stop, run, leap and strike it can make, drawn in Node as the night's look draws it (feet-count.ts, feetOf.ts), a frame each thirtieth:
//   node tools/look/feet.ts [--kinds=velociraptor,...] [--each]
// `most`: the farthest any two lengths of a leg are apart, metres, and where; `parted`: the frames in which one is so far apart that air shows (a third of the leg's thickness); `slid`: the farthest a foot that bears goes over the ground in one frame.
import { createServer } from 'vite'

const server = await createServer({ configFile: false, root: process.cwd(), logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', optimizeDeps: { noDiscovery: true } })
try {
  await server.ssrLoadModule('/tools/look/feet-count.ts')
} finally {
  await server.close()
}

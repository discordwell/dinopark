// The keepers' tunnels (src/assets/looks/brochure/staffway) in a scripted zoo, photographed in Node with no browser, in seconds:
//   node tools/look/staffway.ts OUT LOOK [names, by commas] [seed=3] [careful|optimiser]
// LOOK: b, one of its three ways (ribs, cut, seam), b0 (as it was first shown), or road (as the staff paths are without the tunnels). From high up, as the day looks:
//   zoo 190 m to half the picture's height; zone 90, about a yard; yard 40; mouth-front, -left, -right 22 (with -evening): by where the yard's gate is from it; back 40, behind the pen farthest from its yard; door 10, and door-north, -east, -south, -west 18: a pen that faces that way; walk 27: where the guests' walk goes over one; river 27: where it goes under the river;
//   test 90, test-near 48, test-walk, test-bed 24, test-line 90, test-evening 60: the test for all of it, a tunnel from a yard under a walk, a hotel and a bed of flowers to a pen seen from four sides
//   two 88, two-round, two-back 40: three pens in a row, a guests' walk all the way round the two that are served from below, the ordinary back area on the ground behind the third
//   evening, door-evening; serves, serves-near, too-far: what is laid over it while a pen or a yard is in the hand
// From a person's own height: foot-mouth, foot-door, foot-way. And the triangles of each piece.
// Prints and lettering are left out, and the lawn is of one colour: the page has them.
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

const [out = 'shots/staffway', look = 'b', names = '', seed = '3', player = 'careful'] = process.argv.slice(2)
const server = await createServer({ root: fileURLToPath(new URL('../..', import.meta.url)), configFile: false, logLevel: 'error', server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } })
try {
  const { photograph } = (await server.ssrLoadModule('/tools/look/staffway-scene.ts')) as typeof import('./staffway-scene.ts')
  photograph(out, look, names.split(',').filter(Boolean), Number(seed), player as 'careful')
} finally {
  await server.close()
}

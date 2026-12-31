// How his left hand has hold of a round as he loads the revolver: four moments, near and as the eye has them, and how far skin is off brass (grip-draw.ts), with no browser, in seconds:
//   node tools/look/grip.ts <out.png> [--hand gripAstra] [--width 480] [--fov 26]
// The upper row is near (`--fov`: smaller is nearer), the lower one the eye's own: takes a round out of the palm; holds it by the rim; at the mouth of its chamber; the thumb pushes it home.
import { createServer } from 'vite'

const server = await createServer({ configFile: false, root: process.cwd(), logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', optimizeDeps: { noDiscovery: true } })
try {
  await server.ssrLoadModule('/tools/look/grip-draw.ts')
} finally {
  await server.close()
}

// Usage: node tools/look/hands-mask.ts <out.json>
// Look round twenty-two: writes the print's pixels the held rifle, hands and flare cover on the walk (hands-mask-draw.ts)
// as { width, height, rows: string[] } ('#' covered, rows from the frame's top), for tools/look/glance.ts.
import { writeFileSync } from 'node:fs'
import { createServer } from 'vite'
import { root } from '../drive.ts'

const [out] = process.argv.slice(2)
if (!out) throw new Error('usage: node tools/look/hands-mask.ts <out.json>')
const server = await createServer({ root, logLevel: 'error', server: { middlewareMode: true, hmr: false }, appType: 'custom' })
try {
  const { handsMask, W, H } = (await server.ssrLoadModule('/tools/look/hands-mask-draw.ts')) as typeof import('./hands-mask-draw.ts')
  const mask = handsMask()
  const rows = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => (mask[y * W + x] ? '#' : '.')).join(''))
  writeFileSync(out, JSON.stringify({ width: W, height: H, rows }))
  console.log(out, mask.reduce((a, b) => a + b, 0), 'pixels covered')
} finally {
  await server.close()
}

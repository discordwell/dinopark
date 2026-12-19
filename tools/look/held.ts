// Usage: node tools/look/held.ts <out.png> <clip> <t> [--heavy]
// Look round eighteen: the held rifle and hands at a clip and time, drawn flat in their own paint on the print's grid
// (320 x 180, the night's lens; nothing of the night's light), with a z-buffer, scaled up 4 times (held-draw.ts). To
// place a held piece without a browser; the night's own frames are live.ts's.
import { writeFileSync } from 'node:fs'
import { createServer } from 'vite'
import { root } from '../drive.ts'

const [out, clip = 'hold', t = '0.5'] = process.argv.slice(2).filter((a) => !a.startsWith('--'))
if (!out) throw new Error('usage: node tools/look/held.ts <out.png> <clip> <t> [--heavy]')
const server = await createServer({ root, logLevel: 'error', server: { middlewareMode: true, hmr: false }, appType: 'custom' })
try {
  const { heldPicture } = (await server.ssrLoadModule('/tools/look/held-draw.ts')) as typeof import('./held-draw.ts')
  writeFileSync(out, heldPicture(clip, Number(t), process.argv.includes('--heavy') ? 'fp.heavy' : 'fp.rifle'))
  console.log(out, clip, t)
} finally {
  await server.close()
}

// Usage: node tools/look/far-contrast.ts <far.ts out dir>
// Look round eighteen, step 2: how much a raptor `metres` ahead changes the frame (tools/look/far.ts's `<stand>-<m>m-still`
// against the same stand's `-empty`), over the box it stands in: straight ahead (the sight on it, level), from the
// ground to 1.5 m up and 1.2 m either side. Printed per frame: the mean and the 90th centile of the change in grey
// (0 to 255), and the share of the box's pixels changed by 12 or more (about two of the print's 31 steps). Reads the
// pngs with ImageMagick's convert.
import { execFileSync } from 'node:child_process'
import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { NIGHT_PRINT } from '../../src/core/data/look.ts'
import { PLAYER } from '../../src/core/data/breach.ts'

const dir = process.argv[2]
if (!dir) throw new Error('usage: node tools/look/far-contrast.ts <dir>')
const [W, H] = [1280, 800]
const grey = (file: string): Uint8Array => new Uint8Array(execFileSync('convert', [join(dir, file), '-colorspace', 'Gray', '-depth', '8', 'gray:-'], { maxBuffer: 1 << 24 }))
const f = H / 2 / Math.tan(((NIGHT_PRINT.fovDegrees / 2) * Math.PI) / 180)
for (const file of readdirSync(dir).filter((n) => /-\d+m-still\.png$/.test(n)).sort()) {
  const [, stand, m] = /^(.*)-(\d+)m-still\.png$/.exec(file)!
  const metres = Number(m)
  const still = grey(file)
  const empty = grey(`${stand}-empty-still.png`)
  const [x0, x1] = [Math.round(W / 2 - (1.2 / metres) * f), Math.round(W / 2 + (1.2 / metres) * f)]
  const [y0, y1] = [Math.round(H / 2 + ((PLAYER.eyeHeight - 1.5) / metres) * f), Math.round(H / 2 + (PLAYER.eyeHeight / metres) * f)]
  const changes: number[] = []
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) changes.push(Math.abs(still[y * W + x]! - empty[y * W + x]!))
  changes.sort((a, b) => a - b)
  const mean = changes.reduce((a, b) => a + b, 0) / changes.length
  const p90 = changes[Math.floor(changes.length * 0.9)]!
  const share = changes.filter((c) => c >= 12).length / changes.length
  const ground = empty.slice(y0 * W, y1 * W).reduce((a, b) => a + b, 0) / ((y1 - y0) * W)
  console.log(`${stand} ${metres} m: mean change ${mean.toFixed(1)}, 90th ${p90}, changed ${(100 * share).toFixed(0)}% of ${changes.length} px; the rows behind it ${ground.toFixed(0)} grey`)
}

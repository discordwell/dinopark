// Usage: node tools/look/far-contrast.ts <far.ts out dir>
// Look round eighteen, step 2: how plainly a raptor `metres` ahead stands off the ground behind it, still and on the
// shot's first instant (tools/look/far.ts's frames), measured as actors' body-frames.ts measures its own: its
// silhouette is the pixels where the magenta draw differs from the ground's by more than SILHOUETTE (red, green and
// blue summed); over them, the median difference in grey (0 to 255) between the frame and the ground behind, and the
// share of them STRONG grey levels or more off it. Also the whole frame's mean grey, so the dark is seen to stay dark
// (`still`) and the flash to light it (`flash`), and the ground's mean grey behind the body. Reads the pngs with
// ImageMagick's convert.
import { execFileSync } from 'node:child_process'
import { readdirSync } from 'node:fs'
import { join } from 'node:path'

const dir = process.argv[2]
if (!dir) throw new Error('usage: node tools/look/far-contrast.ts <dir>')
const SILHOUETTE = 90
const STRONG = 20
const rgb = (file: string): Uint8Array => new Uint8Array(execFileSync('convert', [join(dir, file), '-depth', '8', 'rgb:-'], { maxBuffer: 1 << 25 }))
const greyAt = (p: Uint8Array, i: number) => 0.299 * p[3 * i]! + 0.587 * p[3 * i + 1]! + 0.114 * p[3 * i + 2]!
const meanGrey = (p: Uint8Array) => {
  let sum = 0
  for (let i = 0; i < p.length / 3; i++) sum += greyAt(p, i)
  return sum / (p.length / 3)
}
for (const file of readdirSync(dir).filter((n) => /-(\d+m|empty)-(still|unlit|flash)\.png$/.test(n)).sort()) {
  const name = file.replace(/\.png$/, '')
  const full = rgb(file)
  if (name.includes('-empty-')) {
    console.log(`${name}: frame ${meanGrey(full).toFixed(1)} grey`)
    continue
  }
  const ground = rgb(`${name}-ground.png`)
  const mask = rgb(`${name}-mask.png`)
  const off: number[] = []
  let behind = 0
  for (let i = 0; i < full.length / 3; i++) {
    const m = Math.abs(mask[3 * i]! - ground[3 * i]!) + Math.abs(mask[3 * i + 1]! - ground[3 * i + 1]!) + Math.abs(mask[3 * i + 2]! - ground[3 * i + 2]!)
    if (m <= SILHOUETTE) continue
    off.push(Math.abs(greyAt(full, i) - greyAt(ground, i)))
    behind += greyAt(ground, i)
  }
  off.sort((a, b) => a - b)
  const median = off.length ? off[Math.floor(off.length / 2)]! : 0
  const strong = off.filter((d) => d >= STRONG).length
  console.log(
    `${name}: silhouette ${off.length} px, median ${median.toFixed(1)} grey off the ground, ${off.length ? ((100 * strong) / off.length).toFixed(0) : 0}% ${STRONG}+ off; ground behind ${(off.length ? behind / off.length : 0).toFixed(1)}; frame ${meanGrey(full).toFixed(1)} grey`,
  )
}

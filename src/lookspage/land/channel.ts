// CPU check of the photographed channel, including the game's oblique camera
// and software rasterisation. It also runs on the matched control.
import { execFileSync } from 'node:child_process'
import { applyIso, createIsoCamera, isoScreenAt } from '../../gfx/rigs/iso.ts'
import type { Park } from './parks.ts'

export function checkChannel(p: Park, file: string, control: boolean) {
  const width = 1440,
    height = 900
  const image = execFileSync('convert', [file, '-depth', '8', 'rgb:-'], { maxBuffer: width * height * 3 + 1024 })
  const camera = createIsoCamera()
  applyIso(camera, { target: { x: p.site.width * 12, z: p.site.height * 12 }, step: 8 }, width / height)
  let samples = 0,
    lawn = 0
  for (const e of p.frame.entities) {
    if (e.asset !== 'ground.water') continue
    for (let i = -2; i <= 2; i++)
      for (let j = -2; j <= 2; j++) {
        // Beyond this radius the sand can touch a sample on a tight bend.
        if (i * i + j * j > 4) continue
        const { x, y } = isoScreenAt(camera, width, height, e.at.x + i, e.at.z + j)
        const k = 3 * (width * Math.floor(y) + Math.floor(x))
        if (image[k + 1]! > image[k + 2]! + 45 && image[k]! > image[k + 2]! + 18) lawn++
        samples++
      }
  }
  console.log(lawn, 'grass samples in', samples, 'at river centres')
  if (!samples || (lawn && !control)) throw Error('Check the far river against the meadow')
}

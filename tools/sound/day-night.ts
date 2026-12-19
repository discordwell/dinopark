// Sound eight (R148: "nothing in the first half's sounds may hint at the night"): each row of the day's table against
// every row of the night's, by colour + shape (the tables' own distances, from docs/proof/sound/day.json and night.json),
// the nearest night row to each, and any a person could take for one.
//
//   node tools/sound/day-night.ts [match]
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { bandDistance, confusable, shapeDistance, type Row } from './table.ts'
import { root } from './renderer.ts'

const read = (name: string): Row[] => JSON.parse(readFileSync(join(root, 'docs/proof/sound', name), 'utf8')) as Row[]
const night = read('night.json').filter((r) => r.sound !== 'bed' && r.sound !== 'mask' && Number.isFinite(r.reading.max))
const match = process.argv[2]
for (const d of read('day.json').filter((r) => !match || r.id.includes(match))) {
  if (!Number.isFinite(d.reading.max)) continue
  const near = night.map((n) => ({ n, band: bandDistance(d.reading, n.reading), shape: shapeDistance(d.reading, n.reading) })).sort((a, b) => a.band + a.shape - (b.band + b.shape))[0]!
  console.log(`${d.id.padEnd(24)} nearest night row ${near.n.id.padEnd(28)} colour ${near.band.toFixed(1)} + shape ${near.shape.toFixed(1)} dB${confusable(d.reading, near.n.reading) ? '  CONFUSABLE' : ''}`)
}

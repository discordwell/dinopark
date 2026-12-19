// Sound eleven: how far apart chosen rows of the night's table are, in colour (third-octave energy) and shape (loudness
// over time), from docs/proof/sound/night.json as `node tools/sound/table.ts` last wrote it: each row matching the first
// pattern against each matching the second, nearest first, CONFUSABLE where both are under NIGHT_PROOF.confuse's limits.
//
//   node tools/sound/pairs.ts <pattern> <pattern>    (a pattern is a regular expression over row ids)
import { readFileSync } from 'node:fs'
import { NIGHT_PROOF } from '../../src/core/data/sound.ts'
import { bandDistance, confusable, shapeDistance, type Row } from './table.ts'

const [a, b] = process.argv.slice(2)
if (!a || !b) throw new Error('node tools/sound/pairs.ts <pattern> <pattern>')
const rows = JSON.parse(readFileSync(new URL('../../docs/proof/sound/night.json', import.meta.url), 'utf8')) as readonly Row[]
const left = rows.filter((r) => new RegExp(a).test(r.id))
const right = rows.filter((r) => new RegExp(b).test(r.id))
const C = NIGHT_PROOF.confuse
console.log(`limits: colour < ${C.bandDb} and shape < ${C.shapeDb} dB is CONFUSABLE`)
for (const x of left) {
  const near = right.filter((y) => y.id !== x.id).map((y) => ({ y, band: bandDistance(x.reading, y.reading), shape: shapeDistance(x.reading, y.reading) })).sort((p, q) => p.band + p.shape - (q.band + q.shape))
  for (const n of near) console.log(`${x.id.padEnd(30)} ${n.y.id.padEnd(32)} colour ${n.band.toFixed(1).padStart(5)} shape ${n.shape.toFixed(1).padStart(5)}${confusable(x.reading, n.y.reading) ? '  CONFUSABLE' : ''}`)
}

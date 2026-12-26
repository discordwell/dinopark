/** Zoos with a gold row for a hedge, and with a pen that is behind others: node .audit/find.ts player days */
import { playRunning, type Builder } from '../src/core/running/play.ts'
import * as garden from '../src/core/view/gardenView.ts'
import { cellOfSpot } from '../src/core/frontback/pieces.ts'

for (let seed = 1; seed < 30; seed++) {
  const { run } = playRunning(seed, (process.argv[2] ?? 'follower') as Builder, { days: Number(process.argv[3] ?? 6), gardens: 'none' }), row = garden.goldRow(run.park, { x: 300, z: 300 })
  if (row) console.log(seed, run.park.pens.length, 'gold', row.put.length, row.put.map((p) => cellOfSpot(p.spot)).slice(0, 3).join(), 'near', run.park.pens.map((p) => `${p.name} ${p.corner}`).join(', ').slice(0, 120))
}

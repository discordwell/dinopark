import { playRunning } from '../../src/core/running/play.ts'
import { saleOf } from '../../src/core/running/offers.ts'
for (const seed of [1, 2, 3, 4]) {
  const { run } = playRunning(seed, 'optimiser', { leaves: true })
  const t = performance.now(); const s = saleOf(run, 3); console.log(seed, run.park.pens.length, s?.species, Math.round(performance.now() - t), 'ms')
}

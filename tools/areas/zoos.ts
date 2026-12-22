// What the running zoo hands the island, over seeds and builders: its money, its animals, the escapes it met.
// node tools/areas/zoos.ts [seeds 1-10]
import { playRunning, type Builder } from '../../src/core/running/play.ts'

const [a, b] = (process.argv[2] ?? '1-10').split('-').map(Number) as [number, number?]
for (const player of ['follower', 'optimiser', 'careful', 'careless'] as readonly Builder[]) {
  const rows = Array.from({ length: (b ?? a) - a + 1 }, (_, i) => {
    const { run } = playRunning(a + i, player, { leaves: true })
    return { cash: run.move?.moved?.cashM ?? NaN, animals: run.park.pens.length, met: run.met.length, minutes: run.tick / 600, stage: run.stage }
  })
  console.log(`${player.padEnd(10)} $M ${rows.map((r) => r.cash.toFixed(0)).join(' ')} | animals ${rows.map((r) => r.animals).join(' ')} | escapes ${rows.map((r) => r.met).join(' ')} | minutes ${rows.map((r) => r.minutes.toFixed(0)).join(' ')} ${rows.some((r) => r.stage !== 'moved') ? '| not all moved' : ''}`)
}

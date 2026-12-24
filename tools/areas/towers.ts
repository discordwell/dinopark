// Where the hotel manager could ask for a tower: node tools/areas/towers.ts [days] [player]. For each of twelve islands what core/areas/where.ts finds at the landing, and how long it took.
import './numbers.ts'
import { towerNext } from '../../src/core/areas/where.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import type { IslePlayer } from '../../src/core/areas/players.ts'
import { orderOf } from '../../src/core/areas/wishes.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'

const [days = '8', player = 'sensible'] = process.argv.slice(2)
for (let seed = 1; seed <= 12; seed++) {
  const { isle } = playIsle(seed, landingZoo(seed), player as IslePlayer, Number(days)), from = performance.now(), t = towerNext(isle, 'landing'), ms = performance.now() - from
  const pens = isle.areas[0]!.site.pens.length, asked = orderOf(isle, 'landing')[isle.wishes.landing ?? 0] ?? 'nothing'
  console.log(`seed ${seed}: ${pens} pens, asks for ${asked} (${isle.wishes.landing} met); tower ${t ? `of ${t.tag}, ${t.with ? `with ${t.with.name ?? t.with.species}` : `now, on pen ${t.pen}`}` : 'none'}; ${ms.toFixed(0)} ms`)
}

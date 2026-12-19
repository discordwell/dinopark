// Usage: node tools/pack-racks.ts [place:seed ...]   (default: the three test parks at seed 1 and the three reference islands)
// lane/pack, 2026-12-19: the rounds on every rack at the door under each fight (R164: a station's `rounds` today,
// `woundRounds` under the second), the rifle's start, and the night's packs, for a place a person is to play.
import { withFight } from '../src/core/breach/animals/pack.ts'
import type { ReferenceParkName } from '../src/core/testing/referenceParks.ts'
import { doorNight } from './night-lead.ts'

const places = process.argv.slice(2).length > 0 ? process.argv.slice(2) : ['compact:1', 'sprawling:1', 'exposed:1', 'thin:0', 'rich:0', 'fenced:0']
for (const place of places) {
  const [name, seed] = place.split(':') as [string, string | undefined]
  const today = doorNight(name as ReferenceParkName, Number(seed ?? 0))
  const wound = withFight(today, 'wound')
  const sum = (xs: readonly { readonly rounds: number }[]): number => xs.reduce((n, s) => n + s.rounds, 0)
  console.log(`${place}: rifle ${today.breach.rounds}; racks today ${sum(today.level.stations)} [${today.level.stations.map((s) => s.rounds).join(',')}], second fight ${sum(wound.level.stations)} [${wound.level.stations.map((s) => s.rounds).join(',')}]; ${today.level.packs.length} packs`)
}

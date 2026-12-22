// R221 (round ten, the big one): which large animals a park at the game's own cut has, over many scripted builders' parks.
//
//   node tools/big-one-parks.ts [--seeds=1-60] [--late] [--rows]
//
// Each seed's park for each scripted player (src/core/frontback/players.ts) at the IPO's cut (`parkAtTheCut`); `--late`
// lays the late park's raptor grounds on it, as the test parks have them. Counts: a tyrannosaur in the park and out at
// night; what the night's headline (the opening's animal today) is; which animals large in the night's own table (SPECIES
// role 'large') are out; and the map's night's big one, which the opening shows there (`withWay`, R221).
import { SPECIES } from '../src/core/data/species.ts'
import { PLAYERS } from '../src/core/frontback/players.ts'
import { nightOf } from '../src/core/frontback/night.ts'
import { withWay } from '../src/core/breach/mapNight.ts'
import { latePark, parkAtTheCut } from '../src/core/testing/referenceParks.ts'
import type { Seed } from '../src/contract/ids.ts'

const flags = new Map(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=') as [string, string | undefined]))
const [from, to] = (flags.get('seeds') ?? '1-60').split('-').map(Number) as [number, number]
const add = (m: Map<string, number>, k: string): void => void m.set(k, (m.get(k) ?? 0) + 1)
const table = (m: Map<string, number>): string => [...m].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', ')

for (const player of PLAYERS) {
  let parks = 0
  let rex = 0
  const headline = new Map<string, number>()
  const big = new Map<string, number>()
  const largest = new Map<string, number>()
  const onTheMap = new Map<string, number>()
  for (let seed = from; seed <= to; seed++) {
    let park = parkAtTheCut(seed, player)
    if (flags.has('late')) {
      try {
        park = latePark(park)
      } catch {
        continue
      }
    }
    const act = nightOf(park, seed as Seed).act
    const { level } = act
    parks++
    if (level.animals.some((a) => a.species === 'tyrannosaurus')) rex++
    add(headline, level.headline.species)
    add(big, level.bigOne?.species ?? 'none')
    const out = level.animals.filter((a) => a.state !== 'held' && SPECIES[a.species].breach.role.kind === 'large').map((a) => a.species)
    const pick = (['tyrannosaurus', 'triceratops', 'stegosaurus'] as const).find((s) => out.includes(s)) ?? 'no large animal out'
    add(largest, pick)
    const map = withWay(act, 'map').level
    add(onTheMap, `${map.bigOne?.species ?? 'none'}${map.bigOne !== undefined && map.opening.pair.large !== map.bigOne.species ? ' (not the opening\'s)' : ''}`)
    if (flags.has('rows')) console.log(`${player} ${seed}: headline ${level.headline.species}, big one ${level.bigOne?.species ?? '-'}, large out: ${out.join(' ') || '-'}`)
  }
  console.log(`${player}: ${parks} parks; with a tyrannosaur ${rex}; the headline ${table(headline)}; the level's big one ${table(big)}; the largest out ${table(largest)}; the map's night's big one ${table(onTheMap)}`)
}

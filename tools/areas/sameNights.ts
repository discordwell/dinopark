/**
 * The print of every zone's night whole, its park, its level and who is in it, to hold two versions against each other to the bit: run in a checkout of each, then --against.
 *   node tools/areas/sameNights.ts 1-12 [--furnished] > A        node tools/areas/sameNights.ts --against A B
 * `--as=6`: each zone as one that a night of that writing was left in; `--as=4`, with `--roads`: each road as one begun under that one (contract/journey.ts `Leg.laidBy`, `RoadSpec.laidBy`), to be held against the version of then; `--against A B --ground`: its park is another by what it says more, and is left out.
 * `--roads`: in place of the zones the road he takes out of each.
 * A line a zone: its name, the print of its park, of its level, and of the night begun on it. `--furnished`: by a player who builds everything (src/core/testing/furnishedIsle.ts).
 */
import { readFileSync } from 'node:fs'
import type { RoadSpec } from '../../src/contract/journey.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import type { IslePlayer } from '../../src/core/areas/players.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { roadFrom, startJourney } from '../../src/core/journey/areas.ts'
import { layLeg } from '../../src/core/journey/legs.ts'
import { printOf } from '../../src/core/save.ts'
import { furnish } from '../../src/core/testing/furnishedIsle.ts'

const [first, ...rest] = process.argv.slice(2), as = rest.find((a) => a.startsWith('--as='))?.slice(5)
if (first === '--against') {
  const [a, b] = rest.filter((f) => !f.startsWith('--')).map((f) => new Map(readFileSync(f, 'utf8').split('\n').filter((l) => l.includes(' park=')).map((l) => { const [name, prints] = l.split(' park='); return [name!, rest.includes('--ground') ? prints!.replace(/^\S+ /, '') : prints!] })))
  const both = [...a!].filter(([k]) => b!.has(k)), other = both.filter(([k, v]) => b!.get(k) !== v)
  for (const [k, v] of other) console.log(`${k}: ${v} | ${b!.get(k)}`)
  console.log(`${other.length} of ${both.length} zones have another night (${a!.size} and ${b!.size} were laid)`)
} else {
  const [from, to] = first!.split('-').map(Number) as [number, number], players: readonly IslePlayer[] = ['squares', 'zoos', 'breeder', 'hasty'], purses = [1, 0.8, 1.3]
  for (let seed = from; seed <= to; seed++) {
    const zoo = landingZoo(seed), player = players[seed % 4]!, purse = purses[Math.floor(seed / 4) % 3]!, played = playIsle(seed, { ...zoo, cashM: zoo.cashM * purse }, player, 18 + 2 * (seed % 4), { desk: 'good' }).isle
    const isle = rest.includes('--furnished') ? furnish(played) : played, j = startJourney(isle)
    for (const [n, id] of j.areas.entries()) {
      const name = `${seed}:${player}:${purse}${rest.includes('--furnished') ? ':all' : ''} ${id}`
      if (rest.includes('--roads')) {
        const on = { ...j, seen: j.areas.slice(0, n + 1), done: j.areas.slice(0, n + 1) }
        try {
          const { park, level, breach } = layLeg(isle, { ...on, leg: { kind: 'road', road: { ...roadFrom(isle, on), ...(as === undefined ? {} : { laidBy: Number(as) as NonNullable<RoadSpec['laidBy']> }) } } }), { spec: { laidBy: _, ...spec }, ...road } = level.road!
          console.log(`${name} road park=${printOf(park)} level=${printOf({ ...level, road: { ...road, spec } })} breach=${printOf(breach)}`)
        } catch (e) { console.log(`${name} road park=ERR ${String(e).slice(0, 160)}`) }
        continue
      }
      try {
        const { park, level, breach } = layLeg(isle, { ...j, seen: j.areas.slice(0, n + 1), done: j.areas.slice(0, n), leg: { kind: 'area', area: id, ...(as === undefined ? {} : { laidBy: Number(as) as 6 }) } })
        console.log(`${name} park=${printOf(park)} level=${printOf(level)} breach=${printOf(breach)}`)
      } catch (e) { console.log(`${name} park=ERR ${String(e).slice(0, 160)}`) }
    }
  }
}

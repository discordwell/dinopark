// Usage: node tools/night-band.ts [<spec>...] [--seeds 20] [--held 05]
// 05 step 8's check (the gameplay lane, round fourteen): the band the night places (generate.ts reading its
// own ground through src/level/band.ts) against core's on the same park, `bandOf(siteOf(cutOf(park)), seed)`,
// night seed by night seed: jobs M and sockets K, the walk through K jobs (metres), the raptors served, the
// rounds, and how many of the park's own packs sleep. A spec is as in tools/night-rows.ts (`ref`, `six`,
// a reference park's name, or fb:<player>:<rounds>:<seed>). Prints medians and the median of each seed's
// difference as a share of core's.
import type { Seed } from '../src/contract/ids.ts'
import type { Held05 } from '../src/contract/level.ts'
import { ALL_05, HELD_05 } from '../src/core/data/held.ts'
import { bandOf, siteOf, type Band } from '../src/core/frontback/band.ts'
import { cutOf } from '../src/core/frontback/cut.ts'
import { nightOf } from '../src/core/frontback/night.ts'
import type { FbPark } from '../src/core/frontback/park.ts'
import { playGame } from '../src/core/frontback/play.ts'
import type { PlayerName } from '../src/core/frontback/players.ts'
import { seedOf } from '../src/core/ids.ts'
import { referencePark, type ReferenceParkName } from '../src/core/testing/referenceParks.ts'
import { generateWithBand } from '../src/level/generate.ts'

const args = process.argv.slice(2)
const opt = (k: string, d: string): string => (args.includes(k) ? (args[args.indexOf(k) + 1] ?? d) : d)
const SEEDS = Number(opt('--seeds', '20'))
const held: Held05 = opt('--held', 'published') === '05' ? ALL_05 : HELD_05
const specs = args.filter((a, i) => !a.startsWith('--') && !['--seeds', '--held'].includes(args[i - 1] ?? ''))
const expand = (s: string): string[] =>
  s === 'ref' ? ['compact', 'sprawling', 'exposed'] : s === 'six' ? ['fb:follower:6:1', 'fb:optimiser:6:30', 'fb:careful:6:60'] : [s]

function parkOf(spec: string): FbPark {
  const fb = /^fb:([a-zA-Z]+):(\d+):(\d+)$/.exec(spec)
  if (!fb) return referencePark(spec as ReferenceParkName).park
  const [, player, rounds, seed] = fb as unknown as [string, PlayerName, string, string]
  let at: FbPark | null = null
  const game = playGame(Number(seed), player, (_p, _a, after) => {
    if (after.round >= Number(rounds) && at === null) at = after
  })
  return at ?? game.park
}

const median = (xs: readonly number[]): number => {
  const s = [...xs].sort((a, b) => a - b)
  return s.length === 0 ? NaN : s.length % 2 ? s[(s.length - 1) / 2]! : (s[s.length / 2 - 1]! + s[s.length / 2]!) / 2
}
const sum = (b: Band) => ({
  m: b.jobs.length,
  k: b.k,
  tour: b.tourM,
  served: b.served,
  rounds: b.rounds,
  asleep: b.packs.filter((p) => p.held).length,
  stations: b.racks.size,
})
type Sum = ReturnType<typeof sum>
const KEYS: readonly (keyof Sum)[] = ['m', 'k', 'tour', 'served', 'rounds', 'asleep', 'stations']

console.log(`night band (generate.ts) against core's bandOf(siteOf(cutOf(park))), night seeds 1 to ${SEEDS}, switches ${held === HELD_05 ? 'off' : 'on'}: median core / night, and the median of |night - core| / core per seed`)
console.log(`${'park'.padEnd(20)}${KEYS.map((k) => k.padEnd(22)).join('')}`)
for (const spec of (specs.length ? specs : ['ref', 'six']).flatMap(expand)) {
  const fb = parkOf(spec)
  const site = siteOf(cutOf(fb))
  const cut = nightOf(fb, seedOf(1))
  if (cut.act.act !== 'breach') throw new Error(`${spec}: no night`)
  const { park, risk } = cut.act
  const core: Sum[] = []
  const night: Sum[] = []
  for (let s = 1; s <= SEEDS; s++) {
    core.push(sum(bandOf(site, s)))
    night.push(sum(generateWithBand(park, risk, s as Seed, held).band))
  }
  const cols = KEYS.map((k) => {
    const c = median(core.map((x) => x[k]))
    const n = median(night.map((x) => x[k]))
    const d = median(core.map((x, i) => (x[k] === 0 ? (night[i]![k] === 0 ? 0 : 1) : Math.abs(night[i]![k] - x[k]) / x[k])))
    return `${c} / ${n} (${Math.round(d * 100)}%)`.padEnd(22)
  })
  console.log(`${spec.padEnd(20)}${cols.join('')}`)
}

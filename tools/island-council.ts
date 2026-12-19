// Usage: node tools/island-council.ts [--seeds 1-20]
// The council's letter at month 0 (core round fourteen, step 2): for the first-timer's zoo on each seed, today's zoo
// (parkAtRound(seed, 'follower', 3) to the move) beside the zoo sim.mjs landed with (research parks at 1669aef4).
// Per seed: the crates and their heads; the guests the pens want at the first month's end with every crate opened at
// once, and the beds filled (one resort: 40); the month the council is met when the crates are opened three a month
// (sim.mjs's first-timer makes three clicks a month); and the scripted first-timer's own month (playIsland). Then, for
// each ask, how many seeds meet it at month 0 with the crates alone, and at month 1 with the crates and one resort more.
import { BEDS, LETTERS } from '../src/core/data/island.ts'
import { playIsland, zooOf, type ZooSource } from '../src/core/island/play.ts'
import { islandStart } from '../src/core/island/start.ts'
import type { Island, ZooAtTheMove } from '../src/core/island/state.ts'
import { islandClick, type IslandClick } from '../src/core/island/view.ts'
import { zooSourceLive } from '../src/core/island/zoo.ts'
import { zooSourceResearch } from './islandResearchZoo.ts'

const arg = (name: string, d: string): string => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1]! : d }
const [s0, s1] = arg('--seeds', '1-20').split('-').map(Number) as [number, number]
const SEEDS = Array.from({ length: s1 - s0 + 1 }, (_, i) => s0 + i)

const click = (island: Island, c: IslandClick): Island => { const r = islandClick(island, c); if (!r.ok) throw new Error(`${JSON.stringify(c)} ${r.refusal.code}`); return r.island }
const end = (island: Island) => { const r = islandClick(island, { do: 'endMonth' }); if (!r.ok) throw new Error(r.refusal.code); return r }

interface Row { seed: number; cashM: number; crates: number; heads: number; wanted0: number; filled0: number; paced: number | null; scripted: number | null; wanted1With2: number | null }
function rowOf(seed: number, zoo: ZooAtTheMove, source: ZooSource): Row {
  const start = islandStart(seed, zoo)
  const all = zoo.crates.reduce((isl, _, i) => click(isl, { do: 'pen', zone: isl.landing, crate: i }), start)
  const e0 = end(all)
  // The crates and a second resort at once, the month's end after (beds 80); null where the cash left does not pay it.
  const resort = islandClick(all, { do: 'build', zone: all.landing, what: 'resort' })
  const e1 = resort.ok ? end(end(resort.island).island) : null
  let paced = start
  let pacedMet: number | null = null
  for (let m = 0; m <= LETTERS[0]!.by + 2 && pacedMet === null && !paced.cut; m++) {
    for (let k = 0; k < 3; k++) { const c = paced.crates.findIndex((x) => x.heads > 0); if (c >= 0) paced = click(paced, { do: 'pen', zone: paced.landing, crate: c }) }
    const r = end(paced)
    if (r.month!.letter?.id === 'council' && r.month!.letter.how !== 'bridged') pacedMet = r.month!.month
    paced = r.island
  }
  const g = playIsland('firstTimer', seed, source)
  const met = g.island.letters.decided.find((d) => d.id === 'council')
  return {
    seed, cashM: all.cashM, crates: zoo.crates.length, heads: zoo.crates.reduce((s, c) => s + c.heads, 0),
    wanted0: e0.month!.wanted, filled0: e0.month!.filled, paced: pacedMet, scripted: met && met.how !== 'missed' ? met.month : null,
    wanted1With2: e1 ? e1.month!.filled : null,
  }
}

const median = (xs: number[]): number => { const s = [...xs].sort((a, b) => a - b); return (s[(s.length - 1) >> 1]! + s[s.length >> 1]!) / 2 }
for (const [name, sourceOf] of [['today', zooSourceLive], ['sim.mjs', zooSourceResearch]] as const) {
  const rows = SEEDS.map((seed) => { const source = sourceOf('firstTimer', seed); return rowOf(seed, zooOf('firstTimer', seed, source), source) })
  console.log(`\n${name}'s zoo, the first-timer's (the follower's zoo, lobbied on odd seeds)`)
  console.log(['seed', 'cash left', 'crates', 'heads', 'wanted m0', 'in beds m0', 'met, 3 a month', 'met, scripted', 'in beds m1 (2 resorts)'].join('\t'))
  for (const r of rows) console.log([r.seed, r.cashM.toFixed(1), r.crates, r.heads, r.wanted0.toFixed(1), r.filled0, r.paced ?? '-', r.scripted ?? '-', r.wanted1With2 ?? 'no cash'].join('\t'))
  console.log(`medians: crates ${median(rows.map((r) => r.crates))}, heads ${median(rows.map((r) => r.heads))}, wanted at month 0 ${median(rows.map((r) => r.wanted0)).toFixed(1)}; met at month 0 with every crate at once ${rows.filter((r) => r.filled0 >= LETTERS[0]!.ask).length} of ${rows.length}; three a month: month ${median(rows.filter((r) => r.paced !== null).map((r) => r.paced!))}; scripted: month ${median(rows.filter((r) => r.scripted !== null).map((r) => r.scripted!))}`)
  for (const ask of [30, 32, 34, 35, 36, 38, 40, 41, 45, 50]) {
    const alone = rows.filter((r) => r.filled0 >= ask).length
    const withResort = rows.filter((r) => r.wanted1With2 !== null && r.wanted1With2 >= ask).length
    console.log(`  ask ${ask}: crates alone at month 0 ${alone}/${rows.length}; crates and a resort (${2 * BEDS.resort} beds) at month 1 ${withResort}/${rows.length}`)
  }
}

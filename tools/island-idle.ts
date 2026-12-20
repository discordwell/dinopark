// Usage: node tools/island-idle.ts [--seeds 1-20] [--zoo research|live] [--without] [--undo-pen-tours] [--players follower,shown] [--undo --undo-eggs --undo-miss --undo-lift: tools/islandMoneyUndo.ts]
// Core sixteen, step 2: the idle months and the money that piles up, from the rules as they play. For the six scripted
// players of 07 section 20 on the seeds: the months in which nothing a sensible player could buy or set would raise
// guests or pay (tools/islandIdle.ts says what "sensible" reads), beside the months the player itself made no click;
// and the money held at each letter's outcome and at the cut, median [least-most]. Person's pace on seeds 2 and 3:
// node tools/island-first-hour.ts --idle.
import { MONEY_NOTE } from './islandMoneyUndo.ts'
import { LIGHTS_NOTE } from './islandLightsUndo.ts'
import { LETTERS } from '../src/core/data/island.ts'
import { ISLAND_PLAYERS, type IslandPlayer } from '../src/core/data/islandPlayers.ts'
import { playIsland, type IslandGame } from '../src/core/island/play.ts'
import type { Island } from '../src/core/island/state.ts'
import { islandClick } from '../src/core/island/view.ts'
import { zooSourceLive } from '../src/core/island/zoo.ts'
import { raiser } from './islandIdle.ts'
import { zooSourceResearch } from './islandResearchZoo.ts'

const arg = (name: string, d: string): string => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1]! : d }
const [s0, s1] = arg('--seeds', '1-20').split('-').map(Number) as [number, number]
const SEEDS = Array.from({ length: s1 - s0 + 1 }, (_, i) => s0 + i)
const ZOO = arg('--zoo', 'research')
const PLAYERS = (process.argv.includes('--players') ? arg('--players', '').split(',') : ISLAND_PLAYERS) as IslandPlayer[]

export interface MonthLook { month: number; startCashM: number; clicks: number; raiser: string | null }
/** Each month of a scripted game from its start: the money in hand, the player's clicks, and what would raise guests or pay. */
function months(g: IslandGame): { looks: MonthLook[]; cashAt: Record<string, number> } {
  let island: Island = g.landed
  const looks: MonthLook[] = []
  const cashAt: Record<string, number> = {}
  for (const made of g.clicks) {
    looks.push({ month: island.month, startCashM: island.cashM, clicks: made.length, raiser: raiser(island) })
    for (const a of made) { const r = islandClick(island, a); if (!r.ok) throw new Error(`replay: ${r.refusal.code}`); island = r.island }
    if (island.cut) break
    const e = islandClick(island, { do: 'endMonth' })
    if (!e.ok) break
    island = e.island
    const L = e.month!.letter
    if (L && L.how !== 'bridged') cashAt[L.id] = island.cashM
  }
  cashAt.cut = g.island.cashM
  return { looks, cashAt }
}

const median = (xs: number[]): number => { const s = [...xs].sort((a, b) => a - b); return s.length ? (s[(s.length - 1) >> 1]! + s[s.length >> 1]!) / 2 : NaN }
const span = (xs: number[]): string => (xs.length ? `${Math.round(median(xs))} [${Math.round(Math.min(...xs))}-${Math.round(Math.max(...xs))}]` : '-')
const t0 = Date.now()
console.log(`core sixteen step 2: idle months and money, the six scripted players on seeds ${s0}-${s1} (${ZOO} zoo; ${LIGHTS_NOTE}; ${MONEY_NOTE})`)
console.log('player      | rules-idle months (seeds; months: seed/month)        | no-click months (of them rules-idle) | $M at council / tourism / investors / cut, median [least-most]')
for (const p of PLAYERS) {
  const runs = SEEDS.map((seed) => ({ seed, ...months(playIsland(p, seed, ZOO === 'live' ? zooSourceLive(p, seed) : zooSourceResearch(p, seed))) }))
  const idle = runs.flatMap((r) => r.looks.filter((l) => l.raiser === null).map((l) => `${r.seed}/${l.month}`))
  const quiet = runs.flatMap((r) => r.looks.filter((l) => l.clicks === 0))
  const quietIdle = quiet.filter((l) => l.raiser === null).length
  const cash = [...LETTERS.map((L) => L.id), 'cut'].map((k) => span(runs.flatMap((r) => (k in r.cashAt ? [r.cashAt[k]!] : [])))).join(' / ')
  const seedsIdle = new Set(idle.map((x) => x.split('/')[0])).size
  console.log(`${p.padEnd(11)} | ${`${idle.length} (${seedsIdle}; ${idle.slice(0, 8).join(' ')}${idle.length > 8 ? ' ...' : ''})`.padEnd(52)} | ${`${quiet.length} (${quietIdle})`.padEnd(36)} | ${cash}`)
}
console.log(`(${((Date.now() - t0) / 1000).toFixed(1)} s)`)

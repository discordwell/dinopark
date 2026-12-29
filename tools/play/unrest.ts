/**
 * What sets off small breaks (R450): in whole zoos and islands of the scripted players, when each one comes, of what kind, how many there are
 * a month, and how long the Threat window had named those very animals before they went. `--fences`: `none` buys none;
 * On the island the great night comes in its time, and what is left of the months goes on after it.
 * `warned` puts an electric one round whoever goes next, once that can be any day; `window` round everybody the window names; `all` round every pen he has.
 *
 *   node tools/play/unrest.ts [--zoos=12] [--isles=6] [--months=30] [--first=101] [--players=follower,careful,careless] [--fences=none,warned,window,all] [--each]
 */
import { MONTH_TICKS } from '../../src/core/data/breaks.ts'
import { FB_FENCE } from '../../src/core/data/frontBack.ts'
import { RUN_CLOCK } from '../../src/core/data/running.ts'
import { STAR_ROUND } from '../../src/core/frontback/rules.ts'
import { penById } from '../../src/core/frontback/park.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { comingOn, nextOn } from '../../src/core/areas/escapes.ts'
import { enterIsle } from '../../src/core/areas/run.ts'
import { areaOf } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { comingNow, nextNow } from '../../src/core/running/escapes.ts'
import { PERSON, playRunning, type Builder } from '../../src/core/running/play.ts'
import { STEP_TICKS } from '../../src/core/running/unrest.ts'
import { enter } from '../../src/core/running/step.ts'
import { cashOf } from '../../src/core/running/state.ts'

const flags = new Map(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, '').split('='); return [k!, v ?? 'yes'] }))
const num = (k: string, d: number): number => Number(flags.get(k) ?? d), words = (k: string, d: string): string[] => (flags.get(k) ?? d).split(',')
type Fences = 'none' | 'warned' | 'window' | 'all'

/** One break: its month, its kind; and for how many months the window had named them, the one it had named last. */
interface Row { readonly month: number; readonly kind: string; readonly named: number; readonly killed: number; readonly storm: boolean }
const mid = (xs: readonly number[]): number => [...xs].sort((a, b) => a - b)[xs.length >> 1] ?? NaN

/** Since when each animal has been named without a break. */
function dial(): { sees(names: readonly string[], tick: number): void; of(names: readonly string[], tick: number): number } {
  let since = new Map<string, number>()
  return {
    sees(names, tick) { since = new Map(names.map((n) => [n, since.get(n) ?? tick])) },
    of: (names, tick) => Math.min(...names.map((n) => (tick - (since.get(n) ?? tick)) / MONTH_TICKS)),
  }
}
/** How many had none, one, two and so on: `0: 1, 2: 14`, and the mean. */
const spread = (ns: readonly number[]): string => `${[...new Set(ns)].sort((a, b) => a - b).map((n) => `${n} for ${ns.filter((m) => m === n).length}`).join(', ')} (mean ${(ns.reduce((a, b) => a + b, 0) / Math.max(1, ns.length)).toFixed(1)})`
function says(what: string, all: readonly { readonly rows: readonly Row[]; readonly months: number }[]): void {
  const rows = all.flatMap((a) => a.rows), months = all.reduce((n, a) => n + a.months, 0), kinds = new Map<string, number>()
  for (const r of rows) kinds.set(r.kind, (kinds.get(r.kind) ?? 0) + 1)
  const first = all.flatMap((a) => (a.rows[0] ? [a.rows[0].month] : [])), gaps = all.flatMap((a) => a.rows.slice(1).map((r, i) => r.month - a.rows[i]!.month))
  console.log(`${what}: ${rows.length} breaks in ${Math.round(months)} months, one in ${(months / Math.max(1, rows.length)).toFixed(1)}; the first in month ${mid(first).toFixed(1)} (${Math.min(...first).toFixed(1)} to ${Math.max(...first).toFixed(1)}), none at all in ${all.filter((a) => !a.rows.length).length} of ${all.length}; `
    + `months between two: least ${gaps.length ? Math.min(...gaps).toFixed(1) : '-'}, middle ${mid(gaps).toFixed(1)}; ${[...kinds].map(([k, n]) => `${k} ${n}`).join(', ')}; ${rows.filter((r) => r.storm).length} in a storm\n    named by the window for ${mid(rows.map((r) => r.named)).toFixed(1)} months in the middle, ${Math.min(...rows.map((r) => r.named)).toFixed(2)} at the least; deaths ${rows.reduce((n, r) => n + r.killed, 0)}\n    in the first twelve months ${spread(all.map((a) => a.rows.filter((r) => r.month < 12).length))}; the first between month 3 and 6 in ${all.filter((a) => a.rows[0] && a.rows[0].month >= 3 && a.rows[0].month <= 6).length} of ${all.length}`)
  if (flags.has('each')) for (const a of all) console.log(`      ${a.rows.map((r) => `${r.month.toFixed(1)} ${r.kind}`).join(', ')}`)
}

for (const player of num('zoos', 12) ? (words('players', 'follower,careful,careless') as Builder[]) : []) for (const fences of words('fences', 'none,warned,window,all') as Fences[]) {
  says(`zoo, ${player}, fences ${fences}`, Array.from({ length: num('zoos', 12) }, (_, i) => {
    const rows: Row[] = [], d = dial()
    let was = false
    const { run, escapes } = playRunning(num('first', 101) + i, player, { pace: PERSON, leaves: true, days: num('months', 30), onTick(run) {
      if (run.escape) { if (!was) rows.push({ month: run.tick / MONTH_TICKS, kind: run.escape.case.kind, named: d.of(run.escape.case.pens.map(String), run.tick), killed: 0, storm: run.escape.case.rain }); was = true; return }
      was = false
      if (run.tick % STEP_TICKS) return
      const next = nextNow(run)
      const named = comingNow(run).map((g) => g.pen)
      d.sees(named.map(String), run.tick)
      if (fences === 'none' || run.park.round < STAR_ROUND.kept || cashOf(run) < FB_FENCE.electric.priceM) return
      const id = fences === 'all' ? run.park.pens.find((p) => p.fence === 'wire')?.id : fences === 'window' ? named.find((p) => penById(run.park, p)?.fence === 'wire') : next && next.months <= 0.6 ? next.pens.find((p) => penById(run.park, p)?.fence === 'wire') : undefined
      if (id !== undefined) enter(run, { tick: run.tick, kind: 'act', action: { type: 'fence', id, fence: 'electric' } })
    } })
    return { rows: rows.map((r, k) => ({ ...r, killed: escapes[k]?.result.killed ?? 0 })), months: run.tick / MONTH_TICKS }
  }))
}
for (const fences of num('isles', 6) ? (words('fences', 'none,warned,window,all') as Fences[]) : []) {
  says(`island, sensible, fences ${fences}`, Array.from({ length: num('isles', 6) }, (_, i) => {
    const rows: Row[] = [], d = dial(), seed = num('first', 101) + i
    let outs = 0
    const { run } = playIsle(seed, landingZoo(seed), 'sensible', num('months', 30), { desk: 'good', night: true, onTick(r) {
      if (r.isle.outs > outs && r.escape) { outs = r.isle.outs; rows.push({ month: r.tick / MONTH_TICKS, kind: r.escape.case.kind, named: d.of(r.escape.case.pens.map((p) => `${r.escape!.area}:${p}`), r.tick), killed: 0, storm: r.escape.case.rain }) }
      if (r.escape || r.tick % STEP_TICKS) return
      const next = nextOn(r.isle, r.tick)
      const named = comingOn(r.isle, r.tick)
      d.sees(named.map((g) => `${g.area}:${g.pen}`), r.tick)
      if (fences === 'none' || r.isle.cashM < FB_FENCE.electric.priceM) return
      const wire = fences === 'all' ? r.isle.areas.flatMap((a) => a.site.pens.filter((p) => p.fence === 'wire').map((p) => ({ area: a.id, id: p.id })))[0]
        : fences === 'window' ? named.filter((g) => penById(areaOf(r.isle, g.area)!.site, g.pen)?.fence === 'wire').map((g) => ({ area: g.area, id: g.pen }))[0] : next && next.months <= 0.6 ? next.pens.filter((p) => penById(areaOf(r.isle, next.area)!.site, p)?.fence === 'wire').map((id) => ({ area: next.area, id }))[0] : undefined
      if (wire) enterIsle(r, { tick: r.tick, kind: 'act', act: { do: 'site', area: wire.area, action: { type: 'fence', id: wire.id, fence: 'electric' } } })
    } })
    return { rows, months: (run.tick / MONTH_TICKS) }
  }))
}
if (RUN_CLOCK.ticksASecond !== 10) throw new Error('a month is counted in ticks of a tenth of a second')

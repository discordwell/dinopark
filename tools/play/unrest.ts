/**
 * What sets off small breaks (R450): in whole zoos and islands of the scripted players, when each one comes, of what kind, how many there are
 * a month, and how long THREAT had named that very animal before it went, and had said "any day now" of it. `--fences`: `none` buys none;
 * `warned` puts an electric one round whoever THREAT says goes any day now; `all` round every pen he has.
 *
 *   node tools/play/unrest.ts [--zoos=12] [--isles=6] [--months=30] [--first=101] [--players=follower,careful,careless] [--fences=none,warned,all] [--each]
 */
import { MONTH_TICKS } from '../../src/core/data/breaks.ts'
import { FB_FENCE } from '../../src/core/data/frontBack.ts'
import { RUN_CLOCK } from '../../src/core/data/running.ts'
import { STAR_ROUND } from '../../src/core/frontback/rules.ts'
import { penById } from '../../src/core/frontback/park.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { nextOn } from '../../src/core/areas/escapes.ts'
import { enterIsle } from '../../src/core/areas/run.ts'
import { areaOf } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { nextNow } from '../../src/core/running/escapes.ts'
import { PERSON, playRunning, type Builder } from '../../src/core/running/play.ts'
import { STEP_TICKS, type Next } from '../../src/core/running/unrest.ts'
import { enter } from '../../src/core/running/step.ts'
import { cashOf } from '../../src/core/running/state.ts'

const flags = new Map(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, '').split('='); return [k!, v ?? 'yes'] }))
const num = (k: string, d: number): number => Number(flags.get(k) ?? d), words = (k: string, d: string): string[] => (flags.get(k) ?? d).split(',')
type Fences = 'none' | 'warned' | 'all'

/** One break: its month, its kind, how many animals; and for how many months THREAT had named the first of them, and had said it goes any day now. */
interface Row { readonly month: number; readonly kind: string; readonly named: number; readonly soon: number; readonly killed: number }
const mid = (xs: readonly number[]): number => [...xs].sort((a, b) => a - b)[xs.length >> 1] ?? NaN
const per = (k: number, of: number): string => `${Math.round((100 * k) / Math.max(1, of))}%`

/** Since when the same animal has been named, and named for any day now. */
function dial(): { sees(next: Next | null, key: string | null, tick: number): void; of(tick: number): { named: number; soon: number } } {
  let who: string | null = null, since = 0, soon: number | null = null
  return {
    sees(next, key, tick) {
      if (key !== who) { who = key; since = tick; soon = null }
      if (!next || next.months > 0.6) soon = null
      else soon ??= tick
    },
    of: (tick) => ({ named: (tick - since) / MONTH_TICKS, soon: soon === null ? 0 : (tick - soon) / MONTH_TICKS }),
  }
}
function says(what: string, all: readonly { readonly rows: readonly Row[]; readonly months: number }[]): void {
  const rows = all.flatMap((a) => a.rows), months = all.reduce((n, a) => n + a.months, 0), kinds = new Map<string, number>()
  for (const r of rows) kinds.set(r.kind, (kinds.get(r.kind) ?? 0) + 1)
  const first = all.flatMap((a) => (a.rows[0] ? [a.rows[0].month] : [])), gaps = all.flatMap((a) => a.rows.slice(1).map((r, i) => r.month - a.rows[i]!.month))
  console.log(`${what}: ${rows.length} breaks in ${Math.round(months)} months, one in ${(months / Math.max(1, rows.length)).toFixed(1)}; the first in month ${mid(first).toFixed(1)} (${Math.min(...first).toFixed(1)} to ${Math.max(...first).toFixed(1)}), none at all in ${all.filter((a) => !a.rows.length).length} of ${all.length}; `
    + `months between two: least ${gaps.length ? Math.min(...gaps).toFixed(1) : '-'}, middle ${mid(gaps).toFixed(1)}; ${[...kinds].map(([k, n]) => `${k} ${n}`).join(', ')}\n    named by THREAT for ${mid(rows.map((r) => r.named)).toFixed(1)} months in the middle, "any day now" for ${mid(rows.map((r) => r.soon)).toFixed(2)}, less than a tenth of a month in ${per(rows.filter((r) => r.soon < 0.1).length, rows.length)}; deaths ${rows.reduce((n, r) => n + r.killed, 0)}`)
  if (flags.has('each')) for (const a of all) console.log(`      ${a.rows.map((r) => `${r.month.toFixed(1)} ${r.kind}`).join(', ')}`)
}

for (const player of words('players', 'follower,careful,careless') as Builder[]) for (const fences of words('fences', 'none,warned,all') as Fences[]) {
  says(`zoo, ${player}, fences ${fences}`, Array.from({ length: num('zoos', 12) }, (_, i) => {
    const rows: Row[] = [], d = dial()
    let was = false
    const { run, escapes } = playRunning(num('first', 101) + i, player, { pace: PERSON, leaves: true, days: num('months', 30), onTick(run) {
      if (run.escape) { if (!was) rows.push({ month: run.tick / MONTH_TICKS, kind: run.escape.case.kind, ...d.of(run.tick), killed: 0 }); was = true; return }
      was = false
      if (run.tick % STEP_TICKS) return
      const next = nextNow(run)
      d.sees(next, next ? String(next.pens[0]) : null, run.tick)
      if (fences === 'none' || run.park.round < STAR_ROUND.kept || cashOf(run) < FB_FENCE.electric.priceM) return
      const id = fences === 'all' ? run.park.pens.find((p) => p.fence === 'wire')?.id : next && next.months <= 0.6 ? next.pens.find((p) => penById(run.park, p)?.fence === 'wire') : undefined
      if (id !== undefined) enter(run, { tick: run.tick, kind: 'act', action: { type: 'fence', id, fence: 'electric' } })
    } })
    return { rows: rows.map((r, k) => ({ ...r, killed: escapes[k]?.result.killed ?? 0 })), months: run.tick / MONTH_TICKS }
  }))
}
for (const fences of num('isles', 6) ? (words('fences', 'none,warned,all') as Fences[]) : []) {
  says(`island, sensible, fences ${fences}`, Array.from({ length: num('isles', 6) }, (_, i) => {
    const rows: Row[] = [], d = dial(), seed = num('first', 101) + i
    let outs = 0
    const { run } = playIsle(seed, landingZoo(seed), 'sensible', num('months', 30), { desk: 'good', onTick(r) {
      if (r.isle.outs > outs && r.escape) { outs = r.isle.outs; rows.push({ month: r.tick / MONTH_TICKS, kind: r.escape.case.kind, ...d.of(r.tick), killed: 0 }) }
      if (r.escape || r.tick % STEP_TICKS) return
      const next = nextOn(r.isle, r.tick)
      d.sees(next, next && `${next.area}:${next.pens[0]}`, r.tick)
      if (fences === 'none' || r.isle.cashM < FB_FENCE.electric.priceM) return
      const wire = fences === 'all' ? r.isle.areas.flatMap((a) => a.site.pens.filter((p) => p.fence === 'wire').map((p) => ({ area: a.id, id: p.id })))[0]
        : next && next.months <= 0.6 ? next.pens.filter((p) => penById(areaOf(r.isle, next.area)!.site, p)?.fence === 'wire').map((id) => ({ area: next.area, id }))[0] : undefined
      if (wire) enterIsle(r, { tick: r.tick, kind: 'act', act: { do: 'site', area: wire.area, action: { type: 'fence', id: wire.id, fence: 'electric' } } })
    } })
    return { rows, months: (run.tick / MONTH_TICKS) }
  }))
}
if (RUN_CLOCK.ticksASecond !== 10) throw new Error('a month is counted in ticks of a tenth of a second')

/**
 * What a night by lamplight brings (running/evening.ts), in the closing year of the scripted zoos: the day with it against the same day
 * without, by how long its posters hung, and a second one with the same animal and ride; its price taken off.
 *
 *   node tools/play/evenings.ts [seeds=8] [first=101] [player=careful]
 */
import { RUN_EVENING } from '../../src/core/data/running.ts'
import { ridesOpen } from '../../src/core/running/evening.ts'
import { playRunning, type Builder } from '../../src/core/running/play.ts'
import type { Run } from '../../src/core/running/state.ts'
import { enter, replay, tickRun, type RunLog } from '../../src/core/running/step.ts'
import { attentionOrder } from '../../src/core/frontback/attention.ts'

const [, , n = '8', f = '101', player = 'careful'] = process.argv
const mid = (xs: readonly number[]): number => [...xs].sort((a, b) => a - b)[xs.length >> 1]!
const on = (run: Run, day: number): void => { while (run.park.day < day && run.stage === 'closing') tickRun(run) }
const rows = new Map<string, { more: number[]; share: number[]; m: number[] }>()
for (let seed = Number(f); seed < Number(f) + Number(n); seed++) {
  let closing = 0
  const { entries } = playRunning(seed, player as Builder, { leaves: true, coasters: 'good', onTick(r) { if (!closing && r.stage === 'closing' && r.move!.month === 1) closing = r.tick } })
  if (!closing) continue
  const log: RunLog = { seed, endsAt: 3, entries: entries.filter((e) => e.tick < closing), tick: closing }, at = (): Run => replay(log)
  for (const [what, nights] of [['tonight', [0]], ['next month', [1]], ['in two months', [2]], ['next month, a second time', [1, 1]]] as const) {
    const a = at(), b = at(), star = attentionOrder(b.park)[0]!.pen, ride = ridesOpen(b.park).at(-1)?.id ?? null
    b.park = { ...b.park, cashM: b.park.cashM + 100 }; a.park = { ...a.park, cashM: a.park.cashM + 100 }
    let last = 0
    nights.forEach((ahead) => { if (!enter(b, { tick: b.tick, kind: 'evening', pen: star, ride, ahead })) throw new Error(`${seed}: ${what}`); last = b.park.day + ahead; on(b, last + 1) })
    on(a, last + 1)
    const with_ = b.past.at(-1)!, without = a.past.at(-1)!
    const row = rows.get(what) ?? { more: [], share: [], m: [] }
    row.more.push(with_.guests - without.guests); row.share.push(with_.guests / without.guests - 1); row.m.push(with_.takenM - without.takenM - RUN_EVENING.priceM)
    rows.set(what, row)
  }
}
for (const [what, r] of rows) console.log(`${what.padEnd(28)} ${r.more.length} zoos: ${mid(r.more)} guests more in the middle (${Math.min(...r.more)} to ${Math.max(...r.more)}), ${Math.round(100 * mid(r.share))}%; ${mid(r.m).toFixed(1)}M for him after its price (${Math.min(...r.m).toFixed(1)} to ${Math.max(...r.m).toFixed(1)})`)

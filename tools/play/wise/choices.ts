/**
 * What each side of a decision gives: the same zoo at the same tick, gone on with twice, once each way, and nothing else done to it.
 *
 *   node tools/play/wise/choices.ts [seeds=24] [first=201] [--only=fence] [--set=RUN_TALK.hurtDays=2]
 *
 * A line of JSON a decision and a seed: { what, seed, a, b, ... }, `a` and `b` $M at the end of the days looked at (cash, and animals at their price), b - a in `more`.
 */
import { FB_SPECIES } from '../../../src/core/data/frontBack.ts'
import type { CommanderName } from '../../../src/core/control/commanders.ts'
import { RUN_CLOCK } from '../../../src/core/data/running.ts'
import { act, type Action } from '../../../src/core/frontback/actions.ts'
import { readLines } from '../../../src/core/frontback/line.ts'
import { leaseMonth } from '../../../src/core/frontback/move.ts'
import { penOptions } from '../../../src/core/frontback/players.ts'
import { DAY_TICKS } from '../../../src/core/running/clock.ts'
import { dueEscape, caseNow } from '../../../src/core/running/escapes.ts'
import { ridesOpen } from '../../../src/core/running/evening.ts'
import { councilOf } from '../../../src/core/running/council.ts'
import { playedBy } from '../../../src/core/running/play.ts'
import { cashOf, type Run } from '../../../src/core/running/state.ts'
import { enter, replay, runs, tickRun, type Entry, type RunLog } from '../../../src/core/running/step.ts'
import { playWay, WAYS } from './zoo.ts'

const S = RUN_CLOCK.ticksASecond
/** With what the council would pay for it as it stands, once it is to close (R373). */
const worth = (run: Run): number => cashOf(run) + (run.move ? councilOf(run).m : 0) + [...run.park.pens.map((p) => p.species), ...(run.park.ahead ?? []).map((x) => x.species)].reduce((m, s) => m + FB_SPECIES[s].priceM, 0)
/** Goes on with nothing done for so many days; escapes are played by a good hand. `quiet` seconds since the last. */
function on(run: Run, days: number, escapes = true): { guests: number; hurt: number; out: number } {
  const till = run.tick + days * DAY_TICKS, seen = { guests: 0, hurt: 0, out: 0 }, from = run.past.length
  let quiet = run.lastOver
  while (run.tick < till && run.stage !== 'moved' && !run.cut) {
    if (run.escape && !runs(run)) { const result = playedBy(run, run.escape, desk); seen.hurt += result.killed; seen.out++; enter(run, { tick: run.tick, kind: 'result', result }); quiet = run.tick; continue }
    tickRun(run)
    const out = escapes ? dueEscape(run, (run.tick - quiet) / S) : null
    if (out && out.held !== null) { enter(run, { tick: run.tick, kind: 'held', pen: out.held, case: out.case.kind }); quiet = run.tick } else if (out) enter(run, { tick: run.tick, kind: 'out', case: out.case })
  }
  seen.guests = run.past.slice(from).reduce((m, d) => m + d.guests, 0)
  return seen
}

const [, , seeds = '24', first = '201'] = process.argv, only = process.argv.find((a) => a.startsWith('--only='))?.slice(7)
/** Who sits at the control screen: --desk=first-timer. */
const desk = (process.argv.find((a) => a.startsWith('--desk='))?.slice(7) ?? 'good') as CommanderName
const say = (row: Record<string, unknown>): void => console.log(JSON.stringify(row, (_, v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v)))
for (let seed = Number(first); seed < Number(first) + Number(seeds); seed++) {
  // The wise player, who lets every offer go and stays the whole year, so that every month's question is met.
  const marks = new Map<string, number>()
  const mark = (key: string, tick: number): void => { if (!marks.has(key)) marks.set(key, tick) }
  const { entries } = playWay(seed, 'choices', { ...WAYS.wise!, closing: { lobby: false, offers: 'none', sale: 'none', goodbye: false, stays: 12, builds: false } }, (r) => {
    if (r.stage === 'rounds' && r.park.lines?.some((l) => l.open)) mark('line', r.tick)
    if (r.stage === 'rounds' && r.firstEscapeOn !== null && r.park.day + 1 === r.firstEscapeOn) mark('fence', r.tick)
    if (r.stage === 'rounds' && r.met.length === 1 && !r.escape) mark('after', r.tick)
    if (r.stage === 'closing' && r.move) { mark('closing', r.tick); mark(`month ${r.move.month}`, r.tick); if (r.move.said.includes('lease')) mark('lease', r.tick) }
  })
  const at = (tick: number): Run => replay({ seed, endsAt: 3, entries: entries.filter((e: Entry) => e.tick < tick), tick } satisfies RunLog)
  const rich = (run: Run): Run => { run.park = { ...run.park, cashM: run.park.cashM + 60 }; return run }
  /** Both ways from a tick: `ways` by name, each does something to the run at once; false: it could not. */
  const fork = (what: string, tick: number | undefined, days: number, ways: Record<string, (r: Run) => boolean | void>, escapes = true): void => {
    if (tick === undefined || (only && !what.startsWith(only))) return
    const out: Record<string, number> = {}, more: Record<string, number> = {}
    for (const [k, f] of Object.entries(ways)) {
      const r = rich(at(tick))
      if (f(r) === false) continue
      const s = on(r, days, escapes)
      out[k] = worth(r); more[`${k} guests`] = s.guests; more[`${k} hurt`] = s.hurt; more[`${k} out`] = s.out
    }
    say({ what, seed, days, ...out, ...more })
  }
  const doing = (r: Run, action: Action): boolean => enter(r, { tick: r.tick, kind: 'act', action })
  const fences: Record<string, (r: Run) => boolean | void> = { wire: () => {}, warned: (r) => { const c = caseNow(r); return c ? doing(r, { type: 'fence', id: c.pens[0]!, fence: 'electric' }) : false }, all: (r) => { for (const p of r.park.pens) doing(r, { type: 'fence', id: p.id, fence: 'electric' }) }, moats: (r) => { for (const p of r.park.pens) doing(r, { type: 'fence', id: p.id, fence: 'moat' }) } }
  fork('fence', marks.get('fence'), 8, fences)
  // The first of all comes whatever the fences are: once it is over THREAT's next is the player's own to stop.
  fork('fence, after the first', marks.get('after'), 8, fences)
  const line = marks.get('line')
  if (line !== undefined) {
    const l = at(line).park.lines!.find((x) => x.open)!, w = readLines(at(line).park).get(l.id)!.worthM
    const fare = (k: number) => (r: Run): boolean => doing(r, { type: 'line', do: 'set', id: l.id, set: { fareM: w * k } } as Action)
    fork('fare', line, 4, { free: fare(0), half: fare(0.5), worth: fare(1), dearer: fare(1.4), twice: fare(1.9) }, false)
  }
  const lobbied = (r: Run): boolean => enter(r, { tick: r.tick, kind: 'lobby' })
  fork('lobby, till each may leave', marks.get('closing'), 7, { no: () => {} })
  fork('lobby, till each may leave', marks.get('closing'), 4, { paid: lobbied })
  fork('lobby, the same days', marks.get('closing'), 7, { no: () => {}, paid: lobbied })
  for (const m of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
    const t = marks.get(`month ${m}`), r = t === undefined ? null : at(t + 1)
    if (!t || !r?.offer) continue
    fork(`offer: ${r.offer.kind}`, t + 1, 3, { no: (x) => { enter(x, { tick: x.tick, kind: 'offer', take: false }) }, taken: (x) => enter(x, { tick: x.tick, kind: 'offer', take: true }) }, false)
  }
  const m3 = marks.get('month 3')
  if (m3 !== undefined) {
    const evening = (ahead: number) => (r: Run): boolean => enter(r, { tick: r.tick, kind: 'evening', pen: r.park.pens[0]!.id, ride: ridesOpen(r.park)[0]?.id ?? null, ahead })
    fork('evening', m3 + 300, 4, { none: () => {}, tonight: evening(0), next: evening(1), later: evening(2) }, false)
    fork('sale', m3 + 1, 4, { none: () => {}, crate: (r) => doing(r, { type: 'ahead' }), pen: (r) => { const s = r.park.sale, a = s && penOptions({ ...r.park, cashM: cashOf(r) }, [s.species], () => 'wire', 40, false, false).find((x) => act({ ...r.park, cashM: cashOf(r) }, x).ok); return a ? doing(r, a) : false } }, false)
  }
  const lease = marks.get('lease'), bye = (r: Run): boolean => enter(r, { tick: r.tick, kind: 'goodbye' })
  for (const d of [1, 2, 3, 4]) fork(`goodbye, ${d} days on`, lease === undefined ? undefined : lease + 100, d, { no: () => {}, said: bye }, false)
  for (const d of [1, 2, 3, 4, 5]) fork(`one month more, the ${d}th`, lease, d, { stays: () => {} }, false)
  say({ what: 'lease month', seed, month: leaseMonth({ paid: null }), paid: leaseMonth({ paid: 0 }) })
}

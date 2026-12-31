/**
 * Z in the zoo that runs: what he did today taken back, one press a step, as far as the day began (D319). day-6 had taken fountains for lamps, five of them, and only the last went back.
 * It is as if he had never done it: the money of it is his again, whatever it cost or brought, and what stood there stands there; what the clock has done since stays done (since.ts).
 * The clicks of the day are the run's own and go with no save: whoever opens a kept zoo has nothing to take back yet.
 */
import { act, type Action } from '../frontback/actions.ts'
import { carried, nextBack, pressOf, type Did } from '../frontback/since.ts'
import type { FbPark } from '../frontback/park.ts'
import { ridesChanged } from './ride.ts'
import { setPark, settled } from './rounds.ts'
import { cashOf, type Run } from './state.ts'

/** The clicks since this morning, and the park as the last of them left it. */
export interface Today { readonly clicks: readonly Did<FbPark, Action>[]; readonly park: FbPark }

const clicksNow = ({ did }: Run, now: FbPark): readonly Did<FbPark, Action>[] => (did && did.park.day === now.day ? carried(did.clicks, did.park, now) : [])
/** He has clicked: `before` is the park as it was; `same`: at the same press as the click before. */
export function didNow(run: Run, action: Action, before: FbPark, same = false): void { run.did = { clicks: [...clicksNow(run, before), { act: action, before, ...(same ? { with: true as const } : {}) }], park: run.park } }

/** What Z would take back now, or null. */
export function backNow(run: Run): Action | null {
  if (run.escape || run.cut || !run.did) return null
  const clicks = clicksNow(run, settled(run))
  return clicks[nextBack(clicks, (c) => c.act)]?.act ?? null
}
/** The park without the last press, and the clicks that make it so; null where there is nothing, or where something he did after it needs it. A sale is had back by its own act (sold.ts). */
function without(run: Run): (Today & { readonly step: Did<FbPark, Action>; readonly n: number; readonly costM: number }) | null {
  if (run.escape || run.cut) return null
  const now = settled(run), clicks = clicksNow(run, now), i = nextBack(clicks, (c) => c.act), { from, to } = pressOf(clicks, Math.max(0, i)), step = i < 0 ? undefined : clicks[from]
  if (!step || step.act.type === 'sell') return null
  // Later clicks that are no steps, a look at another animal among them, are done again; those about the thing itself go with it.
  const about = clicks.slice(from, to + 1).flatMap(({ act: a, before }) => (a.type === 'pen' || a.type === 'building' ? [before.nextId] : []))
  let park: FbPark = { ...step.before, nextId: now.nextId, ...(now.nextPiece === undefined ? {} : { nextPiece: now.nextPiece }) }
  const did = clicks.slice(0, from)
  for (const one of clicks.slice(to + 1)) {
    if ('id' in one.act && typeof one.act.id === 'number' && about.includes(one.act.id)) continue
    const out = act(park, one.act)
    if (!out.ok) return null
    did.push({ ...one, before: park })
    park = out.park
  }
  // What it brought has been spent since.
  return park.cashM < Math.min(0, now.cashM) ? null : { park, clicks: did, step, n: to - from + 1, costM: step.before.cashM - (clicks[to + 1]?.before ?? now).cashM }
}
/** What he paid for last today, as long as it can be had back: the click, how many went with it at that press, the park before it, and what comes back, $M. */
export function paidNow(run: Run): { readonly act: Action; readonly n: number; readonly was: FbPark; readonly backM: number } | null {
  const back = without(run)
  return back && back.costM >= 0.0005 ? { act: back.step.act, n: back.n, was: back.step.before, backM: back.park.cashM - cashOf(run) } : null
}
/** It is taken back; false where there is no way back. */
export function takeBack(run: Run): boolean {
  const back = without(run)
  if (!back) return false
  const was = run.park
  setPark(run, back.park)
  if (was.lines !== back.park.lines || was.coasters !== back.park.coasters) ridesChanged(run, was)
  run.did = { clicks: back.clicks, park: run.park }
  return true
}

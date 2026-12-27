/**
 * Z in the zoo that runs: what he did today taken back, one press a step, as far as the day began (D319). day-6 had taken fountains for lamps, five of them, and only the last went back.
 * It is as if he had never done it: the money of it is his again, whatever it cost or brought, and what stood there stands there; what the clock has done since stays done (since.ts).
 * The clicks of the day are the run's own and go with no save: whoever opens a kept zoo has nothing to take back yet.
 */
import { act, type Action } from '../frontback/actions.ts'
import { carried, nextBack, type Did } from '../frontback/since.ts'
import type { FbPark } from '../frontback/park.ts'
import { ridesChanged } from './ride.ts'
import { setPark, settled } from './rounds.ts'
import type { Run } from './state.ts'

/** The clicks since this morning, and the park as the last of them left it. */
export interface Today { readonly clicks: readonly Did<FbPark, Action>[]; readonly park: FbPark }

const clicksNow = ({ did }: Run, now: FbPark): readonly Did<FbPark, Action>[] => (did && did.park.day === now.day ? carried(did.clicks, did.park, now) : [])
/** He has clicked: `before` is the park as it was. */
export function didNow(run: Run, action: Action, before: FbPark): void { run.did = { clicks: [...clicksNow(run, before), { act: action, before }], park: run.park } }

/** What Z would take back now, or null. */
export function backNow(run: Run): Action | null {
  if (run.escape || run.cut || !run.did) return null
  const clicks = clicksNow(run, settled(run))
  return clicks[nextBack(clicks, (c) => c.act)]?.act ?? null
}
/** It is taken back; false where there is nothing, or where something he did after it needs it. A sale is had back by its own act (sold.ts). */
export function takeBack(run: Run): boolean {
  if (run.escape || run.cut) return false
  const now = settled(run), clicks = clicksNow(run, now), i = nextBack(clicks, (c) => c.act), step = clicks[i]
  if (!step || step.act.type === 'sell') return false
  // Later clicks that are no steps, a look at another animal among them, are done again; those about the thing itself go with it.
  const { act: a } = step, about = a.type === 'pen' || a.type === 'building' ? step.before.nextId : null
  let park: FbPark = { ...step.before, nextId: now.nextId, ...(now.nextPiece === undefined ? {} : { nextPiece: now.nextPiece }) }
  const did = clicks.slice(0, i)
  for (const { act: later } of clicks.slice(i + 1)) {
    if (about !== null && 'id' in later && later.id === about) continue
    const out = act(park, later)
    if (!out.ok) return false
    did.push({ act: later, before: park })
    park = out.park
  }
  // What it brought has been spent since.
  if (park.cashM < Math.min(0, now.cashM)) return false
  const was = run.park
  setPark(run, park)
  if (was.lines !== park.lines || was.coasters !== park.coasters) ridesChanged(run, was)
  run.did = { clicks: did, park: run.park }
  return true
}

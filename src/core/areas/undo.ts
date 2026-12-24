/**
 * What was set down since the clock last moved can be turned where it stands or taken back whole (R359: a resort turned the wrong way round cost a
 * player $22.4M and he had to live with it). While the clock stands nobody has seen it, so nothing of it is lost: the island is as it was
 * before that click, and what was done after it is done again, each thing under the number it has. Where that cannot be, it is not offered.
 */
import { TURNS, type Turn } from '../frontback/park.ts'
import { areaAct, type AreaAct } from './acts.ts'
import { wishesMet } from './day.ts'
import { parted } from './names.ts'
import { areaOf, withArea, type Isle } from './state.ts'
import type { HeartId } from '../data/areas.ts'

/** A click made while the clock stood, and the island before it. */
export interface Done { readonly act: AreaAct; readonly before: Isle }
/** What a click sets on the ground: where, under which number, and which way round. */
export interface Set { readonly area: HeartId; readonly id: number; readonly turn: Turn }

/** The thing a click sets down, or moves; null for one that sets nothing with a front. */
export function setBy({ act, before }: Done): Set | null {
  const next = (area: HeartId): number => areaOf(before, area)!.site.nextId
  switch (act.do) {
    case 'uncrate': case 'rehouse': return { area: act.area, id: next(act.area), turn: act.turn }
    case 'resort': case 'nursery': case 'lookout': return { area: act.area, id: act.moving ?? next(act.area), turn: act.turn }
    case 'site': return act.action.type === 'pen' || act.action.type === 'building' ? { area: act.area, id: next(act.area), turn: act.action.turn } : act.action.type === 'move' ? { area: act.area, id: act.action.id, turn: act.action.turn } : null
    default: return null
  }
}
const turnedTo = (act: AreaAct, turn: Turn): AreaAct => (act.do === 'site' ? { ...act, action: { ...act.action, turn } as typeof act.action } : ({ ...act, turn } as AreaAct))

/** One click and what follows from it at once (run.ts actOn); null where the rules refuse it. */
function step(isle: Isle, act: AreaAct): Isle | null {
  const out = areaAct(isle, act)
  return out.ok ? wishesMet(parted(isle, out.isle)).isle : null
}
/** What came after click `i` done again on `isle`, which stands as if that one had been another, or none. */
function again(isle: Isle | null, done: readonly Done[], i: number): Isle | null {
  let now = isle
  for (const d of done.slice(i + 1)) now = now && step(now, d.act)
  return now
}
/** The numbers things are given go on from where they were: what was set down later keeps its own. */
function numbered(isle: Isle, as: Isle): Isle {
  let out: Isle = { ...isle, nextCrate: Math.max(isle.nextCrate, as.nextCrate) }
  for (const a of as.areas) { const was = areaOf(out, a.id); if (was && was.site.nextId < a.site.nextId) out = withArea(out, { ...was, site: { ...was.site, nextId: a.site.nextId } }) }
  return out
}

/** Which of these clicks set a thing down where it stands now, the last that did; -1 with none. */
export const clickOf = (done: readonly Done[], area: HeartId, id: number): number => done.findLastIndex((d) => { const s = setBy(d); return s?.area === area && s.id === id })

/** The island without click `i`, whole: its money back, what was in a crate in its crate again. */
export function takenBack(done: readonly Done[], i: number): Isle | null {
  const d = done[i]!, after = step(d.before, d.act)
  return after && again(i === done.length - 1 ? d.before : numbered(d.before, after), done, i)
}
/** The island with click `i` made another way round: the next one it can stand in after the one it has, and the clicks as they are then. */
export function turnedRound(done: readonly Done[], i: number): { readonly isle: Isle; readonly done: readonly Done[] } | null {
  const d = done[i]!, now = setBy(d)?.turn
  if (now === undefined) return null
  for (let k = 1; k < TURNS.length; k++) {
    const act = turnedTo(d.act, TURNS[(TURNS.indexOf(now) + k) % TURNS.length]!)
    let isle = step(d.before, act)
    const all: Done[] = [...done.slice(0, i), { act, before: d.before }]
    for (const later of done.slice(i + 1)) { if (!isle) break; all.push({ act: later.act, before: isle }); isle = step(isle, later.act) }
    if (isle) return { isle, done: all }
  }
  return null
}
/** The clicks that are left once `i` is taken back, each with the island before it as it is then. */
export function without(done: readonly Done[], i: number): readonly Done[] {
  const d = done[i]!, after = step(d.before, d.act), all: Done[] = [...done.slice(0, i)]
  let isle: Isle | null = after && numbered(d.before, after)
  for (const later of done.slice(i + 1)) { if (!isle) break; all.push({ act: later.act, before: isle }); isle = step(isle, later.act) }
  return all
}

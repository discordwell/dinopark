/** A park whose next escape is on its way, by a cause of its own: for the tools that ask the page about it (alarm.ts, knownBefore.ts). */
import { leadsOut } from '../../src/core/control/cases.ts'
import { fieldOf } from '../../src/core/areas/night.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { kindOf, type HeartId } from '../../src/core/data/areas.ts'
import { MONTH_TICKS, UNREST } from '../../src/core/data/breaks.ts'
import { STORM } from '../../src/core/data/storm.ts'
import type { FbPark, FbPen } from '../../src/core/frontback/park.ts'
import { moment, stirsOf, type Stirs } from '../../src/core/running/unrest.ts'

export const CAUSES = ['storm', 'wire', 'hungry', 'first', 'ride'] as const
export type Cause = (typeof CAUSES)[number]

/** So many ticks before it goes: the warning is still to come. */
export const AHEAD = 230
export interface Set_ { readonly cause: Cause; readonly pen: FbPen; readonly stirs: Stirs }
/** The animal for a cause, that of its turn first. */
export function setFor(seed: number, park: FbPark, field: FbPark): Set_ | null {
  const all = stirsOf(park).filter((s) => leadsOut(field, s.pen)), pen = (s: Stirs): FbPen => park.pens.find((p) => p.id === s.pen)!, quiet = (s: Stirs): boolean => s.wireDoes
  const of: Readonly<Record<Cause, (s: Stirs) => boolean>> = { storm: () => true, wire: (s) => s.why === 'wire' && s.rise > 0, hungry: (s) => s.why === 'hungry', first: (s) => s.why === 'wire' && quiet(s), ride: (s) => s.why === 'stirred' || s.why === 'cabins' }
  for (let i = 0; i < CAUSES.length; i++) {
    const cause = CAUSES[(seed + i) % CAUSES.length]!, fits = all.filter(of[cause])
    if (fits.length) { const stirs = fits[seed % fits.length]!; return { cause, pen: pen(stirs), stirs } }
  }
  return null
}
/** Its unrest, so that it goes in `AHEAD` ticks; by the moment that is its own (unrest.ts `ticksTo`). */
export const unrestFor = ({ stirs, cause }: Set_, seed: number, nth: number): number => { const rise = cause === 'first' ? Math.max(stirs.rise, stirs.top / UNREST.owed) : stirs.rise; return stirs.top - rise * (AHEAD / MONTH_TICKS - moment(seed, nth)) }
const LONG_AGO = 3 * MONTH_TICKS

export function isleSet(isle: Isle, tick: number): { readonly isle: Isle; readonly area: HeartId; readonly set: Set_ } | null {
  // The zone of the escape goes round as well: an area with a station of its own, the landing, one that is helped by the road.
  const all = isle.areas.filter((a) => a.site.pens.length && kindOf(a.id) !== 'aviary'), from = isle.seed % all.length
  const found = [...all.slice(from), ...all.slice(0, from)].flatMap((a) => { const set = setFor(isle.seed, a.site, fieldOf(a)); return set ? [{ a, set }] : [] })
  const at = found.find((f) => f.set.cause === CAUSES[isle.seed % CAUSES.length]) ?? found[0]
  if (!at) return null
  const { a, set } = at, { cause, pen } = set, nth = cause === 'first' ? 0 : 1
  const areas = cause !== 'storm' ? isle.areas : isle.areas.map((x) => (x.id !== a.id ? x : { ...x, site: { ...x.site, pens: x.site.pens.map((p) => ({ ...p, fence: 'electric' as const })) } }))
  return { area: a.id, set, isle: {
    ...isle, areas, big: null, outs: nth, lastOver: tick - LONG_AGO, cashM: 200, first: cause === 'first' ? { area: a.id, pen: pen.id } : undefined,
    unrest: cause === 'storm' ? [] : [{ area: a.id, pen: pen.id, at: unrestFor(set, isle.seed, nth), since: tick - Math.round(0.6 * MONTH_TICKS) }],
    storms: cause === 'storm' ? { n: 0, since: 0, now: { area: a.id, pen: pen.id, on: tick + AHEAD - Math.round(STORM.lasts * STORM.goes * MONTH_TICKS), told: tick - Math.round(0.4 * MONTH_TICKS) } } : { n: 0, since: tick },
  } }
}

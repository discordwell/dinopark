/**
 * His own park by night, visited (R444, the owner: "you can choose whether to visit during park hours or night hours"): the great night's ground and its look over the area he goes down in, laid as
 * the night's first area is, without what the night is about: no opening, nobody waiting, no gate to come to. Hunted, his hunters are out in it as they would be there; calm, everybody is in its
 * pen and most of them sleep.
 */
import type { BreachAct } from '../../contract/game.ts'
import type { Journey, Laying } from '../../contract/journey.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { cutArea, type Cuttable } from '../areas/night.ts'
import type { HeartId } from '../data/areas.ts'
import { areaOf } from '../areas/state.ts'
import { namelessIn } from '../areas/roamers.ts'
import { REVOLVER } from '../data/ownHands.ts'
import { IGNORING } from '../breach/animals/step.ts'
import { withOneNight } from '../breach/oneNight.ts'
import { groundAt } from '../ground/world.ts'
import { startJourney } from '../journey/areas.ts'
import { layingOf } from '../journey/legs.ts'
import { calmActors } from './calm.ts'
import { notHere } from './notHere.ts'

export type VisitKind = NonNullable<BreachAct['visit']>
/** Where he goes down: metres of the area, and the way he looks, radians as the night has them. */
export interface VisitAt { readonly x: number; readonly z: number; readonly yaw: number }

/** The night as he would find it there if that area were its first, and nothing set out for a story. */
function layingFor(isle: Parameters<typeof startJourney>[0], area: HeartId, kind: VisitKind): Laying {
  const j: Journey = { ...startJourney(isle), areas: [area], seen: [area], done: [], leg: { kind: 'area', area } }
  const { opens: _opens, chair: _chair, silence: _silence, finds: _finds, passing: _passing, his, ...how } = layingOf(isle, j)
  return { ...how, ...(kind === 'hunted' && his !== undefined ? { his } : {}) }
}
/** Whoever is out in the cut is in again. */
const allIn = (level: BreachLevel): BreachLevel => { const { bigOne: _big, ...rest } = level; return { ...rest, packs: [], animals: level.animals.map(({ night: _night, ...a }) => ({ ...a, state: 'held' as const })) } }

export function layVisit(isle: Parameters<typeof startJourney>[0] & Cuttable, area: HeartId, kind: VisitKind): BreachAct {
  const cut = cutArea(isle, area, kind === 'calm')
  if (cut === null) throw new Error(`there is no ${area} on this island`)
  const { level } = cut.act, act: BreachAct = { ...cut.act, level: { ...(kind === 'calm' ? allIn(level) : level), detail: { injured: [], culled: [], inRoom: null, scattered: [] }, stations: level.stations.map((s) => ({ ...s, waiting: [] })) } }
  const night = withOneNight(act, { built: cut.park, how: layingFor(isle, area, kind) }), { level: laid, breach } = night
  // Those of a range that nobody has named are nobody's in the cut.
  const own = areaOf(isle, area)!, herds = own.ranges.flatMap((r) => {
    const cells = own.site.grounds.find((g) => g.id === r.id)?.cells ?? []
    return ([['prey', r.prey], ['pack', r.pack]] as const).flatMap(([which, h]) => (h && cells.length ? [{ kind: h.kind, n: namelessIn(r, which), cells }] : []))
  })
  const actors = kind === 'calm' ? calmActors(laid, night.park, herds) : breach.actors
  return {
    ...night, visit: kind,
    level: { ...laid, geometry: { ...laid.geometry, colliders: laid.geometry.colliders.filter((c) => !notHere(kind, c.id)) }, ...(kind === 'calm' ? { packs: [], loose: [], prowl: { ...laid.prowl!, rounds: [], open: [] } } : {}) },
    breach: { ...breach, opening: null, phase: 'crossing', armed: kind === 'hunted', rounds: kind === 'hunted' ? REVOLVER.chambers : 0, waiting: [], withYou: [], ...(kind === 'calm' ? { actors, attention: actors.map(() => IGNORING), prowl: [] } : {}) },
  }
}

/** He stands there. */
export function visitFrom(night: BreachAct, { x, z, yaw }: VisitAt): BreachAct {
  const at = { x, z }, { breach: b, level } = night, player = { ...b.player, at, feet: groundAt(level, at), yaw, pitch: 0, stance: 'walk' as const, underground: null, inside: null }
  return { ...night, breach: { ...b, player } }
}

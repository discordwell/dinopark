/**
 * His own park by night, visited (R444, the owner: "you can choose whether to visit during park hours or night hours"): the great night's ground and its look over the area he goes down in, laid as
 * the night's first area is, without what the night is about: no opening, nobody waiting, no gate to come to. Hunted, his hunters are out in it as they would be there; calm, everybody is in its
 * pen and most of them sleep.
 */
import type { BreachAct } from '../../contract/game.ts'
import type { Journey, Laying } from '../../contract/journey.ts'
import type { LandStand, LandThing } from '../../contract/land.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { cutArea, type Cuttable } from '../areas/night.ts'
import type { HeartId } from '../data/areas.ts'
import { areaOf } from '../areas/state.ts'
import { namelessIn } from '../areas/roamers.ts'
import { REVOLVER } from '../data/ownHands.ts'
import { IGNORING } from '../breach/animals/step.ts'
import { withOneNight } from '../breach/oneNight.ts'
import { atRest } from '../breach/ownFolk.ts'
import { PLAYER } from '../data/breach.ts'
import { HEIGHTS } from '../data/ground.ts'
import * as exact from '../geom/exactMath.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { fitsAt, floorAt, groundAt, worldOf } from '../ground/world.ts'
import { startJourney } from '../journey/areas.ts'
import { layingOf } from '../journey/legs.ts'
import { calmActors } from './calm.ts'
import { notHere } from './notHere.ts'

export type VisitKind = NonNullable<BreachAct['visit']>
/** Where he goes down: metres of the area, the way he looks, radians as the night has them, and how high he stands, where that is not the ground. */
export interface VisitAt { readonly x: number; readonly z: number; readonly yaw: number; readonly feet?: number }

/** The night as he would find it there if that area were its first, and nothing set out for a story. */
function layingFor(isle: Parameters<typeof startJourney>[0], area: HeartId, kind: VisitKind): Laying {
  const j: Journey = { ...startJourney(isle), areas: [area], seen: [area], done: [], leg: { kind: 'area', area } }
  const { opens: _opens, chair: _chair, silence: _silence, finds: _finds, passing: _passing, his, ...how } = layingOf(isle, j)
  return { ...how, ...(kind === 'hunted' && his !== undefined ? { his } : {}) }
}
/** Nobody hunts, and whoever has a pen is in it: the night's laying has every hunter of a zone behind its hatch as good as out (breach/zones.ts). */
const allIn = (level: BreachLevel): Pick<BreachLevel, 'packs' | 'animals'> => ({ packs: [], animals: level.animals.map((a) => { const { night: _night, ...stays } = a; return a.roams || a.away ? a : { ...stays, state: 'held' as const } }) })
const calmed = (level: BreachLevel): BreachLevel => { const { bigOne: _big, ...rest } = level; return { ...rest, ...allIn(level) } }

/** What the great night has lying on his land, or stood there to go behind, and is not in his park by day: trunks, the keepers' yards' stores, a zone's landmark; and of the day's own pieces a wreck and what was in it. */
const NOT_HIS = new Set<LandStand['kind']>(['log', 'stack', 'skip', 'crates', 'slab', 'mark', 'place']), WRECKS: ReadonlySet<LandThing['asset']> = new Set(['prop.jeep', 'prop.crate', 'prop.carcass'])
/** The land as he keeps it. */
function tidied(level: BreachLevel): BreachLevel {
  const { land } = level
  if (land === undefined) return level
  const lies = new Set([...land.stands.filter((s) => NOT_HIS.has(s.kind)).map((s) => s.id), ...land.things.filter((t) => WRECKS.has(t.asset)).map((t) => t.id)])
  return {
    ...level, land: { ...land, stands: land.stands.filter((s) => !lies.has(s.id)), things: land.things.filter((t) => !lies.has(t.id)) },
    geometry: { ...level.geometry, colliders: level.geometry.colliders.filter((c) => !lies.has(c.id.replace(/^land:/, '').replace(/#\d+$/, ''))) },
  }
}

export function layVisit(isle: Parameters<typeof startJourney>[0] & Cuttable, area: HeartId, kind: VisitKind): BreachAct {
  const cut = cutArea(isle, area, kind === 'calm')
  if (cut === null) throw new Error(`there is no ${area} on this island`)
  const { level } = cut.act, act: BreachAct = { ...cut.act, level: { ...(kind === 'calm' ? calmed(level) : level), detail: { injured: [], culled: [], inRoom: null, scattered: [] }, stations: level.stations.map((s) => ({ ...s, waiting: [] })) } }
  const night = withOneNight(act, { built: cut.park, how: layingFor(isle, area, kind) }), { breach } = night, laid = kind === 'calm' ? atRest(tidied(night.level)) : night.level
  // Those of a range that nobody has named are nobody's in the cut.
  const own = areaOf(isle, area)!, herds = own.ranges.flatMap((r) => {
    const cells = own.site.grounds.find((g) => g.id === r.id)?.cells ?? []
    return ([['prey', r.prey], ['pack', r.pack]] as const).flatMap(([which, h]) => (h && cells.length ? [{ kind: h.kind, n: namelessIn(r, which), cells }] : []))
  })
  const actors = kind === 'calm' ? calmActors(laid, night.park, herds) : breach.actors
  return {
    ...night, visit: kind,
    level: { ...laid, geometry: { ...laid.geometry, colliders: laid.geometry.colliders.filter((c) => !notHere(kind, c.id)) }, ...(kind === 'calm' ? { ...allIn(laid), herds: [], loose: [], prowl: { ...laid.prowl!, rounds: [], open: [] } } : {}) },
    // On the calm night no cabin dies between two towers.
    breach: { ...breach, ...(kind === 'calm' && breach.cables ? { cables: breach.cables.map((n) => ({ ...n, died: true as const })) } : {}), opening: null, phase: 'crossing', armed: kind === 'hunted', rounds: kind === 'hunted' ? REVOLVER.chambers : 0, waiting: [], withYou: [], ...(kind === 'calm' ? { actors, attention: actors.map(() => IGNORING), prowl: [] } : {}) },
  }
}

/** He stands there, or as near as there is room for him: by night a thing or two stands elsewhere. */
export function visitFrom(night: BreachAct, { x, z, yaw, feet }: VisitAt): BreachAct {
  const { breach: b, level } = night, w = worldOf(level)
  const placed = (p: Vec2): { at: Vec2; feet: number } | null => { const y = feet === undefined ? groundAt(level, p) : floorAt(w, p, feet); return fitsAt(w, p, y, PLAYER.radius + ROOM.spare, HEIGHTS.you.stand) ? { at: p, feet: y } : null }
  let there = placed({ x, z })
  for (let r = ROOM.step; there === null && r <= ROOM.most; r += ROOM.step) for (let k = 0; there === null && k < 16; k++) there = placed({ x: x + r * exact.cos((k * Math.PI) / 8), z: z + r * exact.sin((k * Math.PI) / 8) })
  const player = { ...b.player, ...(there ?? { at: { x, z }, feet: groundAt(level, { x, z }) }), yaw, pitch: 0, stance: 'walk' as const, underground: null, inside: null }
  return { ...night, breach: { ...b, player } }
}
/** Metres: the air he wants round him, and how far off and in what steps a place is looked for. */
const ROOM = { spare: 0.05, step: 0.4, most: 12 } as const

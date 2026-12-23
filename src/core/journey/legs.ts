/**
 * The legs of the night across the island (R339): each laid from the island as it was at the cut (`layLeg`, some seconds: off the page's
 * own thread, while he is still on the leg before), and stepped into with what he carries (`stepInto`, at once). Pure: the same island, the
 * same journey and the same steps give the same night, in the page, in its worker and in the scripted players.
 */
import type { BreachAct } from '../../contract/game.ts'
import type { Goal, Journey, Laying } from '../../contract/journey.ts'
import type { BreachSnapshot, BreachState } from '../../contract/breach.ts'
import type { Tick } from '../../contract/ids.ts'
import type { MapNight } from '../../contract/way.ts'
import { cutArea, type Cuttable } from '../areas/night.ts'
import type { Isle } from '../areas/state.ts'
import { withOneNight } from '../breach/oneNight.ts'
import { pickUpMap } from '../breach/map.ts'
import { snapshotOf } from '../acts/breach.ts'
import { LEG_GATE } from '../data/journey.ts'
import { MAP_LIE } from '../data/mapNight.ts'
import { TICK_HZ } from '../data/scale.ts'
import { add, forward, scale } from '../geom/vec2.ts'
import { tickOf } from '../ids.ts'
import type { HeartId } from '../data/areas.ts'
import { allDone, lateness, roadFrom, startJourney } from './areas.ts'
import { roadNight } from './road.ts'

/** The night across the island at its cut: the first of its areas, one hall in it. Null where the island has no such area. */
export function cutJourney(isle: Isle): { readonly act: BreachAct; readonly built: NonNullable<ReturnType<typeof cutArea>>['park'] } | null {
  const journey = startJourney(isle)
  const cut = cutArea(isle, journey.areas[0]!)
  return cut === null ? null : { act: { ...cut.act, level: awayFrom(cut.act), journey }, built: cut.park }
}

/** How an area is laid on the journey, by how many he saw to before it. */
export const layingOf = (j: Journey): Laying => ({ halls: 1, late: lateness(j) })

/** The journey as the leg after this one begins: `to` the goal of the road's end he went in at, or the road out of the area he left. */
export function legAfter(isle: Pick<Isle, 'seed' | 'areas' | 'lost' | 'day'>, j: Journey, to: Goal | 'road'): Journey {
  const { through: _t, ...rest } = j
  if (to === 'road') return { ...rest, leg: { kind: 'road', road: roadFrom(isle, j) } }
  const area = to as HeartId
  return { ...rest, seen: [...j.seen, area], leg: { kind: 'area', area } }
}

/** The leg `j.leg` laid fresh, nobody on it yet. `from`: the leg before, for the night's men and books. */
export function layLeg(isle: Cuttable, j: Journey, from: Pick<BreachAct, 'version' | 'seed' | 'park' | 'risk'>): BreachAct {
  const { leg } = j
  if (leg.kind === 'road') return { ...roadNight(leg.road, from), journey: j }
  const cut = cutArea(isle, leg.area)
  if (cut === null) throw new Error(`the night has no ${leg.area}`)
  // The men are the night's, not this area's cut's: nobody waits at its huts, and it takes nobody.
  const { level } = cut.act
  const act: BreachAct = { ...cut.act, seed: from.seed, level: { ...level, detail: { injured: [], culled: [], inRoom: null, scattered: [] }, stations: level.stations.map((s) => ({ ...s, waiting: [] })) } }
  return { ...withOneNight({ ...act, level: awayFrom(act) }, { built: cut.park, how: layingOf(j) }), journey: j }
}

/** Those of its own that got away by day are on the roads tonight (R343): their pens stand open, and neither they nor the pair one of them leads walk here. */
function awayFrom({ level, park }: BreachAct): BreachAct['level'] {
  const away = new Set(park.pens.filter((p) => p.strayed === true).map((p) => p.id))
  if (away.size === 0) return level
  return { ...level, animals: level.animals.map((a) => (away.has(a.pen) && a.state !== 'headline' ? { ...a, away: true as const } : a)), packs: level.packs.filter((p) => !(p.cause.kind === 'fence' && away.has(p.cause.pen))) }
}

/** Every tick a part of him keeps, moved to the new leg's clock, which begins at nothing. */
const moved = <T extends object>(of: T, keys: readonly (keyof T)[], by: number): T => {
  const out = { ...of }
  for (const k of keys) if (typeof out[k] === 'number') (out as Record<keyof T, unknown>)[k] = (out[k] as number) - by
  return out
}

/** What he knows and holds of the map's night, on the next leg: no ring of the last one, no gate, no wreck in view. */
function nightCarried(n: MapNight, fresh: MapNight, by: number, town: boolean): MapNight {
  const { gateFound: _f, gateOpens: _o, wreckInViewSince: _w, gateInViewSince: _g, lockdown, ...rest } = n
  const kept = moved(rest, ['wrecksFound', 'radioAt', 'readAt', 'lessonAt', 'armedAt', 'asksAgainAt'], by)
  return {
    ...kept, bearings: fresh.bearings, rings: [], newAt: tickOf(0),
    // What holds the gates he has known since the landing; it is not said again.
    ...(lockdown === undefined ? {} : { lockdown: { ...lockdown, tick: tickOf(lockdown.tick - by) } }),
    ...(town ? { gateOpens: tickOf(-Math.ceil(MAP_LIE.gateOpenSeconds * TICK_HZ) - 1) } : {}),
  }
}

/** Him on the next leg as he was on the last: his guns and rounds, his hurt, his breath, his men, what he has been told, the night's record. */
export function stepInto(last: BreachAct, fresh: BreachAct): BreachAct {
  const { breach: was } = last, { level } = fresh, by = was.tick as number
  const road = level.road
  const gate = level.way!.town.gate
  // On a road he comes out of its first gate; into an area, in at its own.
  const inAt = road === undefined ? { at: gate.at, yaw: gate.yaw } : road.ends[0]!
  const at = add(inAt.at, scale(forward(inAt.yaw), LEG_GATE.inMetres))
  const { fireHeld: _h, stoppedMetres: _s, feet: _f, fell: _l, up: _u, stoop: _p, ...body } = was.player
  const player = { ...body, at, yaw: inAt.yaw, pitch: 0, stance: 'walk' as const, underground: null, inside: null, cooldown: 0 }
  const town = road !== undefined && road.ends.some((e) => e.to === 'town')
  const { armed, rounds, withYou, dead, reloads, grabSeen, longerWindow, lostNights, hurt, hurtTold, flares, hands, mapNight, rooms } = was
  const him = {
    player, armed, rounds, withYou, dead, hits: was.hits.map((h) => ({ ...h, tick: tickOf(h.tick - by) })), reloads,
    ...(grabSeen === undefined ? {} : { grabSeen }), ...(longerWindow === undefined ? {} : { longerWindow }), ...(lostNights === undefined ? {} : { lostNights: lostNights.map((t) => tickOf(t - by)) }),
    ...(hurt === undefined ? {} : { hurt: moved(hurt, ['at', 'mindedAt'], by) }), ...(hurtTold === undefined ? {} : { hurtTold: tickOf(hurtTold - by) }), ...(flares === undefined ? {} : { flares }),
    ...(hands === undefined ? {} : { hands: { ...moved(hands, ['shotAt'], by), taken: [], tried: [], raised: 0, steady: 0, hammer: 0, open: 0, looked: 0 } }),
    ...(mapNight === undefined ? {} : { mapNight: nightCarried(mapNight, fresh.breach.mapNight!, by, town) }),
  }
  const b: BreachState = {
    ...fresh.breach, ...him, phase: 'crossing', opening: null, tick: tickOf(0), map: pickUpMap(level, tickOf(0)), doorSince: null,
    ...(fresh.breach.rooms === undefined ? {} : { rooms: { ...fresh.breach.rooms, ...(rooms?.first === undefined ? {} : { first: rooms.first }) } }),
  }
  const snapshot: BreachSnapshot = snapshotOf(b)
  const arrived = { snapshot, gun: b.mapNight!.gun, hands: b.hands!, ...(b.mapNight!.holstered === undefined ? {} : { holstered: b.mapNight!.holstered }) }
  const journey: Journey = { ...fresh.journey!, before: tickOf((last.journey!.before as number) + by) as Tick }
  return { ...fresh, journey, breach: { ...b, save: { at: 'door', snapshot }, arrived } }
}

/** Whether he is through the leg's gate and its leaves are shut behind him: the next leg may begin. */
export function legOver(act: BreachAct): boolean {
  const t = act.journey?.through
  return t !== undefined && act.breach.tick - t.at >= Math.round(LEG_GATE.shutSeconds * TICK_HZ)
}

/** The next leg, laid and stepped into: for the scripted players and whoever has the time. */
export function nextLeg(isle: Isle, act: BreachAct): BreachAct {
  const j = act.journey!
  return stepInto(act, layLeg(isle, legAfter(isle, j, j.through!.to), act))
}

export { allDone }

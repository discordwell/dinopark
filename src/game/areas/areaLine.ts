/**
 * The gondola on the island (R288, R310): the zoo's own hand (running/lineHand.ts) over the site of an area, its acts done
 * as every act on a site is. Each area has a hand of its own, so that what is half drawn over one waits there while another
 * is looked at. Here is only what an area's screen has to answer it.
 */
import type { SoundName } from '../../contract/view.ts'
import { tryAct } from '../../core/areas/acts.ts'
import { seenSo, standing } from '../../core/areas/parties.ts'
import { ridePast } from '../../core/areas/setBy.ts'
import { PARTY_FROM, PARTY_HAND, PARTY_PAST } from '../../core/view/partyWords.ts'
import { readIsle } from '../../core/areas/reading.ts'
import { rideGives, rideStands } from '../../core/areas/rideHere.ts'
import { amongOthers } from '../../core/areas/others.ts'
import { lent } from '../../core/areas/site.ts'
import { areaName, areaOf, type Area, type Isle } from '../../core/areas/state.ts'
import { PEN, areaSpec, type HeartId } from '../../core/data/areas.ts'
import type { Action } from '../../core/frontback/actions.ts'
import { rideById, ridesOf } from '../../core/frontback/rides.ts'
import { type FbPark } from '../../core/frontback/park.ts'
import { cutBy } from '../../core/view/cutSays.ts'
import type { Run } from '../../core/running/state.ts'
import type { HandRow } from '../../core/view/lineView.ts'
import { createRideHand, type AllRides } from '../running/rideHand.ts'
import { SAY } from './areasWords.ts'
import { isleNo } from './isleNo.ts'

export interface AreaLineHost {
  /** He may sit in his rides himself (R405), and does. */
  seat(): boolean
  sits(ride: number): void
  isle(): Isle
  active(): HeartId
  /** An act on this area's site. */
  act(area: HeartId, action: Action): boolean
  no(why: string): void
  run(area: HeartId): Run | undefined
  /** `at`: in the area's own metres. */
  play(area: HeartId, sound: SoundName, volume?: number, more?: { readonly count?: number; readonly at?: { x: number; z: number } }): void
  /** The area a ride in his hand is for, the one in view with none in it (handZone.ts). */
  on(): HeartId
  /** Of an area, from its own metres and in them. */
  screenOf(area: HeartId, x: number, z: number, y?: number): { x: number; y: number } | null
  point(area: HeartId): { x: number; z: number } | null
  pointer(): { readonly x: number; readonly y: number; readonly plan: boolean }
  look(area: HeartId, x: number, z: number): void
  aside(area: HeartId, cells: readonly number[], card: DOMRect): void
  clears(area: HeartId, end: number): void
  pageOf(area: HeartId, x: number, z: number): { x: number; y: number }
  opened(): void
  covered(x: number, y: number): boolean
}

export interface AreaLines {
  /** The hand of the area in view. */
  now(): AllRides
  /** That of the area a ride in his hand is for: the same, but with a new one over the area next door. */
  hand(): AllRides
  /** He has one in the hand of this area; and the squares of what is drawn there and not built. */
  holds(area: HeartId): boolean
  drawnOn(area: HeartId): ReadonlySet<number>
  /** A new ride goes over with the pointer from the hand of one area into that of another; false, and it stays, where one lies half laid there. */
  over(from: HeartId, to: HeartId): boolean
  /** The view has gone to another area: what the hand of the last one held is put down. */
  left(area: HeartId): void
  /** Whether this area has one that stands, or somebody has begun to draw there. */
  has(area: HeartId): boolean
  frame(seconds: number, half: number, mpp: number, runs: boolean, tick: number, cabins?: number): ReturnType<AllRides['frame']> | null
  /** The rides of an area alive beside the one in view, as they go; null where none stands there (beside.ts). */
  beside(area: HeartId, seconds: number, half: number, mpp: number, runs: boolean, tick: number): { readonly also: ReturnType<AllRides['frame']>; readonly trains: ReturnType<AllRides['trains']>; readonly glass: ReturnType<AllRides['glass']> } | null
  seat(area: HeartId, line: number, cabin: number, k: number): { x: number; y: number; z: number; facing: number } | null
  dispose(): void
}

export function createAreaLines(overlay: HTMLElement, host: AreaLineHost): AreaLines {
  const hands = new Map<HeartId, AllRides>()
  const make = (id: HeartId): AllRides => {
    /** The site as the line reads it: one value while the area stands as it is, since every reading is kept by it. */
    let kept: { readonly area: Area; readonly day: number; readonly drawings: Isle['drawings']; readonly park: FbPark } | null = null
    const park = (): FbPark => {
      const { day } = host.isle(), area = areaOf(host.isle(), id)!
      if (kept?.area !== area || kept.day !== day || kept.drawings !== host.isle().drawings) kept = { area, day, park: { ...amongOthers(host.isle(), area.id, lent(area, day), SAY.inside(areaName(host.isle(), area.id))), ...(host.isle().drawings ? { drawings: host.isle().drawings! } : {}) }, drawings: host.isle().drawings }
      return kept.park
    }
    const here = (): boolean => host.on() === id
    return createRideHand({
      overlay, park, cashM: () => host.isle().cashM, act: (a) => host.act(id, a), no: (why) => host.no(why), play: (s, v, more) => host.play(id, s, v, more), per: PEN.per,
      screenOf: (x, z, y) => (here() ? host.screenOf(id, x, z, y) : null), pageOf: (x, z) => host.pageOf(id, x, z), point: () => (here() ? host.point(id) : null), pointer: () => (here() ? host.pointer() : { x: 0, y: 0, plan: false }),
      coasters: () => true, look: (x, z) => host.look(id, x, z), seat: host.seat, sits: host.sits,
      riders: (ride, car) => (host.run(id)?.parties ?? []).reduce((n, p) => n + (p.doing === 'ride' && p.ride?.line === ride && p.ride.cabin === car ? p.size : 0), 0), aside: (cells, card) => host.aside(id, cells, card), clears: (end) => host.clears(id, end), opened: host.opened, covered: host.covered,
      // The island's own account of the click: its beds, its roads and what people say count here.
      does(action) {
        const t = tryAct({ ...host.isle(), cashM: 1e6 }, { do: 'site', area: id, action })
        if (!t.ok) return { guests: 0, loses: [], no: isleNo(host.isle(), { do: 'site', area: id, action }, t.refusal) }
        const stars = new Map(t.before.areas.find((a) => a.area.id === id)!.site.pens.map((p) => [p.pen.id, p.stars]))
        const id_ = 'id' in action && action.id !== null ? action.id : areaOf(host.isle(), id)!.site.nextId, g = rideGives(t, id, id_), row = (icon: HandRow['icon'], text: string, bad = false): HandRow => ({ icon, text, bad })
        // Somebody waits for a ride past one of his (D317): whether this one is it.
        const p = host.isle().party, asked = p?.sets?.piece === 'ride' && !seenSo(host.isle(), p) ? standing(host.isle(), p.who[0]!) : null
        const past = p && asked?.area.id === id ? [row(null, `${ridePast(areaOf(t.isle, id)!, asked.pen.id, host.isle().day, true) ? PARTY_HAND.does(PARTY_FROM(p)) : PARTY_PAST(PARTY_FROM(p), asked.pen.name)}.`)] : []
        const says = [...past, ...(g.shy ? [row(null, `${SAY.ride.shy[g.shy]}.`, true)] : []), ...(g.held ? [row(null, `${g.held === 'beds' ? SAY.noRooms : SAY.noSeats}.`, true)] : []), ...(g.roomsM >= 0.05 ? [row('view', `${SAY.ride.windows(g.rooms, g.roomsM)}.`)] : [])]
        const site = areaOf(host.isle(), id)!.site
        return { guests: g.guests, says, cuts: cutBy(site, areaOf(t.isle, id)!.site, t.laid), loses: t.after.areas.find((a) => a.area.id === id)!.site.pens.filter((p) => p.stars < (stars.get(p.pen.id) ?? 0)).map((p) => p.pen.name) }
      },
      here(ride) {
        const r = rideById(areaOf(host.isle(), id)!.site, ride), h = r && rideStands(readIsle(host.isle()), id, ride, r.name)
        return h ? { guests: h.guests, says: h.rooms ? SAY.ride.looks(h.rooms) : '' } : null
      },
    })
  }
  const of = (id: HeartId): AllRides => { let h = hands.get(id); if (!h) hands.set(id, (h = make(id))); return h }
  const has = (id: HeartId): boolean => hands.has(id) || ridesOf(areaOf(host.isle(), id)?.site ?? {}).length > 0

  return {
    now: () => of(host.active()),
    hand: () => of(host.on()),
    holds: (id) => hands.get(id)?.holding() === true,
    drawnOn: (id) => of(id).drawnOn(),
    over(from, to) {
      const ride = of(from).fresh()
      if (!ride || !of(to).takes(ride)) return false
      of(from).gives()
      return true
    },
    left(id) {
      const h = hands.get(id)
      if (!h) return
      h.putDown()
      h.close()
      h.card(false, 0)
    },
    has,
    frame: (seconds, half, mpp, runs, tick, cabins) => (areaOf(host.isle(), host.active()) && has(host.active()) ? of(host.active()).frame(tick, seconds, half, mpp, runs, cabins) : null),
    beside(id, seconds, half, mpp, runs, tick) {
      if (ridesOf(areaOf(host.isle(), id)?.site ?? {}).length === 0 && !hands.get(id)?.holding()) return null
      const h = of(id), also = h.frame(tick, seconds, half, mpp, runs)
      return { also, trains: h.trains(), glass: h.glass() }
    },
    seat: (id, line, cabin, k) => hands.get(id)?.seat(line, cabin, k) ?? null,
    dispose() { for (const h of hands.values()) h.dispose() },
  }
}

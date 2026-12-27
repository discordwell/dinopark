/**
 * The evening of a day of his own (core/areas/ownDay.ts, R388) in the area it is held in: the zoo's last evening (running/walkShow.ts, walkTime.ts), told
 * of this area and this day. While the card lies open it is the same evening rehearsed: the light is low, and those who go round are on their
 * way, again and again, as he puts them into it and takes them out.
 */
import type { Scene } from 'three'
import type { EntityView } from '../../contract/view.ts'
import type { OwnDay } from '../../core/areas/ownDay.ts'
import { livesAt, ownDayNow } from '../../core/areas/ownDay.ts'
import { walkOf, type IsleRun } from '../../core/areas/run.ts'
import { asPen, looseBy } from '../../core/areas/roamers.ts'
import { areaOf, type Area, type Isle } from '../../core/areas/state.ts'
import type { HeartId } from '../../core/data/areas.ts'
import { bornCoat } from '../../core/data/genes.ts'
import type { FbPark, FbPen } from '../../core/frontback/park.ts'
import { DAY_TICKS, ofDay } from '../../core/running/clock.ts'
import type { LastDay, Run } from '../../core/running/state.ts'
import type { OwnDayView } from '../../core/view/ownDayView.ts'
import type { AnimalPose } from '../builder/roam.ts'
import type { Light } from '../running/dusk.ts'
import { createWalkShow, type WalkNow, type WalkShow } from '../running/walkShow.ts'
import { EVENING, eveningPace, lightHour, somebodyGoes } from '../running/walkTime.ts'
import { areaEntities } from './areaEntities.ts'
import { createLanterns } from './lanterns.ts'

/** The number an animal of another area goes by here, and the square its pen has: no ground of this one. */
const AWAY = 9000, NOWHERE = -100_000
/** Seconds one rehearsal takes, with the last of them standing for the end of it; and the hour by whose light it is seen: the lamps are lit, and it is not dark. */
const REHEARSAL = { walk: 36, stands: 5, hour: 20.4 } as const

type Told = Pick<OwnDay, 'name' | 'area' | 'past' | 'sky' | 'water' | 'ride' | 'rideName' | 'paidM'> & { readonly walk: readonly { readonly area: HeartId; readonly pen: number; readonly float: boolean }[]; readonly on: number; readonly hung: number }
const toldOf = (v: OwnDayView, day: number): Told => ({ ...v.asked, on: day, hung: day, rideName: v.rides.find((r) => r.id === v.asked.ride)?.name ?? null, paidM: 0 })

/** What the walk is drawn from: the area as the zoo's evening reads a park, with those who have come over for it. */
export interface Held {
  readonly park: FbPark
  readonly lastDay: LastDay
  /** Those of other areas as the plan draws an animal and its sign, and their coats. */
  readonly guests: readonly EntityView[]
  readonly coats: ReadonlyMap<string, string>
  /** Those among them who run loose in this area, by their numbers on the site: they are not on their range meanwhile (R425). */
  readonly loose: readonly number[]
}
export function heldAs(isle: Isle, d: Told): Held | null {
  const area = areaOf(isle, d.area)
  if (!area) return null
  const guests: EntityView[] = [], coats = new Map<string, string>(), pens: FbPen[] = [...area.site.pens], away: number[] = []
  const walk = d.walk.flatMap((w, i): LastDay['walk'][number][] => {
    const p = livesAt(isle, w)
    if (!p) return []
    // One that runs loose comes over as those of the other areas do (R425): it has no pen to set out from.
    const loose = looseBy(areaOf(isle, w.area)!, w.pen)
    if (w.area === d.area && !loose) return [{ pen: p.id, name: p.name, species: p.species, float: w.float }]
    if (w.area === d.area) away.push(w.pen)
    const id = AWAY + i, coat = p.coat ?? bornCoat(p.genes)
    pens.push({ ...(loose ? asPen(loose) : p as FbPen), id, corner: NOWHERE })
    if (coat) coats.set(`pen:${id}:animal`, coat)
    guests.push(...asDrawn(areaOf(isle, w.area)!, p.id, id))
    return [{ pen: id, name: p.name, species: p.species, float: w.float }]
  })
  return { park: { ...area.site, pens, day: isle.day }, lastDay: { on: isle.day, hung: d.hung, month: 0, walk, sky: d.sky, past: d.past, water: d.water, ride: d.ride, rideName: d.rideName, face: d.ride === null ? null : walk.at(-1)?.pen ?? null, paidM: d.paidM, guests: null }, guests, coats, loose: away }
}
/** An animal of another area and the board with its name, by the number it has here. */
const asDrawn = (area: Area, pen: number, id: number): EntityView[] =>
  areaEntities(((l) => (l ? { ...area, site: { ...area.site, pens: [asPen(l)] } } : area))(looseBy(area, pen)), -1).filter((e) => e.key === `pen:${pen}:animal` || e.key === `pen:${pen}:sign`).map((e) => ({ ...e, key: e.key.replace(`pen:${pen}:`, `pen:${id}:`) }))

export interface Walking extends Pick<WalkNow, 'moved' | 'more' | 'aside' | 'lit' | 'walkers' | 'focus' | 'part' | 'since' | 'off'> {
  readonly still: WalkShow['still']
  readonly moving: WalkShow['moving']
  readonly keys: { readonly still: string; readonly moving: string }
  readonly guests: readonly EntityView[]
  readonly coats: ReadonlyMap<string, string>
  readonly loose: readonly number[]
  /** The hour by whose light it is drawn. */
  readonly hour: number
  /** Only rehearsed. */
  readonly tries: boolean
  readonly run: Run
}
export interface OwnDayShow {
  readonly walk: WalkShow
  /** The evening's own run, while it is evening in the area looked at; null at any other time. */
  evening(r: IsleRun): Run | null
  /** Ticks a second the clock goes at the first speed while they walk; null at any other time. */
  pace(r: IsleRun): number | null
  /** `plan`: what lies on the card, while it is open. `active`: the area in view, or none where the whole island is. */
  frame(r: IsleRun, active: HeartId | null, plan: OwnDayView | null, frac: number, seconds: number, life: number, half: number, poses: Map<string, AnimalPose>, train: { readonly x: number; readonly z: number } | null): Walking | null
  dispose(): void
}

export function createOwnDayShow(scene: Scene): OwnDayShow {
  const walk = createWalkShow(scene), water = createLanterns(scene)
  let made: { readonly of: readonly unknown[]; readonly held: Held | null } | null = null, tried = 0, planned = ''
  /** One value while nothing changes: the way and its people are laid by it. */
  const held = (isle: Isle, d: Told, by: unknown): Held | null => {
    const of = [isle.areas, isle.day, by]
    if (!made || made.of.some((x, i) => x !== of[i])) made = { of, held: heldAs(isle, d) }
    return made.held
  }
  /** One list while neither changes: the ground's light is laid anew for another one. */
  let all: { readonly a: readonly Light[]; readonly b: readonly Light[]; readonly of: readonly Light[] } | null = null
  const both = (a: readonly Light[], b: readonly Light[]): readonly Light[] => (!b.length ? a : all?.a === a && all.b === b ? all.of : (all = { a, b, of: [...a, ...b] }).of)
  const asRun = (r: IsleRun, area: HeartId, h: Held, tick: number): Run => ({ ...walkOf(r, area)!, park: h.park, lastDay: h.lastDay, stage: 'closing', escape: null, tick })
  const evening = (r: IsleRun): Run | null => {
    const d = ownDayNow(r.isle), h = d && held(r.isle, d, d)
    return d && h && walkOf(r, d.area) ? asRun(r, d.area, h, r.tick) : null
  }
  return {
    walk, evening,
    pace(r) { const run = ownDayNow(r.isle) ? evening(r) : null; return run && eveningPace(run) },
    frame(r, active, plan, frac, seconds, life, half, poses, train) {
      const today = plan ? null : ownDayNow(r.isle), area = plan?.asked.area ?? today?.area ?? null
      if (area === null || area !== active || !walkOf(r, area)) { walk.frame(NOBODY, 0, 0, half, poses, null); water.frame([], 0, 1); tried = 0; return null }
      let run: Run, at = frac, step = life
      if (plan) {
        const h = held(r.isle, toldOf(plan, r.isle.day), JSON.stringify(plan.asked.walk) + plan.asked.past.join() + plan.asked.sky.join() + plan.asked.water.join() + String(plan.asked.ride))
        // Who goes has changed: they set out anew, but the light does not begin again.
        const who = plan.asked.walk.map((w) => `${w.area}${w.pen}`).join()
        if (who !== planned) { planned = who; tried = Math.min(tried, 3) }
        tried = (tried + seconds) % (REHEARSAL.walk + REHEARSAL.stands)
        const u = Math.min(1, tried / REHEARSAL.walk), t = EVENING.sets + u * (EVENING.stands - EVENING.sets) - (u >= 1 ? 1e-3 : 0), whole = Math.floor(t)
        if (!h || !somebodyGoes(h.park, h.lastDay)) { walk.frame(NOBODY, 0, 0, half, poses, null); water.frame(plan.asked.water, seconds, LARGE(half)); return null }
        run = asRun(r, area, h, r.isle.day * DAY_TICKS + whole)
        at = t - whole
        step = seconds
      } else {
        const it = evening(r)
        if (!it) return null
        run = it
      }
      const now = walk.frame(run, at, step, half, poses, train), t = ofDay(run.tick)
      const cells = plan || (t >= EVENING.sets && t < EVENING.goes[1]) ? run.lastDay!.water ?? [] : []
      water.frame(cells, step, LARGE(half))
      const h = made?.held
      if (!now || !h) return null
      return {
        ...now, lit: (own) => both(now.lit(own), water.lit()), still: walk.still, moving: walk.moving, keys: walk.keys(), guests: h.guests, coats: h.coats, loose: h.loose, tries: plan !== null, run,
        hour: plan ? REHEARSAL.hour : lightHour(run, at),
      }
    },
    dispose() { walk.dispose(); water.dispose() },
  }
}
/** The lanterns are drawn the larger the farther the view is off, as people are. */
const LARGE = (half: number): number => Math.min(1.7, Math.max(1, half / 60))
/** A run on which nothing is held: the show puts all of it away. */
const NOBODY = { stage: 'rounds', tick: 0 } as unknown as Run

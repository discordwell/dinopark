/**
 * What the words beside the hand say in red of a thing set down where it is held, as far as other ground might spare him it. The search for the best place goes by it (places.ts): on 2026-12-29 the
 * game's own "Best place" led two of five new players to ground of which the hint beside it said "Too far from Felix" and "-$0.6M a month", and two more to a yard in their guests' view.
 */
import { RIDE, type HeartId } from '../data/areas.ts'
import type { FbPark } from '../frontback/park.ts'
import { isStirred } from '../frontback/coasterRead.ts'
import { FAR_WALK } from '../running/sights.ts'
import type { Tried } from './acts.ts'
import type { AreaReading, ResortReading } from './reading.ts'

type Ok = Extract<Tried, { ok: true }>
export type Fault =
  /** A yard that feeds nobody who is hungry, or not whom it is for; an animal no keeper reaches. */
  | 'hungry'
  /** Its own guests see the works; or those of a pen that stands do, and nothing else is wrong there. */
  | 'works' | 'spoils'
  /** It takes something of his own planting, or a trail loses riders. */
  | 'cuts' | 'riders'
  /** Few walk so far to it, it stands under the net, planes or guns are heard, or it is too far from the stables to carry anybody. */
  | 'walk' | 'dark' | 'loud' | 'grooms'
  /** A ride drives it to its fence there. */
  | 'trains'
  /** Two that breed, or would, do not. */
  | 'nests'
  /** A hotel whose rooms stand empty for its place, or that has nothing to look at. */
  | 'empty' | 'blind'
  /** It brings fewer guests, or costs more a month than it brings. */
  | 'guests' | 'costs'

const readOf = (t: Ok, when: 'before' | 'after', area: HeartId): AreaReading => t[when].areas.find((a) => a.area.id === area)!

/** The standing pens of whose guests' view the hint speaks: they see the works after the click, and nothing else is wrong there, where it was otherwise before. One that was hungry till then as well: her card says it as soon as she is fed. */
export const viewsLost = (t: Ok, area: HeartId, own: number): readonly { readonly name: string; /** What they see is the thing in the hand itself. */ readonly itself: boolean }[] => {
  const was = readOf(t, 'before', area).site.pens, { site } = readOf(t, 'after', area).area
  return readOf(t, 'after', area).site.pens.filter((p) => p.pen.id !== own && p.lack === 'eye' && was.find((q) => q.pen.id === p.pen.id)?.lack !== 'eye').map((p) => ({ name: p.pen.name, itself: p.spoiledBy.some((c) => site.owner[c] === own) }))
}
/** Riders a trail loses by it, where a path or a lane crosses it that did not. */
export const ridersLost = (t: Ok, area: HeartId): number => {
  const was = readOf(t, 'before', area).ride, now = readOf(t, 'after', area).ride
  return was && now && now.crossings > was.crossings ? Math.round(Math.min(was.wanted, was.saddles) - Math.min(now.wanted, now.saddles)) : 0
}
const cuts = (was: FbPark, now: FbPark): boolean => {
  if (!was.decor?.length || was.decor === now.decor) return false
  const stays = new Set(now.decor?.map((p) => p.id))
  return was.decor.some((p) => !stays.has(p.id))
}
/** Whether rooms of a house stand empty for its place. */
export const roomsEmpty = (h: ResortReading): boolean => !h.joined || h.emptied.noise > 0 || h.emptied.voice > 0

/** What other ground can spare an animal, and whether it has that where it stands. */
export type Spared = Extract<Fault, 'works' | 'loud' | 'walk'>
export const HAS: Readonly<Record<Spared, (is: AreaReading, pen: number) => boolean>> = {
  works: (is, id) => is.site.pens.find((p) => p.pen.id === id)!.spoiledBy.length > 0,
  loud: (is, id) => is.pens.find((p) => p.pen === id)!.loud !== null,
  walk: (is, id) => is.pens.find((p) => p.pen === id)!.walk < FAR_WALK,
}
/** `own`: the id of what is set down; `whom`: the pen a yard is for, where he came for somebody. */
export function faultsOf(t: Ok, area: HeartId, own: number, whom?: number): readonly Fault[] {
  const was = readOf(t, 'before', area), is = readOf(t, 'after', area), out: Fault[] = []
  const pen = is.site.pens.find((p) => p.pen.id === own), resort = is.resorts.find((r) => r.resort.id === own), house = is.area.site.buildings.find((b) => b.id === own), nursery = !pen && !resort && !house
  const say = (f: Fault, so: boolean): void => { if (so) out.push(f) }
  if (pen) {
    const row = is.pens.find((p) => p.pen === own)!
    say('hungry', pen.lack === 'bowl' || pen.lack === 'path')
    say('works', HAS.works(is, own))
    say('walk', HAS.walk(is, own))
    say('dark', row.dark)
    say('loud', HAS.loud(is, own))
    say('trains', isStirred(is.area.site, own))
    say('grooms', is.ride !== null && RIDE.saddles[pen.pen.species] !== undefined && pen.keeperSteps > RIDE.reach)
  }
  if (resort) { say('empty', roomsEmpty(resort)); say('blind', resort.views.length === 0) }
  if (house?.kind === 'yard') {
    const kept = (a: AreaReading, id: number): boolean => a.site.pens.find((p) => p.pen.id === id)?.kept === true, hungry = was.site.pens.filter((p) => !p.kept).map((p) => p.pen.id)
    say('hungry', (whom !== undefined ? !kept(is, whom) : hungry.length > 0 && !hungry.some((id) => kept(is, id))) || was.site.pens.some((p) => p.kept && !kept(is, p.pen.id)))
  }
  const now = is.brood, had = was.brood
  if (now) {
    const me = now.parents.find((p) => p.pen === own), pair = now.pairs.find((p) => p.pens.includes(own))
    say('nests', (me !== undefined && ((me.hunter !== null && pair !== undefined) || me.unseen !== null)) || pair?.why === 'hunter' || (nursery && !now.pairs.some((p) => p.lays))
      || (had !== null && had.pairs.some((p) => p.lays && !p.pens.includes(own) && !now.pairs.some((q) => q.lays && q.pens[0] === p.pens[0] && q.pens[1] === p.pens[1]))))
    say('nests', now.watched !== null && had?.watched !== now.watched && (nursery || now.watched === own))
  }
  for (const _ of viewsLost(t, area, own)) out.push('spoils')
  say('riders', ridersLost(t, area) > 0)
  say('cuts', cuts(was.area.site, is.area.site))
  say('guests', Math.round(t.wanted) < 0)
  say('costs', t.netM <= -COSTS_M)
  return out
}
/** $M a month under which the hint is silent. */
export const COSTS_M = 0.05

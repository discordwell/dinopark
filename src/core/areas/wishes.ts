/**
 * What the people who run each heart ask for (R254): one thing at a time, each a thing to place near the heart, with
 * how far it has come. The wishes are how a heart says what it wants beside it; none is a rule, and nothing stops when
 * one is left.
 */
import { NET, WISH, WISHES, kindOf, type HeartId, type WishId } from '../data/areas.ts'
import { isHunter } from './hatchery.ts'
import { readIsle, type AreaReading } from './reading.ts'
import { firstOf, type Isle } from './state.ts'

export interface Wish {
  readonly id: WishId
  readonly heart: HeartId
  readonly paysM: number
  /** How many it has of how many it wants, where a number says it; null where it stands or it does not. */
  readonly have: number | null
  readonly need: number | null
  readonly done: boolean
}

/** `resorts`: every one on the island, for the hotel manager, whose wishes for beds name no place (three players built theirs beside another heart and were told 1 of 2). */
function progress(a: AreaReading, id: WishId, resorts: AreaReading['resorts']): { have: number | null; need: number | null; done: boolean } {
  const count = (have: number, need: number) => ({ have: Math.min(have, need), need, done: have >= need })
  const yes = (done: boolean) => ({ have: null, need: null, done })
  const players = (all: AreaReading['resorts']): AreaReading['resorts'] => all.filter((r) => !r.resort.given && r.joined)
  const built = players(a.resorts), anywhere = players(resorts)
  const own = a.ranges
  switch (id) {
    // A house let to those who love planes is no quiet one.
    case 'quietBeds': return yes(anywhere.some((r) => r.loud === null && !r.spotters))
    case 'roomView': return count(Math.max(0, ...anywhere.map((r) => r.views.length)), WISH.views)
    case 'threeStars': return count(a.site.pens.filter((p) => p.stars === 3).length, WISH.stars)
    case 'tower': return yes(a.site.towers.some((t) => t.tag !== null))
    case 'threeViews': return count(Math.max(0, ...anywhere.map((r) => r.views.length)), WISH.viewsMore)
    case 'sixStars': return count(a.site.pens.filter((p) => p.stars === 3).length, WISH.starsMore)
    case 'manySaddles': return count(a.ride?.saddles ?? 0, WISH.manyRiders)
    case 'grandLoop': return count(a.ride?.sights.length ?? 0, WISH.grandSights)
    case 'station': return count(own.some((r) => r.range.pack) ? a.rating : 0, WISH.rating)
    case 'greatRange': return count(Math.max(0, ...own.filter((r) => r.jeeps).map((r) => r.land.cells)), WISH.greatCells)
    case 'loop': return count(a.ride?.cells ?? 0, WISH.loopCells)
    case 'saddles': return count(a.ride?.saddled.length ?? 0, WISH.saddled)
    case 'loopWater': return yes(a.ride?.sights.some((s) => s.sight === 'water') ?? false)
    case 'loopClear': return a.ride && a.ride.crossings === 0 && a.ride.sights.length >= WISH.loopSights ? yes(true) : count(a.ride && a.ride.crossings === 0 ? a.ride.sights.length : 0, WISH.loopSights)
    case 'loopHunter': return yes(a.ride?.sights.some((s) => s.sight === 'hunt' || s.sight === 'velociraptor' || s.sight === 'dilophosaurus' || s.sight === 'tyrannosaurus') ?? false)
    case 'range': return count(Math.max(0, ...own.filter((r) => r.jeeps).map((r) => r.land.cells)), WISH.rangeCells)
    case 'prey': return count(Math.max(0, ...own.filter((r) => r.jeeps).map((r) => r.range.prey?.n ?? 0)), WISH.preyHeads)
    case 'hunters': return yes(own.some((r) => r.jeeps && r.range.pack !== null && r.range.hunted))
    case 'breeding': return yes(own.some((r) => !r.jeeps && r.range.pack !== null && r.range.prey !== null))
    case 'pair': return yes(a.brood?.pairs.some((p) => p.lays) ?? false)
    case 'calls': return count(new Set(a.brood?.young.filter((y) => y.calls !== null).map((y) => y.young.species)).size, WISH.callers)
    case 'teeth': return yes([true, false].every((hunts) => a.brood?.pairs.some((p) => p.lays && isHunter(p.species) === hunts)))
    case 'away': return count(a.area.brood?.away ?? 0, WISH.away)
    case 'lookout': return yes((a.sky?.wanted ?? 0) > 0)
    case 'dive': return yes(a.sky?.water ?? false)
    case 'flock': return count(a.area.sky?.flyers.length ?? 0, NET.flock)
    case 'cliffBeds': return yes(built.some((r) => r.views.includes('flyers')))
    case 'lodgeBeds': return yes(built.some((r) => r.loud === null && !r.spotters))
    case 'raptorHeads': return count(a.area.shot?.velociraptor ?? 0, WISH.raptorHeads)
    case 'rexHead': return yes((a.area.shot?.tyrannosaurus ?? 0) > 0)
    case 'greatNet': return count(a.sky?.cells.length ?? 0, WISH.netCells)
    case 'allShows': return count(a.sky?.shows.length ?? 0, WISH.shows)
    case 'fullYard': return count(a.area.brood?.young.length ?? 0, WISH.young)
    case 'rexEgg': return yes([...(a.area.brood?.clutches ?? []), ...(a.area.brood?.young ?? [])].some((y) => y.species === 'tyrannosaurus'))
  }
}

/** A heart's wishes in the order it asks them. */
export const orderOf = (isle: Pick<Isle, 'order'>, heart: HeartId): readonly WishId[] => isle.order?.[heart] ?? WISHES[kindOf(heart)].map((w) => w.id)
/** The heart's open wish; null when all of them are done, the heart is not ours or not the first of its kind (whose people have asked already), or its last was met today and the next comes with the morning. */
export function wishNow(isle: Isle, heart: HeartId): Wish | null {
  if ((isle.asks[heart] ?? 0) > isle.day || firstOf(isle, kindOf(heart))?.id !== heart) return null
  const id = orderOf(isle, heart)[isle.wishes[heart] ?? 0], w = WISHES[kindOf(heart)].find((x) => x.id === id)
  const { areas } = readIsle(isle), a = areas.find((x) => x.area.id === heart)
  return w && a ? { ...w, heart, ...progress(a, w.id, areas.flatMap((x) => x.resorts)) } : null
}

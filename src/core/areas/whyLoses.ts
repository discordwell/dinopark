/**
 * Why a thing costs the island more than it brings, and what helps. The money's table named the loser and no reason ("More comes in without it"), its card said "Fed" and three stars, and $5.0M
 * went into fences that did not help it (e 14 to 49 of the fourth jobs, 2026-12-30). The reason is what is different on the island without it, in guests, the largest; what helps is tried on a copy,
 * by the acts the page has for it.
 */
import { HOLD, LOTS, type HeartId } from '../data/areas.ts'
import { screenKind } from '../frontback/screen.ts'
import { PAYS_IN, tunnelsHide } from '../frontback/serves.ts'
import { tryAct, type AreaAct } from './acts.ts'
import { ownedOf } from './bred.ts'
import { readWithout, type Holding } from './eachBrings.ts'
import { idleLookouts } from './net.ts'
import { takenUp } from './newPairs.ts'
import { bestOf, type Place } from './places.ts'
import { readIsle, type AreaReading } from './reading.ts'
import { handServed } from './servedOn.ts'
import { LENT_M } from './site.ts'
import { areaOf, type Isle } from './state.ts'
import { takersOf } from './takers.ts'
import { comesTo, lacksAt } from './whyFew.ts'

export type LosesWhy =
  /** Another of its kind draws less for it: in a later zone of his, or beside it. */
  | 'kind'
  /** Its zone is less safe for it, or safer than guests like it. */
  | 'danger' | 'safe'
  /** It sees two that would lay, or the babies. */
  | 'nests'
  /** The riding trail is crossed by what leads to it, and fewer ride. */
  | 'trail'
  /** Its guests sleep far away. */
  | 'road'
  /** No more can come than do, whatever there is to see. */
  | 'beds' | 'seats'
  /** No keeper feeds it; its guests see the works; planes or guns are heard; few walk so far. */
  | 'hungry' | 'works' | 'loud' | 'far'
  /** More rooms than guests. */
  | 'rooms'
  /** A field nothing lives in, that no path reaches, or with little to see. */
  | 'bare' | 'path' | 'few'
  /** A net's lookouts that nobody comes for. */
  | 'idle'
export interface Loses { readonly why: LosesWhy; /** Guests a month that are lost by it. */ readonly guests: number; /** Whom it costs them the most, where that is somebody. */ readonly whom?: Holding }

const pairsOf = (a: AreaReading): number => a.brood?.pairs.filter((p) => p.lays).length ?? 0
const sum = (rows: readonly { readonly guests: number }[]): number => rows.reduce((n, x) => n + x.guests, 0)
/** Everything the island loses by a thing's standing there, the most first; none where nothing is found, or it cannot be taken away. */
export function lostBy(isle: Isle, thing: Holding): readonly Loses[] {
  const now = readIsle(isle), then = readWithout(isle, thing), all = new Map<LosesWhy, { guests: number; most: number; whom?: Holding }>()
  if (!then) return []
  const add = (why: LosesWhy, guests: number, whom?: Holding): void => {
    if (guests <= 1e-9) return
    const of = all.get(why) ?? { guests: 0, most: 0 }
    of.guests += guests
    if (guests > of.most) { of.most = guests; if (whom) of.whom = whom }
    all.set(why, of)
  }
  // Where rooms or seats hold everybody back, with it and without, nothing else does: whoever stayed away for it had found no room.
  const held = now.heldBy !== 'wanted' && then.heldBy === now.heldBy
  if (now.heldBy !== 'wanted') add(now.heldBy, now.wanted - now.guests)
  if (!held) for (const was of now.areas) {
    const { id: area } = was.area, is = then.areas.find((a) => a.area.id === area)
    if (!is) continue
    const k = is.comfort * is.road
    for (const p of was.pens) add('kind', ((is.pens.find((x) => x.pen === p.pen)?.guests ?? 0) - p.guests) * k, { area, kind: 'pen', id: p.pen })
    for (const p of was.ranges) add('kind', ((is.ranges.find((x) => x.range.id === p.range.id)?.wanted ?? 0) - p.wanted) * k, { area, kind: 'range', id: p.range.id })
    add('kind', (sum(is.decks) - sum(was.decks)) * k, { area, kind: 'net', id: 0 })
    if (pairsOf(is) > pairsOf(was) || was.brood?.watched !== is.brood?.watched) add('nests', (sum(is.rail) - sum(was.rail)) * k)
    add('trail', (is.riders - was.riders) * k)
    add(is.rating > was.rating ? 'danger' : 'safe', was.wanted * (is.comfort / was.comfort - 1))
    if (was.road > 0) add('road', was.wanted * (is.road / was.road - 1))
  }
  const at = now.areas.find((a) => a.area.id === thing.area)!, worthM = now.takesM / Math.max(1, now.guests)
  if (thing.kind === 'pen') for (const { why, guests } of lacksAt(at, thing.id)) {
    if (why === 'hungry') add(why, (held ? 0 : guests) + HOLD.vetM / worthM)
    else if (!held && why !== 'path' && why !== 'broken') add(why, guests)
  }
  if (thing.kind === 'resort' && !held) add('rooms', now.rooms - now.guests)
  if (thing.kind === 'net' && at.sky && idleLookouts(at.sky).length > 0) add('idle', 1)
  const field = thing.kind === 'range' && !held ? at.ranges.find((x) => x.range.id === thing.id) : undefined
  if (field) add(!field.range.prey && !field.range.pack && !field.range.named?.length ? 'bare' : field.wanted <= 0 ? 'path' : 'few', 1)
  return [...all].map(([why, { guests, whom }]): Loses => ({ why, guests, ...(whom ? { whom } : {}) })).sort((p, q) => q.guests - p.guests)
}

/** One thing that can be done about it, and $M a month the island has more by it; `to`: the zone it goes to. */
export interface Helps { readonly how: 'fence' | 'planes' | 'move' | 'sell' | 'lot'; readonly to?: HeartId; readonly act: AreaAct; readonly netM: number; readonly priceM: number }
/** What it leaves in the time within which whatever the game chooses for him has to pay (frontback/serves.ts). */
const leaves = (h: Helps): number => h.netM * PAYS_IN - h.priceM
/** $M a month under which nobody needs to be told; and the places looked at in its own zone. A sale is told from the first loss on that is written as one (eachBrings.ts losesMoney): a hotel stood there with -0.1, and no way out of it was named (2026-12-31). */
const LEAST = 0.1, LOOKS = 40

/** Whom a sale takes most guests from, and what share of his: a hotel sold for "+$0.4M a month", which was true, and an animal beside it lost 74% of its guests, of which nothing was said (e 38 of the fifth jobs, 2026-12-30). */
export interface Hurt { readonly name: string; readonly share: number }
const hurts = new WeakMap<Isle['areas'], Map<string, Hurt | null>>()
/** The share of its guests under which nobody needs to be told. */
const HURT = 0.2
export function hurtBy(isle: Isle, t: Holding): Hurt | null {
  const act = sale(t), key = `${t.area}|${t.kind}|${t.id}|${isle.planes}`, of = hurts.get(isle.areas) ?? new Map<string, Hurt | null>()
  hurts.set(isle.areas, of)
  if (!of.has(key)) {
    const out = act && tryAct(isle, act), lost = !out?.ok ? [] : out.before.areas.flatMap((a) => a.pens.flatMap((p) => {
      const b = out.after.areas.find((x) => x.area.id === a.area.id), q = b?.pens.find((x) => x.pen === p.pen), was = comesTo(out.before, a, p), share = b && q && was > 0 ? 1 - comesTo(out.after, b, q) / was : 0
      return share >= HURT ? [{ name: a.area.site.pens.find((x) => x.id === p.pen)!.name, share }] : []
    }))
    of.set(key, lost.sort((x, y) => y.share - x.share)[0] ?? null)
  }
  return of.get(key)!
}

const sale = ({ area, kind, id }: Holding): AreaAct | null =>
  kind === 'pen' || kind === 'ride' || kind === 'station' ? { do: 'site', area, action: { type: 'sell', id } } : kind === 'resort' ? { do: 'pullDown', area, resort: id } : kind === 'range' ? { do: 'openUp', area, range: id } : null
/**
 * What helps most, all the island's money told: an electric fence, larger planes, other ground for it here or in another zone; and that it is sold, where none of these brings as much. In small
 * steps, for a screen that draws meanwhile; the ground is looked over as the hand looks it over. Of one that goes hungry, or whose guests see staff areas, nothing is
 * looked for where its card says what feeds it or hides them. While rooms or seats hold everybody back hardly
 * another ground pays: there the likeliest places are asked first, and every one of them only where one of those does (600 places, some seconds in which a card named a trouble and had nothing to press: 2026-12-31).
 */
export function* helpsWith(poor: Isle, thing: Holding): Generator<unknown, Helps | null> {
  const why = lostBy(poor, thing)[0]?.why, ground = areaOf(poor, thing.area)?.site
  if (why === 'hungry' || (why === 'works' && ground && (screenKind(ground, thing.id) || tunnelsHide(ground, thing.id)))) return null
  const isle: Isle = { ...poor, cashM: LENT_M }, { area, kind, id } = thing
  const done = (how: Helps['how'], act: AreaAct | null, least = LEAST): Helps[] => { const t = act && tryAct(isle, act); return t && t.ok && t.netM >= least ? [{ how, act, netM: t.netM, priceM: t.priceM }] : [] }
  // A net goes piece by piece: what of it brings nobody, or one animal fewer. Island 7 had three lookouts of four that nobody came for, $1.05M a month, and its row said nothing (2027-01-01).
  if (kind === 'net') {
    const at = readIsle(isle).areas.find((a) => a.area.id === area)!.sky, last = areaOf(isle, area)!.sky?.flyers.at(-1)
    return [...(at ? idleLookouts(at) : []).flatMap((l) => done('sell', { do: 'pullDown', area, resort: l.lookout.id }, 0)), ...(last ? done('sell', { do: 'sellFlyer', area, flyer: last.id }, 0) : [])].filter((h) => h.netM > 0).sort((p, q) => q.netM - p.netM)[0] ?? null
  }
  const sold = done('sell', sale(thing), 0)[0] ?? null, all: Helps[] = [], pays = (h: Helps): boolean => h.netM >= Math.max(LEAST, sold?.netM ?? 0) && leaves(h) > 0
  yield
  if (readIsle(isle).heldBy === 'seats') all.push(...done('planes', { do: 'planes' }))
  yield
  const pen = kind === 'pen' ? areaOf(isle, area)?.site.pens.find((p) => p.id === id) : undefined, who = pen && ownedOf(isle, 0).find((o) => o.at.kind === 'pen' && o.at.area === area && o.at.pen === id)
  if (pen?.fence === 'wire') all.push(...done('fence', { do: 'site', area, action: { type: 'fence', id, fence: 'electric' } }))
  yield
  if (pen && who) {
    const over = (to: HeartId) => handServed(isle, takenUp(isle, who, to)!.hand), moved = (to: HeartId, p: Place): Helps => ({ how: 'move', to, act: over(to).act(to, p.corner, p.turn), netM: p.way.tried.netM, priceM: p.way.tried.priceM })
    const here = yield* bestOf(isle, area, over(area), LOOKS, pen.corner)
    if (here && here.way.fed > 0) all.push(moved(area, here))
    const carried = { over, field: () => null, empty: () => null }, likely = readIsle(isle).heldBy === 'wanted' ? null : (yield* takersOf(isle, area, carried, false)).best
    if (!likely ? readIsle(isle).heldBy === 'wanted' : pays(moved(likely.area, likely.place))) { const { best } = yield* takersOf(isle, area, carried); if (best) all.push(moved(best.area, best.place)) }
  }
  // More animals for a field that has too few: a herd that finds its food there, and no hunters that would starve.
  if (kind === 'range') for (const { kind: of } of LOTS) {
    const fed = done('lot', { do: 'lot', area, range: id, kind: of }).filter((h) => { const t = tryAct(isle, h.act), r = t.ok ? t.after.areas.find((a) => a.area.id === area)?.ranges.find((x) => x.range.id === id) : undefined; return r !== undefined && r.starvesIn === null && (r.range.prey?.n ?? 0) <= r.holds })
    all.push(...fed)
    yield
  }
  const best = all.filter(pays).sort((p, q) => leaves(q) - leaves(p))[0]
  return best ?? sold
}

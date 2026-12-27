/**
 * Whom of his hunters a leg of the night can have, and what the night has had of them by then (R427; breach/hisHunters.ts says who walks where). All fences are down: they come over from the whole island.
 *
 * In this order: the area's own; the heads of the ranges that have not walked yet, its own ranges' first; whoever has a name in an area the night does not go through; and once those are out, the ones
 * that lost him come again and no new ones: the ranges' that live, then the named that live, though none on the leg right after the one it was on. Whoever lives in an area he has still to come to waits for him
 * there, is met there and nowhere before; whoever is kept behind a moat, or in a pen that held, or comes to its fence as he goes by on the road (R381), is met so and does not walk besides. A tyrannosaur is no
 * hunter of this kind: it is the big one, or in its pen. The dead stay dead.
 *
 * R431: where those are too few nobody else is made up for them. Then those of the leg right before come as well, once they have had the time (cameAlong.ts), and for a leg that would have next to nobody
 * whoever waits in an area still to come, but for the first of each. One is kept back for each area still to come that has none of its own, so that the next is never empty. With fewer than four on their feet in the whole night,
 * or none that can walk, the two come that stood on the landing that day to be bought: he has read their cards.
 *
 * Pure: the island as it was at the cut, and the journey.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { HadHunters, HisHunters, HomeOf, HunterMark, HuntersOf, Journey } from '../../contract/journey.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { PackSpecies, SpeciesId } from '../../contract/park.ts'
import { forSale } from '../areas/bred.ts'
import { looseIn, namedIn } from '../areas/roamers.ts'
import { laidWith, packOf } from '../breach/animals/spawn.ts'
import type { Area, Isle } from '../areas/state.ts'
import type { HeartId } from '../data/areas.ts'
import { FOR_SALE, HIS_HUNTERS } from '../data/journey.ts'

export const NONE_YET: HadHunters = { came: [], fell: [] }
/** The number of a leg: the landing 0, the road out of it 1, the next area 2. */
export const legNumber = (j: Pick<Journey, 'seen' | 'leg'>): number => 2 * (j.seen.length - 1) + (j.leg.kind === 'road' ? 1 : 0)

const inPairs = (s: SpeciesId | undefined): s is PackSpecies & SpeciesId => s === 'velociraptor' || s === 'dilophosaurus'
export const sameHome = (a: HomeOf, b: HomeOf): boolean => a.area === b.area && a.home === b.home
const so = <T extends HomeOf & { readonly n: number }>(all: readonly T[], h: HomeOf): number => all.find((x) => sameHome(x, h))?.n ?? 0

/** Those with a name that live in an area: in a pen, or loose on a range (R425), where no fence holds them. */
const hunters = (a: Area): readonly { readonly of: HuntersOf; readonly shut: boolean }[] =>
  [...a.site.pens.map((p) => ({ p, range: undefined, shut: p.fence === 'moat' })), ...looseIn(a).map(({ who, range }) => ({ p: who, range: range.id, shut: false }))].flatMap(({ p, range, shut }) => (inPairs(p.species)
    ? [{ shut, of: { area: a.id, home: p.id, species: p.species, n: 1, name: p.name, ...(p.coat ? { coat: p.coat } : {}), ...(p.genes ? { genes: p.genes } : {}), ...(range === undefined ? {} : { range }) } }] : []))

/** Those without a name on each of his ranges. */
const heads = (isle: Pick<Isle, 'areas'>): readonly (HomeOf & { readonly species: PackSpecies; readonly n: number })[] =>
  isle.areas.flatMap((a) => a.ranges.flatMap((r) => (inPairs(r.pack?.kind) ? [{ area: a.id, home: r.id, species: r.pack!.kind as PackSpecies, n: r.pack!.n - namedIn(r).pack }] : [])))

/** R431: what the night has had of them as it begins. */
export const asItBegins = (isle: Pick<Isle, 'areas'>): HadHunters => (!HIS_HUNTERS.again ? NONE_YET : { ...NONE_YET, heads: heads(isle).map(({ species: _s, ...h }) => h) })

/** R431: the two that hunt in pairs as they stood on the landing that day ("New animals, here till tonight"). */
export const onSale = (isle: Pick<Isle, 'seed' | 'day' | 'bred'>): readonly HuntersOf[] =>
  (['velociraptor', 'dilophosaurus'] as const).map((species) => ({ area: 'landing', home: FOR_SALE[species], species, n: 1, genes: forSale(isle, species) }))

/**
 * `at`: the area he comes into, or null out on a road; `leg` its number. `dear`: of an area the night does not go through, the pen of the one that comes to its fence on the road. `sale`: who there is for one who owns none.
 */
export function hisHunters(isle: Pick<Isle, 'areas'>, areas: readonly HeartId[], had: HadHunters, at: HeartId | null, leg: number, dear: (a: Area) => number | undefined, sale: readonly HuntersOf[] = [], ahead: readonly HeartId[] = []): HisHunters {
  const fell = (h: HomeOf): number => so(had.fell, h), met = (h: HomeOf) => had.came.find((c) => sameHome(c, h))
  const ranges = heads(isle).map(({ n, ...home }) => { const lives = Math.max(0, n - fell(home)), fresh = Math.min(lives, Math.max(0, n - so(had.came, home))); return { ...home, fresh, again: lives - fresh } })
  const some = (what: 'fresh' | 'again', of: (a: HeartId) => boolean): readonly HuntersOf[] => ranges.flatMap(({ fresh, again, ...r }) => { const n = what === 'fresh' ? fresh : again; return n > 0 && of(r.area) ? [{ ...r, n }] : [] })
  const his = isle.areas.flatMap((a) => hunters(a).map((h) => ({ a: a.id, ...h, stays: h.shut || (!areas.includes(a.id) && dear(a) === h.of.home) })))
  // R431: next to none of his are on their feet, or he owns none that can walk: those that were to be bought, as if they lived where he does not come.
  const walk = ranges.reduce((n, r) => n + r.fresh + r.again, 0) + his.filter((h) => !h.stays && fell(h.of) === 0).length
  const bought = had.heads !== undefined && walk < FEW ? sale.map((of) => ({ a: undefined, of, shut: false, stays: false })) : []
  const lives = [...his, ...bought].filter(({ of }) => fell(of) === 0), ofTheNight = (a: HeartId | undefined): boolean => a !== undefined && areas.includes(a)
  const over = lives.filter(({ a, stays, of }) => !ofTheNight(a) && !stays && met(of) === undefined)
  const last = had.heads === undefined ? leg - 1 : leg
  const again = lives.filter(({ a, of }) => a !== at && (met(of)?.leg ?? Infinity) < last).sort((x, y) => met(x.of)!.leg - met(y.of)!.leg)
  const count = (s: PackSpecies): number => ranges.reduce((n, r) => n + (r.species === s ? r.fresh + r.again : 0), 0) + lives.filter(({ of }) => of.species === s).length
  const here = lives.filter(({ a }) => a === at).map(({ of }) => of), come = [some('fresh', (a) => a === at), some('fresh', (a) => a !== at), over.map(({ of }) => of), some('again', () => true)].filter((g) => g.length > 0)
  // Whoever waits in an area still to come: the first of each is its own.
  const waits = lives.filter(({ a, stays, of }) => ofTheNight(a) && a !== at && !stays && met(of) === undefined)
  // R431: the next area is not empty, whatever becomes of those that are here. Those for sale are as good as kept back until they are called.
  const bare = ahead.filter((a) => !waits.some((w) => w.a === a)).length, held = Math.max(0, bare - (bought.length > 0 ? 0 : sale.filter((s) => fell(s) === 0).length))
  const all = come.flat().reduce((n, h) => n + h.n, 0) + again.length
  return {
    here, come,
    back: again.map(({ of }) => of),
    most: count('dilophosaurus') > count('velociraptor') ? 'dilophosaurus' : 'velociraptor',
    ...(had.heads === undefined ? {} : { again: { rest: waits.filter((w, i) => !ahead.includes(w.a!) || waits.findIndex((x) => x.a === w.a) !== i).map(({ of }) => of), most: all - Math.min(held, at === null ? all : Math.max(0, all - Math.max(0, HERE - here.length))) } }),
  }
}

/** R431: with fewer of his than so many on their feet in the whole night those that were for sale come too. */
const FEW = 4
/** And of those that come so many are in an area before one is kept back for another. */
const HERE = 3

/** R431: what one with a look of its own has of him after this leg; null: nothing. */
export function markOf(home: HomeOf, body: BreachState['actors'][number], b: Pick<BreachState, 'prowl'>): HunterMark | null {
  const g = body.grazed, mind = b.prowl?.find((m) => m.pack === packOf(body)), his = mind?.his, had = mind?.had
  if (g === undefined && his === undefined && had === undefined) return null
  return { ...home, ...(had === undefined ? {} : { had }), ...(g === undefined ? {} : { hurt: { where: g.where, times: g.times } }), ...(his === undefined ? {} : { his: { times: his.times, ...(his.hurt ? { hurt: true as const } : {}), ...(his.met === undefined ? {} : { met: true as const }) } }) }
}

/** What the night has had of them once this leg is behind him, or as it stands. Those a shut pen kept all the while have not walked; who fell, fell; and who never came (R431) was not here. */
export function hadAfter(was: HadHunters, level: Pick<BreachLevel, 'packs' | 'rooms'>, b: Pick<BreachState, 'actors' | 'prowl'>, leg: number): HadHunters {
  const kept = new Set(level.rooms?.flatMap((r) => r.hatches.flatMap((h) => (h.keeps?.pack != null && h.hold !== 'feeding' ? [h.keeps.pack] : []))) ?? [])
  let { came, fell } = was, marks = was.marks ?? []
  for (const p of level.packs) {
    if (p.who === undefined) continue
    const own = p.cause.kind === 'fence' || p.cause.kind === 'stun', bodies = b.actors.filter((a) => laidWith(a) === p.id).sort((x, y) => x.id - y.id)
    p.who.forEach((h, i) => {
      const body = bodies[i]
      if (h === null || body?.gone !== undefined) return
      const home = { area: h.area, home: h.home }
      if (!(own && i === 0 && kept.has(p.id))) came = [...came.filter((c) => !sameHome(c, home)), { ...home, n: h.name === undefined ? so(came, home) + 1 : 1, leg }]
      if (body?.mode === 'dead') fell = [...fell.filter((c) => !sameHome(c, home)), { ...home, n: so(fell, home) + 1 }]
      if (was.heads === undefined || body === undefined || was.heads.some((r) => sameHome(r, home))) return
      const mark = body.mode === 'dead' ? null : markOf(home, body, b)
      marks = [...marks.filter((m) => !sameHome(m, home)), ...(mark === null ? [] : [mark])]
    })
  }
  return { ...was, came, fell, ...(marks.length === 0 ? {} : { marks }) }
}

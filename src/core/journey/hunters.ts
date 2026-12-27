/**
 * Whom of his hunters a leg of the night can have, and what the night has had of them by then (R427; breach/hisHunters.ts says who walks where). All fences are down: they come over from the whole island.
 *
 * In this order: the area's own; the heads of the ranges that have not walked yet, its own ranges' first; whoever has a name in an area the night does not go through; and once those are out, the ones
 * that lost him come again and no new ones: the ranges' that live, then the named that live, though none on the leg right after the one it was on. Whoever lives in an area he has still to come to waits for him
 * there, is met there and nowhere before; whoever is kept behind a moat, or in a pen that held, or comes to its fence as he goes by on the road (R381), is met so and does not walk besides. A tyrannosaur is no
 * hunter of this kind: it is the big one, or in its pen. The dead stay dead.
 *
 * Pure: the island as it was at the cut, and the journey.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { HadHunters, HisHunters, HomeOf, HuntersOf, Journey } from '../../contract/journey.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { PackSpecies, SpeciesId } from '../../contract/park.ts'
import type { Area, Isle } from '../areas/state.ts'
import type { HeartId } from '../data/areas.ts'
import type { FbPen } from '../frontback/park.ts'

export const NONE_YET: HadHunters = { came: [], fell: [] }
/** The number of a leg: the landing 0, the road out of it 1, the next area 2. */
export const legNumber = (j: Pick<Journey, 'seen' | 'leg'>): number => 2 * (j.seen.length - 1) + (j.leg.kind === 'road' ? 1 : 0)

const inPairs = (s: SpeciesId | undefined): s is PackSpecies & SpeciesId => s === 'velociraptor' || s === 'dilophosaurus'
const same = (a: HomeOf, b: HomeOf): boolean => a.area === b.area && a.home === b.home
const so = <T extends HomeOf & { readonly n: number }>(all: readonly T[], h: HomeOf): number => all.find((x) => same(x, h))?.n ?? 0

const named = (a: Area, p: FbPen): HuntersOf => ({ area: a.id, home: p.id, species: p.species as PackSpecies, n: 1, name: p.name, ...(p.coat ? { coat: p.coat } : {}), ...(p.genes ? { genes: p.genes } : {}) })
const hunters = (a: Area): readonly FbPen[] => a.site.pens.filter((p) => inPairs(p.species))

/**
 * `at`: the area he comes into, or null out on a road; `leg` its number. `dear`: of an area the night does not go through, the pen of the one that comes to its fence on the road.
 */
export function hisHunters(isle: Pick<Isle, 'areas'>, areas: readonly HeartId[], had: HadHunters, at: HeartId | null, leg: number, dear: (a: Area) => number | undefined): HisHunters {
  const fell = (h: HomeOf): number => so(had.fell, h)
  const ranges = isle.areas.flatMap((a) => a.ranges.flatMap((r) => {
    if (!inPairs(r.pack?.kind)) return []
    const home = { area: a.id, home: r.id }, lives = Math.max(0, r.pack!.n - fell(home)), fresh = Math.min(lives, Math.max(0, r.pack!.n - so(had.came, home)))
    return [{ ...home, species: r.pack!.kind as PackSpecies, fresh, again: lives - fresh }]
  }))
  const heads = (what: 'fresh' | 'again', of: (a: HeartId) => boolean): readonly HuntersOf[] => ranges.flatMap(({ fresh, again, ...r }) => { const n = what === 'fresh' ? fresh : again; return n > 0 && of(r.area) ? [{ ...r, n }] : [] })
  const lives = isle.areas.flatMap((a) => hunters(a).filter((p) => fell({ area: a.id, home: p.id }) === 0).map((p) => ({ a, p, of: named(a, p) })))
  const met = (h: HomeOf) => had.came.find((c) => same(c, h))
  const over = lives.filter(({ a, p, of }) => !areas.includes(a.id) && p.fence !== 'moat' && dear(a) !== p.id && met(of) === undefined)
  const again = lives.filter(({ a, of }) => a.id !== at && (met(of)?.leg ?? Infinity) < leg - 1).sort((x, y) => met(x.of)!.leg - met(y.of)!.leg)
  const count = (s: PackSpecies): number => ranges.reduce((n, r) => n + (r.species === s ? r.fresh + r.again : 0), 0) + lives.filter(({ of }) => of.species === s).length
  return {
    here: lives.filter(({ a }) => a.id === at).map(({ of }) => of),
    come: [heads('fresh', (a) => a === at), heads('fresh', (a) => a !== at), over.map(({ of }) => of), heads('again', () => true)].filter((g) => g.length > 0),
    back: again.map(({ of }) => of),
    most: count('dilophosaurus') > count('velociraptor') ? 'dilophosaurus' : 'velociraptor',
  }
}

/** What the night has had of them once this leg is behind him, or as it stands. Those a shut pen kept all the while have not walked; who fell, fell. */
export function hadAfter(was: HadHunters, level: Pick<BreachLevel, 'packs' | 'rooms'>, b: Pick<BreachState, 'actors'>, leg: number): HadHunters {
  const kept = new Set(level.rooms?.flatMap((r) => r.hatches.flatMap((h) => (h.keeps?.pack != null && h.hold !== 'feeding' ? [h.keeps.pack] : []))) ?? [])
  let { came, fell } = was
  for (const p of level.packs) {
    if (p.who === undefined) continue
    const own = p.cause.kind === 'fence' || p.cause.kind === 'stun', bodies = b.actors.filter((a) => a.pack === p.id).sort((x, y) => x.id - y.id)
    p.who.forEach((h, i) => {
      if (h === null) return
      const home = { area: h.area, home: h.home }
      if (!(own && i === 0 && kept.has(p.id))) came = [...came.filter((c) => !same(c, home)), { ...home, n: h.name === undefined ? so(came, home) + 1 : 1, leg }]
      if (bodies[i]?.mode === 'dead') fell = [...fell.filter((c) => !same(c, home)), { ...home, n: so(fell, home) + 1 }]
    })
  }
  return { came, fell }
}

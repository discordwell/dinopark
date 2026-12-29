/**
 * What a press gives away for good, and whether it is asked about first (day-4, D147: one click on "Sell" sold all 28 raptors of the open range; 62 guests a day
 * became 6). More than one animal, or a thing worth more than a tenth of the purse, is asked about: by its own button where that has words for it, else in the box
 * beside what was pressed (areasGame.ts doAct, builder/no.ts ask). So no press can give much away and ask nothing, those still to be made among them.
 */
import { HATCHERY, NET, NURSERY, RESORT } from '../../core/data/areas.ts'
import { ownedOf } from '../../core/areas/bred.ts'
import { HUNTER, PREY, isHunterKind, type HunterKind, type PreyKind } from '../../core/data/island.ts'
import { FB_BUILDING, FB_SPECIES } from '../../core/data/frontBack.ts'
import { animalPriceM, tryAct, type AreaAct } from '../../core/areas/acts.ts'
import { livingBy, namelessIn } from '../../core/areas/roamers.ts'
import { houseName } from '../../core/areas/resortNames.ts'
import { areaOf, type Head, type Isle, type Range } from '../../core/areas/state.ts'
import { LENT_M } from '../../core/areas/site.ts'
import { ANIMAL_PLURAL } from './areasWords.ts'
import { isMuch } from '../running/twice.ts'
import { money } from '../builder/panels.ts'

/** `animals` that go for good, what all of it is worth as it is bought, $M, and what is said of it. */
export interface Gives { readonly animals: number; readonly worthM: number; readonly what: string; /** He drew it himself: it is asked about whatever it is worth. */ readonly his?: true }
const eggM = (kind: PreyKind | HunterKind): number => (isHunterKind(kind) ? HUNTER[kind] : PREY[kind]).eggM
const plural = (kind: string): string => ANIMAL_PLURAL[kind] ?? kind
const herds = (all: readonly ({ readonly kind: PreyKind | HunterKind; readonly n: number } | null | undefined)[]): Gives | null => {
  const some = all.filter((h) => h != null).filter((h) => h.n > 0)
  return some.length ? { animals: some.reduce((n, h) => n + h.n, 0), worthM: some.reduce((m, h) => m + h.n * eggM(h.kind), 0), what: some.map((h) => `${h.n} ${plural(h.kind)}`).join(' and ') } : null
}

/** What an act gives away for good; null for one that gives nothing. */
export function givesAway(isle: Isle, a: AreaAct): Gives | null {
  const area = 'area' in a ? areaOf(isle, a.area as never) : undefined, his = (who: number | undefined): { readonly his?: true } => (isle.bred.got.some((g) => g.who === who) ? { his: true } : {})
  // Whoever has a name on a range is not sold with the rest, nor when it is taken down (R425).
  const rest = (g: Range | undefined, what: 'prey' | 'pack', most = Infinity): Head<PreyKind | HunterKind> | null => { const h = g?.[what]; return h ? { kind: h.kind, n: Math.min(most, namelessIn(g, what)) } : null }
  switch (a.do) {
    case 'site': {
      if (a.action.type !== 'sell' || !area) return null
      const { id } = a.action, { site } = area, p = site.pens.find((x) => x.id === id), b = site.buildings.find((x) => x.id === id), ride = [...(site.lines ?? []), ...(site.coasters ?? [])].find((x) => x.id === id)
      return p ? { animals: 1, worthM: FB_SPECIES[p.species].priceM, what: p.name, ...his(p.who) } : b ? { animals: 0, worthM: FB_BUILDING[b.kind].priceM, what: b.kind === 'station' ? 'the security station' : 'it' } : ride ? { animals: 0, worthM: ride.costM, what: ride.name } : null
    }
    case 'clear': return herds([rest(area?.ranges.find((x) => x.id === a.range), a.what, a.n)])
    case 'openUp': { const g = area?.ranges.find((x) => x.id === a.range); return herds([rest(g, 'prey'), rest(g, 'pack')]) }
    case 'sellCrate': { const c = isle.crates.find((x) => x.key === a.crate); return c ? { animals: 1, worthM: animalPriceM(isle, c.species), what: c.name, ...his(c.who) } : null }
    case 'young': { const y = a.to === 'sell' ? area?.brood?.young.find((x) => x.key === a.key) : undefined; return y ? { animals: 1, worthM: animalPriceM(isle, y.species), what: y.name, ...his(y.who) } : null }
    case 'sellFlyer': { const f = area?.sky?.flyers.find((x) => x.id === a.flyer); return f ? { animals: 1, worthM: NET.flyerM, what: f.name } : null }
    case 'send': { const from = JSON.stringify(a.from), who = ownedOf(isle, HATCHERY.growDays).find((o) => JSON.stringify(o.at) === from); return who ? { animals: 1, worthM: animalPriceM(isle, who.species), what: who.name } : null }
    case 'sellLoose': { const who = area && livingBy(area, a.id); return who ? { animals: 1, worthM: animalPriceM(isle, who.species), what: who.name, ...his(who.who) } : null }
    case 'pullDown': {
      if (!area) return null
      const hotel = area.resorts.find((x) => x.id === a.resort)
      if (hotel) return { animals: 0, worthM: RESORT.priceM, what: houseName(hotel) }
      if (area.nursery?.id === a.resort) return { animals: 0, worthM: NURSERY.priceM, what: 'the nursery' }
      return area.sky?.lookouts.some((x) => x.id === a.resort) ? { animals: 0, worthM: NET.lookoutM, what: 'the lookout' } : null
    }
    default: return null
  }
}
/** Whether that is much: it is asked about before it goes. */
export const isMuchGiven = (g: Gives | null, cashM: number): g is Gives => g !== null && (g.animals > 1 || g.his === true || isMuch(g.worthM, cashM))
/** What the box beside the button asks. */
export function givesAsks(isle: Isle, a: AreaAct, g: Gives): string {
  const out = tryAct({ ...isle, cashM: LENT_M }, a), back = out.ok ? -out.priceM : 0
  return `${a.do === 'pullDown' ? 'Sell' : a.do === 'send' ? 'Sell' : 'Sell'} ${g.what}${back > 0.05 ? ` for ${money(back)}` : ''}? Click again.`
}
/** Several at one press: the young nobody has a use for. */
export const GIVES_YOUNG = (n: number, m: number): string => `Sell ${n} babies for ${money(m)}? Click again.`

/**
 * The grown ones nobody has a use for (R393). "Every grown one beyond the loved ones was half a chore: a yard in reach, a crate, a fence, colours, a rack, a tree" (day-5). Once he has
 * told the head nurse what he looks for, and to do so (LooksFor.homes), she finds them a home, a day after they are grown, for what a buyer pays; and now and then word comes from there, of one of them or
 * of an egg that went to another park. None goes that he has made his own (dear.ts), that has anything of the animal he drew or of what he looks for, that an order on the board wants,
 * or that is one of a breed of his. Functions of the island alone.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { HATCHERY, HOMES } from '../data/areas.ts'
import { breedOf, kinOf } from './bred.ts'
import { isHis } from './dear.ts'
import { towards } from './goal.ts'
import { isHunter, youngPriceM } from './hatchery.ts'
import { reasonFor } from './looksFor.ts'
import { mayGo } from './orders.ts'
import { withArea, type Area, type Happened, type Isle, type Young } from './state.ts'

/** One that has gone, or an egg (`name` null), and which of the homes for its sort it went to; `day`: isle.day. */
export interface Home { readonly name: string | null; readonly species: SpeciesId; readonly to: number; readonly day: number }

/** The young of an area that are grown and that nobody has a use for, by their keys: these he sells with one click, and she finds a home for. */
export function spareIn(isle: Isle, area: Area): readonly Young[] {
  const young = (area.brood?.young ?? []).filter((y) => y.days >= HATCHERY.growDays)
  if (!young.length) return []
  const { bred } = isle, wanted = new Set(bred.orders.flatMap((o) => mayGo(isle, o).flatMap(({ who }) => (who.at.kind === 'young' && who.at.area === area.id ? [who.at.key] : []))))
  return young.filter((y) => !wanted.has(y.key) && !isHis(isle, { ...y, coat: y.coat, at: { kind: 'young', area: area.id, key: y.key, grown: true } }) && !towards(bred.want, y.species, y.genes)?.has && !breedOf(bred, y.species, y.genes))
}
const looksForIt = (isle: Isle, y: Young): boolean => reasonFor(isle, { species: y.species, eggs: [{ genes: y.genes }], of: [...(kinOf(isle.bred, y.who)?.of ?? [0, 0])] as [number, number] }, 0) !== null
/** How many homes there are for its sort: not every one of them would have a raptor. */
export const homesFor = (species: SpeciesId): number => HOMES[isHunter(species) ? 'hunters' : 'others']

/** A step of the broods: whoever has been grown long enough goes, and at most one word comes. `eggs`: those that went to other parks at this step, by their kind. */
export function homesFound(isle: Isle, eggs: readonly SpeciesId[]): { readonly isle: Isle; readonly happened: readonly Happened[]; readonly paidM: number } {
  const { looks } = isle.bred
  if (!looks) return { isle, happened: [], paidM: 0 }
  let next = isle, paidM = 0
  const happened: Happened[] = [], went: Home[] = [], was = isle.bred.homes ?? { sent: [], n: 0, word: isle.day }
  let n = was.n
  if (looks.homes) for (const a of isle.areas) for (const y of spareIn(isle, a)) {
    if (y.days < HATCHERY.growDays + HOMES.afterDays || looksForIt(isle, y)) continue
    const area = next.areas.find((x) => x.id === a.id)!, brood = area.brood!, m = youngPriceM(brood, y.species, y.genes), to = (isle.seed + n++) % homesFor(y.species)
    next = withArea(next, { ...area, brood: { ...brood, young: brood.young.filter((q) => q.key !== y.key), sold: [...brood.sold, { species: y.species, days: 0 }] } })
    paidM += m
    went.push({ name: y.name, species: y.species, to, day: isle.day })
    happened.push({ kind: 'home', area: a.id, name: y.name, species: y.species, to, paidM: m })
  }
  // Of the eggs one at a time is remembered.
  if (eggs[0] && !was.sent.some((h) => h.name === null)) went.push({ name: null, species: eggs[0], to: (isle.seed + n++) % HOMES.eggs, day: isle.day })
  let sent = [...was.sent, ...went], word = was.word
  const due = isle.day - word >= HOMES.wordDays ? sent.find((h) => isle.day - h.day >= HOMES.restDays) : undefined
  if (due) { happened.push({ kind: 'word', name: due.name, species: due.species, to: due.to }); sent = sent.filter((h) => h !== due); word = isle.day }
  if (!due && !went.length) return { isle: next, happened, paidM }
  return { isle: { ...next, bred: { ...next.bred, homes: { sent: sent.slice(-HOMES.kept), n, word } } }, happened, paidM }
}

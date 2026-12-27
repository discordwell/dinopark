/**
 * The young of those who have a name on a range (R425; day-7, 2026-12-27, of two new gallimimus beside Basil and Tumble: "has Basil a child?"). A herd breeds as it ever did
 * (range.ts herdNight), and any two of it may be the parents of any of its young. Of a night's births one at the most is told apart: the first that has somebody with a name for its
 * mother or its father. It is born with what the two give it, and is one of the herd like any other till he gives it a name; then it is somebody, among the kin, on the range where
 * it was born. All functions of the island alone.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { LOTS } from '../data/areas.ts'
import { bornCoat, childOf, givesOf, type Genes } from '../data/genes.ts'
import type { Rng } from '../rng.ts'
import { enrolled } from './bred.ts'
import { herdLook } from './range.ts'
import { CALVES, looseWho, namelessIn } from './roamers.ts'
import { withArea, type Area, type Calf, type Isle, type Range, type Roamer } from './state.ts'

/** A young one without a name, by those of its parents who run there still: whoever looks after the first of them may say so (D373). */
export interface Unnamed { readonly area: Area; readonly range: Range; readonly of: readonly Roamer[] }
/** Those born this night or the one before, the longest waiting first: an older one waits on the card, and nobody comes back to it, however often the game is opened. */
export const unnamedIn = (isle: Pick<Isle, 'areas' | 'day'>): readonly Unnamed[] => isle.areas.flatMap((area) => area.ranges.flatMap((range) => (range.young ?? []).flatMap((c) => {
  const of = c.born >= isle.day ? c.of.flatMap((w) => looseWho(isle, w)?.who ?? []) : []
  return of.length ? [{ area, range, of, born: c.born }] : []
}))).sort((a, b) => a.born - b.born)

/** What one of the parents gives it: one of the herd, what the herd wears. */
const gives = (r: Range, who: Roamer | null): Genes => (who ? givesOf(who) : herdLook(r.founders) ?? {})
const calfOf = (r: Range, species: SpeciesId, [a, b]: readonly [Roamer | null, Roamer | null], key: number, day: number, rng: Rng): Calf =>
  ({ key, species, of: [a?.who ?? 0, b?.who ?? 0], genes: childOf(gives(r, a), gives(r, b), rng), born: day })
const hisIn = (r: Range, what: 'prey' | 'pack'): readonly Roamer[] => (r.named ?? []).filter((n) => n.species === r[what]?.kind)

/** Of so many born on a range tonight the one that is told apart, or null. `r`: the range before the night. */
export function bornTo(r: Range, what: 'prey' | 'pack', born: number, key: number, day: number, rng: Rng): Calf | null {
  const h = r[what], his = hisIn(r, what)
  if (!h || !his.length || h.n < 2) return null
  for (let i = 0; i < born; i++) {
    const a = rng.int(h.n), other = rng.int(h.n - 1), b = other < a ? other : other + 1
    if (Math.min(a, b) < his.length) return calfOf(r, h.kind, [his[a] ?? null, his[b] ?? null], key, day, rng)
  }
  return null
}
/**
 * Of a range from before they were told apart: heads without a name that nobody can have bought, for they are fewer than are sold at once, were born there, and to those the herd
 * takes after (keep/namedKeep.ts).
 */
export function bornSince(r: Range, what: 'prey' | 'pack', key: number, day: number, rng: Rng): readonly Calf[] {
  const h = r[what], his = hisIn(r, what), n = namelessIn(r, what), lot = h && LOTS.find((l) => l.kind === h.kind)
  if (!h || his.length < 2 || !lot || n >= lot.heads) return []
  const same = (g: Genes | undefined): string => JSON.stringify(g ?? {}), led = what === 'prey' ? [...new Set((r.founders ?? []).flatMap((g) => his.find((x) => same(x.genes) === same(g)) ?? []))] : [], of = led.length === 2 ? led : his.slice(-2)
  return Array.from({ length: Math.min(n, CALVES) }, (_, i) => calfOf(r, h.kind, [of[0]!, of[1]!], key + i, day, rng))
}
/** One of them given a name. */
export function christened(isle: Isle, area: Area, range: number, key: number, name: string): Isle | null {
  const r = area.ranges.find((x) => x.id === range), c = r?.young?.find((y) => y.key === key)
  if (!r || !c) return null
  const { bred, who } = enrolled(isle.bred, { name, species: c.species, genes: c.genes, of: c.of, born: c.born }), coat = bornCoat(c.genes)
  const it: Roamer = { id: c.key, species: c.species, name, ...(coat ? { coat } : {}), genes: c.genes, who, care: { named: 1, painted: 0, moved: 0, looked: 0, tower: 0 } }
  const now: Range = { ...r, named: [...(r.named ?? []), it], young: r.young!.filter((y) => y !== c) }
  return { ...withArea(isle, { ...area, ranges: area.ranges.map((x) => (x === r ? now : x)) }), bred }
}

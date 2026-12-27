/**
 * Who is who on the island (R290): every animal's number among its kin, whose it is, and which one is for sale next. All
 * functions of the island alone.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { BREED, MARKET, type HeartId } from '../data/areas.ts'
import type { Asked } from '../data/breeding.ts'
import { MEETS } from '../data/breeding.ts'
import { bornWith, copiesOf, shown, withCopies, type Copy, type Genes, type Trait } from '../data/genes.ts'
import { looseIn } from './roamers.ts'
import type { Bred, Breed, Clutch, Isle, Kin } from './state.ts'

export const NO_BRED: Bred = { met: [], clutches: 0, want: null, got: [], kin: [], orders: [], filled: 0, lastOrder: 0, jars: [], breeds: [], asked: null, bought: {} }

/** The animal of a kind that is for sale now: somebody already, with what it was born with. Another stands in its place every other day, or once it is bought; one the dealer was asked for waits. */
export function forSale(isle: Pick<Isle, 'seed' | 'day' | 'bred'>, species: SpeciesId): Genes {
  const { asked, bought } = isle.bred, there = asked?.species === species && isle.day >= asked.on
  const g = bornWith(isle.seed, `sale:${bought[species] ?? 0}:${there ? 'asked' : Math.floor(isle.day / MARKET.days)}`, species, true)
  if (!there || copiesOf(g, asked.what[0]).includes(asked.what[1])) return g
  return withCopies(g, asked.what[0], asked.what[0] === 'coat' ? [copiesOf(g, 'coat')[0], asked.what[1]] : [asked.what[1], null])
}

/** Nights more that the one of a kind stands there after this one: 0 where another has its place in the morning; null for one the dealer was asked for, who waits. */
export function staysFor(isle: Pick<Isle, 'day' | 'bred'>, species: SpeciesId): number | null {
  const { asked } = isle.bred, his = asked?.species === species ? asked.on - isle.day : null
  return his !== null && his <= 0 ? null : his === 1 ? 0 : MARKET.days - 1 - (isle.day % MARKET.days)
}

/** What an animal shows all over, but for its colours: what people remember one of its kind by. */
export const showsWhole = (g: Genes): readonly { readonly trait: Trait; readonly copy: Copy }[] => MEETS.filter((t) => t !== 'coat').flatMap((trait) => shown(g, trait).flatMap((s) => (s.n === 2 ? [{ trait, copy: s.copy }] : [])))
/** The eggs of a new clutch that show something all over which no other of the kind here ever did, nor any egg before; and all that has been seen, with them (R393). */
export function newsOf(bred: Pick<Bred, 'kin' | 'seen'>, species: SpeciesId, eggs: readonly { readonly genes: Genes }[]): { readonly news: NonNullable<Clutch['news']>; readonly seen: readonly string[] } {
  const key = (s: ReturnType<typeof showsWhole>[number]): string => `${species}:${s.trait}:${s.copy}`, was = bred.seen ?? []
  const seen = new Set([...was, ...bred.kin.filter((k) => k.species === species).flatMap((k) => showsWhole(k.genes).map(key))])
  const news = eggs.flatMap((e, egg) => { const s = showsWhole(e.genes).find((x) => !seen.has(key(x))); return s ? [{ egg, copy: s.copy }] : [] })
  return { news, seen: news.length ? [...new Set([...was, ...news.flatMap((n) => showsWhole(eggs[n.egg]!.genes).map(key))])] : was }
}

/** One more among the kin, and its number: from 1. */
export function enrolled(bred: Bred, k: Omit<Kin, 'who'>): { readonly bred: Bred; readonly who: number } {
  const who = (bred.kin.at(-1)?.who ?? 0) + 1
  return { bred: { ...bred, kin: [...bred.kin, { who, ...k }] }, who }
}
export const kinOf = (bred: Bred, who: number | undefined): Kin | undefined => (who === undefined ? undefined : bred.kin.find((k) => k.who === who))
/** Whether two are of one family: one hatched from the other's egg, or both from the same parent. Nobody calls those two a pair (D290: "Truffle and Elder are a pair", brother and sister). */
export function isFamily(bred: Bred, a: number | undefined, b: number | undefined): boolean {
  const p = kinOf(bred, a), q = kinOf(bred, b)
  return p !== undefined && q !== undefined && p.who !== q.who && ((p.of?.includes(q.who) ?? false) || (q.of?.includes(p.who) ?? false) || (p.of?.some((w) => w > 0 && q.of?.includes(w)) ?? false))
}
/** The same with a name the player gave it. */
export const renamed = (bred: Bred, who: number | undefined, name: string): Bred => (who === undefined ? bred : { ...bred, kin: bred.kin.map((k) => (k.who === who ? { ...k, name } : k)) })
/** How many generations it stands from animals nobody bred: 1 for one of theirs. */
export function generationOf(bred: Bred, who: number): number {
  const k = kinOf(bred, who)
  return k?.of ? 1 + Math.max(generationOf(bred, k.of[0]), generationOf(bred, k.of[1])) : 0
}

/** An animal of the player's, wherever it is. */
export interface Owned {
  readonly species: SpeciesId
  readonly name: string
  readonly who: number | undefined
  readonly genes: Genes
  readonly coat: string | undefined
  readonly at: { readonly kind: 'pen'; readonly area: HeartId; readonly pen: number } | { readonly kind: 'young'; readonly area: HeartId; readonly key: number; readonly grown: boolean } | { readonly kind: 'crate'; readonly key: number }
    /** Loose on a range (R425): `pen` is its number on the site, as a pen's animal has one. */
    | { readonly kind: 'range'; readonly area: HeartId; readonly pen: number }
}
const kept = new WeakMap<Isle['areas'], { readonly crates: Isle['crates']; readonly grow: number; readonly all: readonly Owned[] }>()
/** Every animal of the player's that somebody could breed from, `grow` being the days a young one takes. */
export function ownedOf(isle: Isle, grow: number): readonly Owned[] {
  const was = kept.get(isle.areas)
  if (was && was.crates === isle.crates && was.grow === grow) return was.all
  const all: Owned[] = [
    ...isle.areas.flatMap((a) => [
      ...a.site.pens.map((p): Owned => ({ species: p.species, name: p.name, who: p.who, genes: p.genes ?? {}, coat: p.coat, at: { kind: 'pen', area: a.id, pen: p.id } })),
      ...looseIn(a).map(({ who: l }): Owned => ({ species: l.species, name: l.name, who: l.who, genes: l.genes ?? {}, coat: l.coat, at: { kind: 'range', area: a.id, pen: l.id } })),
      ...(a.brood?.young ?? []).map((y): Owned => ({ species: y.species, name: y.name, who: y.who, genes: y.genes, coat: y.coat, at: { kind: 'young', area: a.id, key: y.key, grown: y.days >= grow } })),
    ]),
    ...isle.crates.map((c): Owned => ({ species: c.species, name: c.name, who: c.who, genes: c.genes ?? {}, coat: c.coat, at: { kind: 'crate', key: c.key } })),
  ]
  kept.set(isle.areas, { crates: isle.crates, grow, all })
  return all
}

/** Whether an animal is one of a breed: of its kind, and it shows all that the breed does. */
export const breedOf = (bred: Pick<Bred, 'breeds'>, species: SpeciesId, genes: Genes): Breed | undefined => bred.breeds.find((b) => b.species === species && b.shows.every(([t, c]) => copiesOf(genes, t).includes(c)))
/**
 * Animals of a kind that share enough to be a breed and have no name for it yet: what they share, and who they are. Of the
 * traits met only, since a name is given to what one sees.
 */
export function breedToName(isle: Isle, grow: number): { readonly species: SpeciesId; readonly shows: readonly Asked[]; readonly who: readonly Owned[] } | null {
  const own = ownedOf(isle, grow), { met } = isle.bred
  const shows = (a: Owned): readonly Asked[] => met.flatMap((t) => shown(a.genes, t).map((s): Asked => [t, s.copy]))
  for (const species of new Set(own.map((a) => a.species))) {
    const all = own.filter((a) => a.species === species && !breedOf(isle.bred, species, a.genes)).map((a) => ({ a, shows: shows(a) })).filter((x) => x.shows.length >= BREED.traits)
    for (const x of all) for (const y of all) {
      if (x === y) continue
      const both = x.shows.filter((w) => y.shows.some((v) => v[0] === w[0] && v[1] === w[1]))
      if (both.length < BREED.traits) continue
      const who = all.filter((z) => both.every((w) => z.shows.some((v) => v[0] === w[0] && v[1] === w[1]))).map((z) => z.a)
      if (who.length >= BREED.animals) return { species, shows: both, who }
    }
  }
  return null
}

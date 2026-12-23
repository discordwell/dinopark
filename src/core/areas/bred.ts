/**
 * Who is who on the island (R290): every animal's number among its kin, whose it is, and which one is for sale next. All
 * functions of the island alone.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { MARKET, type HeartId } from '../data/areas.ts'
import { bornWith, type Genes, type Trait } from '../data/genes.ts'
import type { Bred, Isle, Kin } from './state.ts'

export const NO_BRED: Bred = { met: [], clutches: 0, want: null, got: [], kin: [], bought: {} }

/** The animal of a kind that is for sale now: somebody already, with what it was born with. Another stands in its place every other day, or once it is bought. */
export const forSale = (isle: Pick<Isle, 'seed' | 'day' | 'bred'>, species: SpeciesId): Genes =>
  bornWith(isle.seed, `sale:${isle.bred.bought[species] ?? 0}:${Math.floor(isle.day / MARKET.days)}`, species, true)

/** One more among the kin, and its number: from 1. */
export function enrolled(bred: Bred, k: Omit<Kin, 'who'>): { readonly bred: Bred; readonly who: number } {
  const who = (bred.kin.at(-1)?.who ?? 0) + 1
  return { bred: { ...bred, kin: [...bred.kin, { who, ...k }] }, who }
}
export const kinOf = (bred: Bred, who: number | undefined): Kin | undefined => (who === undefined ? undefined : bred.kin.find((k) => k.who === who))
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
}
const kept = new WeakMap<Isle['areas'], { readonly crates: Isle['crates']; readonly grow: number; readonly all: readonly Owned[] }>()
/** Every animal of the player's that somebody could breed from, `grow` being the days a young one takes. */
export function ownedOf(isle: Isle, grow: number): readonly Owned[] {
  const was = kept.get(isle.areas)
  if (was && was.crates === isle.crates && was.grow === grow) return was.all
  const all: Owned[] = [
    ...isle.areas.flatMap((a) => [
      ...a.site.pens.map((p): Owned => ({ species: p.species, name: p.name, who: p.who, genes: p.genes ?? {}, coat: p.coat, at: { kind: 'pen', area: a.id, pen: p.id } })),
      ...(a.brood?.young ?? []).map((y): Owned => ({ species: y.species, name: y.name, who: y.who, genes: y.genes, coat: y.coat, at: { kind: 'young', area: a.id, key: y.key, grown: y.days >= grow } })),
    ]),
    ...isle.crates.map((c): Owned => ({ species: c.species, name: c.name, who: c.who, genes: c.genes ?? {}, coat: c.coat, at: { kind: 'crate', key: c.key } })),
  ]
  kept.set(isle.areas, { crates: isle.crates, grow, all })
  return all
}

export const hasMet = (bred: Bred, t: Trait): boolean => bred.met.includes(t)

/**
 * The laboratory, in the hatchery's hall (R293). Breeding shuffles what the parents have; this chooses, and adds what neither
 * has. Its drawer fills by itself: a young one raised here that shows a trait fully leaves a sample of it for good. It is
 * paid in money and days, and never in a dead egg; now and then an egg has one more thing in it than was ordered.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { LAB, MEETS } from '../data/areas.ts'
import type { Asked } from '../data/breeding.ts'
import { FB_SPECIES } from '../data/frontBack.ts'
import { TRAITS, copiesOf, ofItsKind, shown, withCopies, type Copy, type Genes, type Trait } from '../data/genes.ts'
import { createRng } from '../rng.ts'
import { firstOf, type Bred, type Clutch, type Egg, type Happened, type Isle, type Jar } from './state.ts'

/** The laboratory is the hatchery's: it works for a clutch anywhere on the island. */
export const hasLab = (isle: Isle): boolean => firstOf(isle, 'hatchery') !== undefined
/** Whether the drawer has a sample. Any colour the brush has, it has from the first: that much the zoo's tins taught us. */
export const hasJar = (bred: Pick<Bred, 'jars'>, [t, copy]: Asked): boolean => t === 'coat' || bred.jars.some((j) => j.trait === t && j.copy === copy)
/** A copy of another kind's costs more to write than one of its own. */
export const isBorrowed = (species: SpeciesId, [t, copy]: Asked): boolean => !ofItsKind(species, t).includes(copy)
export const writeM = (species: SpeciesId, w: Asked): number => (isBorrowed(species, w) ? LAB.borrowM : LAB.writeM)
export const twinM = (species: SpeciesId): number => Math.round(FB_SPECIES[species].priceM * LAB.twinShare)

/** What a grown one leaves in the drawer: of each trait it shows fully, one the drawer has not. */
export function samples(bred: Bred, genes: Genes, of: string): readonly Jar[] {
  return TRAITS.flatMap((trait) => shown(genes, trait).flatMap(({ copy, n }) => (n === 2 && !hasJar(bred, [trait, copy]) ? [{ trait, copy, of }] : [])))
}
export function withJars(bred: Bred, jars: readonly Jar[], happened: Happened[]): Bred {
  for (const jar of jars) happened.push({ kind: 'jar', jar })
  return jars.length ? { ...bred, jars: [...bred.jars, ...jars] } : bred
}

/** One copy put into an egg: in the place of a usual one, else of one that is not it. As it was where it has two of it already. */
export function written(g: Genes, [t, copy]: Asked): Genes {
  const [p, q] = copiesOf(g, t)
  if (p === copy && q === copy) return g
  // A coat is written on the back first, where a carrier shows it.
  if (t === 'coat') return withCopies(g, t, q === copy ? [copy, q] : [p, copy])
  return withCopies(g, t, p === copy ? [p, copy] : q === copy ? [copy, q] : p === null ? [copy, q] : q === null ? [p, copy] : [copy, q])
}
/** The egg as the laboratory leaves it: what was ordered, and now and then one thing more, of its own kind, where it had none. */
export function writeEgg(seed: number, c: Clutch, egg: Egg, w: Asked): Egg {
  const rng = createRng(seed).fork(`write:${c.key}:${c.eggs.indexOf(egg)}:${w[1]}`), genes = written(egg.genes, w)
  if (rng.next() >= LAB.extra) return { genes, wrote: w[0] }
  const free = MEETS.filter((t) => t !== w[0] && shown(genes, t).length === 0 && ofItsKind(c.species, t).length > 0), t = free[rng.int(Math.max(1, free.length))]
  if (!t) return { genes, wrote: w[0] }
  const of = ofItsKind(c.species, t)
  return { genes: written(genes, [t, of[rng.int(of.length)]!]), wrote: w[0], extra: t }
}
/** An egg of a clutch whose parents were nudged: the trait takes the named copy from each parent that has it. */
export function nudged(egg: Genes, a: Genes, b: Genes, [t, copy]: Asked): Genes {
  const has = (g: Genes): boolean => copiesOf(g, t).includes(copy), n = Number(has(a)) + Number(has(b))
  const [p, q] = copiesOf(egg, t)
  return n === 0 ? egg : withCopies(egg, t, n === 2 ? [copy, copy] : p === copy || q === copy ? [p, q] : p === null ? [copy, q] : [p, copy])
}
/** Copies either of a pair could be nudged to give: those one of them carries and has not twice, or the other lacks. */
export const mayNudge = (a: Genes, b: Genes, met: readonly Trait[]): readonly Asked[] =>
  met.flatMap((t) => [...new Set([...copiesOf(a, t), ...copiesOf(b, t)])].flatMap((c): Asked[] => (c === null || [...copiesOf(a, t), ...copiesOf(b, t)].every((x) => x === c) ? [] : [[t, c as Copy]])))

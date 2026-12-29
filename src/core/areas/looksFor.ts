/**
 * What he has told the head nurse he looks for (R393). The eggs of every other morning had become a duty for three players of three ("I click without looking, which I had sworn I
 * would not. A bit ashamed", day-4). Told once, she calls him only for a clutch with something of it in an egg, or with one nobody has seen the like of; what has nothing of it lies
 * on its lamp to be looked at and goes to other parks when it is due, so that who is in the yard is somebody he wanted. Till he tells her something every clutch is his to choose
 * from, as it was. Functions of the island alone.
 */
import { HATCHERY, type HeartId } from '../data/areas.ts'
import { shown, type Copy, type CopyOf } from '../data/genes.ts'
import { ownedOf, showsWhole } from './bred.ts'
import { towards } from './goal.ts'
import { fills, mayGo } from './orders.ts'
import type { Clutch, Isle, Order } from './state.ts'

type Coat = CopyOf<'coat'>

export interface LooksFor {
  /** The animal he has drawn, and whatever comes nearer to it than anybody here. */
  readonly drawn: boolean
  /** What somebody on the board has written for, shown better than by anybody here. */
  readonly letters: boolean
  readonly coats: readonly Coat[]
  /** Small, or big, all over. */
  readonly sizes: readonly ('small' | 'big')[]
  /** Pairs all of whose clutches he wants to see: the two, by their numbers among the kin, the lower first. */
  readonly pairs: readonly (readonly [number, number])[]
  /**
   * She finds homes for the grown ones nobody has a use for (homes.ts). Absent: they stay in the yard. It was the other way round, and "Find them good homes" was chosen by itself as soon
   * as he asked her for less: it would have sent two of day-6's own away, and one of day-3b's went (D322). So in a game from before, where nobody can know who chose it, they stay.
   */
  readonly homes?: true
}
/** None for now: only what nobody has seen before. */
export const NOTHING: LooksFor = { drawn: false, letters: false, coats: [], sizes: [], pairs: [] }

/** Why an egg is one he would want to see. */
export type Reason =
  | { readonly kind: 'drawn'; /** It has all of it. */ readonly it: boolean }
  | { readonly kind: 'letter'; readonly order: Order }
  | { readonly kind: 'coat'; readonly coat: Coat }
  | { readonly kind: 'size'; readonly size: 'small' | 'big' }
  | { readonly kind: 'pair' }
  | { readonly kind: 'new'; readonly copy: Copy }

/** Two parents, the lower number first. */
export const coupleOf = (a: number, b: number): readonly [number, number] => (a < b ? [a, b] : [b, a])

/** The most that anybody of the kind here, or an egg he has kept, has of the animal he drew. */
function nearestHere(isle: Isle): number {
  const { want } = isle.bred, eggs = isle.areas.flatMap((a) => (a.brood?.clutches ?? []).flatMap((c) => c.kept.map((i) => ({ species: c.species, genes: c.eggs[i]!.genes }))))
  return Math.max(0, ...[...ownedOf(isle, HATCHERY.growDays), ...eggs].map((o) => towards(want, o.species, o.genes)?.has ?? 0))
}

/** Why he would want to see this egg; null where he has told her nothing, or nothing it has. */
export function reasonFor(isle: Isle, c: Pick<Clutch, 'species' | 'eggs' | 'of' | 'news'>, i: number): Reason | null {
  const { bred } = isle, { looks, want } = bred, e = c.eggs[i]
  if (!looks || !e) return null
  const near = looks.drawn ? towards(want, c.species, e.genes) : null
  if (near && (near.it || near.has > nearestHere(isle))) return { kind: 'drawn', it: near.it }
  if (looks.letters) for (const order of bred.orders) {
    const share = fills(order, { species: c.species, genes: e.genes })
    if ((share === 1 || (share > 0 && order.wants.length > 1)) && share > (mayGo(isle, order)[0]?.share ?? 0)) return { kind: 'letter', order }
  }
  const coat = looks.coats.find((x) => shown(e.genes, 'coat').some((s) => s.copy === x))
  if (coat) return { kind: 'coat', coat }
  const size = looks.sizes.find((x) => shown(e.genes, 'size').some((s) => s.copy === x && s.n === 2))
  if (size) return { kind: 'size', size }
  const [a, b] = coupleOf(...c.of)
  if (looks.pairs.some(([p, q]) => p === a && q === b)) return { kind: 'pair' }
  const copy = c.news?.find((n) => n.egg === i)?.copy
  return copy ? { kind: 'new', copy } : null
}
/** The first egg of a clutch he would want to see, and why. */
export function callOf(isle: Isle, c: Clutch): { readonly egg: number; readonly why: Reason } | null {
  for (let i = 0; i < c.eggs.length; i++) { const why = reasonFor(isle, c, i); if (why) return { egg: i, why } }
  return null
}
/** Whether he is called to a clutch: to every one while he has told her nothing. */
export const calls = (isle: Isle, c: Clutch): boolean => !c.settled && (!isle.bred.looks || callOf(isle, c) !== null)
/** Whether there is something for him to choose in it: until he has, or the nurse for him, its eggs wait (EGGS.waits), and the page says where. */
export const toChoose = (isle: Isle, c: Clutch): boolean => c.eggs.length > c.keep && calls(isle, c)
/** Every clutch that waits for him, the one that has lain longest first. */
export const eggsWaiting = (isle: Isle): readonly { readonly area: HeartId; readonly clutch: Clutch }[] =>
  isle.areas.flatMap((a) => (a.brood?.clutches ?? []).filter((c) => toChoose(isle, c)).map((clutch) => ({ area: a.id, clutch }))).sort((a, b) => b.clutch.days - a.clutch.days)

/**
 * Whether an egg nobody has chosen is raised all the same: what he looks for; what has anything of the animal he drew, for a step to it need not be the nearest one; and what the
 * laboratory was paid to write in.
 */
export const raisedFor = (isle: Isle, c: Pick<Clutch, 'species' | 'eggs' | 'of' | 'news'>, i: number): boolean =>
  !isle.bred.looks || c.eggs[i]!.wrote !== undefined || (towards(isle.bred.want, c.species, c.eggs[i]!.genes)?.has ?? 0) > 0 || reasonFor(isle, c, i) !== null

/**
 * The animal he wants (R292): how near anybody is to it, and the next step toward it. Pure functions of the island. The step
 * is the shortest way there from the animals he has: the pair whose eggs are the likeliest to be it; or, where that is a long
 * wait, the pair that first gives a better parent, and whom that one should go to; or what nobody here carries, and where it is
 * to be had. It is worked out over what an animal was born with alone, as a person would with a pencil.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { CLUTCH, HATCHERY, LAB, type HeartId } from '../data/areas.ts'
import { FB_SPECIES } from '../data/frontBack.ts'
import type { Asked } from '../data/breeding.ts'
import { TRAITS, chances, childOf, copiesOf, eggsMay, givesOf, lacks, lacksOf, ofItsKind, shareMet, type Copy, type Genes, type Pair, type Trait } from '../data/genes.ts'
import { powDyadic } from '../geom/exactMath.ts'
import { createRng } from '../rng.ts'
import { forSale, ownedOf, type Owned } from './bred.ts'
import { roomLacks } from './hatchery.ts'
import { hasJar, hasLab, mayNudge, nudged, written } from './laboratory.ts'
import type { Clutch, Isle, Want } from './state.ts'

const named = (want: Genes): Trait[] => TRAITS.filter((t) => want[t] !== undefined)

/** Copies of what is wanted that an animal carries, of how many there are to carry. */
export function carries(want: Genes, have: Genes): { readonly has: number; readonly of: number } {
  let has = 0, of = 0
  for (const t of named(want)) {
    const left = [...copiesOf(have, t)]
    for (const c of copiesOf(want, t)) {
      if (c === null) continue
      of++
      const i = left.indexOf(c)
      if (i >= 0) { has++; left.splice(i, 1) }
    }
  }
  return { has, of }
}
/** The same for an animal, an egg or one for sale, of the kind that is wanted; null for another kind, or with nothing wanted. */
export const towards = (want: Want | null, species: SpeciesId, genes: Genes): { readonly has: number; readonly of: number; readonly it: boolean } | null =>
  (!want || want.species !== species ? null : { ...carries(want.genes, genes), it: lacksOf(want.genes, genes) === 0 })
/** Of these eggs the one that a sample brings nearest to the animal he has drawn: of its kind, nearer with it than without, and none that has had one; null where none is. */
export function eggFor<E extends { readonly clutch: Clutch; readonly egg: number }>(want: Want, sample: Asked, eggs: readonly E[]): E | null {
  let best: { readonly e: E; readonly has: number } | null = null
  for (const e of eggs) {
    const egg = e.clutch.eggs[e.egg]
    if (!egg || egg.wrote || e.clutch.species !== want.species) continue
    const { has } = carries(want.genes, written(egg.genes, sample))
    if (has > carries(want.genes, egg.genes).has && (!best || has > best.has)) best = { e, has }
  }
  return best?.e ?? null
}

/**
 * A copy nobody of the kind here has, and where one is to be had: the one for sale has it; the dealer has sent for one; the
 * laboratory has a sample; it is of this kind by nature, and the dealer can be asked; or it is another kind's, and wants a sample first.
 */
export interface Missing { readonly trait: Trait; readonly copy: Copy; readonly from: 'sale' | 'sent' | 'jar' | 'kind' | 'other'; /** For 'other': whose sample it would be. */ readonly donor: Donor | null }
/** A kind that has by nature what he wants on another: those of it here that carry it, and where one more is to be had. A young one of theirs that shows it all over leaves the laboratory its sample. */
export interface Donor { readonly species: SpeciesId; readonly have: readonly Pick<Owned, 'name' | 'at'>[]; readonly from: 'sale' | 'sent' | 'kind' }
const KINDS = Object.keys(FB_SPECIES) as SpeciesId[]
/** Of the kinds that have it by nature the one he has most carriers of, then most animals. */
function donorOf(isle: Isle, trait: Trait, copy: Copy): Donor | null {
  const own = ownedOf(isle, HATCHERY.growDays), asked = isle.bred.asked
  const rows = KINDS.filter((s) => ofItsKind(s, trait).includes(copy)).map((species) => {
    const of = own.filter((o) => o.species === species)
    return { species, n: of.length, have: of.filter((o) => copiesOf(givesOf(o), trait).includes(copy)), from: copiesOf(forSale(isle, species), trait).includes(copy) ? 'sale' as const : asked?.species === species && asked.what[1] === copy ? 'sent' as const : 'kind' as const }
  }).sort((x, y) => y.have.length - x.have.length || y.n - x.n)
  return rows[0] ? { species: rows[0].species, have: rows[0].have, from: rows[0].from } : null
}
/** Whether one of this kind can ever have it, by breeding or from the laboratory: a belly that glows is no kind's by nature, and comes to the lab from one order alone. What cannot be had is no wish to draw. */
export const canHave = (isle: Pick<Isle, 'bred'>, species: SpeciesId, [trait, copy]: Asked): boolean => ofItsKind(species, trait).includes(copy) || hasJar(isle.bred, [trait, copy]) || KINDS.some((s) => ofItsKind(s, trait).includes(copy))
/** What is nearest to hand first; the laboratory's before the dealer's once the hatchery is ours. */
const EASE = (lab: boolean): readonly Missing['from'][] => (lab ? ['sale', 'sent', 'jar', 'kind', 'other'] : ['sale', 'sent', 'kind', 'jar', 'other'])
/** One the plan counts on: an animal of his, or an egg he has kept, which has no name yet but whose it is; and the days until it can lay. */
export type Planned = Omit<Owned, 'at'> & { /** What it gives its young: its colours as it wears them (`givesOf`). */ readonly gives: Genes; readonly at: Owned['at'] | { readonly kind: 'egg'; readonly area: HeartId; readonly key: number }; readonly wait: number }
export type Step =
  | { readonly kind: 'here'; readonly who: Planned }
  /** Fewer than two of the kind, and no egg of theirs: who there is, and what the two would not have between them either. */
  | { readonly kind: 'two'; readonly have: Planned | null; readonly besides: Missing | null }
  | { readonly kind: 'missing'; readonly what: Missing }
  /** A pair, one egg in `oneIn` being the one; or, with `first`, an egg born with that, which then goes to `then.with`, or, with nobody named there, to another like it. */
  | { readonly kind: 'pair'; readonly a: Planned; readonly b: Planned; readonly oneIn: number; readonly first: Genes | null; readonly then: { readonly with: Planned | null; readonly oneIn: number } | null; /** What nobody here has yet, besides: the pair is for the rest of it. */ readonly besides: Missing | null; /** What the laboratory would see to for the pair's next clutch (R293), and how many eggs it is one of then. */ readonly help: { readonly what: Asked; readonly oneIn: number } | null; /** All of it at once is a long wait: the eggs of theirs that have more of it than anybody here. */ readonly nearer?: { readonly oneIn: number; readonly has: number; readonly of: number } | null }

/** What two parents may give of the traits named, each with its share of the eggs, the likeliest first. */
function outcomes(want: Genes, a: Genes, b: Genes): readonly { readonly genes: Genes; readonly share: number }[] {
  let all: { genes: Genes; share: number }[] = [{ genes: {}, share: 1 }]
  for (const t of named(want)) {
    const four = chances(a, b, t).flatMap(([p, q]): Pair[] => (t === 'coat' ? [[p, q], [q, p]] : [[p, q], [p, q]]))
    const kinds = new Map<string, { pair: Pair; n: number }>()
    for (const c of four) {
      const pair: Pair = t === 'coat' ? c : (c[0] === null || (c[1] !== null && c[1] < c[0]) ? [c[1], c[0]] : c), key = pair.join()
      const k = kinds.get(key)
      if (k) k.n++; else kinds.set(key, { pair, n: 1 })
    }
    all = all.flatMap((o) => [...kinds.values()].map((k) => ({ genes: { ...o.genes, [t]: k.pair }, share: (o.share * k.n) / 8 })))
    // Past a few dozen the rare ones are nobody's plan.
    if (all.length > 60) all = all.sort((x, y) => y.share - x.share).slice(0, 60)
  }
  return all
}

/** What a nudge of the pair's next clutch would do most for this: null where the laboratory is not ours, or it would do little. */
function helped(isle: Isle, goal: Genes, a: Genes, b: Genes): { readonly what: Asked; readonly oneIn: number } | null {
  if (!hasLab(isle)) return null
  const met = (t: Trait, pair: Pair): boolean => lacks(copiesOf(goal, t), pair, t) === 0
  let top: { what: Asked; share: number } | null = null
  for (const what of mayNudge(a, b, isle.bred.met)) {
    const [t] = what
    if (!named(goal).includes(t)) continue
    const rest = shareMet(Object.fromEntries(Object.entries(goal).filter(([k]) => k !== t)) as Genes, a, b)
    const four = chances(a, b, t).flatMap(([p, q]) => (t === 'coat' ? [[p, q], [q, p]] : [[p, q], [p, q]]) as Pair[]).map((pair) => copiesOf(nudged({ [t]: pair } as Genes, a, b, what), t))
    const share = (rest * four.filter((pair) => met(t, pair)).length) / 8
    if (share > (top?.share ?? 0)) top = { what, share }
  }
  return top && top.share > shareMet(goal, a, b) * 1.4 ? { what: top.what, oneIn: Math.round(1 / top.share) } : null
}

/** One that waits a step for a parent is worth it only where that is a good deal shorter. */
const WORTH = 0.8
/** Eggs a pair lays in a day: what a day of waiting for a parent to grow is worth. */
const EGGS_A_DAY = CLUTCH.eggs / HATCHERY.seasonDays
/** The same for a whole generation: from one clutch to the next one's of whoever hatched in it. */
const GENERATION = (HATCHERY.hatchDays + HATCHERY.growDays + HATCHERY.soonDays) * EGGS_A_DAY
function planned(isle: Isle, species: SpeciesId): Planned[] {
  const { growDays } = HATCHERY
  // One that was written in is never sent away (hatchery.ts nurseKeeps), whether he has said yet which he keeps or not: he had paid $2M for a yellow back, and the page of his design wanted yellow still (2026-12-29).
  const lie = isle.areas.flatMap((a) => (a.brood?.clutches ?? []).filter((c) => c.species === species).flatMap((c) => c.eggs.filter((e, i) => c.settled || e.wrote || c.kept.includes(i)).map((e): Planned => (
    { species, name: `${c.parents[0]} and ${c.parents[1]}\u2019s egg`, who: undefined, genes: e.genes, gives: e.genes, coat: undefined, at: { kind: 'egg', area: a.id, key: c.key }, wait: Math.max(0, c.needs - c.days) + growDays }))))
  const grown = (o: Owned): number => (o.at.kind !== 'young' || o.at.grown ? 0 : growDays - (isle.areas.flatMap((a) => a.brood?.young ?? []).find((y) => y.who === o.who)?.days ?? growDays))
  return [...ownedOf(isle, growDays).filter((o) => o.species === species).map((o): Planned => ({ ...o, gives: givesOf(o), wait: grown(o) })), ...lie]
}
/** An egg or a young one that comes nearer to it than anybody grown, by what it is called: the rest of the way goes through it, once it is grown. */
export function hopeOf(isle: Isle, want: Want): string | null {
  const own = planned(isle, want.species), lacks = (o: Planned): number => lacksOf(want.genes, o.gives)
  const least = Math.min(Infinity, ...own.filter((o) => o.wait <= 0).map(lacks)), next = own.filter((o) => o.wait > 0).sort((a, b) => lacks(a) - lacks(b))[0]
  return next && lacks(next) < least ? next.name : null
}
const steps = new WeakMap<readonly Owned[], Map<Want, Step>>()
/** The next step toward what is wanted, from the animals he has. */
export function nextStep(isle: Isle, want: Want): Step {
  const all = ownedOf(isle, HATCHERY.growDays)
  let m = steps.get(all)
  if (!m) steps.set(all, (m = new Map()))
  let s = m.get(want)
  if (!s || s.kind === 'missing') m.set(want, (s = worked(isle, want, planned(isle, want.species))))
  return s
}
/** Where a copy nobody of the kind has is to be had. */
function whence(isle: Isle, species: SpeciesId, trait: Trait, copy: Copy): Missing {
  const { asked } = isle.bred
  const from = copiesOf(forSale(isle, species), trait).includes(copy) ? 'sale' : asked?.species === species && asked.what[1] === copy ? 'sent' : hasJar(isle.bred, [trait, copy]) ? 'jar' : ofItsKind(species, trait).includes(copy) ? 'kind' : 'other'
  return { trait, copy, from, donor: from === 'other' ? donorOf(isle, trait, copy) : null }
}
/** Of each thing he chose who has it to give, the fullest first; or, where nobody of the kind here has, where it is to be had. The recipe spoke of two things of four (2026-12-29). */
export interface HadBy { readonly trait: Trait; readonly copy: Copy; readonly who: readonly Planned[]; readonly missing: Missing | null }
export function hadBy(isle: Isle, { species, genes }: Pick<Want, 'species' | 'genes'>): readonly HadBy[] {
  const own = planned(isle, species)
  return named(genes).flatMap((trait) => [...new Set(copiesOf(genes, trait))].flatMap((copy): HadBy[] => {
    if (copy === null) return []
    const n = (o: Planned): number => copiesOf(o.gives, trait).filter((c) => c === copy).length, who = own.filter((o) => n(o) > 0).sort((a, b) => n(b) - n(a) || a.wait - b.wait)
    return [{ trait, copy, who, missing: who.length ? null : whence(isle, species, trait, copy) }]
  }))
}
function worked(isle: Isle, { species, genes: whole }: Want, own: readonly Planned[]): Step {
  const it = own.find((o) => lacksOf(whole, o.genes) === 0)
  if (it) return { kind: 'here', who: it }
  const ease = EASE(hasLab(isle)), missing = named(whole).flatMap((trait) => copiesOf(whole, trait).flatMap((copy): Missing[] => (copy === null || own.some((o) => copiesOf(o.gives, trait).includes(copy)) ? []
    : [whence(isle, species, trait, copy)])))
    .sort((x, y) => ease.indexOf(x.from) - ease.indexOf(y.from))
  // What one click brings comes first; else the rest of it is bred meanwhile.
  const gap = missing[0] ?? null, want = Object.fromEntries(Object.entries(whole).filter(([t]) => !missing.some((m) => m.trait === t))) as Genes
  // The laboratory adds to an egg, and an egg wants two: of a white triceratops it was said that the lab can make one, to one who had a single brown one; $114.8M later there was none (2027-01-02).
  const two: Step = { kind: 'two', have: own[0] ?? null, besides: gap }, eggs = (): boolean => isle.areas.some((a) => a.brood?.clutches.some((c) => c.species === species))
  if (gap && (gap.from === 'jar' || gap.from === 'other') && own.length < 2 && !eggs()) return two
  if (gap && (gap.from === 'sale' || !named(want).length || own.some((o) => lacksOf(want, o.genes) === 0))) return { kind: 'missing', what: gap }
  if (own.length < 2) return two
  let best: { step: Step; eggs: number } | null = null
  // How far one is from it: the copies it lacks, and more for each thing it has no copy of at all, which no mate like it could give.
  const far = (g: Genes): number => lacksOf(want, g) + 1.5 * named(want).filter((t) => copiesOf(want, t).some((c) => c !== null && !copiesOf(g, t).includes(c))).length
  const least = Math.min(...own.map((o) => far(o.gives)))
  const mates = (g: Genes, not: readonly Planned[]): { with: Planned; share: number } | null => own.filter((o) => !not.includes(o)).map((o) => ({ with: o, share: shareMet(want, g, o.gives) })).reduce<{ with: Planned; share: number } | null>((x, y) => (y.share > (x?.share ?? 0) ? y : x), null)
  // Of two pairs whose eggs are as good the one that stands together where it can breed: another was named, and had to go to a zone with no room for it, while two stood beside each other there (2027-01-02).
  const near = (x: Planned, y: Planned): number => { const a = x.at.kind === 'pen' && y.at.kind === 'pen' && x.at.area === y.at.area ? isle.areas.find((z) => z.id === (x.at as { area: HeartId }).area) : undefined; return a?.brood && roomLacks(a, species) === null ? 0 : 0.001 }
  const offer = (step: Step, eggs: number): void => { if (!best || eggs < best.eggs - 1e-9) best = { step, eggs } }
  own.forEach((a, i) => own.slice(i + 1).forEach((b) => {
    const late = Math.max(a.wait, b.wait) * EGGS_A_DAY + near(a, b)
    const p = shareMet(want, a.gives, b.gives)
    if (p > 0) offer({ kind: 'pair', a, b, oneIn: Math.round(1 / p), first: null, then: null, besides: gap, help: null }, 1 / p + late)
    for (const o of outcomes(want, a.gives, b.gives)) {
      const left = lacksOf(want, o.genes)
      if (left === 0) continue
      const m = mates(o.genes, []), like = shareMet(want, o.genes, o.genes), share = shareMet(o.genes, a.gives, b.gives)
      if (like > 0) offer({ kind: 'pair', a, b, oneIn: Math.round(1 / share), first: o.genes, then: { with: null, oneIn: Math.round(1 / like) }, besides: gap, help: null }, (GENERATION + 2 / share + 1 / like) / WORTH + late)
      if (m) offer({ kind: 'pair', a, b, oneIn: Math.round(1 / share), first: o.genes, then: { with: m.with, oneIn: Math.round(1 / m.share) }, besides: gap, help: null }, (GENERATION + 1 / share + 1 / m.share) / WORTH + late)
      // Further off than two steps: whoever comes nearer to it the soonest, the rest of the way reckoned half as fast.
      if (far(o.genes) < least - 1e-9) offer({ kind: 'pair', a, b, oneIn: Math.round(1 / share), first: o.genes, then: null, besides: gap, help: null }, (2 * (GENERATION + 1 / share + late) * least) / (least - far(o.genes)))
    }
  }))
  // Nothing brings any two of its copies together: the two that carry the most of it.
  const [a, b] = [...own].sort((x, y) => lacksOf(want, x.gives) - lacksOf(want, y.gives))
  const step = (best as { step: Step } | null)?.step
  if (step?.kind === 'pair') return { ...step, help: helped(isle, step.first ?? want, step.a.gives, step.b.gives), nearer: !step.first && step.oneIn > LONG ? nearer(own, whole, step.a.gives, step.b.gives) : null }
  return step ?? { kind: 'pair', a: a!, b: b!, oneIn: 1, first: null, then: null, besides: gap, help: null }
}

/** The shares of a pair's eggs that carry none, one, two and so on of the copies wanted. Every trait falls by itself. */
export function carried(want: Genes, a: Genes, b: Genes): readonly number[] {
  let all = [1]
  for (const t of named(want)) {
    const only = { [t]: want[t] } as Genes, four = eggsMay(a, b, t).map((pair) => carries(only, { [t]: pair } as Genes).has), next = Array.from({ length: all.length + 2 }, () => 0)
    all.forEach((p, n) => { for (const k of four) next[n + k]! += p / four.length })
    all = next
  }
  return all.slice(0, carries(want, {}).of + 1)
}
/** Of a pair whose eggs are seldom what is wanted, each thing by itself: how many eggs one is that has it. Those that every egg has are left out. */
export function apartIn(goal: Genes, a: Genes, b: Genes): readonly { readonly trait: Trait; readonly oneIn: number }[] {
  return named(goal).flatMap((trait) => { const share = shareMet({ [trait]: goal[trait] } as Genes, a, b); return share > 0 && share < 0.999 ? [{ trait, oneIn: Math.round(1 / share) }] : [] })
}
/** One egg in more than this is a long wait. */
const LONG = 12
/** Where all of it at once is a long wait: how many eggs of the pair one is that has more of it than anybody here, and how much that is. */
function nearer(own: readonly Planned[], want: Genes, a: Genes, b: Genes): { readonly oneIn: number; readonly has: number; readonly of: number } | null {
  const best = Math.max(0, ...own.map((o) => carries(want, o.genes).has)), shares = carried(want, a, b), { of } = carries(want, {})
  if (best + 1 >= of) return null
  const p = shares.slice(best + 1).reduce((n, x) => n + x, 0)
  return p > 0 ? { oneIn: Math.max(1, Math.round(1 / p)), has: best + 1, of } : null
}

/** Islands gone on with in the head, to say how long the whole will take; the days they are followed; and the animals of the kind he keeps to breed from. */
const AHEAD = { times: 25, days: 60, keeps: 7 } as const
const aheads = new Map<string, number | null>()
/**
 * About how many days until the one he wants is out of its shell, if he goes on as now (breeds-3: "one in 16, later one in 60, and
 * nobody told me why it got worse"): of so many ways it may go, by his own animals and the hatchery's own days, the middle one. He puts
 * the likeliest two together, keeps the nearest egg, and lets it take a pen when it is grown. Null where a thing nobody has is
 * to be had from nobody yet, so that nobody could say.
 */
export function daysLeft(isle: Isle, want: Want): number | null {
  const own = planned(isle, want.species), goal = want.genes
  const herd = own.map((o) => ({ g: o.gives, wait: o.wait }))
  for (const t of named(goal)) for (const copy of new Set(copiesOf(goal, t))) {
    if (copy === null || own.some((o) => copiesOf(o.gives, t).includes(copy))) continue
    // One click brings a carrier of it, some two days off.
    const { from } = whence(isle, want.species, t, copy)
    if (from === 'other') return null
    // What the laboratory adds is in an egg, which has to be laid first, hatch and grow up; and where there are no two to lay it, one more is bought.
    herd.push({ g: { [t]: t === 'coat' ? [null, copy] : [copy, null] } as Genes, wait: from === 'jar' ? HATCHERY.seasonDays + HATCHERY.hatchDays + LAB.writeDays + HATCHERY.growDays : 2 })
    if (from === 'jar' && own.length < 2 && herd.length === own.length + 1) herd.push({ g: {}, wait: 2 })
  }
  if (herd.length < 2) return null
  const key = `${JSON.stringify(goal)}|${herd.map((h) => `${JSON.stringify(h.g)}${Math.round(h.wait * 2)}`).sort().join()}`, known = aheads.get(key)
  if (known !== undefined) return known
  const far = (g: Genes): number => lacksOf(goal, g) + 1.5 * named(goal).filter((t) => copiesOf(goal, t).some((c) => c !== null && !copiesOf(g, t).includes(c))).length
  const worth = new Map<Genes, Map<Genes, number>>(), shares = new Map<Genes, Map<Genes, number>>()
  /** How good a pair is: how near its eggs come, those that are nearly it counting for much the most. */
  const good = (a: Genes, b: Genes): number => {
    let of = worth.get(a)
    if (!of) worth.set(a, (of = new Map()))
    let w = of.get(b)
    // What neither of them carries their young can never have: such a pair is not put together while another would bring it.
    if (w === undefined) of.set(b, (w = named(goal).reduce((n, t) => n * (copiesOf(goal, t).some((c) => c !== null && !copiesOf(a, t).includes(c) && !copiesOf(b, t).includes(c)) ? 0.1 : 1) * ((may) => may.reduce((m, pair) => m + 1 / powDyadic(3, lacks(copiesOf(goal, t), pair, t) + (copiesOf(goal, t).some((c) => c !== null && !pair.includes(c)) ? 1.5 : 0)), 0) / may.length)(eggsMay(a, b, t)), 1)))
    return w
  }
  /** The share of a pair's eggs that are the one he wants. */
  const all$ = (a: Genes, b: Genes): number => {
    let of = shares.get(a)
    if (!of) shares.set(a, (of = new Map()))
    let p = of.get(b)
    if (p === undefined) of.set(b, (p = shareMet(goal, a, b)))
    return p
  }
  const wants = named(goal).flatMap((t) => [...new Set(copiesOf(goal, t))].flatMap((c) => (c === null ? [] : [[t, c] as const]))), has = (g: Genes, [t, c]: (typeof wants)[number]): boolean => copiesOf(g, t).includes(c)
  const leads = new Map<Genes, Map<Genes, number>>()
  /**
   * What two are worth to put together: next to nothing where no egg of theirs could be nearer than the nearer of them, nor carry something of each. Two like each other are the nearest pair there is, and
   * lead nowhere: as he had kept an egg that was a step to Heather those two were put together for good, and 24 days became "two months or more" (day-7, 2026-12-27, D360).
   */
  const led = (a: Genes, b: Genes): number => {
    let of = leads.get(a)
    if (!of) leads.set(a, (of = new Map()))
    let w = of.get(b)
    if (w === undefined) {
      const least = named(goal).reduce((m, t) => m + Math.min(...eggsMay(a, b, t).map((pair) => lacks(copiesOf(goal, t), pair, t) + (copiesOf(goal, t).some((c) => c !== null && !pair.includes(c)) ? 1.5 : 0))), 0)
      const both = wants.filter((x) => has(a, x) || has(b, x)).length, on = least < Math.min(far(a), far(b)) - 1e-9 || both > Math.max(wants.filter((x) => has(a, x)).length, wants.filter((x) => has(b, x)).length)
      of.set(b, (w = good(a, b) * (on ? 1 : 0.01)))
    }
    return w
  }
  const once = (n: number): number => {
    const rng = createRng(n).fork('ahead'), all = [...herd].sort((x, y) => far(x.g) - far(y.g))
    for (let day = HATCHERY.seasonDays - HATCHERY.soonDays; day < AHEAD.days; day += HATCHERY.seasonDays) {
      const ready = all.filter((x) => x.wait <= day)
      const pairs = ready.flatMap((x, i) => ready.slice(i + 1).map((y) => ({ a: x.g, b: y.g })))
      const top = (score: (a: Genes, b: Genes) => number): (typeof pairs)[number] | undefined => pairs.reduce<{ pair: (typeof pairs)[number]; w: number } | undefined>((m, pair) => { const w = score(pair.a, pair.b); return w > (m?.w ?? 0) ? { pair, w } : m }, undefined)?.pair
      // Two pairs lay at once: the one whose eggs come nearest, and the likeliest to have all of it. With the first alone two that wanted for the same one thing were put together for good (played: 22 days said, then "two months" with a nearer parent).
      const twos = [...new Set([top(led), top(all$)])].flatMap((p) => (p ? [p] : []))
      for (const { a, b } of twos) {
        const eggs = Array.from({ length: CLUTCH.eggs }, () => childOf(a, b, rng)).sort((x, y) => far(x) - far(y))
        if (lacksOf(goal, eggs[0]!) === 0) return day + HATCHERY.hatchDays
        all.push({ g: eggs[0]!, wait: day + HATCHERY.hatchDays + HATCHERY.growDays })
      }
      if (!twos.length) continue
      all.sort((x, y) => far(x.g) - far(y.g))
      // The nearest are kept, and of each thing he wants one that carries it.
      const stays = new Set(wants.map((w) => all.find((x) => has(x.g, w))))
      all.splice(0, all.length, ...all.filter((x, i) => i < AHEAD.keeps || stays.has(x)))
    }
    return AHEAD.days
  }
  const days = Array.from({ length: AHEAD.times }, (_, n) => once(n + 1)).sort((x, y) => x - y)[AHEAD.times >> 1]!
  if (aheads.size > 60) aheads.clear()
  aheads.set(key, days)
  return days
}

/** Traits of `want` that `genes` has not as wanted: what an egg or a parent still wants for. */
export const wanting = (want: Genes, genes: Genes): Trait[] => named(want).filter((t) => lacks(copiesOf(want, t), copiesOf(genes, t), t) > 0)

/** Whether he may choose what he breeds toward: from the day he has a place to breed (fault 692; a player, day-4: "Why did it take until day 10 of the island to show me this?!"). */
export const mayChoose = (isle: Pick<Isle, 'areas' | 'bred'>): boolean => isle.bred.want !== null || isle.areas.some((a) => a.brood !== undefined)

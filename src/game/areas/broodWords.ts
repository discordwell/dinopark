/** Every word of the hatchery's screen (R277, R278): what the hand says before a click, the young's tab and card, what its head nurse tells. */
import type { SpeciesId } from '../../contract/park.ts'
import { HATCHERY, NURSERY } from '../../core/data/areas.ts'
import { coatParts, isMixed } from '../../core/data/coatMix.ts'
import { USE } from '../../core/data/squares.ts'
import { isHunter, roomLacks, type BroodReading, type PairReading, type YoungReading, type screened } from '../../core/areas/hatchery.ts'
import type { AreaReading } from '../../core/areas/reading.ts'
import type { Area } from '../../core/areas/state.ts'
import { animalName } from '../../core/view/fbWords.ts'

export const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1)
/** When something so many days off will be: 'today', 'tomorrow', 'in 2 days'. */
export const when = (days: number): string => { const n = Math.ceil(days - 0.5); return n <= 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days` }

/** A pen's or a hunted range's name in the area, for a line about who sees whom. */
export const whoIs = (a: AreaReading, id: number): string => a.area.site.pens.find((p) => p.id === id)?.name ?? 'the hunters on the range'
const both = (a: AreaReading, p: PairReading): string => p.pens.map((id) => whoIs(a, id)).join(' and ')
const kindOf = (a: AreaReading, id: number): SpeciesId | undefined => a.area.site.pens.find((p) => p.id === id)?.species

/** The six paints by the colour a person sees. */
const PAINT: Readonly<Record<string, string>> = { sand: 'sandy', rust: 'red', moss: 'green', slate: 'violet', ochre: 'yellow', ash: 'white' }
const seen = (coat: string | undefined): { readonly body: string | null; readonly back: string | null } => { const p = coatParts(coat), w = (c: string | null): string | null => (c === null ? null : PAINT[c] ?? c); return { body: w(p.body), back: w(p.back) } }

/** 'green, with red down its back'; empty for an animal with no paint on it. */
export const coatSays = (coat: string | undefined): string => {
  const p = seen(coat)
  return !isMixed(coat) ? p.body ?? '' : p.body && p.back ? `${p.body}, with ${p.back} down its back` : p.back ? `${p.back} down its back` : `${p.body} all but its back`
}

export interface Line { readonly good: boolean | null; readonly text: string }
const good = (text: string): Line => ({ good: true, text: cap(text) }), bad = (text: string): Line => ({ good: false, text: cap(text) }), dim = (text: string): Line => ({ good: null, text: cap(text) })

/** Why another kind waits while there is a lamp free: the nurse keeps it for the animal he wants. */
const SAVED = (first: SpeciesId): string => `The last lamp is kept for a ${animalName(first).toLowerCase()}`

/** All of them have a pair that lays. The hand and the head nurse say it in the same words: she promised eggs where the tip saw no nest free (day-2, 2026-12-24). */
const TAKEN = (b: BroodReading): string => `${b.holds.nests === 2 ? 'both' : `all ${b.holds.nests}`} nests are taken`
/** Large animals lay only where there is land enough (hatchery.ts roomLacks). */
const SMALL = (a: AreaReading, species: SpeciesId): string => `they breed on ${roomLacks(a.area, species) ?? USE.hatchery.least} squares of breeding land`
export const nestsFull =(b: BroodReading): boolean => b.pairs.filter((p) => p.lays).length >= b.holds.nests

/** What a pen in the hand means to the nests: its mate, who would see it, whom it would stop, and the yard. `id` is the pen's own. */
export function penLines(before: AreaReading, after: AreaReading, id: number): Line[] {
  const now = after.brood!, was = before.brood!, me = now.parents.find((p) => p.pen === id)!, species = kindOf(after, id)!
  const out: Line[] = []
  const pair = now.pairs.find((p) => p.pens.includes(id))
  // Whom a hunter sees matters only to one that has somebody to lay with.
  if (me.hunter !== null && (pair || me.unseen !== null)) out.push(bad(`${whoIs(after, me.hunter)} can see it: it would lay nothing here`))
  if (pair) {
    const mate = whoIs(after, pair.pens[0] === id ? pair.pens[1] : pair.pens[0])
    if (pair.lays) out.push(good(`It sees ${mate}: eggs every ${HATCHERY.seasonDays} days`))
    else if (pair.why === 'hungry') out.push(dim(`It sees ${mate}: they lay once keepers feed them both`))
    else if (pair.why === 'nests') out.push(bad(`It sees ${mate}. They would wait: ${TAKEN(now)}`))
    else if (pair.why === 'lamps') out.push(bad(`It sees ${mate}, but no lamp is free`))
    else if (pair.why === 'small') out.push(bad(`It sees ${mate}, but ${SMALL(after, pair.species)}`))
    else if (pair.why === 'saved') out.push(dim(SAVED(now.first!)))
    else if (pair.why === 'rests') out.push(dim(`It sees ${mate}, and the two rest`))
    else if (me.hunter === null) out.push(bad(`${mate} is in sight of a hunter, and will not sit`))
  } else if (me.unseen !== null) out.push(bad(`${whoIs(after, me.unseen)} cannot see it from there`))
  else if (!now.pairs.length) out.push(dim('Alone. Two of a kind that see each other lay eggs'))
  out.push(...others(before, after, id))
  if (me.seesYard && (now.watched === null || !isHunter(species) || now.watched !== id)) out.push(good('It sees the yard, and calls to its young'))
  if (now.watched === id && was.watched === null) out.push(now.young.some((y) => y.hides !== null) ? bad('It looks into the yard: the young hide') : now.young.length ? dim('It looks into the yard') : dim('It looks into the yard: other young would hide'))
  return out
}

/** Pairs the click would stop or start, besides the pen in the hand. */
export function others(before: AreaReading, after: AreaReading, id = -1): Line[] {
  const now = after.brood!, was = before.brood!
  const same = (p: PairReading, q: PairReading): boolean => p.pens[0] === q.pens[0] && p.pens[1] === q.pens[1]
  const out: Line[] = []
  // What becomes of the pen in the hand and its own mate is said by the hand itself.
  for (const p of was.pairs) if (!p.pens.includes(id)) {
    const q = now.pairs.find((x) => same(x, p))
    if (p.lays && !q) out.push(bad(`${both(before, p)} could not see each other`))
    else if (p.lays && q && !q.lays) out.push(bad(q.why === 'hungry' ? `${both(after, p)} would go hungry, and stop laying` : q.why === 'nests' ? `${both(after, p)} would lose their nest` : `${both(after, p)} would see it, and stop laying`))
    else if (!p.lays && q?.lays) out.push(good(p.why === 'hungry' ? `Feeds ${both(after, p)}: they lay` : p.why === 'nests' ? `${both(after, p)} would have a nest, and lay` : `Hides ${both(after, p)} from the hunter: they lay`))
  }
  if (id < 0) for (const p of now.pairs) if (p.lays && !was.pairs.some((x) => same(x, p))) out.push(good(`${both(after, p)} would lay`))
  if (id < 0 && was.watched !== null && now.watched === null) out.push(good('Nothing that hunts could see the yard'))
  return out
}

/** What a hedge, a wall or trees in the hand would be to those who would lay (R310). */
export const screenedSays = (a: Area, s: ReturnType<typeof screened>): Line[] => {
  const name = (id: number): string => a.site.pens.find((p) => p.id === id)?.name ?? 'the hunters on the range'
  return [...s.hid.map((h) => good(`Hides ${name(h.pen)} from ${name(h.hunter)}`)), ...s.parted.map(([p, q]) => bad(`${name(p)} and ${name(q)} could not see each other`))]
}

/** Whether a hunter would still see them through what is laid and what is in hand; `of`: a pen, or null for the yard; `noRow`: nothing one could lay there would shut it out and leave every two of a kind in sight of each other. */
export const gapSays = (a: Area, hunter: number, of: number | null, open: boolean, noRow: boolean): Line => {
  const name = (id: number): string => a.site.pens.find((p) => p.id === id)?.name ?? 'the pack on the range', whom = of === null ? 'the yard' : name(of)
  return !open ? good(`${name(hunter)} would not see ${whom}`) : noRow ? bad(`No row keeps ${name(hunter)} from ${whom}: move one of them`) : bad(`${name(hunter)} still sees ${whom}, along the red`)
}

export const ON_THE_VIOLET: Line = { good: null, text: 'On the violet spots it stops that' }

/** When a pair lays next. The island's first clutch comes within the day, sooner than any after it: "tomorrow" stood there, and the eggs came the same afternoon (day-1, step 3526). */
export const eggsWhen = (a: AreaReading, p: PairReading): string => (a.area.brood!.next === 1 && p.inDays <= 1 ? 'soon' : when(p.inDays))
/** A pair in the young's tab: how long until its egg, or what stops it. `full`: they rest by themselves, while the yard is full (hatchery.ts restsNow). */
export const pairSays = (a: AreaReading, p: PairReading, full = false): Line => {
  const hunted = p.pens.map((id) => a.brood!.parents.find((q) => q.pen === id)!).find((q) => q.hunter !== null)
  return full ? dim(SAY_REST.full) : p.lays ? good(`Eggs ${eggsWhen(a, p)}`)
    : p.why === 'hunter' ? bad(`${whoIs(a, hunted!.hunter!)} can see ${whoIs(a, hunted!.pen)}`)
      : p.why === 'hungry' ? bad('Not fed: no keepers reach them both') : p.why === 'lamps' ? bad('No lamp is free') : p.why === 'small' ? bad(SMALL(a, p.species).replace(/^./, (c) => c.toUpperCase())) : p.why === 'saved' ? dim(SAVED(a.brood!.first!)) : p.why === 'rests' ? dim('They rest, until you say otherwise') : bad(`They wait: ${TAKEN(a.brood!)}`)
}

/** A pen's card: what it is to the nests. */
export function parentSays(a: AreaReading, id: number, full: (p: PairReading) => boolean = () => false): Line[] {
  const b = a.brood!, me = b.parents.find((p) => p.pen === id), pair = b.pairs.find((p) => p.pens.includes(id))
  if (!me) return []
  const out: Line[] = []
  if (pair) { const s = pairSays(a, pair, full(pair)); out.push({ ...s, text: `With ${whoIs(a, pair.pens[0] === id ? pair.pens[1] : pair.pens[0])}. ${s.text}.` }) }
  else if (me.unseen !== null) out.push(bad(`${whoIs(a, me.unseen)} is here, and the two cannot see each other.`))
  // Those it could pair with have mates: two stood two pens off a newcomer whose card said there were none (isle-3).
  else out.push(dim(b.parents.some((p) => p.pen !== id && kindOf(a, p.pen) === kindOf(a, id)) ? 'The others of its kind here are paired already.' : 'No other of its kind here.'))
  if (b.young.some((y) => y.calls === id)) out.push(good('It calls to the young in the yard.'))
  return out
}

/** `his`: he drew it, or has given it a name: nobody speaks of a buyer for it. */
export const youngSays = (a: AreaReading, y: YoungReading, his = false): Line =>
  y.hides !== null ? bad(`Hiding in the hut: ${whoIs(a, y.hides)} can see the yard`)
    : y.grown ? dim(his ? 'Grown. It wants a pen of its own' : 'Grown: people came to see it small. It wants a pen, or a buyer') : good(`Grown ${when((1 - y.age) * HATCHERY.growDays)}`)

export const YARD_SAYS = (b: BroodReading): string => `${b.young.length} young, ${Math.round(b.wanted)} guests${b.room <= 0 ? ', full' : ''}`

/** Two that lay together, and he has eggs enough of them for now (D254, D377): one press on their row, their card or their page, and one to have them lay again. */
export const SAY_REST = {
  full: 'They rest: the yard is full',
  rest: 'Let them rest', lay: 'Let them lay',
  /** On their row, where there is little room. */
  short: { rest: 'Rest', lay: 'Lay' },
  does: { rest: 'No eggs until you say so', lay: 'Eggs again, as before', full: 'Even though the yard is full' },
} as const

export const SAY_BROOD = {
  about: `Two of a kind that see each other lay here, ${NURSERY.nests} pairs at a time. The lamp keeps the eggs warm, and the yard holds ${NURSERY.room} young ones.`,
  gold: (name: string, b: BroodReading): string => `Gold is the ground ${name} can see. ${nestsFull(b) ? `Stand it there and the two are a pair. They would wait to lay: ${TAKEN(b)}.` : 'Stand it there and the two will lay.'}`,
  red: (name: string): string => `Red is the ground ${name} can see. My houses, a wood or anything you build throws a shadow in it.`,
  grown: (name: string): string => `${name} is grown. Stand it in a pen, here or in another area, or let a buyer have it.`,
  full: 'The yard is full. The next egg waits until somebody leaves.',
  /** The first time some of them rest by themselves for it (day-7, D377). `pairs`: the two of each. */
  resting: (pairs: readonly (readonly [string, string])[]): string => `There is a head in every bowl. I let ${pairs.length === 1 ? pairs[0]!.join(' and ') : 'the parents'} rest until somebody leaves. What is on the lamp stays on the lamp.`,
  crate: (name: string): string => `${name} is in its crate. Stand it here, or in any other area: it goes by road.`,
  road: (name: string, to: string): string => `${name} is on the road to ${to}.`,
} as const

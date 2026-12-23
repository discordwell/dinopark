/** Every word of the hatchery's screen (R277, R278): what the hand says before a click, the young's tab and card, what its head nurse tells. */
import type { SpeciesId } from '../../contract/park.ts'
import { HATCHERY } from '../../core/data/areas.ts'
import { coatParts, isMixed } from '../../core/data/coatMix.ts'
import { isHunter, type BroodReading, type PairReading, type YoungReading } from '../../core/areas/hatchery.ts'
import type { AreaReading } from '../../core/areas/reading.ts'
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

/** What a pen in the hand means to the nests: its mate, who would see it, whom it would stop, and the yard. `id` is the pen's own. */
export function penLines(before: AreaReading, after: AreaReading, id: number): Line[] {
  const now = after.brood!, was = before.brood!, me = now.parents.find((p) => p.pen === id)!, species = kindOf(after, id)!
  const out: Line[] = []
  const pair = now.pairs.find((p) => p.pens.includes(id))
  if (me.hunter !== null) out.push(bad(`${whoIs(after, me.hunter)} can see it: it would lay nothing here`))
  if (pair) {
    const mate = whoIs(after, pair.pens[0] === id ? pair.pens[1] : pair.pens[0])
    if (pair.lays) out.push(good(`It sees ${mate}: an egg every ${HATCHERY.seasonDays} days`))
    else if (pair.why === 'hungry') out.push(dim(`It sees ${mate}: they lay once keepers feed them both`))
    else if (pair.why === 'nests') out.push(bad(`It sees ${mate}, but all three houses are taken`))
    else if (pair.why === 'lamps') out.push(bad(`It sees ${mate}, but no lamp is free for an egg`))
    else if (me.hunter === null) out.push(bad(`${mate} is in sight of a hunter, and will not sit`))
  } else if (me.unseen !== null) out.push(bad(`${whoIs(after, me.unseen)} cannot see it from there`))
  else if (me.hunter === null) out.push(dim('Alone. Two of a kind that see each other lay eggs'))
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
    else if (p.lays && q && !q.lays) out.push(bad(q.why === 'hungry' ? `${both(after, p)} would go hungry, and stop laying` : q.why === 'nests' ? `${both(after, p)} would lose their house` : `${both(after, p)} would see it, and stop laying`))
    else if (!p.lays && q?.lays) out.push(good(p.why === 'hungry' ? `Feeds ${both(after, p)}: they lay` : p.why === 'nests' ? `${both(after, p)} would have a house, and lay` : `Hides ${both(after, p)} from the hunter: they lay`))
  }
  if (id < 0) for (const p of now.pairs) if (p.lays && !was.pairs.some((x) => same(x, p))) out.push(good(`${both(after, p)} would lay`))
  if (id < 0 && was.watched !== null && now.watched === null) out.push(good('Nothing that hunts could see the yard'))
  return out
}

/** A pair in the young's tab: how long until its egg, or what stops it. */
export const pairSays = (a: AreaReading, p: PairReading): Line => {
  const hunted = p.pens.map((id) => a.brood!.parents.find((q) => q.pen === id)!).find((q) => q.hunter !== null)
  return p.lays ? good(`An egg ${when(p.inDays)}`)
    : p.why === 'hunter' ? bad(`${whoIs(a, hunted!.hunter!)} can see ${whoIs(a, hunted!.pen)}`)
      : p.why === 'hungry' ? bad('Not fed: no keepers reach them both') : p.why === 'lamps' ? bad('No lamp free for an egg') : bad('Every house is taken')
}

/** A pen's card: what it is to the nests. */
export function parentSays(a: AreaReading, id: number): Line[] {
  const b = a.brood!, me = b.parents.find((p) => p.pen === id), pair = b.pairs.find((p) => p.pens.includes(id))
  if (!me) return []
  const out: Line[] = []
  if (pair) { const s = pairSays(a, pair); out.push({ ...s, text: `With ${whoIs(a, pair.pens[0] === id ? pair.pens[1] : pair.pens[0])}. ${s.text}.` }, dim('Their young wear the colours of both.')) }
  else if (me.unseen !== null) out.push(bad(`${whoIs(a, me.unseen)} is here, and the two cannot see each other.`))
  // Those it could pair with have mates: two stood two pens off a newcomer whose card said there were none (isle-3).
  else out.push(dim(b.parents.some((p) => p.pen !== id && kindOf(a, p.pen) === kindOf(a, id)) ? 'The others of its kind here are paired already.' : 'No other of its kind here.'))
  if (b.young.some((y) => y.calls === id)) out.push(good('It calls to the young in the yard.'))
  return out
}

export const youngSays = (a: AreaReading, y: YoungReading): Line =>
  y.hides !== null ? bad(`Hiding in the hut: ${whoIs(a, y.hides)} can see the yard`)
    : y.grown ? dim('Grown. Guests look past it now') : good(`Grown ${when((1 - y.age) * HATCHERY.growDays)}`)

export const YARD_SAYS = (b: BroodReading): string => `${b.young.length} young, ${Math.round(b.wanted)} guests${b.room <= 0 ? ', full' : ''}`

export const SAY_BROOD = {
  laid: (a: string, b: string, species: SpeciesId): string => `${a} and ${b} have laid. A ${animalName(species)}, if I keep it warm.`,
  hatched: (name: string, species: SpeciesId, coat: string | undefined, from: readonly [string, string]): string => {
    const p = seen(coat)
    const from2 = p.body && p.back && p.body !== p.back ? `${cap(p.body)} like ${from[0]}, with ${from[1]}'s ${p.back} down its back.` : p.back && !p.body ? `It has ${from[1]}'s ${p.back} down its back.` : p.body && !p.back ? `${cap(p.body)} like ${from[0]}.` : p.body ? `${cap(p.body)}, like them both.` : `${from[0]} and ${from[1]} can be proud.`
    return `${name} has hatched! ${from2}`
  },
  gold: (name: string): string => `Gold is the ground ${name} can see. Stand it there and the two will lay.`,
  red: (name: string): string => `Red is the ground ${name} can see. My houses, a wood or anything you build throws a shadow in it.`,
  paint: 'Paint two parents two colours, and their young wear both.',
  grown: (name: string): string => `${name} is grown. Stand it in a pen, here or in another area, or let a buyer have it.`,
  full: 'The yard is full. The next egg waits until somebody leaves.',
  crate: (name: string): string => `${name} is in its crate. Stand it here, or in any other area: it goes by road.`,
  road: (name: string, to: string): string => `${name} is on the road to ${to}.`,
} as const

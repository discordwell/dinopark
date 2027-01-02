/**
 * Every word of breeding (notes/design/11 sections 4, 5 and 7; R290 to R293): a trait as a person sees it, what it does, the
 * next step toward the animal he wants, and what the nurse says once of each new thing. No word for a gene, no letter, no
 * percentage; a trait is named only once it has been met.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { OWN_CROWN, atShoulders, SCALES, TRAITS, shown, statsOf, type Copy, type Crown, type Genes, type Scale, type Trait } from '../../core/data/genes.ts'
import { OWNER_LINES } from '../../core/data/advisor.ts'
import type { Asked, Whom } from '../../core/data/breeding.ts'
import type { Missing, Planned, Step } from '../../core/areas/goal.ts'
import { sideOf } from '../../core/frontback/park.ts'
import { animalName } from '../../core/view/fbWords.ts'
import { cap, coatSays } from './broodWords.ts'
import type { HisOwn } from './hisOwn.ts'

export const TRAIT_NAME: Readonly<Record<Trait, string>> = {
  size: 'Size', coat: 'Color', marking: 'Pattern', crown: 'Crest', voice: 'Voice', temper: 'Temper', build: 'Weight', brood: 'Throat', glow: 'Belly',
}
/** What a crown is called, on a kind that has it. */
const CROWN: Readonly<Record<Crown, string>> = { crest: 'crest', horns: 'horns', frill: 'frill', plates: 'plates', ruff: 'ruff' }
const MANY = new Set<Crown>(['horns', 'plates'])
/** A little, and fully. */
const SEEN: Readonly<Partial<Record<Copy, readonly [string, string]>>> = {
  small: ['slightly smaller than usual', 'small'], big: ['slightly bigger than usual', 'big'],
  stripes: ['a striped tail tip', 'striped all over'], spots: ['a spotted tail tip', 'spotted all over'], back: ['a dark tail', 'a dark back'], mask: ['dark eye rings', 'a dark mask'],
  high: ['a higher voice', 'a high voice'], deep: ['a deeper voice', 'a deep voice'],
  gentle: ['slightly gentle', 'gentle'], fierce: ['slightly fierce', 'fierce'],
  lean: ['slightly leaner', 'lean'], stout: ['slightly heavier', 'heavy'],
  red: ['a pink throat', 'a red throat'], pale: ['a pale belly', 'a glowing belly'],
}
/** Under an egg: what the red light in it will be good for. */
export const THROAT = ['Pink throat: lays 4 eggs', 'Red throat: lays 4 eggs, you keep 2'] as const
/** What a breed is called until he types something else, by the first of the family: "Bramble’s" (R443: never "The Brambling"). */
export const BREED_CALLED = (first: string): string => `${first}’s`
/** The second of two different markings (genes.ts atShoulders). */
const SHOULDERS: Readonly<Partial<Record<Copy, string>>> = { stripes: 'striped shoulders', spots: 'spotted shoulders', back: 'dark shoulders' }
const markSays = (species: SpeciesId, g: Genes, t: Trait, copy: Copy, n: 1 | 2): string => (t === 'marking' && atShoulders(g) === copy && SHOULDERS[copy]) || copySays(species, copy, n)
/** One thing an animal shows, as it is seen: 'a striped tail tip', 'a great frill'. */
export function copySays(species: SpeciesId, copy: Copy, n: 1 | 2): string {
  const crown = CROWN[copy as Crown]
  if (crown) {
    const own = OWN_CROWN[species] === copy, a = MANY.has(copy as Crown) ? '' : 'a '
    return n === 2 ? `${a}large ${crown}` : own ? `${a}taller ${crown}` : `${a}small ${crown}`
  }
  return SEEN[copy]?.[n - 1] ?? copy
}
/** The same after 'Nobody here': 'is a little big', 'has a striped tail tip'. */
const IS: ReadonlySet<Copy> = new Set<Copy>(['small', 'big', 'gentle', 'fierce', 'lean', 'stout'])
/** Said with 'is': 'is small', 'is spotted all over'; the rest it has. */
const saidWithIs = (copy: Copy, n: 1 | 2): boolean => IS.has(copy) || ((copy === 'stripes' || copy === 'spots') && n === 2)
const does = (species: SpeciesId, copy: Copy, n: 1 | 2): string => `${saidWithIs(copy, n) ? 'is' : 'has'} ${copySays(species, copy, n)}`
/** A copy by itself, for a jar or a button: 'stripes', 'frill', 'small'. */
export const COPY_NAME: Readonly<Record<Copy, string>> = {
  small: 'small', big: 'big', sand: 'sandy', rust: 'red', moss: 'green', slate: 'violet', ochre: 'yellow', ash: 'white', stripes: 'stripes', spots: 'spots', back: 'dark back', mask: 'mask',
  crest: 'crest', horns: 'horns', frill: 'frill', plates: 'plates', ruff: 'ruff', high: 'high voice', deep: 'deep voice', gentle: 'gentle', fierce: 'fierce', lean: 'lean', stout: 'heavy', red: 'red throat', pale: 'glowing belly',
}

export interface Row { readonly trait: Trait; readonly text: string; /** Copies: how many of its two dots are full. */ readonly n: number }
/** What an animal shows of the traits met so far, a row each. */
export function rowsOf(species: SpeciesId, g: Genes, met: readonly Trait[]): Row[] {
  return TRAITS.filter((t) => met.includes(t)).flatMap((trait): Row[] => {
    const s = shown(g, trait)
    if (!s.length) return []
    if (trait === 'coat') return [{ trait, text: cap(coatSays(`${g.coat![0] ?? ''}${g.coat![0] === g.coat![1] ? '' : `+${g.coat![1] ?? ''}`}`)), n: s.reduce((n, x) => n + x.n, 0) }]
    // One of each end of a scale: it looks as the usual one does, and has both to give.
    if (trait in SCALES && s.length === 2) return [{ trait, text: MIDDLE[trait as Scale], n: 2 }]
    return s.map((x) => ({ trait, text: cap(markSays(species, g, trait, x.copy, x.n)), n: x.n }))
  })
}
const MIDDLE: Readonly<Record<Scale, string>> = { size: 'Average size (small + big)', voice: 'Average voice (high + deep)', temper: 'Average temper (gentle + fierce)', build: 'Average weight (lean + heavy)' }
/** What an animal is and what it has, as a person says it: [['a little small'], ['a spotted tail tip', 'green down its back']]. */
function isAndHas(species: SpeciesId, g: Genes, met: readonly Trait[]): readonly [readonly string[], readonly string[]] {
  const is: string[] = [], has: string[] = []
  for (const t of TRAITS) {
    if (!met.includes(t) || !g[t]) continue
    if (t === 'coat') {
      const [body, back] = g.coat!.map((c) => (c ? COPY_NAME[c] : null))
      if (body && body === back) is.push(body); else if (body || back) has.push(body && back ? `a ${body} body and a ${back} back` : body ? `a ${body} body` : `a ${back} back`)
    } else if (shown(g, t).length === 2 && t in SCALES) is.push(`of average ${t === 'temper' ? 'temper' : t === 'voice' ? 'voice' : t}`)
    else for (const s of shown(g, t)) (saidWithIs(s.copy, s.n) ? is : has).push(markSays(species, g, t, s.copy, s.n))
  }
  return [is, has]
}
const list = (w: readonly string[]): string => (w.length > 1 ? `${w.slice(0, -1).join(', ')} and ${w.at(-1)}` : w[0] ?? '')
/** The same as one line: 'Small, with a striped tail tip'; 'Like any other' where it shows nothing. */
export const lookSays = (species: SpeciesId, g: Genes, met: readonly Trait[]): string => { const [is, has] = isAndHas(species, g, met); return is.length || has.length ? cap(is.length && has.length ? `${list(is)}, with ${list(has)}` : list(is.length ? is : has)) : 'Nothing special' }
/** And after 'an egg': 'with a striped tail tip'; 'whose baby is small, with a striped tail tip', for it is not the egg that is. */
const eggWith = (species: SpeciesId, g: Genes): string => {
  // One to breed from may carry its colour at either end.
  const colours = [...new Set((g.coat ?? []).flatMap((c) => (c ? [COPY_NAME[c]] : [])))], [is, looks] = isAndHas(species, g, TRAITS.filter((t) => t !== 'coat')), has = [...(colours.length ? [`some ${colours.join(' and ')}`] : []), ...looks]
  return is.length ? `whose baby is ${list(is)}${has.length ? `, with ${list(has)}` : ''}` : `with ${list(has)}`
}

/** The five figures against the usual animal of its kind: which way each points, whether that is good, and why. */
export interface Figure { readonly key: 'guests' | 'food' | 'temper' | 'pen' | 'eggs'; readonly name: string; readonly way: -1 | 0 | 1; readonly good: boolean; readonly why: string }
export function figuresOf(species: SpeciesId, g: Genes, hunts: boolean): Figure[] {
  const s = statsOf(species, g, hunts), way = (n: number): -1 | 0 | 1 => (n > 1.001 ? 1 : n < 0.999 ? -1 : 0)
  /** The traits that move it, each by itself, with the arrow the figure has. */
  const by = (of: 'guests' | 'food' | 'out'): string => TRAITS.flatMap((t) => {
    if (!g[t]) return []
    const alone = statsOf(species, { [t]: g[t] } as Genes, hunts)[of], w = way(alone)
    return w === 0 ? [] : [`${w > 0 ? '▲' : '▼'} ${shown(g, t).map((x) => copySays(species, x.copy, x.n)).join(' and ')}`]
  }).join(', ') || NORMAL
  // Small all over, but for the kinds whose pen is as small as pens get (park.ts LEAST_SIDE).
  const less = sideOf({ species, genes: g }) < sideOf(species)
  return [
    { key: 'guests', name: 'Guests', way: way(s.guests), good: s.guests > 1, why: by('guests') },
    { key: 'food', name: 'Food', way: way(s.food), good: s.food < 1, why: by('food') },
    { key: 'temper', name: 'Escapes', way: way(s.out), good: s.out < 1, why: by('out') },
    { key: 'pen', name: 'Pen', way: less ? -1 : 0, good: true, why: less ? '1 square smaller each way.' : NORMAL },
    { key: 'eggs', name: 'Eggs', way: s.eggs > 3 ? 1 : 0, good: true, why: s.keep > 1 ? 'Lays 4 eggs, you keep 2.' : s.eggs > 3 ? 'Lays 4 eggs, you keep 1.' : 'Lays 3 eggs, you keep 1.' },
  ]
}
const NORMAL = 'Normal.'
const OF: Readonly<Record<Figure['key'], string>> = { guests: 'Guests it brings', food: 'Food it eats', temper: 'How often it escapes', pen: 'Size of its pen', eggs: '' }
/** A box of the five, pointed at: what it is of, and what moves it. */
export const FIGURE_IS = ({ key, why }: Figure): string => (OF[key] ? `${OF[key]}: ${why === NORMAL ? 'normal' : why}` : why)
/** What the arrows of the five figures do not tell of a trait, under its name on the page of the animal he wants. */
export const TRAIT_FOR: Readonly<Partial<Record<Trait, string>>> = {
  coat: 'A unique color mix counts as a new kind: more guests.', voice: 'Near hotels: high is good, deep is bad.', temper: 'Fierce animals cannot be ridden.',
}

/** One of so many. */
export const oneIn = (n: number): string => n === 1 ? 'every egg' : `1 egg in ${n < 40 ? n : Math.round(n / 10) * 10}`

/** How whoever is named in a sentence is written: by its name alone, or as a button that leads to it (howTo.ts). */
export type Named = (o: Pick<Planned, 'name' | 'at'>) => string
/** What is another kind's by nature: whose, and how one of them comes to show it all over, which is what the laboratory's jar is filled from. */
export function lends({ donor }: Pick<Missing, 'donor'>, named: Named = (o) => o.name): string {
  if (!donor) return 'get the DNA sample from an order.'
  const other = animalName(donor.species).toLowerCase(), [a, b] = donor.have.map((o) => named(o))
  return a && b ? `breed ${a} with ${b} for the DNA sample.`
    : a ? `breed ${a} with a ${other} that has it.`
      : `breed a ${other} that has it, for the DNA sample.`
}
/**
 * The way to the animal he wants. `now`: the next step and one number, which is all that stands there; `then`: what else there is to know of it, for whoever presses for it (four strangers had the
 * whole of it in one sentence: one understood half, three gave up). `lab`: the breeding zone is his, and the lab in it.
 */
/** On the lab's button, before its price: what it does to the next clutch of this pair. A trait is a word for the animal ("slightly smaller than usual") or a thing it has ("a dark back"). "Make the next eggs smaller" was read of the eggs (61 of the strangers' pictures, 2026-12-29). */
export const nextEggs = (trait: string): string => `Next babies, all ${/^(a|an|some|the) |\b(horns|plates|rings)$/.test(trait) ? 'with ' : ''}${trait.replace(/ than usual$/, '')}`

/** `wants`: what nobody here has and what brings it. On the page of the design the trait itself says that, with its button (howTo.ts), and it is said there once. */
/** `brings`: behind whom it is bred with, what of it these bring, ' (big, spots)'; on the page of the design alone (howTo.ts). */
export function stepSays(s: Step, species: SpeciesId, lab: boolean, named: Named = (o) => o.name, brings: (...from: readonly Planned[]) => string = () => ''): { readonly wants: string; readonly now: string; readonly then: readonly string[] } {
  const kind = animalName(species).toLowerCase()
  const lacks = (m: Missing): string => {
    const is = m.trait === 'coat' ? `has some ${COPY_NAME[m.copy]}` : does(species, m.copy, 1)
    return m.from === 'sale' ? `Buy the ${kind} for sale: it ${is}.` : m.from === 'jar' ? `From an egg ${lab ? 'the lab' : 'a breeding zone’s lab'} can make one that ${is}.`
      : m.from === 'sent' ? `For sale next month: a ${kind} that ${is}.`
      : m.from === 'kind' ? `Let the dealer find a ${kind} that ${is}.` : `For ${copySays(species, m.copy, 2)}: ${lends(m, named)}`
  }
  const only = (now: string, wants = ''): ReturnType<typeof stepSays> => ({ wants, now, then: [] })
  switch (s.kind) {
    case 'here': return only(`${named(s.who)} matches your design.`)
    // What the laboratory adds is said after it: it wants an egg of the two.
    case 'two': return { ...only(s.have ? `${named(s.have)} needs a mate: buy a ${kind}.` : `Needs a pair: buy a ${kind}.`), then: s.besides ? [lacks(s.besides)] : [] }
    case 'missing': return only('', lacks(s.what))
    case 'pair': {
      // What has to be so first is said first (55 of the strangers' pictures, 2026-12-29).
      const [one, two] = (s.b.wait > 0 && s.a.wait <= 0 ? [s.b, s.a] : [s.a, s.b]).map(named), waits = [s.a, s.b].filter((o) => o.wait > 0).length
      const pair = `${waits > 1 ? `When ${one} and ${two} are grown up, breed them` : waits ? `When ${one} is grown up, breed ${one} with ${two}` : `${s.first ? 'First breed' : 'Breed'} ${one} with ${two}`}${brings(s.a, s.b)}`
      // What nobody here has is said where it is for sale now, for one click brings it; the pair is what goes on meanwhile.
      const wants = s.besides?.from === 'sale' ? lacks(s.besides) : '', then = s.help ? [`With the lab: ${oneIn(s.help.oneIn)}.`] : []
      // The chance of all of it at once gets smaller the more is asked for: what stands there is the egg that comes nearer (breeds-1, breeds-3: "one in 16", then "one in 60", after things had got better).
      if (!s.first && s.nearer) return { wants, now: `${pair}: ${oneIn(s.nearer.oneIn)} comes closer.`, then: [...(s.besides ? [] : [`${cap(oneIn(s.oneIn))} has it all.`]), ...then] }
      if (!s.first) return { wants, now: `${pair}: ${oneIn(s.oneIn)}.`, then }
      const to = s.then?.with
      return { wants, now: `${pair}. ${s.oneIn === 1 ? 'Keep any egg' : `Keep an egg ${eggWith(species, s.first)}: ${oneIn(s.oneIn).replace(' egg', '')}`}.`, then: [...then, ...(s.then ? [`${to ? `Then breed it with ${named(to)}${brings(to)}` :'Then breed two of those'}: ${oneIn(s.then.oneIn)}.`] : [])] }
    }
  }
}

/** Why the whole of it takes longer than it did: who has gone since; whom it has to wait for till it is grown; or that the last eggs were no nearer. */
export type Longer = { readonly days: number } & ({ readonly gone: string } | { readonly waits: string } | { readonly eggs: true })
/** How it was last reckoned: the days, who of its kind was here, and what had come of the lamps (one more hatched, or another egg kept, is another word). */
export interface Reckoned { readonly days: number; readonly names: readonly string[]; readonly eggs: string }
/**
 * Why it takes longer than it did. Null where nothing has happened that could be why: the days are the middle one of a few ways it may go, and that much is chance; so it goes on saying what it said
 * (day-7, D360: "about 22 days", then 24, "the last eggs were no nearer", on a morning without any).
 */
export function longerBy(was: Reckoned, now: Reckoned, waits: string | null): Longer | null {
  const gone = was.names.find((n) => !now.names.includes(n))
  return gone ? { days: was.days, gone } : waits ? { days: was.days, waits } : now.eggs !== was.eggs ? { days: was.days, eggs: true } : null
}
/** How many months the whole of it will take as he is going (goal.ts daysLeft), and why it is longer than it was (day-2, 2026-12-24: from 8 to 10 days after a better egg was kept, and nothing said why). */
export const DAYS_LEFT = (days: number, was: Longer | null): string => {
  const n = days >= 24 ? '2+ years' : days === 1 ? 'a month' : `${days} months`
  return `Ready in about ${n}${!was ? '' : 'gone' in was ? `: ${was.gone} is gone` : 'waits' in was ? `: ${was.waits} must grow up first` : ': no luck with the last eggs'}.`
}

/** What he breeds toward, where he chooses it (breedUi.ts goalHtml); and what the first step is while there is no nest anywhere. */
export const WISH_SAYS = {
  toward: 'Your design', choose: 'Design an animal',
  nest: (m: string): string => `First build a nursery (${m}) or buy a breeding zone.`,
  later: 'After that',
} as const

/** Of the animals for sale (day-4, D146: taller horns were there on the one day he was too poor for them, and nothing had said that it was one day). */
export const SALE_SAYS = {
  till: (months: number | null): string => (months === null ? 'stays until bought' : months === 0 ? 'this month only' : months === 1 ? 'this month and next' : `here for ${months + 1} months`),
  find: (species: SpeciesId, copy: Copy, m: string): string => `Let the dealer find another that ${does(species, copy, 1)} ${m}`,
  finds: 'The one you asked for comes next month.',
  step: (it = false): string => (it ? 'Matches your design' : 'Partly matches your design'),
} as const

/** Of a kind that lays only where there is land enough (hatchery.ts roomLacks). */
export const BREEDS_IN = (plots: number): string => `breeding needs a zone of ${plots} plots`
/** Under the next step, what it wants of him now: where the two stand to each other. */
export const WAY_SAYS = {
  laying: (when: string): string => `Eggs ${when}.`,
  together: 'Pair them',
  apart: (a: string, b: string): string => `${a} cannot see ${b}: move one.`,
  watched: (hunter: string, who: string): string => `No eggs while ${hunter} can see ${who}: plant a hedge between.`,
  house: 'Build a nursery in their zone.',
} as const

export const SAY_BREED = {
  /** The dealer, as he is paid to look for one: nothing had answered till the morning after (day-2, 2026-12-25). */
  asked: (kind: string, is: string): string => `A ${kind} for sale next month: ${is}.`,
  /** Two of a kind stand in sight of each other, and there is nowhere for an egg. */
  nursery: (a: string, b: string): string => `Build a nursery: ${a} and ${b} can breed.`,

  noPair: 'A nursery lets 2 of a kind have babies.',
  /** The rule, once, when the first marking shows (11 section 4). */
  rule: 'Breed two with a weak pattern to get a full one.',
  /** The one trait that can cost him guests, as it shows in a shell for the first time; the eggs' own words tell of the others. */
  deep: 'One egg has a deep voice: keep it away from hotels.',
  lamp: { title: (a: string, b: string): string => `${a} and ${b}’s eggs`, keep: 'Keep', others: (paid: string, n: number): string => (n === 1 ? `The other is sold for ${paid}.` : `The others are sold for ${paid} each.`), twice: 'Keep 2.', /** While he has not chosen: when she does it for him. */ waits: (month: string): string => `The nurse chooses in ${month}.`, /** Once he has chosen. */ chosen: (a: string, b: string, n: number, month: string): string => `${a} and ${b}’s ${n === 1 ? 'egg hatches' : 'eggs hatch'} in ${month}.` },
  swap: (name: string): string => `${name} moves into a crate.`,
  nurse: (n: number, paid: string): string => `I chose for you and sold ${n === 1 ? 'the other' : 'the others'} for ${paid}.`,
  nearest: (name: string): string => `${name} is the closest to your design so far.`,
} as const

/** The animal he drew himself, on its own card (hisOwn.ts, R392): an egg that has all of it, out of its shell, grown. The egg does not say who is in there: he sees it at the lamp. */
export const SAY_OWN = {
  who: 'Head nurse',
  head: (m: HisOwn): string => (m.kind === 'egg' ? `${m.of[0]} and ${m.of[1]}’s eggs` : m.name),
  says: (m: HisOwn): string => m.kind === 'egg' ? 'One of these eggs matches your design.'
    : m.kind === 'grown' ? 'Grown up: needs a pen.'
      : 'Your design has hatched.',
  go: 'Show me', later: 'Later',
  /** The laboratory has just written in the last of it. */
  written: 'This egg now matches your design.',
} as const

/** A name for what he draws until he gives one: by the first thing anybody would see of it. */
const CALLED: Readonly<Partial<Record<Copy, string>>> = {
  stripes: 'Tiger', spots: 'Domino', mask: 'Bandit', back: 'Dusk', frill: 'Duchess', horns: 'Duke', crest: 'Dandy', plates: 'Knight', ruff: 'Lion',
  rust: 'Ember', moss: 'Clover', slate: 'Violet', ochre: 'Sunny', ash: 'Ghost', sand: 'Dune', pale: 'Lantern', fierce: 'Fury', gentle: 'Lamb', deep: 'Thunder', high: 'Piper', small: 'Button', big: 'Titan', stout: 'Barrel', lean: 'Arrow', red: 'Robin',
}
export const calledBy = (g: Genes): string => {
  for (const t of ['glow', 'marking', 'crown', 'coat', 'temper', 'voice', 'size', 'build', 'brood'] as const) for (const s of shown(g, t)) if (CALLED[s.copy]) return CALLED[s.copy]!
  return 'Dream'
}

// ---------------------------------------------------------------- orders (R292): who asks

/** Whoever asks for one thing, by what it is; and for two or three, by the order's own name. What he wants is said by askedSays, and nobody says why (R443). */
export const ORDER_FROM: Readonly<Record<string, string>> = {
  small: 'A seaside hotel', big: 'The state fair', stripes: 'A football team', spots: 'A fire station', back: 'The harbor police', mask: 'The opera house', crest: 'A hat shop', horns: 'A cattle farmer',
  frill: 'The theater', plates: 'The armor museum', ruff: 'A portrait painter', high: 'The town choir', deep: 'The lighthouse', gentle: 'A retirement home', fierce: 'A scrapyard', lean: 'A dog track',
  stout: 'A ski village', red: 'A bird club', sand: 'A desert hotel', rust: 'A duchess', moss: 'A golf club', slate: 'A lavender farm', ochre: 'A taxi company', ash: 'A bride',
  petting: 'A petting zoo', museum: 'The history museum', circus: 'A circus', chase: 'A stunt school', burglars: 'A bank', jungle: 'A botanical garden', masque: 'A dance school', duel: 'A sword-fighting school',
  knights: 'A castle', racing: 'A racing stable', quartet: 'A string quartet', saddle: 'A riding school', trophy: 'A big game hunter', film: 'A film company', bedtime: 'A children’s show', opera: 'The opera house',
  coronation: 'A small kingdom', cartoon: 'A cartoonist', aquarium: 'The aquarium',
}
/** What an order asks for, as a person says it: 'small and gentle', 'striped all over'. */
export function askedSays(species: SpeciesId, wants: readonly Asked[]): string {
  const is = wants.filter(([t, c]) => t === 'coat' || saidWithIs(c, 2)), says = (all: readonly Asked[]): string => list(all.map(([t, c]) => (t === 'coat' ? COPY_NAME[c] : t === 'crown' ? `${MANY.has(c as Crown) ? '' : 'a '}large ${CROWN[c as Crown]}` : copySays(species, c, 2))))
  const has = wants.filter((w) => !is.includes(w))
  return is.length && has.length ? `${says(is)}, with ${says(has)}` : says(wants)
}
/** On the row of one that has what is asked for, and not all of it as fully: as much of that as it shows. Whoever has none of it is not on the list. "Partial match" told nobody which part (2026-12-29). */
export const ONLY_SO = (species: SpeciesId, weak: readonly Asked[]): string => `only ${list(weak.map(([t, c]) => (t === 'coat' ? `some ${COPY_NAME[c]}` : copySays(species, c, 1))))}`
export const WHOM_SAYS = (w: Whom): string => (w === 'any' ? 'Any kind' : w === 'hunter' ? 'A predator' : w === 'grazer' ? 'A plant-eater' : cap(`a ${animalName(w).toLowerCase()}`))
/** Within a sentence: "a hat shop". */
const lowFrom = (from: string): string => `${from.charAt(0).toLowerCase()}${from.slice(1)}`
export const SAY_ORDER = {
  /** On the animal's own card, over "Sell". */
  sellTo: (from: string): string => `Sell to ${lowFrom(from)}`,
  first: (from: string): string => `${from} wants to buy an animal.`,
  /** One that the animal he has drawn would do for (R373): as it comes, and on the board. */
  like: (from: string): string => `${from} wants an animal like your design.`,
  drawn: (name: string): string => `Your design “${name}” fits: breed it.`,
  /** One that would do and is left out (core/areas/dear.ts): it had been missing there without a word. */
  kept: (name: string): string => `${name} fits, but you named, painted or designed it.`,
  fits: (name: string, from: string): string => `${name} is grown up: sell it to ${lowFrom(from)}.`,

  over: (m: string): string => `Pays ${SAY_ORDER.extra(m)}`,
  /** Under the whole price beside an animal: how much of it is over what it sells for anywhere. "Pays $7.0M extra" stood over "+$11.9M" and "+$9.5M", and neither said which of the two it was (b 25 of the fourth jobs, 2026-12-30). */
  extra: (m: string): string => `${m} extra`,
  /** Under every order (day-5, D233: "The card does not say how to say no"). */
  no: 'Decline',
  empty: 'No buyers',
} as const
export const SAY_LAB = {
  /** Opened from a design: which one the egg is for. */
  forIt: (name: string): string => `For ${name}`,
  /** The first sample, before and after the breeding zone is his. */
  jarFar: (what: string): string => `New DNA sample, ${what}: use it in a breeding zone.`,
  jarHere: (what: string): string => `New DNA sample, ${what}: the lab can add it to an egg.`,
  jarSent: (c: Copy): string => (c === 'pale' ? 'New DNA sample: glowing belly.' : `New DNA sample: ${COPY_NAME[c]}.`),
  // Owner's wording, 2026-12-17, kept verbatim (notes/owner-notes.md): what the laboratory says of itself.
  dart: OWNER_LINES.clone,
  extra: (what: string): string => `Bonus trait: ${what}.`,
  far: 'Buy a breeding zone to use the lab.',
  /** The hatchery is ours, and an egg is on a lamp. */
  open: 'The lab can give an egg a new color.',
  /** Before it is paid for (breeds-2: "$10M for a shining belly: did it work?"). */
  oneGlow: 'Breed two of these: 1 egg in 4 glows.',
  /** Over the eggs on the lamps, and under one that has had its jar (day-4, D167: it went grey, and nothing said why). */
  one: 'Only one DNA sample per egg', had: 'DNA sample added',
  noEggs: 'No eggs in the incubators.',
  write: 'This egg and its siblings hatch 1 month later.',
  done: (months: number): string => `Hatches ${months === 1 ? 'next month' : `in ${months} months`}.`,
  twin: (name: string, months: number): string => `A clone of ${name}: hatches in ${months} ${months === 1 ? 'month' : 'months'}.`,
  /** Paid for: the pair's next clutch, all of it. */
  nudge: (what: string): string => `Set for the next eggs: ${what}.`,
} as const
/** A sample's label. */
export const jarSays = (c: Copy): string => COPY_NAME[c]
export const SAY_BREEDS = {
  ready: (names: readonly string[]): string => `${list(names.slice(0, 3))} share 3 traits: name your new breed.`,
  named: (name: string): string => `New breed ${name}: each one counts as a new kind.`,
} as const

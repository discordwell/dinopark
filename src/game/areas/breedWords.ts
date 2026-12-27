/**
 * Every word of breeding (docs/design/11 sections 4, 5 and 7; R290 to R293): a trait as a person sees it, what it does, the
 * next step toward the animal he wants, and what the nurse says once of each new thing. No word for a gene, no letter, no
 * percentage; a trait is named only once it has been met.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { OWN_CROWN, atShoulders, SCALES, TRAITS, shown, statsOf, type Copy, type Crown, type Genes, type Scale, type Trait } from '../../core/data/genes.ts'
import type { Asked, Whom } from '../../core/data/breeding.ts'
import { apartIn, type Missing, type Step } from '../../core/areas/goal.ts'
import { animalName } from '../../core/view/fbWords.ts'
import { cap, coatSays } from './broodWords.ts'
import type { HisOwn } from './hisOwn.ts'

export const TRAIT_NAME: Readonly<Record<Trait, string>> = {
  size: 'Size', coat: 'Colour', marking: 'Marking', crown: 'Crest', voice: 'Voice', temper: 'Temper', build: 'Build', brood: 'Throat', glow: 'Belly',
}
/** What a crown is called, on a kind that has it. */
const CROWN: Readonly<Record<Crown, string>> = { crest: 'crest', horns: 'horns', frill: 'frill', plates: 'plates', ruff: 'ruff' }
const MANY = new Set<Crown>(['horns', 'plates'])
/** A little, and fully. */
const SEEN: Readonly<Partial<Record<Copy, readonly [string, string]>>> = {
  small: ['a little small', 'small'], big: ['a little big', 'big'],
  stripes: ['a striped tail tip', 'striped all over'], spots: ['a spotted tail tip', 'spotted all over'], back: ['dark over the tail', 'a dark back'], mask: ['dark rings round its eyes', 'a dark mask'],
  high: ['a higher voice', 'a high voice'], deep: ['a deeper voice', 'a deep voice'],
  gentle: ['calm', 'gentle'], fierce: ['restless', 'fierce'],
  lean: ['a little lean', 'lean'], stout: ['a little stout', 'stout'],
  red: ['a pink throat', 'a red throat'], pale: ['a pale belly', 'a belly that shines at dusk'],
}
/** Under an egg: what the red light in it will be good for. */
export const THROAT = ['A pink throat: will lay four at a time', 'A red throat: will lay four, and two may be kept'] as const
/** What a breed is called until he types something else, by the first of the family: "Bramble’s" (R443: never "The Brambling"). And one of a breed, whose name stands as he gave it (day-5, D253: "The THE HOURS"). */
export const BREED_CALLED = (first: string): string => `${first}’s`
export const ONE_OF = (name: string): string => `one of ${name}`
/** The second of two different markings (genes.ts atShoulders). */
const SHOULDERS: Readonly<Partial<Record<Copy, string>>> = { stripes: 'stripes over its shoulders', spots: 'spots over its shoulders', back: 'dark shoulders' }
const markSays = (species: SpeciesId, g: Genes, t: Trait, copy: Copy, n: 1 | 2): string => (t === 'marking' && atShoulders(g) === copy && SHOULDERS[copy]) || copySays(species, copy, n)
/** One thing an animal shows, as it is seen: 'a striped tail tip', 'a great frill'. */
export function copySays(species: SpeciesId, copy: Copy, n: 1 | 2): string {
  const crown = CROWN[copy as Crown]
  if (crown) {
    const own = OWN_CROWN[species] === copy, a = MANY.has(copy as Crown) ? '' : 'a '
    return n === 2 ? `${a}great ${crown}` : own ? `${a}taller ${crown}` : `${a}small ${crown}`
  }
  return SEEN[copy]?.[n - 1] ?? copy
}
/** The same after 'Nobody here': 'is a little big', 'has a striped tail tip'. */
const IS: ReadonlySet<Copy> = new Set<Copy>(['small', 'big', 'gentle', 'fierce', 'lean', 'stout'])
/** Said with 'is': 'is small', 'is spotted all over', 'is dark over the tail'; the rest it has. */
const saidWithIs = (copy: Copy, n: 1 | 2): boolean => IS.has(copy) || (copy === 'back' && n === 1) || ((copy === 'stripes' || copy === 'spots') && n === 2)
const does = (species: SpeciesId, copy: Copy, n: 1 | 2): string => `${saidWithIs(copy, n) ? 'is' : 'has'} ${copySays(species, copy, n)}`
/** A copy by itself, for a jar or a button: 'stripes', 'frill', 'small'. */
export const COPY_NAME: Readonly<Record<Copy, string>> = {
  small: 'small', big: 'big', sand: 'sandy', rust: 'red', moss: 'green', slate: 'violet', ochre: 'yellow', ash: 'white', stripes: 'stripes', spots: 'spots', back: 'dark back', mask: 'mask',
  crest: 'crest', horns: 'horns', frill: 'frill', plates: 'plates', ruff: 'ruff', high: 'high voice', deep: 'deep voice', gentle: 'gentle', fierce: 'fierce', lean: 'lean', stout: 'stout', red: 'red throat', pale: 'shining belly',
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
const MIDDLE: Readonly<Record<Scale, string>> = { size: 'Of middling size, from a small and a big one', voice: 'A middling voice, from a high and a deep one', temper: 'Of middling temper, from a gentle and a fierce one', build: 'Of middling build, from a lean and a stout one' }
/** What an animal is and what it has, as a person says it: [['a little small'], ['a spotted tail tip', 'green down its back']]. */
function isAndHas(species: SpeciesId, g: Genes, met: readonly Trait[]): readonly [readonly string[], readonly string[]] {
  const is: string[] = [], has: string[] = []
  for (const t of TRAITS) {
    if (!met.includes(t) || !g[t]) continue
    if (t === 'coat') {
      const [body, back] = g.coat!.map((c) => (c ? COPY_NAME[c] : null))
      if (body && body === back) is.push(body); else if (body || back) has.push(body && back ? `a ${body} body and a ${back} back` : body ? `a ${body} body` : `a ${back} back`)
    } else if (shown(g, t).length === 2 && t in SCALES) is.push(`of middling ${t === 'temper' ? 'temper' : t === 'voice' ? 'voice' : t}`)
    else for (const s of shown(g, t)) (saidWithIs(s.copy, s.n) ? is : has).push(markSays(species, g, t, s.copy, s.n))
  }
  return [is, has]
}
const list = (w: readonly string[]): string => (w.length > 1 ? `${w.slice(0, -1).join(', ')} and ${w.at(-1)}` : w[0] ?? '')
/** The same as one line: 'Small, with a striped tail tip'; 'Like any other' where it shows nothing. */
export const lookSays = (species: SpeciesId, g: Genes, met: readonly Trait[]): string => { const [is, has] = isAndHas(species, g, met); return is.length || has.length ? cap(is.length && has.length ? `${list(is)}, with ${list(has)}` : list(is.length ? is : has)) : 'Like any other' }
/** And after 'one that': 'is small, with a striped tail tip', 'has a striped tail tip'. */
const thatSays = (species: SpeciesId, g: Genes): string => {
  // One to breed from may carry its colour at either end.
  const colours = [...new Set((g.coat ?? []).flatMap((c) => (c ? [COPY_NAME[c]] : [])))], [is, looks] = isAndHas(species, g, TRAITS.filter((t) => t !== 'coat')), has = [...(colours.length ? [`some ${colours.join(' and some ')} on it`] : []), ...looks]
  return is.length ? `is ${list(is)}${has.length ? `, with ${list(has)}` : ''}` : `has ${list(has)}`
}

/** The five figures against the usual animal of its kind: which way each points, whether that is good, and why. */
export interface Figure { readonly key: 'guests' | 'food' | 'temper' | 'pen' | 'eggs'; readonly name: string; readonly way: -1 | 0 | 1; readonly good: boolean; readonly why: string }
export function figuresOf(species: SpeciesId, g: Genes, hunts: boolean): Figure[] {
  const s = statsOf(species, g, hunts), way = (n: number): -1 | 0 | 1 => (n > 1.001 ? 1 : n < 0.999 ? -1 : 0)
  const kind = animalName(species).toLowerCase()
  /** The traits that move it, each by itself. */
  const by = (of: 'guests' | 'food' | 'out'): string => TRAITS.flatMap((t) => {
    if (!g[t]) return []
    const alone = statsOf(species, { [t]: g[t] } as Genes, hunts)[of], w = way(alone)
    return w === 0 ? [] : [`${w > 0 ? 'more' : 'less'} for ${shown(g, t).map((x) => copySays(species, x.copy, x.n)).join(' and ')}`]
  }).join(', ')
  const said = (lead: string, of: 'guests' | 'food' | 'out'): string => (by(of) ? `${lead}: ${by(of)}.` : `${lead}: as any ${kind}.`)
  return [
    { key: 'guests', name: 'Guests', way: way(s.guests), good: s.guests > 1, why: said('Guests who come for it', 'guests') },
    { key: 'food', name: 'Food', way: way(s.food), good: s.food < 1, why: said('What it eats', 'food') },
    { key: 'temper', name: 'Tries the fence', way: way(s.out), good: s.out < 1, why: said('How often it tries the fence', 'out') },
    { key: 'pen', name: 'Pen', way: s.pen ? -1 : 0, good: true, why: s.pen ? 'Small all over: its pen is a square less each way.' : `It wants the pen of any ${kind}.` },
    { key: 'eggs', name: 'Eggs', way: s.eggs > 3 ? 1 : 0, good: true, why: s.keep > 1 ? 'A red throat: four eggs, and two of them may be kept.' : s.eggs > 3 ? 'A pink throat: four eggs to choose from.' : 'Three eggs, and one to keep.' },
  ]
}
/** What each trait is for, under its name on the page of the animal he wants. */
export const TRAIT_FOR: Readonly<Record<Trait, string>> = {
  size: 'Big draws more and eats more, small wants a smaller pen.', coat: 'Two colours nobody has seen draw like a first.', marking: 'Guests like it, but nobody sees it over a moat.',
  crown: 'Guests like it, and it tries the fence more.', voice: 'Deep is heard far off, high is liked by the resorts.',
  temper: 'Gentle can be ridden, fierce draws more and gets out more.', build: 'Stout eats more and sells for more.', brood: 'More eggs to choose from.', glow: 'Guests come for it at dusk.',
}

/** One of so many, in words a person says. */
const NUMBER = ['', 'every egg', 'one egg in two', 'one egg in three', 'one egg in four', 'one egg in five', 'one egg in six', 'one egg in seven', 'one egg in eight', 'one egg in nine', 'one egg in ten']
export const oneIn = (n: number): string => NUMBER[n] ?? `one egg in ${n < 40 ? n : Math.round(n / 10) * 10}`

/** What is another kind's by nature: whose, and how one of them comes to show it all over, which is what the laboratory's jar is filled from. */
function lends(kind: string, { copy, donor }: Missing, species: SpeciesId): string {
  const what = copySays(species, copy, 2)
  if (!donor) return `Only a jar somebody sends us gives a ${kind} ${what}.`
  const other = animalName(donor.species).toLowerCase(), [a, b] = donor.have
  return a && b ? `For ${what}: ${a} with ${b}, one egg in four gives the sample.`
    : a ? `For ${what}: ${a} with another ${other} like it, for its sample.`
      : `For ${what}: breed a ${other} that shows it all over, for the sample.`
}
/** The next step toward the animal he wants, in a line; `short`: that step alone, without the one after it. `lab`: the hatchery is ours, and the laboratory in it. */
export function stepSays(s: Step, species: SpeciesId, lab: boolean, short = false): string {
  const kind = animalName(species).toLowerCase()
  const lacks = (m: Missing): string => {
    const is = m.trait === 'coat' ? `has any ${COPY_NAME[m.copy]} on it` : does(species, m.copy, 1), none = `Nobody here ${is} yet`
    return m.from === 'sale' ? `Buy the ${kind} for sale: it ${is}.` : m.from === 'jar' ? `${none}: ${lab ? 'the laboratory' : 'the hatchery’s laboratory'} can write it.`
      : m.from === 'sent' ? `The dealer brings a ${kind} that ${is} tomorrow.`
      : m.from === 'kind' ? `${none}: ask the dealer for one.` : lends(kind, m, species)
  }
  switch (s.kind) {
    case 'here': return s.who.at.kind === 'egg' ? `It is on the lamp: ${s.who.name}.` : `${s.who.name} is the one.`
    case 'two': return `It takes two: buy a ${kind}.`
    case 'missing': return lacks(s.what)
    case 'pair': {
      const small = [s.a, s.b].filter((o) => o.wait > 0), one = small[0]
      const pair = `${s.a.name} with ${s.b.name}${one ? `, once ${small.length > 1 ? 'both are' : one.at.kind === 'egg' ? 'that is hatched and' : `${one.name} is`} grown` : ''}`
      // What nobody here has is said first, for one click brings it; the pair is what goes on meanwhile. On the strip there is room for one of the two.
      if (s.besides && short && (s.besides.from === 'sale' || s.besides.from === 'kind')) return lacks(s.besides)
      const first = s.besides && !short ? `${lacks(s.besides)} ` : ''
      const help = s.help && !short ? ` The laboratory can make that ${oneIn(s.help.oneIn)}.` : ''
      // The chance of all of it at once gets smaller the more is asked for: beside it stands the egg that comes nearer (breeds-1, breeds-3: "one in 16", then "one in 60", after things had got better).
      if (!s.first && s.nearer) return `${first}${pair}: ${oneIn(s.nearer.oneIn)} has ${s.nearer.has} of its ${s.nearer.of} marks, ${oneIn(s.oneIn)} all.${help}`
      if (!s.first) return `${first}${pair}: ${oneIn(s.oneIn)}.${help}`
      const that = thatSays(species, s.first), to = s.then?.with
      return `${first}First ${s.then && !to ? 'two' : 'one'} that ${that}: ${pair}, ${oneIn(s.oneIn)}.${help}${s.then && !short ? ` Then ${to ? to.name === s.a.name || to.name === s.b.name ? `back with ${to.name}` : `with ${to.name}` : 'those two together'}: ${oneIn(s.then.oneIn)}.` : ''}`
    }
  }
}

/** Why it is one egg in so many (day-4, D155: "one egg in four, then one in sixteen", and he never learned why): it takes several things in one egg. '' where one thing alone is all of it. */
export function chanceSays(s: Step, species: SpeciesId, want: Genes): string {
  if (s.kind !== 'pair') return ''
  const parts = apartIn(s.first ?? want, s.a.gives, s.b.gives), all = parts.reduce((n, p) => n * p.oneIn, 1)
  if (parts.length < 2 || all < 6) return ''
  const name = (t: Trait): string => (t === 'crown' ? COPY_NAME[OWN_CROWN[species]] : TRAIT_NAME[t].toLowerCase())
  return `${cap(list(parts.map((p) => `${name(p.trait)} ${oneIn(p.oneIn)}`)))}: ${parts.length === 2 ? 'both' : 'all'} in the same egg, ${oneIn(all)}.`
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
/** How long the whole of it will take as he is going (goal.ts daysLeft), and why it is longer than it was (day-2, 2026-12-24: from 8 to 10 days after a better egg was kept, and nothing said why). */
export const DAYS_LEFT = (days: number, was: Longer | null): string => {
  const n = days >= 60 ? 'two months or more' : days >= 28 ? 'a month or so' : `${days} days`
  return `All of it: about ${n}${!was ? '' : 'gone' in was ? `, and it was ${was.days} with ${was.gone} here` : 'waits' in was ? `, for ${was.waits} has to grow first` : `, for the last eggs were no nearer`}.`
}

/** On the hatchery's sign on the island's map, before it is his (day-4, D148: "Why did it take until day 10 of the island to show me this?!"); and what the first step is while there is no nest anywhere. */
export const WISH_SAYS = {
  asks: 'What animal would you want?',
  begins: (name: string): string => `${name} begins here`,
  nest: (m: string): string => `It begins at the hatchery, or in a nursery of our own for ${m}.`,
} as const

/** Of the animals for sale (day-4, D146: taller horns were there on the one day he was too poor for them, and nothing had said that it was one day). */
export const SALE_SAYS = {
  till: (nights: number | null): string => (nights === null ? 'here till we buy it' : nights === 0 ? 'here till tonight' : nights === 1 ? 'here till tomorrow night' : `here for ${nights + 1} nights`),
  again: 'The like of it comes now and then, by chance.',
  find: (species: SpeciesId, copy: Copy, m: string): string => `Have the dealer find another that ${does(species, copy, 1)}, ${m}`,
  finds: 'The dealer brings another tomorrow, and that one waits for us.',
  step: (name: string, it = false): string => (it ? `This is ${name}` : `A step to ${name}`),
} as const

/** What a guest at the rail says of one of a breed. */
export const BREED_QUOTE = (breed: string): string => `So that is ${ONE_OF(breed)}.`

/** Under the next step, what it wants of him now: where the two stand to each other. `tonight`: they lay already. */
export const WAY_SAYS = {
  laying: (when: string): string => `Eggs ${when}.`,
  together: 'Put them together',
  apart: (a: string, b: string): string => `${a} cannot see ${b} from there: move one of them.`,
  watched: (hunter: string, who: string): string => `${hunter} can see ${who}: put trees or a hedge between them.`,
  house: 'There is no nursery where they are.',
  stand: (name: string): string => `${name} wants a pen in sight of the other.`,
} as const

export const SAY_BREED = {
  /** The dealer, as he is paid to look for one: nothing had answered till the morning after (day-2, 2026-12-25). */
  asked: (kind: string, is: string): string => `The dealer sells us a ${kind} tomorrow that is ${is}.`,
  /** Two of a kind stand in sight of each other, and there is nowhere for an egg. */
  nursery: (a: string, b: string): string => `${a} and ${b} see each other: a nursery here brings eggs.`,
  /** The same two, and a hunter that looks at one of them (R310): what stops them, and the way out. */
  watched: (a: string, b: string, hunter: string, seen: string): string => `${hunter} sees ${seen}: with a hedge between them ${a} and ${b} would lay.`,
  /** Two of a kind and a nursery, and a house or a wood between the two. */
  apart: (a: string, b: string): string => `${a} and ${b} cannot see each other: move one, for eggs.`,
  noPair: 'Two of a kind that see each other, near a nursery, lay eggs.',
  /** The first clutch: they differ in size alone. */
  first: (a: string, b: string): string => `${a} and ${b} have laid: choose one of three eggs at the lamp.`,
  /** The rule, once, when the first marking shows (11 section 4). */
  rule: 'Breed two with this tail: one egg in four is marked all over.',
  /** After the first one kept: the page of the animal he wants. */
  want: 'Draw the animal you want, and I say whom to breed.',
  hatched: (name: string, looks: string): string => `${name} has hatched: ${looks.charAt(0).toLowerCase()}${looks.slice(1)}.`,
  /** A trait nobody had named till now, as it shows in one of the shells: said once of each. */
  met: (species: SpeciesId, t: Trait, c: Copy): string => t === 'crown' ? `One egg has ${copySays(species, c, 1)}, more than either parent.`
    : t === 'coat' ? `One egg is ${COPY_NAME[c]}: body and back take the colours of the parents.`
      : c === 'fierce' ? 'One egg is fierce: it will draw more and get out more.' : c === 'gentle' ? 'One egg is gentle: it can be ridden, and leaves fences alone.'
        : c === 'deep' ? 'One egg has a deep voice, which is heard far off.' : c === 'high' ? 'One egg has a high voice, which resorts like near them.'
          : t === 'brood' ? 'One egg has a red throat: it will lay four at a time.'
            : c === 'stout' ? 'One egg is stout: it eats more and sells for more.' : c === 'lean' ? 'One egg is lean: it eats less and sells for less.' : 'One egg has a shining belly: guests come for it at dusk.',
  lamp: { title: (a: string, b: string): string => `${a} and ${b}'s`, keep: 'Keep this one', others: (paid: string, n: number): string => (n === 1 ? `The other goes to another park, for ${paid}.` : `The others go to other parks, ${paid} each.`), twice: 'Two of these may stay.', waits: 'Choose any time today, or I shall.' },
  swap: (name: string): string => `It takes ${name}'s pen and mate, and ${name} goes into a crate.`,
  nurse: (n: number, paid: string): string => `I chose one, and ${n === 1 ? 'the other' : 'the others'} went to another park for ${paid}.`,
  nearest: (name: string, called: string, looks: string): string => `${name} has hatched, the nearest yet to ${called}: ${looks.charAt(0).toLowerCase()}${looks.slice(1)}.`,
} as const

/** The animal he drew himself, on its own card (hisOwn.ts, R392): an egg that has all of it, out of its shell, grown. The egg does not say who is in there: he sees it at the lamp. */
export const SAY_OWN = {
  who: 'The head nurse',
  head: (m: HisOwn): string => (m.kind === 'egg' ? `${m.of[0]} and ${m.of[1]}'s` : m.name),
  says: (m: HisOwn): string => m.kind === 'egg' ? 'Come to the lamp and look at this egg.'
    : m.kind === 'grown' ? 'It is grown, as you drew it: where is it to live?'
      : m.name === m.drawn ? 'It has hatched, as you drew it, and hangs on the wall.' : `The ${m.drawn} you drew has hatched, and hangs on the wall.`,
  go: (m: HisOwn): string => (m.kind === 'egg' ? 'To the lamp' : 'Go and see'), later: 'Later',
  /** The laboratory has just written in the last of it. */
  written: (name: string): string => `Now that egg is ${name}, all of it.`,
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
  small: 'A seaside hotel', big: 'The state fair', stripes: 'A football club', spots: 'A fire station', back: 'The harbour police', mask: 'The opera house', crest: 'A hat shop', horns: 'A cattle farmer',
  frill: 'The theatre', plates: 'The armour museum', ruff: 'A portrait painter', high: 'The town choir', deep: 'The lighthouse', gentle: 'An old people’s home', fierce: 'A scrapyard', lean: 'A dog track',
  stout: 'A ski village', red: 'The bird society', sand: 'A desert hotel', rust: 'A duchess', moss: 'A golf club', slate: 'A lavender farm', ochre: 'A taxi firm', ash: 'A bride',
  petting: 'A children’s farm', museum: 'The history museum', circus: 'A circus', chase: 'A stunt school', burglars: 'A bank', jungle: 'A botanical garden', masque: 'A dancing school', duel: 'A fencing school',
  knights: 'A castle', racing: 'A racing stable', quartet: 'A string quartet', saddle: 'Our own head groom', trophy: 'The big game hunter', film: 'A film company', bedtime: 'Children’s television', opera: 'The opera house',
  coronation: 'A small kingdom', cartoon: 'A cartoonist', aquarium: 'The aquarium',
}
/** What an order asks for, as a person says it: 'small and gentle', 'striped all over'. */
export function askedSays(species: SpeciesId, wants: readonly Asked[]): string {
  const w = wants.map(([t, c]) => (t === 'coat' ? COPY_NAME[c] : t === 'crown' ? `${MANY.has(c as Crown) ? '' : 'a '}great ${CROWN[c as Crown]}` : copySays(species, c, 2)))
  return w.length > 1 ? `${w.slice(0, -1).join(', ')} and ${w.at(-1)}` : w[0]!
}
export const WHOM_SAYS = (w: Whom): string => (w === 'any' ? 'Any kind' : w === 'hunter' ? 'A hunter' : w === 'grazer' ? 'A plant-eater' : cap(`a ${animalName(w).toLowerCase()}`))
export const SAY_ORDER = {
  first: (from: string): string => `${from} would like to buy an animal: the letter is on the board.`,
  /** One that the animal he has drawn would do for (R373): as it comes, and on the board. */
  like: (from: string, name: string): string => `${from} would buy one like ${name}: the letter is on the board.`,
  drawn: (name: string): string => `${name} will do, or a brother or sister that shows this.`,
  sent: (name: string): string => `${name} is on its way.`,
  fits: (name: string, from: string): string => `${name} is grown, and is what ${from.charAt(0).toLowerCase()}${from.slice(1)} wrote for.`,
  none: 'Nobody here shows that yet.',
  over: (m: string): string => `${m} over its price`,
  /** Under every order (day-5, D233: "The card does not say how to say no"). */
  no: 'No, thank you',
  empty: 'Nobody has written.',
} as const
export const SAY_LAB = {
  /** The first jar, before and after the hatchery is ours. */
  jarFar: (name: string, what: string): string => `We have a sample of ${name}, ${what}, for the hatchery’s laboratory.`,
  jarHere: (name: string, what: string): string => `We have a sample of ${name}, ${what}: it goes into any egg.`,
  jarSent: (c: Copy): string => (c === 'pale' ? 'A jar came with the money: a belly that shines at dusk.' : `The falconer found a sample under the net: ${COPY_NAME[c]}.`),
  // Owner's wording, 2026-12-17, kept verbatim (docs/owner-notes.md): what the laboratory says of itself.
  dart: 'What, you thought we could clone dinosaurs with zero idea of what we’re doing? Oh, no no no. They say biology is like throwing darts blindfolded but we know at least something!',
  extra: (what: string): string => `It has ${what} as well.`,
  far: 'The laboratory is in the hatchery, with a drawer for each of these.',
  /** The hatchery is ours, and an egg is on a lamp. */
  open: 'The laboratory in my hall puts a jar’s colour into an egg.',
  /** Before it is paid for (breeds-2: "$10M for a shining belly: did it work?"). */
  oneGlow: 'One alone is pale; of two, one egg in four shines at dusk.',
  /** Over the eggs on the lamps, and under one that has had its jar (day-4, D167: it went grey, and nothing said why). */
  one: 'One jar to an egg.', had: 'It has had its jar',
  noEggs: 'No egg is on a lamp: the next clutch can be written in.',
  write: (days: number): string => `It lies a day longer: ${days} in all.`,
  done: (days: number): string => `That is written in, and shows ${days === 1 ? 'tomorrow' : `in ${days} days`}.`,
  borrowed: (species: SpeciesId): string => `No ${animalName(species).toLowerCase()} has it by nature, so it costs more.`,
  twin: (name: string, days: number): string => `Another ${name}, the same to the last scale: ${days} days on the lamp.`,
  /** Paid for: the pair's next clutch, all of it. */
  nudge: (what: string): string => `Every egg of the next clutch: ${what}.`,
} as const
/** A sample's label. */
export const jarSays = (t: Trait, c: Copy): string => (t === 'coat' ? `${COPY_NAME[c]} coat` : COPY_NAME[c])
export const SAY_BREEDS = {
  ready: (names: readonly string[]): string => `${list(names.slice(0, 3))} are a family: give the breed a name.`,
  /** `door`: a nursery stands, and there it is (D390; breedBoard.ts). */
  named: (name: string, door: boolean): string => `${name} is a breed now${door ? ', and painted over the door' : ''}: guests come for each one.`,
} as const

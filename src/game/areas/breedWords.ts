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
/** What a breed is called until he types something else, by the first of the family: "Bramble’s" (R443: never "The Brambling"). And one of a breed, whose name stands as he gave it (day-5, D253: "The THE HOURS"). */
export const BREED_CALLED = (first: string): string => `${first}’s`
export const ONE_OF = (name: string): string => `one of ${name}`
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
/** Said with 'is': 'is small', 'is spotted all over', 'is dark over the tail'; the rest it has. */
const saidWithIs = (copy: Copy, n: 1 | 2): boolean => IS.has(copy) || (copy === 'back' && n === 1) || ((copy === 'stripes' || copy === 'spots') && n === 2)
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
    } else if (shown(g, t).length === 2 && t in SCALES) is.push(`of middling ${t === 'temper' ? 'temper' : t === 'voice' ? 'voice' : t}`)
    else for (const s of shown(g, t)) (saidWithIs(s.copy, s.n) ? is : has).push(markSays(species, g, t, s.copy, s.n))
  }
  return [is, has]
}
const list = (w: readonly string[]): string => (w.length > 1 ? `${w.slice(0, -1).join(', ')} and ${w.at(-1)}` : w[0] ?? '')
/** The same as one line: 'Small, with a striped tail tip'; 'Like any other' where it shows nothing. */
export const lookSays = (species: SpeciesId, g: Genes, met: readonly Trait[]): string => { const [is, has] = isAndHas(species, g, met); return is.length || has.length ? cap(is.length && has.length ? `${list(is)}, with ${list(has)}` : list(is.length ? is : has)) : 'Nothing special' }
/** And after 'one that': 'is small, with a striped tail tip', 'has a striped tail tip'. */
const thatSays = (species: SpeciesId, g: Genes): string => {
  // One to breed from may carry its colour at either end.
  const colours = [...new Set((g.coat ?? []).flatMap((c) => (c ? [COPY_NAME[c]] : [])))], [is, looks] = isAndHas(species, g, TRAITS.filter((t) => t !== 'coat')), has = [...(colours.length ? [`some ${colours.join(' and ')}`] : []), ...looks]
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
    { key: 'temper', name: 'Escapes', way: way(s.out), good: s.out < 1, why: said('How soon it gets out', 'out') },
    { key: 'pen', name: 'Pen', way: s.pen ? -1 : 0, good: true, why: s.pen ? '1 square smaller each way.' : `It wants the pen of any ${kind}.` },
    { key: 'eggs', name: 'Eggs', way: s.eggs > 3 ? 1 : 0, good: true, why: s.keep > 1 ? 'Lays 4 eggs, you keep 2.' : s.eggs > 3 ? 'Lays 4 eggs, you keep 1.' : 'Lays 3 eggs, you keep 1.' },
  ]
}
/** What each trait is for, under its name on the page of the animal he wants. */
export const TRAIT_FOR: Readonly<Record<Trait, string>> = {
  size: 'Big draws more and eats more, small wants a smaller pen.', coat: 'A unique color mix counts as a new kind: more guests.', marking: 'Guests like it, but nobody sees it over a moat.',
  crown: 'Guests like it, and it gets out sooner.', voice: 'Near resorts: high is good, deep is bad.',
  temper: 'Fierce animals cannot be ridden.', build: 'Stout eats more and sells for more.', brood: 'More eggs to choose from.', glow: 'It shines in the dark, and guests come for it.',
}

/** One of so many, in words a person says. */
const NUMBER = ['', 'every egg', 'one egg in two', 'one egg in three', 'one egg in four', 'one egg in five', 'one egg in six', 'one egg in seven', 'one egg in eight', 'one egg in nine', 'one egg in ten']
export const oneIn = (n: number): string => NUMBER[n] ?? `1 egg in ${n < 40 ? n : Math.round(n / 10) * 10}`

/** What is another kind's by nature: whose, and how one of them comes to show it all over, which is what the laboratory's jar is filled from. */
function lends(kind: string, { copy, donor }: Missing, species: SpeciesId): string {
  const what = copySays(species, copy, 2)
  if (!donor) return `Only a jar somebody sends us gives a ${kind} ${what}.`
  const other = animalName(donor.species).toLowerCase(), [a, b] = donor.have
  return a && b ? `For ${what}: breed ${a} with ${b} for the DNA sample.`
    : a ? `For ${what}: breed ${a} with a ${other} that has it.`
      : `For ${what}: breed a ${other} that has it, for the DNA sample.`
}
/** The next step toward the animal he wants, in a line; `short`: that step alone, without the one after it. `lab`: the hatchery is ours, and the laboratory in it. */
export function stepSays(s: Step, species: SpeciesId, lab: boolean, short = false): string {
  const kind = animalName(species).toLowerCase()
  const lacks = (m: Missing): string => {
    const is = m.trait === 'coat' ? `has some ${COPY_NAME[m.copy]}` : does(species, m.copy, 1)
    return m.from === 'sale' ? `Buy the ${kind} for sale: it ${is}.` : m.from === 'jar' ? `${lab ? 'The lab' : 'A breeding zone’s lab'} can make one that ${is}.`
      : m.from === 'sent' ? `For sale next month: a ${kind} that ${is}.`
      : m.from === 'kind' ? `Let the dealer find a ${kind} that ${is}.` : lends(kind, m, species)
  }
  switch (s.kind) {
    case 'here': return s.who.at.kind === 'egg' ? `${s.who.name} matches your design.` : `${s.who.name} matches your design.`
    case 'two': return `Needs a pair: buy a ${kind}.`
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
  return `${parts.length === 2 ? 'Both' : 'All'} at once: ${parts.map((p) => `${name(p.trait)} ${oneIn(p.oneIn)}`).join(', ')}.`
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
  return `All of it: about ${n}${!was ? '' : 'gone' in was ? `, and it was ${was.days} with ${was.gone} here` : 'waits' in was ? `, for ${was.waits} has to grow first` : `, for the last eggs were no nearer`}.`
}

/** What he breeds toward, where he chooses it (breedUi.ts goalHtml); and what the first step is while there is no nest anywhere. */
export const WISH_SAYS = {
  toward: 'Breed toward', choose: 'Choose an animal',
  nest: (m: string): string => `It begins in your breeding zone, or in a nursery for ${m}.`,
} as const

/** Of the animals for sale (day-4, D146: taller horns were there on the one day he was too poor for them, and nothing had said that it was one day). */
export const SALE_SAYS = {
  till: (months: number | null): string => (months === null ? 'stays until bought' : months === 0 ? 'this month only' : months === 1 ? 'this month and next' : `here for ${months + 1} months`),
  again: 'The like of it comes now and then, by chance.',
  find: (species: SpeciesId, copy: Copy, m: string): string => `Have the dealer find another that ${does(species, copy, 1)}, ${m}`,
  finds: 'The one you asked for comes next month.',
  step: (name: string, it = false): string => (it ? `This is ${name}` : `A step to ${name}`),
} as const

/** What a guest at the rail says of one of a breed. */
export const BREED_QUOTE = (breed: string): string => `So that is ${ONE_OF(breed)}.`

/** Under the next step, what it wants of him now: where the two stand to each other. */
export const WAY_SAYS = {
  laying: (when: string): string => `Eggs ${when}.`,
  together: 'Pair them',
  apart: (a: string, b: string): string => `${a} cannot see ${b}: move one.`,
  watched: (hunter: string, who: string): string => `No eggs while ${hunter} can see ${who}: plant a hedge between.`,
  house: 'Build a nursery in their zone.',
  stand: (name: string): string => `${name} needs a pen its mate can see.`,
} as const

export const SAY_BREED = {
  /** The dealer, as he is paid to look for one: nothing had answered till the morning after (day-2, 2026-12-25). */
  asked: (kind: string, is: string): string => `A ${kind} for sale next month: ${is}.`,
  /** Two of a kind stand in sight of each other, and there is nowhere for an egg. */
  nursery: (a: string, b: string): string => `Build a nursery: ${a} and ${b} can breed.`,
  /** The same two, and a hunter that looks at one of them (R310): what stops them, and the way out. */
  watched: (a: string, b: string, hunter: string, seen: string): string => `${hunter} sees ${seen}: with a hedge between, ${a} and ${b} would lay.`,
  /** Two of a kind and a nursery, and a house or a wood between the two. */
  apart: (a: string, b: string): string => `To breed, ${a} and ${b} must be in view of each other.`,
  noPair: 'A nursery lets 2 of a kind have babies.',
  /** The first clutch: they differ in size alone. */
  first: (a: string, b: string): string => `${a} and ${b} laid 3 eggs: choose 1 to hatch.`,
  /** The rule, once, when the first marking shows (11 section 4). */
  rule: 'One egg has a weak pattern: breed two like it for a full one.',
  /** After the first one kept: the page of the animal he wants. */
  hatched: (name: string, looks: string): string => `${name} has hatched: ${looks.charAt(0).toLowerCase()}${looks.slice(1)}.`,
  /** A trait nobody had named till now, as it shows in one of the shells: said once of each. */
  met: (species: SpeciesId, t: Trait, c: Copy): string => t === 'crown' ? `One egg has ${copySays(species, c, 1)}, more than either parent.`
    : t === 'coat' ? `One egg is ${COPY_NAME[c]}: body and back take the parents’ colours.`
      : c === 'fierce' ? 'One egg is fierce: it will draw more and get out more.' : c === 'gentle' ? 'One egg is gentle: it can be ridden, and leaves fences alone.'
        : c === 'deep' ? 'One egg has a deep voice: keep it away from resorts.' : c === 'high' ? 'One egg has a high voice, which resorts like near them.'
          : t === 'brood' ? 'One egg has a red throat, and will lay four at once.'
            : c === 'stout' ? 'One egg is stout: it eats more and sells for more.' : c === 'lean' ? 'One egg is lean: it eats less and sells for less.' : 'One egg has a shining belly: guests will come for it.',
  lamp: { title: (a: string, b: string): string => `${a} and ${b}’s eggs`, keep: 'Keep', others: (paid: string, n: number): string => (n === 1 ? `The other is sold for ${paid}.` : `The others are sold for ${paid} each.`), twice: 'Keep 2.', waits: 'Choose before they hatch, or the nurse will.' },
  swap: (name: string): string => `It takes ${name}'s pen and mate, and ${name} goes into a crate.`,
  nurse: (n: number, paid: string): string => `I chose for you and sold ${n === 1 ? 'the other' : 'the others'} for ${paid}.`,
  nearest: (name: string, called: string, looks: string): string => `${name} has hatched, the nearest yet to ${called}: ${looks.charAt(0).toLowerCase()}${looks.slice(1)}.`,
} as const

/** The animal he drew himself, on its own card (hisOwn.ts, R392): an egg that has all of it, out of its shell, grown. The egg does not say who is in there: he sees it at the lamp. */
export const SAY_OWN = {
  who: 'Head nurse',
  head: (m: HisOwn): string => (m.kind === 'egg' ? `${m.of[0]} and ${m.of[1]}’s eggs` : m.name),
  says: (m: HisOwn): string => m.kind === 'egg' ? 'One of these eggs matches your design.'
    : m.kind === 'grown' ? 'Grown up: needs a pen.'
      : m.name === m.drawn ? 'Your design has hatched.' : `The ${m.drawn} you drew has hatched, and hangs on the wall.`,
  go: (m: HisOwn): string => (m.kind === 'egg' ? 'Show me' : 'Show me'), later: 'Later',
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
  small: 'A seaside hotel', big: 'The state fair', stripes: 'A football team', spots: 'A fire station', back: 'The harbor police', mask: 'The opera house', crest: 'A hat shop', horns: 'A cattle farmer',
  frill: 'The theater', plates: 'The armor museum', ruff: 'A portrait painter', high: 'The town choir', deep: 'The lighthouse', gentle: 'A retirement home', fierce: 'A scrapyard', lean: 'A dog track',
  stout: 'A ski village', red: 'A bird club', sand: 'A desert hotel', rust: 'A duchess', moss: 'A golf club', slate: 'A lavender farm', ochre: 'A taxi company', ash: 'A bride',
  petting: 'A petting zoo', museum: 'The history museum', circus: 'A circus', chase: 'A stunt school', burglars: 'A bank', jungle: 'A botanical garden', masque: 'A dance school', duel: 'A sword-fighting school',
  knights: 'A castle', racing: 'A racing stable', quartet: 'A string quartet', saddle: 'A riding school', trophy: 'A big game hunter', film: 'A film company', bedtime: 'A children’s show', opera: 'The opera house',
  coronation: 'A small kingdom', cartoon: 'A cartoonist', aquarium: 'The aquarium',
}
/** What an order asks for, as a person says it: 'small and gentle', 'striped all over'. */
export function askedSays(species: SpeciesId, wants: readonly Asked[]): string {
  const w = wants.map(([t, c]) => (t === 'coat' ? COPY_NAME[c] : t === 'crown' ? `${MANY.has(c as Crown) ? '' : 'a '}large ${CROWN[c as Crown]}` : copySays(species, c, 2)))
  return w.length > 1 ? `${w.slice(0, -1).join(', ')} and ${w.at(-1)}` : w[0]!
}
export const WHOM_SAYS = (w: Whom): string => (w === 'any' ? 'Any kind' : w === 'hunter' ? 'A hunter' : w === 'grazer' ? 'A plant-eater' : cap(`a ${animalName(w).toLowerCase()}`))
export const SAY_ORDER = {
  first: (from: string): string => `${from} wants to buy an animal: see Orders.`,
  /** One that the animal he has drawn would do for (R373): as it comes, and on the board. */
  like: (from: string, name: string): string => `${from} would buy one like ${name}: the letter is on the board.`,
  drawn: (name: string): string => `Your design “${name}” fits: breed it.`,
  sent: (name: string): string => `${name} is on its way.`,
  fits: (name: string, from: string): string => `${name} is grown up: sell it to ${from.charAt(0).toLowerCase()}${from.slice(1)}.`,
  none: 'Nobody here shows that yet.',
  over: (m: string): string => `Pays ${m} extra`,
  /** Under every order (day-5, D233: "The card does not say how to say no"). */
  no: 'Decline',
  empty: 'No orders',
} as const
export const SAY_LAB = {
  /** The first jar, before and after the hatchery is ours. */
  jarFar: (name: string, what: string): string => `DNA sample from ${name}: ${what}. Use it in a breeding zone.`,
  jarHere: (name: string, what: string): string => `DNA sample from ${name}: ${what}. The lab can add it to an egg.`,
  jarSent: (c: Copy): string => (c === 'pale' ? 'New DNA sample: glowing belly.' : `New DNA sample: ${COPY_NAME[c]}.`),
  // Owner's wording, 2026-12-17, kept verbatim (docs/owner-notes.md): what the laboratory says of itself.
  dart: 'What, you thought we could clone dinosaurs with zero idea of what we’re doing? Oh, no no no. They say biology is like throwing darts blindfolded but we know at least something!',
  extra: (what: string): string => `Bonus trait: ${what}.`,
  far: 'Buy a breeding zone to use the lab.',
  /** The hatchery is ours, and an egg is on a lamp. */
  open: 'The lab can give an egg a new color.',
  /** Before it is paid for (breeds-2: "$10M for a shining belly: did it work?"). */
  oneGlow: 'Breed two of these: 1 egg in 4 glows.',
  /** Over the eggs on the lamps, and under one that has had its jar (day-4, D167: it went grey, and nothing said why). */
  one: 'Only one DNA sample per egg', had: 'DNA sample added',
  noEggs: 'No eggs in the incubators.',
  write: (months: number): string => `It lies a month longer: ${months} in all.`,
  done: (months: number): string => `Hatches ${months === 1 ? 'next month' : `in ${months} months`}.`,
  borrowed: (species: SpeciesId): string => `No ${animalName(species).toLowerCase()} has it by nature, so it costs more.`,
  twin: (name: string, months: number): string => `Another ${name}, the same in all: ${months} ${months === 1 ? 'month' : 'months'} on the lamp.`,
  /** Paid for: the pair's next clutch, all of it. */
  nudge: (what: string): string => `Set for the next eggs: ${what}.`,
} as const
/** A sample's label. */
export const jarSays = (t: Trait, c: Copy): string => (t === 'coat' ? `${COPY_NAME[c]} coat` : COPY_NAME[c])
export const SAY_BREEDS = {
  ready: (names: readonly string[]): string => `${list(names.slice(0, 3))} share 3 traits: name your new breed.`,
  /** `door`: a nursery stands, and there it is (D390; breedBoard.ts). */
  named: (name: string, door: boolean): string => `${name} is a breed now${door ? ', and painted over the door' : ''}: guests come for each one.`,
} as const

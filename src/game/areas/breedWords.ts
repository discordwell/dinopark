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
/** A breed by the name he gave it, which may have its own article (day-5, D253: "The THE HOURS"); and one of them. */
const hasThe = (name: string): boolean => /^the\s/i.test(name)
export const THE_BREED = (name: string): string => (hasThe(name) ? name : `The ${name}`)
export const ONE_OF = (name: string): string => (hasThe(name) ? `one of ${name}` : `a ${name}`)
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
  size: 'Big draws more and eats more. Small wants a smaller pen.', coat: 'Two colours nobody has seen draw like a first.', marking: 'Guests like it. Nobody sees it over a moat.',
  crown: 'Guests like it. Pride tries the fence.', voice: 'Deep is heard far off, by its young and by whoever sleeps near. High is nice to wake to.',
  temper: 'Gentle can be ridden. A fierce hunter draws more, and gets out more.', build: 'Stout eats more and sells for more.', brood: 'More eggs to choose from.', glow: 'Guests come for it at dusk.',
}

/** One of so many, in words a person says. */
const NUMBER = ['', 'every egg', 'one egg in two', 'one egg in three', 'one egg in four', 'one egg in five', 'one egg in six', 'one egg in seven', 'one egg in eight', 'one egg in nine', 'one egg in ten']
export const oneIn = (n: number): string => NUMBER[n] ?? `one egg in ${n < 40 ? n : Math.round(n / 10) * 10}`

/** What is another kind's by nature: whose, and how one of them comes to show it all over, which is what the laboratory's jar is filled from. */
function lends(kind: string, { copy, donor }: Missing, species: SpeciesId): string {
  const lead = `No ${kind} ${does(species, copy, 2)} by nature.`
  if (!donor) return `${lead} Only a jar somebody sends us has that.`
  const other = animalName(donor.species).toLowerCase(), [a, b] = donor.have, then = 'one egg in four shows it all over, and its sample is ours.'
  return a && b ? `${lead} ${a} with ${b}: ${then}`
    : a ? `${lead} ${a} has a little of it. With another ${other} like it, ${then}`
      : `${lead} A ${other} can have it. With two that show a little, ${then}`
}
/** The next step toward the animal he wants, in a line; `short`: that step alone, without the one after it. `lab`: the hatchery is ours, and the laboratory in it. */
export function stepSays(s: Step, species: SpeciesId, lab: boolean, short = false): string {
  const kind = animalName(species).toLowerCase()
  const lacks = (m: Missing): string => {
    const is = m.trait === 'coat' ? `has any ${COPY_NAME[m.copy]} on it` : does(species, m.copy, 1), none = `Nobody here ${is} yet.`
    return m.from === 'sale' ? `The ${kind} for sale ${is}. Buy it.` : m.from === 'jar' ? `${none} The laboratory can write it${lab ? '' : ', once the hatchery is ours'}.`
      : m.from === 'sent' ? `The dealer has found a ${kind} that ${is}. It is here tomorrow.`
      : m.from === 'kind' ? `${none} Ask the dealer for one.` : lends(kind, m, species)
  }
  switch (s.kind) {
    case 'here': return s.who.at.kind === 'egg' ? `It is on the lamp: ${s.who.name}.` : `${s.who.name} is the one.`
    case 'two': return `It takes two. Buy a ${kind}.`
    case 'missing': return lacks(s.what)
    case 'pair': {
      const small = [s.a, s.b].filter((o) => o.wait > 0), one = small[0]
      const pair = `${s.a.name} with ${s.b.name}${one ? `, once ${small.length > 1 ? 'both are' : one.at.kind === 'egg' ? 'that is hatched and' : `${one.name} is`} grown` : ''}`
      // What nobody here has is said first, for one click brings it; the pair is what goes on meanwhile. On the strip there is room for one of the two.
      if (s.besides && short && (s.besides.from === 'sale' || s.besides.from === 'kind')) return lacks(s.besides)
      const first = s.besides && !short ? `${lacks(s.besides)} Meanwhile, ` : ''
      const help = s.help && !short ? ` The laboratory can make that ${oneIn(s.help.oneIn)}.` : ''
      // The chance of all of it at once gets smaller the more is asked for: beside it stands the egg that comes nearer (breeds-1, breeds-3: "one in 16", then "one in 60", after things had got better).
      if (!s.first && s.nearer) return `${first}${pair}: ${oneIn(s.nearer.oneIn)} has ${s.nearer.has} of its ${s.nearer.of} marks, nearer than anybody here. All of it at once is ${oneIn(s.oneIn)}.${help}`
      if (!s.first) return `${first}${pair}: ${oneIn(s.oneIn)}.${help}`
      const that = thatSays(species, s.first), to = s.then?.with
      return `${first}${first ? 'first' : 'First'} ${s.then && !to ? `two like this: one that ${that}` : `one that ${that}`}. ${pair}, ${oneIn(s.oneIn)}.${help}${s.then && !short ? ` Then ${to ? to.name === s.a.name || to.name === s.b.name ? `back with ${to.name}` : `with ${to.name}` : 'those two together'}: ${oneIn(s.then.oneIn)}.` : ''}`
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
  return `All of it: about ${n}, as we are going.${!was ? '' : 'gone' in was ? ` It was ${was.days} with ${was.gone} here.` : 'waits' in was ? ` It was ${was.days}, but ${was.waits} is nearer than anybody, and has to grow first.` : ` It was ${was.days}: the last eggs were no nearer.`}`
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
export const BREED_QUOTE: readonly ((breed: string) => string)[] = [(b) => `So that is ${ONE_OF(b)}.`, (b) => `Nobody else has ${ONE_OF(b)}. I asked.`, (b) => `My cousin said ${THE_BREED(b).replace(/^The /, 'the ')} first, and lunch after.`]

/** Under the next step, what it wants of him now: where the two stand to each other. `tonight`: they lay already. */
export const WAY_SAYS = {
  laying: (when: string): string => `They are at it. Eggs ${when}.`,
  together: 'Put them together',
  apart: (a: string, b: string): string => `${a} cannot see ${b} from there. Move one of them.`,
  watched: (hunter: string, who: string): string => `${hunter} can see ${who}. Trees or a hedge between them.`,
  house: 'There is no nursery where they are.',
  stand: (name: string): string => `${name} wants a pen in sight of the other.`,
} as const

export const SAY_BREED = {
  /** The dealer, as he is paid to look for one: nothing had answered till the morning after (day-2, 2026-12-25). */
  asked: (kind: string, is: string): string => `The dealer is looking for a ${kind} that is ${is}. He has one for us tomorrow: it will be for sale here, among the new animals.`,
  /** Two of a kind stand in sight of each other, and there is nowhere for an egg. */
  nursery: (a: string, b: string): string => `${a} and ${b} can see each other, and I think they like what they see. Build a nursery here and there will be eggs.`,
  /** The same two, and a hunter that looks at one of them (R310): what stops them, and the two ways out. */
  watched: (a: string, b: string, hunter: string, seen: string, build: boolean): string => `${a} and ${b} like what they see. But ${hunter} can see ${seen}, and nobody sits on eggs for that. A row of trees or a hedge between them would do, or another place for one of them.${build ? ' Then a nursery.' : ''}`,
  /** Two of a kind and a nursery, and a house or a wood between the two. */
  apart: (a: string, b: string): string => `${a} and ${b} have never met: they cannot see each other from there. Move one to where it sees the other, and there will be eggs.`,
  noPair: 'Nobody here has a mate. Two of a kind that see each other, and a nursery near them, and there will be eggs.',
  /** The first clutch: they differ in size alone. */
  first: (a: string, b: string): string => `${a} and ${b} have laid. Three eggs, and we can raise one of them. Hold them to the lamp and see who is in there.`,
  /** The rule, once, when the first marking shows (11 section 4). */
  rule: 'One of these has a mark on its tail. It got that from one parent. Put two like it together, and one egg in four is marked all over.',
  /** After the first one kept: the page of the animal he wants. */
  want: (name: string | null): string => `${name ? `${name} is out of its shell. ` : ''}What would you make next, if you could choose? Draw me the animal, and I will tell you who to put with whom.`,
  /** A trait nobody had named till now, as it shows in one of the shells: said once of each. */
  met: (species: SpeciesId, t: Trait, c: Copy): string => t === 'crown' ? `One of these has more to show for itself than either parent: ${copySays(species, c, 1)}. That runs in families too.`
    : t === 'coat' ? `There is ${COPY_NAME[c]} in one of those shells. They take the colours their parents wear, one on the body and the other down the back.`
      : c === 'fierce' ? 'Listen to that one kick. Fierce parents, fierce young, and a fence is only a fence.' : c === 'gentle' ? 'One of these has not moved since it was laid. It is asleep. Gentle ones let themselves be ridden, and leave a fence alone.'
        : c === 'deep' ? 'Something in there is humming, and the table hums with it. A deep voice is heard a long way off, by its young and by whoever wants to sleep.' : c === 'high' ? 'Somebody is singing in there already. People will want a window over that one.'
          : t === 'brood' ? 'One of these has a red throat coming. They lay four, and one that is red all through lets you keep two.'
            : c === 'stout' ? 'It takes two of us to turn this one. Stout ones eat for it, and every other park wants them.' : c === 'lean' ? 'This one weighs nothing at all. Lean ones eat little, and fetch little.' : 'Put out the lamp a moment. It shines by itself.',
  lamp: { title: (a: string, b: string): string => `${a} and ${b}'s`, keep: 'Keep this one', others: (paid: string, n: number): string => (n === 1 ? `The other goes to another park, for ${paid}.` : `The others go to other parks, ${paid} each.`), twice: 'Two of these may stay.', waits: 'Choose any time today, or I shall.' },
  swap: (name: string): string => `It takes ${name}'s pen, with the fence round it, and ${name}'s mate. ${name} goes into a crate, and the fence stays here.`,
  nurse: (n: number, paid: string): string => `You were busy, so I chose. ${n === 1 ? 'The other went' : 'The others went'} to another park for ${paid}.`,
  nearest: (name: string, called: string, looks: string): string => `${name} is out. ${looks}: the nearest we have been to ${called}.`,
} as const

/** The animal he drew himself, on its own card (hisOwn.ts, R392): an egg that has all of it, out of its shell, grown. The egg does not say who is in there: he sees it at the lamp. */
export const SAY_OWN = {
  who: 'The head nurse',
  head: (m: HisOwn): string => (m.kind === 'egg' ? `${m.of[0]} and ${m.of[1]}'s` : m.name),
  says: (m: HisOwn): string => m.kind === 'egg' ? 'Come to the lamp when you have a moment. Walk, please. You would wake it.'
    : m.kind === 'grown' ? 'Grown, and every bit of it as you drew it. Where is it to live?'
      : m.name === m.drawn ? 'Here it is, just as you drew it. I have put it on the wall.' : `Here it is: the ${m.drawn} you drew. I have put it on the wall.`,
  go: (m: HisOwn): string => (m.kind === 'egg' ? 'To the lamp' : 'Go and see'), later: 'Later',
  /** The laboratory has just written in the last of it. */
  written: (name: string): string => `Then that is ${name} in there. All of it. Nobody breathe on the lamp.`,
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

// ---------------------------------------------------------------- orders (R292): who asks, and why

/** Whoever asks for one thing, by what it is; and for two or three, by the order's own name. Each has a reason, and is a person. */
export const ORDER_FROM: Readonly<Record<string, { readonly from: string; readonly says: string }>> = {
  small: { from: 'A seaside hotel', says: 'The last one we had did not fit in the lift.' },
  big: { from: 'The state fair', says: 'We pay by the yard. Bring yards.' },
  stripes: { from: 'A football club', says: 'We are the Tigers. Something has to run out before the match.' },
  spots: { from: 'Fire Station Nine', says: 'Our dalmatian has retired. He was very good.' },
  back: { from: 'The harbour police', says: 'Dark on top, please. From above, the gulls should think it is a wave.' },
  mask: { from: 'The opera house', says: 'There is a ball in act two, and everybody comes masked.' },
  crest: { from: 'A hat shop', says: 'For the window. It need not wear a hat, only look as if it had one.' },
  horns: { from: 'A cattle baron', says: 'My father had the widest horns in the county over his gate. I want them walking about.' },
  frill: { from: 'The theatre royal', says: 'We are doing a queen with a great collar, and the actress has a cold.' },
  plates: { from: 'The armour museum', says: 'Nobody looks at the suits any more. They would look at this.' },
  ruff: { from: 'A portrait painter', says: 'I only paint ruffs. I have run out of dukes.' },
  high: { from: 'The town choir', says: 'We have lost a soprano. The spring concert is on Sunday.' },
  deep: { from: 'The lighthouse', says: 'The foghorn is broken and the parts are in Norway.' },
  gentle: { from: 'Sunnyside home', says: 'Something to look at that looks back kindly.' },
  fierce: { from: 'A scrapyard', says: 'Burglars. Twice. The dog helped them carry.' },
  lean: { from: 'A dog track', says: 'The greyhounds have stopped trying.' },
  stout: { from: 'A ski village', says: 'To pull the sleigh down the main street, and be patted.' },
  red: { from: 'The bird society', says: 'We were told it has a red breast. Do not tell our members the rest.' },
  sand: { from: 'A desert hotel', says: 'It should match the dunes. Everything here has to.' },
  rust: { from: 'A duchess', says: 'Something red, to go with the carpet.' },
  moss: { from: 'A golf club', says: 'Green, so that it does not show on the ninth.' },
  slate: { from: 'A lavender farm', says: 'Violet. People will think they have been in the sun.' },
  ochre: { from: 'A taxi firm', says: 'Yellow. We will put a sign on its back.' },
  ash: { from: 'A bride', says: 'White. My mother has said yes to everything else.' },
  petting: { from: "A children's farm", says: 'Small and gentle. The last one sat on the tea tent.' },
  museum: { from: 'The history museum', says: 'Big and stout, to stand by the door. The bones have been a disappointment.' },
  circus: { from: 'A circus', says: 'Spotted, and good with people. The clowns are frightened already.' },
  chase: { from: 'A stunt school', says: 'A striped one, lean and quick. They have to believe it could catch them.' },
  burglars: { from: 'A bank', says: 'Fierce, with a voice one hears through a vault door.' },
  jungle: { from: 'A botanical garden', says: 'Striped and big, to stand among the bamboo. We have rather a lot of bamboo.' },
  masque: { from: 'A smuggler', says: 'Small, with a mask. For my nephew. He likes masks.' },
  duel: { from: 'A fencing school', says: 'A great frill and a temper. We have grown careless about our guard.' },
  knights: { from: 'A castle', says: 'Plates like a gatehouse and a dark back. The moat is empty and people ask.' },
  racing: { from: 'A racing stable', says: 'Lean, with stripes one can tell from the stand.' },
  quartet: { from: 'A string quartet', says: 'Small, with a high voice. Our cellist will not hear of a singer.' },
  saddle: { from: 'Our own head groom', says: 'Big and gentle. A friend of mine has a school for nervous riders.' },
  trophy: { from: 'The big game hunter', says: 'Fierce, with a ruff like a lord mayor. I want to be looked at like that at breakfast.' },
  film: { from: 'A film company', says: 'Big, striped, and a voice that rattles the cinema. It is the villain.' },
  bedtime: { from: "Children's television", says: 'Small, gentle and spotted. It says good night to four million people.' },
  opera: { from: 'The opera house', says: 'Deep, stout and big. We have a dragon to cast, and the tenor does not want to share.' },
  coronation: { from: 'A small kingdom', says: 'A big one with a great frill, and gentle: the king is nine.' },
  cartoon: { from: 'A cartoonist', says: 'A great crest, spots, and a squeak. My publisher says nobody would believe it.' },
  aquarium: { from: 'The deep sea aquarium', says: 'A spotted one with a high voice, to call the visitors in. We have no money. We have something that shines, in a jar.' },
}
/** What an order asks for, as a person says it: 'small and gentle', 'striped all over'. */
export function askedSays(species: SpeciesId, wants: readonly Asked[]): string {
  const w = wants.map(([t, c]) => (t === 'coat' ? COPY_NAME[c] : t === 'crown' ? `${MANY.has(c as Crown) ? '' : 'a '}great ${CROWN[c as Crown]}` : copySays(species, c, 2)))
  return w.length > 1 ? `${w.slice(0, -1).join(', ')} and ${w.at(-1)}` : w[0]!
}
export const WHOM_SAYS = (w: Whom): string => (w === 'any' ? 'Any kind' : w === 'hunter' ? 'A hunter' : w === 'grazer' ? 'A plant-eater' : cap(`a ${animalName(w).toLowerCase()}`))
export const SAY_ORDER = {
  first: (from: string): string => `There is a letter for us that is not from the council. ${from} would like to buy an animal, and says which.`,
  /** One that the animal he has drawn would do for (R373): as it comes, and on the board. */
  like: (from: string, name: string): string => `${from} has written to us. What they want sounds a lot like ${name}. The letter is on the board.`,
  drawn: (name: string): string => `${name} will do, once there is one. So will a brother or sister that shows this.`,
  sent: (name: string): string => `${name} is packed, with a label and a blanket.`,
  fits: (name: string, from: string): string => `${name} is grown, and just what ${from.charAt(0).toLowerCase()}${from.slice(1)} wrote for. The letter is on the board.`,
  none: 'Nobody here shows that yet.',
  over: (m: string): string => `${m} over its price`,
  /** Under every order (day-5, D233: "The card does not say how to say no"). */
  no: 'No, thank you',
  empty: 'Nobody has written today. There is post in the morning.',
} as const
export const SAY_LAB = {
  /** The first jar, before and after the hatchery is ours. */
  jarFar: (name: string, what: string): string => `${name} shows ${what} as plainly as can be, so I took a swab. There is a laboratory at the hatchery with a drawer for just this. Then it can be written into any egg.`,
  jarHere: (name: string, what: string): string => `${name} shows ${what} as plainly as can be, so I took a swab. It is in the drawer now. Pick an egg, and we can write it in.`,
  jarSent: (c: Copy): string => (c === 'pale' ? 'A jar came with the thank-you letter. Put the light out and look at it. It can be written into an egg like any other.' : `The falconer found this under the net and would not say how he got it off its owner: ${COPY_NAME[c]}. It is in the drawer.`),
  // Owner's wording, 2026-12-17, kept verbatim (docs/owner-notes.md): what the laboratory says of itself.
  dart: 'What, you thought we could clone dinosaurs with zero idea of what we’re doing? Oh, no no no. They say biology is like throwing darts blindfolded but we know at least something!',
  extra: (what: string): string => `Now where did that come from? It has ${what} as well. I did not write that.`,
  far: 'The laboratory is in the hatchery, with a drawer for each of these.',
  /** The hatchery is ours, and an egg is on a lamp. */
  open: 'That long table in my hall is the laboratory. Six colours in jars, and more as ours show them. Take a jar and an egg, and it is written in before it hatches.',
  /** Before it is paid for (breeds-2: "$10M for a shining belly: did it work?"). */
  oneGlow: 'By itself that is only pale. Of two that have it, one egg in four shines at dusk.',
  /** Over the eggs on the lamps, and under one that has had its jar (day-4, D167: it went grey, and nothing said why). */
  one: 'One jar to an egg.', had: 'It has had its jar',
  noEggs: 'No egg is on a lamp. The next clutch can be written in.',
  write: (days: number): string => `It lies a day longer: ${days} in all.`,
  done: (days: number): string => `That is written in. ${days === 1 ? 'Tomorrow' : `In ${days} days`} we shall see it.`,
  borrowed: (species: SpeciesId): string => `No ${animalName(species).toLowerCase()} has it by nature. It costs more.`,
  twin: (name: string, days: number): string => `Another ${name}, the same to the last scale. ${days} days on the lamp.`,
  /** Paid for: the pair's next clutch, all of it. */
  nudge: (what: string): string => `Every egg of the next clutch: ${what}.`,
} as const
/** A sample's label. */
export const jarSays = (t: Trait, c: Copy): string => (t === 'coat' ? `${COPY_NAME[c]} coat` : COPY_NAME[c])
export const SAY_BREEDS = {
  ready: (names: readonly string[]): string => `${names.slice(0, 3).join(', ')}. Three, and anybody would know them for a family. A breed ought to have a name.`,
  /** `door`: a nursery stands, and there it is (D390; breedBoard.ts). */
  named: (name: string, door: boolean): string => `${THE_BREED(name)}. ${door ? 'I have had it painted over the door. ' : ''}People will come for every one of them now.`,
} as const

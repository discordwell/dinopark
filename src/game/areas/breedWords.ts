/**
 * Every word of breeding (docs/design/11 sections 4, 5 and 7; R290 to R293): a trait as a person sees it, what it does, the
 * next step toward the animal he wants, and what the nurse says once of each new thing. No word for a gene, no letter, no
 * percentage; a trait is named only once it has been met.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { NURSERY } from '../../core/data/areas.ts'
import { OWN_CROWN, SCALES, TRAITS, shown, statsOf, type Copy, type Crown, type Genes, type Scale, type Trait } from '../../core/data/genes.ts'
import type { Step } from '../../core/areas/goal.ts'
import { animalName } from '../../core/view/fbWords.ts'
import { cap, coatSays } from './broodWords.ts'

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
/** One thing an animal shows, as it is seen: 'a striped tail tip', 'a great frill'. */
export function copySays(species: SpeciesId, copy: Copy, n: 1 | 2): string {
  const crown = CROWN[copy as Crown]
  if (crown) {
    const own = OWN_CROWN[species] === copy, a = MANY.has(copy as Crown) ? '' : 'a '
    return n === 2 ? `${a}great ${crown}` : own ? `${a}taller ${crown}` : `${a}small ${crown}`
  }
  return SEEN[copy]?.[n - 1] ?? copy
}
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
    return s.map((x) => ({ trait, text: cap(copySays(species, x.copy, x.n)), n: x.n }))
  })
}
const MIDDLE: Readonly<Record<Scale, string>> = { size: 'Of middling size, from a small and a big one', voice: 'A middling voice, from a high and a deep one', temper: 'Of middling temper, from a gentle and a fierce one', build: 'Of middling build, from a lean and a stout one' }
/** The same as one line: 'small, with a striped tail tip'; 'like any other' where it shows nothing. */
export const lookSays = (species: SpeciesId, g: Genes, met: readonly Trait[]): string => rowsOf(species, g, met).map((r, i) => (i ? r.text.charAt(0).toLowerCase() + r.text.slice(1) : r.text)).join(', ') || 'Like any other'

/** The five figures against the usual animal of its kind: which way each points, whether that is good, and why. */
export interface Figure { readonly key: 'guests' | 'food' | 'temper' | 'pen' | 'eggs'; readonly name: string; readonly way: -1 | 0 | 1; readonly good: boolean; readonly why: string }
export function figuresOf(species: SpeciesId, g: Genes, hunts: boolean, met: readonly Trait[]): Figure[] {
  const s = statsOf(species, g, hunts), way = (n: number): -1 | 0 | 1 => (n > 1.001 ? 1 : n < 0.999 ? -1 : 0)
  const kind = animalName(species)
  /** The traits that move it, each by itself. */
  const by = (of: 'guests' | 'food' | 'out'): string => TRAITS.flatMap((t) => {
    if (!g[t]) return []
    const alone = statsOf(species, { [t]: g[t] } as Genes, hunts)[of], w = way(alone)
    return w === 0 ? [] : [`${w > 0 ? 'more' : 'less'} for ${met.includes(t) ? shown(g, t).map((x) => copySays(species, x.copy, x.n)).join(' and ') : 'something about it'}`]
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

/** The next step toward the animal he wants, in a line; `short`: that step alone, without the one after it. */
export function stepSays(s: Step, species: SpeciesId, met: readonly Trait[], short = false): string {
  const kind = animalName(species)
  switch (s.kind) {
    case 'here': return `${s.who.name} is the one.`
    case 'two': return `It takes two. Buy a ${kind}.`
    case 'missing': {
      const what = s.what.trait === 'coat' ? `any ${COPY_NAME[s.what.copy]} on it` : copySays(species, s.what.copy, 1)
      return s.what.from === 'sale' ? `The ${kind} for sale now has ${what}. Buy it.` : s.what.from === 'kind' ? `Nobody here has ${what} yet. There is another ${kind} for sale every other day.` : `No ${kind} has ${what} by nature. The laboratory can write it.`
    }
    case 'pair': {
      const pair = `${s.a.name} with ${s.b.name}`
      if (!s.first) return `${pair}: ${oneIn(s.oneIn)}.`
      const first = lookSays(species, s.first, [...met, ...(Object.keys(s.first) as Trait[])]), look = first.charAt(0).toLowerCase() + first.slice(1)
      return `First one that is ${look}: ${pair}, ${oneIn(s.oneIn)}.${s.then && !short ? ` Then ${s.then.with.name === s.a.name || s.then.with.name === s.b.name ? `back with ${s.then.with.name}` : `with ${s.then.with.name}`}: ${oneIn(s.then.oneIn)}.` : ''}`
    }
  }
}

export const SAY_BREED = {
  /** Two of a kind stand in sight of each other, and there is nowhere for an egg. */
  nursery: (a: string, b: string): string => `${a} and ${b} can see each other, and I think they like what they see. Build a nursery here and there will be eggs.`,
  noPair: 'Nobody here has a mate. Two of a kind that see each other, and a nursery near them, and there will be eggs.',
  /** The first clutch: they differ in size alone. */
  first: (a: string, b: string): string => `${a} and ${b} have laid. Three eggs, and we can raise one of them. Hold them to the lamp and see who is in there.`,
  /** The rule, once, when the first marking shows (11 section 4). */
  rule: 'One of these has a mark on its tail. It got that from one parent. Put two like it together, and one egg in four is marked all over.',
  /** After the first one kept: the page of the animal he wants. */
  want: (name: string): string => `${name} is out of its shell. What would you make next, if you could choose? Draw me the animal, and I will tell you who to put with whom.`,
  met: {
    size: '', marking: '',
    crown: 'One of these holds its head higher than its parents. That runs in families too.',
    coat: 'There is a colour in that shell no tin gave it. What a brush puts on stays on the one you painted. This will be handed down.',
    temper: 'Listen to that one kick. Fierce parents, fierce young, and fences are only fences.',
    voice: 'Somebody is calling in there, and I know that voice. It will have it all its life.',
    brood: 'A red throat, that one. They lay four, and a red one lets you keep two.',
    build: 'Heavy, this egg. Stout ones eat, and every other park wants them.',
    glow: 'Put out the lamp a moment. It shines by itself.',
  } as Readonly<Record<Trait, string>>,
  nurse: (n: number, paid: string): string => `You were busy, so I chose. ${n === 1 ? 'The other went' : 'The others went'} to another park for ${paid}.`,
  got: (name: string, called: string): string => `Here it is. ${name} is the ${called} you drew. I have put it on the wall.`,
  lamp: { title: (a: string, b: string): string => `${a} and ${b}'s`, keep: 'Keep this one', others: (paid: string, n: number): string => (n === 1 ? `The other goes to another park, for ${paid}.` : `The others go to other parks, ${paid} each.`), twice: 'Two of these may stay.', waits: 'Choose any time today, or I shall.' },
  full: `The yard holds ${NURSERY.room}. Somebody grown has to go before the next hatches.`,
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

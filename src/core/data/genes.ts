/**
 * What an animal is born with (notes/design/11 section 4; R290): nine traits, two copies of each, one from each parent.
 * One copy shows a little, two show fully, and nothing is hidden. One record of them goes wherever `coat` goes: the pen,
 * the egg, the young one, the crate, the night and its map. It holds only what differs from the usual animal of the kind,
 * so `{}` is a plain one and an animal with no record at all is one nobody has looked at yet (`genesOf`).
 *
 * This file is the record, its rules and its numbers; it draws nothing and says nothing. Whoever draws an animal reads
 * `lookOf`; the rules read `statsOf`; words are the screen's.
 *
 * Every number is a [guess] unless marked [tuned] (tools/areas/breeding.ts).
 */
import type { SpeciesId } from '../../contract/park.ts'
import { createRng, type Rng } from '../rng.ts'
import { coatOf, coatParts } from './coatMix.ts'

/** The traits in the order a card lists them. */
export const TRAITS = ['size', 'coat', 'marking', 'crown', 'voice', 'temper', 'build', 'brood', 'glow'] as const
export type Trait = (typeof TRAITS)[number]
/** Those anybody sees on a body: the page of the animal he wants draws them from the first, before one has been met (R302). */
export const DRAWN: readonly Trait[] = ['size', 'coat', 'marking', 'crown']

/**
 * What one copy of each trait can be; null is the usual animal of the kind.
 *
 * - `marking`: `back` is a dark back. One copy: at the tail (`back`: from the tail to the hips; `mask`: round the eyes). Two: all over.
 * - `crown`: on a kind that has it by nature (OWN_CROWN) its own, taller; on another kind it is grown where that kind has none.
 * - `brood`: a red throat. `glow`: a pale belly that shines at dusk.
 */
export const COPIES = {
  size: ['small', 'big'],
  coat: ['sand', 'rust', 'moss', 'slate', 'ochre', 'ash'],
  marking: ['stripes', 'spots', 'back', 'mask'],
  crown: ['crest', 'horns', 'frill', 'plates', 'ruff'],
  voice: ['high', 'deep'],
  temper: ['gentle', 'fierce'],
  build: ['lean', 'stout'],
  brood: ['red'],
  glow: ['pale'],
} as const satisfies Readonly<Record<Trait, readonly string[]>>
export type CopyOf<T extends Trait> = (typeof COPIES)[T][number]
export type Copy = CopyOf<Trait>
export type Marking = CopyOf<'marking'>
export type Crown = CopyOf<'crown'>
/** Two copies: from one parent and from the other. For the coat they are its body and its back. */
export type Pair<C extends string = Copy> = readonly [C | null, C | null]
export type Genes = { readonly [T in Trait]?: Pair<CopyOf<T>> }

/** The two of a trait that pull against each other: one copy of each and the animal looks usual. */
export const SCALES = { size: ['small', 'big'], voice: ['high', 'deep'], temper: ['gentle', 'fierce'], build: ['lean', 'stout'] } as const satisfies Partial<Record<Trait, readonly [string, string]>>
export type Scale = keyof typeof SCALES

export const copiesOf = (g: Genes | undefined, t: Trait): Pair => (g?.[t] ?? NONE) as Pair
const NONE: Pair = [null, null]

/** What it shows of a trait: each different copy once, and how many it has of it. Two different ones each show a little. */
export function shown(g: Genes | undefined, t: Trait): readonly { readonly copy: Copy; readonly n: 1 | 2 }[] {
  const [a, b] = copiesOf(g, t)
  if (a !== null && a === b) return [{ copy: a, n: 2 }]
  return [a, b].flatMap((c) => (c === null ? [] : [{ copy: c, n: 1 as const }]))
}
/** Of two different markings the one that is over the shoulders, for the tail has the other; a mask has a place of its own and takes neither. */
export function atShoulders(g: Genes | undefined): Marking | null {
  const laid = shown(g, 'marking').filter((s) => s.copy !== 'mask')
  return laid.length === 2 ? (laid[1]!.copy as Marking) : null
}
/** Copies of one thing: 0, 1 or 2. */
export const count = (g: Genes | undefined, t: Trait, copy: Copy): 0 | 1 | 2 => (shown(g, t).find((s) => s.copy === copy)?.n ?? 0)
/** Where it stands between the two ends of a scale: -2 (small, high, gentle, lean) to 2 (big, deep, fierce, stout). */
export const along = (g: Genes | undefined, t: Scale): number => count(g, t, SCALES[t][1]) - count(g, t, SCALES[t][0])

/**
 * How an animal is drawn and heard. Each marking and each crown has its own place on the body, so two never collide: of two
 * different markings the first is at the tail and the second at the shoulders.
 */
export interface Look {
  /** -2 to 2 each: small to big, lean to stout, high to deep, gentle to fierce. */
  readonly size: number
  readonly build: number
  readonly voice: number
  readonly temper: number
  /** 1: a little; 2: fully. */
  readonly markings: readonly { readonly what: Marking; readonly n: 1 | 2 }[]
  /** `own`: the kind has it by nature, and this is that, taller. */
  readonly crowns: readonly { readonly what: Crown; readonly n: 1 | 2; readonly own: boolean }[]
  readonly throat: 0 | 1 | 2
  readonly glow: 0 | 1 | 2
  /** R451: how many people it has killed; on its sign alone. */
  readonly killed?: number
}
export const lookOf = (species: SpeciesId, g: Genes | undefined): Look => ({
  size: along(g, 'size'), build: along(g, 'build'), voice: along(g, 'voice'), temper: along(g, 'temper'),
  // A mask last: whatever is laid with it then has the tail.
  markings: shown(g, 'marking').map((s) => ({ what: s.copy as Marking, n: s.n })).sort((a, b) => Number(a.what === 'mask') - Number(b.what === 'mask')),
  crowns: shown(g, 'crown').map((s) => ({ what: s.copy as Crown, n: s.n, own: OWN_CROWN[species] === s.copy })),
  throat: count(g, 'brood', 'red'), glow: count(g, 'glow', 'pale'),
})
/** Cents a voice is bent by, from high to deep: a third of an octave or so at most, and a kind is still known by it. */
const VOICE_CENTS = [360, 180, 0, -200, -420] as const
export const centsOf = (l: Pick<Look, 'voice'>): number => VOICE_CENTS[l.voice + 2] ?? 0
export const voiceCents = (g: Genes | undefined): number => centsOf({ voice: along(g, 'voice') })
/** One of its blood: of everything it shows fully, a little. */
export const aLittle = (l: Look): Look => {
  const half = (n: number): number => Math.sign(n)
  return {
    size: half(l.size), build: half(l.build), voice: half(l.voice), temper: half(l.temper),
    markings: l.markings.slice(0, 1).map((m) => ({ ...m, n: 1 })), crowns: l.crowns.slice(0, 1).map((c) => ({ ...c, n: 1 })),
    throat: 0, glow: 0,
  }
}
/** What a body is cut by: two looks with the same are one body, however large it is, stands or sounds. '' for a kind's own. */
export const cutKey = (l: Look | undefined): string =>
  l ? `/${l.build}/${l.markings.map((m) => `${m.what}${m.n}`).join('+')}/${l.crowns.map((c) => `${c.what}${c.n}`).join('+')}/${l.throat}${l.glow}` : ''
/** The size it is drawn at, of its kind's, by day and at night (a fifth at most, R295). */
export const SIZE_DRAWN = 0.09
export const drawnScale = (g: Genes | undefined): number => 1 + SIZE_DRAWN * along(g, 'size')
/** The same, of what is seen of its genes. */
export const bornScale = (l: Look | undefined): number => 1 + SIZE_DRAWN * (l?.size ?? 0)

/** The crown each kind has by nature. */
export const OWN_CROWN: Readonly<Record<SpeciesId, Crown>> = {
  gallimimus: 'crest', stegosaurus: 'plates', triceratops: 'frill', diplodocus: 'plates', dilophosaurus: 'crest', velociraptor: 'ruff', tyrannosaurus: 'horns',
}
/**
 * The copies a kind has by nature: what animals that are bought or brought from the zoo may carry. Any other is another
 * kind's, and only the laboratory puts it there (borrow). Size, temper, build and brood are every kind's; glow is nobody's.
 */
const MARKED: Readonly<Record<SpeciesId, readonly Marking[]>> = {
  gallimimus: ['stripes', 'back'], stegosaurus: ['spots', 'back'], triceratops: ['spots', 'stripes'], diplodocus: ['back', 'stripes'],
  dilophosaurus: ['spots', 'mask'], velociraptor: ['stripes', 'mask'], tyrannosaurus: ['back', 'stripes'],
}
const HIGH: readonly SpeciesId[] = ['gallimimus', 'velociraptor', 'dilophosaurus', 'stegosaurus']
export function ofItsKind(species: SpeciesId, t: Trait): readonly Copy[] {
  switch (t) {
    case 'marking': return MARKED[species]
    case 'crown': return [OWN_CROWN[species]]
    case 'voice': return [HIGH.includes(species) ? 'high' : 'deep']
    case 'glow': return []
    default: return COPIES[t]
  }
}

// ---------------------------------------------------------------- where an animal's copies come from

/** A coat as it is written ('moss', 'moss+rust', nothing) read as copies: old coats, and what the zoo's brush put on. */
export function coatCopies(coat: string | null | undefined): Pair<CopyOf<'coat'>> | undefined {
  const p = coatParts(coat), tin = (c: string | null) => (COPIES.coat as readonly string[]).includes(c ?? '') ? (c as CopyOf<'coat'>) : null
  const pair = [tin(p.body), tin(p.back)] as const
  return pair[0] === null && pair[1] === null ? undefined : pair
}
/** The coat it was born with, as `coat` is written everywhere: undefined for a plain one. */
export const bornCoat = (g: Genes | undefined): string | undefined => coatOf({ body: g?.coat?.[0] ?? null, back: g?.coat?.[1] ?? null })

/**
 * What an animal gives its young: its copies, and for the coat the colours it wears, born with or painted (R278, R303). Three
 * fresh players painted two parents to see what would hatch, and all three named that among the best of the island.
 */
export function givesOf(a: { readonly genes?: Genes; readonly coat?: string }): Genes {
  const g = a.genes ?? {}
  if (a.coat === undefined || a.coat === bornCoat(g)) return g
  const { coat: _, ...rest } = g, worn = coatCopies(a.coat)
  return worn ? { ...rest, coat: worn } : rest
}

/** How many traits a bought animal differs in, by the draw: none, one, two or three, one copy each. */
const BOUGHT = [0.12, 0.45, 0.33, 0.1] as const
/** How often each is the one, against the others. */
const OFTEN: Readonly<Record<Trait, number>> = { size: 3, coat: 2, marking: 4, crown: 3, voice: 2, temper: 2, build: 2, brood: 1, glow: 0 }

/**
 * What an animal nobody bred was born with, from the seed and its key (its pen's id in the zoo): one or two traits, a
 * little of each. Animals bought in the zoo differ by it from the first day, and nobody says a word of it; a colour, which
 * the zoo would have to show, only one bought on the island has (`colours`), and only down its back.
 */
export function bornWith(seed: number, key: number | string, species: SpeciesId, colours = false): Genes {
  const rng = createRng(seed).fork(`born:${species}:${key}`)
  let roll = rng.next(), n = 0
  while (n < BOUGHT.length - 1 && roll >= BOUGHT[n]!) roll -= BOUGHT[n++]!
  const left = TRAITS.filter((t) => OFTEN[t] > 0 && (colours || t !== 'coat'))
  const out: { [T in Trait]?: Pair } = {}
  for (; n > 0; n--) {
    let at = rng.next() * left.reduce((m, t) => m + OFTEN[t], 0), i = 0
    while (i < left.length - 1 && at >= OFTEN[left[i]!]) at -= OFTEN[left[i++]!]
    const [t] = left.splice(i, 1) as [Trait]
    const of = ofItsKind(species, t)
    const copy = of[rng.int(of.length)]!
    out[t] = t === 'coat' ? [null, copy] : [copy, null]
  }
  return out as Genes
}

/** What an animal has: its record; or, for one from before there were any, its coat read as copies over what its seed gives it. */
export function genesOf(a: { readonly species: SpeciesId; readonly coat?: string; readonly genes?: Genes }, seed: number, key: number | string): Genes {
  if (a.genes) return a.genes
  const coat = coatCopies(a.coat)
  return { ...bornWith(seed, key, a.species), ...(coat ? { coat } : {}) }
}

/**
 * An egg of two parents: of each trait one of the one's copies and one of the other's, as the draw falls. For the coat, one
 * parent gives the body and the other the back (R278, which this makes general).
 */
export function childOf(a: Genes, b: Genes, rng: Rng): Genes {
  const out: { [T in Trait]?: Pair } = {}
  const [first, other] = rng.next() < 0.5 ? [a, b] : [b, a]
  for (const t of TRAITS) {
    const p = copiesOf(first, t)[rng.next() < 0.5 ? 0 : 1], q = copiesOf(other, t)[rng.next() < 0.5 ? 0 : 1]
    if (p !== null || q !== null) out[t] = [p, q]
  }
  return out as Genes
}
/** The four equal chances of one trait: what a mate's card draws as four little squares. */
export function chances(a: Genes, b: Genes, t: Trait): readonly Pair[] {
  const p = copiesOf(a, t), q = copiesOf(b, t)
  return [[p[0], q[0]], [p[0], q[1]], [p[1], q[0]], [p[1], q[1]]]
}

/**
 * What an egg may have of one trait, each as likely: the four chances; of a coat both ways round, since either parent may give the body (childOf), four of
 * them where that comes to the same, else eight. The pair's sheet showed one way round alone: it promised yellow ones with red backs, and the nest gave
 * a red one with a yellow back (day-2, 2026-12-25).
 */
export function eggsMay(a: Genes, b: Genes, t: Trait): readonly Pair[] {
  const four = chances(a, b, t)
  if (t !== 'coat') return four
  const n = new Map<string, { readonly pair: Pair; n: number }>()
  for (const [p, q] of four) for (const pair of [[p, q], [q, p]] as Pair[]) { const key = `${pair[0]}/${pair[1]}`, was = n.get(key); if (was) was.n++; else n.set(key, { pair, n: 1 }) }
  const all = [...n.values()], by = all.every((x) => x.n % 2 === 0) ? 2 : 1
  return all.flatMap((x) => Array.from({ length: x.n / by }, () => x.pair))
}

/** The record with one trait's copies put as given; a trait with two usual copies is not kept. */
export function withCopies(g: Genes, t: Trait, pair: Pair): Genes {
  const { [t]: _was, ...rest } = g
  return pair[0] === null && pair[1] === null ? (rest as Genes) : ({ ...rest, [t]: pair } as Genes)
}
/** One text for one body, whichever parent gave which: a drawing's key. '' for a plain one. The coat is not in it. */
export const lookKey = (g: Genes | undefined): string =>
  TRAITS.flatMap((t) => (t === 'coat' || !g?.[t] ? [] : [`${t}:${[...copiesOf(g, t)].map((c) => c ?? '-').sort().join(',')}`])).join(';')

// ---------------------------------------------------------------- an animal he wants

/** Copies of a trait an animal lacks of what is wanted, 0 to 2. A coat is wanted by its sides; the rest whichever parent gave which. */
export function lacks(want: Pair, have: Pair, t: Trait): 0 | 1 | 2 {
  if (t === 'coat') return (Number(want[0] !== have[0]) + Number(want[1] !== have[1])) as 0 | 1 | 2
  const left = [...have]
  let n = 0
  for (const c of want) { const i = left.indexOf(c); if (i < 0) n++; else left.splice(i, 1) }
  return n as 0 | 1 | 2
}
/** Copies an animal lacks of all that is wanted: 0 when it is the one. A trait not named in `want` may be anything. */
export const lacksOf = (want: Genes, have: Genes): number => (Object.keys(want) as Trait[]).reduce((n, t) => n + lacks(copiesOf(want, t), copiesOf(have, t), t), 0)
/** The share of a pair's eggs that are the one wanted: every trait falls by itself. */
export function shareMet(want: Genes, a: Genes, b: Genes): number {
  return (Object.keys(want) as Trait[]).reduce((m, t) => m * metShare(copiesOf(want, t), a, b, t), 1)
}
function metShare(want: Pair, a: Genes, b: Genes, t: Trait): number {
  const four = chances(a, b, t)
  // Either parent may be the one that gives the coat's body.
  if (t === 'coat') return four.reduce((n, [p, q]) => n + (Number(lacks(want, [p, q], t) === 0) + Number(lacks(want, [q, p], t) === 0)) / 8, 0)
  return four.filter((c) => lacks(want, c, t) === 0).length / 4
}

// ---------------------------------------------------------------- what the traits do

/** What one copy brings in guests, of what two do (R311): people cross the sea for stripes all over, not for a tail tip, and only breeding gives the one. */
const LITTLE = 0.3
/**
 * What two copies of each do to an animal, of the usual one's 1; one copy does half, but for the guests it draws (LITTLE).
 * His: "slightly different stats". [tuned: tools/areas/breeding.ts]
 */
export const TRAIT_DOES = {
  size: { big: { guests: 0.2, food: 0.25, out: 0.1 }, small: { guests: -0.1, food: -0.15 } },
  /** Lost behind a moat: a marking is seen from the rail. */
  marking: { guests: 0.2 },
  crown: { guests: 0.2, out: 0.15 },
  /** A fierce one draws more only where it hunts. */
  temper: { gentle: { guests: -0.08, out: -0.4 }, fierce: { guests: 0.2, out: 0.4 } },
  build: { stout: { food: 0.2, sells: 0.25 }, lean: { food: -0.15, sells: -0.15 } },
  brood: { food: 0.25 },
  /** Of a day's guests: many more at dusk, some fewer before noon. */
  glow: { guests: 0.1 },
} as const
/** Squares a pen's side is less for an animal small all over; no pen is under three. */
export const penLess = (g: Genes | undefined): 0 | 1 => (g?.size && along(g, 'size') === -2 ? 1 : 0)

/** An animal's figures against the usual one of its kind: 1 is the same. */
export interface Stats {
  readonly guests: number
  /** The part of `guests` a marking brings, which a moat takes. */
  readonly marking: number
  readonly food: number
  /** The chance that it gets out. */
  readonly out: number
  readonly sells: number
  /** Squares its pen's side is less. */
  readonly pen: 0 | 1
  /** Eggs in a clutch, and how many of them may be kept: the better of the two parents'. */
  readonly eggs: number
  readonly keep: number
}
export const CLUTCH = { eggs: 3, keep: 1 } as const

export function statsOf(species: SpeciesId, g: Genes | undefined, hunts: boolean): Stats {
  const half = (n: number): number => Math.abs(n) / 2, seen = (n: number): number => (Math.abs(n) === 1 ? LITTLE : half(n))
  const size = along(g, 'size'), temper = along(g, 'temper'), build = along(g, 'build')
  const S = size > 0 ? TRAIT_DOES.size.big : { ...TRAIT_DOES.size.small, out: 0 }
  const T = temper > 0 ? { ...TRAIT_DOES.temper.fierce, ...(hunts ? {} : { guests: 0 }) } : TRAIT_DOES.temper.gentle
  const B = build > 0 ? TRAIT_DOES.build.stout : TRAIT_DOES.build.lean
  const crown = shown(g, 'crown').reduce((n, s) => n + s.n, 0) / 2
  const looks = (t: 'crown' | 'marking'): number => shown(g, t).reduce((n, s) => n + seen(s.n), 0), marking = looks('marking')
  const throat = count(g, 'brood', 'red'), glow = seen(count(g, 'glow', 'pale'))
  return {
    guests: 1 + S.guests * seen(size) + TRAIT_DOES.marking.guests * marking + TRAIT_DOES.crown.guests * looks('crown') + T.guests * seen(temper) + TRAIT_DOES.glow.guests * glow,
    marking: TRAIT_DOES.marking.guests * marking,
    food: 1 + S.food * half(size) + B.food * half(build) + (TRAIT_DOES.brood.food * throat) / 2,
    out: Math.max(0.2, 1 + S.out * half(size) + TRAIT_DOES.crown.out * crown + T.out * half(temper)),
    sells: 1 + B.sells * half(build),
    pen: penLess(g),
    eggs: CLUTCH.eggs + (throat > 0 ? 1 : 0), keep: throat > 1 ? 2 : CLUTCH.keep,
  }
}

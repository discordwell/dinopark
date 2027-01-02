/**
 * Open range (R253): ground the player fences and stocks, whose animals breed and are eaten by 07's herd arithmetic
 * (its section 6), fed by the cells it takes in. A range is any joined shape of open ground, wood and water; its price
 * is its fence, so a square is cheap and a finger is dear; a range beside another takes in what is over the other's
 * keep, and the range that takes in the jeep yard's gate is the jeeps' and the hunters'.
 */
import { RANGE, heartOf, type Hearted } from '../data/areas.ts'
import { OPEN_GROUND } from '../data/frontBack.ts'
import { TRAITS, copiesOf, shown, type Copy, type Genes, type Trait } from '../data/genes.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { HUNTER, PREY, isHunterKind, type HunterKind, type PreyKind } from '../data/island.ts'
import { H, KIND, N, W, cellOf, ringOf, sideOf, xOf, yOf, type FbGround } from '../frontback/park.ts'
import { shadeOf } from './net.ts'
import { NOBODY_NAMED, guestsIn, namedIn, type Named } from './roamers.ts'
import { groundOf, gateCells } from './site.ts'
import { landOf, type Area, type Head, type Range } from './state.ts'

export const beside = (c: number): number[] => {
  const x = xOf(c), y = yOf(c), out: number[] = []
  if (x > 0) out.push(c - 1)
  if (x < W - 1) out.push(c + 1)
  if (y > 0) out.push(c - W)
  if (y < H - 1) out.push(c + W)
  return out
}

/** Every cell of the rectangle two corners span. */
export function rectCells(a: number, b: number): number[] {
  const x0 = Math.min(xOf(a), xOf(b)), x1 = Math.max(xOf(a), xOf(b)), y0 = Math.min(yOf(a), yOf(b)), y1 = Math.max(yOf(a), yOf(b))
  const out: number[] = []
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) out.push(cellOf(x, y))
  return out
}

/** A cell a fence may take in: open ground, wood or water that nothing stands on or runs over, a cell clear of every pen, and off the loop. */
export function rangeTakes(area: Area): (c: number) => boolean {
  const nearPens = new Set<number>()
  for (const p of area.site.pens) for (const c of ringOf(p.corner, sideOf(p))) nearPens.add(c)
  const { site } = area
  // The jeeps' gate is what a range is for; the riders' are not.
  const jeeps = new Set(heartOf(area).jeepGate?.flatMap(([x, y]) => [cellOf(x, y), cellOf(x, y + 1)]) ?? [])
  const shut = new Set([...(area.ride ?? []), ...gateCells(area).filter((c) => !jeeps.has(c))])
  const shade = area.sky ? shadeOf(area) : null
  return (c) => c >= 0 && !shade?.[c] && site.kind[c] === KIND.free && site.terrain[c] !== 'ridge' && !nearPens.has(c) && !shut.has(c)
}

/** The joined part of `cells` that holds the most of them (of equals, the one with the first cell). */
function largestPart(cells: ReadonlySet<number>): number[] {
  const seen = new Set<number>()
  let top: number[] = []
  for (const s of [...cells].sort((a, b) => a - b)) {
    if (seen.has(s)) continue
    const part = [s]
    seen.add(s)
    for (let i = 0; i < part.length; i++) for (const n of beside(part[i]!)) if (cells.has(n) && !seen.has(n)) { seen.add(n); part.push(n) }
    if (part.length > top.length) top = part
  }
  return top.sort((a, b) => a - b)
}

/** What a range's cells would be with `more` fenced in (what cannot be is gone round), or with `less` given back. */
export function reshaped(area: Area, id: number | null, more: readonly number[], less: readonly number[] = []): number[] {
  const takes = rangeTakes(area)
  const own = id === null ? [] : groundOf(area, id)?.cells ?? []
  const cells = new Set(own)
  for (const c of more) if (takes(c)) cells.add(c)
  for (const c of less) cells.delete(c)
  return largestPart(cells)
}

/** The sides of cells a fence stands on: between a cell of the range and one that is not (the site's edge too). */
export function fenceSides(cells: readonly number[]): number {
  const own = new Set(cells)
  let n = 0
  for (const c of cells) n += 4 - beside(c).filter((b) => own.has(b)).length
  return n
}

export const jeepGateCells = (area: Hearted): number[] => (heartOf(area).jeepGate ?? []).map(([x, y]) => cellOf(x, y))
/** The jeeps' gate opens into this range. */
export const atJeepGate = (area: Area, ground: Pick<FbGround, 'cells'>): boolean => jeepGateCells(area).some((c) => ground.cells.includes(c))

/** Two ranges share a fence. */
export const touching = (a: Pick<FbGround, 'cells'>, b: Pick<FbGround, 'cells'>): boolean => {
  const own = new Set(b.cells)
  return a.cells.some((c) => beside(c).some((n) => own.has(n)))
}

export interface RangeLand { readonly feeds: number; readonly cover: number; readonly water: boolean; readonly cells: number }
/** What the range's ground feeds, in small plant-eaters, and how many can hide in it. */
export function rangeLand(area: Area, cells: readonly number[]): RangeLand {
  const t = area.site.terrain
  const open = cells.filter((c) => t[c] === 'open').length, wood = cells.filter((c) => t[c] === 'forest').length
  const water = cells.some((c) => t[c] === 'water' || beside(c).some((n) => t[n] === 'water'))
  const feeds = (open * RANGE.feeds[landOf(area)] + wood * RANGE.forest) * (water ? RANGE.water : 1)
  return { feeds: Math.floor(feeds), cover: Math.floor(wood * RANGE.cover), water, cells: cells.length }
}

/** Heads of `kind` the range feeds (0 with no kind). */
export const holds = (land: RangeLand, kind: PreyKind | undefined): number => (kind ? Math.floor(land.feeds / PREY[kind].weight) : 0)

/** The keep the range's card suggests. */
export const suggestedKeep = (land: RangeLand, kind: PreyKind | undefined): number => Math.max(RANGE.keepLeast, Math.floor(holds(land, kind ?? 'gallimimus') / RANGE.keepDiv))

export interface HerdNight {
  readonly prey: number
  readonly hunters: number
  readonly born: number
  readonly eaten: number
  readonly young: number
  readonly starved: number
  readonly hungry: number
}

/**
 * A night of a range's life (07 section 6, its month; its numbers in island.ts PREY and HUNTER; "Timelines are compressed", the owner): the plant-eaters breed toward
 * what the ground feeds; each hunter eats, never the ones that hide; the fed have young; half of the unfed die. `named`: those among them that have a
 * name (R425): nothing eats them, and they do not go hungry.
 */
export function herdNight(prey: Head<PreyKind> | null, pack: Head<HunterKind> | null, land: RangeLand, named: Named = NOBODY_NAMED): HerdNight {
  const P = prey?.n ?? 0, R = pack?.n ?? 0, C = holds(land, prey?.kind)
  let born = 0, hungry = 0
  if (prey && P >= 2 && C > 0) {
    if (P <= C) born = Math.floor(PREY[prey.kind].b * P * (1 - P / C))
    else hungry = Math.ceil((P - C) / 2)
  } else if (P > C) hungry = P - C
  hungry = Math.min(hungry, P - named.prey)
  let eaten = 0, fed = 0
  if (pack && prey && (HUNTER[pack.kind].eats === 'large') === PREY[prey.kind].large) {
    const n = HUNTER[pack.kind].n
    eaten = Math.min(Math.ceil(n * R), Math.max(0, P - Math.max(land.cover, named.prey)))
    fed = Math.min(R, Math.floor(eaten / n))
  }
  const young = pack && fed >= 2 ? Math.floor(HUNTER[pack.kind].young * fed) : 0
  const unfed = R - fed, starved = Math.min(unfed - Math.floor(unfed / 2), R - named.pack)
  return { prey: Math.max(named.prey, P + born - hungry - eaten), hunters: R - starved + young, born, eaten, young, starved, hungry }
}

/** What its ground feeds of the herd, once those of another kind that run along have eaten (R425). */
export const landLeft = (r: Pick<Range, 'prey' | 'pack' | 'named'>, land: RangeLand): RangeLand => {
  const eaten = guestsIn(r).reduce((n, g) => n + (g.species in PREY ? PREY[g.species as PreyKind].weight : 0), 0)
  return eaten ? { ...land, feeds: Math.max(0, land.feeds - eaten) } : land
}
/** Whether a hunter takes from this herd. */
export const huntsIn = (hunter: SpeciesId, prey: Head<PreyKind> | null): boolean => isHunterKind(hunter) && prey !== null && (HUNTER[hunter].eats === 'large') === PREY[prey.kind].large
/** The same of a range as it stands, with whoever has a name on it: a hunter of another kind than the pack takes its own besides. */
export function rangeNight(r: Pick<Range, 'prey' | 'pack' | 'named'>, land: RangeLand): HerdNight {
  const named = namedIn(r), m = herdNight(r.prey, r.pack, landLeft(r, land), named), hunt = guestsIn(r).filter((g) => huntsIn(g.species, r.prey))
  const more = hunt.length ? Math.min(Math.ceil(hunt.reduce((n, g) => n + HUNTER[g.species as HunterKind].n, 0)), Math.max(0, m.prey - Math.max(land.cover, named.prey))) : 0
  return more ? { ...m, prey: m.prey - more, eaten: m.eaten + more } : m
}

/** How many a herd that nothing hunts grows to, which is as many as its ground feeds (D396); null for one that is hunted, or is more than that. */
export function fillsTo(r: Pick<Range, 'prey' | 'pack' | 'named'>, land: RangeLand): number | null {
  const heads = holds(landLeft(r, land), r.prey?.kind)
  return !r.prey || r.pack || r.prey.n > heads || guestsIn(r).some((g) => huntsIn(g.species, r.prey)) ? null : heads
}

type Herds = Pick<Range, 'prey' | 'pack' | 'keep' | 'hunted' | 'named'>
/** How many of so many hunters are left when a month is over: who is over the keep is sold, all of them at once, or shot where there is hunting, so many a month; with no keep set nobody is sold. */
function keptOf(r: Herds, land: RangeLand, n: number): number {
  if (r.hunted) return n - Math.min(RANGE.huntersMost, Math.max(0, n - Math.max(namedIn(r).pack, r.keep ?? suggestedKeep(land, r.prey?.kind))))
  return r.keep === null ? n : Math.min(n, Math.max(namedIn(r).pack, r.keep))
}
/** The months of the next twelve in which one starves if nobody touches the range but for its keep. */
function* starving(range: Herds, land: RangeLand): Generator<number, void> {
  const named = namedIn(range), left = landLeft(range, land)
  let prey = range.prey, pack = range.pack
  for (let m = 0; m < 12 && pack; m++) {
    const next = herdNight(prey, pack, left, named), n = keptOf(range, land, next.hunters)
    if (next.starved > 0) yield m
    prey = prey && next.prey > 0 ? { kind: prey.kind, n: next.prey } : null
    pack = n > 0 ? { kind: pack.kind, n } : null
  }
}
/**
 * How long the hunters would be fed if nobody touched the range but for its keep: the nights until one first starves,
 * within twelve; null when none does (R161's "too soon", which a red head alone cannot say). With no keep set it had reckoned with the one that the card names: "in 6 months", and one starved after two (2027-01-02).
 */
export const starvesIn = (range: Herds, land: RangeLand): number | null => starving(range, land).next().value ?? null
/**
 * How many hunters the herd that is there feeds, for good: with that many from now on none starves within the year, nor after this month where there are more now. It was what a full field would feed: "can feed 5", and with the
 * twelve gallimimus that are sold at a time five starve and four do not (2027-01-02).
 */
export function packFed(range: Herds, land: RangeLand): number {
  const { pack } = range
  if (!pack) return 0
  const lasts = (keep: number, n: number): boolean => ![...starving({ ...range, hunted: false, keep, pack: { kind: pack.kind, n } }, land)].some((m) => m > 0 || n === keep)
  for (let keep = Math.max(pack.n, 2 * suggestedKeep(land, range.prey?.kind)); keep > 0; keep--) if (lasts(keep, keep) && (pack.n <= keep || lasts(keep, pack.n))) return keep
  return 0
}

/** The fence every range stands behind, as the night reads it. */
export const RANGE_FENCE = OPEN_GROUND.fence
export const ALL_CELLS = N

/** What a herd wears of its founders (R290): one founder's own look; of two, one copy of what each shows, and the coat's body from the first and its back from the other. */
export function herdLook(founders: readonly Genes[] | undefined): Genes | undefined {
  const [a, b] = founders ?? []
  if (!a || !b) return a
  const first = (g: Genes, t: Trait): Copy | null => shown(g, t)[0]?.copy ?? null
  return Object.fromEntries(TRAITS.flatMap((t) => { const p = t === 'coat' ? [copiesOf(a, t)[0], copiesOf(b, t)[1] ?? copiesOf(b, t)[0]] : [first(a, t), first(b, t)]; return p[0] === null && p[1] === null ? [] : [[t, p]] })) as Genes
}

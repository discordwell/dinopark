/**
 * Pairs, eggs and young, in the hatchery and in any nursery (R277, R278, R291): two of a kind that can see each other, both
 * fed, lay a clutch a season while no hunter of another kind can see either. Three eggs lie a day on the lamp, and the player
 * keeps one, or the nurse the one nearest to what he wants. The young one grows in the yard, where guests come for it and
 * stay when a grown one of its kind calls to it from its own fence; grown, it is sold or crated up to stand in any area. Who
 * sees whom is sight.ts. `readBrood` reads an area as it stands; `broodStep` moves it on by a part of a month
 * (HATCHERY.steps); both are functions of the island alone.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { EGGS, HATCHERY, MEETS, NURSERY, PEN, heartOf, type Hearted, type HeartId } from '../data/areas.ts'
import { isMixed } from '../data/coatMix.ts'
import { CLUTCH, COPIES, bornCoat, childOf, copiesOf, count, givesOf, lacksOf, ofItsKind, shown, statsOf, withCopies, type Copy, type Genes, type Trait } from '../data/genes.ts'
import { FB_SPECIES, NAME_MAX, NOVELTY } from '../data/frontBack.ts'
import { BREEDS_FROM, SQUARES_MOST } from '../data/squares.ts'
import type { ParkReading } from '../frontback/rules.ts'
import { sideOf, squareCells, type FbPen } from '../frontback/park.ts'
import { createRng, type Rng } from '../rng.ts'
import { MONTH_TICKS } from '../running/clock.ts'
import type { Asked } from '../data/breeding.ts'
import { enrolled, newsOf } from './bred.ts'
import { nudged, samples, withJars } from './laboratory.ts'
import { screens, sees } from './sight.ts'
import { freeName, groundOf, nurseryCells, pieceCells } from './site.ts'
import type { Area, Bred, Brood, Clutch, Courting, Egg, Happened, Isle, Want, Young } from './state.ts'

export const isHunter = (s: SpeciesId): boolean => FB_SPECIES[s].tags.includes('hunter')

/** One pen as a parent: who it pairs with, or why it has nobody. */
export interface ParentReading {
  readonly pen: number
  readonly mate: number | null
  /** Another of its kind stands here with no mate, and the two cannot see each other. */
  readonly unseen: number | null
  /** The hunter of another kind that can see it: a pen's id, or a range's. */
  readonly hunter: number | null
  readonly seesYard: boolean
}
export interface PairReading {
  readonly pens: readonly [number, number]
  readonly species: SpeciesId
  readonly lays: boolean
  /** A hunter sees one of them; one of them is not fed; every nest is taken; or no lamp is free for an egg. */
  readonly why: /** The zone is too small for its kind to lay in (roomLacks). */ 'small' | 'hunter' | 'hungry' | 'nests' | 'lamps' | /** The lamp left is kept for the animal he wants. */ 'saved' | /** He lets them rest. */ 'rests' | null
  /** Days until its next clutch, while it lays. */
  readonly inDays: number
  /** Eggs in it, and how many of them may be kept. */
  readonly eggs: number
  readonly keep: number
}
export interface YoungReading {
  readonly young: Young
  /** 0 as it hatches, 1 once it is grown. */
  readonly age: number
  readonly grown: boolean
  /** The pen of its kind that calls to it over the yard. */
  readonly calls: number | null
  /** It keeps to the hut from this hunter of another kind, a pen's id or a range's, that looks into the yard. */
  readonly hides: number | null
  readonly guests: number
  readonly sellsM: number
}
export interface BroodReading {
  readonly parents: readonly ParentReading[]
  readonly pairs: readonly PairReading[]
  readonly young: readonly YoungReading[]
  readonly clutches: readonly { readonly clutch: Clutch; /** 0 laid, 1 ready to hatch. */ readonly warm: number }[]
  /** Pairs that may lay at once, clutches the lamps take, and young the yard holds. */
  readonly holds: Housing
  /** The kind the nurse keeps a lamp and places in the yard for: that of the animal he wants, where two of it are a pair here. */
  readonly first: SpeciesId | null
  /** The hunter that looks into the yard, whoever is in it. */
  readonly watched: number | null
  readonly room: number
  /** Guests a day who come for the young. */
  readonly wanted: number
}

/** The part of a month each step moves a brood on by. */
export const STEP = 1 / HATCHERY.steps
/** The month in which a clutch is ready to hatch, counted as the calendar counts (1: the first): that of the last step it has yet to lie. The steps fall in the middle of their parts of a month (run.ts). */
export function hatchesIn(tick: number, c: Pick<Clutch, 'days' | 'needs'>): number {
  const gone = Math.floor((tick / MONTH_TICKS) * HATCHERY.steps + 0.5), left = Math.max(1, Math.ceil((c.needs - c.days) / STEP - 1e-9))
  return Math.floor((gone + left - 0.5) / HATCHERY.steps) + 1
}

/** What houses a brood: the hatchery's three long houses, hall and yard, or one nursery. */
export type Housing = Readonly<Record<'nests' | 'lamps' | 'room', number>>
export const isGreat = (area: Hearted): boolean => heartOf(area).pieces.some((p) => p.what === 'nursery')
/** Of a hatchery's nests one to each two squares of its zone. */
const housing = (area: Pick<Area, 'id' | 'site' | 'heart' | 'squares'>): Housing => (!isGreat(area) ? NURSERY : { nests: Math.min(HATCHERY.nests, Math.floor(area.squares!.length / 2)), lamps: HATCHERY.lamps, room: HATCHERY.room })

/**
 * How many squares a kind wants of a zone before it lays there, where it is more than there are; null where there is room ("minimum space requirements ... like dinosaur breeding if you
 * want to breed the big, valuable ones", the owner 2026-12-27). A nursery in a zone of another kind goes by that zone's squares, the landing's six among them.
 */
export function roomLacks(area: Pick<Area, 'squares'>, species: SpeciesId): number | null {
  const wants = BREEDS_FROM[species] ?? 0
  return wants > (area.squares?.length ?? SQUARES_MOST) ? wants : null
}

/** The yard's cells, where the area has one. */
export const yardCells = (area: Pick<Area, 'id' | 'site' | 'heart' | 'nursery'>): readonly number[] => (area.nursery ? nurseryCells(area.nursery).yard : heartOf(area).pieces.filter((p) => p.what === 'nursery').flatMap(pieceCells))

const penCells = (p: FbPen): number[] => squareCells(p.corner, sideOf(p)) ?? []

/** Everything in the area that hunts, with the ground it stands on. */
export function huntersOf(area: Area): { readonly id: number; readonly species: SpeciesId; readonly cells: readonly number[] }[] {
  return [
    ...area.site.pens.filter((p) => isHunter(p.species)).map((p) => ({ id: p.id, species: p.species, cells: penCells(p) })),
    ...area.ranges.flatMap((r) => (r.pack ? [{ id: r.id, species: r.pack.kind as SpeciesId, cells: groundOf(area, r.id)?.cells ?? [] }] : [])),
  ]
}

/** Whether two pens of a kind may be put together: whether they see each other. */
export const mayPair = (area: Area, p: FbPen, q: FbPen): boolean => sees(screens(area), penCells(p), penCells(q))

/** The hunter of another kind that sees this pen, a pen's id or a range's: nobody lays in sight of one. Null where none does. */
export const watcherOf = (area: Area, p: FbPen): number | null => { const by = screens(area); return huntersOf(area).find((h) => h.species !== p.species && sees(by, h.cells, penCells(p)))?.id ?? null }

/** Those of its two of a kind that a piece laid between them and others would hide from a hunter, or from each other (R310). */
export function screened(was: Area, now: Area): { readonly hid: readonly { readonly pen: number; readonly hunter: number }[]; readonly parted: readonly (readonly [number, number])[] } {
  const { pens } = was.site
  const twos = pens.flatMap((p) => pens.filter((q) => q.id > p.id && q.species === p.species && mayPair(was, p, q)).map((q) => [p, q] as const))
  const hid = [...new Set(twos.flat())].flatMap((p) => { const hunter = watcherOf(was, p); return hunter !== null && watcherOf(now, p) === null ? [{ pen: p.id, hunter }] : [] })
  return { hid, parted: twos.filter(([p, q]) => !mayPair(now, p, q)).map(([p, q]) => [p.id, q.id] as const) }
}

/** What a buyer pays for a grown one now, $M: less for each of its kind sold of late, more for a stout one. */
export const youngPriceM = (brood: Brood, species: SpeciesId, genes?: Genes): number =>
  Math.round(brood.sold.reduce((m, s) => (s.species === species ? m * HATCHERY.sellLess : m), FB_SPECIES[species].priceM * HATCHERY.sellShare[isHunter(species) ? 'hunter' : 'grazer'] * statsOf(species, genes, isHunter(species)).sells) * 10) / 10
/** What another park gives for an egg that is not kept, $M. */
export const eggPriceM = (species: SpeciesId): number => Math.round(FB_SPECIES[species].priceM * EGGS.soldShare * 10) / 10

/** `drawn`: the kind of the animal he wants. While two of it are a pair here, the last lamp and places in the yard are theirs (EGGS.saves). */
export function readBrood(area: Area, site: ParkReading, drawn: SpeciesId | null = null): BroodReading | null {
  const brood = area.brood
  if (!brood) return null
  const shut = screens(area), yard = yardCells(area), hunters = huntersOf(area), holds = housing(area)
  const pens = area.site.pens.map((pen) => ({ pen, cells: penCells(pen), kept: site.pens.find((r) => r.pen.id === pen.id)?.kept ?? false }))
  const hunterOf = (species: SpeciesId, cells: readonly number[]): number | null => hunters.find((h) => h.species !== species && sees(shut, h.cells, cells))?.id ?? null
  const watchers = hunters.filter((h) => sees(shut, h.cells, yard))

  // Pairs that court already stay together while they see each other; then each pen takes the first of its kind it sees.
  const mates = new Map<number, number>()
  const at = new Map(pens.map((p) => [p.pen.id, p]))
  const pairs: (readonly [number, number])[] = []
  const pair = (a: number, b: number): void => { mates.set(a, b); mates.set(b, a); pairs.push([a, b]) }
  const canPair = (a: number, b: number): boolean => {
    const p = at.get(a), q = at.get(b)
    return !!p && !!q && a !== b && !mates.has(a) && !mates.has(b) && p.pen.species === q.pen.species && sees(shut, p.cells, q.cells)
  }
  for (const c of brood.courting) if (canPair(c.a, c.b)) pair(c.a, c.b)
  pens.forEach((p, i) => { for (const q of pens.slice(i + 1)) if (canPair(p.pen.id, q.pen.id)) { pair(p.pen.id, q.pen.id); break } })

  const first = pairs.some(([a]) => at.get(a)!.pen.species === drawn) ? drawn : null
  if (first) pairs.sort(([a], [b]) => Number(at.get(b)!.pen.species === first) - Number(at.get(a)!.pen.species === first))
  const others = first ? brood.clutches.filter((c) => c.species !== first).length : 0

  const parents = pens.map((p): ParentReading => {
    const mate = mates.get(p.pen.id) ?? null
    return {
      pen: p.pen.id, mate,
      unseen: mate !== null ? null : pens.find((q) => q !== p && q.pen.species === p.pen.species && !mates.has(q.pen.id))?.pen.id ?? null,
      hunter: hunterOf(p.pen.species, p.cells),
      // A deep voice is heard over the yard from farther off.
      seesYard: sees(shut, p.cells, yard, HATCHERY.sight + (p.pen.genes ? callsFarther(p.pen.genes) : 0)),
    }
  })
  const parentOf = new Map(parents.map((p) => [p.pen, p]))
  let taken = 0
  const pairRows = pairs.map((ids): PairReading => {
    const [a, b] = ids, p = at.get(a)!, q = at.get(b)!
    const days = brood.courting.find((c) => c.a === a && c.b === b)?.days ?? HATCHERY.soonDays
    // They wait for a lamp only once they are ready to lay.
    const why = roomLacks(area, p.pen.species) !== null ? 'small' as const : brood.courting.some((c) => c.a === a && c.b === b && c.rests) ? 'rests' as const : parentOf.get(a)!.hunter !== null || parentOf.get(b)!.hunter !== null ? 'hunter' as const
      : !p.kept || !q.kept ? 'hungry' as const : taken >= holds.nests ? 'nests' as const : days + STEP >= HATCHERY.seasonDays && brood.clutches.length >= holds.lamps ? 'lamps' as const
        : first && p.pen.species !== first && days + STEP >= HATCHERY.seasonDays && others >= holds.lamps - EGGS.saves.lamps ? 'saved' as const : null
    if (why === null) taken++
    const [s, t] = [p, q].map((x) => statsOf(x.pen.species, x.pen.genes, isHunter(x.pen.species))) as [ReturnType<typeof statsOf>, ReturnType<typeof statsOf>]
    return { pens: ids, species: p.pen.species, lays: why === null, why, inDays: HATCHERY.seasonDays - days, eggs: Math.max(s.eggs, t.eggs), keep: Math.max(s.keep, t.keep) }
  })

  // Guests see the small ones first: one that is grown takes no guests from a younger of its kind.
  const count = new Map<SpeciesId, number>(), place = new Map<number, number>()
  for (const y of [...brood.young].sort((a, b) => Number(isGrown(a)) - Number(isGrown(b)) || a.key - b.key)) { const n = count.get(y.species) ?? 0; place.set(y.key, n); count.set(y.species, n + 1) }
  const young = brood.young.map((y): YoungReading => {
    const age = Math.min(1, y.days / HATCHERY.growDays), grown = age >= 1
    const nth = place.get(y.key)!
    const hides = watchers.find((h) => h.species !== y.species)?.id ?? null
    const calls = hides !== null ? null : parents.find((p) => p.seesYard && at.get(p.pen)!.pen.species === y.species)?.pen ?? null
    const guests = hides !== null ? 0 : (FB_SPECIES[y.species].crowd / PEN.per) * HATCHERY.draw * HATCHERY.sameKind[Math.min(nth, HATCHERY.sameKind.length - 1)]! * (grown ? HATCHERY.grownDraw : 1) * (calls !== null ? HATCHERY.calls : 1)
    return { young: y, age, grown, calls, hides, guests, sellsM: youngPriceM(brood, y.species, y.genes) }
  })
  return {
    parents, pairs: pairRows, young, holds, first, clutches: brood.clutches.map((clutch) => ({ clutch, warm: Math.min(1, clutch.days / clutch.needs) })),
    watched: watchers[0]?.id ?? null, room: holds.room - brood.young.length, wanted: young.reduce((n, y) => n + y.guests, 0),
  }
}
/** Every place in the yard has a young one in it. */
export const yardFull = (area: Pick<Area, 'id' | 'site' | 'heart' | 'squares' | 'brood'>): boolean => (area.brood?.young.length ?? 0) >= housing(area).room
/**
 * Whether two that would lay rest by themselves (day-7, D377: the eggs "begin to come round like a bus ... a coop fills up with animals I have names for and no time for"): while the yard is
 * full. They are ready as soon as somebody leaves it, and what is on the lamp stays there. Those whose eggs he waits for do not rest: the kind of the animal he drew, a pair he asked to see
 * all of, two he has told to lay all the same.
 */
export function restsNow(bred: Pick<Bred, 'want' | 'looks'>, area: Area, p: PairReading): boolean {
  if (!p.lays || !yardFull(area) || bred.want?.species === p.species || courtingOf(area, p)?.lays) return false
  const [a, b] = p.pens.map((id) => area.site.pens.find((q) => q.id === id)?.who)
  return !bred.looks?.pairs.some((two) => a !== undefined && b !== undefined && two.includes(a) && two.includes(b))
}
export const courtingOf = (area: Pick<Area, 'brood'>, p: Pick<PairReading, 'pens'>): Courting | undefined => area.brood?.courting.find((c) => c.a === p.pens[0] && c.b === p.pens[1])
const callsFarther = (g: Genes): number => shown(g, 'voice').reduce((n, s) => n + (s.copy === 'deep' ? s.n : 0), 0)

// ---------------------------------------------------------------- a clutch

/** One egg given a copy of a trait it has not, in the place of a usual one; as it was where it has no room for it. */
export function given(g: Genes, t: Trait, copy: Copy): Genes {
  const [p, q] = copiesOf(g, t)
  if (t === 'coat') return q === null ? withCopies(g, t, [p, copy]) : p === null ? withCopies(g, t, [copy, q]) : g
  return p === null ? withCopies(g, t, [copy, q]) : q === null ? withCopies(g, t, [p, copy]) : g
}
const naturally = (species: SpeciesId, t: Trait, rng: Rng): Copy => { const of = ofItsKind(species, t); return of[rng.int(of.length)]! }
const shows = (eggs: readonly Genes[], t: Trait): boolean => eggs.some((g) => shown(g, t).length > 0)

/**
 * What a pair's clutch holds: a child of the two in each shell. The island's first clutch differs in size alone, so that the
 * first choice has a difference anybody sees; the next has a marking in it; and each after that shows one trait nobody has
 * named yet, if any is left (11 section 7: one new thing at a time). And any egg has now and then a copy of its own kind's
 * that neither parent has.
 */
export function clutchOf(species: SpeciesId, a: Genes, b: Genes, n: number, bred: Bred, rng: Rng, nudge?: Asked): { readonly eggs: readonly Genes[]; readonly met: Trait | null } {
  const next = MEETS.find((t) => !bred.met.includes(t)) ?? null
  if (bred.clutches === 0) {
    const one = childOf(a, b, rng), sizes = [COPIES.size[0], null, COPIES.size[1]] as const, turn = rng.int(3)
    return { eggs: Array.from({ length: n }, (_, i) => withCopies(one, 'size', [sizes[(i + turn) % 3]!, null])), met: next }
  }
  let eggs = Array.from({ length: n }, () => { const g = childOf(a, b, rng); return nudge ? nudged(g, a, b, nudge) : g })
  const put = (t: Trait): void => { const i = rng.int(n), copy = naturally(species, t, rng); eggs = eggs.map((g, k) => (k === i ? given(g, t, copy) : g)) }
  eggs = eggs.map((g) => { if (rng.next() >= EGGS.luck) return g; const t = MEETS[rng.int(MEETS.length)]!; return given(g, t, naturally(species, t, rng)) })
  if (next && !shows(eggs, next)) put(next)
  return { eggs, met: next }
}

/** The eggs the nurse keeps when nobody has chosen: those nearest to what is wanted, of its kind; else those that show the most; of those that `may` be raised (R393). */
export function nurseKeeps(clutch: Clutch, want: Want | null, may: (egg: number) => boolean = () => true): readonly number[] {
  const wanted = want && want.species === clutch.species ? want : null
  // What was paid for in the laboratory is never sent away.
  const worth = (e: Egg): number => (e.wrote ? 1000 : 0) + (wanted ? -100 * lacksOf(wanted.genes, e.genes) : 0) + (Object.keys(e.genes) as Trait[]).reduce((n, t) => n + shown(e.genes, t).reduce((m, s) => m + s.n, 0), 0)
  const left = clutch.eggs.map((e, i) => ({ i, w: worth(e) })).filter((x) => !clutch.kept.includes(x.i) && may(x.i)).sort((x, y) => y.w - x.w || x.i - y.i)
  return [...clutch.kept, ...left.slice(0, clutch.keep - clutch.kept.length).map((x) => x.i)]
}
/** A clutch with these kept and the others gone to other parks, and what those paid. */
export function settledWith(clutch: Clutch, kept: readonly number[]): { readonly clutch: Clutch; readonly paidM: number } {
  const eggs = clutch.eggs.filter((_, i) => kept.includes(i))
  return { clutch: { ...clutch, eggs, kept: eggs.map((_, i) => i), settled: true }, paidM: (clutch.eggs.length - eggs.length) * eggPriceM(clutch.species) }
}

/** An island for somebody who has not played it himself: eggs nobody has chosen from have lain no longer than it takes to hatch them, so that he has his month with them (EGGS.waits). */
export const eggsForHim = (isle: Isle): Isle => ({ ...isle, areas: isle.areas.map((a) => (a.brood ? { ...a, brood: { ...a.brood, clutches: a.brood.clutches.map((c) => (c.settled || c.days <= c.needs ? c : { ...c, days: c.needs })) } } : a)) })

/** Why so many of a clutch could not hatch now: the yard is full, or its last places are kept for the kind of the animal he wants. Null where there is room. */
export function noRoom({ holds, first }: Pick<BroodReading, 'holds' | 'first'>, c: Pick<Clutch, 'species' | 'now'>, n: number, young: readonly Pick<Young, 'species'>[]): 'full' | 'saved' | null {
  if (n === 0) return null
  if (young.length + n > holds.room) return 'full'
  return first !== null && c.species !== first && !c.now && young.filter((y) => y.species !== first).length + n > holds.room - EGGS.saves.room ? 'saved' : null
}

/** What a step of one area's brood reads and changes of the whole island. */
export interface Tally { bred: Bred; /** Which eggs of a clutch nobody has chosen from are raised (looksFor.ts). */ readonly keeps: (c: Clutch) => readonly number[]; /** Whether he is to choose from it: it waits for him (EGGS.waits). */ readonly asks: (c: Clutch) => boolean; readonly seed: number; readonly day: number; readonly worn: Set<string>; paidM: number; readonly happened: Happened[] }
/** One step of a brood's life. `worn` holds every name on the island, and takes the names given here. */
export function broodStep(area: Area, read: BroodReading, tally: Tally): Area {
  const was = area.brood!, { happened, worn, seed } = tally, id: HeartId = area.id
  const pen = (q: number): FbPen => area.site.pens.find((p) => p.id === q)!
  let next = was.next
  const lie: Clutch[] = [], laid: Clutch[] = []
  const courting = read.pairs.map((p) => {
    const [a, b] = p.pens, first = tally.bred.clutches === 0 ? HATCHERY.seasonDays - HATCHERY.soonDays - EGGS.firstDays : 0
    const resting = restsNow(tally.bred, area, p), days = Math.min(HATCHERY.seasonDays - p.inDays + (p.lays ? STEP : 0), resting ? HATCHERY.seasonDays - STEP : Infinity)
    const before = was.courting.find((c) => c.a === a && c.b === b), paid = before?.nudge, stays = before?.lays ? { lays: true as const } : {}
    if (before?.rests || resting || days + first < HATCHERY.seasonDays) return { a, b, days, ...(paid ? { nudge: paid } : {}), ...(before?.rests ? { rests: true as const } : {}), ...stays }
    const key = next++, one = pen(a), other = pen(b)
    // The island's first is three to choose one from, whatever its parents' throats.
    const usual = tally.bred.clutches === 0 ? CLUTCH : p
    const { eggs, met } = clutchOf(p.species, givesOf(one), givesOf(other), usual.eggs, tally.bred, createRng(seed).fork(`clutch:${id}:${key}`), paid)
    const { news, seen } = newsOf(tally.bred, p.species, eggs.map((genes) => ({ genes })))
    laid.push({ key, species: p.species, parents: [one.name, other.name], of: [one.who ?? 0, other.who ?? 0], eggs: eggs.map((genes) => ({ genes })), ...(news.length ? { news } : {}), keep: usual.keep, kept: [], settled: false, days: 0, needs: HATCHERY.hatchDays })
    tally.bred = { ...tally.bred, ...(news.length ? { seen } : {}), clutches: tally.bred.clutches + 1, met: met ? [...tally.bred.met, met] : tally.bred.met }
    happened.push({ kind: 'laid', area: id, key, species: p.species, parents: [one.name, other.name], ...(met ? { met } : {}) })
    return { a, b, days: 0, ...stays }
  })
  const young: Young[] = was.young.map((y) => {
    if (y.days < HATCHERY.growDays && y.days + STEP >= HATCHERY.growDays) {
      happened.push({ kind: 'grown', area: id, key: y.key, name: y.name, species: y.species })
      // Raised here and shown fully: a sample for the drawer (R293).
      tally.bred = withJars(tally.bred, samples(tally.bred, y.genes, y.name), happened)
    }
    return { ...y, days: y.days + STEP }
  })
  for (const c of was.clutches) {
    // With no room in the yard for all that hatch, they wait on their lamp. Where he looks for none of them nobody hatches, and it waits for nothing.
    const till = c.needs + (tally.asks(c) ? EGGS.waits : 0), due = c.days + STEP >= till, keeps = c.settled || !due ? null : tally.keeps(c), hatch = c.settled ? c.eggs.length : keeps?.length ?? 0
    if (!due || noRoom(read, c, hatch, young)) { lie.push({ ...c, days: Math.min(till, c.days + STEP) }); continue }
    let now = c
    if (keeps) {
      const s = settledWith(c, keeps)
      now = s.clutch
      tally.paidM += s.paidM
      happened.push({ kind: 'nurse', area: id, key: c.key, n: c.eggs.length - now.eggs.length, paidM: s.paidM })
    }
    now.eggs.forEach((e, i) => {
      const { want: his } = tally.bred, drawn = his !== null && his.species === c.species && lacksOf(his.genes, e.genes) === 0
      // The one he drew comes with the name he gave it on paper: three of three players had to call Speckle KEVZILLA, Russet TIGER and Reed LAMB by hand (R392).
      const name = drawn && ![...worn].some((n) => n.toLowerCase() === his.name.toLowerCase()) ? his.name : freeName(worn, seed + c.key * 5 + i * 11 + 3), coat = bornCoat(e.genes), key = next++
      worn.add(name)
      const kin = enrolled(tally.bred, { name, species: c.species, genes: e.genes, of: c.of, born: tally.day + 1 })
      tally.bred = kin.bred
      young.push({ key, who: kin.who, species: c.species, name, days: 0, parents: c.parents, genes: e.genes, ...(coat ? { coat } : {}) })
      happened.push({ kind: 'hatched', area: id, key, who: kin.who, name, species: c.species, genes: e.genes, parents: c.parents })
      if (drawn) {
        tally.bred = { ...tally.bred, want: null, got: [...tally.bred.got, { want: his, who: kin.who, day: tally.day + 1 }] }
        happened.push({ kind: 'got', area: id, who: kin.who, name })
      }
    })
  }
  const sold = was.sold.map((s) => ({ ...s, days: s.days + STEP })).filter((s) => s.days < HATCHERY.sellDays)
  return { ...area, brood: { courting, clutches: [...lie, ...laid], young, sold, away: was.away, next } }
}

/**
 * What a pen's guests are multiplied by for its coat: the second of a kind draws less because guests have seen one, and
 * nobody has seen one of two colours that no other of its kind here wears. It draws as the first does.
 */
export function coatShare(area: Area, pen: Pick<FbPen, 'id' | 'species' | 'coat'>, nth: number): number {
  if (nth < 2 || !isMixed(pen.coat)) return 1
  if (area.site.pens.some((p) => p.id !== pen.id && p.species === pen.species && p.coat === pen.coat && p.id < pen.id)) return 1
  return asFirst(nth)
}
/** What anybody sees from the rail of what an animal was born with. */
const SEEN: readonly Trait[] = ['size', 'marking', 'crown', 'glow']
/** Whether it shows something all over that none of its kind who stood here before it does (R373): what was bred for is nobody's second. */
export const newLook = (area: Area, pen: Pick<FbPen, 'id' | 'species' | 'genes'>): boolean =>
  SEEN.some((t) => shown(pen.genes, t).some((s) => s.n === 2 && !area.site.pens.some((p) => p.id < pen.id && p.species === pen.species && count(p.genes, t, s.copy) === 2)))
/** What makes the so-manieth of its kind draw as the first of them. */
export const asFirst = (nth: number): number => 1 / NOVELTY[Math.min(nth, NOVELTY.length) - 1]!

/** What a player does with a young one, by its key; null where it cannot be done. */
export function withYoung(area: Area, key: number, change: (y: Young) => Young | null): Area | null {
  const y = area.brood?.young.find((q) => q.key === key)
  const to = y && change(y)
  return to ? { ...area, brood: { ...area.brood!, young: area.brood!.young.map((q) => (q.key === key ? to : q)) } } : null
}
export const isGrown = (y: Young): boolean => y.days >= HATCHERY.growDays
export const goodName = (name: string, most: number = NAME_MAX): string | null => { const n = name.trim(); return n && n.length <= most ? n : null }

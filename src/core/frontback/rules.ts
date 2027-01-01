/**
 * 04 3.3 to 3.7 and 6: a pen's stars, scenes, guests a day, and the Act's sections. Every function
 * here reads a park and changes nothing.
 */
import type { SpeciesId } from '../../contract/park.ts'
import {
  ACT, ALL_ROUND, ARMOURY, BUILDING_SIDE, FB_BUILDING, FB_FENCE, FB_SPECIES, ICE_AGE, MAMMOTHS, MEND, NOVELTY, SCENE_SPECIES, SECTIONS, STAR_SHARE, TAGS, TOWER,
  type SectionId, type Tag,
} from '../data/frontBack.ts'
import { H, KIND, TURNS, W, buildingsOf, cheb, doorOf, doorSquare, isLane, isPath, maxXOf, openTo, penEnds, sideSquares, xOf, yOf, type FbBuilding, type FbPark, type FbPen, type Turn } from './park.ts'
import { goesRound, hasMouth, mouthsOf, stepsBelow, stepsFrom } from './ways.ts'
import { across } from './pieces.ts'
import { readCoasters } from './coasterRead.ts'
import { readLines } from './line.ts'
import * as exact from '../geom/exactMath.ts'
import type { SceneryKind } from '../data/scenery.ts'
import { lookoutFor, lookoutOf, worksInView } from './inView.ts'
import { closeKinds, drawShare, walksOver, type Walk } from './scenery.ts'

/** The round each star and the towers (R148; `scenes` in the code) come into force (04 5). */
export const STAR_ROUND = { kept: 1, unspoilt: 2, scenes: TOWER.round } as const
/**
 * Whether keepers feed the animals, their yard is for sale and a pen can have its second star: from the hundredth guest of the first goal on, or with the letter after it, whichever is first.
 * They had come with the letter alone, for as long as it lay there unopened: "keepers come after 100 guests" stood on the card of somebody who had 119 (2026-12-29).
 */
export const hasKeepers = (park: Pick<FbPark, 'round' | 'keepersM'>): boolean => park.round >= STAR_ROUND.kept || park.keepersM !== undefined
/**
 * Whether guests mind the staff areas they see, and a pen can have its third star: with the goal that brings it, as what is for sale (`openTo`). It had come with the letter after that goal, which lay there
 * unopened for two months under "★★★ after the second goal" (a player of 2027-01-01: two stars on all five pens, and all three at once as he read it).
 */
export const mindsWorks = (park: Pick<FbPark, 'round' | 'opened'>): boolean => openTo(park) >= STAR_ROUND.unspoilt

/** What a pen lacks next, the one icon on its gate sign (04 3, first paragraph). */
export type Lack = 'path' | 'bowl' | 'eye' | null

export interface PenReading {
  readonly pen: FbPen
  readonly stars: 0 | 1 | 2 | 3
  readonly seen: boolean
  readonly kept: boolean
  /** The share of its other three sides that guests look in from, 0 to 1, and whether they can walk all the way round it (ALL_ROUND). Their guests are in `guests`. */
  readonly round: number
  readonly allRound: boolean
  /** Steps of its keepers' way from it to the nearest yard, -1 when none reaches it. */
  readonly keeperSteps: number
  readonly unspoilt: boolean
  /** The works cells within 2 of its viewing spot: the hand's red lines. */
  readonly spoiledBy: readonly number[]
  /** The marks of the towers that count it (R148; its gate sign's banners). */
  readonly scenes: readonly Tag[]
  /** 1, 2, 3...: which pen of its species this is, in the order they were placed. */
  readonly nth: number
  readonly guests: number
  readonly lack: Lack
  /** Broken in the night (04 8.5): no stars until it mends, at the end of a day it is seen and kept. */
  readonly broken: boolean
  /** R300: the walk to it as the player furnished it, and what brings the animal to its rail. Their guests are in `guests`. */
  readonly walk: Walk
  readonly close: readonly SceneryKind[]
}

/** R138 (2): the mammoths' pen read by the same needs as any pen's stars. */
export interface HerdReading {
  readonly stars: 0 | 1 | 2 | 3
  readonly seen: boolean
  readonly kept: boolean
  readonly unspoilt: boolean
  readonly spoiledBy: readonly number[]
  readonly guests: number
  readonly lack: Lack
}

export interface ParkReading {
  readonly pens: readonly PenReading[]
  /** R148: every tower, in the order its pens were placed. Their guests are in their animals' `guests`. */
  readonly towers: readonly TowerReading[]
  /** The mammoths once landed (R138 (2)); null before. Their guests are in `guests`. */
  readonly herd: HerdReading | null
  readonly guests: number
  readonly breaches: readonly SectionId[]
  /** Guests counted toward the demand: none while the Act is breached. */
  readonly counted: number
}

/** Lane steps from every yard's door (the lab is the first yard) along the lane. */
export const keeperSteps = (park: Pick<FbPark, 'buildings' | 'kind'>): Int16Array => stepsFrom(park, mouthsOf(park), isLane)
/** How far keepers have come from a door, over the back areas and through the tunnels. */
export interface Fed { readonly back: Int16Array; readonly tunnel: Int16Array | null }
/** From every yard's door, or from these. */
export const fedFrom = (park: Pick<FbPark, 'buildings' | 'kind' | 'below'>, doors: readonly number[] = mouthsOf(park)): Fed => ({ back: stepsFrom(park, doors, isLane), tunnel: park.below ? stepsBelow(park, doors) : null })
/** The squares they go to a pen, up to its fence, by the way it is served; -1 where that does not reach it. */
export function stepsTo({ back, tunnel }: Fed, pen: FbPen): number {
  if (pen.tunnel) return tunnel ? Math.max(-1, tunnel[doorSquare(pen)]! - 1) : -1
  const end = penEnds(pen).back
  return end >= 0 ? back[end]! : -1
}

/** The other three sides of a pen from which guests may look in: with a back area only two. */
export const sidesOf = (pen: FbPen): readonly Turn[] => TURNS.filter((t) => t !== pen.turn && (pen.tunnel || t !== across(pen.turn)))
/** The squares of the guests' walk that run along those sides, side by side, by the steps from the gate. */
export const besidePen = (pen: FbPen, walked: Int16Array): readonly { readonly side: Turn; readonly cells: readonly number[] }[] =>
  sidesOf(pen).flatMap((side) => { const cells = sideSquares(pen, side).filter((c) => c >= 0 && walked[c]! >= 0); return cells.length ? [{ side, cells }] : [] })
/** Every square of the walk that runs along one of those sides, with the side the pen lies to from there: each is paved out to a rail before the fence. */
export const railSquares = (park: Pick<FbPark, 'pens' | 'kind'>): readonly { readonly pen: FbPen; readonly cell: number; readonly to: Turn }[] =>
  park.pens.flatMap((pen) => sidesOf(pen).flatMap((side) => sideSquares(pen, side).flatMap((cell) => (cell >= 0 && isPath(park.kind[cell]!) ? [{ pen, cell, to: across(side) }] : []))))
/** The share of all three that is. */
function roundOf(pen: FbPen, walked: Int16Array): number {
  const by = besidePen(pen, walked)
  return by.length ? by.reduce((n, s) => n + s.cells.length, 0) / (3 * sideSquares(pen, pen.turn).length) : 0
}
/** Path cells joined to the visitor center's door. */
export function seenCells(park: FbPark): Int16Array {
  return stepsFrom(park, [doorOf(park.buildings.find((b) => b.kind === 'visitorCenter')!)], isPath)
}

/** True where a cell is works (04 3.5): a lane, a keeper yard, a station or armoury, the control room. */
export function worksMask(park: FbPark): Uint8Array {
  const m = new Uint8Array(W * H), { kind } = park
  for (let c = 0; c < W * H; c++) {
    const k = kind[c]!
    if (isLane(k)) m[c] = 1
    else if (k === KIND.building) {
      const b = park.buildings.find((x) => x.id === park.owner[c])
      if (b && FB_BUILDING[b.kind].works) m[c] = 1
    }
  }
  return m
}


/** R148: a themed tower as the park stands, read from its platform's pen. */
export interface TowerReading {
  /** The pen whose platform it is. */
  readonly pen: number
  /** The tier the player paid for: 3, then 5 (TOWER.five). */
  readonly tier: 3 | 5
  /** The mark its pack shares; null when no pack no other tower has stands in its view (it pays nothing). */
  readonly tag: Tag | null
  /** The animals it counts, by pen id: its pack of three, and at the second tier with five in its wider view the two more. */
  readonly animals: readonly number[]
  /** It counts five (TOWER.bonus[1]). */
  readonly five: boolean
  /** A tier-3 tower whose wider view holds five of its mark: the second upgrade is on offer. */
  readonly canUpgrade: boolean
  /** It shares TOWER.sharedAnimals or more counted animals with another tower, so each gets TOWER.sharedShare. */
  readonly shared: boolean
  /** Guests a day it adds. */
  readonly guests: number
}

/** Pen indexes within `cells` of pen `t`'s platform that are `eligible`. */
const inView = (spots: readonly number[], eligible: readonly boolean[], t: number, cells: number): number[] =>
  spots.map((_, j) => j).filter((j) => eligible[j] && spots[t]! >= 0 && spots[j]! >= 0 && cheb(spots[t]!, spots[j]!) <= cells)

/**
 * R148, his three sentences (TOWER): each tower, in the order its pens were placed, stands on the pack in its
 * view worth most to it that no earlier tower stands on: three animals (pens) of different species sharing a
 * mark, their platforms within TOWER.view[0] of its own; at the second tier, the pack and the two more animals
 * with that mark in TOWER.view[1] that draw most. Its bonus is TOWER.bonus of its counted animals' guests
 * (`base`), cut to TOWER.sharedShare when it shares TOWER.sharedAnimals counted animals with another tower.
 * A pack that shares that many with an earlier tower's is worth TOWER.sharedShare to the choosing, so a tower
 * takes a pack of its own where its view has one. Ties go to the earlier mark, then the earlier pens.
 * `eligible`: seen and not broken (a tower's own pen must be too).
 */
export function towersOf(pens: readonly FbPen[], eligible: readonly boolean[], base: readonly number[]): TowerReading[] {
  const spots = pens.map((p) => penEnds(p).front)
  const tags = pens.map((p) => FB_SPECIES[p.species].tags)
  const chosen: { i: number; tier: 3 | 5; tag: Tag | null; set: number[]; pack: string; five: boolean; canUpgrade: boolean }[] = []
  const shares = (a: readonly number[], b: readonly number[]): boolean => a.filter((x) => b.includes(x)).length >= TOWER.sharedAnimals
  const sum = (set: readonly number[]): number => set.reduce((n, j) => n + base[j]!, 0)
  for (let t = 0; t < pens.length; t++) {
    const tier = pens[t]!.tower
    if (!tier) continue
    let top: { tag: Tag; set: number[]; pack: string; five: boolean; canUpgrade: boolean; value: number } | null = null
    if (eligible[t]) {
      const near = inView(spots, eligible, t, TOWER.view[0])
      const wide = inView(spots, eligible, t, TOWER.view[1])
      for (const tag of TAGS) {
        const marked = near.filter((j) => tags[j]!.includes(tag))
        for (let a = 0; a < marked.length; a++) for (let b = a + 1; b < marked.length; b++) for (let c = b + 1; c < marked.length; c++) {
          const three = [marked[a]!, marked[b]!, marked[c]!]
          if (new Set(three.map((j) => pens[j]!.species)).size < SCENE_SPECIES) continue
          const pack = three.map((j) => pens[j]!.id).join(',')
          if (chosen.some((x) => x.pack === pack)) continue
          const more = wide.filter((j) => !three.includes(j) && tags[j]!.includes(tag)).sort((x, y) => base[y]! - base[x]! || x - y).slice(0, TOWER.five - SCENE_SPECIES)
          const canFive = more.length === TOWER.five - SCENE_SPECIES
          const five = tier === 5 && canFive
          const set = five ? [...three, ...more] : three
          const value = TOWER.bonus[five ? 1 : 0] * sum(set) * (chosen.some((x) => shares(x.set, set)) ? TOWER.sharedShare : 1)
          if (!top || value > top.value + 1e-9) top = { tag, set, pack, five, canUpgrade: tier === 3 && canFive, value }
        }
      }
    }
    chosen.push(top ? { i: t, tier, ...top } : { i: t, tier, tag: null, set: [], pack: '', five: false, canUpgrade: false })
  }
  return chosen.map((x) => {
    const shared = x.tag !== null && chosen.some((y) => y !== x && y.tag !== null && shares(x.set, y.set))
    const g = x.tag === null ? 0 : TOWER.bonus[x.five ? 1 : 0] * sum(x.set) * (shared ? TOWER.sharedShare : 1)
    return { pen: pens[x.i]!.id, tier: x.tier, tag: x.tag, animals: x.set.map((j) => pens[j]!.id), five: x.five, canUpgrade: x.canUpgrade, shared, guests: g }
  })
}

/** How many more species of `tag` the spot would need for a scene ("Hunters 2 of 3"): the count of distinct species seen near it. */
export function sceneCount(park: FbPark, spot: number, tag: Tag, extra?: SpeciesId): number {
  const species = new Set<SpeciesId>()
  if (extra && FB_SPECIES[extra].tags.includes(tag)) species.add(extra)
  for (const p of park.pens) {
    const f = penEnds(p).front
    if (f >= 0 && cheb(f, spot) <= TOWER.view[0] && FB_SPECIES[p.species].tags.includes(tag)) species.add(p.species)
  }
  return species.size
}

const KINDS = Object.keys(FB_SPECIES) as readonly SpeciesId[]
/** The kinds that have a mark, a bit each. */
const MARKED = TAGS.map((t) => KINDS.reduce((m, s, i) => (FB_SPECIES[s].tags.includes(t) ? m | (1 << i) : m), 0))
const kindsNear = new WeakMap<FbPark['pens'], Uint32Array>()
/** `sceneCount` for whoever asks it of every square of a park: which kinds each square sees is looked up, and not each pen measured for each (D217). */
export function scenesOver({ pens }: Pick<FbPark, 'pens'>): (spot: number, tag: Tag, extra?: SpeciesId) => number {
  let near = kindsNear.get(pens)
  if (!near) {
    kindsNear.set(pens, (near = new Uint32Array(W * H)))
    const r = TOWER.view[0]
    for (const p of pens) {
      const { front } = penEnds(p), kind = 1 << KINDS.indexOf(p.species)
      if (front < 0) continue
      for (let y = Math.max(0, yOf(front) - r); y <= Math.min(H - 1, yOf(front) + r); y++) for (let x = Math.max(0, xOf(front) - r); x <= Math.min(W - 1, xOf(front) + r); x++) near[y * W + x]! |= kind
    }
  }
  const of = near
  return (spot, tag, extra) => {
    let n = 0
    for (let m = (of[spot]! | (extra ? 1 << KINDS.indexOf(extra) : 0)) & MARKED[TAGS.indexOf(tag)]!; m; m &= m - 1) n++
    return n
  }
}

const centre = (b: FbBuilding): { x: number; y: number } => ({ x: xOf(b.corner) + BUILDING_SIDE / 2, y: yOf(b.corner) + BUILDING_SIDE / 2 })

/** s.7: the path cells no station stands within 500 m of, in a straight line on the plan. */
export function uncoveredPath(park: FbPark): number[] {
  const stations = buildingsOf(park, 'station').map(centre)
  const r2 = ACT.radiusCells * ACT.radiusCells, out: number[] = []
  for (let c = 0; c < W * H; c++) {
    if (!isPath(park.kind[c]!)) continue
    const x = xOf(c) + 0.5, y = yOf(c) + 0.5
    if (!stations.some((s) => exact.square(s.x - x) + exact.square(s.y - y) <= r2)) out.push(c)
  }
  return out
}

export const largePens = (park: FbPark): FbPen[] => park.pens.filter((p) => FB_SPECIES[p.species].large)
export const weaponsHeld = (park: FbPark): number => buildingsOf(park, 'station').reduce((n, b) => n + (b.armoury ? b.weapons : 0), 0)
export const weaponsNeeded = (park: FbPark): number => ARMOURY.weaponsPerLargePredator * largePens(park).length

/** The sections in force (by round) that the park does not meet, in the order the Act numbers them. */
export function breachesOf(park: FbPark): SectionId[] {
  const out: SectionId[] = []
  const inForce = (s: SectionId): boolean => park.round >= SECTIONS[s].round
  const control = buildingsOf(park, 'control')[0]
  if (inForce('s4') && !control) out.push('s4')
  if (inForce('s7') && uncoveredPath(park).length > 0) out.push('s7')
  if (inForce('s9') && largePens(park).some((p) => p.fence === 'wire')) out.push('s9')
  if (inForce('s11') && weaponsHeld(park) < weaponsNeeded(park)) out.push('s11')
  if (inForce('s14')) {
    const shelter = buildingsOf(park, 'shelter')[0]
    const far = (a: FbBuilding, b: FbBuilding): boolean => {
      const p = centre(a), q = centre(b)
      return exact.square(p.x - q.x) + exact.square(p.y - q.y) >= ACT.radiusCells * ACT.radiusCells
    }
    if (!shelter || (control && !far(shelter, control))) out.push('s14')
  }
  return out
}

/** Every pen's stars and what it draws by itself, before any tower counts it. */
interface PensRead {
  readonly steps: Fed | null
  readonly seenSet: Int16Array
  readonly base: readonly (Pick<PenReading, 'pen' | 'round' | 'allRound' | 'seen' | 'kept' | 'keeperSteps' | 'spoiledBy' | 'unspoilt' | 'stars'> & { readonly broken: boolean; readonly walk: Walk; readonly close: readonly SceneryKind[] })[]
  readonly plain: readonly { readonly nth: number; readonly g: number }[]
}
const walked = new WeakMap<Uint8Array, Pick<PensRead, 'steps' | 'seenSet'> & { readonly fed: boolean; readonly buildings: readonly FbBuilding[]; readonly below: Int16Array | undefined }>()
/** Where the keepers and the guests come to: the same for whatever lives in a pen of one size in one place. `kept`: for a ground that nothing is laid on any more. */
function waysOver(park: FbPark, kept: boolean): Pick<PensRead, 'steps' | 'seenSet'> {
  const { buildings, below } = park, fed = hasKeepers(park), had = kept ? walkedOver(park) : undefined
  if (had) return had
  const now = { fed, buildings, below, steps: fed ? fedFrom(park) : null, seenSet: seenCells(park) }
  if (kept) walked.set(park.kind, now)
  return now
}
function walkedOver(park: FbPark): Pick<PensRead, 'steps' | 'seenSet'> | undefined {
  const { kind, buildings, below } = park, had = walked.get(kind)
  return had && had.fed === hasKeepers(park) && had.below === below && had.buildings.length === buildings.length && had.buildings.every((b, i) => b === buildings[i]) ? had : undefined
}
/** Path steps from the visitor center's door, likewise. */
export const stepsSeen = (park: FbPark): Int16Array | undefined => walkedOver(park)?.seenSet
/** Steps from the yards once keepers come, or null: as the pens were read by, where they were. */
export const stepsFed = (park: FbPark): Fed | null => (!hasKeepers(park) ? null : walkedOver(park)?.steps ?? fedFrom(park))
interface Rounds { readonly round: number; readonly allRound: boolean }
const rounds = new WeakMap<Uint8Array, Map<string, Rounds>>(), NO_ROUND: Rounds = { round: 0, allRound: false }
/** What guests see of a pen from its other sides, kept with the ground: the same for whatever lives in it, however often its park is read. The zoo by the button has its guests at the fronts alone, as it always did. */
function roundsOf(park: FbPark, pen: FbPen, walked: Int16Array, kept: boolean): Rounds {
  if (!park.sightlines) return NO_ROUND
  const now = (): Rounds => ({ round: roundOf(pen, walked), allRound: goesRound(park, pen, walked) })
  if (!kept) return now()
  let of = rounds.get(park.kind)
  if (!of) rounds.set(park.kind, (of = new Map()))
  // An area's ground is lent with its gates as rock (areas/site.ts).
  const key = `${pen.id}:${pen.corner}:${pen.turn}:${pen.tunnel === true}:${maxXOf(park)}:${park.about !== undefined}`
  let out = of.get(key)
  if (!out) of.set(key, (out = now()))
  return out
}
function readPens(park: FbPark, kept = false): PensRead {
  const keep = kept, { steps, seenSet } = waysOver(park, kept), minds = mindsWorks(park)
  const from = kept ? lookoutFor(park) : lookoutOf(park), walkTo = walksOver(park, seenSet), base = park.pens.map((pen) => {
    const { front } = penEnds(pen)
    const seen = front >= 0 && seenSet[front]! >= 0
    const ks = steps ? stepsTo(steps, pen) : -1
    const kept = seen && ks >= 0 && ks <= FB_SPECIES[pen.species].reach
    const spoiledBy = minds ? worksInView(from, front, pen.turn) : []
    const unspoilt = kept && minds && spoiledBy.length === 0
    const broken = park.broken.includes(pen.id)
    const stars = (broken || !seen ? 0 : !kept ? 1 : !unspoilt ? 2 : 3) as 0 | 1 | 2 | 3
    return { pen, ...(seen ? roundsOf(park, pen, seenSet, keep) : NO_ROUND), seen, kept, keeperSteps: ks, spoiledBy, unspoilt, stars, broken, walk: walkTo(front), close: closeKinds(park, pen) }
  })
  const count = new Map<SpeciesId, number>()
  const plain = base.map((b) => {
    const nth = (count.get(b.pen.species) ?? 0) + 1
    count.set(b.pen.species, nth)
    return { nth, g: FB_SPECIES[b.pen.species].crowd * STAR_SHARE[b.stars] * NOVELTY[Math.min(nth, NOVELTY.length) - 1]! * FB_FENCE[b.pen.fence].view * drawShare(b.walk, park.about ? [] : b.close) * (1 + (b.allRound ? ALL_ROUND.whole : 3 * ALL_ROUND.side * b.round)) }
  })
  return { steps, seenSet, base, plain }
}
const pensRead = new WeakMap<FbPark, PensRead>()
/** The same, remembered: for a park that is done, not a draft of one. */
export function pensOf(park: FbPark): PensRead {
  let out = pensRead.get(park)
  if (!out) pensRead.set(park, (out = readPens(park, true)))
  return out
}
/** The towers of a park were `pens` its pens: the same in the same places, but for their towers. What each draws by itself no tower changes, so one look at the park answers for every platform of it. */
export const towersWith = (park: FbPark, pens: readonly FbPen[], { base, plain }: PensRead = pensOf(park)): TowerReading[] =>
  openTo(park) >= STAR_ROUND.scenes ? towersOf(pens, base.map((b) => b.seen && !b.broken), plain.map((p) => p.g)) : []

/** The stars and guests of every pen and of the park. */
export function readPark(park: FbPark, read: PensRead = readPens(park)): ParkReading {
  const { steps, seenSet, base, plain } = read, towers = towersWith(park, park.pens, read)
  // A tower's bonus is its counted animals' share: each carries its part, with the tower's mark.
  const extra = base.map(() => 0)
  const scenes: Tag[][] = base.map(() => [])
  const index = new Map(park.pens.map((p, i) => [p.id, i]))
  for (const t of towers) {
    if (t.tag === null) continue
    const share = TOWER.bonus[t.five ? 1 : 0] * (t.shared ? TOWER.sharedShare : 1)
    for (const id of t.animals) {
      const i = index.get(id)!
      extra[i]! += share * plain[i]!.g
      if (!scenes[i]!.includes(t.tag)) scenes[i]!.push(t.tag)
    }
  }
  let guests = 0
  const pens = base.map((b, i): PenReading => {
    const g = plain[i]!.g + extra[i]!
    guests += g
    const lack: Lack = !b.seen ? 'path' : hasKeepers(park) && !b.kept ? 'bowl' : mindsWorks(park) && !b.unspoilt ? 'eye' : null
    return { ...b, scenes: scenes[i]!, nth: plain[i]!.nth, guests: Math.round(g), lack }
  })
  const herd = park.herd ? readHerd(park, steps, seenSet) : null
  if (herd) guests += herd.guests
  for (const l of park.lines ?? []) if (l.open) guests += readLines(park).get(l.id)!.guests
  for (const c of park.coasters ?? []) if (c.open !== undefined) guests += readCoasters(park).get(c.id)!.guests
  const breaches = breachesOf(park)
  const total = Math.round(guests)
  return { pens, towers, herd, guests: total, breaches, counted: breaches.length ? 0 : total }
}

/** The mammoths' stars as any pen's: seen from their front, kept at their back within MAMMOTHS.reach, unspoilt at the front. */
function readHerd(park: FbPark, steps: Fed | null, seenSet: Int16Array): HerdReading {
  const { front, back } = park.herd!
  const seen = front >= 0 && seenSet[front]! >= 0
  const ks = steps && back >= 0 ? steps.back[back]! : -1
  const kept = seen && ks >= 0 && ks <= MAMMOTHS.reach
  const minds = mindsWorks(park), spoiledBy = minds ? worksInView(lookoutOf(park), front) : []
  const unspoilt = kept && minds && spoiledBy.length === 0
  const stars = (!seen ? 0 : !kept ? 1 : !unspoilt ? 2 : 3) as 0 | 1 | 2 | 3
  const lack: Lack = !seen ? 'path' : !kept ? 'bowl' : !unspoilt ? 'eye' : null
  // R142 (2): one mammoth a part staked, so a herd closed short draws its share of the whole herd's crowd.
  const share = park.plots.length / ICE_AGE.parts.length
  return { stars, seen, kept, unspoilt, spoiledBy, guests: Math.round(MAMMOTHS.crowd * share * STAR_SHARE[stars]), lack }
}

/**
 * R136 (1): a broken pen's turn (or a broken ground's). `days` is the day's ends until a keeper yard mends it, 1 for the end
 * of the day about to run; null while `need` keeps it from mending (not seen: 'path'; seen but no
 * yard's keepers reach its back with food: 'bowl').
 */
export interface MendTurn {
  readonly pen: number
  readonly days: number | null
  readonly need: 'path' | 'bowl' | null
}

const turnsOf = new WeakMap<FbPark, readonly MendTurn[]>()
/**
 * R136 (1): at a day's end each keeper yard (the lab is the first, 04 3.4) mends one broken pen that is
 * seen and that its own keepers reach with food, the nearest to it first: across all yards, the pairs
 * of yard and pen in order of lane steps (then the yard placed first, then the pen), each yard and each
 * pen taken once a day. The days ahead are played the same way on the park as it stands, so a pen's
 * turn is a promise only while nothing is built: a yard placed or a pen paid for moves the queue up.
 * One row per broken pen, in the order of `park.broken`.
 */
export function mendTurns(park: FbPark, reading: ParkReading = readPark(park)): readonly MendTurn[] {
  if (!park.broken.length) return []
  let out = turnsOf.get(park)
  if (out) return out
  const yards = park.buildings.filter(hasMouth).sort((a, b) => a.id - b.id)
  const steps = yards.map((y) => fedFrom(park, [doorOf(y)]))
  const pairs: { steps: number; yard: number; pen: number }[] = []
  const need = new Map<number, 'path' | 'bowl'>()
  // A ground's broken fence (core round nine) mends by the same needs as a pen: seen at its gate, fed at its back.
  const seenSet = park.grounds.length ? seenCells(park) : null
  for (const id of park.broken) {
    const r = reading.pens.find((p) => p.pen.id === id)
    const g = r ? null : park.grounds.find((x) => x.id === id)
    if (!r && !g) continue
    const seen = r ? r.seen : g!.front >= 0 && seenSet![g!.front]! >= 0
    if (!seen) { need.set(id, 'path'); continue }
    const reach = FB_SPECIES[r ? r.pen.species : g!.species].reach
    let any = false
    yards.forEach((_, i) => {
      const s = r ? stepsTo(steps[i]!, r.pen) : g!.back >= 0 ? steps[i]!.back[g!.back]! : -1
      if (s >= 0 && s <= reach) { pairs.push({ steps: s, yard: i, pen: id }); any = true }
    })
    if (!any) need.set(id, 'bowl')
  }
  pairs.sort((a, b) => a.steps - b.steps || a.yard - b.yard || a.pen - b.pen)
  const day = new Map<number, number>()
  for (let d = 1; day.size + need.size < park.broken.length; d++) {
    const busy = new Set<number>()
    let mended = 0
    for (const p of pairs) {
      if (busy.has(p.yard) || day.has(p.pen)) continue
      busy.add(p.yard); day.set(p.pen, d); mended++
    }
    if (!mended) break
  }
  out = park.broken.map((pen) => ({ pen, days: day.get(pen) ?? null, need: day.has(pen) ? null : need.get(pen) ?? 'bowl' }))
  turnsOf.set(park, out)
  return out
}

/**
 * R136 (2): what mending a broken pen now costs, a share of what its animal and a wire fence cost to build, whatever fence
 * it has: an electric one bought for a pen that lay broken had made its mending dearer ($1.4M to $2.0M, zoo-3). A ground's
 * (core round nine), as a pen's of its species: no price for a ground is set yet (the design round's).
 */
export const mendPriceM = (pen: Pick<FbPen, 'species'>): number => MEND.share * (FB_SPECIES[pen.species].priceM + FB_FENCE.wire.priceM)

/** The pen or the ground a broken id names (`park.broken` holds both since core round nine). */
export const brokenThing = (park: FbPark, id: number): Pick<FbPen, 'species' | 'fence'> | undefined =>
  park.pens.find((p) => p.id === id) ?? park.grounds.find((g) => g.id === id)

/** Steps a team walks from `from` doors to a pen, over path and lane to its front or its back, or through the tunnels to its door. */
export function teamSteps(park: FbPark, from: readonly number[], pen: FbPen): number {
  if (!from.length) return -1
  const steps = stepsFrom(park, from, (k) => isPath(k) || isLane(k))
  const { front, back } = penEnds(pen)
  const a = front >= 0 ? steps[front]! : -1, b = pen.tunnel ? stepsTo(fedFrom(park, from), pen) : back >= 0 ? steps[back]! : -1
  return a < 0 ? b : b < 0 ? a : Math.min(a, b)
}

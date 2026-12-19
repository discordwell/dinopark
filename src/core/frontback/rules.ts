/**
 * 04 3.3 to 3.7 and 6: a pen's stars, scenes, guests a day, and the Act's sections. Every function
 * here reads a park and changes nothing.
 */
import type { SpeciesId } from '../../contract/park.ts'
import {
  ACT, ARMOURY, BUILDING_SIDE, FB_BUILDING, FB_FENCE, FB_SPECIES, ICE_AGE, MAMMOTHS, MEND, NOVELTY, SCENE_BONUS, SECTIONS, STARS, STAR_SHARE,
  type SectionId, type Tag,
} from '../data/frontBack.ts'
import { H, KIND, W, buildingsOf, cheb, doorOf, isLane, isPath, penEnds, xOf, yOf, type FbBuilding, type FbPark, type FbPen } from './park.ts'
import { stepsFrom } from './ways.ts'

/** The round each star and scenes come into force (04 5). */
export const STAR_ROUND = { kept: 1, unspoilt: 2, scenes: 4 } as const

/** What a pen lacks next, the one icon on its gate sign (04 3, first paragraph). */
export type Lack = 'path' | 'bowl' | 'eye' | null

export interface PenReading {
  readonly pen: FbPen
  readonly stars: 0 | 1 | 2 | 3
  readonly seen: boolean
  readonly kept: boolean
  /** Lane steps from its back to the nearest yard, -1 when no lane reaches it. */
  readonly keeperSteps: number
  readonly unspoilt: boolean
  /** The works cells within 2 of its viewing spot: the hand's red lines. */
  readonly spoiledBy: readonly number[]
  /** The tags of the scenes it stands in. */
  readonly scenes: readonly Tag[]
  /** 1, 2, 3...: which pen of its species this is, in the order they were placed. */
  readonly nth: number
  readonly guests: number
  readonly lack: Lack
  /** Broken in the night (04 8.5): no stars until it mends, at the end of a day it is seen and kept. */
  readonly broken: boolean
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
  /** The mammoths once landed (R138 (2)); null before. Their guests are in `guests`. */
  readonly herd: HerdReading | null
  readonly guests: number
  readonly breaches: readonly SectionId[]
  /** Guests counted toward the demand: none while the Act is breached. */
  readonly counted: number
}

/** Lane steps from every yard's door (the lab is the first yard) along the lane. */
export function keeperSteps(park: FbPark): Int16Array {
  const doors = park.buildings.filter((b) => b.kind === 'lab' || b.kind === 'yard').map(doorOf)
  return stepsFrom(park, doors, isLane)
}

/** Path cells joined to the visitor center's door. */
export function seenCells(park: FbPark): Int16Array {
  return stepsFrom(park, [doorOf(park.buildings.find((b) => b.kind === 'visitorCenter')!)], isPath)
}

/** True where a cell is works (04 3.5): a lane, a keeper yard, a station or armoury, the control room. */
export function worksMask(park: FbPark): Uint8Array {
  const m = new Uint8Array(W * H)
  for (let c = 0; c < W * H; c++) {
    const k = park.kind[c]!
    if (isLane(k)) m[c] = 1
    else if (k === KIND.building) {
      const b = park.buildings.find((x) => x.id === park.owner[c])
      if (b && FB_BUILDING[b.kind].works) m[c] = 1
    }
  }
  return m
}

/** The works cells within the unspoilt distance of `spot`, nearest first. */
export function spoilersOf(works: Uint8Array, spot: number): number[] {
  if (spot < 0) return []
  const r = STARS.unspoiltCells, out: number[] = []
  const x0 = xOf(spot), y0 = yOf(spot)
  for (let y = y0 - r; y <= y0 + r; y++) {
    for (let x = x0 - r; x <= x0 + r; x++) {
      if (x < 0 || y < 0 || x >= W || y >= H) continue
      if (works[y * W + x]) out.push(y * W + x)
    }
  }
  return out.sort((a, b) => cheb(a, spot) - cheb(b, spot) || a - b)
}

/**
 * 04 3.6: three different species that share a tag, all seen from spots within 3 cells of each
 * other. Returns, for each seen pen (by index in `pens`), the tags of the scenes it stands in.
 */
export function scenesOf(pens: readonly FbPen[], seen: readonly boolean[]): Tag[][] {
  const out: Tag[][] = pens.map(() => [])
  const spots = pens.map((p) => penEnds(p).front)
  const near = (i: number, j: number): boolean => cheb(spots[i]!, spots[j]!) <= STARS.sceneCells
  for (let i = 0; i < pens.length; i++) {
    if (!seen[i]) continue
    for (const tag of FB_SPECIES[pens[i]!.species].tags) {
      const mates = []
      for (let j = 0; j < pens.length; j++) {
        if (j === i || !seen[j] || !near(i, j) || pens[j]!.species === pens[i]!.species) continue
        if (FB_SPECIES[pens[j]!.species].tags.includes(tag)) mates.push(j)
      }
      let found = false
      for (let a = 0; a < mates.length && !found; a++) {
        for (let b = a + 1; b < mates.length && !found; b++) {
          const pa = pens[mates[a]!]!, pb = pens[mates[b]!]!
          if (pa.species !== pb.species && near(mates[a]!, mates[b]!)) found = true
        }
      }
      if (found) out[i]!.push(tag)
    }
  }
  return out
}

/** How many more species of `tag` the spot would need for a scene ("Hunters 2 of 3"): the count of distinct species seen near it. */
export function sceneCount(park: FbPark, spot: number, tag: Tag, extra?: SpeciesId): number {
  const species = new Set<SpeciesId>()
  if (extra && FB_SPECIES[extra].tags.includes(tag)) species.add(extra)
  for (const p of park.pens) {
    const f = penEnds(p).front
    if (f >= 0 && cheb(f, spot) <= STARS.sceneCells && FB_SPECIES[p.species].tags.includes(tag)) species.add(p.species)
  }
  return species.size
}

const centre = (b: FbBuilding): { x: number; y: number } => ({ x: xOf(b.corner) + BUILDING_SIDE / 2, y: yOf(b.corner) + BUILDING_SIDE / 2 })

/** s.7: the path cells no station stands within 500 m of, in a straight line on the plan. */
export function uncoveredPath(park: FbPark): number[] {
  const stations = buildingsOf(park, 'station').map(centre)
  const r2 = ACT.radiusCells * ACT.radiusCells, out: number[] = []
  for (let c = 0; c < W * H; c++) {
    if (!isPath(park.kind[c]!)) continue
    const x = xOf(c) + 0.5, y = yOf(c) + 0.5
    if (!stations.some((s) => (s.x - x) ** 2 + (s.y - y) ** 2 <= r2)) out.push(c)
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
      return (p.x - q.x) ** 2 + (p.y - q.y) ** 2 >= ACT.radiusCells * ACT.radiusCells
    }
    if (!shelter || (control && !far(shelter, control))) out.push('s14')
  }
  return out
}

/** The stars and guests of every pen and of the park. */
export function readPark(park: FbPark): ParkReading {
  const steps = park.round >= STAR_ROUND.kept ? keeperSteps(park) : null
  const seenSet = seenCells(park)
  const works = park.round >= STAR_ROUND.unspoilt ? worksMask(park) : null
  const base = park.pens.map((pen) => {
    const { front, back } = penEnds(pen)
    const seen = front >= 0 && seenSet[front]! >= 0
    const ks = steps && back >= 0 ? steps[back]! : -1
    const kept = seen && ks >= 0 && ks <= FB_SPECIES[pen.species].reach
    const spoiledBy = works ? spoilersOf(works, front) : []
    const unspoilt = kept && works !== null && spoiledBy.length === 0
    const broken = park.broken.includes(pen.id)
    const stars = (broken || !seen ? 0 : !kept ? 1 : !unspoilt ? 2 : 3) as 0 | 1 | 2 | 3
    return { pen, seen, kept, keeperSteps: ks, spoiledBy, unspoilt, stars, broken }
  })
  const scenes = park.round >= STAR_ROUND.scenes ? scenesOf(park.pens, base.map((b) => b.seen && !b.broken)) : park.pens.map(() => [] as Tag[])
  const count = new Map<SpeciesId, number>()
  let guests = 0
  const pens = base.map((b, i): PenReading => {
    const nth = (count.get(b.pen.species) ?? 0) + 1
    count.set(b.pen.species, nth)
    const sp = FB_SPECIES[b.pen.species]
    const g = sp.crowd * STAR_SHARE[b.stars] * NOVELTY[Math.min(nth, NOVELTY.length) - 1]! * FB_FENCE[b.pen.fence].view * (1 + SCENE_BONUS * scenes[i]!.length)
    guests += g
    const lack: Lack = !b.seen ? 'path' : park.round >= STAR_ROUND.kept && !b.kept ? 'bowl' : park.round >= STAR_ROUND.unspoilt && !b.unspoilt ? 'eye' : null
    return { ...b, scenes: scenes[i]!, nth, guests: Math.round(g), lack }
  })
  const herd = park.herd ? readHerd(park, steps, seenSet, works) : null
  if (herd) guests += herd.guests
  const breaches = breachesOf(park)
  const total = Math.round(guests)
  return { pens, herd, guests: total, breaches, counted: breaches.length ? 0 : total }
}

/** The mammoths' stars as any pen's: seen from their front, kept at their back within MAMMOTHS.reach, unspoilt at the front. */
function readHerd(park: FbPark, steps: Int16Array | null, seenSet: Int16Array, works: Uint8Array | null): HerdReading {
  const { front, back } = park.herd!
  const seen = front >= 0 && seenSet[front]! >= 0
  const ks = steps && back >= 0 ? steps[back]! : -1
  const kept = seen && ks >= 0 && ks <= MAMMOTHS.reach
  const spoiledBy = works ? spoilersOf(works, front) : []
  const unspoilt = kept && works !== null && spoiledBy.length === 0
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
  const yards = park.buildings.filter((b) => b.kind === 'lab' || b.kind === 'yard').sort((a, b) => a.id - b.id)
  const steps = yards.map((y) => stepsFrom(park, [doorOf(y)], isLane))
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
    const back = r ? penEnds(r.pen).back : g!.back
    const reach = FB_SPECIES[r ? r.pen.species : g!.species].reach
    let any = false
    yards.forEach((_, i) => {
      const s = back >= 0 ? steps[i]![back]! : -1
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
 * R136 (2): what mending a broken pen now costs, a share of what its animal and fence cost to build; a ground's
 * (core round nine), as a pen's of its species and fence: no price for a ground is set yet (the design round's).
 */
export const mendPriceM = (pen: Pick<FbPen, 'species' | 'fence'>): number => MEND.share * (FB_SPECIES[pen.species].priceM + FB_FENCE[pen.fence].priceM)

/** The pen or the ground a broken id names (`park.broken` holds both since core round nine). */
export const brokenThing = (park: FbPark, id: number): Pick<FbPen, 'species' | 'fence'> | undefined =>
  park.pens.find((p) => p.id === id) ?? park.grounds.find((g) => g.id === id)

/** Steps a team walks from `from` doors to a pen, over path and lane, to its front or its back. */
export function teamSteps(park: FbPark, from: readonly number[], pen: FbPen): number {
  if (!from.length) return -1
  const steps = stepsFrom(park, from, (k) => isPath(k) || isLane(k))
  const { front, back } = penEnds(pen)
  const a = front >= 0 ? steps[front]! : -1, b = back >= 0 ? steps[back]! : -1
  return a < 0 ? b : b < 0 ? a : Math.min(a, b)
}

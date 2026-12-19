/**
 * The park at the cut, as plain data: what the night's generator reads of a front-and-back park
 * (with the Ice Age's staked plots and the attack's moment, round three)
 * (gameplay's asks of 07:50Z and 09:06Z, its `nightSiteOfFb` reads this and nothing else of an
 * FbPark): the guest path and keeper lane as cells and where they bridge water, each pen with what it
 * has and lacks, every building with its door (stations with their armoury, the control room the
 * player sits in), the run's breakouts with their answers, and the round's demand. No ordered walk.
 * JSON-safe, so a scripted player's park can be written out and read back by the test door.
 *
 * The new core keeps no roster and hurts nobody by day: a breakout's answer is a team's steps and a
 * bill (04 3.10). The night's detail and their names stay the night's.
 */
import type { SpeciesId, Terrain } from '../../contract/park.ts'
import { FODDER } from '../data/animals.ts'
import { PEN_FACTS } from '../data/economy.ts'
import { BUILDING_SIDE, FB_SPECIES, ROUNDS, STARS, type BuildingKind, type FenceKind, type GroundUse, type Tag } from '../data/frontBack.ts'
import { FENCES } from '../data/parts.ts'
import { SPECIES } from '../data/species.ts'
import { newRisk } from '../park/newPark.ts'
import { supplyPark } from '../testing/cut.ts'
import { seedOf } from '../ids.ts'
import { groundsOf } from './grounds.ts'
import { reading } from './hand.ts'
import { doorSide, parkStateOf } from './night.ts'
import { H, W, buildingsOf, cheb, doorOf, isLane, isPath, occupiedRoom, penEnds, sideOf, squareCells, type Attack, type FbPark, type PastBreakout, type Turn } from './park.ts'
import { stepsFrom } from './ways.ts'

/**
 * Who is out of a pen when the lights go (05 section 5, "Fence: who is out, as built. Electric pens
 * are open. A moat holds its animal all night."): a moat holds, an electric fence is open, wire holds
 * an animal no stronger than it (hungry, one stronger) and lets out a stronger one, as the night is
 * built. `tie` is an animal as strong as its wire that does not get out on a tie: the night's seed
 * decides it. A pen broken in an earlier night and not mended is out. A breakout by day is not: its
 * answer was by day, and the animal stands behind the fence it was put back behind (`breakouts`).
 */
export type PenOut = 'out' | 'held' | 'tie'

export interface CutPen {
  readonly id: number
  readonly species: SpeciesId
  readonly name: string
  /** The player gave the name (a rename by day); false when it is the name the game gave. */
  readonly named: boolean
  /** Animals in the pen: a pack animal's packs of FODDER.packSize, one of anything else. */
  readonly count: number
  /** The packs it comes out as at night (0 for a lone animal). */
  readonly packs: number
  readonly hunter: boolean
  readonly large: boolean
  readonly out: PenOut
  /** This pen's breakouts by day, in order, with the answer each had (the record, not who is out). */
  readonly breakouts: readonly { readonly day: number; readonly answer: 'stun' | 'lethal' }[]
  readonly fence: FenceKind
  readonly turn: Turn
  readonly cells: readonly number[]
  /** The viewing spot: where guests stand, on the path (04 3.1). */
  readonly front: number
  /** The keeper gate, on the lane. */
  readonly back: number
  readonly stars: 0 | 1 | 2 | 3
  /** Its viewing spot is on the guest path (the first star). */
  readonly seen: boolean
  /** A keeper with food reaches its back from a yard (the second star; needs it seen). */
  readonly kept: boolean
  /** No keeper with food reaches its back, seen or not: the animal is hungry. */
  readonly hungry: boolean
  readonly scenes: readonly Tag[]
  readonly guests: number
  /** Broken in an earlier night and not yet mended (04 8.5): no stars. */
  readonly broken: boolean
}

/** A staked part of the Ice Age project (04 8.3: it stays in the night as a staked plot). */
export interface CutPlot {
  readonly id: number
  /** Which part of the project it is, from 0. */
  readonly part: number
  readonly cells: readonly number[]
}

export interface CutBuilding {
  readonly id: number
  readonly kind: BuildingKind
  readonly cells: readonly number[]
  readonly door: number
  readonly armoury: boolean
  readonly weapons: number
  /** The room the player sits in (a control room, or the lab before there is one): where the claw comes. */
  readonly occupied: boolean
  /** The detail lost in an earlier night, named here (04 8.5). */
  readonly fallen: readonly string[]
}

/** A viewing spot: a front on the guest path, the pens guests saw from it, and of those the hunters that can see you there (04 7). */
export interface CutSpot {
  readonly cell: number
  readonly pens: readonly number[]
  readonly hunters: readonly number[]
}

/** A keeper yard: its door, and the back gates its keepers reach with food (lane steps within the animal's reach, 04 3.4). */
export interface CutYard {
  readonly building: number
  readonly door: number
  readonly backs: readonly { readonly pen: number; readonly cell: number; readonly steps: number }[]
}

/** A scene: three species or more under one mark, seen from spots within STARS.sceneCells of each other (04 3.6). */
export interface CutScene {
  readonly tag: Tag
  readonly pens: readonly number[]
}

/**
 * A refuge the night has, built by the player or added by the cut. The cut adds stations only to a
 * park that built none (05 rule 12), by the old Act's reach, at the cells the night stands them on.
 */
export interface CutStation {
  /** The building, or null for one the cut added. */
  readonly building: number | null
  /** The night's one cell for it: the cell of its footprint beside its door. */
  readonly cell: number
  /** The way cell outside its door: the job place. */
  readonly door: number
  readonly armoury: boolean
  readonly weapons: number
  /** Its door is off the guest path: a hidden station (04 7). */
  readonly hidden: boolean
}

/** The control room the player sat in, or the staff shelter: built, or added by the cut where the night needs one. */
export interface CutRoom {
  readonly building: number | null
  readonly cell: number
  readonly door: number
}

export interface CutPark {
  readonly mapSeed: number
  readonly width: number
  readonly height: number
  readonly terrain: readonly Terrain[]
  /** Cells of the guest path, the visitor center's door first; an underpass is in both lists. */
  readonly path: readonly number[]
  readonly lane: readonly number[]
  /** Path and lane cells laid over water: bridges. */
  readonly bridges: readonly number[]
  readonly pens: readonly CutPen[]
  readonly buildings: readonly CutBuilding[]
  /** The headline: the pen of the most menacing species (the larger pen, then the first placed, on a tie; the night's rule 34). */
  readonly headline: number | null
  readonly spots: readonly CutSpot[]
  readonly yards: readonly CutYard[]
  readonly scenes: readonly CutScene[]
  /** Every refuge the night has: the player's stations, or the cut's when the player built none. */
  readonly stations: readonly CutStation[]
  /** Where the claw comes in: the first control room, or the cell the cut stands one on. */
  readonly controlRoom: CutRoom | null
  /** The way out: the staff shelter, or the cell the cut stands one on. */
  readonly shelter: CutRoom | null
  readonly visitorCenterDoor: number
  readonly labDoor: number
  readonly guests: number
  /** The round's demand in guests a day. */
  readonly demand: number
  readonly cashM: number
  readonly day: number
  readonly round: number
  /** Every breakout of the run, with its answer, in the order the days sounded them. */
  readonly breakouts: readonly PastBreakout[]
  /** The Ice Age's staked parts, the cutting part included (04 8). */
  readonly plots: readonly CutPlot[]
  /** The open grounds (06 rule 2), the mammoths' herd once landed among them. */
  readonly grounds: readonly CutGround[]
  /** When the cut came and the N the animals waited, or null for a cut the test door made (B) before it. */
  readonly attack: Attack | null
}

/** Who is out of a fence when the lights go (see `PenOut`): a pen's animal, or a ground's. */
function outOf(species: SpeciesId, fence: FenceKind, hungry: boolean, broken: boolean): PenOut {
  const sp = SPECIES[species].breach
  const strength = sp.strength + (hungry ? PEN_FACTS.hungryStrength : 0)
  const ties = FENCES[1].ties
  return broken || fence === 'electric' ? 'out' : fence === 'moat' ? 'held'
    : strength > ties || (strength === ties && sp.getsOutOnTie) ? 'out' : strength === ties ? 'tie' : 'held'
}

/**
 * A ground at the cut (06 rule 2; grounds.ts): its cells (open ground the night walks), its fence on their
 * edge, its gate on the path and its keeper gate on the lane, and what lives on it, out as a pen's animal
 * is (the mammoths' herd is never out: no rule yet makes them a night's animal).
 */
export interface CutGround {
  readonly id: number
  readonly use: GroundUse
  readonly species: SpeciesId | 'mammoth'
  readonly name: string
  readonly head: number
  readonly cells: readonly number[]
  readonly fence: FenceKind | null
  readonly front: number
  readonly back: number
  /** Its animals are hunters: the night's raptors. */
  readonly hunter: boolean
  readonly out: PenOut
  /** No keeper with food reaches its back gate. */
  readonly hungry: boolean
  /** Broken in an earlier night and not yet mended (04 8.5). */
  readonly broken: boolean
}

function groundsAtCut(park: FbPark): CutGround[] {
  const yards = park.buildings.filter((b) => b.kind === 'lab' || b.kind === 'yard').map(doorOf)
  const steps = stepsFrom(park, yards, isLane)
  return groundsOf(park).map((g): CutGround => {
    const broken = park.broken.includes(g.id)
    if (g.species === 'mammoth') return { ...g, hunter: false, out: 'held', hungry: false, broken }
    const ks = g.back >= 0 ? steps[g.back]! : -1
    const hungry = !(ks >= 0 && ks <= FB_SPECIES[g.species].reach)
    return { ...g, hunter: FB_SPECIES[g.species].tags.includes('hunter'), out: outOf(g.species, g.fence ?? 'wire', hungry, broken), hungry, broken }
  })
}

export function cutOf(park: FbPark): CutPark {
  const r = reading(park)
  const vc = park.buildings.find((b) => b.kind === 'visitorCenter')!
  const lab = park.buildings.find((b) => b.kind === 'lab')!
  const path: number[] = [], lane: number[] = []
  for (let c = 0; c < park.kind.length; c++) {
    if (isPath(park.kind[c]!)) path.push(c)
    if (isLane(park.kind[c]!)) lane.push(c)
  }
  const vcDoor = doorOf(vc)
  const occupied = occupiedRoom(park)
  path.sort((a, b) => (a === vcDoor ? -1 : b === vcDoor ? 1 : a - b))
  const pens = r.pens.map((p): CutPen => {
    const sp = SPECIES[p.pen.species].breach
    const packs = sp.role.kind === 'fodder' ? sp.role.packsWhenLoose : 0
    const hungry = !(p.keeperSteps >= 0 && p.keeperSteps <= FB_SPECIES[p.pen.species].reach)
    const out = outOf(p.pen.species, p.pen.fence, hungry, p.broken)
    return {
      id: p.pen.id,
      species: p.pen.species,
      name: p.pen.name,
      named: p.pen.named === true,
      count: packs > 0 ? packs * FODDER.packSize : 1,
      packs,
      hunter: FB_SPECIES[p.pen.species].tags.includes('hunter'),
      large: FB_SPECIES[p.pen.species].large,
      out,
      breakouts: park.breakouts.filter((b) => b.pen === p.pen.id).map((b) => ({ day: b.day, answer: b.rounds })),
      fence: p.pen.fence,
      turn: p.pen.turn,
      cells: squareCells(p.pen.corner, sideOf(p.pen.species))!,
      ...penEnds(p.pen),
      stars: p.stars,
      seen: p.seen,
      kept: p.kept,
      hungry,
      scenes: p.scenes,
      guests: p.guests,
      broken: p.broken,
    }
  })
  const { stations, controlRoom, shelter } = refugesOf(park)
  return {
    mapSeed: park.mapSeed,
    width: W,
    height: H,
    terrain: [...park.terrain],
    path,
    lane,
    bridges: [...new Set([...path, ...lane])].filter((c) => park.terrain[c] === 'water').sort((a, b) => a - b),
    pens,
    buildings: park.buildings.map((b) => ({
      id: b.id, kind: b.kind, cells: squareCells(b.corner, BUILDING_SIDE)!, door: doorOf(b), armoury: b.armoury, weapons: b.weapons, occupied: b === occupied,
      fallen: park.fallen.filter((f) => f.building === b.id).map((f) => f.name),
    })),
    headline: headlineOf(park),
    spots: spotsOf(pens),
    yards: yardsOf(park),
    scenes: scenesIn(pens),
    stations,
    controlRoom,
    shelter,
    visitorCenterDoor: vcDoor,
    labDoor: doorOf(lab),
    guests: r.guests,
    demand: ROUNDS[park.round]!.guests,
    cashM: park.cashM,
    day: park.day,
    round: park.round,
    breakouts: park.breakouts,
    plots: park.plots.map((p) => ({ id: p.id, part: p.part, cells: squareCells(p.corner, p.side)! })),
    grounds: groundsAtCut(park),
    attack: park.attack,
  }
}

/** 04 3.6's scenes as groups: for each mark, the pens standing in a scene of it, joined where their fronts are within STARS.sceneCells. */
function scenesIn(pens: readonly CutPen[]): CutScene[] {
  const out: CutScene[] = []
  const tags = [...new Set(pens.flatMap((p) => p.scenes))]
  for (const tag of tags) {
    const left = pens.filter((p) => p.scenes.includes(tag))
    while (left.length) {
      const group = [left.shift()!]
      for (let i = 0; i < group.length; i++) {
        for (let j = left.length - 1; j >= 0; j--) if (cheb(group[i]!.front, left[j]!.front) <= STARS.sceneCells) group.push(...left.splice(j, 1))
      }
      out.push({ tag, pens: group.map((p) => p.id).sort((a, b) => a - b) })
    }
  }
  return out
}

/** Each front on the guest path, with the pens it shows and the hunters among them. */
function spotsOf(pens: readonly CutPen[]): CutSpot[] {
  const at = new Map<number, CutPen[]>()
  for (const p of pens) if (p.seen) at.set(p.front, [...(at.get(p.front) ?? []), p])
  return [...at].sort(([a], [b]) => a - b).map(([cell, ps]) => ({ cell, pens: ps.map((p) => p.id), hunters: ps.filter((p) => p.hunter).map((p) => p.id) }))
}

/** Each keeper yard with the back gates its keepers reach, by lane steps from its door. */
function yardsOf(park: FbPark): CutYard[] {
  return buildingsOf(park, 'yard').map((y) => {
    const door = doorOf(y)
    const steps = stepsFrom(park, [door], isLane)
    const backs = park.pens.flatMap((p) => {
      const { back } = penEnds(p)
      const n = back >= 0 ? steps[back]! : -1
      return n >= 0 && n <= FB_SPECIES[p.species].reach ? [{ pen: p.id, cell: back, steps: n }] : []
    })
    return { building: y.id, door, backs }
  })
}

/** The night's rule 34: the most menacing species' pen; the larger pen, then the first placed, on a tie. */
function headlineOf(park: FbPark): number | null {
  let best: FbPark['pens'][number] | null = null
  for (const p of park.pens) {
    if (!best) { best = p; continue }
    const menace = SPECIES[p.species].builder.menace - SPECIES[best.species].builder.menace
    const side = sideOf(p.species) - sideOf(best.species)
    if (menace > 0 || (menace === 0 && (side > 0 || (side === 0 && p.id < best.id)))) best = p
  }
  return best?.id ?? null
}

/** The way cell beside a one-cell refuge: the first neighbour on the path or the lane, else the first free one. */
function doorBeside(park: FbPark, c: number): number {
  const x = c % W
  const around = [c - W, c + 1, c + W, c - 1].filter((n) => n >= 0 && n < W * H && Math.abs((n % W) - x) <= 1)
  return around.find((n) => isPath(park.kind[n]!) || isLane(park.kind[n]!)) ?? around.find((n) => park.kind[n] === 0) ?? around[0]!
}

/**
 * The refuges the night has, from the park written as the night reads it (night.ts): the player's
 * stations, control room and shelter, each on the cell of its footprint beside its door; where the
 * park has none, the cells the cut stands them on (a control room or shelter on the free cell beside
 * the walk nearest the visitor center; stations, only when the player built none, by the old Act's
 * reach, as the cut's follower would place them).
 */
function refugesOf(park: FbPark): { stations: CutStation[]; controlRoom: CutRoom | null; shelter: CutRoom | null } {
  const state = parkStateOf(park)
  const room = (b: FbPark['buildings'][number] | undefined, cell: number | null): CutRoom | null =>
    b ? { building: b.id, cell: doorSide(b), door: doorOf(b) } : cell === null ? null : { building: null, cell, door: doorBeside(park, cell) }
  const control = buildingsOf(park, 'control')[0]
  const built = buildingsOf(park, 'station').map((b): CutStation => ({
    building: b.id, cell: doorSide(b), door: doorOf(b), armoury: b.armoury, weapons: b.armoury ? b.weapons : 0, hidden: !isPath(park.kind[doorOf(b)]!),
  }))
  const supplied = built.length || state.bunker === null || state.strongpoint === null ? [] : supplyPark(state, newRisk(), seedOf(park.mapSeed)).park.stations
  const stations = built.length ? built : supplied.map((cell): CutStation => {
    const door = doorBeside(park, cell)
    return { building: null, cell, door, armoury: false, weapons: 0, hidden: !isPath(park.kind[door]!) }
  })
  return { stations, controlRoom: room(control, state.bunker), shelter: room(buildingsOf(park, 'shelter')[0], state.strongpoint) }
}

/**
 * Unit `level`. `generateBreachLevel(park, risk, seed)`: the contract between the two halves
 * (rules 61 to 79, R5, R7, R11, R13; section 4 of notes/design/01-mechanics.md). Pure: the same park,
 * risk and seed give the same level, and every random draw (tie rolls, the cull, strike distances,
 * member rolls) is resolved here from `createRng(seed).fork(label)`.
 */
import { CellHeap } from '../core/geom/heap.ts'
import type { PenFacts } from '../contract/builder.ts'
import type { MemberId, PackId, PenId, Seed, SiteCell } from '../contract/ids.ts'
import type { BreachLevel, Cause, CellKind, Held05, LevelAnimal, LevelDraws, LevelPack, LevelRelay, TourWaypoint } from '../contract/level.ts'
import type { PackSpecies, PenState, PublicPark, RiskAct, RiskRecord, SpeciesId } from '../contract/park.ts'
import type { Headline, Ratings } from '../contract/ratings.ts'
import { HEADLINE, FODDER, LARGE, LEADER_PATROL } from '../core/data/animals.ts'
import { AMMO, DETAIL_BREACH, DOOR, JOB, PLANE_NIGHT } from '../core/data/breach.ts'
import { PEN_FACTS } from '../core/data/economy.ts'
import { BAND, ESTIMATE, FIRST_RIFLE, LEVEL, LEVEL_WORLD, PACK_SPAWNS, STEP_COST } from '../core/data/level.ts'
import { FENCES } from '../core/data/parts.ts'
import { RULES_VERSION } from '../core/data/rules.ts'
import { CELL_WORLD_METRES, SITE } from '../core/data/scale.ts'
import { PACKS, SPECIES } from '../core/data/species.ts'
import { OPENING, biteOf } from '../core/data/opening.ts'
import { NO_PEN, cellCentreWorld, cellOfWorld, cellX, cellY, packId, relayId, riskActIndex } from '../core/ids.ts'
import { heldHome } from '../core/breach/animals/spawn.ts'
import { allPenFacts, gapBetween, networkCells, riskScore } from '../core/park/facts.ts'
import { buildingCells, keeperHatch, neighbours, penCells } from '../core/park/footprint.ts'
import { isBoltHole } from '../core/ratings/funding.ts'
import { ratePark } from '../core/ratings/rate.ts'
import { createRng } from '../core/rng.ts'
import { buildGeometry, buildingDoor, buildingDoors, gateInside, isWalkStep, relayCellOf, spawnOf, walkSteps, type Door } from './geometry.ts'
import { relayBox, relayCaseColliders, relayFacing } from './pads.ts'
import { createColliderSet } from '../core/geom/colliders.ts'
import { lineOfSight } from '../core/geom/ray.ts'
import type { Vec2 } from '../core/geom/vec2.ts'
import { HELD_05 } from '../core/data/held.ts'
import { bandOf, ownsItsNight, type Band, type BandSite } from '../core/frontback/band.ts'
import { nightSiteOf } from './band.ts'
import * as exact from '../core/geom/exactMath.ts'

export function generateBreachLevel(park: PublicPark, risk: RiskRecord, seed: Seed, held: Held05 = HELD_05): BreachLevel {
  return generateWithDraws(park, risk, seed, {}, held)
}

/** The draws the seed makes for this park: `createRng(seed).fork('ties' | 'cull' | 'strikes' | 'members')`. */
export function drawLevel(park: PublicPark, risk: RiskRecord, seed: Seed): LevelDraws {
  return drawsFor(readPark(park, risk), seed)
}

/** The generator with some draws given (a test's injected draws); the rest come from `drawLevel`. */
export function generateWithDraws(park: PublicPark, risk: RiskRecord, seed: Seed, given: Partial<LevelDraws>, held: Held05 = HELD_05): BreachLevel {
  const ctx = readPark(park, risk)
  const drawn = drawsFor(ctx, seed)
  // A given list of tie rolls shorter than the pens that need one is finished from the seed.
  const ties = given.ties ? [...given.ties, ...drawn.ties.slice(given.ties.length)] : drawn.ties
  return build(ctx, seed, { ...drawn, ...given, ties }, held).level
}

/** The level, the band it was placed by (05 rule 12) and the ground the band read, for the tools that check the band against core's (tools/night-band.ts). */
export function generateWithBand(park: PublicPark, risk: RiskRecord, seed: Seed, held: Held05 = HELD_05): { readonly level: BreachLevel; readonly band: Band; readonly site: BandSite } {
  const ctx = readPark(park, risk)
  return build(ctx, seed, drawsFor(ctx, seed), held)
}

// ---------------------------------------------------------------- step 1: what the park says

interface ParkRead {
  readonly park: PublicPark
  readonly risk: RiskRecord
  readonly ratings: Ratings
  readonly headline: Headline
  readonly facts: ReadonlyMap<PenId, PenFacts>
  /** In id order. */
  readonly pens: readonly PenState[]
  readonly boltHole: boolean
  /** r62, r55: the detail less those injured in operations, in roster order. */
  readonly injured: readonly MemberId[]
  /** R52: the first present member in roster order is in the room with you at the cut; the claw takes them. */
  readonly inRoom: MemberId | null
  readonly others: readonly MemberId[]
}

function readPark(park: PublicPark, risk: RiskRecord): ParkRead {
  const ratings = ratePark(park, risk)
  const headline = ratings.headline ?? (park.led === undefined ? null : { species: park.led, pen: NO_PEN, closeness: 0 })
  if (!headline) throw new Error('level: a public park with no headline')
  const injured = park.detail.map((m) => m.id).filter((id) => park.operations.events.some((e) => e.injured === id))
  const present = park.detail.map((m) => m.id).filter((id) => !injured.includes(id))
  const [inRoom = null, ...others] = present
  return {
    park,
    risk,
    ratings,
    headline,
    facts: allPenFacts(park, risk),
    pens: [...park.pens].sort((a, b) => a.id - b.id),
    boltHole: isBoltHole(park),
    injured,
    inRoom,
    others,
  }
}

/** Strength against the fence, plus one if hungry (r15, r68). */
const breachStrength = (ctx: ParkRead, pen: PenState): number =>
  SPECIES[pen.species].breach.strength + (ctx.facts.get(pen.id)?.hungry ? PEN_FACTS.hungryStrength : 0)

/**
 * Step 2 without the tie roll, in the document's order: the headline; a pen stunned in any
 * operations event is loose by the stun; otherwise an animal that beats its fence is loose by the
 * fence; then a tie: a velociraptor gets out, any other takes a roll (r68, r72). The referee's
 * section 9 calls its stegosaurus, stunned on day 2 and stronger than its wire, loose by `stun`.
 */
function decide(ctx: ParkRead, pen: PenState): LevelAnimal | 'roll' {
  const base = { pen: pen.id, species: pen.species, cells: penCells(pen), ...(pen.coat ? { coat: pen.coat } : {}), ...(pen.genes ? { genes: pen.genes } : {}) }
  // R444: on a calm night, visited, nobody has got out, the one the headline is of neither, and every fence stands.
  if (ctx.park.shut) return { ...base, state: 'held', cause: { kind: 'fence', pen: pen.id } }
  // Round twenty (07 rule 17): an island's pen is in the state its rules read, whatever its fence.
  const night = ctx.park.penNights?.find((n) => n.pen === pen.id)?.state
  if (pen.id === ctx.headline.pen) return { ...base, ...(night === undefined ? {} : { night }), state: 'headline', cause: { kind: 'headline' } }
  if (night !== undefined) return { ...base, night, state: night === 'held' ? 'held' : 'loose', cause: { kind: 'fence', pen: pen.id } }
  // R331: one that got away by day is out, whatever its fence.
  if (pen.strayed) return { ...base, state: 'loose', cause: { kind: 'fence', pen: pen.id } }
  const strength = breachStrength(ctx, pen)
  const ties = FENCES[pen.tier].ties
  const stun = ctx.park.operations.events.find((e) => e.pen === pen.id && e.rounds === 'stun')
  if (stun) return { ...base, state: 'loose', cause: { kind: 'stun', pen: pen.id, day: stun.day } }
  if (strength > ties) return { ...base, state: 'loose', cause: { kind: 'fence', pen: pen.id } }
  if (strength === ties) return SPECIES[pen.species].breach.getsOutOnTie ? { ...base, state: 'loose', cause: { kind: 'fence', pen: pen.id } } : 'roll'
  return { ...base, state: 'held', cause: { kind: 'fence', pen: pen.id } }
}

function drawsFor(ctx: ParkRead, seed: Seed): LevelDraws {
  const root = createRng(seed)
  const tieRng = root.fork('ties')
  const ties = ctx.pens.filter((pen) => decide(ctx, pen) === 'roll').map(() => tieRng.next())
  // Step 6: a Fisher-Yates shuffle of the others, one draw per swap; the cull takes from the front.
  const cullRng = root.fork('cull')
  const cull = [...ctx.others]
  for (let i = cull.length - 1; i > 0; i--) {
    const j = cullRng.int(i + 1)
    const a = cull[i] as MemberId
    cull[i] = cull[j] as MemberId
    cull[j] = a
  }
  const memberRng = root.fork('members')
  const memberRolls = Array.from({ length: LEVEL.memberRollDraws }, () => memberRng.next())
  return { ties, cull, memberRolls }
}

/** 05 rule 8: the band's big one (`Band.bigOne`), the pen and the animal that is out of it. */
function bigOneOf(band: Band, animals: readonly LevelAnimal[], park: PublicPark): Pick<BreachLevel, 'bigOne'> {
  // Round twenty (07 section 12: "The three with the most count lead; the first is 05's big one"): on an island's night
  // the leader is the big one when the night placed its pen and it is out and no pack hunter (a raptor that leads is the
  // headline's alpha already).
  const leader = park.penNights === undefined || park.leader == null ? undefined : animals.find((a) => a.pen === park.leader && a.state === 'loose')
  const role = leader && SPECIES[leader.species].breach.role.kind
  if (leader !== undefined && role !== 'fodder' && role !== 'flock') return { bigOne: { pen: leader.pen, species: leader.species } }
  const animal = band.bigOne === null ? undefined : animals.find((a) => a.pen === band.bigOne)
  return animal === undefined ? {} : { bigOne: { pen: animal.pen, species: animal.species } }
}

// ---------------------------------------------------------------- the cell graph (steps 3 and 4)

const CELLS = SITE.width * SITE.height
/** Every site cell, in index order. */
const ALL_SITE_CELLS: readonly SiteCell[] = Array.from({ length: CELLS }, (_, i) => i as SiteCell)

type Adjacency = readonly (readonly { readonly to: SiteCell; readonly cost: number }[])[]

interface Site {
  readonly grid: readonly CellKind[]
  readonly doors: ReturnType<typeof buildingDoors>
  /** Per cell, from it: the cells one step away and what the step costs, over the whole site. */
  readonly adj: Adjacency
}

function buildSite(ctx: ParkRead, animals: readonly LevelAnimal[]): Site & { readonly tunnels: BreachLevel['tunnels'] } {
  const { park } = ctx
  const grid: CellKind[] = park.terrain.map((t) => (t === 'water' ? 'blocked' : t === 'forest' ? 'forest' : 'open'))
  for (const c of networkCells(park)) grid[c] = 'path'
  for (const s of park.stations) grid[s] = 'station'
  const penAt = new Int32Array(CELLS).fill(-1)
  const held = new Set<PenId>()
  const gates = new Map<SiteCell, Door>()
  for (const pen of ctx.pens) {
    const state = animals.find((a) => a.pen === pen.id)?.state
    for (const c of penCells(pen)) {
      penAt[c] = pen.id
      grid[c] = state === 'held' ? 'heldPen' : 'emptyPen'
    }
    if (state === 'held') {
      held.add(pen.id)
      const gate = gateInside(park, pen)
      gates.set(gate.inside, gate)
      grid[gate.inside] = 'gate'
    }
  }
  for (const v of park.views) if (v.kind === 'glass') for (const c of v.cells) grid[c] = 'glass'
  const doors = buildingDoors(park)
  const doorOf = new Map<SiteCell, Door>()
  for (const kind of ['visitorCenter', 'lab', 'bunker', 'strongpoint'] as const) {
    for (const c of buildingCells(kind, park[kind])) grid[c] = 'blocked'
    const door = doors[kind]
    // Look's ask of 2026-12-18 05:15Z: the visitor center is shut at night (the night draws no inside;
    // its door cell was a walled dead end you could walk into, 25 m from the strongpoint's door).
    grid[door.inside] = kind === 'bunker' ? 'bunker' : kind === 'strongpoint' ? 'strongpoint' : kind === 'visitorCenter' ? 'blocked' : 'path'
    doorOf.set(door.inside, door)
  }
  // R39: the command centers you did not sit in stand closed, entered by their doors.
  for (const corner of park.otherCenters) {
    for (const c of buildingCells('bunker', corner)) grid[c] = 'blocked'
    const door = buildingDoor(park, 'bunker', corner)
    grid[door.inside] = 'bunker'
    doorOf.set(door.inside, door)
  }

  // home/areas (R253): a building of an area's heart, or a resort, is nobody's way through.
  for (const s of park.stands ?? []) if (s.walls === 'solid' || s.walls === 'rooms') for (const c of s.cells) grid[c as SiteCell] = 'blocked'

  // Nor is a keepers' yard of an area.
  if (park.stands !== undefined) for (const h of park.laid?.houses ?? []) if (h.what === 'yard') for (const c of h.cells) grid[c] = 'blocked'

  const steps = walkSteps(park)
  /**
   * Whether a held pen's fence lets you cross from `inner` (in pen `pen`) to `outer`: never. Round nineteen (stranger U,
   * 2026-12-19: "inside a paddock with no gate", 124 s; the coordinator: "a player must not be able to walk into a closed
   * paddock they cannot leave"): a held pen's gate is shut at night, as the night draws it (gate.pen 'closed'), amending
   * r69's "you enter a held pen ... by its gate". Before, a 6 m gap stood in every held pen's fence behind its closed gate.
   */
  const crossOk = (_inner: SiteCell, _outer: SiteCell, pen: number): boolean => !held.has(pen as PenId)
  const canStep = (a: SiteCell, b: SiteCell): boolean => {
    if (grid[b] === 'blocked' || grid[a] === 'blocked') return false
    const da = doorOf.get(a)
    if (da && da.outside !== b) return false
    const db = doorOf.get(b)
    if (db && db.outside !== a) return false
    // A glass tunnel is a tube, open only where the walk steps through it.
    if (grid[a] === 'glass' || grid[b] === 'glass') return isWalkStep(steps, a, b)
    const pa = penAt[a] as number
    const pb = penAt[b] as number
    if (pa === pb) return true
    return (pa < 0 || crossOk(a, b, pa)) && (pb < 0 || crossOk(b, a, pb))
  }

  const adj: { to: SiteCell; cost: number }[][] = Array.from({ length: CELLS }, () => [])
  for (let i = 0; i < CELLS; i++) {
    const a = i as SiteCell
    for (const b of neighbours(a)) {
      const kind = grid[b] as CellKind
      if (kind !== 'blocked' && canStep(a, b)) adj[a]?.push({ to: b, cost: STEP_COST[kind] })
    }
  }

  // Step 4 (r73, R7): a keeper tunnel joins the lab's door to its hatch (keeperHatch), open while the pen is empty.
  const glass = new Set(park.views.filter((v) => v.kind === 'glass').flatMap((v) => v.cells))
  const tunnels = park.keeperTunnels.map((t) => {
    const pen = ctx.pens.find((p) => p.id === t.pen)
    const hatch = pen ? keeperHatch(park.lab, pen, glass) : doors.lab.outside
    const state = animals.find((a) => a.pen === t.pen)?.state
    const labDoor = doors.lab.outside
    const lengthCells = Math.max(1, t.cells.length)
    const open = state === 'headline' || state === 'loose'
    if (open) {
      adj[labDoor]?.push({ to: hatch, cost: lengthCells })
      adj[hatch]?.push({ to: labDoor, cost: lengthCells })
    }
    return { pen: t.pen, labDoor, hatch, lengthCells, open }
  })
  for (const list of adj) list.sort((a, b) => a.to - b.to)
  return { grid, doors, adj, tunnels }
}

/**
 * Walking distance from every cell to `target`: Dijkstra over the reversed steps, since a step
 * costs what the cell it enters costs and so a leg and its reverse can differ.
 */
function distancesTo(adj: Adjacency, target: SiteCell): Float64Array {
  const into: { from: SiteCell; cost: number }[][] = Array.from({ length: CELLS }, () => [])
  adj.forEach((list, from) => {
    for (const { to, cost } of list) into[to]?.push({ from: from as SiteCell, cost })
  })
  const dist = new Float64Array(CELLS).fill(Infinity)
  // Round twenty-one, step 5 (ii): the next cell from a heap, not a scan of every cell; the same distances.
  const heap = new CellHeap(CELLS)
  dist[target] = 0
  heap.push(target, 0)
  for (let u = heap.pop(); u >= 0; u = heap.pop()) {
    for (const { from, cost } of into[u] ?? []) {
      const d = (dist[u] as number) + cost
      if (d < (dist[from] as number)) {
        dist[from] = d
        heap.push(from, d)
      }
    }
  }
  return dist
}

/** Section 4: among equal shortest paths, each step moves to the lowest-index cell still on one. */
function route(adj: Adjacency, toTarget: Float64Array, from: SiteCell, target: SiteCell): SiteCell[] {
  if (toTarget[from] === Infinity) return []
  const out: SiteCell[] = [from]
  for (let at = from; at !== target; ) {
    const next = (adj[at] ?? []).find((e) => e.cost + (toTarget[e.to] as number) === toTarget[at])
    if (!next) throw new Error(`generate: no step on from cell ${at}`)
    at = next.to
    out.push(at)
  }
  return out
}

/** Table 3.7's estimate in minutes. */
function estimateMinutes(tourCells: number, packs: number, relays: number): number {
  const e = ESTIMATE
  return e.scale * (e.opening + e.perCell * tourCells + e.perPack * packs + e.perRelay * relays + (e.perStationStop * tourCells) / e.cellsPerStationStop)
}

// ---------------------------------------------------------------- the level

function build(ctx: ParkRead, seed: Seed, draws: LevelDraws, held: Held05): { readonly level: BreachLevel; readonly band: Band; readonly site: BandSite } {
  const { park, risk, headline } = ctx
  const names = new Map(park.detail.map((m) => [m.id, m.name]))
  const nameOf = (id: MemberId): string => names.get(id) ?? `member ${id}`

  // Step 2: the animals.
  let tie = 0
  // Who is out, as built (05 section 5; core round six's (1) and (2): a tie is the night's roll, and no fence
  // is held to keep the hunters down: the band keeps the park's own packs asleep instead).
  const animals = ctx.pens.map((pen): LevelAnimal => {
    const d = decide(ctx, pen)
    if (d !== 'roll') return d
    const roll = draws.ties[tie++] ?? LEVEL.tieLooseBelow
    const base = { pen: pen.id, species: pen.species, cells: penCells(pen), cause: { kind: 'fence', pen: pen.id }, ...(pen.coat ? { coat: pen.coat } : {}), ...(pen.genes ? { genes: pen.genes } : {}) } as const
    return roll < LEVEL.tieLooseBelow ? { ...base, state: 'loose' } : { ...base, state: 'held' }
  })
  const headlineSpec = SPECIES[headline.species].breach
  const alpha = headlineSpec.role.kind === 'fodder' && headline.pen !== NO_PEN

  // Steps 3 and 4: the grid and the tunnels.
  const site = buildSite(ctx, animals)
  const { grid, doors } = site
  // Step 3 calls the bunker's cell, where you start, the door: section 4's distances "from the door"
  // (the linear park's stations 12 and 7 cells away, section 9's 5 and 2) are measured from it. The
  // level's `door` field stays the cell outside, the restart point the contract and the view use.
  const door = doors.bunker.inside
  const memo = new Map<SiteCell, Float64Array>()
  const toward = (target: SiteCell): Float64Array => {
    let d = memo.get(target)
    if (!d) {
      d = distancesTo(site.adj, target)
      memo.set(target, d)
    }
    return d
  }
  /**
   * Walking from `a` to `b`: the cheapest 4-connected path over every walkable cell at section 4's
   * step costs, open ground included (the referee's reading; the network-first walk this unit
   * first used matched the older worked numbers, which the referee recomputed on the whole site).
   */
  const walking = (a: SiteCell, b: SiteCell): number => toward(b)[a] as number
  const legCells = (a: SiteCell, b: SiteCell): SiteCell[] => route(site.adj, toward(b), a, b)

  // Round nine (04 section 7, "no stretch of the walk is more than about 90 seconds from a refuge"): where
  // the park's own refuges (its stations, the closed command centers, the open tunnels' ends) leave a cell
  // of the walk (or of the road from the door to it) farther than BAND.refugeSeconds at a walk, the night supplies a dark refuge, a station with
  // nothing in its rack, on open ground beside that cell, the worst first, at most BAND.suppliedMax. The
  // map marks it as the night's (`level.supplied`).
  const supplied: SiteCell[] = []
  const fencedIn = new Set<number>((park.grounds ?? []).flatMap((g) => g.cells))
  {
    const refugeCells = [...park.stations, ...park.otherCenters.map((corner) => buildingDoor(park, 'bunker', corner).inside), ...site.tunnels.filter((t) => t.open).flatMap((t) => [t.labDoor, t.hatch])]
    // The walk, its viewing points, and the road from the bunker's door to the walk (where the night starts).
    const walkCells = park.walk.filter((c) => walking(door, c) !== Infinity)
    const toWalk = [...walkCells].sort((a, b) => walking(door, a) - walking(door, b) || a - b)[0]
    const doorRoad = toWalk === undefined ? [] : legCells(door, toWalk)
    const publicWalk = [...new Set([...walkCells, ...park.views.flatMap((v) => v.cells), ...doorRoad])].filter((c) => walking(door, c) !== Infinity)
    const stepsOut = (c: SiteCell): number => Math.min(...[...refugeCells, ...supplied].map((r) => walking(c, r)))
    const most = BAND.refugeSeconds / FIRST_RIFLE.secondsPerStep
    // On an area of his island there is no hut he did not build (R452).
    for (let k = 0; k < (park.stands === undefined ? BAND.suppliedMax : 0); k++) {
      const worst = publicWalk.map((c) => ({ c, steps: stepsOut(c) })).filter((x) => x.steps < Infinity).sort((a, b) => b.steps - a.steps || a.c - b.c)[0]
      if (worst === undefined || worst.steps <= most) break
      // Not on a ground: its cells are open in the grid but fenced in for its animals (core round eleven).
      // Nor on the square behind the door of the room he wakes in, which has that room's dome over it: nobody came to such a hut (careful 70's zoo, 2026-12-30).
      const ground = (c: SiteCell): boolean => (grid[c] === 'open' || grid[c] === 'forest') && !fencedIn.has(c) && (c as number) !== 2 * doors.bunker.inside - doors.bunker.outside && walking(c, door) !== Infinity
      const spot = [worst.c, ...neighbours(worst.c)].flatMap((c) => neighbours(c)).filter(ground).sort((a, b) => walking(a, worst.c) - walking(b, worst.c) || a - b)[0]
      if (spot === undefined) break
      supplied.push(spot)
    }
  }
  // The level's grid and park carry the supplied refuges as stations (drawn and entered as one).
  const nightGrid = grid.map((kind, i) => (supplied.includes(i as SiteCell) ? 'station' : kind))
  const nightPark = supplied.length === 0 ? park : { ...park, stations: [...park.stations, ...supplied] }

  // Step 5: territories of loose large animals other than the headline (r70).
  const territories = animals
    .filter((a) => a.state === 'loose' && (SPECIES[a.species].breach.role.kind === 'large' || SPECIES[a.species].breach.role.kind === 'gentle'))
    .map((a) => {
      const pen = ctx.pens.find((p) => p.id === a.pen) as PenState
      const own = penCells(pen)
      const cells: SiteCell[] = []
      grid.forEach((kind, i) => {
        if (kind !== 'blocked' && gapBetween([i as SiteCell], own) <= LARGE.territoryCells) cells.push(i as SiteCell)
      })
      return { pen: a.pen, cells }
    })

  // Step 6: the detail (r62 to r65, R52). The claw takes the member in the room; the rest of the
  // cull (the headline's strength, one fewer with a bolt hole, at least the one in the room) are
  // drawn from the others, and every survivor waits at a station: you leave alone.
  const cullCount = Math.max(
    DETAIL_BREACH.cullAtLeast,
    headlineSpec.strength * DETAIL_BREACH.cullPerStrength - (ctx.boltHole ? DETAIL_BREACH.boltHoleSaves : 0),
  )
  const culledSet = new Set<MemberId>()
  for (const m of [...draws.cull, ...ctx.others]) {
    if (culledSet.size >= cullCount - (ctx.inRoom === null ? 0 : 1)) break
    if (ctx.others.includes(m)) culledSet.add(m)
  }
  const culled = [...(ctx.inRoom === null ? [] : [ctx.inRoom]), ...ctx.others.filter((m) => culledSet.has(m))]
  const survivors = ctx.others.filter((m) => !culledSet.has(m))
  const reachable = park.stations.filter((s) => walking(door, s) !== Infinity)
  // R60: the stations near the door are dark; the detail waits only at the others, or, when every
  // station is near, at the farthest.
  const holdSteps = JOB.pullSeconds / FIRST_RIFLE.secondsPerStep
  const far = reachable.filter((s) => walking(door, s) > FIRST_RIFLE.darkWithinSteps)
  const farthest = [...reachable].sort((a, b) => walking(door, b) - walking(door, a) || a - b)[0]
  const staffable = far.length > 0 ? far : farthest === undefined ? [] : [farthest]
  const stationsByDistance = [...staffable].sort((a, b) => walking(door, b) - walking(door, a) || a - b)
  const scattered: { member: MemberId; station: SiteCell; act: ReturnType<typeof riskActIndex> }[] = []
  risk.acts.slice(0, DETAIL_BREACH.scatteredActs).forEach((act, i) => {
    if (stationsByDistance.length === 0) return
    const taken = (m: MemberId): boolean => scattered.some((s) => s.member === m)
    const member = survivors.includes(act.member) && !taken(act.member) ? act.member : survivors.find((m) => !taken(m))
    if (member === undefined) return
    const station = stationsByDistance[scattered.length % stationsByDistance.length] as SiteCell
    scattered.push({ member, station, act: riskActIndex(i) })
  })
  // R52: everyone else staffs a station, the nearest to the door first, cycling.
  const nearestFirst = [...stationsByDistance].reverse()
  const staffing = survivors
    .filter((m) => !scattered.some((s) => s.member === m))
    .map((member, i) => ({ member, station: nearestFirst[i % Math.max(1, nearestFirst.length)] }))
    .filter((s): s is { member: MemberId; station: SiteCell } => s.station !== undefined)
  const atStation = [...scattered, ...staffing]
  // And who no station holds is with him out of the command center. The night stands no hut he did not build (R452), and from then till 2027-01-02 it had none of his men wherever he had built none by the door.
  const center = survivors.filter((m) => !atStation.some((s) => s.member === m)).sort((a, b) => a - b)

  // 05 rule 12 (05 step 8): the band, core's `bandOf` on the night's own ground (./band.ts), places the jobs,
  // the raptors and the rounds. Who is out stays as built; the band never moves a station or a pen (a ground's fence: R149, below).
  const opening = openingPlace(doors.bunker, headline.species)
  const m = CELL_WORLD_METRES
  const strongpoint = doors.strongpoint.inside
  /** A refuge's door: the cell beside it on the walk's paving, else the first open one. */
  const doorStep = (station: SiteCell): SiteCell =>
    neighbours(station).filter((c) => grid[c] !== 'blocked' && walking(c, door) !== Infinity).sort((a, b) => Number(grid[b] === 'path') - Number(grid[a] === 'path') || a - b)[0] ?? station
  const bandSite = nightSiteOf({
    park,
    grid: nightGrid,
    adj: site.adj,
    doors,
    pens: ctx.pens,
    animals,
    stations: nightPark.stations.map((cell) => ({ cell, door: doorStep(cell), built: !supplied.includes(cell) })),
    mouths: new Set(site.tunnels.filter((t) => t.open).flatMap((t) => [t.labDoor, t.hatch])),
    gateOf: (pen) => gateInside(park, pen),
    culled: culled.length,
    inRoom: ctx.inRoom !== null,
  })
  const band = bandOf(bandSite, seed)
  const owned = ownsItsNight(bandSite)
  // R149: on a night the park owns, each hunters' ground keeps its fence; where the band's packs came out of it, the
  // fence stands broken open beside the ground's cell nearest where they stand, and the ground's cells around that.
  const fences = new Map<number, ReadonlySet<SiteCell>>()
  const apart = (a: SiteCell, b: number): number => Math.max(Math.abs(cellX(a) - cellX(b as SiteCell)), Math.abs(cellY(a) - cellY(b as SiteCell)))
  for (const g of owned ? (park.grounds ?? []) : []) {
    if (!g.hunter) continue
    const left = band.packs.filter((p) => p.ground === g.id && p.kind !== 'own')
    const reach = (c: SiteCell): number => Math.min(...left.map((p) => apart(c, p.node)))
    const by = left.length ? [...g.cells].sort((a, b) => reach(a) - reach(b) || a - b)[0] : undefined
    fences.set(g.id, new Set(by === undefined ? [] : g.cells.filter((c) => apart(c, by) <= LEVEL_WORLD.brokenFenceCells)))
  }
  // By the doors as they were read above: a hut the night had to supply stood by the room he wakes in, its door was read again from beside that, and he came out into its dome (careful 155's zoo, 2026-12-30).
  const geometry = buildGeometry(nightPark, nightGrid, CELL_WORLD_METRES, fences, doors)
  const colliders = createColliderSet(geometry.colliders)
  const penCentre = (pen: PenId | null): { x: number; z: number } | null => {
    const cells = ctx.pens.find((p) => p.id === pen)
    if (!cells) return null
    const all = penCells(cells).map((c) => cellCentreWorld(c, m))
    return { x: all.reduce((s, c) => s + c.x, 0) / all.length, z: all.reduce((s, c) => s + c.z, 0) / all.length }
  }
  // The jobs, in the order the band's walk reaches them (a relay's id is its place in that order); the band's
  // first, the place nearest the door, is the `lead` job that calls nothing (05 rule 1, R101).
  const onTour = (node: number): number => {
    const i = band.tour.indexOf(node)
    return i < 0 ? Infinity : i
  }
  const jobs = [...band.jobs].sort((a, b) => onTour(a.node) - onTour(b.node) || a.id - b.id)
  const deckOf = new Map(park.views.map((v) => [v.cells[0], v.id]))
  const relays: LevelRelay[] = jobs.map((j, i) => {
    const pen = j.pen === null ? null : (j.pen as PenId)
    const cell = j.node as SiteCell
    return {
      id: relayId(i),
      cell,
      view: pen === null ? null : (deckOf.get(cell) ?? null),
      pen,
      kind: j.id === band.jobs[0]?.id ? 'lead' : pen === null ? 'moment' : 'exhibit',
      // Round twenty-one (BAND_05.denJobs): at a den the box stands toward the pen, so holding it you face the den.
      box: relayBox(colliders, grid, cell, penCentre(pen), m, pen !== null && park.penNights?.some((n) => n.pen === pen && n.state === 'den') === true),
      lamps: [],
    }
  })
  const momentRelays = relays.filter((r) => r.kind !== 'lead')
  // The way a person takes: along the walk wherever it goes, off it only where it must (R99).
  const onWalk: readonly CellKind[] = ['path', 'glass', 'gate', 'station', 'bunker', 'strongpoint']
  const walkAdj: Adjacency = site.adj.map((list) => list.map((e) => ({ to: e.to, cost: onWalk.includes(grid[e.to] as CellKind) ? 1 : FIRST_RIFLE.offWalkStepCost })))
  const walkMemo = new Map<SiteCell, Float64Array>()
  const byWalk = (target: SiteCell): Float64Array => {
    let d = walkMemo.get(target)
    if (!d) {
      d = distancesTo(walkAdj, target)
      walkMemo.set(target, d)
    }
    return d
  }
  const leg = (from: SiteCell, to: SiteCell): SiteCell[] => route(walkAdj, byWalk(to), from, to)

  // Packs (r78, r79): the band's raptors, and the compies as dressing.
  const packs: LevelPack[] = []
  // R30: no compy pack begins within 4 cells of the door; one whose job is that close feeds at the job beyond with the fewest.
  const restart = doors.bunker.outside
  const clear = (c: SiteCell): boolean => exact.hypot2(cellX(c) - cellX(restart), cellY(c) - cellY(restart)) > DOOR.clearCells
  const awayFromDoor = (c: SiteCell): SiteCell => {
    if (clear(c)) return c
    const count = (r: LevelRelay): number => packs.filter((p) => p.cell === r.cell).length
    const beyond = momentRelays.filter((r) => clear(r.cell)).sort((a, b) => count(a) - count(b) || walking(c, a.cell) - walking(c, b.cell) || a.id - b.id)
    return beyond[0]?.cell ?? c
  }
  // Core round nine's ask 6, ruled here (round fifteen): the lab's, the crowd's, the risk's and the incidents' compys are
  // packs no park owns, so a night the park owns (its own ground of hunters) has none of them (the owner, 2026-12-19:
  // the night's animals are those of the player's own park; 06 section 4: the night never adds an animal). A park that
  // owns no ground keeps them with 05's added raptors (core's `addedRaptors05`, temporary).
  const compy = (cell: SiteCell, cause: Cause, behaviour: LevelPack['behaviour'] = 'feeding'): void => {
    if (owned) return
    packs.push({ id: packId(packs.length), cell: awayFromDoor(cell), species: 'compy', behaviour, strength: clampStrength(PACKS.compy.strength), count: FODDER.packSize, cause })
  }
  const nearestRelay = (fromCell: SiteCell): LevelRelay | undefined =>
    [...momentRelays].sort((a, b) => walking(fromCell, a.cell) - walking(fromCell, b.cell) || a.id - b.id)[0]
  const crowdPacks = Math.floor(park.ipo.valuationM / PACK_SPAWNS.valuationPerCrowdPackM)
  const huntingPacks = Math.floor(riskScore(risk) / PACK_SPAWNS.riskPerHuntingPack)
  const incidents = park.operations.events.flatMap((e) => (e.incident === null ? [] : [{ event: e, view: e.incident }]))
  const views = new Map(park.views.map((v) => [v.id, v]))
  const labRelay = nearestRelay(doors.lab.outside)
  if (labRelay) for (let i = 0; i < PACK_SPAWNS.labPacks; i++) compy(labRelay.cell, { kind: 'feeding', site: 'lab', view: null })
  for (let i = 0; i < crowdPacks && momentRelays.length > 0; i++) {
    const r = momentRelays[i % momentRelays.length] as LevelRelay
    compy(r.cell, { kind: 'feeding', site: 'crowd', view: r.view })
  }
  const byDoor = [...momentRelays].sort((a, b) => walking(door, a.cell) - walking(door, b.cell) || a.id - b.id)
  for (let i = 0; i < huntingPacks && byDoor.length > 0; i++) compy((byDoor[i % byDoor.length] as LevelRelay).cell, { kind: 'scatter' }, 'hunting')
  for (const { view } of incidents) {
    const v = views.get(view)
    if (!v) continue
    for (let i = 0; i < PACK_SPAWNS.perIncident; i++) compy(relayCellOf(v, park.walk), { kind: 'feeding', site: 'incident', view })
  }
  // 05 rule 12: the park's own loose hunters at their back gates, a guard at each job but the first, one beside
  // every stretch of a likely walk; two to a pack at most. The park's packs the band keeps asleep all night are
  // not placed (they never wake), and the door's pair is rule 1's, placed below with the rifle at the door.
  const cellsApart = (a: SiteCell, b: SiteCell): number => exact.hypot2(cellX(a) - cellX(b), cellY(a) - cellY(b))
  // The band's draw of how far a pack's nearest animal stands from the way beside it (BandPack.nearM): from the
  // middle of the nearest cell of the band's walk beside the pack's cell (else of the paving), toward the pack's
  // cell, that far; at its cell's middle where the way is not beside it or something solid stands between.
  const bandWalk = new Set<number>(band.tour)
  const besideTheWay = (node: SiteCell, nearM: number): { cell: SiteCell; at: Vec2 | null } => {
    const around = ALL_SITE_CELLS.filter((c) => c !== node && Math.max(Math.abs(cellX(c) - cellX(node)), Math.abs(cellY(c) - cellY(node))) === 1)
    const centre = cellCentreWorld(node, m)
    const way = [...around.filter((c) => bandWalk.has(c)), ...around.filter((c) => grid[c] === 'path')]
      .sort((a, b) => Number(bandWalk.has(b)) - Number(bandWalk.has(a)) || cellsApart(a, node) - cellsApart(b, node) || a - b)[0]
    if (way === undefined) return { cell: node, at: null }
    const from = cellCentreWorld(way, m)
    const d = exact.hypot2(centre.x - from.x, centre.z - from.z)
    const at = { x: from.x + ((centre.x - from.x) * nearM) / d, z: from.z + ((centre.z - from.z) * nearM) / d }
    const cell = cellOfWorld(at, m)
    const byDoor = cell !== null && Math.max(Math.abs(cellX(cell) - cellX(restart)), Math.abs(cellY(cell) - cellY(restart))) <= 1
    if (cell === null || byDoor || grid[cell] === 'blocked' || !lineOfSight(colliders, from, at)) return { cell: node, at: null }
    return { cell, at }
  }
  /**
   * A pack's home and its cause: its pen's, its ground's (06 rule 2), or, for 05's added raptors (temporary, where the
   * park owns too few), the hunters your risk drew (`scatter`). Round sixteen, actors' ask of 07:20Z: they had the lab's
   * cause, and the view laid a dead keeper by each as by the lab's compies.
   */
  const causeOf = (p: (typeof band.packs)[number]): Cause => {
    if (p.ground !== null) return { kind: 'ground', ground: p.ground }
    const pen = p.pen === null ? undefined : ctx.pens.find((x) => x.id === p.pen)
    return pen === undefined ? { kind: 'scatter' } : (animals.find((a) => a.pen === pen.id)?.cause ?? { kind: 'fence', pen: pen.id })
  }
  for (const p of band.packs) {
    if (p.held || p.kind === 'door') continue
    const pen = p.pen === null ? undefined : ctx.pens.find((x) => x.id === p.pen)
    const species: PackSpecies = (pen && packSpecies(pen.species)) || 'velociraptor'
    const hungry = pen !== undefined && ctx.facts.get(pen.id)?.hungry === true
    const cause = causeOf(p)
    const { cell, at } = besideTheWay(p.node as SiteCell, p.nearM)
    packs.push({ id: packId(packs.length), cell, ...(at === null ? {} : { at }), species, behaviour: 'feeding', strength: clampStrength(PACKS[species].strength + (hungry ? PEN_FACTS.hungryStrength : 0)), count: p.size, cause })
  }

  // Round twenty (07 section 12): an island's leaders after the first patrol between their pens and the jobs nearest
  // them; their ground reaches round each point of the beat as round the pen.
  const patrols = new Map<number, Vec2[]>()
  for (const id of park.patrollers ?? []) {
    const a = animals.find((x) => x.pen === id && x.state === 'loose')
    const role = a && SPECIES[a.species].breach.role.kind
    if (a === undefined || (role !== 'large' && role !== 'gentle')) continue
    const home = cellCentreWorld(a.cells[Math.floor(a.cells.length / 2)]!, m)
    const near = [...relays].sort((x, y) => exact.hypot2(x.box.x - home.x, x.box.z - home.z) - exact.hypot2(y.box.x - home.x, y.box.z - home.z) || x.id - y.id).slice(0, LEADER_PATROL.jobs)
    patrols.set(id, [home, ...near.map((r) => cellCentreWorld(r.cell, m))])
  }
  const beatOf = (pen: number): readonly SiteCell[] => (patrols.get(pen) ?? []).map((p) => cellOfWorld(p, m) as SiteCell)
  const ranged = territories.map((tr) => {
    const beat = beatOf(tr.pen)
    if (beat.length === 0) return tr
    const cells: SiteCell[] = []
    grid.forEach((kind, i) => {
      if (kind !== 'blocked' && (tr.cells.includes(i as SiteCell) || gapBetween([i as SiteCell], beat) <= LARGE.territoryCells)) cells.push(i as SiteCell)
    })
    return { pen: tr.pen, cells }
  })
  const beating = animals.map((a) => (patrols.has(a.pen) ? { ...a, patrol: patrols.get(a.pen)! } : a))

  // R57: the lamps, each walk cell under the job nearest it (05 step 5: lit all night).
  const lit = lampsByRelay(grid, relays.map((r) => r.cell), relays.map(() => []))
  const litRelays: LevelRelay[] = relays.map((r) => {
    const lamps = lit[r.id] ?? []
    return { ...r, facing: relayFacing(r.box, cellCentreWorld(lamps[0] ?? r.cell, m)), lamps }
  })

  // The roll call (r66, R5).
  const rollCall = rollCallLines(ctx, door, scattered, [...staffing.map((s) => s.member), ...center], culled, nameOf)

  // The tour: the jobs in the band's order.
  const order: { cell: SiteCell; relay: LevelRelay | null }[] = relays.map((r) => ({ cell: r.cell, relay: r }))
  let tourCells = 0
  const walked: SiteCell[] = [door]
  /** Per cell of `walked`, how long it is in sight, in steps: one, and a job's pull where the tour stops at one. */
  const weight: number[] = [1]
  let from = door
  for (const o of [...order, { cell: strongpoint, relay: null }]) {
    const cells = leg(from, o.cell).slice(1)
    tourCells += cells.reduce((sum, c) => sum + (STEP_COST[grid[c] as Exclude<CellKind, 'blocked'>] ?? 1), 0)
    walked.push(...cells)
    weight.push(...cells.map(() => 1))
    if (o.relay !== null && weight.length > 0) weight[weight.length - 1] = 1 + holdSteps
    from = o.cell
  }
  // R11, R20: the walk's cells, viewing points and glass, and those the tour walks or passes beside.
  const publicCells = new Set<SiteCell>([...park.walk, ...park.views.flatMap((v) => v.cells)])
  const near = new Set<SiteCell>()
  for (const c of walked) for (const n of [c, ...neighbours(c)]) if (publicCells.has(n)) near.add(n)
  const touredPublic = near.size

  // R89: the crowd's packs after the first spread along the tour, each to the middle of the longest
  // stretch with no life in view, on the walk and clear of the door.
  // A pen has life in view only with its animal in it, at home by its exhibit (R99): a loose animal's pen is empty.
  const homes = animals
    .filter((a) => a.state === 'held')
    .flatMap((a) => cellOfWorld(heldHome({ relays: litRelays, animals, cellWorldMetres: m, door: doors.bunker.outside }, a.pen), m) ?? [])
  const crowd = packs.filter((p) => p.cause.kind === 'feeding' && p.cause.site === 'crowd').slice(1)
  const piled = packs.filter((p, i) => p.species === 'compy' && p.cause.kind === 'feeding' && p.cause.site !== 'crowd' && packs.findIndex((q) => q.cell === p.cell) !== i)
  type Run = { cells: { c: SiteCell; at: number }[]; steps: number }
  /** The tour's longest run of cells with no life in sight (`others`' packs, the held animals at home), and where on it to put a pack. */
  const quietest = (others: readonly LevelPack[]): { steps: number; spot: SiteCell | undefined } => {
    const alive = (c: SiteCell): boolean =>
      others.some((p) => cellsApart(p.cell, c) <= PACK_SPAWNS.routeSeeCells) || homes.some((h) => cellsApart(h, c) <= PACK_SPAWNS.routeSeeCells)
    let best: Run = { cells: [], steps: 0 }
    let run: Run = { cells: [], steps: 0 }
    walked.forEach((c, i) => {
      const w = weight[i] ?? 1
      if (!alive(c)) {
        run.cells.push({ c, at: run.steps + w / 2 })
        run.steps += w
        if (i < walked.length - 1) return
      }
      if (run.steps > best.steps) best = run
      run = { cells: [], steps: 0 }
    })
    const middle = best.steps / 2
    const spot = best.cells
      .map(({ c, at }, i) => ({ c, at, i }))
      .filter(({ c }) => exact.hypot2(cellX(c) - cellX(restart), cellY(c) - cellY(restart)) > DOOR.feedingClearCells)
      // On the walk where it can be, else on the ground the tour crosses (an open pen, a meadow).
      .sort((a, b) => Number(grid[b.c] === 'path') - Number(grid[a.c] === 'path') || Math.abs(a.at - middle) - Math.abs(b.at - middle) || a.i - b.i)[0]?.c
    return { steps: best.steps, spot }
  }
  for (const moving of [...crowd, ...piled]) {
    const { steps, spot } = quietest(packs.filter((p) => p !== moving))
    if (steps < PACK_SPAWNS.routeGapCells || spot === undefined) break
    packs[packs.indexOf(moving)] = { ...moving, cell: spot }
  }
  // 05 rule 1: the door's pair feeds just past the door, beside the night's walk.
  // Core round nine (its ask 3): the pair is the band's 'door' pack, the park's own on a park that owns its night (its
  // size and home), 05's added pair on one that does not; with no 'door' pack there is no pair.
  const doorPack = band.packs.find((p) => p.kind === 'door' && !p.held)
  const pair = doorPack === undefined ? null : doorPair(walked.map((c) => cellCentreWorld(c, m)), colliders, grid, restart, m)
  if (pair !== null && doorPack !== undefined) packs.push({ id: packId(packs.length), cell: pair.cell, at: pair.at, species: 'velociraptor', behaviour: 'feeding', strength: clampStrength(PACKS.velociraptor.strength), count: doorPack.size, cause: causeOf(doorPack) })
  // Round twenty (07 rule 17, the den: "breached from outside: the fence bent inward, a carcass, raptors feeding, busy and
  // passable"): each den takes the nearest pair of the island's own raptors in the level (not the door's) and feeds it
  // over the pen's dead animal, under the truce: it looks and lets you pass.
  for (const den of animals.filter((a) => a.night === 'den')) {
    const centre = cellCentreWorld(den.cells[Math.floor(den.cells.length / 2)]!, m)
    const free = packs.filter((p) => p.species === 'velociraptor' && p.den === undefined && !(pair !== null && p.cell === pair.cell && p.at === pair.at))
    const nearest = free.sort((a, b) => exact.hypot2(cellCentreWorld(a.cell, m).x - centre.x, cellCentreWorld(a.cell, m).z - centre.z) - exact.hypot2(cellCentreWorld(b.cell, m).x - centre.x, cellCentreWorld(b.cell, m).z - centre.z) || a.id - b.id)[0]
    if (nearest === undefined) continue
    packs[packs.indexOf(nearest)] = { ...nearest, cell: cellOfWorld(centre, m) as SiteCell, at: centre, den: den.pen, truce: true }
  }
  // Round twenty (07 section 11): on an island's night the first zone's other pairs wait round the plane (the shelter at
  // the strip's far end), the island's own raptors nearest it moved there, each where the door's pair would stand on
  // the way back from it.
  const overrun: PackId[] = []
  if (park.overrunPairs !== undefined) {
    const home = cellCentreWorld(strongpoint, m)
    const back = [...walked].reverse().map((c) => cellCentreWorld(c, m))
    const near = (p: LevelPack): number => exact.hypot2(cellCentreWorld(p.cell, m).x - home.x, cellCentreWorld(p.cell, m).z - home.z)
    for (let i = 0; i < park.overrunPairs; i++) {
      const free = packs.filter((p) => p.species === 'velociraptor' && p.den === undefined && !overrun.includes(p.id) && p.cause.kind !== 'headline' && !(pair !== null && p.cell === pair.cell && p.at === pair.at))
      const take = free.sort((a, b) => near(a) - near(b) || a.id - b.id)[0]
      const spot = take === undefined ? null : doorPair(back.slice(i * PLANE_NIGHT.walkCellsApart), colliders, grid, restart, m)
      if (take === undefined || spot === null) break
      packs[packs.indexOf(take)] = { ...take, cell: spot.cell, at: spot.at }
      overrun.push(take.id)
    }
  }
  // 05 rule 10: every station is lit and nobody's power is waited for; the detail is with you (R116), the roll call says who.
  const stations = nightPark.stations.map((cell) => ({ ...(nightPark.hutTurns?.[cell] === undefined ? {} : { turn: nightPark.hutTurns[cell] }), cell, waiting: atStation.filter((s) => s.station === cell).map((s) => s.member).sort((a, b) => a - b), dark: false }))
  // 05 rule 12: rounds follow the raptors, on racks away from the door (R121: a rack gives once).
  // Edited by pack, 2026-12-19 (R164; gameplay's yes, 17:09Z): the second fight's racks beside them, which `withFight` lays in their place.
  const racked = stations.map((s) => ({ ...s, rounds: band.racks.get(s.cell) ?? 0, woundRounds: band.woundRacks.get(s.cell) ?? 0 }))
  const waypoints: TourWaypoint[] = order.map((o) => (o.relay ? { relay: o.relay.id } : { station: o.cell }))
  // 05 rule 7: the M jobs are the board; the shelter's door opens at K of them.
  const doorRelays = relays.map((r) => r.id)
  const headlinePen = ctx.pens.find((p) => p.id === headline.pen)
  const level: BreachLevel = {
    version: 1,
    rulesVersion: RULES_VERSION,
    seed,
    cellWorldMetres: CELL_WORLD_METRES,
    grid: nightGrid,
    door: doors.bunker.outside,
    bunker: park.bunker,
    strongpoint,
    strongpointStep: doors.strongpoint.outside,
    doorRelays,
    ...(supplied.length === 0 ? {} : { supplied: supplied.map((cell) => ({ kind: 'refuge' as const, cell })) }),
    lab: park.lab,
    headline: { pen: headline.pen, species: headline.species, alpha, strength: headlineSpec.strength },
    ...bigOneOf(band, animals, park),
    ...(park.overrunPairs === undefined ? {} : { plane: { at: cellCentreWorld(strongpoint, m), sockets: Math.max(1, doorRelays.length - JOB.leftOver), overrun } }),
    animals: beating,
    territories: ranged,
    tunnels: site.tunnels,
    relays: litRelays,
    tour: { waypoints, cells: walked },
    packs,
    memberRolls: [...draws.memberRolls],
    stations: racked,
    closedCenters: park.otherCenters.map((corner) => {
      const d = buildingDoor(park, 'bunker', corner)
      return { corner, door: d.inside, step: d.outside }
    }),
    detail: { injured: [...ctx.injured], culled, inRoom: ctx.inRoom, scattered, ...(center.length === 0 ? {} : { center }), cuts: cutsOf(culled, ctx.inRoom) },
    rollCall,
    start: { rounds: AMMO.doorRifle.rounds },
    held05: held,
    estimate: { minutes: estimateMinutes(tourCells, packs.length, relays.length), tourCells, packs: packs.length, relays: relays.length },
    coverage: { publicCells: publicCells.size, touredPublicCells: touredPublic, share: publicCells.size === 0 ? 0 : touredPublic / publicCells.size },
    // R153 (the coordinator, 2026-12-19 08:46Z, (B)): contain takes a shell, and none is built; until it is, contain is not
    // offered on any park. Undo: `park.ipo.pastContainLine`, as before.
    ending: { containOffered: false, headlineGate: headlinePen === undefined ? doors.bunker.outside : gateInside(park, headlinePen).inside },
    // Look's ask of 2026-12-18 01:06Z: a relay's case is solid where it stands.
    geometry: {
      ...geometry,
      colliders: [
        ...geometry.colliders,
        ...litRelays.flatMap(relayCaseColliders),
      ],
    },
    spawn: spawnOf(doors.bunker, CELL_WORLD_METRES),
    opening,
  }
  return { level, band, site: bandSite }
}

/**
 * 05 rule 1: where the door's pair feeds: `DOOR.pair.alongMetres` down the walk (`walk`, the tour's cell
 * centres from the door), `asideMetres` to its left or right, the first such point on open ground in
 * sight of the walk and out of the door's cell; failing all, on the walk itself.
 */
function doorPair(walk: readonly Vec2[], colliders: ReturnType<typeof createColliderSet>, grid: readonly CellKind[], restart: SiteCell, m: number): { cell: SiteCell; at: Vec2 } | null {
  const pointAt = (metres: number): { at: Vec2; dir: Vec2 } | null => {
    let left = metres
    for (let i = 1; i < walk.length; i++) {
      const a = walk[i - 1] as Vec2
      const b = walk[i] as Vec2
      const len = exact.hypot2(b.x - a.x, b.z - a.z)
      if (len <= 0) continue
      const dir = { x: (b.x - a.x) / len, z: (b.z - a.z) / len }
      if (left <= len) return { at: { x: a.x + dir.x * left, z: a.z + dir.z * left }, dir }
      left -= len
    }
    return null
  }
  const open: readonly CellKind[] = ['path', 'open', 'forest', 'emptyPen', 'gate']
  const fits = (from: Vec2, at: Vec2): SiteCell | null => {
    const cell = cellOfWorld(at, m)
    return cell !== null && cell !== restart && open.includes(grid[cell] as CellKind) && lineOfSight(colliders, from, at) ? cell : null
  }
  for (const along of DOOR.pair.alongMetres) {
    const p = pointAt(along)
    if (p === null) continue
    for (const side of [1, -1]) {
      const at = { x: p.at.x - p.dir.z * side * DOOR.pair.asideMetres, z: p.at.z + p.dir.x * side * DOOR.pair.asideMetres }
      const cell = fits(p.at, at)
      if (cell !== null) return { cell, at }
    }
  }
  const p = pointAt(DOOR.pair.alongMetres[0])
  const cell = p === null ? null : cellOfWorld(p.at, m)
  return p === null || cell === null ? null : { cell, at: p.at }
}

/**
 * R129 (6) (2026-12-18): who the opening takes and when: the member in the room at the grab; the rest
 * one at a time, evenly through the `outside` beat while the game holds your view (OPENING.viewTurnSeconds).
 */
function cutsOf(culled: readonly MemberId[], inRoom: MemberId | null): NonNullable<BreachLevel['detail']['cuts']> {
  const others = culled.filter((c) => c !== inRoom)
  return [
    ...(inRoom === null ? [] : [{ member: inRoom, beat: 'grab' as const, seconds: 0 }]),
    ...others.map((member, k) => ({ member, beat: 'outside' as const, seconds: ((k + 1) * OPENING.viewTurnSeconds) / (others.length + 1) })),
  ]
}

/**
 * R57: the lamps each relay powers: every walk and service road cell (path or glass) goes to the
 * relay nearest it (the most cells along either axis; the first relay in tour order on a tie), so a
 * relay coming on lights its stretch of the park. R95(c): the paved cells on a relay's `leads` (the
 * walk from it to the station it powers) go to that relay first (the first in tour order where two
 * walks share a cell), so its lamps run from it to the station's door. Each relay's lamps are in the
 * order they light: its lead's cells in walk order, then the rest nearest first (cell order on a tie).
 */
function lampsByRelay(grid: readonly CellKind[], relayCells: readonly SiteCell[], leads: readonly (readonly SiteCell[])[]): SiteCell[][] {
  const paved = (c: SiteCell): boolean => grid[c] === 'path' || grid[c] === 'glass'
  const cheb = (a: SiteCell, b: SiteCell): number => Math.max(Math.abs(cellX(a) - cellX(b)), Math.abs(cellY(a) - cellY(b)))
  const owner = new Map<SiteCell, number>()
  leads.forEach((cells, k) => {
    for (const c of cells) if (paved(c) && !owner.has(c)) owner.set(c, k)
  })
  const out: SiteCell[][] = relayCells.map((_, k) => (leads[k] ?? []).filter((c, i, all) => owner.get(c) === k && all.indexOf(c) === i))
  const rest: SiteCell[][] = relayCells.map(() => [])
  grid.forEach((_, i) => {
    const c = i as SiteCell
    if (!paved(c) || owner.has(c)) return
    let best = -1
    let bestD = Infinity
    relayCells.forEach((r, k) => {
      const d = cheb(c, r)
      if (d < bestD) [best, bestD] = [k, d]
    })
    if (best >= 0) rest[best]?.push(c)
  })
  rest.forEach((cells, k) => {
    const r = relayCells[k] as SiteCell
    out[k]?.push(...cells.sort((a, b) => cheb(a, r) - cheb(b, r) || a - b))
  })
  return out
}

/**
 * R51, R41 beat 5: the opening's door stands on the edge between the command center's cell and the
 * cell outside it, facing out. The pair's bite lands in the cell outside the door
 * (`OPENING_PLAN.bite`, 15 m out). R82: the large one is the animal that tore the dome, the headline,
 * and the small one the first of `BITE.prey` smaller than it. (It was the park's tyrannosaurus if it
 * had one, else the headline, with a gallimimus: a careful park showed a raptor over a gallimimus.)
 */
function openingPlace(door: Door, headline: SpeciesId): BreachLevel['opening'] {
  const m = CELL_WORLD_METRES
  const dx = cellX(door.outside) - cellX(door.inside)
  const dy = cellY(door.outside) - cellY(door.inside)
  const at = { x: (cellX(door.inside) + 0.5 + dx / 2) * m, z: (cellY(door.inside) + 0.5 + dy / 2) * m }
  const outward = exact.atan2(-dx, -dy) + 0
  return { door: at, outward, pairCell: door.outside, pair: { large: headline, small: biteOf(headline) } }
}

// ---------------------------------------------------------------- helpers

const clampStrength = (s: number): 1 | 2 | 3 => (s <= 1 ? 1 : s >= 3 ? 3 : 2)

function packSpecies(s: SpeciesId): PackSpecies | null {
  return s === 'dilophosaurus' || s === 'velociraptor' ? s : null
}

/** Where a station lies from the bunker door, as the radio says it. */
function compass(door: SiteCell, cell: SiteCell): string {
  const dx = cellX(cell) - cellX(door)
  const dy = cellY(cell) - cellY(door)
  if (Math.abs(dx) >= Math.abs(dy)) return dx < 0 ? 'west' : 'east'
  return dy < 0 ? 'north' : 'south'
}

function actName(ctx: ParkRead, act: RiskAct): string {
  const pen = act.pen === null ? undefined : ctx.pens.find((p) => p.id === act.pen)
  const species = pen ? SPECIES[pen.species].name.toLowerCase() : null
  switch (act.kind) {
    case 'seat':
      // R39: the member kept watch with you in a command center beside this pen.
      return species ? `the watch by the ${species} pen` : 'the watch'
  }
}

/**
 * r66, R5: every survivor and the act that sent them out, then the injured and the dead. R116
 * (2026-12-18): every survivor is with you from the door, so the radio says so (it said where each waited).
 */
function rollCallLines(
  ctx: ParkRead,
  door: SiteCell,
  scattered: readonly { readonly member: MemberId; readonly station: SiteCell; readonly act: number }[],
  withHim: readonly MemberId[],
  culled: readonly MemberId[],
  nameOf: (id: MemberId) => string,
): string[] {
  const lines: string[] = []
  const where = (station: SiteCell): string => `the ${compass(door, station)} station (${cellX(station)}, ${cellY(station)})`
  for (const m of withHim) lines.push(`${nameOf(m)}, with you.`)
  for (const s of scattered) {
    const act = ctx.risk.acts[s.act]
    const why = act ? `, since ${actName(ctx, act)}` : ''
    lines.push(`${nameOf(s.member)}, with you${why}.`)
  }
  for (const m of ctx.injured) lines.push(`${nameOf(m)}, injured in operations. Not on the island.`)
  // R52: the claw took the one in the room; the rest of the cull do not answer.
  for (const m of culled) lines.push(m === ctx.inRoom ? `${nameOf(m)}, taken in the command center.` : `${nameOf(m)}, no answer.`)
  return lines
}

/**
 * Unit `level`. `generateBreachLevel(park, risk, seed)`: the contract between the two halves
 * (rules 61 to 79, R5, R7, R11, R13; section 4 of docs/design/01-mechanics.md). Pure: the same park,
 * risk and seed give the same level, and every random draw (tie rolls, the cull, strike distances,
 * member rolls) is resolved here from `createRng(seed).fork(label)`.
 */
import type { PenFacts } from '../contract/builder.ts'
import type { MemberId, PenId, RelayId, Seed, SiteCell, ViewId } from '../contract/ids.ts'
import type { BreachLevel, Cause, CellKind, Held05, LevelAnimal, LevelDraws, LevelPack, LevelRelay, TourWaypoint } from '../contract/level.ts'
import type { PackSpecies, PenState, PublicPark, RiskAct, RiskRecord, SpeciesId } from '../contract/park.ts'
import type { Headline, Ratings } from '../contract/ratings.ts'
import { HEADLINE, FODDER, HUNTER_SIGHT, LARGE, TRUCE } from '../core/data/animals.ts'
import { AMMO, DETAIL_BREACH, DOOR, HOLDS } from '../core/data/breach.ts'
import { PEN_FACTS } from '../core/data/economy.ts'
import { BAND, DANGER, ESTIMATE, FIRST_RIFLE, LEVEL, LEVEL_WORLD, PACK_SPAWNS, STEP_COST, STRONGPOINT } from '../core/data/level.ts'
import { FENCES } from '../core/data/parts.ts'
import { RULES_VERSION } from '../core/data/rules.ts'
import { CELL_WORLD_METRES, SITE } from '../core/data/scale.ts'
import { PACKS, SPECIES } from '../core/data/species.ts'
import { BITE, OPENING } from '../core/data/opening.ts'
import { cellCentreWorld, cellOfWorld, cellX, cellY, packId, relayId, riskActIndex } from '../core/ids.ts'
import { heldHome } from '../core/breach/animals/spawn.ts'
import { allPenFacts, gapBetween, networkCells, riskScore } from '../core/park/facts.ts'
import { buildingCells, keeperHatch, neighbours, penCells, straightCells } from '../core/park/footprint.ts'
import { isBoltHole } from '../core/ratings/funding.ts'
import { ratePark } from '../core/ratings/rate.ts'
import { createRng } from '../core/rng.ts'
import { buildGeometry, buildingDoor, buildingDoors, gateInside, isWalkStep, relayCellOf, spawnOf, walkSteps, type Door } from './geometry.ts'
import { leadPlace, relayBox, relayCaseColliders, relayFacing } from './pads.ts'
import { openingPoint } from '../core/breach/opening.ts'
import { createColliderSet } from '../core/geom/colliders.ts'
import { lineOfSight } from '../core/geom/ray.ts'
import type { Vec2 } from '../core/geom/vec2.ts'
import { OPENING_PLAN } from '../core/data/opening.ts'
import { HELD_05 } from '../core/data/held.ts'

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
  return build(ctx, seed, { ...drawn, ...given, ties }, held)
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
  const headline = ratings.headline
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
  const base = { pen: pen.id, species: pen.species, cells: penCells(pen) }
  if (pen.id === ctx.headline.pen) return { ...base, state: 'headline', cause: { kind: 'headline' } }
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
  const strikeRng = root.fork('strikes')
  const span = HEADLINE.strikeCells.max - HEADLINE.strikeCells.min + 1
  const strikeDistances = Array.from({ length: HEADLINE.strikeDraws }, () => HEADLINE.strikeCells.min + strikeRng.int(span))
  const memberRng = root.fork('members')
  const memberRolls = Array.from({ length: LEVEL.memberRollDraws }, () => memberRng.next())
  return { ties, cull, strikeDistances, memberRolls }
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

  const steps = walkSteps(park)
  /** Whether a held pen's fence lets you cross from `inner` (in pen `pen`) to `outer`. */
  const crossOk = (inner: SiteCell, outer: SiteCell, pen: number): boolean =>
    !held.has(pen as PenId) || (gates.get(inner)?.outside === outer)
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
  const done = new Uint8Array(CELLS)
  dist[target] = 0
  for (;;) {
    let u = -1
    for (let i = 0; i < CELLS; i++) if (!done[i] && dist[i] !== Infinity && (u < 0 || (dist[i] as number) < (dist[u] as number))) u = i
    if (u < 0) break
    done[u] = 1
    for (const { from, cost } of into[u] ?? []) {
      const d = (dist[u] as number) + cost
      if (d < (dist[from] as number)) dist[from] = d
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

// ---------------------------------------------------------------- the tour (step 9)

interface Candidate {
  /** Position among the walk's moments: the candidate's id while choosing (the lead relay's is -1). */
  readonly order: number
  readonly cell: SiteCell
  readonly view: ViewId | null
  readonly pen: PenId | null
  readonly thrill: number
  readonly kind: LevelRelay['kind']
}

interface Tour {
  readonly set: readonly Candidate[]
  /** Waypoint cells in walking order, each with the candidate it is (or null for a station). */
  readonly order: readonly { readonly cell: SiteCell; readonly relay: Candidate | null }[]
  readonly cells: readonly SiteCell[]
  /** Walking distance, the estimate's tour cells. */
  readonly distance: number
  readonly minutes: number
  readonly covered: number
  readonly thrill: number
}

/**
 * Held-Karp: every cheapest order from the start through every waypoint (0..n-1) to the end. Step 9
 * breaks ties among them by coverage and then by waypoint cells, which needs the whole set. Past
 * LEVEL.heldKarpMaxWaypoints it falls back to one nearest-first order, ties to the lower index.
 */
function cheapestOrders(
  n: number,
  fromStart: (j: number) => number,
  between: (i: number, j: number) => number,
  toEnd: (j: number) => number,
): number[][] {
  if (n === 0) return [[]]
  if (n > LEVEL.heldKarpMaxWaypoints) {
    const out: number[] = []
    const left = new Set(Array.from({ length: n }, (_, i) => i))
    let at = -1
    while (left.size > 0) {
      const cost = (j: number): number => (at < 0 ? fromStart(j) : between(at, j))
      let best = -1
      for (const j of left) if (best < 0 || cost(j) < cost(best)) best = j
      out.push(best)
      left.delete(best)
      at = best
    }
    return [out]
  }
  // rest[mask * n + j]: the cheapest way on from j, having visited `mask` (j in it), to the end.
  const full = (1 << n) - 1
  const rest = new Float64Array((full + 1) * n).fill(Infinity)
  for (let j = 0; j < n; j++) rest[full * n + j] = toEnd(j)
  for (let mask = full - 1; mask > 0; mask--) {
    for (let j = 0; j < n; j++) {
      if (!(mask & (1 << j))) continue
      let best = Infinity
      for (let k = 0; k < n; k++) {
        if (mask & (1 << k)) continue
        const c = between(j, k) + (rest[(mask | (1 << k)) * n + k] as number)
        if (c < best) best = c
      }
      rest[mask * n + j] = best
    }
  }
  const on = (at: number, k: number, mask: number): number => (at < 0 ? fromStart(k) : between(at, k)) + (rest[(mask | (1 << k)) * n + k] as number)
  const out: number[][] = []
  const walk = (mask: number, at: number, order: number[]): void => {
    if (mask === full) return void out.push(order)
    let best = Infinity
    for (let k = 0; k < n; k++) if (!(mask & (1 << k))) best = Math.min(best, on(at, k, mask))
    for (let k = 0; k < n; k++) if (!(mask & (1 << k)) && on(at, k, mask) === best) walk(mask | (1 << k), k, [...order, k])
  }
  walk(0, -1, [])
  return out
}

/**
 * Round eight (BAND, 04 section 7): the tour whose errands bring the walk nearest the park's own walk
 * (its exhibits' errands) moved BAND.pull of the way to the band's middle: from the exhibits, one
 * errand added or dropped at a time, the move that comes nearest, while one comes nearer. At least one
 * errand stays; at most the board's lamps.
 */
function bandTour<T extends { readonly set: readonly Candidate[]; readonly cells: readonly SiteCell[] }>(candidates: readonly Candidate[], tourOf: (set: readonly Candidate[]) => T, cellMetres: number, most: number): T {
  const metres = (t: T): number => Math.max(0, t.cells.length - 1) * cellMetres
  const exhibits = candidates.filter((c) => c.kind === 'exhibit')
  let set = exhibits.length > 0 ? exhibits : candidates.slice(0, 1)
  let tour = tourOf(set)
  const [lo, hi] = BAND.walkMetres
  const own = metres(tour)
  const target = Math.min(hi, Math.max(lo, own + BAND.pull * ((lo + hi) / 2 - own)))
  // R129 (4): every hold is a numbered job, so no more errands than the board has lamps for: past
  // that, the drop that leaves the walk nearest the target, one at a time.
  while (set.length > most) {
    const drops = set.map((c) => set.filter((x) => x !== c)).map((s) => ({ s, t: tourOf(s) }))
    const best = drops.reduce((a, b) => (Math.abs(metres(b.t) - target) < Math.abs(metres(a.t) - target) ? b : a))
    set = best.s
    tour = best.t
  }
  for (let move = 0; move < BAND.maxMoves; move++) {
    const sets = [
      ...(set.length < most ? candidates.filter((c) => !set.includes(c)).map((c) => [...set, c].sort((a, b) => a.order - b.order)) : []),
      ...(set.length > 1 ? set.map((c) => set.filter((x) => x !== c)) : []),
    ]
    let best: { set: Candidate[]; tour: T } | null = null
    for (const s of sets) {
      const t = tourOf(s)
      if (best === null || Math.abs(metres(t) - target) < Math.abs(metres(best.tour) - target)) best = { set: s, tour: t }
    }
    if (best === null || Math.abs(metres(best.tour) - target) >= Math.abs(metres(tour) - target)) break
    set = best.set
    tour = best.tour
  }
  return tour
}

/** Table 3.7's estimate in minutes. */
function estimateMinutes(tourCells: number, packs: number, relays: number): number {
  const e = ESTIMATE
  return e.scale * (e.opening + e.perCell * tourCells + e.perPack * packs + e.perRelay * relays + (e.perStationStop * tourCells) / e.cellsPerStationStop)
}

/**
 * 04 section 7 (2), DANGER: the packs a fence let out, as many as the band allows; every fence that
 * let one out beyond them held, nearest to holding first (a tie's roll, then the smallest margin).
 */
function heldForDanger(ctx: ParkRead, animals: readonly LevelAnimal[]): LevelAnimal[] {
  const packsOf = (a: LevelAnimal): number => {
    const role = SPECIES[a.species].breach.role
    return role.kind === 'fodder' && a.state === 'loose' && a.cause?.kind === 'fence' ? role.packsWhenLoose : 0
  }
  const out = animals.filter((a) => packsOf(a) > 0)
  const own = out.reduce((s, a) => s + packsOf(a), 0)
  const [lo, hi] = DANGER.loosePacks
  const most = Math.round(own + DANGER.pull * ((lo + hi) / 2 - own))
  const margin = (a: LevelAnimal): number => {
    const pen = ctx.pens.find((p) => p.id === a.pen) as PenState
    return breachStrength(ctx, pen) - FENCES[pen.tier].ties
  }
  const holding = new Set<LevelAnimal>()
  let left = own
  for (const a of [...out].sort((x, y) => margin(x) - margin(y) || y.pen - x.pen)) {
    if (left <= most) break
    holding.add(a)
    left -= packsOf(a)
  }
  return animals.map((a) => (holding.has(a) ? { ...a, state: 'held' } : a))
}

// ---------------------------------------------------------------- the level

function build(ctx: ParkRead, seed: Seed, draws: LevelDraws, held: Held05): BreachLevel {
  const { park, risk, headline } = ctx
  const names = new Map(park.detail.map((m) => [m.id, m.name]))
  const nameOf = (id: MemberId): string => names.get(id) ?? `member ${id}`

  // Step 2: the animals.
  let tie = 0
  const animals = heldForDanger(ctx, ctx.pens.map((pen): LevelAnimal => {
    const d = decide(ctx, pen)
    if (d !== 'roll') return d
    const roll = draws.ties[tie++] ?? LEVEL.tieLooseBelow
    const base = { pen: pen.id, species: pen.species, cells: penCells(pen), cause: { kind: 'fence', pen: pen.id } } as const
    return roll < LEVEL.tieLooseBelow ? { ...base, state: 'loose' } : { ...base, state: 'held' }
  }))
  const headlineSpec = SPECIES[headline.species].breach
  const alpha = headlineSpec.role.kind === 'fodder'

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
  {
    const refugeCells = [...park.stations, ...park.otherCenters.map((corner) => buildingDoor(park, 'bunker', corner).inside), ...site.tunnels.filter((t) => t.open).flatMap((t) => [t.labDoor, t.hatch])]
    // The walk, its viewing points, and the road from the bunker's door to the walk (where the night starts).
    const walkCells = park.walk.filter((c) => walking(door, c) !== Infinity)
    const toWalk = [...walkCells].sort((a, b) => walking(door, a) - walking(door, b) || a - b)[0]
    const doorRoad = toWalk === undefined ? [] : legCells(door, toWalk)
    const publicWalk = [...new Set([...walkCells, ...park.views.flatMap((v) => v.cells), ...doorRoad])].filter((c) => walking(door, c) !== Infinity)
    const stepsOut = (c: SiteCell): number => Math.min(...[...refugeCells, ...supplied].map((r) => walking(c, r)))
    const most = BAND.refugeSeconds / FIRST_RIFLE.secondsPerStep
    for (let k = 0; k < BAND.suppliedMax; k++) {
      const worst = publicWalk.map((c) => ({ c, steps: stepsOut(c) })).filter((x) => x.steps < Infinity).sort((a, b) => b.steps - a.steps || a.c - b.c)[0]
      if (worst === undefined || worst.steps <= most) break
      const ground = (c: SiteCell): boolean => (grid[c] === 'open' || grid[c] === 'forest') && walking(c, door) !== Infinity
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
  // station is near, at the farthest. R74: one nearer than the first rifle's walk waits for a relay's power.
  const minSteps = FIRST_RIFLE.minWalkSeconds / FIRST_RIFLE.secondsPerStep
  const holdSteps = HOLDS.relaySeconds / FIRST_RIFLE.secondsPerStep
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
  const unpowered = staffable.filter((s) => walking(door, s) < minSteps)

  // Step 7 (R20): every moment on the walk holds a relay, one per cell; an exhibit's best moment is
  // its `exhibit` relay, the others `moment` relays.
  const views = new Map(park.views.map((v) => [v.id, v]))
  const best = new Map<PenId, number>()
  for (const m of [...ctx.ratings.moments].sort((a, b) => a.order - b.order)) {
    const b = best.get(m.pen)
    const bm = ctx.ratings.moments.find((x) => x.order === b)
    if (!bm || m.thrill > bm.thrill) best.set(m.pen, m.order)
  }
  const strongpoint = doors.strongpoint.inside
  const taken = new Set<SiteCell>()
  const candidates: Candidate[] = [...ctx.ratings.moments]
    .sort((a, b) => a.order - b.order)
    .flatMap((m) => {
      const view = views.get(m.view)
      if (!view) return []
      const cell = relayCellOf(view, park.walk)
      if (taken.has(cell)) return []
      taken.add(cell)
      const kind: LevelRelay['kind'] = best.get(m.pen) === m.order ? 'exhibit' : 'moment'
      return [{ order: m.order, cell, view: m.view, pen: m.pen, thrill: m.thrill, kind }]
    })
    // Drop any relay the tour cannot reach.
    .filter((c) => walking(door, c.cell) !== Infinity && walking(c.cell, strongpoint) !== Infinity)
  const relaySet = capRelays(candidates, LEVEL.relays.max)

  // R95(a): the lead relay, the route's first, on a pad seen from where the map is picked up. Its
  // short hold wakes the staffed station whose walk from the door through it is the first rifle's (R74).
  const opening = openingPlace(doors.bunker, headline.species)
  const geometry = buildGeometry(nightPark, nightGrid, CELL_WORLD_METRES)
  const colliders = createColliderSet(geometry.colliders)
  const walkCells = new Set(park.walk)
  const viewCells = new Set(park.views.flatMap((v) => v.cells))
  const leadAt = leadPlace(
    colliders,
    grid,
    (c) => neighbours(c).some((n) => walkCells.has(n)),
    // Reachable both ways, as the generator's steps join cells both ways (a memoised search per target, so not one per cell).
    (c) => walking(c, door) !== Infinity && walking(c, strongpoint) !== Infinity,
    new Set([...viewCells, ...relaySet.map((c) => c.cell)]),
    doors.bunker.outside,
    openingPoint({ opening }, OPENING_PLAN.map),
    openingPoint({ opening }, OPENING_PLAN.bite),
    opening.outward,
    CELL_WORLD_METRES,
  )
  const lead: Candidate | null = leadAt === null ? null : { order: -1, cell: leadAt.cell, view: null, pen: null, thrill: 0, kind: 'lead' }
  const leadHoldSteps = HOLDS.leadSeconds / FIRST_RIFLE.secondsPerStep
  /** R74's choice of a relay's station: the shortest way through it that is the first rifle's walk, or the longest there is. */
  const byFirstRifleWalk = (loopA: number, loopB: number, hold: number): number => {
    const okA = loopA + hold >= minSteps
    const okB = loopB + hold >= minSteps
    return okA !== okB ? (okA ? -1 : 1) : okA ? loopA - loopB : loopB - loopA
  }
  const leadLoop = (station: SiteCell): number => (lead === null ? Infinity : walking(door, lead.cell) + walking(lead.cell, station))
  // The way a person takes: along the walk wherever it goes, off it only where it must. R99: the tour's
  // legs go this way, so the night's route is the park's own walk between its exhibits.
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
  const walkCost = (a: SiteCell, b: SiteCell): number => byWalk(b)[a] as number
  const m = CELL_WORLD_METRES
  const penCentre = (pen: PenId | null): { x: number; z: number } | null => {
    const cells = ctx.pens.find((p) => p.id === pen)
    if (!cells) return null
    const all = penCells(cells).map((c) => cellCentreWorld(c, m))
    return { x: all.reduce((s, c) => s + c.x, 0) / all.length, z: all.reduce((s, c) => s + c.z, 0) / all.length }
  }
  // R122 (2026-12-18): the rifle is on the way to the second errand. The walk from the silent lead relay to
  // the first rifle's station holds no errand (no relay's box within BAND.firstLegClearMetres of its line),
  // so whoever follows the screen there is armed before the first horn; the next errand is the nearest
  // from the station (the tour's order). Of the stations rule 60's walk allows, the one whose walk leaves
  // the most moments their relays.
  const boxes = new Map(relaySet.map((c) => [c, relayBox(colliders, grid, c.cell, penCentre(c.pen), m)]))
  // R129 (5): the way to the first rifle is the walk from the door through the lead relay to the
  // station, and the straight lines between them that a person following the lead cuts across.
  const wayLines = (stops: readonly SiteCell[]): Vec2[][] => [
    stops.slice(1).flatMap((to, i) => leg(stops[i] as SiteCell, to).slice(i === 0 ? 0 : 1)).map((c) => cellCentreWorld(c, m)),
    stops.map((c) => cellCentreWorld(c, m)),
  ]
  const lineGap = (lines: readonly (readonly Vec2[])[], p: Vec2): number =>
    Math.min(Infinity, ...lines.flatMap((line) => (line.length === 1 ? [Math.hypot(p.x - (line[0] as Vec2).x, p.z - (line[0] as Vec2).z)] : line.slice(1).map((b, i) => segmentGap(p, line[i] as Vec2, b)))))
  const nearLeg = (station: SiteCell): Set<Candidate> => {
    if (lead === null) return new Set()
    const lines = wayLines([door, lead.cell, station])
    return new Set(relaySet.filter((c) => lineGap(lines, boxes.get(c) as Vec2) <= BAND.firstLegClearMetres))
  }
  const cleared = new Map(staffable.map((s) => [s, nearLeg(s).size]))
  const leadStation =
    [...staffable]
      .filter((s) => leadLoop(s) < Infinity)
      .sort((a, b) => {
        const okA = leadLoop(a) + leadHoldSteps >= minSteps
        const okB = leadLoop(b) + leadHoldSteps >= minSteps
        return (okA !== okB ? (okA ? -1 : 1) : 0) || (cleared.get(a) ?? 0) - (cleared.get(b) ?? 0) || byFirstRifleWalk(leadLoop(a), leadLoop(b), leadHoldSteps) || a - b
      })[0] ?? null
  const onFirstLeg = leadStation === null ? new Set<Candidate>() : nearLeg(leadStation)

  // Step 8: the pack count, which does not depend on the relays (r78, r79).
  const crowdPacks = Math.floor(park.ipo.valuationM / PACK_SPAWNS.valuationPerCrowdPackM)
  const huntingPacks = Math.floor(riskScore(risk) / PACK_SPAWNS.riskPerHuntingPack)
  const looseFodder = animals.flatMap((a) => {
    const role = SPECIES[a.species].breach.role
    const out = a.state === 'loose' || (a.state === 'headline' && alpha)
    return out && role.kind === 'fodder' ? [{ animal: a, packs: role.packsWhenLoose }] : []
  })
  const incidents = park.operations.events.flatMap((e) => (e.incident === null ? [] : [{ event: e, view: e.incident }]))
  const packCount =
    PACK_SPAWNS.labPacks + crowdPacks + huntingPacks + looseFodder.reduce((s, f) => s + f.packs, 0) + incidents.length * PACK_SPAWNS.perIncident

  // Step 9: a tour and its estimate for one relay set.
  // Step 9: the walk's cells, viewing points and glass; the visitor center's cells are blocked and do not count.
  const publicCells = new Set<SiteCell>([...park.walk, ...park.views.flatMap((v) => v.cells)])
  // R20: a public cell is covered when the tour walks it or a cell beside it.
  const coveredBy = (cells: readonly SiteCell[]): number => {
    const near = new Set<SiteCell>()
    for (const c of cells) for (const n of [c, ...neighbours(c)]) if (publicCells.has(n)) near.add(n)
    return near.size
  }
  const waitingStations = park.stations.filter((cell) => atStation.some((x) => x.station === cell))
  // R95(a): the tour starts at the lead relay and goes on to the station it wakes.
  const prefix: { cell: SiteCell; relay: Candidate | null }[] = [
    ...(lead === null ? [] : [{ cell: lead.cell, relay: lead }]),
    ...(lead === null || leadStation === null ? [] : [{ cell: leadStation, relay: null }]),
  ]
  const start = prefix[prefix.length - 1]?.cell ?? door
  const tourOf = (set: readonly Candidate[]): Tour => {
    const points = [...set.map((c) => ({ cell: c.cell, relay: c as Candidate | null })), ...waitingStations.filter((cell) => !prefix.some((p) => p.cell === cell)).map((cell) => ({ cell, relay: null }))]
    const cellOf = (j: number): SiteCell => (points[j] as { cell: SiteCell }).cell
    // Among equal orders, the one whose paths cover more public cells, then the one whose waypoint
    // cells read lowest, first difference first.
    let best: { order: number[]; cells: SiteCell[]; covered: number } | null = null
    for (const order of cheapestOrders(
      points.length,
      (j) => walkCost(start, cellOf(j)),
      (i, j) => walkCost(cellOf(i), cellOf(j)),
      (j) => walkCost(cellOf(j), strongpoint),
    )) {
      const cells: SiteCell[] = [door]
      let at = door
      for (const stop of [...prefix.map((p) => p.cell), ...order.map(cellOf), strongpoint]) {
        cells.push(...leg(at, stop).slice(1))
        at = stop
      }
      const covered = coveredBy(cells)
      const lower = (): boolean => {
        if (!best) return true
        for (let k = 0; k < order.length; k++) if (cellOf(order[k] as number) !== cellOf(best.order[k] as number)) return cellOf(order[k] as number) < cellOf(best.order[k] as number)
        return false
      }
      if (!best || covered > best.covered || (covered === best.covered && lower())) best = { order, cells, covered }
    }
    const chosen = best as { order: number[]; cells: SiteCell[]; covered: number }
    const order = [...prefix, ...chosen.order.map((j) => points[j] as { cell: SiteCell; relay: Candidate | null })]
    // Tour cells are the tour's walking distance (step 9): the legs' summed step costs.
    let distance = 0
    let from = door
    for (const stop of [...order.map((o) => o.cell), strongpoint]) {
      distance += walking(from, stop)
      from = stop
    }
    const relayCount = order.filter((o) => o.relay !== null).length
    return { set, order, cells: chosen.cells, distance, minutes: estimateMinutes(distance, packCount, relayCount), covered: chosen.covered, thrill: set.reduce((s, c) => s + c.thrill, 0) }
  }

  // Step 10 (R99): the tour through every exhibit once, at its exhibit relay (its best moment); a
  // pen's other moments keep their relays (R20) off the tour. No relay is added or dropped to fit a band of minutes.
  // Round eight (BAND, 04 section 7): the errands are the relays the way out needs, the exhibits'
  // first; added or dropped one at a time until the walk is pulled most of the way to the band's middle.
  // Where that leaves the walk short of the band (a park laid along one line, its exhibits all beside the
  // way to its one station), the band chooses from every moment as before, and the night's walk wins.
  // R129 (4): the lead relay is job 1 on the board, so the errands are at most the rest of its lamps.
  const errandsMost = STRONGPOINT.doorRelaysMax - (lead === null ? 0 : 1)
  const clearTour = bandTour(relaySet.filter((c) => c.kind !== 'lead' && !onFirstLeg.has(c)), (set) => tourOf(set), CELL_WORLD_METRES, errandsMost)
  const tour =
    onFirstLeg.size === 0 || (clearTour.cells.length - 1) * CELL_WORLD_METRES >= BAND.walkMetres[0] * BAND.firstLegShortShare
      ? clearTour
      : bandTour(relaySet.filter((c) => c.kind !== 'lead'), (set) => tourOf(set), CELL_WORLD_METRES, errandsMost)

  // The lead relay and the errands, in tour order; a relay's id is its place in that order (`relaysOn` is by id).
  // A moment the band left out holds no relay: every beacon is an errand (look's ask of 07:38Z, R114).
  const toured = tour.order.flatMap((o) => (o.relay ? [o.relay] : []))
  const visited = [...toured]
  const boxOf = (c: Candidate): { x: number; z: number } => (c === lead && leadAt !== null ? leadAt.box : relayBox(colliders, grid, c.cell, penCentre(c.pen), m))
  // Lamps are given once the stations' power is known (R95(c)).
  const relays: LevelRelay[] = visited.map((c, i) => ({ id: relayId(i), cell: c.cell, view: c.view, pen: c.pen, kind: c.kind, box: boxOf(c), lamps: [] }))
  const relayOf = new Map(visited.map((c, i) => [c, relays[i] as LevelRelay]))
  const thrillOf = new Map(visited.map((c, i) => [i, c.thrill]))
  /** The relays at the walk's moments, where packs feed: every relay but the lead. */
  const momentRelays = relays.filter((r) => r.kind !== 'lead')
  /** R99, round eight: the errands' relays, the tour's stops; a station waits for one of them. */
  const exhibitRelays = momentRelays

  // Step 11: packs (r78, r79).
  const packs: LevelPack[] = []
  // R30: no pack begins within 4 cells of the door (the cell outside the bunker, where you restart).
  // A pack whose relay is that close waits at the relay beyond them with the fewest packs so far,
  // the nearest to its own on a tie: piled onto one relay, the moved packs made a stand nobody survives.
  const restart = doors.bunker.outside
  const clear = (c: SiteCell): boolean => Math.hypot(cellX(c) - cellX(restart), cellY(c) - cellY(restart)) > DOOR.clearCells
  const awayFromDoor = (c: SiteCell): SiteCell => {
    if (clear(c)) return c
    const count = (r: LevelRelay): number => packs.filter((p) => p.cell === r.cell).length
    const beyond = momentRelays.filter((r) => clear(r.cell)).sort((a, b) => count(a) - count(b) || walking(c, a.cell) - walking(c, b.cell) || a.id - b.id)
    return beyond[0]?.cell ?? c
  }
  /**
   * PACK_SPAWNS.perRelayMax: a relay already feeding that many hunter packs sends the next to the relay
   * with the fewest, the nearest on a tie; with every relay full, an escaped pen's own pack feeds outside
   * its broken gate (round ten: seven hunter packs on the one clear relay of follower seed 34).
   */
  const hunters = (cell: SiteCell): number => packs.filter((p) => p.cell === cell && p.species !== 'compy').length
  const unpiled = (c: SiteCell, gate: SiteCell | null): SiteCell => {
    if (hunters(c) < PACK_SPAWNS.perRelayMax) return c
    const room = momentRelays.filter((r) => clear(r.cell) && hunters(r.cell) < PACK_SPAWNS.perRelayMax).sort((a, b) => hunters(a.cell) - hunters(b.cell) || walking(c, a.cell) - walking(c, b.cell) || a.id - b.id)
    if (room[0] !== undefined) return room[0].cell
    if (gate === null) return c
    // Its gate, or the walk cell nearest it out of the door's clear ground with room.
    const fromGate = toward(gate)
    const walk = ALL_SITE_CELLS.filter((x) => grid[x] === 'path' && clear(x) && hunters(x) < PACK_SPAWNS.perRelayMax && (fromGate[x] ?? Infinity) < Infinity)
    return clear(gate) && hunters(gate) < PACK_SPAWNS.perRelayMax ? gate : (walk.sort((a, b) => (fromGate[a] as number) - (fromGate[b] as number) || a - b)[0] ?? c)
  }
  const place = (cell: SiteCell, species: PackSpecies, behaviour: LevelPack['behaviour'], strength: number, cause: Cause, gate: SiteCell | null = null): void => {
    const at = species === 'compy' ? awayFromDoor(cell) : unpiled(awayFromDoor(cell), gate)
    packs.push({ id: packId(packs.length), cell: at, species, behaviour, strength: clampStrength(strength), count: FODDER.packSize, cause })
  }
  const nearestRelay = (fromCell: SiteCell): LevelRelay | undefined =>
    [...momentRelays].sort((a, b) => walking(fromCell, a.cell) - walking(fromCell, b.cell) || a.id - b.id)[0]
  const compy = PACKS.compy.strength
  const labRelay = nearestRelay(doors.lab.outside)
  if (labRelay) for (let i = 0; i < PACK_SPAWNS.labPacks; i++) place(labRelay.cell, 'compy', 'feeding', compy, { kind: 'feeding', site: 'lab', view: null })
  const byThrill = [...momentRelays].sort((a, b) => (thrillOf.get(b.id) ?? 0) - (thrillOf.get(a.id) ?? 0) || a.id - b.id)
  for (let i = 0; i < crowdPacks && byThrill.length > 0; i++) {
    const r = byThrill[i % byThrill.length] as LevelRelay
    place(r.cell, 'compy', 'feeding', compy, { kind: 'feeding', site: 'crowd', view: r.view })
  }
  for (const { animal, packs: n } of looseFodder) {
    const species = packSpecies(animal.species)
    const pen = ctx.pens.find((p) => p.id === animal.pen)
    if (!species || !pen) continue
    const own = momentRelays.find((r) => r.pen === animal.pen && r.kind === 'exhibit') ?? nearestRelay(gateInside(park, pen).outside)
    if (!own) continue
    const strength = PACKS[species].strength + (ctx.facts.get(animal.pen)?.hungry ? PEN_FACTS.hungryStrength : 0)
    for (let i = 0; i < n; i++) place(own.cell, species, 'feeding', strength, animal.cause ?? { kind: 'headline' }, gateInside(park, pen).outside)
  }
  const byDoor = [...momentRelays].sort((a, b) => walking(door, a.cell) - walking(door, b.cell) || a.id - b.id)
  for (let i = 0; i < huntingPacks && byDoor.length > 0; i++) place((byDoor[i % byDoor.length] as LevelRelay).cell, 'compy', 'hunting', compy, { kind: 'scatter' })
  for (const { view } of incidents) {
    const v = views.get(view)
    if (!v) continue
    for (let i = 0; i < PACK_SPAWNS.perIncident; i++) place(relayCellOf(v, park.walk), 'compy', 'feeding', compy, { kind: 'feeding', site: 'incident', view })
  }

  // R74: a staffed station nearer the door than the first rifle's walk takes its power from a relay far
  // enough that the walk door, relay, station is that walk, one whose hold wakes no hunter where one
  // can (an unarmed player holds it), and none in the door's clear ground.
  const cellsApart = (a: SiteCell, b: SiteCell): number => Math.hypot(cellX(a) - cellX(b), cellY(a) - cellY(b))
  const hunterNear = (r: LevelRelay): boolean => packs.some((p) => p.species !== 'compy' && cellsApart(p.cell, r.cell) <= TRUCE.noise.relay.cells)
  const loop = (r: LevelRelay, station: SiteCell): number => walking(door, r.cell) + walking(r.cell, station)
  // R99: from an exhibit's relay, a stop on the tour.
  const powerOf = (station: SiteCell): LevelRelay | null =>
    [...exhibitRelays]
      .filter((r) => loop(r, station) < Infinity)
      .sort((a, b) => {
        if (hunterNear(a) !== hunterNear(b)) return hunterNear(a) ? 1 : -1
        // The hold counts: the first rifle's walk is door to relay, its 45 s, and on to the station.
        return byFirstRifleWalk(loop(a, station), loop(b, station), holdSteps) || a.id - b.id
      })[0] ?? null
  // R95(a): the lead relay wakes its station; R74: any other staffed station near the door waits for a moment's relay.
  const leadRelay = relays.find((r) => r.kind === 'lead')
  const power = new Map<SiteCell, LevelRelay>([
    ...(leadRelay !== undefined && leadStation !== null ? [[leadStation, leadRelay] as const] : []),
    ...unpowered.filter((s) => s !== leadStation).flatMap((station) => {
      const relay = powerOf(station)
      return relay === null ? [] : [[station, relay] as const]
    }),
  ])
  const stations = nightPark.stations.map((cell) => {
    const relay = power.get(cell)
    return {
      cell,
      waiting: atStation.filter((s) => s.station === cell).map((s) => s.member).sort((a, b) => a - b),
      dark: !staffable.includes(cell),
      ...(relay === undefined ? {} : { poweredBy: relay.id }),
    }
  })
  // The walk to the first rifle: the staffed station whose way is shortest, through its relay where it waits for one.
  const firstWay = staffable
    .map((station) => {
      const relay = power.get(station)
      return { station, relay: relay ?? null, steps: relay ? loop(relay, station) : walking(door, station) }
    })
    .sort((a, b) => a.steps - b.steps || a.station - b.station)[0]
  // R129 (5) (2026-12-18): nobody waits on the way to the first rifle. Until the player holds a rifle no
  // pack stands or patrols within its own warning distance of the lead's way from the door to the first
  // rifle's station (through its relay where it waits for one); R60's sentry takes the leg after it.
  // Held decision 8 on (05 rule 1, the rifle at the door): there is no such way, and the door's pair waits.
  // The first rifle's station (`firstRifle`, R122), through the lead relay; with no lead, the shortest staffed walk's.
  const rifle = leadRelay !== undefined && leadStation !== null ? { station: leadStation, relay: leadRelay as LevelRelay | null } : firstWay
  const firstLines = rifle === undefined || held.rifleAtDoor ? [] : wayLines(rifle.relay === null ? [door, rifle.station] : [door, rifle.relay.cell, rifle.station])
  const wayGap = (c: SiteCell): number => lineGap(firstLines, cellCentreWorld(c, m))
  const hunterKinds: readonly PackSpecies[] = ['velociraptor', 'dilophosaurus']
  /** A pack's warning distance plus the way's slack; small ones never warn or come for noise (R72). */
  const keepOff = (species: PackSpecies): number => (hunterKinds.includes(species) ? Math.max(HUNTER_SIGHT.litMetres, TRUCE.noise.sprint.cells * m) + BAND.firstWaySlackMetres : 0)
  const offFirstWay = (c: SiteCell, species: PackSpecies = 'velociraptor'): boolean => firstLines.length === 0 || wayGap(c) >= keepOff(species)
  // R60, R129 (5): one loose hunter pack feeds on the leg after the first rifle, from its station to the
  // tour's next stop: the first cell of that walk out of the first way's reach and the door's clear ground.
  const sentry = packs.find((p) => p.species !== 'compy' && p.cause.kind !== 'feeding' && p.cause.kind !== 'scatter')
  if (rifle !== undefined && sentry !== undefined) {
    const at = tour.order.findIndex((o) => o.relay === null && o.cell === rifle.station)
    const next = tour.order[at + 1]?.cell ?? strongpoint
    const out = leg(rifle.station, next)
    const walkKinds: readonly CellKind[] = ['path', 'glass', 'gate']
    const fits = (c: SiteCell): boolean => c !== rifle.station && clear(c) && walkKinds.includes(grid[c] as CellKind) && offFirstWay(c, sentry.species)
    const way = out.filter(fits)
    // Where the leg never leaves the first way's reach, the walk cell nearest its end that does.
    const beside = grid.flatMap((_, i) => (fits(i as SiteCell) ? [i as SiteCell] : [])).sort((a, b) => cellsApart(a, next) - cellsApart(b, next) || a - b)
    // Round eight (BAND.sentrySteps, R113 (a)): early on that leg.
    const spot = way[Math.min(way.length - 1, BAND.sentrySteps)] ?? beside[0]
    // R89: it looks, and lets you pass.
    if (spot !== undefined) packs[packs.indexOf(sentry)] = { ...sentry, cell: spot, truce: true }
  }
  // R129 (5): every other hunter pack the night put within its reach of the first way feeds at the nearest
  // cell out of it (a relay's, a gate's, the lab's), the walk first, and out of earshot of every other
  // hunter pack where it can be (round eleven: follower seed 3 at round six moved two packs onto the
  // sentry's cell beside the first errand, five hunter packs at one relay, and the night never ended).
  packs.forEach((p, i) => {
    if (offFirstWay(p.cell, p.species)) return
    const crowded = (c: SiteCell): number => Number(packs.some((q) => q !== p && q.species !== 'compy' && cellsApart(q.cell, c) <= BAND.earshotCells))
    const spot = ALL_SITE_CELLS.filter((c) => grid[c] !== 'blocked' && clear(c) && offFirstWay(c, p.species))
      .sort((a, b) => crowded(a) - crowded(b) || Number(grid[b] === 'path') - Number(grid[a] === 'path') || cellsApart(a, p.cell) - cellsApart(b, p.cell) || a - b)[0]
    if (spot !== undefined) packs[i] = { ...p, cell: spot }
  })

  // Round eight (BAND, R113 (c), R117 2026-12-18: the raptor in the tunnel was not alone): a raptor pack
  // woken from the lab's hold beside the leg to every errand no hunter hears, so every horn after the
  // silent lead calls something to the stand, whatever the park bought. Each keeps the truce
  // (R89) until a loud act: passing it on the way, unarmed or not, is the sneaking part (R60).
  {
    const tourCells = new Set(tour.cells)

    const deaf: { relay: LevelRelay; from: SiteCell }[] = []
    let prev: SiteCell = door
    for (const o of tour.order) {
      const r = o.relay ? relayOf.get(o.relay) : undefined
      if (r && r.kind !== 'lead' && !packs.some((p) => p.species !== 'compy' && cellsApart(p.cell, r.cell) <= BAND.earshotCells)) deaf.push({ relay: r, from: prev })
      prev = o.cell
    }
    for (const { relay, from } of deaf) {
      const way = leg(from, relay.cell)
      const [near, far] = BAND.raptorCells
      // Off the tour, in range of the relay, nearest the leg that comes to it (beside the way, not on it).
      const offWay = (c: SiteCell): number => Math.min(...way.map((w) => cellsApart(w, c)))
      const spot = grid
        .flatMap((kind, i) => (kind === 'blocked' ? [] : [i as SiteCell]))
        .filter((c) => !tourCells.has(c) && clear(c) && offFirstWay(c) && cellsApart(c, relay.cell) >= near && cellsApart(c, relay.cell) <= far && !packs.some((p) => cellsApart(p.cell, c) < 1.5))
        .sort((a, b) => offWay(a) - offWay(b) || Math.abs(cellsApart(a, relay.cell) - (near + far) / 2) - Math.abs(cellsApart(b, relay.cell) - (near + far) / 2) || a - b)[0]
      // Under the truce (R89): it looks at you and eats on until a loud act, its errand's horn the first (R115).
      if (spot !== undefined) packs.push({ id: packId(packs.length), cell: spot, species: 'velociraptor', behaviour: 'feeding', strength: clampStrength(PACKS.velociraptor.strength), count: FODDER.packSize, cause: { kind: 'feeding', site: 'lab', view: null }, truce: true })
    }
  }

  // R57, R95(c): the lamps, the walk from each powering relay to its station first.
  const lit = lampsByRelay(grid, relays.map((r) => r.cell), relays.map((r) => {
    const station = [...power].find(([, relay]) => relay.id === r.id)?.[0]
    return station === undefined ? [] : leg(r.cell, station)
  }))
  // R115: a relay whose horn no hunter pack hears holds for the hand's few seconds.
  const quiet = (r: LevelRelay): boolean => r.kind !== 'lead' && !packs.some((p) => p.species !== 'compy' && cellsApart(p.cell, r.cell) <= TRUCE.noise.relay.cells)
  const litRelays: LevelRelay[] = relays.map((r) => {
    const lamps = lit[r.id] ?? []
    const facing = relayFacing(r.box, cellCentreWorld(lamps[0] ?? r.cell, m))
    return { ...r, facing, lamps, ...(quiet(r) ? { quiet: true as const } : {}) }
  })

  // The roll call (r66, R5).
  const rollCall = rollCallLines(ctx, door, scattered, staffing, culled, nameOf, [...power].map(([station, relay]) => ({ station, relay: relay.cell })))

  // R74: the tour takes a station waiting for a relay's power after that relay.
  const order = [...tour.order]
  for (const [station, relay] of power) {
    const at = order.findIndex((o) => o.relay === null && o.cell === station)
    const after = order.findIndex((o) => o.relay !== null && relayOf.get(o.relay)?.id === relay.id)
    if (at < 0 || after < 0 || at > after) continue
    const [moved] = order.splice(at, 1)
    order.splice(after, 0, moved as (typeof order)[number])
  }
  let tourCells = 0
  const walked: SiteCell[] = [door]
  /** Per cell of `walked`, how long it is in sight, in steps: one, and a relay's hold where the tour stops at one. */
  const weight: number[] = [1]
  let from = door
  for (const o of [...order, { cell: strongpoint, relay: null }]) {
    const cells = leg(from, o.cell).slice(1)
    tourCells += cells.reduce((sum, c) => sum + (STEP_COST[grid[c] as Exclude<CellKind, 'blocked'>] ?? 1), 0)
    walked.push(...cells)
    weight.push(...cells.map(() => 1))
    if (o.relay !== null && weight.length > 0) weight[weight.length - 1] = 1 + (o.relay.kind === 'lead' ? leadHoldSteps : holdSteps)
    from = o.cell
  }
  const touredPublic = coveredBy(walked)

  // R89: the crowd's packs after the first spread along the tour, each to the middle of the longest
  // stretch with no life in view, on the walk and clear of the door.
  // A pen has life in view only with its animal in it, at home by its exhibit (R99): a loose animal's pen is empty.
  const homes = animals
    .filter((a) => a.state === 'held')
    .flatMap((a) => cellOfWorld(heldHome({ relays: litRelays, animals, cellWorldMetres: m, door: doors.bunker.outside }, a.pen), m) ?? [])
  // Round seven: and every other compy pack fed with others at one relay (the lab's, an incident's):
  // with the packs at the route's relays (R99) a relay could hold five, and the hold before it none.
  const crowd = packs.filter((p) => p.cause.kind === 'feeding' && p.cause.site === 'crowd').slice(1)
  const piled = packs.filter((p, i) => p.species === 'compy' && p.cause.kind === 'feeding' && p.cause.site !== 'crowd' && packs.findIndex((q) => q.cell === p.cell) !== i)
  // Runs measured in steps, a relay's hold counted as the steps it takes (an empty hold is an empty minute too).
  type Run = { cells: { c: SiteCell; at: number }[]; steps: number }
  /** The tour's longest run of cells with no life in sight (`others`' packs, the held animals at home), and where on it to put a pack. */
  const quietest = (others: readonly LevelPack[], may: (c: SiteCell) => boolean = () => true): { steps: number; spot: SiteCell | undefined } => {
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
      .filter(({ c }) => may(c) && Math.hypot(cellX(c) - cellX(restart), cellY(c) - cellY(restart)) > DOOR.feedingClearCells)
      // On the walk where it can be, else on the ground the tour crosses (an open pen, a meadow).
      .sort((a, b) => Number(grid[b.c] === 'path') - Number(grid[a.c] === 'path') || Math.abs(a.at - middle) - Math.abs(b.at - middle) || a.i - b.i)[0]?.c
    return { steps: best.steps, spot }
  }
  for (const moving of [...crowd, ...piled]) {
    const { steps, spot } = quietest(packs.filter((p) => p !== moving), (c) => offFirstWay(c, moving.species))
    if (steps < PACK_SPAWNS.routeGapCells || spot === undefined) break
    packs[packs.indexOf(moving)] = { ...moving, cell: spot }
  }
  // Round nine (R113 (b), 2026-12-18): a long walk between errands gets something on it, not another
  // errand: a lab raptor pack feeding under the truce (R89: it looks and lets you pass) in the middle of
  // each run of BAND.quietSteps or more with no life in sight, the longest first, at most BAND.quietPacksMax.
  // Out of earshot of every relay: it is something to pass, not one more hunter at a stand (a first-timer
  // held at a relay with one beside it died there thirteen times a night).
  const offStands = (c: SiteCell): boolean => !relays.some((r) => cellsApart(r.cell, c) <= BAND.earshotCells) && offFirstWay(c)
  for (let k = 0; k < BAND.quietPacksMax; k++) {
    const { steps, spot } = quietest(packs, offStands)
    if (steps < BAND.quietSteps || spot === undefined) break
    packs.push({ id: packId(packs.length), cell: spot, species: 'velociraptor', behaviour: 'feeding', strength: clampStrength(PACKS.velociraptor.strength), count: FODDER.packSize, cause: { kind: 'feeding', site: 'lab', view: null }, truce: true })
  }
  // 05 rule 1, held decision 8 on: the door's pair feeds just past the door, beside the night's walk.
  const pair = held.rifleAtDoor ? doorPair(walked.map((c) => cellCentreWorld(c, m)), colliders, grid, restart, m) : null
  if (pair !== null) packs.push({ id: packId(packs.length), cell: pair.cell, at: pair.at, species: 'velociraptor', behaviour: 'feeding', strength: clampStrength(PACKS.velociraptor.strength), count: DOOR.pair.count, cause: { kind: 'feeding', site: 'lab', view: null } })
  // R121 (2026-12-18): ammunition is counted out. The night's whole count is the rounds that would kill
  // every hunter pack it holds (raptors and dilophosaurs: a pack's count times its strength, the rounds an
  // animal takes) times BAND.ammo.perRoundNeeded. It is shared among the lit stations in the tour's order
  // by the errands each one comes before (up to the next lit station): the first rifle's station holds the
  // first load (at least BAND.ammo.firstLoadMin), a station after the last errand or off the tour a
  // rack's least. A rack may hold more than the rifle: you draw what it has room for (enterStation).
  const needed = packs.filter((p) => p.species !== 'compy').reduce((sum, p) => sum + p.count * FODDER.roundsToDrop, 0)
  const total = Math.round(needed * BAND.ammo.perRoundNeeded)
  const litCells = new Set(stations.filter((s) => !s.dark).map((s) => s.cell))
  const firstRack = leadStation ?? firstWay?.station ?? null
  const errandsBefore = new Map<SiteCell, number>()
  let racking: SiteCell | null = null
  for (const o of order) {
    if (o.relay === null && litCells.has(o.cell) && !errandsBefore.has(o.cell)) {
      racking = o.cell
      errandsBefore.set(o.cell, 0)
    } else if (o.relay !== null && o.relay.kind !== 'lead' && racking !== null) errandsBefore.set(racking, (errandsBefore.get(racking) ?? 0) + 1)
  }
  const errandCount = [...errandsBefore.values()].reduce((sum, n) => sum + n, 0)
  const rack = (cell: SiteCell): number => {
    if (!litCells.has(cell)) return 0
    const share = errandCount === 0 ? (cell === firstRack ? total : 0) : (total * (errandsBefore.get(cell) ?? 0)) / errandCount
    const least = cell === firstRack ? BAND.ammo.firstLoadMin : BAND.ammo.rackMin
    return Math.max(least, Math.round(share))
  }
  const racked = stations.map((s) => ({ ...s, rounds: rack(s.cell) }))
  const waypoints: TourWaypoint[] = order.map((o) => (o.relay ? { relay: (relayOf.get(o.relay) as LevelRelay).id } : { station: o.cell }))
  // R90, round eight (BAND, R114): the way out needs every errand, in the tour's order, at most six (the
  // door's lamps). R129 (4) (2026-12-18): "nothing that takes a hold is outside the numbered jobs": the
  // lead relay by the door is job 1 on every board, so the first cross on the board teaches what a job is.
  const doorRelays = waypoints.flatMap((w) => ('relay' in w ? [w.relay] : [])).slice(0, STRONGPOINT.doorRelaysMax)
  const headlinePen = ctx.pens.find((p) => p.id === headline.pen) as PenState
  return {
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
    ...(leadRelay !== undefined && leadStation !== null ? { firstRifle: leadStation } : {}),
    ...(supplied.length === 0 ? {} : { supplied: supplied.map((cell) => ({ kind: 'refuge' as const, cell })) }),
    lab: park.lab,
    headline: { pen: headline.pen, species: headline.species, alpha, strength: headlineSpec.strength },
    animals,
    territories,
    tunnels: site.tunnels,
    relays: litRelays,
    tour: { waypoints, cells: walked },
    packs,
    strikeDistances: [...draws.strikeDistances],
    memberRolls: [...draws.memberRolls],
    stations: racked,
    closedCenters: park.otherCenters.map((corner) => {
      const d = buildingDoor(park, 'bunker', corner)
      return { corner, door: d.inside, step: d.outside }
    }),
    detail: { injured: [...ctx.injured], culled, inRoom: ctx.inRoom, scattered, cuts: cutsOf(culled, ctx.inRoom) },
    rollCall,
    start: { rounds: held.rifleAtDoor ? AMMO.doorRifle.rounds : AMMO.startRounds, flares: AMMO.startFlares },
    held05: held,
    estimate: { minutes: estimateMinutes(tourCells, packCount, relays.length), tourCells, packs: packs.length, relays: relays.length },
    coverage: { publicCells: publicCells.size, touredPublicCells: touredPublic, share: publicCells.size === 0 ? 0 : touredPublic / publicCells.size },
    ending: { containOffered: park.ipo.pastContainLine, headlineGate: gateInside(park, headlinePen).inside },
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
      const len = Math.hypot(b.x - a.x, b.z - a.z)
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

/** The distance from `p` to the segment from `a` to `b`. */
function segmentGap(p: Vec2, a: Vec2, b: Vec2): number {
  const dx = b.x - a.x
  const dz = b.z - a.z
  const len = dx * dx + dz * dz
  const t = len === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / len))
  return Math.hypot(p.x - (a.x + t * dx), p.z - (a.z + t * dz))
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
  const outward = Math.atan2(-dx, -dy) + 0
  return { door: at, outward, pairCell: door.outside, pair: { large: headline, small: biteOf(headline) } }
}

/** R82: what the dome-breaker takes outside: the first prey smaller than it. */
export function biteOf(breaker: SpeciesId): SpeciesId | PackSpecies {
  const length = BITE.lengthMetres[breaker]
  return BITE.prey.find((p) => BITE.lengthMetres[p] < length) ?? 'compy'
}

// ---------------------------------------------------------------- helpers

/**
 * R20: at most `max` relays. Over it, drop the lowest-thrill moment (the later on the walk on a tie)
 * of an exhibit that keeps another, until the set fits or every exhibit is down to one.
 */
export function capRelays<T extends { readonly pen: PenId | null; readonly thrill: number; readonly order: number }>(moments: readonly T[], max: number): T[] {
  const kept = [...moments]
  while (kept.length > max) {
    const spare = kept.filter((c) => kept.some((o) => o !== c && o.pen === c.pen))
    const drop = spare.sort((a, b) => a.thrill - b.thrill || b.order - a.order)[0]
    if (!drop) break
    kept.splice(kept.indexOf(drop), 1)
  }
  return kept
}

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
  staffing: readonly { readonly member: MemberId; readonly station: SiteCell }[],
  culled: readonly MemberId[],
  nameOf: (id: MemberId) => string,
  power: readonly { readonly station: SiteCell; readonly relay: SiteCell }[],
): string[] {
  const lines: string[] = []
  const where = (station: SiteCell): string => `the ${compass(door, station)} station (${cellX(station)}, ${cellY(station)})`
  for (const s of staffing) lines.push(`${nameOf(s.member)}, with you.`)
  // R74: where the station waits for a relay's power, the radio says which relay.
  for (const p of power) lines.push(`No power at ${where(p.station)}: the locker opens when the relay at (${cellX(p.relay)}, ${cellY(p.relay)}) is on.`)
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

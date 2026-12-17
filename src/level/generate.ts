/**
 * Unit `level`. `generateBreachLevel(park, risk, seed)`: the contract between the two halves
 * (rules 61 to 79, R5, R7, R11, R13; section 4 of docs/design/01-mechanics.md). Pure: the same park,
 * risk and seed give the same level, and every random draw (tie rolls, the cull, strike distances,
 * member rolls) is resolved here from `createRng(seed).fork(label)`.
 */
import type { PenFacts } from '../contract/builder.ts'
import type { MemberId, PenId, RelayId, Seed, SiteCell, ViewId } from '../contract/ids.ts'
import type { BreachLevel, Cause, CellKind, LevelAnimal, LevelDraws, LevelPack, LevelRelay, TourWaypoint } from '../contract/level.ts'
import type { PackSpecies, PenState, PublicPark, RiskAct, RiskRecord, SpeciesId } from '../contract/park.ts'
import type { Headline, Ratings } from '../contract/ratings.ts'
import { HEADLINE, FODDER, LARGE } from '../core/data/animals.ts'
import { AMMO, DETAIL_BREACH } from '../core/data/breach.ts'
import { PEN_FACTS } from '../core/data/economy.ts'
import { ESTIMATE, LEVEL, PACK_SPAWNS, STEP_COST } from '../core/data/level.ts'
import { FENCES } from '../core/data/parts.ts'
import { RULES_VERSION } from '../core/data/rules.ts'
import { CELL_WORLD_METRES, SITE } from '../core/data/scale.ts'
import { PACKS, SPECIES } from '../core/data/species.ts'
import { cellX, cellY, packId, relayId, riskActIndex } from '../core/ids.ts'
import { allPenFacts, gapBetween, networkCells, riskScore } from '../core/park/facts.ts'
import { buildingCells, neighbours, penCells, straightCells } from '../core/park/footprint.ts'
import { isBoltHole } from '../core/ratings/funding.ts'
import { ratePark } from '../core/ratings/rate.ts'
import { createRng } from '../core/rng.ts'
import { buildGeometry, buildingDoors, gateInside, isWalkStep, relayCellOf, spawnOf, walkSteps, type Door } from './geometry.ts'

export function generateBreachLevel(park: PublicPark, risk: RiskRecord, seed: Seed): BreachLevel {
  return generateWithDraws(park, risk, seed, {})
}

/** The draws the seed makes for this park: `createRng(seed).fork('ties' | 'cull' | 'strikes' | 'members')`. */
export function drawLevel(park: PublicPark, risk: RiskRecord, seed: Seed): LevelDraws {
  return drawsFor(readPark(park, risk), seed)
}

/** The generator with some draws given (a test's injected draws); the rest come from `drawLevel`. */
export function generateWithDraws(park: PublicPark, risk: RiskRecord, seed: Seed, given: Partial<LevelDraws>): BreachLevel {
  const ctx = readPark(park, risk)
  const drawn = drawsFor(ctx, seed)
  // A given list of tie rolls shorter than the pens that need one is finished from the seed.
  const ties = given.ties ? [...given.ties, ...drawn.ties.slice(given.ties.length)] : drawn.ties
  return build(ctx, seed, { ...drawn, ...given, ties })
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
  readonly companion: MemberId
  readonly others: readonly MemberId[]
}

function readPark(park: PublicPark, risk: RiskRecord): ParkRead {
  const ratings = ratePark(park, risk)
  const headline = ratings.headline
  if (!headline) throw new Error('level: a public park with no headline')
  const injured = park.detail.map((m) => m.id).filter((id) => park.operations.events.some((e) => e.injured === id))
  const present = park.detail.map((m) => m.id).filter((id) => !injured.includes(id))
  const [companion, ...others] = present
  if (companion === undefined) throw new Error('level: the whole detail is injured')
  return {
    park,
    risk,
    ratings,
    headline,
    facts: allPenFacts(park, risk),
    pens: [...park.pens].sort((a, b) => a.id - b.id),
    boltHole: isBoltHole(park),
    injured,
    companion,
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

type Adjacency = readonly (readonly { readonly to: SiteCell; readonly cost: number }[])[]

interface Site {
  readonly grid: readonly CellKind[]
  readonly doors: ReturnType<typeof buildingDoors>
  /** Per cell, from it: the cells one step away and what the step costs, over the whole site. */
  readonly adj: Adjacency
  /**
   * The same over the park's own network only: the walk, service roads, stations, building doors
   * and open keeper tunnels. Section 4's worked numbers (Dana "10 cells from the door", the
   * sprawling park's 12 and 6, the tours of 26 and 33 cells) are all measured along it, so the
   * generator's walking distances use it first and the whole site only for a cell off it.
   */
  readonly netAdj: Adjacency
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
    grid[door.inside] = kind === 'bunker' ? 'bunker' : kind === 'strongpoint' ? 'strongpoint' : 'path'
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

  // Step 4 (r73, R7): a keeper tunnel joins the lab's door to the pen cell nearest the lab, open while the pen is empty.
  const labCells = buildingCells('lab', park.lab)
  const tunnels = park.keeperTunnels.map((t) => {
    const pen = ctx.pens.find((p) => p.id === t.pen)
    const cells = pen ? penCells(pen) : []
    const near = (c: SiteCell): number => Math.min(...labCells.map((l) => straightCells(c, l)))
    const hatch = [...cells].sort((a, b) => near(a) - near(b) || a - b)[0] ?? doors.lab.outside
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
  const network = new Set<SiteCell>([...networkCells(park), ...park.stations])
  for (const d of Object.values(doors)) network.add(d.inside).add(d.outside)
  for (const v of park.views) if (v.kind === 'glass') for (const c of v.cells) network.add(c)
  for (const t of tunnels) if (t.open) network.add(t.labDoor).add(t.hatch)
  const netAdj = adj.map((list, a) => (network.has(a as SiteCell) ? list.filter((e) => network.has(e.to)) : []))
  return { grid, doors, adj, netAdj, tunnels }
}

interface Paths {
  readonly dist: Float64Array
  readonly prev: Int32Array
}

/** Dijkstra over the site's cells. Ties go to the lower cell index, both in the order cells settle and in the step a path takes. */
function pathsFrom(adj: Adjacency, source: SiteCell): Paths {
  const dist = new Float64Array(CELLS).fill(Infinity)
  const prev = new Int32Array(CELLS).fill(-1)
  const done = new Uint8Array(CELLS)
  dist[source] = 0
  for (;;) {
    let u = -1
    for (let i = 0; i < CELLS; i++) if (!done[i] && dist[i] !== Infinity && (u < 0 || (dist[i] as number) < (dist[u] as number))) u = i
    if (u < 0) break
    done[u] = 1
    for (const { to, cost } of adj[u] ?? []) {
      const d = (dist[u] as number) + cost
      if (d < (dist[to] as number) || (d === dist[to] && u < (prev[to] as number))) {
        dist[to] = d
        prev[to] = u
      }
    }
  }
  return { dist, prev }
}

function routeTo(paths: Paths, to: SiteCell): SiteCell[] {
  if (paths.dist[to] === Infinity) return []
  const out: SiteCell[] = []
  for (let c = to as number; c >= 0; c = paths.prev[c] as number) out.push(c as SiteCell)
  return out.reverse()
}

// ---------------------------------------------------------------- the tour (step 9)

interface Candidate {
  /** Position among the walk's moments: the candidate's id while choosing. */
  readonly order: number
  readonly cell: SiteCell
  readonly view: ViewId
  readonly pen: PenId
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

/** Table 3.7's estimate in minutes. */
function estimateMinutes(tourCells: number, packs: number, relays: number): number {
  const e = ESTIMATE
  return e.scale * (e.opening + e.perCell * tourCells + e.perPack * packs + e.perRelay * relays + (e.perStationStop * tourCells) / e.cellsPerStationStop)
}

// ---------------------------------------------------------------- the level

function build(ctx: ParkRead, seed: Seed, draws: LevelDraws): BreachLevel {
  const { park, risk, headline } = ctx
  const names = new Map(park.detail.map((m) => [m.id, m.name]))
  const nameOf = (id: MemberId): string => names.get(id) ?? `member ${id}`

  // Step 2: the animals.
  let tie = 0
  const animals: LevelAnimal[] = ctx.pens.map((pen) => {
    const d = decide(ctx, pen)
    if (d !== 'roll') return d
    const roll = draws.ties[tie++] ?? LEVEL.tieLooseBelow
    const base = { pen: pen.id, species: pen.species, cells: penCells(pen), cause: { kind: 'fence', pen: pen.id } } as const
    return roll < LEVEL.tieLooseBelow ? { ...base, state: 'loose' } : { ...base, state: 'held' }
  })
  const headlineSpec = SPECIES[headline.species].breach
  const alpha = headlineSpec.role.kind === 'fodder'

  // Steps 3 and 4: the grid and the tunnels.
  const site = buildSite(ctx, animals)
  const { grid, doors } = site
  const door = doors.bunker.outside
  const memo = new Map<SiteCell, { readonly net: Paths; readonly all: Paths }>()
  const pathsAt = (c: SiteCell): { readonly net: Paths; readonly all: Paths } => {
    let p = memo.get(c)
    if (!p) {
      p = { net: pathsFrom(site.netAdj, c), all: pathsFrom(site.adj, c) }
      memo.set(c, p)
    }
    return p
  }
  /**
   * Walking from `a` to `b`: the cheapest 4-connected path over every walkable cell at section 4's
   * step costs, open ground included (the referee's reading; the network-first walk this unit
   * first used matched the older worked numbers, which the referee recomputed on the whole site).
   */
  const leg = (a: SiteCell, _b: SiteCell): Paths => pathsAt(a).all
  const walking = (a: SiteCell, b: SiteCell): number => leg(a, b).dist[b] as number

  // Step 5: territories of loose large animals other than the headline (r70).
  const territories = animals
    .filter((a) => a.state === 'loose' && SPECIES[a.species].breach.role.kind === 'large')
    .map((a) => {
      const pen = ctx.pens.find((p) => p.id === a.pen) as PenState
      const own = penCells(pen)
      const cells: SiteCell[] = []
      grid.forEach((kind, i) => {
        if (kind !== 'blocked' && gapBetween([i as SiteCell], own) <= LARGE.territoryCells) cells.push(i as SiteCell)
      })
      return { pen: a.pen, cells }
    })

  // Step 6: the detail (r62 to r65).
  const cullCount = Math.max(
    0,
    Math.min(ctx.others.length, headlineSpec.strength * DETAIL_BREACH.cullPerStrength - (ctx.boltHole ? DETAIL_BREACH.boltHoleSaves : 0)),
  )
  const culledSet = new Set<MemberId>()
  for (const m of [...draws.cull, ...ctx.others]) {
    if (culledSet.size >= cullCount) break
    if (ctx.others.includes(m)) culledSet.add(m)
  }
  const culled = ctx.others.filter((m) => culledSet.has(m))
  const survivors = ctx.others.filter((m) => !culledSet.has(m))
  const stationsByDistance = park.stations
    .filter((s) => walking(door, s) !== Infinity)
    .sort((a, b) => walking(door, b) - walking(door, a) || a - b)
  const scattered: { member: MemberId; station: SiteCell; act: ReturnType<typeof riskActIndex> }[] = []
  risk.acts.slice(0, DETAIL_BREACH.scatteredActs).forEach((act, i) => {
    if (stationsByDistance.length === 0) return
    const taken = (m: MemberId): boolean => scattered.some((s) => s.member === m)
    const member = survivors.includes(act.member) && !taken(act.member) ? act.member : survivors.find((m) => !taken(m))
    if (member === undefined) return
    const station = stationsByDistance[scattered.length % stationsByDistance.length] as SiteCell
    scattered.push({ member, station, act: riskActIndex(i) })
  })
  const withYou = [ctx.companion, ...survivors.filter((m) => !scattered.some((s) => s.member === m))]
  const stations = park.stations.map((cell) => ({ cell, waiting: scattered.filter((s) => s.station === cell).map((s) => s.member) }))

  // Step 7: candidate relays, one per moment; each exhibit's best moment is its `exhibit` relay.
  const views = new Map(park.views.map((v) => [v.id, v]))
  const best = new Map<PenId, number>()
  for (const m of [...ctx.ratings.moments].sort((a, b) => a.order - b.order)) {
    const b = best.get(m.pen)
    const bm = ctx.ratings.moments.find((x) => x.order === b)
    if (!bm || m.thrill > bm.thrill) best.set(m.pen, m.order)
  }
  const strongpoint = doors.strongpoint.inside
  const candidates: Candidate[] = [...ctx.ratings.moments]
    .sort((a, b) => a.order - b.order)
    .flatMap((m) => {
      const view = views.get(m.view)
      if (!view) return []
      const cell = relayCellOf(view)
      const kind: LevelRelay['kind'] = best.get(m.pen) === m.order ? 'exhibit' : 'padding'
      return [{ order: m.order, cell, view: m.view, pen: m.pen, thrill: m.thrill, kind }]
    })
    // Step 10: drop any relay the tour cannot reach.
    .filter((c) => walking(door, c.cell) !== Infinity && walking(c.cell, strongpoint) !== Infinity)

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
  const waitingStations = stations.filter((s) => s.waiting.length > 0).map((s) => s.cell)
  const tourOf = (set: readonly Candidate[]): Tour => {
    const points = [...set.map((c) => ({ cell: c.cell, relay: c as Candidate | null })), ...waitingStations.map((cell) => ({ cell, relay: null }))]
    const cellOf = (j: number): SiteCell => (points[j] as { cell: SiteCell }).cell
    // Among equal orders, the one whose paths cover more public cells, then the one whose waypoint
    // cells read lowest, first difference first.
    let best: { order: number[]; cells: SiteCell[]; covered: number } | null = null
    for (const order of cheapestOrders(
      points.length,
      (j) => walking(door, cellOf(j)),
      (i, j) => walking(cellOf(i), cellOf(j)),
      (j) => walking(cellOf(j), strongpoint),
    )) {
      const cells: SiteCell[] = [door]
      let at = door
      for (const stop of [...order.map(cellOf), strongpoint]) {
        cells.push(...routeTo(leg(at, stop), stop).slice(1))
        at = stop
      }
      const covered = new Set(cells.filter((c) => publicCells.has(c))).size
      const lower = (): boolean => {
        if (!best) return true
        for (let k = 0; k < order.length; k++) if (cellOf(order[k] as number) !== cellOf(best.order[k] as number)) return cellOf(order[k] as number) < cellOf(best.order[k] as number)
        return false
      }
      if (!best || covered > best.covered || (covered === best.covered && lower())) best = { order, cells, covered }
    }
    const chosen = best as { order: number[]; cells: SiteCell[]; covered: number }
    const order = chosen.order.map((j) => points[j] as { cell: SiteCell; relay: Candidate | null })
    // Tour cells are the tour's walking distance (step 9): the legs' summed step costs.
    let distance = 0
    let from = door
    for (const stop of [...order.map((o) => o.cell), strongpoint]) {
      distance += walking(from, stop)
      from = stop
    }
    return { set, order, cells: chosen.cells, distance, minutes: estimateMinutes(distance, packCount, set.length), covered: chosen.covered, thrill: set.reduce((s, c) => s + c.thrill, 0) }
  }

  // Step 10: relay selection (r76, R11).
  const exhibits = candidates.filter((c) => c.kind === 'exhibit')
  const paddings = candidates.filter((c) => c.kind === 'padding')
  const headlineRelay = exhibits.find((c) => c.pen === headline.pen)
  const sets: Candidate[][] = []
  if (tourOf(exhibits).minutes > LEVEL.minutes.max) {
    for (const sub of subsets(exhibits, exhibits.length)) {
      if (sub.length >= Math.min(LEVEL.relays.min, exhibits.length) && (!headlineRelay || sub.includes(headlineRelay))) sets.push(sub)
    }
  } else {
    for (const extra of subsets(paddings, Math.max(0, LEVEL.relays.max - exhibits.length))) {
      sets.push([...exhibits, ...extra].sort((a, b) => a.order - b.order))
    }
  }
  const sized = sets.filter((s) => s.length >= LEVEL.relays.min && s.length <= LEVEL.relays.max)
  const offBand = (t: Tour): number => Math.max(0, LEVEL.minutes.min - t.minutes, t.minutes - LEVEL.minutes.max)
  const better = (a: Tour, b: Tour): boolean => {
    if (offBand(a) !== offBand(b)) return offBand(a) < offBand(b)
    if (a.covered !== b.covered) return a.covered > b.covered
    if (a.thrill !== b.thrill) return a.thrill > b.thrill
    return compareIds(a.set, b.set) < 0
  }
  let chosen: Tour | null = null
  for (const s of sized.length > 0 ? sized : sets) {
    const t = tourOf(s)
    if (!chosen || better(t, chosen)) chosen = t
  }
  const tour = chosen ?? tourOf([])

  // Relays in tour order; a relay's id is its place in that order (`relaysOn` is by id).
  const visited = tour.order.flatMap((o) => (o.relay ? [o.relay] : []))
  const relays: LevelRelay[] = visited.map((c, i) => ({ id: relayId(i), cell: c.cell, view: c.view, pen: c.pen, kind: c.kind }))
  const relayOf = new Map(visited.map((c, i) => [c, relays[i] as LevelRelay]))
  const waypoints: TourWaypoint[] = tour.order.map((o) => (o.relay ? { relay: (relayOf.get(o.relay) as LevelRelay).id } : { station: o.cell }))
  const thrillOf = new Map(visited.map((c, i) => [i, c.thrill]))

  // Step 11: packs (r78, r79).
  const packs: LevelPack[] = []
  const place = (cell: SiteCell, species: PackSpecies, behaviour: LevelPack['behaviour'], strength: number, cause: Cause): void => {
    packs.push({ id: packId(packs.length), cell, species, behaviour, strength: clampStrength(strength), count: FODDER.packSize, cause })
  }
  const nearestRelay = (fromCell: SiteCell): LevelRelay | undefined =>
    [...relays].sort((a, b) => walking(fromCell, a.cell) - walking(fromCell, b.cell) || a.id - b.id)[0]
  const compy = PACKS.compy.strength
  const labRelay = nearestRelay(doors.lab.outside)
  if (labRelay) for (let i = 0; i < PACK_SPAWNS.labPacks; i++) place(labRelay.cell, 'compy', 'feeding', compy, { kind: 'feeding', site: 'lab', view: null })
  const byThrill = [...relays].sort((a, b) => (thrillOf.get(b.id) ?? 0) - (thrillOf.get(a.id) ?? 0) || a.id - b.id)
  for (let i = 0; i < crowdPacks && byThrill.length > 0; i++) {
    const r = byThrill[i % byThrill.length] as LevelRelay
    place(r.cell, 'compy', 'feeding', compy, { kind: 'feeding', site: 'crowd', view: r.view })
  }
  for (const { animal, packs: n } of looseFodder) {
    const species = packSpecies(animal.species)
    const pen = ctx.pens.find((p) => p.id === animal.pen)
    if (!species || !pen) continue
    const own = relays.find((r) => r.pen === animal.pen && r.kind === 'exhibit') ?? nearestRelay(gateInside(park, pen).outside)
    if (!own) continue
    const strength = PACKS[species].strength + (ctx.facts.get(animal.pen)?.hungry ? PEN_FACTS.hungryStrength : 0)
    for (let i = 0; i < n; i++) place(own.cell, species, 'feeding', strength, animal.cause ?? { kind: 'headline' })
  }
  const byDoor = [...relays].sort((a, b) => walking(door, a.cell) - walking(door, b.cell) || a.id - b.id)
  for (let i = 0; i < huntingPacks && byDoor.length > 0; i++) place((byDoor[i % byDoor.length] as LevelRelay).cell, 'compy', 'hunting', compy, { kind: 'scatter' })
  for (const { view } of incidents) {
    const v = views.get(view)
    if (!v) continue
    for (let i = 0; i < PACK_SPAWNS.perIncident; i++) place(relayCellOf(v), 'compy', 'feeding', compy, { kind: 'feeding', site: 'incident', view })
  }

  // The roll call (r66, R5).
  const rollCall = rollCallLines(ctx, door, withYou, scattered, culled, nameOf)

  const tourCells = tour.distance
  const touredPublic = tour.covered
  const headlinePen = ctx.pens.find((p) => p.id === headline.pen) as PenState
  const geometry = buildGeometry(park, grid, CELL_WORLD_METRES)
  return {
    version: 1,
    rulesVersion: RULES_VERSION,
    seed,
    cellWorldMetres: CELL_WORLD_METRES,
    grid,
    door,
    bunker: park.bunker,
    strongpoint,
    lab: park.lab,
    headline: { pen: headline.pen, species: headline.species, alpha, strength: headlineSpec.strength },
    animals,
    territories,
    tunnels: site.tunnels,
    relays,
    tour: { waypoints, cells: tour.cells },
    packs,
    strikeDistances: [...draws.strikeDistances],
    memberRolls: [...draws.memberRolls],
    stations,
    detail: { injured: [...ctx.injured], culled, companion: ctx.companion, withYou, scattered },
    rollCall,
    start: { rounds: AMMO.startRounds, flares: AMMO.startFlares },
    estimate: { minutes: estimateMinutes(tourCells, packCount, relays.length), tourCells, packs: packs.length, relays: relays.length },
    coverage: { publicCells: publicCells.size, touredPublicCells: touredPublic, share: publicCells.size === 0 ? 0 : touredPublic / publicCells.size },
    ending: { containOffered: park.ipo.pastContainLine, headlineGate: gateInside(park, headlinePen).inside },
    geometry,
    spawn: spawnOf(doors.bunker, CELL_WORLD_METRES),
  }
}

// ---------------------------------------------------------------- helpers

/** Every subset of `items` with at most `max` members, smaller first, in item order. */
function subsets<T>(items: readonly T[], max: number): T[][] {
  const out: T[][] = [[]]
  for (const item of items) {
    const grown = out.filter((s) => s.length < max).map((s) => [...s, item])
    out.push(...grown)
  }
  return out.sort((a, b) => a.length - b.length)
}

/** Lower relay ids first: compare the sorted moment orders, element by element. */
function compareIds(a: readonly Candidate[], b: readonly Candidate[]): number {
  const x = a.map((c) => c.order).sort((p, q) => p - q)
  const y = b.map((c) => c.order).sort((p, q) => p - q)
  for (let i = 0; i < Math.min(x.length, y.length); i++) if (x[i] !== y[i]) return (x[i] as number) - (y[i] as number)
  return x.length - y.length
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
    case 'inspect':
      return species ? `the ${species}-pen inspection` : 'the inspection'
    case 'errand':
      return species ? `the ${species} delivery` : 'the delivery'
    case 'testRide':
      return 'the test ride'
  }
}

/** r66, R5: every survivor, where each waits and the act that sent them, then the injured and the dead. */
function rollCallLines(
  ctx: ParkRead,
  door: SiteCell,
  withYou: readonly MemberId[],
  scattered: readonly { readonly member: MemberId; readonly station: SiteCell; readonly act: number }[],
  culled: readonly MemberId[],
  nameOf: (id: MemberId) => string,
): string[] {
  const lines: string[] = []
  for (const m of withYou) lines.push(m === ctx.companion ? `${nameOf(m)}, beside you. Leaving the bunker with you.` : `${nameOf(m)}, with you.`)
  for (const s of scattered) {
    const act = ctx.risk.acts[s.act]
    const why = act ? `, since ${actName(ctx, act)}` : ''
    lines.push(`${nameOf(s.member)}, waiting at the ${compass(door, s.station)} station (${cellX(s.station)}, ${cellY(s.station)})${why}.`)
  }
  for (const m of ctx.injured) lines.push(`${nameOf(m)}, injured in operations. Not on the island.`)
  for (const m of culled) lines.push(`${nameOf(m)}, killed in the bunker.`)
  return lines
}

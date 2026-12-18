// Usage (from the worktree root): node docs/design/round-3/research/parks/dump.ts [out-dir]
// `out-dir` (default: beside this file) takes the six files instead, so a dump at a later commit can sit
// beside the one 05 cites (research/parks-ipo/ is the dump after the cut moved into the IPO's Ice Age).
//
// Writes the night-core design round's six parks as plain JSON beside this file (README.md says what
// every field means): the three reference parks the test page opens (`?park=<name>&attack=1`:
// src/game/app/testDoor.ts calls `nightOf(referencePark(name).park, seed)`) and three parks played
// to the end of a whole six-round game (`playGame(seed, player).park`, the park at the cut, as
// `node tools/night-trace.ts fb:<player>:6:<seed>-<seed>` plays it). Each night is today's
// generator's (`nightOf` -> `cutAt` -> `generateBreachLevel`); the builder's own facts come from
// `cutOf` and `reading`. The only file of the design round that imports from src/.
import { writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { SiteCell } from '../../../../../src/contract/ids.ts'
import type { BreachLevel, CellKind } from '../../../../../src/contract/level.ts'
import type { PublicPark } from '../../../../../src/contract/park.ts'
import { FODDER, LARGE, TRUCE } from '../../../../../src/core/data/animals.ts'
import { AMMO, GROUND, PLAYER } from '../../../../../src/core/data/breach.ts'
import { FB_SPECIES } from '../../../../../src/core/data/frontBack.ts'
import { BAND, STRONGPOINT } from '../../../../../src/core/data/level.ts'
import { FENCES } from '../../../../../src/core/data/parts.ts'
import { CELL_WORLD_METRES, SITE } from '../../../../../src/core/data/scale.ts'
import { PACKS, SPECIES } from '../../../../../src/core/data/species.ts'
import { boardNumberOf, holdSecondsOf, hornsWhenOn } from '../../../../../src/core/breach/power.ts'
import { cutOf, type CutPark } from '../../../../../src/core/frontback/cut.ts'
import { reading } from '../../../../../src/core/frontback/hand.ts'
import { nightOf } from '../../../../../src/core/frontback/night.ts'
import { isLane, isPath, type FbPark } from '../../../../../src/core/frontback/park.ts'
import { playGame } from '../../../../../src/core/frontback/play.ts'
import type { PlayerName } from '../../../../../src/core/frontback/players.ts'
import { seedOf } from '../../../../../src/core/ids.ts'
import { neighbours, penCells } from '../../../../../src/core/park/footprint.ts'
import { REFERENCE_PARKS, REFERENCE_PLAYERS, referencePark, type ReferenceParkName } from '../../../../../src/core/testing/referenceParks.ts'
import type { Supplied } from '../../../../../src/core/testing/cut.ts'
import { buildingDoor, buildingDoors, gateInside } from '../../../../../src/level/geometry.ts'

const OUT = process.argv[2] === undefined ? dirname(fileURLToPath(import.meta.url)) : resolve(process.argv[2])
const MAX_BYTES = 200 * 1024
const M = CELL_WORLD_METRES
const W = SITE.width
const H = SITE.height
const HALF = M / 2

/** The parks: a name, where it comes from, and how it is built. */
interface Spec {
  readonly file: string
  readonly source: { readonly player: PlayerName; readonly seed: number; readonly built: string; readonly line: string }
  readonly park: () => FbPark
}

const reference = (name: ReferenceParkName): Spec => ({
  file: name,
  source: {
    ...REFERENCE_PLAYERS[name],
    built: `referencePark('${name}') then nightOf(park, seed), as the test page's ?park=${name}&attack=1 builds it (src/game/app/testDoor.ts): the park at the live game's cut (CUT_AFTER_ROUND)`,
    line: REFERENCE_PARKS[name],
  },
  park: () => referencePark(name).park,
})

const sixRounds = (player: PlayerName, seed: number): Spec => ({
  file: `six-${player}-${seed}`,
  source: {
    player,
    seed,
    built: `playGame(${seed}, '${player}').park then nightOf(park, seed): the park at the cut of a whole six-round game, as tools/night-trace.ts fb:${player}:6:${seed}-${seed} plays it`,
    line: `The ${player} scripted player's park on seed ${seed} at the end of the game, when the attack came.`,
  },
  park: () => playGame(seed, player).park,
})

const SPECS: readonly Spec[] = [reference('compact'), reference('sprawling'), reference('exposed'), sixRounds('follower', 1), sixRounds('optimiser', 30), sixRounds('careful', 60)]

// ---------------------------------------------------------------- small helpers

const r1 = (n: number): number => Math.round(n * 10) / 10
const col = (c: number): number => c % W
const row = (c: number): number => Math.floor(c / W)
const centre = (c: number): { x: number; z: number } => ({ x: r1((col(c) + 0.5) * M), z: r1((row(c) + 0.5) * M) })
const point = (p: { x: number; z: number }): { x: number; z: number } => ({ x: r1(p.x), z: r1(p.z) })
/** The world rectangle a set of cells covers (they are squares here). */
const rect = (cells: readonly number[]): { x0: number; z0: number; x1: number; z1: number } => ({
  x0: r1(Math.min(...cells.map(col)) * M),
  z0: r1(Math.min(...cells.map(row)) * M),
  x1: r1((Math.max(...cells.map(col)) + 1) * M),
  z1: r1((Math.max(...cells.map(row)) + 1) * M),
})
/** The middle of the edge between two side-by-side cells: a doorway or a gate. */
const between = (a: number, b: number): { x: number; z: number } => {
  const p = centre(a), q = centre(b)
  return { x: r1((p.x + q.x) / 2), z: r1((p.z + q.z) / 2) }
}
const dist = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z)

/** Compact, readable JSON: anything that fits on a line stays on one; arrays of numbers always do, and the map is a row a line. */
function pretty(v: unknown, indent = ''): string {
  const flat = JSON.stringify(v)
  if (v === null || typeof v !== 'object' || flat.length <= 120) return flat
  if (Array.isArray(v) && v.every((x) => x === null || typeof x === 'number')) return flat
  const next = indent + ' '
  if (Array.isArray(v)) return `[\n${v.map((x) => next + pretty(x, next)).join(',\n')}\n${indent}]`
  const entries = Object.entries(v as Record<string, unknown>).filter(([, x]) => x !== undefined)
  return `{\n${entries.map(([k, x]) => `${next}${JSON.stringify(k)}: ${pretty(x, next)}`).join(',\n')}\n${indent}}`
}

// ---------------------------------------------------------------- the walk graph

type EdgeKind = 'path' | 'lane' | 'ground' | 'door' | 'gate' | 'fence' | 'pen' | 'tunnel'
interface Edge { a: number; b: number; kind: EdgeKind; s: number; open?: false }

/**
 * The generator's own walking steps (buildSite's canStep in src/level/generate.ts, 4-connected cell
 * centres) on the night's grid, with three changes this dump makes, each said in README.md: the cells
 * of a building the player built are solid except the night's one entry cell; a step across a held
 * pen's fence is listed, closed (`open: false`), so a design can break the pen; and each step is named
 * by what the builder laid there (guest path, keeper lane, or ground).
 */
function walkGraph(fb: FbPark, cut: CutPark, park: PublicPark, level: BreachLevel) {
  const grid = level.grid.slice() as CellKind[]
  const notes: string[] = []
  // The builder's buildings are solid at night where the night stands nothing (its bunker, strongpoint
  // and stations are one cell of the 2 by 2; the yards and the rest of each footprint are open ground today).
  for (const b of cut.buildings) {
    for (const c of b.cells) {
      if (grid[c] === 'open' || grid[c] === 'forest') grid[c] = 'blocked'
      else if (grid[c] !== 'blocked' && !['bunker', 'strongpoint', 'station', 'path'].includes(grid[c]!)) notes.push(`cell ${c} of ${b.kind} ${b.id} is ${grid[c]} at night`)
    }
  }
  const doors = buildingDoors(park)
  const doorAt = new Map<number, number>()
  for (const kind of ['visitorCenter', 'lab', 'bunker', 'strongpoint'] as const) doorAt.set(doors[kind].inside, doors[kind].outside)
  for (const corner of park.otherCenters) {
    const d = buildingDoor(park, 'bunker', corner)
    doorAt.set(d.inside, d.outside)
  }
  for (const [inside, outside] of doorAt) if (grid[inside] !== 'blocked' && grid[outside] === 'blocked') notes.push(`the night's door from cell ${inside} opens onto cell ${outside}, solid here`)
  const penAt = new Int32Array(W * H).fill(-1)
  const held = new Map<number, { inside: number; outside: number }>()
  const gates = new Map<number, { inside: number; outside: number }>()
  for (const pen of park.pens) {
    for (const c of penCells(pen)) penAt[c] = pen.id
    const g = gateInside(park, pen)
    gates.set(pen.id, g)
    if (level.animals.find((a) => a.pen === pen.id)?.state === 'held') held.set(pen.id, g)
  }
  const speed = level.geometry.groundSpeed
  const seconds = (a: number, b: number): number => r1(HALF / (PLAYER.walk * (speed[a] ?? 1)) + HALF / (PLAYER.walk * (speed[b] ?? 1)))
  const entry = (c: number): boolean => doorAt.has(c) || grid[c] === 'station' || grid[c] === 'bunker' || grid[c] === 'strongpoint'
  const kindOf = (a: number, b: number): { kind: EdgeKind; open: boolean } | null => {
    if (grid[a] === 'blocked' || grid[b] === 'blocked') return null
    if (doorAt.has(a) && doorAt.get(a) !== b) return null
    if (doorAt.has(b) && doorAt.get(b) !== a) return null
    const pa = penAt[a]!, pb = penAt[b]!
    if (pa >= 0 && pa === pb) return { kind: 'pen', open: true }
    if (pa >= 0 || pb >= 0) {
      // Across a fence: the gate, or anywhere on an emptied pen's fence; a held pen's fence elsewhere is shut.
      const pen = pa >= 0 ? pa : pb
      const inner = pa >= 0 ? a : b, outer = pa >= 0 ? b : a
      const g = gates.get(pen)!
      if (g.inside === inner && g.outside === outer) return { kind: 'gate', open: true }
      return { kind: 'fence', open: !held.has(pen) }
    }
    if (entry(a) || entry(b)) return { kind: 'door', open: true }
    const k = (c: number): number => fb.kind[c]!
    // Lit only where both ends are guest path; a step from the path onto the lane is the lane's.
    const way = (c: number): boolean => isPath(k(c)) || isLane(k(c))
    if (isPath(k(a)) && isPath(k(b))) return { kind: 'path', open: true }
    if (way(a) && way(b)) return { kind: 'lane', open: true }
    return { kind: 'ground', open: true }
  }
  const edges: Edge[] = []
  for (let a = 0; a < W * H; a++) {
    for (const b of neighbours(a as SiteCell)) {
      if (b < a) continue
      const k = kindOf(a, b)
      if (k) edges.push({ a, b, kind: k.kind, s: seconds(a, b), ...(k.open ? {} : { open: false as const }) })
    }
  }
  for (const t of level.tunnels) edges.push({ a: t.labDoor, b: t.hatch, kind: 'tunnel', s: r1((t.lengthCells * M) / PLAYER.walk), ...(t.open ? {} : { open: false as const }) })
  const nodes = []
  for (let c = 0; c < W * H; c++) {
    if (grid[c] === 'blocked') continue
    const k = fb.kind[c]!
    const way = isPath(k) && isLane(k) ? 'both' : isPath(k) ? 'path' : isLane(k) ? 'lane' : undefined
    const plot = cut.plots.find((p) => p.cells.includes(c))
    nodes.push({
      id: c,
      ...centre(c),
      ground: fb.terrain[c],
      ...(way ? { way } : {}),
      ...(way && fb.terrain[c] === 'water' ? { bridge: true } : {}),
      speed: speed[c],
      ...(penAt[c]! >= 0 ? { pen: penAt[c] } : {}),
      ...(plot ? { plot: plot.id } : {}),
      ...(grid[c] === 'station' || grid[c] === 'bunker' || grid[c] === 'strongpoint' ? { inside: grid[c] } : {}),
    })
  }
  return { grid, nodes, edges, notes }
}

/** Seconds of walking from every node to the nearest of `from`, over the open edges. */
function walkSeconds(edges: readonly Edge[], from: readonly number[]): Map<number, number> {
  const adj = new Map<number, { to: number; s: number }[]>()
  for (const e of edges) {
    if (e.open === false) continue
    adj.set(e.a, [...(adj.get(e.a) ?? []), { to: e.b, s: e.s }])
    adj.set(e.b, [...(adj.get(e.b) ?? []), { to: e.a, s: e.s }])
  }
  const best = new Map<number, number>(from.map((c) => [c, 0]))
  const queue = [...from]
  while (queue.length) {
    queue.sort((x, y) => best.get(y)! - best.get(x)!)
    const at = queue.pop()!
    for (const { to, s } of adj.get(at) ?? []) {
      const d = best.get(at)! + s
      if (d < (best.get(to) ?? Infinity)) { best.set(to, d); queue.push(to) }
    }
  }
  return best
}

/** Seconds and steps (cells walked) of the fewest-seconds walk from `a` to `b`, or null when none. */
function walkSteps(edges: readonly Edge[], a: number, b: number): { seconds: number; steps: number } | null {
  const toB = walkSeconds(edges, [b])
  if (!toB.has(a)) return null
  let steps = 0
  for (let at = a; at !== b; steps++) {
    const next = edges.filter((e) => e.open !== false && (e.a === at || e.b === at)).map((e) => ({ to: e.a === at ? e.b : e.a, s: e.s })).find((n) => Math.abs(toB.get(n.to)! + n.s - toB.get(at)!) < 1e-6)
    if (!next) return null
    at = next.to
  }
  return { seconds: r1(toB.get(a)!), steps }
}

// ---------------------------------------------------------------- one park

function dump(spec: Spec): { file: string; bytes: number; row: Record<string, unknown> } {
  const fb = spec.park()
  const night = nightOf(fb, seedOf(spec.source.seed))
  const { level, breach, park } = night.act
  const cut = cutOf(fb)
  const read = reading(fb)
  const graph = walkGraph(fb, cut, park, level)
  const supplied: readonly Supplied[] = night.supplied

  // Where each night building came from: one the player built, or one the night supplied.
  const builtAt = (cell: number) => cut.buildings.find((b) => b.cells.includes(cell))
  const cutSupplied = new Set(supplied.flatMap((s) => ('cell' in s ? [s.cell as number] : [])))
  const generatorSupplied = new Set((level.supplied ?? []).map((s) => s.cell as number))
  // The cut and the generator place their stations on cells the old core reads as free, a built
  // building's footprint among them, so they are asked first.
  const origin = (cell: number): { building: number } | 'nightOf' | 'cut' | 'generator' => {
    if (generatorSupplied.has(cell)) return 'generator'
    if (cutSupplied.has(cell)) return 'cut'
    const b = builtAt(cell)
    return b ? { building: b.id } : 'nightOf'
  }
  const notes = [...graph.notes]
  for (const c of [...generatorSupplied, ...cutSupplied]) {
    const b = builtAt(c)
    if (b) notes.push(`the night supplied a station on cell ${c}, inside the ${b.kind} ${b.id} the player built`)
  }
  const solidOnTour = [...new Set(level.tour.cells.filter((c) => graph.grid[c] === 'blocked'))]
  if (solidOnTour.length) notes.push(`today's tour crosses cells ${solidOnTour.join(', ')}, a built footprint this graph holds solid`)

  // Pens: the builder's facts and today's night.
  const hornMetres = TRUCE.noise.relay.cells * M
  const pens = cut.pens.map((p) => {
    const old = park.pens.find((x) => x.id === p.id)!
    const animal = level.animals.find((a) => a.pen === p.id)
    const sp = SPECIES[p.species].breach
    const fbs = FB_SPECIES[p.species]
    const gate = gateInside(park, old)
    const r = read.pens.find((x) => x.pen.id === p.id)!
    const role = sp.role
    const packs = role.kind === 'fodder' ? role.packsWhenLoose : 0
    return {
      id: p.id,
      name: p.name,
      species: p.species,
      rect: rect(p.cells),
      cells: p.cells,
      fence: p.fence,
      turn: p.turn,
      viewingSpot: { node: p.front, ...centre(p.front) },
      keeperGate: { node: p.back, ...between(p.back, p.cells.slice().sort((a, b) => dist(centre(a), centre(p.back)) - dist(centre(b), centre(p.back)))[0]!) },
      nightGate: { inside: gate.inside, outside: gate.outside, ...between(gate.inside, gate.outside) },
      traits: {
        hunter: fbs.tags.includes('hunter'),
        large: fbs.tags.includes('large'),
        tags: fbs.tags,
        side: fbs.side,
        role: role.kind,
        ...('attack' in role ? { attack: role.attack } : {}),
        animalsWhenOut: packs > 0 ? packs * FODDER.packSize : 1,
        packsWhenOut: packs,
        strength: sp.strength,
        getsOutOnTie: sp.getsOutOnTie,
        speed: sp.speedWorld,
        keeperReach: fbs.reach,
      },
      builder: { stars: p.stars, seen: p.seen, kept: p.kept, unspoilt: r.unspoilt, hungry: p.hungry, keeperSteps: r.keeperSteps, scenes: p.scenes, guests: p.guests, brokenBefore: p.broken },
      night: {
        state: animal?.state ?? 'none',
        cause: animal?.cause.kind ?? null,
        fenceStrength: FENCES[old.tier].ties,
        ...(level.territories.some((t) => t.pen === p.id) ? { territoryCells: LARGE.territoryCells } : {}),
      },
    }
  })

  // Buildings the player built, each with what it is at night.
  const doors = buildingDoors(park)
  const stationAt = new Map(level.stations.map((s) => [s.cell as number, s]))
  const buildings = cut.buildings.map((b) => {
    const toward = b.cells.slice().sort((x, y) => dist(centre(x), centre(b.door)) - dist(centre(y), centre(b.door)))[0]!
    const k = fb.kind[b.door] ?? 0
    // What the night stands for it: one cell of its footprint (night.ts's doorSide), or nothing.
    const closed = (level.closedCenters ?? []).find((cc) => b.cells.includes(cc.door))
    const own = b.cells.find((c) => stationAt.has(c) && typeof origin(c) === 'object')
    const [as, inNight] =
      b.kind === 'visitorCenter' ? ['shut', undefined]
        : b.kind === 'lab' ? ['lab', doors.lab.inside]
        : b.kind === 'control' && b.cells.includes(level.bunker) ? ['bunker', level.bunker]
        : b.kind === 'control' && closed ? ['closedCenter', closed.door]
        : b.kind === 'shelter' && b.cells.includes(level.strongpoint) ? ['strongpoint', level.strongpoint]
        : b.kind === 'station' && own !== undefined ? ['station', own]
        : ['not carried', undefined]
    return {
      id: b.id,
      kind: b.kind,
      rect: rect(b.cells),
      cells: b.cells,
      door: { node: b.door, ...between(b.door, toward) },
      doorOn: isPath(k) && isLane(k) ? 'both' : isPath(k) ? 'path' : isLane(k) ? 'lane' : 'ground',
      armoury: b.armoury,
      weapons: b.weapons,
      occupied: b.occupied,
      fallen: b.fallen,
      night: { as, ...(inNight === undefined ? {} : { node: inNight }) },
    }
  })

  // Every refuge the night has, built or supplied.
  const stations = level.stations.map((s) => {
    const o = origin(s.cell)
    const b = typeof o === 'object' ? cut.buildings.find((x) => x.id === o.building) : undefined
    return {
      node: s.cell,
      ...centre(s.cell),
      origin: o,
      armoury: b?.armoury ?? false,
      dark: s.dark,
      ...(s.poweredBy === undefined ? {} : { poweredBy: s.poweredBy }),
      rounds: s.rounds,
      waiting: s.waiting.length,
      firstRifle: level.firstRifle === s.cell,
    }
  })

  // Animals where they stand at the cut, by pack; then those alone.
  const actorsOf = (pack: number) => breach.actors.filter((a) => a.pack === pack)
  const packs = level.packs.map((p) => {
    const members = actorsOf(p.id)
    const at = members.length ? { x: members.reduce((s, a) => s + a.at.x, 0) / members.length, z: members.reduce((s, a) => s + a.at.z, 0) / members.length } : centre(p.cell)
    return {
      id: p.id,
      species: p.species,
      hunter: p.species !== 'compy',
      count: p.count,
      behaviour: p.behaviour,
      strength: p.strength,
      ...(p.truce ? { truce: true } : {}),
      cause: p.cause.kind === 'feeding' ? `feeding:${p.cause.site}` : p.cause.kind,
      ...('pen' in p.cause ? { pen: p.cause.pen } : {}),
      node: p.cell,
      at: point(at),
      members: members.map((a) => point(a.at)),
      speed: PACKS[p.species].speedWorld,
    }
  })
  const alone = breach.actors.filter((a) => a.pack === null).map((a) => ({ species: a.kind, pen: a.pen, state: level.animals.find((x) => x.pen === a.pen)?.state ?? null, mode: a.mode, at: point(a.at) }))

  // Relays and what each wakes.
  const relays = level.relays.map((r) => {
    const near = level.packs.filter((p) => actorsOf(p.id).some((a) => dist(a.at, r.box) <= hornMetres) || dist(centre(p.cell), r.box) <= hornMetres)
    return {
      id: r.id,
      kind: r.kind,
      node: r.cell,
      box: point(r.box),
      pen: r.pen,
      holdSeconds: holdSecondsOf(r),
      horn: hornsWhenOn(r),
      ...(r.quiet ? { quiet: true } : {}),
      board: boardNumberOf(level, r.id),
      wakes: {
        stations: level.stations.filter((s) => s.poweredBy === r.id).map((s) => s.cell),
        lamps: r.lamps,
        packsInHorn: hornsWhenOn(r) ? near.map((p) => p.id) : [],
      },
    }
  })

  // The band, as the generator left it, and 04 section 7's danger inputs as this dump reads them.
  const tourMetres = (level.tour.cells.length - 1) * M
  const start = level.door as number
  const wayOut = level.strongpoint as number
  const direct = walkSteps(graph.edges, start, wayOut)
  const refugeCells = [...level.stations.map((s) => s.cell as number), ...(level.closedCenters ?? []).map((c) => c.door as number), ...level.tunnels.filter((t) => t.open).flatMap((t) => [t.labDoor as number, t.hatch as number])]
  const fromRefuge = walkSeconds(graph.edges, refugeCells)
  const tourSteps = level.tour.cells.slice(1).map((c, i) => [level.tour.cells[i] as number, c as number] as const).filter(([a, b]) => a !== b)
  const edgeKind = (a: number, b: number): EdgeKind | 'none' => graph.edges.find((e) => (e.a === a && e.b === b) || (e.a === b && e.b === a))?.kind ?? 'none'
  const stepKinds = tourSteps.map(([a, b]) => edgeKind(a, b))
  const share = (k: EdgeKind): number => Math.round((100 * stepKinds.filter((x) => x === k).length) / Math.max(1, stepKinds.length)) / 100
  const armouries = stations.filter((s) => s.armoury).map((s) => s.node)
  const toArmoury = armouries.length ? walkSeconds(graph.edges, armouries).get(start) : undefined
  const hunterPacks = packs.filter((p) => p.hunter)

  const builtStations = cut.buildings.filter((b) => b.kind === 'station')
  const scenes = [...new Set(cut.pens.flatMap((p) => p.scenes))].map((tag) => ({ tag, pens: cut.pens.filter((p) => p.scenes.includes(tag)).map((p) => p.id) }))

  const out = {
    schema: 'dinopark-night-park/1',
    name: spec.file,
    source: { ...spec.source, rulesVersion: level.rulesVersion, mapSeed: fb.mapSeed, round: fb.round, day: fb.day },
    frame: { units: 'metres', origin: 'the north-west corner of the site', x: 'east', z: 'south', cellMetres: M, cols: W, rows: H, node: 'a node id is a cell: col = id % 30, row = floor(id / 30); its x, z is the cell centre' },
    site: { widthM: W * M, depthM: H * M, builtExtent: rect([...cut.path, ...cut.lane, ...cut.pens.flatMap((p) => p.cells), ...cut.buildings.flatMap((b) => b.cells)]) },
    places: {
      start: start,
      controlRoom: level.bunker,
      wayOut,
      wayOutStep: level.strongpointStep,
      firstRifle: level.firstRifle ?? null,
      labDoor: doors.lab.outside,
      visitorCenterDoor: cut.visitorCenterDoor,
    },
    map: Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => mapChar(y * W + x, fb, level, graph.grid, cut, doors.lab.inside, (c) => typeof origin(c) === 'object')).join('')),
    today: {
      note: "today's night's numbers (src/core/data), for reading this park as the night is built; a design may change any of them",
      walkMps: PLAYER.walk,
      sprintMps: PLAYER.sprint,
      groundSpeed: GROUND,
      useReachM: PLAYER.useRangeMetres,
      hornCarryM: hornMetres,
      shotCarryM: TRUCE.noise.shot.cells * M,
      stationRackRounds: AMMO.stationRounds,
    },
    graph: { nodes: graph.nodes, edges: graph.edges },
    pens,
    buildings,
    night: {
      controlRoom: { node: level.bunker, door: { inside: doors.bunker.inside, outside: doors.bunker.outside, ...between(doors.bunker.inside, doors.bunker.outside) }, origin: origin(level.bunker), spawn: { ...point(level.spawn.at), yaw: r1(level.spawn.yaw * 1000) / 1000 } },
      wayOut: { node: level.strongpoint, door: { inside: doors.strongpoint.inside, outside: doors.strongpoint.outside, ...between(doors.strongpoint.inside, doors.strongpoint.outside) }, origin: origin(level.strongpoint), needsRelays: level.doorRelays ?? [] },
      lab: { door: { inside: doors.lab.inside, outside: doors.lab.outside, ...between(doors.lab.inside, doors.lab.outside) } },
      closedCenters: (level.closedCenters ?? []).map((c) => ({ node: c.door, step: c.step, origin: origin(c.door) })),
      stations,
      relays,
      packs,
      alone,
      headline: { ...level.headline, at: point(breach.headline.at), phase: breach.headline.phase, strikeAfterCells: level.strikeDistances },
      detail: { inRoom: level.detail.inRoom !== null, culled: level.detail.culled.length, waitingAtStations: level.stations.reduce((s, x) => s + x.waiting.length, 0) },
      start: level.start,
      suppliedByCut: supplied,
    },
    band: {
      walkMetresBand: BAND.walkMetres,
      pull: BAND.pull,
      tourMetres,
      inBand: tourMetres >= BAND.walkMetres[0] && tourMetres <= BAND.walkMetres[1],
      tour: { waypoints: level.tour.waypoints, cells: level.tour.cells },
      errands: (level.doorRelays ?? []).length,
      errandsMax: STRONGPOINT.doorRelaysMax,
      relays: level.relays.length,
      estimateMinutes: r1(level.estimate.minutes),
      coverage: Math.round(level.coverage.share * 100) / 100,
      danger: null,
      dangerInputs: {
        hunterPacks: hunterPacks.length,
        hunterAnimals: hunterPacks.reduce((s, p) => s + p.count, 0),
        hunterPacksInSomeHorn: new Set(relays.flatMap((r) => r.wakes.packsInHorn).filter((id) => packs[id]?.hunter)).size,
        largeLoose: pens.filter((p) => p.night.state === 'loose' && p.traits.role === 'large').length,
        relaysAtHunterPens: relays.filter((r) => r.pen !== null && pens.find((p) => p.id === r.pen)?.traits.hunter).length,
        worstTourSecondsFromRefuge: r1(Math.max(...level.tour.cells.flatMap((c) => fromRefuge.get(c) ?? []))),
        startSecondsToArmoury: toArmoury === undefined ? null : r1(toArmoury),
        tourShare: { path: share('path'), lane: share('lane'), ground: r1(100 * (share('ground') + share('pen') + share('fence') + share('gate'))) / 100, door: share('door') },
      },
      directWalk: direct === null ? null : { metres: direct.steps * M, seconds: direct.seconds },
    },
    builderFacts: {
      guests: cut.guests,
      demand: cut.demand,
      cashM: r1(cut.cashM),
      actBreaches: read.breaches,
      scenes,
      hidden: {
        stations: builtStations.filter((b) => !isPath(fb.kind[b.door] ?? 0)).map((b) => b.id),
        armouries: builtStations.filter((b) => b.armoury && !isPath(fb.kind[b.door] ?? 0)).map((b) => b.id),
      },
      yards: cut.buildings.filter((b) => b.kind === 'yard').map((b) => b.id),
      plots: cut.plots.map((p) => ({ id: p.id, part: p.part, rect: rect(p.cells) })),
      attack: cut.attack,
      breakouts: cut.breakouts.length,
    },
    notes,
  }
  const text = `${pretty(out)}\n`
  const file = join(OUT, `${spec.file}.json`)
  writeFileSync(file, text)
  const bytes = Buffer.byteLength(text)
  if (bytes > MAX_BYTES) throw new Error(`${spec.file}.json is ${bytes} bytes, over ${MAX_BYTES}`)
  return {
    file,
    bytes,
    row: {
      park: spec.file,
      extent: `${out.site.builtExtent.x1 - out.site.builtExtent.x0}x${out.site.builtExtent.z1 - out.site.builtExtent.z0}`,
      pens: pens.length,
      hunterPens: pens.filter((p) => p.traits.hunter).length,
      out: pens.filter((p) => p.night.state !== 'held').length,
      hunterPacks: hunterPacks.length,
      stations: `${builtStations.length}/${stations.length}`,
      armouries: builtStations.filter((b) => b.armoury).length,
      relays: relays.length,
      tourM: tourMetres,
      directM: direct === null ? null : direct.steps * M,
      errands: (level.doorRelays ?? []).length,
      nodes: graph.nodes.length,
      edges: graph.edges.length,
      notes: notes.length,
    },
  }
}

/**
 * One character a cell (README.md has the legend): what stands there at the night's start, the most
 * telling thing first.
 */
function mapChar(c: number, fb: FbPark, level: BreachLevel, grid: readonly CellKind[], cut: CutPark, labEntry: number, built: (c: number) => boolean): string {
  const relay = level.relays.find((r) => r.cell === c)
  if (relay) return relay.id < 10 ? String(relay.id) : '*'
  if (c === level.bunker) return 'C'
  if (c === labEntry) return 'L'
  if (c === level.strongpoint) return 'X'
  const station = level.stations.find((s) => s.cell === c)
  if (station) return built(c) ? 'S' : 's'
  if (grid[c] === 'blocked') return fb.terrain[c] === 'water' && !cut.buildings.some((b) => b.cells.includes(c)) ? '~' : '#'
  const pen = level.animals.find((a) => a.cells.includes(c as SiteCell))
  if (pen) return pen.state === 'held' ? 'H' : 'o'
  const k = fb.kind[c]!
  if (isPath(k) && isLane(k)) return '+'
  if (isPath(k)) return '='
  if (isLane(k)) return '-'
  if (cut.plots.some((p) => p.cells.includes(c))) return 'p'
  return fb.terrain[c] === 'forest' ? 'f' : fb.terrain[c] === 'ridge' ? '^' : '.'
}

const rows = SPECS.map((s) => {
  const started = performance.now()
  const d = dump(s)
  console.log(`${s.file}.json: ${(d.bytes / 1024).toFixed(0)} KB in ${(performance.now() - started).toFixed(0)} ms`)
  return d.row
})
console.table(rows)

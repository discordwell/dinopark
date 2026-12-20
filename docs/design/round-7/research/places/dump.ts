/**
 * Round 7 research (night.md beside this folder): the six test places as plain data for the zone designers.
 * Its output is the json files in this folder: compact.json, sprawling.json, exposed.json (the test door's parks,
 * tools/test-door/parks.ts) and thin.json, rich.json, fenced.json (the reference islands, src/core/testing/islands.ts),
 * each cut to its night as tools/night-lead.ts doorNight cuts it, at night seeds 1 to 5 (fewer if the run passes
 * BUDGET_MS). Nothing here changes a rule; it only reads src/.
 *
 * Run once, one process: cd /home/user/trees/zones && node docs/design/round-7/research/places/dump.ts
 *
 * Distances are walked on the night's own nav grid (levelNav, 1 m cells, 8 ways) by src/core/breach/way.ts fieldTo
 * with offWalkCost 1: its cost is firm-equivalent metres (metres on meadow cost 1/0.7, in forest 1/0.5; GROUND in
 * src/core/data/breach.ts), so walking seconds are that cost over PLAYER.walk. `metres` is the length of that fastest
 * way, followed down the field. Sprint seconds are a model that no run measured: the 6 s sprint bank (PLAYER.sprintSeconds) at
 * PLAYER.sprint, then sprinting and walking in turn, which is all the bank allows (stride in src/core/breach/player.ts
 * refills it only while not sprinting), (6 + 3) / 2 = 4.5 m/s firm.
 */
import { writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { BreachAct, BuildAct } from '../../../../../src/contract/game.ts'
import type { Seed, SiteCell } from '../../../../../src/contract/ids.ts'
import type { BreachLevel } from '../../../../../src/contract/level.ts'
import type { PackSpecies, SpeciesId } from '../../../../../src/contract/park.ts'
import { fieldTo } from '../../../../../src/core/breach/way.ts'
import { PLAYER } from '../../../../../src/core/data/breach.ts'
import { ISLAND_MAP } from '../../../../../src/core/data/island.ts'
import { CELL_WORLD_METRES, SITE } from '../../../../../src/core/data/scale.ts'
import { PACKS, SPECIES } from '../../../../../src/core/data/species.ts'
import { parkStateOf } from '../../../../../src/core/frontback/night.ts'
import type { Vec2 } from '../../../../../src/core/geom/vec2.ts'
import { cellCentreWorld, cellX, cellY } from '../../../../../src/core/ids.ts'
import { islandNight, type IslandNight } from '../../../../../src/core/island/night.ts'
import { ratingOf } from '../../../../../src/core/island/rating.ts'
import type { Island } from '../../../../../src/core/island/state.ts'
import { isOurs } from '../../../../../src/core/island/zones.ts'
import { newRisk } from '../../../../../src/core/park/newPark.ts'
import { networkCells } from '../../../../../src/core/park/facts.ts'
import { cutAt } from '../../../../../src/core/testing/cut.ts'
import { REFERENCE_ISLAND_PLAYERS, REFERENCE_ISLANDS, referenceIsland, type ReferenceIslandName } from '../../../../../src/core/testing/islands.ts'
import { REFERENCE_PARKS, REFERENCE_PLAYERS, referencePark, type ReferenceParkName } from '../../../../../src/core/testing/referenceParks.ts'
import { generateBreachLevel } from '../../../../../src/level/generate.ts'
import { gateInside, levelNav } from '../../../../../src/level/geometry.ts'

const HERE = dirname(fileURLToPath(import.meta.url))
const PARKS: readonly ReferenceParkName[] = ['compact', 'sprawling', 'exposed']
const ISLANDS: readonly ReferenceIslandName[] = ['thin', 'rich', 'fenced']
const SEEDS = [1, 2, 3, 4, 5]
/** Stop taking further night seeds once the run has spent this long (seed 1 is always taken for every place). */
const BUDGET_MS = 60_000
const BANK_M = PLAYER.sprint * PLAYER.sprintSeconds
const SPRINT_STEADY = (PLAYER.sprint + PLAYER.walk) / 2

const r1 = (v: number): number => Math.round(v * 10) / 10
const at = (p: Vec2): { x: number; z: number } => ({ x: r1(p.x), z: r1(p.z) })
const centre = (c: SiteCell): Vec2 => cellCentreWorld(c, CELL_WORLD_METRES)
const cellAt = (c: SiteCell): { cell: number; col: number; row: number; x: number; z: number } => ({ cell: c, col: cellX(c), row: cellY(c), ...at(centre(c)) })

/** The fastest way from `from` to the field's goal: firm-equivalent metres, metres walked, walking and sprinting seconds. */
function way(level: BreachLevel, field: Float32Array, from: Vec2): { firmM: number; metres: number; walkS: number; sprintS: number } | null {
  const nav = levelNav(level)
  const { cols, rows, cellSize } = nav
  const i0 = Math.floor((from.x - nav.origin.x) / cellSize)
  const j0 = Math.floor((from.z - nav.origin.z) / cellSize)
  if (i0 < 0 || j0 < 0 || i0 >= cols || j0 >= rows) return null
  // As costFrom: standing in a blocked nav cell, take the best one within 2.
  let k = j0 * cols + i0
  if (!Number.isFinite(field[k] as number)) {
    let best = -1
    for (let j = Math.max(0, j0 - 2); j <= Math.min(rows - 1, j0 + 2); j++) for (let i = Math.max(0, i0 - 2); i <= Math.min(cols - 1, i0 + 2); i++) {
      const m = j * cols + i
      if (Number.isFinite(field[m] as number) && (best < 0 || (field[m] as number) < (field[best] as number))) best = m
    }
    if (best < 0) return null
    k = best
  }
  const firmM = field[k] as number
  let metres = 0
  for (let guard = 0; guard < cols * rows && (field[k] as number) > 0; guard++) {
    const i = k % cols
    const j = (k - i) / cols
    let next = -1
    let step = 0
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (di === 0 && dj === 0) continue
      const ni = i + di
      const nj = j + dj
      if (ni < 0 || nj < 0 || ni >= cols || nj >= rows) continue
      const m = nj * cols + ni
      if ((field[m] as number) < (field[next < 0 ? k : next] as number)) { next = m; step = di !== 0 && dj !== 0 ? Math.SQRT2 : 1 }
    }
    if (next < 0) break
    metres += step * cellSize
    k = next
  }
  const sprintS = firmM <= BANK_M ? firmM / PLAYER.sprint : PLAYER.sprintSeconds + (firmM - BANK_M) / SPRINT_STEADY
  return { firmM: Math.round(firmM), metres: Math.round(metres), walkS: Math.round(firmM / PLAYER.walk), sprintS: Math.round(sprintS) }
}

const roleOf = (kind: SpeciesId | PackSpecies): string => (kind in SPECIES ? (() => {
  const role = SPECIES[kind as SpeciesId].breach.role
  return role.kind === 'large' ? `large, ${role.attack}` : role.kind
})() : `pack (${PACKS[kind as PackSpecies].name})`)

interface Timing { cutMs: number; generateMs: number; fieldsMs: number }

function nightOf(act: BreachAct, island: { island: Island; night: IslandNight } | null, buildMs: number): Record<string, unknown> {
  const level = act.level
  const park = act.park
  const t0 = performance.now()
  generateBreachLevel(act.park, act.risk, act.seed)
  const generateMs = performance.now() - t0
  const t1 = performance.now()
  const door = centre(level.door)
  const outAt = level.plane ? level.plane.at : centre(level.strongpointStep)
  const toDoor = fieldTo(level, door, 1)
  const toOut = fieldTo(level, outAt, 1)
  const toShelter = level.plane ? fieldTo(level, centre(level.strongpointStep), 1) : toOut
  const both = (p: Vec2): Record<string, unknown> => ({
    fromTunnelMouth: way(level, toDoor, p),
    toWayOut: way(level, toOut, p),
    straightFromTunnelMouthM: Math.round(Math.hypot(p.x - door.x, p.z - door.z)),
  })

  // Pens: every pen of the park, with its animal's night state.
  const actors = act.breach.actors
  const pens = park.pens.map((pen) => {
    const animal = level.animals.find((a) => a.pen === pen.id)
    const cells = animal?.cells ?? []
    const xs = cells.map(cellX)
    const ys = cells.map(cellY)
    const gate = gateInside(park, pen)
    // A pack the headline let out carries the cause `headline` in place of its pen.
    const packs = level.packs.filter((p) => ('pen' in p.cause && p.cause.pen === pen.id) || (p.cause.kind === 'headline' && level.headline.pen === pen.id))
    const own = actors.filter((a) => a.pen === pen.id && a.mode !== 'dead')
    const big = level.bigOne?.pen === pen.id
    const night = animal?.night ?? (animal === undefined ? 'none' : animal.state === 'held' ? 'held' : 'out')
    const tunnel = level.tunnels.find((t) => t.pen === pen.id)
    const gateAt = centre(gate.outside)
    return {
      id: pen.id,
      species: pen.species,
      role: roleOf(pen.species),
      fence: pen.tier,
      state: animal?.state ?? 'none',
      night: night === 'held' ? 'in' : night === 'den' ? 'dead' : night,
      // Heads awake at the night's start: its own actors loose, the packs it let out, and the big one (no actor of its own).
      headsAwake: animal?.state === 'held' ? 0 : own.length + packs.reduce((s, p) => s + p.count, 0) + (big && own.length === 0 && packs.length === 0 ? 1 : 0),
      headsHeld: animal?.state === 'held' ? Math.max(1, own.length) : 0,
      // An island's pen: the heads its island pen holds by day (IslandNight.placed), which the night may not all carry.
      ...(island ? { headsOnIsland: island.night.placed.find((x) => x.id === pen.id)?.heads ?? null, zone: island.night.placed.find((x) => x.id === pen.id)?.zone ?? null } : {}),
      packsFromIt: packs.map((p) => p.id),
      bigOne: level.bigOne?.pen === pen.id,
      headline: level.headline.pen === pen.id,
      cells: cells.length,
      areaM2: cells.length * CELL_WORLD_METRES * CELL_WORLD_METRES,
      sideM: cells.length === 0 ? null : { w: (Math.max(...xs) - Math.min(...xs) + 1) * CELL_WORLD_METRES, h: (Math.max(...ys) - Math.min(...ys) + 1) * CELL_WORLD_METRES },
      gate: { inside: cellAt(gate.inside), outside: cellAt(gate.outside), shut: animal?.state === 'held' },
      keeperTunnel: tunnel ? { lengthCells: tunnel.lengthCells, lengthM: tunnel.lengthCells * CELL_WORLD_METRES, open: tunnel.open, hatch: cellAt(tunnel.hatch) } : null,
      territoryCells: level.territories.find((t) => t.pen === pen.id)?.cells.length ?? 0,
      patrol: animal?.patrol ? { stops: animal.patrol.length } : null,
      ...both(gateAt),
    }
  })

  const grounds = (park.grounds ?? []).map((g) => ({
    id: g.id,
    name: g.name,
    head: g.head,
    hunter: g.hunter,
    species: g.species ?? (g.hunter ? 'velociraptor' : null),
    out: g.out,
    cells: g.cells.length,
    areaM2: g.cells.length * CELL_WORLD_METRES * CELL_WORLD_METRES,
    packsFromIt: level.packs.filter((p) => p.cause.kind === 'ground' && p.cause.ground === g.id).map((p) => ({ id: p.id, count: p.count })),
    front: cellAt(g.front),
    back: g.back === null ? null : cellAt(g.back),
    ...both(centre(g.front)),
  }))

  const stations = level.stations.map((s) => ({
    ...cellAt(s.cell),
    dark: s.dark,
    supplied: (level.supplied ?? []).some((x) => x.cell === s.cell),
    rounds: s.rounds,
    woundRounds: s.woundRounds ?? s.rounds,
    poweredBy: s.poweredBy ?? null,
    waiting: s.waiting.length,
    ...both(centre(s.cell)),
  }))

  const doorRelays = new Set(level.doorRelays ?? level.relays.map((r) => r.id))
  const relays = level.relays.map((r, i) => ({ order: i, id: r.id, kind: r.kind, pen: r.pen, onTheBoard: doorRelays.has(r.id), box: at(r.box), ...both(r.box) }))
  const board = level.relays.filter((r) => doorRelays.has(r.id))
  const need = Math.max(0, board.length - 2)
  // The walk as the generator orders it: the tunnel mouth, each job of the board in the tour's order, then the way out.
  const chain = (stops: readonly Vec2[]): { metres: number; walkS: number; sprintS: number; firmM: number } => {
    let metres = 0
    let walkS = 0
    let sprintS = 0
    let firmM = 0
    for (let i = 1; i < stops.length; i++) {
      const w = way(level, fieldTo(level, stops[i]!, 1), stops[i - 1]!)
      if (!w) continue
      metres += w.metres
      walkS += w.walkS
      sprintS += w.sprintS
      firmM += w.firmM
    }
    return { metres, walkS, sprintS, firmM }
  }
  const routeAll = chain([door, ...board.map((r) => r.box), outAt])
  const routeK = chain([door, ...board.slice(0, need).map((r) => r.box), outAt])

  const packs = level.packs.map((p) => ({
    id: p.id,
    species: p.species,
    count: p.count,
    behaviour: p.behaviour,
    strength: p.strength,
    truce: p.truce === true,
    den: p.den ?? null,
    cause: p.cause.kind,
    causePen: 'pen' in p.cause ? p.cause.pen : null,
    causeGround: p.cause.kind === 'ground' ? p.cause.ground : null,
    plane: level.plane?.overrun.includes(p.id) ?? false,
    start: p.at ? at(p.at) : at(centre(p.cell)),
    cell: p.cell,
    fromTunnelMouth: way(level, toDoor, p.at ?? centre(p.cell)),
  }))

  const awake: Record<string, { heads: number; packs: number }> = {}
  for (const a of actors) {
    if (a.mode === 'dead') continue
    const held = a.pen !== null && level.animals.find((x) => x.pen === a.pen)?.state === 'held'
    if (held) continue
    const k = String(a.kind)
    awake[k] ??= { heads: 0, packs: 0 }
    awake[k].heads += 1
  }
  for (const p of level.packs) {
    awake[p.species] ??= { heads: 0, packs: 0 }
    awake[p.species].packs += 1
  }
  const large = level.animals.filter((a) => a.state !== 'held' && a.night !== 'den' && SPECIES[a.species].breach.role.kind !== 'fodder').map((a) => ({
    pen: a.pen, species: a.species, state: a.state, role: roleOf(a.species), patrolStops: a.patrol?.length ?? 0,
    start: (() => {
      const x = actors.find((y) => y.pen === a.pen && y.mode !== 'dead')
      return x ? at(x.at) : level.bigOne?.pen === a.pen ? at(act.breach.headline.at) : null
    })(),
  }))
  const heldAnimals = level.animals.filter((a) => a.state === 'held').map((a) => ({ pen: a.pen, species: a.species }))

  const grid: Record<string, number> = {}
  for (const k of level.grid) grid[k] = (grid[k] ?? 0) + 1
  const nav = levelNav(level)
  let open = 0
  for (let k = 0; k < nav.blocked.length; k++) if (!nav.blocked[k]) open += 1
  const net = networkCells(park)
  const fieldsMs = performance.now() - t1

  const timing: Timing = { cutMs: Math.round(buildMs), generateMs: Math.round(generateMs), fieldsMs: Math.round(fieldsMs) }
  return {
    nightSeed: act.seed,
    timing,
    size: {
      cells: { w: SITE.width, h: SITE.height }, metres: { w: SITE.width * CELL_WORLD_METRES, h: SITE.height * CELL_WORLD_METRES },
      nav: { cols: nav.cols, rows: nav.rows, cellM: nav.cellSize, walkableM2: open * nav.cellSize * nav.cellSize },
      grid,
    },
    walks: {
      walkCells: park.walk.length, walkM: park.walk.length * CELL_WORLD_METRES,
      serviceRoadCells: net.size - new Set(park.walk).size,
      tourCells: level.tour.cells.length, tourM: level.tour.cells.length * CELL_WORLD_METRES, estimateMinutes: level.estimate.minutes,
      routeAllJobs: { jobs: board.length, ...routeAll },
      routeKJobs: { jobs: need, ...routeK },
    },
    tunnelMouth: { ...cellAt(level.door), note: 'level.door: the cell outside the command center door, where the opening tunnel comes out' },
    wayOut: level.plane
      ? { kind: 'plane', at: at(level.plane.at), sockets: level.plane.sockets, shelter: cellAt(level.strongpointStep), shelterFromTunnelMouth: way(level, toShelter, door), ...both(outAt) }
      : { kind: 'helicopter pad (strongpoint)', ...cellAt(level.strongpointStep), ...both(outAt) },
    start: { rounds: act.breach.rounds, armed: act.breach.armed },
    headline: { pen: level.headline.pen, species: level.headline.species, alpha: level.headline.alpha },
    bigOne: level.bigOne ? { ...level.bigOne, start: at(act.breach.headline.at), phase: act.breach.headline.phase } : null,
    pens,
    grounds,
    stations,
    closedCenters: (level.closedCenters ?? []).length,
    jobs: { onTheBoard: board.length, needed: need, relays },
    packs,
    awake,
    largeAwake: large,
    held: heldAnimals,
    tunnels: level.tunnels.map((t) => ({ pen: t.pen, lengthCells: t.lengthCells, open: t.open, labDoor: cellAt(t.labDoor), hatch: cellAt(t.hatch) })),
    ...(island ? { island: islandPart(island.island, island.night) } : {}),
  }
}

function islandPart(island: Island, night: IslandNight): Record<string, unknown> {
  const zone = (i: number) => {
    const z = island.zones[i]!
    const base = { index: i, x: z.x, y: z.y, land: z.land, terrain: z.terrain, fromTown: z.fromTown, fromLanding: Math.max(Math.abs(z.x - island.zones[island.landing]!.x), Math.abs(z.y - island.zones[island.landing]!.y)) }
    if (!isOurs(z)) return base
    return {
      ...base,
      setting: z.use.setting,
      track: 'track' in z.use ? z.use.track : false,
      rating: ratingOf(island, z),
      herd: z.herd,
      pack: z.pack,
      pens: z.pens.map((p) => ({ species: p.species, heads: p.heads, name: p.name, fromZoo: p.fromZoo })),
      fields: z.fields.length,
      buildings: z.buildings,
    }
  }
  const ours = island.zones.map((z, i) => ({ z, i })).filter(({ z }) => isOurs(z))
  return {
    seed: island.seed,
    month: island.month,
    grid: { w: ISLAND_MAP.w, h: ISLAND_MAP.h },
    landing: island.landing,
    town: island.town,
    block: night.block,
    blockZones: night.zones.map(zone),
    oursOutsideBlock: ours.filter(({ i }) => !night.zones.includes(i)).map(({ i }) => zone(i)),
    pens: night.pens.map((p) => ({ sitePen: p.id, zone: p.exhibit.zone, state: p.state })),
    placed: night.placed,
    left: night.left,
    leader: night.leader,
    leaderPen: night.leaderPen,
  }
}

const started = performance.now()
const out = new Map<string, { place: string; kind: 'park' | 'island'; builtBy: string; daySeed: number; said: string; nights: Record<string, unknown>[] }>()
const builds = new Map<string, { build: BuildAct; island: { island: Island; night: IslandNight } | null }>()
for (const name of PARKS) {
  const { seed, park } = referencePark(name)
  builds.set(name, { build: { version: 1, act: 'build', seed: seed as Seed, park: parkStateOf(park), risk: newRisk(), round: 'seriesA' }, island: null })
  out.set(name, { place: name, kind: 'park', builtBy: REFERENCE_PLAYERS[name].player, daySeed: seed, said: REFERENCE_PARKS[name], nights: [] })
}
for (const name of ISLANDS) {
  const game = referenceIsland(name)
  const night = islandNight(game.island)
  builds.set(name, { build: { version: 1, act: 'build', seed: game.seed as Seed, park: night.state, risk: newRisk(), round: 'seriesA' }, island: { island: game.island, night } })
  out.set(name, { place: name, kind: 'island', builtBy: REFERENCE_ISLAND_PLAYERS[name].player, daySeed: game.seed, said: REFERENCE_ISLANDS[name], nights: [] })
}
const taken: number[] = []
for (const seed of SEEDS) {
  if (seed > 1 && performance.now() - started > BUDGET_MS) break
  for (const [name, { build, island }] of builds) {
    const t = performance.now()
    const act = cutAt({ ...build, seed: seed as Seed }).act
    out.get(name)!.nights.push(nightOf(act, island, performance.now() - t))
  }
  taken.push(seed)
}
for (const [name, data] of out) writeFileSync(join(HERE, `${name}.json`), `${JSON.stringify({ ...data, nightSeeds: taken }, null, 1)}\n`)
console.log(`wrote ${[...out.keys()].map((n) => `${n}.json`).join(', ')}: night seeds ${taken.join(',')} in ${Math.round(performance.now() - started)} ms`)

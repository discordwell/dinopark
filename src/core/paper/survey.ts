/**
 * home/paper-map, 2026-12-22 (R240, docs/design/round-12/paper-map.md): the printed map's survey (src/contract/paper.ts),
 * taken from the night's own ground so that what is on the paper is where the player walks, and from the builder's park for
 * what the night's rules do not carry: the names the player gave, which ways are the keepers' own, the towers.
 *
 * The park in its pristine state (the owner, 2026-12-19): fences whole, every pen as built, nothing the night left. What the
 * night's ground does not have is not on it either: a keeper yard and the mammoths' staked plots stand by day only.
 */
import type { SiteCell } from '../../contract/ids.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { MapSource, PaperBuilding, PaperFence, PaperLine, PaperPen, PaperPlace, PaperRun, ParkPaper } from '../../contract/paper.ts'
import type { FenceTier, PublicPark } from '../../contract/park.ts'
import { hutStep } from '../../level/hutTurn.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import { gateInside } from '../../level/geometry.ts'
import { isLane, isPath } from '../frontback/park.ts'
import { SITE } from '../data/scale.ts'
import { isLift } from '../breach/chair.ts'
import { add, distance, forward, normalize, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { cellAt, cellCentreWorld, cellX, cellY } from '../ids.ts'
import { penCells } from '../park/footprint.ts'
import { pavedLayout } from '../view/dressing.ts'
import { groundOnPaper } from './ground.ts'
import { HEART_PIECES } from '../view/firstPersonView.ts'

/** What the paper calls each piece of a heart: the thing itself. */
const HEART_NAMES: Readonly<Record<string, string>> = { strip: 'Airstrip', hotel: 'Hotel', resort: 'Resort', barn: 'Barn', treats: 'Treat store', rideYard: 'Riding yard', lodge: 'Lodge', jeepYard: 'Jeeps', gunRoom: 'Gun room', nestHouse: 'House of nests', incubator: 'Egg hall', nursery: 'Young ones’ yard', silo: 'Silo', gorge: 'Gorge' }

const FENCE: Readonly<Record<FenceTier, PaperFence>> = { 1: 'wire', 2: 'electric', 3: 'moat' }

/** The survey of the night's park as built. `built`: the builder's park it was cut from, where there is one. */
export function surveyOf(level: BreachLevel, park: PublicPark, built?: MapSource): ParkPaper {
  const m = level.cellWorldMetres
  const centre = (c: SiteCell): Vec2 => cellCentreWorld(c, m)
  const corner = (c: SiteCell): Vec2 => ({ x: cellX(c) * m, z: cellY(c) * m })
  const terrain = (kind: string): Vec2[] => park.terrain.flatMap((t, i) => (t === kind ? [corner(i as SiteCell)] : []))

  const hatches = (level.rooms ?? []).flatMap((r) => r.hatches)
  const cleared = new Set(level.way?.cleared ?? [])
  const fronts = park.views.filter((v) => v.kind !== 'glass' && !cleared.has(v.id as number))

  const pens: PaperPen[] = park.pens.map((pen) => {
    const cells = penCells(pen)
    const own = built?.pens.find((p) => p.id === (pen.id as number))
    // An animal brought into a house for the night has its hatch there, which is the house's (buildingsOf).
    const hatch = hatches.find((h) => h.pen === pen.id && h.stall === undefined)
    const door = gateInside(park, pen)
    const gate = { at: scale(add(centre(door.inside), centre(door.outside)), 0.5), out: normalize(sub(centre(door.outside), centre(door.inside))) }
    const view = fronts.find((v) => v.pen === pen.id)
    return {
      id: pen.id,
      kind: 'pen',
      outline: outlineOf(cells, m),
      cells: cells.map(corner),
      species: pen.species,
      name: own?.name ?? null,
      ...(pen.coat === undefined ? {} : { coat: pen.coat }),
      ...(pen.genes === undefined ? {} : { genes: pen.genes }),
      ...(own?.breed === undefined ? {} : { breed: own.breed }),
      fence: FENCE[pen.tier],
      front: view === undefined ? null : { at: centre(view.cells[0]!), to: towardCells(view.cells[0]!, cells), tower: own?.tower !== undefined },
      // Where the keepers have a gate of their own beside a hatch, the pen's big gate is for its animal.
      gates: hatch === undefined ? [{ ...gate, for: level.rooms === undefined ? 'keepers' : 'animals' }] : [{ at: hatch.gate.at, out: normalize(sub(hatch.gate.outside, hatch.gate.inside)), for: 'keepers' }, { ...gate, for: 'animals' }],
      hatch: hatch?.at ?? null,
    }
  })
  for (const g of park.grounds ?? []) {
    // Whoever has a name on it is on the map by that (R425).
    const his = (park.roamers ?? []).filter((r) => r.ground === g.id).map(({ name, species }) => ({ name, species })), first = his.slice(0, his.length > 4 ? 3 : 4).map((r) => r.name)
    const species = built?.grounds.find((b) => b.id === g.id)?.species ?? (g.species === undefined || g.species === 'compy' ? 'velociraptor' : g.species), drawn = park.roamers?.find((r) => r.ground === g.id && r.species === species)
    pens.push({
      id: g.id,
      kind: 'ground',
      outline: outlineOf(g.cells, m),
      cells: g.cells.map(corner),
      species,
      // The picture on it is of the first of them, as it is.
      ...(drawn?.coat === undefined ? {} : { coat: drawn.coat }),
      ...(drawn?.genes === undefined ? {} : { genes: drawn.genes }),
      name: his.length > first.length ? `${first.join(', ')} and ${his.length - first.length} more` : first.length ? [first.slice(0, -1).join(', '), first.at(-1)!].filter((w) => w).join(' and ') : g.name,
      head: g.head,
      ...(his.length ? { named: his } : {}),
      fence: built?.grounds.find((b) => b.id === g.id)?.fence ?? 'electric',
      front: null,
      gates: groundGates(level, g),
      hatch: null,
    })
  }

  // The ways as they are paved at night: every paved cell joined to its paved neighbours.
  const paved = pavedLayout(level, park)
  const inHeart = new Set((park.stands ?? []).flatMap((s) => s.cells))
  const paths: PaperRun[] = []
  const lanes: PaperRun[] = []
  const wet = (c: SiteCell): boolean => built !== undefined && built.terrain[c] === 'water'
  const guests = (c: SiteCell): boolean => (built === undefined ? true : isPath(built.kind[c]!))
  for (const [cell, joins] of paved.joins)
    for (const side of joins) {
      if (side === 'west' || side === 'north') continue
      const next = cellAt(cellX(cell) + (side === 'east' ? 1 : 0), cellY(cell) + (side === 'south' ? 1 : 0))!
      // The ground of an area's heart is paved for the night's rules; on the paper it is its houses.
      if (inHeart.has(cell) || inHeart.has(next)) continue
      const run = { a: centre(cell), b: centre(next), bridge: wet(cell) || wet(next) }
      const keepers = built !== undefined && (isLane(built.kind[cell]!) || isLane(built.kind[next]!))
      const solid = (c: SiteCell): boolean => paved.kind.get(c) === 'square'
      ;((guests(cell) || solid(cell)) && (guests(next) || solid(next)) && !(keepers && (solid(cell) || solid(next))) ? paths : lanes).push(run)
    }

  const land = groundOnPaper(level)
  return {
    ...(built?.asLeft === undefined ? {} : { asLeft: built.asLeft }),
    site: { width: SITE.width * m, height: SITE.height * m, cell: m },
    pens,
    paths: land?.paths ?? paths,
    lanes: land?.lanes ?? lanes,
    // The river as it runs, under its bridges too: the night's rules write a bridged cell as dry ground. Laid in a bed of its own, it is the land's.
    water: land !== null ? [] : built === undefined ? terrain('water') : built.terrain.flatMap((t, i) => (t === 'water' ? [corner(i as SiteCell)] : [])),
    trees: terrain('forest'),
    rock: terrain('ridge'),
    buildings: buildingsOf(level, park),
    places: placesOf(level),
    lines: [...linesOf(m, level), ...(land?.lines ?? [])],
    ground: land?.ground ?? { banks: [], streams: [], cuts: [], yards: [], houses: [], courts: [] },
    ...(level.own?.lines === undefined ? {} : { rides: level.own.lines.map((c) => ({ c, line: c.line, from: isLift(c) ? c.stations[c.lift.station]!.at : undefined })).map(({ line, from }) => ({ name: line.name, posts: line.posts.map((p) => ({ at: { x: p.x, z: p.z }, station: p.what === 'station', ...(from !== undefined && distance(from, p) < 1 ? { way: true as const } : {}) })), ring: line.ring, ink: line.ink })) }),
    ...(level.own?.glass === undefined ? {} : { glass: level.own.glass.map((g) => ({ at: g.ribs.map((r) => r.at), ink: g.of.ink })) }),
    ...(level.own?.coasters === undefined ? {} : { tracks: level.own.coasters.map((c) => ({ name: c.of.name, at: c.path.filter((_, i) => i % 2 === 0).map(({ x, z }) => ({ x, z })), station: { at: c.station.at, out: c.station.out }, ink: c.of.ink })) }),
  }
}

/** The step from a cell to the nearest cell of a pen. */
function towardCells(from: SiteCell, cells: readonly SiteCell[]): Vec2 {
  const x = cellX(from)
  const y = cellY(from)
  const near = [...cells].sort((a, b) => Math.abs(cellX(a) - x) + Math.abs(cellY(a) - y) - Math.abs(cellX(b) - x) - Math.abs(cellY(b) - y) || a - b)[0]!
  const [dx, dy] = [cellX(near) - x, cellY(near) - y]
  return Math.abs(dx) >= Math.abs(dy) ? { x: Math.sign(dx), z: 0 } : { x: 0, z: Math.sign(dy) }
}

/** The gates in an open ground's fence: the gap between the two leaves the rules stand there (`groundFence:<id>:gate:<outside>:a|b`). */
function groundGates(level: BreachLevel, ground: NonNullable<PublicPark['grounds']>[number]): PaperPen['gates'] {
  const m = level.cellWorldMetres
  const own = new Set<number>(ground.cells)
  const out: { at: Vec2; out: Vec2; for: 'keepers' | 'guests' }[] = []
  const put = (outside: SiteCell): void => {
    const inside = [cellAt(cellX(outside) - 1, cellY(outside)), cellAt(cellX(outside) + 1, cellY(outside)), cellAt(cellX(outside), cellY(outside) - 1), cellAt(cellX(outside), cellY(outside) + 1)].find((c) => c !== null && own.has(c))
    if (inside === undefined || inside === null) return
    const [a, b] = [cellCentreWorld(inside, m), cellCentreWorld(outside, m)]
    const at = scale(add(a, b), 0.5)
    if (out.some((g) => g.at.x === at.x && g.at.z === at.z)) return
    out.push({ at, out: normalize(sub(b, a)), for: outside === ground.front ? 'guests' : 'keepers' })
  }
  put(ground.front)
  if (ground.back !== null) put(ground.back)
  const leaf = new RegExp(`^groundFence:${ground.id}:gate:(\\d+):a$`)
  for (const c of level.geometry.colliders) {
    const gate = leaf.exec(c.id)
    if (gate) put(Number(gate[1]) as SiteCell)
  }
  return out
}

/** The closed outline round a set of joined cells, clockwise, corners only. */
export function outlineOf(cells: readonly SiteCell[], m: number): Vec2[] {
  const own = new Set<number>(cells)
  const has = (x: number, y: number): boolean => {
    const c = cellAt(x, y)
    return c !== null && own.has(c)
  }
  // Each outer edge from its start, walked with the cells on its right hand.
  const next = new Map<string, (readonly [number, number])[]>()
  const edge = (ax: number, ay: number, bx: number, by: number): void => void next.set(`${ax},${ay}`, [...(next.get(`${ax},${ay}`) ?? []), [bx, by]])
  for (const c of cells) {
    const [x, y] = [cellX(c), cellY(c)]
    if (!has(x, y - 1)) edge(x, y, x + 1, y)
    if (!has(x + 1, y)) edge(x + 1, y, x + 1, y + 1)
    if (!has(x, y + 1)) edge(x + 1, y + 1, x, y + 1)
    if (!has(x - 1, y)) edge(x, y + 1, x, y)
  }
  const first = Math.min(...cells)
  const start: readonly [number, number] = [cellX(first as SiteCell), cellY(first as SiteCell)]
  const ring: (readonly [number, number])[] = []
  let at = start
  let from: readonly [number, number] = [0, 0]
  do {
    const ways = next.get(`${at[0]},${at[1]}`)!
    // Where two cells touch at a corner alone, the way that turns right stays round the same cell.
    const to = ways.length === 1 ? ways[0]! : (ways.find(([x, y]) => from[0] * (y - at[1]) - from[1] * (x - at[0]) > 0) ?? ways[0]!)
    const step: readonly [number, number] = [to[0] - at[0], to[1] - at[1]]
    if (step[0] !== from[0] || step[1] !== from[1]) ring.push(at)
    from = step
    at = to
  } while (at[0] !== start[0] || at[1] !== start[1])
  return ring.map(([x, y]) => ({ x: x * m, z: y * m }))
}

/** The hatch that comes up inside a piece of an area's heart: of pieces that lie over one another (the net over the gorge), the smallest round it has it. */
function housed(level: BreachLevel, stands: NonNullable<PublicPark['stands']>, of: NonNullable<PublicPark['stands']>[number]): Pick<PaperBuilding, 'hatch' | 'own'> {
  const m = level.cellWorldMetres, holds = (s: typeof of, p: Vec2): boolean => p.x > s.x * m && p.x < (s.x + s.w) * m && p.z > s.y * m && p.z < (s.y + s.d) * m
  const h = (level.rooms ?? []).flatMap((r) => r.hatches).find((x) => x.stall !== undefined && stands.filter((s) => holds(s, x.at)).sort((a, b) => a.w * a.d - b.w * b.d)[0] === of)
  return h === undefined ? {} : { hatch: h.at, ...(h.own === undefined ? {} : { own: { way: h.own, runs: [h.at, ...(h.bend === undefined ? [] : [h.bend]), h.mouth] } }) }
}

function buildingsOf(level: BreachLevel, park: PublicPark): PaperBuilding[] {
  const m = level.cellWorldMetres
  const size = (asset: Parameters<typeof assetSpec>[0]): Vec2 => ({ x: assetSpec(asset).size[0], z: assetSpec(asset).size[2] })
  // The visitor center and the laboratory stand on the middle of their two by two cells, their fronts to the south.
  const square = (c: SiteCell): Vec2 => ({ x: (cellX(c) + 1) * m, z: (cellY(c) + 1) * m })
  const south: Vec2 = { x: 0, z: 1 }
  const huts = level.stations.filter((s) => s.cell !== level.strongpoint).map((s): PaperBuilding => ({ key: `station:${s.cell}`, kind: 'station', at: cellCentreWorld(s.cell, m), size: s.turn === 1 || s.turn === 3 ? ((w) => ({ x: w.z, z: w.x }))(size('station.security')) : size('station.security'), door: hutStep(s.turn, 0, 1), aid: s.aid ?? true }))
  if (level.road !== undefined) return huts
  return [
    { key: 'visitorCenter', kind: 'visitorCenter', at: square(park.visitorCenter), size: size('building.visitor-center'), door: south },
    level.byRoad === true ? { key: 'yard', kind: 'yard', at: square(park.lab), size: size('building.yard'), door: south } : { key: 'laboratory', kind: 'laboratory', at: square(park.lab), size: size('building.lab'), door: south },
    ...(level.byRoad === true ? [] : [{ key: 'controlRoom', kind: 'controlRoom', at: cellCentreWorld(level.bunker, m), size: size('building.bunker'), door: normalize(sub(cellCentreWorld(level.door, m), cellCentreWorld(level.bunker, m))) },
    { key: 'shelter', kind: 'shelter', at: cellCentreWorld(level.strongpoint, m), size: size('building.strongpoint'), door: normalize(sub(cellCentreWorld(level.strongpointStep, m), cellCentreWorld(level.strongpoint, m))) }] satisfies PaperBuilding[]),
    ...(level.closedCenters ?? []).map((c): PaperBuilding => ({ key: `controlRoom:${c.corner}`, kind: 'controlRoom', at: cellCentreWorld(c.door, m), size: size('building.bunker'), door: normalize(sub(cellCentreWorld(c.step, m), cellCentreWorld(c.door, m))) })),
    // What the night has no piece for (the cliffs' net, R275) has no picture on the paper either: printed as the first piece to hand, it was a barn's roof over all the paths.
    ...(park.stands ?? []).filter((s) => HEART_PIECES.includes(s.what)).map((s): PaperBuilding => ({
      key: `stand:${s.key}`, kind: 'heart', at: { x: (s.x + s.w / 2) * m, z: (s.y + s.d / 2) * m }, size: { x: s.w * m, z: s.d * m }, door: { south, north: { x: 0, z: -1 }, east: { x: 1, z: 0 }, west: { x: -1, z: 0 } }[s.turn],
      heart: { variant: HEART_PIECES.indexOf(s.what), name: s.name ?? HEART_NAMES[s.what] ?? '', flat: s.walls === 'open' || s.walls === 'rail' },
      ...housed(level, park.stands ?? [], s),
    })),
    ...huts,
  ]
}

/** The town's gate, the airfield's apron and the guard post, where the map's night stands them; none on a night without one. */
function placesOf(level: BreachLevel): PaperPlace[] {
  const way = level.way
  // A road has none of them (R340).
  if (way === undefined || level.road !== undefined) return []
  const { wrecks, at } = way.airfield
  // The apron lies where the wrecks were found on it, before the shelter's door.
  const apron = wrecks.length === 0 ? at : scale(wrecks.reduce((t, w) => add(t, w.at), { x: 0, z: 0 }), 1 / wrecks.length)
  const gate: PaperPlace = { kind: 'townGate', at: way.town.gate.at, front: forward(way.town.gate.yaw), ...((name) => (name === undefined ? {} : { name }))(way.signs?.find((s) => s.place === 'town')?.name) }
  if (level.byRoad === true) return [gate]
  return [
    gate,
    { kind: 'airfield', at: apron, front: normalize(sub(apron, at)) },
    { kind: 'guardPost', at: way.checkpoint.desk, front: forward(way.checkpoint.facing) },
  ]
}

/** The wall round the park, and the town's own round its gate and the guests' way in (breach/townWall.ts). */
function linesOf(m: number, level: BreachLevel): PaperLine[] {
  const [w, h] = [SITE.width * m, SITE.height * m]
  return [
    { kind: 'parkWall', at: [{ x: 0, z: 0 }, { x: w, z: 0 }, { x: w, z: h }, { x: 0, z: h }, { x: 0, z: 0 }], width: 1 },
    ...level.geometry.colliders.flatMap((c): PaperLine[] => (c.id.startsWith('way:wall:') && c.shape.kind === 'wall' ? [{ kind: 'parkWall', at: [c.shape.a, c.shape.b], width: 1 }] : [])),
  ]
}

/**
 * The printed map put in the level for the hands to hold (`withFace`, src/core/breach/nightFace.ts); a night without the map's
 * night is left as it is. It changes no rule: nothing reads it but the view.
 */
export function withPaper(act: BreachAct, built?: MapSource): BreachAct {
  if (act.level.way === undefined) return act
  return { ...act, level: { ...act.level, paper: surveyOf(act.level, act.park, built) } }
}

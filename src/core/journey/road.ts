/**
 * A road between two areas as a level of the one night (R340, R343; notes/design/12 section 4): the land it goes through (roadLand.ts), a
 * hut on it, the pairs that are out on it with a round each, its gates. It has no pen, no hall and no job: what the areas' level has
 * and a road has not is left empty, so that every rule of the night that asks finds nothing there. Laid from its spec and the park the
 * night was cut from (for the men, the names and the card) and from nothing else: the same road every time, so a save keeps the spec.
 */
import type { BreachAct } from '../../contract/game.ts'
import type { HeadlineState } from '../../contract/breach.ts'
import type { PackId, PenId, SiteCell, Tick } from '../../contract/ids.ts'
import type { BigOut, RoadEnd, RoadLevel, RoadPair, RoadSpec, ShutGate } from '../../contract/journey.ts'
import type { BreachLevel, CellKind, LevelAnimal, LevelPack } from '../../contract/level.ts'
import type { PackSpecies, PublicPark, SpeciesId } from '../../contract/park.ts'
import type { WayLevel } from '../../contract/way.ts'
import { buildGeometry } from '../../level/geometry.ts'
import { withHeights } from '../breach/heights.ts'
import { spawnActors, startHeadline } from '../breach/animals/spawn.ts'
import { putDown } from '../breach/animals/bigOneNight.ts'
import { startMinds } from '../breach/animals/prowl.ts'
import { prowlLevelOf } from '../breach/animals/prowlRounds.ts'
import { IGNORING } from '../breach/animals/step.ts'
import { startMapNight } from '../breach/mapNight.ts'
import { startBreach } from '../breach/start.ts'
import { onThing, wayColliders } from '../breach/wayBodies.ts'
import { FIELD } from '../data/field.ts'
import { JEEP, ROAD_LIES, ROAD_LIFE } from '../data/journey.ts'
import { WAY_BODIES } from '../data/mapNight.ts'
import { RULES_VERSION } from '../data/rules.ts'
import { CELL_WORLD_METRES as M, SITE } from '../data/scale.ts'
import { PACKS } from '../data/species.ts'
import type { Collider } from '../geom/shapes.ts'
import * as exact from '../geom/exactMath.ts'
import { add, distance, forward, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { NO_PEN, cellAt, cellCentreWorld, cellOfWorld, cellX, cellY, tickOf } from '../ids.ts'
import { landColliders } from '../land/lay.ts'
import { groundOf, surfaceAt } from '../land/ground.ts'
import { TOWN_END } from '../data/townEnd.ts'
import { createRng } from '../rng.ts'
import { printOf } from '../save.ts'
import { withNoScreen } from '../breach/ownHands.ts'
import { withStrays } from '../breach/strays.ts'
import { roadWalls, wallAcross, ROAD_WINGS } from '../breach/townWall.ts'
import { withAid } from '../breach/aid.ts'
import { NOWHERE } from './byRoad.ts'
import { ROAD_GROUND, roadLies, type Lies } from './roadLies.ts'
import { metresOf, offLine, pointAlong } from './roadLine.ts'
import { landBefore } from './landEnds.ts'
import { countryOf, endsOf, roadLand, type Kept } from './roadLand.ts'
import { layJeeps } from './roadJeeps.ts'
import { roadside } from './roadside.ts'
import { layMarks } from './roadMarks.ts'
import { atLights, labelsOf } from './atLights.ts'
import { fieldBodies, layField } from './fieldPlaces.ts'
import { setDown } from './finds.ts'
import { withThings } from './roadThings.ts'
import { tideOnRoad } from './tide.ts'
import { layPosts } from './roadPosts.ts'
import { feetOf, keptByTurns, layTurns } from './roadTurns.ts'
import { startJeeps } from './jeep.ts'
import { keptByStubs, offStubs, stubLamps, stubStands } from './roadStubs.ts'
import { behindGate, gateBodies, gateLamps, gatePosts, keptByGates, shutGates } from './shutGates.ts'
import { hutTurnTo, onHut } from '../../level/hutTurn.ts'
import { townColliders, townEnd } from './townEnd.ts'

const cell = (x: number, y: number): SiteCell => cellAt(x, y)!

/** The park the road's rules read: the night's own men and books, and nothing built. */
function wild(park: PublicPark, huts: readonly SiteCell[], spec: RoadSpec): PublicPark {
  const { own: _o, coasters: _c, grounds: _g, stands: _s, penNights: _n, patrollers: _p, overrunPairs: _r, bunkerDoor: _d, finishedWalk: _f, strays: _t, roamers: _l, ...rest } = park
  return {
    ...rest, terrain: park.terrain.map(() => 'open'), pens: [], views: [], walk: [], stops: [], keeperTunnels: [], otherCenters: [], stations: huts,
    visitorCenter: cell(0, 0), lab: cell(0, 4), bunker: cell(0, 8), strongpoint: cell(0, 12), leader: null, strays: spec.strays,
  }
}

/** A hut's middle and eight places round it, as far off as nothing else is laid (`kept`). */
const HUT_ROUND: readonly Vec2[] = [{ x: 0, z: 0 }, ...Array.from({ length: 8 }, (_, i): Vec2 => ({ x: exact.cos((i * Math.PI) / 4) * ROAD_LIFE.hut.round, z: exact.sin((i * Math.PI) / 4) * ROAD_LIFE.hut.round }))]

/**
 * The road's huts: one an arm, in the cell beside it whose middle stands nearest the verge. R375: where that is too near another arm's hut the arm has its own farther along (the third arm of a first
 * road had none in 13 of 24, and the voice sends whoever is hurt to look for a station). It stands only where the land goes on all round it without it: between two arms that the paper prints as one there is a wall of rock, and one stood in that
 * with its door shut in (island 861, 2026-12-29).
 */
export function hutsOf(spec: RoadSpec, lies: Lies): SiteCell[] {
  const out: SiteCell[] = [], land = (spec.laidBy ?? 4) === 4 && spec.byChance !== true ? landBefore(spec, lies) : undefined
  const open = (at: Vec2): boolean => land === undefined || HUT_ROUND.every((o) => land(add(at, o)) > 0)
  lies.lines.forEach((line, arm) => {
    const share = ROAD_LIFE.hut.at[arm % ROAD_LIFE.hut.at.length]!
    const s = metresOf(line) * share
    const all: { readonly c: SiteCell; readonly cost: number; readonly far: boolean }[] = []
    for (let i = 0; i < SITE.width * SITE.height; i++) {
      const at = cellCentreWorld(i as SiteCell, M)
      const off = offLine(line, at)
      const near = Math.min(...lies.lines.map((l) => offLine(l, at).d))
      if (near < 11 || off.d > 24 || Math.abs(off.along - s) > 130 || offLine(lies.river, at).d < 17) continue
      if (lies.ends.some((e) => distance(e.at, at) < 60) || (lies.fork !== null && distance(lies.fork, at) < 34) || offStubs(lies.stubs, at) < 15 || !open(at)) continue
      const cost = Math.abs(off.along - s) * 0.2 + off.d
      all.push({ c: i as SiteCell, cost, far: Math.abs(off.along - s) > 60 })
    }
    all.sort((a, b) => Number(a.far) - Number(b.far) || a.cost - b.cost || a.c - b.c)
    const off = (c: SiteCell): number => Math.min(Infinity, ...out.map((o) => distance(cellCentreWorld(o, M), cellCentreWorld(c, M))))
    const its = all[0]?.far === false && off(all[0].c) > 90 ? all[0] : out.some((o) => offLine(line, cellCentreWorld(o, M)).d < 26) ? undefined : (all.find((x) => off(x.c) > 90) ?? all.find((x) => off(x.c) > 55))
    if (its !== undefined) out.push(its.c)
  })
  return spec.late >= 3 ? out.slice(0, 1) : out
}

/** The pairs that are out on it: so many for its length and for how late it is, spread along its arms, none by the gate he comes out of nor where a jeep has to stop. */
function pairsOf(spec: RoadSpec, lies: Lies, huts: readonly SiteCell[], blocks: readonly Vec2[], shut: readonly ShutGate[], within: (p: Vec2) => boolean): LevelPack[] {
  const L = ROAD_LIFE.pairs
  const rng = createRng(spec.seed).fork('pairs')
  const trunk = lies.fork === null ? 0 : offLine(lies.lines[0]!, lies.fork).along
  const metres = trunk + lies.lines.reduce((n, l) => n + metresOf(l) - trunk, 0)
  // The road to the town is the big one's (R335): beside it there are the fewest.
  const n = spec.to.includes('town') ? L.least : Math.max(L.least, Math.min(L.most, Math.round((metres / L.every) * (1 + L.late * (spec.late / 3)))))
  // Places down the arms by turns, as far apart as there is room for.
  const places: Vec2[] = lies.lines.flatMap((l) => Array.from({ length: Math.floor(metresOf(l) / 12) }, (_, i) => pointAlong(l, 6 + 12 * i)))
    .map((p) => add(p.at, scale({ x: -p.along.z, z: p.along.x }, (rng.next() < 0.5 ? -1 : 1) * (8 + 16 * rng.next()))))
    .filter(within)
    .filter((p) => shut.every((g) => !behindGate(g, p, 6)))
    .filter((p) => distance(p, lies.ends[0]!.at) > ROAD_LIFE.clearOfStart && offLine(lies.river, p).d > 9 && huts.every((h) => distance(cellCentreWorld(h, M), p) > 26) && blocks.every((b) => distance(b, p) > ROAD_LIFE.clearOfBlock))
  const taken: Vec2[] = []
  while (taken.length < n && places.length > 0) {
    const gap = (p: Vec2): number => Math.min(300, distance(p, lies.ends[0]!.at) * 1.1, ...taken.map((t) => distance(t, p)))
    // The first where the road is a third gone, then each as far from the others as it can be.
    const next = taken.length === 0 ? places.reduce((a, b) => (Math.abs(distance(b, lies.ends[0]!.at) - 150) < Math.abs(distance(a, lies.ends[0]!.at) - 150) ? b : a)) : places.reduce((a, b) => (gap(b) > gap(a) ? b : a))
    if (taken.length > 0 && gap(next) < 45) break
    taken.push(next)
  }
  return taken.map((at, i): LevelPack => {
    const { species, who }: { readonly species: PackSpecies; readonly who?: RoadPair['who'] } = spec.pairs?.[i] ?? { species: spec.hunters[i % spec.hunters.length]! }
    return { id: i as PackId, cell: cellOfWorld(at, M)!, species, behaviour: 'hunting', strength: PACKS[species].strength, count: who?.length ?? 2, cause: { kind: 'scatter' }, at, ...(who === undefined ? {} : { who }), /** R418: the first he comes by. */ ...(i === 0 && spec.lone === true && who?.length !== 0 ? { count: 1, lone: true as const } : {}) }
  })
}

/** The large one that has this road: wild, on a piece of ground beside one of its arms, met grazing by who walks and in the lamps by who drives. */
function wildOne(spec: RoadSpec, lies: Lies, inside: (c: SiteCell) => boolean, huts: readonly SiteCell[]): { readonly animal: LevelAnimal; readonly territory: BreachLevel['territories'][number] } {
  const rng = createRng(spec.seed).fork('large'), W = ROAD_LIFE.wild, line = lies.lines[rng.int(lies.lines.length)]!
  const hand = rng.next() < 0.5 ? 1 : -1, beside = (share: number, h: number): SiteCell | null => { const q = pointAlong(line, metresOf(line) * share); return cellOfWorld(add(q.at, { x: -q.along.z * W.aside * h, z: q.along.x * W.aside * h }), M) }
  // R375: with no hut on its ground. Since each has its dressing or its rounds he goes to them, and it stood over him there (five bites in 24 nights of one who hides, for none).
  const all = W.shares.flatMap((share) => [hand, -hand].map((h) => beside(share, h))).filter((c): c is SiteCell => c !== null && inside(c))
  const off = (c: SiteCell): number => Math.min(Infinity, ...huts.map((h) => Math.max(Math.abs(cellX(c) - cellX(h)), Math.abs(cellY(c) - cellY(h)))))
  const home = all.find((c) => off(c) > W.squares) ?? [...all].sort((a, b) => off(b) - off(a) || a - b)[0] ?? cellOfWorld(pointAlong(line, metresOf(line) * W.shares[0]).at, M)!
  const cells = lies.lines.length === 0 ? [] : Array.from({ length: SITE.width * SITE.height }, (_, i) => i as SiteCell).filter((c) => inside(c) && Math.max(Math.abs(cellX(c) - cellX(home)), Math.abs(cellY(c) - cellY(home))) <= W.squares)
  const pen = WILD_PEN as PenId
  return { animal: { pen, species: spec.wild, state: 'loose', cause: { kind: 'scatter' }, cells: [home] }, territory: { pen, cells } }
}
/** R335: the opening's animal on the road to the town, where it stands as he comes out of the last gate. */
function bigOn(of: BigOut, lies: Lies): LevelAnimal {
  const line = lies.lines[0]!, at = pointAlong(line, metresOf(line) * ROAD_LIFE.big.at).at
  return { ...of, pen: BIG_PEN as PenId, state: 'headline', cause: { kind: 'scatter' }, cells: [cellOfWorld(at, M)!] }
}
const BIG_PEN = 991
/** A hut's door, from its middle (the art's own: station.security). */
const STATION_DOOR = { x: -1.9, z: 1.9 } as const
/** A number no pen has, for the road's own large one: after those that got away, who go before it (jeep.ts `whoCrosses`). */
const WILD_PEN = 990

/** What stops a walk at the road's gates: the art's own walls (WAY_BODIES.gate); the leaves where he came from, and at the town's, and in one that stands open a line no animal goes over: what hunts him stays on this side of it. */
export const gateColliders = (e: RoadEnd, i: number): Collider[] => WAY_BODIES.gate.flatMap((w, k): Collider[] => (k === 0 && e.to !== null && e.to !== 'town' ? [{ id: `road:gate:${i}:open`, shape: { kind: 'wall', a: onThing(e.at, e.yaw, w.a), b: onThing(e.at, e.yaw, w.b), thickness: 0.4 }, blocksMove: true, blocksSight: false, lets: 'person' }] : [{ id: `road:gate:${i}:${k}`, shape: { kind: 'wall', a: onThing(e.at, e.yaw, w.a), b: onThing(e.at, e.yaw, w.b), thickness: w.thickness }, blocksMove: true, blocksSight: true }]))

/** The edges of its ground, in place of the site's. */
function edges(): Collider[] {
  const { min, max } = ROAD_GROUND
  const wall = (id: string, a: Vec2, b: Vec2): Collider => ({ id, shape: { kind: 'wall', a, b, thickness: 0.3 }, blocksMove: true, blocksSight: true })
  return [wall('site:n', min, { x: max.x, z: min.z }), wall('site:s', { x: min.x, z: max.z }, max), wall('site:w', min, { x: min.x, z: max.z }), wall('site:e', { x: max.x, z: min.z }, max)]
}

/** The road laid: `from` the act of the leg he leaves, or of the night's first cut, for its men, its books and its seed. */
export function roadNight(spec: RoadSpec, from: Pick<BreachAct, 'version' | 'seed' | 'park' | 'risk' | 'level'>): BreachAct {
  const lies = roadLies(spec)
  const huts = hutsOf(spec, lies)
  // 316: each looks to the road by it.
  const hutTurns = Object.fromEntries(huts.map((c) => { const at = cellCentreWorld(c, M), near = lies.lines.map((l) => ({ l, o: offLine(l, at) })).sort((a, b) => a.o.d - b.o.d)[0]!; return [c as number, hutTurnTo(sub(pointAlong(near.l, near.o.along).at, at))] }))
  const park: PublicPark = { ...wild(from.park, huts, spec), hutTurns }
  const start = lies.ends[0]!
  const kept: Kept[] = [
    ...lies.ends.flatMap((e) => [{ at: e.at, radius: 9 }, { at: add(e.at, scale(forward(e.yaw), 11)), radius: 5 }]),
    // 597: and the wall on both sides of each. Under 2.6: none of it widens the land's end (roadLand.ts endsOf).
    ...lies.ends.flatMap((e) => wallAcross(e, ROAD_GROUND, ROAD_WINGS)).map(([a, b]) => ({ at: scale(add(a, b), 0.5), radius: 2.5 })),
    // R396: the ground where the road parts is open, for a jeep that goes over it to an arm it all but went by.
    ...(lies.fork === null ? [] : [{ at: lies.fork, radius: JEEP.turns.late }]),
    ...huts.map((c) => ({ at: cellCentreWorld(c, M), radius: ROAD_LIFE.hut.round })),
    ...lies.bridges.flatMap((b) => [-1, 1].map((s) => ({ at: add(b.at, scale(b.along, s * 11)), radius: 2.5 }))),
    // R437: the roads that leave it and are shut tonight.
    ...keptByStubs(lies.stubs),
  ]
  const middles = huts.map((c) => cellCentreWorld(c, M)), jeeps = layJeeps(spec, lies, middles), posts = [...layPosts(lies, middles, jeeps.blocks)]
  kept.push(...posts.map((p) => ({ at: p.at, radius: 2.4 })))
  const turns = layTurns(spec, lies, kept.filter((k) => lies.fork === null || k.at !== lies.fork))
  kept.push(...keptByTurns(turns, lies))
  // R381: his areas that the night does not go through, where the road goes by them.
  const shut = shutGates(spec, lies, [...kept, ...jeeps.kept]), named = gatePosts(shut, lies)
  // Of those of which one stands here at the most (ShutArea.near) the first has no good place: the next is asked, and the way to this one lies shut as any other off this road (roadStubs.ts).
  if (shut.length === 0 && spec.shut?.[0]?.near === true) { const { shut: [, ...rest] = [], ...bare } = spec; return roadNight({ ...bare, ...(rest.length === 0 ? {} : { shut: rest }) }, from) }
  posts.push(...named)
  kept.push(...keptByGates(shut), ...named.map((p) => ({ at: p.at, radius: 2.4 })))
  const marks = layMarks(spec, lies, [...kept, ...jeeps.kept])
  // R386: the land ends before the ground does.
  const ends = endsOf(spec, lies, [...kept, ...jeeps.kept])
  const toTown = lies.ends.find((e) => e.to === 'town'), past = toTown === undefined || !TOWN_END.on ? undefined : townEnd(toTown)
  const bareLand = roadLand(spec, lies, [...kept, ...jeeps.kept, ...marks.map((k) => ({ at: k.at, radius: k.radius + 1.5 }))], ends, past, shut)
  const sided = roadside(spec, lies, { ...bareLand, stands: [...bareLand.stands, ...jeeps.stands, ...marks, ...stubStands(lies.stubs)], lamps: [...bareLand.lamps, ...stubLamps(lies.stubs), ...gateLamps(shut)], things: [...bareLand.things, ...jeeps.things, ...posts.map((p, i) => ({ id: `sign:road:${i}`, asset: 'prop.sign.pip' as const, at: p.at, facing: 0 }))] }, middles)
  // R386: a light one walks to has something at it, or it is dead.
  const lights = atLights(spec, lies, ends, sided, [...kept, ...jeeps.kept])
  const inside = (c: SiteCell): boolean => cellX(c) >= ROAD_LIES.cells.from && cellX(c) < ROAD_LIES.cells.to && cellY(c) >= ROAD_LIES.cells.top && cellY(c) < ROAD_LIES.cells.bottom
  const large = wildOne(spec, lies, (c) => inside(c) && ends.inside(cellCentreWorld(c, M)) > 8 && shut.every((g) => !behindGate(g, cellCentreWorld(c, M), M * 0.8)), huts)
  // R434: and the open land something on every straight way.
  const open = spec.field === undefined ? null : layField(spec, lies, ends, lights.land, { jeeps: jeeps.jeeps, posts, turns, shut }, lights.finds, [...lights.rounds, ...lights.things.map((t) => t.at)], middles, [...kept, ...jeeps.kept], cellCentreWorld(large.animal.cells[0]!, M))
  const land = open?.land ?? lights.land, labels = labelsOf(lies, land, [...lights.finds.map((f) => f.at), ...lights.rounds, ...(open?.field.things ?? []).map((t) => t.at)])
  const grid = park.terrain.map((_, i): CellKind => {
    const c = i as SiteCell
    if (!inside(c)) return 'blocked'
    if (huts.includes(c)) return 'station'
    return lies.lines.some((l) => offLine(l, cellCentreWorld(c, M)).d < M * 0.6) ? 'path' : 'open'
  })
  const door = cellOfWorld(add(start.at, scale(forward(start.yaw), 12)), M)!
  const flat = buildGeometry(park, grid, M)
  const town = toTown
  const gate = town ?? start
  const way: WayLevel = {
    checkpoint: { desk: NOWHERE, facing: 0, back: null },
    airfield: { cell: park.strongpoint, at: NOWHERE, wrecks: [], radio: NOWHERE },
    town: { cell: cellOfWorld(gate.at, M)!, at: add(gate.at, scale(forward(gate.yaw), WAY_BODIES.gateFrontMetres)), gate: { at: gate.at, yaw: gate.yaw } },
    named: [...huts.map((c) => ({ kind: 'station' as const, at: cellCentreWorld(c, M) })), ...(town === undefined ? [] : [{ kind: 'town' as const, at: town.at }])],
    ...(town === undefined ? {} : { signs: [{ place: 'town' as const, at: town.at, yaw: town.yaw }] }),
  }
  const packs = pairsOf(spec, lies, huts, jeeps.blocks.map((b) => b.at), shut, (p) => ends.inside(p) > 6 && (open?.field.his ?? []).every((h) => distance(h.at, p) > FIELD.his.shuns))
  const lead: SpeciesId = 'velociraptor'
  const big = town === undefined || spec.big === undefined ? null : bigOn(spec.big, lies)
  // One begun before R437 is the ground it was to the last bit (nightKeep.ts goes on on it then), so its mark is no part of it; nor is that of one laid by the rules of an older version.
  const { byChance: _, laidBy: _by, ...own } = spec
  const road: RoadLevel = { spec: own, ends: lies.ends, fork: lies.fork, lines: lies.lines, ...(lies.prints === undefined ? {} : { prints: lies.prints }), ...(lies.stubs.length === 0 ? {} : { stubs: lies.stubs.map(({ arm: _a, along: _l, ...s }) => s) }), country: countryOf(spec), jeeps: jeeps.jeeps, blocks: jeeps.blocks, posts, ...(turns.length === 0 ? {} : { turns }), labels, ...(shut.length === 0 ? {} : { shut }), ...(past === undefined ? {} : { town: past }), ...(open === null ? {} : { field: open.field }) }
  const rounds = ROAD_LIFE.hut.rounds[Math.min(3, spec.late)]!
  const bare: BreachLevel = {
    version: 1, rulesVersion: RULES_VERSION, seed: spec.seed, cellWorldMetres: M,
    grid, door, bunker: park.bunker, strongpoint: park.strongpoint, strongpointStep: park.strongpoint, doorRelays: [], lab: park.lab,
    headline: { pen: NO_PEN, species: lead, alpha: false, strength: 3 },
    animals: [large.animal, ...(big === null ? [] : [big])], ...(big === null ? {} : { bigOne: { pen: big.pen, species: big.species } }), territories: [large.territory], tunnels: [], relays: [], tour: { waypoints: [], cells: [] }, packs, memberRolls: [0.5],
    stations: huts.map((c) => ({ cell: c, waiting: [], dark: false, rounds, turn: hutTurns[c as number]! })),
    // Whom the cut took or left at home, as on the first leg: the card at the end tells the truth of them (far-4: "The card says Okafor is alive. I had seen him gone in the first seconds").
    detail: { ...from.level.detail, scattered: [] }, rollCall: [], start: { rounds: 6 },
    estimate: { minutes: 3, tourCells: 0, packs: packs.length, relays: 0 }, coverage: { publicCells: 0, touredPublicCells: 0, share: 1 },
    ending: { containOffered: false, headlineGate: door },
    geometry: { ...flat, bounds: ROAD_GROUND, colliders: [...edges(), ...flat.colliders.filter((c) => /^(stationBody|signBoard:station)/.test(c.id)), ...lies.ends.filter((e) => e.to !== 'town').flatMap(gateColliders), ...gateBodies(shut), ...labels.map((l, i): Collider => ({ id: `road:label:${i}`, shape: { kind: 'circle', center: l.at, radius: 0.12 }, blocksMove: true, blocksSight: false })), ...turns.flatMap((t, i) => feetOf(t).map((center, k): Collider => ({ id: `road:turn:${i}:${k}`, shape: { kind: 'circle', center, radius: 0.14 }, blocksMove: true, blocksSight: false }))), ...(town === undefined ? [] : wayColliders({ checkpoint: { desk: NOWHERE, facing: 0, back: null }, airfield: { cell: park.strongpoint, at: NOWHERE, wrecks: [], radio: NOWHERE }, town: way.town, signs: [] }).filter((c) => c.id.startsWith('way:gate')))], safeZones: flat.safeZones.filter((z) => z.kind === 'station') },
    spawn: { at: start.at, yaw: start.yaw },
    opening: { door: NOWHERE, outward: 0, pairCell: door, pair: { large: big?.species ?? 'tyrannosaurus', small: 'gallimimus' } },
    way, heights: true, land, road, lie: jeeps.lie,
  }
  const solid: BreachLevel = { ...bare, geometry: { ...bare.geometry, colliders: [...bare.geometry.colliders, ...roadWalls(lies.ends, ROAD_GROUND, spec.laidBy !== undefined || spec.byChance === true),...landColliders(bare, land), ...(open === null ? [] : fieldBodies(land, open.field))] } }
  const tall = withHeights(solid, park, from.risk)
  const strayed = withStrays({ ...tall, ...prowlLevelOf(tall, park) }, park)
  // R375: no large one, its own or one that got away, has its ground nearer than that to a hut's door: he goes to the huts since each has something for him (walked over the same 92 roads: no bite of theirs
  // before the boxes, two with them).
  const doors = huts.map((c) => onHut(cellCentreWorld(c, M), park.hutTurns?.[c], STATION_DOOR.x, STATION_DOOR.z))
  const clear = (c: SiteCell): boolean => { const at = cellCentreWorld(c, M); return doors.every((d) => { const [dx, dz] = [Math.max(0, Math.abs(d.x - at.x) - M / 2), Math.max(0, Math.abs(d.z - at.z) - M / 2)]; return dx * dx + dz * dz >= ROAD_LIFE.wild.offDoors * ROAD_LIFE.wild.offDoors }) }
  const level: BreachLevel = withThings(setDown(tideOnRoad(withAid({ ...strayed, territories: strayed.territories.map((t) => ({ ...t, cells: t.cells.filter(clear) })) })), lights.finds), lights.things)
  const actors = spawnActors(level)
  const tick = tickOf(0)
  const base = startBreach(park, from.risk, level)
  const breach = {
    ...base, actors, attention: actors.map(() => IGNORING), headline: big === null ? startHeadline(level) : outOnTheRoad(level, tick), opening: null, phase: 'crossing' as const, armed: true,
    way: 'map' as const, mapNight: startMapNight(tick, spec.seed), prowl: startMinds(level, tick)!, jeeps: startJeeps(road),
  }
  // Its hands and its look, and no printed map of its own: on a road the island's sheet is the one that comes up (R342).
  const act = withNoScreen({ version: from.version, act: 'breach', seed: from.seed, park, risk: from.risk, level, breach })
  const found = act.level.loose ?? []
  const whole = { ...act.level, loose: [...found, ...[...jeeps.rounds, ...lights.rounds.map((at) => ({ at, n: 1 }))].map((r, i) => ({ id: found.length + i, at: r.at, facing: i * 2.1, what: 'rounds' as const, rounds: r.n }))] }
  return { ...act, level: whole, ground: printOf(whole) }
}

/** It is about from the first: it has heard the last of the horns, and is between him and the town. */
function outOnTheRoad(level: BreachLevel, tick: Tick): HeadlineState {
  // Where it can walk from: on one road it stood all night in a pocket between two banks (2026-12-23).
  const home = startHeadline(level), at = putDown(level, home.at, level.spawn.at)
  return { ...home, at, facing: level.spawn.yaw, phase: 'called', goal: at, hunt: { leg: 'about', sensors: 0, crossed: 0, since: tick } }
}

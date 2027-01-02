/**
 * Unit `breach-core`. The player's own scenery on the one night (R287, R299; notes/design/round-13/night-uses.md): where he put it,
 * to the metre, as things that stand. Laid in three steps by `withOneNight` (oneNight.ts):
 *
 * 1. `withOwnPieces`, before anything of the night: every piece is solid on the flat ground, so the rooms' masts, the hatches,
 *    the keepers' roads, the walks and what dresses them all go round it (the land reads the level's solids, and keeps its
 *    ground level: `ownSpots`). Where a hedge or a wall would shut ground in, it is torn open.
 * 2. `ownStands`, once the land lies: each with the heights it really stands at.
 * 3. `ownOpened`: over the night's own walking net every place the night sends him to is still reached and left; what stood
 *    across the only way there is broken, never taken away.
 *
 * What hides him behind a piece, what searches there and what stops at it is what does so for every solid (src/core/ground).
 * A park with none is laid as it was, to the bit.
 */
import { onFoot } from './roomPlace.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { NightPiece, OwnPiece, OwnTurn } from '../../contract/ownPark.ts'
import type { ParkState } from '../../contract/park.ts'
import { FOUNTAIN_COVERS, GLASS_STANDS, HALF_SPOT, OWN_BOULDER, OWN_CLEAR, OWN_CYPRESS, OWN_GROUND, OWN_RUN, OWN_SHUTS, OWN_SOLIDS, type OwnSolid } from '../data/ownNight.ts'
import { SCENERY } from '../data/scenery.ts'
import { JOIN } from '../frontback/pieces.ts'
import { shapeBounds, signedDistance, type Collider, type Shape } from '../geom/shapes.ts'
import { distance, type Spot, type Vec2 } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { isReached, nodeCentre, netOf, wayBetween } from '../ground/ways.ts'
import { cellCentreWorld } from '../ids.ts'
import { hash } from '../land/ground.ts'
import { levelNav } from '../../level/geometry.ts'
import { openingPoint } from './opening.ts'
import { DROPS, onGround, sentTo, walksOf } from './wayThrough.ts'
import { flatPosts, lineSpots } from './cableways.ts'
import { coasterSpots, flatCoasters, underRails } from './coasters.ts'
import { folkFloors } from './ownFolk.ts'
import { flatTunnels, tunnelSpots } from './tunnels.ts'

// ---------------------------------------------------------------- what of a piece is solid

const TURNED: Readonly<Record<OwnTurn, (x: number, z: number) => readonly [number, number]>> = {
  south: (x, z) => [x, z], east: (x, z) => [z, -x], north: (x, z) => [-x, -z], west: (x, z) => [-z, x],
}
const box = (x0: number, z0: number, x1: number, z1: number): Shape => ({ kind: 'box', min: { x: Math.min(x0, x1), z: Math.min(z0, z1) }, max: { x: Math.max(x0, x1), z: Math.max(z0, z1) } })

interface Stands { readonly shape: Shape; readonly from: number; readonly to: number; readonly move: boolean; readonly sight: boolean; readonly soft: boolean }

/** The arms of a hedge or a wall as it joins its neighbours (pieces.ts boxesOf); torn open, only the ends it joins them at. */
function armsOf(p: OwnPiece, broken: boolean): Shape[] {
  const { half } = OWN_RUN[p.kind as 'hedge' | 'wall'], H = HALF_SPOT, stub = OWN_RUN.stubMetres
  const has = (side: keyof typeof JOIN): boolean => (p.joins & JOIN[side]) !== 0
  const arm = (low: boolean, high: boolean): (readonly [number, number])[] =>
    !low && !high ? [] : broken ? [...(low ? [[-H, -H + stub] as const] : []), ...(high ? [[H - stub, H] as const] : [])] : [[low ? -H : -half, high ? H : half]]
  return [
    ...arm(has('west'), has('east')).map(([a, b]) => box(p.x + a, p.z - half, p.x + b, p.z + half)),
    ...arm(has('north'), has('south')).map(([a, b]) => box(p.x - half, p.z + a, p.x + half, p.z + b)),
  ]
}

function standsOf(p: OwnPiece, broken: boolean): Stands[] {
  if (p.kind === 'hedge' || p.kind === 'wall') return armsOf(p, broken).map((shape) => ({ shape, from: 0, to: OWN_RUN[p.kind as 'hedge' | 'wall'].tall, move: true, sight: true, soft: false }))
  if (broken) return []
  const solids: readonly OwnSolid[] = p.kind === 'post' && p.look === 1 ? OWN_BOULDER : p.kind === 'trees' && p.look === 0 ? OWN_CYPRESS : OWN_SOLIDS[p.kind]
  return solids.map((s) => {
    const [x, z] = TURNED[p.turn](...s.at)
    const at = { x: p.x + x, z: p.z + z }
    let shape: Shape
    if (s.half === undefined) shape = { kind: 'circle', center: at, radius: s.radius! }
    else { const [w, d] = p.turn === 'east' || p.turn === 'west' ? [s.half[1], s.half[0]] : s.half; shape = box(at.x - w, at.z - d, at.x + w, at.z + d) }
    return { shape, from: s.from, to: s.to, move: s.soft !== true, sight: s.open !== true, soft: s.soft === true }
  })
}

/** How near a hunter sees into leaves one creeps into (as the land's thickets). */
const SOFT_METRES = 3.5
/** A piece's bodies on ground at height `y`; without one, standing without end. The pieces of one are one thing to who looks behind it (`#`). */
function bodiesOf(p: OwnPiece, y: number | null, broken: boolean): Collider[] {
  return standsOf(p, broken).map((s, i): Collider => ({
    id: `own:${p.kind}:${p.id}#${i}`, shape: s.shape, blocksMove: s.move, blocksSight: s.sight,
    ...(y === null ? {} : { band: { from: s.from === 0 ? y - 0.6 : y + s.from, to: y + s.to } }), ...(s.soft ? { soft: SOFT_METRES } : {}),
  }))
}

export const isOwn = (c: Pick<Collider, 'id'>): boolean => c.id.startsWith('own:')
/** Which piece a body of his is of. */
export const ownId = (c: Pick<Collider, 'id'>): number => Number(c.id.slice(c.id.indexOf(':', 4) + 1, c.id.indexOf('#')))

const withColliders = (level: BreachLevel, colliders: readonly Collider[]): BreachLevel => ({ ...level, geometry: { ...level.geometry, colliders } })
const bareOf = (level: BreachLevel): BreachLevel => withColliders(level, level.geometry.colliders.filter((c) => !isOwn(c)))

/** A piece of ground a thing covers from the outside: what a walk or a road goes round, though one may step on it (a bed, a pool). */
const groundOf = (p: OwnPiece): Shape => {
  const [w, d] = SCENERY[p.kind].spots, across = p.turn === 'east' || p.turn === 'west' ? [d, w] : [w, d]
  return box(p.x - across[0]! * 3 + 0.3, p.z - across[1]! * 3 + 0.3, p.x + across[0]! * 3 - 0.3, p.z + across[1]! * 3 - 0.3)
}
const WALKED_ROUND: ReadonlySet<OwnPiece['kind']> = new Set(['flowers', 'trees'])

/** What is left of what you do beside water that still falls (FOUNTAIN_COVERS), as far as an animal's ears go: a share of its reach. A shot is a shot. */
export function coveredByWater(level: BreachLevel, at: Vec2): number {
  return level.own?.water.some((w) => distance(w, at) <= FOUNTAIN_COVERS.metres) === true ? FOUNTAIN_COVERS.leaves : 1
}

// ---------------------------------------------------------------- 1. before the night is laid

/** The level with his pieces standing on it, flat, those broken that would shut ground in. `cleared`: these lie broken and hold no ground (ownOpened's `about`). */
export function withOwnPieces(given: BreachLevel, park: ParkState, cleared: ReadonlySet<number> = new Set()): BreachLevel {
  if (park.own === undefined) return given
  const { pieces } = park.own
  const torn = new Set<number>(cleared)
  const laid = (): BreachLevel => withColliders(given, [
    ...given.geometry.colliders,
    ...flatPosts(park),
    ...flatCoasters(given, park),
    ...flatTunnels(park),
    ...pieces.flatMap((p): Collider[] => [...bodiesOf(p, null, torn.has(p.id)), ...(WALKED_ROUND.has(p.kind) && !torn.has(p.id) ? [{ id: `own:${p.kind}:${p.id}#ground`, shape: groundOf(p), blocksMove: true, blocksSight: false }] : [])]),
  ])
  let level = laid()
  for (let n = 0; n < 40; n++) {
    const hit = shutBy(level, given, torn)
    if (hit === null) break
    torn.add(hit)
    level = laid()
  }
  return { ...level, own: { pieces: pieces.map((p): NightPiece => ({ ...p, y: 0, ...(cleared.has(p.id) ? { broken: true, dug: true } : torn.has(p.id) && !WALKED_ROUND.has(p.kind) ? { broken: true } : {}), ...(p.kind === 'fountain' && hash(given.seed, p.id) < FOUNTAIN_COVERS.share ? { runs: true } : {}) })), water: [] } }
}

/** The piece to open where ground the door was joined to is shut in by his things: the one crossed on the shortest way through; null when none is. */
function shutBy(level: BreachLevel, before: BreachLevel, torn: ReadonlySet<number>): number | null {
  const [now, was] = [levelNav(level), levelNav(before)]
  const at = cellCentreWorld(level.door, level.cellWorldMetres)
  const { cols, rows, origin, cellSize } = now
  const start = Math.floor((at.z - origin.z) / cellSize) * cols + Math.floor((at.x - origin.x) / cellSize)
  const door = was.region[start]!
  if (door < 0) return null
  // How many cells his things stop lie between the door and each cell, over what was open: the nearest first, a deque.
  const cost = new Int32Array(cols * rows).fill(-1), from = new Int32Array(cols * rows).fill(-1)
  let ring = [start]
  cost[start] = 0
  const shutArea = new Map<number, { cells: number; k: number }>()
  for (let c = 0; ring.length > 0; c++) {
    const next: number[] = []
    for (let i = 0; i < ring.length; i++) {
      const k = ring[i]!
      if (cost[k] !== c) continue
      for (const n of [k % cols > 0 ? k - 1 : -1, k % cols < cols - 1 ? k + 1 : -1, k - cols, k + cols]) {
        if (n < 0 || n >= cost.length || was.blocked[n] === 1 || (cost[n] !== -1 && cost[n]! <= c + (now.blocked[n] === 1 ? 1 : 0))) continue
        from[n] = k
        if (now.blocked[n] === 1) { cost[n] = c + 1; next.push(n) } else { cost[n] = c; ring.push(n) }
      }
    }
    ring = next
  }
  for (let k = 0; k < cost.length; k++) if (cost[k]! > 0 && now.blocked[k] === 0) {
    const r = shutArea.get(now.region[k]!)
    if (r === undefined) shutArea.set(now.region[k]!, { cells: 1, k })
    else { r.cells++; if (cost[k]! < cost[r.k]!) r.k = k }
  }
  const worst = [...shutArea.values()].filter((r) => r.cells * cellSize * cellSize >= OWN_SHUTS).sort((a, b) => b.cells - a.cells || a.k - b.k)[0]
  if (worst === undefined) return null
  // Back along the way to the door: the middle of the first of his things it goes through.
  const through: number[] = []
  for (let k = worst.k; k !== -1; k = from[k]!) {
    if (now.blocked[k] === 1) through.push(k)
    else if (through.length > 0) break
  }
  const mid = through[through.length >> 1]
  if (mid === undefined) return null
  const p = { x: origin.x + ((mid % cols) + 0.5) * cellSize, z: origin.z + (Math.floor(mid / cols) + 0.5) * cellSize }
  const near = level.geometry.colliders.filter((c) => isOwn(c) && c.blocksMove && !torn.has(ownId(c))).map((c) => ({ id: ownId(c), d: signedDistance(c.shape, p).distance })).sort((a, b) => a.d - b.d || a.id - b.id)[0]
  return near === undefined || near.d > 3 ? null : near.id
}

/** Ground the night keeps level about his things, and digs nothing near (the land's site, src/core/land/place/site.ts). What stands in a pen is on its floor. */
export function ownSpots(level: BreachLevel, park: ParkState): { readonly at: Vec2; readonly radius: number; readonly keep: number }[] {
  return [...lineSpots(level, park), ...coasterSpots(level, park), ...tunnelSpots(level, park), ...(level.own?.pieces ?? []).flatMap((p) => {
    if (p.pen !== undefined || p.dug === true) return []
    const wide = Math.max(...SCENERY[p.kind].spots) - 1
    return [{ at: { x: p.x, z: p.z }, radius: OWN_GROUND.level[wide]!, keep: OWN_GROUND.keep[wide]! }]
  })]
}
/** The places in a pen whose floor is kept level for what he set there. */
export const ownInPen = (level: BreachLevel, pen: number): Vec2[] => (level.own?.pieces ?? []).flatMap((p) => ((p.pen as number | undefined) === pen ? [{ x: p.x, z: p.z }] : []))

/** His lamps, for the land's own (they burn all night, on posts of their own drawing). */
export const ownLamps = (level: BreachLevel): { readonly at: Vec2; readonly on: true; readonly own: number }[] =>
  (level.own?.pieces ?? []).flatMap((p) => (p.kind === 'lamp' && p.broken !== true ? [{ at: { x: p.x, z: p.z }, on: true as const, own: p.id }] : []))

// ---------------------------------------------------------------- 2. on the land

/** Places nothing of his may stand on: what he does there needs the ground. */
function clearPlaces(level: BreachLevel): { readonly at: Vec2; readonly metres: number }[] {
  const C = OWN_CLEAR, { way } = level
  return [
    ...(level.rooms ?? []).flatMap((r) => [{ at: r.mast.at, metres: C.mast }, ...r.ways.map((w) => ({ at: w.door.before, metres: C.hatch })), ...r.pens.flatMap((h) => [{ at: h.gate.inside, metres: C.hatch }, { at: h.gate.inside, metres: C.gate }, { at: onFoot(h).outside, metres: C.gate }, ...(h.keeps === undefined ? [] : [{ at: h.keeps.at, metres: C.bed }])])]),
    ...level.stations.map((s) => ({ at: cellCentreWorld(s.cell, level.cellWorldMetres), metres: C.station })),
    ...level.relays.flatMap((r) => (r.zone === undefined ? [{ at: r.box, metres: C.relay }] : [])),
    { at: openingPoint(level, { u: 0, v: -6 }), metres: C.checkpoint }, { at: openingPoint(level, { u: 0, v: -1 }), metres: C.checkpoint },
    ...(way === undefined ? [] : [{ at: way.airfield.radio, metres: C.radio }, { at: way.town.at, metres: C.gateTown }, { at: way.checkpoint.desk, metres: C.checkpoint }, ...way.airfield.wrecks.map((w) => ({ at: w.at, metres: C.wreck }))]),
  ]
}

/** How high what stands of his comes, over its box: what a cabin has to clear (cableways.ts). As the art draws them. */
const TOPS: Readonly<Partial<Record<OwnPiece['kind'], number>>> = { trees: 9, wall: 4.7, stall: 5, fountain: 6, arch: 9, topiary: 6.2, statue: 11.8, roof: 7, shade: 11.5, post: 4.5, lamp: 7, swing: 4.1, sandpit: 2.9, easel: 3.8, telescope: 4.9, bandstand: 7.4, kites: 5.6, phone: 3.9, shelter: 3.6, fireplace: 2.5 }
/** Half as wide as it is drawn, at its widest. */
const widthOf = (p: OwnPiece): number => (p.kind === 'shade' ? 4.5 : p.kind === 'statue' ? 5 : Math.max(...SCENERY[p.kind].spots) * 3 - 0.5)
export const topsOf = (level: BreachLevel): { readonly box: { readonly min: Vec2; readonly max: Vec2 }; readonly top: number }[] => (level.own?.pieces ?? []).flatMap((p) => {
  const top = p.broken === true ? undefined : TOPS[p.kind]
  if (top === undefined) return []
  const wide = widthOf(p)
  return [{ box: { min: { x: p.x - wide, z: p.z - wide }, max: { x: p.x + wide, z: p.z + wide } }, top: p.y + top }]
})

/**
 * The level with his pieces at the heights they stand at, in place of the flat ones; what stands on a place the night needs, or up in the way of his coaster's train, lies in a heap, and so
 * does what is `down` already (opened.ts).
 */
export function ownStands(level: BreachLevel, park: ParkState, down: ReadonlySet<number> = new Set()): BreachLevel {
  if (level.own === undefined) return level
  const bare = level.geometry.colliders.filter((c) => !isOwn(c)), keep = [...clearPlaces(level), ...tunnelSpots(level, park).map((s) => ({ at: s.at, metres: GLASS_STANDS.half + 0.2 }))]
  const pieces = level.own.pieces.map((p): NightPiece => {
    const y = groundAt(level, p)
    const inWay = p.broken !== true && standsOf(p, false).some((s) => s.move && keep.some((k) => signedDistance(s.shape, k.at).distance < k.metres))
    const struck = p.broken !== true && underRails(level, park, p, widthOf(p) - 1.3, y + (TOPS[p.kind] ?? 1))
    return { ...p, y, ...(inWay || struck || down.has(p.id) ? { broken: true } : {}) }
  })
  return standing(withColliders(level, bare), pieces)
}

function standing(bare: BreachLevel, pieces: readonly NightPiece[]): BreachLevel {
  // The decks of what is his garden's; the stations' stay.
  const { floors: had, ...own } = bare.own ?? {}, floors = [...(had ?? []).filter((f) => f.piece === undefined), ...folkFloors(pieces)]
  return {
    ...withColliders(bare, [...bare.geometry.colliders, ...pieces.flatMap((p) => bodiesOf(p, p.y, p.broken === true))]),
    own: { ...own, ...(had || floors.length ? { floors } : {}), pieces, water: pieces.flatMap((p) => (p.runs === true && p.broken !== true ? [{ x: p.x, z: p.z, y: p.y }] : [])) },
  }
}

// ---------------------------------------------------------------- 3. nowhere shut off


const gets = (level: BreachLevel, g: { readonly at: Vec2; readonly within: number }): boolean => isReached(level, walksOf(level).seen, onGround(level, g.at), g.within)
/** Places outside a pen one gets into and out of no more on one's feet, one for each quarter of a square metre: a keepers' gate and the tunnels behind it are no way out for whoever only fell in. */
function heldIn(level: BreachLevel): Spot[] {
  const { seen, back } = walksOf(level), net = netOf(level), out: Spot[] = []
  const pens = (level.land?.pits ?? []).filter((p) => p.pen !== undefined).map((p) => p.box)
  for (let n = 0; n < seen.length; n++) if (seen[n] === 1 && back[n] === 0) {
    const p = nodeCentre(net, n)
    if (!pens.some((b) => p.x > b.min.x && p.x < b.max.x && p.z > b.min.z && p.z < b.max.z)) out.push(p)
  }
  return out
}

/** Ground he gets on to and not off; or, with `lost`, a place he is sent to and does not come to, by its name. Two questions: of four zoos told as holding him all four were the radio, and held nobody (2026-12-30). */
export interface Trap extends Spot { readonly lost?: string }
/** The level with every place the night sends him to reached and left as it would be without his things: what stands across the only way is broken. `traps`: what is still amiss then. */
export function ownOpened(level: BreachLevel): { readonly level: BreachLevel; readonly traps: readonly Trap[] } {
  if (level.own === undefined) return { level, traps: [] }
  const goals = sentTo(level), bare = bareOf(level)
  let now = level, traps: readonly Trap[] = []
  for (let n = 0; n < 12; n++) {
    const lost = goals.filter((g) => !gets(now, g)), held = heldIn(now)
    traps = [...(held.length < HELD ? [] : held), ...lost.map((g): Trap => ({ ...onGround(now, g.at), lost: g.name }))]
    // Asked only once something is amiss: the net without his things is another whole net.
    if (lost.length === 0 && held.length < HELD) break
    const { start } = walksOf(bare)
    const free = lost.filter((g) => gets(bare, g)).map((g) => [start, onGround(bare, g.at)] as const)
    const wasHeld = held.length < HELD ? null : new Set(heldIn(bare).map(key))
    const caught = wasHeld === null ? [] : held.filter((p) => !wasHeld.has(key(p)))
    const legs = [...free, ...(caught.length < HELD ? [] : [[caught[caught.length >> 1]!, start] as const])]
    const stood = new Map(now.own!.pieces.filter((p) => p.broken !== true).map((p) => [p.id, p]))
    const hit = new Set(legs.flatMap(([a, b]) => crossed(now, bare, a, b)).filter((id) => stood.has(id)))
    if (hit.size === 0) break
    now = standing(bare, now.own!.pieces.map((p) => (hit.has(p.id) ? { ...p, broken: true } : p)))
  }
  return { level: now, traps }
}
/** What of his stands so near a trap that the night found no ground for a road to it or for steps up out of it: down before it is dug again. */
export function ownAbout(level: BreachLevel, traps: readonly Spot[], metres: number): number[] {
  return (level.own?.pieces ?? []).filter((p) => p.pen === undefined && p.dug !== true && traps.some((t) => Math.abs(t.x - p.x) < metres && Math.abs(t.z - p.z) < metres)).map((p) => p.id)
}
/** Fewer nodes than this one cannot leave are a foot's breadth between two things, and no trap. */
const HELD = 12
const key = (p: Spot): string => `${p.x},${p.z},${p.y.toFixed(1)}`

/** The pieces the way from one place to another would go through were they not there. */
function crossed(level: BreachLevel, bare: BreachLevel, a: Spot, b: Spot): number[] {
  const way = wayBetween(bare, DROPS, a, b)
  if (way === null) return []
  const solids = level.geometry.colliders.filter((c) => isOwn(c) && c.blocksMove).map((c) => ({ id: ownId(c), shape: c.shape, box: shapeBounds(c.shape) }))
  const out = new Set<number>()
  for (let i = 1; i < way.at.length; i++) {
    const [p, q] = [way.at[i - 1]!, way.at[i]!], n = Math.max(1, Math.ceil(distance(p, q) / 0.5))
    for (let k = 0; k <= n; k++) {
      const at = { x: p.x + ((q.x - p.x) * k) / n, z: p.z + ((q.z - p.z) * k) / n }
      for (const s of solids) if (at.x > s.box.min.x - 0.4 && at.x < s.box.max.x + 0.4 && at.z > s.box.min.z - 0.4 && at.z < s.box.max.z + 0.4 && signedDistance(s.shape, at).distance < 0.4) out.add(s.id)
    }
  }
  return [...out]
}

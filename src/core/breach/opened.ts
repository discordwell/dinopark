/**
 * No night sends him where he cannot walk, and none holds him (2026-12-23). What the land digs and stands, what the night draws, the town's wall and what he built for pleasure are each laid
 * by a rule of its own that knows little of the others, and between them they shut a hut, a hatch or the town's gate off, or held him in a court or behind a pile, on one night of eight. So the whole is asked (wayThrough.ts), and where
 * something is shut off or holds him the way with the least in it is opened: a rock or a pile less, a torn bay's rails gone, a bay of an open ground's fence broken, one of his own
 * things lying in a heap, a stretch of a cut's wall fallen in, which is walked up. Where none of that helps a pen or a stretch of a lane is not sunk, or something stands in a slot nobody gets out of. Laid again with that before anybody sees it, so the picture, the walls and the printed map are one.
 * A shut pen's fence, a house, a hut and the town's wall are never opened. Where one of those stands before a pen's keepers' gate, that gate is hung elsewhere along its fence: its place was chosen before the rest was laid, and
 * four things in a week had each come to stand before one (the gatehouse, a stile, a yard's wall, the great gate's own; 2026-12-28).
 */
import type { LandLevel, LandRamp, LandStand } from '../../contract/land.ts'
import type { PenId } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { ZoneHatch } from '../../contract/room.ts'
import type { ParkState, RiskRecord } from '../../contract/park.ts'
import { HEIGHTS } from '../data/ground.ts'
import { LAND } from '../data/land.ts'
import { collidersIn } from '../geom/colliders.ts'
import { signedDistance, type Collider } from '../geom/shapes.ts'
import { add, distance, scale, type Spot, type Vec2 } from '../geom/vec2.ts'
import { groundAt, inTheWay, isEdge } from '../ground/world.ts'
import { isReached, netOf, nodeCentre, type Net } from '../ground/ways.ts'
import { cellOfWorld } from '../ids.ts'
import { groundOf, intoTheCut, type Ground, type LandEdge } from '../land/ground.ts'
import { fromSegment } from '../land/place/route.ts'
import { breachScenery } from '../view/firstPersonView.ts'
import { ownId } from './ownScenery.ts'
import { endsOf, heldIn, onGround, sentTo, walksOf, wayThrough, type Climb, type Goal, type HeldNodes, type Prices } from './wayThrough.ts'

/** What of a night is left out or thrown down. */
export interface Opened {
  /** The land's own, by their ids: what stands on it, its things and lamps (`lamp:<n>`). */
  readonly land: ReadonlySet<string>
  /** Scenery by its key (`LandLevel.gone`). */
  readonly gone: ReadonlySet<string>
  /** Solids of the flat night that are drawn from themselves: a wreck, a crate, a bay of a ground's fence. */
  readonly solids: ReadonlySet<string>
  /** His own things, by their ids. */
  readonly own: ReadonlySet<number>
  /** Where a cut's wall fell in. */
  readonly ramps: readonly LandRamp[]
  /** What stands in a slot between a cut's wall and what is not taken away, as high as the wall: nobody comes down into it. */
  readonly fills: readonly LandStand[]
  /** Pens that are not sunk after all: before their keepers' gate there is no room for a way up. The land is dug again round those. */
  readonly raised: ReadonlySet<PenId>
  /** By its pen, each place where its keepers' gate hung and was barred. The night is laid again from its rooms, with the gate elsewhere. */
  readonly struck: ReadonlyMap<PenId, readonly Vec2[]>
  /** Squares of his keepers' lanes that are not sunk after all: what stands on them held him down there. The land is dug again round those. */
  readonly levelled: ReadonlySet<number>
}
export const NOTHING_OPENED: Opened = { land: new Set(), gone: new Set(), solids: new Set(), own: new Set(), ramps: [], fills: [], raised: new Set(), struck: new Map(), levelled: new Set() }

/** In half metres walked: what each costs beside going round. */
const PRICE = { stand: 8, mark: 60, lamp: 12, own: 14, scenery: 16, body: 30, fence: 50, wall: 40 } as const
/** A wall fallen in: half as wide as it is walked up, how near its rubble comes to a gate, a hatch or a bridge. */
const FALLEN = { half: 1.3, clear: 2.4 } as const

const landId = (c: Pick<Collider, 'id'>): string => c.id.slice(5).replace(/#\d+$/, '')
/** The key of the scenery a body was laid for (heights.ts). */
const sceneryKey = (c: Pick<Collider, 'id'>): string => c.id.replace(/^(seen|torn|hide):/, '').replace(/#\d+(:\d+)?$/, '')

export function landOpened(land: LandLevel, o: Opened): LandLevel {
  if (o.land.size === 0 && o.gone.size === 0 && o.ramps.length === 0 && o.fills.length === 0) return land
  const undone = (land.harm ?? []).filter((h) => h.stand !== undefined && o.land.has(h.stand)).map((h) => h.id)
  const stays = (s: { readonly id: string }): boolean => !o.land.has(s.id) && !undone.some((id) => s.id === `${id}:marks`)
  return {
    ...land, ...(land.harm === undefined ? {} : { harm: land.harm.filter((h) => !undone.includes(h.id)) }), stands: [...land.stands.filter(stays), ...o.fills], things: land.things.filter(stays), runs: land.runs.filter(stays), lamps: land.lamps.filter((_, i) => !o.land.has(`lamp:${i}`)),
    ...(o.ramps.length === 0 ? {} : { ramps: [...land.ramps, ...o.ramps] }), ...(o.gone.size === 0 ? {} : { gone: [...o.gone] }),
  }
}

/** The wall that would fall in at a climb out of a cut, and what the land stands where its rubble comes to lie; null where none may. */
function fallenAt(level: BreachLevel, g: Ground, edges: readonly LandEdge[], c: Climb, stays: (s: Collider) => boolean): { readonly head: Vec2; readonly foot: Vec2; readonly edge: LandEdge } | null {
  const mid = { x: (c.from.x + c.to.x) / 2, z: (c.from.z + c.to.z) / 2 }
  let edge: LandEdge | null = null
  let near = 0.9
  for (const e of edges) {
    if (Math.abs(e.a.x - mid.x) > 2 || Math.abs(e.a.z - mid.z) > 2) continue
    const d = fromSegment([e.a.x, e.a.z], [e.b.x, e.b.z], mid)
    if (d < near) [near, edge] = [d, e]
  }
  if (edge === null) return null
  const shut = (level.rooms ?? []).flatMap((r) => r.hatches).filter((h) => h.fence === 'whole')
  // A shut pen's wall holds what is in it.
  if (edge.pen !== undefined && shut.some((h) => h.pen === edge!.pen)) return null
  const head = { x: (edge.a.x + edge.b.x) / 2, z: (edge.a.z + edge.b.z) / 2 }
  const n = intoTheCut(g, edge)
  const foot = add(head, scale(n, (edge.high - edge.low) / LAND.ramp.fallen))
  const back = add(head, scale(n, -1.2))
  const off = (p: Vec2): number => fromSegment([back.x, back.z], [foot.x, foot.z], p)
  const F = FALLEN.half + FALLEN.clear
  if ((level.rooms ?? []).some((r) => off(r.mast.at) < F || r.hatches.some((h) => [h.at, ...(h.stall === undefined && h.fence === 'whole' ? [h.gate.at] : [])].some((p) => off(p) < F)))) return null
  if (g.land.crossings.some((x) => [0, 0.25, 0.5, 0.75, 1].map((t) => ({ x: x.a.x + (x.b.x - x.a.x) * t, z: x.a.z + (x.b.z - x.a.z) * t })).some((p) => off(p) < x.half + FALLEN.half + 0.6))) return null
  // Nor on to what is not taken away: a hut, a deck's legs, a wreck.
  const span = { min: { x: Math.min(back.x, foot.x) - F, z: Math.min(back.z, foot.z) - F }, max: { x: Math.max(back.x, foot.x) + F, z: Math.max(back.z, foot.z) + F } }
  if (collidersIn(netOf(level).world.set, span, (s) => s.blocksMove && !isEdge(s) && !stays(s) && inTheWay(s, edge!.low, edge!.high - edge!.low + HEIGHTS.you.crouch)).some((s) => [0, 0.2, 0.4, 0.6, 0.8, 1].some((t) => signedDistance(s.shape, { x: back.x + (foot.x - back.x) * t, z: back.z + (foot.z - back.z) * t }).distance < FALLEN.half))) return null
  if (g.land.ways.some((w) => w.kind === 'steps' && w.at.some(([x, z]) => off({ x, z }) < w.half + FALLEN.half + 0.6))) return null
  return { head, foot, edge }
}

/** What more has to be opened of a night so laid; null when it can be finished, or nothing more helps. */
export function toOpen(level: BreachLevel, park: ParkState, risk: RiskRecord | undefined, had: Opened): Opened | null {
  const { land } = level
  const w = walksOf(level)
  const net = netOf(level)
  const lost = sentTo(level).filter((g) => !isReached(level, w.seen, onGround(level, g.at), g.within))
  const held = heldIn(level, net, w)
  if (lost.length === 0 && held.length === 0) return null
  const keys = new Set(breachScenery(level, park, risk).entities.filter((e) => e.asset.startsWith('plant.') || e.asset.startsWith('prop.') || e.asset === 'fence.broken').map((e) => e.key))
  const g = land === undefined ? null : groundOf(land)
  const edges = g?.edges ?? []
  const falls = new Map<string, ReturnType<typeof fallenAt>>()
  const prices: Prices = {
    solid: (c) => {
      const [kind] = c.id.split(':')
      if (kind === 'land') return /^land:mark/.test(c.id) ? PRICE.mark : /^land:lamp/.test(c.id) ? PRICE.lamp : PRICE.stand
      if (kind === 'own') return PRICE.own
      if (kind === 'seen' || kind === 'torn' || kind === 'hide') return keys.has(sceneryKey(c)) ? PRICE.scenery : null
      if (/^prop\.(jeep|crate):/.test(c.id)) return PRICE.body
      return kind === 'groundFence' && !c.id.includes(':gate:') ? PRICE.fence : null
    },
    climb: (c) => {
      if (g === null) return null
      const key = `${c.from.x},${c.from.z},${c.to.x},${c.to.z}`
      let f = falls.get(key)
      if (f === undefined) falls.set(key, (f = fallenAt(level, g, edges, c, (s) => prices.solid(s) !== null)))
      return f === null ? null : PRICE.wall
    },
  }
  const more = { land: new Set(had.land), gone: new Set(had.gone), solids: new Set(had.solids), own: new Set(had.own), ramps: [...had.ramps], fills: [...had.fills], raised: new Set(had.raised), struck: had.struck, levelled: had.levelled }
  const leaveOut = (c: Collider): void => {
    const [kind] = c.id.split(':')
    if (kind === 'land') more.land.add(landId(c))
    else if (kind === 'own') more.own.add(ownId(c))
    else if (kind === 'seen' || kind === 'torn' || kind === 'hide') more.gone.add(sceneryKey(c))
    else more.solids.add(c.id)
  }
  const ways = [...lost.map((q) => wayThrough(level, w.seen, endsOf(level, q), false, prices)), ...held.map((h) => wayThrough(level, h.pen === undefined ? w.back : w.home, h.nodes.map((n) => net.cell[n]!), true, prices))]
  for (const way of ways) {
    way?.solids.forEach(leaveOut)
    for (const c of way?.climbs ?? []) {
      const f = falls.get(`${c.from.x},${c.from.z},${c.to.x},${c.to.z}`)!
      if (more.ramps.some((r) => distance({ x: r.head[0], z: r.head[1] }, f.head) < 2)) continue
      more.ramps.push({ id: `opened:${more.ramps.length}`, pit: land!.pits.find((p) => p.pen !== undefined && p.pen === f.edge.pen)?.id ?? 'cut', head: [f.head.x, f.head.z, f.edge.high], foot: [f.foot.x, f.foot.z, f.edge.low], half: FALLEN.half, fallen: true })
      // What stood where it came down lies under it.
      const box = { min: { x: Math.min(f.head.x, f.foot.x) - 3, z: Math.min(f.head.z, f.foot.z) - 3 }, max: { x: Math.max(f.head.x, f.foot.x) + 3, z: Math.max(f.head.z, f.foot.z) + 3 } }
      for (const s of collidersIn(net.world.set, box, (q) => q.id.startsWith('land:') && prices.solid(q) !== null)) if ([0, 0.25, 0.5, 0.75, 1].some((t) => signedDistance(s.shape, { x: f.head.x + (f.foot.x - f.head.x) * t, z: f.head.z + (f.foot.z - f.head.z) * t }).distance < FALLEN.half + 0.4)) leaveOut(s)
    }
  }
  const size = (o: Opened): number => o.land.size + o.gone.size + o.solids.size + o.own.size + o.ramps.length + o.fills.length + o.raised.size
  if (size(more) > size(had)) return more
  // Nothing helps: the lane he is held in is level there, as it is by day. Before the pens are asked: held ground by a pen's gate is the lane's fault as often as the pen's.
  const squares = lanesShut(level, net, held).filter((c) => !had.levelled.has(c))
  if (squares.length > 0) return { ...NOTHING_OPENED, raised: had.raised, struck: had.struck, levelled: new Set([...had.levelled, ...squares]) }
  // Or the pen it is about comes up out of the ground, and its keepers' gate opens on the level.
  for (const pen of pensShut(level, net, lost, held)) more.raised.add(pen)
  if (more.raised.size > had.raised.size) return { ...NOTHING_OPENED, raised: more.raised, struck: had.struck, levelled: had.levelled }
  // A slot no wider than he is, which nothing opens: something stands in it.
  if (land !== undefined) for (const { nodes } of held) if (nodes.length <= SLOT.nodes && nodes.every((n) => n < net.cols * net.rows)) more.fills.push(filled(level, nodes.map((n) => nodeCentre(net, n)), more.fills.length))
  if (size(more) > size(had)) return more
  // Nor is it the pen's ground: what bars its gate stands there for good.
  const barred = gatesBarred(level, net, lost, held).filter((h) => !had.struck.get(h.pen)?.some((p) => distance(p, h.gate.at) < 0.1))
  return barred.length === 0 ? null : { ...NOTHING_OPENED, raised: had.raised, levelled: had.levelled, struck: new Map([...had.struck, ...barred.map((h) => [h.pen, [...(had.struck.get(h.pen) ?? []), h.gate.at]] as const)]) }
}

/** How far from a keepers' gate held ground is still its court. */
const COURT = 8
/** The sunk pens whose gate or hatch is shut off, or which one gets into, or into the court of, and not out of. */
function pensShut(level: BreachLevel, net: Net, lost: readonly Goal[], held: readonly HeldNodes[]): PenId[] {
  const sunk = (level.rooms ?? []).flatMap((r) => r.hatches).filter((h) => level.land?.pits.some((p) => p.pen === h.pen && p.y < 0) === true)
  return shutOf(sunk, net, lost, held).map((h) => h.pen)
}
/** Those of these pens whose gate or hatch is shut off, or which one gets into, or into the ground before their gate, and not out of. */
const shutOf = (of: readonly ZoneHatch[], net: Net, lost: readonly Goal[], held: readonly HeldNodes[]): ZoneHatch[] => [
  ...lost.flatMap((g) => of.filter((h) => h.pen === g.pen)),
  ...held.filter((h) => h.nodes.length > SLOT.nodes).flatMap(({ nodes, pen }) => of.find((h) => h.pen === pen) ?? of.find((h) => nodes.some((n) => distance(nodeCentre(net, n), h.gate.outside) < COURT)) ?? []),
]
/** The pens so shut whose keepers' gate may hang elsewhere: that of a house's own, or one laid by hand, may not. */
const gatesBarred = (level: BreachLevel, net: Net, lost: readonly Goal[], held: readonly HeldNodes[]): ZoneHatch[] =>
  [...new Set(shutOf((level.rooms ?? []).flatMap((r) => r.hatches).filter((h) => h.stall === undefined && h.fence === 'whole' && level.houses?.gates[h.pen] === undefined), net, lost, held))]

/**
 * The squares of his sunk lanes that one gets down into and not up out of. A lane has its ends and its steps, laid as it is dug; what is stood on it after that knows nothing of them: a deck by a pen, whose square is
 * his walk's and a lane's both, stood on the lane's floor with its stair and its board across it, and the walk's bridge along the lane lay over the end where it comes up (the landing of island 18, 2026-12-28).
 */
function lanesShut(level: BreachLevel, net: Net, held: readonly HeldNodes[]): number[] {
  const on = (p: Vec2): number[] => { const c = cellOfWorld(p, level.cellWorldMetres); return c === null ? [] : [c] }, lanes = new Set((level.land?.ways ?? []).filter((w) => w.kind === 'road').flatMap((w) => w.at.flatMap(([x, z]) => on({ x, z }))))
  return [...new Set(held.filter((h) => h.pen === undefined && h.nodes.length > SLOT.nodes).flatMap(({ nodes }) => nodes.map((n) => nodeCentre(net, n)).filter((p) => p.y < -LAND.stepUp).flatMap(on)))].filter((c) => lanes.has(c))
}

/** Ground this small is a slot; how far what stands in one goes past it, how high it comes over the wall, and its least height, where no wall is near. */
const SLOT = { nodes: 8, past: 0.4, over: 0.25, least: 1.3 } as const
/** In a pen a boulder, in the keepers' yards and roads two of the stores' boxes, one on the other. */
function filled(level: BreachLevel, slot: readonly Spot[], n: number): LandStand {
  const at = { x: slot.reduce((s, p) => s + p.x, 0) / slot.length, z: slot.reduce((s, p) => s + p.z, 0) / slot.length }
  const rim = Math.max(...[-1.5, 0, 1.5].flatMap((x) => [-1.5, 0, 1.5].map((z) => groundAt(level, { x: at.x + x, z: at.z + z }))))
  const inPen = level.land!.pits.some((p) => p.pen !== undefined && at.x > p.box.min.x && at.x < p.box.max.x && at.z > p.box.min.z && at.z < p.box.max.z)
  return { id: `opened:fill:${n}`, kind: inPen ? 'rock' : 'crates', at, radius: SLOT.past + Math.max(...slot.map((p) => distance(p, at))), top: Math.max(SLOT.least, rim - slot[0]!.y + SLOT.over), yaw: inPen ? at.x + at.z : 0 }
}

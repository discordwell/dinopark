/**
 * The land world laid on a night (src/contract/land.ts): the switch (`withLand`, the test door's `&world=land` over
 * `&way=map&room=1`), what it takes off the flat night inside its rim, and the planting and rock it scatters between the ways.
 */
import type { Actor, BreachState } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { LandLevel, LandPit, LandStand } from '../../contract/land.ts'
import type { BreachLevel, LevelPack } from '../../contract/level.ts'
import type { SiteCell } from '../../contract/ids.ts'
import { COMPACT_GROUND, COMPACT_ROUNDS, COMPACT_STANDS, COMPACT_THINGS, HAHA, MOUTH, PENS, YARD } from '../data/landCompact.ts'
import { LAND } from '../data/land.ts'
import { SITE } from '../data/scale.ts'
import { distance, forward, type Vec2 } from '../geom/vec2.ts'
import { atan2, cos, sin } from '../geom/exactMath.ts'
import { shapeBounds, type Collider, type Shape } from '../geom/shapes.ts'
import { cellCentreWorld } from '../ids.ts'
import { feedingSpot, indexInPack } from '../breach/animals/spawn.ts'
import { penSquare } from '../breach/roomPlace.ts'
import { standing } from './walk.ts'
import { alongWay, groundOf, hash, insideRim, sampleAt, sideOf } from './ground.ts'

/** The land of the reference park `compact`, or null for a level it was not drawn for. */
export function landOf(level: BreachLevel): LandLevel | null {
  const cells = (pen: number) => level.animals.find((a) => (a.pen as number) === pen)?.cells
  const drawn = [PENS.gallimimus, PENS.raptors, PENS.dilophosaurus].map((id) => ({ id, cells: cells(id) }))
  if (level.room === undefined || drawn.some((p) => p.cells === undefined || !level.room!.hatches.some((h) => (h.pen as number) === p.id))) return null
  const m = level.cellWorldMetres
  const pits: LandPit[] = [
    ...drawn.map((p) => ({ id: `pen:${p.id}`, box: penSquare(p.cells!, m), y: -LAND.cutMetres, round: 0, pen: p.id as never })),
    { id: 'yard', ...YARD },
    { id: 'mouth', ...MOUTH },
    // The diplodocus's paddock stands level: guests look over its fence.
    { id: `pen:${PENS.diplodocus}`, box: penSquare(cells(PENS.diplodocus)!, m), y: 0, round: 0, pen: PENS.diplodocus as never },
  ]
  const flat = level.room.hatches.flatMap((h) => [h.at, h.gate.inside])
  const bare: LandLevel = { ...COMPACT_GROUND, pits, level: flat, stands: COMPACT_STANDS, things: COMPACT_THINGS, rounds: COMPACT_ROUNDS, haha: HAHA }
  return { ...bare, stands: [...COMPACT_STANDS, ...scattered(bare)] }
}

/** How far a thing's body reaches from its middle, metres. */
const bodyReach = (t: LandLevel['things'][number]): number => {
  const b = LAND.things[t.asset]
  return b === null ? 1 : b.half + b.radius
}

/** A stand's reach from its middle, metres. */
const reachOf = (s: Pick<LandStand, 'radius' | 'half'>): number => (s.half ?? 0) + s.radius

/**
 * What stands on the land besides what was put down by hand: along every way something to get behind every few metres, on one
 * side and then the other, and over the banks and in the pens planting, rock and trees where the ground leaves room. None on
 * a way, at a wall's edge, at a place guests stand, or on a round. The same land always gets the same.
 */
function scattered(land: LandLevel): LandStand[] {
  const g = groundOf(land)
  const out: LandStand[] = []
  const rings = land.rounds.map((r) => ({ at: [...r.ring, r.ring[0]!].map((p) => [p.x, p.z, 0] as const) }))
  /** Whether a thing fits: `own`, the way it stands beside, whose middle it keeps its own distance from. */
  const free = (s: Pick<LandStand, 'at' | 'radius' | 'half' | 'yaw'>, own: string | null): boolean => {
    const { at: p } = s
    if (!insideRim(land.rim, p)) return false
    // Its spine, a metre at a time.
    const n = Math.ceil(s.half ?? 0)
    const u = { x: cos(s.yaw), z: -sin(s.yaw) }
    const spine = Array.from({ length: 2 * n + 1 }, (_, i) => ({ x: p.x + (u.x * (i - n) * (s.half ?? 0)) / Math.max(1, n), z: p.z + (u.z * (i - n) * (s.half ?? 0)) / Math.max(1, n) }))
    /** Every point of it at least `metres` clear of something. */
    const clear = (metres: number, to: (q: Vec2) => number): boolean => spine.every((q) => to(q) >= metres + s.radius)
    const road = land.ways.some((w) => w.id === own && w.kind === 'road')
    if (!clear(road ? 0.15 : 0.7, (q) => Math.abs(sampleAt(g, q.x, q.z).out))) return false
    if (rings.some((r) => !clear(0.75, (q) => alongWay(r, q.x, q.z).d))) return false
    if (land.ways.some((w) => w.id !== own && !clear(own === null ? w.half + 0.1 : w.half * 0.6, (q) => alongWay(w, q.x, q.z).d))) return false
    if (land.clearings.some((c) => distance(c.at, p) < c.radius - 1.5)) return false
    if (land.level.some((l) => !clear(2.6, (q) => distance(l, q)))) return false
    if (land.lamps.some((l) => !clear(0.8, (q) => distance(l.at, q))) || land.crossings.some((c) => !clear(1.6, (q) => Math.min(distance(c.a, q), distance(c.b, q))))) return false
    if (land.things.some((t) => !clear(bodyReach(t) + 0.5, (q) => distance(t.at, q)))) return false
    return ![...land.stands, ...out].some((o) => !clear(reachOf(o) + 0.4, (q) => distance(o.at, q)))
  }
  // ---- beside the ways
  for (const w of land.ways) {
    if (w.kind === 'steps') continue
    const every = LAND.beside[w.kind]
    let left = every * 0.6
    let n = 0
    for (let k = 0; k + 1 < w.at.length; k++) {
      const [ax, az] = w.at[k]!
      const [bx, bz] = w.at[k + 1]!
      const l = Math.sqrt((bx - ax) * (bx - ax) + (bz - az) * (bz - az))
      const u = { x: (bx - ax) / l, z: (bz - az) / l }
      for (; left < l; left += every * (0.8 + 0.4 * hash(Math.round(ax * 7 + left * 3), Math.round(az * 7)))) {
        const p = { x: ax + u.x * left, z: az + u.z * left }
        const pick = hash(Math.round(p.x * 5), Math.round(p.z * 5) + 71)
        // Across the way from its edge, as a planter narrows a path: it breaks the sight along it.
        const across = atan2(-u.x, -u.z) + (pick - 0.5) * 0.5
        const { inner, ...s } = beside(w.kind, pick)
        const off = inner + s.radius + (s.half ?? 0)
        // One side, else the other, else nothing here.
        for (const side of n % 2 === 0 ? [1, -1] : [-1, 1]) {
          const at = { x: p.x - u.z * off * side, z: p.z + u.x * off * side }
          const yaw = s.half === undefined ? pick * 6.28 : across
          if (!free({ at, yaw, ...s }, w.id)) continue
          out.push({ id: `${s.kind}:${w.id}:${n}`, at, yaw, ...s })
          break
        }
        n++
      }
      left -= l
    }
  }
  // ---- over the banks and in the pens
  const every = 6
  for (let j = Math.ceil(land.bounds.min.z / every); j * every < land.bounds.max.z; j++) {
    for (let i = Math.ceil(land.bounds.min.x / every); i * every < land.bounds.max.x; i++) {
      const p = { x: (i + 0.1 + 0.8 * hash(i, j)) * every, z: (j + 0.1 + 0.8 * hash(i + 501, j)) * every }
      const pit = land.pits.find((q) => p.x > q.box.min.x && p.x < q.box.max.x && p.z > q.box.min.z && p.z < q.box.max.z)
      const pick = hash(i, j + 901)
      const radius = 1.1 + 0.9 * hash(i + 77, j + 33)
      const yaw = hash(i + 9, j + 5) * 6.28
      // In a sunk pen half as many; none in the yard, nor in the paddock that is only looked into.
      if (pit !== undefined && (pit.pen === undefined || pit.y === 0 || hash(i + 3, j + 311) > 0.55)) continue
      if (!free({ at: p, radius, yaw }, null)) continue
      if (pick > 0.86) out.push({ id: `tree:${i}:${j}`, kind: 'tree', at: p, radius: 0.34, top: 9, yaw })
      else if (pick < 0.58) out.push({ id: `thicket:${i}:${j}`, kind: 'thicket', at: p, radius: radius + 0.2, top: 1.5, yaw })
      else out.push({ id: `rock:${i}:${j}`, kind: 'rock', at: p, radius, top: 1 + radius * 0.75, yaw })
    }
  }
  return out
}

/** What is found beside a way of this kind, and how near the way's middle it comes: the guests' has stone seats, raised beds and rock, a track fallen trunks, a stream its boulders, a road the keepers' bales. */
function beside(kind: 'walk' | 'track' | 'road' | 'stream', pick: number): Pick<LandStand, 'kind' | 'radius' | 'half' | 'top'> & { readonly inner: number } {
  if (kind === 'walk') {
    if (pick < 0.28) return { kind: 'seat', radius: 0.3, half: 1.5, top: 1.02, inner: 1.7 }
    if (pick < 0.62) return { kind: 'bed', radius: 0.8, half: 1.6, top: 1.12, inner: 1.7 }
    return pick < 0.82 ? { kind: 'rock', radius: 1.05, top: 1.5, inner: 1.8 } : { kind: 'thicket', radius: 1.4, top: 1.45, inner: 1.7 }
  }
  if (kind === 'track') {
    if (pick < 0.38) return { kind: 'log', radius: 0.42, half: 1.9, top: 0.98, inner: 0.9 }
    return pick < 0.66 ? { kind: 'rock', radius: 1.1, top: 1.6, inner: 1 } : { kind: 'thicket', radius: 1.4, top: 1.5, inner: 0.9 }
  }
  if (kind === 'stream') return pick < 0.35 ? { kind: 'log', radius: 0.45, half: 1.8, top: 1.05, inner: 0.8 } : { kind: 'rock', radius: 0.95 + 0.4 * pick, top: 1.35 + 0.5 * pick, inner: 0.95 }
  return { kind: 'stack', radius: 0.95, top: 1.3, inner: 0.95 }
}

/** What stays of the flat night inside the rim: its buildings, the pens' fences, and what the way and the room put there. */
const KEPT = /^(stationBody|visitorCenter|lab|bunker|way:booth|way:gate|site|fence|gate):?/

function standsAs(level: BreachLevel, land: LandLevel): Collider[] {
  const g = groundOf(land)
  /** A round or long body on the ground, hiding what is behind it up to `top` over its foot (0: nothing). */
  const body = (id: string, at: Vec2, facing: number, half: number, radius: number, top: number): Collider => {
    const s = sampleAt(g, at.x, at.z)
    const foot = s.out < 0 ? s.floor : s.top
    const u = { x: cos(facing), z: -sin(facing) }
    const shape: Shape = half === 0
      ? { kind: 'circle', center: at, radius }
      : { kind: 'wall', a: { x: at.x - u.x * half, z: at.z - u.z * half }, b: { x: at.x + u.x * half, z: at.z + u.z * half }, thickness: radius * 2 }
    return { id: `land:${id}`, shape, blocksMove: true, blocksSight: top > 0, ...(top > 0 ? { top: foot + top } : {}) }
  }
  return [
    ...land.stands.flatMap((s) => (s.kind === 'thicket' ? [] : [body(s.id, s.at, s.yaw, s.half ?? 0, s.kind === 'rock' ? s.radius * 0.92 : s.radius, s.top)])),
    ...land.things.flatMap((t) => {
      const b = LAND.things[t.asset]
      return b === null ? [] : [body(t.id, t.at, t.facing, b.half, b.radius, b.top)]
    }),
    ...level.room!.hatches.map((h, i) => {
      const to = forward(h.facing)
      return body(`hatch:${i}`, { x: h.at.x + to.x * LAND.hatch.back, z: h.at.z + to.z * LAND.hatch.back }, atan2(-to.x, -to.z), LAND.hatch.half, LAND.hatch.radius, LAND.hatch.top)
    }),
    body('mast', level.room!.mast.at, 0, 0, LAND.mast, 0),
    ...land.lamps.map((l, i) => body(`lamp:${i}`, l.at, 0, 0, LAND.post, 0)),
  ]
}

/**
 * The night with its land (`&world=land`), or the act as it was where the land was not drawn for it (any park but compact, a
 * night without the map or the room). Called at the door, before the opening is over.
 */
export function withLand(act: BreachAct): BreachAct {
  const { level } = act
  if (level.way === undefined || level.room === undefined) return act
  const land = landOf(level)
  if (land === null) return act
  const m = level.cellWorldMetres
  const middle = (c: Collider): Vec2 => {
    const b = shapeBounds(c.shape)
    return { x: (b.min.x + b.max.x) / 2, z: (b.min.z + b.max.z) / 2 }
  }
  const touches = (c: Collider): boolean => {
    const b = shapeBounds(c.shape)
    return [middle(c), b.min, b.max, { x: b.min.x, z: b.max.z }, { x: b.max.x, z: b.min.z }].some((p) => insideRim(land.rim, p))
  }
  const opened = (c: Collider): boolean => {
    const [kind, pen] = c.id.split(':')
    if (kind !== 'fence' && kind !== 'gate') return false
    const sides = land.haha.find((h) => (h.pen as number) === Number(pen))?.sides
    const pit = land.pits.find((p) => p.pen !== undefined && (p.pen as number) === Number(pen))
    return sides !== undefined && pit !== undefined && !c.id.endsWith(':keeper') && sides.includes(sideOf(pit, middle(c)))
  }
  const rim: Collider[] = land.rim.map((a, i) => ({ id: `rim:${i}`, shape: { kind: 'wall', a, b: land.rim[(i + 1) % land.rim.length]!, thickness: 0.8 }, blocksMove: true, blocksSight: false }))
  const kept = level.geometry.colliders.filter((c) => (KEPT.test(c.id) || !touches(c)) && !opened(c))
  // The pairs that walk their round here, and every other pack that fed inside the rim put out of it, over the river to the east.
  const walks = new Set(land.rounds.map((r) => r.pack as number))
  let far = 0
  const packs: LevelPack[] = level.packs.map((p) => {
    const holder = level.room!.hatches.some((h) => h.holder?.pack === p.id)
    if (holder) return p
    const from = p.at ?? cellCentreWorld(p.cell, m)
    if (walks.has(p.id as number)) return p
    if (from.x < land.bounds.min.x || from.x > land.bounds.max.x || from.z < land.bounds.min.z || from.z > land.bounds.max.z) return p
    const { at: _at, ...rest } = p
    return { ...rest, cell: FAR_CELLS[far++ % FAR_CELLS.length]! as SiteCell }
  })
  const relays = level.relays.map((r) => (insideRim(land.rim, r.box) ? { ...r, box: { x: 700, z: 460 }, lamps: [] } : r))
  const inRim = (cell: SiteCell): boolean => insideRim(land.rim, cellCentreWorld(cell, m))
  const way = {
    ...level.way,
    named: level.way.named.filter((n) => n.kind !== 'sensor' || !insideRim(land.rim, n.at)),
    ...(level.way.signs === undefined ? {} : { signs: level.way.signs.filter((s) => s.place !== 'sensor' || !insideRim(land.rim, s.at)) }),
    ...(level.way.lamps === undefined ? {} : { lamps: level.way.lamps.filter((c) => !inRim(c)) }),
  }
  const laid: BreachLevel = { ...level, way, land, relays, packs, geometry: { ...level.geometry, colliders: [...kept, ...rim, ...standsAs(level, land)] } }
  const place = <S extends Pick<BreachState, 'actors' | 'player' | 'tick'>>(s: S): S => ({
    ...s,
    player: { ...s.player, land: standing(laid, s.player)! },
    actors: s.actors.map((a) => {
      const pack = a.pack === null ? undefined : packs.find((p) => p.id === a.pack)
      const moved = pack === undefined || (pack === level.packs.find((p) => p.id === a.pack) && !walks.has(pack.id as number)) ? a : { ...a, at: feedingSpot(laid, pack, indexInPack(laid, a), s.tick) }
      return footed(laid, moved)
    }),
  })
  const b = act.breach
  return { ...act, level: laid, breach: { ...place(b), save: { ...b.save, snapshot: place(b.save.snapshot) } } }
}

/** Open cells far from the zone, for the packs that fed in it (site cells of `compact`, east of the river's bend). */
const FAR_CELLS: readonly number[] = [[27, 13], [25, 13], [27, 14], [24, 15], [26, 16], [28, 17], [25, 18], [28, 12]].map(([x, y]) => x! + y! * SITE.width)

/** An animal put down on the land: its feet where the ground is. */
export function footed<A extends Pick<Actor, 'at'>>(level: BreachLevel, a: A): A {
  if (level.land === undefined) return a
  const s = sampleAt(groundOf(level.land), a.at.x, a.at.z)
  return { ...a, foot: s.out < 0 ? s.floor : s.top }
}

/**
 * The land world laid on a night (src/contract/land.ts): the switch (`withLand`, the test door's `&world=land` over
 * `&way=map&room=1`), what it takes off the flat night inside its rim, and the planting and rock it scatters between the ways.
 */
import type { Actor, BreachState } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { LandLevel, LandPit, LandStand } from '../../contract/land.ts'
import type { BreachLevel, LevelPack } from '../../contract/level.ts'
import type { SiteCell } from '../../contract/ids.ts'
import { COMPACT_GROUND, COMPACT_ROUNDS, COMPACT_STANDS, HAHA, PENS, YARD } from '../data/landCompact.ts'
import { LAND } from '../data/land.ts'
import { SITE } from '../data/scale.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { shapeBounds, type Collider } from '../geom/shapes.ts'
import { cellCentreWorld } from '../ids.ts'
import { feedingSpot, indexInPack } from '../breach/animals/spawn.ts'
import { penSquare } from '../breach/roomPlace.ts'
import { standing } from './walk.ts'
import { alongWay, groundOf, noise, sampleAt, sideOf } from './ground.ts'

/** Whether a point lies inside the closed line `rim`. */
export function insideRim(rim: readonly Vec2[], p: Vec2): boolean {
  let inside = false
  for (let i = 0, j = rim.length - 1; i < rim.length; j = i++) {
    const [a, b] = [rim[i]!, rim[j]!]
    if (a.z > p.z !== b.z > p.z && p.x < ((b.x - a.x) * (p.z - a.z)) / (b.z - a.z) + a.x) inside = !inside
  }
  return inside
}

/** The land of the reference park `compact`, or null for a level it was not drawn for. */
export function landOf(level: BreachLevel): LandLevel | null {
  const cells = (pen: number) => level.animals.find((a) => (a.pen as number) === pen)?.cells
  const drawn = [PENS.gallimimus, PENS.raptors, PENS.dilophosaurus].map((id) => ({ id, cells: cells(id) }))
  if (level.room === undefined || drawn.some((p) => p.cells === undefined || !level.room!.hatches.some((h) => (h.pen as number) === p.id))) return null
  const m = level.cellWorldMetres
  const pits: LandPit[] = [
    ...drawn.map((p) => ({ id: `pen:${p.id}`, box: penSquare(p.cells!, m), y: -LAND.cutMetres, round: 0, pen: p.id as never })),
    { id: 'yard', ...YARD },
    // The diplodocus's paddock stands level: guests look over its fence.
    { id: `pen:${PENS.diplodocus}`, box: penSquare(cells(PENS.diplodocus)!, m), y: 0, round: 0, pen: PENS.diplodocus as never },
  ]
  const bare: LandLevel = { ...COMPACT_GROUND, pits, stands: COMPACT_STANDS, rounds: COMPACT_ROUNDS, haha: HAHA }
  return { ...bare, stands: [...COMPACT_STANDS, ...scattered(bare)] }
}

/**
 * The planting: over every bank and along every way a clump or a boulder about every seven metres, where the ground leaves
 * room; none on a way, in a cut, at a place guests stand, or on a round. The same land always gets the same planting.
 */
function scattered(land: LandLevel): LandStand[] {
  const g = groundOf(land)
  const out: LandStand[] = []
  const every = 6
  const onRound = (p: Vec2): boolean => land.rounds.some((r) => r.ring.some((a, i) => {
    const b = r.ring[(i + 1) % r.ring.length]!
    return alongWay({ at: [[a.x, a.z, 0], [b.x, b.z, 0]] }, p.x, p.z).d < 2.6
  }))
  for (let j = Math.ceil(land.bounds.min.z / every); j * every < land.bounds.max.z; j++) {
    for (let i = Math.ceil(land.bounds.min.x / every); i * every < land.bounds.max.x; i++) {
      const p = { x: (i + 0.15 + 0.7 * noise(i * 7.3 + 0.5, j * 3.1)) * every, z: (j + 0.15 + 0.7 * noise(i * 2.7, j * 9.7 + 0.5)) * every }
      if (!insideRim(land.rim, p) || onRound(p)) continue
      const { top, out: clear } = sampleAt(g, p.x, p.z)
      const pick = noise(i * 5.9 + 11, j * 4.3 + 7)
      const radius = 1.1 + 0.9 * noise(i * 1.7 + 3, j * 8.1)
      if (clear < radius + 0.6 || top < -0.4) continue
      if (land.ways.some((w) => alongWay(w, p.x, p.z).d < w.half + radius * (w.kind === 'walk' ? 1 : 0.8) + 0.2)) continue
      if (land.clearings.some((c) => distance(c.at, p) < c.radius + 1)) continue
      if (land.lamps.some((l) => distance(l.at, p) < radius + 1.2) || land.crossings.some((c) => distance(c.a, p) < 4 || distance(c.b, p) < 4)) continue
      if ([...land.stands, ...out].some((s) => distance(s.at, p) < s.radius + radius + 0.7)) continue
      const yaw = noise(i * 3.3, j * 6.1) * 6.28
      if (pick < 0.62) out.push({ id: `thicket:${i}:${j}`, kind: 'thicket', at: p, radius: radius + 0.2, top: 1.5, yaw })
      else if (pick < 0.86) out.push({ id: `rock:${i}:${j}`, kind: 'rock', at: p, radius, top: 1 + radius * 0.75, yaw })
    }
  }
  return out
}

/** What stays of the flat night inside the rim: its buildings, the pens' fences, and what the way and the room put there. */
const KEPT = /^(stationBody|visitorCenter|lab|bunker|way:booth|way:gate|site|fence|gate):?/

function standsAs(land: LandLevel): Collider[] {
  const g = groundOf(land)
  return land.stands.flatMap((s): Collider[] => {
    if (s.kind === 'thicket') return []
    const { top, floor, out } = sampleAt(g, s.at.x, s.at.z)
    const foot = out < 0 ? floor : top
    const shape = { kind: 'circle' as const, center: s.at, radius: s.kind === 'rock' ? s.radius * 0.92 : s.radius }
    return [{ id: `land:${s.id}`, shape, blocksMove: true, blocksSight: true, top: foot + s.top }]
  })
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
  const laid: BreachLevel = { ...level, way, land, relays, packs, geometry: { ...level.geometry, colliders: [...kept, ...rim, ...standsAs(land)] } }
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

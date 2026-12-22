/**
 * Unit `breach-core`, lane/room, 2026-12-20. Prototype 1 of docs/design/09-zones-and-screens.md (section 14 step 7; R188
 * (2)): one zone's room behind the map's night (src/contract/room.ts). The switch (`withRoom`, the test door's `&room=1`
 * with `&way=map` and nothing else), the level's things (`roomLevelOf`), walking below (`walkBelow`) and one tick of the
 * room's own rules (`stepRoom`): the keeper's gates, the hatches and their wheels, the room and its lever.
 */
import type { BreachState, FirstPersonInput, PlayerState } from '../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import type { PackId, PenId, SiteCell, Tick } from '../../contract/ids.ts'
import type { BreachLevel, LevelPack } from '../../contract/level.ts'
import type { PenHold, RoomHatch, RoomLevel, RoomNight } from '../../contract/room.ts'
import type { Collider } from '../geom/shapes.ts'
import { HOLDER, KEEPER_GATE, ROOM, ROOM_ZONE } from '../data/room.ts'
import { SITE, TICK_SECONDS } from '../data/scale.ts'
import { SPECIES } from '../data/species.ts'
import { add, distance, dot, forward, scale, sub, type Bounds, type Vec2 } from '../geom/vec2.ts'
import { cellAt, cellCentreWorld, cellX, cellY } from '../ids.ts'
import { tunnelsOf } from './zones.ts'
import { gateInside, type Door } from '../../level/geometry.ts'
import { mend } from './hits.ts'
import { withBodies } from './bodies.ts'
import { feedingSpot, indexInPack } from './animals/spawn.ts'
import { doorsMoved } from './roomDoors.ts'
import { inTheRoom, penSquare } from './roomPlace.ts'
import * as exact from '../geom/exactMath.ts'

/** Whether the level is laid for the room (`withRoom`): the one question every rule asks of it. */
export const roomOn = (level: Pick<BreachLevel, 'room'>): level is BreachLevel & { readonly room: RoomLevel } => level.room !== undefined

/** The yaw that looks from `from` toward `to` (PlayerState.yaw: 0 faces north, -z; positive turns left). */
export const yawTo = (from: Vec2, to: Vec2): number => exact.atan2(-(to.x - from.x), -(to.z - from.z))

const ticks = (seconds: number): number => Math.round(seconds / TICK_SECONDS)

// ---------------------------------------------------------------- the level

const middleOf = (b: Bounds): Vec2 => ({ x: (b.min.x + b.max.x) / 2, z: (b.min.z + b.max.z) / 2 })
const clampTo = (p: Vec2, b: Bounds): Vec2 => ({ x: Math.min(b.max.x, Math.max(b.min.x, p.x)), z: Math.min(b.max.z, Math.max(b.min.z, p.z)) })
const shrink = (b: Bounds, by: number): Bounds => ({ min: { x: b.min.x + by, z: b.min.z + by }, max: { x: b.max.x - by, z: b.max.z - by } })

/** 09 section 4: the quarters of the site (ROOM_ZONE), world bounds. */
function quarters(m: number): Bounds[] {
  const w = (SITE.width * m) / ROOM_ZONE.across
  const h = (SITE.height * m) / ROOM_ZONE.down
  const out: Bounds[] = []
  for (let j = 0; j < ROOM_ZONE.down; j++) for (let i = 0; i < ROOM_ZONE.across; i++) out.push({ min: { x: i * w, z: j * h }, max: { x: (i + 1) * w, z: (j + 1) * h } })
  return out
}

/** A pen's middle lies in a quarter by the half-open rule, so a middle on a line between two belongs to one of them. */
const inQuarter = (p: Vec2, q: Bounds): boolean => p.x >= q.min.x && p.x < q.max.x && p.z >= q.min.z && p.z < q.max.z

/** The kinds a pen's holder may be, most dangerous first (09 section 15: "The held pen is the zone's most dangerous animal"). */
const HOLDER_KINDS: readonly string[] = ['velociraptor', 'dilophosaurus']

/**
 * The prototype's things, from the level at the cut: the zone (the quarter whose pens are most), its room under the mast
 * nearest its pens' middle, each pen's hatch, tunnel and keeper's gate, and which pen is held, which out. Also the
 * packs moved: the holder into its pen, and any other pack that fed inside one of the zone's pens out of it.
 */
export function roomLevelOf(act: Pick<BreachAct, 'park' | 'level'>): { readonly room: RoomLevel; readonly packs: readonly LevelPack[] } | null {
  const { park, level } = act
  const m = level.cellWorldMetres
  const pens = level.animals.filter((a) => a.state !== 'headline' && a.pen !== level.bigOne?.pen)
  const door = cellCentreWorld(level.door, m)
  const zones = quarters(m)
    .map((q) => ({ q, pens: pens.filter((p) => inQuarter(middleOf(penSquare(p.cells, m)), q)) }))
    .sort((a, b) => b.pens.length - a.pens.length || distance(middleOf(a.q), door) - distance(middleOf(b.q), door))
  const zone = zones[0]
  if (zone === undefined || zone.pens.length === 0) return null
  const zonePens = [...zone.pens].sort((a, b) => a.pen - b.pen)
  const allPenCells = new Set(level.animals.flatMap((a) => a.cells))

  // The pens' packs: a pen's own pack is one whose cause is its fence (generate.ts causeOf).
  const ownPacks = (pen: PenId): LevelPack[] => level.packs.filter((p) => p.cause.kind === 'fence' && p.cause.pen === pen)
  const hunterPens = zonePens.filter((p) => HOLDER_KINDS.includes(p.species) && p.state === 'loose' && ownPacks(p.pen).length > 0)
    .sort((a, b) => HOLDER_KINDS.indexOf(a.species) - HOLDER_KINDS.indexOf(b.species) || a.pen - b.pen)
  const held = hunterPens[0]
  const out = hunterPens.find((p) => p !== held)
  const holdOf = (pen: PenId): PenHold => (pen === held?.pen ? 'held' : pen === out?.pen ? 'out' : 'kept')

  // The mast: the open cell of the zone outside every pen nearest its pens' middle; the room under it.
  const mids = zonePens.map((p) => middleOf(penSquare(p.cells, m)))
  const centre = { x: mids.reduce((s, p) => s + p.x, 0) / mids.length, z: mids.reduce((s, p) => s + p.z, 0) / mids.length }
  const open = new Set(['open', 'path', 'forest'])
  const mastCell = level.grid
    .map((kind, c) => ({ c: c as SiteCell, kind }))
    .filter(({ c, kind }) => open.has(kind) && !allPenCells.has(c) && c !== level.door && inQuarter(cellCentreWorld(c, m), zone.q))
    .sort((a, b) => distance(cellCentreWorld(a.c, m), centre) - distance(cellCentreWorld(b.c, m), centre) || a.c - b.c)[0]?.c
  if (mastCell === undefined) return null
  const at = cellCentreWorld(mastCell, m)
  const roomBox: Bounds = { min: sub(at, ROOM.half), max: add(at, ROOM.half) }

  const moved = new Map<PackId, LevelPack>()
  const hatches: RoomHatch[] = zonePens.map((p) => {
    const sq = penSquare(p.cells, m)
    const hatch = clampTo(clampTo(at, sq), shrink(sq, ROOM.hatchInsetMetres))
    const pen = park.pens.find((x) => x.id === p.pen)!
    const gate = keeperGate(sq, hatch, mainGate(gateInside(park, pen), m), m)
    const hold = holdOf(p.pen)
    const base: RoomHatch = { pen: p.pen, hold, at: hatch, facing: yawTo(hatch, at), mouth: clampTo(hatch, roomBox), gate }
    if (hold !== 'held') return base
    // 09 rule 3: the pen's own pack nearest it walks its fence.
    const pack = ownPacks(p.pen).sort((a, b) => distance(cellCentreWorld(a.cell, m), middleOf(sq)) - distance(cellCentreWorld(b.cell, m), middleOf(sq)) || a.id - b.id)[0]!
    const inner = shrink(sq, HOLDER.insetMetres)
    const ring = [inner.min, { x: inner.max.x, z: inner.min.z }, inner.max, { x: inner.min.x, z: inner.max.z }]
    const large = SPECIES[p.species].breach.role.kind === 'large'
    moved.set(pack.id, { ...pack, cell: p.cells[0]!, behaviour: 'feeding', at: ring[0]! })
    return { ...base, holder: { pack: pack.id, ring, roundSeconds: large ? HOLDER.roundSeconds.large : HOLDER.roundSeconds.pack } }
  })
  // Branch home/room-art: each tunnel leaves the room square to a wall, clear of its corners, and turns once at most (home/rooms' tunnelsOf).
  const ways = tunnelsOf(roomBox, hatches.map((h) => h.at))
  const joined = hatches.map((h, i): RoomHatch => ({ ...h, ...ways[i]! }))
  // Any other pack that fed inside a pen of the zone goes out of it, to the nearest open cell outside every pen: the pens
  // are fenced now, and only the holder is inside one.
  const zoneCells = new Set(zonePens.flatMap((p) => p.cells))
  for (const pack of level.packs) {
    if (moved.has(pack.id) || !zoneCells.has(pack.cell)) continue
    const from = cellCentreWorld(pack.cell, m)
    const to = level.grid
      .map((kind, c) => ({ c: c as SiteCell, kind }))
      .filter(({ c, kind }) => open.has(kind) && !allPenCells.has(c) && c !== mastCell)
      .sort((a, b) => distance(cellCentreWorld(a.c, m), from) - distance(cellCentreWorld(b.c, m), from) || a.c - b.c)[0]!.c
    const { at: _at, ...rest } = pack
    moved.set(pack.id, { ...rest, cell: to })
  }
  const room: RoomLevel = { zone: zone.q, room: { at, half: ROOM.half }, mast: { at, cell: mastCell }, lever: leverOf(at, joined.map((h) => h.mouth)), hatches: joined }
  return { room, packs: level.packs.map((p) => moved.get(p.id) ?? p) }
}

/**
 * The lever's panel stands against the middle of one of the room's walls, the one whose middle is farthest from every
 * tunnel's mouth (the hand's walk, 2026-12-20: against the north wall it stood in the mouth of pen 2's tunnel); you stand
 * ROOM.leverOffWallMetres before it, facing it. Ties go north, south, west, east.
 */
export function leverOf(at: Vec2, mouths: readonly Vec2[]): RoomLevel['lever'] {
  const { x: hx, z: hz } = ROOM.half
  const off = ROOM.leverOffWallMetres
  const walls = [
    { wall: { x: at.x, z: at.z - hz }, at: { x: at.x, z: at.z - hz + off }, facing: 0 },
    { wall: { x: at.x, z: at.z + hz }, at: { x: at.x, z: at.z + hz - off }, facing: Math.PI },
    { wall: { x: at.x - hx, z: at.z }, at: { x: at.x - hx + off, z: at.z }, facing: Math.PI / 2 },
    { wall: { x: at.x + hx, z: at.z }, at: { x: at.x + hx - off, z: at.z }, facing: -Math.PI / 2 },
  ]
  const clear = (p: Vec2): number => Math.min(Infinity, ...mouths.map((m) => distance(m, p)))
  const best = walls.reduce((a, b) => (clear(b.wall) > clear(a.wall) + 1e-9 ? b : a))
  return { at: best.at, facing: best.facing }
}

/** The middle of a pen's big gate on its fence line, and the fence's outward direction there. */
export function mainGate(door: Door, m: number): { readonly at: Vec2; readonly out: Vec2 } {
  const a = cellCentreWorld(door.inside, m)
  const b = cellCentreWorld(door.outside, m)
  return { at: { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }, out: { x: Math.sign(b.x - a.x), z: Math.sign(b.z - a.z) } }
}

/**
 * The keeper's gate: on the side of the pen's square nearest the hatch, at the hatch's foot on it, moved along the fence
 * clear of the big gate when it stands on the same side (KEEPER_GATE.clearOfGateMetres).
 */
function keeperGate(sq: Bounds, hatch: Vec2, big: { readonly at: Vec2; readonly out: Vec2 }, m: number): RoomHatch['gate'] {
  const sides = [
    { out: { x: 0, z: -1 }, d: hatch.z - sq.min.z },
    { out: { x: 0, z: 1 }, d: sq.max.z - hatch.z },
    { out: { x: -1, z: 0 }, d: hatch.x - sq.min.x },
    { out: { x: 1, z: 0 }, d: sq.max.x - hatch.x },
  ].sort((a, b) => a.d - b.d)
  const side = sides[0]!.out
  const alongX = side.z !== 0
  const fixed = alongX ? (side.z < 0 ? sq.min.z : sq.max.z) : side.x < 0 ? sq.min.x : sq.max.x
  const lo = (alongX ? sq.min.x : sq.min.z) + KEEPER_GATE.widthMetres
  const hi = (alongX ? sq.max.x : sq.max.z) - KEEPER_GATE.widthMetres
  let along = Math.min(hi, Math.max(lo, alongX ? hatch.x : hatch.z))
  if (big.out.x === side.x && big.out.z === side.z) {
    const g = alongX ? big.at.x : big.at.z
    if (Math.abs(along - g) < KEEPER_GATE.clearOfGateMetres) {
      const up = g + KEEPER_GATE.clearOfGateMetres
      const down = g - KEEPER_GATE.clearOfGateMetres
      along = up <= hi && (Math.abs(up - along) <= Math.abs(down - along) || down < lo) ? up : down
    }
  }
  // The whole gate in one cell's edge of the fence, so one edge holds its gap.
  const k = Math.floor(along / m)
  along = Math.min((k + 1) * m - KEEPER_GATE.widthMetres, Math.max(k * m + KEEPER_GATE.widthMetres, along))
  const at = alongX ? { x: along, z: fixed } : { x: fixed, z: along }
  return { at, facing: yawTo(at, add(at, side)), inside: add(at, scale(side, -KEEPER_GATE.stepMetres)), outside: add(at, scale(side, KEEPER_GATE.stepMetres)) }
}

/**
 * The zone's pens fenced whole as a held pen's is (src/level/geometry.ts), whatever their animal did: the big gate shut
 * (`gate:<pen>:shut`), the keeper's gate a gap in the fence, shut (`fence:<pen>:keeper`) unless the pen is out. 09 rule 10:
 * "Fences and gates stand in every state". Whatever the level stood at the pen's fence before (an open gate's piers and
 * leaves) goes.
 */
export function zoneFences(act: Pick<BreachAct, 'park' | 'level'>, room: Pick<RoomLevel, 'hatches'>): Collider[] {
  const { park, level } = act
  const m = level.cellWorldMetres
  const T = 0.3
  const out: Collider[] = []
  const wall = (id: string, a: Vec2, b: Vec2): void => {
    out.push({ id, shape: { kind: 'wall', a, b, thickness: T }, blocksMove: true, blocksSight: false })
  }
  const glass = (c: SiteCell | null): boolean => c !== null && level.grid[c] === 'glass'
  for (const h of room.hatches) {
    const cells = level.animals.find((a) => a.pen === h.pen)!.cells
    const own = new Set(cells)
    const door = gateInside(park, park.pens.find((p) => p.id === h.pen)!)
    for (const c of cells) {
      if (glass(c)) continue
      const x = cellX(c)
      const y = cellY(c)
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const n = cellAt(x + dx, y + dy)
        if ((n !== null && own.has(n)) || glass(n)) continue
        const ex = dx > 0 ? (x + 1) * m : x * m
        const ez = dy > 0 ? (y + 1) * m : y * m
        const [a, b] = dx !== 0 ? [{ x: ex, z: y * m }, { x: ex, z: (y + 1) * m }] : [{ x: x * m, z: ez }, { x: (x + 1) * m, z: ez }]
        const id = `fence:${h.pen}:${c}:${n ?? 'edge'}`
        if (c === door.inside && n === door.outside) {
          // The big gate, shut, in its gap (as geometry.ts lays a held pen's).
          const mid = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }
          const u = scale(sub(b, a), 1 / distance(a, b))
          const half = 3
          wall(`fence:${h.pen}:gate:a`, a, sub(mid, scale(u, half)))
          wall(`fence:${h.pen}:gate:b`, add(mid, scale(u, half)), b)
          wall(`gate:${h.pen}:shut`, sub(mid, scale(u, half)), add(mid, scale(u, half)))
          continue
        }
        // The keeper's gate's gap, where its middle lies on this edge.
        const g = h.gate.at
        const onEdge = Math.abs(dot(sub(g, a), { x: -(b.z - a.z), z: b.x - a.x })) / distance(a, b) < 1e-6
        const t = dot(sub(g, a), sub(b, a)) / exact.square(distance(a, b))
        if (onEdge && t > 0 && t < 1) {
          const u = scale(sub(b, a), 1 / distance(a, b))
          const half = KEEPER_GATE.widthMetres / 2
          if (distance(a, g) > half) wall(`${id}:a`, a, sub(g, scale(u, half)))
          if (distance(b, g) > half) wall(`${id}:b`, add(g, scale(u, half)), b)
          if (h.hold !== 'out') wall(`fence:${h.pen}:keeper`, sub(g, scale(u, half)), add(g, scale(u, half)))
          continue
        }
        wall(id, a, b)
      }
    }
  }
  return out
}

/**
 * The night chosen at the test door (`&room=1` with `&way=map`): the room laid in the level, the zone's pens fenced, the
 * holder and the packs moved, the room's state begun. The plain address never calls it. Called on a night at its cut or
 * at the door (the opening not yet over); with no map's night, or no zone with a pen, it leaves the act as it is.
 */
export function withRoom(act: BreachAct, adjust: (room: RoomLevel) => RoomLevel = (room) => room): BreachAct {
  if (act.level.way === undefined) return act
  const laid = roomLevelOf(act)
  if (laid === null) return act
  const packs = laid.packs
  // Round eleven: the built world has the gates and hatches where its houses have them (levels.ts gatesForHouses).
  const room = adjust(laid.room)
  const zonePens = new Set(room.hatches.map((h) => h.pen as number))
  const kept = act.level.geometry.colliders.filter((c) => {
    const [kind, pen] = c.id.split(':')
    return !((kind === 'fence' || kind === 'gate') && zonePens.has(Number(pen)))
  })
  const level: BreachLevel = { ...act.level, room, packs, geometry: { ...act.level.geometry, colliders: [...kept, ...zoneFences(act, room)] } }
  // The pens' packs as the level now lays them (doorSnapshot spawns them so again after a lost night).
  const place = <S extends Pick<BreachState, 'actors' | 'tick'>>(s: S): S => ({
    ...s,
    actors: s.actors.map((a) => {
      const pack = a.pack === null ? undefined : packs.find((p) => p.id === a.pack)
      return pack === undefined || pack === act.level.packs.find((p) => p.id === a.pack) ? a : { ...a, at: feedingSpot(level, pack, indexInPack(level, a), s.tick) }
    }),
  })
  const b = act.breach
  const breach: BreachState = { ...place(b), save: { ...b.save, snapshot: place(b.save.snapshot) }, room: startRoom(room, b.tick) }
  // R212 (ruling S): the zone's pens stand whole and their packs move, so what stands at night is laid again with its bodies.
  return { ...act, level: withBodies(level, act.park, act.risk), breach }
}

/** The room's state at the start: every wheel unturned, every hatch shut, the lever up. */
export function startRoom(room: RoomLevel, tick: Tick): RoomNight {
  return { wheels: room.hatches.map(() => 0), hatches: room.hatches.map(() => ({ state: 'shut' as const, since: tick })), lever: 0, gates: room.hatches.map(() => null) }
}

// ---------------------------------------------------------------- the held pen (09 rule 3)

// ---------------------------------------------------------------- one tick

/** The hatch whose wheel or ladder you can work from where you stand: above, in its pen within reach; below, at its ladder's foot. */
export function hatchInReach(room: RoomLevel, player: PlayerState): number {
  let best = -1
  // Round eleven (src/contract/levels.ts): not from a deck over it.
  if ((player.feet ?? 0) > KEEPER_GATE.stepMetres) return best
  room.hatches.forEach((h, i) => {
    if (distance(player.at, h.at) > ROOM.reachMetres) return
    if (best < 0 || distance(player.at, h.at) < distance(player.at, room.hatches[best]!.at)) best = i
  })
  return best
}

/** The keeper's gate you are at, either side of it (above ground), or -1. */
function gateInReach(room: RoomLevel, player: PlayerState): number {
  if (player.underground !== null || (player.feet ?? 0) > KEEPER_GATE.stepMetres) return -1
  return room.hatches.findIndex((h) => distance(player.at, h.gate.at) <= KEEPER_GATE.reachMetres)
}

/** Whether you can work the lever from where you stand (in the room, before its panel). */
export const atLever = (room: RoomLevel, player: PlayerState): boolean => player.underground !== null && distance(player.at, room.lever.at) <= ROOM.machineReachMetres

/** Whether use held this tick works something of the room (the hands are on it: the gun does not fire). */
export function roomHolds(level: BreachLevel, b: Pick<BreachState, 'player' | 'room'>, use: boolean): boolean {
  if (!use || level.room === undefined || b.room === undefined) return false
  return hatchInReach(level.room, b.player) >= 0 || (atLever(level.room, b.player) && b.room.thrownAt === undefined)
}

/**
 * One tick of the room, after you moved (src/core/acts/breach.ts): `pressed` is use pressed this tick, `held` use held.
 *
 * - A keeper's gate: E at it, either side, puts you through it, a step past it (09 rule 2: it opens from either side). An
 *   out pen's stands bent open and is walked through.
 * - A hatch from its pen: E held turns its wheel (it keeps its turn when let go, 09 rule 2); turned, the hatch opens a
 *   hand's width; E held on ROOM.ajarSeconds, or pressed again, takes you down its ladder, and it shuts over you.
 * - A hatch from below: E at its ladder's foot opens it a hand's width at once; held on, or pressed again, takes you up
 *   into the pen, and it shuts behind you, its wheel still turned.
 * - The room: coming into it mends a hurt (09 rule 8); E held ROOM.leverSeconds before its panel throws the lever (kept
 *   when let go).
 */
export function stepRoom(level: BreachLevel, before: Pick<BreachState, 'player' | 'useHeld'>, b: BreachState, input: Pick<FirstPersonInput, 'use'>, events: GameEvent[]): BreachState {
  const room = level.room
  const night = b.room
  if (room === undefined || night === undefined) return b
  const tick = b.tick
  const held = input.use
  const pressed = held && !before.useHeld
  let player = b.player
  let n = night

  // A keeper's gate: through it, either way.
  const gate = pressed ? gateInReach(room, player) : -1
  if (gate >= 0) {
    const g = room.hatches[gate]!.gate
    const inside = distance(player.at, g.inside) < distance(player.at, g.outside)
    player = { ...player, at: inside ? g.outside : g.inside }
    n = { ...n, gates: n.gates.map((t, i) => (i === gate ? tick : t)) }
    events.push({ kind: 'keeperGate', hatch: gate, at: g.at })
  }

  // A hatch: its wheel, its hand's width, its ladder.
  const i = gate >= 0 ? -1 : hatchInReach(room, player)
  if (i >= 0 && held) {
    const h = room.hatches[i]!
    const below = player.underground !== null
    const hatch = n.hatches[i]!
    const wheel = n.wheels[i]!
    const set = (state: 'shut' | 'ajar'): void => {
      n = { ...n, hatches: n.hatches.map((x, k) => (k === i ? { state, since: tick } : x)) }
    }
    if (!below && wheel < ROOM.wheelSeconds) {
      const turned = upTo(ROOM.wheelSeconds, wheel)
      n = { ...n, wheels: n.wheels.map((w, k) => (k === i ? turned : w)) }
      events.push({ kind: 'wheel', hatch: i, share: turned / ROOM.wheelSeconds, at: h.at })
      if (turned === ROOM.wheelSeconds) {
        set('ajar')
        events.push({ kind: 'hatchAjar', hatch: i, at: h.at })
      }
    } else if (hatch.state === 'shut') {
      if (pressed) {
        set('ajar')
        events.push({ kind: 'hatchAjar', hatch: i, at: h.at })
      }
    } else if (pressed || tick - hatch.since >= ticks(ROOM.ajarSeconds)) {
      set('shut')
      if (below) {
        // Branch home/room-art: out on the side the lid faces, its keeper's gate, clear of the block (the hinge posts stand behind it).
        const into = add(h.at, scale(sub(h.gate.at, h.at), ROOM.upStepMetres / distance(h.at, h.gate.at)))
        player = { ...player, at: into, underground: null, inside: null }
        events.push({ kind: 'hatchUp', hatch: i, at: h.at })
      } else {
        player = { ...player, at: h.at, underground: h.pen, inside: null }
        events.push({ kind: 'hatchDown', hatch: i, at: h.at })
      }
    }
  }

  // Branch home/room-art: its doors, pushed open and swung to.
  doorsMoved(room, before.player, player, events)

  // The room: entered, it mends; the lever.
  const wasIn = before.player.underground !== null && inTheRoom(room, before.player.at)
  const isIn = player.underground !== null && inTheRoom(room, player.at)
  let s: BreachState = { ...b, player, room: n }
  if (isIn && !wasIn) {
    s = { ...s, room: { ...s.room!, enteredAt: tick } }
    events.push({ kind: 'roomEntered' })
  }
  if (isIn) {
    const mended = mend(s, true)
    s = mended.state
    events.push(...mended.events)
  }
  if (held && n.thrownAt === undefined && atLever(room, player)) {
    const lever = upTo(ROOM.leverSeconds, n.lever)
    const thrown = lever === ROOM.leverSeconds
    s = { ...s, room: { ...s.room!, lever, ...(thrown ? { thrownAt: tick } : {}) } }
    events.push(thrown ? { kind: 'leverThrown', at: room.lever.at } : { kind: 'leverHold', share: lever / ROOM.leverSeconds })
    // Branch home/room-art: the siren it winds, over the room (home/rooms' sounds; no animal of the prototype's minds it), and the town's gate answering.
    events.push(thrown ? { kind: 'allClear', zone: 0, at: room.mast.at, gate: level.way?.town.gate.at ?? room.mast.at, done: 1, needed: 1 } : { kind: 'clearSiren', zone: 0, share: lever / ROOM.leverSeconds, at: room.mast.at })
  }
  return s
}

/** One tick more of a hold toward `full` seconds, landing on `full` exactly (ticks of 1/30 s do not sum to it in floats). */
const upTo = (full: number, now: number): number => (now + TICK_SECONDS >= full - TICK_SECONDS / 2 ? full : now + TICK_SECONDS)

const wrapYaw = (a: number): number => exact.atan2(exact.sin(a), exact.cos(a))

/** 09 rule 7's window, from below: whether a living animal stands at hatch `i` (within ROOM.windowMetres of it, above). */
export function watched(level: BreachLevel, b: Pick<BreachState, 'actors'>, i: number): boolean {
  const h = level.room?.hatches[i]
  return h !== undefined && b.actors.some((a) => a.mode !== 'dead' && distance(a.at, h.at) <= ROOM.windowMetres)
}

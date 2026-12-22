/**
 * home/world-enclosure, 2026-12-22 (docs/design/10-release-quality.md section 3, way B): the night's ground laid as a real
 * zoo is built (src/contract/world.ts), on top of prototype 1's room (room.ts). `withWorld` takes the night's own dressing
 * off the region, stands the plan's pieces there with their bodies (ENCLOSURE, src/core/data/enclosure.ts) and puts its
 * pairs on their rounds. The test door's `&world=enclosure` calls it, with `&way=map&room=1`; nothing else does.
 */
import type { Actor, BreachState, Noise, PlayerState } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { SiteCell } from '../../contract/ids.ts'
import type { BreachLevel, LevelPack } from '../../contract/level.ts'
import type { WorldKind, WorldLevel, WorldProp, WorldRound, WorldRun } from '../../contract/world.ts'
import { ENCLOSURE, WORLD_GLASS, WORLD_PROPS, WORLD_ROOMS, WORLD_RUNS } from '../data/enclosure.ts'
import { PLAYER } from '../data/breach.ts'
import { KEEPER_GATE, ROOM_LOOK } from '../data/room.ts'
import * as exact from '../geom/exactMath.ts'
import { shapeBounds, type Collider, type Shape } from '../geom/shapes.ts'
import { add, distance, forward, scale, sub, type Bounds, type Vec2 } from '../geom/vec2.ts'
import { cellCentreWorld, cellOfWorld } from '../ids.ts'
import { feedingSpot, indexInPack } from './animals/spawn.ts'
import { inLeaves } from './player.ts'

/** The worlds the test door knows by name. */
export const WORLDS: readonly WorldKind[] = ['enclosure']

const within = (p: Vec2, b: Bounds, by = 0): boolean => p.x >= b.min.x - by && p.x <= b.max.x + by && p.z >= b.min.z - by && p.z <= b.max.z + by

/** Whether `p` stands on the ground the world lays, `by` metres beyond its edge counted in. */
export const inWorldRegion = (level: Pick<BreachLevel, 'world'>, p: Vec2, by = 0): boolean => level.world?.region.some((b) => within(p, b, by)) ?? false

/** The entity facing (local +Z turned toward +X) of a prop whose front faces `yaw` (as PlayerState.yaw). */
export const propFacing = (yaw: number): number => {
  const d = forward(yaw)
  return exact.atan2(d.x, d.z)
}

/** A point of a prop's own frame (x along its front, z out of it) in the world. */
export function onProp(p: Pick<WorldProp, 'at' | 'facing'>, x: number, z: number): Vec2 {
  const f = propFacing(p.facing)
  const [c, s] = [exact.cos(f), exact.sin(f)]
  return { x: p.at.x + x * c + z * s, z: p.at.z - x * s + z * c }
}

// ---------------------------------------------------------------- bodies

const wall = (a: Vec2, b: Vec2, thickness: number): Shape => ({ kind: 'wall', a, b, thickness })

/** The body of one run: a wall from end to end, or, for leaves, the rectangle they fill. */
export function runBody(r: WorldRun, i: number): Collider[] {
  const spec = WORLD_RUNS[r.kind]
  if (r.kind === 'glassOut') return []
  const id = `world:${r.kind}:${i}`
  if (spec.soft === true) {
    const h = r.thick / 2
    const alongX = r.a.z === r.b.z
    const min = { x: Math.min(r.a.x, r.b.x) - (alongX ? 0 : h), z: Math.min(r.a.z, r.b.z) - (alongX ? h : 0) }
    const max = { x: Math.max(r.a.x, r.b.x) + (alongX ? 0 : h), z: Math.max(r.a.z, r.b.z) + (alongX ? h : 0) }
    return [{ id, shape: { kind: 'box', min, max }, blocksMove: false, blocksSight: false, height: spec.height!, soft: true }]
  }
  return [{ id, shape: wall(r.a, r.b, r.thick), blocksMove: true, blocksSight: spec.height === undefined, ...(spec.height === undefined ? {} : { height: spec.height }), ...(spec.stops === undefined ? {} : { stops: spec.stops }) }]
}

/** The bodies of one prop: its box, or its own walls with their doorways. */
export function propBodies(p: WorldProp, i: number): Collider[] {
  const spec = WORLD_PROPS[p.kind]
  const id = (part: string): string => `world:${p.kind}:${i}${part}`
  const T = WORLD_ROOMS.wall
  const solid = (part: string, a: readonly [number, number], b: readonly [number, number], thickness: number, height?: number): Collider => ({
    id: id(part), shape: wall(onProp(p, ...a), onProp(p, ...b), thickness), blocksMove: true, blocksSight: height === undefined, ...(height === undefined ? {} : { height }),
  })
  const door = WORLD_ROOMS.doorMetres
  switch (p.kind) {
    case 'stall': {
      // Its counter to the public, its door in the back at one end.
      const [w, d] = spec.half!
      return [
        solid('#side:a', [-w, -d], [-w, d], T), solid('#side:b', [w, -d], [w, d], T),
        solid('#back', [-w, -d], [w - door - 0.35, -d], T), solid('#jamb', [w - 0.35, -d], [w, -d], T),
        solid('#counter', [-w, d - 0.25], [w, d - 0.25], 0.5, WORLD_ROOMS.counterHeight),
      ]
    }
    case 'shed': {
      // A door in its front and one in its back: a keeper walks through it.
      const [w, d] = spec.half!
      const h = door / 2
      return [
        solid('#side:a', [-w, -d], [-w, d], T), solid('#side:b', [w, -d], [w, d], T),
        solid('#front:a', [-w, d], [-h, d], T), solid('#front:b', [h, d], [w, d], T),
        solid('#back:a', [-w, -d], [-h, -d], T), solid('#back:b', [h, -d], [w, -d], T),
      ]
    }
    case 'egg': {
      // A shell, open toward its front.
      const r = spec.half![0]
      const at = (k: number): readonly [number, number] => [r * exact.sin((k * Math.PI) / 4), r * exact.cos((k * Math.PI) / 4)]
      return [1, 2, 3, 4, 5, 6].map((k) => solid(`#${k}`, at(k), at(k + 1), 0.25))
    }
    case 'staffGate':
      // Six metres between its posts: shut (variant 0), or rolled half back (1).
      return p.variant === 0 ? [solid('', [-3, 0], [3, 0], 0.3)] : [solid('', [-3, 0], [0, 0], 0.3)]
    case 'chute': {
      // Four metres of the wall: a hole at its foot, its flap hanging. Only who crouches gets through.
      const h = 0.65
      return [
        solid('#a', [-2, 0], [-h - 0.15, 0], 0.5), solid('#b', [h + 0.15, 0], [2, 0], 0.5),
        { id: id('#hole'), shape: wall(onProp(p, -h, 0), onProp(p, h, 0), 0.5), blocksMove: true, blocksSight: true, stops: 'upright' },
      ]
    }
    case 'ribs':
      return [-1.7, 0, 1.7].flatMap((z, k) => [-3.9, 3.9].map((x): Collider => ({ id: id(`#${k}${x < 0 ? 'a' : 'b'}`), shape: { kind: 'circle', center: onProp(p, x, z), radius: 0.42 }, blocksMove: true, blocksSight: false })))
    case 'sail':
      return [[-3.05, -2.7], [3.05, -2.9], [2.85, 2.8], [-2.95, 2.7]].map(([x, z], k): Collider => ({ id: id(`#${k}`), shape: { kind: 'circle', center: onProp(p, x!, z!), radius: 0.12 }, blocksMove: true, blocksSight: false }))
    default: {
      if (spec.half === null) return []
      const [w, d] = spec.half
      // Its long side a wall as thick as its short one.
      const along = w >= d
      const r = Math.min(w, d)
      const reach = Math.max(w, d) - r
      return [solid('', along ? [-reach, 0] : [0, -reach], along ? [reach, 0] : [0, reach], 2 * r, spec.height)]
    }
  }
}

/** The bars either side of a keeper's gate, drawn with it (gate.wicket's eight metres): a walk stops at them, an eye does not. */
function wicketSides(level: BreachLevel): Collider[] {
  const half = ROOM_LOOK.wicketSpanMetres / 2
  const gap = KEEPER_GATE.widthMetres / 2
  return (level.room?.hatches ?? []).flatMap((h) => {
    const u = forward(h.gate.facing + Math.PI / 2)
    return [-1, 1].map((s): Collider => ({ id: `fence:${h.pen}:wicket:${s}`, shape: wall(add(h.gate.at, scale(u, s * gap)), add(h.gate.at, scale(u, s * half)), 0.3), blocksMove: true, blocksSight: false }))
  })
}

/** What of the night's own still stands on the world's ground: the site's edge, the river, the post, the station, the gate. */
const STAYS = /^(site|water|bunker|way:booth|way:gate|stationBody|signBoard:station|strongpoint|visitorCenter|lab|fence:\d+:keeper)/

/** The river with the bridge's way left out of it (the only water the world's ground meets). */
function bridged(c: Collider, world: Pick<WorldLevel, 'runs'>): Collider[] {
  const rails = world.runs.filter((r) => r.kind === 'bridge')
  if (!c.id.startsWith('water:') || c.shape.kind !== 'box' || rails.length < 2) return [c]
  const xs = rails.map((r) => r.a.x)
  const [x0, x1] = [Math.min(...xs), Math.max(...xs)]
  const { min, max } = c.shape
  const mid = rails[0]!.a.z + (rails[0]!.b.z - rails[0]!.a.z) / 2
  if (min.x >= x1 || max.x <= x0 || min.z > mid || max.z < mid) return [c]
  return [{ ...c, shape: { kind: 'box', min, max: { x: x0, z: max.z } } }, { ...c, id: `${c.id}:b`, shape: { kind: 'box', min: { x: x1, z: min.z }, max } }]
}

const middle = (c: Collider): Vec2 => {
  const b = shapeBounds(c.shape)
  return { x: (b.min.x + b.max.x) / 2, z: (b.min.z + b.max.z) / 2 }
}

// ---------------------------------------------------------------- laying it

/** Whom each round is walked by: of its species, the pair nearest its `near` that no other round and no held pen has. */
function roundsOf(level: BreachLevel): WorldRound[] {
  const taken = new Set((level.room?.hatches ?? []).flatMap((h) => (h.holder === undefined ? [] : [h.holder.pack as number])))
  return ENCLOSURE.rounds.flatMap(({ species, near, round, begins, after }) => {
    const pack = level.packs
      .filter((p) => p.species === species && !taken.has(p.id))
      .sort((a, b) => distance(cellCentreWorld(a.cell, level.cellWorldMetres), near) - distance(cellCentreWorld(b.cell, level.cellWorldMetres), near) || a.id - b.id)[0]
    if (pack === undefined) return []
    taken.add(pack.id)
    return [{ pack: pack.id, round, begins, ...(after === undefined ? {} : { after }) }]
  })
}

/** The night chosen at the test door (`&world=enclosure`): as it is, if it has no room or the plan is not of its park. */
export function withWorld(act: BreachAct, kind: WorldKind | undefined): BreachAct {
  if (kind === undefined || act.level.room === undefined || act.level.way === undefined) return act
  // The plan is drawn by hand for one zone of one park (compact's south-west): known by where its room stands.
  if (distance(act.level.room.mast.at, ENCLOSURE.mast) > 1) return act
  const m = act.level.cellWorldMetres
  const world: WorldLevel = { kind, region: ENCLOSURE.region, runs: ENCLOSURE.runs, props: ENCLOSURE.props, ground: ENCLOSURE.ground, lamps: ENCLOSURE.lamps, rounds: roundsOf(act.level) }
  // The held pair walks the half of its pen its glass and its gate look on: the whole of it at 09's fifty seconds is a run.
  const room = { ...act.level.room, hatches: act.level.room.hatches.map((h) => (h.holder === undefined ? h : { ...h, holder: { ...h.holder, ring: ENCLOSURE.heldRound.ring, roundSeconds: ENCLOSURE.heldRound.seconds } })) }
  const laid: BreachLevel = { ...act.level, room, world }

  // The packs: those on a round at its first stop; any other that fed on this ground goes to the nearest open ground outside it.
  const open = new Set(['open', 'path', 'forest'])
  const pens = new Set(act.level.animals.flatMap((a) => a.cells))
  const packs = act.level.packs.map((p): LevelPack => {
    const round = world.rounds.find((r) => r.pack === p.id)
    if (round !== undefined) {
      const at = round.round[round.begins]!.at
      return { ...p, cell: cellOfWorld(at, m)!, at, behaviour: 'feeding' }
    }
    const held = act.level.room!.hatches.some((h) => h.holder?.pack === p.id)
    const from = cellCentreWorld(p.cell, m)
    if (held || !inWorldRegion(laid, from, m / 2)) return p
    const to = act.level.grid
      .map((k, c) => ({ c: c as SiteCell, k }))
      .filter(({ c, k }) => open.has(k) && !pens.has(c) && !inWorldRegion(laid, cellCentreWorld(c, m), m / 2) && !act.level.packs.some((q) => q.cell === c))
      .sort((a, b) => distance(cellCentreWorld(a.c, m), from) - distance(cellCentreWorld(b.c, m), from) || a.c - b.c)[0]
    if (to === undefined) return p
    const { at: _at, ...rest } = p
    return { ...rest, cell: to.c }
  })

  const kept = act.level.geometry.colliders.filter((c) => STAYS.test(c.id) || !inWorldRegion(laid, middle(c))).flatMap((c) => bridged(c, world))
  const bodies = [...world.runs.flatMap(runBody), ...world.props.flatMap(propBodies), ...wicketSides(laid)]
  const groundSpeed = act.level.geometry.groundSpeed.map((s, c) => (inWorldRegion(laid, cellCentreWorld(c as SiteCell, m)) ? 1 : s))
  const way = act.level.way
  const level: BreachLevel = {
    ...laid,
    packs,
    // R228: no lit sign and no box in the open. A job's box on this ground is put away in the site's far corner, where nobody walks.
    relays: act.level.relays.map((r) => (inWorldRegion(laid, r.box) ? { ...r, box: { x: act.level.geometry.bounds.max.x - 1, z: act.level.geometry.bounds.max.z - 1 } } : r)),
    way: { ...way, signs: (way.signs ?? []).filter((s) => s.place !== 'sensor'), named: way.named.filter((n) => n.kind !== 'sensor' && !(n.kind === 'penGate' && inWorldRegion(laid, n.at))) },
    geometry: { ...act.level.geometry, colliders: [...kept, ...bodies], groundSpeed },
  }
  const b = act.breach
  const place = <T extends Pick<BreachState, 'actors'>>(s: T): T => ({
    ...s,
    actors: s.actors.map((a): Actor => {
      const pack = a.pack === null ? undefined : packs.find((p) => p.id === a.pack)
      if (pack !== undefined && level.room!.hatches.some((h) => h.holder?.pack === pack.id)) return { ...a, at: feedingSpot(level, pack, indexInPack(level, a), b.tick) }
      if (pack === undefined || pack === act.level.packs.find((p) => p.id === a.pack)) return a
      const round = world.rounds.find((r) => r.pack === a.pack)
      const i = indexInPack(level, a)
      if (round === undefined) return { ...a, at: add(cellCentreWorld(pack.cell, m), { x: i * 2 - 1, z: 0 }) }
      // Begun on its way to its next stop, the second of it behind the first.
      const leg = (round.begins + 1) % round.round.length
      const [from, to] = [round.round[round.begins]!.at, round.round[leg]!.at]
      const back = scale(sub(from, to), (i * 1.5) / distance(from, to))
      return { ...a, at: add(from, back), onRound: { leg, wait: 0 } }
    }),
  })
  return { ...act, level, breach: { ...place(b), save: { ...b.save, snapshot: place(b.save.snapshot) } } }
}

/** Whether `p` stands on a broken front's glass. */
export const onGlass = (level: Pick<BreachLevel, 'world'>, p: Vec2): boolean => level.world?.ground.some((g) => g.kind === 'glass' && within(p, g.area)) ?? false

/** The noise of a stride over broken glass: none crouched, none standing still. */
export function glassUnderfoot(level: BreachLevel, before: Pick<PlayerState, 'walkedMetres'>, player: PlayerState): Noise[] {
  if (level.world === undefined || player.stance === 'crouch' || player.underground !== null || !onGlass(level, player.at)) return []
  if (Math.floor(player.walkedMetres / PLAYER.strideMetres) === Math.floor(before.walkedMetres / PLAYER.strideMetres)) return []
  return [{ kind: 'sprint', at: player.at, cells: WORLD_GLASS.heardMetres / level.cellWorldMetres }]
}

/** What a step falls on besides the ground, for its sound: glass, or the leaves you push through. */
export function underfoot(level: BreachLevel, player: Pick<PlayerState, 'at' | 'underground'>): 'glass' | 'leaves' | null {
  if (player.underground !== null) return null
  if (onGlass(level, player.at)) return 'glass'
  return inLeaves(level, player.at) ? 'leaves' : null
}

/**
 * home/world-enclosure, 2026-12-22: the enclosure's ground in the first-person frame (src/contract/world.ts,
 * src/core/breach/world.ts): each run laid in whole bays with a joint over its corners, each patch of leaves in two-metre
 * squares, each prop where its body stands, and the night's own dressing off the ground the world lays. Without
 * `BreachLevel.world` every function here gives back what it was given.
 */
import type { AssetName } from '../../contract/asset-names.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import type { Actor, BreachState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { EntityView, OpeningMoment } from '../../contract/view.ts'
import type { PropKind, RunKind, WorldRun } from '../../contract/world.ts'
import { inWorldRegion, propFacing } from '../breach/world.ts'
import { holderOf } from '../breach/roomPlace.ts'
import { roundWalked } from '../breach/animals/step.ts'
import { PROWL } from '../data/enclosure.ts'
import { distance, lerp, type Vec2 } from '../geom/vec2.ts'
import * as exact from '../geom/exactMath.ts'
import { entity, v3 } from './parkPlan.ts'

const RUN_ASSET: Readonly<Record<Exclude<RunKind, 'bed' | 'bamboo'>, AssetName>> = {
  rock: 'world.rock', parapet: 'world.parapet', hedge: 'world.hedge', board: 'world.board', glass: 'world.glass', glassOut: 'world.glass', slip: 'world.slip', bridge: 'world.bridge',
}
/** How many looks each has, for its bays to be told apart. */
const LOOKS: Readonly<Partial<Record<AssetName, number>>> = { 'world.rock': 4, 'world.rock.joint': 3, 'world.parapet': 2, 'world.hedge': 2, 'world.board': 3, 'world.bed': 4, 'world.bamboo': 2 }

const PROP_ASSET: Readonly<Record<PropKind, AssetName>> = {
  skip: 'world.skip', pallets: 'world.pallets', cart: 'world.cart', tank: 'world.tank', stall: 'world.stall', shed: 'world.shed', control: 'world.control', egg: 'world.egg',
  boulder: 'world.boulder', staffGate: 'world.gate.staff', chute: 'world.chute', bales: 'world.bales', sail: 'world.sail', ribs: 'world.ribs', bulb: 'world.lamp.bulb', sign: 'prop.sign.exhibit', bench: 'prop.bench', bin: 'prop.bin', yardLamp: 'world.lamp.yard', wallLamp: 'world.lamp.wall', counter: 'world.barrow', trace: 'world.trace', puddle: 'world.puddle', palm: 'plant.areca', tree: 'plant.sea-almond', meat: 'world.meat', log: 'world.log',
}

/** The look a piece at `p` wears, the same every night: spread over the ground, not repeated along a wall. */
const lookOf = (asset: AssetName, p: Vec2): number => {
  const n = LOOKS[asset] ?? 1
  const k = Math.floor(p.x * 1.7) * 7 + Math.floor(p.z * 1.3) * 13
  return ((k % n) + n) % n
}

/** A quarter turn, and a nudge off the grid, for the leaves' squares. */
const spin = (p: Vec2): number => ((Math.floor(p.x * 3) * 5 + Math.floor(p.z * 3) * 11) % 8) * (Math.PI / 4)

function bays(r: WorldRun, i: number): EntityView[] {
  const len = distance(r.a, r.b)
  const out: EntityView[] = []
  if (r.kind === 'bed' || r.kind === 'bamboo') {
    const asset: AssetName = r.kind === 'bed' ? 'world.bed' : 'world.bamboo'
    const alongX = r.a.z === r.b.z
    const [w, d] = alongX ? [len, r.thick] : [r.thick, len]
    const mid = lerp(r.a, r.b, 0.5)
    const [nx, nz] = [Math.max(1, Math.round(w / 2)), Math.max(1, Math.round(d / 2))]
    for (let j = 0; j < nz; j++) for (let k = 0; k < nx; k++) {
      const p = { x: mid.x - w / 2 + ((k + 0.5) * w) / nx, z: mid.z - d / 2 + ((j + 0.5) * d) / nz }
      out.push(entity(`world:${i}:${k}:${j}`, asset, v3(p.x, 0, p.z), { variant: lookOf(asset, p), facing: spin(p) }))
    }
    return out
  }
  const asset = RUN_ASSET[r.kind]
  const wide = assetSpec(asset).size[0]
  const n = Math.max(1, Math.round(len / wide))
  const facing = exact.atan2(-(r.b.z - r.a.z), r.b.x - r.a.x)
  for (let k = 0; k < n; k++) {
    const p = lerp(r.a, r.b, (k + 0.5) / n)
    const variant = r.kind === 'glassOut' ? 2 : r.kind === 'glass' ? ((r.variant + k) % 5 === 1 ? 1 : 0) : lookOf(asset, p) + (r.kind === 'board' ? 0 : 0)
    out.push(entity(`world:${i}:${k}`, asset, v3(p.x, 0, p.z), { facing, length: len / n, variant }))
  }
  return out
}

/** What stands still on the world's ground. */
export function worldScenery(level: BreachLevel): EntityView[] {
  const world = level.world
  if (world === undefined) return []
  const out: EntityView[] = world.runs.flatMap(bays)
  // A joint over every end of rock and hedge, one where two meet.
  const seen = new Set<string>()
  for (const r of world.runs) {
    if (r.joint !== true || (r.kind !== 'rock' && r.kind !== 'hedge')) continue
    for (const p of [r.a, r.b]) {
      const key = `${r.kind}:${Math.round(p.x * 2)}:${Math.round(p.z * 2)}`
      if (seen.has(key)) continue
      seen.add(key)
      const asset: AssetName = r.kind === 'rock' ? 'world.rock.joint' : 'world.hedge.joint'
      out.push(entity(`world:joint:${key}`, asset, v3(p.x, 0, p.z), { variant: lookOf(asset, p), facing: spin(p) }))
    }
  }
  // The bridge's planks, between its two sides.
  const rails = world.runs.filter((r) => r.kind === 'bridge')
  if (rails.length === 2) {
    const [a, b] = [lerp(rails[0]!.a, rails[1]!.a, 0.5), lerp(rails[0]!.b, rails[1]!.b, 0.5)]
    const n = Math.max(1, Math.round(distance(a, b) / 4))
    for (let k = 0; k < n; k++) {
      const p = lerp(a, b, (k + 0.5) / n)
      out.push(entity(`world:deck:${k}`, 'world.bridge.deck', v3(p.x, 0.02, p.z), { facing: exact.atan2(-(b.z - a.z), b.x - a.x), length: distance(a, b) / n }))
    }
  }
  world.props.forEach((p, i) => {
    const asset = PROP_ASSET[p.kind]
    out.push(entity(`world:prop:${i}`, asset, v3(p.at.x, 0, p.at.z), { facing: propFacing(p.facing), variant: p.variant }))
  })
  const FLOOR = { paving: 0, concrete: 1, earth: 2, glass: 3 } as const
  world.ground.forEach((g, i) => {
    const [w, d] = [g.area.max.x - g.area.min.x, g.area.max.z - g.area.min.z]
    const [nx, nz] = [Math.max(1, Math.round(w / 4)), Math.max(1, Math.round(d / 4))]
    // Two patches that cross lie a hair apart, or they would flicker through each other.
    const y = 0.002 * (i % 7)
    for (let j = 0; j < nz; j++) for (let k = 0; k < nx; k++)
      out.push(entity(`world:floor:${i}:${k}:${j}`, 'world.ground', v3(g.area.min.x + ((k + 0.5) * w) / nx, y, g.area.min.z + ((j + 0.5) * d) / nz), { variant: FLOOR[g.kind] }))
  })
  return out
}

/** The pens the world walls itself: nothing of their own fences, gates and floors is drawn. */
const walled = (level: BreachLevel): ReadonlySet<number> => new Set((level.room?.hatches ?? []).map((h) => h.pen as number))

const FLOORS_KEPT = new Set(['ground.park', 'ground.water', 'ground.coast', 'ground.suburb'])

/** Whether the night's own `e` still stands under a world: off its ground, or one of the places it keeps. */
export function standsOffWorld(level: BreachLevel, e: EntityView): boolean {
  if (level.world === undefined) return true
  if (/^(room:|station:|building:|way:|opening|water|bank)/.test(e.key)) return true
  const pen = /^pen:(\d+):(?:fence:(\w+))?/.exec(e.key)
  if (pen !== null) {
    if (walled(level).has(Number(pen[1]))) return false
    // A pen beside its ground: the sides the world's own walls stand along.
    if (pen[2] !== undefined && inWorldRegion(level, e.at, 0.5)) return false
    if (pen[2] !== undefined && e.length !== null) {
      const half = e.length / 2
      const along = { x: exact.cos(e.facing), z: -exact.sin(e.facing) }
      return ![-0.98, -0.75, -0.5, 0.5, 0.75, 0.98].some((s) => inWorldRegion(level, { x: e.at.x + along.x * half * s, z: e.at.z + along.z * half * s }, 0.5))
    }
  }
  if (FLOORS_KEPT.has(e.asset)) return true
  return !inWorldRegion(level, e.at, 1.5)
}

/** The scenery's records off the world's ground: its pens' exhibits, its cables. */
export const penOffWorld = (level: BreachLevel, pen: number): boolean => level.world === undefined || !walled(level).has(pen)

/** A prowling or a held pair at its walk: the clip its feet are in (step.ts prowling), or null for any other animal and mode. */
export function prowlClip(level: BreachLevel, b: Pick<BreachState, 'actors'>, a: Actor): 'walk' | 'listen' | null {
  if (level.world === undefined || a.mode !== 'feeding') return null
  if (holderOf(level, a.pack) !== undefined) return 'walk'
  if (roundWalked(level, a.pack, false) === null) return null
  const lead = b.actors.find((x) => x.pack === a.pack && x.mode === 'feeding')
  return (lead?.onRound?.wait ?? 0) > 0 ? 'listen' : 'walk'
}

/** The call a pair gives as it comes to each of its stops: once a stop, where the first of it stands. */
export function prowlCalls(level: BreachLevel, b: Pick<BreachState, 'actors' | 'tick' | 'player'>): OpeningMoment[] {
  return (level.world?.rounds ?? []).flatMap((r) => {
    const lead = b.actors.find((x) => x.pack === r.pack && x.mode === 'feeding')
    const wait = lead?.onRound?.wait ?? 0
    if (lead === undefined || wait === 0 || distance(lead.at, b.player.at) > PROWL.calledMetres) return []
    return [{ key: `prowl:${r.pack}:${(b.tick as number) + wait}`, cue: { sound: 'animal.call' as const, at: v3(lead.at.x, 0, lead.at.z), volume: 0.55 } }]
  })
}

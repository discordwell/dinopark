/**
 * The coordinating session's ruling F (2026-12-20, R199): the checkpoint's booth, the wrecked helicopters and the town's
 * gate stop a walk. Before it a player walked through all three (docs/play/night-step-21 to -23). What a player meets
 * now: walking at any of them stops at its face; and nothing they must reach (the counter where control comes back, the
 * radio, the place to stand at the gate, a job's lever, a rack) is walled in by one.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import { advanceBreach } from '../acts/breach.ts'
import { PLAYER } from '../data/breach.ts'
import { MAP_LIE } from '../data/mapNight.ts'
import { TICK_HZ } from '../data/scale.ts'
import { nightOf } from '../frontback/night.ts'
import { signedDistance } from '../geom/shapes.ts'
import { distance, forward, sub, dot, type Vec2 } from '../geom/vec2.ts'
import { atTheDoor } from '../testing/cut.ts'
import { referencePark, REFERENCE_PARK_NAMES } from '../testing/referenceParks.ts'
import { blockerKindOf } from '../../level/geometry.ts'
import { builtWayPark } from '../testing/wayParks.ts'
import { withWay } from './mapNight.ts'
import { rackPoint } from './power.ts'
import { wrapAngle } from './player.ts'

const yawTo = (from: Vec2, to: Vec2): number => Math.atan2(-(to.x - from.x), -(to.z - from.z))

function night(name: (typeof REFERENCE_PARK_NAMES)[number]): BreachAct {
  const found = referencePark(name)
  const act = withWay(atTheDoor(nightOf(found.park, found.seed as Seed).act), 'map')
  // Nothing hunts: the bodies' rules, not the animals'. The opening is over: you walk.
  return { ...act, breach: { ...act.breach, opening: null, actors: act.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })) } }
}

/** Stand at `from` facing `to` and walk at it for `seconds`: the nearest you came to `to`, and how far past it along the line you got. */
function walkAt(act: BreachAct, from: Vec2, to: Vec2, seconds: number): { readonly nearest: number; readonly past: number } {
  const yaw = yawTo(from, to)
  let s: BreachAct = { ...act, breach: { ...act.breach, player: { ...act.breach.player, at: from, yaw, inside: null, underground: null } } }
  let nearest = distance(from, to)
  let past = -Infinity
  const ahead = forward(yaw)
  for (let i = 0; i < seconds * TICK_HZ; i++) {
    const next = advanceBreach(s, { ...IDLE_INPUT, moveZ: 1 })
    if (!next.ok || next.state.act !== 'breach') break
    s = next.state
    nearest = Math.min(nearest, distance(s.breach.player.at, to))
    past = Math.max(past, dot(sub(s.breach.player.at, to), ahead))
  }
  return { nearest, past }
}

/** How far `p` stands from the nearest of the night's own bodies (negative inside one). */
const clearOf = (act: BreachAct, p: Vec2): number =>
  Math.min(...act.level.geometry.colliders.filter((c) => c.id.startsWith('way:')).map((c) => signedDistance(c.shape, p).distance))

describe.each(REFERENCE_PARK_NAMES)('R199 (F) on %s: the night\'s own things stop a walk', (name) => {
  const act = night(name)
  const way = act.level.way!

  it('walking at the booth, at each wreck and at the town\'s shut gate stops at its face', () => {
    const booth = walkAt(act, way.checkpoint.back!.at, way.checkpoint.desk, 4)
    expect(booth.nearest).toBeGreaterThan(1)
    let checked = 0
    for (const w of way.airfield.wrecks) {
      const from = { x: w.at.x + 9 * Math.sin(w.yaw + 1.5), z: w.at.z + 9 * Math.cos(w.yaw + 1.5) }
      if (clearOf(act, from) < 1) continue
      const met = walkAt(act, from, w.at, 5)
      expect(met.past, `wreck at ${w.at.x.toFixed(1)},${w.at.z.toFixed(1)}`).toBeLessThan(-1)
      checked++
    }
    expect(checked).toBeGreaterThan(0)
    // Straight at the gate's middle from 8 m out in the park, as long as it takes to walk 16 m: you stay on the park's side.
    const front = { x: way.town.gate.at.x + forward(way.town.gate.yaw).x * 8, z: way.town.gate.at.z + forward(way.town.gate.yaw).z * 8 }
    const gate = walkAt(act, front, way.town.gate.at, 16 / PLAYER.walk)
    expect(gate.past).toBeLessThan(-0.3)
  })

  it('every body of the night has a kind (what stops a walk is named, as the paper and the play tool name it)', () => {
    const mine = act.level.geometry.colliders.filter((c) => c.id.startsWith('way:'))
    expect(mine.length).toBeGreaterThan(10)
    expect(mine.map((c) => blockerKindOf(c)?.kind)).not.toContain(undefined)
    expect(new Set(mine.map((c) => blockerKindOf(c)!.kind))).toEqual(new Set(['booth', 'wreck', 'townGate', 'sign']))
  })

  it('nothing you must reach is walled in: the counter, the radio, the place at the gate, every lever and rack', () => {
    expect(clearOf(act, way.checkpoint.back!.at)).toBeGreaterThan(PLAYER.radius)
    // The radio: some ground within reach of E is open.
    const around = Array.from({ length: 16 }, (_, k) => ({ x: way.airfield.radio.x + Math.cos(k * Math.PI / 8) * (PLAYER.useRangeMetres - 0.5), z: way.airfield.radio.z + Math.sin(k * Math.PI / 8) * (PLAYER.useRangeMetres - 0.5) }))
    expect(around.some((p) => clearOf(act, p) > PLAYER.radius)).toBe(true)
    expect(clearOf(act, way.town.at)).toBeGreaterThan(PLAYER.radius)
    expect(distance(way.town.at, way.town.gate.at)).toBeLessThanOrEqual(MAP_LIE.gateReachMetres - PLAYER.radius)
    for (const r of act.level.relays) expect(clearOf(act, r.box), `relay ${r.id}`).toBeGreaterThan(PLAYER.radius)
    for (const s of act.level.stations) expect(clearOf(act, rackPoint(act.level, s.cell)), `rack ${s.cell}`).toBeGreaterThan(PLAYER.radius)
  })

  it('the booth stands where the frame draws it, its front the way out of the tunnel', () => {
    const booth = act.level.geometry.colliders.filter((c) => c.id.startsWith('way:booth:'))
    expect(booth).toHaveLength(4)
    // The counter's face is 1.06 m out from the booth's base centre along its facing; you are given control just past it.
    const along = dot(sub(way.checkpoint.back!.at, way.checkpoint.desk), forward(way.checkpoint.facing))
    expect(along).toBeGreaterThan(1.06 + PLAYER.radius)
    expect(Math.abs(wrapAngle(way.checkpoint.facing - act.level.opening.outward))).toBeLessThan(1e-9)
  })
})

describe('a body never walls in what you must reach', () => {
  // Built park careful 46: a station stands in the town gate's own cell (the gate is drawn across it); its rack is reached
  // where the gate's leaves would stand, so the leaves are left out there and the rest of the gate stands.
  it('careful 46: the station in the gate\'s cell keeps its rack in reach', () => {
    const p = builtWayPark(46)!
    const act = p.act
    const station = act.level.stations.find((s) => s.cell === act.level.way!.town.cell)
    expect(station).toBeDefined()
    expect(clearOf(act, rackPoint(act.level, station!.cell))).toBeGreaterThan(PLAYER.radius)
    expect(act.level.geometry.colliders.filter((c) => c.id.startsWith('way:gate:')).length).toBeGreaterThan(0)
  }, 120_000)
})

describe('today\'s night has none of them', () => {
  it('no way: collider without the map\'s night', () => {
    const found = referencePark('compact')
    const today = atTheDoor(nightOf(found.park, found.seed as Seed).act)
    expect(today.level.geometry.colliders.some((c) => c.id.startsWith('way:'))).toBe(false)
  })
})

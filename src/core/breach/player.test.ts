/**
 * Unit `breach-core`: walking (r73, r74, r80, r89) on the corridor level and small variants of it.
 * No animals are involved.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type FirstPersonInput, type PlayerState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { GROUND, PLAYER } from '../data/breach.ts'
import { TICK_HZ } from '../data/scale.ts'
import { cellCentreWorld, penId } from '../ids.ts'
import { distance } from '../geom/vec2.ts'
import { corridorBreachState, corridorLevel, corridorPoint } from '../../testing/levels.ts'
import { cell } from '../../testing/parks.ts'
import { movePlayer } from './player.ts'

const level = corridorLevel()
const DT = 1 / TICK_HZ
/** Yaw -PI/2 faces east (+x). */
const EAST = -Math.PI / 2
const ahead: FirstPersonInput = { ...IDLE_INPUT, moveZ: 1 }
const standingAt = (x: number, y: number, over: Partial<PlayerState> = {}): PlayerState => ({
  ...corridorBreachState(level).player, at: corridorPoint(x, y), yaw: EAST, ...over,
})

function walk(lvl: BreachLevel, player: PlayerState, input: FirstPersonInput, ticks: number): { player: PlayerState; walkedCells: number } {
  let p = player
  let walkedCells = 0
  for (let i = 0; i < ticks; i++) {
    const moved = movePlayer(lvl, p, input, DT)
    p = moved.player
    walkedCells += moved.walkedCells
  }
  return { player: p, walkedCells }
}

describe('walking (r74, r80)', () => {
  it('r80: forward follows the yaw; yaw -PI/2 walks east', () => {
    const from = standingAt(7, 10)
    const moved = movePlayer(level, from, ahead, 1).player
    expect(moved.at.x - from.at.x).toBeCloseTo(PLAYER.walk, 5)
    expect(moved.at.z).toBeCloseTo(from.at.z, 5)
  })

  it('r80: sprint time comes back while you are not sprinting', () => {
    const spent = standingAt(7, 10, { sprintLeft: 0 })
    const rested = walk(level, spent, ahead, PLAYER.sprintSeconds * TICK_HZ).player
    expect(rested.sprintLeft).toBeCloseTo(PLAYER.sprintSeconds, 5)
    const moved = movePlayer(level, rested, { ...ahead, sprint: true }, 1)
    expect(distance(moved.player.at, rested.at)).toBeCloseTo(PLAYER.sprint, 5)
    expect(moved.player.stance).toBe('sprint')
  })

  it('r80: crouching wins over sprinting', () => {
    const moved = movePlayer(level, standingAt(7, 10), { ...ahead, sprint: true, crouch: true }, 1)
    expect(moved.player.stance).toBe('crouch')
    expect(moved.player.sprintLeft).toBe(PLAYER.sprintSeconds)
  })

  it('r74: forest halves your speed', () => {
    const forest: BreachLevel = { ...level, geometry: { ...level.geometry, groundSpeed: level.geometry.groundSpeed.map((s, c) => (c === cell(7, 10) ? GROUND.forest : s)) } }
    const moved = movePlayer(forest, standingAt(7, 10), ahead, 1)
    expect(distance(moved.player.at, corridorPoint(7, 10))).toBeCloseTo(PLAYER.walk * GROUND.forest, 5)
  })

  it('r74: a building blocks your way', () => {
    const wallX = corridorPoint(8, 10).x
    const walled: BreachLevel = {
      ...level,
      geometry: { ...level.geometry, colliders: [{ id: 'wall', shape: { kind: 'box', min: { x: wallX, z: 0 }, max: { x: wallX + 5, z: 1000 } }, blocksMove: true, blocksSight: true }] },
    }
    const stopped = walk(walled, standingAt(7, 10), ahead, 20 * TICK_HZ).player
    expect(stopped.at.x).toBeLessThanOrEqual(wallX - PLAYER.radius + 1e-3)
  })
})

describe('stations and tunnels (r73, r83, r89)', () => {
  it('r83: walking into a station cell puts you inside it, and r89: walking there does not count', () => {
    const from = standingAt(9, 10)
    const { player, walkedCells } = walk(level, from, ahead, 8 * TICK_HZ)
    expect(player.inside).toBe(cell(10, 10))
    // Only the metres walked before the station's edge count.
    const edge = 10 * level.cellWorldMetres
    expect(walkedCells).toBeCloseTo((edge - from.at.x) / level.cellWorldMetres, 1)
  })

  it('r73: use at an open tunnel hatch takes you under; you walk its length and come up at the lab door', () => {
    const tunnel = { pen: penId(0), labDoor: cell(20, 10), hatch: cell(10, 5), lengthCells: 12, open: true }
    const tunnelled: BreachLevel = { ...level, tunnels: [tunnel] }
    const hatch = cellCentreWorld(tunnel.hatch, level.cellWorldMetres)
    const lab = cellCentreWorld(tunnel.labDoor, level.cellWorldMetres)
    const yaw = Math.atan2(-(lab.x - hatch.x), -(lab.z - hatch.z))
    const under = movePlayer(tunnelled, standingAt(10, 5, { at: hatch, yaw }), { ...IDLE_INPUT, use: true }, DT).player
    expect(under.underground).toBe(penId(0))
    const seconds = (tunnel.lengthCells * level.cellWorldMetres) / PLAYER.walk
    const halfway = walk(tunnelled, under, ahead, Math.floor((seconds / 2) * TICK_HZ))
    expect(halfway.player.underground).toBe(penId(0))
    expect(halfway.walkedCells).toBe(0)
    let out = halfway.player
    let ticks = 0
    for (; out.underground !== null && ticks < seconds * TICK_HZ; ticks++) out = movePlayer(tunnelled, out, ahead, DT).player
    expect(ticks).toBeCloseTo((seconds / 2) * TICK_HZ, -1)
    expect(out.at).toEqual(lab)
  })

  it('r73: a closed tunnel does not open', () => {
    const closed: BreachLevel = { ...level, tunnels: [{ pen: penId(0), labDoor: cell(20, 10), hatch: cell(7, 10), lengthCells: 12, open: false }] }
    const p = movePlayer(closed, standingAt(7, 10), { ...IDLE_INPUT, use: true }, DT).player
    expect(p.underground).toBeNull()
  })
})

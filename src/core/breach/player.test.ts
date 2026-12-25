import { assetSpec } from '../../contract/asset-names.ts'
/**
 * Unit `breach-core`: walking (r73, r74, r80, r89) on the corridor level and small variants of it.
 * No animals are involved, but for the bodies that stop you.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type Actor, type FirstPersonInput, type PlayerState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { GROUND, PLAYER } from '../data/breach.ts'
import { TICK_HZ } from '../data/scale.ts'
import { cellCentreWorld, penId } from '../ids.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { BODY, SHOULDER, SHOULDER } from '../data/animals.ts'
import { spawnActors } from './animals/spawn.ts'
import { corridorBreachState, corridorLevel, corridorPoint } from '../../testing/levels.ts'
import { cell } from '../../testing/parks.ts'
import { movePlayer, stopAtBodies } from './player.ts'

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

  // R224 (night-step-53: "I held Shift to run away and my feet only walked"): with the run key held a spent player walked
  // for the rest of the night, for breath came back only with it let go.
  it('R224: run out of breath, you walk until PLAYER.secondWindSeconds are back, and run again with the key still held', () => {
    const runs = { ...ahead, sprint: true }
    const out = walk(level, standingAt(7, 10), runs, PLAYER.sprintSeconds * TICK_HZ).player
    expect(out.winded).toBe(true)
    let p = out
    let walked = 0
    while (p.stance === 'walk' || walked === 0) {
      p = movePlayer(level, p, runs, DT).player
      walked++
      if (walked > 10 * TICK_HZ) throw new Error('never ran again')
    }
    expect(walked / TICK_HZ).toBeCloseTo(PLAYER.secondWindSeconds, 0)
    expect(p.winded).toBeUndefined()
    // Let go and pressed again at once, it is no sooner.
    const tapped = movePlayer(level, movePlayer(level, out, ahead, DT).player, runs, DT).player
    expect(tapped.stance).toBe('walk')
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

/**
 * Round eleven (actors' ask: the player walked into an animal's head): you stop at a living animal's
 * body, BODY's metres from its middle (a large one half its length) and your radius; a dead one, or a
 * small one, does not stop you.
 */
describe('you stop at an animal', () => {
  const animal = (kind: Actor['kind'], at: Vec2, mode: Actor['mode'] = 'feeding'): Actor => ({ ...(spawnActors(level)[0] as Actor), kind, at, mode })
  const run = (actors: readonly Actor[], seconds: number): Vec2 => {
    let at = corridorPoint(8, 10)
    const step = { x: PLAYER.walk * DT, z: 0 }
    for (let i = 0; i < seconds * TICK_HZ; i++) at = stopAtBodies(level, at, { x: at.x + step.x, z: at.z + step.z }, actors)
    return at
  }
  const ahead10 = (): Vec2 => ({ x: corridorPoint(8, 10).x + 10, z: corridorPoint(8, 10).z })
  it.each([
    ['velociraptor', BODY.velociraptor],
    ['dilophosaurus', BODY.dilophosaurus],
  ] as const)('a %s stops you %s m from its middle and your radius', (kind, metres) => {
    const at = run([animal(kind, ahead10())], 6)
    expect(distance(at, ahead10())).toBeCloseTo(metres + PLAYER.radius, 1)
  })
  // two-4, 1409 to 1458: "an unseen wall between a big rock and Basil": 4.5 m of circle round an animal 2.4 m wide.
  it.each(['stegosaurus', 'triceratops'] as const)('a %s stops you at its nose and at its flank as it is drawn', (kind) => {
    const [across, , long] = assetSpec(`animal.${kind}`).size
    // You come along +x: a facing of a quarter turn has it look along your way.
    const on = distance(run([{ ...animal(kind, ahead10()), facing: EAST }], 6), ahead10())
    const beside = distance(run([{ ...animal(kind, ahead10()), facing: 0 }], 6), ahead10())
    expect(Math.abs(on - long / 2 - PLAYER.radius)).toBeLessThan(0.3)
    expect(Math.abs(beside - across / 2 - PLAYER.radius)).toBeLessThan(0.3)
  })
  // far-5, 2716: one stood inside a large animal. The gentle one is over your head, and its legs are what you meet.
  it('the gentle diplodocus at its legs', () => {
    expect(distance(run([animal('diplodocus', ahead10())], 6), ahead10())).toBeCloseTo(SHOULDER.legs.wide + PLAYER.radius, 1)
  })
  it('a compy and a dead raptor do not', () => {
    for (const a of [animal('compy', ahead10()), animal('velociraptor', ahead10(), 'dead')]) expect(distance(run([a], 6), ahead10()), a.kind).toBeGreaterThan(3)
  })
})

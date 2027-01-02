/**
 * Sound's ask of 2026-12-19T03:40Z (stranger M ran in place at the lake's edge "with no bump or sound", notes/play/breach-m
 * finding 7): a step the input asks for that goes less than half its length is `blocked`, against the water or anything
 * solid, once per PLAYER.strideMetres of asked travel; a step that goes is not.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type FirstPersonInput, type PlayerState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { Collider } from '../geom/shapes.ts'
import { PLAYER } from '../data/breach.ts'
import { TICK_HZ, TICK_SECONDS } from '../data/scale.ts'
import { corridorBreachState, corridorLevel } from '../../testing/levels.ts'
import { movePlayer, stoppedShort } from './player.ts'

const base = corridorLevel()
const start = corridorBreachState(base).player
const EAST = -Math.PI / 2
const east: FirstPersonInput = { ...IDLE_INPUT, moveZ: 1 }
/** A box a metre east of where you stand, across the way. */
const box = (id: string): Collider => ({ id, shape: { kind: 'box', min: { x: start.at.x + 1, z: start.at.z - 5 }, max: { x: start.at.x + 2, z: start.at.z + 5 } }, blocksMove: true, blocksSight: true })

/** Walks east (or does what `input` asks) for `seconds`; the bumps said, in order. */
function walk(level: BreachLevel, seconds: number, input: FirstPersonInput = east): string[] {
  let player: PlayerState = { ...start, yaw: EAST }
  const bumps: string[] = []
  for (let t = 0; t < seconds * TICK_HZ; t++) {
    const moved = movePlayer(level, player, input, TICK_SECONDS).player
    const stop = stoppedShort(level, player, moved, input, TICK_SECONDS)
    if (stop.bump !== null) bumps.push(stop.bump)
    const { stoppedMetres: _s, ...rest } = moved
    player = stop.stoppedMetres === undefined ? rest : { ...rest, stoppedMetres: stop.stoppedMetres }
  }
  return bumps
}

describe('sound\'s ask: a step that went nowhere is heard', () => {
  it('against a wall: once a stride of asked travel, solid', () => {
    const level: BreachLevel = { ...base, geometry: { ...base.geometry, colliders: [box('wall')] } }
    const bumps = walk(level, 3)
    // About a second to reach it; then 2 s at 3 m/s asked is 6 m, about one a stride.
    expect(bumps.length).toBeGreaterThanOrEqual(Math.floor((2 * PLAYER.walk) / PLAYER.strideMetres) - 1)
    expect(bumps.length).toBeLessThanOrEqual(Math.ceil((3 * PLAYER.walk) / PLAYER.strideMetres) + 1)
    expect(new Set(bumps)).toEqual(new Set(['solid']))
  })

  it('at the water\'s edge, water', () => {
    const level: BreachLevel = { ...base, geometry: { ...base.geometry, colliders: [box('water:10:5')] } }
    expect(new Set(walk(level, 3))).toEqual(new Set(['water']))
  })

  it('a step that goes says nothing', () => {
    const level: BreachLevel = { ...base, geometry: { ...base.geometry, colliders: [] } }
    expect(walk(level, 1)).toEqual([])
  })

  it('standing still says nothing, beside a wall or in the open (stranger T: step.bump four times a second standing still)', () => {
    const walled: BreachLevel = { ...base, geometry: { ...base.geometry, colliders: [box('wall')] } }
    const open: BreachLevel = { ...base, geometry: { ...base.geometry, colliders: [] } }
    expect(walk(walled, 5, IDLE_INPUT)).toEqual([])
    expect(walk(open, 5, IDLE_INPUT)).toEqual([])
    expect(walk(open, 5, { ...IDLE_INPUT, yawDelta: 0.05 })).toEqual([])
  })

  // Round twenty-one (sound's 17:39Z ask): a held pen's shut gate looks like a way through, so it is told from a wall.
  it('says what stopped it: a shut pen gate, a trunk, a relay\'s case; nothing for a collider with no kind', () => {
    const blockerOf = (id: string): string | undefined => {
      const level: BreachLevel = { ...base, geometry: { ...base.geometry, colliders: [box(id)] } }
      let player: PlayerState = { ...start, yaw: EAST }
      for (let t = 0; t < 3 * TICK_HZ; t++) {
        const moved = movePlayer(level, player, east, TICK_SECONDS).player
        const stop = stoppedShort(level, player, moved, east, TICK_SECONDS)
        if (stop.bump !== null) return stop.blocker
        const { stoppedMetres: _s, ...rest } = moved
        player = stop.stoppedMetres === undefined ? rest : { ...rest, stoppedMetres: stop.stoppedMetres }
      }
      throw new Error(`never stopped by ${id}`)
    }
    expect(blockerOf('gate:3:shut')).toBe('penGate')
    expect(blockerOf('trunk:12')).toBe('trunk')
    expect(blockerOf('relay:1:case:0')).toBe('relayCase')
    expect(blockerOf('wall')).toBeUndefined()
  })
})

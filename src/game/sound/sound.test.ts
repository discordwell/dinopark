import { describe, expect, it } from 'vitest'
import { placeCue } from './sound.ts'

const at = (x: number, z: number) => ({ x, y: 0, z })

describe('placing a sound for the listener', () => {
  it('pans a sound on the right to the right, and turns with the listener', () => {
    const cue = { sound: 'rifle.shot', at: at(10, 0), volume: 1 } as const
    expect(placeCue(cue, { x: 0, y: 1.7, z: 0, yaw: 0 }).pan).toBeCloseTo(1)
    // Turned left a quarter turn, the listener faces west (-x): east is behind, the pan centred.
    expect(placeCue(cue, { x: 0, y: 1.7, z: 0, yaw: Math.PI / 2 }).pan).toBeCloseTo(0)
  })

  it('quietens a far sound and leaves a sound without a place as it is', () => {
    const listener = { x: 0, y: 1.7, z: 0, yaw: 0 }
    expect(placeCue({ sound: 'animal.roar', at: at(0, -100), volume: 1 }, listener).gain).toBeLessThan(0.2)
    expect(placeCue({ sound: 'ui.card', at: null, volume: 0.5 }, listener)).toEqual({ gain: 0.5, pan: 0 })
  })
})

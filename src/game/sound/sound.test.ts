import { describe, expect, it } from 'vitest'
import type { GameEvent } from '../../contract/game.ts'
import { soundsFor } from '../../core/view/sounds.ts'
import { FEED } from '../../core/data/sound.ts'
import { lawGain } from './held.ts'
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

describe('the warning hiss (R55, R59)', () => {
  // Found by the night's second stranger: the hiss before each death played at a third of the death's
  // loudness (0.056 to 0.097 against 0.2) and read as the night's noise, not a warning.
  it('within reach is at least as loud as your own death', () => {
    const listener = { x: 0, y: 1.7, z: 0, yaw: 0 }
    const events = [{ kind: 'attention', actor: 1, at: { x: 0, z: -20 }, state: 'warning', by: 'sight' }] as unknown as GameEvent[]
    const [hiss] = soundsFor(events)
    const [death] = soundsFor([{ kind: 'hit', hit: { takenBy: 'player' } }] as unknown as GameEvent[])
    expect(hiss!.sound).toBe('animal.hiss')
    expect(death!.sound).toBe('player.die')
    expect(placeCue(hiss!, listener).gain).toBeGreaterThanOrEqual(placeCue(death!, listener).gain)
  })
})

describe('an animal eating heard as you walk (R89, round three)', () => {
  it('falls away faster than a cue: a doubling of the distance is more than 6 dB', () => {
    const law = { nearMetres: FEED.nearMetres, power: FEED.power }
    for (const metres of [10, 20, 40]) expect(20 * Math.log10(lawGain(law, metres) / lawGain(law, metres * 2))).toBeGreaterThan(6.5)
    expect(lawGain(law, FEED.nearMetres / 2)).toBe(1)
  })
})

import { describe, expect, it } from 'vitest'
import { HUNTER_SIGHT } from '../../core/data/animals.ts'
import { EARS } from '../../core/data/sound.ts'
import { heardLine, nearOf, sideOf } from './ears.ts'

describe("an agent player's ears (R177 (4))", () => {
  it('says each of the four sides, and at you for a sound with no place', () => {
    expect(sideOf(0, 1)).toBe('ahead')
    expect(sideOf(0, -1)).toBe('behind')
    expect(sideOf(-1, 0)).toBe('left')
    expect(sideOf(1, 0)).toBe('right')
    expect(sideOf(0.6, -0.8)).toBe('behind')
    expect(sideOf(-0.8, 0.6)).toBe('left')
    expect(sideOf(0, 1, false)).toBe('at you')
  })
  it('calls near what a hunter could see in the dark', () => {
    expect(EARS.nearMetres).toBe(HUNTER_SIGHT.darkMetres)
    expect(nearOf(EARS.nearMetres)).toBe('near')
    expect(nearOf(EARS.nearMetres + 0.1)).toBe('far')
    expect(nearOf(3, false)).toBeNull()
  })
  it('prints a sound behind you as behind, not ahead (round fourteen printed every sound left, right or ahead)', () => {
    expect(heardLine({ key: 'animal.near', gain: 0.5, pan: 0.1, ahead: -0.99, metres: 6, placed: true })).toBe('animal.near behind near 6 m loud 0.500')
    expect(heardLine({ key: 'player.hurt', gain: 1, pan: 0, placed: false })).toBe('player.hurt at you loud 1.000')
  })
})

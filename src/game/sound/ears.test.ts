import { describe, expect, it } from 'vitest'
import { PLACE } from '../../core/data/sound.ts'
import { heardLine, sideOf, whereHeard } from './ears.ts'

describe("an agent player's ears (R177 (4), the step tool's wording)", () => {
  it('says each of the four sides', () => {
    expect(sideOf(0, 1)).toBe('ahead')
    expect(sideOf(0, -1)).toBe('behind')
    expect(sideOf(-1, 0)).toBe('left')
    expect(sideOf(1, 0)).toBe('right')
    expect(sideOf(0.6, -0.8)).toBe('behind')
    expect(sideOf(-0.8, 0.6)).toBe('left')
  })
  it('says at you for a sound with no place, near within PLACE.nearMetres, and a day sound by its stereo side', () => {
    expect(whereHeard({ pan: 0, placed: false })).toBe('at you')
    expect(whereHeard({ pan: 0, ahead: 1, metres: PLACE.nearMetres, placed: true })).toBe('ahead near')
    expect(whereHeard({ pan: 0, ahead: 1, metres: PLACE.nearMetres + 0.1, placed: true })).toBe('ahead far')
    expect(whereHeard({ pan: -0.5 })).toBe('left')
    expect(whereHeard({ pan: 0 })).toBe('middle')
  })
  it('prints a sound behind you as behind, not ahead (round fourteen printed every sound left, right or ahead)', () => {
    expect(heardLine({ t: 1270, key: 'animal.hiss', gain: 0.512, pan: 0.1, ahead: -0.99, metres: 6, placed: true }, 1000, '+')).toBe('+0.27s animal.hiss loud 0.512 behind near')
    expect(heardLine({ t: 2000, key: 'player.hurt:breath', gain: 1, pan: 0, placed: false }, 0, '')).toBe('2.00s player.hurt:breath loud 1.000 at you')
  })
})

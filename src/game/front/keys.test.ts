/** R338: a key made another does what it was made for and nothing else, a clash is told, and nothing is left without a key. */
import { describe, expect, it } from 'vitest'
import { KEY_IDS, bound, keyName, keyOf, keySpec, meant, type Chosen } from './keys.ts'
import { STANDARD, settingsOf } from './settings.ts'

describe('keys', () => {
  it('as the game comes, every key means itself in its half, and no two things of a half have the same', () => {
    for (const half of ['day', 'night'] as const) {
      const ids = KEY_IDS.filter((id) => keySpec(id).half === half), codes = ids.flatMap((id) => [...keySpec(id).codes])
      expect(new Set(codes).size).toBe(codes.length)
      for (const code of [...codes, 'KeyY']) expect(meant(code, half, {})).toBe(code)
    }
  })
  it('one made another: the new key means the old, the old means nothing, its spare keys go on', () => {
    const { keys, other } = bound('day.turn', 'KeyT', {})
    expect(other).toBeNull()
    expect([meant('KeyT', 'day', keys), meant('KeyR', 'day', keys), meant('KeyR', 'night', keys), meant('KeyT', 'night', keys)]).toEqual(['KeyR', '', 'KeyR', 'KeyT'])
    const walk = bound('night.forward', 'KeyI', {}).keys
    expect([meant('KeyI', 'night', walk), meant('KeyW', 'night', walk), meant('ArrowUp', 'night', walk)]).toEqual(['KeyW', '', 'ArrowUp'])
  })
  it('one that was taken changes places, and says with what', () => {
    const { keys, other, spare } = bound('night.use', 'KeyR', {})
    expect([other, spare]).toEqual(['night.open', false])
    expect([keyOf('night.use', keys), keyOf('night.open', keys)]).toEqual(['KeyR', 'KeyE'])
    expect([meant('KeyR', 'night', keys), meant('KeyE', 'night', keys)]).toEqual(['KeyE', 'KeyR'])
    // Back again, and nothing is left to keep.
    expect(bound('night.use', 'KeyE', keys).keys).toEqual({})
  })
  it('a second key of another\'s is taken from it, which keeps its first', () => {
    const { keys, other, spare } = bound('night.low', 'Space', {})
    expect([other, spare]).toEqual(['night.use', true])
    expect([meant('Space', 'night', keys), meant('KeyC', 'night', keys), meant('KeyE', 'night', keys), meant('KeyF', 'night', keys)]).toEqual(['KeyC', '', 'KeyE', 'KeyF'])
  })
  it('whatever is pressed for whatever, every thing keeps a key of its own', () => {
    let keys: Chosen = {}
    const codes = ['KeyW', 'KeyE', 'KeyR', 'Space', 'Mouse0', 'KeyQ', 'ShiftLeft', 'KeyP', 'Tab', 'Digit1']
    KEY_IDS.forEach((id, i) => { keys = bound(id, codes[(i * 7) % codes.length]!, keys).keys })
    for (const half of ['day', 'night'] as const) {
      const ids = KEY_IDS.filter((id) => keySpec(id).half === half), now = ids.map((id) => keyOf(id, keys))
      expect(new Set(now).size).toBe(ids.length)
      for (const id of ids) expect(meant(keyOf(id, keys), half, keys)).toBe(keySpec(id).codes[0])
    }
  })
  it('says a key as it is called', () => expect(['KeyM', 'Digit2', 'ArrowUp', 'ShiftLeft', 'Mouse2', 'Numpad4', 'BracketLeft'].map(keyName)).toEqual(['M', '2', '↑', 'Shift', 'Right button', 'Num 4', 'BracketLeft']))
})

describe('settings', () => {
  it('whatever is kept is read as today\'s, and what is none of it is the standard', () => {
    expect(settingsOf(null)).toEqual(STANDARD)
    expect(settingsOf({ look: 9, words: 7, all: -1, loud: { music: 0.25, birds: 1 }, keys: { 'day.turn': 'KeyT', 'day.undo': 4 }, shake: 0, hat: true })).toEqual({ ...STANDARD, loud: { ...STANDARD.loud, music: 0.25 }, keys: { 'day.turn': 'KeyT' }, shake: 0 })
  })
})

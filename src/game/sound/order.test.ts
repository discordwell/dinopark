/** Sound thirteen (NIGHT_ORDER): one meaning at a time: who gives way to a sound that holds the air. */
import { describe, expect, it } from 'vitest'
import { holdOf } from './order.ts'

describe('sound thirteen: one meaning at a time', () => {
  it('lets his hurt breath step aside for every warning and any other cue of the night, and his own steps hold nothing', () => {
    for (const sound of ['animal.hurt', 'animal.hiss', 'animal.call', 'animal.tell', 'animal.coming', 'big.call'] as const) expect(holdOf(sound, 0)?.gives, sound).toContain('hurt')
    expect(holdOf('step.walk', 0)).toBeNull()
    expect(holdOf('rack.take', 0)?.gives).toEqual(['hurt'])
  })
})

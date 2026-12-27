/** R426 (playtest day-6, 2026-12-27: "nobody told me a key for getting down before the first need", and was bitten): his voice says "Get down", and its key stands there with it. */
import { describe, expect, it } from 'vitest'
import type { SoundCue } from '../../contract/view.ts'
import { LOW_ASKS } from '../../core/data/ownHands.ts'
import { createLowAsks } from './bareHud.ts'

const cue = (sound: string, more: object = {}): SoundCue => ({ sound, at: null, gain: 1, ...more }) as unknown as SoundCue
const says = (after = 0): SoundCue => cue('voice.say', { line: 'you.low', after })
const run = (asks: ReturnType<typeof createLowAsks>, seconds: number): boolean[] => Array.from({ length: Math.round(seconds * 10) }, () => asks([], 0.1))

describe('the key that gets him down', () => {
  it('is named as his voice first says it, till he is down, and never again', () => {
    const asks = createLowAsks()
    expect(run(asks, 3)).not.toContain(true)
    expect(asks([says()], 0.1)).toBe(true)
    expect(run(asks, 2)).not.toContain(false)
    expect(asks([cue('step.down')], 0.1)).toBe(false)
    expect(asks([says()], 0.1)).toBe(false)
    expect(run(asks, 3)).not.toContain(true)
  })
  it('waits for the voice, and goes by itself', () => {
    const asks = createLowAsks()
    expect(asks([says(0.5)], 0.1)).toBe(false)
    const seen = run(asks, LOW_ASKS + 3)
    expect(seen.indexOf(true)).toBeGreaterThan(2)
    expect(seen.filter(Boolean).length / 10).toBeCloseTo(LOW_ASKS, 0)
    expect(seen.at(-1)).toBe(false)
  })
  it('says nothing to one who has been down before', () => {
    const asks = createLowAsks()
    asks([cue('step.down')], 0.1)
    expect(asks([says()], 0.1)).toBe(false)
  })
})

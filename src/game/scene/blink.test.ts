import { describe, expect, it } from 'vitest'
import type { FirstPersonView } from '../../contract/view.ts'
import { BLINK } from '../../core/data/look.ts'
import { createRefusalBlink } from './blink.ts'

const key = 'lamp:station:44'
const view = (refused: boolean): FirstPersonView =>
  ({
    lamps: [{ key, at: { x: 0, y: 3, z: 0 }, on: false }],
    entities: [{ key, asset: 'prop.lamp', clip: 'dead' }],
    ...(refused ? { refused: { waitingFor: [], lamp: key } } : {}),
  }) as unknown as FirstPersonView

describe('R95(d): a dead station answers E with a blink of its dead lamp', () => {
  it('lights the lamp and its post on the refusal, goes dark between, and is dark again after the blink', () => {
    const blink = createRefusalBlink()
    expect(blink(view(false), 0).lamps[0]!.on).toBe(false)
    const lit = blink(view(true), 1)
    expect(lit.lamps[0]!.on).toBe(true)
    expect(lit.entities[0]!.clip).toBe('on')
    expect(blink(view(false), 1 + 0.75 / BLINK.hz).lamps[0]!.on).toBe(false)
    expect(blink(view(false), 1 + 1.1 / BLINK.hz).lamps[0]!.on).toBe(true)
    expect(blink(view(false), 1 + BLINK.seconds + 0.01).lamps[0]!.on).toBe(false)
  })
})

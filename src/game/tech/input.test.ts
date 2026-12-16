import { describe, expect, it } from 'vitest'
import { createInput } from './input.ts'

describe('input', () => {
  it('holds an injected walk until it is changed, and hands look and presses to one step only', () => {
    const input = createInput()
    input.act({ moveZ: 1, yawDelta: 0.2, fire: true })
    expect(input.pendingLook()).toEqual({ yaw: 0.2, pitch: 0 })
    expect(input.take()).toEqual({ moveX: 0, moveZ: 1, yawDelta: 0.2, pitchDelta: 0, sprint: false, fire: true, interact: false })
    expect(input.take()).toEqual({ moveX: 0, moveZ: 1, yawDelta: 0, pitchDelta: 0, sprint: false, fire: false, interact: false })
    input.act({ moveZ: 0 })
    expect(input.take().moveZ).toBe(0)
  })

  it('maps WASD and the arrows, keeps diagonals at full speed and no faster, and sprints on Shift', () => {
    const input = createInput()
    input.press('KeyW', false)
    input.press('ArrowRight', false)
    input.press('ShiftLeft', false)
    const step = input.take()
    expect(Math.hypot(step.moveX, step.moveZ)).toBeCloseTo(1, 12)
    expect(step.moveX).toBeGreaterThan(0)
    expect(step.moveZ).toBeGreaterThan(0)
    expect(step.sprint).toBe(true)
    input.releaseAll()
    expect(input.take()).toMatchObject({ moveX: 0, moveZ: 0, sprint: false })
  })

  it('turns left and looks up for a mouse moved left and up', () => {
    const input = createInput()
    input.look(-40, -20)
    const step = input.take()
    expect(step.yawDelta).toBeGreaterThan(0)
    expect(step.pitchDelta).toBeGreaterThan(0)
  })

  it('fires once per press, not for a held key repeating', () => {
    const input = createInput()
    input.press('Mouse0', false)
    expect(input.take().fire).toBe(true)
    input.press('Mouse0', true)
    expect(input.take().fire).toBe(false)
    input.press('KeyE', false)
    expect(input.take().interact).toBe(true)
  })

  it('rejects an injected input it does not understand', () => {
    const input = createInput()
    expect(() => input.act({ movez: 1 })).toThrow(TypeError)
    expect(() => input.act({ moveZ: 2 })).toThrow(TypeError)
    expect(() => input.act({ fire: 'yes' })).toThrow(TypeError)
    expect(() => input.act('forward')).toThrow(TypeError)
    expect(input.take().moveZ).toBe(0)
  })
})

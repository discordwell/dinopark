import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type BreachState } from '../../contract/breach.ts'
import { breachInput, createInput, crouchKeyOf, firstPersonOf, LOOK_SPEED } from './input.ts'

const idle = { ...IDLE_INPUT, interact: false }

describe('input', () => {
  it('holds an injected walk until it is changed, and hands look and presses to one tick only', () => {
    const input = createInput()
    input.act({ moveZ: 1, yawDelta: 0.2, fire: true })
    expect(input.pendingLook()).toEqual({ yaw: 0.2, pitch: 0 })
    expect(input.take()).toEqual({ ...idle, moveZ: 1, yawDelta: 0.2, fire: true })
    expect(input.take()).toEqual({ ...idle, moveZ: 1 })
    input.act({ moveZ: 0 })
    expect(input.take().moveZ).toBe(0)
  })

  it('holds use, crouch and sprint, and presses fire and choose once', () => {
    const input = createInput()
    input.act({ use: true, crouch: true, fire: true, choose: 'contain' })
    expect(input.take()).toMatchObject({ use: true, crouch: true, fire: true, choose: 'contain' })
    expect(input.take()).toMatchObject({ use: true, crouch: true, fire: false, choose: null })
  })

  it('R153: has no flare to throw, by key or by act', () => {
    const input = createInput()
    input.press('KeyF', false)
    expect(input.take()).not.toHaveProperty('flare')
    expect(() => input.act({ flare: true })).toThrow(TypeError)
  })

  it('turns twice as far for the same mouse move at look speed 2, and keeps the speed within its range', () => {
    const input = createInput()
    input.look(100, 40)
    const standard = input.take()
    input.setLook(2)
    input.look(100, 40)
    const fast = input.take()
    expect(fast.yawDelta).toBeCloseTo(2 * standard.yawDelta, 12)
    expect(fast.pitchDelta).toBeCloseTo(2 * standard.pitchDelta, 12)
    input.setLook(100)
    input.look(100, 0)
    expect(input.take().yawDelta).toBeCloseTo(LOOK_SPEED.max * standard.yawDelta, 12)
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

  it('crouches on C, uses while E is held and chooses on 1 and 2', () => {
    const input = createInput()
    input.press('KeyC', false)
    input.press('KeyE', false)
    input.press('Digit2', false)
    expect(input.take()).toMatchObject({ crouch: true, use: true, choose: 'escape', fire: false })
    expect(input.take()).toMatchObject({ crouch: true, use: true, choose: null })
    input.release('KeyC')
    input.press('ControlLeft', false)
    input.press('Digit1', false)
    expect(input.take()).toMatchObject({ crouch: false, choose: 'contain' })
  })

  it('gives one tick of use for a tap of E pressed and released between two ticks (a slow frame)', () => {
    const input = createInput()
    input.press('KeyE', false)
    input.release('KeyE')
    expect(input.take().use).toBe(true)
    expect(input.take().use).toBe(false)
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

  it('lets go of keys and pending presses on releaseAll, and keeps an injected hold', () => {
    const input = createInput()
    input.act({ moveZ: 1, fire: true })
    input.press('KeyE', false)
    input.releaseAll()
    expect(input.take()).toEqual({ ...idle, moveZ: 1 })
  })

  it('hands the game the contract input without the tech demo field', () => {
    const input = createInput()
    input.press('KeyE', false)
    expect(firstPersonOf(input.take())).toEqual({ ...IDLE_INPUT, use: true })
  })

  it('rejects an injected input it does not understand', () => {
    const input = createInput()
    expect(() => input.act({ movez: 1 })).toThrow(TypeError)
    expect(() => input.act({ moveZ: 2 })).toThrow(TypeError)
    expect(() => input.act({ fire: 'yes' })).toThrow(TypeError)
    expect(() => input.act({ choose: 'run' })).toThrow(TypeError)
    expect(() => input.act('forward')).toThrow(TypeError)
    expect(input.take().moveZ).toBe(0)
  })
})

describe('the map key', () => {
  it('R42, R56: M or Tab held is the map up for the rules, released it is down; an injected hold does the same', () => {
    const input = createInput()
    expect(input.take().map).toBeUndefined()
    input.press('KeyM', false)
    expect(input.take().map).toBe(true)
    input.release('KeyM')
    input.press('Tab', false)
    expect(input.take().map).toBe(true)
    input.release('Tab')
    expect(input.take().map).toBeUndefined()
    input.act({ map: true })
    expect(input.take().map).toBe(true)
  })

  it("08 section 2.2: a press of M or Tab is handed to one tick, a key's repeat is not a press, an injected hold is told apart", () => {
    const input = createInput()
    input.press('KeyM', false)
    input.release('KeyM')
    expect(input.take()).toMatchObject({ mapPressed: true })
    input.press('Tab', false)
    expect(input.take().mapPressed).toBe(true)
    input.press('Tab', true)
    expect(input.take().mapPressed).toBeUndefined()
    expect(input.take().mapInjected).toBeUndefined()
    input.act({ map: true })
    expect(input.take()).toMatchObject({ map: true, mapInjected: true })
  })
})

describe('R233: C under the prowling night', () => {
  const b = { prowl: [], map: null } as unknown as BreachState
  const crouched = (input: ReturnType<typeof createInput>, night: BreachState = b): boolean => breachInput(night, input.take(crouchKeyOf(night))).crouch
  // Playtest one-3, 2026-12-23: "holding C only works while it is held and a tap is what keeps you down": it held C, let go and stood without
  // knowing; later it tapped C to stand and crawled for fifty seconds. A press is one thing.
  it.each([1, 3, 12])('a press of %i ticks gets you down and you stay down; the next one gets you up', (ticks) => {
    const input = createInput()
    const press = (): void => { input.press('KeyC', false); for (let i = 0; i < ticks; i++) crouched(input); input.release('KeyC') }
    press()
    for (let i = 0; i < 40; i++) expect(crouched(input)).toBe(true)
    press()
    for (let i = 0; i < 40; i++) expect(crouched(input)).toBe(false)
  })
  // Playtest far-5, 2026-12-24: it held C from step to step, let go once and pressed it again, and stood where it meant to be down.
  it('held for half a second and longer, it is down for as long as it is held, and pressed again while up gets you down', () => {
    const input = createInput()
    for (const _ of [1, 2]) {
      input.press('KeyC', false)
      for (let i = 0; i < 40; i++) expect(crouched(input)).toBe(true)
      input.release('KeyC')
      for (let i = 0; i < 40; i++) expect(crouched(input)).toBe(false)
    }
  })
  it('a run begun stands you up; the run key still down from before does not', () => {
    const input = createInput()
    input.press('ShiftLeft', false)
    crouched(input)
    input.press('KeyC', false); crouched(input); input.release('KeyC')
    expect(crouched(input)).toBe(true)
    input.release('ShiftLeft')
    expect(crouched(input)).toBe(true)
    input.press('ShiftLeft', false)
    expect(crouched(input)).toBe(false)
    input.release('ShiftLeft')
    expect(crouched(input)).toBe(false)
  })
  it('a pause, or another window, does not stand you up; another night does', () => {
    const input = createInput()
    input.press('KeyC', false); crouched(input)
    input.releaseAll()
    expect(crouched(input)).toBe(true)
    input.stands(false)
    expect(crouched(input)).toBe(false)
  })
  // Found playing it (2026-12-22): crouched by a tap on the way to the ladder, E took you up to the lid and at once down again, every time.
  it('on a ladder or under a lid C means down again, only as it is pressed, and leaves you as low or as high as you were', () => {
    const input = createInput()
    const lid = { ...b, rooms: { zones: [], peek: { zone: 0, hatch: 0, since: 0 } } } as unknown as BreachState
    input.press('KeyC', false); crouched(input); input.release('KeyC')
    expect(crouched(input)).toBe(true)
    expect(crouched(input, lid)).toBe(false)
    input.press('KeyC', false)
    expect(crouched(input, lid)).toBe(true)
    input.release('KeyC')
    expect(crouched(input, lid)).toBe(false)
    expect(crouched(input)).toBe(true)
  })
  // Playtest far-11, 2026-12-27: "C that stands me up instead of down, twice tonight at the worst moment": down since a while, and once with the map in its hands.
  describe('637: a press in fright', () => {
    const at = { x: 0, z: 0 }
    const night = (coming: boolean, mapUp = false): BreachState =>
      ({ opening: null, mapNight: {}, headline: { phase: 'away' }, player: { at }, actors: [{ pack: 1, at: { x: 12, z: 0 }, mode: 'prowl' }], prowl: [{ pack: 1, knows: coming ? 'coming' : 'unaware' }], map: { raisedSeconds: mapUp ? 1 : 0 } }) as unknown as BreachState
    const tap = (input: ReturnType<typeof createInput>, of: BreachState): { crouch: boolean; map: boolean } => {
      input.press('KeyC', false)
      const got = breachInput(of, input.take(crouchKeyOf(of)))
      input.release('KeyC')
      return { crouch: got.crouch, map: got.map === true }
    }
    it('leaves him down while something runs at him, and a second press at once stands him up', () => {
      const input = createInput(), of = night(true)
      expect(tap(input, of).crouch).toBe(true)
      for (let i = 0; i < 60; i++) crouched(input, of)
      expect(tap(input, of).crouch, 'down for a while, and pressed in fright').toBe(true)
      for (let i = 0; i < 60; i++) expect(crouched(input, of)).toBe(true)
      expect(tap(input, of).crouch, 'and again, later').toBe(true)
      expect(tap(input, of).crouch, 'twice running').toBe(false)
      expect(tap(input, of).crouch).toBe(true)
      input.press('ShiftLeft', false)
      expect(crouched(input, of), 'a run').toBe(false)
    })
    it('puts the map away and leaves him as he is, or gets him down with something running at him', () => {
      const input = createInput()
      expect(tap(input, night(false, true))).toEqual({ crouch: false, map: false })
      expect(tap(input, night(false))).toEqual({ crouch: true, map: false })
      expect(tap(input, night(false, true)), 'down, the map in his hands').toEqual({ crouch: true, map: false })
      const up = createInput()
      expect(tap(up, night(true, true)), 'up, the map in his hands, and it comes').toEqual({ crouch: true, map: false })
    })
  })
  it('without the prowl a tap is what it always was', () => {
    const input = createInput()
    const today = { map: null } as unknown as BreachState
    input.press('KeyC', false)
    expect(crouched(input, today)).toBe(true)
    input.release('KeyC')
    expect(crouched(input, today)).toBe(false)
  })
})

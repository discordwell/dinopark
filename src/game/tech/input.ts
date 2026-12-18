import type { FirstPersonInput } from '../../contract/breach.ts'

/** The tech demo's view of one step: the walk, the look, fire and a press of E. */
export interface StepInput {
  readonly moveX: number
  readonly moveZ: number
  readonly yawDelta: number
  readonly pitchDelta: number
  readonly sprint: boolean
  readonly fire: boolean
  readonly interact: boolean
}

/**
 * One tick of player input: the contract's FirstPersonInput, plus `interact`, true when E was
 * pressed since the previous tick (the tech demo's shake). The game takes the FirstPersonInput part.
 */
export interface TickInput extends FirstPersonInput {
  readonly interact: boolean
}

export interface Input {
  /** This tick's input. Call once per tick: it hands over the look and the presses gathered since the last call. */
  take(): TickInput
  /** Look gathered since the last `take`, so a draw between ticks can turn the view without waiting. */
  pendingLook(): { readonly yaw: number; readonly pitch: number }
  /**
   * An injected input, as from `window.__dino.act({ hold })`. `moveX`, `moveZ`, `sprint`, `crouch`,
   * `use` and `map` hold until set again; `yawDelta` and `pitchDelta` add to the next tick's look;
   * `fire`, `flare`, `choose` and `interact` press once. Throws a TypeError for anything else.
   */
  act(raw: unknown): void
  /** A key or button, by `KeyboardEvent.code`, or `Mouse0` for the main button. */
  press(code: string, repeat: boolean): void
  release(code: string): void
  /** Lets go of every key and drops presses and look not yet taken. An injected hold stays until `act` changes it. */
  releaseAll(): void
  /** Mouse movement in CSS pixels. */
  look(dx: number, dy: number): void
  /** Scales `look` from now on: the player's look speed, clamped to LOOK_SPEED. */
  setLookSpeed(speed: number): void
}

const LOOK_RADIANS_PER_PIXEL = 0.0025
/** The player's look speed, a multiple of LOOK_RADIANS_PER_PIXEL: a quarter as fast up to three times. */
export const LOOK_SPEED = { min: 0.25, max: 3, step: 0.05, standard: 1 } as const
const MOVE_KEYS: Record<string, readonly [number, number]> = {
  KeyW: [0, 1],
  ArrowUp: [0, 1],
  KeyS: [0, -1],
  ArrowDown: [0, -1],
  KeyA: [-1, 0],
  ArrowLeft: [-1, 0],
  KeyD: [1, 0],
  ArrowRight: [1, 0],
}
const SPRINT_KEYS = ['ShiftLeft', 'ShiftRight']
// Not Ctrl: Ctrl+W, crouching while walking forward, closes the tab and no page can stop it.
const CROUCH_KEYS = ['KeyC']
const USE_KEYS = ['KeyE']
const FIRE_CODES = ['Mouse0']
const FLARE_CODES = ['KeyF']
// R42, R56: held, the map up in your hand.
const MAP_KEYS = ['KeyM', 'Tab']
const CHOOSE_CODES: Record<string, 'contain' | 'escape'> = { Digit1: 'contain', Digit2: 'escape' }

/** Every code the first-person screen answers, so the page can keep them from scrolling or typing. */
export const GAME_CODES: ReadonlySet<string> = new Set([
  ...Object.keys(MOVE_KEYS),
  ...SPRINT_KEYS,
  ...CROUCH_KEYS,
  ...USE_KEYS,
  ...FLARE_CODES,
  ...MAP_KEYS,
  ...Object.keys(CHOOSE_CODES),
  'Space',
])

type Held = { moveX: number; moveZ: number; sprint: boolean; crouch: boolean; use: boolean; map: boolean }

/** Input as plain state, fed by `bindInput` in the browser or by `act` from a headless player. */
export function createInput(): Input {
  const keys = new Set<string>()
  let held: Held = { moveX: 0, moveZ: 0, sprint: false, crouch: false, use: false, map: false }
  let yaw = 0
  let pitch = 0
  let fire = false
  let flare = false
  let interact = false
  let choose: FirstPersonInput['choose'] = null
  let lookSpeed: number = LOOK_SPEED.standard
  const anyKey = (codes: readonly string[]) => codes.some((code) => keys.has(code))
  const dropPresses = () => {
    yaw = pitch = 0
    fire = flare = interact = false
    choose = null
  }

  return {
    take() {
      let x = held.moveX
      let z = held.moveZ
      for (const code of keys) {
        const [dx, dz] = MOVE_KEYS[code] ?? [0, 0]
        x += dx
        z += dz
      }
      const scale = Math.max(1, Math.hypot(x, z))
      const tick: TickInput = {
        moveX: x / scale,
        moveZ: z / scale,
        yawDelta: yaw,
        pitchDelta: pitch,
        sprint: held.sprint || anyKey(SPRINT_KEYS),
        crouch: held.crouch || anyKey(CROUCH_KEYS),
        // A tap of E that goes down and up between two ticks (a slow frame) still gives one tick of use.
        use: held.use || anyKey(USE_KEYS) || interact,
        // Absent is down (the contract's IDLE_INPUT has no map).
        ...(held.map || anyKey(MAP_KEYS) ? { map: true } : {}),
        fire,
        flare,
        choose,
        interact,
      }
      dropPresses()
      return tick
    },
    pendingLook: () => ({ yaw, pitch }),
    act(raw) {
      const input = parseAct(raw)
      held = {
        moveX: input.moveX ?? held.moveX,
        moveZ: input.moveZ ?? held.moveZ,
        sprint: input.sprint ?? held.sprint,
        crouch: input.crouch ?? held.crouch,
        use: input.use ?? held.use,
        map: input.map ?? held.map,
      }
      yaw += input.yawDelta ?? 0
      pitch += input.pitchDelta ?? 0
      fire ||= input.fire === true
      flare ||= input.flare === true
      interact ||= input.interact === true
      choose = input.choose ?? choose
    },
    press(code, repeat) {
      keys.add(code)
      if (repeat) return
      fire ||= FIRE_CODES.includes(code)
      flare ||= FLARE_CODES.includes(code)
      interact ||= USE_KEYS.includes(code)
      choose = CHOOSE_CODES[code] ?? choose
    },
    release: (code) => keys.delete(code),
    releaseAll() {
      keys.clear()
      dropPresses()
    },
    look(dx, dy) {
      yaw -= dx * LOOK_RADIANS_PER_PIXEL * lookSpeed
      pitch -= dy * LOOK_RADIANS_PER_PIXEL * lookSpeed
    },
    setLookSpeed(speed) {
      lookSpeed = Math.min(LOOK_SPEED.max, Math.max(LOOK_SPEED.min, speed))
    },
  }
}

const AXES = ['moveX', 'moveZ'] as const
const DELTAS = ['yawDelta', 'pitchDelta'] as const
const FLAGS = ['sprint', 'crouch', 'use', 'map', 'fire', 'flare', 'interact'] as const
const CHOICES = ['contain', 'escape', null] as const
const isOneOf = <T extends string>(names: readonly T[], key: string): key is T => names.some((name) => name === key)

/** Checks an injected input field by field. */
function parseAct(raw: unknown): Partial<TickInput> {
  if (typeof raw !== 'object' || raw === null) throw new TypeError(`act takes an object such as { moveZ: 1 }, got ${String(raw)}`)
  const out: { -readonly [K in keyof TickInput]?: TickInput[K] } = {}
  for (const [key, value] of Object.entries(raw)) {
    if (isOneOf(AXES, key) && typeof value === 'number' && value >= -1 && value <= 1) out[key] = value
    else if (isOneOf(DELTAS, key) && typeof value === 'number' && Number.isFinite(value)) out[key] = value
    else if (isOneOf(FLAGS, key) && typeof value === 'boolean') out[key] = value
    else if (key === 'choose' && CHOICES.some((c) => c === value)) out.choose = value as FirstPersonInput['choose']
    else {
      const known = [...AXES, ...DELTAS, ...FLAGS, 'choose'].join(', ')
      throw new TypeError(`act: ${key} = ${JSON.stringify(value)} is not valid. Fields: ${known}; moveX and moveZ in [-1, 1]; choose is contain, escape or null.`)
    }
  }
  return out
}

/** The contract's part of a tick: what goes to advanceGame. */
export function firstPersonOf({ interact: _interact, ...tick }: TickInput): FirstPersonInput {
  return tick
}

/**
 * Feeds browser events into `input`: keys on the window, and on the canvas a click that asks for
 * pointer lock, mouse look while locked, and the main button to fire. Where pointer lock is refused,
 * dragging on the canvas looks around instead. While `active()` is false (another screen is up)
 * nothing reaches `input` and the canvas is left to that screen.
 */
export function bindInput(canvas: HTMLCanvasElement, input: Input, active: () => boolean = () => true): void {
  let dragging = false
  const locked = () => document.pointerLockElement === canvas

  window.addEventListener('keydown', (e) => {
    if (!active()) return
    if (GAME_CODES.has(e.code)) e.preventDefault()
    input.press(e.code, e.repeat)
  })
  window.addEventListener('keyup', (e) => input.release(e.code))
  window.addEventListener('blur', () => input.releaseAll())
  canvas.addEventListener('mousedown', (e) => {
    if (e.button !== 0 || !active()) return
    if (locked()) {
      input.press('Mouse0', false)
      return
    }
    dragging = true
    // Some browsers return no promise here; a refusal leaves drag-to-look in charge.
    Promise.resolve(canvas.requestPointerLock()).catch(() => {})
  })
  window.addEventListener('mouseup', (e) => {
    if (e.button !== 0) return
    dragging = false
    input.release('Mouse0')
  })
  window.addEventListener('mousemove', (e) => {
    if (active() && (locked() || dragging)) input.look(e.movementX, e.movementY)
  })
}

/** One simulation step's player input, as plain data. */
export interface StepInput {
  /** Strafe: -1 left to 1 right. */
  readonly moveX: number
  /** -1 back to 1 forward. The vector (moveX, moveZ) is never longer than 1. */
  readonly moveZ: number
  /** Radians to add to the yaw; positive turns left. */
  readonly yawDelta: number
  /** Radians to add to the pitch; positive looks up. */
  readonly pitchDelta: number
  /** Held down. */
  readonly sprint: boolean
  /** Pressed at least once since the previous step. */
  readonly fire: boolean
  /** Pressed at least once since the previous step. */
  readonly interact: boolean
}

export interface Input {
  /** This step's input. Call once per step: it hands over the look and the presses gathered since the last call. */
  take(): StepInput
  /** Look gathered since the last `take`, so a draw between steps can turn the view without waiting. */
  pendingLook(): { readonly yaw: number; readonly pitch: number }
  /**
   * An injected input, as from `window.__dino.act`. `moveX`, `moveZ` and `sprint` hold until set again;
   * `yawDelta` and `pitchDelta` add to the next step's look; `fire` and `interact` press once.
   * Throws a TypeError for anything else.
   */
  act(raw: unknown): void
  /** A key or button, by `KeyboardEvent.code`, or `Mouse0` for the main button. */
  press(code: string, repeat: boolean): void
  release(code: string): void
  releaseAll(): void
  /** Mouse movement in CSS pixels. */
  look(dx: number, dy: number): void
}

const LOOK_RADIANS_PER_PIXEL = 0.0025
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
const FIRE_CODES = ['Mouse0', 'KeyF']
const INTERACT_CODES = ['KeyE']

/** Input as plain state, fed by `bindInput` in the browser or by `act` from a headless player. */
export function createInput(): Input {
  const held = new Set<string>()
  const injected = { moveX: 0, moveZ: 0, sprint: false }
  let yaw = 0
  let pitch = 0
  let fire = false
  let interact = false

  return {
    take() {
      let x = injected.moveX
      let z = injected.moveZ
      for (const code of held) {
        const [dx, dz] = MOVE_KEYS[code] ?? [0, 0]
        x += dx
        z += dz
      }
      const scale = Math.max(1, Math.hypot(x, z))
      const step: StepInput = {
        moveX: x / scale,
        moveZ: z / scale,
        yawDelta: yaw,
        pitchDelta: pitch,
        sprint: injected.sprint || SPRINT_KEYS.some((code) => held.has(code)),
        fire,
        interact,
      }
      yaw = pitch = 0
      fire = interact = false
      return step
    },
    pendingLook: () => ({ yaw, pitch }),
    act(raw) {
      const input = parseAct(raw)
      injected.moveX = input.moveX ?? injected.moveX
      injected.moveZ = input.moveZ ?? injected.moveZ
      injected.sprint = input.sprint ?? injected.sprint
      yaw += input.yawDelta ?? 0
      pitch += input.pitchDelta ?? 0
      fire ||= input.fire === true
      interact ||= input.interact === true
    },
    press(code, repeat) {
      held.add(code)
      if (repeat) return
      fire ||= FIRE_CODES.includes(code)
      interact ||= INTERACT_CODES.includes(code)
    },
    release: (code) => held.delete(code),
    releaseAll: () => held.clear(),
    look(dx, dy) {
      yaw -= dx * LOOK_RADIANS_PER_PIXEL
      pitch -= dy * LOOK_RADIANS_PER_PIXEL
    },
  }
}

const AXES = ['moveX', 'moveZ'] as const
const DELTAS = ['yawDelta', 'pitchDelta'] as const
const FLAGS = ['sprint', 'fire', 'interact'] as const
const isOneOf = <T extends string>(names: readonly T[], key: string): key is T => names.some((name) => name === key)

/** Checks an injected input field by field. */
function parseAct(raw: unknown): Partial<StepInput> {
  if (typeof raw !== 'object' || raw === null) throw new TypeError(`act takes an object such as { moveZ: 1 }, got ${String(raw)}`)
  const out: { -readonly [K in keyof StepInput]?: StepInput[K] } = {}
  for (const [key, value] of Object.entries(raw)) {
    if (isOneOf(AXES, key) && typeof value === 'number' && value >= -1 && value <= 1) out[key] = value
    else if (isOneOf(DELTAS, key) && typeof value === 'number' && Number.isFinite(value)) out[key] = value
    else if (isOneOf(FLAGS, key) && typeof value === 'boolean') out[key] = value
    else {
      const known = [...AXES, ...DELTAS, ...FLAGS].join(', ')
      throw new TypeError(`act: ${key} = ${JSON.stringify(value)} is not valid. Fields: ${known}; moveX and moveZ in [-1, 1].`)
    }
  }
  return out
}

/**
 * Feeds browser events into `input`: keys on the window, and on the canvas a click that asks for
 * pointer lock, mouse look while locked, and the main button to fire. Where pointer lock is refused,
 * dragging on the canvas looks around instead.
 */
export function bindInput(canvas: HTMLCanvasElement, input: Input): void {
  let dragging = false
  const locked = () => document.pointerLockElement === canvas

  window.addEventListener('keydown', (e) => input.press(e.code, e.repeat))
  window.addEventListener('keyup', (e) => input.release(e.code))
  window.addEventListener('blur', () => input.releaseAll())
  canvas.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return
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
    if (locked() || dragging) input.look(e.movementX, e.movementY)
  })
}

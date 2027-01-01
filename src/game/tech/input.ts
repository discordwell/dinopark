import type { BreachState, FirstPersonInput } from '../../contract/breach.ts'
import { runsAtYou } from '../../core/breach/animals/prowl.ts'
import * as exact from '../../core/geom/exactMath.ts'
import { pressed } from '../front/keys.ts'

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
  /** The map's key went down since the previous tick (a key's repeat is not a press). Absent: it did not. */
  readonly mapPressed?: true
  /** The map held up by an injected input (`act({ map: true })`), not by a key. Absent: not. */
  readonly mapInjected?: true
  /**
   * 2026-12-23 (playtest one-3 held C and stood all the while, then tapped it to stand and crawled for fifty seconds): each press of C
   * gets you down or up, and a run begun stands you up (breachInput, `&night=one`). R369, 2026-12-24 (far-5 held it, and stood where he meant to be down): it is
   * both. Pressed, it stays; held for HELD_TICKS and more, it is for as long as it is held. Absent: up.
   */
  readonly staysDown?: true
  /** Down by an injected input (`act({ crouch: true })`), not by a key. Absent: not. */
  readonly crouchInjected?: true
  /** C went down since the previous tick. Absent: it did not. */
  readonly crouchPressed?: true
  /** lane/no-screen (R237): one of the other keys a hand tries for use is held or was tapped. Absent: none. */
  readonly useToo?: true
}

/**
 * What a press of C does now (`crouchKeyOf`), where it is not down or up by turns. `climbs`: on a ladder or under a lid it is only that key and changes nothing about how you stand after it. `folds`: it puts the map away and
 * leaves you as you are. `hides`: something runs at you, and it gets you down, or keeps you there; only a second press at once, or a run, stands you up.
 */
export type CrouchKey = 'climbs' | 'folds' | 'hides'

export interface Input {
  /** This tick's input. Call once per tick: it hands over the look and the presses gathered since the last call. */
  take(crouch?: CrouchKey): TickInput
  /** Look gathered since the last `take`, so a draw between ticks can turn the view without waiting. */
  pendingLook(): { readonly yaw: number; readonly pitch: number }
  /**
   * An injected input, as from `window.__dino.act({ hold })`. `moveX`, `moveZ`, `sprint`, `crouch`,
   * `use` and `map` hold until set again; `yawDelta` and `pitchDelta` add to the next tick's look;
   * `fire`, `choose` and `interact` press once. Throws a TypeError for anything else.
   */
  act(raw: unknown): void
  /** A key or button, by `KeyboardEvent.code`, or `Mouse0` for the main button. */
  press(code: string, repeat: boolean): void
  release(code: string): void
  /** Lets go of every key and drops presses and look not yet taken. An injected hold stays until `act` changes it, and so does being down: a pause does not stand you up. */
  releaseAll(): void
  /** On your feet, or down: as the night that is up now has you, one that begins or one that was left and is opened again (458, far-9: it had been down, and stood in the open as its game came back). */
  stands(down: boolean): void
  /** Mouse movement in CSS pixels. */
  look(dx: number, dy: number): void
  /** How `look` turns from now on: the player's look speed, clamped to LOOK_SPEED, and either way the other way round. */
  setLook(speed: number, upTurned?: boolean, sideTurned?: boolean): void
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
/** C down for so many ticks is held, not pressed: half a second. */
const HELD_TICKS = 15
/** The second press of C that stands you up with something running at you comes within so many ticks: a second and a half. */
const SURE_TICKS = 45
const USE_KEYS = ['KeyE']
// lane/no-screen (R237): in the night with no screen nothing names the key, so the others a hand tries first do it too (breachInput).
const USE_TOO = ['KeyF', 'Enter', 'Space']
const FIRE_CODES = ['Mouse0']
// lane/no-screen (R238), read only under the night with no screen: the gun up at the eye, held; the cylinder out, held; the other gun, pressed.
const AIM_CODES = ['Mouse2']
const OPEN_KEYS = ['KeyR']
const SWAP_CODES = ['KeyQ', 'Wheel']
// R381: the hand lamp he has found, on or out.
const LAMP_CODES = ['KeyL']
// R42, R56: held, the map up in your hand; under the map's night a press raises it and a press lowers it (breachInput).
const MAP_KEYS = ['KeyM', 'Tab']
const CHOOSE_CODES: Record<string, 'contain' | 'escape'> = { Digit1: 'contain', Digit2: 'escape' }

/** Every code the first-person screen answers, so the page can keep them from scrolling or typing. */
export const GAME_CODES: ReadonlySet<string> = new Set([
  ...Object.keys(MOVE_KEYS),
  ...SPRINT_KEYS,
  ...CROUCH_KEYS,
  ...USE_KEYS,
  ...MAP_KEYS,
  ...Object.keys(CHOOSE_CODES),
  ...OPEN_KEYS,
  'KeyQ',
  ...LAMP_CODES,
  'KeyF',
  'Enter',
  'Space',
])

type Held = { moveX: number; moveZ: number; sprint: boolean; crouch: boolean; use: boolean; map: boolean; aim: boolean; open: boolean }

/** Input as plain state, fed by `bindInput` in the browser or by `act` from a headless player. */
export function createInput(): Input {
  const keys = new Set<string>()
  let held: Held = { moveX: 0, moveZ: 0, sprint: false, crouch: false, use: false, map: false, aim: false, open: false }
  let yaw = 0
  let pitch = 0
  let fire = false
  let interact = false
  let mapPressed = false
  let down = false
  let crouchPressed = false
  /** Ticks C has been down since a press of it that got you down; null: no such press, or let go of. */
  let crouchFor: number | null = null
  /** Ticks left in which a second press of C stands you up though something runs at you. */
  let sureFor = 0
  let runBegun = false
  let swap = false
  let lamp = false
  let tapped = false
  let choose: FirstPersonInput['choose'] = null
  let [across, up]: [number, number] = [LOOK_SPEED.standard, LOOK_SPEED.standard]
  const anyKey = (codes: readonly string[]) => codes.some((code) => keys.has(code))
  const dropPresses = () => {
    yaw = pitch = 0
    fire = interact = mapPressed = swap = lamp = tapped = crouchPressed = runBegun = false
    choose = null
  }

  return {
    take(crouch) {
      if (runBegun) down = false
      if (sureFor > 0) sureFor--
      if (crouchPressed && crouch !== 'climbs' && crouch !== 'folds') {
        const stays = crouch === 'hides' && down && sureFor === 0
        // Let go again within the same picture (a slow machine): the key is not held, and its next press gets him up.
        crouchFor = stays || (down = !down) === false || !anyKey(CROUCH_KEYS) ? null : 0
        sureFor = stays ? SURE_TICKS : 0
      } else if (crouchFor !== null) crouchFor++
      let x = held.moveX
      let z = held.moveZ
      for (const code of keys) {
        const [dx, dz] = MOVE_KEYS[code] ?? [0, 0]
        x += dx
        z += dz
      }
      const scale = Math.max(1, exact.hypot2(x, z))
      const tick: TickInput = {
        moveX: x / scale,
        moveZ: z / scale,
        yawDelta: yaw,
        pitchDelta: pitch,
        sprint: held.sprint || anyKey(SPRINT_KEYS),
        crouch: held.crouch || anyKey(CROUCH_KEYS) || crouchPressed,
        // A tap of E that goes down and up between two ticks (a slow frame) still gives one tick of use.
        use: held.use || anyKey(USE_KEYS) || interact,
        // Absent is down (the contract's IDLE_INPUT has no map).
        ...(held.map || anyKey(MAP_KEYS) ? { map: true } : {}),
        fire,
        choose,
        interact,
        ...(held.aim || anyKey(AIM_CODES) ? { aim: true } : {}),
        ...(held.open || anyKey(OPEN_KEYS) ? { open: true } : {}),
        ...(swap ? { swap: true } : {}),
        ...(lamp ? { lamp: true } : {}),
        ...(tapped || anyKey(USE_TOO) ? { useToo: true } : {}),
        ...(mapPressed ? { mapPressed: true } : {}),
        ...(held.map ? { mapInjected: true } : {}),
        ...(down ? { staysDown: true } : {}),
        ...(crouchPressed ? { crouchPressed: true } : {}),
        ...(held.crouch ? { crouchInjected: true } : {}),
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
        aim: input.aim ?? held.aim,
        open: input.open ?? held.open,
      }
      yaw += input.yawDelta ?? 0
      pitch += input.pitchDelta ?? 0
      fire ||= input.fire === true
      interact ||= input.interact === true
      swap ||= input.swap === true
      lamp ||= input.lamp === true
      choose = input.choose ?? choose
    },
    press(code, repeat) {
      keys.add(code)
      if (repeat) return
      crouchPressed ||= CROUCH_KEYS.includes(code)
      runBegun ||= SPRINT_KEYS.includes(code)
      fire ||= FIRE_CODES.includes(code)
      interact ||= USE_KEYS.includes(code)
      mapPressed ||= MAP_KEYS.includes(code)
      swap ||= SWAP_CODES.includes(code)
      lamp ||= LAMP_CODES.includes(code)
      tapped ||= USE_TOO.includes(code)
      choose = CHOOSE_CODES[code] ?? choose
    },
    release(code) {
      keys.delete(code)
      if (!CROUCH_KEYS.includes(code)) return
      if (crouchFor !== null && crouchFor >= HELD_TICKS) down = false
      crouchFor = null
    },
    releaseAll() {
      keys.clear()
      crouchFor = null
      dropPresses()
    },
    stands(low) {
      down = low
    },
    look(dx, dy) {
      yaw -= dx * LOOK_RADIANS_PER_PIXEL * across
      pitch -= dy * LOOK_RADIANS_PER_PIXEL * up
    },
    setLook(speed, upTurned = false, sideTurned = false) {
      const by = Math.min(LOOK_SPEED.max, Math.max(LOOK_SPEED.min, speed))
      across = sideTurned ? -by : by
      up = upTurned ? -by : by
    },
  }
}

const AXES = ['moveX', 'moveZ'] as const
const DELTAS = ['yawDelta', 'pitchDelta'] as const
const FLAGS = ['sprint', 'crouch', 'use', 'map', 'fire', 'interact', 'aim', 'open', 'swap', 'lamp'] as const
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
export function firstPersonOf({ interact: _interact, mapPressed: _pressed, mapInjected: _injected, staysDown: _stays, crouchInjected: _low, crouchPressed: _c, useToo: _too, ...tick }: TickInput): FirstPersonInput {
  return tick
}

/** On a ladder or under a hatch's lid: there C is only its key, held or pressed, and means down again (rooms.ts). */
export const climbs = (b: Pick<BreachState, 'rooms'>): boolean => b.rooms?.move !== undefined

const mapIsUp = (b: Pick<BreachState, 'map'>): boolean => b.map !== null && b.map.raisedSeconds > 0

/** 637 (playtest far-11, 2026-12-27: "C that stands me up instead of down, twice tonight at the worst moment"): it had not known that it was down, and once it had the map in its hands. */
export const crouchKeyOf = (b: BreachState): CrouchKey | undefined => (climbs(b) ? 'climbs' : b.prowl === undefined || b.opening !== null ? undefined : runsAtYou(b) ? 'hides' : mapIsUp(b) ? 'folds' : undefined)

/**
 * The tick the breach is given, from the keys and the night as it stands. 08 section 2.2 and R186 (1) (Addendum 31: "M
 * raises the map and M lowers it"): under the map's night a press of the map's key raises the map when it is down and
 * lowers it when it is up, and between presses it stays as the rules left it: up while `raisedSeconds` runs, and down,
 * once anything has brought it down (a knock, R81 and R183 (1); the waking), until the next press. Counted on the press
 * and not the key's state, so a tap between two slow frames counts once and a long press does not lower it again. Today's
 * night keeps R42's hold. An injected hold holds it up on either night.
 */
export function breachInput(b: BreachState, tick: TickInput): FirstPersonInput {
  // lane/no-screen (R238): aiming, the cylinder and the change of guns belong to your own hands; no other night hears of them.
  const { aim, open, swap, lamp, ...plain } = firstPersonOf(tick)
  const given: FirstPersonInput = b.hands === undefined ? plain : { ...plain, use: plain.use || tick.useToo === true, ...(aim ? { aim } : {}), ...(open ? { open } : {}), ...(swap ? { swap } : {}), ...(lamp ? { lamp } : {}) }
  // The older nights go on as they were: down for as long as C is held.
  const fp = b.prowl === undefined || climbs(b) ? given : { ...given, crouch: tick.staysDown === true || tick.crouchInjected === true }
  if (b.mapNight === undefined) return fp
  const { map: _held, ...rest } = fp
  // R206 (ruling M, 2026-12-21): out of the door the map is down, so the first press raises it.
  const up = mapIsUp(b), folds = tick.crouchPressed === true && up && b.prowl !== undefined && !climbs(b)
  return (!folds && (tick.mapPressed === true ? !up : up)) || tick.mapInjected === true ? { ...rest, map: true } : rest
}

/**
 * Feeds browser events into `input`: keys on the window, and on the canvas a click that asks for
 * pointer lock, mouse look while locked, and the main button to fire. Where pointer lock is refused,
 * dragging on the canvas looks around instead. While `active()` is false (another screen is up)
 * nothing reaches `input` and the canvas is left to that screen. With `signal` given up they are gone.
 */
export function bindInput(canvas: HTMLCanvasElement, input: Input, active: () => boolean = () => true, signal: AbortSignal = new AbortController().signal): void {
  let dragging = false
  const locked = () => document.pointerLockElement === canvas

  window.addEventListener('keydown', (e) => {
    if (!active()) return
    if (GAME_CODES.has(e.code)) e.preventDefault()
    input.press(e.code, e.repeat)
  }, { signal })
  window.addEventListener('keyup', (e) => input.release(e.code), { signal })
  window.addEventListener('blur', () => input.releaseAll(), { signal })
  // lane/no-screen (R238): the other button raises the gun, the wheel changes it; the page's own menu stays away while the view has the mouse.
  canvas.addEventListener('contextmenu', (e) => {
    if (active()) e.preventDefault()
  }, { signal })
  canvas.addEventListener('wheel', (e) => {
    if (active() && locked()) {
      e.preventDefault()
      input.press(pressed('Wheel'), false)
      input.release(pressed('Wheel'))
    }
  }, { passive: false, signal })
  canvas.addEventListener('mousedown', (e) => {
    if (active() && locked()) {
      e.preventDefault()
      input.press(pressed(`Mouse${e.button}`), false)
      return
    }
    if (e.button !== 0 || !active()) return
    dragging = true
    // Some browsers return no promise here; a refusal leaves drag-to-look in charge.
    Promise.resolve(canvas.requestPointerLock()).catch(() => {})
  }, { signal })
  window.addEventListener('mouseup', (e) => {
    input.release(pressed(`Mouse${e.button}`))
    if (e.button === 0) dragging = false
  }, { signal })
  window.addEventListener('mousemove', (e) => {
    if (active() && (locked() || dragging)) input.look(e.movementX, e.movementY)
  }, { signal })
}

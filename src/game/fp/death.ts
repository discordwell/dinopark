/**
 * R80: you see what kills you. The rules reload the save on the tick of the hit, so the frame the
 * player last saw before it (the animal in the air, the head down for the charge) is kept by the
 * screen and drawn again for the rules' WAKE.holdSeconds: the eye is thrown back until the animal that hit
 * it (the rules' `by`, FirstPersonView.killedBy) fits the frame and turns to it over DEATH_BEAT.turnSeconds, and the animals' clips run on, so
 * the leap lands in view. Then one short
 * red beat, the same every time, over the restart. The tunnel's catch is held and reddened the same way,
 * its own red (o.caught) gone under the held sight by the time the beat's starts. Look, round thirteen: as the
 * view comes back the eye is on what you woke at, then turns to your own aim (WAKE_TURN); the row of faces
 * crosses the man the death cost then (R129 (1), hud.ts), and a night begun again holds on the door swinging shut.
 */
import { assetSpec } from '../../contract/asset-names.ts'
import type { EntityView, FirstPersonView } from '../../contract/view.ts'
import { WAKE } from '../../core/data/breach.ts'
import { DEATH_BEAT, NIGHT_PRINT, WAKE_LINES, WAKE_READ, WAKE_TURN } from '../../core/data/look.ts'

export interface DeathFrame {
  /** The view to draw this frame: the kept last sight during the beat, the live view after it. */
  readonly view: FirstPersonView
  /** The red beat's strength, 0 to 1. */
  readonly red: number
  /** True while the kept last sight is drawn in place of the live view. */
  readonly beat: boolean
  /**
   * R119: where you wake, in one line, from the red beat until it has been read (WAKE_READ, round fourteen); for the
   * tunnel's catch through the red beat alone; null otherwise.
   */
  readonly line: string | null
  /** True while a plain waking's line stands (not a night begun again, not the catch): the row of faces stays up with it. */
  readonly woke: boolean
}

/**
 * R119: the line for a waking, from the rules' caption on the frame of the reload (captionOf in
 * firstPersonView.ts: "You died. Back outside the bunker door." or "... at the last station.").
 */
export function wakeLine(caption: string | null): string {
  return caption !== null && /station/i.test(caption) ? WAKE_LINES.station : WAKE_LINES.door
}

/**
 * How sure a clip makes an animal the one that struck (firstPersonView.ts MODE_CLIPS): a leap or a
 * charge lands the blow; `attack` is a swing or a pack crouched to leap; `run` a leap or charge
 * without its own clip. Lower is surer.
 */
const STRUCK: Readonly<Record<string, number>> = { leap: 0, charge: 0, attack: 1, run: 2 }

const animal = (e: EntityView) => e.asset.startsWith('animal.')

/**
 * The animal that hit the player: the one the rules name (`by`, drawn under `key`) if it is in the
 * last sight; else the surest striker within reach, the nearest of those.
 */
export function killerOf(view: FirstPersonView, key?: string): EntityView | null {
  const named = key === undefined ? undefined : view.entities.find((e) => e.key === key)
  if (named) return named
  const eye = view.camera.at
  const far = (e: EntityView) => Math.hypot(e.at.x - eye.x, e.at.z - eye.z)
  const sure = (e: EntityView) => (e.clip !== null ? (STRUCK[e.clip] ?? 3) : 3)
  const near = view.entities.filter((e) => animal(e) && far(e) <= DEATH_BEAT.reachMetres)
  return near.sort((a, b) => sure(a) - sure(b) || far(a) - far(b))[0] ?? null
}

/**
 * Where the eye is thrown back to so the whole of `e` fits the frame: along the line from it, to the
 * distance at which its height fills DEATH_BEAT.fill of the frame's height, or where it stands if it
 * already does. A large animal at arm's length is a grey wall otherwise (a triceratops' charge).
 */
export function thrownTo(view: FirstPersonView, e: EntityView): { x: number; y: number; z: number } {
  const eye = view.camera.at
  const dx = eye.x - e.at.x
  const dz = eye.z - e.at.z
  const d = Math.max(1e-3, Math.hypot(dx, dz))
  const height = assetSpec(e.asset).size[1] * e.scale
  // The breach is drawn at the night's field (fpScreen.ts), whatever the view asks.
  const need = height / DEATH_BEAT.fill / (2 * Math.tan((NIGHT_PRINT.fovDegrees * Math.PI) / 360))
  const back = Math.max(d, need)
  return { x: e.at.x + (dx / d) * back, y: eye.y, z: e.at.z + (dz / d) * back }
}

/** The yaw and pitch from `eye` that put the middle of `e` at the centre of the frame (forward(yaw) is (-sin, -cos)). */
export function aimAt(eye: { x: number; y: number; z: number }, e: EntityView): { yaw: number; pitch: number } {
  const dx = e.at.x - eye.x
  const dz = e.at.z - eye.z
  const middle = e.at.y + assetSpec(e.asset).size[1] * e.scale * DEATH_BEAT.aimHeight
  return { yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(middle - eye.y, Math.max(0.3, Math.hypot(dx, dz))) }
}

/** The kept last sight, `seconds` into the beat: the eye thrown back and turned toward the killer, the clips run on, nothing in the hands. */
export function lastSight(from: FirstPersonView, killer: EntityView | null, seconds: number): FirstPersonView {
  const t = Math.min(1, seconds / DEATH_BEAT.turnSeconds)
  const ease = t * t * (3 - 2 * t)
  const start = from.camera.at
  const end = killer ? thrownTo(from, killer) : start
  const aim = killer ? aimAt(end, killer) : { yaw: from.camera.yaw, pitch: from.camera.pitch }
  // Turn the short way round.
  const dyaw = Math.atan2(Math.sin(aim.yaw - from.camera.yaw), Math.cos(aim.yaw - from.camera.yaw))
  const at = { x: start.x + (end.x - start.x) * ease, y: start.y, z: start.z + (end.z - start.z) * ease }
  return {
    ...from,
    camera: { ...from.camera, at, yaw: from.camera.yaw + dyaw * ease, pitch: from.camera.pitch + (aim.pitch - from.camera.pitch) * ease, hitSecondsAgo: null },
    // Nothing in the hands between you and it.
    entities: from.entities.filter((e) => !e.key.startsWith('held:')).map((e) => (e.clip === null ? e : { ...e, clipTime: e.clipTime + seconds })),
    hud: { ...from.hud, prompt: null, hold: null, caption: null, map: null },
    sounds: [],
    moments: [],
    glints: [],
  }
}

/** The yaw and pitch from `eye` to a point (forward(yaw) is (-sin, -cos)). */
function aimAtPoint(eye: { x: number; y: number; z: number }, p: { x: number; y: number; z: number }): { yaw: number; pitch: number } {
  const dx = p.x - eye.x
  const dz = p.z - eye.z
  return { yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(p.y - eye.y, Math.max(0.3, Math.hypot(dx, dz))) }
}

/**
 * Look, round thirteen (WAKE_TURN): `seconds` after the view comes back, the eye on what you woke at
 * (`wakeAt`) for `hold` seconds, then turned the short way to your own aim over WAKE_TURN.turnSeconds. R129 (2):
 * a night begun again (`again`) holds on the bunker door while it swings shut behind you, as in the opening.
 */
export function wakeTurn(view: FirstPersonView, seconds: number, again: boolean): FirstPersonView {
  if (view.wakeAt === undefined) return view
  const hold = again ? WAKE_TURN.againSeconds : WAKE_TURN.holdSeconds
  const t = Math.min(1, Math.max(0, (seconds - hold) / WAKE_TURN.turnSeconds))
  const ease = t * t * (3 - 2 * t)
  const aim = aimAtPoint(view.camera.at, view.wakeAt)
  const dyaw = Math.atan2(Math.sin(view.camera.yaw - aim.yaw), Math.cos(view.camera.yaw - aim.yaw))
  const camera = { ...view.camera, yaw: aim.yaw + dyaw * ease, pitch: aim.pitch + (view.camera.pitch - aim.pitch) * ease }
  if (!again) return { ...view, camera }
  // The door's clip 'closed' runs 0 (open) to 1 (shut), as the opening swings it (src/core/view/opening.ts).
  const shut = Math.min(1, seconds / hold)
  return { ...view, camera, entities: view.entities.map((e) => (e.key === 'opening:door' ? { ...e, clip: 'closed', clipTime: shut } : e)) }
}

/**
 * Round fourteen (WAKE_READ): how long a waking's line stands, from the first frame of the red beat. It goes once
 * WAKE_READ.seconds have passed and the player has moved for WAKE_READ.movedSeconds, whichever comes later.
 */
interface Reading {
  readonly line: string
  readonly again: boolean
  seconds: number
  moved: number
  at: { x: number; z: number }
}

function reading(r: Reading, view: FirstPersonView, frameSeconds: number): boolean {
  r.seconds += frameSeconds
  const at = view.camera.at
  if (Math.hypot(at.x - r.at.x, at.z - r.at.z) > WAKE_READ.stillMetres) r.moved += frameSeconds
  r.at = { x: at.x, z: at.z }
  return r.seconds < WAKE_READ.seconds || r.moved < WAKE_READ.movedSeconds
}

/** Presentation state kept from the frames: the last view, the beat while it runs, and the waking's line while it is read. */
export function createDeathBeat(): { frame(view: FirstPersonView, frameSeconds: number): DeathFrame } {
  let last: FirstPersonView | null = null
  let beat: { from: FirstPersonView; killer: EntityView | null; seconds: number; line: string; again: boolean; caught: boolean } | null = null
  let read: Reading | null = null
  return {
    frame(view, frameSeconds) {
      // A reload is a death in the breach (the opening's catch keeps reloads at 0). R129 (2): the view says when it
      // was the night lost, begun again at the door.
      if (last !== null && view.opening === null && view.hud.reloads > last.hud.reloads) {
        const again = view.again === true
        beat = { from: last, killer: killerOf(last, view.killedBy), seconds: 0, line: again ? WAKE_LINES.again : wakeLine(view.hud.caption), again, caught: false }
        read = null
      }
      // Round ten (gameplay's 07:50Z ask, R119): the tunnel's catch is a death too, the raptor's lunge kept as the last sight.
      else if (last?.opening && view.opening && view.opening.caught > 0 && last.opening.caught === 0) {
        beat = { from: last, killer: killerOf(last, 'opening:raptor'), seconds: 0, line: WAKE_LINES.caught, again: false, caught: true }
        read = null
      } else if (beat) beat.seconds += frameSeconds
      last = view
      const quiet = { view, red: 0, beat: false, line: null, woke: false }
      if (!beat) {
        if (read === null) return quiet
        if (!reading(read, view, frameSeconds)) {
          read = null
          return quiet
        }
        return { view, red: 0, beat: false, line: read.line, woke: !read.again }
      }
      if (beat.seconds < WAKE.holdSeconds) return { view: lastSight(beat.from, beat.killer, beat.seconds), red: 0, beat: true, line: null, woke: false }
      const woke = beat.seconds - WAKE.holdSeconds
      // The waking's line is read from the red beat's first frame (the tunnel's catch keeps the red beat alone).
      if (!beat.caught && read === null) read = { line: beat.line, again: beat.again, seconds: 0, moved: 0, at: { x: view.camera.at.x, z: view.camera.at.z } }
      const standing = read !== null && reading(read, view, woke === 0 ? 0 : frameSeconds)
      const turned = view.opening === null ? (beat.again ? WAKE_TURN.againSeconds : WAKE_TURN.holdSeconds) + WAKE_TURN.turnSeconds : 0
      const red = Math.max(0, 1 - woke / WAKE.redSeconds)
      const line = beat.caught ? (red > 0 ? beat.line : null) : standing ? beat.line : null
      if (!standing) read = null
      if (woke >= Math.max(WAKE.redSeconds, turned)) {
        beat = null
        return { view, red: 0, beat: false, line, woke: line !== null && read !== null && !read.again }
      }
      return { view: view.opening === null ? wakeTurn(view, woke, beat.again) : view, red, beat: false, line, woke: line !== null && read !== null && !read.again }
    },
  }
}

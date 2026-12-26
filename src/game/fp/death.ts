/**
 * R80, R143 (2026-12-19: nothing but the player's hand moves the eye): the rules reload the save on the tick of the hit, so
 * the frame the player last saw before it is kept by the screen and drawn again for the rules' WAKE.holdSeconds: since R385 (2026-12-26)
 * as he goes down and what took him comes over him (src/core/view/takenView.ts), and held still as you saw it where nobody can be shown.
 * Then it is dark for WAKE.darkSeconds, one short red beat, the same every time, over the restart, and
 * one line naming where you wake. The tunnel's catch is held and reddened the same way, its own red (o.caught) gone
 * under the held sight by the time the beat's starts. The row of faces crosses the man the death cost then (R129 (1),
 * hud.ts). Until R143 the eye was thrown back and turned to the animal that hit you (DEATH_BEAT), and on waking turned
 * to what you woke at (WAKE_TURN); both took the view from the player and are gone.
 */
import type { FirstPersonView } from '../../contract/view.ts'
import { WAKE } from '../../core/data/breach.ts'
import { WAKE_LINES, WAKE_READ } from '../../core/data/look.ts'
import { takenView } from '../../core/view/takenView.ts'
import type { TakenView } from '../../contract/view.ts'

export interface DeathFrame {
  /** The view to draw this frame: the kept last sight during the beat, the live view after it. */
  readonly view: FirstPersonView
  /** The red beat's strength, 0 to 1. */
  readonly red: number
  /** True while the kept last sight is drawn in place of the live view. */
  readonly beat: boolean
  /**
   * R119: where you wake, in one line, from the red beat until it has been read (WAKE_READ, round fourteen), the
   * tunnel's catch's as well (round twenty); null otherwise.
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

/** The kept last sight, `seconds` into the beat: as he goes down under who took him, or, with nobody to show, as you saw it, the clips run on; nothing asked or said over it. */
export function lastSight(from: FirstPersonView, seconds: number, taken?: TakenView): FirstPersonView {
  const shown = taken !== undefined && from.entities.some((e) => e.key === taken.by) ? takenView(from, taken, seconds) : { ...from, camera: { ...from.camera, hitSecondsAgo: null }, entities: from.entities.map((e) => (e.clip === null ? e : { ...e, clipTime: e.clipTime + seconds })) }
  return {
    ...shown,
    hud: { ...from.hud, prompt: null, hold: null, caption: null, map: null },
    sounds: [],
    moments: [],
    glints: [],
  }
}

/**
 * Round fourteen (WAKE_READ): how long a waking's line stands, from the first frame of the red beat. It goes once
 * WAKE_READ.seconds have passed and the player has moved for WAKE_READ.movedSeconds, whichever comes later, and by
 * WAKE_READ.mostSeconds in any case (look round twenty).
 */
interface Reading {
  readonly line: string
  /** A plain waking (not a night begun again, not the catch): the row of faces stays up with it. */
  readonly plain: boolean
  seconds: number
  moved: number
  at: { x: number; z: number }
}

function reading(r: Reading, view: FirstPersonView, frameSeconds: number): boolean {
  r.seconds += frameSeconds
  const at = view.camera.at
  if (Math.hypot(at.x - r.at.x, at.z - r.at.z) > WAKE_READ.stillMetres) r.moved += frameSeconds
  r.at = { x: at.x, z: at.z }
  return r.seconds < WAKE_READ.seconds || (r.moved < WAKE_READ.movedSeconds && r.seconds < WAKE_READ.mostSeconds)
}

/** Presentation state kept from the frames: the last view, the beat while it runs, and the waking's line while it is read. */
export function createDeathBeat(): { frame(view: FirstPersonView, frameSeconds: number): DeathFrame } {
  let last: FirstPersonView | null = null
  let beat: { from: FirstPersonView; seconds: number; line: string; again: boolean; caught: boolean; taken?: TakenView } | null = null
  let read: Reading | null = null
  return {
    frame(view, frameSeconds) {
      // A reload is a death in the breach (the opening's catch keeps reloads at 0). R129 (2): the view says when it
      // was the night lost, begun again at the door.
      if (last !== null && view.opening === null && view.hud.reloads > last.hud.reloads) {
        const again = view.again === true
        beat = { from: last, seconds: 0, line: again ? WAKE_LINES.again : wakeLine(view.hud.caption), again, caught: false, ...(view.taken === undefined ? {} : { taken: view.taken }) }
        read = null
      }
      // Round ten (gameplay's 07:50Z ask, R119): the tunnel's catch is a death too, the raptor's lunge kept as the last sight.
      else if (last?.opening && view.opening && view.opening.caught > 0 && last.opening.caught === 0) {
        beat = { from: last, seconds: 0, line: WAKE_LINES.caught, again: false, caught: true }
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
        return { view, red: 0, beat: false, line: read.line, woke: read.plain }
      }
      if (beat.seconds < WAKE.holdSeconds) return { view: lastSight(beat.from, beat.seconds, beat.taken), red: 0, beat: true, line: null, woke: false }
      const woke = beat.seconds - WAKE.holdSeconds
      // The waking's line is read from the red beat's first frame; look round twenty: the tunnel's catch's too (stranger O
      // never saw it standing through the red beat alone).
      if (read === null) read = { line: beat.line, plain: !beat.again && !beat.caught, seconds: 0, moved: 0, at: { x: view.camera.at.x, z: view.camera.at.z } }
      const standing = reading(read, view, woke === 0 ? 0 : frameSeconds)
      const red = Math.min(1, Math.max(0, 1 - (woke - WAKE.darkSeconds) / WAKE.redSeconds))
      const line = standing ? beat.line : null
      const plain = standing && read.plain
      if (!standing) read = null
      if (woke >= WAKE.darkSeconds + WAKE.redSeconds) {
        beat = null
        return { view, red: 0, beat: false, line, woke: plain }
      }
      return { view, red, beat: false, line, woke: plain }
    },
  }
}

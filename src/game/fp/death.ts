/**
 * R80: you see what kills you. The rules reload the save on the tick of the hit, so the frame the
 * player last saw before it (the animal in the air, the head down for the charge) is kept by the
 * screen and drawn again for DEATH_BEAT.holdSeconds: the eye turns to the animal that hit it over
 * DEATH_BEAT.turnSeconds and the animals' clips run on, so the leap lands in view. Then one short
 * red beat, the same every time, over the restart. The opening's catch (o.caught) is its own red.
 */
import { assetSpec } from '../../contract/asset-names.ts'
import type { EntityView, FirstPersonView } from '../../contract/view.ts'
import { DEATH_BEAT } from '../../core/data/look.ts'

export interface DeathFrame {
  /** The view to draw this frame: the kept last sight during the beat, the live view after it. */
  readonly view: FirstPersonView
  /** The red beat's strength, 0 to 1. */
  readonly red: number
  /** True while the kept last sight is drawn in place of the live view. */
  readonly beat: boolean
}

/** Clips that are an attack under way (firstPersonView.ts MODE_CLIPS for crouch, leap, charge and swing). */
const ATTACK_CLIPS: ReadonlySet<string> = new Set(['leap', 'charge', 'attack', 'run'])

const animal = (e: EntityView) => e.asset.startsWith('animal.')

/** The animal that hit the player: the nearest one attacking, else the nearest one at all within reach. */
export function killerOf(view: FirstPersonView): EntityView | null {
  const eye = view.camera.at
  const far = (e: EntityView) => Math.hypot(e.at.x - eye.x, e.at.z - eye.z)
  const near = view.entities.filter((e) => animal(e) && far(e) <= DEATH_BEAT.reachMetres).sort((a, b) => far(a) - far(b))
  return near.find((e) => e.clip !== null && ATTACK_CLIPS.has(e.clip)) ?? near[0] ?? null
}

/** The yaw and pitch that put the middle of `e` at the centre of the eye (forward(yaw) is (-sin, -cos)). */
export function aimAt(view: FirstPersonView, e: EntityView): { yaw: number; pitch: number } {
  const eye = view.camera.at
  const dx = e.at.x - eye.x
  const dz = e.at.z - eye.z
  const middle = e.at.y + assetSpec(e.asset).size[1] * e.scale * DEATH_BEAT.aimHeight
  return { yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(middle - eye.y, Math.max(0.3, Math.hypot(dx, dz))) }
}

/** The kept last sight, `seconds` into the beat: the eye turned toward the killer, the clips run on, nothing held up. */
export function lastSight(from: FirstPersonView, killer: EntityView | null, seconds: number): FirstPersonView {
  const t = Math.min(1, seconds / DEATH_BEAT.turnSeconds)
  const ease = t * t * (3 - 2 * t)
  const aim = killer ? aimAt(from, killer) : { yaw: from.camera.yaw, pitch: from.camera.pitch }
  // Turn the short way round.
  const dyaw = Math.atan2(Math.sin(aim.yaw - from.camera.yaw), Math.cos(aim.yaw - from.camera.yaw))
  return {
    ...from,
    camera: { ...from.camera, yaw: from.camera.yaw + dyaw * ease, pitch: from.camera.pitch + (aim.pitch - from.camera.pitch) * ease, hitSecondsAgo: null },
    // The map drops with you; the hands stay.
    entities: from.entities.filter((e) => e.key !== 'held:map').map((e) => (e.clip === null ? e : { ...e, clipTime: e.clipTime + seconds })),
    hud: { ...from.hud, prompt: null, hold: null, caption: null, map: null },
    sounds: [],
    moments: [],
    glints: [],
  }
}

/** Presentation state kept from the frames: the last view, and the beat while it runs. */
export function createDeathBeat(): { frame(view: FirstPersonView, frameSeconds: number): DeathFrame } {
  let last: FirstPersonView | null = null
  let beat: { from: FirstPersonView; killer: EntityView | null; seconds: number } | null = null
  return {
    frame(view, frameSeconds) {
      // A reload is a death in the breach (the opening's catch keeps reloads at 0).
      if (last !== null && view.opening === null && view.hud.reloads > last.hud.reloads) beat = { from: last, killer: killerOf(last), seconds: 0 }
      else if (beat) beat.seconds += frameSeconds
      last = view
      if (!beat) return { view, red: 0, beat: false }
      if (beat.seconds < DEATH_BEAT.holdSeconds) return { view: lastSight(beat.from, beat.killer, beat.seconds), red: 0, beat: true }
      const after = (beat.seconds - DEATH_BEAT.holdSeconds) / DEATH_BEAT.redSeconds
      if (after >= 1) {
        beat = null
        return { view, red: 0, beat: false }
      }
      return { view, red: 1 - after, beat: false }
    },
  }
}

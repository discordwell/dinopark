/**
 * Brief bright things that must light what is around them, which an asset may not do itself: the
 * muzzle flash, a relay coming on, the alarm lamp of the broken bay nearest the eye (R153, 2026-12-19:
 * the burning flare that came first went with the flares). Each frame they are ranked and the night's light (src/game/scene/night.ts) gives them its first lamp slots.
 *
 * Presentation state only: when a relay came on is remembered here from the frames, never in the game.
 */
import * as T from 'three'
import type { EntityView, FirstPersonView } from '../../contract/view.ts'
import { MUZZLE_FLASH, NIGHT_LIGHTS } from '../../core/data/look.ts'
import { entityLights } from './night.ts'
import { GRAB_AT } from '../../core/breach/opening.ts'

/** The broken bay's alarm lamp in the asset's own frame (src/assets/grounds/broken.ts), metres. */
const ALARM_LAMP = new T.Vector3(3.72, 4.51, -0.25)

/** A brief light for the look's lamp model: what it is, where, and its power (negative: red). */
export interface BriefLight {
  readonly what: keyof typeof NIGHT_LIGHTS
  readonly at: T.Vector3
  readonly power: number
}

export interface BriefLights {
  /** The brief lights of this frame, most important first. */
  frame(view: FirstPersonView, eye: T.Vector3, time: number): BriefLight[]
}

export function createBriefLights(scenery: readonly EntityView[]): BriefLights {
  const alarms = scenery
    .filter((e) => e.asset === 'fence.broken')
    .map((e) => ALARM_LAMP.clone().multiply(new T.Vector3(e.scale, e.scale, e.scale)).applyAxisAngle(new T.Vector3(0, 1, 0), e.facing).add(new T.Vector3(e.at.x, e.at.y, e.at.z)))
  const relayOnAt = new Map<string, number>()
  const seenOn = new Set<string>()
  let first = true
  // Look round twenty-eight (NIGHT_LIGHTS.exitSpill): when the dome's beat began, from the frames.
  let domeAt: number | null = null
  return {
    frame(view, eye, time) {
      const out: BriefLight[] = []
      const spill = exitSpill(view, eye, domeAt === null ? 0 : time - domeAt)
      domeAt = view.opening?.beat === 'dome' ? (domeAt ?? time) : null
      if (spill) out.push(spill)
      for (const e of view.entities) {
        if (e.key === 'held:rifle' && e.clip === 'fire' && e.clipTime < NIGHT_LIGHTS.muzzle.seconds) {
          const m = NIGHT_LIGHTS.muzzle
          out.push({ what: 'muzzle', at: eye.clone(), power: m.power * (1 - e.clipTime / m.seconds) })
        }
        if (e.asset === 'relay.box') {
          // A relay that turns on between frames pops; one already on when the screen opened does not.
          if (e.clip === 'on' && !seenOn.has(e.key)) {
            seenOn.add(e.key)
            if (!first) relayOnAt.set(e.key, time)
          }
          const since = time - (relayOnAt.get(e.key) ?? -Infinity)
          const r = NIGHT_LIGHTS.relayOn
          if (since < r.seconds) out.push({ what: 'relayOn', at: new T.Vector3(e.at.x, e.at.y + 2.5, e.at.z), power: r.power * (1 - since / r.seconds) ** 2 })
        }
        // A dead relay's lantern (and, reading the night, a held one's) lights its beacon's top, on with the upper lens of its mark; the lens is where the posed beacon carries it.
        const l = NIGHT_LIGHTS.relayLantern
        if (e.asset === 'marker.relay' && (e.clip === 'dead' || e.clip === 'hold') && time % l.blinkSeconds < l.onShare * l.blinkSeconds) {
          const [lens] = entityLights(e)
          const at = lens ? new T.Vector3(lens[0], lens[1], lens[2]) : null
          if (at && at.distanceTo(eye) < l.within) out.push({ what: 'relayLantern', at, power: l.power })
        }
      }
      first = false
      if (alarms.length > 0) {
        const nearest = alarms.reduce((a, b) => (a.distanceToSquared(eye) <= b.distanceToSquared(eye) ? a : b))
        const a = NIGHT_LIGHTS.alarm
        const pulse = 0.5 + 0.5 * Math.cos(time * a.hz * 2 * Math.PI)
        out.push({ what: 'alarm', at: nearest, power: a.power * pulse * pulse })
      }
      return out
    },
  }
}

/**
 * Look round eighteen (MUZZLE_FLASH): how strong the muzzle's flash is this frame, 0 to 1, from the held rifle's fire
 * clip: full at the shot and gone by NIGHT_LIGHTS.muzzle.seconds; the first frame drawn after a shot (a new fire clip)
 * shows at least MUZZLE_FLASH.firstShare of it, however late that frame comes.
 */
export function createMuzzleFlash(): (entities: readonly EntityView[]) => number {
  let last: number | null = null
  return (entities) => {
    const rifle = entities.find((e) => e.key === 'held:rifle')
    const t = rifle && rifle.clip === 'fire' ? rifle.clipTime : null
    const fresh = t !== null && (last === null || t < last)
    last = t
    if (t === null) return 0
    const k = Math.max(0, 1 - t / NIGHT_LIGHTS.muzzle.seconds)
    return fresh ? Math.max(k, MUZZLE_FLASH.firstShare) : k
  }
}

/**
 * Look round twenty-eight (NIGHT_LIGHTS.exitSpill): in the dome, `seconds` after its beat began, the EXIT's red from behind you
 * once the claw has its man: just behind the eye toward the dome's two lamps (lamp:opening:dome:*), the side of the room the
 * tunnel opens from, near enough that the room's short lamp reach carries it onto the floor and the console ahead.
 */
export function exitSpill(view: FirstPersonView, eye: T.Vector3, seconds: number): BriefLight | null {
  const s = NIGHT_LIGHTS.exitSpill
  if (view.opening?.beat !== 'dome' || seconds < GRAB_AT + s.after) return null
  const dome = view.lamps.filter((l) => l.key.startsWith('lamp:opening:dome:'))
  if (dome.length === 0) return null
  const [x, z] = [dome.reduce((a, l) => a + l.at.x, 0) / dome.length - eye.x, dome.reduce((a, l) => a + l.at.z, 0) / dome.length - eye.z]
  const d = Math.max(Math.hypot(x, z), 1e-6)
  const at = new T.Vector3(eye.x + (x / d) * s.behind, s.up, eye.z + (z / d) * s.behind)
  const beat = 0.5 + 0.5 * Math.cos((seconds - GRAB_AT - s.after) * s.hz * 2 * Math.PI)
  return { what: 'exitSpill', at, power: s.power * (s.low + (1 - s.low) * beat) }
}

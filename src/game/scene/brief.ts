/**
 * Brief bright things that must light what is around them, which an asset may not do itself: a
 * burning flare on the ground, the muzzle flash, a relay coming on, the alarm lamp of the broken bay
 * nearest the eye. Each frame they are ranked (a flare first: it is what draws the big animal) and
 * the light pool (src/game/scene/night.ts) gives its brief lights to the first of them.
 *
 * Presentation state only: when a relay came on is remembered here from the frames, never in the game.
 */
import * as T from 'three'
import type { EntityView, FirstPersonView } from '../../contract/view.ts'
import { NIGHT_LIGHTS } from '../../core/data/look.ts'
import type { BriefLight } from './night.ts'

/** The broken bay's alarm lamp in the asset's own frame (src/assets/grounds/broken.ts), metres. */
const ALARM_LAMP = new T.Vector3(3.72, 4.51, -0.25)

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
  return {
    frame(view, eye, time) {
      const out: BriefLight[] = []
      for (const l of view.lamps) {
        if (l.key.startsWith('flare:')) {
          const f = NIGHT_LIGHTS.flare
          // The flame gutters, so the pool it throws breathes a little.
          const flicker = 0.85 + 0.15 * Math.sin(time * 23 + l.at.x) * Math.sin(time * 7.3)
          out.push({ at: new T.Vector3(l.at.x, l.at.y, l.at.z), colour: f.colour, intensity: f.intensity * flicker, reach: f.reach })
        }
      }
      for (const e of view.entities) {
        if (e.key === 'held:rifle' && e.clip === 'fire' && e.clipTime < NIGHT_LIGHTS.muzzle.seconds) {
          const m = NIGHT_LIGHTS.muzzle
          out.push({ at: eye.clone(), colour: m.colour, intensity: m.intensity * (1 - e.clipTime / m.seconds), reach: m.reach })
        }
        if (e.asset === 'relay.box') {
          // A relay that turns on between frames pops; one already on when the screen opened does not.
          if (e.clip === 'on' && !seenOn.has(e.key)) {
            seenOn.add(e.key)
            if (!first) relayOnAt.set(e.key, time)
          }
          const since = time - (relayOnAt.get(e.key) ?? -Infinity)
          const r = NIGHT_LIGHTS.relayOn
          if (since < r.seconds) out.push({ at: new T.Vector3(e.at.x, e.at.y + 2.5, e.at.z), colour: r.colour, intensity: r.intensity * (1 - since / r.seconds) ** 2, reach: r.reach })
        }
      }
      first = false
      if (view.mode === 'breach' && alarms.length > 0) {
        const nearest = alarms.reduce((a, b) => (a.distanceToSquared(eye) <= b.distanceToSquared(eye) ? a : b))
        const a = NIGHT_LIGHTS.alarm
        const pulse = 0.5 + 0.5 * Math.cos(time * a.hz * 2 * Math.PI)
        out.push({ at: nearest, colour: a.colour, intensity: a.intensity * pulse * pulse, reach: a.reach })
      }
      return out
    },
  }
}

/** R381: the lights that burn on his skyline (journey/skyline.ts), points past the drawn night: a window where people slept, the lamps of his decks and stations; each where nothing near him stands before it. */
import type { Skyline } from '../../contract/journey.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { LampView, Vec3 } from '../../contract/view.ts'
import { SKYLINE as K } from '../data/skyline.ts'
import * as exact from '../geom/exactMath.ts'
import type { Spot } from '../geom/vec2.ts'
import { clear } from '../ground/sight.ts'

/** No higher to the eye than it is, but from afar no lower than from `as` metres (game/horror/skyline.ts draws its house so). */
export const raised = (high: number, metres: number): number => high * Math.max(1, Math.min(K.most, metres / K.as))
/** What stands before it is looked for so far out, and the point is set down so far off, metres. */
const LOOKS = 34, SET = 110
/** Asked again once he has gone so far. */
const STEP = 0.8

interface Seen { readonly eye: Spot; readonly lamps: readonly LampView[] }
const seen = new WeakMap<Skyline, Seen>()

export function skylineLamps(level: BreachLevel, eye: Spot): readonly LampView[] {
  const sky = level.skyline
  if (sky === undefined) return []
  const known = seen.get(sky)
  if (known !== undefined && exact.hypot2(known.eye.x - eye.x, known.eye.z - eye.z) < STEP && Math.abs(known.eye.y - eye.y) < 0.4) return known.lamps
  const lamps = sky.lights.flatMap((l, i): LampView[] => {
    const [x, y, z] = l.at, dx = x - eye.x, dz = z - eye.z, d = exact.hypot2(dx, dz)
    if (d < 45 || d > K.far) return []
    const up = (raised(y, d) - eye.y) / d, on = (m: number): Vec3 => ({ x: eye.x + (dx * m) / d, y: eye.y + up * m, z: eye.z + (dz * m) / d })
    if (!clear(level, eye, on(Math.min(LOOKS, d)))) return []
    const at = on(Math.min(SET, d))
    return [{ key: `lamp:sky:${i}`, at, lightY: at.y, colour: l.window ? 0xffc070 : 0xffe2b0, on: true, far: true as const }]
  })
  seen.set(sky, { eye, lamps })
  return lamps
}

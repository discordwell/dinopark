/**
 * How the view goes along with something that moves (the walk of the town's last day, R382): exactly with it once it is there, and to it as a calm
 * hand would bring it. When what it goes with is all at once another thing or another place, it leaves the old one at the speed it had and comes to
 * rest on the new one, in the longer the further it is. (Filmed 2026-12-26: it went after each new place by a share of the way a second, which
 * begins with a jolt, two and a half pictures' heights a second from a standstill.)
 */
import { halfHeight, type IsoView } from './iso.ts'

/** Seconds a change takes at least and at most; what each height of the picture it is away adds to it, and each doubling of the zoom. */
const TAKES = { least: 1.8, most: 5, aHeight: 1, aDoubling: 0.9 } as const
/** Metres a second a thing may go, and steps of the zoom a second, and it is still the same thing that is gone with. */
const FASTEST = 90, ZOOMS = 3

type Three = readonly [x: number, z: number, step: number]
export interface Follow {
  /** Where it is, and how fast it went there. */
  readonly at: Three
  readonly speed: Three
  /** What it goes with, as last told. */
  readonly to: Three
  /** What it was off it by when that changed; how fast that grew, null in its first frame, when nobody knows yet how fast the new one goes; and the seconds since of the seconds it takes. Null: it is there. */
  readonly off: { readonly by: Three; readonly speed: Three | null; readonly t: number; readonly takes: number } | null
}

const each = (f: (i: 0 | 1 | 2) => number): Three => [f(0), f(1), f(2)]
export const viewOf = ({ at }: Follow): IsoView => ({ target: { x: at[0], z: at[1] }, step: at[2] })

/** The view `seconds` on, going along with `to`. `was` null: it sets out now, from where the view stands (`now`). */
export function follow(was: Follow | null, now: IsoView, to: IsoView, seconds: number): Follow {
  const goal: Three = [to.target.x, to.target.z, to.step], had: Follow = was ?? { at: [now.target.x, now.target.z, now.step], speed: [0, 0, 0], to: goal, off: null }
  const other = was === null || Math.hypot(goal[0] - had.to[0], goal[1] - had.to[1]) > FASTEST * seconds + 0.5 || Math.abs(goal[2] - had.to[2]) > ZOOMS * seconds + 0.02
  if (other) {
    const at = each((i) => had.at[i] + had.speed[i] * seconds), by = each((i) => at[i] - goal[i]), height = halfHeight(at[2]) + halfHeight(goal[2]), zoom = Math.abs(Math.log2(halfHeight(at[2]) / halfHeight(goal[2])))
    return { at, speed: had.speed, to: goal, off: { by, speed: null, t: 0, takes: Math.min(TAKES.most, TAKES.least + (TAKES.aHeight * Math.hypot(by[0], by[1])) / height + TAKES.aDoubling * zoom) } }
  }
  if (seconds <= 0) return had
  const { off } = had, grew = off && (off.speed ?? each((i) => had.speed[i] - (goal[i] - had.to[i]) / seconds)), t = off ? off.t + seconds : 0, u = off ? t / off.takes : 1
  // From so far off at such a speed to nothing at no speed: a cubic with both ends as they are.
  const at = each((i) => goal[i] + (off && u < 1 ? off.by[i] * (1 + (2 * u - 3) * u * u) + grew![i] * off.takes * u * (1 - u) * (1 - u) : 0))
  return { at, speed: each((i) => (at[i] - had.at[i]) / seconds), to: goal, off: off && u < 1 ? { ...off, speed: grew, t } : null }
}

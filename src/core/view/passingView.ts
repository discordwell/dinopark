/** R377: what is heard of the one thing that goes on at an empty place of his way (journey/passing.ts); the lamp it puts out is landView's. */
import type { BreachState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { OpeningMoment, SoundCue } from '../../contract/view.ts'
import { nothingAfterHim } from '../breach/mapNight.ts'
import { PASSING } from '../data/passing.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { besideHim, passingNow } from '../journey/passing.ts'
import { v3 } from './parkPlan.ts'
import { underGround } from '../breach/aloft.ts'

export function passingMoments(level: BreachLevel, b: BreachState): OpeningMoment[] {
  if (level.passing === undefined || b.passed === undefined || underGround(level, b.player) || !nothingAfterHim(b)) return []
  const now = passingNow(level, b)
  if (now === null) return []
  const { it, what, seconds, n: i } = now, out: OpeningMoment[] = []
  const put = (key: string, sound: SoundCue['sound'], from: Vec2, ahead: number, aside: number, volume: number): void => {
    const at = besideHim(it, now.back, from, ahead, aside)
    out.push({ key: `passing:${i}:${key}`, cue: { sound, at: v3(at.x, groundAt(level, at) + 0.8, at.z), volume } })
  }
  if (what === 'paces') {
    // A step for each of his, a little after it; as he stands it has stopped.
    const P = PASSING.paces, stride = 1.6, walked = b.player.walkedMetres - now.from, n = Math.floor(walked / stride)
    const off = Math.abs((b.player.at.x - it.at.x) * it.on.z - (b.player.at.z - it.at.z) * it.on.x)
    if (seconds < P.seconds && off <= P.leaves && n > 0 && walked - n * stride > 0.35 && walked - n * stride < 0.95) put(`step:${n}`, 'animal.step', b.player.at, -P.behind, P.aside, 0.85)
    return out
  }
  PASSING.beats[what].forEach(([when, sound, ahead, aside, loud], k) => { if (loud > 0 && seconds >= when && seconds < when + 0.5) put(`${k}`, sound, it.at, ahead, aside, loud) })
  return out
}

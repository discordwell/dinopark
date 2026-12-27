/** R371: what is heard of a hall's stillness by its place in his night (src/core/data/silences.ts), wherever he is below: the lamps' current back; the answers, far off, nearer, and the last over his head. */
import type { BreachState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { ZoneRoom } from '../../contract/room.ts'
import type { OpeningMoment, SoundCue } from '../../contract/view.ts'
import { hallOwnOf } from '../breach/hallAt.ts'
import { heldFor } from '../breach/silences.ts'
import { ROOM } from '../data/room.ts'
import { SILENCE } from '../data/silences.ts'
import * as exact from '../geom/exactMath.ts'
import { v3 } from './parkPlan.ts'

export function silenceMoments(level: BreachLevel, b: BreachState, room: ZoneRoom, floor: number): OpeningMoment[] {
  const z = level.rooms!.indexOf(room), held = heldFor(b.rooms!.zones[z]!, b.tick), out: OpeningMoment[] = [], p = b.player.at
  if (held === null) return out
  /** Once, `when` seconds after the wires are out. */
  const once = (when: number, key: string, cue: () => SoundCue): void => { if (held >= when && held < when + 0.5) out.push({ key: `silence:${z}:${key}`, cue: cue() }) }
  if (hallOwnOf(room) === 'lamps') once(SILENCE.lamps.back[0]![0], 'lit', () => ({ sound: 'hall.lit', at: v3(room.room.at.x, floor + 3, room.room.at.z), volume: 1 }))
  if (room.silence === 'answered') {
    for (const [when, metres, turn, voice] of SILENCE.answered.calls) once(when, `answer:${when}`, () => ({ sound: 'over.answer', at: v3(p.x + metres * exact.cos(2 * Math.PI * turn), 0, p.z + metres * exact.sin(2 * Math.PI * turn)), volume: 1, count: voice + 1, over: ROOM.floorDepthMetres }))
    once(SILENCE.answered.last, 'roof', () => ({ sound: 'over.roof', at: v3(p.x + 0.8, 0, p.z + 0.6), volume: 1, over: ROOM.floorDepthMetres }))
  }
  return out
}

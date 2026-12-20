/**
 * Look round thirty-one (Addendum 33 item 2, R191 (2): "Two players stood at the radio ... and did not press"; "the rings
 * changed with no sound or word"): what is said on the map's night, word for word as the rules give it: the radio's
 * answer while it plays (WayView.answer, his line) and the lockdown's line (WayView.lockdown.line, the coordinating
 * session's draft until he gives his, null when off). Empty: nothing is said.
 *
 * Look round thirty-two (R196, ruling C: "shown as coming from the radio, so a player who never touched the radio still
 * knows who spoke"; night-step-23: "The storm is just too nasty." came with no speaker): each line with who says it
 * (`by`, the rules'), which the screen writes before it (SAID_BY, src/game/fp/lesson.ts).
 */
import type { WayView } from '../../contract/way.ts'

/** A line said on the map's night and who says it. */
export interface Said {
  readonly line: string
  readonly by: 'radio' | 'you'
}

export function saidOf(way: WayView | undefined): Said[] {
  return [way?.answer, way?.lockdown].flatMap((s) => (s !== undefined && typeof s.line === 'string' && s.line.length > 0 ? [{ line: s.line, by: s.by }] : []))
}

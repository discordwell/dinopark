/**
 * Whoever has an animal's rail to themselves this month is heard at it (day-3, D76: he had let the film crew have Wren, looked for them there, and
 * saw nobody; they stand behind her board). A few times while it is on the page, and in between a flash of theirs.
 */
import { penEnds, penById, xOf, yOf } from '../../core/frontback/park.ts'
import type { Run } from '../../core/running/state.ts'
import { AT_THE_RAIL } from '../../core/view/runWords.ts'
import type { Said } from './aloud.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'

const SPEAKS = 4.2, RESTS = 11, TIMES = 4, FLASHES = 2.6

/** `seen`: whether a place in the zoo is on the page. */
export function createCrewSays(seen: (x: number, z: number) => boolean, flash: (x: number, z: number) => void): (run: Run, life: number) => Said | null {
  const said = new Map<string, { times: number; t: number }>()
  let light = 0
  return (run, life) => {
    for (const [id, { from }] of run.fame) {
      const pen = run.tick < from ? penById(run.park, id) : undefined, o = pen && run.offered.findLast((x) => x.pen === id && (x.kind === 'film' || x.kind === 'class'))
      if (!pen || !o || (o.kind !== 'film' && o.kind !== 'class')) continue
      const front = penEnds(pen).front, x = (xOf(front) + 0.5) * M, z = (yOf(front) + 0.5) * M
      if (front < 0 || !seen(x, z)) continue
      if (o.kind === 'film' && (light -= life) <= 0) { light = FLASHES; flash(x, z) }
      const key = `${id}:${o.month}`, s = said.get(key) ?? { times: 0, t: 0 }
      said.set(key, s)
      s.t += life
      if (s.t > SPEAKS + RESTS) { s.t = 0; s.times++ }
      const lines = AT_THE_RAIL[o.kind][o.nth ? 1 : 0]!
      if (s.t < SPEAKS && s.times < TIMES) return { says: { icon: 'view', text: lines[s.times % lines.length]!(pen.name) }, at: { x, z, y: 6 } }
    }
    return null
  }
}

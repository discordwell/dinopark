/** An island of squares with two stables and three zoos from its first day, built up by a scripted player (R449: as many of a kind as he likes). */
import { areaAct, landIsle } from '../areas/acts.ts'
import { playOn } from '../areas/play.ts'
import { startIsle } from '../areas/run.ts'
import type { Isle } from '../areas/state.ts'
import { landingZoo } from '../areas/zoo.ts'
import type { HeartId } from '../data/areas.ts'
import { squareAt, type Use } from '../data/squares.ts'

const FIRST: readonly (readonly [use: Use, squares: readonly (readonly [x: number, y: number])[], name?: string])[] = [
  ['stables', [[3, 2], [4, 2], [5, 2]]], ['stables', [[0, 5], [1, 5], [2, 5]]], ['zoo', [[6, 6], [7, 6]]], ['zoo', [[3, 6], [4, 6], [5, 6]], 'Oak Hill'], ['zoo', [[7, 4], [8, 4], [9, 4]]],
]

/** The first five of its zones after the landing are those, in this order. */
export function manyOfAKind(seed: number, days: number): Isle {
  let isle: Isle = { ...landIsle(seed, landingZoo(seed)), cashM: 400 }
  for (const [use, squares, name] of FIRST) {
    const out = areaAct(isle, { do: 'zone', use, squares: squares.map(([x, y]) => squareAt(x, y)), ...(name === undefined ? {} : { name }) })
    if (!out.ok) throw new Error(`no ${use} there on island ${seed}: ${JSON.stringify(out.refusal)}`)
    isle = out.isle
  }
  return playOn(startIsle(isle), 'squares', days, { desk: 'good' }).isle
}
export const manyIds = (isle: Isle): readonly HeartId[] => isle.areas.slice(1, 1 + FIRST.length).map((a) => a.id)

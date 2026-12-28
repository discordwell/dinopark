/**
 * Those he made something of that were given or sold away (R391, frontback/left.ts): the zoo remembers who went and to whom, and two dawns on word
 * comes of how it lives there, once. Whoever has not been heard of when the zoo is left writes to the island instead (areas/given.ts).
 */
import { GONE } from '../data/running.ts'
import type { Action } from '../frontback/actions.ts'
import { emptyOf } from '../frontback/left.ts'
import type { FbPark } from '../frontback/park.ts'
import { tell, type Gone, type Run } from './state.ts'

/** After an act: one that has gone and left its place, or that was taken back while the day lasted. `was`: the park before it. */
export function goneNow(run: Run, was: Pick<FbPark, 'pens'>, action: Action): void {
  if (action.type === 'sell' && action.to) {
    const pen = was.pens.find((p) => p.id === action.id)
    if (pen && emptyOf(run.park, pen.id)) run.gone = [...(run.gone ?? []), { pen: pen.id, species: pen.species, name: pen.name, to: action.to, on: run.park.day }]
  } else if (action.type === 'unsell' && run.gone) run.gone = run.gone.filter((g) => !run.park.pens.some((p) => p.id === g.pen))
}

/** How many went the way this one goes before it. */
export const goneBefore = (run: Pick<Run, 'gone'>, kind: Gone['to']['kind']): number => (run.gone ?? []).filter((g) => g.to.kind === kind).length

/** Once a month (RUN_WHEN.fares): word of the first that has been away long enough. */
export function goneFares(run: Run): void {
  const g = run.gone?.find((x) => !x.told && run.park.day >= x.on + GONE.after)
  if (!g) return
  const told: Gone = { ...g, told: true }
  run.gone = run.gone!.map((x) => (x === g ? told : x))
  tell(run, { kind: 'fares', gone: told })
}

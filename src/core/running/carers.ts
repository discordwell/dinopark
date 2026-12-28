/**
 * Who looks after whom (R410). In the first month in which nobody asks the zoo for anything the six keepers stand at their yard and leave it to the player who
 * goes to which animal. It costs nothing and no number turns on it. What he leaves open to the end of the next month they settle among themselves, and so do they for whoever
 * comes later, and in a zoo from before they had names. Whose an animal is, is kept with its pen (frontback/park.ts `carer`, the six's place in ROSTER).
 */
import { ROSTER } from '../data/risk.ts'
import { buildingsOf, penById, type FbBuilding, type FbPark, type FbPen } from '../frontback/park.ts'
import { setPark, settled } from './rounds.ts'
import type { Run } from './state.ts'

/** With fewer animals than this there is nothing to share out. */
const FROM = 3

/** The house they stand at: a keepers' yard, the first there was; the lab where there is none. */
export const yardOf = (park: FbPark): FbBuilding | undefined => buildingsOf(park, 'yard')[0] ?? buildingsOf(park, 'lab')[0]

/** Post without a letter: they are at the yard, and ask. Once in a zoo's life. */
export function carersMorning(run: Run): void {
  if (run.carers || run.stage !== 'rounds' || run.letterAt === null || run.park.pens.length < FROM || !yardOf(run.park)) return
  run.carers = { on: run.park.day + 1 }
}
/** They stand there and can be spoken to. */
export const carersAsk = (run: Pick<Run, 'carers' | 'park'>): boolean => run.carers !== undefined && !run.carers.over

/** All six, by their places in ROSTER. */
export const SIX: readonly number[] = ROSTER.map((_, i) => i)
/** Everybody has somebody, from this `day` on: whoever has nobody goes to the one with the fewest of those who are `here`, the pens in the order they were built. The same pens where nothing is open, or nobody is here. */
export function sharedOut<P extends Pick<FbPen, 'id' | 'carer' | 'lately'>>(pens: readonly P[], seed: number, day: number, here: readonly number[] = SIX): readonly P[] {
  if (!here.length || pens.every((p) => p.carer !== undefined)) return pens
  const has = ROSTER.map((_, i) => pens.filter((p) => p.carer === i).length)
  return pens.map((p) => {
    if (p.carer !== undefined) return p
    // Of those with as few, each zoo begins with another.
    const carer = here.map((_, i) => here[(i + seed + p.id) % here.length]!).reduce((a, i) => (has[i]! < has[a]! ? i : a))
    has[carer]!++
    return { ...p, carer, lately: { ...p.lately, carer: day } }
  })
}
/** Late in each month (RUN_WHEN.carers): what is open they settle among themselves, once they have asked and a month has gone by, or in the year the zoo has to close. */
export function carersSettle(run: Run): void {
  if (!run.carers && run.stage !== 'closing') return
  if (run.carers && !run.carers.over && run.carers.on === run.park.day + 1) return
  if (!run.carers?.over) run.carers = { on: run.carers?.on ?? run.park.day + 1, over: true }
  const pens = sharedOut(run.park.pens, run.seed, run.park.day)
  if (pens !== run.park.pens) setPark(run, settled(run, { pens }))
}

/** By his name, whoever looks after the animal of a pen; null while nobody does. */
export const carerOf = (park: FbPark, pen: number): string | null => { const c = penById(park, pen)?.carer; return c === undefined ? null : ROSTER[c] ?? null }

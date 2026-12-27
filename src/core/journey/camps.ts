/**
 * R432 (playtest day-6, sixteen hours in, on the road of its own night: "PEOPLE WERE OUT ALONG MY ROAD HAVING A GOOD NIGHT WHEN IT BEGAN, AND THEY ARE GONE ... I never once wondered who sits by the road at half
 * past six"): of what still goes at the lights by a road (atLights.ts) four things belong to people who are there on ordinary evenings, at the same place of the same road (areas/campsOut.ts).
 * The one place of a road that the day and every night have alike is the tall thing before an area's gate (data/landmarks.ts, R394), and whichever way a night goes it comes to the gate of each of its areas
 * once, and to the town's. So each camp has one of those, and by night it lies at the end of every arm that leads there. Pure.
 */
import type { Camp, CampKind, Goal } from '../../contract/journey.ts'
import { AREAS, type HeartId } from '../data/areas.ts'

/** The child with the kite is from the town. */
const TOWNS: CampKind = 'kite'
/** Whose place an area's is, where two do not want the same: they dance under the wind pump by the stables, and the painter has the weather mast before him. */
const OWN: Readonly<Record<HeartId, CampKind>> = {
  landing: 'kettle', aviary: 'kettle', high: 'easel', woods: 'easel', stables: 'gramophone', hatchery: 'kettle', safari: 'gramophone', townroad: 'kettle',
}
const OTHERS: readonly CampKind[] = ['kettle', 'gramophone', 'easel']

/** Where each of them is on an island whose night has these areas, the one it begins in first. Of two that would have the same people the one that is first on the island has them, so that they seldom move as it grows. */
export function campsOf(areas: readonly HeartId[]): readonly Camp[] {
  const by = AREAS.flatMap(({ id }) => (id !== 'lake' && areas.indexOf(id) > 0 ? [id] : [])), has = new Map<HeartId, CampKind>()
  for (const a of by) if (![...has.values()].includes(OWN[a])) has.set(a, OWN[a])
  for (const a of by) { const left = OTHERS.find((k) => ![...has.values()].includes(k)); if (!has.has(a) && left !== undefined) has.set(a, left) }
  return [...by.flatMap((a): Camp[] => { const kind = has.get(a); return kind === undefined ? [] : [{ kind, by: a }] }), { kind: TOWNS, by: 'town' }]
}

/** Those of them that a road to these places comes to. */
export const campsTo = (areas: readonly HeartId[], to: readonly Goal[]): readonly Camp[] => campsOf(areas).filter((c) => to.includes(c.by))

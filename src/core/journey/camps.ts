/**
 * R432 (playtest day-6, sixteen hours in, on the road of its own night: "PEOPLE WERE OUT ALONG MY ROAD HAVING A GOOD NIGHT WHEN IT BEGAN, AND THEY ARE GONE ... I never once wondered who sits by the road at half
 * past six"): of what still goes at the lights by a road (atLights.ts) four things belong to people who are there on ordinary evenings, at the same place of the same road (areas/campsOut.ts).
 * The one place of a road that the day and every night have alike is the tall thing before an area's gate (data/landmarks.ts, R394), and whichever way a night goes it comes to the gate of each of its areas
 * once, and to the town's. So each camp has one of those, and by night it lies at the end of every arm that leads there; and as he comes out of that gate again it is there still, and over. Pure.
 */
import type { Camp, CampKind, CampOnRoad, Goal } from '../../contract/journey.ts'
import { areaOrder, kindOf, type HeartId, type Kind } from '../data/areas.ts'

/** The child with the kite is from the town. */
const TOWNS: CampKind = 'kite'
/** Whose place an area's is, where two do not want the same: they dance by the steps before the stables, and the painter has the weather mast before him. */
const OWN: Readonly<Record<Kind, CampKind>> = {
  landing: 'kettle', aviary: 'kettle', high: 'easel', woods: 'easel', stables: 'gramophone', hatchery: 'kettle', safari: 'gramophone', townroad: 'kettle', resort: 'gramophone',
}
const OTHERS: readonly CampKind[] = ['kettle', 'gramophone', 'easel']

/**
 * Where each of them is on an island whose night has these areas, the one it begins in first: that one has whoever is left over, for its gate he only leaves. Of two that would have the same people the one that is first
 * on the island has them, so that they seldom move as it grows.
 */
export function campsOf(areas: readonly HeartId[]): readonly Camp[] {
  const by = [...areas.slice(1).sort((a, b) => areaOrder(a) - areaOrder(b)), ...areas.slice(0, 1)], has = new Map<HeartId, CampKind>()
  const free = (k: CampKind): boolean => ![...has.values()].includes(k)
  for (const a of by) if (a !== areas[0] && free(OWN[kindOf(a)])) has.set(a, OWN[kindOf(a)])
  for (const a of by) { const left = OTHERS.find(free); if (!has.has(a) && left !== undefined) has.set(a, left) }
  return [...by.flatMap((a): Camp[] => { const kind = has.get(a); return kind === undefined ? [] : [{ kind, by: a }] }), { kind: TOWNS, by: 'town' }]
}

/** Those of them on a road from one of these areas to such places. */
export const campsOn = (areas: readonly HeartId[], from: HeartId, to: readonly Goal[]): readonly CampOnRoad[] =>
  campsOf(areas).flatMap((c): CampOnRoad[] => (to.includes(c.by) ? [c] : c.by !== from ? [] : from === areas[0] ? [c] : [{ ...c, over: true }]))

/** R413: whom of his men each of an area's animals has to look after it by day (areas/carers.ts), those that got away and those loose on a range (R425) too. One nobody looks after is not among them. Pure. */
import type { MemberId } from '../../contract/ids.ts'
import type { LovedPen } from '../../contract/journey.ts'
import { emptyPens } from '../areas/empty.ts'
import { livingIn } from '../areas/roamers.ts'
import { areaOf, type Isle } from '../areas/state.ts'
import type { HeartId } from '../data/areas.ts'
import { penId } from '../ids.ts'

export function keptIn(isle: Pick<Isle, 'areas'>, area: HeartId): readonly LovedPen[] {
  const a = areaOf(isle, area)
  return a === undefined ? [] : [...livingIn(a), ...emptyPens(a.site).map((g) => g.empty.pen)].flatMap((p) => (p.carer === undefined ? [] : [{ pen: penId(p.id), species: p.species, name: p.name, carer: p.carer }]))
}

/**
 * His men as he comes into an area: first whoever looks after most of its animals, for he is the one near him there (hits.ts `manNear`): who knocks, who has something to say of what stands before them, and who takes it for
 * him. (The coordinating session's, 2026-12-27; until then it was the same man in every area, and of his own animals he met hardly one: in eight scripted nights five of the lines of R413 were said.) Who looks after none
 * there keeps his place behind.
 */
export function nearFirst(men: readonly MemberId[], kept: readonly LovedPen[] | undefined): readonly MemberId[] {
  const his = (m: MemberId): number => (kept ?? []).filter((l) => l.carer === (m as number)).length
  return men.map((m, at) => ({ m, at, n: his(m) })).sort((a, b) => b.n - a.n || a.at - b.at).map((x) => x.m)
}

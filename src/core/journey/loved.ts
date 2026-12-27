/** R389: which of an area's animals he has done something for by day: named, painted, bred, brought from the zoo, built a tower or cut a statue for, put at the head of a train, or looked at again and again. Pure. */
import type { LovedPen } from '../../contract/journey.ts'
import type { HeartId } from '../data/areas.ts'
import { AT_HOME } from '../data/atHome.ts'
import { attentionOf } from '../frontback/attention.ts'
import { kinOf } from '../areas/bred.ts'
import { emptyPens } from '../areas/empty.ts'
import { looseIn, type Living } from '../areas/roamers.ts'
import { areaOf, type Isle } from '../areas/state.ts'
import { penId } from '../ids.ts'

/** Each by its pen, those that got away by day too: their pens stand there without them. And whoever has a name on a range, each by its number there (R425): it was he that let it loose. */
export function lovedIn(isle: Pick<Isle, 'areas' | 'bred'>, area: HeartId): readonly LovedPen[] {
  const a = areaOf(isle, area)
  if (a === undefined) return []
  const { site } = a, heads = new Set((site.coasters ?? []).flatMap((c) => (c.head === undefined ? [] : [c.head.pen]))), cut = new Set((site.decor ?? []).flatMap((d) => (d.of?.pen === undefined ? [] : [d.of.pen])))
  const of = (p: Living): LovedPen => ({ pen: penId(p.id), species: p.species, name: p.name, ...(p.coat ? { coat: p.coat } : {}), ...(p.genes ? { genes: p.genes } : {}) })
  return [...[...site.pens, ...emptyPens(site).map((g) => g.empty.pen)]
    .filter((p) => p.named || p.coat || p.look || p.zoo || p.tower || heads.has(p.id) || cut.has(p.id) || kinOf(isle.bred, p.who)?.of || attentionOf(site.attention[p.id]) >= AT_HOME.fond)
    .map(of), ...looseIn(a).map((l) => of(l.who))]
}

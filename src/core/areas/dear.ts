/**
 * Whether an animal is his own and not stock (R397): it has a name or a coat he gave it, a statue of it stands or waits somewhere, or he drew it.
 * Such a one is never proposed for a crate to make room for another, nor named by an order ("With Bramble in a crate there would be room", of his own child, and "Basil, just what
 * they want, +$11.6M": the two coldest moments day-5 had on the island). What he asks for himself is his. Functions of the island alone.
 */
import { bornCoat } from '../data/genes.ts'
import type { FbPen } from '../frontback/park.ts'
import { kinOf, type Owned } from './bred.ts'
import { looseBy } from './roamers.ts'
import { areaOf, type Area, type Isle } from './state.ts'

const touched = (a: { readonly named: number; readonly painted: number } | undefined): boolean => a !== undefined && a.named + a.painted > 0

export function isHis(isle: Isle, o: Pick<Owned, 'who' | 'name' | 'species' | 'coat' | 'genes' | 'at'>): boolean {
  if (o.who !== undefined && isle.bred.got.some((g) => g.who === o.who)) return true
  if (o.coat !== undefined && o.coat !== bornCoat(o.genes)) return true
  const { at } = o
  if (at.kind === 'pen') { const site = areaOf(isle, at.area)!.site, p = site.pens.find((x) => x.id === at.pen); if (p && (p.named || (p.casts?.length ?? 0) > 0 || touched(site.attention[p.id]))) return true }
  else if (at.kind === 'range') { const l = looseBy(areaOf(isle, at.area)!, at.pen)?.who; if (l && ((l.casts?.length ?? 0) > 0 || touched(l.care))) return true }
  else if (at.kind === 'crate') { const c = isle.crates.find((x) => x.key === at.key); if (c && ((c.casts?.length ?? 0) > 0 || touched(c.care))) return true }
  else if (areaOf(isle, at.area)?.brood?.young.find((y) => y.key === at.key)?.named) return true
  return isle.areas.some((a) => [...(a.site.decor ?? []), ...(a.site.crated ?? [])].some((d) => d.of !== undefined && d.of.species === o.species && ((at.kind === 'pen' && a.id === at.area && d.of.pen === at.pen) || d.of.name === o.name)))
}

/** Whether a pen's animal keeps its place whoever wants one: it is his own, or a parent of the one that wants it (`who`, by its number among the kin). */
export function keepsPlace(isle: Isle, area: Area, pen: FbPen, who: number | undefined): boolean {
  return (pen.who !== undefined && kinOf(isle.bred, who)?.of?.includes(pen.who) === true) || isHis(isle, { who: pen.who, name: pen.name, species: pen.species, coat: pen.coat, genes: pen.genes ?? {}, at: { kind: 'pen', area: area.id, pen: pen.id } })
}

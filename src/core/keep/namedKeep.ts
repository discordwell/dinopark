/**
 * An island from before whoever has a name kept it on a range (R425, 2026-12-27). Until then an animal let loose became one head more of its herd: its crate was gone, and of
 * itself there were left its genes, if it was one of the last two, and its line among the kin. Here it is itself again on that range. Who it was is not always to be
 * told from one that was sold: then rather one too many than one lost.
 */
import { LATE_NAMES, MORE_NAMES } from '../data/areas.ts'
import { ANIMAL_NAMES } from '../data/frontBack.ts'
import { ISLE_NAMES_BEFORE, ZOO_NAMES_BEFORE } from './oldNames.ts'
import { bornCoat, type Genes } from '../data/genes.ts'
import { sharedOut } from '../running/carers.ts'
import { createRng } from '../rng.ts'
import { ownedOf } from '../areas/bred.ts'
import { bornSince } from '../areas/calves.ts'
import { carersHere } from '../areas/carers.ts'
import { emptyPens } from '../areas/empty.ts'
import { livingIn, looseIn } from '../areas/roamers.ts'
import type { Area, Isle, Kin, Range, Roamer } from '../areas/state.ts'

const OURS: ReadonlySet<string> = new Set([...ANIMAL_NAMES, ...MORE_NAMES, ...LATE_NAMES, ...ZOO_NAMES_BEFORE, ...ISLE_NAMES_BEFORE])
/** He brought it, bought it or named it himself: not one of the many that hatched here and were sold with the name they came by. */
const known = (k: Kin): boolean => k.of === null || !OURS.has(k.name)

/** Of the kin, those nobody can say the whereabouts of: in no pen, yard, crate or pen that stands empty, not out on the island, and gone to nobody that is written down. */
function unheardOf(isle: Isle): readonly Kin[] {
  const whos = new Set<number | undefined>([
    ...ownedOf(isle, 0).map((o) => o.who), ...(isle.lost ?? []).map((l) => l.animal.who), ...isle.areas.flatMap((a) => emptyPens(a.site).map((g) => g.empty.pen.who)),
  ])
  const went = new Set([
    ...(isle.bred.homes?.sent ?? []).map((h) => `${h.species}:${h.name}`), ...(isle.given ?? []).flatMap((g) => (g.who === undefined ? [`${g.species}:${g.name}`] : [])),
    ...(isle.crew?.hunt?.animals ?? []).flatMap((h) => (h.fate === 'home' || h.fate === 'carried' ? [] : [`${h.species}:${h.name}`])),
  ])
  return isle.bred.kin.filter((k) => !whos.has(k.who) && !went.has(`${k.species}:${k.name}`))
}

/** What it was painted, where something that is kept still shows it: a statue of it, the posters of a day of his own. */
function coatOf(isle: Isle, k: Kin): string | undefined {
  const cast = isle.areas.flatMap((a) => [...(a.site.decor ?? []), ...(a.site.crated ?? [])]).flatMap((d) => (d.of?.name === k.name && d.of.species === k.species ? [d.of] : [])).at(-1), day = isle.ownDays?.findLast((d) => d.who.name === k.name && d.who.species === k.species)?.who
  return cast?.coat ?? day?.coat ?? bornCoat(k.genes)
}

/** Everybody back who was let loose, each on the range whose herd takes after it, and the young that were born to them told apart. The island as it is where every range knows who is on it. */
export const namesBack = (isle: Isle): Isle => youngOf(letLoose(isle))

/** Those born on a range before the young of somebody were told apart from the herd's. */
function youngOf(isle: Isle): Isle {
  if (!isle.areas.some((a) => a.ranges.some((r) => r.young === undefined))) return isle
  return { ...isle, areas: isle.areas.map((a): Area => {
    let key = a.site.nextId
    const ranges = a.ranges.map((r): Range => {
      if (r.young !== undefined) return r
      const rng = createRng(isle.seed).fork(`since:${a.id}:${r.id}`), prey = bornSince(r, 'prey', key, isle.day, rng), pack = bornSince(r, 'pack', key + prey.length, isle.day, rng)
      key += prey.length + pack.length
      return { ...r, young: [...prey, ...pack] }
    })
    return { ...a, site: key === a.site.nextId ? a.site : { ...a.site, nextId: key }, ranges }
  }) }
}

function letLoose(isle: Isle): Isle {
  if (!isle.areas.some((a) => a.ranges.some((r) => r.named === undefined))) return isle
  const genes = (g: Genes): string => JSON.stringify(g), left = (k: Kin): number => isle.gone?.lastIndexOf(k.name) ?? -1
  let free = unheardOf(isle)
  const of = new Map<Range, Kin[]>(isle.areas.flatMap((a) => a.ranges.flatMap((r): [Range, Kin[]][] => (r.named === undefined && r.prey && r.founders?.length ? [[r, []]] : []))))
  const goes = (r: Range, who: readonly Kin[]): void => { of.get(r)!.push(...who); free = free.filter((k) => !who.includes(k)) }
  // Whom the herd takes after is there for certain. Of several with the same build all that he knew; else the last of them that left.
  for (const [r] of of) for (const g of r.founders!) {
    const like = free.filter((k) => k.species === r.prey!.kind && genes(k.genes) === genes(g)), his = like.filter(known)
    goes(r, his.length ? his : like.toSorted((a, b) => left(b) - left(a)).slice(0, 1))
  }
  // A herd remembers the last two. Whoever went in before them left before them.
  for (const kind of new Set([...of.keys()].map((r) => r.prey!.kind))) {
    const ranges = [...of].filter(([r]) => r.prey!.kind === kind && r.founders!.length > 1)
    if (!ranges.length) continue
    const last = Math.max(...ranges.flatMap(([, who]) => who.map(left))), before = free.filter((k) => k.species === kind && left(k) <= last), room = ([r, who]: (typeof ranges)[number]): number => r.prey!.n - who.length
    const into = (k: Kin): void => goes(ranges.reduce((a, b) => (room(b) > room(a) ? b : a))[0], [k])
    before.filter(known).forEach(into)
    // Of those hatched here as many as were not sold out of the yard, and no more than there are heads nobody has a name for.
    const hatched = before.filter((k) => !known(k)).sort((a, b) => left(b) - left(a) || b.who - a.who), sold = isle.areas.reduce((n, a) => n + (a.brood?.sold ?? []).filter((s) => s.species === kind).length, 0)
    for (const k of hatched.slice(0, Math.max(0, hatched.length - sold))) if (ranges.some((x) => room(x) > 0)) into(k)
  }
  // The zoo's were the first of the kin: whoever is before the first that is known to be of this island came over from there.
  const here = new Set(isle.areas.flatMap((a) => a.site.pens.filter((p) => !p.zoo).map((p) => p.who))), first = isle.bred.kin.find((k) => k.of !== null || k.born > 0 || here.has(k.who))?.who ?? Infinity
  const areas = isle.areas.map((a): Area => {
    let id = a.site.nextId
    const ranges = a.ranges.map((r): Range => {
      if (r.named !== undefined) return r
      const named = [...(of.get(r) ?? [])].sort((x, y) => x.who - y.who).map((k): Roamer => {
        const coat = coatOf(isle, k)
        return { id: id++, species: k.species, name: k.name, ...(coat ? { coat } : {}), genes: k.genes, who: k.who, ...(k.who < first ? { zoo: true as const } : {}), ...(OURS.has(k.name) ? {} : { care: { named: 1, painted: 0, moved: 0, looked: 0, tower: 0 } }) }
      })
      return { ...r, named, ...(r.prey && named.length > r.prey.n ? { prey: { ...r.prey, n: named.length } } : {}) }
    })
    return { ...a, site: id === a.site.nextId ? a.site : { ...a.site, nextId: id }, ranges }
  })
  const back = [...of.values()].flat().sort((a, b) => a.who - b.who), names = new Set(back.map((k) => k.name))
  return !back.length ? { ...isle, areas } : { ...looked({ ...isle, areas }, back), back: back.map((k) => k.who), ...(isle.gone ? { gone: isle.gone.filter((n) => !names.has(n)) } : {}) }
}

/** Who looked after them nobody wrote down: whoever has the fewest now, where anybody has somebody, the one he has known longest first. */
function looked(isle: Isle, back: readonly Kin[]): Isle {
  const pens = isle.areas.flatMap(livingIn)
  if (!pens.some((p) => p.carer !== undefined)) return isle
  const theirs = back.map((k) => isle.areas.flatMap(looseIn).find((l) => l.who.who === k.who)!.who), all = sharedOut([...pens.filter((p) => p.carer !== undefined), ...theirs], isle.seed, isle.day, carersHere(isle)), by = new Map(all.slice(-theirs.length).map((p) => [(p as Roamer).who, p.carer]))
  return { ...isle, areas: isle.areas.map((a) => ({ ...a, ranges: a.ranges.map((r) => ({ ...r, named: r.named!.map((n) => { const carer = n.carer ?? by.get(n.who); return carer === undefined ? n : { ...n, carer } }) })) })) }
}

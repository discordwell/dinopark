/** Islands from before R425: whoever was let loose there and lost its name is itself again when the game is opened. */
import { describe, expect, it } from 'vitest'
import { areaAct, landIsle } from '../areas/acts.ts'
import { ownedOf } from '../areas/bred.ts'
import { parted } from '../areas/names.ts'
import { looseIn } from '../areas/roamers.ts'
import { startIsle } from '../areas/run.ts'
import { areaOf, withArea, type Isle, type Kin, type Range } from '../areas/state.ts'
import { ISLE_NAMES_BEFORE } from './oldNames.ts'
import { cellOf } from '../frontback/park.ts'
import { done, flat } from '../testing/nursery.ts'
import { encodeIsle, openIsle } from './isleKeep.ts'

const G = 'gallimimus' as const
/** The landing with a range, as versions up to 226 had it: with nobody's name kept on it. */
function before(names: readonly { readonly name: string; readonly coat?: string }[]): Isle {
  const isle = flat({ ...landIsle(4, { cashM: 0, crates: names.map((n, i) => ({ species: G, ...n, carer: i % 6 })) }), cashM: 900 })
  return nameless(done(isle, { do: 'range', area: 'landing', range: null, from: cellOf(8, 6), to: cellOf(17, 13) }))
}
const nameless = (isle: Isle): Isle => ({ ...isle, areas: isle.areas.map((a) => ({ ...a, ranges: a.ranges.map(({ named: _, young: _y, ...r }) => r) })) })
const range = (i: Isle): Range => areaOf(i, 'landing')!.ranges[0]!
/** What letting one loose did then (acts.ts `found`, 226). */
function lost(isle: Isle, name: string): Isle {
  const area = areaOf(isle, 'landing')!, r = range(isle), c = isle.crates.find((x) => x.name === name)!
  const next: Range = { ...r, prey: { kind: G, n: (r.prey?.n ?? 0) + 1 }, founders: [...(r.founders ?? []), c.genes ?? {}].slice(-2) }
  return parted(isle, { ...withArea(isle, { ...area, ranges: [next] }), crates: isle.crates.filter((x) => x !== c) })
}
const opened = (isle: Isle) => openIsle(encodeIsle({ run: startIsle(isle) }, 0))!.run
const there = (isle: Isle): string[] => looseIn(areaOf(isle, 'landing')!).map((l) => l.who.name)

describe('an island whose animals lost their names on a range', () => {
  const was = ['Robin', 'Basil', 'Tumble'].reduce(lost, before([{ name: 'Robin' }, { name: 'Basil', coat: 'ash' }, { name: 'Tumble' }, { name: 'Marrow' }]))

  it('has them all back, the one its herd had forgotten too, each with its look and a keeper', () => {
    expect(was.gone).toEqual(['Robin', 'Basil', 'Tumble'])
    const { isle } = opened(was), all = looseIn(areaOf(isle, 'landing')!).map((l) => l.who)
    expect(there(isle)).toEqual(['Robin', 'Basil', 'Tumble'])
    expect(all[1]).toMatchObject({ coat: 'ash', who: 2, zoo: true })
    for (const w of all) expect(w.genes).toEqual(was.bred.kin.find((k) => k.who === w.who)!.genes)
    expect(range(isle).prey!.n).toBe(3)
    expect(isle.gone).toEqual([])
    expect(ownedOf(isle, 3).map((o) => o.name).sort()).toEqual(['Basil', 'Marrow', 'Robin', 'Tumble'])
    // Said once, by one of the keepers; and it is as it is from then on.
    expect(isle.back).toEqual([1, 2, 3])
    const told = areaAct(isle, { do: 'saidBack' })
    expect(told.ok && opened(told.isle).isle.back).toBeUndefined()
    expect(told.ok && there(opened(told.isle).isle)).toEqual(['Robin', 'Basil', 'Tumble'])
  })

  it('gives them a keeper where anybody has one', () => {
    const { isle } = opened(done(was, { do: 'uncrate', area: 'landing', crate: was.crates[0]!.key, corner: cellOf(20, 8), turn: 'south' }))
    const carers = looseIn(areaOf(isle, 'landing')!).map((l) => l.who.carer)
    expect(new Set([areaOf(isle, 'landing')!.site.pens[0]!.carer, ...carers]).size).toBe(4)
  })

  it('has back one more than its heads rather than one too few', () => {
    const { isle } = opened(nameless({ ...was, areas: was.areas.map((a) => ({ ...a, ranges: a.ranges.map((r) => ({ ...r, prey: { kind: G, n: 2 } })) })) }))
    expect(there(isle)).toEqual(['Robin', 'Basil', 'Tumble'])
    expect(range(isle).prey!.n).toBe(3)
  })

  it('does not bring back who went to somebody else, nor the young that were sold out of the yard', () => {
    const young = (who: number, name: string): Kin => ({ who, name, species: G, genes: { size: ['small', 'small'] }, of: [1, 2], born: 3 })
    const area = areaOf(was, 'landing')!, [one, two] = ISLE_NAMES_BEFORE as unknown as [string, string]
    const later: Isle = {
      ...withArea(was, { ...area, ranges: [{ ...range(was), prey: { kind: G, n: 20 } }], brood: { courting: [], clutches: [], young: [], sold: [{ species: G, days: 1 }, { species: G, days: 1 }], away: 0, next: 1 } }),
      given: [{ kind: 'park', nth: 0, species: G, name: 'Fern', on: 9 }], gone: ['Fern', one, two, 'Robin', 'Basil', 'Tumble'],
      bred: { ...was.bred, kin: [...was.bred.kin, { who: 20, name: 'Fern', species: G, genes: {}, of: null, born: 1 }, young(21, one), young(22, two)] },
    }
    expect(there(opened(later).isle)).toEqual(['Robin', 'Basil', 'Tumble'])
  })

  it('knows the young born to them since then, and takes nobody for one that came with a lot', () => {
    const more = (n: number): Isle => ({ ...was, areas: was.areas.map((a) => ({ ...a, ranges: a.ranges.map((r) => ({ ...r, prey: { kind: G, n } })) })) }), young = (n: number) => range(opened(more(n)).isle).young!
    expect(young(3)).toEqual([])
    // Whom the herd takes after: the last two let loose.
    expect(young(5).map((c) => c.of)).toEqual([[2, 3], [2, 3]])
    expect(new Set([...young(5).map((c) => c.key), ...looseIn(areaOf(opened(more(5)).isle, 'landing')!).map((l) => l.who.id)]).size).toBe(5)
    expect(young(3 + 12)).toEqual([])
  })

  it('has nobody on a range whose herd came by the lot', () => {
    const bare = before([{ name: 'Robin' }]), herd = nameless(done(bare, { do: 'lot', area: 'landing', range: range(bare).id, kind: G }))
    const { isle: now } = opened({ ...herd, crates: [], gone: ['Robin'] })
    expect(there(now)).toEqual([])
    expect(now.back).toBeUndefined()
  })
})

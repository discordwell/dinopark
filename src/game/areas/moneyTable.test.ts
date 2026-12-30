/** The rows of the money's table answered no click (e10 of the fifteen jobs, 2026-12-29). Every zone's row opens, and every thing's row in it leads there. */
import { expect, it } from 'vitest'
import type { Holding } from '../../core/areas/eachBrings.ts'
import { readIsle } from '../../core/areas/reading.ts'
import type { Isle } from '../../core/areas/state.ts'
import { isleWith } from '../../core/testing/isleWith.ts'
import { eachBrings } from '../../core/areas/eachBrings.ts'
import { createMoneyTable, tenths } from './moneyTable.ts'

/** One on which something loses money. */
const isle = isleWith((i) => / loses? money/.test(createMoneyTable(() => {}).draw(i, readIsle(i))), 8, 1)
/** What the page makes of the keys in it, in their order. */
const keys = (html: string): DOMStringMap[] => [...html.matchAll(/<button ([^>]*data-money="[^>]*)>/g)].map((b) => Object.fromEntries([...b[1]!.matchAll(/data-(\w+)="([^"]*)"/g)].map((d) => [d[1]!, d[2]!])))

/** The lines of the table as they are read: what a line is called, and its numbers. */
const lines = (html: string): { readonly name: string; readonly brings: number; readonly costs: number; readonly leaves: number }[] => [...html.matchAll(/class="line(?! head)[^>]*>(?:<i>.*?<\/i>)?<span>([^<]*)<\/span><span>([^<]*)<\/span><span>([^<]*)<\/span><b[^>]*>([^<]*)<\/b>/g)].map(([, name, ...n]) => { const [brings, costs, leaves] = n.map((s) => Number(s.replace('−', '-').replace('+', '') || 0)) as [number, number, number]; return { name: name!, brings, costs, leaves } })

// "Security station 1.0 0.5 −1.5": the sign of the first was lost, and other rows were a tenth out (e13 of the fifteen jobs, 2026-12-29).
it('adds up as it is read: along every row, and down the zones to the total', () => {
  const table = createMoneyTable(() => {}), r = readIsle(isle)
  for (const a of isle.areas) table.press({ money: 'open', area: a.id })
  const all = lines(table.draw(isle, r)), at = (name: string) => all.find((l) => l.name === name)!
  expect(all.length).toBeGreaterThan(isle.areas.length + 5)
  for (const l of all) expect(l.brings - l.costs, l.name).toBeCloseTo(l.leaves, 6)
  for (const a of isle.areas) table.press({ money: 'open', area: a.id })
  const zones = lines(table.draw(isle, r)), total = zones.pop()!
  for (const of of ['brings', 'costs', 'leaves'] as const) expect(zones.reduce((n, l) => n + l[of], 0), of).toBeCloseTo(total[of], 6)
  expect(total.leaves).toBeCloseTo(Math.round((r.takesM - r.costsM) * 10) / 10, 6)
  const less = eachBrings(isle).find((b) => b.bringsM < -0.06)
  if (less) expect(all.some((l) => l.brings < 0)).toBe(true)
  // Why, and what helps, stands under the pointer on the row of whatever loses money, and on no other.
  for (const [, row] of table.draw(isle, r, () => ({ says: 'why' })).matchAll(/<button (class="line thing[^>]*)>/g)) expect(row!.includes('data-tip="why"'), row).toBe(row!.includes(' loses'))
  expect(at('Total')).toEqual(total)
  expect(tenths([1.04, 1.04, 1.04], 3.1)).toEqual([1.1, 1, 1])
})

// "Stables 13.6, but its rows are -0.4, 0.3, 0.9, 1.7 and 4.0; Cliffs 5.0, but Pteranodons alone 7.4" (e of the fourth jobs, 2026-12-30).
it('adds up inside each zone too: what no animal, hotel or ride has stands in rows of its own', () => {
  for (const i of [isle, isleWith((x) => x.areas.length > 4, 14, 3)]) for (const a of i.areas) {
    const table = createMoneyTable(() => {}), zone = (): ReturnType<typeof lines> => lines(table.draw(i, readIsle(i)))
    const shut = zone(), at = i.areas.indexOf(a) + shut.length - i.areas.length - (i.loanM ? 3 : 2)
    table.press({ money: 'open', area: a.id })
    const inside = zone().slice(at + 1, at + 1 + zone().length - shut.length)
    expect(inside.length, a.id).toBeGreaterThan(1)
    for (const of of ['brings', 'costs', 'leaves'] as const) expect(inside.reduce((n, l) => n + l[of], 0), `${a.id} ${of}`).toBeCloseTo(shut[at]![of], 6)
  }
}, 120_000)

// "Rosie on the same line of the table as before": the rows had moved, and Toby's card opened (e 73 of the fourth jobs, 2026-12-30).
it('keeps every row in its place while it is open, whatever its number does, and who loses money is found anew as it is opened', () => {
  const table = createMoneyTable(() => {}), names = (i: Isle): readonly string[] => lines(table.draw(i, readIsle(i))).map((l) => l.name), zone = isle.areas.find((a) => a.site.pens.length > 2)!
  table.opens()
  table.press({ money: 'open', area: zone.id })
  const was = names(isle), worst = eachBrings(isle).filter((b) => b.area === zone.id && b.kind === 'pen').at(-1)!
  // Behind a moat fewer look at the best of them, and it is the best no longer.
  const then: Isle = { ...isle, areas: isle.areas.map((a) => (a === zone ? { ...a, site: { ...a.site, pens: a.site.pens.map((p) => (p.id === worst.id ? { ...p, fence: 'moat' as const } : p)) } } : a)) }
  expect(eachBrings(then).filter((b) => b.area === zone.id).map((b) => b.id)).not.toEqual(eachBrings(isle).filter((b) => b.area === zone.id).map((b) => b.id))
  expect(names(then)).toEqual(was)
})

it('has what loses money open whenever it is opened, and the rest as he left it', () => {
  const table = createMoneyTable(() => {}), things = (): number => keys(table.draw(isle, readIsle(isle))).filter((k) => k.money === 'goes').length
  table.opens()
  const losers = things()
  expect(losers).toBeGreaterThan(0)
  table.press({ money: 'open', area: 'losers' })
  table.press({ money: 'open', area: isle.areas[0]!.id })
  const zone = things()
  table.opens()
  expect(things()).toBe(zone + losers)
})

it('opens each zone into its animals, hotels and rides, and leads to every one of them', () => {
  const went: Holding[] = [], table = createMoneyTable((t) => went.push(t)), draw = (): string => table.draw(isle, readIsle(isle))
  const zones = keys(draw())
  expect(zones.filter((k) => k.area !== 'losers').map((k) => k.area)).toEqual(isle.areas.map((a) => a.id))
  expect(zones.every((k) => k.money === 'open')).toBe(true)
  for (const k of zones) table.press(k)
  const things = keys(draw()).filter((k) => k.money === 'goes')
  for (const k of things) table.press(k)
  expect(went).toHaveLength(things.length)
  for (const a of isle.areas) for (const p of a.site.pens) expect(went).toContainEqual({ area: a.id, kind: 'pen', id: p.id })
  // Those that lose money are told over it with how many they are, and stand there once more.
  const losers = went.filter((t, i) => went.findIndex((o) => o.area === t.area && o.kind === t.kind && o.id === t.id) < i).length
  expect(losers).toBeGreaterThan(0)
  expect(draw()).toContain(losers === 1 ? '1 loses money' : `${losers} lose money`)
  expect(draw()).not.toMatch(/undefined|NaN/)
  for (const k of zones) table.press(k)
  expect(keys(draw())).toHaveLength(zones.length)
})

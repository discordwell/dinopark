/** The rows of the money's table answered no click (e10 of the fifteen jobs, 2026-12-29). Every zone's row opens, and every thing's row in it leads there. */
import { expect, it } from 'vitest'
import type { Holding } from '../../core/areas/eachBrings.ts'
import { readIsle } from '../../core/areas/reading.ts'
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

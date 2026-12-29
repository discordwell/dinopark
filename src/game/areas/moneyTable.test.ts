/** The rows of the money's table answered no click (e10 of the fifteen jobs, 2026-12-29). Every zone's row opens, and every thing's row in it leads there. */
import { expect, it } from 'vitest'
import type { Holding } from '../../core/areas/eachBrings.ts'
import { readIsle } from '../../core/areas/reading.ts'
import { isleWith } from '../../core/testing/isleWith.ts'
import { createMoneyTable } from './moneyTable.ts'

/** One on which something loses money. */
const isle = isleWith((i) => / loses? money/.test(createMoneyTable(() => {}).draw(i, readIsle(i))), 8, 1)
/** What the page makes of the keys in it, in their order. */
const keys = (html: string): DOMStringMap[] => [...html.matchAll(/<button ([^>]*data-money="[^>]*)>/g)].map((b) => Object.fromEntries([...b[1]!.matchAll(/data-(\w+)="([^"]*)"/g)].map((d) => [d[1]!, d[2]!])))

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

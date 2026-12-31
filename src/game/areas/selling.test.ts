/** 2026-12-29: the sale of one animal took four clicks, for its row had asked and then the page asked once more; and "Sell Archie?" was white on yellow. */
import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { areaAct, landIsle, sentM } from '../../core/areas/acts.ts'
import { mayGo, orderPaysM } from '../../core/areas/orders.ts'
import type { Order } from '../../core/areas/state.ts'
import { BREED_CSS, ordersHtml } from './breedUi.ts'
import { ORDER_FROM } from './breedWords.ts'
import { CARRY_SAYS } from './carry.ts'
import { givesAway, isMuchGiven } from './gives.ts'

const order: Order = { key: 7, id: 'mask', whom: 'any', wants: [['marking', 'mask']] }
const isle = landIsle(1, { cashM: 20, crates: [{ species: 'velociraptor', name: 'Archie', genes: { marking: ['mask', null] } }, { species: 'velociraptor', name: 'Edie', genes: { marking: ['mask', 'mask'] } }] })
const rows = mayGo(isle, order).map((w) => ({ who: w.who, share: w.share, paysM: 11.9 }))
const page = (sure: string | null): string => ordersHtml([{ o: order, picture: null, drawn: null, kept: null, who: rows }], sure)

it('the row of one that is no full match says what of it there is, and that of a full one nothing', () => {
  const said = (name: string): string => new RegExp(`${name}(?:<small>(.*?)</small>)?</span>`).exec(page(null))![1] ?? ''
  expect([said('Edie'), said('Archie')]).toEqual(['', 'only dark eye rings'])
})

// "Pays $7.0M extra" over "+$11.9M" and "+$9.5M": which is the whole price? (b 25 of the fourth jobs, 2026-12-30)
it('the row says the whole price and how much of it is above the usual one', () => {
  const prices = [...page(null).matchAll(/<b class="good">\+\$([\d.]+)M<small>\$([\d.]+)M extra<\/small><\/b>/g)].map((m) => [Number(m[1]), Number(m[2])]), usual = (name: string): number => sentM(order, rows.find((r) => r.who.name === name)!.who, 0)
  expect(prices).toHaveLength(2)
  expect(usual('Edie')).toBe(usual('Archie'))
  for (const [i, { who, share }] of rows.entries()) { expect(prices[i]![1]).toBe(orderPaysM(order, share)); expect(sentM(order, who, share)).toBeCloseTo(usual(who.name) + prices[i]![1]!, 9) }
  expect(prices[0]![1]).toBeGreaterThan(prices[1]![1]!)
})

it('the question is a color of its own, and what is chosen in these pages has none under the pointer that its ink is not made for', () => {
  const at = JSON.stringify(rows.find((r) => r.who.name === 'Archie')!.who.at)
  expect(page(`7:${at}`)).toMatch(/class="who sure"[^>]*>.*?Sell Archie\?/)
  expect(BREED_CSS).toMatch(/\.who\.sure[^{]*\{background:#ffcf33;color:#13272f/)
  expect([...BREED_CSS.matchAll(/([^{}]*\.on:hover[^{}]*)\{([^{}]*)\}/g)].filter((m) => m[2]!.includes('background')).map((m) => m[1]!.trim())).toEqual([])
})

it('whatever sells one of his asks once: the page asks about it, or the row did and the page does not', () => {
  const { who } = rows[0]!, act = { do: 'send', order: 7, from: who.at } as const, sold = { ...isle, bred: { ...isle.bred, orders: [order] } }
  expect(areaAct(sold, act).ok).toBe(true)
  // Worth so much of his purse that the page would ask, had the row not.
  expect(isMuchGiven(givesAway(sold, act), isle.cashM)).toBe(true)
  const src = (file: string): string => readFileSync(new URL(file, import.meta.url), 'utf8')
  // The board's own second press is the only one: `sell` goes by the page's question.
  expect(src('./breedGame.ts')).toMatch(/sends\.pressed\([^\n]*\n[^\n]*on\.sell\(\{ do: 'send'/)
  expect(src('./breedGame.ts')).not.toMatch(/on\.act\(\{ do: 'send'/)
  expect(src('./areasGame.ts')).toMatch(/\bsell: \(a\) => asked_\(\(\) => doAct\(a\)\)/)
})

// "Archie was sold to the opera house, the buyer's card vanished, no line says 'sold' or for how much" (a newcomer, 2026-12-31).
it('a sale has a word: who went, to whom, and for how much', () => {
  expect(CARRY_SAYS.sold('Archie', '$7.2M', ORDER_FROM.mask)).toBe('Archie sold to the opera house: +$7.2M.')
  expect(CARRY_SAYS.sold('the nursery', '$3.0M')).toBe('The nursery sold: +$3.0M.')
})

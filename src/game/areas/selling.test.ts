/** 2026-12-29: the sale of one animal took four clicks, for its row had asked and then the page asked once more; and "Sell Archie?" was white on yellow. */
import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { areaAct, landIsle } from '../../core/areas/acts.ts'
import { mayGo } from '../../core/areas/orders.ts'
import type { Order } from '../../core/areas/state.ts'
import { BREED_CSS, ordersHtml } from './breedUi.ts'
import { givesAway, isMuchGiven } from './gives.ts'

const order: Order = { key: 7, id: 'mask', whom: 'any', wants: [['marking', 'mask']] }
const isle = landIsle(1, { cashM: 20, crates: [{ species: 'velociraptor', name: 'Archie', genes: { marking: ['mask', null] } }, { species: 'velociraptor', name: 'Edie', genes: { marking: ['mask', 'mask'] } }] })
const rows = mayGo(isle, order).map((w) => ({ who: w.who, share: w.share, paysM: 11.9 }))
const page = (sure: string | null): string => ordersHtml([{ o: order, picture: null, drawn: null, kept: null, who: rows }], sure)

it('the row of one that is no full match says what of it there is, and that of a full one nothing', () => {
  const said = (name: string): string => new RegExp(`${name}(?:<small>(.*?)</small>)?</span>`).exec(page(null))![1] ?? ''
  expect([said('Edie'), said('Archie')]).toEqual(['', 'only dark eye rings'])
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

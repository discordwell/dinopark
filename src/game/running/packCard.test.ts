/** The closing year's list went out once with its rows run into each other (2026-12-23): each row of it is whole. */
import { expect, it } from 'vitest'
import { playRunning } from '../../core/running/play.ts'
import { closingView } from '../../core/view/runView.ts'
import { packRows } from './packCard.ts'

it('closes every row it opens, and has one for each animal with its own crate', () => {
  const { run } = playRunning(5, 'careful', { coasters: 'good', days: 12, leaves: true }), closing = closingView(run)!
  const html = packRows(closing, () => false)
  for (const tag of ['div', 'button', 'span', 'i', 'b', 'svg']) expect((html.match(new RegExp(`<${tag}[ >]`, 'g')) ?? []).length, tag).toBe((html.match(new RegExp(`</${tag}>`, 'g')) ?? []).length)
  expect((html.match(/data-action="wood"/g) ?? []).length).toBe(run.park.pens.length)
  expect(html).not.toMatch(/undefined|NaN/)
}, 60_000)

/** day-4, 2026-12-26 (D132): "All of it comes", the button for a whole coaster, had gone from under the second of its two clicks: the words beside it were longer once it asked. */
it('lays a row out with the same words before it asks and while it does, so that its button stays where it was', () => {
  const { run } = playRunning(5, 'careful', { coasters: 'good', days: 12, leaves: true }), closing = closingView(run)!
  expect(closing.ships.some((c) => !c.paid)).toBe(true)
  /** What takes room in a row, seen or not. */
  const room = (asks: boolean): string => [...packRows(closing, () => asks).matchAll(/<span class="as-is"><span>(.*?)<\/span><span aria-hidden="true">(.*?)<\/span><\/span>/g)].map(([, a, b]) => [a, b].sort().join('|')).join(';')
  expect(room(false)).not.toBe('')
  expect(room(true)).toBe(room(false))
}, 60_000)

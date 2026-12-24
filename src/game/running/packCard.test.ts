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

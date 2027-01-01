/** The closing year's list went out once with its rows run into each other (2026-12-23): each row of it is whole. */
import { expect, it } from 'vitest'
import { act } from '../../core/frontback/actions.ts'
import { packingOf } from '../../core/frontback/packing.ts'
import { playRunning } from '../../core/running/play.ts'
import type { Run } from '../../core/running/state.ts'
import { firstWith } from '../../core/testing/isleWith.ts'
import { closingView } from '../../core/view/runView.ts'
import { leaveHtml } from './leaveCard.ts'
import { packRows } from './packCard.ts'

/** A zoo in its closing year with a garden of more than one kind and a bench, and an animal still to be paid for. */
const packs = (): { readonly run: Run; readonly closing: NonNullable<ReturnType<typeof closingView>> } => firstWith(5, (seed) => {
  const { run } = playRunning(seed, 'careful', { coasters: 'good', days: 12, leaves: true }), closing = closingView(run)
  return closing && new Set(closing.packing.garden.map((b) => b.kind)).size > 1 && run.park.decor?.some((d) => d.kind === 'bench') && closing.ships.some((c) => !c.paid) ? { run, closing } : null
}, 24, 'a closing year with two kinds of garden, a bench, and an animal not yet paid for')

it('closes every row it opens, and has one for each animal with its own crate', () => {
  const { run, closing } = packs()
  const html = packRows(closing)
  for (const tag of ['div', 'button', 'span', 'i', 'b', 'svg']) expect((html.match(new RegExp(`<${tag}[ >]`, 'g')) ?? []).length, tag).toBe((html.match(new RegExp(`</${tag}>`, 'g')) ?? []).length)
  expect((html.match(/data-action="wood"/g) ?? []).length).toBe(run.park.pens.length)
  expect(html).not.toMatch(/undefined|NaN/)
  // R420: his garden after the animals, a line for each kind of it, with nothing to press.
  const kinds = new Set(closing.packing.garden.map((b) => b.kind))
  expect(kinds.size).toBeGreaterThan(1)
  expect((html.match(/class="grows"/g) ?? []).length).toBe(kinds.size)
  expect(html.lastIndexOf('data-action="wood"')).toBeLessThan(html.indexOf('class="grows"'))
  // And what has his words on it by those, though it goes another way.
  const bench = run.park.decor!.find((d) => d.kind === 'bench')!, said = act(run.park, { type: 'plate', id: bench.id, text: 'Sit with Rook' })
  expect(said.ok && packRows({ ...closing, packing: packingOf(said.park) })).toContain('Your bench (“Sit with Rook”)')
}, 240_000)

/**
 * day-7, 2026-12-27 (D343): a second press "was right for Tansy and a nuisance for the orphans". (day-4, D132: the button had gone from under the second of its two clicks, for the words beside it
 * were longer once it asked. It asks no more, on either card.)
 */
it('asks no second press for what he takes with him', () => {
  const { run, closing } = packs()
  expect(closing.ships.some((c) => !c.paid)).toBe(true)
  for (const html of [packRows(closing), leaveHtml(closing, '')]) {
    expect(html).toContain('data-action="ship"')
    expect(html).not.toMatch(/Sure\?|once more|again to/i)
  }
}, 240_000)

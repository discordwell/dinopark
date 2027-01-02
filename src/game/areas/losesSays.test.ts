/** "More comes in without it", and his card said "Fed" with three stars (e 28 of the fourth jobs, 2026-12-30): the row says the reason and what helps, and his card says it too, where a press does it. */
import { beforeAll, expect, it } from 'vitest'
import { eachBrings, losesMoney } from '../../core/areas/eachBrings.ts'
import { playIsle } from '../../core/areas/play.ts'
import { HAS } from '../../core/areas/faults.ts'
import { readIsle } from '../../core/areas/reading.ts'
import { startIsle } from '../../core/areas/run.ts'
import { areaOf, type Isle } from '../../core/areas/state.ts'
import { landingZoo } from '../../core/areas/zoo.ts'
import { animalOf } from './isleView.ts'
import type { HeartId } from '../../core/data/areas.ts'
import { firstWith } from '../../core/testing/isleWith.ts'
import { createLosesSeek, createMoveSeek, withLoses } from './losesSays.ts'
import { createMoneyTable } from './moneyTable.ts'

let isle: Isle
/** One on which an animal takes the guests of another of its kind. */
beforeAll(() => { isle = firstWith(11, (n) => { const on = playIsle(n, landingZoo(n), 'squares', 11, { keepers: 'tunnel' }).isle, seek = createLosesSeek(() => 0); return eachBrings(on).some((b) => b.kind === 'pen' && losesMoney(b) && /^Takes guests from \w+: same kind\. Move /.test(seek.of(on, b)?.says ?? '')) ? on : null }) }, 240_000)

it('says on its row and on its card why one that is of the same kind as another loses money and what helps, and the card does it', () => {
  // A clock that stands: all of the search at once.
  const seek = createLosesSeek(() => 0), named = (b: { readonly area: HeartId; readonly id: number }): string => areaOf(isle, b.area)!.site.pens.find((p) => p.id === b.id)!.name
  const daisy = eachBrings(isle).find((b) => b.kind === 'pen' && losesMoney(b) && /^Takes guests from \w+: same kind\. Move /.test(seek.of(isle, b)?.says ?? ''))!
  const says = seek.of(isle, daisy)!.says
  expect(says).toMatch(new RegExp(`^Takes guests from \\w+: same kind\\. Move ${named(daisy)}( to [\\w ]+)?: \\+\\$\\d\\.\\dM a month$`))
  expect(createMoneyTable(() => {}).draw(isle, readIsle(isle), (t) => seek.of(isle, t))).not.toContain(says)
  const table = createMoneyTable(() => {})
  table.opens()
  expect(table.draw(isle, readIsle(isle), (t) => seek.of(isle, t))).toContain(`data-tip="${says}"`)
  const card = withLoses(animalOf(startIsle(isle), daisy.area, daisy.id, null), seek.of(isle, daisy))!
  expect(card.held).toEqual({ icon: 'same', text: `${says}.`, does: says.includes(' to ') ? 'crate' : 'move' })
})

it('says something whole of everything that loses money, and nothing of what does not', () => {
  const seek = createLosesSeek(() => 0)
  let n = 0
  for (const b of eachBrings(isle)) {
    const l = seek.of(isle, b)
    if (!losesMoney(b)) { expect(l).toBeNull(); continue }
    if (b.kind === 'pen' || b.kind === 'resort') { n++; expect(l?.says, `${b.kind} ${b.id}`).toBeTruthy() }
    if (l) expect(l.says).not.toMatch(/undefined|NaN|null|\. *\.|\s$/)
  }
  expect(n).toBeGreaterThan(0)
})

it('gives a frame back to the page before what helps is found', () => {
  let t = 0
  const seek = createLosesSeek(() => (t += 3)), daisy = eachBrings(isle).find((b) => losesMoney(b) && b.kind === 'pen')!
  seek.frame()
  const first = seek.of(isle, daisy)!
  expect(first.helps).toBeNull()
  for (let i = 0; i < 2000 && !seek.of(isle, daisy)!.helps; i++) seek.frame()
  const then = seek.of(isle, daisy)!
  expect(then.helps).not.toBeNull()
  // Its card had room for that from the first picture on, or the buttons under it would jump (2026-12-31).
  expect(then.says.startsWith(first.says)).toBe(true)
  expect(first.most.length).toBeGreaterThanOrEqual(then.says.length)
})

// Of an animal with a long walk and staff areas in view both were asked at each picture, and neither was ever known (2027-01-01).
it('knows of two that are asked in turn whether a move spares them that', () => {
  let t = 0
  const lacks = readIsle(isle).areas.flatMap((a) => a.pens.flatMap(({ pen }) => (['walk', 'works', 'loud'] as const).filter((spares) => HAS[spares](a, pen)).map((spares) => ({ area: a.area.id, pen, spares })))).slice(0, 2)
  const seek = createMoveSeek(() => (t += 3)), asks = (): readonly (boolean | null)[] => lacks.map(({ area, pen, spares }) => seek(isle, area, pen, spares))
  expect(asks()).toEqual([null, null])
  for (let i = 0; i < 2000 && asks().includes(null); i++);
  expect(asks()).not.toContain(null)
})

/** "More comes in without it", and his card said "Fed" with three stars (e 28 of the fourth jobs, 2026-12-30): the row says the reason and what helps, and his card says it too, where a press does it. */
import { beforeAll, expect, it } from 'vitest'
import { eachBrings, losesMoney } from '../../core/areas/eachBrings.ts'
import { playIsle } from '../../core/areas/play.ts'
import { readIsle } from '../../core/areas/reading.ts'
import { startIsle } from '../../core/areas/run.ts'
import { areaOf, type Isle } from '../../core/areas/state.ts'
import { landingZoo } from '../../core/areas/zoo.ts'
import { animalOf } from './isleView.ts'
import { createLosesSeek, withLoses } from './losesSays.ts'
import { createMoneyTable } from './moneyTable.ts'

let isle: Isle
beforeAll(() => { isle = playIsle(2, landingZoo(2), 'squares', 11, { keepers: 'tunnel' }).isle }, 240_000)

it('says on her row and on her card why Daisy loses money and what helps, and the card does it', () => {
  // A clock that stands: all of the search at once.
  const seek = createLosesSeek(() => 0), daisy = eachBrings(isle).find((b) => b.kind === 'pen' && areaOf(isle, b.area)!.site.pens.find((p) => p.id === b.id)!.name === 'Daisy' && losesMoney(b))!
  const says = seek.of(isle, daisy)!.says
  expect(says).toMatch(/^Takes guests from Penny: same kind\. Move Daisy( to [\w ]+)?: \+\$\d\.\dM a month$/)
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
  expect(seek.of(isle, daisy)!.helps).toBeNull()
  for (let i = 0; i < 2000 && !seek.of(isle, daisy)!.helps; i++) seek.frame()
  expect(seek.of(isle, daisy)!.helps).not.toBeNull()
})

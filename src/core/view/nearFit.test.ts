/** day-1, 2026-12-23, steps 153 to 190: nine refusals ("Something stands here.") before a place was found for a diplodocus by the river. */
import { expect, it } from 'vitest'
import { act } from '../frontback/actions.ts'
import { emptied } from '../frontback/left.ts'
import { TURNS, cheb, penEnds, squareCells } from '../frontback/park.ts'
import { playRunning } from '../running/play.ts'
import { heldAction, heldCorner, sideOfHeld, type Held } from './fbView.ts'
import { blockedUnder, nearFit } from './nearFit.ts'
import { NO_PURSE, noSays } from './noWords.ts'

const { run } = playRunning(2, 'careful', { days: 5, answers: 'closed' })
const park = { ...run.park, cashM: 400 }, held: Held = { kind: 'part', part: { type: 'pen', species: 'diplodocus', fence: 'wire' } }, side = sideOfHeld(park, held)

it('names what is in the way, reddens all of it, and marks ground that takes it, none nearer', () => {
  let refused = 0
  for (let cell = 0; cell < 600; cell += 7) {
    const corners = TURNS.map((t) => heldCorner(park, held, cell, t)), outs = corners.map((c, i) => act(park, heldAction(held, c, TURNS[i]!)))
    if (outs.some((o) => o.ok)) continue
    const out = outs[0]!, near = nearFit(park, held, cell)
    if (out.ok || !near) continue
    refused++
    const { code } = out.refusal
    if (code === 'occupied' || code === 'ground') {
      expect(blockedUnder(park, held, corners[0]!).length).toBeGreaterThan(0)
    }
    expect(TURNS.some((t) => act(park, heldAction(held, near.cells[0]!, t)).ok)).toBe(true)
    expect(near.cells).toEqual(squareCells(near.cells[0]!, side))
  }
  expect(refused).toBeGreaterThan(10)
}, 60_000)

it('names the pen of one that is gone as well, which stands empty', () => {
  const [pen] = park.pens, bare = { ...park, pens: park.pens.slice(1), grounds: [...park.grounds, emptied(pen!, park.day)] }
  expect(noSays(bare, null, { code: 'occupied', cell: pen!.corner }, NO_PURSE)).toBe(`${pen!.name}’s pen is in the way.`)
})

it('asks for a free square where a row of ground is all that is wanted', () => {
  const pen = park.pens[0]!
  expect(noSays(park, null, { code: 'touches-pen', cell: pen.corner }, NO_PURSE)).toBe('Leave 1 free square between pens.')
})

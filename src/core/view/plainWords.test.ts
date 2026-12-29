/** Faults of the zoo's words found when every line of the game was read by somebody who did not know it (2026-12-28): each named the wrong cause, or nobody. */
import { expect, it } from 'vitest'
import { act, type Refusal } from '../frontback/actions.ts'
import { emptied } from '../frontback/left.ts'
import { penEnds, squareCells, sideOf, xOf, yOf, type FbPark } from '../frontback/park.ts'
import { reading } from '../frontback/hand.ts'
import { playRunning } from '../running/play.ts'
import { setPark } from '../running/rounds.ts'
import type { Run } from '../running/state.ts'
import { nearWay } from './noWords.ts'
import { handNo } from './refusals.ts'
import { REFUSAL_CODES } from '../frontback/view.ts'
import { PEN_SAYS } from './runWords.ts'
import { penSays, whyToday } from './runView.ts'

const zoo = (days = 6): Run => playRunning(5, 'careful', { keepers: 'back', days }).run

it('blames the missing path, and not the keepers, for a broken fence that no path reaches', () => {
  const run = zoo(), pen = run.park.pens.find((p) => reading(run.park).pens.some((r) => r.pen.id === p.id && r.seen) && run.park.pathParent[penEnds(p).front] !== -1)!, { front } = penEnds(pen)
  // Its fence down, and the path before it gone.
  const kind = [...run.park.kind], parent = [...run.park.pathParent]
  for (let c = 0; c < kind.length; c++) if (run.park.pathParent[c] !== -1 && c === front) { kind[c] = 0 as never; parent[c] = -1 }
  setPark(run, { ...run.park, kind, pathParent: parent, broken: [pen.id] } as unknown as FbPark)
  const r = reading(run.park).pens.find((x) => x.pen.id === pen.id)!
  expect([r.broken, r.seen, r.kept]).toEqual([true, false, false])
  expect(penSays(run, pen.id)!.held.text).toBe(PEN_SAYS.downUnseen)
})

it('names the animal whose going keeps guests away, though its pen is not in the zoo any more', () => {
  const run = zoo(), was = run.past.at(-1)!, pen = run.park.pens.filter((p) => (was.pens.get(p.id)?.promised ?? 0) > 0).sort((a, b) => was.pens.get(b.id)!.promised - was.pens.get(a.id)!.promised)[0]!
  const out = act(run.park, { type: 'sell', id: pen.id, back: true })
  if (!out.ok) throw new Error(out.refusal.code)
  run.today.pens.delete(pen.id)
  // Nothing else is talked of.
  Object.assign(run, { talk: null })
  for (const park of [out.park, { ...out.park, sold: [], grounds: [...out.park.grounds, emptied(pen, out.park.day)] }]) {
    setPark(run, park)
    expect(whyToday(run)).toMatchObject({ kind: 'gone', text: `${pen.name} is gone` })
  }
})

it('says what a pool or a rack stands too close to: the gate it is before, and not a path nobody walks in a pen', () => {
  const { park } = zoo(), pen = park.pens.find((p) => penEnds(p).front >= 0)!, { front } = penEnds(pen)
  const inside = squareCells(pen.corner, sideOf(pen))!.find((c) => Math.abs(xOf(c) - xOf(front)) + Math.abs(yOf(c) - yOf(front)) === 1)!
  expect(nearWay(park, inside)).toBe('Too close to the gate.')
  expect(nearWay(park, front)).toBe('Too close to the path.')
})

it('has one short sentence for a refusal wherever it is met', () => {
  const said = REFUSAL_CODES.flatMap((code: Refusal['code']) => [handNo(code), handNo(code, true)]).filter((t) => t !== null)
  expect(said.length).toBeGreaterThan(20)
  for (const t of said) { expect(t).toMatch(/^[A-Z].*[.]$/); expect(t.split(' ').length, t).toBeLessThanOrEqual(12) }
})

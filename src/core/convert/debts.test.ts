/**
 * What the table still owes, written down once more (the coordinating session, 2026-12-29: ""Owes" may only ever grow smaller: a step that ends a debt takes its line out in the same commit, and the shares go down to what is measured
 * after each step, never up"). A debt that is new or larger is red here, and so is one that is smaller or gone until it is so here too. A line here goes out, a number here goes down, and neither the other way: whoever wants that
 * has a fault to mend and no debt to write. Numbers: so many in a zone at the most, and no larger a share where they are more than a few.
 */
import { expect, it } from 'vitest'
import type { Kind, NightForm } from './kinds.ts'
import { CONVERSION } from './table.ts'

const DEBTS: Readonly<Record<string, string>> = {
  'garden.*, its height: anew': 'the one ground',
  'coaster, its posts: anew': 'what is left out',
  'crag: missing': 'what is left out, 4 and 0.2',
  'net: missing': 'what is left out',
  'lamp: missing': 'the staff ways, 3 and 0.25',
  'beside: missing': 'the staff ways, 13 and 0.1',
  'tree: missing': 'the staff ways, 17 and 0.3',
  'tree: moved': 'the one ground, 3 and 0.1',
  'tree beside a walk: missing': 'the staff ways, 17 and 0.3',
  'tree beside a walk: moved': 'the one ground, 3 and 0.1',
  'tree by a staff way: missing': 'the staff ways',
  'tree on a range or under a ride: missing': 'what is left out',
  'walk: anew': 'the staff ways',
  'walk, its height: anew': 'the one ground',
  'walk, its flowers: missing': 'the flowers',
  'staff: anew': 'the staff ways',
  'keepersDoor: missing': 'the staff ways',
  'keepersDoor: moved': 'the staff ways',
  'pen, its fence: anew': 'the pens',
  'pen, its inside: anew': 'the pens',
  'pen, its gate: missing': 'the pens',
  'pen, its fence drawn down: anew': 'the pens',
  'pen, its board: anew': 'the pens',
  'pen, its platform: anew': 'the pens',
  'pen, its platform: missing': 'the pens',
  'emptyPen: missing': 'what is left out',
  'station: moved': 'the houses',
  'control: moved': 'the houses',
  'control: missing': 'the houses',
  'shelter: moved': 'the houses',
  'shelter: missing': 'the houses',
  'range, its fence: missing': 'what is left out',
  'range, its gate: missing': 'what is left out',
  'range, its platform: missing': 'what is left out',
  'crate: missing': 'what is left out',
  'river: anew': 'the one ground',
  'river: missing': 'the one ground, 7 and 0.35',
  'ridge: anew': 'the one ground',
}

/** Kinds that owe by what one of them is. */
const EACH: Readonly<Partial<Record<Kind, readonly object[]>>> = { tree: [{}, { built: 'beside a walk' }, { built: 'on a walk' }, { built: 'by a staff way' }, { built: 'on a range or under a ride' }] }

it('is this and no more', () => {
  const owed: Record<string, string> = {}
  for (const [kind, form] of Object.entries(CONVERSION)) for (const is of EACH[kind as Kind] ?? [{ key: '', what: '', walls: 'solid' }]) {
    const { owes } = (form as (is: object) => NightForm)(is), built = (is as { built?: string }).built
    expect(new Set(owes.map((o) => `${o.how} ${o.part}`)).size, `${kind} owes one thing twice`).toBe(owes.length)
    for (const o of owes) owed[`${kind.startsWith('garden.') ? 'garden.*' : kind}${built === undefined ? '' : ` ${built}`}${o.part === undefined ? '' : `, its ${o.part}`}: ${o.how}`] = `${o.step}${o.most === undefined ? '' : `, ${o.most[0]} and ${o.most[1]}`}`
  }
  expect(owed).toEqual(DEBTS)
})

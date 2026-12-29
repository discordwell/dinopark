/** 36 of the strangers' pictures, 2026-12-29: a hotel was refused for the trees under it, nine squares of them, and one square was red: "trees? there is a lake". */
import { expect, it } from 'vitest'
import { LENT_M } from './site.ts'
import { areaAct, landIsle } from './acts.ts'
import { blockedUnder, partSide } from './fits.ts'
import { cellOf, squareCells } from '../frontback/park.ts'
import type { Isle } from './state.ts'

it('names every square under what is held that is in its way, the one the rules name among them', () => {
  const isle = landIsle(3, { cashM: LENT_M, crates: [] }), corner = cellOf(14, 9), part = { resort: true } as const, under = squareCells(corner, partSide(part))!
  const on = (wood: readonly number[]): Isle => ({ ...isle, cashM: LENT_M, areas: isle.areas.map((a) => ({ ...a, site: { ...a.site, terrain: a.site.terrain.map((_, c) => (wood.includes(c) ? 'forest' as const : 'open' as const)) } })) })
  for (const wood of [under, under.slice(0, 2), [under.at(-1)!]]) {
    const now = on(wood), out = areaAct(now, { do: 'resort', area: 'landing', corner, turn: 'south' })
    expect(blockedUnder(now.areas[0]!, part, corner)).toEqual(wood)
    expect(out.ok).toBe(false)
    if (!out.ok) expect(out.refusal).toMatchObject({ code: 'wood', cell: expect.toSatisfy((c: number) => wood.includes(c)) })
  }
  expect(blockedUnder(on([]).areas[0]!, part, corner)).toEqual([])
})

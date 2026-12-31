/** 36 of the strangers' pictures, 2026-12-29: a hotel was refused for the trees under it, nine squares of them, and one square was red: "trees? there is a lake". */
import { expect, it } from 'vitest'
import { LENT_M } from './site.ts'
import { areaAct, landIsle } from './acts.ts'
import { blockedUnder, fitCorners, partSide } from './fits.ts'
import { N, TURNS, W, cellOf, squareCells } from '../frontback/park.ts'
import { areaOf, type Isle } from './state.ts'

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

// Found by hand on the page (tools/areas/hands.ts, 2026-12-31): Daisy had one other place in a full zone, and the hand refused it all four ways round, for the walk round the pen she stood in was in the way of it.
it('a pen that is moved finds dark no place that the rules take, its own old walk and tunnel among them', () => {
  const isle: Isle = { ...landIsle(4, { cashM: 1e4, crates: [] }), cashM: 1e4 }, { id } = isle.areas[0]!, is = (on: Isle) => areaOf(on, id)!
  const stands = Array.from({ length: N }, (_, corner) => areaAct(isle, { do: 'site', area: id, action: { type: 'pen', species: 'triceratops', corner, turn: 'south', fence: 'wire', way: 'tunnel', round: true } })).find((o) => o.ok && (is(o.isle).site.walks?.length ?? 0) > 6)
  if (!stands?.ok) throw new Error('no ground for a pen with a walk round it')
  const area = is(stands.isle), pen = area.site.pens.at(-1)!, lit = new Map(TURNS.map((turn) => [turn, new Set(fitCorners(area, { pen: 'triceratops' }, turn, pen.id))]))
  let near = 0
  for (let corner = 0; corner < N; corner++) for (const turn of TURNS) {
    if (corner === pen.corner || !areaAct(stands.isle, { do: 'site', area: id, action: { type: 'move', id: pen.id, corner, turn } }).ok) continue
    expect(lit.get(turn)!.has(corner), `${corner % W},${Math.floor(corner / W)} ${turn}`).toBe(true)
    if (Math.max(Math.abs((corner % W) - (pen.corner % W)), Math.abs(Math.floor(corner / W) - Math.floor(pen.corner / W))) <= 4) near++
  }
  expect(near).toBeGreaterThan(0)
}, 60_000)

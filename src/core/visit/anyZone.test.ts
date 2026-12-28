/** A night can be laid on any zone he may click (R444), calm and with the hunters out: two kinds of zone on which it threw, 2026-12-28. */
import { expect, it } from 'vitest'
import { areaAct, landIsle, tryAct, type AreaAct } from '../areas/acts.ts'
import type { Isle } from '../areas/state.ts'
import { squareAt } from '../data/squares.ts'
import { KIND, TURNS, cellOf } from '../frontback/park.ts'
import { layVisit } from './lay.ts'

const done = (isle: Isle, act: AreaAct): Isle => { const out = areaAct({ ...isle, cashM: 900 }, act); if (!out.ok) throw new Error(`${act.do} refused: ${JSON.stringify(out.refusal)}`); return out.isle }
/** So many pens of a kind in the last zone he bought, wherever there is room. */
function withPens(isle: Isle, species: 'gallimimus' | 'velociraptor', n: number): Isle {
  const area = isle.areas.at(-1)!.id
  for (let y = 0; y < 18 && n > 0; y++) for (let x = 0; x < 28 && n > 0; x++) for (const turn of TURNS) {
    const out = tryAct({ ...isle, cashM: 900 }, { do: 'site', area, action: { type: 'pen', species, corner: cellOf(x, y), turn, fence: 'wire' } })
    if (out.ok) { isle = out.isle; n--; break }
  }
  expect(n, `pens of ${species} not placed`).toBe(0)
  return isle
}

// Six of 48 scripted safaris: a pair may come in from the range and feed in a pen, two pens each reckoned on the one there was.
it('is laid over a safari with pens and one pair on its range', () => {
  const landed = { ...landIsle(1, { cashM: 900, crates: [] }), cashM: 900 }, sites = [0, 1, 2, 3, 4].flatMap((x) => [0, 1, 2, 3, 4, 5].map((y) => [squareAt(x, y), squareAt(x + 1, y), squareAt(x, y + 1), squareAt(x + 1, y + 1)]))
  let isle = done(landed, { do: 'zone', use: 'safari', squares: sites.find((squares) => tryAct(landed, { do: 'zone', use: 'safari', squares }).ok)! })
  const area = isle.areas.at(-1)!.id
  isle = done(isle, { do: 'range', area, range: null, from: cellOf(4, 7), to: cellOf(17, 12) })
  const range = isle.areas.at(-1)!.ranges[0]!.id
  for (const kind of ['gallimimus', 'velociraptor'] as const) isle = done(isle, { do: 'lot', area, range, kind })
  isle = withPens(isle, 'gallimimus', 4)
  for (const seed of [1, 2, 3]) for (const kind of ['calm', 'hunted'] as const) expect(() => layVisit({ ...isle, seed }, area, kind), `seed ${seed}, ${kind}`).not.toThrow()
}, 240_000)

it('is laid over a resort of one square with no free square left beside its ways', () => {
  let isle = withPens(done(landIsle(3, { cashM: 900, crates: [] }), { do: 'zone', use: 'resort', squares: [squareAt(6, 0)] }), 'gallimimus', 1)
  const resort = isle.areas.at(-1)!
  isle = { ...isle, areas: [...isle.areas.slice(0, -1), { ...resort, site: { ...resort.site, kind: resort.site.kind.map((k) => (k === KIND.free ? KIND.building : k)) } }] }
  for (const kind of ['calm', 'hunted'] as const) expect(() => layVisit(isle, resort.id, kind), kind).not.toThrow()
}, 60_000)

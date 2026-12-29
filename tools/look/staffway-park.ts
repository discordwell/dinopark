/**
 * A zoo with two pens of one kind side by side, for tools/look/staffway.ts and staffway-page.ts: round the one a guests' walk goes all the way, for its keepers come from
 * below; the other has the ordinary back area, a road and a gate on the ground. Laid by the rules' own acts but for the walk round it, which they have no act for.
 */
import type { SpeciesId } from '../../src/contract/park.ts'
import { act, type Action } from '../../src/core/frontback/actions.ts'
import { KIND, cellOf, isPath, newFbPark, penEnds, sideOf, xOf, yOf, type FbPark } from '../../src/core/frontback/park.ts'

export interface TwoPens { readonly park: FbPark; /** Served from below, a walk all round it. */ readonly round: number; /** With its back area on the ground. */ readonly plain: number; /** The middle of both, in squares. */ readonly at: { readonly x: number; readonly y: number } }

export function twoPens(species: SpeciesId = 'triceratops'): TwoPens {
  const bare = newFbPark(7)
  let park: FbPark = { ...bare, round: 5, cashM: 900, terrain: bare.terrain.map(() => 'open' as const) }
  const does = (a: Action): void => { const out = act(park, a); if (!out.ok) throw new Error(`${JSON.stringify(a)}: ${JSON.stringify(out.refusal)}`); park = out.park }
  // The yards first, so that each pen is fed from its own. Both backs to the south, where the day looks from.
  for (const corner of [cellOf(6, 13), cellOf(12, 13)]) does({ type: 'building', kind: 'yard', corner, turn: 'north' })
  does({ type: 'pen', species, corner: cellOf(5, 5), turn: 'north', fence: 'wire' })
  does({ type: 'pen', species, corner: cellOf(11, 5), turn: 'north', fence: 'wire' })
  const [round, plain] = park.pens.slice(-2).map((p) => p.id) as [number, number]
  // The walk round the first: whatever is free becomes one, and where the keepers' way lies it goes over.
  const kind = Uint8Array.from(park.kind), pathParent = Int16Array.from(park.pathParent), pen = park.pens.find((p) => p.id === round)!, x0 = xOf(pen.corner) - 1, y0 = yOf(pen.corner) - 1, s = sideOf(pen) + 1
  const ring: number[] = []
  for (let i = 0; i < s; i++) ring.push(cellOf(x0 + i, y0))
  for (let i = 0; i < s; i++) ring.push(cellOf(x0 + s, y0 + i))
  for (let i = 0; i < s; i++) ring.push(cellOf(x0 + s - i, y0 + s))
  for (let i = 0; i < s; i++) ring.push(cellOf(x0, y0 + s - i))
  const from = ring.indexOf(penEnds(pen).front)
  ring.forEach((_, i) => {
    const c = ring[(from + i) % ring.length]!, before = ring[(from + i - 1 + ring.length) % ring.length]!
    if (isPath(kind[c]!)) return
    if (kind[c] !== KIND.free && kind[c] !== KIND.lane) throw new Error(`the walk round pen ${round} meets something at ${xOf(c)}, ${yOf(c)}`)
    kind[c] = kind[c] === KIND.lane ? KIND.under : KIND.path
    pathParent[c] = before
  })
  return { park: { ...park, kind, pathParent }, round, plain, at: { x: 10, y: 9 } }
}

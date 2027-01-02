/** What he makes for the journey in the closing year is there on the island (day-1, 2026-12-23: months 3 and 4 with $65M "and nothing he wanted that would not stay behind"). */
import { expect, it } from 'vitest'
import { COASTER } from '../data/coaster.ts'
import { act, type Action } from '../frontback/actions.ts'
import { newIn, stood, isShipped, shipM } from '../frontback/coasterAct.ts'
import { packingOf } from '../frontback/packing.ts'
import type { FbPark } from '../frontback/park.ts'
import { cornerSpot, spotAt, sxOf, syOf } from '../frontback/pieces.ts'
import { playRunning } from '../running/play.ts'
import { areaAct, landIsle } from './acts.ts'
import { placeFor } from './places.ts'
import { LENT_M } from './site.ts'
import { areaOf } from './state.ts'
import { zooLeft } from './zoo.ts'

const does = (park: FbPark, action: Action): FbPark => { const out = act({ ...park, cashM: 500 }, action); if (!out.ok) throw new Error(JSON.stringify([action, out.refusal])); return out.park }
const zoo = playRunning(5, 'careful', { coasters: 'good', days: 12, leaves: true }).run.park

it('takes along the paint on a crate, what stood in its pen, and one bought straight into a crate', () => {
  const pen = zoo.pens[0]!, corner = cornerSpot(pen.corner)
  const spot = [2, 3, 4, 5, 6, 7].flatMap((y) => [2, 3, 4, 5, 6, 7].map((x) => spotAt(sxOf(corner) + x, syOf(corner) + y))).find((s) => act({ ...zoo, cashM: 500 }, { type: 'decor', take: [], put: [{ kind: 'post', spot: s, turn: 'south', look: 1, ink: 0 }] }).ok)!
  let park = does(zoo, { type: 'decor', take: [], put: [{ kind: 'post', spot, turn: 'south', look: 1, ink: 0 }] })
  park = does({ ...park, sale: { species: 'diplodocus', priceM: 8 } }, { type: 'ahead' })
  park = does(does(park, { type: 'wood', id: pen.id, wood: 3 }), { type: 'wood', id: park.ahead![0]!.key, ahead: true, wood: 2 })
  const isle = { ...landIsle(4, zooLeft(park, 50)), cashM: LENT_M }, crate = isle.crates.find((c) => c.name === pen.name)!
  expect(crate).toMatchObject({ wood: 3, own: expect.arrayContaining([expect.objectContaining({ kind: 'post', look: 1, dx: sxOf(spot) - sxOf(corner), dy: syOf(spot) - syOf(corner) })]) })
  expect(isle.crates.find((c) => c.name === park.ahead![0]!.name)).toMatchObject({ species: 'diplodocus', wood: 2, zoo: true })
  expect(isle.crates).toHaveLength(park.pens.length + 1)
  const { best } = placeFor(isle, 'landing', { part: { pen: crate.species, genes: crate.genes }, ignore: -1, act: (area, at, turn) => ({ do: 'uncrate', area, crate: crate.key, corner: at, turn }) })
  const out = areaAct(isle, { do: 'uncrate', area: 'landing', crate: crate.key, corner: best!.corner, turn: best!.turn })
  if (!out.ok) throw new Error('not placed')
  const { site } = areaOf(out.isle, 'landing')!
  expect(site.decor?.some((d) => d.kind === 'post' && d.look === 1 && d.spot === spotAt(sxOf(cornerSpot(best!.corner)) + sxOf(spot) - sxOf(corner), syOf(cornerSpot(best!.corner)) + syOf(spot) - syOf(corner)))).toBe(true)
}, 120_000)

it('sends a coaster along for a quarter of it, once, and it is then built for its ways alone', () => {
  const c = zoo.coasters!.find((x) => x.open !== undefined)!, sent = does(zoo, { type: 'coaster', do: 'ship', id: c.id })
  expect(500 - sent.cashM).toBeCloseTo(shipM(c), 6)
  expect(shipM(c)).toBeCloseTo(c.costM * COASTER.shipShare, 1)
  expect(isShipped(sent, c)).toBe(true)
  expect(act({ ...sent, cashM: 500 }, { type: 'coaster', do: 'ship', id: c.id }).ok).toBe(false)
  expect(packingOf(sent)).toMatchObject({ shipped: [c.name] })
  expect(packingOf(sent).drawings).not.toContain(c.name)
  // Where it stood, with nothing of it there: from paper alone it costs half, sent along only the way to its door.
  const bare: FbPark = { ...does(zoo, { type: 'sell', id: c.id }), drawings: sent.drawings! }, paper = bare.drawings!.find((d) => d.shipped)!
  const lay = (park: FbPark) => act({ ...park, cashM: 500 }, { type: 'coaster', do: 'lay', id: null, station: c.station, track: c.track, paper: paper.id })
  const half = lay({ ...bare, drawings: [{ ...paper, shipped: undefined } as unknown as typeof paper] }), whole = lay(bare)
  if (!half.ok || !whole.ok) throw new Error('not laid')
  // day-4, 2026-12-26 (D139): "stands again for nothing", and it had paid for all of its chain once more.
  const door = stood(bare, c.station)
  if ('code' in door) throw new Error('no door')
  expect(whole.priceM).toBeCloseTo(door.pathM, 6)
  expect(newIn(c.station, c.track, paper)).toBeNull()
  expect(half.priceM).toBeLessThan(c.costM)
  expect(whole.park.drawings!.some((d) => d.shipped)).toBe(false)
}, 120_000)

// Seen on a last card, 2026-12-24: sixteen animals went along, and three of them were called SENTRY.
it('gives nobody the name of one who waits in a crate, nor one in a crate the name of anybody', () => {
  let park = zoo
  for (let i = 0; i < 3; i++) park = does({ ...park, sale: { species: 'gallimimus', priceM: 3 } }, { type: 'ahead' })
  // The oldest go, and others move in: the list of names has gone round to theirs.
  for (let i = 0; i < 4; i++) {
    const p = park.pens[0]!
    park = does(does(park, { type: 'sell', id: p.id }), { type: 'pen', species: p.species, corner: p.corner, turn: p.turn, fence: p.fence })
    if (i % 2) park = does({ ...park, sale: { species: 'gallimimus', priceM: 3 } }, { type: 'ahead' })
  }
  const names = [...park.pens, ...park.ahead!].map((a) => a.name)
  expect(names).toHaveLength(zoo.pens.length + 5)
  expect(new Set(names).size).toBe(names.length)
}, 120_000)

// 2027-01-02: packed for $8.9M and then sold for $17.8M it came along all the same, to be set down for nothing, and stood in no list of what does.
it('a coaster that is packed and then sold does not come along, and what its packing cost comes back', () => {
  // Each of them from the same purse.
  const c = zoo.coasters!.find((x) => x.open !== undefined)!, sent = does(zoo, { type: 'coaster', do: 'ship', id: c.id }), sold = does(sent, { type: 'sell', id: c.id }), plain = does(zoo, { type: 'sell', id: c.id })
  expect(sent.drawings!.some((d) => d.shipped)).toBe(true)
  expect(sold.drawings!.some((d) => d.shipped)).toBe(false)
  expect(sold.cashM - plain.cashM).toBeCloseTo(shipM(c), 2)
})

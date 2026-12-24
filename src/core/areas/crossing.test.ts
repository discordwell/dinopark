/** What he makes for the journey in the closing year is there on the island (day-1, 2026-12-23: months 3 and 4 with $65M "and nothing he wanted that would not stay behind"). */
import { expect, it } from 'vitest'
import { COASTER } from '../data/coaster.ts'
import { act, type Action } from '../frontback/actions.ts'
import { isShipped, shipM } from '../frontback/coasterAct.ts'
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
  const bare: FbPark = does(sent, { type: 'sell', id: c.id }), paper = bare.drawings!.find((d) => d.shipped)!
  const lay = (park: FbPark) => act({ ...park, cashM: 500 }, { type: 'coaster', do: 'lay', id: null, station: c.station, track: c.track, paper: paper.id })
  const half = lay({ ...bare, drawings: [{ ...paper, shipped: undefined } as unknown as typeof paper] }), whole = lay(bare)
  if (!half.ok || !whole.ok) throw new Error('not laid')
  expect(whole.priceM).toBeLessThan(half.priceM * 0.35)
  expect(whole.park.drawings!.some((d) => d.shipped)).toBe(false)
}, 120_000)

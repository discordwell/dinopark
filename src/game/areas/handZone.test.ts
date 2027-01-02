/** Which of his zones the pointer means for what is in his hand (far-faults 696: he was sent to move the map to land that lay before his eyes). */
import { describe, expect, it } from 'vitest'
import { areaAct, tryAct, type AreaAct } from '../../core/areas/acts.ts'
import { readIsle } from '../../core/areas/reading.ts'
import { areaName, areaOf, areaUnder, withArea, type Isle } from '../../core/areas/state.ts'
import { lastStep, takenBack } from '../../core/areas/undo.ts'
import { areaSpec, SQUARE_M, type HeartId } from '../../core/data/areas.ts'
import { SCENERY } from '../../core/data/scenery.ts'
import { colOf, rowOf } from '../../core/data/squares.ts'
import { N, TURNS, cellOf } from '../../core/frontback/park.ts'
import { SH, SW } from '../../core/frontback/pieces.ts'
import { AT, LAND, ZONES } from '../../core/testing/zonesThere.ts'
import type { Tool } from './areasUi.ts'
import { heldOver, type Box, type HeldOver, type Spot } from '../../core/view/heldOver.ts'
import { isleWith } from '../../core/testing/isleWith.ts'
import { handZone, keptIn, noneThere, pricedIn, zoneRested } from './handZone.ts'
import { createLeastSeek } from './leastSeek.ts'

const middle = (q: number): { readonly x: number; readonly z: number } => ({ x: (colOf(q) + 0.5) * SQUARE_M, z: (rowOf(q) + 0.5) * SQUARE_M })
const rich: Isle = { ...LAND, cashM: 900 }

describe('the zone he points at', () => {
  it('is the one whose square it is, for every square he has and whichever zone he comes from', () => {
    for (const { id, squares } of ZONES) for (const q of squares) for (const was of ZONES) expect(handZone(LAND, middle(q), was.id, null)).toEqual({ on: id, out: false })
  })
  it('changes at the line itself, and nowhere before it', () => {
    let lines = 0
    for (const { id, squares } of ZONES) for (const q of squares) {
      const next = ZONES.find((z) => z.id !== id && z.squares.some((o) => rowOf(o) === rowOf(q) && colOf(o) === colOf(q) + 1))
      if (!next) continue
      lines++
      const x = (colOf(q) + 1) * SQUARE_M, { z } = middle(q)
      expect([handZone(LAND, { x: x - 0.1, z }, next.id, null).on, handZone(LAND, { x, z }, id, null).on]).toEqual([id, next.id])
    }
    expect(lines).toBeGreaterThan(0)
  })
  it('is the last one over ground that is nobody’s, and with no pointer: a finger that is lifted', () => {
    const his = new Set(ZONES.flatMap((z) => z.squares)), wild = Array.from({ length: 96 }, (_, q) => q).find((q) => !his.has(q))!
    for (const at of [middle(wild), { x: -50, z: 40 }, null]) expect(handZone(LAND, at, AT.safari, null)).toEqual({ on: AT.safari, out: false })
  })
  it('is its own for what stays, which is out over any other of his and over no wild land', () => {
    const [a, b] = ZONES, his = new Set(ZONES.flatMap((z) => z.squares)), wild = Array.from({ length: 96 }, (_, q) => q).find((q) => !his.has(q))!
    expect(handZone(LAND, middle(b!.squares[0]!), a!.id, a!.id)).toEqual({ on: a!.id, out: true })
    expect(handZone(LAND, middle(a!.squares[0]!), a!.id, a!.id)).toEqual({ on: a!.id, out: false })
    expect(handZone(LAND, middle(wild), a!.id, a!.id)).toEqual({ on: a!.id, out: false })
  })
})

// "Build here $22.2M" for a hotel in the safari was pressed, and the security station of the zone beside it was moved for $2.8M: the pointer had gone over that one on its way from the tile to the button (a newcomer, 2027-01-02).
describe('the zone of what he holds, on the way to its card', () => {
  const beside = (isle: Isle): readonly [HeartId, HeartId, number, number][] => isle.areas.flatMap((a) => (a.site.squares ?? []).flatMap((q) => isle.areas.flatMap((b) => { const s = areaSpec(a.id), x = s.x + ((q % 3) + 0.5) * SQUARE_M, z = s.z + (Math.floor(q / 3) + 0.5) * SQUARE_M; return b.id !== a.id && areaUnder(isle, { x: x - SQUARE_M, z })?.id === b.id ? [[a.id, b.id, x, z] as [HeartId, HeartId, number, number]] : [] })))
  const isle = isleWith((i) => beside(i).length > 0, 14, 5), [[own, next, x, z]] = beside(isle) as [[HeartId, HeartId, number, number]]
  /** The page with the land drawn four dots to a metre of it and his own square in its middle: the card lies to the left, behind the zone next door. */
  const MIDDLE: Spot = { x: 900, y: 360 }, ground = (p: Spot): { x: number; z: number } => ({ x: x + (p.x - MIDDLE.x) / 2, z: z + (p.y - MIDDLE.y) / 2 }), CARD: Box = { left: 8, top: 300, right: 234, bottom: 420 }, onCard = (p: Spot): boolean => p.x <= CARD.right && p.y >= CARD.top && p.y <= CARD.bottom
  /** The pointer along a way, a picture at each place: the zone it is for after each, by the rule of the page and by the one it had. */
  const along = (way: readonly Spot[]): { readonly now: HeartId[]; readonly old: HeartId[]; /** What its card is written for. */ readonly cards: HeartId[] } => {
    let held: HeldOver | null = null, restsOn = own, on = own, written = own, was = own
    const now: HeartId[] = [], old: HeartId[] = [], cards: HeartId[] = []
    way.forEach((p, i) => {
      const at = onCard(p) ? null : ground(p)
      held = heldOver(held, 'a hotel', p, at !== null, [CARD], i / 60)
      const rested = zoneRested(restsOn, on, at && areaUnder(isle, at)?.id, held, false, written)
      restsOn = rested.restsOn
      on = handZone(isle, rested.crosses ? null : at, at === null ? restsOn : on, null).on
      if (!held!.going) written = on
      cards.push(written)
      was = handZone(isle, at, was, null).on
      now.push(on); old.push(was)
    })
    return { now, old, cards }
  }
  const rest = (p: Spot, n: number): Spot[] => Array.from({ length: n }, () => p), line = (a: Spot, b: Spot, bend: number, n = 45): Spot[] => Array.from({ length: n }, (_, i) => { const u = (i + 1) / n, s = bend * 4 * u * (1 - u) * (b.x - a.x); return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u + s } })
  it('stays for its card the one he held it over, straight or bent and with a rest over the zone next door, and on the card it is for that one', () => {
    let crossed = 0
    for (const bend of [-0.08, 0, 0.08]) for (const to of [{ x: 40, y: 320 }, { x: 120, y: 360 }, { x: 220, y: 410 }]) {
      const way = line(MIDDLE, to, bend), { now, old, cards } = along([...rest(MIDDLE, 30), ...way.slice(0, 22), ...rest(way[21]!, 25), ...way.slice(22)])
      expect([new Set(cards), now.at(-1)], `bend ${bend} to ${to.x},${to.y}`).toEqual([new Set([own]), own])
      // Where he rested it was for the zone under it.
      expect(now[74]).toBe(areaUnder(isle, ground(way[21]!))?.id)
      if (old.includes(next)) crossed++
    }
    expect(crossed).toBe(9)
  })
  it('becomes that one where the pointer comes to rest on its ground', () => {
    const there = { x: MIDDLE.x - SQUARE_M * 2, y: MIDDLE.y - 20 }, up = { x: MIDDLE.x - 60, y: 120 }
    expect(along([...rest(MIDDLE, 30), ...line(MIDDLE, up, 0), ...line(up, there, 0), ...rest(there, 60)]).now.at(-1)).toBe(next)
  })
})

// Seen on the page (island 5, 330): the safari's tray said "Keeper yard from $6.9M" while the hand asked $6.1M over the breeding zone beside it.
it('has the tile of what he holds say the least of the zone he points at, and every other tile that of the zone in view', () => {
  const YARD: Tool = { kind: 'building', what: 'yard' }, STATION: Tool = { kind: 'building', what: 'station' }, least = createLeastSeek()
  const says = (t: Tool, on: HeartId): number => { least.of(rich, on, t); for (let i = 0; i < 400; i++) least.step(); return least.of(rich, on, t)! }
  const asks = (on: HeartId): number => Math.min(...TURNS.flatMap((turn) => Array.from({ length: N }, (_, corner) => tryAct(rich, { do: 'site', area: on, action: { type: 'building', kind: 'yard', corner, turn } })).flatMap((o) => (o.ok ? [o.priceM] : []))))
  const all = ZONES.map(({ id }) => ({ id, m: says(YARD, id) })).sort((a, b) => b.m - a.m), tray = all[0]!, on = all.at(-1)!
  expect(tray.m, 'two zones where a yard costs differently at the least').toBeGreaterThan(on.m + 0.05)
  expect(says(YARD, pricedIn(YARD, YARD, tray.id, on.id))).toBeLessThanOrEqual(asks(on.id) + 1e-6)
  expect(pricedIn(STATION, YARD, tray.id, on.id)).toBe(tray.id)
  expect(pricedIn(YARD, null, tray.id, tray.id)).toBe(tray.id)
})

const NEW: readonly Tool[] = [{ kind: 'crate', key: 1 }, { kind: 'pen', species: 'gallimimus' }, { kind: 'building', what: 'yard' }, { kind: 'building', what: 'station' }, { kind: 'resort' }, { kind: 'nursery' }, { kind: 'range', id: null, give: false }, { kind: 'loop' }, { kind: 'mast' }, { kind: 'lookout' }]
/** The first place in a zone that takes it. */
function first(isle: Isle, area: HeartId, make: (corner: number, turn: (typeof TURNS)[number]) => AreaAct): AreaAct {
  for (let y = 0; y < 18; y++) for (let x = 0; x < 28; x++) for (const turn of TURNS) if (areaAct(isle, make(cellOf(x, y), turn)).ok) return make(cellOf(x, y), turn)
  throw new Error(`no place in ${area}`)
}
const did = (isle: Isle, act: AreaAct): Isle => { const out = areaAct(isle, act); if (!out.ok) throw new Error(JSON.stringify(out.refusal)); return out.isle }

describe('what stays in its zone', () => {
  it('nothing that is new, till it is begun', () => {
    for (const t of NEW) { expect(keptIn(rich, t, AT.stables, AT.safari, false)).toBeNull(); expect(keptIn(rich, t, AT.stables, AT.safari, true)).toBe(AT.safari) }
  })
  it('a house that is moved, a field that is enlarged; and not an animal, which goes by road', () => {
    const pens = did(rich, first(rich, AT.stables, (corner, turn) => ({ do: 'site', area: AT.stables, action: { type: 'pen', species: 'gallimimus', corner, turn, fence: 'wire' } })))
    const both = did(pens, first(pens, AT.stables, (corner, turn) => ({ do: 'site', area: AT.stables, action: { type: 'building', kind: 'yard', corner, turn } }))), { site } = areaOf(both, AT.stables)!
    expect(keptIn(both, { kind: 'move', id: site.pens.at(-1)!.id, from: AT.stables }, AT.stables, AT.stables, false)).toBeNull()
    expect(keptIn(both, { kind: 'move', id: site.buildings.at(-1)!.id, from: AT.stables }, AT.stables, AT.stables, false)).toBe(AT.stables)
    for (const t of [{ kind: 'range', id: 4, give: false }, { kind: 'resort', moving: 3 }, { kind: 'nursery', moving: 3 }, { kind: 'lookout', moving: 3 }] as const) expect(keptIn(both, t, AT.aviary, AT.aviary, false)).toBe(AT.aviary)
  })
})

describe('a zone whose tray has none of the kind', () => {
  const read = readIsle(rich), there = (id: HeartId) => read.areas.find((a) => a.area.id === id)!
  it('says so in one sentence, and of what every tray has says nothing', () => {
    for (const { id } of ZONES) for (const t of NEW.filter((x) => !['loop', 'mast', 'lookout'].includes(x.kind))) expect(noneThere(rich, there(id), t)).toBeNull()
    for (const t of [{ kind: 'mast' }, { kind: 'lookout' }] as const) { expect(noneThere(rich, there(AT.aviary), t)).toBeNull(); expect(noneThere(rich, there(AT.stables), t)).toBe(`No net in ${areaName(rich, AT.stables).replace(/^The /, 'the ')}.`) }
    expect(noneThere(rich, there(AT.stables), { kind: 'loop' })).toBeNull()
    expect(noneThere(rich, there(AT.safari), { kind: 'loop' })).toMatch(/^No trail in .*\.$/)
  })
  // 2026-12-29: every tray holds the same in every zone, so what is in it can be set down in every zone, one without an animal too.
  it('has a garden and rides in every zone, one without an animal too', () => {
    for (const { id } of ZONES) {
      for (const t of ['hedge', 'ride'] as const) expect(noneThere(rich, there(id), t)).toBeNull()
      const put = (spot: number): AreaAct => ({ do: 'site', area: id, action: { type: 'decor', take: [], put: [{ kind: 'bench', spot, turn: 'south', look: 0, ink: 0 }] } })
      expect(Array.from({ length: SW * SH }, (_, s) => s).some((s) => areaAct(rich, put(s)).ok), id).toBe(true)
    }
  })
})

describe('a piece of the garden taken over the line', () => {
  /** The first spot of a zone that takes such a piece. */
  const spot = (isle: Isle, area: HeartId): number => {
    for (let s = 0; s < SW * SH; s++) if (areaAct(isle, { do: 'site', area, action: { type: 'decor', take: [], put: [{ kind: 'bench', spot: s, turn: 'south', look: 0, ink: 0 }] } }).ok) return s
    throw new Error('no spot')
  }
  const pen = (isle: Isle, area: HeartId): Isle => did(isle, first(isle, area, (corner, turn) => ({ do: 'site', area, action: { type: 'pen', species: 'gallimimus', corner, turn, fence: 'wire' } })))
  const lived = pen(pen(rich, AT.stables), AT.safari), put = { kind: 'bench', spot: spot(lived, AT.stables), turn: 'south', look: 0, ink: 0 } as const
  const set = did(lived, { do: 'site', area: AT.stables, action: { type: 'decor', take: [], put: [put] } }), piece = areaOf(set, AT.stables)!.site.decor!.at(-1)!
  const over: AreaAct = { do: 'replant', area: AT.safari, from: AT.stables, piece: piece.id, put: { ...put, spot: spot(set, AT.safari) } }

  it('stands there and no longer here, for what it costs to move it where it stood', () => {
    const now = did(set, over)
    expect(areaOf(now, AT.stables)!.site.decor ?? []).toHaveLength(0)
    expect(areaOf(now, AT.safari)!.site.decor!.at(-1)).toMatchObject({ kind: 'bench', spot: over.do === 'replant' ? over.put.spot : -1 })
    expect(set.cashM - now.cashM).toBeCloseTo(0, 6)
    // Another month it brings back less than a new one costs, there as here.
    const later = { ...set, day: set.day + 1 }, near = spot(later, AT.stables), here = tryAct(later, { do: 'site', area: AT.stables, action: { type: 'decor', take: [piece.id], put: [{ ...put, spot: near }] } }), there = tryAct(later, over)
    expect(here.ok && there.ok && there.priceM).toBeCloseTo(here.ok ? here.priceM : NaN, 6)
    expect(here.ok && here.priceM).toBeGreaterThan(0)
    expect(here.ok && here.priceM).toBeLessThan(SCENERY.bench.priceM)
  })
  it('is had back whole with one press', () => {
    const done = [{ act: over, before: set }], i = lastStep(done)
    expect(i).toBe(0)
    const back = takenBack(done, i, set.day)!.isle
    expect(areaOf(back, AT.stables)!.site.decor!.map((p) => p.id)).toEqual([piece.id])
    expect(areaOf(back, AT.safari)!.site.decor ?? []).toHaveLength(0)
  })
  it('one that came with its animal stays by it', () => {
    const area = areaOf(set, AT.stables)!, came = withArea(set, { ...area, site: { ...area.site, decor: [{ ...piece, kind: 'statue', came: true }] } })
    expect(areaAct(came, over).ok).toBe(false)
  })
})

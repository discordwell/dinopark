/**
 * How restless an animal is goes with it (the coordinating session, 2026-12-29): a move to another zone, and its crate, had set it back to nothing, and $1M with a new pen did for a strong fence.
 */
import { expect, it } from 'vitest'
import { MONTH_TICKS } from '../data/breaks.ts'
import { BUILDING_SIDE, DAY } from '../data/frontBack.ts'
import type { HeartId } from '../data/areas.ts'
import { TURNS, buildingsOf, cellOf, sideOf, squareGap } from '../frontback/park.ts'
import { STEP_TICKS } from '../running/unrest.ts'
import { areaAct, type AreaAct } from './acts.ts'
import { comingOn, unrestIn } from './escapes.ts'
import { playIsle } from './play.ts'
import { actOn, startIsle, tickIsle, type IsleRun } from './run.ts'
import { landingZoo } from './zoo.ts'
import { areaOf, type Isle } from './state.ts'

const TICK = 5 * MONTH_TICKS + 40
/** An island after five months, rich, on which everybody is as restless as his number says: nobody fenced, and one that is owed. */
function restless(seed: number): Isle {
  const { isle } = playIsle(seed, landingZoo(seed), 'sensible', 5), pens = isle.areas.flatMap((a) => a.site.pens.map((p) => ({ area: a.id, pen: p.id })))
  return {
    ...isle, cashM: 1e6, crates: [], outs: 1, lastOver: 0, unrest: pens.map((p, i) => ({ ...p, at: 0.3 + (0.6 * i) / pens.length, since: TICK - 100 - i })),
    areas: isle.areas.map((a) => ({ ...a, site: { ...a.site, pens: a.site.pens.map((p) => ({ ...p, fence: 'wire' as const })) } })),
  }
}
const did = (isle: Isle, a: AreaAct, tick = TICK): Isle | null => { const out = areaAct(isle, a, tick); return out.ok ? out.isle : null }
/** The first ground of a zone that takes it. */
function somewhere(isle: Isle, act: (corner: number, turn: (typeof TURNS)[number]) => AreaAct, tick = TICK): Isle | null {
  for (let y = 0; y < 20; y += 1) for (let x = 0; x < 30; x += 1) for (const turn of TURNS) { const next = did(isle, act(cellOf(x, y), turn), tick); if (next) return next }
  return null
}
const newest = (isle: Isle, area: HeartId): number => Math.max(...areaOf(isle, area)!.site.pens.map((p) => p.id))
const ofIt = (isle: Isle, area: HeartId, pen: number) => isle.unrest!.find((u) => u.area === area && u.pen === pen)

it('is as restless after a move to another zone as before it, by the van and by its crate, and has been named as long', () => {
  let moved = 0
  for (const seed of [3, 5]) {
    const isle = restless(seed)
    for (const from of isle.areas) for (const pen of from.site.pens.slice(0, 2)) for (const to of isle.areas.filter((a) => a !== from).slice(0, 2)) {
      const was = ofIt(isle, from.id, pen.id)!
      const by = somewhere(isle, (corner, turn) => ({ do: 'rehouse', area: to.id, from: from.id, pen: pen.id, corner, turn }))
      if (!by) continue
      moved++
      expect(ofIt(by, to.id, newest(by, to.id))).toEqual({ ...was, area: to.id, pen: newest(by, to.id) })
      expect(ofIt(by, from.id, pen.id)).toBeUndefined()
      // A month in its crate, in which the Threat list does not name it.
      const key = isle.nextCrate, packed = did(isle, { do: 'crate', area: from.id, pen: pen.id })!, late = TICK + MONTH_TICKS
      const out = somewhere(packed, (corner, turn) => ({ do: 'uncrate', area: to.id, crate: key, corner, turn }), late)!
      expect(ofIt(out, to.id, newest(out, to.id))).toEqual({ area: to.id, pen: newest(out, to.id), at: was.at, since: was.since! + MONTH_TICKS })
    }
  }
  expect(moved).toBeGreaterThan(8)
}, 120_000)

it('stands in the Threat list as it did, where the new pen makes nothing better', () => {
  const lies = (i: Isle, area: HeartId, pen: number) => comingOn(i, TICK).find((g) => g.area === area && g.pen === pen)
  /** The command center close by makes it better: its people see it at the fence. The scripted players put one of island 7's there from 338 on. */
  const watched = (i: Isle, area: HeartId, pen: number): boolean => { const { site } = areaOf(i, area)!, p = site.pens.find((q) => q.id === pen)!; return buildingsOf(site, 'control').some((b) => squareGap(b.corner, BUILDING_SIDE, p.corner, sideOf(p)) <= DAY.controlWatchCells) }
  let same = 0
  for (const isle of [6, 7].map(restless)) for (const from of isle.areas) for (const pen of from.site.pens) for (const to of isle.areas.filter((a) => a !== from)) {
    const was = lies(isle, from.id, pen.id), by = was && somewhere(isle, (corner, turn) => ({ do: 'rehouse', area: to.id, from: from.id, pen: pen.id, corner, turn })), now = by && lies(by, to.id, newest(by, to.id))
    if (!was || !now || now.why !== was.why || watched(by, to.id, newest(by, to.id)) !== watched(isle, from.id, pen.id)) continue
    same++
    expect(now.months).toBeCloseTo(was.months, 6)
  }
  expect(same).toBeGreaterThan(0)
}, 240_000)

it('is owed him still as the first of the island where it was', () => {
  const isle: Isle = { ...restless(3), outs: 0 }, from = isle.areas.find((a) => a.site.pens.length > 1)!, [pen, other] = from.site.pens, owed: Isle = { ...isle, first: { area: from.id, pen: pen!.id } }
  for (const to of isle.areas.filter((a) => a !== from)) {
    const by = somewhere(owed, (corner, turn) => ({ do: 'rehouse', area: to.id, from: from.id, pen: pen!.id, corner, turn }))
    if (by) expect(by.first).toEqual({ area: to.id, pen: newest(by, to.id) })
  }
  // In its crate it is nobody's pen, and one that is not owed takes nothing along.
  expect(did(owed, { do: 'crate', area: from.id, pen: pen!.id })!.first).toEqual({ area: from.id, pen: -1 })
  expect(did(owed, { do: 'crate', area: from.id, pen: other!.id })!.first).toEqual(owed.first)
}, 60_000)

it('changes places in a pen with whoever was there: each keeps its own', () => {
  const isle = restless(5), at = isle.areas.flatMap((a) => a.site.pens.flatMap((p) => a.site.pens.filter((q) => q.id !== p.id && q.species === p.species).map((q) => ({ area: a.id, p, q }))))
  let n = 0
  for (const { area, p, q } of at.slice(0, 4)) {
    const packed = did(isle, { do: 'crate', area, pen: p.id })!, crate = packed.crates.at(-1)!, out = did(packed, { do: 'swap', area, pen: q.id, from: { kind: 'crate', key: crate.key } })
    if (!out) continue
    n++
    expect(unrestIn(out, area).get(q.id)).toBe(unrestIn(isle, area).get(p.id))
    expect(out.crates.at(-1)!.unrest?.at).toBe(unrestIn(isle, area).get(q.id))
  }
  expect(n).toBeGreaterThan(0)
}, 60_000)

it('is no calmer for being sold and taken back', () => {
  const r: IsleRun = startIsle(restless(3)), on = r.isle.areas.find((a) => a.site.pens.length)!, pen = on.site.pens[0]!, was = unrestIn(r.isle, on.id).get(pen.id)!
  expect(was).toBeGreaterThan(0)
  actOn(r, { do: 'site', area: on.id, action: { type: 'sell', id: pen.id, back: true } })
  for (let i = 0; i < 2 * STEP_TICKS; i++) tickIsle(r)
  expect(actOn(r, { do: 'site', area: on.id, action: { type: 'unsell' } })).toBeTruthy()
  expect(unrestIn(r.isle, on.id).get(pen.id)).toBeCloseTo(was, 1)
}, 60_000)

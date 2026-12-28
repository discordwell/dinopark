/**
 * A brake on a coaster's piece (D380). day-7, 2026-12-27, its own ride set up anew on the island: "the first two spots cut off its best loop and wrote 'Too fast' all over"; 25 tries, three beginnings. Now it is said by how
 * much, on the curve itself, and one press there holds the train to what the curve bears.
 */
import { expect, it } from 'vitest'
import { createRng } from '../rng.ts'
import { goodCoaster } from '../running/coasterBuilders.ts'
import { playRunning } from '../running/play.ts'
import { act } from './actions.ts'
import { brakedAll, brakedAt, roughIn, runOf } from './coaster.ts'
import { drawingOf, placed } from './coasterAct.ts'
import { readCoaster } from './coasterRead.ts'
import type { CoasterStation, FbPark, TrackNode } from './park.ts'

const park: FbPark = { ...playRunning(6, 'careful', { days: 8, leaves: true }).run.park, cashM: 1000 }
/** Tracks a scripted builder would lay, those that are too fast somewhere. */
const tracks = ((): readonly { readonly station: CoasterStation; readonly track: readonly TrackNode[] }[] => {
  const out: { station: CoasterStation; track: readonly TrackNode[] }[] = []
  for (let k = 0; k < 40 && out.length < 6; k++) {
    const a = goodCoaster(park, createRng(k), 200, 30)
    if (a?.type !== 'coaster' || a.do !== 'lay') continue
    // As high as it can be from its first hill on: it comes down faster than its curves bear.
    for (const more of [0, 1, 2, 3]) {
      const track = a.track.map((n, i) => (i > 0 && i < a.track.length - 1 && !n.glass ? { ...n, up: Math.min(11, n.up + (i < a.track.length / 3 ? more : 0)) } : n)), run = runOf({ station: a.station, track })
      if (run && roughIn(run).length) { out.push({ station: a.station, track }); break }
    }
  }
  return out
})()

it('there are tracks that are too fast, and it is known where and by how much', () => {
  expect(tracks.length).toBeGreaterThan(2)
  for (const t of tracks) {
    const run = runOf(t)!, rough = readCoaster(park, t)!.thrills.filter((x) => x.why === 'rough')
    expect(rough.map((x) => x.piece)).toEqual(roughIn(run).map((r) => r.piece))
    for (const r of roughIn(run)) {
      expect(r.over).toBeGreaterThan(0)
      const at = run.points.find((p) => p.s === r.at)!
      expect(at.piece).toBe(r.piece)
      // So much slower, and it bears it.
      expect(((at.v - r.over / 3.6) ** 2 * Math.abs(at.bend)) / 9.8).toBeCloseTo(1.75, 6)
    }
  }
})

it('one press holds the train there, from a little before it, and what lies before that is as it was', () => {
  for (const t of tracks) {
    const run = runOf(t)!, first = roughIn(run)[0]!, held = runOf({ ...t, track: brakedAt(t.track, first.piece, true) })!, from = run.points[run.pieces[first.piece]!.a]!.s
    expect(roughIn(held).some((r) => r.piece === first.piece)).toBe(false)
    // Slower it may need a chain where it had crept over a hill, and comes down from there faster than it did.
    const pulled = held.pieces.findIndex((q, k) => q.chain && !run.pieces[k]!.chain), till = pulled < 0 ? Infinity : held.points[held.pieces[pulled]!.a]!.s
    run.points.forEach((p, i) => { const q = held.points[i]!; if (p.s < from - 2) expect(q).toEqual(p); else if (p.piece >= 0 && p.s <= till) expect(q.v).toBeLessThanOrEqual(p.v + 1e-9) })
    expect(held.whole).toBe(run.whole)
    // Off again, it is the track it was.
    expect(runOf({ ...t, track: brakedAt(brakedAt(t.track, first.piece, true), first.piece, false) })).toEqual(run)
  }
})

it('one press more, and no curve of it is too fast; it costs nothing by itself, and goes on paper with the ride', () => {
  let laid = 0
  for (const t of tracks) {
    const track = brakedAll(t.station, t.track), run = runOf({ ...t, track })!
    expect(roughIn(run)).toEqual([])
    expect(track.filter((n) => n.brake).length).toBeLessThanOrEqual(t.track.length)
    expect(brakedAll(t.station, track)).toEqual(track)
    const built = act(park, { type: 'coaster', do: 'lay', id: null, station: t.station, track: t.track })
    if (!built.ok) continue
    laid++
    const c = built.park.coasters!.at(-1)!, chains = (r: typeof run): number => r.pieces.reduce((n, q) => n + (q.chain ? q.long : 0), 0), slowed = act(built.park, { type: 'coaster', do: 'lay', id: c.id, station: t.station, track })
    if (!slowed.ok) throw new Error(slowed.refusal.code)
    // A train that is slower may want a chain up the next hill, and that costs what a chain does.
    if (Math.abs(chains(run) - chains(runOf(t)!)) < 1e-9) expect(slowed.priceM).toBeCloseTo(0, 6)
    const now = slowed.park.coasters!.at(-1)!
    expect(placed(drawingOf(now, 1, 0), now.station)).toEqual(now.track)
  }
  expect(laid).toBeGreaterThan(0)
})

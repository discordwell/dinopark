/** Children at what he set for them (R439; day-6, 2026-12-27: "never thought of one child ... that is the first thing I will put up when it is day"). */
import { beforeAll, describe, expect, it } from 'vitest'
import { INK_COMES, PLAY, isPlay, type PlayKind, type SceneryKind } from '../data/scenery.ts'
import { act } from '../frontback/actions.ts'
import { KIND, N, isPath, type FbPark } from '../frontback/park.ts'
import { SH, SW, cellOfSpot, refusedAt } from '../frontback/pieces.ts'
import { DAY_TICKS } from './clock.ts'
import { playRunning } from './play.ts'
import { childrenOf, playFor, playsBy, playedFrom } from './playground.ts'
import type { Party, Run } from './state.ts'
import { tickRun } from './step.ts'

/** The zoo with one of these where most people came by yesterday, on a square with no walk on it; the piece's number. */
function lay(run: Run, kind: SceneryKind): number {
  const { shed } = run.park, park = { ...run.park, cashM: 50, shed: undefined } as unknown as FbPark
  let best: { park: FbPark; id: number; by: number } | null = null
  for (let spot = 0; spot < SW * SH; spot += 3) {
    if (park.kind[cellOfSpot(spot)] !== KIND.free || refusedAt(park, { kind, spot, turn: 'south' })) continue
    const out = act(park, { type: 'decor', take: [], put: [{ kind, spot, turn: 'south', look: 0, ink: INK_COMES[kind] ?? 0 }] })
    if (!out.ok) continue
    const { id } = out.park.decor!.at(-1)!, by = playedFrom(out.park, id).reduce((n, c) => Math.max(n, busy[c]!), 0)
    if (by > (best?.by ?? 0)) best = { park: out.park, id, by }
  }
  run.park = { ...best!.park, ...(shed ? { shed } : {}), cashM: run.park.cashM }
  return best!.id
}
const zoo = (): Run => structuredClone(built)
let built: Run, busy: Uint16Array
beforeAll(() => {
  let went = new Uint16Array(N)
  built = playRunning(5, 'optimiser', { days: 6, endsAt: null, onTick(run) { if (run.tick % DAY_TICKS === 900) went = run.passed.slice() } }).run
  busy = went
}, 60_000)

/** A day of it, each family as it stops there and as it goes on. */
function day(run: Run, id: number, each: (run: Run) => void = () => {}): { readonly came: readonly { readonly p: Party; readonly at: number; readonly until: number }[] } {
  const came: { p: Party; at: number; until: number }[] = [], known = new Set<number>()
  for (let t = 0; t < DAY_TICKS; t++) {
    tickRun(run)
    for (const p of run.parties) if (p.play && p.seat === id && !known.has(p.id)) { known.add(p.id); came.push({ p, at: run.tick, until: p.until }) }
    each(run)
  }
  return { came }
}

describe('what children play on', () => {
  it('stops whoever comes by with a child, an hour and no less, and nobody else', () => {
    const run = zoo(), id = lay(run, 'swing'), { came } = day(run, id)
    expect(came.length).toBeGreaterThan(5)
    for (const { p, at, until } of came) {
      expect(childrenOf(p.size)).toBeGreaterThan(0)
      expect(until - at).toBeGreaterThanOrEqual(PLAY.ticks)
      expect(p.played === true || p.play !== undefined || p.thought === 'scared' || p.doing === 'walk').toBe(true)
    }
    expect([1, 2, 3, 4, 5].map(childrenOf)).toEqual([0, 0, 1, 2, 2])
  }, 60_000)

  for (const kind of ['swing', 'seesaw', 'sandpit'] as const satisfies readonly PlayKind[]) {
    it(`has one child on each place of a ${kind}, and the next waits its turn, no longer than an hour`, () => {
      const run = zoo(), id = lay(run, kind)
      let waited = 0, full = 0
      day(run, id, (r) => {
        const on = r.parties.filter((p) => p.play && p.seat === id && r.tick >= p.play.from && r.tick < p.play.to).flatMap((p) => p.play!.places)
        expect(new Set(on).size).toBe(on.length)
        expect(on.every((k) => k < PLAY.places[kind])).toBe(true)
        if (on.length === PLAY.places[kind]) full++
        for (const p of r.parties) if (p.play && p.seat === id) { expect(p.play.from - p.play.out).toBeLessThanOrEqual(PLAY.waits + 20); if (r.tick < p.play.from) waited++ }
      })
      expect(full).toBeGreaterThan(0)
      expect(waited).toBeGreaterThan(0)
    }, 60_000)
  }

  it('sends one child by itself to a see-saw where another sits alone, before the swing that is free as well', () => {
    const run = zoo(), swing = lay(run, 'swing'), cell = playedFrom(run.park, swing)[0]!
    const near = playsBy(run.park).get(cell)!, piece = near[0]!.piece, both = [{ ...near[0]!, piece: { ...piece, id: 9001, kind: 'seesaw' as const } }, near[0]!]
    const park = { ...run.park, decor: [...run.park.decor!.filter((d) => !isPlay(d.kind)), both[0]!.piece, piece] }, at = (id: number): Party => ({ id, size: 3, at: cell } as unknown as Party)
    const first = playFor({ park, parties: [], tick: 100 }, at(0), 9999)!
    expect(first.piece).toBe(piece.id)
    const alone = { ...at(7), doing: 'rest', seat: 9001, play: { out: 90, from: 95, to: 165, places: [0] } } as unknown as Party
    for (const id of [8, 9]) expect(playFor({ park, parties: [alone], tick: 100 }, at(id), 9999)).toMatchObject({ piece: 9001, play: { places: [1] } })
  }, 60_000)

  it('is not gone to over water, from no walk, nor with no time before dark', () => {
    const run = zoo(), id = lay(run, 'swing'), from = playedFrom(run.park, id)
    expect(from.length).toBeGreaterThan(0)
    expect(from.every((c) => isPath(run.park.kind[c]!))).toBe(true)
    const flooded = { ...run.park, decor: [...run.park.decor!], terrain: run.park.terrain.map((t, c) => (isPath(run.park.kind[c]!) ? t : 'water' as const)) }
    expect(playedFrom(flooded, id)).toEqual([])
    const p = { id: 1, size: 4, at: from[0]! } as unknown as Party
    expect(playFor({ park: run.park, parties: [], tick: 0 }, p, PLAY.ticks - 1)).toBeNull()
    expect(playFor({ park: run.park, parties: [], tick: 0 }, { ...p, size: 2 }, 9999)).toBeNull()
  }, 60_000)
})

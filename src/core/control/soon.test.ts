/** 2026-12-30: a player paid $10.7M for a security station, and guards took 32 seconds where they had taken 27: with the first station the truck that had always come stayed away. */
import { describe, expect, it } from 'vitest'
import { areaAct } from '../areas/acts.ts'
import { roadFor } from '../areas/escapes.ts'
import { fieldOf } from '../areas/night.ts'
import { placeFor, type InHand } from '../areas/places.ts'
import { canLeave, comesOf } from '../areas/soonOn.ts'
import { areaOf, type Isle } from '../areas/state.ts'
import { LENT_M } from '../areas/site.ts'
import type { HeartId } from '../data/areas.ts'
import { N, TURNS, buildingsOf, cheb, penEnds, type Turn } from '../frontback/park.ts'
import { breakOf, caseSeed } from '../running/unrest.ts'
import { isleWith } from '../testing/isleWith.ts'
import { startEscape } from './escape.ts'
import { ifSent } from './ahead.ts'
import { guardsIn } from './soon.ts'

const build = (corner: number, turn: Turn, area: HeartId) => ({ do: 'site' as const, area, action: { type: 'building' as const, kind: 'station' as const, corner, turn } })
const isle: Isle = { ...isleWith((i) => canLeave(areaOf(i, 'landing')!).length > 3 && !buildingsOf(areaOf(i, 'landing')!.site, 'station').length, 6, 3), cashM: LENT_M }
/** What the control screen says of whoever is there first, as it opens. */
const screenSays = (of: Isle, area: HeartId, pen: number): number => { const f = fieldOf(areaOf(of, area)!), e = startEscape(f, { ...breakOf(f, [pen], caseSeed(of.seed, of.outs)), ...roadFor(of, area, pen) }); return Math.min(...e.units.filter((u) => u.kind === 'team').map((u) => ifSent(e, u, e.beasts[0]!))) }
const pens = canLeave(areaOf(isle, 'landing')!), said = (of: Isle, pen: number): number => guardsIn(fieldOf(areaOf(of, 'landing')!), pen, comesOf(of, 'landing', pen)).seconds

describe('how soon guards are there', () => {
  it('is by day what the control screen opens with', () => { for (const pen of pens) expect(said(isle, pen)).toBeCloseTo(screenSays(isle, 'landing', pen), 6) })
  it('no station makes them later: the truck that came without one still comes, and one more', () => {
    // As far off as it can stand, where it helps nobody.
    const gates = areaOf(isle, 'landing')!.site.pens.map((p) => penEnds(p).back), off = (corner: number): number => Math.min(...gates.map((c) => cheb(c, corner)))
    const far = [...Array(N).keys()].sort((a, b) => off(b) - off(a)).flatMap((corner) => TURNS.map((turn) => [corner, turn] as const)).reduce<ReturnType<typeof areaAct> | null>((had, [corner, turn]) => { if (had) return had; const out = areaAct(isle, build(corner, turn, 'landing')); return out.ok ? out : null }, null)
    if (!far?.ok) throw new Error('no ground')
    for (const pen of pens) expect(said(far.isle, pen), `pen ${pen}`).toBeLessThanOrEqual(said(isle, pen) + 1.5)
  })
  it('the best place for one brings them sooner, and to nobody later', () => {
    const hand: InHand = { part: { building: true }, ignore: -1, kind: 'station', act: (area, corner, turn) => build(corner, turn, area) }, best = placeFor(isle, 'landing', hand).best!, out = areaAct(isle, build(best.corner, best.turn, 'landing'))
    if (!out.ok) throw new Error('refused')
    const saved = pens.map((pen) => said(isle, pen) - said(out.isle, pen))
    expect(Math.max(...saved)).toBeGreaterThan(5)
    expect(Math.min(...saved)).toBeGreaterThan(-1.5)
  })
}, 60_000)

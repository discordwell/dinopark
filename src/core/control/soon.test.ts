/** 2026-12-30: a player paid $10.7M for a security station, and guards took 32 seconds where they had taken 27: with the first station the truck that had always come stayed away. */
import { describe, expect, it } from 'vitest'
import { areaAct } from '../areas/acts.ts'
import { roadFor, roadTo } from '../areas/escapes.ts'
import { fieldOf } from '../areas/night.ts'
import { placeFor, type InHand } from '../areas/places.ts'
import { canLeave, comesOf, soonIn, worksOut } from '../areas/soonOn.ts'
import { areaOf, type Isle } from '../areas/state.ts'
import { LENT_M } from '../areas/site.ts'
import type { HeartId } from '../data/areas.ts'
import { N, TURNS, buildingsOf, cheb, penEnds, type Turn } from '../frontback/park.ts'
import { breakOf, caseSeed } from '../running/unrest.ts'
import { firstWith, isleWith } from '../testing/isleWith.ts'
import { playIsle } from '../areas/play.ts'
import { landingZoo } from '../areas/zoo.ts'
import { ticks } from '../data/control.ts'
import { FH, FW, GROUND, cellMiddle, far, groundOf, squareAt, truckTo, wayTo } from './ground.ts'
import { startEscape } from './escape.ts'
import { ifSent } from './ahead.ts'
import { guardsIn, saysOf } from './soon.ts'

/** The first island that has one, for the time it saves. */
const NEXT_DOOR = 21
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
    // One that runs may be gone before any truck is there, with it and without.
    const saved = pens.filter((pen) => Number.isFinite(said(isle, pen))).map((pen) => said(isle, pen) - said(out.isle, pen))
    expect(Math.max(...saved)).toBeGreaterThan(5)
    expect(Math.min(...saved)).toBeGreaterThan(-1.5)
  })
  // 2026-12-31: a security station next door stood almost beside the pen, and "Guards in 85 s": its truck drove round by the halt, though his own path runs straight over.
  it('are as soon as his path from the zone next door lets them, where that is sooner than round by the halt', () => {
    const { on, id, pen } = firstWith(NEXT_DOOR, (n) => {
      const { isle: on } = playIsle(n, landingZoo(n), 'squares', 11, { keepers: 'back' })
      return on.areas.flatMap((a) => canLeave(a).filter((pen) => roadFor(on, a.id, pen).enters !== undefined && roadTo(on, a.id) > 0).map((pen) => ({ on, id: a.id, pen })))[0] ?? null
    })
    const field = fieldOf(areaOf(on, id)!), comes = comesOf(on, id, pen), { enters: _, ...halt } = { ...comes, road: roadTo(on, id) }
    expect(guardsIn(field, pen, comes).seconds).toBeLessThan(guardsIn(field, pen, halt).seconds)
    const truck = startEscape(field, { ...breakOf(field, [pen], comes.seed), ...comes }).units.at(-1)!
    expect(truck.comesAt).toBe(ticks(comes.road!))
    expect(far(truck.at, cellMiddle(comes.enters!))).toBeLessThan(30)
    // Sold while the page still named it as the next to go: nothing is asked of it, and nothing throws (it did in every frame, on 337 to 341).
    const sold = areaAct(on, { do: 'site', area: id, action: { type: 'sell', id: pen } })
    if (!sold.ok) throw new Error('not sold')
    expect(worksOut(sold.isle, id, [pen])).toBe(false)
    expect(soonIn(sold.isle, areaOf(sold.isle, id)!, pen)).toBeNull()
  })
  // 2026-12-31: a bit of road lay alone at the back of a pen that is fed by a tunnel, between woods and the fence. The truck was sent to it, no way led there, and the page said there was no road.
  it('the truck goes to the nearest place it can get to, where the animal stands on ground no truck comes to', () => {
    const field = fieldOf(areaOf(isle, 'landing')!), e = startEscape(field, { ...breakOf(field, [pens[0]!], caseSeed(isle.seed, isle.outs)), ...roadFor(isle, 'landing', pens[0]!) }), truck = e.units.find((u) => u.kind === 'team')!.at, open = groundOf(field), kind = open.kind.slice(), at = cellMiddle(penEnds(field.pens.find((p) => p.id === pens[0])!).front), mid = squareAt(at)
    // A ring of trees round where it stands.
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const x = (mid % FW) + dx, y = Math.floor(mid / FW) + dy; if (Math.max(Math.abs(dx), Math.abs(dy)) === 2 && x >= 0 && y >= 0 && x < FW && y < FH) kind[y * FW + x] = GROUND.trees }
    const g = { ...open, kind }
    expect(wayTo(g, 'truck', truck, at)).toEqual([])
    const to = truckTo(g, at, truck)
    expect(wayTo(g, 'truck', truck, to).length).toBeGreaterThan(0)
    expect(far(to, at)).toBeLessThan(30)
    // Where it can come to it is that very place.
    expect(truckTo(open, at, truck)).toEqual(at)
  })
  it('nothing is said of a road where one leads there and it outruns whoever comes', () => {
    expect(saysOf({ seconds: Infinity, building: -1, outruns: true })).toBeNull()
    expect(saysOf({ seconds: Infinity, building: -1 })).toBe(Infinity)
    expect(saysOf({ seconds: 12, building: 1 })).toBe(12)
  })
}, 60_000)

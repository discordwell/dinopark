/** The cliffs' net as rules (R275, docs/design/round-13/heart-cliffs.md): what it covers, holds, shows and costs, and what it does to all that stands under it or beside it. */
import { describe, expect, it } from 'vitest'
import { NET, WISHES } from '../data/areas.ts'
import type { Terrain } from '../../contract/park.ts'
import { N, cellOf, xOf, yOf } from '../frontback/park.ts'
import { createRng } from '../rng.ts'
import { areaAct, flyerPriceM, landIsle, tryAct, type AreaAct } from './acts.ts'
import { namesWorn } from './names.ts'
import { skyClick } from './cliffPlayers.ts'
import { MONTH_TICKS } from '../running/clock.ts'
import { askable, wishesMet } from './day.ts'
import { nextOn } from './escapes.ts'
import { coveredBy, fanOf, flightOf, ropeTo, takesMast } from './net.ts'
import { radioWhy, wayLevelOf } from '../breach/mapNight.ts'
import { RADIO } from '../data/mapNight.ts'
import { cutArea, standsOf } from './night.ts'
import { ratingOf, readIsle, underNet } from './reading.ts'
import { encodeIsle, openIsle } from '../keep/isleKeep.ts'
import { withKind, type ZoneThere } from '../testing/isleWith.ts'
import { asPlanned } from '../testing/zonesThere.ts'
import { areaOf, firstOf, type Area, type Isle } from './state.ts'
import { startIsle } from './run.ts'

const M = 400
function done(isle: Isle, act: AreaAct): Isle {
  const out = areaAct(isle, act)
  if (!out.ok) throw new Error(`${act.do} refused: ${JSON.stringify(out.refusal)}`)
  return { ...out.isle, cashM: M }
}
const code = (isle: Isle, act: AreaAct): string => { const out = areaAct(isle, act); return out.ok ? 'ok' : out.refusal.code }

/** Six squares on which the flight cage stands where its plan has it. */
const { isle: BARE, id: CLIFFS } = asPlanned('aviary', M)
/** The cliffs, ours, on bare ground but for the heart's own rocks and what `land` lays. */
function cliffs(land: Readonly<Record<number, Terrain>> = {}): Isle {
  const own = new Set(areaOf(BARE, CLIFFS)!.sky!.masts)
  return { ...BARE, areas: BARE.areas.map((a) => (a.id !== CLIFFS ? a : { ...a, site: { ...a.site, terrain: a.site.terrain.map((_, c): Terrain => land[c] ?? (own.has(c) ? 'ridge' : 'open')) } })) }
}
const at = (isle: Isle): Area => firstOf(isle, 'aviary')!
const sky = (isle: Isle) => readIsle(isle).areas.find((a) => a.area.id === CLIFFS)!.sky!
const EAST = cellOf(24, 6), NORTH_EAST = cellOf(24, 3)
const mast = (cell: number, down?: true): AreaAct => ({ do: 'mast', area: CLIFFS, cell, ...(down ? { down } : {}) })
/** Two squares south of the net, looking north into it. */
const deck: AreaAct = { do: 'lookout', area: CLIFFS, corner: cellOf(12, 10), turn: 'north' }

describe('the net', () => {
  it('covers every square inside the outline of its masts, and is paid for by the squares it newly covers', () => {
    const isle = cliffs({ [EAST]: 'ridge' })
    const before = coveredBy(at(isle).sky!.masts)
    // The heart's four masts, ten squares by five.
    expect(before.length).toBe(50)
    const out = areaAct(isle, mast(EAST))
    if (!out.ok) throw new Error(out.refusal.code)
    const after = coveredBy(at(out.isle).sky!.masts)
    expect(before.every((c) => after.includes(c))).toBe(true)
    expect(after).toContain(cellOf(20, 6))
    expect(after).not.toContain(cellOf(22, 3))
    expect(out.priceM).toBeCloseTo(NET.mastM + NET.cellM * (after.length - before.length), 9)
  })

  it('hangs only from rock, within its rope of another mast, and never over a resort', () => {
    const far = cellOf(29, 18)
    const isle = cliffs({ [EAST]: 'ridge', [far]: 'ridge', [NORTH_EAST]: 'ridge' })
    expect(code(isle, mast(cellOf(20, 6)))).toBe('rock')
    expect(code(isle, mast(far))).toBe('rope')
    expect(code(isle, mast(at(isle).sky!.masts[0]!))).toBe('occupied')
    const slept = done(isle, { do: 'resort', area: CLIFFS, corner: cellOf(20, 6), turn: 'south' })
    expect(code(slept, mast(EAST))).toBe('covers')
    // And nothing with windows is built where it hangs already.
    expect(code(done(isle, mast(EAST)), { do: 'resort', area: CLIFFS, corner: cellOf(18, 5), turn: 'south' })).toBe('net')
  })

  it('comes down mast by mast, but not from under those who fly in it nor from the masts the heart came with', () => {
    let isle = done(cliffs({ [EAST]: 'ridge' }), mast(EAST))
    expect(code(isle, mast(at(isle).sky!.masts[0]!, true))).toBe('fixed')
    while (code(isle, { do: 'flyer', area: CLIFFS }) === 'ok') isle = done(isle, { do: 'flyer', area: CLIFFS })
    expect(at(isle).sky!.flyers.length).toBe(sky(isle).room)
    expect(code(isle, mast(EAST, true))).toBe('room')
  })

  it('never lets out or frightens with what lives under it, and shows guests half of it', () => {
    const pen = (corner: number): AreaAct => ({ do: 'site', area: CLIFFS, action: { type: 'pen', species: 'velociraptor', corner, turn: 'south', fence: 'wire' } })
    const isle = done(cliffs({ [NORTH_EAST]: 'ridge', [cellOf(24, 9)]: 'ridge' }), pen(cellOf(19, 5)))
    const raptor = at(isle).site.pens[0]!
    const open = readIsle(isle).areas.find((a) => a.area.id === CLIFFS)!
    expect(open.pens[0]!.dark).toBe(false)
    const hung = done(done(isle, mast(NORTH_EAST)), mast(cellOf(24, 9)))
    expect(underNet(at(hung), raptor)).toBe(true)
    const dark = readIsle(hung).areas.find((a) => a.area.id === CLIFFS)!
    expect(dark.pens[0]!.guests).toBeCloseTo(open.pens[0]!.guests * NET.dark, 9)
    expect(ratingOf(at(hung))).toBe(ratingOf(at(isle)) + 1)
    // Without the net it gets out sooner or later; under it nobody is restless.
    const next = (from: Isle) => nextOn({ ...from, unrest: from.areas.flatMap((a) => a.site.pens.map((p) => ({ area: a.id, pen: p.id, at: a.id === CLIFFS ? 0.9 : 0 }))) }, 400)?.area
    expect(next(isle)).toBe(CLIFFS)
    expect(next(hung)).not.toBe(CLIFFS)
  })
})

describe('the pteranodons and who sees them', () => {
  it('draw nobody until a lookout beside the net sees them, and a square two lookouts see counts once', () => {
    const isle = cliffs()
    expect(sky(isle).wanted).toBe(0)
    const one = done(isle, deck), first = sky(one)
    expect(first.lookouts[0]!.sees.every((c) => first.cells.includes(c))).toBe(true)
    expect(first.wanted).toBeGreaterThan(0)
    // Its back to the net it sees nothing; under the net it may not stand.
    expect(sky(done(isle, { ...deck, turn: 'south' } as AreaAct)).seen).toBe(0)
    expect(code(isle, { do: 'lookout', area: CLIFFS, corner: cellOf(12, 8), turn: 'north' })).toBe('net')
    const two = sky(done(one, { do: 'lookout', area: CLIFFS, corner: cellOf(9, 10), turn: 'north' }))
    const all = new Set(two.lookouts.flatMap((l) => l.sees))
    expect(two.seen).toBeCloseTo(all.size / two.cells.length, 9)
    expect(two.lookouts[1]!.fresh).toBeLessThan(two.lookouts[1]!.sees.length)
  })

  it('are seen to dive only where a lookout sees water under the net, and to glide only under a long one', () => {
    const pool = cellOf(20, 6)
    const isle = done(cliffs({ [EAST]: 'ridge', [pool]: 'water' }), deck)
    expect(sky(isle).shows).toEqual(['circle', 'hang'])
    const wide = done(isle, mast(EAST))
    expect(flightOf(at(wide).sky!.masts)).toBeGreaterThanOrEqual(NET.glide)
    expect(fanOf({ corner: cellOf(12, 10), turn: 'north' })).not.toContain(pool)
    expect(sky(wide).shows).toEqual(['circle', 'hang', 'glide'])
    const seen = done(wide, { do: 'lookout', area: CLIFFS, corner: cellOf(19, 10), turn: 'north' })
    expect(sky(seen).shows).toEqual(['circle', 'hang', 'dive', 'glide'])
    expect(sky(seen).wanted).toBeGreaterThan(sky(wide).wanted)
  })

  it('are somebody each: a name nobody else on the island wears, a coat, and dearer the more there are', () => {
    let isle = cliffs()
    const before = flyerPriceM(isle)
    for (let i = 0; i < 4; i++) isle = done(isle, { do: 'flyer', area: CLIFFS })
    expect(flyerPriceM(isle)).toBeGreaterThan(before)
    const [a] = at(isle).sky!.flyers
    isle = done(isle, { do: 'dressFlyer', area: CLIFFS, flyer: a!.id, name: 'Duchess of York', coat: 'moss' })
    expect(at(isle).sky!.flyers[0]).toEqual({ id: a!.id, name: 'Duchess', coat: 'moss' })
    const worn = isle.areas.flatMap((x) => [...x.site.pens.map((p) => p.name), ...(x.sky?.flyers.map((f) => f.name) ?? [])])
    expect(namesWorn(isle).size).toBe(worn.length)
    expect(openIsle(encodeIsle({ run: startIsle(isle) }, 0))!.run.isle.areas.find((x) => x.id === CLIFFS)!.sky).toEqual(at(isle).sky)
  })

  it('go dark with a lookout the net is let down over, and the hand says so before the click', () => {
    const south = cellOf(12, 14)
    const isle = done(cliffs({ [south]: 'ridge' }), deck)
    const t = tryAct(isle, mast(south))
    if (!t.ok) throw new Error(t.refusal.code)
    expect(t.wanted).toBeLessThan(0)
    expect(sky(t.isle).lookouts[0]!.under).toBe(true)
    // Moved out from under it, it sees them again.
    const moved = done(t.isle, { do: 'lookout', area: CLIFFS, corner: cellOf(19, 9), turn: 'west', moving: at(isle).sky!.lookouts[0]!.id })
    expect(sky(moved).wanted).toBeGreaterThan(0)
  })
})

/** The first cliffs a player could buy on an island, on four squares or as few as there is ground for. */
const cliffsOn = (seed: number): ZoneThere => withKind({ ...landIsle(seed, { cashM: M, crates: [] }), cashM: M }, 'aviary', 0)
describe('the cliffs on every seed', () => {
  const seeds = Array.from({ length: 40 }, (_, i) => i + 1)
  it('nearly all offer rocks to choose between, and most of them water no more than two masts away', () => {
    // A whole area had eight in reach on every seed, and water. On squares the house is fitted where the ground is best for it, and not by the rocks (squares/heart.ts): the first cliffs of forty islands, 2026-12-28.
    const none: number[] = [], one: number[] = [], dry: number[] = []
    for (const seed of seeds) {
      const { area } = cliffsOn(seed), { masts } = area.sky!, t = area.site.terrain
      const rocks = Array.from({ length: N }, (_, c) => c).filter((c) => takesMast(area, c))
      const near = rocks.filter((c) => ropeTo(masts, c) <= NET.reach)
      if (near.length === 0) none.push(seed)
      if (near.length === 1) one.push(seed)
      const wet = (m: readonly number[]): boolean => coveredBy(m).some((c) => t[c] === 'water')
      if (!near.some((a) => wet([...masts, a]) || rocks.some((b) => ropeTo([...masts, a], b) <= NET.reach && wet([...masts, a, b])))) dry.push(seed)
    }
    expect(none.length, `no rock in reach on ${none.join(', ')}`).toBeLessThan(seeds.length * 0.1)
    expect(one.length, `a single one on ${one.join(', ')}`).toBeLessThan(seeds.length * 0.1)
    expect(dry.length, `no water on ${dry.join(', ')}`).toBeLessThan(seeds.length * 0.4)
  }, 60_000)

  it("can give the falconer all of his wishes, one after another", () => {
    // On ground that has water and rocks enough for the last of them (12 to 16 in a hundred have not, and there he does not ask: whereOf).
    for (const seed of [4, 5, 6]) {
      const { isle: bought, id } = cliffsOn(seed), asked: string[] = []
      let isle: Isle = bought
      for (let i = 0; i < 160 && (isle.wishes[id] ?? 0) < WISHES.aviary.length; i++) {
        const rng = createRng(seed).fork(`${i}`), area = at(isle)
        let act = skyClick(isle, area, rng, 'even')
        if ((isle.wishes[id] ?? 0) === 3) {
          // This one wants a resort with its front to the net: the first place that has one.
          for (let k = 0; k < 4000 && act?.do !== 'resort'; k++) {
            const a: AreaAct = { do: 'resort', area: id, corner: cellOf(rng.int(27), rng.int(17)), turn: (['north', 'east', 'south', 'west'] as const)[rng.int(4)]! }
            const t = tryAct(isle, a)
            if (t.ok && t.after.areas.find((x) => x.area.id === id)!.resorts.some((r) => r.views.includes('flyers'))) act = a
          }
        }
        if (!act) break
        const after = wishesMet(done(isle, act), isle.day * MONTH_TICKS)
        asked.push(...after.happened.flatMap((h) => (h.kind === 'wish' && h.heart === id ? [h.id] : [])))
        // The next is asked for a while after.
        isle = askable({ ...after.isle, cashM: M, day: after.isle.day + 1 }, (after.isle.day + 1) * MONTH_TICKS)
      }
      expect(asked, `seed ${seed}`).toEqual(WISHES.aviary.map((w) => w.id))
    }
  })
})

describe('the cliffs as the night is told of them', () => {
  it("ground the helicopters: on an island that keeps pteranodons the radio's words are the owner's first, on whichever area the night is", () => {
    const kept = cliffs(), none: Isle = { ...kept, areas: kept.areas.map((a) => (a.sky ? { ...a, sky: { ...a.sky, flyers: [] } } : a)) }
    // The night is on the landing, the animals under their net on the cliffs.
    const why = (isle: Isle): 'storm' | 'aviary' => radioWhy(wayLevelOf(cutArea(isle, 'landing')!.act))
    expect(RADIO[why(kept)]).toBe('Oh we had to turn back')
    expect(why(none)).toBe('storm')
  }, 60_000)
  it('stand every rock on its square, each mast at its height, and the net over what it covers', () => {
    const isle = done(cliffs({ [EAST]: 'ridge' }), mast(EAST)), stands = standsOf(at(isle))
    const rocks = stands.filter((s) => s.what === 'crag' || s.what === 'mast')
    expect(rocks.map((s) => cellOf(s.x, s.y)).sort((a, b) => a - b)).toEqual(at(isle).site.terrain.flatMap((t, c) => (t === 'ridge' ? [c] : [])))
    const net = stands.find((s) => s.what === 'net')!
    expect(net.cells).toEqual(coveredBy(at(isle).sky!.masts))
    expect(stands.filter((s) => s.what === 'mast').every((s) => s.highM === net.highM)).toBe(true)
    expect(net.cells.every((c) => xOf(c) >= net.x && xOf(c) < net.x + net.w && yOf(c) >= net.y && yOf(c) < net.y + net.d)).toBe(true)
  })
})

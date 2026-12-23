/** The island of areas as rules (docs/design/round-12/areas.md): its sites, ranges, loop, beds, clock, save and night. */
import { describe, expect, it } from 'vitest'
import type { Seed } from '../../contract/ids.ts'
import { DEARER, HEART, HEARTS, LOUD, OURS, RANGE, RESORT, RIDE, WILDS, areaSpec, type HeartId } from '../data/areas.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { N, W, cellOf, doorOf, isPath } from '../frontback/park.ts'
import { SCENERY, SCENERY_SELLS } from '../data/scenery.ts'
import { cornerSpot } from '../frontback/pieces.ts'
import { stepsFrom } from '../frontback/ways.ts'
import { areaAct, landIsle, tryAct, type AreaAct } from './acts.ts'
import { namesWorn } from './names.ts'
import { guns, night } from './day.ts'
import { cutArea, standsOf } from './night.ts'
import { playIsle } from './play.ts'
import { fenceSides, herdNight, rangeLand } from './range.ts'
import { readIsle } from './reading.ts'
import { isLoop, readRide, rideGates, rideOn } from './ride.ts'
import { decodeIsle, encodeIsle } from './save.ts'
import { groundOf, newArea } from './site.ts'
import { areaOf, areaPriceM, nextArea, type Isle, type ZooLeft } from './state.ts'

const crate = (species: SpeciesId, name: string): ZooLeft['crates'][number] => ({ species, name })
const ZOO = { cashM: 400, crates: [crate('triceratops', 'Bramble'), crate('velociraptor', 'Rook'), crate('gallimimus', 'Basil')] }
const seeds = Array.from({ length: 20 }, (_, i) => i + 1)

/** An island with all three hearts, rich, and its land cleared to open ground where `flat`. */
function whole(seed = 1, flat = true): Isle {
  let isle = landIsle(seed, ZOO)
  for (const area of ['stables', 'safari'] as const) isle = done(isle, { do: 'buy', area })
  return flat ? { ...isle, areas: isle.areas.map((a) => ({ ...a, site: { ...a.site, terrain: a.site.terrain.map(() => 'open' as const) } })) } : isle
}
function done(isle: Isle, act: AreaAct): Isle {
  const out = areaAct(isle, act)
  if (!out.ok) throw new Error(`${act.do} refused: ${JSON.stringify(out.refusal)}`)
  return { ...out.isle, cashM: 400 }
}
const code = (isle: Isle, act: AreaAct): string => { const out = areaAct(isle, act); return out.ok ? 'ok' : out.refusal.code }

describe('an area as it is bought', () => {
  it('stands whole on every seed: its heart on dry open ground, its yard fed, its gates open', () => {
    for (const seed of seeds) for (const heart of OURS) {
      const area = newArea(seed, heart, 0), h = HEART[heart]
      expect(area.site.pens.length).toBe(h.pens.length)
      const paths = stepsFrom(area.site, [doorOf(area.site.buildings[0]!)], isPath)
      for (const run of h.paths) for (const [x, y] of run) expect(paths[cellOf(x, y)], `${heart} ${seed} path ${x},${y}`).toBeGreaterThanOrEqual(0)
      const gates = rideGates(heart)
      if (gates) expect(rideOn(area, [gates.out], gates.home)).not.toBeNull()
      for (const [x, y] of h.jeepGate ?? []) for (const dy of [0, 1]) expect(area.site.terrain[cellOf(x, y + dy)]).toBe('open')
    }
  })

  it('costs more for each area bought before it, and which comes next is still the player\'s', () => {
    const start: Isle = { ...landIsle(1, ZOO), cashM: 400 }
    for (const h of HEARTS) expect(areaPriceM(start, h)).toBe(h === 'landing' ? null : areaSpec(h).priceM)
    const bought = areaAct(start, { do: 'buy', area: 'safari' })
    expect(bought.ok && bought.priceM).toBe(areaSpec('safari').priceM)
    const two = done(start, { do: 'buy', area: 'safari' })
    expect(areaPriceM(two, 'safari')).toBeNull()
    expect(nextArea(two)).toEqual({ id: 'stables', priceM: areaSpec('stables').priceM! + DEARER.areaM })
    expect(code({ ...two, cashM: areaSpec('stables').priceM! }, { do: 'buy', area: 'stables' })).toBe('cash')
  })

  it('is sold bare only to whoever has every heart, and is built on like any other', () => {
    let isle: Isle = { ...landIsle(1, ZOO), cashM: 400 }
    for (const h of HEARTS) if (h !== 'landing') { for (const w of WILDS) expect(code(isle, { do: 'buy', area: w })).toBe('not-for-sale'); isle = done(isle, { do: 'buy', area: h }) }
    for (const w of WILDS) {
      expect(areaPriceM(isle, w)).toBe(areaSpec(w).priceM! + DEARER.areaM * (HEARTS.length - 1))
      const bought = done(isle, { do: 'buy', area: w })
      let stood: Isle | null = null
      for (let corner = 0; corner < N && !stood; corner++) for (const turn of ['north', 'east', 'south', 'west'] as const) { const t = tryAct(bought, { do: 'site', area: w, action: { type: 'pen', species: 'gallimimus', corner, turn, fence: 'wire' } }); if (t.ok && t.wanted >= 3) { stood = t.isle; break } }
      expect(stood, w).not.toBeNull()
    }
  })

  it('draws two islands of different seeds apart, and one seed the same', () => {
    const land = (seed: number): string => HEARTS.map((h) => newArea(seed, h, 0).site.terrain.join('')).join('|')
    expect(land(3)).toBe(land(3))
    expect(new Set(seeds.map(land)).size).toBe(seeds.length)
  })

  it("gives every animal on the island a name of its own", () => {
    let isle = whole()
    for (const [area, x] of [['landing', 10], ['stables', 20], ['safari', 22]] as const) isle = done(isle, { do: 'site', area, action: { type: 'pen', species: 'gallimimus', corner: cellOf(x, 12), turn: 'south', fence: 'wire' } })
    const worn = isle.areas.flatMap((a) => a.site.pens.map((p) => p.name)).concat(isle.crates.map((c) => c.name))
    expect(namesWorn(isle).size).toBe(worn.length)
  })
})

describe('the riding loop', () => {
  const isle = whole()
  const area = areaOf(isle, 'stables')!
  const g = rideGates('stables')!
  const by = (...stops: number[]): number[] => stops.concat(g.home).reduce((line, to) => [...line, ...rideOn(area, line, to)!], [g.out])
  const line = by(cellOf(3, 15), cellOf(12, 15))

  it('is drawn from the gate out to the gate home, never over itself', () => {
    expect(isLoop(area, line)).toBe(true)
    expect(isLoop(area, line.slice(0, -1))).toBe(false)
    expect(isLoop(area, [...line.slice(0, 3), line[1]!, ...line.slice(3)])).toBe(false)
    expect(code(isle, { do: 'ride', area: 'stables', line: line.slice(0, -1) })).toBe('open-loop')
  })

  it('keeps pens and resorts off it, and lets a path across for the price of a bridge', () => {
    const ridden = done(isle, { do: 'ride', area: 'stables', line })
    const on = line[Math.floor(line.length / 2)]!
    expect(code(ridden, { do: 'site', area: 'stables', action: { type: 'pen', species: 'triceratops', corner: on - 1, turn: 'south', fence: 'wire' } })).toBe('ride')
    expect(code(ridden, { do: 'resort', area: 'stables', corner: on, turn: 'south' })).toBe('ride')
    expect(readRide(areaOf(ridden, 'stables')!, line).crossings).toBe(0)
    // A pen inside the loop is reached only over it: its path costs a crossing, and riders go off.
    const inside = done(ridden, { do: 'site', area: 'stables', action: { type: 'pen', species: 'triceratops', corner: cellOf(5, 11), turn: 'south', fence: 'wire' } })
    const before = readIsle(ridden).areas[1]!.ride!, after = readIsle(inside).areas[1]!.ride!
    expect(after.crossings).toBeGreaterThan(0)
    expect(after.sights.map((s) => s.sight)).toContain('triceratops')
    expect(before.sights.map((s) => s.sight)).not.toContain('triceratops')
    expect(after.wanted).toBeLessThan((RIDE.base + RIDE.sight * after.sights.length) * 1)
  })

  it('is kept clear at its gates before it is drawn', () => {
    expect(code(isle, { do: 'site', area: 'stables', action: { type: 'pen', species: 'gallimimus', corner: cellOf(4, 10), turn: 'south', fence: 'wire' } })).toBe('gate')
  })

  it('is worth more for each different thing it passes and is as good as its saddles', () => {
    let two = done(isle, { do: 'ride', area: 'stables', line })
    const plain = readIsle(two).areas[1]!.ride!
    two = done(two, { do: 'site', area: 'stables', action: { type: 'pen', species: 'stegosaurus', corner: cellOf(18, 3), turn: 'east', fence: 'wire' } })
    const seen = readIsle(two).areas[1]!.ride!
    expect(seen.saddles).toBeGreaterThan(plain.saddles)
  })
})

describe('open range', () => {
  const isle = whole()
  const fence = (i: Isle, x0: number, y0: number, x1: number, y1: number, range: number | null = null, give?: true): AreaAct => ({ do: 'range', area: 'safari', range, from: cellOf(x0, y0), to: cellOf(x1, y1), ...(give ? { give } : {}) })
  const jeeps = done(isle, fence(isle, 6, 6, 15, 13))
  const range = (i: Isle, k = 0) => readIsle(i).areas[2]!.ranges[k]!

  it('is paid for by its fence, joined, and grown or cut by the same drag', () => {
    const g = groundOf(areaOf(jeeps, 'safari')!, areaOf(jeeps, 'safari')!.ranges[0]!.id)!
    expect(g.cells.length).toBe(80)
    const priced = tryAct(isle, fence(isle, 6, 6, 15, 13))
    expect(priced.ok && priced.priceM).toBeCloseTo(fenceSides(g.cells) * RANGE.fenceM, 6)
    const id = g.id
    const more = done(jeeps, fence(jeeps, 6, 14, 15, 16, id))
    expect(range(more).land.cells).toBe(110)
    expect(range(done(more, fence(more, 6, 14, 15, 16, id, true))).land.cells).toBe(80)
    expect(code(isle, fence(isle, 20, 10, 22, 12))).toBe('small')
  })

  it("is the jeeps' only at their gate, and hunted only there", () => {
    expect(range(jeeps).jeeps).toBe(true)
    const two = done(jeeps, fence(jeeps, 16, 8, 21, 13))
    expect(range(two, 1).jeeps).toBe(false)
    expect(code(two, { do: 'hunt', area: 'safari', range: range(two, 1).range.id, on: true })).toBe('no-jeeps')
  })

  it('goes round a pen and keeps a cell clear of it', () => {
    const pen = done(isle, { do: 'site', area: 'safari', action: { type: 'pen', species: 'gallimimus', corner: cellOf(10, 14), turn: 'south', fence: 'wire' } })
    const r = done(pen, fence(pen, 6, 6, 18, 18))
    const cells = new Set(groundOf(areaOf(r, 'safari')!, areaOf(r, 'safari')!.ranges[0]!.id)!.cells)
    for (let y = 13; y <= 17; y++) for (let x = 9; x <= 13; x++) expect(cells.has(cellOf(x, y))).toBe(false)
  })

  it('feeds more with water, and its herd breeds toward what it feeds', () => {
    const area = areaOf(jeeps, 'safari')!, cells = groundOf(area, area.ranges[0]!.id)!.cells
    const dry = rangeLand(area, cells)
    const wet = rangeLand({ ...area, site: { ...area.site, terrain: area.site.terrain.map((t, c) => (c === cells[40] ? 'water' : t)) } }, cells)
    expect(wet.feeds).toBeGreaterThan(dry.feeds)
    let n = 12
    for (let m = 0; m < 40; m++) n = herdNight({ kind: 'gallimimus', n }, null, dry).prey
    expect(n).toBeGreaterThan(dry.feeds * 0.9)
    expect(n).toBeLessThanOrEqual(dry.feeds)
  })

  it('sends what a breeding range has over its keep into the hunted range beside it, where it is shot', () => {
    let i = done(jeeps, fence(jeeps, 16, 6, 24, 13))
    const [a, b] = areaOf(i, 'safari')!.ranges as unknown as [{ id: number }, { id: number }]
    for (const id of [a.id, b.id]) i = done(i, { do: 'lot', area: 'safari', range: id, kind: 'gallimimus' })
    for (let k = 0; k < 2; k++) i = done(i, { do: 'lot', area: 'safari', range: b.id, kind: 'velociraptor' })
    i = done(done(i, { do: 'keep', area: 'safari', range: b.id, n: 3 }), { do: 'hunt', area: 'safari', range: a.id, on: true })
    i = done(i, { do: 'keep', area: 'safari', range: a.id, n: 0 })
    const seen = new Set([...night(i).happened, ...guns(night(i).isle).happened].map((h) => h.kind))
    expect(seen).toContain('moved')
    expect(seen).toContain('shot')
  })

  it('has room for one tyrannosaur, at the jeep gate and among big game, and keeps count of what was shot', () => {
    const two = done(jeeps, fence(jeeps, 16, 8, 21, 13)), [gate, far] = areaOf(two, 'safari')!.ranges.map((r) => r.id) as [number, number]
    const rex = (r: number): AreaAct => ({ do: 'lot', area: 'safari', range: r, kind: 'tyrannosaurus' })
    expect(code(two, rex(far))).toBe('no-jeeps')
    // The small herd is sold off for half its price before another kind comes.
    let i = done(two, { do: 'lot', area: 'safari', range: gate, kind: 'gallimimus' })
    expect(code(i, { do: 'lot', area: 'safari', range: gate, kind: 'triceratops' })).toBe('other')
    const cleared = areaAct(i, { do: 'clear', area: 'safari', range: gate, what: 'prey' })
    expect(cleared.ok && cleared.priceM).toBe(-6)
    i = done(i, { do: 'clear', area: 'safari', range: gate, what: 'prey' })
    for (let k = 0; k < 2; k++) i = done(i, { do: 'lot', area: 'safari', range: gate, kind: 'triceratops' })
    i = done(i, rex(gate))
    expect(night(i).happened.some((h) => h.kind === 'starved')).toBe(false)
    i = done(done(i, { do: 'keep', area: 'safari', range: gate, n: 0 }), { do: 'hunt', area: 'safari', range: gate, on: true })
    expect(areaOf(guns(i).isle, 'safari')!.shot).toEqual({ tyrannosaurus: 1 })
  })
})

describe('beds and what holds the guests back', () => {
  const isle = whole()
  it('lets half the rooms where the planes are heard, and all of them out of earshot', () => {
    const at = (x: number, y: number): number => { const t = tryAct(isle, { do: 'resort', area: 'landing', corner: cellOf(x, y), turn: 'south' }); return t.ok ? t.rooms : NaN }
    expect(at(1 + LOUD.strip, 12)).toBe(RESORT.beds * LOUD.roomsLet)
    expect(at(2 + LOUD.strip, 12)).toBe(RESORT.beds)
  })
  it('counts the guests as the least of who wants to come, the rooms and the seats', () => {
    let i = isle
    for (const c of isle.crates) i = done(i, { do: 'uncrate', area: 'landing', crate: c.key, corner: [cellOf(8, 5), cellOf(14, 5), cellOf(20, 5)][c.key - 1]!, turn: 'south' })
    const r = readIsle(i)
    expect(r.guests).toBeCloseTo(Math.min(r.wanted, r.rooms, r.seats), 6)
    expect(r.wanted).toBeGreaterThan(0)
  })
  it('sends no guest away for a resort, however far it stands from what they come for', () => {
    let i: Isle = { ...playIsle(2, { cashM: 100, crates: ZOO.crates }, 'sensible', 8).isle, cashM: 400 }
    for (const area of HEARTS) if (!areaOf(i, area)) i = done(i, { do: 'buy', area })
    const wanted = readIsle(i).wanted
    for (const area of HEARTS) {
      const spots = Array.from({ length: N }, (_, corner) => tryAct({ ...i, cashM: 400 }, { do: 'resort', area, corner, turn: 'south' }))
      expect(Math.max(...spots.map((t) => (t.ok ? readIsle(t.isle).wanted : 0)))).toBeGreaterThanOrEqual(wanted - 1e-6)
    }
  })
  it('moves a crated animal between areas with its name and its coat', () => {
    let i = done(isle, { do: 'uncrate', area: 'landing', crate: 1, corner: cellOf(14, 8), turn: 'south' })
    const pen = areaOf(i, 'landing')!.site.pens[0]!
    i = done(i, { do: 'site', area: 'landing', action: { type: 'paint', id: pen.id, coat: 'rust' } })
    i = done(i, { do: 'crate', area: 'landing', pen: pen.id })
    const c = i.crates.find((q) => q.name === 'Bramble')!
    i = done(i, { do: 'uncrate', area: 'stables', crate: c.key, corner: cellOf(20, 12), turn: 'south' })
    expect(areaOf(i, 'stables')!.site.pens.at(-1)).toMatchObject({ name: 'Bramble', coat: 'rust', species: 'triceratops' })
  })
})

describe('the clock, the save and the night', () => {
  const played = playIsle(2, { cashM: 100, crates: ZOO.crates }, 'sensible', 11), log = { began: played.isle, entries: [], tick: played.run.tick }

  it('plays one seed and one player to the same island twice', () => {
    const again = playIsle(2, { cashM: 100, crates: ZOO.crates }, 'sensible', 11)
    expect(encodeIsle({ ...log, began: again.isle }, 0)).toBe(encodeIsle(log, 0))
  })
  it('opens a saved island as it was, and refuses one built under other rules', () => {
    const text = encodeIsle(log, 7)
    const back = decodeIsle(text)
    expect(back.ok && back.log).toEqual(log)
    expect(text.length).toBeLessThan(60_000)
    expect(decodeIsle(text.replace(/"stamp":"[^"]*"/, '"stamp":"x"')).ok).toBe(false)
    expect(decodeIsle('{').ok).toBe(false)
  })
  it('keeps a site whole whatever was built on it: every path cell reached, every cell with one owner', () => {
    for (const a of played.isle.areas) {
      const steps = stepsFrom(a.site, [doorOf(a.site.buildings[0]!)], isPath)
      for (let c = 0; c < N; c++) if (isPath(a.site.kind[c]!)) expect(steps[c], `${a.id} ${c}`).toBeGreaterThanOrEqual(0)
      for (const g of a.site.grounds) for (const c of g.cells) expect(a.site.owner[c]).toBe(g.id)
    }
  })
  it('is cut to a night in each heart, the buildings of the heart shut and the way out in reach', () => {
    let isle = played.isle
    for (const h of HEARTS as readonly HeartId[]) if (!areaOf(isle, h)) isle = { ...isle, areas: [...isle.areas, newArea(2 as Seed, h, 0)] }
    for (const h of HEARTS) {
      const { level } = cutArea(isle, h)!.act
      const shut = new Set(standsOf(areaOf(isle, h)!).filter((s) => s.walls === 'rooms' || s.walls === 'solid').flatMap((s) => s.cells))
      expect(shut.size).toBeGreaterThan(0)
      for (const c of shut) expect(level.grid[c]).toBe('blocked')
      for (const s of level.stations) expect(shut.has(s.cell), `${h} station ${s.cell % W},${Math.floor(s.cell / W)}`).toBe(false)
      expect(level.tour.cells.length).toBeGreaterThan(0)
    }
  })
  it('is hunted at night by the kinds the player keeps, and by no raptor where none lives (R141)', () => {
    // An island whose only pack hunters are dilophosaurs, in every heart's night.
    const without = (kind: string) => (a: Isle['areas'][number]): Isle['areas'][number] => ({ ...a, ranges: a.ranges.map((r) => (r.pack?.kind === kind ? { ...r, pack: { ...r.pack, kind: 'dilophosaurus' as const } } : r)), site: { ...a.site, pens: a.site.pens.map((p) => (p.species === kind ? { ...p, species: 'dilophosaurus' as const } : p)) } })
    const isle = { ...played.isle, areas: played.isle.areas.map(without('velociraptor')) }
    expect(isle.areas.some((a) => a.site.pens.some((p) => p.species === 'dilophosaurus'))).toBe(true)
    for (const a of isle.areas) {
      const packs = cutArea(isle, a.id)!.act.level.packs.filter((p) => p.species !== 'compy')
      expect(packs.length).toBeGreaterThan(0)
      expect([...new Set(packs.map((p) => p.species))]).toEqual(['dilophosaurus'])
    }
  })
})

it('lays the player\'s own scenery in an area as in the zoo, pays for it, saves it and cuts its night', () => {
  const isle = whole(), before = isle.cashM
  const put = [0, 1, 2, 3].map((i) => ({ kind: 'hedge' as const, spot: cornerSpot(cellOf(14, 13)) + i, turn: 'south' as const, look: 0, ink: 0 }))
  const out = areaAct(isle, { do: 'site', area: 'stables', action: { type: 'decor', put, take: [] } })
  if (!out.ok) throw new Error(JSON.stringify(out.refusal))
  expect(before - out.isle.cashM).toBeCloseTo(4 * SCENERY.hedge.priceM)
  expect(areaOf(out.isle, 'stables')!.site.decor).toHaveLength(4)
  // Taken up the same day it gives all its price back, on a later day its part.
  const upOn = (day: number): number => { const up = areaAct({ ...out.isle, day }, { do: 'site', area: 'stables', action: { type: 'decor', put: [], take: areaOf(out.isle, 'stables')!.site.decor!.map((p) => p.id) } }); return up.ok ? up.isle.cashM - out.isle.cashM : NaN }
  expect(upOn(isle.day)).toBeCloseTo(4 * SCENERY.hedge.priceM)
  expect(upOn(isle.day + 1)).toBeCloseTo(4 * SCENERY.hedge.priceM * SCENERY_SELLS)
  const back = decodeIsle(encodeIsle({ began: out.isle, entries: [], tick: 0 }, 7))
  if (!back.ok) throw new Error(back.why)
  expect(back.log.began.areas.map((a) => a.site.decor ?? [])).toEqual(out.isle.areas.map((a) => a.site.decor ?? []))
  expect(cutArea(out.isle, 'stables')!.act.level.animals.length).toBe(cutArea(isle, 'stables')!.act.level.animals.length)
}, 60_000)

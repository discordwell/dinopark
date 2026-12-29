/** The island of areas as rules (docs/design/round-12/areas.md): its sites, ranges, loop, beds, clock, save and night. */
import { describe, expect, it } from 'vitest'
import { HEARTS, LOUD, RANGE, RESORT, RIDE, heartOf } from '../data/areas.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { USE, USES, type Use } from '../data/squares.ts'
import { N, TURNS, W, cellOf, cheb, doorOf, isPath, isSolid, xOf, yOf } from '../frontback/park.ts'
import { areasOfTheNight } from '../journey/areas.ts'
import { isleWith, withKind, withPen } from '../testing/isleWith.ts'
import { SCENERY, SCENERY_SELLS } from '../data/scenery.ts'
import { cornerSpot } from '../frontback/pieces.ts'
import { stepsFrom } from '../frontback/ways.ts'
import { areaAct, landIsle, tryAct, type AreaAct } from './acts.ts'
import { namesWorn } from './names.ts'
import { guns, herds } from './day.ts'
import { cutArea, standsOf } from './night.ts'
import { playIsle } from './play.ts'
import { fenceSides, herdNight, rangeLand } from './range.ts'
import { readIsle } from './reading.ts'
import { inOwnWay, isLoop, readRide, rideAim, rideGates, rideOn, shutsHome } from './ride.ts'
import { encodeIsle, openIsle } from '../keep/isleKeep.ts'
import { squareSets } from './landPlayers.ts'
import { groundOf } from './site.ts'
import { areaOf, type Area, type Isle, type ZooLeft } from './state.ts'
import { startIsle } from './run.ts'

const crate = (species: SpeciesId, name: string): ZooLeft['crates'][number] => ({ species, name })
const ZOO = { cashM: 400, crates: [crate('triceratops', 'Bramble'), crate('velociraptor', 'Rook'), crate('gallimimus', 'Basil')] }
const seeds = Array.from({ length: 20 }, (_, i) => i + 1)

/** His stables and his safari on six squares each. On island 1 the loop goes out at 8,9 and home at 11,9, and the jeeps' gate is at 10,4 and 11,4. */
const STABLES = 'stables1@1,5', SAFARI = 'safari1@6,2'
const LAND = [['stables', [61, 62, 63, 73, 74, 75]], ['safari', [30, 31, 32, 42, 43, 44]]] as const
/** An island with both, rich, and its land cleared to open ground where `flat`. */
function whole(seed = 1, flat = true): Isle {
  let isle: Isle = { ...landIsle(seed, ZOO), cashM: 400 }
  for (const [use, squares] of LAND) isle = done(isle, { do: 'zone', use, squares })
  return flat ? { ...isle, areas: isle.areas.map((a) => ({ ...a, site: { ...a.site, terrain: a.site.terrain.map(() => 'open' as const) } })) } : isle
}
/** The first zone of so many squares that can be bought for a use on an island where he has only the landing; null: there is no such ground. */
function zoneFor(seed: number, use: Use, n: number): Isle | null {
  const start: Isle = { ...landIsle(seed, ZOO), cashM: 1e4 }
  for (const squares of squareSets(start, n)) { const out = areaAct(start, { do: 'zone', use, squares }); if (out.ok) return out.isle }
  return null
}
function done(isle: Isle, act: AreaAct): Isle {
  const out = areaAct(isle, act)
  if (!out.ok) throw new Error(`${act.do} refused: ${JSON.stringify(out.refusal)}`)
  return { ...out.isle, cashM: 400 }
}
const code = (isle: Isle, act: AreaAct): string => { const out = areaAct(isle, act); return out.ok ? 'ok' : out.refusal.code }

describe('an area as it is bought', () => {
  it('stands whole on every seed and at every size: its house on dry open ground, its yard fed, its gates open', () => {
    const none: string[] = []
    let stood = 0
    for (const seed of seeds) for (const use of USES) for (const n of new Set([USE[use].least, 4, 6])) {
      const isle = zoneFor(seed, use, n), area = isle?.areas.at(-1)
      if (area === undefined) { none.push(`${use} on ${n} of island ${seed}`); continue }
      stood++
      const h = heartOf(area), paths = stepsFrom(area.site, [doorOf(area.site.buildings[0]!)], isPath)
      expect(area.site.pens.length).toBe(h.pens.length)
      for (const run of h.paths) for (const [x, y] of run) expect(paths[cellOf(x, y)], `${area.id} of island ${seed}, path ${x},${y}`).toBeGreaterThanOrEqual(0)
      const gates = rideGates(area)
      expect(gates !== null, `${area.id}: a loop's gates`).toBe(use === 'stables')
      if (gates) expect(rideOn(area, [gates.out], gates.home), `${area.id} of island ${seed}`).not.toBeNull()
      expect(Boolean(h.jeepGate), `${area.id}: a jeeps' gate`).toBe(use === 'safari')
      for (const [x, y] of h.jeepGate ?? []) for (const dy of [0, 1]) expect(area.site.terrain[cellOf(x, y + dy)], `${area.id} of island ${seed}`).toBe('open')
    }
    // Where there is no such ground: the cliffs want rock.
    expect(none.filter((x) => !x.startsWith('aviary'))).toEqual([])
    expect(stood).toBeGreaterThan(seeds.length * 14)
  }, 120_000)

  it('is built on, a zoo as small as they are sold: a pen stands somewhere in it that people come for', () => {
    for (const seed of seeds.slice(0, 6)) {
      const isle = zoneFor(seed, 'zoo', USE.zoo.least)!, area = isle.areas.at(-1)!.id
      const stands = Array.from({ length: N }, (_, corner) => corner).some((corner) => TURNS.some((turn) => { const t = tryAct(isle, { do: 'site', area, action: { type: 'pen', species: 'gallimimus', corner, turn, fence: 'wire' } }); return t.ok && t.wanted >= 2 }))
      expect(stands, `${area} of island ${seed}`).toBe(true)
    }
  })

  it('draws two islands of different seeds apart, and one seed the same', () => {
    const land = (seed: number): string => whole(seed, false).areas.map((a) => a.site.terrain.join('')).join('|')
    expect(land(3)).toBe(land(3))
    expect(new Set(seeds.map(land)).size).toBe(seeds.length)
  })

  it("gives every animal on the island a name of its own", () => {
    const isle = (['landing', STABLES, SAFARI] as const).reduce((i, area) => withPen(i, area, 'gallimimus'), whole())
    const worn = isle.areas.flatMap((a) => a.site.pens.map((p) => p.name)).concat(isle.crates.map((c) => c.name))
    expect(namesWorn(isle).size).toBe(worn.length)
  })
})

describe('the riding loop', () => {
  const isle = whole()
  const area = areaOf(isle, STABLES)!
  const g = rideGates(area)!
  const by = (...stops: number[]): number[] => stops.concat(g.home).reduce((line, to) => [...line, ...rideOn(area, line, to)!], [g.out])
  const line = by(cellOf(6, 15), cellOf(15, 15))

  it('is drawn from the gate out to the gate home, never over itself', () => {
    expect(isLoop(area, line)).toBe(true)
    expect(isLoop(area, line.slice(0, -1))).toBe(false)
    expect(isLoop(area, [...line.slice(0, 3), line[1]!, ...line.slice(3)])).toBe(false)
    expect(code(isle, { do: 'ride', area: STABLES, line: line.slice(0, -1) })).toBe('open-loop')
  })

  // 2026-12-29: "No way through" on the ring he was to begin at and on the arch he was to end at, and beside it no more stretches from eight squares on: three trails laid for one.
  it('means an arch by the arch and the yard behind it, and by the ground beside it only once that closes a trail that is long enough', () => {
    const stands = (c: number): boolean => area.site.terrain[c] === 'ridge' || isSolid(area.site.kind[c]!)
    const round = (gate: number): number[] => Array.from({ length: N }, (_, c) => c).filter((c) => c !== gate && cheb(c, gate) <= 2)
    for (const gate of [g.out, g.home]) {
      const behind = round(gate).filter(stands)
      expect(behind.length).toBeGreaterThan(0)
      for (const c of behind) expect([g.out, g.home]).toContain(rideAim(area, [g.out], c))
    }
    expect(rideAim(area, [g.out], g.out)).toBe(g.out)
    const beside = round(g.home).filter((c) => !stands(c) && !line.includes(c)), short = [g.out, ...rideOn(area, [g.out], g.home)!].slice(0, -1)
    expect(short.length).toBeLessThan(RIDE.least)
    for (const c of beside) { expect(rideAim(area, short, c)).toBe(c); expect(rideAim(area, line.slice(0, -1), c)).toBe(g.home) }
    for (const c of round(g.home).filter(stands)) expect(rideAim(area, short, c)).toBe(g.home)
  })

  it('has the arch home shut only by a line that leaves no way to it, and never before it is begun or once it is home', () => {
    for (let n = 1; n <= line.length; n++) expect(shutsHome(area, line.slice(0, n)), `${n} squares`).toBe(false)
    const ways = Array.from({ length: N }, (_, c) => c).filter((c) => cheb(c, g.home) === 1 && !isSolid(area.site.kind[c]!) && area.site.terrain[c] !== 'ridge' && (xOf(c) === xOf(g.home) || yOf(c) === yOf(g.home)))
    // Every square by which one comes to it taken by the line itself.
    expect(shutsHome(area, [g.out, ...ways, line[line.length >> 1]!])).toBe(true)
  })

  it('knows its own line from what else is in the way', () => {
    expect(inOwnWay(area, line, line[3]!)).toBe(true)
    expect(inOwnWay(area, [g.out], area.site.owner.findIndex((_, c) => isSolid(area.site.kind[c]!)))).toBe(false)
  })

  it('keeps pens and resorts off it, and lets a path across for the price of a bridge', () => {
    const ridden = done(isle, { do: 'ride', area: STABLES, line })
    const on = line[Math.floor(line.length / 2)]!
    expect(code(ridden, { do: 'site', area: STABLES, action: { type: 'pen', species: 'triceratops', corner: on - 1, turn: 'south', fence: 'wire' } })).toBe('ride')
    expect(code(ridden, { do: 'resort', area: STABLES, corner: on, turn: 'south' })).toBe('ride')
    expect(readRide(areaOf(ridden, STABLES)!, line).crossings).toBe(0)
    // A pen inside the loop is reached only over it: its path costs a crossing, and riders go off.
    const inside = done(ridden, { do: 'site', area: STABLES, action: { type: 'pen', species: 'triceratops', corner: cellOf(8, 11), turn: 'south', fence: 'wire' } })
    const before = readIsle(ridden).areas[1]!.ride!, after = readIsle(inside).areas[1]!.ride!
    expect(after.crossings).toBeGreaterThan(0)
    expect(after.sights.map((s) => s.sight)).toContain('triceratops')
    expect(before.sights.map((s) => s.sight)).not.toContain('triceratops')
    expect(after.wanted).toBeLessThan((RIDE.base + RIDE.sight * after.sights.length) * 1)
  })

  it('is kept clear at its gates before it is drawn', () => {
    expect(code(isle, { do: 'site', area: STABLES, action: { type: 'pen', species: 'gallimimus', corner: cellOf(7, 10), turn: 'south', fence: 'wire' } })).toBe('gate')
  })

  it('is worth more for each different thing it passes and is as good as its saddles', () => {
    let two = done(isle, { do: 'ride', area: STABLES, line })
    const plain = readIsle(two).areas[1]!.ride!
    two = done(two, { do: 'site', area: STABLES, action: { type: 'pen', species: 'stegosaurus', corner: cellOf(16, 3), turn: 'east', fence: 'wire' } })
    const seen = readIsle(two).areas[1]!.ride!
    expect(seen.saddles).toBeGreaterThan(plain.saddles)
  })
})

describe('open range', () => {
  const isle = whole()
  const fence = (i: Isle, x0: number, y0: number, x1: number, y1: number, range: number | null = null, give?: true): AreaAct => ({ do: 'range', area: SAFARI, range, from: cellOf(x0, y0), to: cellOf(x1, y1), ...(give ? { give } : {}) })
  const jeeps = done(isle, fence(isle, 6, 4, 15, 11))
  const range = (i: Isle, k = 0) => readIsle(i).areas[2]!.ranges[k]!

  it('is paid for by its fence, joined, and grown or cut by the same drag', () => {
    const g = groundOf(areaOf(jeeps, SAFARI)!, areaOf(jeeps, SAFARI)!.ranges[0]!.id)!
    expect(g.cells.length).toBe(80)
    const priced = tryAct(isle, fence(isle, 6, 4, 15, 11))
    expect(priced.ok && priced.priceM).toBeCloseTo(fenceSides(g.cells) * RANGE.fenceM, 6)
    const id = g.id
    const more = done(jeeps, fence(jeeps, 6, 12, 15, 14, id))
    expect(range(more).land.cells).toBe(110)
    expect(range(done(more, fence(more, 6, 12, 15, 14, id, true))).land.cells).toBe(80)
    expect(code(isle, fence(isle, 20, 8, 22, 10))).toBe('small')
  })

  it("is the jeeps' only at their gate, and hunted only there", () => {
    expect(range(jeeps).jeeps).toBe(true)
    const two = done(jeeps, fence(jeeps, 16, 6, 21, 11))
    expect(range(two, 1).jeeps).toBe(false)
    expect(code(two, { do: 'hunt', area: SAFARI, range: range(two, 1).range.id, on: true })).toBe('no-jeeps')
  })

  it('goes round a pen and keeps a cell clear of it', () => {
    const pen = done(isle, { do: 'site', area: SAFARI, action: { type: 'pen', species: 'gallimimus', corner: cellOf(10, 12), turn: 'south', fence: 'wire' } })
    const r = done(pen, fence(pen, 6, 4, 18, 16))
    const cells = new Set(groundOf(areaOf(r, SAFARI)!, areaOf(r, SAFARI)!.ranges[0]!.id)!.cells)
    for (let y = 11; y <= 15; y++) for (let x = 9; x <= 13; x++) expect(cells.has(cellOf(x, y))).toBe(false)
  })

  it('feeds more with water, and its herd breeds toward what it feeds', () => {
    const area = areaOf(jeeps, SAFARI)!, cells = groundOf(area, area.ranges[0]!.id)!.cells
    const dry = rangeLand(area, cells)
    const wet = rangeLand({ ...area, site: { ...area.site, terrain: area.site.terrain.map((t, c) => (c === cells[40] ? 'water' : t)) } }, cells)
    expect(wet.feeds).toBeGreaterThan(dry.feeds)
    let n = 12
    for (let m = 0; m < 40; m++) n = herdNight({ kind: 'gallimimus', n }, null, dry).prey
    expect(n).toBeGreaterThan(dry.feeds * 0.9)
    expect(n).toBeLessThanOrEqual(dry.feeds)
  })

  it('sends what a breeding range has over its keep into the hunted range beside it, where it is shot', () => {
    let i = done(jeeps, fence(jeeps, 16, 4, 24, 11))
    const [a, b] = areaOf(i, SAFARI)!.ranges as unknown as [{ id: number }, { id: number }]
    for (const id of [a.id, b.id]) i = done(i, { do: 'lot', area: SAFARI, range: id, kind: 'gallimimus' })
    for (let k = 0; k < 2; k++) i = done(i, { do: 'lot', area: SAFARI, range: b.id, kind: 'velociraptor' })
    i = done(done(i, { do: 'keep', area: SAFARI, range: b.id, n: 3 }), { do: 'hunt', area: SAFARI, range: a.id, on: true })
    i = done(i, { do: 'keep', area: SAFARI, range: a.id, n: 0 })
    const seen = new Set([...herds(i).happened, ...guns(herds(i).isle).happened].map((h) => h.kind))
    expect(seen).toContain('moved')
    expect(seen).toContain('shot')
  })

  it('has room for one tyrannosaur, at the jeep gate and among big game, and keeps count of what was shot', () => {
    const two = done(jeeps, fence(jeeps, 16, 6, 21, 11)), [gate, far] = areaOf(two, SAFARI)!.ranges.map((r) => r.id) as [number, number]
    const rex = (r: number): AreaAct => ({ do: 'lot', area: SAFARI, range: r, kind: 'tyrannosaurus' })
    expect(code(two, rex(far))).toBe('no-jeeps')
    // The small herd is sold off for half its price before another kind comes.
    let i = done(two, { do: 'lot', area: SAFARI, range: gate, kind: 'gallimimus' })
    expect(code(i, { do: 'lot', area: SAFARI, range: gate, kind: 'triceratops' })).toBe('other')
    const cleared = areaAct(i, { do: 'clear', area: SAFARI, range: gate, what: 'prey' })
    expect(cleared.ok && cleared.priceM).toBe(-6)
    i = done(i, { do: 'clear', area: SAFARI, range: gate, what: 'prey' })
    for (let k = 0; k < 2; k++) i = done(i, { do: 'lot', area: SAFARI, range: gate, kind: 'triceratops' })
    i = done(i, rex(gate))
    expect(herds(i).happened.some((h) => h.kind === 'starved')).toBe(false)
    i = done(done(i, { do: 'keep', area: SAFARI, range: gate, n: 0 }), { do: 'hunt', area: SAFARI, range: gate, on: true })
    expect(areaOf(guns(i).isle, SAFARI)!.shot).toEqual({ tyrannosaurus: 1 })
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
    for (const c of isle.crates) i = done(i, Array.from({ length: N }, (_, corner): AreaAct => ({ do: 'uncrate', area: 'landing', crate: c.key, corner, turn: 'south' })).find((act) => areaAct(i, act).ok)!)
    expect(areaOf(i, 'landing')!.site.pens).toHaveLength(ZOO.crates.length)
    const r = readIsle(i)
    expect(r.guests).toBeCloseTo(Math.min(r.wanted, r.rooms, r.seats), 6)
    expect(r.wanted).toBeGreaterThan(0)
  })
  it('sends no guest away for a resort, however far it stands from what they come for', () => {
    const rich = (i: Isle): Isle => ({ ...i, cashM: 400 }), room = (i: Isle, area: Area['id']): boolean => Array.from({ length: N }, (_, corner) => corner).some((corner) => tryAct(i, { do: 'resort', area, corner, turn: 'south' }).ok)
    const i = rich(isleWith((x) => x.areas.filter((a) => room(rich(x), a.id)).length > 2, 8, 2)), { wanted } = readIsle(i)
    let asked = 0
    for (const { id: area } of i.areas) {
      const stood = Array.from({ length: N }, (_, corner) => tryAct(i, { do: 'resort', area, corner, turn: 'south' })).flatMap((t) => (t.ok ? [readIsle(t.isle).wanted] : []))
      if (stood.length === 0) continue
      asked++
      expect(Math.max(...stood), area).toBeGreaterThanOrEqual(wanted - 1e-6)
    }
    expect(asked, 'zones with room for one').toBeGreaterThan(2)
  })
  it('moves a crated animal between areas with its name and its coat', () => {
    let i = done(isle, { do: 'uncrate', area: 'landing', crate: 1, corner: cellOf(14, 8), turn: 'south' })
    const pen = areaOf(i, 'landing')!.site.pens[0]!
    i = done(i, { do: 'site', area: 'landing', action: { type: 'paint', id: pen.id, coat: 'rust' } })
    i = done(i, { do: 'crate', area: 'landing', pen: pen.id })
    const c = i.crates.find((q) => q.name === 'Bramble')!
    i = done(i, { do: 'uncrate', area: STABLES, crate: c.key, corner: cellOf(20, 12), turn: 'south' })
    expect(areaOf(i, STABLES)!.site.pens.at(-1)).toMatchObject({ name: 'Bramble', coat: 'rust', species: 'triceratops' })
  })
})

describe('the clock, the save and the night', () => {
  const played = playIsle(2, { cashM: 100, crates: ZOO.crates }, 'sensible', 11)

  it('plays one seed and one player to the same island twice', () => {
    const again = playIsle(2, { cashM: 100, crates: ZOO.crates }, 'sensible', 11)
    expect(encodeIsle({ run: again.run }, 0)).toBe(encodeIsle({ run: played.run }, 0))
  })
  it('opens a saved island as it was, one built under other rules too', () => {
    const text = encodeIsle({ run: played.run }, 7)
    expect(openIsle(text)!.run.isle).toEqual(played.isle)
    expect(text.length).toBeLessThan(120_000)
    expect(openIsle(text.replace(/"stamp":"[^"]*"/, '"stamp":"x"'))!.run.isle).toEqual(played.isle)
    expect(openIsle('{')).toBeNull()
  })
  it('keeps a site whole whatever was built on it: every path cell reached, every cell with one owner', () => {
    for (const a of played.isle.areas) {
      const steps = stepsFrom(a.site, [doorOf(a.site.buildings[0]!)], isPath)
      for (let c = 0; c < N; c++) if (isPath(a.site.kind[c]!)) expect(steps[c], `${a.id} ${c}`).toBeGreaterThanOrEqual(0)
      for (const g of a.site.grounds) for (const c of g.cells) expect(a.site.owner[c]).toBe(g.id)
    }
  })
  it('is cut to a night in a zone of each kind that has a house, the buildings of it shut and the way out in reach', () => {
    for (const kind of HEARTS) {
      const { isle, id: h, area } = withKind(played.isle, kind, 0)
      const { level } = cutArea(isle, h)!.act
      const shut = new Set(standsOf(area).filter((s) => s.walls === 'rooms' || s.walls === 'solid').flatMap((s) => s.cells))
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
    const night = areasOfTheNight(isle)
    expect(night.length).toBeGreaterThan(2)
    for (const id of night) {
      const packs = cutArea(isle, id)!.act.level.packs.filter((p) => p.species !== 'compy')
      expect(packs.length).toBeGreaterThan(0)
      expect([...new Set(packs.map((p) => p.species))]).toEqual(['dilophosaurus'])
    }
  })
})

it('lays the player\'s own scenery in an area as in the zoo, pays for it, saves it and cuts its night', () => {
  const isle = whole(), before = isle.cashM
  const put = [0, 1, 2, 3].map((i) => ({ kind: 'hedge' as const, spot: cornerSpot(cellOf(14, 13)) + i, turn: 'south' as const, look: 0, ink: 0 }))
  const out = areaAct(isle, { do: 'site', area: STABLES, action: { type: 'decor', put, take: [] } })
  if (!out.ok) throw new Error(JSON.stringify(out.refusal))
  expect(before - out.isle.cashM).toBeCloseTo(4 * SCENERY.hedge.priceM)
  expect(areaOf(out.isle, STABLES)!.site.decor).toHaveLength(4)
  // Taken up the same day it gives all its price back, on a later day its part.
  const upOn = (day: number): number => { const up = areaAct({ ...out.isle, day }, { do: 'site', area: STABLES, action: { type: 'decor', put: [], take: areaOf(out.isle, STABLES)!.site.decor!.map((p) => p.id) } }); return up.ok ? up.isle.cashM - out.isle.cashM : NaN }
  expect(upOn(isle.day)).toBeCloseTo(4 * SCENERY.hedge.priceM)
  expect(upOn(isle.day + 1)).toBeCloseTo(4 * SCENERY.hedge.priceM * SCENERY_SELLS)
  const back = openIsle(encodeIsle({ run: startIsle(out.isle) }, 7))!
  expect(back.run.isle.areas.map((a) => a.site.decor ?? [])).toEqual(out.isle.areas.map((a) => a.site.decor ?? []))
  expect(cutArea(out.isle, STABLES)!.act.level.animals.length).toBe(cutArea(isle, STABLES)!.act.level.animals.length)
}, 60_000)

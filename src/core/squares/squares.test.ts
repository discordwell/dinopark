/** R449: the island is squares, and he makes the zones: the ground seen before it is bought, every kind on every shape large enough for it, the roads between, and what land costs. */
import { describe, expect, it } from 'vitest'
import { areaAct, landIsle, type AreaAct } from '../areas/acts.ts'
import { crossingsOn } from '../areas/crossings.ts'
import { landSays, moreFor, nextLandM, ownedBy, type LandNo } from '../areas/landActs.ts'
import { NOT_HIS } from '../areas/site.ts'
import { areaName, areaOf, areaUnder, landOf, waysOn, zonesOn, type Isle } from '../areas/state.ts'
import { readIsle } from '../areas/reading.ts'
import { LENT_M } from '../areas/site.ts'
import { heartOf, kindOf, type HeartId } from '../data/areas.ts'
import { BLOCK, GRID, SQUARES, SQUARE_CELLS, USE, USES, colOf, rowOf, squareAt, squareIs, type Use } from '../data/squares.ts'
import { KIND, W, cellOf, doorOf, inParcel, isPath, squareCells, xOf, yOf } from '../frontback/park.ts'
import { cableFault } from '../frontback/lineAct.ts'
import { distance } from '../geom/vec2.ts'
import { DEEP, WIDE, groundOf, groundsOf } from './ground.ts'
import { besides, blockOf, fromTown, joined, lacksFor, spread, squareM, squareOfCell } from './zones.ts'

const rich = (seed: number): Isle => ({ ...landIsle(seed, { cashM: 0, crates: [] }), cashM: LENT_M })
const does = (isle: Isle, a: AreaAct): Isle => { const out = areaAct(isle, a); if (!out.ok) throw new Error(`${JSON.stringify(a)}: ${JSON.stringify(out.refusal)}`); return out.isle }
const why = (isle: Isle, a: AreaAct): LandNo | string => { const out = areaAct(isle, a); return out.ok ? 'done' : out.refusal.code === 'land' ? out.refusal.why : out.refusal.code }
const SEEDS = [1, 2, 3, 4, 5, 6]

/** Every set of squares that touch, in a block at a place, which are all for sale. */
function shapes(isle: Isle, x: number, y: number): readonly (readonly number[])[] {
  const taken = ownedBy(isle), block = Array.from({ length: 6 }, (_, i) => squareAt(x + (i % BLOCK.w), y + Math.floor(i / BLOCK.w)))
  return Array.from({ length: 63 }, (_, m) => block.filter((_, i) => ((m + 1) >> i) & 1)).filter((s) => s.every((q) => squareIs(q) === 'land' && !taken.has(q)) && joined(s))
}

it('a gondola goes over nothing that is not his: the zone in the corner of the same block may have a ride of its own there', () => {
  const isle = rich(1), square = shapes(isle, 3, 2).find((s) => s.length === 3 && spread(s).w === 2 && spread(s).h === 2)!, got = does(isle, { do: 'zone', use: 'zoo', squares: square }).areas.at(-1)!, site = got.site
  const his = (c: number): boolean => inParcel(site, c), mast = (c: number) => ({ what: 'mast', cell: c, high: true }) as const, clear = site.kind.reduce<number[]>((all, k, c) => (k === KIND.free && his(c) ? [...all, c] : all), [])
  let over = 0, home = 0
  for (const a of clear.filter((_, i) => i % 3 === 0)) for (const b of clear.filter((_, i) => i % 5 === 0)) {
    const long = Math.hypot(xOf(a) - xOf(b), yOf(a) - yOf(b))
    if (long < 5 || long > 9) continue
    const middle = cellOf(Math.floor((xOf(a) + xOf(b) + 1) / 2), Math.floor((yOf(a) + yOf(b) + 1) / 2)), fault = cableFault(site, mast(a), mast(b))
    if (!his(middle)) { over++; expect(fault?.code, `${a} to ${b}`).toBe('parcel-closed') } else if (fault === null) home++
  }
  expect(over).toBeGreaterThan(3)
  expect(home).toBeGreaterThan(20)
})

describe('the ground', () => {
  it('is drawn whole by the seed, with rock, wood, plain and meadow on every island, and something open beside the landing', () => {
    for (const seed of SEEDS) {
      const g = groundOf(seed), kinds = SQUARES.flatMap((q) => (squareIs(q) === 'land' ? [g.squares[q]!] : []))
      for (const k of ['high', 'forest', 'plain', 'meadow', 'shore'] as const) expect(kinds.filter((x) => x === k).length, `${k}, seed ${seed}`).toBeGreaterThan(1)
      expect(kinds).toHaveLength(SQUARES.filter((q) => squareIs(q) === 'land').length)
      expect(g.cells).toHaveLength(WIDE * DEEP)
      expect(SQUARES.filter((q) => squareIs(q) === 'landing').flatMap((q) => [q + 1, q + GRID.w, q - GRID.w]).some((q) => g.squares[q] === 'meadow'), `seed ${seed}: a meadow beside the landing`).toBe(true)
      // Rock is where masts can stand, and there is room to build in every square.
      for (const q of SQUARES) if (squareIs(q) === 'land') {
        const cells = Array.from({ length: 100 }, (_, i) => g.cells[(rowOf(q) * SQUARE_CELLS + Math.floor(i / 10)) * WIDE + colOf(q) * SQUARE_CELLS + (i % 10)])
        if (g.squares[q] === 'high') expect(cells.filter((t) => t === 'ridge').length, `rocks on ${q}, seed ${seed}`).toBeGreaterThan(1)
        expect(cells.filter((t) => t === 'open' || t === 'forest').length, `ground on ${q}, seed ${seed}`).toBeGreaterThan(55)
      }
    }
    expect(groundOf(1).cells).not.toEqual(groundOf(2).cells)
  })

  it('is what a zone has under it, but for its house', () => {
    const isle = rich(4), squares = shapes(isle, 3, 2).find((s) => s.length === 4)!, got = does(isle, { do: 'zone', use: 'zoo', squares }).areas.at(-1)!, b = blockOf(got.id), { cells } = groundOf(4)
    let other = 0
    got.site.terrain.forEach((t, c) => { if (cells[(b.y * SQUARE_CELLS + yOf(c)) * WIDE + b.x * SQUARE_CELLS + xOf(c)] !== t) other++ })
    expect(other).toBeLessThan(14)
  })
})

describe('a zone', () => {
  it('stands on any shape that is large enough for its kind, its house inside it, its guests on their way to it', () => {
    let bought = 0
    for (const seed of SEEDS) {
      const isle = rich(seed)
      for (const [x, y] of [[3, 2], [2, 5], [6, 6], [4, 0]] as const) for (const squares of shapes(isle, x, y)) for (const use of USES) {
        if (lacksFor(use, groundsOf(seed, squares)) !== null) { expect(['few', 'rock']).toContain(why(isle, { do: 'zone', use, squares })); continue }
        const label = `${use} on ${squares.join()}, seed ${seed}`, next = areaAct(isle, { do: 'zone', use, squares })
        expect(next.ok ? 'done' : JSON.stringify(next.refusal), label).toBe('done')
        if (!next.ok) continue
        bought++
        const area = next.isle.areas.at(-1)!, { site } = area, heart = heartOf(area), his = (c: number): boolean => inParcel(site, c)
        expect(area.squares).toEqual([...squares].sort((a, b) => a - b))
        // Everything of the house on his own squares, and on ground it can stand on.
        const stands = [...heart.pieces.flatMap((p) => Array.from({ length: p.w * p.d }, (_, i) => cellOf(p.x + (i % p.w), p.y + Math.floor(i / p.w)))), ...site.buildings.flatMap((b) => squareCells(b.corner, 2)!)]
        expect(new Set(stands).size, `${label}: nothing on anything`).toBe(stands.length)
        for (const c of stands) { expect(his(c), label).toBe(true); expect(site.terrain[c], label).not.toBe('water') }
        // One walk from the road to the house, whole.
        const door = doorOf(site.buildings[0]!), seen = new Set([door]), queue = [door]
        while (queue.length > 0) for (const n of ((c) => [c - 1, c + 1, c - W, c + W])(queue.pop()!)) if (!seen.has(n) && n >= 0 && isPath(site.kind[n]!)) { seen.add(n); queue.push(n) }
        for (const run of heart.paths) for (const [a, b] of run) expect(seen.has(cellOf(a, b)), `${label}: its walk is one`).toBe(true)
        site.kind.forEach((k, c) => { if (!his(c)) { expect(k).toBe(KIND.building); expect(site.owner[c]).toBe(NOT_HIS) } })
      }
    }
    expect(bought).toBeGreaterThan(600)
  }, 60_000)

  it('is refused on what is not for sale, on squares that do not touch, and where it would be too wide', () => {
    const isle = rich(1)
    expect(why(isle, { do: 'zone', use: 'zoo', squares: [squareAt(0, 3), squareAt(0, 2)] })).toBe('taken')
    expect(why(isle, { do: 'zone', use: 'zoo', squares: [squareAt(3, 2), squareAt(5, 2)] })).toBe('apart')
    expect(why(isle, { do: 'zone', use: 'zoo', squares: [3, 4, 5, 6].map((x) => squareAt(x, 2)) })).toBe('wide')
    // Looked at on the page, 2026-12-27: with the land on both sides of it his the road to the town ended at his fence.
    const [north, south] = [squareAt(9, 3), squareAt(9, 4)]
    expect(why(isle, { do: 'zone', use: 'zoo', squares: [north, south] })).toBe('road')
    const one = does(isle, { do: 'zone', use: 'zoo', squares: [squareAt(8, 3), north] }), id = one.areas.at(-1)!.id
    expect(moreFor(one, one.areas.at(-1)!)).not.toContain(south)
    expect(why(one, { do: 'moreLand', area: id, squares: [south] })).not.toBe('done')
    expect(why(one, { do: 'zone', use: 'zoo', squares: [squareAt(8, 4), south] })).toBe('road')
    expect(waysOn(one).roads.filter((r) => !r.hidden).some((r) => r.line.at(-1)!.x > 2400 || r.line[0]!.x > 2400), 'the road comes to the town').toBe(true)
    expect(why(isle, { do: 'zone', use: 'safari', squares: [squareAt(3, 2), squareAt(4, 2)] })).toBe('few')
    expect(why({ ...isle, cashM: 1 }, { do: 'zone', use: 'zoo', squares: [squareAt(3, 2), squareAt(4, 2)] })).toBe('cash')
    expect(landSays(isle, [squareAt(3, 2)]).uses.filter((u) => u.lacks === null).map((u) => u.use)).toEqual(['resort'])
  })

  it('may be one of twenty zoos, each with its own number and name', () => {
    let isle = rich(2)
    for (let i = 0; i < 20; i++) {
      const free = SQUARES.filter((q) => squareIs(q) === 'land' && !ownedBy(isle).has(q)), q = free.find((a) => colOf(a) < GRID.w - 1 && free.includes(a + 1))!
      isle = does(isle, { do: 'zone', use: 'zoo', squares: [q, q + 1], ...(i === 4 ? { name: 'Raptor Hill' } : {}) })
    }
    const zoos = isle.areas.slice(1)
    expect(new Set(zoos.map((a) => a.id)).size).toBe(20)
    expect(zoos.map((a) => areaName(isle, a.id)).slice(0, 6)).toEqual(['Zoo', 'Zoo 2', 'Zoo 3', 'Zoo 4', 'Raptor Hill', 'Zoo 6'])
    expect(new Set(zoos.map((a) => kindOf(a.id))).size, 'by the land under them').toBeGreaterThan(1)
    expect(readIsle(isle).areas).toHaveLength(21)
  })

  it('costs more toward the town and for each square he has', () => {
    const near = SQUARES.filter((q) => squareIs(q) === 'land' && fromTown(q) === 1), far = SQUARES.filter((q) => squareIs(q) === 'land' && fromTown(q) >= 7)
    expect(squareM(near[0]!, 0)).toBeGreaterThan(4 * squareM(far[0]!, 0))
    // Some twenty squares, a zoo of seven or eight zones, and the next costs more than three times the first.
    expect(squareM(far[0]!, 20)).toBeGreaterThan(3 * squareM(far[0]!, 0))
    const isle = rich(1), two = [squareAt(3, 2), squareAt(4, 2)], out = areaAct(isle, { do: 'zone', use: 'zoo', squares: two })
    expect(out.ok && out.priceM).toBeCloseTo(landSays(isle, two).landM + USE.zoo.houseM)
    expect(nextLandM(isle)).toBeLessThan(20)
  })
})

describe('more land and less', () => {
  const squares = [squareAt(3, 2), squareAt(4, 2)]
  const start = does(rich(3), { do: 'zone', use: 'zoo', squares }), id = start.areas.at(-1)!.id

  it('adds squares of its block, on which he can build at once, and none beyond it', () => {
    const more = moreFor(start, areaOf(start, id)!), beside = more.filter((q) => besides(q).some((n) => squares.includes(n))), farther = more.filter((q) => !beside.includes(q))
    expect(more).toHaveLength(4)
    const grown = does(start, { do: 'moreLand', area: id, squares: [beside[0]!] }), area = areaOf(grown, id)!
    expect(area.squares).toHaveLength(3)
    expect(spread(area.squares!).w * spread(area.squares!).h).toBeLessThanOrEqual(6)
    if (farther.length > 0) expect(why(start, { do: 'moreLand', area: id, squares: [farther[0]!] })).toBe('apart')
    expect(does(start, { do: 'moreLand', area: id, squares: more }).areas.at(-1)!.squares).toHaveLength(6)
    const b = blockOf(id), q = beside[0]!, first = cellOf((colOf(q) - b.x) * 10 + 4, (rowOf(q) - b.y) * 10 + 4)
    expect(inParcel(areaOf(start, id)!.site, first)).toBe(false)
    expect(inParcel(area.site, first)).toBe(true)
    expect(why(start, { do: 'moreLand', area: id, squares: [squareAt(9, 6)] })).toBe('far')
    expect(why(start, { do: 'moreLand', area: 'landing', squares: [more[0]!] })).toBe('far')
  })

  it('sells an empty square for half and one that is built on not at all; and a zone nobody has touched whole', () => {
    const more = moreFor(start, areaOf(start, id)!), extra = more.find((q) => [q - 1, q + 1, q - GRID.w, q + GRID.w].some((n) => squares.includes(n)))!, grown = does(start, { do: 'moreLand', area: id, squares: [extra] })
    const out = areaAct(grown, { do: 'lessLand', area: id, squares: [extra] })
    expect(out.ok && -out.priceM).toBeGreaterThan(squareM(extra, 0) * 0.49)
    expect(out.ok && areaOf(out.isle, id)!.squares).toEqual(squares)
    const cells = Array.from({ length: 600 }, (_, c) => c)
    let built: Isle | null = null
    for (const corner of cells) {
      const q = squareOfCell(xOf(corner), yOf(corner)), b = blockOf(id)
      if (squareAt(b.x + (q % 3), b.y + Math.floor(q / 3)) !== extra) continue
      const t = areaAct(grown, { do: 'site', area: id, action: { type: 'pen', species: 'gallimimus', corner, turn: 'north', fence: 'wire' } })
      if (t.ok) { built = t.isle; break }
    }
    expect(built, 'a pen on the new ground').not.toBeNull()
    expect(why(built!, { do: 'lessLand', area: id, squares: [extra] })).toBe('built')
    expect(why(start, { do: 'lessLand', area: id, squares: [squares[0]!] })).toMatch(/built|left/)
    const sold = areaAct(start, { do: 'lessLand', area: id, squares })
    expect(sold.ok && sold.isle.areas.map((a) => a.id)).toEqual(['landing'])
    expect(why(built!, { do: 'lessLand', area: id, squares: areaOf(built!, id)!.squares! })).toBe('built')
  })

  it('takes a name', () => {
    expect(areaName(does(start, { do: 'nameZone', area: id, name: ' Far Barn ' }), id)).toBe('Far Barn')
    expect(why(start, { do: 'nameZone', area: id, name: '   ' })).toBe('name')
  })
})

describe('the roads', () => {
  it('come to every zone and to the town, over nobody’s ground, and touching zones have none between them', () => {
    for (const seed of SEEDS) {
      let isle = rich(seed)
      const buys: readonly (readonly [Use, readonly (readonly [number, number])[]])[] = [['zoo', [[4, 2], [5, 2]]], ['stables', [[4, 1], [5, 1], [6, 1]]], ['hatchery', [[7, 5], [8, 5], [7, 6], [8, 6]]], ['resort', [[2, 6]]]]
      for (const [use, at] of buys) isle = does(isle, { do: 'zone', use, squares: at.map(([x, y]) => squareAt(x, y)) })
      const ways = waysOn(isle), zones = zonesOn(isle)
      for (const z of zones) {
        const way = ways.between('landing', z.id)
        expect(distance(way.at(-1)!, ways.halt(z.id)), `${z.id}, seed ${seed}`).toBeLessThan(0.01)
        expect(areaUnder(isle, ways.sits(z.id)), `${z.id}: where somebody sits, seed ${seed}`).toBeUndefined()
      }
      expect(ways.between('landing', 'town').length).toBeGreaterThan(3)
      for (const { line, hidden } of ways.roads) if (!hidden) for (let i = 1; i < line.length; i++) for (let k = 0; k <= 20; k++) {
        const p = { x: line[i - 1]!.x + ((line[i]!.x - line[i - 1]!.x) * k) / 20, z: line[i - 1]!.z + ((line[i]!.z - line[i - 1]!.z) * k) / 20 }
        expect(areaUnder(isle, p), `a road over ${JSON.stringify(p)}, seed ${seed}`).toBeUndefined()
        for (const dx of [-9, 9]) for (const dz of [-9, 9]) expect(areaUnder(isle, { x: p.x + dx, z: p.z + dz }), `its edge at ${JSON.stringify(p)}, seed ${seed}`).toBeUndefined()
      }
      expect(ways.steps('landing', zones[1]!.id)).toBe(1)
      expect(ways.steps(zones[1]!.id, zones[2]!.id)).toBe(1)
      expect(ways.steps('landing', zones[3]!.id)).toBeGreaterThan(2)
      expect(ways.steps(zones[3]!.id, zones[3]!.id)).toBe(0)
    }
  })
})

it('has an arch where his path runs from one zone into the next, and none where only one of them has a path', () => {
  // Two zoos side by side on open ground; a walk laid along the line between them on both sides by hand.
  const isle = does(does(rich(3), { do: 'zone', use: 'zoo', squares: [squareAt(3, 2), squareAt(4, 2)] }), { do: 'zone', use: 'zoo', squares: [squareAt(5, 2), squareAt(6, 2)] })
  const [a, b] = [isle.areas[1]!, isle.areas[2]!], walked = (id: HeartId, x: number, y: number): Isle['areas'][number] => {
    const area = areaOf(isle, id)!, o = blockOf(id), kind = area.site.kind.slice()
    kind[cellOf(x - o.x * 10, y - o.y * 10)] = KIND.path
    return { ...area, site: { ...area.site, kind } }
  }
  const one: Isle = { ...isle, areas: [isle.areas[0]!, walked(a.id, 49, 25), b] }, both: Isle = { ...isle, areas: [isle.areas[0]!, walked(a.id, 49, 25), walked(b.id, 50, 25)] }
  expect(crossingsOn(one).filter((c) => c.at.x === 1200 && c.at.z === 612)).toEqual([])
  const here = crossingsOn(both).filter((c) => !c.down && Math.abs(c.at.z - 612) < 13)
  expect(here).toHaveLength(1)
  expect(here[0]).toMatchObject({ a: { id: a.id }, b: { id: b.id }, at: { x: 1200 } })
  expect(landOf(a)).toBe(landOf({ id: a.id, land: a.land! }))
})

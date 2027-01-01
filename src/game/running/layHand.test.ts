/** "Path" and "Tunnel" in the garden's hand, which the zoo and the island share (the owner, 2026-12-30: "you should be able to build a path over a tunnel"). */
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { TUNNELS } from '../../core/data/frontBack.ts'
import { act } from '../../core/frontback/actions.ts'
import { reading } from '../../core/frontback/hand.ts'
import { KIND, W, cellOf, doorSquare, isPath, newFbPark, sideOf, xOf, yOf, type FbPark } from '../../core/frontback/park.ts'
import { bridgesOf } from '../../core/frontback/bridge.ts'
import { isBelow, mouthsOf, roundWay } from '../../core/frontback/ways.ts'
import { layPlan, wayNamed } from '../../core/view/layWay.ts'
import type { Run } from '../../core/running/state.ts'
import { createGardenHand, type GardenHand } from './gardenHand.ts'

/** As much of a page as the hand needs. */
function fakePage(): HTMLElement {
  const el = (): Record<string, unknown> => ({ style: {}, dataset: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, append() {}, prepend() {}, remove() {}, addEventListener() {}, removeEventListener() {}, setAttribute() {}, querySelector: () => null, querySelectorAll: () => [], contains: () => false, getBoundingClientRect: () => ({ width: 0, height: 0, x: 0, y: 0, left: 0, top: 0, right: 0, bottom: 0 }) })
  vi.stubGlobal('HTMLSelectElement', class {})
  vi.stubGlobal('document', { createElement: el, activeElement: null })
  vi.stubGlobal('innerWidth', 1280)
  vi.stubGlobal('innerHeight', 800)
  return el() as unknown as HTMLElement
}
const offered = TUNNELS.offered
beforeAll(() => { TUNNELS.offered = true })
afterAll(() => { TUNNELS.offered = offered })
afterEach(() => vi.unstubAllGlobals())

const pen = (from: FbPark, x: number, y: number, way: 'tunnel' | 'back'): FbPark => { const out = act(from, { type: 'pen', species: 'triceratops', corner: cellOf(x, y), turn: 'south', fence: 'wire', way }); if (!out.ok) throw new Error(JSON.stringify(out.refusal)); return out.park }
const meadow = (): FbPark => ({ ...newFbPark(1, Array.from({ length: 600 }, () => 'open' as const)), round: 5, cashM: 1000, sightlines: true })
/** A hand over a park, which its clicks change. */
function handOn(first: FbPark): { readonly hand: GardenHand; park(): FbPark; at(c: number): { x: number; z: number }; says(c: number): string } {
  let park = first
  const at = (c: number) => ({ x: (xOf(c) + 0.5) * 24, z: (yOf(c) + 0.5) * 24 }), hand = createGardenHand(fakePage(), {
    park: () => park, run: () => ({ park }) as unknown as Run, act(a) { const out = act(park, a); if (out.ok) park = out.park; return out.ok }, play() {}, screenOf: (x, z) => ({ x, y: z }), pageOf: (x, z) => ({ x, y: z }),
    moments: () => [], ground: () => 'zoo', look() {}, aside() {}, covered: () => false,
  })
  return { hand, park: () => park, at, says: (c) => hand.frame(at(c))!.lines.map((l) => l.text).join(' | ') }
}

describe('Path in the hand', () => {
  it('is first on the tray, and Tunnel beside it', () => {
    const { hand } = handOn(pen(meadow(), 8, 10, 'back'))
    expect(hand.shelf(null).tiles.slice(0, 2).map((t) => [t.name, t.price])).toEqual([['Path', '$200K'], ['Tunnel', '$300K']])
    TUNNELS.offered = false
    expect(hand.shelf(null).tiles.map((t) => t.name).filter((n) => n === 'Path' || n === 'Tunnel')).toEqual(['Path'])
    TUNNELS.offered = true
  })
  it('is pulled round a pen, says what that brings before it is laid, and goes back as it is pulled back', () => {
    const h = handOn(pen(meadow(), 8, 10, 'tunnel')), p = h.park().pens.at(-1)!, ring = roundWay(h.park(), p), order: number[] = []
    const next = (c: number): number[] => [c - 1, c + 1, c - W, c + W]
    // Round it from one end of the walk at its front to the other.
    const front = ring.findIndex((c) => isPath(h.park().kind[c]!)), way = [...ring.slice(front), ...ring.slice(0, front)].filter((c) => !isPath(h.park().kind[c]!))
    for (const c of way) if (!order.length || next(order.at(-1)!).includes(c)) order.push(c)
    expect(order.length).toBe(way.length)
    h.hand.hold('path')
    expect(h.hand.draws()).toBe(true)
    for (const c of order.slice(0, -1)) h.hand.drawn(h.at(c), false)
    expect(h.says(order.at(-2)!)).not.toContain('Walk all round')
    h.hand.drawn(h.at(order.at(-1)!), false)
    expect(h.says(order.at(-1)!)).toMatch(new RegExp(`Walk all round: ${p.name}, \\+\\d+ guests`))
    // Back by three squares, and on again.
    h.hand.drawn(h.at(order.at(-4)!), false)
    expect(h.says(order.at(-4)!)).not.toContain('Walk all round')
    for (const c of order.slice(-3)) h.hand.drawn(h.at(c), false)
    h.hand.drawn(h.at(order.at(-1)!), true)
    expect(reading(h.park()).pens.find((q) => q.pen.id === p.id)!.allRound).toBe(true)
    expect(h.hand.holding()).toBe('path')
  })
  it('a click lays the way to where he points, and Remove takes it up again', () => {
    const h = handOn(pen(meadow(), 8, 10, 'back')), was = h.park(), free = [...was.kind.keys()].filter((c) => was.kind[c] === 0 && !was.pens.some((q) => { const x = xOf(c) - xOf(q.corner), y = yOf(c) - yOf(q.corner); return x >= -2 && y >= -2 && x <= sideOf(q) + 1 && y <= sideOf(q) + 1 }))
    const to = free.find((c) => { const o = act(was, { type: 'walk', put: [c], take: [] }); return !o.ok && o.refusal.code === 'no-path' })!
    h.hand.hold('path')
    h.hand.click(h.at(to))
    expect(isPath(h.park().kind[to]!)).toBe(true)
    const laid = h.park().byHand!.walk
    h.hand.hold('take')
    expect(h.says(laid[0]!)).toContain('+$')
    h.hand.drawn(h.at(laid[0]!), false)
    h.hand.drawn(h.at(laid[0]!), true)
    expect(h.park().kind).toEqual(was.kind)
  })
})

// jobs-4, 2026-12-30 (c 71, c 74): "$2.0M" beside the yard, "$1.2M" on its staff path and $200K elsewhere, without a word why.
it('a path that goes over a staff path says what that costs, and one that does not says nothing of it', () => {
  const park = pen(meadow(), 8, 10, 'back'), h = handOn(park), lanes = [...park.kind.keys()].filter((c) => park.kind[c] === KIND.lane)
  h.hand.hold('path')
  let over = 0
  for (const c of [...park.kind.keys()].filter((c) => park.kind[c] === KIND.free || lanes.includes(c))) {
    const said = h.says(c), laid = h.hand.frame(h.at(c))!.works.map((m) => cellOf(Math.floor(m.x / 24), Math.floor(m.z / 24)))
    if (!said.startsWith('Path $')) continue
    const n = laid.filter((q) => lanes.includes(q)).length
    over += n
    // A bridge is promised where one will stand, and nowhere else (2026-12-30: "Bridge", and a flat walk lay across the road).
    const said_ = (re: RegExp): number => Number(re.exec(said)?.[1] ?? 0), up = said_(/Bridge over a staff path: \$(\d+)\.0M/), { out } = layPlan(park, 'path', [c])!
    expect(up + said_(/Over a staff path: \$(\d+)\.0M/)).toBe(n)
    expect(out.ok && laid.filter((q) => lanes.includes(q) && bridgesOf(out.park).has(q)).length).toBe(up)
  }
  expect(over).toBeGreaterThan(0)
})

// Player c, 2026-12-30: one pull from walk to walk lay along the top of the staff path for a stretch, each square at a bridge's price, and nobody could say whether the keepers still got through.
describe('a path pulled along a staff path', () => {
  /** A staff path of fourteen squares from the west to the east, with nothing beside it, and a walk over its western end's north. */
  const road = (): FbPark => {
    const park = meadow(), kind = park.kind.slice(), laneParent = park.laneParent.slice(), pathParent = park.pathParent.slice()
    for (let x = 8; x < 22; x++) { kind[cellOf(x, 8)] = KIND.lane; laneParent[cellOf(x, 8)] = -1 }
    for (let y = 3; y < 7; y++) { kind[cellOf(7, y)] = KIND.path; pathParent[cellOf(7, y)] = -1 }
    return { ...park, kind, laneParent, pathParent }
  }
  const pulled = (park: FbPark, points: readonly (readonly [number, number])[]) => {
    const h = handOn(park)
    h.hand.hold('path')
    for (const [x, y] of points) h.hand.drawn(h.at(cellOf(x, y)), false)
    const last = cellOf(...points.at(-1)!), says = h.says(last)
    h.hand.drawn(h.at(last), true)
    return { park: h.park(), says, last }
  }
  it('lies beside it, and comes over it once, straight, by one bridge at one price', () => {
    // Along the top of it for ten squares, and off it on the other side.
    const { park, says, last } = pulled(road(), [[7, 6], [8, 7], [9, 8], [18, 8], [19, 10]]), over = [...park.kind.keys()].filter((c) => park.kind[c] === KIND.under)
    expect(over).toHaveLength(1)
    expect(bridgesOf(park).get(over[0]!)).toMatchObject({ walk: 5, lane: 10, on: 0 })
    expect(isPath(park.kind[last]!)).toBe(true)
    expect(says).toContain('Bridge over a staff path: $1.0M')
    expect(says.match(/Bridge/g)).toHaveLength(1)
  })
  it('stays on its own side where he comes back to that, or lets go on the road', () => {
    for (const points of [[[7, 6], [8, 7], [9, 8], [18, 8], [19, 7]], [[7, 6], [8, 7], [9, 8], [18, 8]]] as const) {
      const { park, says } = pulled(road(), points)
      expect([...park.kind].filter((k) => k === KIND.under)).toEqual([])
      expect(says).toMatch(/^Path \$[\d.]+M$/)
    }
  })
  it('goes over it to a walk that lies beside it already', () => {
    const first = pulled(road(), [[7, 6], [8, 7], [18, 7]]).park, below = pulled(first, [[7, 6], [6, 6], [6, 10], [12, 10], [12, 9]]).park
    const { park, says } = pulled(below, [[12, 9], [12, 7]])
    expect(bridgesOf(park).has(cellOf(12, 8))).toBe(true)
    expect(says).toBe('Path $1.0M | Bridge over a staff path: $1.0M')
  })
  // One pull in eleven along a staff path laid nothing, and not a word: beside most of them lay a walk already (2026-12-31, tools/areas/pulls.ts).
  it('goes over it where he let go on it and a walk lies on his side already, and where nothing can be laid says so in red', () => {
    const walked = pulled(road(), [[7, 6], [8, 7], [18, 7]]).park, along = [[9, 8], [14, 8]] as const
    const { park, says, last } = pulled(walked, along)
    expect(bridgesOf(park).has(last) && isPath(park.kind[last + W]!)).toBe(true)
    expect(says).toBe('Path $1.2M | Bridge over a staff path: $1.0M')
    const shut = { ...walked, terrain: walked.terrain.map((t, c) => (yOf(c) === 9 ? 'ridge' as const : t)) }, h = handOn(shut)
    h.hand.hold('path')
    for (const [x, y] of along) h.hand.drawn(h.at(cellOf(x, y)), false)
    const now = h.hand.frame(h.at(last))!
    expect([now.lines.map((l) => [l.text, l.bad]), now.marks.every((m) => m.colour === '#ed4034') && now.marks.length > 0]).toEqual([[['Paths only cross a staff path.', true]], true])
    h.hand.drawn(h.at(last), true)
    expect(h.park()).toBe(shut)
  })
  it('goes over it where he points at it alone, down to the land beyond, and the mouse says then what stands there', () => {
    const { park, last } = pulled(road(), [[12, 8]])
    expect(isPath(park.kind[last + W]!) && isPath(park.kind[last - W]!)).toBe(true)
    expect(bridgesOf(park).has(last)).toBe(true)
    expect(wayNamed(park, last)?.[0]).toBe('Bridge over a staff path')
  })
})

it('a path through the edge of a lake goes round it, and through the middle of a broad one over the water', () => {
  const lake = (x0: number, x1: number, y0: number, y1: number): FbPark => {
    const park = meadow(), kind = park.kind.slice(), pathParent = park.pathParent.slice()
    for (let y = 6; y < 10; y++) { kind[cellOf(4, y)] = KIND.path; pathParent[cellOf(4, y)] = -1 }
    return { ...park, kind, pathParent, terrain: park.terrain.map((t, c) => (xOf(c) >= x0 && xOf(c) <= x1 && yOf(c) >= y0 && yOf(c) <= y1 ? 'water' : t)) }
  }
  const wet = (park: FbPark): number => { const h = handOn(park); h.hand.hold('path'); for (const x of [4, 18]) h.hand.drawn(h.at(cellOf(x, 8)), x === 18); return [...h.park().kind.keys()].filter((c) => isPath(h.park().kind[c]!) && park.terrain[c] === 'water').length }
  expect(wet(lake(8, 11, 7, 13))).toBe(0)
  expect(wet(lake(8, 11, 1, 15))).toBe(4)
})


// The same day (c 22, c 29): "brown paths" on the yard's card, and no word on a tunnel's mouth or a staff path.
it('a staff path, a mouth and the door in a pen have their names', () => {
  const park = pen(pen(meadow(), 8, 10, 'back'), 14, 10, 'tunnel'), door = doorSquare(park.pens.at(-1)!), mouth = mouthsOf(park)[0]!
  expect([door, mouth].map((c) => wayNamed(park, c)?.[0])).toEqual(['Tunnel', 'Tunnel'])
  expect(wayNamed(park, [...park.kind.keys()].find((c) => park.kind[c] === KIND.lane && c !== mouth)!)?.[0]).toBe('Staff path')
  expect([...park.kind.keys()].filter((c) => park.kind[c] === KIND.free || park.kind[c] === KIND.path).map((c) => wayNamed(park, c)).filter((n) => n !== null)).toEqual([])
  expect(wayNamed(pen(meadow(), 8, 10, 'back'), mouth)?.[0]).toBe('Staff path')
})

describe('Tunnel in the hand', () => {
  it('a click on a pen that has a staff path lays one to it, with its price before', () => {
    const h = handOn(pen(meadow(), 8, 10, 'back')), p = h.park().pens.at(-1)!, on = p.corner + W + 1
    h.hand.hold('tunnel')
    expect(h.says(on)).toMatch(/^Tunnel \$/)
    h.hand.click(h.at(on))
    expect(h.park().pens.at(-1)!.tunnel).toBe(true)
    // It has one now: there is nothing more to lay.
    expect(h.says(on)).toBe('')
  })
  it('says whom it would leave unfed before the last way to a pen is taken up', () => {
    const h = handOn(pen(meadow(), 8, 10, 'tunnel')), p = h.park().pens.at(-1)!, open = [...h.park().below!.keys()].find((c) => isBelow(h.park(), c) && h.park().kind[c] === 0)!
    h.hand.hold('take')
    expect(h.says(open)).toContain(`Leaves ${p.name} unfed.`)
    expect(h.says(open)).toMatch(/^Tunnel: \+\$/)
    // And it is seen as it is while he does (2026-12-30: "Remove" lay over a tunnel nobody saw).
    expect(h.hand.frame(h.at(open))!.digs).toBe(h.park())
    expect(h.hand.frame(h.at([...h.park().kind.keys()].find((c) => !isBelow(h.park(), c))!))!.digs).toBeUndefined()
    h.hand.click(h.at(open))
    expect(reading(h.park()).pens.find((q) => q.pen.id === p.id)!.kept).toBe(false)
    h.hand.hold('tunnel')
    expect(h.says(p.corner + W + 1)).toContain(`Feeds ${p.name}.`)
  })
})

/** "Path" and "Tunnel" in the garden's hand, which the zoo and the island share (the owner, 2026-12-30: "you should be able to build a path over a tunnel"). */
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { TUNNELS } from '../../core/data/frontBack.ts'
import { act } from '../../core/frontback/actions.ts'
import { reading } from '../../core/frontback/hand.ts'
import { KIND, W, cellOf, doorSquare, isPath, newFbPark, sideOf, xOf, yOf, type FbPark } from '../../core/frontback/park.ts'
import { isBelow, mouthsOf, roundWay } from '../../core/frontback/ways.ts'
import { wayNamed } from '../../core/view/layWay.ts'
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
  const said = lanes.map((c) => h.says(c)).filter((s) => s.startsWith('Path $'))
  expect(said.length).toBeGreaterThan(0)
  for (const s of said) expect(s).toMatch(/^Path \$[\d.]+M \| Bridge over a staff path: \$\d\.0M/)
  expect([...park.kind.keys()].filter((c) => park.kind[c] === KIND.free).map((c) => h.says(c)).some((s) => /^Path \$\d+K$/.test(s))).toBe(true)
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

/** The walk and the tunnel he lays himself (the owner, 2026-12-30: "you should be able to build a path over a tunnel"; and tunnels lay themselves, and he can lay them too). */
import { describe, expect, it } from 'vitest'
import { ALL_ROUND, DIG, LAY } from '../data/frontBack.ts'
import { playIsle } from '../areas/play.ts'
import { lent } from '../areas/site.ts'
import { landingZoo } from '../areas/zoo.ts'
import { counting } from '../keep/keep.ts'
import { parkShape } from '../keep/parkShape.ts'
import { createRng } from '../rng.ts'
import { layPlan, liftPlan } from '../view/layWay.ts'
import { LAY_SAYS } from '../view/runWords.ts'
import { act, type Action, type Outcome } from './actions.ts'
import { W, cellOf, doorOf, doorSquare, isLane, isPath, newFbPark, penById, penEnds, type FbPark } from './park.ts'
import { reading } from './hand.ts'
import { isBelow, ledBelow, roundWay } from './ways.ts'

const meadow = (terrain = Array.from({ length: 600 }, () => 'open' as 'open' | 'water')): FbPark => ({ ...newFbPark(1, terrain), round: 5, cashM: 1e4, sightlines: true })
const does = (park: FbPark, a: Action): FbPark => { const out = act(park, a); if (!out.ok) throw new Error(`${a.type}: ${JSON.stringify(out.refusal)}`); return out.park }
const refused = (out: Outcome): string | null => (out.ok ? null : out.refusal.code)
const pen = (x: number, y: number, way: 'tunnel' | 'back' = 'tunnel'): Action => ({ type: 'pen', species: 'triceratops', corner: cellOf(x, y), turn: 'south', fence: 'wire', way })
const last = (park: FbPark) => park.pens.at(-1)!
const read = (park: FbPark, id = last(park).id) => reading(park).pens.find((p) => p.pen.id === id)!
/** Squares in a row on from a walk of the park, with as many free beside them on one side, and beside no other walk. */
const freeBy = (park: FbPark, n: number): { readonly row: number[]; readonly side: number } => {
  const free = (c: number): boolean => c >= 0 && c < 600 && park.kind[c] === 0, off = (a: number, b: number): number => Math.max(Math.abs((a % W) - (b % W)), Math.abs(Math.floor(a / W) - Math.floor(b / W)))
  for (let c = 0; c < 600; c++) if (isPath(park.kind[c]!)) for (const d of [1, -1, W, -W]) for (const side of Math.abs(d) === 1 ? [W, -W] : [1, -1]) {
    const row = Array.from({ length: n }, (_, i) => c + d * (i + 1)), all = [...row, ...row.map((q) => q + side)]
    if (all.every(free) && all.every((q) => off(c, q) <= n) && all.slice(1).every((q) => ![q + 1, q - 1, q + W, q - W].some((b) => isPath(park.kind[b] ?? 0)))) return { row, side }
  }
  throw new Error('no room')
}
const rowFrom = (park: FbPark, n: number): number[] => freeBy(park, n).row

describe('a walk laid by hand', () => {
  const bare = meadow(), { row, side } = freeBy(bare, 4)
  it('costs what a walk costs, and each square lies beside what is there or the one before it', () => {
    const out = act(bare, { type: 'walk', put: row, take: [] })
    if (!out.ok) throw new Error('refused')
    expect(out.priceM).toBeCloseTo(4 * LAY.path.open, 9)
    expect(row.every((c) => isPath(out.park.kind[c]!))).toBe(true)
    expect(refused(act(bare, { type: 'walk', put: row.slice(1), take: [] }))).toBe('no-path')
    expect(refused(act(out.park, { type: 'walk', put: [row[0]!], take: [] }))).toBe('occupied')
  })
  it('goes over a tunnel as over any ground, and a tunnel under it', () => {
    const with_ = does(bare, pen(8, 10)), over = [...with_.below!.keys()].filter((c) => isBelow(with_, c) && with_.kind[c] === 0)
    expect(over.length).toBeGreaterThan(0)
    // From the nearest walk to a square over the tunnel: the rules lay the way square by square.
    const target = over.at(-1)!, way: number[] = []
    for (const [x, y] of [[1, 0], [0, 1], [-1, 0], [0, -1]] as const) { let c = target; const line = [c]; for (let n = 0; n < 20 && way.length === 0; n++) { const next = cellOf((c % W) + x, Math.floor(c / W) + y); if (next < 0 || (with_.kind[next] !== 0 && !isPath(with_.kind[next]!))) break; if (isPath(with_.kind[next]!)) { way.push(...line.reverse()); break } line.push(next); c = next } }
    expect(way.length).toBeGreaterThan(0)
    const out = act(with_, { type: 'walk', put: way, take: [] })
    if (!out.ok) throw new Error(JSON.stringify(out.refusal))
    expect(out.priceM).toBeCloseTo(way.length * LAY.path.open, 9)
    expect(out.park.below).toEqual(with_.below)
    expect(read(out.park).kept).toBe(true)
  })
  // "No path can reach it." was said there, and one could (2027-01-01).
  it('is laid nowhere where he keeps to a staff path from end to end, and the hand says that paths only cross one', () => {
    // Rock on both sides of the staff path: a bridge over it has nowhere to go.
    const dry = does(meadow(), pen(18, 4, 'back')), lane = Array.from(dry.kind.keys()).filter((c) => isLane(dry.kind[c]!) && !isPath(dry.kind[c]!)), wet = new Set(lane.flatMap((c) => [c + 1, c - 1, c + W, c - W]).filter((c) => dry.kind[c] === 0))
    const park: FbPark = { ...dry, terrain: dry.terrain.map((t, c) => (wet.has(c) ? 'ridge' : t)) }, pulls = lane.flatMap((c) => [[c], ...(lane.includes(c + W) ? [[c, c + W]] : []), ...(lane.includes(c + 1) ? [[c, c + 1]] : [])]), none = pulls.map((p) => layPlan(park, 'path', p)!).filter((l) => l.action.type === 'walk' && !l.action.put.length)
    expect(none.length).toBeGreaterThan(3)
    for (const l of none) expect(l.lines).toMatchObject([{ text: LAY_SAYS.along, bad: true }])
  })
  it('closes the way round a pen served from below, and the pen has what that brings', () => {
    const with_ = does(bare, pen(8, 10)), p = last(with_), ring = roundWay(with_, p).filter((c) => !isPath(with_.kind[c]!)), order: number[] = []
    // On from the walk at its front, both ways round.
    while (order.length < ring.length) { const next = ring.find((c) => !order.includes(c) && [c - 1, c + 1, c - W, c + W].some((n) => order.includes(n) || isPath(with_.kind[n]!))); if (next === undefined) throw new Error('it does not hang together'); order.push(next) }
    const short = does(with_, { type: 'walk', put: order.slice(0, -1), take: [] }), whole = does(short, { type: 'walk', put: order.slice(-1), take: [] })
    expect([read(short, p.id).allRound, read(whole, p.id).allRound]).toEqual([false, true])
    expect(read(whole, p.id).guests / read(with_, p.id).guests).toBeCloseTo(1 + ALL_ROUND.whole, 1)
  })
  it('is taken up for half, what hangs beyond it goes with it or finds another way, and nobody loses his only one', () => {
    const laid = does(bare, { type: 'walk', put: row, take: [] }), end = act(laid, { type: 'walk', put: [], take: [row[3]!] }), mid = act(laid, { type: 'walk', put: [], take: [row[1]!] })
    if (!end.ok || !mid.ok) throw new Error('refused')
    expect(end.priceM).toBeCloseTo(-LAY.path.open * DIG.backGives, 9)
    expect(row.map((c) => isPath(end.park.kind[c]!))).toEqual([true, true, true, false])
    expect(row.map((c) => isPath(mid.park.kind[c]!))).toEqual([true, false, false, false])
    expect(mid.priceM).toBeCloseTo(-3 * LAY.path.open * DIG.backGives, 9)
    // Joined at both ends it stays but for that square.
    const loop = does(laid, { type: 'walk', put: [row[3]! + side, row[2]! + side, row[1]! + side, row[0]! + side], take: [] }), cut = does(loop, { type: 'walk', put: [], take: [row[1]!] })
    expect(row.map((c) => isPath(cut.kind[c]!))).toEqual([true, false, true, true])
    // The walk that came with the zoo is not his.
    expect(refused(act(laid, { type: 'walk', put: [], take: [2 * row[0]! - row[1]!] }))).toBe('same')
    // A pen whose guests come over it, and no other way, keeps it.
    const tries = Array.from({ length: 600 }, (_, corner) => corner).flatMap((corner) => { const out = act(laid, { type: 'pen', species: 'gallimimus', corner, turn: 'north', fence: 'wire' }); return out.ok ? [out.park] : [] })
    const over = tries.find((p) => { let c = penEnds(last(p)).front; while (c >= 0 && !row.includes(c)) c = p.pathParent[c]!; return c >= 0 })!
    expect(refused(act(over, { type: 'walk', put: [], take: [row[0]!] }))).toBe('no-path')
  })
  it('stays when the pen it runs along is sold', () => {
    const with_ = does(bare, pen(8, 10)), p = last(with_), next = roundWay(with_, p).find((c) => !isPath(with_.kind[c]!) && [c - 1, c + 1, c - W, c + W].some((n) => isPath(with_.kind[n]!)))!
    const laid = does(with_, { type: 'walk', put: [next], take: [] }), sold = does(laid, { type: 'sell', id: p.id })
    expect(isPath(sold.kind[next]!)).toBe(true)
  })
})

describe('a tunnel dug by hand', () => {
  const bare = meadow(), lab = doorOf(bare.buildings.find((b) => b.kind === 'lab')!), step = [1, -1, W, -W].find((d) => [1, 2, 3, 4].every((n) => bare.terrain[lab + d * n] === 'open' && Math.abs(((lab + d * n) % W) - (lab % W)) <= 4))!, row = [1, 2, 3, 4].map((n) => lab + step * n)
  it('begins at a yard\'s door or at a tunnel, costs what one costs, and stays though nothing hangs on it', () => {
    const out = act(bare, { type: 'dig', put: row, take: [] })
    if (!out.ok) throw new Error(JSON.stringify(out.refusal))
    expect(out.priceM).toBeCloseTo(4 * DIG.squareM, 9)
    expect(row.every((c) => ledBelow(out.park)[c] === 1)).toBe(true)
    expect(out.park.kind).toEqual(bare.kind)
    expect(refused(act(bare, { type: 'dig', put: row.slice(1), take: [] }))).toBe('no-lane')
    // Something is set down and sold again: his tunnel lies there still.
    const after = does(does(out.park, pen(8, 10)), { type: 'sell', id: out.park.nextId })
    expect(row.every((c) => isBelow(after, c))).toBe(true)
  })
  it('is joined by the next pen where it is nearer', () => {
    const plain = act(bare, pen(8, 10)), dug = does(bare, { type: 'dig', put: row, take: [] })
    if (!plain.ok) throw new Error('refused')
    const joined = act(dug, pen(8, 10))
    if (!joined.ok) throw new Error('refused')
    expect(joined.laid.tunnel!.length).toBeLessThanOrEqual(plain.laid.tunnel!.length)
    expect(read(joined.park).kept).toBe(true)
  })
  it('goes through no water, and not before there are keepers', () => {
    const wet = meadow(Array.from({ length: 600 }, (_, c) => (c === row[1] ? 'water' as const : 'open' as const)))
    expect(refused(act(wet, { type: 'dig', put: row, take: [] }))).toBe('ground')
    expect(refused(act({ ...bare, round: 0 }, { type: 'dig', put: row, take: [] }))).toBe('not-yet')
  })
  it('taken up from a pen leaves it unfed, and a tunnel to it is dug again', () => {
    const with_ = does(bare, pen(8, 10)), p = last(with_), before = with_.below![doorSquare(p)]!
    const cut = act(with_, { type: 'dig', put: [], take: [before] })
    if (!cut.ok) throw new Error(JSON.stringify(cut.refusal))
    expect(cut.priceM).toBeLessThan(0)
    expect([penById(cut.park, p.id)!.tunnel, read(cut.park, p.id).kept]).toEqual([true, false])
    const again = act(cut.park, { type: 'tunnel', id: p.id })
    if (!again.ok) throw new Error(JSON.stringify(again.refusal))
    expect(read(again.park, p.id).kept).toBe(true)
    expect(refused(act(again.park, { type: 'tunnel', id: p.id }))).toBe('same')
  })
})

// Asked by machine (tools/areas/advice.ts --tunnels, 2026-12-30): 33 animals of sixteen islands went hungry with tunnels where 9 did without, and no yard helped them: its mouth hung on nothing.
it('a yard set down for an animal that is served from below and goes hungry digs to it by itself, for what that costs', () => {
  const bare = meadow(), far = Array.from({ length: 600 }, (_, corner) => corner).reverse().flatMap((corner) => { const out = act(bare, { type: 'pen', species: 'velociraptor', corner, turn: 'south', fence: 'wire', way: 'tunnel' }); return out.ok && !read(out.park).kept && read(out.park).seen ? [out.park] : [] })[0]!
  const yards = Array.from({ length: 600 }, (_, corner) => corner).flatMap((corner) => (['back', 'tunnel'] as const).flatMap((way) => { const out = act(far, { type: 'building', kind: 'yard', corner, turn: 'south', way }); return out.ok ? [{ way, out }] : [] }))
  const fed = yards.filter(({ out }) => read(out.park, last(far).id).kept)
  expect(new Set(fed.map((f) => f.way))).toEqual(new Set(['back', 'tunnel']))
  const { out } = fed.find((f) => f.way === 'back')!
  expect(out.laid.tunnelM).toBeCloseTo(out.laid.tunnel!.length * DIG.squareM, 9)
  expect(out.priceM).toBeGreaterThan(out.laid.tunnelM! + 5.9)
  // One too far off digs nothing.
  expect(yards.some(({ way, out: o }) => way === 'back' && o.laid.tunnel === undefined && !read(o.park, last(far).id).kept)).toBe(true)
})

/**
 * Found by laying, taking up, building and selling at random (2026-12-30): a yard's door and the first square of a tunnel dug on from it had pointed at each other, and staff path laid over the bit before a yard that is joined from
 * below had become a walk for guests; and a walk was taken up whose far end hung on the arch to the next zone alone, with a pen on it.
 */
it('whatever he lays, takes up, builds and sells, every square leads home, and no pen loses its guests by a walk he takes up', () => {
  const lost = (parent: Int16Array): number => { let n = 0; for (let c = 0; c < 600; c++) if (parent[c] !== -2) { let at = c, k = 0; while (at >= 0 && k++ < 700 && parent[at] !== -2) at = parent[at]!; if (at !== -1) n++ } return n }
  const { isle } = playIsle(3, landingZoo(3), 'sensible', 12, { keepers: 'tunnel' })
  let acts = 0
  for (const area of isle.areas) {
    const rng = createRng(3).fork(area.id)
    let park: FbPark = { ...lent(area), cashM: 500 }
    expect([lost(park.pathParent), lost(park.laneParent), park.below ? lost(park.below) : 0], area.id).toEqual([0, 0, 0])
    for (let n = 0; n < 90; n++) {
      const c = rng.int(600), what = rng.int(6), line = [c, c + 1, c + 2, c + 3].filter((q) => q < 600), his = [...(park.byHand?.walk ?? []), ...(park.walks ?? []), ...(park.below ? [...park.below.keys()].filter((q) => isBelow(park, q)) : [])]
      const a: Action | undefined = what < 2 ? layPlan(park, 'path', line)?.action : what === 2 ? layPlan(park, 'tunnel', line)?.action : what < 5 ? liftPlan(park, his.length ? [his[rng.int(his.length)]!] : [])?.action : { type: 'building', kind: 'yard', corner: c, turn: 'south' }
      const out = a && act(park, a)
      if (!out?.ok) continue
      acts++
      const now = out.park, had = new Set(reading(park).pens.filter((p) => p.seen).map((p) => p.pen.id)), says = `${area.id} ${n} ${JSON.stringify(a)}`
      expect([lost(now.pathParent), lost(now.laneParent), now.below ? lost(now.below) : 0], says).toEqual([0, 0, 0])
      expect([...now.kind.keys()].filter((q) => isPath(now.kind[q]!) !== (now.pathParent[q] !== -2) || isLane(now.kind[q]!) !== (now.laneParent[q] !== -2)), says).toEqual([])
      if (a!.type === 'walk') expect(reading(now).pens.filter((p) => !p.seen && had.has(p.pen.id)), says).toEqual([])
      park = now
    }
  }
  expect(acts).toBeGreaterThan(60)
}, 240_000)

it('is kept', () => {
  const bare = meadow(), park = does(does(bare, { type: 'walk', put: rowFrom(bare, 2), take: [] }), pen(8, 10))
  expect(parkShape.read(JSON.parse(JSON.stringify(parkShape.write(park))), counting(1)).byHand).toEqual(park.byHand)
  expect(parkShape.read(JSON.parse(JSON.stringify(parkShape.write(bare))), counting(1)).byHand).toBeUndefined()
})

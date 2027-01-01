/**
 * day-4, 2026-12-26 (D120): "Build it $46.2M", bright, with $47.8M in hand, was refused twice with a noise and no word. His coaster's glass ran too near under his
 * own gondola's cable: the rules asked that of the whole park after the order, and neither the hand that laid the track nor its card did. What a ride's own check
 * takes the rules take, whatever stands there already.
 */
import { describe, expect, it } from 'vitest'
import { createRng } from '../rng.ts'
import { act, type Action } from './actions.ts'
import { LINE } from '../data/gondola.ts'
import { lineWays } from './tunnel.ts'
import { runFor } from './coaster.ts'
import { ropeAt, ropeOf } from './line.ts'
import { bridgesOf } from './bridge.ts'
import { crossedBy, crossesOf, overFault, stationCells, stood, trackFault } from './coasterAct.ts'
import { nextPieces, wayHome, type Half } from './coasterWay.ts'
import { cableFault, lineFault, linesClear, postCells, stationSpots } from './lineAct.ts'
import { towersToward } from './lineWay.ts'
import { TRACK_SLACK, cabinsOver, cableBy, cableOver } from './overhead.ts'
import { KIND, cellOf, isPath, newFbPark, sideOf, xOf, yOf, type FbPark, type LinePost, type TrackNode } from './park.ts'
import { glassTo, mouthsTo } from './tunnelWay.ts'

const flat = (): FbPark => ({ ...newFbPark(1, Array.from({ length: 600 }, () => 'open' as const)), round: 5, cashM: 1e6 })
const done = (p: FbPark, a: Action): FbPark => { const out = act(p, a); if (!out.ok) throw new Error(JSON.stringify(out.refusal)); return { ...out.park, cashM: 1e6 } }
const station = (x: number, y: number): LinePost => ({ what: 'station', corner: cellOf(x, y), turn: 'south', door: cellOf(x + 1, y + 2) })
const mast = (x: number, y: number, high = false): LinePost => ({ what: 'mast', cell: cellOf(x, y), high })
const pens = (): FbPark => {
  let p = flat()
  for (const [species, x, y] of [['triceratops', 6, 5], ['gallimimus', 12, 5], ['triceratops', 17, 5]] as const) p = done(p, { type: 'pen', species, corner: cellOf(x, y), turn: 'south', fence: 'wire' })
  return p
}
/** The three pens under a low cable of his own. */
const hung = (): FbPark => done(pens(), { type: 'line', do: 'lay', id: null, ring: false, posts: [station(3, 6), mast(11, 6), mast(16, 6), station(22, 6)] })
const middle = (p: FbPark['pens'][number]): { readonly x: number; readonly y: number } => ({ x: xOf(p.corner) + sideOf(p) / 2, y: yOf(p.corner) + sideOf(p) / 2 })

/** Rides drawn as the hand draws them; those their own check takes and the rules do not, by the code. */
function refusedAllTheSame(park: FbPark, rides: number, seed: number): { readonly taken: number; readonly refused: readonly string[]; readonly laid: readonly FbPark[] } {
  const rng = createRng(seed), spots = stationSpots(park), any = <T>(of: readonly T[]): T => of[rng.int(of.length)]!, refused: string[] = [], laid: FbPark[] = []
  let taken = 0
  const ask = (a: Action): void => { taken++; const out = act(park, a); if (out.ok) laid.push(out.park); else refused.push(JSON.stringify(out.refusal)) }
  for (let k = 0; k < rides * 3; k++) {
    const a = any(spots).post, b = any(spots).post, through = mouthsTo(park, a, middle(any(park.pens)), false, -1, [a])
    if ('code' in through) continue
    const on = towersToward(park, through.add.at(-1)!, b, false, -1, [a, ...through.add]), posts = on && [a, ...through.add, ...on, b]
    if (posts && !lineFault(park, posts, false)) ask({ type: 'line', do: 'lay', id: null, posts, ring: false })
  }
  for (let k = 0; k < rides; k++) {
    const { corner, turn, door } = any(spots).post, st = { corner, turn, door, flip: k % 2 === 0 }, on = stood(park, st)
    if ('code' in on) continue
    let h: Half = { station: st, before: [], after: [], of: on.id }
    const go = (add: readonly TrackNode[] | null): void => { if (add?.length) h = { ...h, before: [...h.before, ...add] } }
    for (let i = 0; i < 3; i++) { const next = nextPieces(on.park, h, 4).filter((n) => !n.closes); if (next.length) go([any(next).to]) }
    const through = glassTo(on.park, h, middle(any(park.pens)))
    if (!('code' in through)) go(through)
    const home = h.before.length ? wayHome(on.park, h) : null, track = home && [...h.before, ...home]
    if (track && !trackFault(on.park, st, track, on.id).fault) ask({ type: 'coaster', do: 'lay', id: null, station: st, track })
  }
  return { taken, refused, laid }
}

/** The least a cabin's floor is over the rails it hangs over, metres, of the rides of a park; Infinity where none does. */
function leastOver(park: FbPark): number {
  let least = Infinity
  for (const c of park.coasters ?? []) {
    const own = new Set(stationCells(c.station)), rails = crossesOf(runFor(c)!.points).filter((o) => !o.glass && !own.has(o.cell))
    for (const l of park.lines ?? []) for (const f of cabinsOver(park, l)) for (const o of rails) if (o.cell === f.cell && f.high > o.low) least = Math.min(least, f.low - o.high)
  }
  return least
}

// R444: from the front seat of day-3b's Big Snowdrop the cable of its gondola came at his eyes. That one stands since before there was a rule; the rule let a floor come to 2.3 m over the rails.
describe('a cabin over a track', () => {
  const least = (m: number, refused: boolean): void => { if (refused) expect(m).toBeLessThan(4); else expect(m).toBeGreaterThanOrEqual(4 - 1e-6) }
  it('leaves four metres to whoever sits in the train, where the track is laid last', () => {
    const park = done(flat(), { type: 'line', do: 'lay', id: null, ring: false, posts: [station(3, 8), mast(9, 9, true), mast(15, 9, true), station(20, 8)] }), floor = cabinsOver(park, park.lines![0]!).find((f) => f.cell === cellOf(12, 9))!.low
    for (const under of [2.4, 3, 3.6, 3.9, 4.05, 4.5, 6]) {
      const rails = Array.from({ length: 41 }, (_, i) => ({ x: 12.5, y: 7 + i / 10, h: floor - under, s: i / 10 }))
      least(under, overFault(park, crossesOf(rails as never), -1, crossedBy(park, -1), TRACK_SLACK)?.code === 'low')
    }
  })
  // 2026-12-28, by tools/play/struck: where a mouth stands within a large pen the glass goes on to the fence and climbs with its cable. A track there was told of the cabins alone, and its train went through the glass.
  it('and none goes through glass that climbs', () => {
    const large = done(done(flat(), { type: 'pen', species: 'stegosaurus', corner: cellOf(5, 6), turn: 'south', fence: 'electric' }), { type: 'pen', species: 'stegosaurus', corner: cellOf(16, 6), turn: 'south', fence: 'electric' })
    const high = (p: FbPark) => (p.lines ?? []).flatMap((l) => lineWays(p, l)).flatMap((w) => w.way.filter((q) => q.h > 4.8)), park = refusedAllTheSame(large, 60, 3).laid.find((p) => high(p).length > 0)!
    for (const q of high(park)) for (const [dx, dy] of [[1, 0], [0, 1], [0.7, 0.7], [0.7, -0.7]] as const) {
      const at = (over: number) => overFault(park, crossesOf(Array.from({ length: 21 }, (_, i) => ({ x: q.x + (dx * (i - 10)) / 20, y: q.y + (dy * (i - 10)) / 20, h: q.h + over, s: i / 20 })) as never), -1, crossedBy(park, -1), TRACK_SLACK)
      // Over the cabins by enough, and a man's height under the crown of the glass.
      expect(at(6.4), `floor at ${q.h.toFixed(1)}`).toMatchObject({ code: 'low', by: park.lines![0]!.id })
    }
    expect(high(park).length).toBeGreaterThan(2)
  }, 60_000)
  // Rails that lie over the corner between four squares are known by that corner alone.
  it('and over a corner between squares, whichever way the rails cross it', () => {
    const [from, to] = [mast(9, 9, true), mast(15, 12)], park: FbPark = { ...flat(), lines: [{ id: 900, posts: [from, to], ring: false, cabins: 1, cabin: 'closed' } as never] }, rope = ropeOf(park, { posts: [from, to], ring: false })
    let asked = 0
    for (let x = 10; x < 15; x++) for (let y = 10; y < 13; y++) {
      const near = Array.from({ length: 200 }, (_, i) => ropeAt(rope, (rope.long * i) / 199)).reduce((p, q) => (Math.hypot(q.x - x, q.y - y) < Math.hypot(p.x - x, p.y - y) ? q : p)), floor = near.h - LINE.hangM
      if (Math.hypot(near.x - x, near.y - y) > 0.25) continue
      for (const hand of [1, -1]) for (const h of [floor - 3, floor, floor + 3]) {
        const rails = crossesOf(Array.from({ length: 5 }, (_, i) => ({ x: x + (i - 2) / 20, y: y + (hand * (i - 2)) / 20, h, s: i / 10 })) as never).filter((o) => o.cell < 0)
        asked++
        expect(overFault(park, rails, -1, crossedBy(park, -1), TRACK_SLACK)?.code, `corner ${x},${y}, rails at ${h.toFixed(1)}, floor at ${floor.toFixed(1)}`).toBe('low')
      }
    }
    expect(asked).toBeGreaterThan(5)
  })
  it('and where the cable is', () => {
    let let_ = 0, refused = 0
    for (const p of refusedAllTheSame(pens(), 30, 6).laid.filter((q) => q.coasters?.length)) for (let y = 3; y < 17; y++) for (const x of [4, 9, 14]) {
      const posts = [mast(x, y, true), mast(x + 5, y, true)] as const, m = leastOver({ ...p, lines: [{ id: 900, posts, ring: false, cabins: 1, cabin: 'closed' } as never] })
      if (cableFault({ ...p, lines: [] }, ...posts)) refused++
      else if (m < Infinity) { let_++; expect(m).toBeGreaterThanOrEqual(4 - 1e-6) }
    }
    expect([let_ > 0, refused > 0]).toEqual([true, true])
  }, 60_000)
})

describe('a ride drawn under what passes there already', () => {
  it('is refused by its own check, and never by the rules alone', () => {
    const { taken, refused } = refusedAllTheSame(hung(), 48, 3)
    expect(taken).toBeGreaterThan(20)
    expect(refused).toEqual([])
  }, 60_000)

  it('never sets a tower for its glass on its own station (day-4, D123: "something stands here" at eight places, and it was the first tower all along)', () => {
    const park = pens()
    let set = 0
    for (const { post } of stationSpots(park)) for (const p of park.pens) {
      const through = mouthsTo(park, post, middle(p), false, -1, [post])
      if ('code' in through) continue
      set++
      const own = new Set(postCells(post))
      expect(through.add.flatMap(postCells).filter((c) => own.has(c))).toEqual([])
      if (set > 150) return
    }
    expect(set).toBeGreaterThan(20)
  }, 60_000)

  it('names the cable that hangs too low over the glass', () => {
    const park = hung(), under = cellOf(9, 6), no = cableOver(park, [under])
    expect(no).toEqual({ code: 'glass', why: 'cable', cell: under })
    expect(cableBy(park, under)).toBe(park.lines![0]!.name)
    // High towers leave room for it.
    const between = cellOf(13, 6), high = done(pens(), { type: 'line', do: 'lay', id: null, ring: false, posts: [station(3, 6), mast(11, 6, true), mast(16, 6, true), station(22, 6)] })
    expect(cableOver(park, [between])?.code).toBe('glass')
    expect(cableOver(high, [between])).toBeNull()
  })

  it('does not refuse what is built now for a cable that was wrong before it', () => {
    // A lane has come under it since, as a letter lays them all at once.
    const park = hung(), l = park.lines![0]!, a = l.posts[0]!, b = l.posts[1]!, cell = cellOf(9, 6), house = { ...park, kind: park.kind.slice(), owner: park.owner.slice(), buildings: [...park.buildings, { id: 77, kind: 'yard' as const, corner: cell, turn: 'south' as const, armoury: false, weapons: 0 }] }
    house.kind[cell] = 5
    house.owner[cell] = 77
    if (!cableFault(house, a, b)) throw new Error('the cable is not wrong here')
    expect(linesClear(house)?.code).toBe('under-line')
    expect(linesClear(house, house)).toBeNull()
    expect(linesClear(house, park)?.code).toBe('under-line')
  })
})

/**
 * Two rides of the forty kept parks went through a bridge of planks that had come after them (tools/play/struck.test.ts, 2026-12-31): the bridge did not know of the ride over it, nor the ride of the bridge.
 */
it('a gondola does not come back low over its own glass, and its hand knows that before the act does', () => {
  const mouth = (x: number, y: number): LinePost => ({ what: 'mouth', cell: cellOf(x, y) }), park = pens(), posts = (high: boolean): LinePost[] => [station(13, 15), mast(14, 10, true), mouth(16, 8), mouth(21, 5), mast(21, 4, high), mast(15, 6, high), mast(10, 11, high), station(6, 15)]
  for (const high of [false, true]) {
    const fault = lineFault(park, posts(high), false), out = act(park, { type: 'line', do: 'lay', id: null, ring: false, posts: posts(high) })
    expect([high, fault?.code ?? null, out.ok]).toEqual([high, high ? null : 'house', high])
  }
})

describe('a footbridge and a ride over it', () => {
  const walk = (p: FbPark, ...put: number[]): FbPark => done(p, { type: 'walk', put: put.filter((c) => !isPath(p.kind[c]!)), take: [] })
  /** Three pens with a staff path from the west to the east below them, and a walk over it at every third square. */
  const crossed = (): FbPark => {
    const p = pens(), kind = p.kind.slice(), laneParent = p.laneParent.slice(), pathParent = p.pathParent.slice(), at = [3, 6, 9, 12, 15, 18, 21, 24]
    for (let x = 1; x < 29; x++) { kind[cellOf(x, 12)] = KIND.lane; laneParent[cellOf(x, 12)] = -1; kind[cellOf(x, 14)] = KIND.path; pathParent[cellOf(x, 14)] = -1 }
    return at.reduce<FbPark>((q, x) => walk(q, cellOf(x, 13), cellOf(x, 12), cellOf(x, 11)), { ...p, kind, laneParent, pathParent })
  }
  it('stands as it did under every ride that can be laid over it, and no ride that its hand takes is refused for it', () => {
    const park = crossed(), had = [...bridgesOf(park).keys()], over = (p: FbPark): number => had.filter((c) => crossedBy(p, -1).has(c)).length
    const { taken, refused, laid } = refusedAllTheSame(park, 40, 3)
    expect(had.length).toBeGreaterThan(7)
    expect([taken > 20, refused]).toEqual([true, []])
    expect(laid.reduce((n, p) => n + over(p), 0)).toBeGreaterThan(10)
    for (const p of laid) expect(had.filter((c) => p.kind[c] === KIND.under && !bridgesOf(p).has(c))).toEqual([])
  })
  it('does not rise into the room of a ride that is there first: the walk goes over the staff path flat', () => {
    // A cable comes down to its station and hangs low over the staff path there, and three squares farther on over nothing.
    const p = flat(), kind = p.kind.slice(), laneParent = p.laneParent.slice(), pathParent = p.pathParent.slice()
    for (let y = 1; y < 19; y++) { kind[cellOf(9, y)] = KIND.lane; laneParent[cellOf(9, y)] = -1 }
    for (let x = 1; x < 29; x++) { kind[cellOf(x, 16)] = KIND.path; pathParent[cellOf(x, 16)] = -1 }
    const posts = [station(6, 9), mast(14, 9), station(20, 9)], before = { ...p, kind, laneParent, pathParent }, at = [cellOf(9, 9), cellOf(9, 12)]
    const ridden = done(before, { type: 'line', do: 'lay', id: null, ring: false, posts })
    const over = (q: FbPark): FbPark => walk(q, ...[15, 14, 13, 12, 11, 10, 9].map((y) => cellOf(8, y)), cellOf(9, 9), cellOf(10, 9), cellOf(9, 12), cellOf(10, 12))
    expect(at.map((c) => bridgesOf(over(before)).has(c))).toEqual([true, true])
    expect(at.map((c) => bridgesOf(over(ridden)).has(c))).toEqual([false, true])
    // And over the bridge that stands no such cable is laid.
    expect(cableFault(over(before), posts[0]!, posts[1]!)).toMatchObject({ code: 'low', cell: cellOf(9, 9) })
  })
})

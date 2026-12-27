/**
 * Two rides that meet, and a ride beside what stands (R405). From above nobody had seen it; from the front seat one went through a cabin, a tower, another
 * train and the wall of a house. tools/play/struck.test.ts looks at the drawn things themselves; here are the rules that keep them apart.
 */
import { describe, expect, it } from 'vitest'
import { LINE, ROOF_M } from '../data/gondola.ts'
import { act, type Action } from './actions.ts'
import { besidesOf, crossesOf, sidesFault } from './coasterAct.ts'
import { cableM, ropeOf } from './line.ts'
import { cableFault, lineFault, linesClear, postFault, standsM, standsOn, turnFault } from './lineAct.ts'
import { cabinsOver } from './overhead.ts'
import { cellOf, KIND, newFbPark, type FbLine, type FbPark, type LinePost } from './park.ts'

const flat = (): FbPark => ({ ...newFbPark(1, Array.from({ length: 600 }, () => 'open' as const)), round: 5, cashM: 1e6 })
const done = (p: FbPark, a: Action): FbPark => { const out = act(p, a); if (!out.ok) throw new Error(JSON.stringify(out.refusal)); return { ...out.park, cashM: 1e6 } }
const station = (x: number, y: number): LinePost => ({ what: 'station', corner: cellOf(x, y), turn: 'south', door: cellOf(x + 1, y + 2) })
const mast = (x: number, y: number, high = false): LinePost => ({ what: 'mast', cell: cellOf(x, y), high })
const line = (posts: readonly LinePost[]): Action => ({ type: 'line', do: 'lay', id: null, posts, ring: false })
/** From west to east along the ninth row. */
const across = [station(3, 8), mast(9, 9), mast(15, 9), station(20, 8)]
const down = (high: boolean): LinePost[] => [station(11, 1), mast(12, 6, high), mast(12, 12, high), station(11, 14)]

describe('a gondola across another', () => {
  const park = done(flat(), line(across)), standing = park.lines![0]!

  it('goes over it or not at all, and says whose is in the way', () => {
    const low = lineFault(park, down(false), false), high = lineFault(park, down(true), false)
    expect(low).toMatchObject({ code: 'low', by: standing.id })
    expect(high).toBeNull()
  })

  it('sets no tower where the cabins of the other go lower than it stands', () => {
    const under = cabinsOver(park, standing).find((o) => o.low < standsM(mast(0, 0)) && park.kind[o.cell] === KIND.free)!
    expect(postFault(park, { what: 'mast', cell: under.cell, high: false })?.code).toBe('under-line')
  })

  it('that was let through before the rule keeps no house from being built, and may be changed where they do not meet', () => {
    const other: FbLine = { ...standing, id: 900, posts: down(false) }, both: FbPark = { ...park, lines: [standing, other] }
    expect(cableFault(both, other.posts[1]!, other.posts[2]!, 900)?.code).toBe('low')
    expect(linesClear(both)).toBeNull()
    expect(lineFault(both, [...down(false).slice(0, 3), station(10, 14)], false, 900)?.code).not.toBe('low')
  })
})

describe('where a cable is, and a tower', () => {
  it('leaves a station level, whatever it climbs to, and hangs as ever between its towers', () => {
    const park = flat(), a = station(3, 8), b = mast(9, 9, true), c = mast(16, 9, true), q = ropeOf(park, { posts: [a, b], ring: false }).spans[0]!, r = ropeOf(park, { posts: [b, c], ring: false }).spans[0]!
    expect(cableM(q, a.what, b.what, 0.9 / q.long)).toBeCloseTo(LINE.headM.station, 6)
    expect(cableM(q, a.what, b.what, 1)).toBeCloseTo(LINE.headM.high, 6)
    expect(cableM(r, b.what, c.what, 0.5)).toBeCloseTo(LINE.headM.high - r.sag, 6)
  })

  it('stands as much higher as the ridge under it', () => {
    const terrain = flat().terrain.map((t, c) => (c === cellOf(9, 9) ? 'ridge' as const : t))
    expect(standsOn({ terrain }, mast(9, 9)) - standsM(mast(9, 9))).toBe(LINE.ridgeM)
  })

  it('does not turn back on itself at a tower: a cabin went through the mast', () => {
    const park = flat(), posts = [station(3, 8), mast(9, 9)]
    expect(turnFault(park, posts, mast(5, 11))?.code).toBe('turn')
    expect(turnFault(park, posts, mast(10, 14))).toBeNull()
    expect(turnFault(park, posts, mast(15, 9))).toBeNull()
    // And not where a round one comes home either.
    expect(lineFault(park, [station(3, 8), mast(9, 8), mast(12, 12)], true)?.code).toBe('turn')
    expect(lineFault(park, [station(3, 8), mast(9, 8), mast(10, 13), mast(5, 14)], true)?.code).not.toBe('turn')
  })
})

describe('a track', () => {
  /** A straight one from place to place, `h` metres up. */
  const track = (ax: number, ay: number, bx: number, by: number, h: number, glass = false) => Array.from({ length: 41 }, (_, i) => ({ x: ax + ((bx - ax) * i) / 40, y: ay + ((by - ay) * i) / 40, h, s: i / 10, ...(glass ? { glass: true as const } : {}) }))

  it('that goes across another at the corner of four squares meets it there, though they share no square', () => {
    const one = crossesOf(track(4.5, 4.5, 7.5, 7.5, 8)), other = crossesOf(track(4.5, 7.5, 7.5, 4.5, 8)), shared = one.filter((o) => other.some((p) => p.cell === o.cell))
    expect(shared.some((o) => o.cell < 0)).toBe(true)
    // One corner is not another.
    expect(crossesOf(track(8.5, 7.5, 11.5, 4.5, 8)).some((o) => o.cell < 0 && one.some((p) => p.cell === o.cell))).toBe(false)
  })

  it('in glass that climbs is as high as its glass there', () => {
    const [lies, climbs] = [1.2, 9.2].map((h) => Math.max(...crossesOf(track(4.5, 4.5, 7.5, 4.5, h, true)).map((o) => o.high)))
    expect(climbs! - lies!).toBeCloseTo(8, 6)
  })

  it('does not brush the wall of a house in passing, unless it goes over it or stood so before', () => {
    const park = done(flat(), { type: 'building', kind: 'yard', corner: cellOf(10, 8), turn: 'south' }), along = (h: number, off: number) => track(6.5, 8 - off, 15.5, 8 - off, h)
    expect(besidesOf(along(4, 0.02)).map((o) => o.cell)).toContain(cellOf(10, 8))
    expect(sidesFault(park, along(4, 0.02), -1)?.code).toBe('low')
    expect(sidesFault(park, along(ROOF_M.yard + 2, 0.02), -1)).toBeNull()
    expect(sidesFault(park, along(4, 0.3), -1)).toBeNull()
  })
})

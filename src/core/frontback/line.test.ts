import { describe, expect, it } from 'vitest'
import { LINE, LINE_DRAW, RIDE_SEES } from '../data/gondola.ts'
import { SW, cornerSpot } from './pieces.ts'
import { act } from './actions.ts'
import { reading } from './hand.ts'
import { cabinAt, roundOf } from './cabins.ts'
import { fareShare, headM, postAt, readLine, ropeOf, tasteOf, type Drawn } from './line.ts'
import type { Mark } from './rideSight.ts'
import { aimAt, bringTo, lineSays, pulledTo, settingsFor, swapDoes, withAim, type Hold } from '../view/lineView.ts'
import { SWAP, TOO_FAR } from '../view/lineWords.ts'
import { lineFault, postFault, reaches, stationBy, stationSpots, turnFault } from './lineAct.ts'
import { towersToward } from './lineWay.ts'
import { KIND, W, cellOf, isPath, newFbPark, penEnds, squareCells, xOf, yOf, type FbPark, type LinePost } from './park.ts'

const flat = (): FbPark => ({ ...newFbPark(1, Array.from({ length: 600 }, () => 'open' as const)), round: 5, cashM: 200 })
const mast = (x: number, y: number, high = false): LinePost => ({ what: 'mast', cell: cellOf(x, y), high })
const done = (p: FbPark, a: Parameters<typeof act>[1]): FbPark => {
  const out = act(p, a)
  if (!out.ok) throw new Error(JSON.stringify(out.refusal))
  return out.park
}
const pen = (p: FbPark, species: 'stegosaurus' | 'gallimimus' | 'tyrannosaurus' | 'triceratops', x: number, y: number): FbPark => done(p, { type: 'pen', species, corner: cellOf(x, y), turn: 'south', fence: 'electric' })
const station = (x: number, y: number): LinePost => ({ what: 'station', corner: cellOf(x, y), turn: 'south', door: cellOf(x + 1, y + 2) })
/** Three pens in a row on open ground, and a line over them. */
function parkWithPens(): FbPark {
  return pen(pen(pen(flat(), 'stegosaurus', 6, 5), 'gallimimus', 12, 5), 'gallimimus', 17, 5)
}
const over: readonly LinePost[] = [station(3, 6), mast(11, 6), mast(16, 6), station(21, 6)]
const drawn = (posts: readonly LinePost[], more: Partial<Drawn> = {}): Drawn => ({ posts, ring: false, cabin: 'closed', cabins: 4, ...more })
const view = (marks: readonly Mark[]): number => Math.round(marks.reduce((n, m) => n + m.worth, 0) * 100) / 100

/** day-7, 2026-12-27 (D392), on the island, as it chose open chairs for a ride of 14 an hour: "As many guests as now. It carries 0 an hour, now 1." */
it('other cabins say how many the ride carries as its card counts them, on the island as in the zoo', () => {
  const built = done(parkWithPens(), { type: 'line', do: 'lay', id: null, posts: over, ring: false }), line = built.lines![0]!, was = readLine(built, line).riders, then = readLine(built, { ...line, cabin: 'chair' }).riders
  expect(then).toBeGreaterThan(1)
  expect(then).toBeLessThan(was)
  for (const s of [swapDoes(built, line, 'chair', 1), swapDoes(built, line, 'chair', 20, null)]) {
    expect(s.riders).toEqual([was, then])
    expect(SWAP.says(s)).toContain(`Max riders ${then} instead of ${was}.`)
  }
})

/** day-7, 2026-12-27 (D397): "Dragging towers by the shaft did nothing, by the foot once added one." */
it('a tower goes as far as the pointer has gone, taken hold of by its shaft as by its foot', () => {
  const built = done(parkWithPens(), { type: 'line', do: 'lay', id: null, posts: [station(3, 6), mast(11, 6, true), mast(16, 6, true), station(21, 6)], ring: false }), line = built.lines![0]!, tower = line.posts[1]!, foot = postAt(tower), settings = settingsFor(built, line, line.id, 1, false, true)
  // The view comes down at thirty degrees along the diagonal: so far behind the foot is the ground that is seen behind the head.
  const behind = (headM(built, tower) * Math.sqrt(3)) / Math.SQRT2 / 24, goes = (up: number, dx: number, dy: number) => {
    const from = { x: foot.x - behind * up, y: foot.y - behind * up }, to = bringTo(built, line, line.id, 1, false, true, settings, pulledTo({ foot, from }, { x: from.x + dx, y: from.y + dy }))!
    return postAt(to.posts[to.at]!)
  }
  expect(behind).toBeGreaterThan(1)
  for (const up of [0, 0.5, 1]) {
    expect(goes(up, 0, 0)).toEqual(foot)
    expect(goes(up, 0, 2)).toEqual({ x: foot.x, y: foot.y + 2 })
  }
})

/** A newcomer of 2027-01-01: a click farther than one cable had set two pylons past one by the river where 190 of 226 such places turn too sharply, no line through it could be finished, and every last station read "Too far: 8 squares at most", one right beside the last pylon too. */
describe('a gondola drawn by hand', () => {
  const park = parkWithPens(), bent: Hold = { posts: [station(13, 12), mast(18, 13), mast(23, 13)], next: 'low' }
  /** Every third square. */
  const everywhere = Array.from({ length: 200 }, (_, c) => ({ x: xOf(c * 3 + (Math.floor(c / 10) % 3)) + 0.5, y: yOf(c * 3) + 0.5 }))

  it('goes on beyond one cable only by turns that a cabin takes', () => {
    let far = 0, round = 0
    for (const at of everywhere) {
      const aim = aimAt(park, bent, at)
      if (!aim || aim.fault || aim.station || aim.add.length < 2) continue
      far++
      // Behind the last pylon there is no straight way.
      if (at.x < 20) round++
      const posts = withAim(bent.posts, aim)
      for (let i = 2; i < posts.length; i++) expect(turnFault(park, posts.slice(0, i), posts[i]!), `${at.x},${at.y}, post ${i}`).toBe(null)
    }
    expect([far > 30, round > 6]).toEqual([true, true])
  })

  it('has a last station refused for what is wrong with it, and "too far" is said only of one that is', () => {
    const last = bent.posts.at(-1)!, said = new Map<string, number>()
    for (const at of everywhere) {
      const aim = aimAt(park, { ...bent, next: 'station' }, at)
      if (!aim?.fault) continue
      const near = reaches(last, aim.add.at(-1)!, park), says = lineSays(park, { ...bent, next: 'station' }, aim, null, null, { guests: 0, loses: [] }, 100)[0]!.text
      said.set(aim.fault.code, (said.get(aim.fault.code) ?? 0) + 1)
      if (near) expect(says, `${at.x},${at.y} ${aim.fault.code}`).not.toContain(TOO_FAR(LINE.reach))
    }
    expect([...said.values()].reduce((n, m) => n + m, 0)).toBeGreaterThan(10)
    // A line whose own turn no cabin takes: no station ends it, and what is wrong is said of the pylon it is at.
    const sharp: Hold = { posts: [station(13, 12), mast(20, 13), mast(17, 16)], next: 'station' }, aim = aimAt(park, sharp, { x: 13.5, y: 16.5 })!
    expect(lineSays(park, sharp, aim, null, null, { guests: 0, loses: [] }, 100).map((r) => r.text)).toEqual([expect.stringMatching(/^Pylon 1: .*turn/)])
  })

  it('is gone on with from its end though something has come under a cable of it since, as the act has it', () => {
    const built = done(parkWithPens(), { type: 'line', do: 'lay', id: null, posts: [station(13, 12), mast(18, 13), mast(23, 13), station(26, 12)], ring: false }), line = built.lines![0]!, cell = cellOf(20, 12), since: FbPark = { ...built, kind: built.kind.slice(), owner: built.owner.slice(), buildings: [...built.buildings, { id: 77, kind: 'yard', corner: cell, turn: 'south', armoury: false, weapons: 0 }] }
    for (const c of squareCells(cell, 2)!) { since.kind[c] = KIND.building; since.owner[c] = 77 }
    const hold: Hold = { posts: line.posts, next: 'station', of: line }, ends = everywhere.map((at) => aimAt(since, hold, at)).filter((a) => a?.closes === 'station')
    expect(ends.length).toBeGreaterThan(0)
    expect(everywhere.some((at) => aimAt(since, hold, at)?.of !== undefined)).toBe(false)
  })
})

describe('laying a gondola', () => {
  it('is taken back whole: the money, the ground and the path to its stations', () => {
    const park = parkWithPens()
    const built = done(park, { type: 'line', do: 'lay', id: null, posts: over, ring: false })
    expect(built.cashM).toBeLessThan(park.cashM - 7)
    const back = done(built, { type: 'line', do: 'back' })
    expect(back.cashM).toBeCloseTo(park.cashM, 9)
    expect([...back.kind]).toEqual([...park.kind])
    expect(back.lines).toEqual([])
    // Only the last thing done, and only until something else is.
    const after = done(built, { type: 'pen', species: 'stegosaurus', corner: cellOf(24, 11), turn: 'south', fence: 'electric' })
    expect(act(after, { type: 'line', do: 'back' }).ok).toBe(false)
  })

  it('is advised for a pen only where a station fits by its platform (day-3, D71)', () => {
    const park = parkWithPens(), one = park.pens[0]!, front = penEnds(one).front
    const by = stationBy(park, one.id)!
    expect(postFault(park, by.post)).toBeNull()
    expect(Math.max(Math.abs((by.post.door % W) - (front % W)), Math.abs(Math.floor(by.post.door / W) - Math.floor(front / W)))).toBeLessThanOrEqual(3)
    // Ridge on all that is free round it.
    expect(stationBy({ ...park, terrain: park.terrain.map(() => 'ridge') } as FbPark, one.id)).toBeNull()
  })

  it('stands on free squares alone, trees, ridge and water among them, and reaches eight', () => {
    const park = parkWithPens()
    const wild = { ...park, terrain: park.terrain.map((t, c) => (c === cellOf(11, 12) ? 'ridge' : c === cellOf(12, 12) ? 'water' : c === cellOf(13, 12) ? 'forest' : t)) } as FbPark
    for (const x of [11, 12, 13]) expect(postFault(wild, mast(x, 12))).toBeNull()
    expect(postFault(park, mast(7, 6))?.code).toBe('occupied')
    const path = [...park.kind].findIndex((k) => isPath(k))
    expect(postFault(park, { what: 'mast', cell: path, high: false })?.code).toBe('occupied')
    expect(lineFault(park, [station(2, 13), station(11, 13)], false)?.code).toBe('span')
    expect(lineFault(park, [station(2, 13), station(10, 13)], false)).toBeNull()
  })

  it('goes low round a tall house and high over it, and keeps a house from being built up into it', () => {
    const park = done(flat(), { type: 'building', kind: 'shelter', corner: cellOf(12, 8), turn: 'south' })
    const line = (high: boolean): readonly LinePost[] => [station(4, 8), mast(10, 9, high), mast(16, 9, high), station(20, 8)]
    expect(lineFault(park, line(false), false)?.code).toBe('house')
    expect(lineFault(park, line(true), false)).toBeNull()
    const under = done(flat(), { type: 'line', do: 'lay', id: null, posts: line(false), ring: false })
    const out = act(under, { type: 'building', kind: 'shelter', corner: cellOf(12, 8), turn: 'south' })
    expect(out.ok ? null : out.refusal.code).toBe('under-line')
  })

  it('finds towers from one station to another, none of them on anything, none out of reach', () => {
    const park = parkWithPens()
    const [a, b] = [station(2, 6), station(24, 6)]
    const way = towersToward(park, a, b, false)!
    expect(way.length).toBeGreaterThan(0)
    expect(lineFault(park, [a, ...way, b], false)).toBeNull()
  })

  it('offers a place for a station in every park with a path and room beside it', () => {
    expect(stationSpots(flat()).length).toBeGreaterThan(100)
  })

  it('costs nothing more than what is new in it until it opens, and a small fee after', () => {
    const park = parkWithPens()
    const built = done(park, { type: 'line', do: 'lay', id: null, posts: over, ring: false })
    const moved = [over[0]!, mast(11, 7), over[2]!, over[3]!], id = built.lines![0]!.id
    const free = done(built, { type: 'line', do: 'lay', id, posts: moved, ring: false })
    expect(built.cashM - free.cashM).toBeLessThanOrEqual(LINE.priceM.cable + 1e-9)
    const open = done(built, { type: 'line', do: 'set', id, set: { open: true } })
    const paid = done(open, { type: 'line', do: 'lay', id, posts: moved, ring: false })
    expect(open.cashM - paid.cashM).toBeCloseTo(LINE.moveM.mast + (free.cashM < built.cashM - 1e-9 ? LINE.priceM.cable : 0), 9)
  })
})

describe('what riders see', () => {
  const park = parkWithPens(), r = readLine(park, drawn(over))

  it('is the sum of its marks, and nothing else', () => {
    expect(r.view).toBeCloseTo(view(r.marks), 6)
    expect(r.view).toBeGreaterThan(2)
  })

  // day-5, 2026-12-26 (D186): her fields lay right under a stretch, and the card still said "Worst: nothing new after the first tower".
  it('is not dull over beds he has laid out under it, for as long as they last', () => {
    const far = drawn([station(3, 13), mast(10, 14), mast(17, 14), station(23, 13)]), bare = flat(), field = (from: number, to: number): FbPark => done(bare, { type: 'decor', put: Array.from({ length: (to - from) * 4 }, (_, i) => ({ kind: 'flowers' as const, spot: (14 * 4 + 1 + (i % 2) * 2) * SW + from * 4 + i - (i % 2), turn: 'south' as const, look: 0, ink: 0 })), take: [] })
    const dull = (park: FbPark): number => readLine(park, far).marks.reduce((n, m) => (m.mark === 'dull' ? n + m.worth : n), 0)
    expect(dull(bare)).toBeLessThan(-0.5)
    expect(dull(field(6, 22))).toBe(0)
    expect(dull(field(6, 9))).toBeLessThan(-0.3)
    // The garden is one thing to see all the same.
    expect(readLine(field(6, 22), far).marks.filter((m) => m.mark === 'sight' && m.thing.kind === 'garden')).toHaveLength(1)
  })

  it('counts each kind once and the second of a kind half', () => {
    const galli = r.marks.filter((m) => m.mark === 'sight' && m.thing.species === 'gallimimus')
    expect(galli.map((m) => m.worth)).toEqual([RIDE_SEES.worth.animal.close, RIDE_SEES.worth.animal.close / 2])
  })

  it('shows keepers’ works to a high cabin that a low one passes by', () => {
    const lanes = done(park, { type: 'building', kind: 'yard', corner: cellOf(12, 1), turn: 'south' })
    const high = over.map((p) => (p.what === 'mast' ? { ...p, high: true } : p))
    const works = (posts: readonly LinePost[]): number => readLine(lanes, drawn(posts)).marks.filter((m) => m.mark === 'works').reduce((n, m) => n + m.worth, 0)
    expect(works(high)).toBeLessThan(works(over))
  })

  it('gives a second line over the same animals half', () => {
    const one = done(park, { type: 'line', do: 'lay', id: null, posts: over, ring: false, set: { open: true } })
    const second = readLine(one, drawn([station(3, 10), mast(9, 10), mast(16, 10), station(21, 10)]))
    const sold = second.marks.filter((m) => m.mark === 'sight' && m.thing.pen !== null)
    expect(sold.length).toBeGreaterThan(0)
    for (const m of sold) expect(m.mark === 'sight' && m.sold).toBe(true)
  })

  it('sees no yard through a planted roof, and counts the statue of an animal and a garden of four beds', () => {
    const yard = done(park, { type: 'building', kind: 'yard', corner: cellOf(13, 12), turn: 'south' })
    const high = drawn([station(3, 12), mast(10, 12, true), mast(17, 12, true), station(21, 12)])
    const houses = (p: FbPark): number => readLine(p, high).marks.filter((m) => m.mark === 'works' && m.what === 'yard').length
    expect(houses(yard)).toBe(1)
    const piece = { turn: 'south' as const, look: 0, ink: 0 }
    const roofs = squareCells(cellOf(13, 12), 2)!.map((c) => ({ ...piece, kind: 'roof' as const, spot: cornerSpot(c) }))
    expect(houses(done(yard, { type: 'decor', put: roofs, take: [] }))).toBe(0)
    const beds = [0, 1, 2, 3].map((i) => ({ ...piece, kind: 'flowers' as const, spot: cornerSpot(cellOf(13, 13)) + i }))
    const dressed = done(park, { type: 'decor', put: [{ ...piece, kind: 'statue', spot: cornerSpot(cellOf(15, 13)), of: park.pens[0]!.id }, ...beds], take: [] })
    const seen = readLine(dressed, high).marks.flatMap((m) => (m.mark === 'sight' ? [m.thing.kind] : []))
    expect(seen).toContain('statue')
    expect(seen).toContain('garden')
  })

  it('built over a hedge pays for it, leaves what stands round a tower\'s foot, and taken back sets it out again', () => {
    const at = cornerSpot(cellOf(16, 6)), hedge = (spot: number) => ({ kind: 'hedge' as const, spot, turn: 'south' as const, look: 0, ink: 0 })
    const hedged = done(park, { type: 'decor', put: [hedge(at), hedge(at + SW + 1)], take: [] })
    const built = done(hedged, { type: 'line', do: 'lay', id: null, posts: over, ring: false })
    expect(built.decor!.map((p) => p.spot)).toEqual([at])
    const back = done(built, { type: 'line', do: 'back' })
    expect(back.decor).toEqual(hedged.decor)
    expect(back.cashM).toBeCloseTo(hedged.cashM, 9)
  })

  it('makes the park no richer and no poorer until it opens', () => {
    const shut = done(park, { type: 'line', do: 'lay', id: null, posts: over, ring: false })
    expect(reading(shut).guests).toBe(reading(park).guests)
    const open = done(shut, { type: 'line', do: 'set', id: shut.lines![0]!.id, set: { open: true } })
    expect(reading(open).guests).toBeGreaterThan(reading(park).guests)
  })
})

describe('who rides, and for how much', () => {
  it('takes everybody for nothing, most at half its worth, nobody at twice', () => {
    expect(fareShare(0, 0.006)).toBe(LINE_DRAW.free)
    expect(fareShare(0.003, 0.006)).toBeGreaterThan(fareShare(0.006, 0.006))
    expect(fareShare(0.012, 0.006)).toBe(0)
  })
  it('pleases families when it is gentle and the bold when it is not, and fewest in between', () => {
    expect(tasteOf(2)).toBeGreaterThan(tasteOf(7))
    expect(tasteOf(4.5)).toBeLessThan(tasteOf(7))
  })
})

describe('its cabins', () => {
  it('go by the clock alone: out, a stand at the end, home, and round again', () => {
    const park = parkWithPens(), line = drawn(over), round = roundOf(park, line), long = ropeOf(park, line).long
    const at = (t: number): ReturnType<typeof cabinAt> => cabinAt(round, line, 0, t)
    expect(at(0).stand).toBe(0)
    expect(at(round.ticks).s).toBe(at(0).s)
    const far = Array.from({ length: round.ticks }, (_, t) => at(t)).filter((c) => c.stand === over.length - 1)
    expect(far.length).toBeGreaterThan(5)
    expect(far[0]!.s).toBeCloseTo(long, 6)
  })
})

it('a pen’s front is still where guests stand once a station’s path joins it', () => {
  const park = parkWithPens(), built = done(park, { type: 'line', do: 'lay', id: null, posts: over, ring: false })
  for (const p of built.pens) expect(isPath(built.kind[penEnds(p).front]!)).toBe(true)
  expect(built.kind.filter((k) => k === KIND.building).length).toBe(park.kind.filter((k) => k === KIND.building).length + 2 * 4 + 2)
  expect(W).toBe(30)
})

it('an animal with a rack under a low cable is looked at there and is worth more; the same rack at the far side of its pen gives nothing', () => {
  const park = { ...parkWithPens(), sightlines: true as const }
  const line = drawn([station(3, 6), mast(11, 6), station(21, 6)]), bare = readLine(park, line)
  const rack = (spot: number): FbPark => done(park, { type: 'decor', take: [], put: [{ kind: 'rack', spot, turn: 'south', look: 0, ink: 0 }] })
  // The stegosaurus's pen is cells 6 to 9 by 5 to 8, and the cable passes over its second row.
  const near = readLine(rack(cornerSpot(cellOf(7, 6))), line), far = readLine(rack(cornerSpot(cellOf(7, 8)) + 3 * SW), line)
  expect(near.view - bare.view).toBeCloseTo(RIDE_SEES.brought.worth, 9)
  expect(near.marks.some((m) => m.mark === 'sight' && m.brought === 'rack')).toBe(true)
  expect(far.view).toBe(bare.view)
  // Played by hand, 2026-12-23: wherever under the cable the rack stood, the line was never the worse for it.
  for (let x = 6; x <= 9; x++) for (let y = 5; y <= 8; y++) expect(readLine(rack(cornerSpot(cellOf(x, y)) + 1 + SW), line).view).toBeGreaterThanOrEqual(bare.view)
})

// Played by hand, 2026-12-23: a roof laid over the lane under a sagging cable gave the line nothing.
it('roofs over every square of works a ride shows leave none of it, however low the cable hangs there', () => {
  const laned = done(done({ ...parkWithPens(), sightlines: true as const }, { type: 'building', kind: 'yard', corner: cellOf(14, 11), turn: 'north' }), { type: 'building', kind: 'yard', corner: cellOf(4, 12), turn: 'north' })
  let looked = 0
  for (const high of [false, true]) for (const y of [9, 10, 11]) {
    const line = drawn([station(2, y), mast(10, y, high), mast(17, y, high), station(24, y)])
    const marks = readLine(laned, line).marks.flatMap((m) => (m.mark === 'works' ? m.cells : []))
    if (!marks.length) continue
    looked++
    const roofs = [...new Set(marks)].map((c) => ({ kind: 'roof' as const, spot: cornerSpot(c), turn: 'south' as const, look: 0, ink: 0 }))
    expect(readLine(done(laned, { type: 'decor', take: [], put: roofs }), line).marks.filter((m) => m.mark === 'works')).toEqual([])
  }
  expect(looked).toBeGreaterThan(2)
})

/** 2026-12-31, on an island: a station was gold in a nook between pens, its door at the back of it; the whole line drawn, the act found no path to that. (src/core/areas/goldIsTrue.test.ts) */
it('a station is offered nowhere where it would shut its own door in', () => {
  // A nook two squares wide and three deep, open to the south alone.
  const nook = (x: number, y: number): boolean => x >= 10 && x <= 11 && y >= 6 && y <= 8, park: FbPark = { ...flat(), terrain: flat().terrain.map((t, c) => (xOf(c) >= 8 && xOf(c) <= 13 && yOf(c) >= 4 && yOf(c) <= 8 && !nook(xOf(c), yOf(c)) ? 'ridge' as const : t)) }
  const inIt = (turn: 'north' | 'south'): LinePost => ({ what: 'station', corner: cellOf(10, 7), turn, door: cellOf(10, turn === 'north' ? 6 : 9) })
  expect(postFault(park, inIt('north'))).toEqual({ code: 'no-path', cell: cellOf(10, 6) })
  expect(postFault(park, inIt('south'))).toBeNull()
})

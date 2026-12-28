/** What stops and carries him who walks in his park (R444), piece by piece as it is drawn: a sunk pen's low wall, the rope round his land, the stones on a bank, the cliffs' net and the way in through it, a station's stairs. */
import { Group, type Object3D } from 'three'
import { describe, expect, it } from 'vitest'
import type { Seed } from '../../contract/ids.ts'
import { Cut, lookStock } from '../../assets/looks/brochure/index.ts'
import { DOOR, netDoors } from '../../assets/looks/brochure/areas/cliffs/doors.ts'
import { drawNet } from '../../assets/looks/brochure/areas/cliffs/net.ts'
import { cliffs } from '../../assets/looks/brochure/areas/cliffs/index.ts'
import { COASTER_ART, coaster } from '../../assets/looks/brochure/coaster/index.ts'
import { GONDOLA, gondola } from '../../assets/looks/brochure/gondola/index.ts'
import { goes, type DrawnWorld, type Stand } from '../../core/geom/drawnWorld.ts'
import { landUnder } from '../../core/breach/oneNight.ts'
import { nightOf } from '../../core/frontback/night.ts'
import { sideOf, xOf, yOf } from '../../core/frontback/park.ts'
import { referencePark } from '../../core/testing/referenceParks.ts'
import { reliefAt, reliefOf } from '../../core/view/dayRelief.ts'
import { bankLife } from '../builder/bankLife.ts'
import { siteRope } from '../builder/siteRope.ts'
import { sunkAt, sunkMesh, sunkPens } from '../builder/sunkPens.ts'
import { footing } from './footing.ts'

const { park, seed } = referencePark('sprawling'), relief = reliefOf(landUnder(nightOf(park, seed as Seed).act)!, park)
const read = (...of: readonly Object3D[]): DrawnWorld => { const root = new Group(); root.add(...of); const it = footing(root, { x0: 0, z0: 0, x1: 720, z1: 480 }); let r = it.next(); while (!r.done) r = it.next(); return r.value }
const walks = (w: DrawnWorld, from: Stand, dx: number, dz: number, seconds: number): Stand => { let s = from; for (let i = 0; i < seconds * 60; i++) s = goes(w, s, dx * 0.05, dz * 0.05, 1 / 60); return s }
const flat = (): number => 0

describe('a sunk pen', () => {
  const pens = sunkPens(relief, park), w = read(sunkMesh(pens))
  it('lies as deep as the night has it, all of it but a lip inside its fence', () => {
    expect(pens.length).toBeGreaterThan(0)
    for (const p of pens) {
      const pen = park.pens.find((q) => q.id === p.pen)!, mid = { x: (xOf(pen.corner) + sideOf(pen) / 2) * 24, z: (yOf(pen.corner) + sideOf(pen) / 2) * 24 }
      expect(sunkAt(pens, mid.x, mid.z)).toBe(relief.drops.find((d) => d.pen === p.pen)!.deep)
      expect(sunkAt(pens, p.x0 + 0.1, mid.z)).toBe(0)
    }
  })
  it('has a wall to his knees where guests look in, and he stops at it and does not fall in', () => {
    for (const p of pens) for (const side of p.looks) {
      const mx = (p.x0 + p.x1) / 2 + 20, mz = (p.z0 + p.z1) / 2 + 20
      const [x, z, dx, dz, edge] = { north: [mx, p.z0 - 4, 0, 1, p.z0], south: [mx, p.z1 + 4, 0, -1, p.z1], west: [p.x0 - 4, mz, 1, 0, p.x0], east: [p.x1 + 4, mz, -1, 0, p.x1] }[side] as [number, number, number, number, number]
      const s = walks(w, { x, z, feet: 0, falls: 0 }, dx, dz, 4), off = Math.abs((dx ? s.x : s.z) - edge)
      expect(s.feet).toBe(0)
      expect(off).toBeGreaterThan(0.3)
      expect(off).toBeLessThan(1)
    }
  })
})

it('he goes up the stairs of a gondola\'s station and of a coaster\'s to their decks: each step is one a foot takes', () => {
  const ink = { cabins: '#ed4034', towers: '#fff5d5', lamps: '#ffb928' }, rails = { train: '#ed4034', rails: '#ffb928', posts: '#fff5d5' }
  for (const [draw, high] of [[(m: Cut) => gondola.station(m, ink), GONDOLA.station.deckM], [(m: Cut) => coaster.station(m, 'timber', rails), COASTER_ART.station.deckM]] as const) {
    const m = new Cut(lookStock('builder'))
    m.at([300, 0, 200], 0, () => draw(m))
    const s = walks(read(m.finish(false)), { x: 300, z: 228, feet: 0, falls: 0 }, 0, -1, 6)
    expect(s.feet).toBeGreaterThan(high - 0.05)
  }
})

it('the rope holds him in on his land, on every side of it', () => {
  const w = read(siteRope(flat, () => true))
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
    const s = walks(w, { x: 360 + dx * 350, z: 240 + dz * 230, feet: 0, falls: 0 }, dx, dz, 8)
    expect(Math.min(s.x, s.z, 720 - s.x, 480 - s.z)).toBeGreaterThan(1)
  }
})

it('and on the squares that are his, with none of them that is not (R449): round a corner of his land too', () => {
  // The two in the north-west and the one south of the first.
  const w = read(siteRope(flat, () => true, [0, 1, 3])), his = (x: number, z: number): boolean => x > 0 && z > 0 && (z < 240 ? x < 480 : z < 480 && x < 240)
  for (const [x, z] of [[120, 120], [360, 120], [120, 360], [225, 225]] as const) for (let k = 0; k < 24; k++) {
    const a = (k * Math.PI) / 12, s = walks(w, { x, z, feet: 0, falls: 0 }, Math.cos(a), Math.sin(a), 80)
    expect(his(s.x, s.z), `from ${x}, ${z} by ${k * 15} degrees he comes to ${s.x.toFixed(1)}, ${s.z.toFixed(1)}`).toBe(true)
  }
})

it('of what the night has on a bank its stones stop him, and he wades through its grass', () => {
  const { root } = bankLife(relief.on), w = read(root), stones = relief.on.filter((s) => s.kind === 'stone'), tuft = relief.on.find((s) => s.kind === 'tuft' && !relief.on.some((q) => q !== s && Math.hypot(q.x - s.x, q.z - s.z) < 5))!
  expect(stones.length).toBeGreaterThan(20)
  for (const s of relief.on) expect(s.y).toBeCloseTo(reliefAt(relief, s.x, s.z))
  // Neither mesh has the bank itself in it: he goes at its height.
  const at = (s: { x: number; y: number; z: number }): Stand => ({ x: s.x - 3, z: s.z, feet: s.y, falls: 0 }), over = (from: Stand, on: (s: Stand) => void = () => {}): Stand => { let s = from; for (let i = 0; i < 90; i++) { s = { ...goes(w, s, 0.05, 0, 1 / 60), feet: from.feet, falls: 0 }; on(s) } return s }
  // He is held by it or goes round it, and never comes to its middle.
  const nearest = stones.map((stone) => { let n = Infinity; over(at(stone), (s) => { n = Math.min(n, Math.hypot(s.x - stone.x, s.z - stone.z)) }); return n })
  expect(Math.min(...nearest)).toBeGreaterThan(0.5)
  expect(over(at(tuft)).x).toBeCloseTo(tuft.x + 1.5, 3)
})

it('the cliffs\' net stops him at its side, and is open where a walk goes in under it', () => {
  const pins = [[200, 100], [400, 100], [400, 300], [200, 300]].map(([x, z]) => ({ x: x!, z: z!, y: 52 })), walk = [{ x: 300, z: 84 }, { x: 300, z: 108 }] as const, doors = netDoors(pins, [walk])
  expect(doors).toHaveLength(1)
  const net = drawNet(pins, cliffs.net, false, doors)!
  net.shades(false)
  const w = read(net.root), through = walks(w, { x: 300 + DOOR.half - 1, z: 90, feet: 0, falls: 0 }, 0, 1, 5), beside = walks(w, { x: 300 + DOOR.half + 3, z: 90, feet: 0, falls: 0 }, 0, 1, 5)
  expect(through.z).toBeGreaterThan(104)
  expect(beside.z).toBeLessThan(98)
  // And nowhere under it is there a sheet at his chest.
  expect(walks(w, { x: 300, z: 110, feet: 0, falls: 0 }, 0, 1, 50).z).toBeCloseTo(260, 0)
})

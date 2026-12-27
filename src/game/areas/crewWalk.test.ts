/** How the men who came home with him get about (R408): on foot where he looks, and there where he does not; never across a pen. */
import { describe, expect, it } from 'vitest'
import type { Isle } from '../../core/areas/state.ts'
import { CREW } from '../../core/data/areas.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { KIND, N, W, doorOf, type FbPark } from '../../core/frontback/park.ts'
import { wayOnFoot } from '../../core/frontback/onFoot.ts'
import type { Hunt } from '../../core/areas/crew.ts'
import type { FbPiece } from '../../core/frontback/park.ts'
import { spotUnder } from '../../core/frontback/pieces.ts'
import { DAY_TICKS, tickAt } from '../../core/running/clock.ts'
import { createCrewWalk } from './crewWalk.ts'
import { beforeDoor, inSight, stands } from '../running/standing.ts'

/** Open ground with a wall of pens down column 12, a gap in it at the bottom; a yard at the left, the command center at the right with Okafor's wreath. */
const kind = Array.from({ length: N }, (_, c) => (c % W === 12 && Math.floor(c / W) < 17 ? KIND.pen : KIND.free))
const house = (id: number, k: string, x: number) => ({ id, kind: k, corner: 5 * W + x, turn: 'south', armoury: false, weapons: 0 })
const site = { kind, terrain: new Array(N).fill('grass'), decor: [], buildings: [house(1, 'yard', 3), house(2, 'control', 20)], fallen: [{ name: 'Okafor', building: 2 }] } as unknown as FbPark
const isle = { day: 10, areas: [{ id: 'landing', site }], crew: { day: 9, men: ['Reyes', 'Dana'].map((name) => ({ name, post: { area: 'landing', building: 1 } })), lost: [{ name: 'Okafor', how: 'fell' }] } } as unknown as Isle
const at_ = (hour: number): number => 10 * DAY_TICKS + tickAt(hour), NOON = at_(CREW.visits.from - 1), LATER = at_(CREW.visits.from + 1)

describe('the way on foot', () => {
  it('goes round what is no ground to walk on', () => {
    const way = wayOnFoot(site, { x: 8.5 * M, z: 6.5 * M }, { x: 16.5 * M, z: 6.5 * M })!
    expect(way.every((p) => kind[Math.floor(p.z / M) * W + Math.floor(p.x / M)] === KIND.free)).toBe(true)
    expect(Math.max(...way.map((p) => p.z))).toBeGreaterThan(17 * M)
    expect(wayOnFoot({ ...site, kind: kind.map((k, c) => (c % W === 12 ? KIND.pen : k)) } as unknown as FbPark, { x: 8.5 * M, z: 6.5 * M }, { x: 16.5 * M, z: 6.5 * M })).toBeNull()
  })
})

/** A station with its door to a side, and four of them at work there. */
const stationed = (turn: 'south' | 'north' | 'east' | 'west', decor: readonly FbPiece[] = []) => {
  const corner = 9 * W + 14, squares = [corner, corner + 1, corner + W, corner + W + 1], ground = Array.from({ length: N }, (_, c) => (squares.includes(c) ? KIND.building : KIND.free))
  const there = { ...site, kind: ground, decor, buildings: [{ id: 1, kind: 'station', corner, turn, armoury: false, weapons: 0 }], fallen: [] } as unknown as FbPark
  return { site: there, isle: { ...isle, areas: [{ id: 'landing', site: there }], crew: { ...isle.crew!, men: ['Reyes', 'Dana', 'Marsh', 'Abara'].map((name) => ({ name, post: { area: 'landing', building: 1 } })) } } as unknown as Isle }
}
const mid = (c: number): { x: number; z: number } => ({ x: ((c % W) + 0.5) * M, z: (Math.floor(c / W) + 0.5) * M })

describe('before the door (R412)', () => {
  it('stand all of them in sight, whichever way their house looks, and apart', () => {
    for (const turn of ['south', 'north', 'east', 'west'] as const) {
      const s = stationed(turn), posts = beforeDoor(s.site, mid(doorOf(s.site.buildings[0]!)), 4)
      expect(posts).toHaveLength(4)
      for (const p of posts) { expect(stands(s.site, p.x, p.z), turn).toBe(true); expect(inSight(s.site, p.x, p.z), turn).toBe(true); if (p.beat) expect(inSight(s.site, p.x + p.beat.x, p.z + p.beat.z), turn).toBe(true) }
      posts.forEach((p, i) => posts.slice(i + 1).forEach((q) => expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeGreaterThanOrEqual(7)))
    }
    // Behind the house nobody would find them.
    expect(inSight(stationed('north').site, 14.5 * M, 8.5 * M)).toBe(false)
  })
  it('stand in nothing he has set there: far-8 gave them flowers, a bench and a lamp, and Reyes stood in the flowers', () => {
    const bare = stationed('south'), door = mid(doorOf(bare.site.buildings[0]!)), first = beforeDoor(bare.site, door, 4)
    const decor = first.map((p, i) => ({ id: 50 + i, kind: (['flowers', 'bench', 'lamp', 'fountain'] as const)[i]!, spot: spotUnder(p.x, p.z), turn: 'south', look: 0, ink: 0, day: 0 })) as unknown as FbPiece[], s = stationed('south', decor)
    for (const p of first) expect(stands(s.site, p.x, p.z)).toBe(false)
    const c = createCrewWalk()
    for (let i = 0; i < 40; i++) { c.frame(s.isle, 'landing', NOON, i * 0.7, () => false, 0.1); expect(c.where()).toHaveLength(4); for (const m of c.where()) expect(stands(s.site, m.x, m.z), m.name).toBe(true) }
  })
})

describe('after a hunt (R412)', () => {
  const hunt: Hunt = { day: 10, back: NOON + 24, hurt: 6, told: [], animals: [{ name: 'Sprout', species: 'velociraptor', fate: 'carried', by: 'keepers' }], trucks: [{ kind: 'team', men: ['Reyes', 'Dana', 'Marsh', 'Abara'], hurt: [], fired: 2, hits: 1, took: [0], brought: [] }] }
  const s = stationed('south'), hunted: Isle = { ...s.isle, crew: { ...s.isle.crew!, hunt } }
  it('nobody is there while the truck is out; then they get down at the door, and stand there, all four, until night', () => {
    const c = createCrewWalk(), on = (): boolean => true
    c.frame(s.isle, 'landing', NOON - 1, 0, on, 0.1)
    expect(c.where()).toHaveLength(4)
    c.frame(hunted, 'landing', NOON, 0, on, 0.1)
    expect(c.where()).toHaveLength(0)
    c.frame(hunted, 'landing', hunt.back, 0, on, 0.01)
    const door = mid(doorOf(s.site.buildings[0]!))
    for (const m of c.where()) expect(Math.hypot(m.x - door.x, m.z - door.z)).toBeLessThan(2)
    for (let i = 0; i < 40; i++) c.frame(hunted, 'landing', hunt.back + i, i, on, 0.1)
    const there = c.where()
    for (let h = 13; h < 21; h++) { c.frame(hunted, 'landing', at_(h), h * 9, on, 0.1); expect(c.where()).toEqual(there) }
    expect(there.map((m) => m.at)).toEqual(['post', 'post', 'post', 'post'])
  })
  it('each says his part while he is pointed at, and has told it once it has been there to be read; then something else', () => {
    const told: string[] = [], c = createCrewWalk((man) => told.push(man)), page = (x: number, z: number) => ({ x: x * 10, y: z * 10 })
    c.frame(hunted, 'landing', hunt.back + 1, 0, () => false, 0.1)
    const dana = c.where().find((m) => m.name === 'Dana')!, over = { x: dana.x * 10, y: dana.z * 10 }
    const says = c.under(over, page, hunted, 0.5)!.text
    expect(says).toBe('Dana: “My first dart went past it. The second did not. I wish it had been the other way round.”')
    // Gone over in passing he has not been heard.
    expect(c.under(null, page, hunted, 0.5)).toBeNull()
    expect(told).toEqual([])
    for (let i = 0; i < 12; i++) c.under(over, page, hunted, 0.5)
    expect(told).toEqual(['Dana'])
    // The island has it now, and the sentence stands for as long as he looks.
    const after: Isle = { ...hunted, crew: { ...hunted.crew!, hunt: { ...hunt, told: ['Dana'] } } }
    expect(c.under(over, page, after, 0.5)!.text).toBe(says)
    c.under(null, page, after, 0.5)
    expect(c.under(over, page, after, 0.5)!.text).toBe('Dana: “Quiet. I have come to like quiet.”')
  })
})

describe('Dana, of an afternoon', () => {
  const at = (c: ReturnType<typeof createCrewWalk>) => c.where().find((m) => m.name === 'Dana')!
  it('is at the wreath where nobody looked, and Reyes at his post', () => {
    const c = createCrewWalk()
    c.frame(isle, 'landing', NOON, 0, () => false, 0.1)
    expect(at(c).at).toBe('post')
    c.frame(isle, 'landing', LATER, 0, () => false, 0.1)
    expect(at(c).at).toBe('wreath')
    expect(c.where().find((m) => m.name === 'Reyes')!.at).toBe('post')
  })
  it('comes in at the edge of the view and stands there soon; seen as she sets out she goes on foot, and is there once she is out of sight', () => {
    const c = createCrewWalk(), byTheWreath = (x: number): boolean => x > 15 * M
    c.frame(isle, 'landing', NOON, 0, byTheWreath, 0.1)
    c.frame(isle, 'landing', LATER, 0, byTheWreath, 0.1)
    expect(at(c)).toMatchObject({ at: 'on the way to wreath' })
    expect(at(c).x).toBeGreaterThan(13 * M)
    for (let i = 0; i < 300; i++) c.frame(isle, 'landing', LATER, 0, byTheWreath, 0.1)
    expect(at(c).at).toBe('wreath')
    const d = createCrewWalk(), byTheYard = (x: number): boolean => x < 9 * M
    d.frame(isle, 'landing', NOON, 0, byTheYard, 0.1)
    d.frame(isle, 'landing', LATER, 0, byTheYard, 0.1)
    expect(at(d).at).toBe('on the way to wreath')
    for (let i = 0; i < 160; i++) d.frame(isle, 'landing', LATER, 0, byTheYard, 0.1)
    expect(at(d).at).toBe('wreath')
  })
})
